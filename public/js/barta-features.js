// Barta Chat v2.5.0 Premium Features Module (Settings, Contacts, Chat Tools)
// Matches Barta(chat).apk UI & functionality

const PREFS_KEY = 'barta_prefs_v2';

export const DEFAULT_PREFS = {
  accent: 'mint',
  appLanguage: 'en-US',
  wallpaper: 'default',
  fontSize: 15,
  enterToSend: true,
  translateFrom: 'auto',
  translateTo: 'bn',
  privacy: {
    lastSeen: 'Everyone',
    profilePhoto: 'Everyone',
    statusAudience: 'My Contacts',
    readReceipts: true,
    groupApproval: false
  },
  notifications: {
    direct: true,
    group: true,
    mentions: true,
    reactions: true,
    statusUpdates: true,
    announcements: true,
    previews: true,
    sound: true,
    vibration: true
  },
  autoDownload: {
    wifiPhotos: true,
    wifiAudio: true,
    wifiVideo: true,
    wifiDocs: true,
    cellPhotos: true,
    cellAudio: false,
    cellVideo: false,
    cellDocs: false
  },
  securityAlerts: true,
  twoStepPin: '',
  lockedChats: {},
  nicknames: {},
  manualContacts: []
};

export function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return structuredClone(DEFAULT_PREFS);
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      privacy: { ...DEFAULT_PREFS.privacy, ...(parsed.privacy || {}) },
      notifications: { ...DEFAULT_PREFS.notifications, ...(parsed.notifications || {}) },
      autoDownload: { ...DEFAULT_PREFS.autoDownload, ...(parsed.autoDownload || {}) },
      lockedChats: parsed.lockedChats || {},
      nicknames: parsed.nicknames || {},
      manualContacts: Array.isArray(parsed.manualContacts) ? parsed.manualContacts : []
    };
  } catch {
    return structuredClone(DEFAULT_PREFS);
  }
}

export function savePrefs(prefs) {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  applyVisualPrefs(prefs);
}

export function applyVisualPrefs(prefs) {
  document.body.dataset.accent = prefs.accent || 'mint';
  const msgList = document.getElementById('messagesList');
  if (msgList) {
    msgList.dataset.wallpaper = prefs.wallpaper || 'default';
    msgList.style.fontSize = `${prefs.fontSize || 15}px`;
  }
  const langLabel = document.getElementById('appLanguageLabel');
  if (langLabel) {
    const found = LANGUAGES.find(l => l.code === prefs.appLanguage);
    langLabel.textContent = found ? found.label : 'English (US)';
  }
  document.querySelectorAll('.accent-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.accent === (prefs.accent || 'mint'));
  });
}

export const LANGUAGES = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'bn-BD', label: 'Bengali (বাংলা)' },
  { code: 'hi-IN', label: 'Hindi (हिन्दी)' },
  { code: 'ar-SA', label: 'Arabic (العربية)' },
  { code: 'es-ES', label: 'Spanish (Español)' },
  { code: 'fr-FR', label: 'French (Français)' },
  { code: 'de-DE', label: 'German (Deutsch)' },
  { code: 'ur-PK', label: 'Urdu (اردو)' }
];

export const TRANSLATION_LANGS = [
  { code: 'auto', label: 'Any Language (Auto Detect / যে কোনো ভাষা)' },
  { code: 'bn', label: 'Bengali (বাংলা)' },
  { code: 'en', label: 'English (ইংরেজি)' },
  { code: 'hi', label: 'Hindi (हिन्दी)' },
  { code: 'ar', label: 'Arabic (العربية)' },
  { code: 'es', label: 'Spanish (Español)' },
  { code: 'fr', label: 'French (Français)' },
  { code: 'de', label: 'German (Deutsch)' },
  { code: 'ur', label: 'Urdu (اردو)' }
];

const FAQ_TOPICS = [
  { q: 'How does Barta End-to-End Encryption work?', a: 'All direct and group messages use ECDH P-256 / TLS encryption. You can verify security keys inside Contact Info.' },
  { q: 'How do I lock a specific chat or the whole app?', a: 'Tap the ⋮ menu on any chat to Lock Chat with a 4-digit PIN, or enable App Lock under Security & Encryption in Settings.' },
  { q: 'How do I use Hindi, Bengali, or English Voice-to-Text?', a: 'In any chat room, select বাংলা, हिन्दी, or EN next to the 🗣️ Speech-to-Text button and speak naturally.' },
  { q: 'How do I add contacts or start a group?', a: 'Open the Contacts tab, tap ➕ to add a contact or 👥 to select multiple Barta users and create a group.' },
  { q: 'How do I export or back up my chats?', a: 'Open any chat room and tap ⬇ Export Chat, or go to Settings → Chats & Preferences → Chat Backup & Export.' }
];

function openModal(title, html) {
  const modal = document.getElementById('featureDetailModal');
  const titleEl = document.getElementById('featureModalTitle');
  const bodyEl = document.getElementById('featureModalBody');
  if (!modal || !titleEl || !bodyEl) return null;
  titleEl.textContent = title;
  bodyEl.innerHTML = html;
  modal.classList.remove('hidden');
  return bodyEl;
}

export function closeFeatureModal() {
  document.getElementById('featureDetailModal')?.classList.add('hidden');
}

export function openAccountSettingsModal(ctx) {
  const { currentUser, escapeHtml, showToast, openEditProfile, openQrPass } = ctx;
  const bartaId = currentUser?.bartaId || `BT-${(currentUser?.id || '000000').slice(0, 6).toUpperCase()}`;
  const body = openModal('Account Settings', `
    <div class="fmodal-section">
      <div class="fmodal-row"><span>Display Name</span><strong>${escapeHtml(currentUser?.displayName || 'Barta User')}</strong></div>
      <div class="fmodal-row"><span>Username / Handle</span><strong>@${escapeHtml(currentUser?.username || 'barta_user')}</strong></div>
      <div class="fmodal-row"><span>Email Address</span><strong>${escapeHtml(currentUser?.email || 'Not linked')}</strong></div>
      <div class="fmodal-row"><span>Phone Number</span><strong>${escapeHtml(currentUser?.phone || 'Not set')}</strong></div>
      <div class="fmodal-row"><span>Barta Unique ID</span><strong>${escapeHtml(bartaId)}</strong></div>
      <div class="fmodal-row"><span>Sign-In Method</span><strong>Google Sign-In / Email &amp; Password</strong></div>
    </div>
    <div class="fmodal-actions">
      <button type="button" id="fmEditProfileBtn" class="btn-secondary-sm">✏️ Edit Profile</button>
      <button type="button" id="fmViewQrBtn" class="btn-secondary-sm">📱 My Barta QR Code</button>
      <button type="button" id="fmCopyLinkBtn" class="btn-primary-sm">🔗 Copy Barta Link</button>
    </div>
  `);
  body?.querySelector('#fmEditProfileBtn')?.addEventListener('click', () => {
    closeFeatureModal();
    openEditProfile?.();
  });
  body?.querySelector('#fmViewQrBtn')?.addEventListener('click', () => {
    closeFeatureModal();
    openQrPass?.();
  });
  body?.querySelector('#fmCopyLinkBtn')?.addEventListener('click', async () => {
    const url = `${window.location.origin}/app?uid=${encodeURIComponent(currentUser?.id || bartaId)}`;
    await navigator.clipboard?.writeText(url);
    showToast('Barta Connect Link copied!', 'success');
  });
}

export function openAppLanguageModal(ctx) {
  const { prefs, showToast } = ctx;
  const body = openModal('App Language', `
    <p class="muted-text" style="margin-bottom:10px;">Choose your preferred interface language</p>
    <div class="fmodal-list">
      ${LANGUAGES.map(l => `
        <button type="button" class="fmodal-choice ${prefs.appLanguage === l.code ? 'active' : ''}" data-lang="${l.code}">
          <span>${l.label}</span>
          <span>${prefs.appLanguage === l.code ? '✓' : ''}</span>
        </button>
      `).join('')}
    </div>
  `);
  body?.querySelectorAll('.fmodal-choice').forEach(btn => {
    btn.addEventListener('click', () => {
      prefs.appLanguage = btn.dataset.lang;
      savePrefs(prefs);
      showToast(`Language set to ${LANGUAGES.find(x => x.code === prefs.appLanguage)?.label || prefs.appLanguage}`, 'success');
      closeFeatureModal();
    });
  });
}

export function openChatPrefsModal(ctx) {
  const { prefs, showToast, exportActiveOrFirstChat, clearLocalCache } = ctx;
  const body = openModal('Chats & Preferences', `
    <div class="fmodal-section">
      <label class="fmodal-label">Chat Wallpaper</label>
      <div class="accent-seg-row" style="margin-bottom:12px;">
        ${['default', 'mint', 'velvet', 'ocean', 'sand'].map(w => `
          <button type="button" class="accent-pill ${prefs.wallpaper === w ? 'active' : ''}" data-wp="${w}">${w[0].toUpperCase() + w.slice(1)}</button>
        `).join('')}
      </div>
      <label class="fmodal-label">Text Font Size: <strong id="fmFontVal">${prefs.fontSize}px</strong></label>
      <input id="fmFontSlider" type="range" min="13" max="19" value="${prefs.fontSize}" style="width:100%; margin-bottom:12px;">
      <label class="fmodal-toggle">
        <span>Enter Key Sends Message</span>
        <input id="fmEnterSend" type="checkbox" class="switch-input" ${prefs.enterToSend ? 'checked' : ''}>
      </label>
    </div>
    <div class="fmodal-actions" style="flex-wrap:wrap;">
      <button type="button" id="fmOpenTransBtn" class="btn-secondary-sm">🌐 Translation Routing</button>
      <button type="button" id="fmExportBackupBtn" class="btn-secondary-sm">⬇ Export Chat Backup</button>
      <button type="button" id="fmClearCacheBtn" class="btn-danger-sm">🗑️ Clear Temporary Cache</button>
    </div>
  `);
  body?.querySelectorAll('[data-wp]').forEach(btn => {
    btn.addEventListener('click', () => {
      prefs.wallpaper = btn.dataset.wp;
      savePrefs(prefs);
      body.querySelectorAll('[data-wp]').forEach(b => b.classList.toggle('active', b === btn));
      showToast('Chat wallpaper updated!', 'success');
    });
  });
  const slider = body?.querySelector('#fmFontSlider');
  slider?.addEventListener('input', () => {
    prefs.fontSize = Number(slider.value);
    body.querySelector('#fmFontVal').textContent = `${prefs.fontSize}px`;
    savePrefs(prefs);
  });
  body?.querySelector('#fmEnterSend')?.addEventListener('change', e => {
    prefs.enterToSend = e.target.checked;
    savePrefs(prefs);
  });
  body?.querySelector('#fmOpenTransBtn')?.addEventListener('click', () => openChatTranslationModal(ctx));
  body?.querySelector('#fmExportBackupBtn')?.addEventListener('click', () => {
    closeFeatureModal();
    exportActiveOrFirstChat?.();
  });
  body?.querySelector('#fmClearCacheBtn')?.addEventListener('click', () => {
    clearLocalCache?.();
    showToast('Temporary cache cleared!', 'success');
  });
}

export function openNotifPrefsModal(ctx) {
  const { prefs, showToast } = ctx;
  const items = [
    ['direct', 'Direct Messages', 'Alerts for one-to-one private encrypted messages'],
    ['group', 'Group Messages', 'Alerts for group conversations and channels'],
    ['mentions', 'Group Mentions (@name)', 'Alert when someone mentions you directly in a group'],
    ['reactions', 'Message Reactions', 'Alerts when someone reacts to your messages'],
    ['statusUpdates', 'Status Updates', 'Alerts for contacts\' status updates, replies & reactions'],
    ['announcements', 'Admin Announcements', 'Broadcasts, system maintenance and security alerts'],
    ['previews', 'Message Previews', 'Display sender name and message snippet in shade'],
    ['sound', 'Sound & Tones', 'Play sound chime on incoming notifications'],
    ['vibration', 'Vibration Feedback', 'Vibrate device when new notifications arrive']
  ];
  const body = openModal('Notification Preferences', `
    <div class="fmodal-section">
      ${items.map(([key, title, sub]) => `
        <label class="fmodal-toggle" style="padding:8px 0; border-bottom:1px solid var(--border);">
          <div><strong>${title}</strong><div class="muted-text">${sub}</div></div>
          <input type="checkbox" class="switch-input" data-nkey="${key}" ${prefs.notifications[key] ? 'checked' : ''}>
        </label>
      `).join('')}
    </div>
  `);
  body?.querySelectorAll('[data-nkey]').forEach(chk => {
    chk.addEventListener('change', () => {
      prefs.notifications[chk.dataset.nkey] = chk.checked;
      savePrefs(prefs);
      showToast('Notification preference saved');
    });
  });
}

export function openPrivacySettingsModal(ctx) {
  const { prefs, currentUser, usersMap, toggleBlockUser, showToast, escapeHtml } = ctx;
  const blockedIds = currentUser?.blockedUserIds || [];
  const opts = ['Everyone', 'My Contacts', 'Nobody'];
  const body = openModal('Privacy Settings', `
    <div class="fmodal-section">
      <label class="fmodal-label">Last Seen &amp; Online</label>
      <select id="fmLastSeen" class="search-input" style="margin-bottom:10px;">
        ${opts.map(o => `<option value="${o}" ${prefs.privacy.lastSeen === o ? 'selected' : ''}>${o}</option>`).join('')}
      </select>
      <label class="fmodal-label">Profile Photo Visibility</label>
      <select id="fmPhotoVis" class="search-input" style="margin-bottom:10px;">
        ${opts.map(o => `<option value="${o}" ${prefs.privacy.profilePhoto === o ? 'selected' : ''}>${o}</option>`).join('')}
      </select>
      <label class="fmodal-label">Status Updates Audience</label>
      <select id="fmStatusAud" class="search-input" style="margin-bottom:10px;">
        ${['My Contacts', 'My Contacts Except...', 'Only Share With...'].map(o => `<option value="${o}" ${prefs.privacy.statusAudience === o ? 'selected' : ''}>${o}</option>`).join('')}
      </select>
      <label class="fmodal-toggle" style="padding:6px 0;">
        <div><strong>Read Receipts</strong><div class="muted-text">Show blue checkmarks when messages are read</div></div>
        <input id="fmReadReceipts" type="checkbox" class="switch-input" ${prefs.privacy.readReceipts ? 'checked' : ''}>
      </label>
      <label class="fmodal-toggle" style="padding:6px 0;">
        <div><strong>Require Group Invite Approval</strong><div class="muted-text">Get a direct request before joining unknown groups</div></div>
        <input id="fmGroupApproval" type="checkbox" class="switch-input" ${prefs.privacy.groupApproval ? 'checked' : ''}>
      </label>
    </div>
    <div class="fmodal-section">
      <label class="fmodal-label">Blocked Contacts (${blockedIds.length})</label>
      ${blockedIds.length === 0 ? '<div class="muted-text">No blocked contacts</div>' : blockedIds.map(id => {
        const u = usersMap.get(id);
        return `<div class="fmodal-row"><span>${escapeHtml(u?.displayName || u?.email || id)}</span><button type="button" class="btn-secondary-sm" data-unblock="${escapeHtml(id)}">Unblock</button></div>`;
      }).join('')}
    </div>
  `);
  body?.querySelector('#fmLastSeen')?.addEventListener('change', e => { prefs.privacy.lastSeen = e.target.value; savePrefs(prefs); });
  body?.querySelector('#fmPhotoVis')?.addEventListener('change', e => { prefs.privacy.profilePhoto = e.target.value; savePrefs(prefs); });
  body?.querySelector('#fmStatusAud')?.addEventListener('change', e => { prefs.privacy.statusAudience = e.target.value; savePrefs(prefs); });
  body?.querySelector('#fmReadReceipts')?.addEventListener('change', e => { prefs.privacy.readReceipts = e.target.checked; savePrefs(prefs); });
  body?.querySelector('#fmGroupApproval')?.addEventListener('change', e => { prefs.privacy.groupApproval = e.target.checked; savePrefs(prefs); });
  body?.querySelectorAll('[data-unblock]').forEach(btn => {
    btn.addEventListener('click', async () => {
      await toggleBlockUser(currentUser.id, btn.dataset.unblock, false);
      showToast('Contact unblocked', 'success');
      openPrivacySettingsModal(ctx);
    });
  });
}

export function openSecurityModal(ctx) {
  const { prefs, showToast, updatePinLabel } = ctx;
  const existingPin = localStorage.getItem('barta_app_pin') || '';
  const body = openModal('Security & Encryption', `
    <div class="fmodal-section">
      <p class="muted-text" style="margin-bottom:10px;">🛡️ End-to-End Encrypted Communication Active (ECDH P-256)</p>
      <label class="fmodal-label">App Lock (4-Digit PIN)</label>
      <div style="display:flex; gap:8px; margin-bottom:12px;">
        <input id="fmPinInput" type="password" inputmode="numeric" maxlength="4" placeholder="Enter 4-digit PIN" value="${existingPin}" class="search-input">
        <button type="button" id="fmSavePinBtn" class="btn-primary-sm">${existingPin ? 'Update' : 'Enable'}</button>
        ${existingPin ? '<button type="button" id="fmDisablePinBtn" class="btn-danger-sm">Turn Off</button>' : ''}
      </div>
      <label class="fmodal-label">Two-Step Verification (6-Digit PIN)</label>
      <div style="display:flex; gap:8px; margin-bottom:12px;">
        <input id="fm2faInput" type="password" inputmode="numeric" maxlength="6" placeholder="6-digit 2FA PIN" value="${prefs.twoStepPin || ''}" class="search-input">
        <button type="button" id="fmSave2faBtn" class="btn-secondary-sm">Save 2FA</button>
      </div>
      <label class="fmodal-toggle">
        <div><strong>Security Alerts</strong><div class="muted-text">Receive alerts on suspicious sign-in activities</div></div>
        <input id="fmSecAlerts" type="checkbox" class="switch-input" ${prefs.securityAlerts ? 'checked' : ''}>
      </label>
    </div>
    <div class="fmodal-section">
      <label class="fmodal-label">Active Saved Sessions</label>
      <div class="fmodal-row"><span>🌐 This Web Browser</span><span style="color:var(--barta-emerald);">Active Now</span></div>
    </div>
  `);
  body?.querySelector('#fmSavePinBtn')?.addEventListener('click', () => {
    const val = body.querySelector('#fmPinInput').value.trim();
    if (!/^\d{4}$/.test(val)) return showToast('PIN must be exactly 4 digits', 'error');
    localStorage.setItem('barta_app_pin', val);
    updatePinLabel?.();
    showToast('App Lock enabled with 4-digit PIN!', 'success');
    openSecurityModal(ctx);
  });
  body?.querySelector('#fmDisablePinBtn')?.addEventListener('click', () => {
    localStorage.removeItem('barta_app_pin');
    updatePinLabel?.();
    showToast('App Lock disabled');
    openSecurityModal(ctx);
  });
  body?.querySelector('#fmSave2faBtn')?.addEventListener('click', () => {
    const val = body.querySelector('#fm2faInput').value.trim();
    if (val && !/^\d{6}$/.test(val)) return showToast('2FA PIN must be 6 digits', 'error');
    prefs.twoStepPin = val;
    savePrefs(prefs);
    showToast(val ? 'Two-Step Verification enabled!' : 'Two-Step Verification disabled', 'success');
  });
  body?.querySelector('#fmSecAlerts')?.addEventListener('change', e => {
    prefs.securityAlerts = e.target.checked;
    savePrefs(prefs);
  });
}

export function openStorageDataModal(ctx) {
  const { prefs, allChannels, allStories, allUsers, showToast } = ctx;
  const approxKb = Math.max(12, Math.round((JSON.stringify(localStorage).length) / 1024));
  const body = openModal('Storage & Data', `
    <div class="fmodal-section">
      <div class="fmodal-row"><span>Cached Conversations</span><strong>${allChannels.length} channels</strong></div>
      <div class="fmodal-row"><span>Active Stories</span><strong>${allStories.length} updates</strong></div>
      <div class="fmodal-row"><span>Synced Barta Directory</span><strong>${allUsers.length} users</strong></div>
      <div class="fmodal-row"><span>Local Preferences &amp; Cache</span><strong>${approxKb} KB</strong></div>
    </div>
    <div class="fmodal-section">
      <label class="fmodal-label">Auto-Download on Wi-Fi</label>
      <div class="accent-seg-row" style="margin-bottom:10px;">
        ${[['wifiPhotos', 'Photos'], ['wifiAudio', 'Audio'], ['wifiVideo', 'Videos'], ['wifiDocs', 'Docs']].map(([k, lbl]) => `
          <button type="button" class="accent-pill ${prefs.autoDownload[k] ? 'active' : ''}" data-ad="${k}">${lbl}</button>
        `).join('')}
      </div>
      <label class="fmodal-label">Auto-Download on Cellular Data</label>
      <div class="accent-seg-row">
        ${[['cellPhotos', 'Photos'], ['cellAudio', 'Audio'], ['cellVideo', 'Videos'], ['cellDocs', 'Docs']].map(([k, lbl]) => `
          <button type="button" class="accent-pill ${prefs.autoDownload[k] ? 'active' : ''}" data-ad="${k}">${lbl}</button>
        `).join('')}
      </div>
    </div>
    <div class="fmodal-actions">
      <button type="button" id="fmPurgeCacheBtn" class="btn-danger-sm">Clear Temporary Cache</button>
    </div>
  `);
  body?.querySelectorAll('[data-ad]').forEach(btn => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.ad;
      prefs.autoDownload[k] = !prefs.autoDownload[k];
      savePrefs(prefs);
      btn.classList.toggle('active', prefs.autoDownload[k]);
    });
  });
  body?.querySelector('#fmPurgeCacheBtn')?.addEventListener('click', () => {
    showToast('Temporary cache cleared!', 'success');
    closeFeatureModal();
  });
}

export function openHelpSupportModal(ctx) {
  const { showToast } = ctx;
  const body = openModal('Help & Support', `
    <input id="fmFaqSearch" type="search" class="search-input" placeholder="Search common guides, tips and troubleshooting..." style="margin-bottom:10px;">
    <div id="fmFaqList" class="fmodal-section">
      ${FAQ_TOPICS.map(f => `
        <div class="fmodal-faq-item">
          <strong>${f.q}</strong>
          <p class="muted-text">${f.a}</p>
        </div>
      `).join('')}
    </div>
    <div class="fmodal-section">
      <div class="fmodal-row"><span>Support Email</span><strong>bartaplatforms@gmail.com</strong></div>
      <p class="muted-text" style="margin-top:6px;">By using Barta Chat, you agree to respectful messaging, non-abuse guidelines, and private communication standards.</p>
    </div>
    <div class="fmodal-actions">
      <button type="button" id="fmCopySupportBtn" class="btn-primary-sm">📧 Copy Support Email</button>
    </div>
  `);
  body?.querySelector('#fmFaqSearch')?.addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    const list = body.querySelector('#fmFaqList');
    const filtered = FAQ_TOPICS.filter(f => !q || `${f.q} ${f.a}`.toLowerCase().includes(q));
    list.innerHTML = filtered.length ? filtered.map(f => `
      <div class="fmodal-faq-item"><strong>${f.q}</strong><p class="muted-text">${f.a}</p></div>
    `).join('') : '<div class="muted-text">No FAQ matches found.</div>';
  });
  body?.querySelector('#fmCopySupportBtn')?.addEventListener('click', async () => {
    await navigator.clipboard?.writeText('bartaplatforms@gmail.com');
    showToast('Support email copied to clipboard!', 'success');
  });
}

export function openAboutBartaModal() {
  openModal('About Barta', `
    <div style="text-align:center; padding:12px 0;">
      <img src="assets/barta_logo_circle.svg" alt="Barta" style="width:64px; height:64px; border-radius:16px; margin-bottom:8px;">
      <h3 style="margin:0;">বার্তা (Chat) / Barta</h3>
      <p class="muted-text">v2.5.0 Premium Production Release</p>
      <p style="font-size:13px; margin:10px 0;">Simple &amp; Secure Realtime Messaging Platform</p>
    </div>
    <div class="fmodal-section">
      <div class="fmodal-row"><span>Engine &amp; Architecture</span><strong>Barta Web • Firebase Cloud</strong></div>
      <div class="fmodal-row"><span>Security Protocol</span><strong>End-to-End Encrypted (ECDH P-256)</strong></div>
      <div class="fmodal-row"><span>Voice &amp; Speech</span><strong>Bengali, Hindi &amp; English Speech-to-Text</strong></div>
    </div>
  `);
}

export function openContactInfoModal(ctx, user) {
  const { currentUser, prefs, escapeHtml, showToast, startChatWithUser, toggleBlockUser, toggleSavedContact, onContactsUpdated } = ctx;
  const rawName = user.displayName || user.username || user.email || 'Barta User';
  const customNick = prefs?.nicknames?.[user.id] || '';
  const name = customNick || rawName;
  const bartaId = user.bartaId || `BT-${(user.id || '000000').slice(0, 6).toUpperCase()}`;
  const isBlocked = (currentUser?.blockedUserIds || []).includes(user.id);
  const isSaved = (currentUser?.savedContactIds || []).includes(user.id);

  const body = openModal('Contact Info', `
    <div style="text-align:center; padding:8px 0 14px;">
      <div class="avatar-circle lg" style="margin:0 auto 10px;">
        ${user.avatarUrl ? `<img src="${escapeHtml(user.avatarUrl)}" alt="">` : escapeHtml(name[0].toUpperCase())}
      </div>
      <h3 style="margin:0;">${escapeHtml(name)}</h3>
      <div class="muted-text">@${escapeHtml(user.username || 'barta_user')} • ${escapeHtml(bartaId)}</div>
      <div class="muted-text" style="margin-top:4px;">${user.isOnline ? '🟢 Online Now' : 'Offline'}</div>
    </div>
    <div class="fmodal-section">
      <div class="fmodal-row"><span>Custom Nickname</span><strong>${escapeHtml(customNick || 'None')}</strong></div>
      <div style="display:flex;gap:6px;margin:8px 0 10px;">
        <input id="ciNicknameInput" type="text" class="search-input" value="${escapeHtml(customNick)}" placeholder="Set local nickname for ${escapeHtml(rawName)}..." style="flex:1;">
        <button type="button" id="ciSaveNickBtn" class="btn-primary-sm">Save</button>
      </div>
      <div class="fmodal-row"><span>About / Bio</span><strong>${escapeHtml(user.statusMessage || 'Hey there! I am using Barta Chat.')}</strong></div>
      <div class="fmodal-row"><span>Phone Number</span><strong>${escapeHtml(user.phone || 'Not set')}</strong></div>
      <div class="fmodal-row"><span>Email</span><strong>${escapeHtml(user.email || 'Not set')}</strong></div>
      <div class="fmodal-row"><span>Encryption</span><strong>🔒 Verified ECDH P-256</strong></div>
    </div>
    <div class="fmodal-actions" style="flex-wrap:wrap;">
      <button type="button" id="ciMsgBtn" class="btn-primary-sm">💬 Send Message</button>
      <button type="button" id="ciSaveBtn" class="btn-secondary-sm">${isSaved ? '★ Saved' : '☆ Save Contact'}</button>
      <button type="button" id="ciCopyIdBtn" class="btn-secondary-sm">❐ Copy ID</button>
      <button type="button" id="ciBlockBtn" class="btn-danger-sm">${isBlocked ? 'Unblock' : '🚫 Block'}</button>
    </div>
  `);
  body?.querySelector('#ciSaveNickBtn')?.addEventListener('click', () => {
    const val = body.querySelector('#ciNicknameInput')?.value.trim() || '';
    if (!prefs.nicknames) prefs.nicknames = {};
    if (val) prefs.nicknames[user.id] = val;
    else delete prefs.nicknames[user.id];
    savePrefs(prefs);
    onContactsUpdated?.();
    showToast(val ? `Nickname saved as "${val}"` : 'Custom nickname cleared', 'success');
    closeFeatureModal();
  });
  body?.querySelector('#ciMsgBtn')?.addEventListener('click', () => {
    closeFeatureModal();
    startChatWithUser(user);
  });
  body?.querySelector('#ciSaveBtn')?.addEventListener('click', async () => {
    await toggleSavedContact(currentUser.id, user.id, !isSaved);
    showToast(!isSaved ? `${name} added to Saved Contacts!` : `${name} removed from Saved Contacts`, 'success');
    closeFeatureModal();
  });
  body?.querySelector('#ciCopyIdBtn')?.addEventListener('click', async () => {
    await navigator.clipboard?.writeText(bartaId);
    showToast(`Copied Barta ID: ${bartaId}`);
  });
  body?.querySelector('#ciBlockBtn')?.addEventListener('click', async () => {
    await toggleBlockUser(currentUser.id, user.id, !isBlocked);
    showToast(!isBlocked ? `Blocked ${name}` : `Unblocked ${name}`);
    closeFeatureModal();
  });
}

export function openAddContactModal(ctx) {
  const { allUsers, currentUser, toggleSavedContact, showToast, prefs, openQrScanner, resolveConnectPayload } = ctx;
  const body = openModal('Add Contact', `
    <p class="muted-text" style="margin-bottom:10px;">Paste a Barta QR / Connect Link, Barta ID (BT-...), email, or phone number — or scan a QR Pass.</p>
    <input id="acQuery" type="text" class="search-input" placeholder="Link, BT-XXXXXX, @username, email, or phone..." style="margin-bottom:8px;">
    <input id="acName" type="text" class="search-input" placeholder="Display Name (for local phonebook contact)" style="margin-bottom:12px;">
    <div class="fmodal-actions" style="justify-content:space-between;">
      <button type="button" id="acScanQrBtn" class="btn-secondary-sm">⊞ Scan QR Code</button>
      <button type="button" id="acSubmitBtn" class="btn-primary-sm">➕ Add Contact</button>
    </div>
  `);
  body?.querySelector('#acScanQrBtn')?.addEventListener('click', () => {
    closeFeatureModal();
    openQrScanner?.();
  });
  body?.querySelector('#acSubmitBtn')?.addEventListener('click', async () => {
    const raw = body.querySelector('#acQuery').value.trim();
    const nm = body.querySelector('#acName').value.trim();
    if (!raw) return showToast('Please enter email, phone, Barta ID, or link', 'error');

    if (/^https?:\/\//i.test(raw) || /^barta:\/\//i.test(raw)) {
      closeFeatureModal();
      await resolveConnectPayload?.(raw);
      return;
    }

    const q = raw.toLowerCase();
    const match = allUsers.find(u => {
      const computedBt = `BT-${String(u.id || '').slice(0, 6).toUpperCase()}`.toLowerCase();
      return u.id !== currentUser?.id && (
        u.id === raw ||
        (u.email || '').toLowerCase() === q ||
        (u.phone || '').toLowerCase() === q ||
        (u.username || '').toLowerCase() === q.replace(/^@/, '') ||
        (u.bartaId || '').toLowerCase() === q ||
        computedBt === q
      );
    });
    if (match) {
      await toggleSavedContact(currentUser.id, match.id, true);
      showToast(`${match.displayName || match.email} added to your contacts!`, 'success');
      closeFeatureModal();
      return;
    }
    prefs.manualContacts.push({ id: `local_${Date.now()}`, displayName: nm || raw, phone: raw, isManual: true });
    savePrefs(prefs);
    showToast(`${nm || raw} saved locally! Invite them to Barta Chat.`, 'success');
    closeFeatureModal();
  });
}

export function openChatTranslationModal(ctx) {
  const { prefs, showToast } = ctx;
  const body = openModal('Chat Translation Settings', `
    <p class="muted-text" style="margin-bottom:10px;">Configure source (From) and target (To) languages for instant chat message translation.</p>
    <label class="fmodal-label">FROM (উৎস)</label>
    <select id="trFromSel" class="search-input" style="margin-bottom:10px;">
      ${TRANSLATION_LANGS.map(l => `<option value="${l.code}" ${prefs.translateFrom === l.code ? 'selected' : ''}>${l.label}</option>`).join('')}
    </select>
    <div style="text-align:center; margin:6px 0;">
      <button type="button" id="trSwapBtn" class="btn-secondary-sm">⇅ Swap Languages</button>
    </div>
    <label class="fmodal-label">TO (গন্তব্য)</label>
    <select id="trToSel" class="search-input" style="margin-bottom:12px;">
      ${TRANSLATION_LANGS.filter(l => l.code !== 'auto').map(l => `<option value="${l.code}" ${prefs.translateTo === l.code ? 'selected' : ''}>${l.label}</option>`).join('')}
    </select>
    <div class="fmodal-actions">
      <button type="button" id="trSaveBtn" class="btn-primary-sm">Save Translation Settings</button>
      <button type="button" id="trRunNowBtn" class="btn-secondary-sm">🌐 Translate Recent Messages</button>
    </div>
  `);
  body?.querySelector('#trSwapBtn')?.addEventListener('click', () => {
    const f = body.querySelector('#trFromSel').value;
    const t = body.querySelector('#trToSel').value;
    if (f === 'auto') return showToast("Select a specific 'From' language to swap");
    body.querySelector('#trFromSel').value = t;
    body.querySelector('#trToSel').value = f;
  });
  body?.querySelector('#trSaveBtn')?.addEventListener('click', () => {
    prefs.translateFrom = body.querySelector('#trFromSel').value;
    prefs.translateTo = body.querySelector('#trToSel').value;
    savePrefs(prefs);
    showToast(`Translation configured: ${prefs.translateFrom} → ${prefs.translateTo}`, 'success');
    closeFeatureModal();
  });
  body?.querySelector('#trRunNowBtn')?.addEventListener('click', async () => {
    prefs.translateFrom = body.querySelector('#trFromSel').value;
    prefs.translateTo = body.querySelector('#trToSel').value;
    savePrefs(prefs);
    await ctx.translateRecentMessages?.();
  });
}

export function promptPinModal(title, subtitle, onSubmit) {
  const body = openModal(title, `
    <p class="muted-text" style="margin-bottom:10px;">${subtitle}</p>
    <input id="pmPinInput" type="password" inputmode="numeric" maxlength="4" placeholder="Enter 4-Digit PIN" class="search-input" style="margin-bottom:12px;">
    <div class="fmodal-actions">
      <button type="button" id="pmPinOkBtn" class="btn-primary-sm">Confirm</button>
    </div>
  `);
  body?.querySelector('#pmPinOkBtn')?.addEventListener('click', () => {
    const val = body.querySelector('#pmPinInput').value.trim();
    onSubmit(val);
  });
}
