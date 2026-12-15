// Zero-dependency ISO/IEC 18004 QR Code Generator (Byte Mode, ECC Level M, Versions 1-8)

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEc(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ res[0];
    res.copyWithin(0, 1);
    res[ecCount - 1] = 0;
    for (let j = 0; j < ecCount; j++) {
      res[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return res;
}

// Version specs for ECC Level M: [maxBytes, blocks: [[count, dataCw, ecCw], ...], alignPositions]
const VERSION_SPECS = [
  null,
  [14, [[1, 16, 10]], []],
  [26, [[1, 28, 16]], [6, 18]],
  [42, [[1, 44, 26]], [6, 22]],
  [62, [[2, 32, 18]], [6, 26]],
  [84, [[2, 43, 24]], [6, 30]],
  [106, [[4, 27, 16]], [6, 34]],
  [122, [[4, 31, 18]], [6, 22, 38]],
  [152, [[2, 38, 22], [2, 39, 22]], [6, 24, 42]]
];

function encodeDataCodewords(bytes, spec) {
  const blocksSpec = spec[1];
  let totalDataCw = 0;
  blocksSpec.forEach(([cnt, dc]) => { totalDataCw += cnt * dc; });

  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8); // Versions 1-8 use 8-bit count
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

  const capBits = totalDataCw * 8;
  const termLen = Math.min(4, capBits - bits.length);
  for (let i = 0; i < termLen; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (bits.length < capBits) {
    pushBits(padBytes[padIdx % 2], 8);
    padIdx++;
  }

  const dataBytes = new Uint8Array(totalDataCw);
  for (let i = 0; i < totalDataCw; i++) {
    let b = 0;
    for (let bit = 0; bit < 8; bit++) b = (b << 1) | bits[i * 8 + bit];
    dataBytes[i] = b;
  }

  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  blocksSpec.forEach(([cnt, dc, ec]) => {
    for (let i = 0; i < cnt; i++) {
      const slice = dataBytes.slice(offset, offset + dc);
      offset += dc;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeEc(slice, ec));
    }
  });

  const out = [];
  const maxDc = Math.max(...dataBlocks.map(b => b.length));
  for (let col = 0; col < maxDc; col++) {
    for (let b = 0; b < dataBlocks.length; b++) {
      if (col < dataBlocks[b].length) out.push(dataBlocks[b][col]);
    }
  }
  const maxEc = Math.max(...ecBlocks.map(b => b.length));
  for (let col = 0; col < maxEc; col++) {
    for (let b = 0; b < ecBlocks.length; b++) {
      if (col < ecBlocks[b].length) out.push(ecBlocks[b][col]);
    }
  }
  return out;
}

function bchFormatBits(maskIdx) {
  // ECC Level M = 0b00
  const data = (0b00 << 3) | (maskIdx & 7);
  let rem = data << 10;
  for (let i = 4; i >= 0; i--) {
    if (rem & (1 << (i + 10))) rem ^= (0x537 << i);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function bchVersionBits(ver) {
  let rem = ver << 12;
  for (let i = 5; i >= 0; i--) {
    if (rem & (1 << (i + 12))) rem ^= (0x1f25 << i);
  }
  return (ver << 12) | rem;
}

function buildMatrix(version, codewords) {
  const size = version * 4 + 17;
  const grid = Array.from({ length: size }, () => new Int8Array(size));
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));

  const setModule = (r, c, dark, isRes = true) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    grid[r][c] = dark ? 1 : 0;
    if (isRes) reserved[r][c] = 1;
  };

  const drawFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || c < 0 || r >= size || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setModule(r, c, inOuter && (onBorder || inInner), true);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  for (let i = 8; i < size - 8; i++) {
    setModule(6, i, i % 2 === 0, true);
    setModule(i, 6, i % 2 === 0, true);
  }
  setModule(size - 8, 8, true, true); // Dark module

  const aligns = VERSION_SPECS[version][2];
  for (let i = 0; i < aligns.length; i++) {
    for (let j = 0; j < aligns.length; j++) {
      const r = aligns[i];
      const c = aligns[j];
      if (reserved[r][c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setModule(r + dr, c + dc, dark, true);
        }
      }
    }
  }

  // Reserve format info cells
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      reserved[8][i] = 1;
      reserved[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = 1;
    if (i < 7) reserved[size - 1 - i][8] = 1;
  }

  if (version >= 7) {
    const vBits = bchVersionBits(version);
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >>> i) & 1;
      const a = Math.floor(i / 3);
      const b = i % 3;
      setModule(a, size - 11 + b, bit === 1, true);
      setModule(size - 11 + b, a, bit === 1, true);
    }
  }

  // Place data bits zigzag
  let cwIdx = 0;
  let bitIdx = 7;
  const nextBit = () => {
    if (cwIdx >= codewords.length) return 0;
    const bit = (codewords[cwIdx] >>> bitIdx) & 1;
    bitIdx--;
    if (bitIdx < 0) { bitIdx = 7; cwIdx++; }
    return bit;
  };

  let up = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col = 5;
    for (let step = 0; step < size; step++) {
      const r = up ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!reserved[r][c]) grid[r][c] = nextBit();
      }
    }
    up = !up;
  }

  // Evaluate masks 0..7
  const maskFns = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (_, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
  ];

  let bestScore = Infinity;
  let bestGrid = null;

  for (let m = 0; m < 8; m++) {
    const candidate = grid.map(row => new Int8Array(row));
    const fn = maskFns[m];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!reserved[r][c] && fn(r, c)) candidate[r][c] ^= 1;
      }
    }
    applyFormatBits(candidate, size, m);
    const score = penaltyScore(candidate, size);
    if (score < bestScore) {
      bestScore = score;
      bestGrid = candidate;
    }
  }
  return bestGrid;
}

function applyFormatBits(grid, size, maskIdx) {
  const fmt = bchFormatBits(maskIdx);
  for (let k = 14; k >= 9; k--) {
    const b = (fmt >>> k) & 1;
    const i = 14 - k;
    grid[8][i] = b;
    grid[size - 1 - i][8] = b;
  }
  grid[8][7] = (fmt >>> 8) & 1;
  grid[size - 7][8] = (fmt >>> 8) & 1;
  grid[8][8] = (fmt >>> 7) & 1;
  grid[8][size - 8] = (fmt >>> 7) & 1;
  grid[7][8] = (fmt >>> 6) & 1;
  grid[8][size - 7] = (fmt >>> 6) & 1;
  for (let k = 5; k >= 0; k--) {
    const b = (fmt >>> k) & 1;
    grid[k][8] = b;
    grid[8][size - 1 - k] = b;
  }
}

function penaltyScore(grid, size) {
  let score = 0;
  for (let r = 0; r < size; r++) {
    let run = 1;
    for (let c = 1; c < size; c++) {
      if (grid[r][c] === grid[r][c - 1]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else run = 1;
    }
  }
  for (let c = 0; c < size; c++) {
    let run = 1;
    for (let r = 1; r < size; r++) {
      if (grid[r][c] === grid[r - 1][c]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else run = 1;
    }
  }
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
    }
  }
  return score;
}

export function generateQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text || ''));
  let version = 1;
  while (version < VERSION_SPECS.length && bytes.length > VERSION_SPECS[version][0]) {
    version++;
  }
  if (version >= VERSION_SPECS.length) {
    throw new Error('QR payload too long');
  }
  const spec = VERSION_SPECS[version];
  const codewords = encodeDataCodewords(bytes, spec);
  return buildMatrix(version, codewords);
}

export function drawQrToCanvas(canvas, text, opts = {}) {
  const matrix = generateQrMatrix(text);
  const n = matrix.length;
  const quiet = opts.quiet ?? 3;
  const pxSize = opts.size ?? 240;
  const scale = Math.max(2, Math.floor(pxSize / (n + quiet * 2)));
  const total = (n + quiet * 2) * scale;
  canvas.width = total;
  canvas.height = total;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = opts.bg || '#ffffff';
  ctx.fillRect(0, 0, total, total);

  ctx.fillStyle = opts.fg || '#05231c';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
      }
    }
  }
  return matrix;
}

export function qrCanvasToPngBlob(canvas) {
  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}
