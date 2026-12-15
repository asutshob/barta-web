// Firebase Realtime Data Layer matching Barta(chat)-1.apk Firestore & RTDB schemas
import {
  auth,
  db,
  rtdb,
  storage,
  googleProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  fbUpdateProfile,
  signOut,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  arrayUnion,
  arrayRemove,
  rtdbRef,
  rtdbSet,
  rtdbUpdate,
  rtdbGet,
  rtdbOnValue,
  onDisconnect,
  storageRef,
  uploadBytes,
  getDownloadURL
} from './firebase-config.js';

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export function toMillis(ts) {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  const parsed = Date.parse(ts);
  return Number.isNaN(parsed) ? 0 : parsed;
}

// --- Auth & User Profile Sync ---

export async function loginWithGoogle() {
  googleProvider.setCustomParameters({ prompt: 'select_account' });
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return syncUserProfile(result.user);
  } catch (err) {
    if (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function completeGoogleRedirect() {
  const result = await getRedirectResult(auth);
  if (result && result.user) {
    return syncUserProfile(result.user);
  }
  return null;
}

export async function loginWithEmail(email, password) {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return syncUserProfile(result.user);
}

export async function registerWithEmail({ displayName, username, phone, email, password }) {
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName) {
    await fbUpdateProfile(result.user, { displayName: displayName.trim() });
  }
  return syncUserProfile(result.user, {
    displayName: displayName.trim(),
    username: (username || '').trim().toLowerCase().replace(/[^a-z0-9_.]/g, ''),
    phone: (phone || '').trim()
  });
}

export async function resetPassword(email) {
  return sendPasswordResetEmail(auth, email.trim());
}

export async function logoutUser(uid) {
  if (uid) {
    try {
      await setPresence(uid, false);
    } catch (e) {
      // ignore offline error during logout
    }
  }
  return signOut(auth);
}

export async function syncUserProfile(fbUser, extras = {}) {
  const uid = fbUser.uid;
  const userDocRef = doc(db, 'users', uid);
  const rtdbUser = rtdbRef(rtdb, `users/${uid}`);

  let existing = {};
  try {
    const snap = await getDoc(userDocRef);
    if (snap.exists()) existing = snap.data() || {};
  } catch (e) {
    console.warn('Firestore user read fallback:', e.message);
  }

  let rtdbExisting = {};
  try {
    const rSnap = await rtdbGet(rtdbUser);
    if (rSnap.exists()) rtdbExisting = rSnap.val() || {};
  } catch (e) {
    // ignore RTDB fallback error
  }

  const now = Date.now();
  const displayName = extras.displayName || existing.displayName || rtdbExisting.displayName || fbUser.displayName || (fbUser.email ? fbUser.email.split('@')[0] : 'Barta User');
  const username = extras.username || existing.username || rtdbExisting.username || displayName.toLowerCase().replace(/[^a-z0-9]/g, '') + uid.slice(0, 4);

  const profile = {
    id: uid,
    displayName,
    username,
    email: fbUser.email || existing.email || '',
    phone: extras.phone ?? existing.phone ?? rtdbExisting.phone ?? fbUser.phoneNumber ?? '',
    avatarUrl: existing.avatarUrl || rtdbExisting.avatarUrl || fbUser.photoURL || '',
    statusMessage: existing.statusMessage || rtdbExisting.statusMessage || 'Available on Barta',
    isOnline: true,
    lastSeenTime: now,
    createdAt: existing.createdAt || now,
    isAdmin: existing.isAdmin === true,
    isVerified: existing.isVerified === true,
    role: existing.role || 'USER',
    accountStatus: existing.accountStatus || 'ACTIVE'
  };

  try {
    await setDoc(userDocRef, profile, { merge: true });
  } catch (e) {
    console.warn('Firestore user write failed:', e.message);
  }

  try {
    await rtdbUpdate(rtdbUser, {
      id: uid,
      displayName: profile.displayName,
      username: profile.username,
      email: profile.email,
      phone: profile.phone,
      avatarUrl: profile.avatarUrl,
      statusMessage: profile.statusMessage,
      isOnline: true,
      lastSeenTime: now
    });
    setupRtdbDisconnect(uid);
  } catch (e) {
    console.warn('RTDB user sync warning:', e.message);
  }

  return profile;
}

export function setupRtdbDisconnect(uid) {
  const userRef = rtdbRef(rtdb, `users/${uid}`);
  try {
    onDisconnect(userRef).update({
      isOnline: false,
      lastSeenTime: Date.now()
    });
  } catch (e) {
    // ignore
  }
}

export async function setPresence(uid, online) {
  const now = Date.now();
  const tasks = [
    updateDoc(doc(db, 'users', uid), { isOnline: online, lastSeenTime: now }).catch(() => {}),
    rtdbUpdate(rtdbRef(rtdb, `users/${uid}`), { isOnline: online, lastSeenTime: now }).catch(() => {})
  ];
  await Promise.all(tasks);
}

export async function updateUserProfile(uid, updates) {
  const payload = { ...updates, lastSeenTime: Date.now() };
  await setDoc(doc(db, 'users', uid), payload, { merge: true });
  try {
    await rtdbUpdate(rtdbRef(rtdb, `users/${uid}`), payload);
  } catch (e) {
    // ignore
  }
}

export function listenAllUsers(callback) {
  const fsMap = new Map();
  const rtdbMap = new Map();

  const emit = () => {
    const merged = new Map();
    rtdbMap.forEach((v, k) => merged.set(k, v));
    fsMap.forEach((v, k) => merged.set(k, { ...(merged.get(k) || {}), ...v }));
    callback(Array.from(merged.values()));
  };

  const unsubFs = onSnapshot(collection(db, 'users'), snapshot => {
    fsMap.clear();
    snapshot.forEach(d => {
      const data = d.data() || {};
      fsMap.set(d.id, {
        id: d.id,
        ...data,
        displayName: data.displayName || data.name || data.username || 'Barta User',
        lastSeenTime: toMillis(data.lastSeenTime)
      });
    });
    emit();
  }, err => {
    console.warn('listenAllUsers Firestore error:', err.message);
    emit();
  });

  const unsubRtdb = rtdbOnValue(rtdbRef(rtdb, 'users'), snapshot => {
    rtdbMap.clear();
    if (snapshot.exists()) {
      const val = snapshot.val() || {};
      Object.entries(val).forEach(([uid, data]) => {
        if (data && typeof data === 'object') {
          rtdbMap.set(uid, {
            id: uid,
            ...data,
            displayName: data.displayName || data.name || data.username || 'Barta User',
            lastSeenTime: toMillis(data.lastSeenTime)
          });
        }
      });
    }
    emit();
  }, () => {});

  return () => {
    unsubFs();
    if (typeof unsubRtdb === 'function') unsubRtdb();
  };
}

// --- Storage Upload ---

export async function uploadMediaFile(folder, ownerId, fileOrBlob, extOverride = null) {
  const safeName = (fileOrBlob.name || `media_${Date.now()}.${extOverride || 'bin'}`)
    .replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${folder}/${ownerId}/${Date.now()}_${safeName}`;
  const sRef = storageRef(storage, path);
  const snap = await uploadBytes(sRef, fileOrBlob);
  return getDownloadURL(snap.ref);
}

export function parseBartaConnectPayload(raw) {
  const txt = String(raw || '').trim();
  if (!txt) return null;

  // Group deep link
  const grpMatch = txt.match(/barta:\/\/group\/([A-Za-z0-9_-]+)/i);
  if (grpMatch) return { type: 'group', code: grpMatch[1].toUpperCase() };

  // URL (?uid=, ?connect=, ?group=, or /u/BT-...)
  if (/^https?:\/\//i.test(txt) || /^barta:\/\//i.test(txt)) {
    try {
      const normalized = txt.replace(/^barta:\/\//i, 'https://barta.local/');
      const url = new URL(normalized);
      const grp = url.searchParams.get('group');
      if (grp) return { type: 'group', code: grp.trim().toUpperCase() };
      const uid = url.searchParams.get('uid') || url.searchParams.get('connect') || url.searchParams.get('id');
      if (uid) return { type: 'user', value: uid.trim() };
      const pathMatch = url.pathname.match(/\/u\/([^/]+)/i);
      if (pathMatch) return { type: 'user', value: decodeURIComponent(pathMatch[1]).trim() };
    } catch {
      // fall through
    }
  }

  return { type: 'user', value: txt };
}

export async function fetchUserByIdOrCode(rawValue, cachedUsers = []) {
  const val = String(rawValue || '').trim();
  if (!val) return null;
  const lower = val.toLowerCase();
  const handle = lower.replace(/^@/, '');

  const localMatch = (cachedUsers || []).find(u => {
    const computedBt = `BT-${String(u.id || '').slice(0, 6).toUpperCase()}`.toLowerCase();
    return (
      u.id === val ||
      (u.email || '').toLowerCase() === lower ||
      (u.phone || '').toLowerCase() === lower ||
      (u.username || '').toLowerCase() === handle ||
      (u.bartaId || '').toLowerCase() === lower ||
      computedBt === lower
    );
  });
  if (localMatch) return localMatch;

  // Direct Firestore document lookup by exact UID
  try {
    const dSnap = await getDoc(doc(db, 'users', val));
    if (dSnap.exists()) return { id: dSnap.id, ...dSnap.data() };
  } catch {}

  // Firestore query fallback (all users collection if cache didn't have it yet)
  try {
    const allSnap = await getDocs(collection(db, 'users'));
    for (const d of allSnap.docs) {
      const u = { id: d.id, ...d.data() };
      const computedBt = `BT-${d.id.slice(0, 6).toUpperCase()}`.toLowerCase();
      if (
        d.id === val ||
        (u.email || '').toLowerCase() === lower ||
        (u.phone || '').toLowerCase() === lower ||
        (u.username || '').toLowerCase() === handle ||
        (u.bartaId || '').toLowerCase() === lower ||
        computedBt === lower
      ) {
        return u;
      }
    }
  } catch {}

  return null;
}

// --- Channels & Direct / Group Chats ---

export function listenUserChannels(uid, callback) {
  const q = query(
    collection(db, 'channels'),
    where('participantIds', 'array-contains', uid)
  );
  return onSnapshot(q, snapshot => {
    const list = [];
    snapshot.forEach(d => {
      const data = d.data() || {};
      list.push({
        id: d.id,
        ...data,
        createdAt: toMillis(data.createdAt),
        lastMessageTime: toMillis(data.lastMessageTime)
      });
    });
    list.sort((a, b) => (b.lastMessageTime || b.createdAt || 0) - (a.lastMessageTime || a.createdAt || 0));
    callback(list);
  }, err => {
    console.warn('listenUserChannels error:', err.message);
    callback([]);
  });
}

export async function resolveOrCreateDirectChannel(me, peer) {
  const sorted = [me.id, peer.id].sort();
  const canonicalId = `dm_${sorted[0]}_${sorted[1]}`;

  // Check if canonical doc or any DM channel between these two exists
  const canonicalRef = doc(db, 'channels', canonicalId);
  const existingSnap = await getDoc(canonicalRef);
  if (existingSnap.exists()) {
    return { id: existingSnap.id, ...existingSnap.data() };
  }

  const q = query(collection(db, 'channels'), where('participantIds', 'array-contains', me.id));
  const snaps = await getDocs(q);
  for (const d of snaps.docs) {
    const data = d.data();
    if (data.isDirectMessage && !data.isGroup && Array.isArray(data.participantIds) && data.participantIds.includes(peer.id)) {
      return { id: d.id, ...data };
    }
  }

  const now = Date.now();
  const channelData = {
    id: canonicalId,
    name: peer.displayName || peer.username || 'Barta User',
    description: '',
    avatarUrl: peer.avatarUrl || '',
    isDirectMessage: true,
    isGroup: false,
    isAiChannel: false,
    isPrivate: true,
    isPinned: false,
    isMuted: false,
    isArchived: false,
    isOnline: Boolean(peer.isOnline),
    lastSeenTime: peer.lastSeenTime || now,
    createdAt: now,
    lastMessage: '',
    lastMessageTime: now,
    lastSenderName: '',
    unreadCount: 0,
    ownerId: me.id,
    adminIds: [me.id, peer.id],
    participantIds: sorted,
    typingUsers: {}
  };

  await setDoc(canonicalRef, channelData);
  return channelData;
}

export async function createGroupChannel(me, { name, description, memberIds }) {
  const cleanMembers = Array.from(new Set([me.id, ...memberIds]));
  const groupId = `group_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const inviteCode = Math.random().toString(36).substring(2, 10).toUpperCase();
  const now = Date.now();

  const groupData = {
    id: groupId,
    name: name.trim(),
    description: (description || '').trim(),
    avatarUrl: '',
    groupType: 'PRIVATE',
    inviteCode,
    isDirectMessage: false,
    isGroup: true,
    isAiChannel: false,
    isPrivate: true,
    isPinned: false,
    isMuted: false,
    isArchived: false,
    createdAt: now,
    lastMessage: `${me.displayName || 'Admin'} created group "${name.trim()}"`,
    lastMessageTime: now,
    lastSenderName: me.displayName || 'Admin',
    unreadCount: 0,
    ownerId: me.id,
    adminIds: [me.id],
    participantIds: cleanMembers,
    permissions: {
      onlyAdminsCanSend: false,
      onlyAdminsCanEditInfo: true,
      onlyAdminsCanAddMembers: false,
      onlyAdminsCanPinMessages: true,
      allowMemberMessageDelete: false,
      requiresApprovalToJoin: false
    },
    typingUsers: {}
  };

  await setDoc(doc(db, 'channels', groupId), groupData);
  return groupData;
}

export async function updateChannelFields(channelId, fields) {
  await updateDoc(doc(db, 'channels', channelId), fields);
}

export async function pinChannelMessage(channelId, message, pinnedByName = '') {
  await updateDoc(doc(db, 'channels', channelId), {
    pinnedMessageId: message ? message.id : null,
    pinnedMessageText: message ? (message.content || `[${message.mediaType || 'Media'}]`) : null,
    pinnedByName: message ? pinnedByName : null
  });
}

export async function addGroupMembers(channelId, newMemberIds) {
  if (!newMemberIds || newMemberIds.length === 0) return;
  await updateDoc(doc(db, 'channels', channelId), {
    participantIds: arrayUnion(...newMemberIds)
  });
}

export async function leaveGroup(channelId, uid) {
  await updateDoc(doc(db, 'channels', channelId), {
    participantIds: arrayRemove(uid),
    adminIds: arrayRemove(uid)
  });
}

export async function joinGroupByCode(code, uid) {
  const clean = (code || '').trim().replace(/^barta:\/\/group\//i, '').toUpperCase();
  if (!clean) throw new Error('Enter a valid invite code');
  const q = query(collection(db, 'channels'), where('inviteCode', '==', clean));
  const snap = await getDocs(q);
  if (snap.empty) throw new Error(`No group found for invite code "${clean}"`);
  const d = snap.docs[0];
  await updateDoc(doc(db, 'channels', d.id), {
    participantIds: arrayUnion(uid)
  });
  return { id: d.id, ...d.data() };
}

export async function deleteChannel(channelId) {
  await deleteDoc(doc(db, 'channels', channelId));
}

export async function toggleBlockUser(uid, peerId, block = true) {
  await updateDoc(doc(db, 'users', uid), {
    blockedUserIds: block ? arrayUnion(peerId) : arrayRemove(peerId)
  });
}

export async function toggleSavedContact(uid, peerId, save = true) {
  await updateDoc(doc(db, 'users', uid), {
    savedContactIds: save ? arrayUnion(peerId) : arrayRemove(peerId)
  });
}

// --- Messages Subcollection (channels/{channelId}/messages) ---

export function listenChannelMessages(channelId, callback) {
  const colRef = collection(db, 'channels', channelId, 'messages');
  return onSnapshot(colRef, snapshot => {
    const msgs = [];
    snapshot.forEach(d => {
      const data = d.data() || {};
      msgs.push({
        id: d.id,
        ...data,
        timestamp: toMillis(data.timestamp)
      });
    });
    msgs.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
    callback(msgs.slice(-250));
  }, err => {
    console.warn('listenChannelMessages error:', err.message);
    callback([]);
  });
}

export async function sendChatMessage(channelId, sender, payload) {
  const now = Date.now();
  const msgRef = doc(collection(db, 'channels', channelId, 'messages'));
  const mediaType = payload.mediaType || 'NONE';
  const content = (payload.content || '').trim();

  const msg = {
    id: msgRef.id,
    channelId,
    senderId: sender.id,
    senderName: sender.displayName || sender.username || 'Barta User',
    senderAvatar: sender.avatarUrl || '',
    content,
    mediaType,
    mediaUrl: payload.mediaUrl || '',
    timestamp: now,
    status: 'SENT',
    isRead: false,
    isAi: Boolean(payload.isAi),
    isForwarded: Boolean(payload.isForwarded),
    isEncrypted: false,
    readBy: [sender.id],
    deliveredTo: [sender.id],
    replyToId: payload.replyToId || null,
    replyToText: payload.replyToText || null,
    reactions: {},
    userReactions: {}
  };

  await setDoc(msgRef, msg);

  const summary = content || (
    mediaType === 'IMAGE' ? '📷 Photo' :
    mediaType === 'VIDEO' ? '🎥 Video' :
    mediaType === 'AUDIO' ? '🎤 Voice Message' :
    mediaType === 'FILE' ? '📎 Attachment' : ''
  );

  await updateDoc(doc(db, 'channels', channelId), {
    lastMessage: summary,
    lastMessageTime: now,
    lastSenderName: msg.senderName,
    [`typingUsers.${sender.id}`]: null
  }).catch(() => {});

  return msg;
}

export async function toggleMessageReaction(channelId, messageId, uid, emoji, currentMsg) {
  const userReactions = { ...(currentMsg.userReactions || {}) };
  const prevEmoji = userReactions[uid];
  if (prevEmoji === emoji) {
    delete userReactions[uid];
  } else {
    userReactions[uid] = emoji;
  }

  // Recompute counts map
  const reactions = {};
  Object.values(userReactions).forEach(e => {
    if (e) reactions[e] = (reactions[e] || 0) + 1;
  });

  await updateDoc(doc(db, 'channels', channelId, 'messages', messageId), {
    userReactions,
    reactions
  });
}

export async function deleteChatMessage(channelId, messageId) {
  await deleteDoc(doc(db, 'channels', channelId, 'messages', messageId));
}

export async function markMessagesRead(channelId, uid, messages) {
  const unread = (messages || []).filter(m =>
    m.senderId !== uid && (!Array.isArray(m.readBy) || !m.readBy.includes(uid))
  );
  if (unread.length === 0) return;

  const now = Date.now();
  await Promise.all(
    unread.slice(-25).map(m =>
      updateDoc(doc(db, 'channels', channelId, 'messages', m.id), {
        isRead: true,
        status: 'READ',
        readTimestamp: now,
        readBy: arrayUnion(uid)
      }).catch(() => {})
    )
  );
}

export async function setTypingStatus(channelId, uid, isTyping) {
  try {
    await updateDoc(doc(db, 'channels', channelId), {
      [`typingUsers.${uid}`]: isTyping ? Date.now() : null
    });
  } catch (e) {
    // ignore
  }
}

// --- Disappearing Stories / Status (statuses collection) ---

export function listenStories(myUid, callback) {
  const q = query(collection(db, 'statuses'), orderBy('timestamp', 'desc'), limit(120));
  return onSnapshot(q, snapshot => {
    const cutoff = Date.now() - TWENTY_FOUR_HOURS_MS;
    const byUser = new Map();

    snapshot.forEach(d => {
      const item = { id: d.id, ...d.data() };
      if (!item.userId || (item.timestamp && item.timestamp < cutoff)) return;

      // Enforce privacy visibility client-side just like Android StatusRepositoryImpl
      const privacy = item.privacy || 'ALL_CONTACTS';
      if (item.userId !== myUid) {
        if (privacy === 'ONLY_SHARE_WITH' && Array.isArray(item.allowedUserIds) && !item.allowedUserIds.includes(myUid)) {
          return;
        }
        if (privacy === 'CONTACTS_EXCEPT' && Array.isArray(item.excludedUserIds) && item.excludedUserIds.includes(myUid)) {
          return;
        }
      }

      if (!byUser.has(item.userId)) {
        byUser.set(item.userId, {
          userId: item.userId,
          userName: item.userName || 'Barta User',
          userAvatar: item.userAvatar || '',
          isMine: item.userId === myUid,
          lastUpdated: item.timestamp || 0,
          items: []
        });
      }
      const group = byUser.get(item.userId);
      group.items.push(item);
      if ((item.timestamp || 0) > group.lastUpdated) {
        group.lastUpdated = item.timestamp;
      }
    });

    const stories = Array.from(byUser.values()).map(g => {
      g.items.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
      g.isSeen = g.items.every(i =>
        i.userId === myUid || (Array.isArray(i.viewers) && i.viewers.some(v => v.userId === myUid))
      );
      return g;
    });

    stories.sort((a, b) => {
      if (a.isMine !== b.isMine) return a.isMine ? -1 : 1;
      return b.lastUpdated - a.lastUpdated;
    });

    callback(stories);
  }, err => {
    console.warn('listenStories error:', err.message);
    callback([]);
  });
}

export async function postStatusStory(me, payload) {
  const statusRef = doc(collection(db, 'statuses'));
  const now = Date.now();
  const statusItem = {
    id: statusRef.id,
    userId: me.id,
    userName: me.displayName || me.username || 'Barta User',
    userAvatar: me.avatarUrl || '',
    mediaType: payload.mediaType || 'TEXT',
    mediaUrl: payload.mediaUrl || '',
    caption: (payload.caption || '').trim(),
    backgroundColorHex: payload.backgroundColorHex || '#0D7377',
    fontStyle: payload.fontStyle || 'SANS',
    privacy: payload.privacy || 'ALL_CONTACTS',
    allowedUserIds: [],
    excludedUserIds: [],
    timestamp: now,
    viewers: [],
    reactions: {}
  };
  await setDoc(statusRef, statusItem);
  return statusItem;
}

export async function markStoryViewed(statusItem, me) {
  if (!statusItem || !me || statusItem.userId === me.id) return;
  const existing = Array.isArray(statusItem.viewers) ? statusItem.viewers : [];
  if (existing.some(v => v.userId === me.id)) return;

  const viewerInfo = {
    userId: me.id,
    userName: me.displayName || me.username || 'Barta User',
    userAvatar: me.avatarUrl || '',
    timestamp: Date.now(),
    reaction: null
  };

  try {
    await updateDoc(doc(db, 'statuses', statusItem.id), {
      viewers: arrayUnion(viewerInfo)
    });
  } catch (e) {
    // ignore
  }
}

export async function reactToStory(statusItem, me, emoji) {
  if (!statusItem || !me) return;
  const reactions = { ...(statusItem.reactions || {}), [me.id]: emoji };
  try {
    await updateDoc(doc(db, 'statuses', statusItem.id), { reactions });
  } catch (e) {
    // ignore
  }
}

export async function deleteStory(statusId) {
  await deleteDoc(doc(db, 'statuses', statusId));
}

// --- System Broadcasts ---

export function listenBroadcasts(callback) {
  return onSnapshot(collection(db, 'broadcasts'), snap => {
    const items = [];
    snap.forEach(d => items.push({ id: d.id, ...d.data() }));
    items.sort((a, b) => (b.timestamp || b.createdAt || 0) - (a.timestamp || a.createdAt || 0));
    callback(items.slice(0, 3));
  }, () => callback([]));
}
