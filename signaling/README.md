# T.O.R.V.I.S Signaling Service

This is the signaling relay for native Android WebRTC calling. It does not carry voice media; WebRTC sends audio peer-to-peer whenever the network permits.

## Architecture
- Android T.O.R.V.I.S instances connect to a short-lived room over secure WebSocket.
- The relay forwards offer, answer, and ICE messages between at most two connected peers.
- Pairing rooms expire after 10 minutes.
- No Supabase dependency.

## Deploy
1. Create a Cloudflare account and install Wrangler in a trusted development environment.
2. From this directory, run `npx wrangler login`.
3. Run `npx wrangler deploy`.
4. Configure the resulting HTTPS Worker URL in both Android app installations (the WebSocket URL uses `wss://`).

Cloudflare account credentials must never be committed to this repository.

## Current scope and security
- This is an early signaling relay, not a complete calling product.
- Pairing codes are short-lived and should be shared only with the intended device.
- Before public production use, add authenticated device enrollment, pairing confirmation on both devices, rate limiting, abuse monitoring, and a persistent device identity.
- Incoming calls while the app is terminated need a push notification integration; a WebSocket alone cannot wake an app that is not connected.
- WebRTC may need a TURN relay on restrictive networks. Direct peer-to-peer calling is not guaranteed on every network.
