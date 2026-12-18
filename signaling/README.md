# T.O.R.V.I.S Signaling Service

Cloudflare Workers + Durable Objects signaling backend for T.O.R.V.I.S device pairing and WebRTC negotiation. It relays signaling JSON only; it does not carry or record voice audio.

## Current API

- `GET /health` — health check.
- `POST /v1/rooms` — creates a 10-minute pairing room and returns a six-character code plus a one-time host token.
- `GET /v1/rooms/:code/ws?role=host&token=...` — authenticated host WebSocket.
- `GET /v1/rooms/:code/ws?role=guest` — second-device WebSocket after the host has connected.

WebSocket messages must be JSON with a supported `type`: `offer`, `answer`, `ice-candidate`, `hangup`, or `ping`. The relay adds a `from` role before forwarding. Payloads are limited to 64 KB. Pairing rooms accept at most one host and one guest and expire after 10 minutes.

## Security behavior

- Host authorization uses a cryptographically random, one-time room secret; only its SHA-256 hash is stored.
- Pairing-room identifiers are short-lived and a guest cannot connect before the authenticated host.
- Room creation is rate-limited to five attempts per source IP per ten-minute window.
- WebSocket connections use Durable Object Hibernation; per-connection role metadata is stored in WebSocket attachments.
- Configure `ALLOWED_ORIGINS` as a comma-separated list of exact web origins before production. If unset, the Worker reflects the request origin for development; this is not a production allowlist.
- Never log or commit the returned host token. Treat pairing codes as temporary secrets and confirm the second device in the app before accepting any device-control permission.

This is a signaling foundation, not a complete production calling feature. The Android and Chromebook clients still need to implement the pairing protocol and WebRTC offer/answer/ICE exchange. Add TURN credentials for networks where direct peer-to-peer connectivity fails. Push notifications are required to alert a phone when the app is not connected.

## Deploy

1. Create a Cloudflare account.
2. From this directory in a trusted development environment, run `npx wrangler login`.
3. Set the production origin allowlist, for example: `npx wrangler secret put ALLOWED_ORIGINS` is not suitable for a plain non-secret variable; configure it as a Worker variable in the Cloudflare dashboard or Wrangler vars.
4. Run `npx wrangler deploy`.
5. Configure the deployed HTTPS Worker URL in both app clients; WebSocket connections use `wss://`.

Cloudflare account credentials and app secrets must never be committed to this repository.
