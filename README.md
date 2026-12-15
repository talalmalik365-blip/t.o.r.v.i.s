# T.O.R.V.I.S

Holographic AI companion for Android, with a Chromebook web-console foundation.

## Build the Android APK
1. Open the Actions tab.
2. Run Build Android APK, or push a commit to main.
3. Open the completed workflow run and download the torvis-debug-apk artifact.
4. Extract the ZIP and install app-debug.apk on your Android phone.

## Included in this build
- Native Android chat interface with a holographic orb.
- Voice input and spoken responses (device speech services required).
- Groq and Gemini provider selection; API keys are entered locally and never committed.
- Launch selected installed apps and prepare SMS drafts for user review.

## Honest scope
This is an initial functional Android AI companion build, not the complete always-on cross-device system. It does not provide PSTN phone calls, unattended Chromebook control, or background operation while the Chromebook is asleep/off. A secure relay/backend and a separately installed Chromebook agent are still required for live phone-to-Chromebook sessions.

Never commit API keys, passwords, or private tokens.
