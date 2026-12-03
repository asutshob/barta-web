# 💬 Barta (Chat) Web App — সংযোগ হোক সহজ, দূরত্ব হোক কম

A production-ready, Vercel-deployable Web Application built directly from `Barta(chat)-1.apk` and connected to the **exact same Firebase backend (`barta-chat-fee98`)** so Android APK users and Web users chat and share stories in real time.

---

## ✨ Features Included
- **Firebase Auth & Profile Sync:** Email/Password Sign In, Sign Up, Password Reset, and Google Sign-In synced with Firestore `users/` and Realtime Database `users/` (live online status & `lastSeenTime`).
- **Real-Time Messaging (`channels` + `messages`):**
  - Direct Messages (`dm_...`) & Group Chats (`isGroup`) with member list & invite code.
  - Filters: All, Unread, Groups, Pinned, Archived + search.
  - Live typing indicator (`typingUsers`), read receipts (`readBy`), message replies (`replyToText`), emoji reactions (`userReactions`), delete, and `.txt` chat export.
  - Photo, video, document attachments & browser **Voice Note Recording** (`MediaRecorder` -> Firebase Storage).
- **24-Hour Disappearing Stories (`statuses`):**
  - Text stories (custom color backgrounds), photo/video stories, progress bar viewer, viewer counts/list, and story reactions.
- **Barta AI (বার্তা এআই) via `/api/ai`:**
  - Bengali & English assistant powered by Gemini (`GEMINI_API_KEY` read securely server-side).
- **People, Bangladesh Services & Settings:**
  - Discover & message all registered Barta users.
  - Bangladesh utility & emergency directory (`999`, `333`, Railway, BDTickets, Biman, Shohoz, NCTB, Land Portal).
  - Profile editor, photo upload, Dark Mode, and App Lock PIN.

---

## 🚀 Run Locally

```bash
cd barta-web
npm run dev
# Open http://localhost:3000
```

To enable full **Barta AI** locally, copy `.env.example` to `.env` and add `GEMINI_API_KEY=...`.

---

## ☁️ Deploy to Vercel

1. Push the `barta-web` folder to a new GitHub repository (e.g. `asutshob/barta-web`).
2. Import the repository at [vercel.com/new](https://vercel.com/new) and click **Deploy**.
3. *(Optional for Barta AI)* In **Settings → Environment Variables**, add `GEMINI_API_KEY` and **Redeploy**.
4. **Enable Google Sign-In on your live domain:**
   - Open [Firebase Console](https://console.firebase.google.com) → project **`barta-chat-fee98`** → **Authentication → Settings → Authorized domains** → add your `your-site.vercel.app` domain.
