// Barta (Chat) Web Application Controller — Synced with Barta(chat)-1.apk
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
  listenUserChannels,
  resolveOrCreateDirectChannel,
  createGroupChannel,
  updateChannelFields,
  addGroupMembers,
  leaveGroup,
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
  openAiThreadSummaryModal,
  promptPinModal
} from './barta-features.js';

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
  let chatFilter = 'all';
  let contactsFilter = 'all';
  let replyingTo = null;
  let pendingStoryFile = null;
  let selectedStoryColor = '#0D7377';
  let aiHistory = [];
  let mediaRecorder = null;
  let audioChunks = [];
  let recordTimerInterval = null;
  let recordSeconds = 0;
  let typingTimeout = null;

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
  const filterPills = document.querySelectorAll('.pill');
  const miniStoriesStrip = document.getElementById('miniStoriesStrip');
  const chatListContainer = document.getElementById('chatListContainer');
  const newChatBtn = document.getElementById('newChatBtn');
  const openAiModalBtn = document.getElementById('openAiModalBtn');

  const groupSearchInput = document.getElementById('groupSearchInput');
  const groupsListContainer = document.getElementById('groupsListContainer');
  const newGroupBtn = document.getElementById('newGroupBtn');

  // Chat Room
  const emptyRoomState = document.getElementById('emptyRoomState');
  const activeRoom = document.getElementById('activeRoom');
  const backToListBtn = document.getElementById('backToListBtn');
  const roomAvatarWrap = document.getElementById('roomAvatarWrap');
  const roomTitle = document.getElementById('roomTitle');
  const roomSubtitle = document.getElementById('roomSubtitle');
  const roomHeaderInfoTrigger = document.getElementById('roomHeaderInfoTrigger');
  const roomPinBtn = document.getElementById('roomPinBtn');
  const roomMuteBtn = document.getElementById('roomMuteBtn');
  const roomExportBtn = document.getElementById('roomExportBtn');
  const roomInfoBtn = document.getElementById('roomInfoBtn');
  const messagesList = document.getElementById('messagesList');
  const replyBar = document.getElementById('replyBar');
  const replyPreviewText = document.getElementById('replyPreviewText');
  const cancelReplyBtn = document.getElementById('cancelReplyBtn');
  const recordingBar = document.getElementById('recordingBar');
  const recordingTimer = document.getElementById('recordingTimer');
  const stopSendVoiceBtn = document.getElementById('stopSendVoiceBtn');
  const cancelVoiceBtn = document.getElementById('cancelVoiceBtn');
  const mediaUploadInput = document.getElementById('mediaUploadInput');
  const recordVoiceBtn = document.getElementById('recordVoiceBtn');
  const voiceToTextBtn = document.getElementById('voiceToTextBtn');
  const voiceLangSelect = document.getElementById('voiceLangSelect');
  const messageForm = document.getElementById('messageForm');
  const messageInput = document.getElementById('messageInput');

  // Stories
  const storiesListContainer = document.getElementById('storiesListContainer');
  const createTextStoryBtn = document.getElementById('createTextStoryBtn');
  const createMediaStoryBtn = document.getElementById('createMediaStoryBtn');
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

  // Services, Contacts, AI
  const servicesSearchInput = document.getElementById('servicesSearchInput');
  const servicesContainer = document.getElementById('servicesContainer');
  const openAiFromServicesBtn = document.getElementById('openAiFromServicesBtn');
  const contactsSearchInput = document.getElementById('contactsSearchInput');
  const contactsListContainer = document.getElementById('contactsListContainer');

  const aiModal = document.getElementById('aiModal');
  const aiMessagesContainer = document.getElementById('aiMessagesContainer');
  const aiForm = document.getElementById('aiForm');
  const aiVoiceBtn = document.getElementById('aiVoiceBtn');
  const aiInput = document.getElementById('aiInput');
  const clearAiBtn = document.getElementById('clearAiBtn');

  // Profile & Settings
  const myProfileAvatar = document.getElementById('myProfileAvatar');
  const myProfileInitial = document.getElementById('myProfileInitial');
  const myProfileNameDisplay = document.getElementById('myProfileNameDisplay');
  const myProfileBioDisplay = document.getElementById('myProfileBioDisplay');
  const avatarFileInput = document.getElementById('avatarFileInput');
  const statContactsCount = document.getElementById('statContactsCount');
  const statChatsCount = document.getElementById('statChatsCount');
  const statStoriesCount = document.getElementById('statStoriesCount');
  const idCardName = document.getElementById('idCardName');
  const idCardCode = document.getElementById('idCardCode');
  const idCardJoined = document.getElementById('idCardJoined');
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

  // --- Services Data (Exact Match to Screenshots 1 & 2) ---
  const GOVT_SERVICES = [
    { title: 'ভূমি সেবা', sub: 'জমি সংক্রান্ত সেবা', img: 'assets/logo_bd_govt.jpg', url: 'https://land.gov.bd' },
    { title: '৩৩৩', sub: 'নাগরিক সেবা', badgeText: '333 📞', url: 'tel:333' },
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

  // --- Init ---
  function init() {
    initThemeAndPin();
    renderServices();
    renderAiWelcome();
    bindAuthListeners();
    bindAppListeners();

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
    localStorage.setItem('barta_theme_mode', mode);
  }

  function initThemeAndPin() {
    const mode = localStorage.getItem('barta_theme_mode') || 'dark';
    applyThemeMode(mode);

    const savedPin = localStorage.getItem('barta_app_pin');
    pinStatusLabel.textContent = savedPin ? 'App Lock PIN: Enabled' : 'App Lock PIN: Disabled';
    if (savedPin) {
      pinLockOverlay.classList.remove('hidden');
    }

    const bioVault = localStorage.getItem('barta_bio_vault');
    if (bioStatusLabel) {
      bioStatusLabel.textContent = bioVault ? 'Enabled on this device (Tap to disable)' : 'Not set up on this device';
    }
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
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required'
        },
        timeout: 60000
      }
    });

    if (!cred || !cred.rawId) {
      throw new Error('Biometric enrollment cancelled.');
    }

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
    try {
      vault = JSON.parse(raw);
    } catch (e) {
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

  function enterApp() {
    authScreen.classList.add('hidden');
    mainApp.classList.remove('hidden');
    updateProfileUi();
    startRealtimeSubscriptions();
  }

  function leaveApp() {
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
      const onlineCnt = users.filter(u => u.isOnline).length;
      headerOnlineCount.textContent = `${users.length} users • ${onlineCnt} online`;
      statContactsCount.textContent = String(Math.max(0, users.length - 1));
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
    // Hanging lamp toggle
    const toggleLamp = () => {
      const isOn = authScreen.classList.toggle('lamp-on');
      authScreen.classList.toggle('lamp-off', !isOn);
      lampHintText.textContent = isOn ? '(Tap cord to turn off)' : '(Tap cord to turn on)';
    };
    lampCordBtn.addEventListener('click', toggleLamp);
    lampHintPill.addEventListener('click', toggleLamp);

    // Language toggle (English / বাংলা)
    document.querySelectorAll('.lang-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.lang-opt').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const isBn = btn.dataset.lang === 'bn';
        authSubtitleText.textContent = isBn
          ? 'বাংলাদেশের প্রথম সহজ ও নিরাপদ চ্যাট প্ল্যাটফর্ম'
          : 'The first simple & secure chat platform in Bangladesh';
        tabLoginLbl.textContent = isBn ? 'লগইন' : 'Login';
        tabSignupLbl.textContent = isBn ? 'সাইন আপ' : 'Sign Up';
        signInSubmitBtn.textContent = isBn ? 'সাইন ইন করুন' : 'Sign In';
      });
    });

    toggleLoginPwd.addEventListener('click', () => {
      loginPassword.type = loginPassword.type === 'password' ? 'text' : 'password';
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

    signupForm.addEventListener('submit', async e => {
      e.preventDefault();
      authError.classList.add('hidden');
      const email = document.getElementById('regEmail').value;
      const pwd = document.getElementById('regPassword').value;
      try {
        await registerWithEmail({
          displayName: document.getElementById('regName').value,
          username: document.getElementById('regUsername').value,
          phone: document.getElementById('regPhone').value,
          email,
          password: pwd
        });
        sessionStorage.setItem('barta_bio_pending', btoa(unescape(encodeURIComponent(JSON.stringify({ email, pwd })))));
        showToast('Welcome to Barta!', 'success');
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

    googleSignInBtn.addEventListener('click', async () => {
      authError.classList.add('hidden');
      try {
        await loginWithGoogle();
      } catch (err) {
        showAuthError(err);
      }
    });

    const handleBioClick = async () => {
      authError.classList.add('hidden');
      await loginWithDeviceBiometrics();
    };
    bioQuickBtn.addEventListener('click', handleBioClick);
    biometricBtn.addEventListener('click', handleBioClick);
  }

  function showAuthError(err) {
    let msg = err.message || 'Authentication failed';
    if (err.code === 'auth/unauthorized-domain') {
      msg = `Domain "${location.hostname}" is not authorized in Firebase Console → Authentication → Settings → Authorized domains. Add "${location.hostname}" there or use Email Sign In.`;
    }
    authError.textContent = msg;
    authError.classList.remove('hidden');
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
      btn.addEventListener('click', () => {
        const sec = btn.dataset.section;
        navBtns.forEach(b => b.classList.remove('active'));
        paneSections.forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(`sec-${sec}`).classList.add('active');
        mainApp.classList.remove('room-open');
      });
    });

    dismissBroadcastBtn.addEventListener('click', () => broadcastBanner.classList.add('hidden'));

    chatSearchInput.addEventListener('input', renderChatList);
    groupSearchInput.addEventListener('input', renderGroupsList);
    servicesSearchInput.addEventListener('input', renderServices);

    filterPills.forEach(p => {
      p.addEventListener('click', () => {
        filterPills.forEach(x => x.classList.remove('active'));
        p.classList.add('active');
        chatFilter = p.dataset.filter;
        renderChatList();
      });
    });

    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.closeModal).classList.add('hidden');
      });
    });

    newChatBtn.addEventListener('click', openNewChatModal);
    newChatSearch.addEventListener('input', renderNewChatModalUsers);
    newGroupBtn.addEventListener('click', openCreateGroupModal);
    createGroupForm.addEventListener('submit', handleCreateGroup);

    openAiModalBtn.addEventListener('click', () => aiModal.classList.remove('hidden'));
    openAiFromServicesBtn.addEventListener('click', () => aiModal.classList.remove('hidden'));

    backToListBtn.addEventListener('click', () => {
      mainApp.classList.remove('room-open');
      activeChannelId = null;
      if (unsubMessages) { unsubMessages(); unsubMessages = null; }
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

    messageInput.addEventListener('input', () => {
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
    if (aiVoiceBtn) {
      aiVoiceBtn.addEventListener('click', () => startSpeechToText(aiInput, aiVoiceBtn));
    }
    stopSendVoiceBtn.addEventListener('click', () => stopVoiceRecording(true));
    cancelVoiceBtn.addEventListener('click', () => stopVoiceRecording(false));

    // Stories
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
    document.getElementById('contactsNewGroupBtn')?.addEventListener('click', () => {
      document.getElementById('newGroupBtn')?.click();
    });
    document.getElementById('inviteFriendsPillBtn')?.addEventListener('click', async () => {
      const bartaId = currentUser?.bartaId || `BT-${(currentUser?.id || '000000').slice(0, 6).toUpperCase()}`;
      const text = `Connect with me on Barta Chat! My Barta ID is ${bartaId}. https://barta.chat/invite`;
      if (navigator.share) {
        try { await navigator.share({ title: 'Invite to Barta Chat', text }); return; } catch {}
      }
      await navigator.clipboard?.writeText(text);
      showToast('Invite link copied to clipboard!', 'success');
    });

    // Barta AI
    document.querySelectorAll('.ai-chip').forEach(ch => {
      ch.addEventListener('click', () => sendAiPrompt(ch.dataset.prompt));
    });
    aiForm.addEventListener('submit', e => {
      e.preventDefault();
      const q = aiInput.value.trim();
      if (!q) return;
      aiInput.value = '';
      sendAiPrompt(q);
    });
    clearAiBtn.addEventListener('click', () => {
      aiHistory = [];
      aiMessagesContainer.innerHTML = '';
      renderAiWelcome();
    });

    // Profile & Settings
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

    openEditProfileModalBtn.addEventListener('click', () => editProfileModal.classList.remove('hidden'));
    profileEditTopBtn.addEventListener('click', () => editProfileModal.classList.remove('hidden'));
    profileGearBtn.addEventListener('click', () => profileSettingsSection.scrollIntoView({ behavior: 'smooth' }));
    if (profileSearchBtn) {
      profileSearchBtn.addEventListener('click', () => {
        document.querySelector('.nav-btn[data-section="contacts"]')?.click();
        contactsSearchInput.focus();
      });
    }
    if (profileBellBtn) {
      profileBellBtn.addEventListener('click', () => {
        showToast('Notifications are active for incoming messages & broadcasts.');
      });
    }

    const showQrPass = () => {
      const code = getBartaIdCode(currentUser?.id);
      infoModalTitle.textContent = 'Barta Digital ID Pass';
      infoModalBody.innerHTML = `
        <div style="text-align:center;padding:10px;">
          <img src="assets/barta_logo_circle.svg" style="width:76px;height:76px;margin-bottom:8px;">
          <h3>${escapeHtml(currentUser?.displayName || 'Barta User')}</h3>
          <p style="color:#14D18E;font-weight:800;margin:6px 0;">ID: ${code}</p>
          <p class="muted-text">${escapeHtml(currentUser?.email || '')}</p>
        </div>
      `;
      roomInfoModal.classList.remove('hidden');
    };
    viewQrPassBtn.addEventListener('click', showQrPass);
    idCardScanBox.addEventListener('click', showQrPass);
    profileQrTopBtn.addEventListener('click', showQrPass);

    copyBartaIdBtn.addEventListener('click', async () => {
      const code = getBartaIdCode(currentUser?.id);
      try {
        await navigator.clipboard.writeText(code);
        showToast(`Copied ${code}!`, 'success');
      } catch (e) {
        showToast(code, 'success');
      }
    });

    const shareProfileFn = async () => {
      const code = getBartaIdCode(currentUser?.id);
      const text = `Connect with me on Barta Chat! My Barta ID is ${code}`;
      if (navigator.share) {
        try { await navigator.share({ title: 'Barta Profile', text }); return; } catch (e) { /* cancel */ }
      }
      try {
        await navigator.clipboard.writeText(text);
        showToast('Profile link copied!', 'success');
      } catch (e) {
        showToast(text);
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

    if (setupBiometricBtn) {
      setupBiometricBtn.addEventListener('click', async () => {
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
          navBtns[0].click();
          openChannelRoom(ch.id);
        },
        openEditProfile: () => document.getElementById('profileEditTopBtn')?.click(),
        openQrPass: () => document.getElementById('viewQrPassBtn')?.click(),
        updatePinLabel: () => {
          const hasPin = Boolean(localStorage.getItem('barta_app_pin'));
          pinStatusLabel.textContent = hasPin ? 'App Lock PIN: Enabled • 2FA & Sessions' : 'App Lock PIN: Disabled • 2FA & Sessions';
        },
        exportActiveOrFirstChat: () => {
          if (activeChannelId) return document.getElementById('roomExportBtn')?.click();
          showToast('Open any chat first to export its transcript.');
        },
        clearLocalCache: () => {
          renderChatList();
          renderContacts();
        },
        translateRecentMessages: async () => {
          const recent = (activeMessages || []).filter(m => m.text).slice(-5);
          if (recent.length === 0) return showToast('Open a chat with text messages to translate.');
          const target = prefs.translateTo || 'bn';
          const textBlock = recent.map(m => `${m.senderName || 'User'}: ${m.text}`).join('\n');
          try {
            const res = await fetch('/api/ai', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                messages: [{ role: 'user', text: `Translate only the following messages accurately into language code "${target}" without extra commentary:\n\n${textBlock}` }]
              })
            });
            const data = await res.json();
            const body = document.getElementById('featureModalBody');
            if (body && data.reply) {
              body.innerHTML = `<div class="fmodal-section" style="white-space:pre-wrap; line-height:1.5;">${escapeHtml(data.reply)}</div>`;
            }
          } catch {
            showToast('Translation error', 'error');
          }
        }
      };
    }

    applyVisualPrefs(prefs);
    document.getElementById('featureModalCloseBtn')?.addEventListener('click', closeFeatureModal);
    document.getElementById('roomSummaryBtn')?.addEventListener('click', () => {
      const ch = getActiveChannel();
      const meta = ch ? resolveChannelMeta(ch) : { name: 'Chat' };
      openAiThreadSummaryModal(meta.name, activeMessages, showToast);
    });
    document.getElementById('roomTranslateBtn')?.addEventListener('click', () => {
      openChatTranslationModal(getFeatureCtx());
    });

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
    return {
      name: (peer && (peer.displayName || peer.username)) || ch.name || 'Barta User',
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
        <button type="button" class="fmodal-choice" id="cmMuteBtn"><span>${ch.isMuted ? '🔔 Unmute Chat' : '🔇 Mute Chat'}</span><span>›</span></button>
        <button type="button" class="fmodal-choice" id="cmArchiveBtn"><span>${ch.isArchived ? '📤 Unarchive Chat' : '📥 Archive Chat'}</span><span>›</span></button>
        <button type="button" class="fmodal-choice" id="cmLockBtn"><span>${isLocked ? '🔓 Unlock Chat' : '🔒 Lock Chat (4-Digit PIN)'}</span><span>›</span></button>
        <button type="button" class="fmodal-choice" id="cmSummaryBtn"><span>✨ AI Thread Summary</span><span>›</span></button>
        <button type="button" class="fmodal-choice" id="cmDeleteBtn" style="color:#ff7b7b;"><span>🗑️ ${ch.isGroup ? 'Delete / Leave Group' : 'Delete Chat'}</span><span>›</span></button>
      </div>
    `;
    modal.classList.remove('hidden');

    bodyEl.querySelector('#cmPinBtn')?.addEventListener('click', async () => {
      await updateChannelFields(ch.id, { isPinned: !ch.isPinned });
      closeFeatureModal();
      showToast(ch.isPinned ? 'Chat unpinned' : 'Chat pinned!');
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
    bodyEl.querySelector('#cmSummaryBtn')?.addEventListener('click', () => {
      closeFeatureModal();
      openChannelRoom(ch.id);
      setTimeout(() => openAiThreadSummaryModal(meta.name, activeMessages, showToast), 400);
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
        : chatFilter === 'archived'
          ? 'No archived chats.'
          : 'No conversations yet.<br>Tap ✏️ above to message any Barta user!';
      chatListContainer.innerHTML = `<div class="empty-state">${emptyMsg}</div>`;
      return;
    }

    chatListContainer.innerHTML = '';
    filtered.forEach(ch => {
      const meta = resolveChannelMeta(ch);
      const row = document.createElement('div');
      row.className = `chat-row${ch.id === activeChannelId ? ' active' : ''}`;
      row.innerHTML = `
        <div class="avatar-circle">
          ${meta.avatar ? `<img src="${escapeHtml(meta.avatar)}" alt="">` : escapeHtml((meta.name || 'B')[0].toUpperCase())}
          ${meta.online ? '<span class="online-dot"></span>' : ''}
        </div>
        <div class="chat-row-body">
          <div class="chat-row-top">
            <span class="chat-row-name">${ch.isGroup ? '👥 ' : ''}${escapeHtml(meta.name)}</span>
            <span class="chat-row-time">${formatTime(ch.lastMessageTime || ch.createdAt)}</span>
          </div>
          <div class="chat-row-bottom">
            <span class="chat-row-preview">${escapeHtml(ch.lastMessage || 'Start chatting...')}</span>
            <span class="chat-row-badges">
              ${ch.isPinned ? '📌' : ''}
              ${ch.isMuted ? '🔇' : ''}
              ${ch.unreadCount > 0 ? `<span class="unread-pill">${ch.unreadCount}</span>` : ''}
              <button type="button" class="chat-row-more-btn" title="More Options">⋮</button>
            </span>
          </div>
        </div>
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
    const groups = allChannels.filter(ch => ch.isGroup && (!q || (ch.name || '').toLowerCase().includes(q)));

    if (groups.length === 0) {
      groupsListContainer.innerHTML = `<div class="empty-state">No groups yet.<br>Tap ➕ above to create a Barta group!</div>`;
      return;
    }

    groupsListContainer.innerHTML = '';
    groups.forEach(ch => {
      const row = document.createElement('div');
      row.className = `chat-row${ch.id === activeChannelId ? ' active' : ''}`;
      row.innerHTML = `
        <div class="avatar-circle">👥</div>
        <div class="chat-row-body">
          <div class="chat-row-top">
            <span class="chat-row-name">${escapeHtml(ch.name || 'Group')}</span>
            <span class="chat-row-time">${formatTime(ch.lastMessageTime || ch.createdAt)}</span>
          </div>
          <div class="chat-row-bottom">
            <span class="chat-row-preview">${(ch.participantIds || []).length} members • ${escapeHtml(ch.lastMessage || '')}</span>
          </div>
        </div>
      `;
      row.addEventListener('click', () => openChannelRoom(ch.id));
      groupsListContainer.appendChild(row);
    });
  }

  function openChannelRoom(channelId) {
    activeChannelId = channelId;
    clearReply();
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
  }

  function renderMessages() {
    if (activeMessages.length === 0) {
      messagesList.innerHTML = `<div class="empty-state">No messages yet. Say hello! 👋</div>`;
      return;
    }
    const ch = getActiveChannel();
    messagesList.innerHTML = '';

    activeMessages.forEach(m => {
      const isMe = m.senderId === currentUser?.id;
      const wrap = document.createElement('div');
      wrap.className = `msg-wrap ${isMe ? 'me' : 'peer'}`;

      const bubble = document.createElement('div');
      bubble.className = 'msg-bubble';

      let inner = '';
      if (!isMe && ch && ch.isGroup) {
        inner += `<div class="msg-sender-name">${escapeHtml(m.senderName || 'Member')}</div>`;
      }
      if (m.replyToText) {
        inner += `<div class="msg-reply-quote">${escapeHtml(m.replyToText)}</div>`;
      }
      if (m.mediaUrl) {
        if (m.mediaType === 'IMAGE') {
          inner += `<a href="${escapeHtml(m.mediaUrl)}" target="_blank" rel="noopener"><img src="${escapeHtml(m.mediaUrl)}" class="msg-media" alt="Photo"></a>`;
        } else if (m.mediaType === 'VIDEO') {
          inner += `<video src="${escapeHtml(m.mediaUrl)}" controls class="msg-media"></video>`;
        } else if (m.mediaType === 'AUDIO') {
          inner += `<audio src="${escapeHtml(m.mediaUrl)}" controls class="msg-audio"></audio>`;
        } else {
          inner += `<a href="${escapeHtml(m.mediaUrl)}" target="_blank" rel="noopener" style="color:inherit;font-weight:700;">📎 Download Attachment</a><br>`;
        }
      }
      if (m.content) inner += `<div>${escapeHtml(m.content)}</div>`;

      const tick = isMe ? ((Array.isArray(m.readBy) && m.readBy.length > 1) || m.isRead ? '✓✓' : '✓') : '';
      inner += `<div class="msg-meta"><span>${formatTime(m.timestamp)}</span>${tick ? `<span>${tick}</span>` : ''}</div>`;
      bubble.innerHTML = inner;
      wrap.appendChild(bubble);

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
    } catch (err) {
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

  function exportActiveChat() {
    const ch = getActiveChannel();
    if (!ch) return;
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
    showToast('Chat exported!', 'success');
  }

  function openRoomInfoModal() {
    const ch = getActiveChannel();
    if (!ch) return;
    const meta = resolveChannelMeta(ch);
    infoModalTitle.textContent = ch.isGroup ? 'Group Info' : 'Contact Info';

    let html = `<div style="text-align:center;margin-bottom:14px;">
      <div class="avatar-circle" style="width:68px;height:68px;margin:0 auto 8px;font-size:24px;">
        ${meta.avatar ? `<img src="${escapeHtml(meta.avatar)}">` : escapeHtml((meta.name || 'B')[0].toUpperCase())}
      </div>
      <h3>${escapeHtml(meta.name)}</h3>
      <p class="muted-text">${escapeHtml(ch.description || (meta.peer && (meta.peer.statusMessage || meta.peer.email)) || '')}</p>
    </div>`;

    if (ch.isGroup) {
      html += `<div style="margin-bottom:10px;font-size:12.5px;"><strong>Invite Code:</strong> <code>${escapeHtml(ch.inviteCode || ch.id)}</code></div>`;
      html += `<div style="margin-bottom:10px;font-size:12.5px;"><strong>Members (${(ch.participantIds || []).length}):</strong></div>`;
      (ch.participantIds || []).forEach(uid => {
        const u = usersMap.get(uid);
        const uname = (u && (u.displayName || u.username)) || uid;
        const isAdmin = (ch.adminIds || []).includes(uid);
        html += `<div class="chat-row"><div class="avatar-circle small">${escapeHtml(uname[0].toUpperCase())}</div><div style="flex:1"><strong>${escapeHtml(uname)}</strong>${isAdmin ? ' <span class="unread-pill">Admin</span>' : ''}</div></div>`;
      });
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
      html += `<div style="display:flex;gap:8px;margin-top:14px;">
        <button id="archiveChatBtn" class="btn-secondary-sm" style="flex:1">${ch.isArchived ? 'Unarchive Chat' : 'Archive Chat'}</button>
      </div>`;
    }

    infoModalBody.innerHTML = html;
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

  // --- Stories ---
  function renderStories() {
    miniStoriesStrip.innerHTML = '';
    const addBubble = document.createElement('div');
    addBubble.className = 'mini-story-item';
    addBubble.innerHTML = `
      <div class="story-ring"><div class="story-ring-inner">+</div></div>
      <span class="mini-story-name">My Status</span>
    `;
    addBubble.addEventListener('click', () => {
      const mine = allStories.find(s => s.isMine);
      if (mine) openStoryViewer(mine);
      else textStoryModal.classList.remove('hidden');
    });
    miniStoriesStrip.appendChild(addBubble);

    allStories.forEach(story => {
      if (story.isMine) return;
      const item = document.createElement('div');
      item.className = 'mini-story-item';
      item.innerHTML = `
        <div class="story-ring ${story.isSeen ? 'seen' : ''}">
          <div class="story-ring-inner">
            ${story.userAvatar ? `<img src="${escapeHtml(story.userAvatar)}">` : escapeHtml((story.userName || 'U')[0].toUpperCase())}
          </div>
        </div>
        <span class="mini-story-name">${escapeHtml(story.userName)}</span>
      `;
      item.addEventListener('click', () => openStoryViewer(story));
      miniStoriesStrip.appendChild(item);
    });

    if (allStories.length === 0) {
      storiesListContainer.innerHTML = '<div class="empty-state">No active stories in the last 24 hours.<br>Tap <b>Aa</b> or <b>📷</b> above to post one!</div>';
      return;
    }

    storiesListContainer.innerHTML = '';
    allStories.forEach(story => {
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
            <span class="chat-row-name">${story.isMine ? 'My Status' : escapeHtml(story.userName)}</span>
            <span class="chat-row-time">${formatTime(story.lastUpdated)}</span>
          </div>
          <div class="chat-row-preview">${story.items.length} update${story.items.length > 1 ? 's' : ''}</div>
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

  // --- Services (সেবা কেন্দ্র) ---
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
                ${s.img ? `<img src="${s.img}" alt="">` : `<div style="font-size:20px;font-weight:900;color:#E31837;">${s.badgeText}</div>`}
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

  // --- Contacts, Barta AI, Profile ---
  function renderContacts() {
    const q = contactsSearchInput.value.trim().toLowerCase();
    const savedIds = new Set(currentUser?.savedContactIds || []);
    const baseUsers = allUsers.filter(u => u.id !== currentUser?.id);
    const manual = (prefs.manualContacts || []).map(m => ({ ...m, isManual: true }));
    const combined = [...baseUsers, ...manual];

    const sub = document.getElementById('contactsCountSub');
    if (sub) sub.textContent = `People on Barta (${baseUsers.length})`;

    const list = combined.filter(u => {
      if (contactsFilter === 'online' && !u.isOnline) return false;
      if (contactsFilter === 'saved' && !savedIds.has(u.id) && !u.isManual) return false;
      if (q && !`${u.displayName || ''} ${u.username || ''} ${u.email || ''} ${u.phone || ''} ${u.bartaId || ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    if (list.length === 0) {
      contactsListContainer.innerHTML = '<div class="empty-state">No contacts or Barta users found.</div>';
      return;
    }

    contactsListContainer.innerHTML = '';
    list.forEach(u => {
      const name = u.displayName || u.username || u.email || 'Barta User';
      const isSaved = savedIds.has(u.id) || u.isManual;
      const row = document.createElement('div');
      row.className = 'chat-row';
      row.innerHTML = `
        <div class="avatar-circle">
          ${u.avatarUrl ? `<img src="${escapeHtml(u.avatarUrl)}">` : escapeHtml(name[0].toUpperCase())}
          ${u.isOnline ? '<span class="online-dot"></span>' : ''}
        </div>
        <div class="chat-row-body">
          <div class="chat-row-top">
            <span class="chat-row-name">${escapeHtml(name)} ${isSaved ? '★' : ''}</span>
            <span class="chat-row-time">${u.isManual ? 'Invite' : (u.isOnline ? 'Online' : formatTime(u.lastSeenTime))}</span>
          </div>
          <div class="chat-row-bottom">
            <span class="chat-row-preview">${escapeHtml(u.statusMessage || u.phone || u.email || 'Available on Barta')}</span>
            <button type="button" class="chat-row-more-btn" title="${u.isManual ? 'Invite' : 'Message'}">${u.isManual ? '🔗' : '💬'}</button>
          </div>
        </div>
      `;
      row.querySelector('.chat-row-more-btn')?.addEventListener('click', async e => {
        e.stopPropagation();
        if (u.isManual) {
          document.getElementById('inviteFriendsPillBtn')?.click();
          return;
        }
        const ch = await resolveOrCreateDirectChannel(currentUser, u);
        navBtns[0].click();
        openChannelRoom(ch.id);
      });
      row.addEventListener('click', () => {
        if (u.isManual) {
          document.getElementById('inviteFriendsPillBtn')?.click();
          return;
        }
        openContactInfoModal(getFeatureCtx(), u);
      });
      contactsListContainer.appendChild(row);
    });
  }

  function renderAiWelcome() {
    const div = document.createElement('div');
    div.className = 'ai-bubble bot';
    div.textContent = 'হ্যালো! আমি Barta AI (বার্তা এআই)। বাংলা বা ইংরেজিতে যেকোনো প্রশ্ন করুন, অনুবাদ চাইতে পারেন বা বার্তা লিখতে সাহায্য নিন!';
    aiMessagesContainer.appendChild(div);
  }

  async function sendAiPrompt(text) {
    if (!text) return;
    const uDiv = document.createElement('div');
    uDiv.className = 'ai-bubble user';
    uDiv.textContent = text;
    aiMessagesContainer.appendChild(uDiv);
    aiMessagesContainer.scrollTop = aiMessagesContainer.scrollHeight;

    aiHistory.push({ role: 'user', text });
    if (aiHistory.length > 12) aiHistory = aiHistory.slice(-12);

    const bDiv = document.createElement('div');
    bDiv.className = 'ai-bubble bot';
    bDiv.textContent = 'Thinking...';
    aiMessagesContainer.appendChild(bDiv);
    aiMessagesContainer.scrollTop = aiMessagesContainer.scrollHeight;

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: aiHistory })
      });
      const data = await res.json();
      const reply = data.reply || 'Sorry, could not respond right now.';
      bDiv.textContent = reply;
      aiHistory.push({ role: 'model', text: reply });
    } catch (err) {
      bDiv.textContent = 'Network error reaching /api/ai.';
    }
    aiMessagesContainer.scrollTop = aiMessagesContainer.scrollHeight;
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
    rec.lang = (voiceLangSelect && voiceLangSelect.value) || 'hi-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    activeRecognition = rec;
    if (btn) btn.classList.add('listening');
    showToast(`Listening (${rec.lang})... Speak now`);

    rec.onresult = ev => {
      const transcript = ev.results?.[0]?.[0]?.transcript || '';
      if (transcript && targetInput) {
        targetInput.value = targetInput.value ? `${targetInput.value} ${transcript}` : transcript;
        targetInput.focus();
      }
    };
    rec.onerror = ev => {
      showToast(`Speech error: ${ev.error}`, 'error');
    };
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
