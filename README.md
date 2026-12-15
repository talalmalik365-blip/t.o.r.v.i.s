# T.O.R.V.I.S

Native Android AI companion intended to run on both the Android phone and a Chromebook that supports Google Play.

## Install on both devices
1. Open the repository's **Actions** tab.
2. Open the latest successful **Build Android APK** workflow.
3. Download the `torvis-debug-apk` artifact and extract it.
4. Install `app-debug.apk` on the itel A70 and on the Chromebook from Google Play's supported Android-app installation flow. The Chromebook must allow installing this APK; Play Store availability alone does not guarantee every sideloaded APK is accepted.

The app is configured as a resizable Android activity and does not require a touchscreen, making the same build eligible for Chromebook use. Microphone features still require a working microphone and permission.

## Current Android app features
- Native holographic-core interface.
- Gemini and Groq text chat (API key entered locally on each device).
- Speech input and spoken AI replies (Android speech services required).
- Launch installed Android apps.
- Prepare SMS drafts for review in the phone's messaging app.

## Cross-device calling status
The custom signaling relay source is in `signaling/`. It is not yet deployed or connected to the Android app. Native in-app WebRTC audio calling, QR/code pairing UI, incoming-call notifications, and remote Chromebook control are **not implemented yet**. Do not treat the signaling source or current APK as a finished calling system.

A connected WebRTC call needs an active companion app on both devices, deployed signaling, audio permissions, and sometimes a TURN relay. Reliable incoming calls when the Android app is closed also need push notifications and a backend that sends them. Chromebook control must remain permission-gated.

## Security
Never commit API keys, passwords, Cloudflare credentials, or private tokens. Pairing must be authenticated and confirmed on both devices before production use.
