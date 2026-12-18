# T.O.R.V.I.S

T.O.R.V.I.S uses two different clients:

- **Chromebook:** browser-based web app in the `chromebook/` folder. No APK sideload or ChromeOS Developer Mode is needed.
- **Android phone (itel A70):** native Android APK built from `app/`.

## Product roadmap

The full **Maximum Personal AI OS** scope, feature ideas, privacy requirements, and phased delivery plan are documented in [ROADMAP.md](ROADMAP.md). Planned features are not considered implemented until their real integrations are tested end-to-end.

## Chromebook browser app

A GitHub Actions workflow in `.github/workflows/deploy-chromebook.yml` publishes the contents of `chromebook/` to GitHub Pages whenever that folder changes.

After enabling GitHub Pages with **Build and deployment → Source: GitHub Actions** in the repository settings, the browser app will be available at:

`https://talalmalik365-blip.github.io/t.o.r.v.i.s/`

Open that address in Chrome on the Chromebook. The page can be installed as a browser app using Chrome's **Install page as app** option when available.

The browser client currently provides a holographic console, local AI chat configuration, browser speech input/output, and a local project file inventory. It cannot control ChromeOS system settings or run arbitrary commands. Keep the page open for its active session.

## Android phone APK

1. Open the repository's **Actions** tab.
2. Open the latest successful **Build Android APK** workflow.
3. Download the `torvis-debug-apk` artifact and extract it.
4. Install `app-debug.apk` on the Android phone.

The phone app currently provides the native holographic interface, Gemini/Groq text chat, speech input and spoken replies, app launching, and SMS drafts for review.

## Cross-device calling and remote control status

The Chromebook browser client and Android app are separate clients, but they are **not yet paired into a working calling/remote-control system**. The signaling relay source in `signaling/` is not deployed or connected to both clients. WebRTC calling, QR/code pairing, closed-app incoming-call notifications, and permission-gated remote Chromebook control remain unimplemented.

Do not treat the current browser app or APK as a completed cross-device agent. A production connection needs authenticated pairing, deployed signaling, WebRTC audio, and push notifications for calls when the phone app is closed. Chromebook control requires a separately installed, permission-gated local companion/extension; a normal browser page cannot control the entire operating system.

## Security

Never commit API keys, passwords, Cloudflare credentials, or private tokens. The browser client stores its model key in that browser's local storage; use it only on a device/profile you control. Pairing must be authenticated and confirmed on both devices before production use.
