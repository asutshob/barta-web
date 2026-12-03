// Barta (Chat) Web Application Controller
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
  listenBroadcasts
} from './barta-service.js';

(function () {
  // --- App State ---
  let currentUser = null;
  let allUsers = [];
  let usersMap = new Map();
  let allChannels = [];
  let activeChannelId = null;
  let activeMessages = [];
  let allStories = [];
  let chatFilter = 'all';
  let replyingTo = null; // { id, text }
  let pendingStoryFile = null;
  let selectedStoryColor = '#0D7377';
  let aiHistory = [];
  let mediaRecorder = null;
  let audioChunks = [];
  let recordTimerInterval = null;
  let recordSeconds = 0;
  let typingTimeout = null;

  // Story Viewer State
  let svGroup = null;
  let svIndex = 0;
  let svTimer = null;

  // Unsubscribe handles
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

  const authScreen = document.getElementById('authScreen');
  const authError = document.getElementById('authError');
  const signinForm = document.getElementById('signinForm');
  const signupForm = document.getElementById('signupForm');
  const resetForm = document.getElementById('resetForm');
  const googleSignInBtn = document.getElementById('googleSignInBtn');

  const mainApp = document.getElementById('mainApp');
  const navBtns = document.querySelectorAll('.nav-btn');
  const paneSections = document.querySelectorAll('.pane-section');
  const navUnreadBadge = document.getElementById('navUnreadBadge');

  const broadcastBanner = document.getElementById('broadcastBanner');
  const broadcastText = document.getElementById('broadcastText');
  const dismissBroadcastBtn = document.getElementById('dismissBroadcastBtn');

  // Chats List
  const headerOnlineCount = document.getElementById('headerOnlineCount');
  const chatSearchInput = document.getElementById('chatSearchInput');
  const filterPills = document.querySelectorAll('.pill');
  const miniStoriesStrip = document.getElementById('miniStoriesStrip');
  const chatListContainer = document.getElementById('chatListContainer');
  const newChatBtn = document.getElementById('newChatBtn');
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

  // Contacts, AI, Services, Profile
  const contactsSearchInput = document.getElementById('contactsSearchInput');
  const contactsListContainer = document.getElementById('contactsListContainer');
  const aiMessagesContainer = document.getElementById('aiMessagesContainer');
  const aiForm = document.getElementById('aiForm');
  const aiInput = document.getElementById('aiInput');
  const clearAiBtn = document.getElementById('clearAiBtn');
  const servicesContainer = document.getElementById('servicesContainer');

  const myProfileAvatar = document.getElementById('myProfileAvatar');
  const myProfileInitial = document.getElementById('myProfileInitial');
  const myProfileNameDisplay = document.getElementById('myProfileNameDisplay');
  const myProfileEmailDisplay = document.getElementById('myProfileEmailDisplay');
  const avatarFileInput = document.getElementById('avatarFileInput');
  const profileForm = document.getElementById('profileForm');
  const profDisplayName = document.getElementById('profDisplayName');
  const profUsername = document.getElementById('profUsername');
  const profPhone = document.getElementById('profPhone');
  const profBio = document.getElementById('profBio');
  const darkModeToggle = document.getElementById('darkModeToggle');
  const configurePinBtn = document.getElementById('configurePinBtn');
  const pinStatusLabel = document.getElementById('pinStatusLabel');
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

  // Bangladesh Utility & Emergency Services (from Barta APK)
  const BANGLADESH_SERVICES = [
    { ico: '🚨', name: 'National Emergency Service (999)', desc: 'Police, Fire & Ambulance 24/7', url: 'tel:999' },
    { ico: '📞', name: 'Govt Information & Help (333)', desc: 'Citizen helpline & public services', url: 'tel:333' },
    { ico: '🚆', name: 'Bangladesh Railway E-Ticket', desc: 'Official train ticket booking portal', url: 'https://eticket.railway.gov.bd' },
    { ico: '🚌', name: 'BDTickets Bus Booking', desc: 'Intercity bus tickets across Bangladesh', url: 'https://bdtickets.com' },
    { ico: '✈️', name: 'Biman Bangladesh Airlines', desc: 'Domestic & international flight booking', url: 'https://biman-airlines.com' },
    { ico: '🎫', name: 'Shohoz Tickets & Travel', desc: 'Bus, launch & event tickets', url: 'https://www.shohoz.com' },
    { ico: '📚', name: 'NCTB Official Textbooks', desc: 'National curriculum books & PDFs', url: 'https://nctb.gov.bd' },
    { ico: '🏛️', name: 'BD Land Services Portal', desc: 'Land e-services & mutation records', url: 'https://land.gov.bd' }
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

    // Update presence when tab visibility changes
    document.addEventListener('visibilitychange', () => {
      if (currentUser) {
        setPresence(currentUser.id, !document.hidden).catch(() => {});
      }
    });
  }

  function initThemeAndPin() {
    const isDark = localStorage.getItem('barta_dark_mode') === '1';
    if (isDark) document.body.classList.add('dark');
    darkModeToggle.checked = isDark;

    const savedPin = localStorage.getItem('barta_app_pin');
    pinStatusLabel.textContent = savedPin ? 'Enabled (4+ digits)' : 'Disabled';
    if (savedPin) {
      pinLockOverlay.classList.remove('hidden');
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
      renderContacts();
      renderChatList();
      if (activeChannelId) updateRoomHeader();
    });

    unsubChannels = listenUserChannels(currentUser.id, channels => {
      allChannels = channels;
      renderChatList();
      if (activeChannelId) updateRoomHeader();
    });

    unsubStories = listenStories(currentUser.id, stories => {
      allStories = stories;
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
    document.querySelectorAll('.auth-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        authError.classList.add('hidden');
        const mode = tab.dataset.authTab;
        signinForm.classList.toggle('hidden', mode !== 'signin');
        signupForm.classList.toggle('hidden', mode !== 'signup');
        resetForm.classList.toggle('hidden', mode !== 'reset');
      });
    });

    signinForm.addEventListener('submit', async e => {
      e.preventDefault();
      authError.classList.add('hidden');
      try {
        await loginWithEmail(document.getElementById('loginEmail').value, document.getElementById('loginPassword').value);
      } catch (err) {
        showAuthError(err);
      }
    });

    signupForm.addEventListener('submit', async e => {
      e.preventDefault();
      authError.classList.add('hidden');
      try {
        await registerWithEmail({
          displayName: document.getElementById('regName').value,
          username: document.getElementById('regUsername').value,
          phone: document.getElementById('regPhone').value,
          email: document.getElementById('regEmail').value,
          password: document.getElementById('regPassword').value
        });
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
  }

  function showAuthError(err) {
    let msg = err.message || 'Authentication failed';
    if (err.code === 'auth/unauthorized-domain') {
      msg = `Domain "${location.hostname}" is not authorized yet in Firebase Console → Authentication → Settings → Authorized domains. Add "${location.hostname}" there or use Email Sign In.`;
    }
    authError.textContent = msg;
    authError.classList.remove('hidden');
  }

  // --- App Listeners ---
  function bindAppListeners() {
    // PIN Lock
    pinUnlockBtn.addEventListener('click', () => {
      const saved = localStorage.getItem('barta_app_pin');
      if (pinUnlockInput.value === saved) {
        pinLockOverlay.classList.add('hidden');
        pinUnlockInput.value = '';
      } else {
        showToast('Incorrect PIN', 'error');
      }
    });

    // Navigation Tabs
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

    // Chat Filters & Search
    chatSearchInput.addEventListener('input', renderChatList);
    filterPills.forEach(p => {
      p.addEventListener('click', () => {
        filterPills.forEach(x => x.classList.remove('active'));
        p.classList.add('active');
        chatFilter = p.dataset.filter;
        renderChatList();
      });
    });

    // Modals close buttons
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.closeModal).classList.add('hidden');
      });
    });

    // New Chat & Create Group
    newChatBtn.addEventListener('click', openNewChatModal);
    newChatSearch.addEventListener('input', renderNewChatModalUsers);
    newGroupBtn.addEventListener('click', openCreateGroupModal);
    createGroupForm.addEventListener('submit', handleCreateGroup);

    // Chat Room Actions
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

    // Composer & Typing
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

    // Media attachment upload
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

    // Voice Note Recording
    recordVoiceBtn.addEventListener('click', startVoiceRecording);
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

    // Story Viewer Controls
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

    // Contacts Search
    contactsSearchInput.addEventListener('input', renderContacts);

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
        showToast('Profile saved!', 'success');
      } catch (err) {
        showToast(`Save failed: ${err.message}`, 'error');
      }
    });

    darkModeToggle.addEventListener('change', () => {
      const on = darkModeToggle.checked;
      document.body.classList.toggle('dark', on);
      localStorage.setItem('barta_dark_mode', on ? '1' : '0');
    });

    configurePinBtn.addEventListener('click', () => {
      const existing = localStorage.getItem('barta_app_pin');
      if (existing) {
        if (confirm('Disable App Lock PIN?')) {
          localStorage.removeItem('barta_app_pin');
          pinStatusLabel.textContent = 'Disabled';
          showToast('App Lock disabled', 'success');
        }
        return;
      }
      const pin = prompt('Enter a 4-digit PIN for Barta App Lock:');
      if (pin && /^\d{4,6}$/.test(pin.trim())) {
        localStorage.setItem('barta_app_pin', pin.trim());
        pinStatusLabel.textContent = 'Enabled (4+ digits)';
        showToast('App Lock PIN enabled!', 'success');
      } else if (pin !== null) {
        showToast('PIN must be 4-6 digits', 'error');
      }
    });

    logoutBtn.addEventListener('click', async () => {
      await logoutUser(currentUser?.id);
    });

    // Close reaction picker on outside click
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
      return {
        name: ch.name || 'Group Chat',
        avatar: ch.avatarUrl || '',
        online: false,
        peer: null
      };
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

  function renderChatList() {
    const q = chatSearchInput.value.trim().toLowerCase();
    let totalUnread = 0;

    const filtered = allChannels.filter(ch => {
      totalUnread += ch.unreadCount || 0;
      if (chatFilter === 'archived') {
        if (!ch.isArchived) return false;
      } else if (ch.isArchived) {
        return false;
      }
      if (chatFilter === 'unread' && !(ch.unreadCount > 0)) return false;
      if (chatFilter === 'groups' && !ch.isGroup) return false;
      if (chatFilter === 'pinned' && !ch.isPinned) return false;

      if (q) {
        const meta = resolveChannelMeta(ch);
        const hay = `${meta.name} ${ch.lastMessage || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Sort pinned first, then latest message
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
      chatListContainer.innerHTML = `<div class="empty-state">No conversations found.<br>Tap ✏️ above to message any Barta user!</div>`;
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
            </span>
          </div>
        </div>
      `;
      row.addEventListener('click', () => openChannelRoom(ch.id));
      chatListContainer.appendChild(row);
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

    // Typing indicator from typingUsers map (recent within 6s)
    const now = Date.now();
    const typingEntries = Object.entries(ch.typingUsers || {}).filter(([uid, ts]) =>
      uid !== currentUser?.id && typeof ts === 'number' && (now - ts) < 6000
    );

    if (typingEntries.length > 0) {
      roomSubtitle.textContent = 'typing...';
    } else if (ch.isGroup) {
      roomSubtitle.textContent = `${(ch.participantIds || []).length} members`;
    } else if (meta.online) {
      roomSubtitle.textContent = 'Online';
    } else if (meta.peer && meta.peer.lastSeenTime) {
      roomSubtitle.textContent = `Last seen ${formatTime(meta.peer.lastSeenTime)}`;
    } else {
      roomSubtitle.textContent = 'Offline';
    }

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
      if (m.content) {
        inner += `<div>${escapeHtml(m.content)}</div>`;
      }

      const tick = isMe ? ((Array.isArray(m.readBy) && m.readBy.length > 1) || m.isRead ? '✓✓' : '✓') : '';
      inner += `<div class="msg-meta"><span>${formatTime(m.timestamp)}</span>${tick ? `<span>${tick}</span>` : ''}</div>`;
      bubble.innerHTML = inner;
      wrap.appendChild(bubble);

      // Reactions row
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

      // Hover / Tap mini actions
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

  // --- Voice Recording ---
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
        await sendChatMessage(activeChannelId, currentUser, {
          content: '',
          mediaType: 'AUDIO',
          mediaUrl: url
        });
        showToast('Voice note sent!', 'success');
      } catch (err) {
        showToast(`Voice upload failed: ${err.message}`, 'error');
      }
    };
    recorder.stop();
  }

  // --- Export Chat & Room Info ---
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

  // --- New Chat & Group Modals ---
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
      const group = await createGroupChannel(currentUser, {
        name,
        description: groupDescInput.value,
        memberIds
      });
      createGroupModal.classList.add('hidden');
      openChannelRoom(group.id);
      showToast(`Group "${name}" created!`, 'success');
    } catch (err) {
      showToast(`Failed to create group: ${err.message}`, 'error');
    }
  }

  // --- Stories Rendering & Viewer ---
  function renderStories() {
    // Mini horizontal strip on Chats tab
    miniStoriesStrip.innerHTML = '';
    const addBubble = document.createElement('div');
    addBubble.className = 'mini-story-item';
    addBubble.innerHTML = `
      <div class="story-ring"><div class="story-ring-inner">+</div></div>
      <span class="mini-story-name">My Story</span>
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

    // Full Stories Tab List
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

    // Progress bars
    storyProgressBars.innerHTML = svGroup.items.map((_, i) =>
      `<div class="sv-bar ${i < svIndex ? 'done' : ''}"><div class="sv-bar-fill" style="width:${i < svIndex ? '100' : i === svIndex ? '100' : '0'}%;transition:${i === svIndex ? 'width 5s linear' : 'none'}"></div></div>`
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
      if (item.caption) {
        svCaption.textContent = item.caption;
        svCaption.classList.remove('hidden');
      }
    } else {
      svContent.innerHTML = `<img src="${escapeHtml(item.mediaUrl)}" alt="Story">`;
      if (item.caption) {
        svCaption.textContent = item.caption;
        svCaption.classList.remove('hidden');
      }
    }

    markStoryViewed(item, currentUser);
    svTimer = setTimeout(() => stepStory(1), item.mediaType === 'VIDEO' ? 12000 : 5000);
  }

  function stepStory(delta) {
    if (!svGroup) return;
    const next = svIndex + delta;
    if (next < 0) svIndex = 0;
    else if (next >= svGroup.items.length) {
      closeStoryViewer();
      return;
    } else {
      svIndex = next;
    }
    renderCurrentStorySlide();
  }

  function closeStoryViewer() {
    clearTimeout(svTimer);
    svGroup = null;
    storyViewerModal.classList.add('hidden');
  }

  // --- Contacts, Barta AI, Services, Profile ---
  function renderContacts() {
    const q = contactsSearchInput.value.trim().toLowerCase();
    const list = allUsers.filter(u => u.id !== currentUser?.id && (
      !q || `${u.displayName || ''} ${u.username || ''} ${u.email || ''} ${u.phone || ''}`.toLowerCase().includes(q)
    ));

    if (list.length === 0) {
      contactsListContainer.innerHTML = '<div class="empty-state">No other registered Barta users found.</div>';
      return;
    }

    contactsListContainer.innerHTML = '';
    list.forEach(u => {
      const name = u.displayName || u.username || u.email || 'Barta User';
      const row = document.createElement('div');
      row.className = 'chat-row';
      row.innerHTML = `
        <div class="avatar-circle">
          ${u.avatarUrl ? `<img src="${escapeHtml(u.avatarUrl)}">` : escapeHtml(name[0].toUpperCase())}
          ${u.isOnline ? '<span class="online-dot"></span>' : ''}
        </div>
        <div class="chat-row-body">
          <div class="chat-row-top">
            <span class="chat-row-name">${escapeHtml(name)}</span>
            <span class="chat-row-time">${u.isOnline ? 'Online' : formatTime(u.lastSeenTime)}</span>
          </div>
          <div class="chat-row-preview">${escapeHtml(u.statusMessage || u.email || '')}</div>
        </div>
      `;
      row.addEventListener('click', async () => {
        const ch = await resolveOrCreateDirectChannel(currentUser, u);
        navBtns[0].click();
        openChannelRoom(ch.id);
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

  function renderServices() {
    servicesContainer.innerHTML = BANGLADESH_SERVICES.map(s => `
      <a class="service-card" href="${s.url}" target="${s.url.startsWith('http') ? '_blank' : '_self'}" rel="noopener noreferrer">
        <div class="service-card-left">
          <div class="service-ico">${s.ico}</div>
          <div>
            <h4>${escapeHtml(s.name)}</h4>
            <p>${escapeHtml(s.desc)}</p>
          </div>
        </div>
        <span>↗</span>
      </a>
    `).join('');
  }

  function updateProfileUi() {
    if (!currentUser) return;
    const name = currentUser.displayName || 'Barta User';
    myProfileNameDisplay.textContent = name;
    myProfileEmailDisplay.textContent = `${currentUser.email || ''} ${currentUser.username ? `(@${currentUser.username})` : ''}`;

    if (currentUser.avatarUrl) {
      myProfileAvatar.src = currentUser.avatarUrl;
      myProfileAvatar.classList.remove('hidden');
      myProfileInitial.classList.add('hidden');
    } else {
      myProfileInitial.textContent = name[0].toUpperCase();
      myProfileInitial.classList.remove('hidden');
      myProfileAvatar.classList.add('hidden');
    }

    profDisplayName.value = currentUser.displayName || '';
    profUsername.value = currentUser.username || '';
    profPhone.value = currentUser.phone || '';
    profBio.value = currentUser.statusMessage || '';
  }

  // --- Utils ---
  function formatTime(ts) {
    if (!ts) return '';
    const d = new Date(ts);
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
