# 💬 Barta (Chat) Web App — সংযোগ হোক সহজ, দূরত্ব হোক কম

A production-ready, Vercel-deployable Web Application built directly from `Barta(chat)-1.apk` and connected to the **exact same Firebase backend (`barta-chat-fee98`)** so Android APK users and Web users chat and share stories in real time.

---

## ✨ Features Included (1:1 APK UI & Feature Parity)
- **Firebase Auth & Profile Sync (1:1 APK Login & 4-Step Sign Up):** Interactive bell lamp + pull cord & volumetric light cone, bilingual `English / বাংলা` pill, Email/Password Sign In, 4-step Sign Up (`Info -> Email -> OTP -> Password` with optional photo upload), Password Reset, WebAuthn Biometrics (fingerprint icon), and Google Sign-In synced with Firestore `users/` and Realtime Database `users/` (`lastSeenTime`).
- **Real QR Code Sharing, Scanning & Deep-Link Connect (`public/js/qr.js`):** Offline ISO-18004 QR generator rendering scannable PNG/canvas ID passes encoding `/app?uid=...`, Share QR Pass (Web Share + PNG download + Copy Link), live Camera & QR Image Scanner (`BarcodeDetector` + manual link/`BT-...`/`barta://` paste), and automatic peer connection confirmation (`Save Contact & Start Chat`).
- **Chats & Groups (`Barta Engine • Chats / Groups`):**
  - Live offline connectivity banner (`#offlineBanner`), Hero banners with Day/Night theme toggle, Search + Filter tune sheet, `# All / Unread / Favorites / Groups / Pinned / Archived / Locked` pills, live `Active Now` peer strip, Refresh controls, crisp conic-gradient Barta badge logo + vector SVG icons (`public/js/icons.js`), and floating `New Chat` / `New Group` FABs.
  - Group creation, filter chips (`# All / Unread / Favorites / Groups`), joining private groups via `inviteCode` (`joinGroupByCode`), and **granular Group Permissions** (`Admins can edit info`, `Admins can pin messages`, `Members can edit info`).
  - Chat Room (`#10231f` header in dark mode) with date dividers, **sticky Pinned Message banner**, **Message Forwarding (`↪ Forwarded`)**, `.txt` and **printable `.pdf` Chat Transcript Export**, in-chat message search, room actions menu, blue read double-ticks (`#1565c0`), smart quick-reply chips, emoji picker, interactive **waveform voice note player** (`1.0x`/`1.5x`/`2.0x`), Speech-to-Text (`bn-BD` / `hi-IN` / `en-US`), and dynamic Mic/Send composer.
- **24-Hour Disappearing Status (`Barta Engine • Status`):**
  - `Status Updates 24h` hero card, `All / Recent / Viewed / Muted` live counters, `My Status` creation card, text & media stories, empty state icon, and `New Status` FAB.
- **Contacts Directory (`Barta Engine • Contacts`):**
  - Alphabetically grouped A–Z headers, `On Barta` rows & badges, **`QR Connect`** button, **Custom Local Contact Nicknames** (applied across chats, header & contacts), quick message/invite actions, right-edge pill A–Z jump rail, and floating search FAB.
- **Bangladesh Services Hub (`সেবা কেন্দ্র`):**
  - Govt & Citizen portals (Land, `333`, NCTB), Travel (`Railway`, `Biman`, `Shohoz`), one-tap Emergency Helplines (`999`, `16163`, `109`, `106`, `1090`, `16263`, `1098`), category modals, and quick-action menu.
- **Profile, Digital ID & Settings (`Barta Engine • Profile`):**
  - Curved dark hero header with `120px` `#00e676`-ringed avatar, `BARTA ID CARD` with scannable QR pass & copy/share, availability status chips (`Available / Busy / Away`), `Personal Information` card, searchable Settings (Appearance, Dark/Light/System, Accent palettes, Privacy, 4-digit App Lock PIN & 2FA, Storage & Data, FAQ/Support), APK download, and coral-accented Logout button.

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
