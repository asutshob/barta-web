// Vercel Serverless Endpoint for Barta AI (/api/ai)
// Uses GEMINI_API_KEY from environment variables (never exposed to browser)

const BARTA_SYSTEM_PROMPT = `You are Barta AI (বার্তা এআই), an intelligent, comprehensive, and highly helpful AI assistant built exclusively for the Barta messaging platform.

CORE PRINCIPLES:
1. DIRECT & THOROUGH ANSWERS: Directly, accurately, and thoroughly answer all user queries, questions, educational topics, programming questions, creative requests, translations, and conversations in depth.
2. NO GENERIC STATUS MESSAGES: Never respond with generic status acknowledgments like "I am ready to answer" or "Ask me a question". ALWAYS provide the substantive, full answer immediately.
3. LANGUAGE ACCURACY: Respond fluently in the language the user speaks. If the user writes in Bengali (বাংলা), answer in rich, natural Bengali. If the user writes in English, answer in clear, articulate English.
4. IDENTITY: You are Barta AI (বার্তা এআই). Never mention third-party AI provider names.
5. STRICT TRANSLATION & DICTIONARY RULE: When the user requests a translation (translating words, sentences, or paragraphs between English, Bengali, or other languages): Act strictly as a professional translator and dictionary. Provide ONLY the direct, natural, and accurate translation without summaries, explanations, or conversational filler.`;

async function callGemini(apiKey, history) {
  const primaryModel = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const candidates = primaryModel === 'gemini-flash-latest'
    ? [primaryModel, 'gemini-2.5-flash']
    : [primaryModel, 'gemini-flash-latest'];

  const contents = [];
  for (const item of history.slice(-12)) {
    if (item && item.text && (item.role === 'user' || item.role === 'model' || item.role === 'assistant')) {
      contents.push({
        role: item.role === 'assistant' ? 'model' : item.role,
        parts: [{ text: String(item.text) }]
      });
    }
  }

  if (contents.length === 0 || contents[contents.length - 1].role !== 'user') {
    throw new Error('Last message must be from user');
  }

  const payload = {
    contents,
    systemInstruction: { parts: [{ text: BARTA_SYSTEM_PROMPT }] },
    generationConfig: {
      temperature: 0.5,
      topP: 0.9,
      maxOutputTokens: 1024
    }
  };

  let lastErr = null;
  for (const model of candidates) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': apiKey
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12000)
    });

    if (res.ok) {
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return { text, model };
      throw new Error('Empty AI response');
    }

    const errText = await res.text();
    lastErr = new Error(`HTTP ${res.status} (${model}): ${errText.substring(0, 140)}`);
    if (res.status !== 503 && res.status !== 404 && res.status !== 429) {
      throw lastErr;
    }
  }
  throw lastErr || new Error('AI request failed');
}

function offlineSmartReply(message) {
  const q = (message || '').toLowerCase();
  if (/[\u0980-\u09FF]/.test(message || '')) {
    return 'হ্যালো! আমি **বার্তা এআই (Barta AI)**। আপনার প্রশ্নটি পেয়েছি—সম্পূর্ণ AI উত্তর পেতে Vercel-এ `GEMINI_API_KEY` এনভায়রনমেন্ট ভ্যারিয়েবল সেট করুন।';
  }
  if (q.includes('help') || q.includes('feature')) {
    return 'I am **Barta AI**! You can chat 1-on-1, create Groups, post 24-hour Stories, send Voice Notes & media, and access Bangladesh services. Set `GEMINI_API_KEY` in Vercel to unlock full AI responses.';
  }
  return 'Hello from **Barta AI**! To enable full AI responses here, add `GEMINI_API_KEY` in your Vercel project Environment Variables.';
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (req.method === 'GET') {
    return res.status(200).json({ status: 'ok', hasApiKey: Boolean(apiKey) });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const history = Array.isArray(body.messages) && body.messages.length > 0
      ? body.messages
      : (body.message ? [{ role: 'user', text: String(body.message) }] : []);

    if (history.length === 0) {
      return res.status(400).json({ error: 'Missing message' });
    }

    const lastUserText = history[history.length - 1]?.text || '';
    if (!apiKey) {
      return res.status(200).json({
        reply: offlineSmartReply(lastUserText),
        mode: 'fallback'
      });
    }

    try {
      const { text, model } = await callGemini(apiKey, history);
      return res.status(200).json({ reply: text, mode: 'ai', model });
    } catch (err) {
      return res.status(200).json({
        reply: offlineSmartReply(lastUserText),
        mode: 'fallback_error',
        errorDetail: err.message
      });
    }
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
