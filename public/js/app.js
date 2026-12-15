// Barta (Chat) Web Application Controller — 1:1 Android APK UI & Feature Parity
import { auth, onAuthStateChanged } from './firebase-config.js';
import {
  loginWithGoogle,
  completeGoogleRedirect,
  loginWithEmail,
  registerWithEmail,
  resetPassword,
  logoutUser,
  syncUserProfile,
  setPresence,
  updateUserProfile,
  listenAllUsers,
  uploadMediaFile,
  parseBartaConnectPayload,
  fetchUserByIdOrCode,
  listenUserChannels,
  resolveOrCreateDirectChannel,
  createGroupChannel,
  updateChannelFields,
  pinChannelMessage,
  addGroupMembers,
  leaveGroup,
  joinGroupByCode,
  deleteChannel,
  toggleBlockUser,
  toggleSavedContact,
  listenChannelMessages,
  sendChatMessage,
  toggleMessageReaction,
  deleteChatMessage,
  markMessagesRead,
  setTypingStatus,
  listenStories,
  postStatusStory,
  markStoryViewed,
  reactToStory,
  deleteStory,
  listenBroadcasts,
  toMillis
} from './barta-service.js';
import {
  loadPrefs,
  savePrefs,
  applyVisualPrefs,
  closeFeatureModal,
  openAccountSettingsModal,
  openAppLanguageModal,
  openChatPrefsModal,
  openNotifPrefsModal,
  openPrivacySettingsModal,
  openSecurityModal,
  openStorageDataModal,
  openHelpSupportModal,
  openAboutBartaModal,
  openContactInfoModal,
  openAddContactModal,
  openChatTranslationModal,
  promptPinModal
} from './barta-features.js';
import { ico, fingerprintIco, eyeToggleIco, BARTA_LOGO_HTML } from './icons.js';
import { drawQrToCanvas, qrCanvasToPngBlob } from './qr.js';

(function () {
  // --- App State ---
  let prefs = loadPrefs();
  let currentUser = null;
  let allUsers = [];
  let usersMap = new Map();
  let allChannels = [];
  let activeChannelId = null;
  let activeMessages = [];
  let allStories = [];
  let latestBroadcasts = [];
  let chatFilter = 'all';
  let groupFilter = 'all';
  let statusFilter = 'all';
  let contactsFilter = 'all';
  let replyingTo = null;
  let pendingStoryFile = null;
  let selectedStoryColor = '#0D7377';
  let mediaRecorder = null;
  let audioChunks = [];
  let recordTimerInterval = null;
  let recordSeconds = 0;
  let typingTimeout = null;
  let activeAudioPlayer = null;
  let pendingConnectPayload = null;
  let qrScanStream = null;
  let qrScanTimer = null;

  let svGroup = null;
  let svIndex = 0;
  let svTimer = null;

  let unsubUsers = null;
  let unsubChannels = null;
  let unsubMessages = null;
  let unsubStories = null;
  let unsubBroadcasts = null;

  // --- DOM Elements ---
  const toastEl = document.getElementById('toast');
  const pinLockOverlay = document.getElementById('pinLockOverlay');
  const pinUnlockInput = document.getElementById('pinUnlockInput');
  const pinUnlockBtn = document.getElementById('pinUnlockBtn');

  // Auth Screen
  const authScreen = document.getElementById('authScreen');
  const lampCordBtn = document.getElementById('lampCordBtn');
  const lampHintPill = document.getElementById('lampHintPill');
  const lampHintText = document.getElementById('lampHintText');
  const authSubtitleText = document.getElementById('authSubtitleText');
  const tabLoginLbl = document.getElementById('tabLoginLbl');
  const tabSignupLbl = document.getElementById('tabSignupLbl');
  const signInSubmitBtn = document.getElementById('signInSubmitBtn');
  const authError = document.getElementById('authError');
  const signinForm = document.getElementById('signinForm');
  const signupForm = document.getElementById('signupForm');
  const resetForm = document.getElementById('resetForm');
  const loginPassword = document.getElementById('loginPassword');
  const toggleLoginPwd = document.getElementById('toggleLoginPwd');
  const openResetTabBtn = document.getElementById('openResetTabBtn');
  const backToLoginBtn = document.getElementById('backToLoginBtn');
  const googleSignInBtn = document.getElementById('googleSignInBtn');
  const bioQuickBtn = document.getElementById('bioQuickBtn');
  const biometricBtn = document.getElementById('biometricBtn');

  // Main App
  const mainApp = document.getElementById('mainApp');
  const navBtns = document.querySelectorAll('.nav-btn');
  const paneSections = document.querySelectorAll('.pane-section');
  const navUnreadBadge = document.getElementById('navUnreadBadge');

  const broadcastBanner = document.getElementById('broadcastBanner');
  const broadcastText = document.getElementById('broadcastText');
  const dismissBroadcastBtn = document.getElementById('dismissBroadcastBtn');

  // Chats & Groups
  const headerOnlineCount = document.getElementById('headerOnlineCount');
  const chatSearchInput = document.getElementById('chatSearchInput');
  const activeNowStrip = document.getElementById('activeNowStrip');
  const activeNowCountText = document.getElementById('activeNowCountText');
  const chatListContainer = document.getElementById('chatListContainer');
  const newChatBtn = document.getElementById('newChatBtn');

  const groupSearchInput = document.getElementById('groupSearchInput');
  const groupsListContainer = document.getElementById('groupsListContainer');
  const newGroupBtn = document.getElementById('newGroupBtn');

  // Chat Room
  const emptyRoomState = document.getElementById('emptyRoomState');
  const activeRoom = document.getElementById('activeRoom');
  const backToListBtn = document.getElementById('backToListBtn');
  const roomAvatarWrap = document.getElementById('roomAvatarWrap');
  const roomHeaderOnlineDot = document.getElementById('roomHeaderOnlineDot');
  const roomTitle = document.getElementById('roomTitle');
  const roomSubtitle = document.getElementById('roomSubtitle');
  const roomHeaderInfoTrigger = document.getElementById('roomHeaderInfoTrigger');
  const roomMsgSearchBtn = document.getElementById('roomMsgSearchBtn');
  const roomMoreMenuBtn = document.getElementById('roomMoreMenuBtn');
  const roomSearchBar = document.getElementById('roomSearchBar');
  const roomSearchInput = document.getElementById('roomSearchInput');
  const closeRoomSearchBtn = document.getElementById('closeRoomSearchBtn');
  const roomPinBtn = document.getElementById('roomPinBtn');
  const roomMuteBtn = document.getElementById('roomMuteBtn');
  const roomExportBtn = document.getElementById('roomExportBtn');
  const roomInfoBtn = document.getElementById('roomInfoBtn');
  const messagesList = document.getElementById('messagesList');
  const emojiToggleBtn = document.getElementById('emojiToggleBtn');
  const emojiPickerPopover = document.getElementById('emojiPickerPopover');
  const replyBar = document.getElementById('replyBar');
  const replyPreviewText = document.getElementById('replyPreviewText');
  const cancelReplyBtn = document.getElementById('cancelReplyBtn');
  const recordingBar = document.getElementById('recordingBar');
  const recordingTimer = document.getElementById('recordingTimer');
  const stopSendVoiceBtn = document.getElementById('stopSendVoiceBtn');
  const cancelVoiceBtn = document.getElementById('cancelVoiceBtn');
  const mediaUploadInput = document.getElementById('mediaUploadInput');
  const recordVoiceBtn = document.getElementById('recordVoiceBtn');
  const sendTextBtn = document.getElementById('sendTextBtn');
  const voiceToTextBtn = document.getElementById('voiceToTextBtn');
  const voiceLangSelect = document.getElementById('voiceLangSelect');
  const messageForm = document.getElementById('messageForm');
  const messageInput = document.getElementById('messageInput');

  // Stories
  const statusSearchWrap = document.getElementById('statusSearchWrap');
  const statusSearchInput = document.getElementById('statusSearchInput');
  const myStatusCardTrigger = document.getElementById('myStatusCardTrigger');
  const myStatusAvatarInner = document.getElementById('myStatusAvatarInner');
  const myStatusSubText = document.getElementById('myStatusSubText');
  const storiesListContainer = document.getElementById('storiesListContainer');
  const createTextStoryBtn = document.getElementById('createTextStoryBtn');
  const createMediaStoryBtn = document.getElementById('createMediaStoryBtn');
  const newStatusFabBtn = document.getElementById('newStatusFabBtn');
  const textStoryModal = document.getElementById('textStoryModal');
  const textStoryForm = document.getElementById('textStoryForm');
  const storyColorPreview = document.getElementById('storyColorPreview');
  const textStoryInput = document.getElementById('textStoryInput');
  const storyPrivacySelect = document.getElementById('storyPrivacySelect');
  const storyMediaInput = document.getElementById('storyMediaInput');
  const mediaStoryModal = document.getElementById('mediaStoryModal');
  const mediaStoryPreviewWrap = document.getElementById('mediaStoryPreviewWrap');
  const mediaStoryForm = document.getElementById('mediaStoryForm');
  const mediaStoryCaption = document.getElementById('mediaStoryCaption');

  // Story Viewer
  const storyViewerModal = document.getElementById('storyViewerModal');
  const storyProgressBars = document.getElementById('storyProgressBars');
  const svAvatar = document.getElementById('svAvatar');
  const svUserName = document.getElementById('svUserName');
  const svTime = document.getElementById('svTime');
  const svDeleteBtn = document.getElementById('svDeleteBtn');
  const svCloseBtn = document.getElementById('svCloseBtn');
  const svPrevTap = document.getElementById('svPrevTap');
  const svNextTap = document.getElementById('svNextTap');
  const svContent = document.getElementById('svContent');
  const svCaption = document.getElementById('svCaption');
  const svViewerCountBtn = document.getElementById('svViewerCountBtn');
  const svViewerCount = document.getElementById('svViewerCount');

  // Services & Contacts
  const servicesSearchInput = document.getElementById('servicesSearchInput');
  const servicesContainer = document.getElementById('servicesContainer');
  const contactsSearchWrap = document.getElementById('contactsSearchWrap');
  const contactsSearchInput = document.getElementById('contactsSearchInput');
  const contactsListContainer = document.getElementById('contactsListContainer');
  const contactsAlphaRail = document.getElementById('contactsAlphaRail');

  // Profile & Settings
  const myProfileAvatar = document.getElementById('myProfileAvatar');
  const myProfileInitial = document.getElementById('myProfileInitial');
  const myProfileNameDisplay = document.getElementById('myProfileNameDisplay');
  const myProfileBioDisplay = document.getElementById('myProfileBioDisplay');
  const profileOnlinePill = document.getElementById('profileOnlinePill');
  const avatarFileInput = document.getElementById('avatarFileInput');
  const statContactsCount = document.getElementById('statContactsCount');
  const statChatsCount = document.getElementById('statChatsCount');
  const statStoriesCount = document.getElementById('statStoriesCount');
  const idCardName = document.getElementById('idCardName');
  const idCardCode = document.getElementById('idCardCode');
  const idCardJoined = document.getElementById('idCardJoined');
  const piNameHandle = document.getElementById('piNameHandle');
  const piPhoneText = document.getElementById('piPhoneText');
  const piEmailText = document.getElementById('piEmailText');
  const copyBartaIdBtn = document.getElementById('copyBartaIdBtn');
  const idCardScanBox = document.getElementById('idCardScanBox');
  const viewQrPassBtn = document.getElementById('viewQrPassBtn');
  const sharePassBtn = document.getElementById('sharePassBtn');
  const profileQrTopBtn = document.getElementById('profileQrTopBtn');
  const profileEditTopBtn = document.getElementById('profileEditTopBtn');
  const profileSearchBtn = document.getElementById('profileSearchBtn');
  const profileBellBtn = document.getElementById('profileBellBtn');
  const openEditProfileModalBtn = document.getElementById('openEditProfileModalBtn');
  const shareProfileBtn = document.getElementById('shareProfileBtn');
  const profileGearBtn = document.getElementById('profileGearBtn');
  const profileQuickEditFab = document.getElementById('profileQuickEditFab');
  const profileSettingsSection = document.getElementById('profileSettingsSection');

  const editProfileModal = document.getElementById('editProfileModal');
  const profileForm = document.getElementById('profileForm');
  const profDisplayName = document.getElementById('profDisplayName');
  const profUsername = document.getElementById('profUsername');
  const profPhone = document.getElementById('profPhone');
  const profBio = document.getElementById('profBio');
  const darkModeToggle = document.getElementById('darkModeToggle');
  const setupBiometricBtn = document.getElementById('setupBiometricBtn');
  const bioStatusLabel = document.getElementById('bioStatusLabel');
  const configurePinBtn = document.getElementById('configurePinBtn');
  const pinStatusLabel = document.getElementById('pinStatusLabel');
  const privacyBtn = document.getElementById('privacyBtn');
  const storageDataBtn = document.getElementById('storageDataBtn');
  const helpSupportBtn = document.getElementById('helpSupportBtn');
  const aboutBartaBtn = document.getElementById('aboutBartaBtn');
  const logoutBtn = document.getElementById('logoutBtn');

  // Modals
  const newChatModal = document.getElementById('newChatModal');
  const newChatSearch = document.getElementById('newChatSearch');
  const newChatUserList = document.getElementById('newChatUserList');
  const createGroupModal = document.getElementById('createGroupModal');
  const createGroupForm = document.getElementById('createGroupForm');
  const groupNameInput = document.getElementById('groupNameInput');
  const groupDescInput = document.getElementById('groupDescInput');
  const groupMembersPicker = document.getElementById('groupMembersPicker');
  const roomInfoModal = document.getElementById('roomInfoModal');
  const infoModalTitle = document.getElementById('infoModalTitle');
  const infoModalBody = document.getElementById('infoModalBody');
  const reactionPicker = document.getElementById('reactionPicker');

  // --- Services Data (Exact Match to Screenshots 4 & 5) ---
  const GOVT_SERVICES = [
    { title: 'ভূমি সেবা', sub: 'জমি সংক্রান্ত সেবা', img: 'assets/logo_bd_govt.jpg', url: 'https://land.gov.bd' },
    { title: '৩৩৩', sub: 'নাগরিক সেবা', badgeText: '333', url: 'tel:333' },
    { title: 'NCTB', sub: 'শিক্ষা পোর্টাল', img: 'assets/logo_nctb.jpg', url: 'https://nctb.gov.bd' }
  ];

  const TRAVEL_SERVICES = [
    { title: 'বাংলাদেশ রেলওয়ে', sub: 'ই-টিকেট', img: 'assets/logo_railway.jpg', url: 'https://eticket.railway.gov.bd' },
    { title: 'বিমান বাংলাদেশ এয়ারলাইন্স', sub: 'ফ্লাইট বুকিং', img: 'assets/logo_biman.jpg', url: 'https://biman-airlines.com' },
    { title: 'সহজ (Shohoz)', sub: 'বাস ও লঞ্চ টিকেট', img: 'assets/logo_shohoz.jpg', url: 'https://www.shohoz.com' }
  ];

  const EMERGENCY_HELPLINES = [
    { numBn: '৯৯৯', num: '999', label: 'জাতীয় জরুরি সেবা' },
    { numBn: '১৬১৬৩', num: '16163', label: 'ফায়ার সার্ভিস ও সিভিল ডিফেন্স' },
    { numBn: '১০৯', num: '109', label: 'নারী ও শিশু নির্যাতন প্রতিরোধ' },
    { numBn: '১০৬', num: '106', label: 'দুদক হটলাইন' },
    { numBn: '১০৯০', num: '1090', label: 'দুর্যোগের আগাম বার্তা' },
    { numBn: '১৬২৬৩', num: '16263', label: 'স্বাস্থ্য বাতায়ন' },
    { numBn: '১০৯৮', num: '1098', label: 'শিশু সহায়তা হেল্পলাইন' }
  ];

  const EMOJI_LIST = [
    '😀', '😂', '😍', '🥰', '👍', '❤️', '🔥',
    '🎉', '😭', '🙏', '👏', '👀', '🤔', '😎',
    '✨', '🙌', '💯', '✅', '🥳', '🤝', '📞',
    '📍', '🇧🇩', '🚀', '💬', '🎤', '📝', '🔒'
  ];

  function hydrateVectorIcons() {
    document.querySelectorAll('[data-barta-logo]').forEach(el => {
      el.innerHTML = BARTA_LOGO_HTML;
    });
    document.querySelectorAll('[data-ico]').forEach(el => {
      el.innerHTML = ico(el.dataset.ico, Number(el.dataset.size) || 20);
    });
  }

  // --- Init ---
  function init() {
    hydrateVectorIcons();
    initThemeAndPin();
    initEmojiPicker();
    renderServices();
    bindAuthListeners();
    bindAppListeners();

    try {
      const urlParams = new URLSearchParams(window.location.search);
      const qTarget = urlParams.get('uid') || urlParams.get('connect') || urlParams.get('group');
      if (qTarget) {
        pendingConnectPayload = urlParams.get('group') ? `barta://group/${qTarget}` : qTarget;
        sessionStorage.setItem('barta_pending_connect', pendingConnectPayload);
        const noticeEl = document.getElementById('authConnectNotice');
        if (noticeEl) {
          noticeEl.textContent = 'Sign in or Sign Up to connect with this Barta profile!';
          noticeEl.classList.remove('hidden');
        }
      }
    } catch {}

    const syncConnectivityBanner = () => {
      const el = document.getElementById('offlineBanner');
      if (el) el.classList.toggle('hidden', navigator.onLine);
    };
    syncConnectivityBanner();
    window.addEventListener('offline', syncConnectivityBanner);
    window.addEventListener('online', () => {
      syncConnectivityBanner();
      showToast('Back online — synced!', 'success');
    });

    completeGoogleRedirect().catch(err => showAuthError(err));

    onAuthStateChanged(auth, async fbUser => {
      if (fbUser) {
        try {
          currentUser = await syncUserProfile(fbUser);
          enterApp();
        } catch (err) {
          showToast(`Profile sync error: ${err.message}`, 'error');
        }
      } else {
        leaveApp();
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (currentUser) {
        setPresence(currentUser.id, !document.hidden).catch(() => {});
      }
    });
  }

  function applyThemeMode(mode) {
    let useDark = true;
    if (mode === 'light') useDark = false;
    else if (mode === 'system') {
      useDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    document.body.classList.toggle('dark', useDark);
    darkModeToggle.checked = useDark;
    document.querySelectorAll('.theme-seg').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.theme === mode);
    });
    document.querySelectorAll('.theme-sun-ico').forEach(el => {
      el.textContent = useDark ? '☀️' : '🌙';
    });
    localStorage.setItem('barta_theme_mode', mode);
  }

  function initThemeAndPin() {
    const mode = localStorage.getItem('barta_theme_mode') || 'dark';
    applyThemeMode(mode);

    const savedPin = localStorage.getItem('barta_app_pin');
    pinStatusLabel.textContent = savedPin ? 'App Lock PIN: Enabled • 2FA & Sessions' : 'End-to-end encryption & security alerts';
    if (savedPin) {
      pinLockOverlay.classList.remove('hidden');
    }

    const bioVault = localStorage.getItem('barta_bio_vault');
    if (bioStatusLabel) {
      bioStatusLabel.textContent = bioVault ? 'Enabled on this device (Tap to disable)' : 'Not set up on this device';
    }
  }

  function initEmojiPicker() {
    if (!emojiPickerPopover) return;
    emojiPickerPopover.innerHTML = EMOJI_LIST.map(em => `<button type="button" data-em="${em}">${em}</button>`).join('');
    emojiPickerPopover.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', ev => {
        ev.stopPropagation();
        messageInput.value += btn.dataset.em;
        updateMicOrSendButton();
        emojiPickerPopover.classList.add('hidden');
        messageInput.focus();
      });
    });
  }

  function updateMicOrSendButton() {
    const hasText = messageInput.value.trim().length > 0;
    recordVoiceBtn.classList.toggle('hidden', hasText);
    sendTextBtn.classList.toggle('hidden', !hasText);
  }

  function bytesToB64Url(bytes) {
    return btoa(String.fromCharCode(...new Uint8Array(bytes)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function b64UrlToBytes(str) {
    const pad = '='.repeat((4 - (str.length % 4)) % 4);
    const b64 = (str + pad).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(b64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  async function enrollDeviceBiometrics() {
    if (!window.PublicKeyCredential || !navigator.credentials) {
      showToast('Biometrics (WebAuthn) is not supported in this browser.', 'error');
      return;
    }
    const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false);
    if (!available) {
      showToast('No fingerprint/face lock detected on this device or browser context.', 'error');
      return;
    }

    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userIdBytes = new TextEncoder().encode(currentUser.id.slice(0, 32));
    const cred = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: 'Barta (Chat)' },
        user: {
          id: userIdBytes,
          name: currentUser.email || currentUser.displayName || 'barta-user',
          displayName: currentUser.displayName || 'Barta User'
        },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
        timeout: 60000
      }
    });

    if (!cred || !cred.rawId) throw new Error('Biometric enrollment cancelled.');

    const pending = sessionStorage.getItem('barta_bio_pending');
    const vault = {
      credId: bytesToB64Url(cred.rawId),
      email: currentUser.email || '',
      pendingAuth: pending || null,
      method: pending ? 'email' : 'google'
    };
    localStorage.setItem('barta_bio_vault', JSON.stringify(vault));
    if (bioStatusLabel) bioStatusLabel.textContent = 'Enabled on this device (Tap to disable)';
    showToast('Fingerprint / Face Login enabled for this device!', 'success');
  }

  async function loginWithDeviceBiometrics() {
    const raw = localStorage.getItem('barta_bio_vault');
    if (!raw) {
      showToast('First sign in once, then enable Biometric Login in Profile → Settings.', 'error');
      return;
    }
    if (!window.PublicKeyCredential || !navigator.credentials) {
      showToast('Biometrics requires HTTPS in Chrome or Safari.', 'error');
      return;
    }
    let vault;
    try { vault = JSON.parse(raw); } catch {
      localStorage.removeItem('barta_bio_vault');
      showToast('Biometric data reset. Please sign in and re-enable.', 'error');
      return;
    }
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge,
          allowCredentials: [{ id: b64UrlToBytes(vault.credId), type: 'public-key' }],
          userVerification: 'required',
          timeout: 60000
        }
      });
      if (!assertion) throw new Error('Verification failed');
      if (vault.pendingAuth) {
        const { email, pwd } = JSON.parse(decodeURIComponent(escape(atob(vault.pendingAuth))));
        await loginWithEmail(email, pwd);
        showToast('Unlocked with Biometrics!', 'success');
      } else {
        await loginWithGoogle();
      }
    } catch (err) {
      showAuthError(err);
    }
  }

  function getConnectUrl(uid) {
    return `${window.location.origin}/app?uid=${encodeURIComponent(uid || '')}`;
  }

  function stopQrScannerStream() {
    if (qrScanTimer) {
      clearInterval(qrScanTimer);
      qrScanTimer = null;
    }
    if (qrScanStream) {
      qrScanStream.getTracks().forEach(t => t.stop());
      qrScanStream = null;
    }
  }

  async function showConnectUserCard(peer) {
    if (!peer || !currentUser) return;
    if (peer.id === currentUser.id) {
      showToast('This is your own Barta ID Pass!', 'success');
      return;
    }
    stopQrScannerStream();
    const name = prefs.nicknames?.[peer.id] || peer.displayName || peer.username || peer.email || 'Barta User';
    const bartaId = peer.bartaId || getBartaIdCode(peer.id);
    const isSaved = (currentUser.savedContactIds || []).includes(peer.id);

    infoModalTitle.textContent = 'Connect on Barta';
    infoModalBody.innerHTML = `
      <div style="text-align:center;padding:8px 4px;">
        <div class="avatar-circle lg" style="margin:0 auto 10px;">
          ${peer.avatarUrl ? `<img src="${escapeHtml(peer.avatarUrl)}" alt="">` : escapeHtml(name[0].toUpperCase())}
        </div>
        <h3 style="margin-bottom:4px;">${escapeHtml(name)}</h3>
        <div class="muted-text" style="margin-bottom:6px;">@${escapeHtml(peer.username || 'barta')} • ${escapeHtml(bartaId)}</div>
        <div class="muted-text" style="margin-bottom:14px;">${escapeHtml(peer.statusMessage || 'Hey there! I am using Barta Chat.')}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button type="button" id="qrSaveContactOnlyBtn" class="btn-barta-pill-dark">${isSaved ? '✓ Saved' : '★ Save Contact'}</button>
          <button type="button" id="qrConnectChatBtn" class="btn-barta-pill-green">💬 Connect &amp; Chat</button>
        </div>
      </div>
    `;
    roomInfoModal.classList.remove('hidden');

    document.getElementById('qrSaveContactOnlyBtn')?.addEventListener('click', async () => {
      if (!isSaved) {
        await toggleSavedContact(currentUser.id, peer.id, true);
        if (!Array.isArray(currentUser.savedContactIds)) currentUser.savedContactIds = [];
        currentUser.savedContactIds.push(peer.id);
      }
      renderContacts();
      roomInfoModal.classList.add('hidden');
      showToast(`${name} added to Saved Contacts!`, 'success');
    });

    document.getElementById('qrConnectChatBtn')?.addEventListener('click', async () => {
      try {
        if (!isSaved) {
          await toggleSavedContact(currentUser.id, peer.id, true).catch(() => {});
          if (!Array.isArray(currentUser.savedContactIds)) currentUser.savedContactIds = [];
          currentUser.savedContactIds.push(peer.id);
        }
        const ch = await resolveOrCreateDirectChannel(currentUser, peer);
        roomInfoModal.classList.add('hidden');
        switchToSection('chats');
        openChannelRoom(ch.id);
        showToast(`Connected with ${name}!`, 'success');
      } catch (err) {
        showToast(`Connect error: ${err.message}`, 'error');
      }
    });
  }

  async function handleConnectPayload(raw) {
    const parsed = parseBartaConnectPayload(raw);
    if (!parsed || !currentUser) return;
    if (parsed.type === 'group') {
      try {
        const ch = await joinGroupByCode(parsed.code, currentUser.id);
        roomInfoModal.classList.add('hidden');
        switchToSection('groups');
        openChannelRoom(ch.id);
        showToast(`Joined group "${ch.name || parsed.code}"!`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
      return;
    }

    showToast('Looking up Barta user...');
    const peer = await fetchUserByIdOrCode(parsed.value, allUsers);
    if (!peer) {
      showToast(`No Barta user found for "${parsed.value}"`, 'error');
      return;
    }
    await showConnectUserCard(peer);
  }

  function openQrConnectModal(initialTab = 'myqr') {
    if (!currentUser) return;
    stopQrScannerStream();
    const code = getBartaIdCode(currentUser.id);
    const connectUrl = getConnectUrl(currentUser.id);

    infoModalTitle.textContent = 'Barta QR Pass & Connect';
    infoModalBody.innerHTML = `
      <div class="qr-tab-bar">
        <button type="button" class="qr-tab-btn ${initialTab === 'myqr' ? 'active' : ''}" id="qrTabMyBtn">My QR Code</button>
        <button type="button" class="qr-tab-btn ${initialTab === 'scan' ? 'active' : ''}" id="qrTabScanBtn">Scan &amp; Connect</button>
      </div>

      <div id="qrPaneMy" class="${initialTab === 'myqr' ? '' : 'hidden'}">
        <div class="qr-pass-card">
          <div class="qr-canvas-frame">
            <canvas id="myQrCanvas"></canvas>
          </div>
          <h3>${escapeHtml(currentUser.displayName || 'Barta User')}</h3>
          <p style="color:var(--barta-emerald);font-weight:800;margin:4px 0;">ID: ${escapeHtml(code)}</p>
          <p class="muted-text">@${escapeHtml(currentUser.username || 'barta')} • Scan with any camera or Barta</p>
          <div class="qr-action-row">
            <button type="button" id="qrSharePassBtn" class="btn-primary-sm">🔗 Share</button>
            <button type="button" id="qrDownloadPngBtn" class="btn-secondary-sm">⬇ Save PNG</button>
            <button type="button" id="qrCopyLinkBtn" class="btn-secondary-sm">❐ Copy Link</button>
          </div>
        </div>
      </div>

      <div id="qrPaneScan" class="${initialTab === 'scan' ? '' : 'hidden'}">
        <video id="qrScanVideo" class="qr-scanner-video hidden" playsinline autoplay muted></video>
        <div id="qrCameraStatus" class="muted-text" style="text-align:center;margin-bottom:10px;">
          Scan another person's Barta QR Pass, upload a QR image, or paste their link / Barta ID below.
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">
          <button type="button" id="qrStartCamBtn" class="btn-primary-sm">📷 Start Camera</button>
          <label for="qrFileUploadInput" class="btn-secondary-sm" style="text-align:center;cursor:pointer;">🖼️ Upload QR</label>
          <input id="qrFileUploadInput" type="file" accept="image/*" class="hidden">
        </div>
        <div class="fmodal-section" style="margin-bottom:0;">
          <label class="fmodal-label">Paste Connect Link, Barta ID (BT-...), or @username</label>
          <div style="display:flex;gap:6px;">
            <input id="qrManualConnectInput" type="text" class="search-input" placeholder="https://.../app?uid=... or BT-...">
            <button type="button" id="qrManualConnectBtn" class="btn-primary-sm">Connect</button>
          </div>
        </div>
      </div>
    `;

    const canvas = document.getElementById('myQrCanvas');
    if (canvas) {
      try {
        drawQrToCanvas(canvas, connectUrl, { size: 220, fg: '#05231c', bg: '#ffffff' });
      } catch (e) {
        console.warn('QR render error:', e);
      }
    }

    const tabMyBtn = document.getElementById('qrTabMyBtn');
    const tabScanBtn = document.getElementById('qrTabScanBtn');
    const paneMy = document.getElementById('qrPaneMy');
    const paneScan = document.getElementById('qrPaneScan');

    tabMyBtn?.addEventListener('click', () => {
      stopQrScannerStream();
      document.getElementById('qrScanVideo')?.classList.add('hidden');
      tabMyBtn.classList.add('active');
      tabScanBtn?.classList.remove('active');
      paneMy?.classList.remove('hidden');
      paneScan?.classList.add('hidden');
    });

    tabScanBtn?.addEventListener('click', () => {
      tabScanBtn.classList.add('active');
      tabMyBtn?.classList.remove('active');
      paneScan?.classList.remove('hidden');
      paneMy?.classList.add('hidden');
    });

    document.getElementById('qrSharePassBtn')?.addEventListener('click', async () => {
      const shareText = `Connect with me on Barta Chat! My Barta ID is ${code}: ${connectUrl}`;
      try {
        if (canvas && navigator.canShare) {
          const blob = await qrCanvasToPngBlob(canvas);
          if (blob) {
            const file = new File([blob], `Barta-QR-${code}.png`, { type: 'image/png' });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({ title: 'My Barta QR Pass', text: shareText, files: [file] });
              return;
            }
          }
        }
        if (navigator.share) {
          await navigator.share({ title: 'Connect on Barta Chat', text: shareText, url: connectUrl });
          return;
        }
      } catch {}
      await navigator.clipboard?.writeText(connectUrl);
      showToast('Connect link copied to clipboard!', 'success');
    });

    document.getElementById('qrDownloadPngBtn')?.addEventListener('click', async () => {
      if (!canvas) return;
      const blob = await qrCanvasToPngBlob(canvas);
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Barta-QR-${code}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('QR Code image saved!', 'success');
    });

    document.getElementById('qrCopyLinkBtn')?.addEventListener('click', async () => {
      await navigator.clipboard?.writeText(connectUrl);
      showToast('Connect link copied!', 'success');
    });

    document.getElementById('qrManualConnectBtn')?.addEventListener('click', () => {
      const val = document.getElementById('qrManualConnectInput')?.value.trim();
      if (!val) return showToast('Paste a Barta link or ID first', 'error');
      handleConnectPayload(val);
    });

    const camBtn = document.getElementById('qrStartCamBtn');
    const videoEl = document.getElementById('qrScanVideo');
    const statusEl = document.getElementById('qrCameraStatus');

    camBtn?.addEventListener('click', async () => {
      if (qrScanStream) {
        stopQrScannerStream();
        videoEl?.classList.add('hidden');
        camBtn.textContent = '📷 Start Camera';
        if (statusEl) statusEl.textContent = 'Camera stopped.';
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        showToast('Camera unavailable in this browser — upload a QR image or paste link.', 'error');
        return;
      }
      try {
        qrScanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (videoEl) {
          videoEl.srcObject = qrScanStream;
          videoEl.classList.remove('hidden');
          await videoEl.play().catch(() => {});
        }
        camBtn.textContent = '⏹ Stop Camera';

        if ('BarcodeDetector' in window) {
          const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
          if (statusEl) statusEl.textContent = 'Point camera at a Barta QR Pass...';
          qrScanTimer = setInterval(async () => {
            if (!videoEl || videoEl.readyState < 2) return;
            try {
              const found = await detector.detect(videoEl);
              if (found && found.length > 0 && found[0].rawValue) {
                stopQrScannerStream();
                await handleConnectPayload(found[0].rawValue);
              }
            } catch {}
          }, 260);
        } else {
          if (statusEl) {
            statusEl.textContent = 'Live auto-decode is not supported on this browser; use Google Lens / phone camera to scan or paste link below.';
          }
        }
      } catch (err) {
        showToast(`Camera error: ${err.message}`, 'error');
      }
    });

    document.getElementById('qrFileUploadInput')?.addEventListener('change', async e => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      if (!('BarcodeDetector' in window)) {
        showToast('QR image decode needs Chrome/Edge BarcodeDetector; paste the connect link below.', 'error');
        return;
      }
      try {
        const bitmap = await createImageBitmap(file);
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        const found = await detector.detect(bitmap);
        if (found && found.length > 0 && found[0].rawValue) {
          await handleConnectPayload(found[0].rawValue);
        } else {
          showToast('No QR code detected in that image.', 'error');
        }
      } catch (err) {
        showToast(`Could not read QR image: ${err.message}`, 'error');
      }
    });

    roomInfoModal.classList.remove('hidden');
  }

  function enterApp() {
    authScreen.classList.add('hidden');
    mainApp.classList.remove('hidden');
    document.getElementById('authConnectNotice')?.classList.add('hidden');
    updateProfileUi();
    startRealtimeSubscriptions();

    const queued = pendingConnectPayload || sessionStorage.getItem('barta_pending_connect');
    if (queued) {
      pendingConnectPayload = null;
      sessionStorage.removeItem('barta_pending_connect');
      try {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('uid');
        cleanUrl.searchParams.delete('connect');
        history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search);
      } catch {}
      setTimeout(() => { handleConnectPayload(queued); }, 350);
    }
  }

  function leaveApp() {
    stopQrScannerStream();
    stopRealtimeSubscriptions();
    currentUser = null;
    activeChannelId = null;
    allChannels = [];
    allUsers = [];
    usersMap.clear();
    mainApp.classList.remove('room-open');
    mainApp.classList.add('hidden');
    authScreen.classList.remove('hidden');
  }

  function startRealtimeSubscriptions() {
    stopRealtimeSubscriptions();

    unsubUsers = listenAllUsers(users => {
      allUsers = users;
      usersMap = new Map(users.map(u => [u.id, u]));
      const peers = users.filter(u => u.id !== currentUser?.id);
      const onlinePeers = peers.filter(u => u.isOnline);
      headerOnlineCount.textContent = `${users.length} users • ${onlinePeers.length} online`;
      statContactsCount.textContent = String(peers.length);
      renderActiveNow();
      renderContacts();
      renderChatList();
      if (activeChannelId) updateRoomHeader();
    });

    unsubChannels = listenUserChannels(currentUser.id, channels => {
      allChannels = channels;
      statChatsCount.textContent = String(channels.length);
      renderChatList();
      renderGroupsList();
      if (activeChannelId) updateRoomHeader();
    });

    unsubStories = listenStories(currentUser.id, stories => {
      allStories = stories;
      const myStory = stories.find(s => s.isMine);
      statStoriesCount.textContent = String(myStory ? myStory.items.length : 0);
      renderStories();
    });

    unsubBroadcasts = listenBroadcasts(items => {
      latestBroadcasts = items || [];
      if (items.length > 0 && items[0].message) {
        broadcastText.textContent = `📢 ${items[0].title ? items[0].title + ': ' : ''}${items[0].message}`;
        broadcastBanner.classList.remove('hidden');
      }
    });
  }

  function stopRealtimeSubscriptions() {
    [unsubUsers, unsubChannels, unsubMessages, unsubStories, unsubBroadcasts].forEach(fn => {
      if (typeof fn === 'function') fn();
    });
    unsubUsers = unsubChannels = unsubMessages = unsubStories = unsubBroadcasts = null;
  }

  // --- Auth Listeners ---
  function bindAuthListeners() {
    let authLang = 'en';
    let signupStep = 1;
    let generatedSignupOtp = '';
    let pendingSignupPhotoFile = null;

    if (bioQuickBtn) bioQuickBtn.innerHTML = fingerprintIco(30);
    document.querySelectorAll('.bio-outline-ico').forEach(el => {
      el.innerHTML = fingerprintIco(24);
    });
    if (toggleLoginPwd) toggleLoginPwd.innerHTML = eyeToggleIco(true, 22);

    const applyAuthLanguage = lang => {
      authLang = lang === 'bn' ? 'bn' : 'en';
      const bn = authLang === 'bn';
      const isLit = authScreen.classList.contains('lamp-on');

      lampHintText.textContent = isLit
        ? (bn ? '(বন্ধ করতে কর্ড ট্যাপ করুন)' : '(Tap cord to turn off)')
        : (bn ? '(চালু করতে কর্ড ট্যাপ করুন)' : '(Tap cord to turn on)');
      authSubtitleText.textContent = bn
        ? 'বাংলাদেশের প্রথম সহজ ও নিরাপদ চ্যাট প্ল্যাটফর্ম'
        : 'The first simple & secure chat platform in Bangladesh';
      tabLoginLbl.textContent = bn ? 'লগইন' : 'Login';
      tabSignupLbl.textContent = bn ? 'সাইন আপ' : 'Sign Up';
      signInSubmitBtn.textContent = bn ? 'সাইন ইন' : 'Sign In';

      const setTxt = (id, enTxt, bnTxt) => {
        const el = document.getElementById(id);
        if (el) el.textContent = bn ? bnTxt : enTxt;
      };
      const setPh = (id, enPh, bnPh) => {
        const el = document.getElementById(id);
        if (el) el.placeholder = bn ? bnPh : enPh;
      };

      setTxt('openResetTabBtn', 'Forgot Password?', 'পাসওয়ার্ড ভুলে গেছেন?');
      setTxt('continueGoogleLbl', 'Continue with Google', 'Google দিয়ে চালিয়ে যান');
      setTxt('bioLoginLbl', 'Login with Biometrics', 'বায়োমেট্রিক্স দিয়ে লগইন');
      setTxt('signupTitleText', 'Create New Account', 'নতুন অ্যাকাউন্ট তৈরি করুন');
      setTxt('signupOrEmailTxt', 'OR SIGN UP WITH EMAIL', 'অথবা ইমেইল দিয়ে সাইন আপ করুন');
      setTxt('stpLbl1', 'Info', 'তথ্য');
      setTxt('stpLbl2', 'Email', 'ইমেইল');
      setTxt('stpLbl3', 'OTP', 'OTP');
      setTxt('stpLbl4', 'Password', 'পাসওয়ার্ড');
      setTxt('suStepTitle1', 'Personal Information', 'ব্যক্তিগত তথ্য');
      setTxt('suStepTitle2', 'Email Address', 'ইমেইল ঠিকানা');
      setTxt('suStepTitle3', 'Enter OTP', 'OTP দিন');
      setTxt('suStepTitle4', 'Create Password', 'পাসওয়ার্ড তৈরি করুন');
      setTxt('addPhotoLbl', 'Add Photo', 'ছবি দিন');
      setTxt('signupBackBtn', '← Back', '← পিছনে');
      document.querySelectorAll('.su-google-lbl').forEach(el => {
        el.textContent = bn ? 'Google দিয়ে সাইন আপ করুন' : 'Sign up with Google';
      });

      setPh('loginEmail', 'Enter Gmail address (@gmail.com)', 'Gmail ঠিকানা দিন (@gmail.com)');
      setPh('loginPassword', 'Enter Password', 'পাসওয়ার্ড দিন');
      setPh('regFirstName', 'First Name', 'প্রথম নাম');
      setPh('regLastName', 'Last Name', 'শেষ নাম');
      setPh('regOtp', '6-digit code', '৬-সংখ্যার কোড');
      setPh('regPhone', '+8801... (Optional)', '+8801... (ঐচ্ছিক)');
      setPh('regPassword', 'Password (min 6 chars)', 'পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)');
      setPh('regPasswordConfirm', 'Confirm Password', 'পাসওয়ার্ড নিশ্চিত করুন');

      const nextBtn = document.getElementById('signupNextBtn');
      if (nextBtn) {
        nextBtn.textContent = signupStep === 4
          ? (bn ? 'অ্যাকাউন্ট তৈরি করুন' : 'Create Account')
          : (bn ? 'পরবর্তী ধাপ' : 'Next Step');
      }
    };

    const renderSignupStep = () => {
      [1, 2, 3, 4].forEach(n => {
        document.getElementById(`signupStep${n}`)?.classList.toggle('hidden', n !== signupStep);
      });
      document.querySelectorAll('#signupStepper .stp-item').forEach(el => {
        const stepNum = Number(el.dataset.step);
        el.classList.toggle('on', stepNum === signupStep);
        el.classList.toggle('dn', stepNum < signupStep);
        const badge = el.querySelector('i');
        if (badge) badge.textContent = stepNum < signupStep ? '✓' : String(stepNum);
      });
      document.getElementById('signupBackBtn')?.classList.toggle('hidden', signupStep <= 1);
      applyAuthLanguage(authLang);
    };

    const toggleLamp = () => {
      const isOn = authScreen.classList.toggle('lamp-on');
      authScreen.classList.toggle('lamp-off', !isOn);
      applyAuthLanguage(authLang);
    };
    lampCordBtn.addEventListener('click', toggleLamp);
    lampHintPill.addEventListener('click', toggleLamp);

    document.querySelectorAll('.lang-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.lang-opt').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        applyAuthLanguage(btn.dataset.lang);
      });
    });

    toggleLoginPwd.addEventListener('click', () => {
      const hiddenNow = loginPassword.type !== 'password';
      loginPassword.type = hiddenNow ? 'password' : 'text';
      toggleLoginPwd.innerHTML = eyeToggleIco(hiddenNow, 22);
    });

    document.querySelectorAll('.auth-seg-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.auth-seg-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        authError.classList.add('hidden');
        const mode = tab.dataset.authTab;
        signinForm.classList.toggle('hidden', mode !== 'signin');
        signupForm.classList.toggle('hidden', mode !== 'signup');
        resetForm.classList.add('hidden');
        if (mode === 'signup') renderSignupStep();
      });
    });

    openResetTabBtn.addEventListener('click', () => {
      signinForm.classList.add('hidden');
      signupForm.classList.add('hidden');
      resetForm.classList.remove('hidden');
    });
    backToLoginBtn.addEventListener('click', () => {
      resetForm.classList.add('hidden');
      signinForm.classList.remove('hidden');
    });

    const regPhotoInput = document.getElementById('regPhotoInput');
    const regPhotoPreview = document.getElementById('regPhotoPreview');
    regPhotoInput?.addEventListener('change', () => {
      const file = regPhotoInput.files?.[0];
      if (!file) return;
      pendingSignupPhotoFile = file;
      const reader = new FileReader();
      reader.onload = () => {
        if (regPhotoPreview) {
          regPhotoPreview.style.backgroundImage = `url(${reader.result})`;
          regPhotoPreview.innerHTML = '';
        }
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('signupBackBtn')?.addEventListener('click', () => {
      authError.classList.add('hidden');
      if (signupStep > 1) {
        signupStep -= 1;
        renderSignupStep();
      }
    });

    document.getElementById('signupNextBtn')?.addEventListener('click', async () => {
      authError.classList.add('hidden');
      const bn = authLang === 'bn';
      const first = (document.getElementById('regFirstName')?.value || '').trim();
      const last = (document.getElementById('regLastName')?.value || '').trim();
      const email = (document.getElementById('regEmail')?.value || '').trim();
      const otpInput = (document.getElementById('regOtp')?.value || '').trim();
      const phone = (document.getElementById('regPhone')?.value || '').trim();
      const pwd = document.getElementById('regPassword')?.value || '';
      const pwd2 = document.getElementById('regPasswordConfirm')?.value || '';

      if (signupStep === 1) {
        if (!first) {
          return showAuthError(new Error(bn ? 'অনুগ্রহ করে প্রথম নাম দিন।' : 'Please enter your first name.'));
        }
        signupStep = 2;
        return renderSignupStep();
      }

      if (signupStep === 2) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return showAuthError(new Error(bn ? 'সঠিক Gmail / Email ঠিকানা দিন।' : 'Please enter a valid Gmail address.'));
        }
        generatedSignupOtp = String(100000 + Math.floor(Math.random() * 900000));
        const otpHintEl = document.getElementById('otpNoticePill');
        if (otpHintEl) {
          otpHintEl.textContent = bn ? `ভেরিফিকেশন কোড: ${generatedSignupOtp}` : `Verification code: ${generatedSignupOtp}`;
          otpHintEl.classList.remove('hidden');
        }
        showToast(bn ? `ভেরিফিকেশন কোড: ${generatedSignupOtp}` : `Verification code: ${generatedSignupOtp}`);
        signupStep = 3;
        return renderSignupStep();
      }

      if (signupStep === 3) {
        if (otpInput !== generatedSignupOtp) {
          return showAuthError(new Error(bn ? 'OTP কোডটি সঠিক নয়।' : 'Incorrect OTP code. Please check above.'));
        }
        signupStep = 4;
        return renderSignupStep();
      }

      if (signupStep === 4) {
        if (pwd.length < 6) {
          return showAuthError(new Error(bn ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' : 'Password must be at least 6 characters.'));
        }
        if (pwd !== pwd2) {
          return showAuthError(new Error(bn ? 'দুটি পাসওয়ার্ড মেলেনি।' : 'Passwords do not match.'));
        }
        const nextBtn = document.getElementById('signupNextBtn');
        if (nextBtn) nextBtn.disabled = true;
        try {
          const fullName = [first, last].filter(Boolean).join(' ');
          const handleBase = `${first}${last}`.toLowerCase().replace(/[^a-z0-9]/g, '') || 'barta';
          const user = await registerWithEmail({
            displayName: fullName,
            username: `${handleBase}${Math.floor(10 + Math.random() * 90)}`,
            phone,
            email,
            password: pwd
          });
          if (pendingSignupPhotoFile && user?.id) {
            try {
              const avatarUrl = await uploadMediaFile('avatars', user.id, pendingSignupPhotoFile, 'jpg');
              await updateUserProfile(user.id, { avatarUrl });
            } catch (e) {
              console.warn('Optional signup avatar upload skipped:', e.message);
            }
          }
          sessionStorage.setItem('barta_bio_pending', btoa(unescape(encodeURIComponent(JSON.stringify({ email, pwd })))));
          signupStep = 1;
          pendingSignupPhotoFile = null;
          showToast(bn ? 'বার্তায় স্বাগতম!' : 'Welcome to Barta!', 'success');
        } catch (err) {
          showAuthError(err);
        } finally {
          if (nextBtn) nextBtn.disabled = false;
        }
      }
    });

    signupForm.addEventListener('submit', e => {
      e.preventDefault();
      document.getElementById('signupNextBtn')?.click();
    });

    signinForm.addEventListener('submit', async e => {
      e.preventDefault();
      authError.classList.add('hidden');
      const email = document.getElementById('loginEmail').value;
      const pwd = loginPassword.value;
      try {
        await loginWithEmail(email, pwd);
        sessionStorage.setItem('barta_bio_pending', btoa(unescape(encodeURIComponent(JSON.stringify({ email, pwd })))));
      } catch (err) {
        showAuthError(err);
      }
    });

    resetForm.addEventListener('submit', async e => {
      e.preventDefault();
      authError.classList.add('hidden');
      try {
        await resetPassword(document.getElementById('resetEmail').value);
        showToast('Password reset email sent!', 'success');
      } catch (err) {
        showAuthError(err);
      }
    });

    const handleGoogleAuth = async () => {
      authError.classList.add('hidden');
      try {
        await loginWithGoogle();
      } catch (err) {
        showAuthError(err);
      }
    };
    googleSignInBtn.addEventListener('click', handleGoogleAuth);
    document.getElementById('signupGoogleTopBtn')?.addEventListener('click', handleGoogleAuth);
    document.getElementById('signupGoogleBotBtn')?.addEventListener('click', handleGoogleAuth);

    const handleBioClick = async () => {
      authError.classList.add('hidden');
      await loginWithDeviceBiometrics();
    };
    bioQuickBtn.addEventListener('click', handleBioClick);
    biometricBtn.addEventListener('click', handleBioClick);
    renderSignupStep();
  }

  function showAuthError(err) {
    let msg = err.message || 'Authentication failed';
    if (err.code === 'auth/unauthorized-domain') {
      msg = `Domain "${location.hostname}" is not authorized in Firebase Console → Authentication → Settings → Authorized domains. Add "${location.hostname}" there or use Email Sign In.`;
    }
    authError.textContent = msg;
    authError.classList.remove('hidden');
  }

  function switchToSection(sec) {
    navBtns.forEach(b => b.classList.toggle('active', b.dataset.section === sec));
    paneSections.forEach(p => p.classList.toggle('active', p.id === `sec-${sec}`));
    mainApp.classList.remove('room-open');
  }

  function openNotificationsOverview() {
    infoModalTitle.textContent = 'Notifications & Announcements';
    const itemsHtml = latestBroadcasts.length
      ? latestBroadcasts.map(b => `<div class="fmodal-section"><strong>${escapeHtml(b.title || 'Barta System')}</strong><p class="muted-text" style="margin-top:4px;">${escapeHtml(b.message || '')}</p></div>`).join('')
      : '<div class="fmodal-section"><div class="muted-text">All message, group and status alerts are up to date.</div></div>';
    infoModalBody.innerHTML = `${itemsHtml}<button type="button" id="openNotifSettingsShortcut" class="btn-primary-sm full-width">Notification Preferences</button>`;
    infoModalBody.querySelector('#openNotifSettingsShortcut')?.addEventListener('click', () => {
      roomInfoModal.classList.add('hidden');
      openNotifPrefsModal(getFeatureCtx());
    });
    roomInfoModal.classList.remove('hidden');
  }

  // --- App Listeners ---
  function bindAppListeners() {
    pinUnlockBtn.addEventListener('click', () => {
      const saved = localStorage.getItem('barta_app_pin');
      if (pinUnlockInput.value === saved) {
        pinLockOverlay.classList.add('hidden');
        pinUnlockInput.value = '';
      } else {
        showToast('Incorrect PIN', 'error');
      }
    });

    navBtns.forEach(btn => {
      btn.addEventListener('click', () => switchToSection(btn.dataset.section));
    });

    dismissBroadcastBtn.addEventListener('click', () => broadcastBanner.classList.add('hidden'));

    // Header actions across sections
    const jumpToSettings = () => {
      switchToSection('profile');
      setTimeout(() => profileSettingsSection.scrollIntoView({ behavior: 'smooth' }), 60);
    };
    document.getElementById('chatsTopSearchBtn')?.addEventListener('click', () => chatSearchInput.focus());
    document.getElementById('chatsTopBellBtn')?.addEventListener('click', openNotificationsOverview);
    document.getElementById('chatsTopGearBtn')?.addEventListener('click', jumpToSettings);

    document.getElementById('groupsTopSearchBtn')?.addEventListener('click', () => groupSearchInput.focus());
    document.getElementById('groupsTopBellBtn')?.addEventListener('click', openNotificationsOverview);
    document.getElementById('groupsTopGearBtn')?.addEventListener('click', jumpToSettings);

    document.getElementById('statusSearchBtn')?.addEventListener('click', () => {
      statusSearchWrap.classList.toggle('hidden');
      if (!statusSearchWrap.classList.contains('hidden')) statusSearchInput.focus();
    });
    document.getElementById('statusPrivacyBtn')?.addEventListener('click', () => openPrivacySettingsModal(getFeatureCtx()));
    document.getElementById('statusBellBtn')?.addEventListener('click', openNotificationsOverview);
    document.getElementById('statusGearBtn')?.addEventListener('click', jumpToSettings);

    document.getElementById('contactsTopSearchBtn')?.addEventListener('click', () => {
      contactsSearchWrap.classList.toggle('hidden');
      if (!contactsSearchWrap.classList.contains('hidden')) contactsSearchInput.focus();
    });
    document.getElementById('contactsSearchFabBtn')?.addEventListener('click', () => {
      contactsSearchWrap.classList.remove('hidden');
      contactsSearchInput.focus();
    });
    document.getElementById('contactsTopBellBtn')?.addEventListener('click', openNotificationsOverview);
    document.getElementById('contactsTopGearBtn')?.addEventListener('click', jumpToSettings);

    // Hero Sun/Moon Theme Toggles (Screenshots 1 & 3)
    const toggleDayNight = () => {
      const next = document.body.classList.contains('dark') ? 'light' : 'dark';
      applyThemeMode(next);
      showToast(next === 'dark' ? 'Dark theme active 🌙' : 'Light theme active ☀️');
    };
    document.getElementById('chatsThemeToggleBtn')?.addEventListener('click', toggleDayNight);
    document.getElementById('groupsThemeToggleBtn')?.addEventListener('click', toggleDayNight);
    document.getElementById('statusThemeToggleBtn')?.addEventListener('click', toggleDayNight);

    // Chats Filters (scoped cleanly to #sec-chats!)
    chatSearchInput.addEventListener('input', renderChatList);
    groupSearchInput.addEventListener('input', renderGroupsList);
    statusSearchInput?.addEventListener('input', renderStories);
    servicesSearchInput.addEventListener('input', renderServices);

    const groupsFilterEls = document.querySelectorAll('#groupsFilterPills .pill');
    groupsFilterEls.forEach(p => {
      p.addEventListener('click', () => {
        groupsFilterEls.forEach(x => x.classList.remove('active'));
        p.classList.add('active');
        groupFilter = p.dataset.gfilter || 'all';
        renderGroupsList();
      });
    });

    const chatsFilterEls = document.querySelectorAll('#sec-chats .apk-filter-pills .pill');
    chatsFilterEls.forEach(p => {
      p.addEventListener('click', () => {
        chatsFilterEls.forEach(x => x.classList.remove('active'));
        p.classList.add('active');
        chatFilter = p.dataset.filter;
        renderChatList();
      });
    });

    document.getElementById('chatsFilterTuneBtn')?.addEventListener('click', () => {
      const modal = document.getElementById('featureDetailModal');
      document.getElementById('featureModalTitle').textContent = 'Filter Conversations';
      const bodyEl = document.getElementById('featureModalBody');
      const opts = [
        ['all', '⊞ # All Conversations'],
        ['unread', '💬 Unread Messages'],
        ['favorites', '★ Favorite Chats'],
        ['groups', '👥 Groups Only'],
        ['pinned', '📌 Pinned Chats'],
        ['archived', '📥 Archived Chats'],
        ['locked', '🔒 Locked Chats']
      ];
      bodyEl.innerHTML = `<div class="fmodal-list">${opts.map(([k, lbl]) => `
        <button type="button" class="fmodal-choice ${chatFilter === k ? 'active' : ''}" data-pick-filter="${k}">
          <span>${lbl}</span><span>${chatFilter === k ? '✓' : '›'}</span>
        </button>
      `).join('')}</div>`;
      modal.classList.remove('hidden');
      bodyEl.querySelectorAll('[data-pick-filter]').forEach(btn => {
        btn.addEventListener('click', () => {
          chatFilter = btn.dataset.pickFilter;
          chatsFilterEls.forEach(x => x.classList.toggle('active', x.dataset.filter === chatFilter));
          renderChatList();
          closeFeatureModal();
        });
      });
    });

    document.getElementById('refreshChatsBtn')?.addEventListener('click', () => {
      renderActiveNow();
      renderChatList();
      showToast('Chats synced!', 'success');
    });

    document.getElementById('refreshGroupsBtn')?.addEventListener('click', () => {
      renderGroupsList();
      showToast('Groups synced!', 'success');
    });

    document.getElementById('joinGroupCodeBtn')?.addEventListener('click', () => {
      const modal = document.getElementById('featureDetailModal');
      document.getElementById('featureModalTitle').textContent = 'Join Group via Invite Code';
      const bodyEl = document.getElementById('featureModalBody');
      bodyEl.innerHTML = `
        <p class="muted-text" style="margin-bottom:10px;">Paste a Barta group invite code (or barta://group/CODE link):</p>
        <input id="joinCodeInput" type="text" class="search-input" placeholder="e.g. A1B2C3D4" style="margin-bottom:12px;">
        <div class="fmodal-actions">
          <button type="button" id="joinCodeOkBtn" class="btn-primary-sm">Join Group</button>
        </div>
      `;
      modal.classList.remove('hidden');
      bodyEl.querySelector('#joinCodeOkBtn')?.addEventListener('click', async () => {
        const val = bodyEl.querySelector('#joinCodeInput').value;
        try {
          const grp = await joinGroupByCode(val, currentUser.id);
          closeFeatureModal();
          openChannelRoom(grp.id);
          showToast(`Joined group "${grp.name}"!`, 'success');
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    // Status Filter Pills
    const statusFilterEls = document.querySelectorAll('#statusFilterPills .pill');
    statusFilterEls.forEach(p => {
      p.addEventListener('click', () => {
        statusFilterEls.forEach(x => x.classList.remove('active'));
        p.classList.add('active');
        statusFilter = p.dataset.sfilter;
        renderStories();
      });
    });

    myStatusCardTrigger?.addEventListener('click', e => {
      if (e.target.closest('.my-status-actions')) return;
      const mine = allStories.find(s => s.isMine);
      if (mine) openStoryViewer(mine);
      else textStoryModal.classList.remove('hidden');
    });

    newStatusFabBtn?.addEventListener('click', () => {
      const modal = document.getElementById('featureDetailModal');
      document.getElementById('featureModalTitle').textContent = 'New Status Update';
      const bodyEl = document.getElementById('featureModalBody');
      bodyEl.innerHTML = `
        <div class="fmodal-list">
          <button type="button" class="fmodal-choice" id="pickTextStoryOpt"><span>✏️ Create Text Status</span><span>›</span></button>
          <button type="button" class="fmodal-choice" id="pickMediaStoryOpt"><span>📷 Upload Photo / Video Status</span><span>›</span></button>
        </div>
      `;
      modal.classList.remove('hidden');
      bodyEl.querySelector('#pickTextStoryOpt')?.addEventListener('click', () => {
        closeFeatureModal();
        textStoryModal.classList.remove('hidden');
      });
      bodyEl.querySelector('#pickMediaStoryOpt')?.addEventListener('click', () => {
        closeFeatureModal();
        storyMediaInput.click();
      });
    });

    // Services 3-dot Menu
    document.getElementById('sebaMenuBtn')?.addEventListener('click', () => {
      const modal = document.getElementById('featureDetailModal');
      document.getElementById('featureModalTitle').textContent = 'সেবা কেন্দ্র মেনু';
      const bodyEl = document.getElementById('featureModalBody');
      bodyEl.innerHTML = `
        <div class="fmodal-list">
          <button type="button" class="fmodal-choice" data-seba-open="govt"><span>🏛️ সকল সরকারি ও নাগরিক সেবা</span><span>›</span></button>
          <button type="button" class="fmodal-choice" data-seba-open="travel"><span>✈️ ভ্রমণ ও টিকেট সেবা</span><span>›</span></button>
          <button type="button" class="fmodal-choice" data-seba-open="emergency"><span>📞 জরুরি হেল্পলাইন ডিরেক্টরি</span><span>›</span></button>
          <button type="button" class="fmodal-choice" data-seba-open="edu"><span>🎓 শিক্ষা ও অন্যান্য সেবা</span><span>›</span></button>
        </div>
      `;
      modal.classList.remove('hidden');
      bodyEl.querySelectorAll('[data-seba-open]').forEach(btn => {
        btn.addEventListener('click', () => {
          closeFeatureModal();
          openServicesCategoryModal(btn.dataset.sebaOpen);
        });
      });
    });

    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => {
        stopQrScannerStream();
        document.getElementById(btn.dataset.closeModal).classList.add('hidden');
      });
    });

    newChatBtn.addEventListener('click', openNewChatModal);
    newChatSearch.addEventListener('input', renderNewChatModalUsers);
    newGroupBtn.addEventListener('click', openCreateGroupModal);
    createGroupForm.addEventListener('submit', handleCreateGroup);

    backToListBtn.addEventListener('click', () => {
      mainApp.classList.remove('room-open');
      activeChannelId = null;
      if (unsubMessages) { unsubMessages(); unsubMessages = null; }
      roomSearchBar.classList.add('hidden');
      roomSearchInput.value = '';
    });

    // Room Header Search & More Menu (Screenshot 2)
    roomMsgSearchBtn?.addEventListener('click', () => {
      roomSearchBar.classList.toggle('hidden');
      if (!roomSearchBar.classList.contains('hidden')) roomSearchInput.focus();
      else {
        roomSearchInput.value = '';
        renderMessages();
      }
    });
    closeRoomSearchBtn?.addEventListener('click', () => {
      roomSearchBar.classList.add('hidden');
      roomSearchInput.value = '';
      renderMessages();
    });
    roomSearchInput?.addEventListener('input', renderMessages);

    roomMoreMenuBtn?.addEventListener('click', () => {
      const ch = getActiveChannel();
      if (!ch) return;
      const meta = resolveChannelMeta(ch);
      const modal = document.getElementById('featureDetailModal');
      document.getElementById('featureModalTitle').textContent = meta.name || 'Chat Actions';
      const bodyEl = document.getElementById('featureModalBody');
      bodyEl.innerHTML = `
        <div class="fmodal-list">
          <button type="button" class="fmodal-choice" id="rmInfoAct"><span>ℹ️ ${ch.isGroup ? 'Group Info & Members' : 'Contact Info'}</span><span>›</span></button>
          <button type="button" class="fmodal-choice" id="rmTranslateAct"><span>🌐 Translate Messages</span><span>›</span></button>
          <button type="button" class="fmodal-choice" id="rmPinAct"><span>${ch.isPinned ? '📍 Unpin Chat' : '📌 Pin Chat'}</span><span>›</span></button>
          <button type="button" class="fmodal-choice" id="rmFavAct"><span>${ch.isFavorite ? '★ Remove from Favorites' : '☆ Add to Favorites'}</span><span>›</span></button>
          <button type="button" class="fmodal-choice" id="rmMuteAct"><span>${ch.isMuted ? '🔔 Unmute Notifications' : '🔇 Mute Notifications'}</span><span>›</span></button>
          <button type="button" class="fmodal-choice" id="rmExportAct"><span>⬇ Export Chat Transcript</span><span>›</span></button>
          <button type="button" class="fmodal-choice" id="rmArchiveAct"><span>${ch.isArchived ? '📤 Unarchive Chat' : '📥 Archive Chat'}</span><span>›</span></button>
        </div>
      `;
      modal.classList.remove('hidden');
      bodyEl.querySelector('#rmInfoAct')?.addEventListener('click', () => { closeFeatureModal(); openRoomInfoModal(); });
      bodyEl.querySelector('#rmTranslateAct')?.addEventListener('click', () => { openChatTranslationModal(getFeatureCtx()); });
      bodyEl.querySelector('#rmPinAct')?.addEventListener('click', async () => { closeFeatureModal(); await roomPinBtn.click(); });
      bodyEl.querySelector('#rmFavAct')?.addEventListener('click', async () => {
        await updateChannelFields(ch.id, { isFavorite: !ch.isFavorite });
        closeFeatureModal();
        showToast(ch.isFavorite ? 'Removed from Favorites' : 'Added to Favorites!', 'success');
      });
      bodyEl.querySelector('#rmMuteAct')?.addEventListener('click', async () => { closeFeatureModal(); await roomMuteBtn.click(); });
      bodyEl.querySelector('#rmExportAct')?.addEventListener('click', () => { closeFeatureModal(); exportActiveChat(); });
      bodyEl.querySelector('#rmArchiveAct')?.addEventListener('click', async () => {
        await updateChannelFields(ch.id, { isArchived: !ch.isArchived });
        closeFeatureModal();
        showToast(ch.isArchived ? 'Unarchived chat' : 'Archived chat', 'success');
      });
    });

    roomPinBtn.addEventListener('click', async () => {
      const ch = getActiveChannel();
      if (!ch) return;
      await updateChannelFields(ch.id, { isPinned: !ch.isPinned });
      showToast(ch.isPinned ? 'Unpinned chat' : 'Pinned chat', 'success');
    });

    roomMuteBtn.addEventListener('click', async () => {
      const ch = getActiveChannel();
      if (!ch) return;
      await updateChannelFields(ch.id, { isMuted: !ch.isMuted });
      showToast(ch.isMuted ? 'Unmuted chat' : 'Muted notifications', 'success');
    });

    roomExportBtn.addEventListener('click', exportActiveChat);
    roomInfoBtn.addEventListener('click', openRoomInfoModal);
    roomHeaderInfoTrigger.addEventListener('click', openRoomInfoModal);

    // Smart Quick Replies (Screenshot 2)
    document.querySelectorAll('#smartReplyBar .smart-chip').forEach(btn => {
      btn.addEventListener('click', async () => {
        const text = btn.dataset.reply;
        if (!text || !activeChannelId || !currentUser) return;
        try {
          await sendChatMessage(activeChannelId, currentUser, { content: text, mediaType: 'NONE' });
        } catch (err) {
          showToast(`Send failed: ${err.message}`, 'error');
        }
      });
    });

    emojiToggleBtn?.addEventListener('click', ev => {
      ev.stopPropagation();
      emojiPickerPopover.classList.toggle('hidden');
    });

    messageInput.addEventListener('input', () => {
      updateMicOrSendButton();
      if (!activeChannelId || !currentUser) return;
      setTypingStatus(activeChannelId, currentUser.id, messageInput.value.trim().length > 0);
      clearTimeout(typingTimeout);
      typingTimeout = setTimeout(() => {
        if (activeChannelId && currentUser) setTypingStatus(activeChannelId, currentUser.id, false);
      }, 2500);
    });

    messageForm.addEventListener('submit', async e => {
      e.preventDefault();
      const text = messageInput.value.trim();
      if (!text || !activeChannelId || !currentUser) return;
      messageInput.value = '';
      updateMicOrSendButton();
      const replyPayload = replyingTo ? { replyToId: replyingTo.id, replyToText: replyingTo.text } : {};
      clearReply();
      try {
        await sendChatMessage(activeChannelId, currentUser, { content: text, mediaType: 'NONE', ...replyPayload });
      } catch (err) {
        showToast(`Send failed: ${err.message}`, 'error');
      }
    });

    cancelReplyBtn.addEventListener('click', clearReply);

    mediaUploadInput.addEventListener('change', async () => {
      const file = mediaUploadInput.files[0];
      mediaUploadInput.value = '';
      if (!file || !activeChannelId || !currentUser) return;
      const mime = file.type || '';
      const mediaType = mime.startsWith('image/') ? 'IMAGE' : mime.startsWith('video/') ? 'VIDEO' : mime.startsWith('audio/') ? 'AUDIO' : 'FILE';
      try {
        showToast('Uploading attachment...');
        const url = await uploadMediaFile('chat_attachments', currentUser.id, file);
        await sendChatMessage(activeChannelId, currentUser, {
          content: mediaType === 'FILE' ? file.name : '',
          mediaType,
          mediaUrl: url
        });
        showToast('Attachment sent!', 'success');
      } catch (err) {
        showToast(`Upload failed: ${err.message}`, 'error');
      }
    });

    recordVoiceBtn.addEventListener('click', startVoiceRecording);
    if (voiceToTextBtn) {
      voiceToTextBtn.addEventListener('click', () => startSpeechToText(messageInput, voiceToTextBtn));
    }
    stopSendVoiceBtn.addEventListener('click', () => stopVoiceRecording(true));
    cancelVoiceBtn.addEventListener('click', () => stopVoiceRecording(false));

    // Stories Creation
    createTextStoryBtn.addEventListener('click', () => textStoryModal.classList.remove('hidden'));
    document.querySelectorAll('.color-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
        dot.classList.add('active');
        selectedStoryColor = dot.dataset.color;
        storyColorPreview.style.background = selectedStoryColor;
      });
    });

    textStoryForm.addEventListener('submit', async e => {
      e.preventDefault();
      const caption = textStoryInput.value.trim();
      if (!caption || !currentUser) return;
      try {
        await postStatusStory(currentUser, {
          mediaType: 'TEXT',
          caption,
          backgroundColorHex: selectedStoryColor,
          privacy: storyPrivacySelect.value
        });
        textStoryInput.value = '';
        textStoryModal.classList.add('hidden');
        showToast('Story posted for 24 hours!', 'success');
      } catch (err) {
        showToast(`Story failed: ${err.message}`, 'error');
      }
    });

    createMediaStoryBtn.addEventListener('click', () => storyMediaInput.click());
    storyMediaInput.addEventListener('change', () => {
      const file = storyMediaInput.files[0];
      storyMediaInput.value = '';
      if (!file) return;
      pendingStoryFile = file;
      mediaStoryPreviewWrap.innerHTML = '';
      const url = URL.createObjectURL(file);
      const el = document.createElement(file.type.startsWith('video/') ? 'video' : 'img');
      el.src = url;
      if (el.tagName === 'VIDEO') el.controls = true;
      mediaStoryPreviewWrap.appendChild(el);
      mediaStoryModal.classList.remove('hidden');
    });

    mediaStoryForm.addEventListener('submit', async e => {
      e.preventDefault();
      if (!pendingStoryFile || !currentUser) return;
      const isVideo = pendingStoryFile.type.startsWith('video/');
      try {
        showToast('Uploading story...');
        const url = await uploadMediaFile('statuses', currentUser.id, pendingStoryFile);
        await postStatusStory(currentUser, {
          mediaType: isVideo ? 'VIDEO' : 'IMAGE',
          mediaUrl: url,
          caption: mediaStoryCaption.value.trim()
        });
        pendingStoryFile = null;
        mediaStoryCaption.value = '';
        mediaStoryModal.classList.add('hidden');
        showToast('Media story posted!', 'success');
      } catch (err) {
        showToast(`Upload failed: ${err.message}`, 'error');
      }
    });

    svCloseBtn.addEventListener('click', closeStoryViewer);
    svPrevTap.addEventListener('click', () => stepStory(-1));
    svNextTap.addEventListener('click', () => stepStory(1));
    svDeleteBtn.addEventListener('click', async () => {
      if (!svGroup) return;
      const item = svGroup.items[svIndex];
      if (!item) return;
      await deleteStory(item.id);
      closeStoryViewer();
      showToast('Story deleted', 'success');
    });
    document.querySelectorAll('.sv-react-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!svGroup || !currentUser) return;
        const item = svGroup.items[svIndex];
        if (!item) return;
        await reactToStory(item, currentUser, btn.dataset.emoji);
        showToast(`Reacted ${btn.dataset.emoji}`, 'success');
      });
    });
    svViewerCountBtn.addEventListener('click', () => {
      if (!svGroup) return;
      const item = svGroup.items[svIndex];
      const viewers = (item && item.viewers) || [];
      infoModalTitle.textContent = `Story Viewers (${viewers.length})`;
      infoModalBody.innerHTML = viewers.length === 0
        ? '<p class="muted-text">No viewers yet.</p>'
        : viewers.map(v => `<div class="chat-row"><div class="avatar-circle small">${escapeHtml((v.userName || 'U')[0])}</div><div><strong>${escapeHtml(v.userName || 'Barta User')}</strong><div class="muted-text">${formatTime(v.timestamp)}</div></div></div>`).join('');
      roomInfoModal.classList.remove('hidden');
    });

    // Contacts (Screenshot 6)
    contactsSearchInput.addEventListener('input', renderContacts);
    document.querySelectorAll('#contactsFilterPills [data-cfilter]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#contactsFilterPills [data-cfilter]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        contactsFilter = btn.dataset.cfilter;
        renderContacts();
      });
    });
    document.getElementById('syncContactsBtn')?.addEventListener('click', () => {
      renderContacts();
      showToast(`Synced ${allUsers.length} Barta users`, 'success');
    });
    document.getElementById('addContactBtn')?.addEventListener('click', () => {
      openAddContactModal(getFeatureCtx());
    });
    document.getElementById('contactsQrConnectBtn')?.addEventListener('click', () => {
      openQrConnectModal('scan');
    });
    document.getElementById('contactsNewGroupBtn')?.addEventListener('click', () => {
      openCreateGroupModal();
    });
    document.getElementById('inviteFriendsPillBtn')?.addEventListener('click', async () => {
      const code = getBartaIdCode(currentUser?.id);
      const url = getConnectUrl(currentUser?.id);
      const text = `Connect with me on Barta Chat! My Barta ID is ${code}: ${url}`;
      if (navigator.share) {
        try { await navigator.share({ title: 'Connect on Barta Chat', text, url }); return; } catch {}
      }
      await navigator.clipboard?.writeText(url);
      showToast('Connect link copied to clipboard!', 'success');
    });

    // Profile & Settings (Screenshots 7 & 8)
    avatarFileInput.addEventListener('change', async () => {
      const file = avatarFileInput.files[0];
      avatarFileInput.value = '';
      if (!file || !currentUser) return;
      try {
        showToast('Uploading profile photo...');
        const url = await uploadMediaFile('avatars', currentUser.id, file);
        await updateUserProfile(currentUser.id, { avatarUrl: url });
        currentUser.avatarUrl = url;
        updateProfileUi();
        showToast('Profile photo updated!', 'success');
      } catch (err) {
        showToast(`Avatar error: ${err.message}`, 'error');
      }
    });

    const openEditProfileFn = () => editProfileModal.classList.remove('hidden');
    openEditProfileModalBtn.addEventListener('click', openEditProfileFn);
    profileEditTopBtn.addEventListener('click', openEditProfileFn);
    profileQuickEditFab?.addEventListener('click', openEditProfileFn);
    document.getElementById('personalInfoRowBtn')?.addEventListener('click', openEditProfileFn);
    document.getElementById('personalPhoneRowBtn')?.addEventListener('click', openEditProfileFn);

    profileGearBtn.addEventListener('click', () => profileSettingsSection.scrollIntoView({ behavior: 'smooth' }));
    profileSearchBtn?.addEventListener('click', () => {
      switchToSection('contacts');
      contactsSearchWrap.classList.remove('hidden');
      contactsSearchInput.focus();
    });
    profileBellBtn?.addEventListener('click', openNotificationsOverview);

    // Availability dot pills (Screenshot 8)
    document.querySelectorAll('#availabilityRow .avail-pill').forEach(btn => {
      btn.addEventListener('click', async () => {
        document.querySelectorAll('#availabilityRow .avail-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const mode = btn.dataset.avail;
        const dot = btn.dataset.dot || '#22c55e';
        const label = mode === 'busy' ? 'Busy' : mode === 'dnd' ? 'Away' : 'Online';
        profileOnlinePill.innerHTML = `<span class="dot-green" style="background:${dot};"></span> ${label}`;
        if (currentUser) {
          await setPresence(currentUser.id, mode === 'online').catch(() => {});
        }
        showToast(`Status set to ${label}`);
      });
    });

    viewQrPassBtn.addEventListener('click', () => openQrConnectModal('myqr'));
    idCardScanBox.addEventListener('click', () => openQrConnectModal('scan'));
    profileQrTopBtn.addEventListener('click', () => openQrConnectModal('myqr'));

    copyBartaIdBtn.addEventListener('click', async () => {
      const code = getBartaIdCode(currentUser?.id);
      try {
        await navigator.clipboard.writeText(code);
        showToast(`Copied ${code}!`, 'success');
      } catch {
        showToast(code, 'success');
      }
    });

    const shareProfileFn = async () => {
      const code = getBartaIdCode(currentUser?.id);
      const url = getConnectUrl(currentUser?.id);
      const text = `Connect with me on Barta Chat! My Barta ID is ${code}: ${url}`;
      if (navigator.share) {
        try { await navigator.share({ title: 'Connect on Barta Chat', text, url }); return; } catch {}
      }
      try {
        await navigator.clipboard.writeText(url);
        showToast('Connect link copied!', 'success');
      } catch {
        showToast(url);
      }
    };
    shareProfileBtn.addEventListener('click', shareProfileFn);
    sharePassBtn.addEventListener('click', shareProfileFn);

    profileForm.addEventListener('submit', async e => {
      e.preventDefault();
      if (!currentUser) return;
      const updates = {
        displayName: profDisplayName.value.trim() || currentUser.displayName,
        username: profUsername.value.trim().toLowerCase(),
        phone: profPhone.value.trim(),
        statusMessage: profBio.value.trim()
      };
      try {
        await updateUserProfile(currentUser.id, updates);
        Object.assign(currentUser, updates);
        updateProfileUi();
        editProfileModal.classList.add('hidden');
        showToast('Profile saved!', 'success');
      } catch (err) {
        showToast(`Save failed: ${err.message}`, 'error');
      }
    });

    darkModeToggle.addEventListener('change', () => {
      applyThemeMode(darkModeToggle.checked ? 'dark' : 'light');
    });
    document.querySelectorAll('.theme-seg').forEach(btn => {
      btn.addEventListener('click', () => applyThemeMode(btn.dataset.theme));
    });

    setupBiometricBtn?.addEventListener('click', async () => {
      const existing = localStorage.getItem('barta_bio_vault');
      if (existing) {
        if (confirm('Disable Biometric Login on this device?')) {
          localStorage.removeItem('barta_bio_vault');
          bioStatusLabel.textContent = 'Not set up on this device';
          showToast('Biometric Login disabled', 'success');
        }
        return;
      }
      try {
        await enrollDeviceBiometrics();
      } catch (err) {
        showToast(`Biometric setup failed: ${err.message}`, 'error');
      }
    });

    applyVisualPrefs(prefs);
    document.getElementById('featureModalCloseBtn')?.addEventListener('click', closeFeatureModal);
    document.getElementById('roomTranslateBtn')?.addEventListener('click', () => openChatTranslationModal(getFeatureCtx()));

    document.querySelectorAll('.accent-pill[data-accent]').forEach(btn => {
      btn.addEventListener('click', () => {
        prefs.accent = btn.dataset.accent;
        savePrefs(prefs);
        showToast(`Theme accent: ${btn.textContent}`, 'success');
      });
    });

    document.getElementById('settingsSearchInput')?.addEventListener('input', e => {
      const q = e.target.value.trim().toLowerCase();
      document.querySelectorAll('#profileSettingsSection [data-setting-kw]').forEach(el => {
        const text = `${el.textContent} ${el.dataset.settingKw || ''}`.toLowerCase();
        el.classList.toggle('hidden', Boolean(q) && !text.includes(q));
      });
    });

    document.getElementById('accountSettingsBtn')?.addEventListener('click', () => openAccountSettingsModal(getFeatureCtx()));
    document.getElementById('appLanguageBtn')?.addEventListener('click', () => openAppLanguageModal(getFeatureCtx()));
    document.getElementById('chatPrefsBtn')?.addEventListener('click', () => openChatPrefsModal(getFeatureCtx()));
    document.getElementById('notifPrefsBtn')?.addEventListener('click', () => openNotifPrefsModal(getFeatureCtx()));
    configurePinBtn.addEventListener('click', () => openSecurityModal(getFeatureCtx()));
    privacyBtn.addEventListener('click', () => openPrivacySettingsModal(getFeatureCtx()));
    storageDataBtn.addEventListener('click', () => openStorageDataModal(getFeatureCtx()));
    helpSupportBtn.addEventListener('click', () => openHelpSupportModal(getFeatureCtx()));
    aboutBartaBtn.addEventListener('click', () => openAboutBartaModal());

    logoutBtn.addEventListener('click', async () => {
      await logoutUser(currentUser?.id);
    });

    document.addEventListener('click', e => {
      if (!reactionPicker.contains(e.target) && !e.target.classList.contains('react-trigger')) {
        reactionPicker.classList.add('hidden');
      }
      if (emojiPickerPopover && !emojiPickerPopover.contains(e.target) && e.target !== emojiToggleBtn) {
        emojiPickerPopover.classList.add('hidden');
      }
    });
  }

  function getFeatureCtx() {
    return {
      prefs,
      currentUser,
      allUsers,
      usersMap,
      allChannels,
      allStories,
      escapeHtml,
      showToast,
      toggleBlockUser,
      toggleSavedContact,
      startChatWithUser: async user => {
        const ch = await resolveOrCreateDirectChannel(currentUser, user);
        switchToSection('chats');
        openChannelRoom(ch.id);
      },
      openEditProfile: () => editProfileModal.classList.remove('hidden'),
      openQrPass: () => openQrConnectModal('myqr'),
      openQrScanner: () => openQrConnectModal('scan'),
      resolveConnectPayload: raw => handleConnectPayload(raw),
      onContactsUpdated: () => {
        renderChatList();
        renderActiveNow();
        renderContacts();
        if (activeChannelId) updateRoomHeader();
      },
      updatePinLabel: () => {
        const hasPin = Boolean(localStorage.getItem('barta_app_pin'));
        pinStatusLabel.textContent = hasPin ? 'App Lock PIN: Enabled • 2FA & Sessions' : 'End-to-end encryption & security alerts';
      },
      exportActiveOrFirstChat: () => {
        if (activeChannelId) return exportActiveChat();
        showToast('Open any chat first to export its transcript.');
      },
      clearLocalCache: () => {
        renderChatList();
        renderContacts();
      },
      translateRecentMessages: async () => {
        const recent = (activeMessages || []).filter(m => m.content).slice(-5);
        if (recent.length === 0) return showToast('Open a chat with text messages to translate.');
        const from = prefs.translateFrom || 'auto';
        const target = prefs.translateTo || 'bn';
        const textBlock = recent.map(m => `${m.senderName || 'User'}: ${m.content}`).join('\n');
        window.open(`https://translate.google.com/?sl=${encodeURIComponent(from)}&tl=${encodeURIComponent(target)}&text=${encodeURIComponent(textBlock)}&op=translate`, '_blank');
      }
    };
  }

  // --- Active Now Strip (Screenshot 1) ---
  function renderActiveNow() {
    const peers = allUsers.filter(u => u.id !== currentUser?.id);
    const online = peers.filter(u => u.isOnline);
    const shown = online.length > 0 ? online : peers.slice(0, 6);
    if (activeNowCountText) activeNowCountText.textContent = `${online.length} online`;
    if (!activeNowStrip) return;

    if (shown.length === 0) {
      activeNowStrip.innerHTML = '<div class="muted-text" style="padding:8px 0;">No contacts online right now</div>';
      return;
    }

    activeNowStrip.innerHTML = '';
    shown.forEach(peer => {
      const name = prefs.nicknames?.[peer.id] || peer.displayName || peer.username || 'Barta User';
      const el = document.createElement('div');
      el.className = 'active-peer-item';
      el.innerHTML = `
        <div class="active-peer-ring">
          ${peer.avatarUrl ? `<img src="${escapeHtml(peer.avatarUrl)}" alt="">` : escapeHtml(name[0].toUpperCase())}
          ${peer.isOnline ? '<span class="online-dot"></span>' : ''}
        </div>
        <span class="active-peer-name">${escapeHtml(name)}</span>
      `;
      el.addEventListener('click', async () => {
        const ch = await resolveOrCreateDirectChannel(currentUser, peer);
        openChannelRoom(ch.id);
      });
      activeNowStrip.appendChild(el);
    });
  }

  // --- Channel Helpers ---
  function getActiveChannel() {
    return allChannels.find(c => c.id === activeChannelId) || null;
  }

  function resolveChannelMeta(ch) {
    if (ch.isGroup) {
      return { name: ch.name || 'Group Chat', avatar: ch.avatarUrl || '', online: false, peer: null };
    }
    const peerId = (ch.participantIds || []).find(id => id !== currentUser?.id);
    const peer = peerId ? usersMap.get(peerId) : null;
    const nick = peerId ? prefs.nicknames?.[peerId] : '';
    return {
      name: nick || (peer && (peer.displayName || peer.username)) || ch.name || 'Barta User',
      avatar: (peer && peer.avatarUrl) || ch.avatarUrl || '',
      online: Boolean(peer ? peer.isOnline : ch.isOnline),
      peer
    };
  }

  function openChatRowMenu(ch, meta) {
    const isLocked = Boolean(prefs.lockedChats[ch.id]);
    const modal = document.getElementById('featureDetailModal');
    const titleEl = document.getElementById('featureModalTitle');
    const bodyEl = document.getElementById('featureModalBody');
    if (!modal || !titleEl || !bodyEl) return;
    titleEl.textContent = meta.name || 'Chat Options';
    bodyEl.innerHTML = `
      <div class="fmodal-list">
        <button type="button" class="fmodal-choice" id="cmPinBtn"><span>${ch.isPinned ? '📌 Unpin Chat' : '📌 Pin Chat'}</span><span>›</span></button>
        <button type="button" class="fmodal-choice" id="cmFavBtn"><span>${ch.isFavorite ? '★ Remove from Favorites' : '☆ Add to Favorites'}</span><span>›</span></button>
        <button type="button" class="fmodal-choice" id="cmMuteBtn"><span>${ch.isMuted ? '🔔 Unmute Chat' : '🔇 Mute Chat'}</span><span>›</span></button>
        <button type="button" class="fmodal-choice" id="cmArchiveBtn"><span>${ch.isArchived ? '📤 Unarchive Chat' : '📥 Archive Chat'}</span><span>›</span></button>
        <button type="button" class="fmodal-choice" id="cmLockBtn"><span>${isLocked ? '🔓 Unlock Chat' : '🔒 Lock Chat (4-Digit PIN)'}</span><span>›</span></button>
        <button type="button" class="fmodal-choice" id="cmDeleteBtn" style="color:#ff7b7b;"><span>🗑️ ${ch.isGroup ? 'Delete / Leave Group' : 'Delete Chat'}</span><span>›</span></button>
      </div>
    `;
    modal.classList.remove('hidden');

    bodyEl.querySelector('#cmPinBtn')?.addEventListener('click', async () => {
      await updateChannelFields(ch.id, { isPinned: !ch.isPinned });
      closeFeatureModal();
      showToast(ch.isPinned ? 'Chat unpinned' : 'Chat pinned!');
    });
    bodyEl.querySelector('#cmFavBtn')?.addEventListener('click', async () => {
      await updateChannelFields(ch.id, { isFavorite: !ch.isFavorite });
      closeFeatureModal();
      showToast(ch.isFavorite ? 'Removed from Favorites' : 'Added to Favorites!', 'success');
    });
    bodyEl.querySelector('#cmMuteBtn')?.addEventListener('click', async () => {
      await updateChannelFields(ch.id, { isMuted: !ch.isMuted });
      closeFeatureModal();
      showToast(ch.isMuted ? 'Notifications unmuted' : 'Chat muted');
    });
    bodyEl.querySelector('#cmArchiveBtn')?.addEventListener('click', async () => {
      await updateChannelFields(ch.id, { isArchived: !ch.isArchived });
      closeFeatureModal();
      showToast(ch.isArchived ? 'Chat unarchived' : 'Chat archived');
    });
    bodyEl.querySelector('#cmLockBtn')?.addEventListener('click', () => {
      const appPin = localStorage.getItem('barta_app_pin');
      if (isLocked) {
        promptPinModal('Unlock Chat PIN', 'Enter your 4-digit PIN to unlock this chat:', entered => {
          if (entered !== (appPin || prefs.chatLockPin)) return showToast('Incorrect PIN. Try again.', 'error');
          delete prefs.lockedChats[ch.id];
          savePrefs(prefs);
          closeFeatureModal();
          renderChatList();
          showToast('Chat unlocked!', 'success');
        });
      } else {
        promptPinModal('Set Chat Lock PIN', 'Enter a 4-digit PIN to lock & hide this chat from your main list:', entered => {
          if (!/^\d{4}$/.test(entered)) return showToast('PIN must be 4 digits', 'error');
          if (!appPin) localStorage.setItem('barta_app_pin', entered);
          prefs.chatLockPin = entered;
          prefs.lockedChats[ch.id] = true;
          savePrefs(prefs);
          closeFeatureModal();
          renderChatList();
          showToast('Chat locked!', 'success');
        });
      }
    });
    bodyEl.querySelector('#cmDeleteBtn')?.addEventListener('click', async () => {
      if (!confirm(`Delete "${meta.name}"?`)) return;
      if (ch.isGroup) await leaveGroup(ch.id, currentUser.id);
      else await deleteChannel(ch.id);
      if (activeChannelId === ch.id) {
        activeChannelId = null;
        activeRoom.classList.add('hidden');
        emptyRoomState.classList.remove('hidden');
      }
      closeFeatureModal();
      showToast('Conversation removed');
    });
  }

  function renderChatList() {
    const q = chatSearchInput.value.trim().toLowerCase();
    let totalUnread = 0;

    const filtered = allChannels.filter(ch => {
      totalUnread += ch.unreadCount || 0;
      const isLocked = Boolean(prefs.lockedChats[ch.id]);
      if (chatFilter === 'locked') {
        if (!isLocked) return false;
      } else if (isLocked) {
        return false;
      }

      if (chatFilter === 'archived') {
        if (!ch.isArchived) return false;
      } else if (chatFilter !== 'locked' && ch.isArchived) {
        return false;
      }
      if (chatFilter === 'unread' && !(ch.unreadCount > 0)) return false;
      if (chatFilter === 'favorites' && !ch.isFavorite) return false;
      if (chatFilter === 'pinned' && !ch.isPinned) return false;
      if (chatFilter === 'groups' && !ch.isGroup) return false;

      if (q) {
        const meta = resolveChannelMeta(ch);
        if (!`${meta.name} ${ch.lastMessage || ''}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
      return (b.lastMessageTime || b.createdAt || 0) - (a.lastMessageTime || a.createdAt || 0);
    });

    if (totalUnread > 0) {
      navUnreadBadge.textContent = totalUnread > 99 ? '99+' : String(totalUnread);
      navUnreadBadge.classList.remove('hidden');
    } else {
      navUnreadBadge.classList.add('hidden');
    }

    if (filtered.length === 0) {
      const emptyMsg = chatFilter === 'locked'
        ? 'No locked chats.<br>Tap ⋮ on any chat to lock it with a 4-digit PIN.'
        : chatFilter === 'favorites'
          ? 'No favorite chats yet.<br>Tap ⋮ on any chat to add it to Favorites.'
          : chatFilter === 'archived'
            ? 'No archived chats.'
            : 'No conversations yet.<br>Tap <b>New Chat</b> below to message any Barta user!';
      chatListContainer.innerHTML = `<div class="empty-state">${emptyMsg}</div>`;
      return;
    }

    chatListContainer.innerHTML = '';
    filtered.forEach(ch => {
      const meta = resolveChannelMeta(ch);
      const row = document.createElement('div');
      row.className = `chat-row${ch.id === activeChannelId ? ' active' : ''}`;
      const avatarText = ch.isGroup ? '#' : escapeHtml((meta.name || 'B')[0].toUpperCase());
      const previewText = ch.lastMessage ? escapeHtml(ch.lastMessage) : 'Encrypted Message';
      row.innerHTML = `
        <div class="avatar-circle">
          ${meta.avatar ? `<img src="${escapeHtml(meta.avatar)}" alt="">` : avatarText}
          ${meta.online ? '<span class="online-dot"></span>' : ''}
        </div>
        <div class="chat-row-body">
          <div class="chat-row-top">
            <span class="chat-row-name">${escapeHtml(meta.name)}</span>
            <span class="chat-row-time">${formatTime(ch.lastMessageTime || ch.createdAt)}</span>
          </div>
          <div class="chat-row-bottom">
            <span class="chat-row-preview"><span class="msg-lock-ico">${ico('lock', 12)}</span> ${previewText}</span>
            <span class="chat-row-badges">
              ${ch.isFavorite ? ico('star', 12) : ''}
              ${ch.isPinned ? ico('pin', 12) : ''}
              ${ch.isMuted ? ico('bell', 12) : ''}
              ${ch.unreadCount > 0 ? `<span class="unread-pill">${ch.unreadCount}</span>` : ''}
            </span>
          </div>
        </div>
        <button type="button" class="chat-row-more-btn" title="More Options">${ico('more', 19)}</button>
      `;
      row.querySelector('.chat-row-more-btn')?.addEventListener('click', e => {
        e.stopPropagation();
        openChatRowMenu(ch, meta);
      });
      row.addEventListener('click', () => {
        if (prefs.lockedChats[ch.id]) {
          const expected = localStorage.getItem('barta_app_pin') || prefs.chatLockPin;
          promptPinModal('Unlock Chat', 'Enter your 4-digit PIN to unlock this conversation:', entered => {
            if (entered !== expected) return showToast('Incorrect PIN. Try again.', 'error');
            closeFeatureModal();
            openChannelRoom(ch.id);
          });
          return;
        }
        openChannelRoom(ch.id);
      });
      chatListContainer.appendChild(row);
    });
  }

  function renderGroupsList() {
    const q = groupSearchInput.value.trim().toLowerCase();
    const groups = allChannels.filter(ch => {
      if (!ch.isGroup) return false;
      if (groupFilter === 'unread' && !(ch.unreadCount > 0)) return false;
      if (groupFilter === 'favorites' && !ch.isFavorite) return false;
      if (q && !`${ch.name || ''} ${ch.inviteCode || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (groups.length === 0) {
      groupsListContainer.innerHTML = `<div class="empty-state">No groups yet.<br>Tap <b>New Group</b> below to create a Barta group!</div>`;
      return;
    }

    groupsListContainer.innerHTML = '';
    groups.forEach(ch => {
      const meta = resolveChannelMeta(ch);
      const row = document.createElement('div');
      row.className = `chat-row${ch.id === activeChannelId ? ' active' : ''}`;
      row.innerHTML = `
        <div class="avatar-circle">${ico('grp', 21)}</div>
        <div class="chat-row-body">
          <div class="chat-row-top">
            <span class="chat-row-name">${escapeHtml(ch.name || 'Group')}</span>
            <span class="chat-row-time">${formatTime(ch.lastMessageTime || ch.createdAt)}</span>
          </div>
          <div class="chat-row-bottom">
            <span class="chat-row-preview"><span class="msg-lock-ico">${ico('lock', 12)}</span> ${(ch.participantIds || []).length} members • ${escapeHtml(ch.lastMessage || 'Encrypted Message')}</span>
          </div>
        </div>
        <button type="button" class="chat-row-more-btn" title="More Options">${ico('more', 19)}</button>
      `;
      row.querySelector('.chat-row-more-btn')?.addEventListener('click', e => {
        e.stopPropagation();
        openChatRowMenu(ch, meta);
      });
      row.addEventListener('click', () => openChannelRoom(ch.id));
      groupsListContainer.appendChild(row);
    });
  }

  function openChannelRoom(channelId) {
    activeChannelId = channelId;
    clearReply();
    roomSearchBar.classList.add('hidden');
    roomSearchInput.value = '';
    emptyRoomState.classList.add('hidden');
    activeRoom.classList.remove('hidden');
    mainApp.classList.add('room-open');
    renderChatList();
    updateRoomHeader();

    if (unsubMessages) unsubMessages();
    unsubMessages = listenChannelMessages(channelId, msgs => {
      activeMessages = msgs;
      renderMessages();
      if (currentUser) markMessagesRead(channelId, currentUser.id, msgs);
    });
  }

  function updateRoomHeader() {
    const ch = getActiveChannel();
    if (!ch) return;
    const meta = resolveChannelMeta(ch);
    roomTitle.textContent = meta.name;
    roomAvatarWrap.innerHTML = meta.avatar
      ? `<img src="${escapeHtml(meta.avatar)}" alt="">`
      : escapeHtml((meta.name || 'B')[0].toUpperCase());

    roomHeaderOnlineDot?.classList.toggle('hidden', ch.isGroup || !meta.online);

    const now = Date.now();
    const typingEntries = Object.entries(ch.typingUsers || {}).filter(([uid, ts]) =>
      uid !== currentUser?.id && typeof ts === 'number' && (now - ts) < 6000
    );

    if (typingEntries.length > 0) roomSubtitle.textContent = 'typing...';
    else if (ch.isGroup) roomSubtitle.textContent = `${(ch.participantIds || []).length} members`;
    else if (meta.online) roomSubtitle.textContent = 'Online';
    else if (meta.peer && meta.peer.lastSeenTime) roomSubtitle.textContent = `Last seen ${formatTime(meta.peer.lastSeenTime)}`;
    else roomSubtitle.textContent = 'Offline';

    roomPinBtn.textContent = ch.isPinned ? '📍' : '📌';
    roomMuteBtn.textContent = ch.isMuted ? '🔇' : '🔔';

    const banner = document.getElementById('pinnedMsgBanner');
    const pinTextEl = document.getElementById('pinnedMsgText');
    const pinJumpEl = document.getElementById('pinnedMsgJump');
    const unpinBtn = document.getElementById('unpinMsgBannerBtn');
    if (banner && pinTextEl) {
      if (ch.pinnedMessageId && ch.pinnedMessageText) {
        pinTextEl.textContent = ch.pinnedMessageText;
        banner.classList.remove('hidden');
        if (pinJumpEl) {
          pinJumpEl.onclick = () => {
            const target = messagesList.querySelector(`[data-msg-id="${CSS.escape(ch.pinnedMessageId)}"]`);
            if (target) {
              target.scrollIntoView({ behavior: 'smooth', block: 'center' });
              target.classList.add('msg-highlight-flash');
              setTimeout(() => target.classList.remove('msg-highlight-flash'), 1600);
            }
          };
        }
        if (unpinBtn) {
          const canUnpin = !ch.isGroup || ch.ownerId === currentUser?.id || (ch.adminIds || []).includes(currentUser?.id) || ch.permissions?.onlyAdminsCanPinMessages === false;
          unpinBtn.classList.toggle('hidden', !canUnpin);
          unpinBtn.onclick = async () => {
            await pinChannelMessage(ch.id, null);
            showToast('Message unpinned');
          };
        }
      } else {
        banner.classList.add('hidden');
      }
    }
  }

  function createVoiceNotePlayer(url, captionText, timeLabel, tick) {
    const card = document.createElement('div');
    card.className = 'voice-note-card';
    const heights = [8, 16, 11, 20, 14, 22, 10, 18, 12, 19, 9, 15, 21, 13, 17, 10, 14, 18];
    const rates = [1.0, 1.5, 2.0];
    let rateIdx = 0;

    card.innerHTML = `
      <div class="vn-top-row">
        <button type="button" class="vn-play-btn" title="Play/Pause">${ico('play', 18)}</button>
        <div class="vn-wave-col">
          <div class="vn-bars">
            ${heights.map((h, i) => `<span class="vn-bar" data-idx="${i}" style="height:${h}px;"></span>`).join('')}
          </div>
          <div class="vn-time-row">
            <span class="vn-dur">0:00</span>
            <button type="button" class="vn-speed-btn">1.0x</button>
          </div>
        </div>
      </div>
      <div class="vn-caption-text">${ico('mic', 13)} Voice Note${captionText ? `<br>${ico('edit', 12)} ${escapeHtml(captionText)}` : ''}</div>
      <div class="msg-meta"><span class="msg-lock-ico">${ico('lock', 10)}</span><span>${timeLabel}</span>${tick ? `<span class="${tick === '✓✓' ? 'msg-tick-read' : ''}">${tick}</span>` : ''}</div>
    `;

    const audio = new Audio(url);
    const playBtn = card.querySelector('.vn-play-btn');
    const durEl = card.querySelector('.vn-dur');
    const speedBtn = card.querySelector('.vn-speed-btn');
    const bars = card.querySelectorAll('.vn-bar');

    const fmtSec = s => {
      if (!Number.isFinite(s)) return '0:00';
      const m = Math.floor(s / 60);
      const sec = String(Math.floor(s % 60)).padStart(2, '0');
      return `${m}:${sec}`;
    };

    audio.addEventListener('loadedmetadata', () => {
      durEl.textContent = fmtSec(audio.duration);
    });
    audio.addEventListener('timeupdate', () => {
      durEl.textContent = fmtSec(audio.currentTime);
      const ratio = audio.duration ? (audio.currentTime / audio.duration) : 0;
      const lit = Math.round(ratio * bars.length);
      bars.forEach((b, idx) => b.classList.toggle('played', idx < lit));
    });
    audio.addEventListener('ended', () => {
      playBtn.innerHTML = ico('play', 18);
      bars.forEach(b => b.classList.remove('played'));
      if (activeAudioPlayer === audio) activeAudioPlayer = null;
    });

    playBtn.addEventListener('click', () => {
      if (audio.paused) {
        if (activeAudioPlayer && activeAudioPlayer !== audio) activeAudioPlayer.pause();
        activeAudioPlayer = audio;
        audio.play().catch(() => showToast('Unable to play voice note', 'error'));
        playBtn.innerHTML = ico('pause', 18);
      } else {
        audio.pause();
        playBtn.innerHTML = ico('play', 18);
      }
    });
    speedBtn.addEventListener('click', () => {
      rateIdx = (rateIdx + 1) % rates.length;
      audio.playbackRate = rates[rateIdx];
      speedBtn.textContent = `${rates[rateIdx].toFixed(1)}x`;
    });

    return card;
  }

  function renderMessages() {
    const q = (roomSearchInput?.value || '').trim().toLowerCase();
    const list = q ? activeMessages.filter(m => (m.content || '').toLowerCase().includes(q)) : activeMessages;

    if (list.length === 0) {
      messagesList.innerHTML = `<div class="empty-state">${q ? 'No messages match your search.' : 'No messages yet. Say hello! 👋'}</div>`;
      return;
    }

    const ch = getActiveChannel();
    messagesList.innerHTML = '';
    let lastDateStr = '';

    list.forEach(m => {
      const tsMs = toMillis(m.timestamp);
      if (tsMs) {
        const dStr = new Date(tsMs).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
        if (dStr !== lastDateStr) {
          lastDateStr = dStr;
          const divider = document.createElement('div');
          divider.className = 'date-divider-pill';
          divider.textContent = dStr;
          messagesList.appendChild(divider);
        }
      }

      const isMe = m.senderId === currentUser?.id;
      const wrap = document.createElement('div');
      wrap.className = `msg-wrap ${isMe ? 'me' : 'peer'}`;
      wrap.dataset.msgId = m.id;

      if (!isMe) {
        const senderLbl = document.createElement('div');
        senderLbl.className = 'msg-peer-label';
        senderLbl.textContent = prefs.nicknames?.[m.senderId] || m.senderName || 'Barta User';
        wrap.appendChild(senderLbl);
      }

      const bubble = document.createElement('div');
      bubble.className = 'msg-bubble';
      const timeLabel = tsMs ? new Date(tsMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
      const tick = isMe ? ((Array.isArray(m.readBy) && m.readBy.length > 1) || m.isRead ? '✓✓' : '✓') : '';

      if (m.mediaUrl && m.mediaType === 'AUDIO') {
        bubble.appendChild(createVoiceNotePlayer(m.mediaUrl, m.content, timeLabel, tick));
      } else {
        let inner = '';
        if (m.isForwarded) {
          inner += `<div class="msg-forwarded-lbl">↪ Forwarded</div>`;
        }
        if (m.replyToText) {
          inner += `<div class="msg-reply-quote">${escapeHtml(m.replyToText)}</div>`;
        }
        if (m.mediaUrl) {
          if (m.mediaType === 'IMAGE') {
            inner += `<a href="${escapeHtml(m.mediaUrl)}" target="_blank" rel="noopener"><img src="${escapeHtml(m.mediaUrl)}" class="msg-media" alt="Photo"></a>`;
          } else if (m.mediaType === 'VIDEO') {
            inner += `<video src="${escapeHtml(m.mediaUrl)}" controls class="msg-media"></video>`;
          } else {
            inner += `<a href="${escapeHtml(m.mediaUrl)}" target="_blank" rel="noopener" style="color:inherit;font-weight:700;">Download Attachment</a><br>`;
          }
        }
        if (m.content) inner += `<div>${escapeHtml(m.content)}</div>`;
        inner += `<div class="msg-meta"><span class="msg-lock-ico">${ico('lock', 10)}</span><span>${timeLabel}</span>${tick ? `<span class="${tick === '✓✓' ? 'msg-tick-read' : ''}">${tick}</span>` : ''}</div>`;
        bubble.innerHTML = inner;
      }

      if (!isMe) {
        const rowAvatar = document.createElement('div');
        rowAvatar.className = 'msg-row-with-avatar';
        const mini = document.createElement('div');
        mini.className = 'msg-peer-mini-av';
        mini.textContent = (prefs.nicknames?.[m.senderId] || m.senderName || 'B')[0].toUpperCase();
        rowAvatar.appendChild(mini);
        rowAvatar.appendChild(bubble);
        wrap.appendChild(rowAvatar);
      } else {
        wrap.appendChild(bubble);
      }

      const rxEntries = Object.entries(m.reactions || {}).filter(([, count]) => count > 0);
      if (rxEntries.length > 0) {
        const rxRow = document.createElement('div');
        rxRow.className = 'msg-reactions-row';
        rxEntries.forEach(([emoji, count]) => {
          const btn = document.createElement('button');
          btn.className = 'reaction-chip';
          btn.type = 'button';
          btn.textContent = `${emoji} ${count}`;
          btn.addEventListener('click', () => toggleMessageReaction(activeChannelId, m.id, currentUser.id, emoji, m));
          rxRow.appendChild(btn);
        });
        wrap.appendChild(rxRow);
      }

      const actions = document.createElement('div');
      actions.className = 'msg-hover-actions';
      const replyBtn = document.createElement('button');
      replyBtn.className = 'msg-mini-btn';
      replyBtn.type = 'button';
      replyBtn.textContent = 'Reply';
      replyBtn.addEventListener('click', () => setReply(m.id, m.content || m.mediaType));
      actions.appendChild(replyBtn);

      const fwdBtn = document.createElement('button');
      fwdBtn.className = 'msg-mini-btn';
      fwdBtn.type = 'button';
      fwdBtn.textContent = 'Forward';
      fwdBtn.addEventListener('click', () => openForwardMessageModal(m));
      actions.appendChild(fwdBtn);

      const canPin = !ch?.isGroup || ch.ownerId === currentUser?.id || (ch.adminIds || []).includes(currentUser?.id) || ch.permissions?.onlyAdminsCanPinMessages === false;
      if (canPin) {
        const pinBtn = document.createElement('button');
        pinBtn.className = 'msg-mini-btn';
        pinBtn.type = 'button';
        pinBtn.textContent = ch?.pinnedMessageId === m.id ? 'Unpin' : 'Pin';
        pinBtn.addEventListener('click', async () => {
          if (!activeChannelId) return;
          const next = ch?.pinnedMessageId === m.id ? null : m;
          await pinChannelMessage(activeChannelId, next, currentUser?.displayName || 'User');
          showToast(next ? 'Message pinned in chat!' : 'Message unpinned');
        });
        actions.appendChild(pinBtn);
      }

      const reactBtn = document.createElement('button');
      reactBtn.className = 'msg-mini-btn react-trigger';
      reactBtn.type = 'button';
      reactBtn.textContent = '😊';
      reactBtn.addEventListener('click', ev => openReactionPicker(ev, m));
      actions.appendChild(reactBtn);

      if (isMe) {
        const delBtn = document.createElement('button');
        delBtn.className = 'msg-mini-btn';
        delBtn.type = 'button';
        delBtn.textContent = 'Delete';
        delBtn.addEventListener('click', () => deleteChatMessage(activeChannelId, m.id));
        actions.appendChild(delBtn);
      }

      wrap.appendChild(actions);
      messagesList.appendChild(wrap);
    });
    messagesList.scrollTop = messagesList.scrollHeight;
  }

  function openForwardMessageModal(msg) {
    const modal = document.getElementById('featureDetailModal');
    document.getElementById('featureModalTitle').textContent = 'Forward Message';
    const bodyEl = document.getElementById('featureModalBody');
    const channelItems = allChannels.filter(c => !c.isArchived);
    const peerItems = allUsers.filter(u => u.id !== currentUser?.id);

    bodyEl.innerHTML = `
      <p class="muted-text" style="margin-bottom:10px;">Select a chat or user to forward: "${escapeHtml((msg.content || msg.mediaType || 'Message').slice(0, 60))}"</p>
      <div class="fmodal-list" style="max-height:320px;overflow-y:auto;">
        ${channelItems.map(c => {
          const meta = resolveChannelMeta(c);
          return `<button type="button" class="fmodal-choice" data-fwd-ch="${escapeHtml(c.id)}"><span>${c.isGroup ? '# ' : ''}${escapeHtml(meta.name)}</span><span>Forward ›</span></button>`;
        }).join('')}
        ${peerItems.map(u => {
          const nm = prefs.nicknames?.[u.id] || u.displayName || u.username || u.email || 'User';
          return `<button type="button" class="fmodal-choice" data-fwd-user="${escapeHtml(u.id)}"><span>@${escapeHtml(nm)}</span><span>DM ›</span></button>`;
        }).join('')}
      </div>
    `;
    modal.classList.remove('hidden');

    bodyEl.querySelectorAll('[data-fwd-ch]').forEach(btn => {
      btn.addEventListener('click', async () => {
        await sendChatMessage(btn.dataset.fwdCh, currentUser, {
          content: msg.content || '',
          mediaType: msg.mediaType || 'NONE',
          mediaUrl: msg.mediaUrl || '',
          isForwarded: true
        });
        closeFeatureModal();
        showToast('Message forwarded!', 'success');
      });
    });

    bodyEl.querySelectorAll('[data-fwd-user]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const peer = usersMap.get(btn.dataset.fwdUser);
        if (!peer) return;
        const ch = await resolveOrCreateDirectChannel(currentUser, peer);
        await sendChatMessage(ch.id, currentUser, {
          content: msg.content || '',
          mediaType: msg.mediaType || 'NONE',
          mediaUrl: msg.mediaUrl || '',
          isForwarded: true
        });
        closeFeatureModal();
        showToast(`Forwarded to ${peer.displayName || peer.username}!`, 'success');
      });
    });
  }

  function openReactionPicker(ev, msg) {
    ev.stopPropagation();
    const rect = ev.target.getBoundingClientRect();
    reactionPicker.style.top = `${Math.max(12, rect.top - 48)}px`;
    reactionPicker.style.left = `${Math.min(window.innerWidth - 230, Math.max(12, rect.left - 80))}px`;
    reactionPicker.classList.remove('hidden');

    reactionPicker.querySelectorAll('button').forEach(btn => {
      btn.onclick = async () => {
        reactionPicker.classList.add('hidden');
        await toggleMessageReaction(activeChannelId, msg.id, currentUser.id, btn.dataset.emoji, msg);
      };
    });
  }

  function setReply(id, text) {
    replyingTo = { id, text: String(text || '').slice(0, 120) };
    replyPreviewText.textContent = replyingTo.text;
    replyBar.classList.remove('hidden');
    messageInput.focus();
  }

  function clearReply() {
    replyingTo = null;
    replyBar.classList.add('hidden');
  }

  async function startVoiceRecording() {
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      showToast('Voice recording is not supported in this browser.', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = e => { if (e.data.size > 0) audioChunks.push(e.data); };
      mediaRecorder.start();

      recordSeconds = 0;
      recordingTimer.textContent = 'Recording voice note... 0:00';
      recordingBar.classList.remove('hidden');
      recordTimerInterval = setInterval(() => {
        recordSeconds++;
        const mins = Math.floor(recordSeconds / 60);
        const secs = String(recordSeconds % 60).padStart(2, '0');
        recordingTimer.textContent = `Recording voice note... ${mins}:${secs}`;
      }, 1000);
    } catch {
      showToast('Microphone permission denied', 'error');
    }
  }

  function stopVoiceRecording(shouldSend) {
    clearInterval(recordTimerInterval);
    recordingBar.classList.add('hidden');
    if (!mediaRecorder) return;

    const recorder = mediaRecorder;
    mediaRecorder = null;

    recorder.onstop = async () => {
      recorder.stream.getTracks().forEach(t => t.stop());
      if (!shouldSend || audioChunks.length === 0 || !activeChannelId || !currentUser) return;
      const blob = new Blob(audioChunks, { type: recorder.mimeType || 'audio/webm' });
      try {
        showToast('Sending voice note...');
        const url = await uploadMediaFile('chat_voice_notes', currentUser.id, blob, 'webm');
        await sendChatMessage(activeChannelId, currentUser, { content: '', mediaType: 'AUDIO', mediaUrl: url });
        showToast('Voice note sent!', 'success');
      } catch (err) {
        showToast(`Voice upload failed: ${err.message}`, 'error');
      }
    };
    recorder.stop();
  }

  function exportChatAsTxt(ch) {
    const lines = activeMessages.map(m =>
      `[${new Date(m.timestamp).toLocaleString()}] ${m.senderName || m.senderId}: ${m.content || m.mediaUrl || m.mediaType}`
    );
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(ch.name || 'barta-chat').replace(/[^a-z0-9_-]/gi, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Chat exported as .txt!', 'success');
  }

  function exportChatAsPdf(ch, meta) {
    const win = window.open('', '_blank', 'width=760,height=900');
    if (!win) {
      showToast('Pop-up blocked — allow pop-ups to save PDF', 'error');
      return;
    }
    const rows = activeMessages.map(m => `
      <div style="margin-bottom:10px;padding:8px 12px;border-radius:10px;border:1px solid #d1e7dd;background:${m.senderId === currentUser?.id ? '#ecfdf5' : '#f8fafc'};">
        <div style="font-size:11px;color:#475569;margin-bottom:3px;"><strong>${escapeHtml(m.senderName || 'User')}</strong> · ${escapeHtml(new Date(m.timestamp).toLocaleString())}</div>
        <div style="font-size:13.5px;color:#0f172a;white-space:pre-wrap;">${escapeHtml(m.content || m.mediaUrl || `[${m.mediaType || 'Media'}]`)}</div>
      </div>
    `).join('');
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(meta.name)} — Barta Transcript</title></head><body style="font-family:system-ui,sans-serif;padding:24px;max-width:720px;margin:auto;"><h2 style="color:#0b7a5a;margin-bottom:4px;">Barta (Chat) — Conversation Transcript</h2><p style="color:#64748b;font-size:13px;margin-bottom:18px;">Chat: ${escapeHtml(meta.name)} • Exported ${escapeHtml(new Date().toLocaleString())}</p>${rows || '<p>No messages.</p>'}</body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
    showToast('Print / Save as PDF opened!', 'success');
  }

  function exportActiveChat() {
    const ch = getActiveChannel();
    if (!ch) return;
    const meta = resolveChannelMeta(ch);
    const modal = document.getElementById('featureDetailModal');
    document.getElementById('featureModalTitle').textContent = 'Export Chat Transcript';
    const bodyEl = document.getElementById('featureModalBody');
    bodyEl.innerHTML = `
      <p class="muted-text" style="margin-bottom:12px;">Choose export format for "${escapeHtml(meta.name)}":</p>
      <div class="fmodal-list">
        <button type="button" class="fmodal-choice" id="expTxtBtn"><span>📄 Export as Text (.txt)</span><span>›</span></button>
        <button type="button" class="fmodal-choice" id="expPdfBtn"><span>🖨️ Export as PDF (.pdf)</span><span>›</span></button>
      </div>
    `;
    modal.classList.remove('hidden');
    bodyEl.querySelector('#expTxtBtn')?.addEventListener('click', () => {
      closeFeatureModal();
      exportChatAsTxt(ch);
    });
    bodyEl.querySelector('#expPdfBtn')?.addEventListener('click', () => {
      closeFeatureModal();
      exportChatAsPdf(ch, meta);
    });
  }

  function openRoomInfoModal() {
    const ch = getActiveChannel();
    if (!ch) return;
    const meta = resolveChannelMeta(ch);
    infoModalTitle.textContent = ch.isGroup ? 'Group Info' : 'Contact Info';

    let html = `<div style="text-align:center;margin-bottom:14px;">
      <div class="avatar-circle lg" style="margin:0 auto 8px;">
        ${meta.avatar ? `<img src="${escapeHtml(meta.avatar)}">` : escapeHtml((meta.name || 'B')[0].toUpperCase())}
      </div>
      <h3>${escapeHtml(meta.name)}</h3>
      <p class="muted-text">${escapeHtml(ch.description || (meta.peer && (meta.peer.statusMessage || meta.peer.email)) || '')}</p>
    </div>`;

    if (ch.isGroup) {
      const isMeOwner = ch.ownerId === currentUser?.id;
      const isMeAdmin = isMeOwner || (ch.adminIds || []).includes(currentUser?.id);
      const perm = ch.permissions || {};
      const adminsCanEdit = perm.onlyAdminsCanEditInfo !== false;
      const adminsCanPin = perm.onlyAdminsCanPinMessages !== false;
      const membersCanEdit = Boolean(perm.membersCanEditInfo);

      html += `<div style="margin-bottom:10px;font-size:12.5px;"><strong>Invite Code:</strong> <code>${escapeHtml(ch.inviteCode || ch.id)}</code></div>`;
      html += `<div style="margin-bottom:8px;font-size:12.5px;"><strong>Members (${(ch.participantIds || []).length}):</strong></div>`;
      (ch.participantIds || []).forEach(uid => {
        const u = usersMap.get(uid);
        const uname = prefs.nicknames?.[uid] || (u && (u.displayName || u.username)) || uid;
        const isAdmin = (ch.adminIds || []).includes(uid) || ch.ownerId === uid;
        html += `<div class="chat-row"><div class="avatar-circle small">${escapeHtml(uname[0].toUpperCase())}</div><div style="flex:1"><strong>${escapeHtml(uname)}</strong>${isAdmin ? ' <span class="unread-pill">Admin</span>' : ''}</div></div>`;
      });

      if (isMeAdmin) {
        html += `<div class="fmodal-section" style="margin-top:12px;">
          <div style="font-weight:800;font-size:12.5px;margin-bottom:6px;color:var(--barta-emerald);">Group Permissions</div>
          <label class="fmodal-toggle" style="padding:5px 0;">
            <span>Admins can edit group info</span>
            <input type="checkbox" class="switch-input" id="gpAdminsEdit" ${adminsCanEdit ? 'checked' : ''}>
          </label>
          <label class="fmodal-toggle" style="padding:5px 0;">
            <span>Admins can pin messages</span>
            <input type="checkbox" class="switch-input" id="gpAdminsPin" ${adminsCanPin ? 'checked' : ''}>
          </label>
          <label class="fmodal-toggle" style="padding:5px 0;">
            <span>Members can edit group info</span>
            <input type="checkbox" class="switch-input" id="gpMembersEdit" ${membersCanEdit ? 'checked' : ''}>
          </label>
        </div>`;
      }

      const nonMembers = allUsers.filter(u => !(ch.participantIds || []).includes(u.id));
      if (nonMembers.length > 0) {
        html += `<div style="display:flex;gap:6px;margin-top:10px;">
          <select id="addMemberSelect" class="dash-select" style="flex:1;padding:7px 10px;font-size:12.5px;">
            ${nonMembers.map(u => `<option value="${escapeHtml(u.id)}">${escapeHtml(u.displayName || u.username || u.email || u.id)}</option>`).join('')}
          </select>
          <button id="addMemberBtn" class="btn-primary-sm" type="button">+ Add</button>
        </div>`;
      }
      html += `<div style="display:flex;gap:8px;margin-top:14px;">
        <button id="archiveChatBtn" class="btn-secondary-sm" style="flex:1">${ch.isArchived ? 'Unarchive' : 'Archive'}</button>
        <button id="leaveGroupBtn" class="btn-danger" style="flex:1">Leave Group</button>
      </div>`;
    } else {
      if (meta.peer) {
        const curNick = prefs.nicknames?.[meta.peer.id] || '';
        html += `<div class="fmodal-section">
          <label class="fmodal-label">Custom Local Nickname</label>
          <div style="display:flex;gap:6px;">
            <input id="peerNickInput" type="text" class="search-input" value="${escapeHtml(curNick)}" placeholder="Set nickname for ${escapeHtml(meta.name)}...">
            <button id="peerNickSaveBtn" type="button" class="btn-primary-sm">Save</button>
          </div>
        </div>`;
      }
      html += `<div style="display:flex;gap:8px;margin-top:14px;">
        <button id="archiveChatBtn" class="btn-secondary-sm" style="flex:1">${ch.isArchived ? 'Unarchive Chat' : 'Archive Chat'}</button>
      </div>`;
    }

    infoModalBody.innerHTML = html;

    const bindPerm = (elId, key) => {
      document.getElementById(elId)?.addEventListener('change', async e => {
        const nextPerm = { ...(ch.permissions || {}), [key]: e.target.checked };
        ch.permissions = nextPerm;
        await updateChannelFields(ch.id, { permissions: nextPerm });
        showToast('Group permissions updated!', 'success');
      });
    };
    bindPerm('gpAdminsEdit', 'onlyAdminsCanEditInfo');
    bindPerm('gpAdminsPin', 'onlyAdminsCanPinMessages');
    bindPerm('gpMembersEdit', 'membersCanEditInfo');

    document.getElementById('peerNickSaveBtn')?.addEventListener('click', () => {
      if (!meta.peer) return;
      const val = document.getElementById('peerNickInput')?.value.trim() || '';
      if (!prefs.nicknames) prefs.nicknames = {};
      if (val) prefs.nicknames[meta.peer.id] = val;
      else delete prefs.nicknames[meta.peer.id];
      savePrefs(prefs);
      updateRoomHeader();
      renderChatList();
      renderActiveNow();
      renderContacts();
      roomInfoModal.classList.add('hidden');
      showToast(val ? `Nickname saved as "${val}"` : 'Nickname cleared', 'success');
    });

    const addMemberBtn = document.getElementById('addMemberBtn');
    const addMemberSelect = document.getElementById('addMemberSelect');
    if (addMemberBtn && addMemberSelect) {
      addMemberBtn.onclick = async () => {
        const uid = addMemberSelect.value;
        if (!uid) return;
        await addGroupMembers(ch.id, [uid]);
        showToast('Member added to group!', 'success');
        roomInfoModal.classList.add('hidden');
      };
    }
    const archBtn = document.getElementById('archiveChatBtn');
    if (archBtn) {
      archBtn.onclick = async () => {
        await updateChannelFields(ch.id, { isArchived: !ch.isArchived });
        roomInfoModal.classList.add('hidden');
        showToast(ch.isArchived ? 'Chat unarchived' : 'Chat archived', 'success');
      };
    }
    const leaveBtn = document.getElementById('leaveGroupBtn');
    if (leaveBtn) {
      leaveBtn.onclick = async () => {
        await leaveGroup(ch.id, currentUser.id);
        roomInfoModal.classList.add('hidden');
        mainApp.classList.remove('room-open');
        activeChannelId = null;
        showToast('Left group', 'success');
      };
    }

    roomInfoModal.classList.remove('hidden');
  }

  function openNewChatModal() {
    newChatSearch.value = '';
    renderNewChatModalUsers();
    newChatModal.classList.remove('hidden');
  }

  function renderNewChatModalUsers() {
    const q = newChatSearch.value.trim().toLowerCase();
    const peers = allUsers.filter(u => u.id !== currentUser?.id && (
      !q || `${u.displayName || ''} ${u.username || ''} ${u.email || ''} ${u.phone || ''}`.toLowerCase().includes(q)
    ));

    if (peers.length === 0) {
      newChatUserList.innerHTML = '<div class="empty-state">No matching Barta users found.</div>';
      return;
    }

    newChatUserList.innerHTML = '';
    peers.forEach(peer => {
      const row = document.createElement('div');
      row.className = 'chat-row';
      const name = peer.displayName || peer.username || peer.email || 'Barta User';
      row.innerHTML = `
        <div class="avatar-circle small">
          ${peer.avatarUrl ? `<img src="${escapeHtml(peer.avatarUrl)}">` : escapeHtml(name[0].toUpperCase())}
        </div>
        <div class="chat-row-body">
          <div class="chat-row-name">${escapeHtml(name)}</div>
          <div class="chat-row-preview">${escapeHtml(peer.statusMessage || peer.email || '')}</div>
        </div>
      `;
      row.addEventListener('click', async () => {
        newChatModal.classList.add('hidden');
        const ch = await resolveOrCreateDirectChannel(currentUser, peer);
        openChannelRoom(ch.id);
      });
      newChatUserList.appendChild(row);
    });
  }

  function openCreateGroupModal() {
    groupNameInput.value = '';
    groupDescInput.value = '';
    groupMembersPicker.innerHTML = '';
    const peers = allUsers.filter(u => u.id !== currentUser?.id);
    peers.forEach(peer => {
      const label = document.createElement('label');
      label.className = 'chat-row';
      const name = peer.displayName || peer.username || peer.email || 'Barta User';
      label.innerHTML = `
        <input type="checkbox" value="${escapeHtml(peer.id)}" class="group-member-cb">
        <div class="avatar-circle small">${escapeHtml(name[0].toUpperCase())}</div>
        <span style="font-size:13px;font-weight:600;">${escapeHtml(name)}</span>
      `;
      groupMembersPicker.appendChild(label);
    });
    createGroupModal.classList.remove('hidden');
  }

  async function handleCreateGroup(e) {
    e.preventDefault();
    const name = groupNameInput.value.trim();
    if (!name) return;
    const memberIds = Array.from(groupMembersPicker.querySelectorAll('.group-member-cb:checked')).map(cb => cb.value);
    try {
      const group = await createGroupChannel(currentUser, { name, description: groupDescInput.value, memberIds });
      createGroupModal.classList.add('hidden');
      openChannelRoom(group.id);
      showToast(`Group "${name}" created!`, 'success');
    } catch (err) {
      showToast(`Failed to create group: ${err.message}`, 'error');
    }
  }

  // --- Stories / Status (Exact Match to Screenshot 3) ---
  function renderStories() {
    const q = (statusSearchInput?.value || '').trim().toLowerCase();
    const mine = allStories.find(s => s.isMine);
    if (myStatusAvatarInner) {
      myStatusAvatarInner.innerHTML = currentUser?.avatarUrl
        ? `<img src="${escapeHtml(currentUser.avatarUrl)}" alt="">`
        : escapeHtml((currentUser?.displayName || 'B')[0].toUpperCase());
    }
    if (myStatusSubText) {
      myStatusSubText.textContent = mine
        ? `${mine.items.length} update${mine.items.length > 1 ? 's' : ''} • Tap to view`
        : 'Tap to add status update';
    }

    const peerStories = allStories.filter(s => !s.isMine && (!q || (s.userName || '').toLowerCase().includes(q)));
    const recentCnt = peerStories.filter(s => !s.isSeen).length;
    const viewedCnt = peerStories.filter(s => s.isSeen).length;
    const blocked = new Set(currentUser?.blockedUserIds || []);
    const mutedCnt = peerStories.filter(s => blocked.has(s.userId)).length;

    const setCountLbl = (sel, text) => {
      const el = document.querySelector(`#statusFilterPills [data-sfilter="${sel}"]`);
      if (el) el.textContent = text;
    };
    setCountLbl('all', `All (${peerStories.length})`);
    setCountLbl('recent', `Recent (${recentCnt})`);
    setCountLbl('viewed', `Viewed (${viewedCnt})`);
    setCountLbl('muted', `Muted (${mutedCnt})`);

    const shown = peerStories.filter(s => {
      if (statusFilter === 'recent') return !s.isSeen && !blocked.has(s.userId);
      if (statusFilter === 'viewed') return s.isSeen && !blocked.has(s.userId);
      if (statusFilter === 'muted') return blocked.has(s.userId);
      return !blocked.has(s.userId);
    });

    if (shown.length === 0) {
      storiesListContainer.innerHTML = `
        <div class="status-empty-state">
          <div class="status-eye-circle">${ico('eye', 44)}</div>
          <strong>No status updates available</strong>
          <span>Status updates from your contacts will appear here</span>
        </div>
      `;
      return;
    }

    storiesListContainer.innerHTML = '';
    shown.forEach(story => {
      const row = document.createElement('div');
      row.className = 'chat-row';
      row.innerHTML = `
        <div class="story-ring ${story.isSeen ? 'seen' : ''}">
          <div class="story-ring-inner">
            ${story.userAvatar ? `<img src="${escapeHtml(story.userAvatar)}">` : escapeHtml((story.userName || 'U')[0].toUpperCase())}
          </div>
        </div>
        <div class="chat-row-body">
          <div class="chat-row-top">
            <span class="chat-row-name">${escapeHtml(story.userName)}</span>
            <span class="chat-row-time">${formatTime(story.lastUpdated)}</span>
          </div>
          <div class="chat-row-bottom">
            <span class="chat-row-preview">${story.items.length} update${story.items.length > 1 ? 's' : ''}</span>
          </div>
        </div>
      `;
      row.addEventListener('click', () => openStoryViewer(story));
      storiesListContainer.appendChild(row);
    });
  }

  function openStoryViewer(group) {
    svGroup = group;
    svIndex = 0;
    storyViewerModal.classList.remove('hidden');
    renderCurrentStorySlide();
  }

  function renderCurrentStorySlide() {
    clearTimeout(svTimer);
    if (!svGroup || !svGroup.items[svIndex]) {
      closeStoryViewer();
      return;
    }
    const item = svGroup.items[svIndex];

    storyProgressBars.innerHTML = svGroup.items.map((_, i) =>
      `<div class="sv-bar ${i < svIndex ? 'done' : ''}"><div class="sv-bar-fill" style="width:${i <= svIndex ? '100' : '0'}%;transition:${i === svIndex ? 'width 5s linear' : 'none'}"></div></div>`
    ).join('');

    svUserName.textContent = svGroup.isMine ? 'My Status' : svGroup.userName;
    svTime.textContent = formatTime(item.timestamp);
    svAvatar.innerHTML = svGroup.userAvatar
      ? `<img src="${escapeHtml(svGroup.userAvatar)}">`
      : escapeHtml((svGroup.userName || 'U')[0].toUpperCase());

    svDeleteBtn.classList.toggle('hidden', !svGroup.isMine);
    svViewerCountBtn.classList.toggle('hidden', !svGroup.isMine);
    svViewerCount.textContent = String((item.viewers || []).length);

    svContent.style.background = item.mediaType === 'TEXT' ? (item.backgroundColorHex || '#0D7377') : '#000';
    svCaption.classList.add('hidden');

    if (item.mediaType === 'TEXT') {
      svContent.innerHTML = `<div class="sv-text-card">${escapeHtml(item.caption || '')}</div>`;
    } else if (item.mediaType === 'VIDEO') {
      svContent.innerHTML = `<video src="${escapeHtml(item.mediaUrl)}" autoplay playsinline controls></video>`;
      if (item.caption) { svCaption.textContent = item.caption; svCaption.classList.remove('hidden'); }
    } else {
      svContent.innerHTML = `<img src="${escapeHtml(item.mediaUrl)}" alt="Story">`;
      if (item.caption) { svCaption.textContent = item.caption; svCaption.classList.remove('hidden'); }
    }

    markStoryViewed(item, currentUser);
    svTimer = setTimeout(() => stepStory(1), item.mediaType === 'VIDEO' ? 12000 : 5000);
  }

  function stepStory(delta) {
    if (!svGroup) return;
    const next = svIndex + delta;
    if (next < 0) svIndex = 0;
    else if (next >= svGroup.items.length) { closeStoryViewer(); return; }
    else svIndex = next;
    renderCurrentStorySlide();
  }

  function closeStoryViewer() {
    clearTimeout(svTimer);
    svGroup = null;
    storyViewerModal.classList.add('hidden');
  }

  // --- Services (সেবা কেন্দ্র — Exact Match to Screenshots 4 & 5) ---
  function renderServices() {
    const q = (servicesSearchInput?.value || '').trim().toLowerCase();
    const match = txt => !q || txt.toLowerCase().includes(q);

    const govt = GOVT_SERVICES.filter(s => match(`${s.title} ${s.sub}`));
    const travel = TRAVEL_SERVICES.filter(s => match(`${s.title} ${s.sub}`));
    const emergency = EMERGENCY_HELPLINES.filter(s => match(`${s.numBn} ${s.num} ${s.label}`));

    let html = '';

    if (govt.length > 0) {
      html += `
        <div class="seba-cat-card seba-cat-green">
          <div class="seba-cat-head">
            <div class="seba-cat-title"><span class="seba-cat-ico" style="background:#006A4E;">🏛️</span> সরকারি ও নাগরিক সেবা</div>
            <button type="button" class="seba-see-all" data-cat="govt" style="background:#BCEAD0;">সব দেখুন →</button>
          </div>
          <div class="seba-tiles-3">
            ${govt.map(s => `
              <a class="seba-tile" href="${s.url}" target="${s.url.startsWith('http') ? '_blank' : '_self'}" rel="noopener">
                ${s.img ? `<img src="${s.img}" alt="">` : `<div style="height:38px;display:flex;align-items:center;gap:4px;font-size:21px;font-weight:900;color:#E31837;">${s.badgeText}<span style="color:#0F8A4B;font-size:17px;">📞</span></div>`}
                <div class="seba-tile-title">${s.title}</div>
                <div class="seba-tile-sub">${s.sub}</div>
                <div class="seba-arrow-dot">→</div>
              </a>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (travel.length > 0) {
      html += `
        <div class="seba-cat-card seba-cat-blue">
          <div class="seba-cat-head">
            <div class="seba-cat-title"><span class="seba-cat-ico" style="background:#1D6FE3;">✈️</span> ভ্রমণ ও টিকেট সেবা</div>
            <button type="button" class="seba-see-all" data-cat="travel" style="background:#C2DCFC;">সব দেখুন →</button>
          </div>
          <div class="seba-tiles-3">
            ${travel.map(s => `
              <a class="seba-tile" href="${s.url}" target="_blank" rel="noopener">
                <img src="${s.img}" alt="">
                <div class="seba-tile-title">${s.title}</div>
                <div class="seba-arrow-dot" style="background:#E6F0FD;color:#1D6FE3;">→</div>
              </a>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (emergency.length > 0) {
      html += `
        <div class="seba-cat-card seba-cat-rose">
          <div class="seba-cat-head">
            <div class="seba-cat-title"><span class="seba-cat-ico" style="background:#C82333;">📞</span> জরুরি হেল্পলাইন</div>
            <button type="button" class="seba-see-all" data-cat="emergency" style="background:#F7C6C6;">সব দেখুন →</button>
          </div>
          <div class="seba-emergency-grid">
            ${emergency.map(e => `
              <a class="seba-em-card" href="tel:${e.num}">
                <div class="seba-em-num">${e.numBn}</div>
                <div class="seba-em-lbl">${e.label}</div>
                <div class="seba-call-btn">📞 কল</div>
              </a>
            `).join('')}
            <div class="seba-em-card" style="justify-content:center;">
              <div style="font-size:24px;color:#E31837;">🔔</div>
              <div class="seba-em-lbl" style="color:#E31837;font-weight:700;">জরুরি প্রয়োজনে সাহায্য নিন</div>
            </div>
          </div>
        </div>
      `;
    }

    html += `
      <div class="seba-cat-card seba-cat-purple">
        <div class="seba-cat-head">
          <div class="seba-cat-title"><span class="seba-cat-ico" style="background:#5B3CC4;">🎓</span> শিক্ষা ও অন্যান্য সেবা</div>
          <button type="button" class="seba-see-all" data-cat="edu" style="background:#DCC8FB;">সব দেখুন →</button>
        </div>
        <div class="seba-edu-banner">
          <span style="font-size:24px;">📖</span>
          <span>শিক্ষা, তথ্য ও সেবায় সবার সাথে আছে<br>Barta Chat</span>
          <span style="font-size:24px;">🏛️</span>
        </div>
      </div>
    `;

    servicesContainer.innerHTML = html;

    const seeAllBtns = servicesContainer.querySelectorAll('.seba-see-all');
    const cats = ['govt', 'travel', 'emergency', 'edu'];
    seeAllBtns.forEach((btn, idx) => {
      const cat = btn.dataset.cat || cats[idx] || 'govt';
      btn.addEventListener('click', () => openServicesCategoryModal(cat));
    });
  }

  function openServicesCategoryModal(cat) {
    let title = 'সব সেবা';
    let items = [];
    if (cat === 'govt') {
      title = 'সরকারি ও নাগরিক সেবা';
      items = [
        ...GOVT_SERVICES.map(s => ({ title: s.title, sub: s.sub, url: s.url })),
        { title: 'ই-পাসপোর্ট পোর্টাল', sub: 'epassport.gov.bd', url: 'https://www.epassport.gov.bd' },
        { title: 'জাতীয় পরিচয়পত্র (NID)', sub: 'services.nidw.gov.bd', url: 'https://services.nidw.gov.bd' }
      ];
    } else if (cat === 'travel') {
      title = 'ভ্রমণ ও টিকেট সেবা';
      items = [
        ...TRAVEL_SERVICES.map(s => ({ title: s.title, sub: s.sub, url: s.url })),
        { title: 'BDTickets', sub: 'bdtickets.com', url: 'https://bdtickets.com' }
      ];
    } else if (cat === 'emergency') {
      title = 'জরুরি হেল্পলাইন';
      items = EMERGENCY_HELPLINES.map(e => ({ title: `${e.numBn} — ${e.label}`, sub: `কল করুন: ${e.num}`, url: `tel:${e.num}` }));
    } else {
      title = 'শিক্ষা ও অন্যান্য সেবা';
      items = [
        { title: 'NCTB পাঠ্যপুস্তক', sub: 'nctb.gov.bd', url: 'https://nctb.gov.bd' },
        { title: 'শিক্ষা বোর্ড ফলাফল', sub: 'educationboardresults.gov.bd', url: 'http://www.educationboardresults.gov.bd' },
        { title: 'Barta Support', sub: 'barta.app/support', url: 'https://barta.app/support' }
      ];
    }

    infoModalTitle.textContent = title;
    infoModalBody.innerHTML = items.map(it => `
      <a class="chat-row" href="${it.url}" target="${it.url.startsWith('http') ? '_blank' : '_self'}" rel="noopener" style="text-decoration:none;color:inherit;">
        <div class="avatar-circle small">↗</div>
        <div class="chat-row-body">
          <div class="chat-row-name">${escapeHtml(it.title)}</div>
          <div class="chat-row-preview">${escapeHtml(it.sub || '')}</div>
        </div>
      </a>
    `).join('');
    roomInfoModal.classList.remove('hidden');
  }

  // --- Contacts with A-Z Section Headers & Right Alphabet Rail (Exact Match to Screenshot 6) ---
  function renderContacts() {
    const q = contactsSearchInput.value.trim().toLowerCase();
    const savedIds = new Set(currentUser?.savedContactIds || []);
    const baseUsers = allUsers.filter(u => u.id !== currentUser?.id);
    const manual = (prefs.manualContacts || []).map(m => ({ ...m, isManual: true }));
    const combined = [...baseUsers, ...manual];

    const sub = document.getElementById('contactsCountSub');
    if (sub) sub.textContent = `Contacts & phonebook • ${baseUsers.length} on Barta`;

    const list = combined.filter(u => {
      if (contactsFilter === 'online' && u.isManual) return false;
      if (contactsFilter === 'saved' && !savedIds.has(u.id) && !u.isManual) return false;
      const btCode = u.isManual ? '' : getBartaIdCode(u.id);
      const nick = prefs.nicknames?.[u.id] || '';
      if (q && !`${nick} ${u.displayName || ''} ${u.username || ''} ${u.email || ''} ${u.phone || ''} ${u.bartaId || ''} ${btCode}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    }).sort((a, b) => {
      const na = (prefs.nicknames?.[a.id] || a.displayName || a.username || a.email || 'Z').toLowerCase();
      const nb = (prefs.nicknames?.[b.id] || b.displayName || b.username || b.email || 'Z').toLowerCase();
      return na.localeCompare(nb);
    });

    renderAlphaRail();

    if (list.length === 0) {
      contactsListContainer.innerHTML = '<div class="empty-state">No contacts or Barta users found.</div>';
      return;
    }

    contactsListContainer.innerHTML = '';
    let lastLetter = '';

    list.forEach(u => {
      const name = prefs.nicknames?.[u.id] || u.displayName || u.username || u.email || 'Barta User';
      const firstChar = (name[0] || '#').toUpperCase();
      const letter = /[A-Z]/.test(firstChar) ? firstChar : '#';

      if (letter !== lastLetter) {
        lastLetter = letter;
        const header = document.createElement('div');
        header.className = 'contacts-alpha-header';
        header.dataset.alpha = letter;
        header.textContent = letter;
        contactsListContainer.appendChild(header);
      }

      const isBartaUser = !u.isManual;
      const subText = isBartaUser
        ? `@${u.username || (u.displayName || 'user').toLowerCase().replace(/[^a-z0-9_]/g, '')}`
        : (u.phone || u.email || 'Invite to Barta');

      const card = document.createElement('div');
      card.className = `contact-apk-card${isBartaUser ? ' on-barta-row' : ''}`;
      card.innerHTML = `
        <div class="avatar-circle" ${isBartaUser || u.avatarUrl ? '' : 'style="background:#18233a;color:#cbd5e1;"'}>
          ${u.avatarUrl ? `<img src="${escapeHtml(u.avatarUrl)}">` : escapeHtml(firstChar)}
          ${u.isOnline ? '<span class="online-dot"></span>' : ''}
        </div>
        <div class="contact-apk-info">
          <div class="contact-apk-name-row">
            <span class="contact-apk-name">${escapeHtml(name)}</span>
            ${isBartaUser ? '<span class="on-barta-badge">On Barta</span>' : ''}
          </div>
          <div class="contact-apk-sub ${isBartaUser ? 'is-barta' : 'is-phone'}">${escapeHtml(subText)}</div>
        </div>
        ${isBartaUser
          ? `<button type="button" class="contact-chat-circle" title="Message">${ico('chat', 19)}</button>`
          : `<button type="button" class="contact-invite-pill">${ico('share', 15)}<span>Invite</span></button>`
        }
      `;

      card.querySelector('.contact-chat-circle')?.addEventListener('click', async e => {
        e.stopPropagation();
        const ch = await resolveOrCreateDirectChannel(currentUser, u);
        switchToSection('chats');
        openChannelRoom(ch.id);
      });
      card.querySelector('.contact-invite-pill')?.addEventListener('click', e => {
        e.stopPropagation();
        document.getElementById('inviteFriendsPillBtn')?.click();
      });
      card.addEventListener('click', () => {
        if (u.isManual) {
          document.getElementById('inviteFriendsPillBtn')?.click();
          return;
        }
        openContactInfoModal(getFeatureCtx(), u);
      });
      contactsListContainer.appendChild(card);
    });
  }

  function renderAlphaRail() {
    if (!contactsAlphaRail || contactsAlphaRail.childElementCount > 0) return;
    const chars = ['+', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];
    contactsAlphaRail.innerHTML = chars.map(c => `<button type="button" class="alpha-jump-btn" data-jump="${c}">${c}</button>`).join('');
    contactsAlphaRail.querySelectorAll('.alpha-jump-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const ch = btn.dataset.jump;
        if (ch === '+') {
          openAddContactModal(getFeatureCtx());
          return;
        }
        const target = contactsListContainer.querySelector(`[data-alpha="${ch}"]`);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else showToast(`No contacts under ${ch}`);
      });
    });
  }

  function getBartaIdCode(uid) {
    const clean = (uid || '00000000').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    return `BT-${clean.slice(0, 8).padEnd(8, '0')}`;
  }

  function updateProfileUi() {
    if (!currentUser) return;
    const name = currentUser.displayName || 'Barta User';
    myProfileNameDisplay.textContent = name;
    myProfileBioDisplay.textContent = currentUser.statusMessage || 'Hey there! I am using Barta Chat.';
    idCardName.textContent = name;
    idCardCode.textContent = `ID: ${getBartaIdCode(currentUser.id)}`;
    if (piNameHandle) piNameHandle.textContent = `${name} • @${currentUser.username || 'barta'}`;
    if (piPhoneText) piPhoneText.textContent = currentUser.phone || 'Tap to add phone';
    if (piEmailText) piEmailText.textContent = currentUser.email || 'Not linked';

    if (currentUser.createdAt) {
      const d = new Date(currentUser.createdAt);
      idCardJoined.textContent = `Joined ${d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
    }

    if (currentUser.avatarUrl) {
      myProfileAvatar.src = currentUser.avatarUrl;
      myProfileAvatar.classList.remove('hidden');
      myProfileInitial.classList.add('hidden');
    } else {
      myProfileInitial.classList.remove('hidden');
      myProfileAvatar.classList.add('hidden');
    }

    profDisplayName.value = currentUser.displayName || '';
    profUsername.value = currentUser.username || '';
    profPhone.value = currentUser.phone || '';
    profBio.value = currentUser.statusMessage || '';
  }

  let activeRecognition = null;
  function startSpeechToText(targetInput, btn) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('Speech-to-Text is not supported in this browser. Try Chrome.', 'error');
      return;
    }
    if (activeRecognition) {
      activeRecognition.stop();
      activeRecognition = null;
      return;
    }

    const rec = new SpeechRec();
    rec.lang = (voiceLangSelect && voiceLangSelect.value) || 'bn-BD';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    activeRecognition = rec;
    if (btn) btn.classList.add('listening');
    showToast(`Listening (${rec.lang})... Speak now`);

    rec.onresult = ev => {
      const transcript = ev.results?.[0]?.[0]?.transcript || '';
      if (transcript && targetInput) {
        targetInput.value = targetInput.value ? `${targetInput.value} ${transcript}` : transcript;
        updateMicOrSendButton();
        targetInput.focus();
      }
    };
    rec.onerror = ev => { showToast(`Speech error: ${ev.error}`, 'error'); };
    rec.onend = () => {
      activeRecognition = null;
      if (btn) btn.classList.remove('listening');
    };
    rec.start();
  }

  function formatTime(ts) {
    const ms = toMillis(ts);
    if (!ms) return '';
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '';
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function showToast(msg, type = '') {
    toastEl.textContent = msg;
    toastEl.className = `toast ${type}`;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.add('hidden'), 3500);
  }

  init();
})();
