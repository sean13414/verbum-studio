# Using Verbum Studio on iOS & Android

Verbum Studio works on **iPhone, iPad, and Android** in two ways — choose whichever fits you best.

---

## Option 1: Install Instantly as an Offline Mobile App (PWA — Recommended)

No App Store, no Xcode, and works offline once installed.

1. **Host the folder over HTTPS** (free options: **Netlify Drop**, **GitHub Pages**, **Cloudflare Pages**, or **Vercel** — drag and drop the `bible-study-sermon-maker` folder).
   *(Tip: on your home Wi-Fi for testing, you can also run `npx serve . -l 8080` on your PC, though iOS Safari requires HTTPS for full offline Service Worker install.)*
2. **On iPhone / iPad (Safari):**
   - Open your hosted URL in **Safari**.
   - Tap the **Share** button (square with arrow pointing up).
   - Tap **Add to Home Screen** → **Add**.
   - Launch **Verbum Studio** from your home screen in full-screen standalone mode!
3. **On Android (Chrome):**
   - Open your hosted URL in **Chrome**.
   - Tap the **Install App** button (inside **Sources & Import** or Chrome’s address bar / `⋮` menu → **Install app**).
   - Launch **Verbum Studio** like a native app from your app drawer!

**Mobile Features Included:**
- Native-style **bottom tab bar** (`Study`, `Concordance`, `Sermon`, `Library`, `Import`) with iOS safe-area support.
- Spacious **phone reading mode** with quick **Books** drawer & **Commentary** sheet toggles.
- **Native PDF Share Sheet** (`navigator.share`): tap **Download PDF** on iPhone or Android to save straight to Files, share via WhatsApp/Email, or print!
- **100% offline Service Worker** (`sw.js`) caches the app core so Scripture, commentaries, concordance, and sermon drafting work in airplane mode.
- **IndexedDB storage** holds your imported personal NIV Bible & notes safely on-device.

---

## Option 2: Compile Native iOS (`.ipa`) & Android (`.apk` / `.aab`) Apps (Capacitor)

If you want a store-ready native build via **Android Studio** or **Xcode**, this folder is pre-configured with `package.json` and `capacitor.config.json`.

> **Note:** Move your finished `webDir` assets into a clean `www/` folder before running `npx cap add` so `node_modules/` and `tools/` are not copied into the mobile app bundle.

```bash
# 1. Install Capacitor dependencies
npm install

# 2. Copy only app files into www/ (and update webDir in capacitor.config.json to "www")
#    Include: index.html, styles.css, app.js, storage-idb.js, pdf-bible-importer.js,
#             pdf-generator.js, sermon-engine.js, manifest.webmanifest, sw.js, data/, icons/

# 3. Add Android and/or iOS platforms
npx cap add android
npx cap add ios     # requires macOS + Xcode

# 4. Sync web files and open native IDE
npx cap sync
npx cap open android
npx cap open ios
```

From **Android Studio** or **Xcode**, press **Run** to install directly on your phone or build a signed `.apk` / `.aab` / `.ipa`.
