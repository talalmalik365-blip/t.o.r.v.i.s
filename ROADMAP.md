# T.O.R.V.I.S — Maximum Personal AI OS Roadmap

This document is the product scope for the Android phone app and Chromebook companion. It separates working prototype features from planned integrations. A feature is not considered complete until its real device/API integration is tested.

## Product promise

T.O.R.V.I.S is one personal assistant across the user's Android phone and Chromebook. The phone app and Chromebook companion pair with a QR code or short code, share an authenticated session, and can hand off tasks with clear permission and activity reporting.

## Existing prototype (implemented)

- Android holographic-orb interface.
- Text chat with user-configured Gemini or Groq API key.
- Android speech-to-text input and text-to-speech replies.
- Android installed-app picker/launcher.
- SMS compose handoff for user review (not silent sending).
- Chromebook browser console with local AI chat configuration.
- Chromebook browser voice input/output where supported.
- User-approved project-folder selection, filename scan, and inventory export.
- GitHub Actions debug-APK build and Netlify-site packaging workflows.
- Cloudflare Worker/Durable Object WebSocket signaling prototype source (not deployed or connected to either client).

## Maximum feature scope

### 1. Unified device identity and pairing
- QR and one-time pairing-code flows.
- Explicit approval on both devices; revoke a device at any time.
- Device list, last-seen status, connection quality, and session history.
- End-to-end authenticated signaling; short-lived pairing codes; rate limits.
- Re-pair and recovery flow if a device is lost.

### 2. Two-way live calling
- In-app WebRTC audio calls between Android and Chromebook.
- Phone-to-Chromebook and Chromebook-to-phone call initiation.
- Incoming-call screen, accept/decline, mute, speaker, and hang-up controls.
- Call notifications while the phone app is backgrounded, using push notifications.
- Missed-call card and follow-up status message inside the app.
- Network recovery, reconnect, and TURN relay support for restrictive networks.
- No recording by default; visible recording control and consent if recording is ever added.

### 3. Chromebook companion and remote actions
- A locally installed/approved companion bridge, not an ordinary webpage pretending it can control ChromeOS.
- Capability-based permission screen: view status, open approved apps/sites, media controls, file access, and other supported actions.
- Per-action confirmation for sensitive operations; pause/revoke remote access instantly.
- Live screen/status sharing only after explicit consent.
- Clear action preview, progress, result, and audit log.
- Safe mode that allows read-only status and blocks changes.

### 4. Mission Control and task execution
- Task inbox with priorities, due dates, and statuses.
- Multi-step missions with plan → approval → execution → verification.
- Pause, resume, cancel, retry, and ask-before-continuing controls.
- Scheduled reminders and recurring routines.
- Daily briefing and end-of-day summary.
- Task history with timestamps, outcomes, and files created.
- Background jobs only when the operating system and service actually support them.

### 5. Memory and personalization
- User-editable memory summary with clear view, correction, and delete controls.
- Separate preferences, project facts, and temporary task context.
- Per-conversation memory controls and private mode.
- Never store passwords, API keys, or sensitive content in assistant memory.
- Explain when an answer uses remembered context.

### 6. AI model router
- Gemini/Groq plus future provider adapters.
- Provider health checks, latency display, fallback rules, and user-set preferred model.
- Task-based model selection (fast chat, coding, long reasoning, summarization).
- Usage and cost estimates where providers expose reliable data.
- API keys stored securely; never embedded in public frontend code or committed to Git.

### 7. Personal information workflows
- Gmail connection with read-only summaries first, then user-approved actions.
- Message notifications and reply drafts; user reviews before sending.
- Calendar agenda, meeting preparation, and reminder suggestions.
- File understanding, search, summarization, conversion, and user-approved edits.
- Contacts lookup only after permission and with clear data boundaries.

### 8. Voice and accessibility
- Hinglish/English language selection and language-aware speech recognition.
- Adjustable voice, speech rate, and response length.
- Push-to-talk and hands-free modes with visible microphone state.
- Voice activity detection and interruption support during calls.
- Text alternative for every spoken result.

### 9. Reliability and privacy
- Connection-health panel, diagnostics export, and service status.
- Offline queue for tasks that can safely wait; no pretending offline actions succeeded.
- Encrypted transport, secure token storage, short-lived sessions, and revocation.
- Data export and account/device deletion.
- Permission and activity audit log.
- No hidden surveillance, silent message sending, or remote actions without authorization.

## Additional high-value ideas

1. **Universal clipboard handoff** — copy on phone, paste on Chromebook after approval.
2. **Continue on other device** — move a chat, document, or task between phone and Chromebook.
3. **Focus mode** — silence selected notifications and run a user-defined focus timer.
4. **Smart notification digest** — group low-priority notifications into a scheduled summary.
5. **Document workspace** — organize notes, PDFs, images, and generated files by project.
6. **Meeting brief** — prepare agenda, relevant files, and a post-meeting action list.
7. **Learning companion** — turn user-provided notes into quizzes, flashcards, and revision plans.
8. **Project health monitor** — watch approved repositories/builds and explain failed CI runs.
9. **Browser research mode** — collect sources, compare claims, and produce a cited brief.
10. **Routine builder** — create automations from plain-language steps, then preview and approve them.
11. **Travel/day planner** — combine calendar, weather, and user-approved location context.
12. **Emergency privacy lock** — instantly pause pairing, revoke active sessions, and hide sensitive previews.
13. **Family/shared-device profiles** — separate data and permissions for each signed-in person.
14. **Visual workspace** — optional screen understanding with a persistent “sharing is on” indicator.
15. **Personal knowledge vault** — searchable notes and files with source links and deletion controls.

## Delivery order

### Phase 1 — Foundation
- Stabilize Android and Chromebook clients.
- Secure device identity, pairing, and revocation.
- Add task inbox, reminders, activity history, and editable memory controls.
- Move provider credentials out of browser local storage into a safer design where possible.

### Phase 2 — Live connection
- Deploy and secure signaling service.
- Connect both clients to pairing and presence.
- Implement WebRTC calling, push notifications, TURN configuration, and missed-call handling.
- Test on real Android and Chromebook devices and different networks.

### Phase 3 — Controlled device companion
- Build the Chromebook companion bridge with explicit permissions.
- Add approved app/site launching and supported device actions.
- Add action previews, confirmations, progress, cancellation, and audit history.

### Phase 4 — Personal workflows
- Add Gmail, calendar, files, browser research, and repository integrations.
- Add multi-step missions, scheduled routines, and daily briefings.
- Add model routing, diagnostics, offline queue, and data export.

## Release gates

- Never label a planned feature as built.
- Never claim a call, notification, remote action, or integration works until tested end-to-end on the target devices.
- Never expose provider keys in source code, public frontend bundles, logs, or repository commits.
- Every remote action must have a clear permission boundary and a way to stop/revoke it.
