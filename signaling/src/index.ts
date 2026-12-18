import { DurableObject } from "cloudflare:workers";

export interface Env {
  ROOMS: DurableObjectNamespace<Room>;
  ALLOWED_ORIGINS?: string;
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ROOM_TTL_MS = 10 * 60 * 1000;
const MAX_MESSAGE_BYTES = 64_000;
const ALLOWED_SIGNAL_TYPES = new Set(["offer", "answer", "ice-candidate", "hangup", "ping"]);

function json(data: unknown, status = 200, origin = "*"): Response {
  return Response.json(data, {
    status,
    headers: {
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET,POST,OPTIONS",
      "access-control-allow-headers": "content-type,authorization",
      "cache-control": "no-store",
      "vary": "Origin",
    },
  });
}

function allowedOrigin(request: Request, env: Env): string | null {
  const origin = request.headers.get("Origin");
  const configured = (env.ALLOWED_ORIGINS ?? "").split(",").map((v) => v.trim()).filter(Boolean);
  if (!origin) return "*";
  if (configured.length === 0) return origin;
  return configured.includes(origin) ? origin : null;
}

function randomToken(bytes = 32): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
}

function randomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
}

async function digest(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = allowedOrigin(request, env);
    if (!origin) return json({ error: "Origin not allowed" }, 403, "null");
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: {
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET,POST,OPTIONS",
      "access-control-allow-headers": "content-type,authorization",
      "access-control-max-age": "86400",
      "vary": "Origin",
    } });

    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "torvis-signaling" }, 200, origin);
    }

    if (url.pathname === "/v1/rooms" && request.method === "POST") {
      const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
      const limiterId = env.ROOMS.idFromName("rate:" + await digest(ip));
      const rate = await env.ROOMS.get(limiterId).fetch("https://room/rate/check", { method: "POST" });
      if (!rate.ok) return json({ error: "Too many pairing requests. Try again later." }, 429, origin);

      const code = randomCode();
      const hostToken = randomToken();
      const id = env.ROOMS.idFromName("room:" + code);
      const room = env.ROOMS.get(id);
      const response = await room.fetch("https://room/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ hostTokenHash: await digest(hostToken) }),
      });
      if (!response.ok) return json({ error: "Could not create pairing room" }, 503, origin);
      return json({ code, hostToken, expiresInSeconds: ROOM_TTL_MS / 1000 }, 201, origin);
    }

    const match = url.pathname.match(/^\/v1\/rooms\/([A-HJ-NP-Z2-9]{6})\/ws$/);
    if (match && request.headers.get("Upgrade") === "websocket") {
      const wsOrigin = allowedOrigin(request, env);
      if (!wsOrigin) return new Response("Origin not allowed", { status: 403 });
      const id = env.ROOMS.idFromName("room:" + match[1]);
      return env.ROOMS.get(id).fetch(request);
    }

    return json({ error: "Not found" }, 404, origin);
  },
};

type PeerRole = "host" | "guest";
type PeerAttachment = { role: PeerRole; connectedAt: number };

export class Room extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/rate/check") {
      const now = Date.now();
      const record = await this.ctx.storage.get<{ startedAt: number; count: number }>("rate");
      const current = !record || now - record.startedAt >= ROOM_TTL_MS
        ? { startedAt: now, count: 0 }
        : record;
      if (current.count >= 5) return new Response("rate limited", { status: 429 });
      await this.ctx.storage.put("rate", { startedAt: current.startedAt, count: current.count + 1 });
      return new Response("ok");
    }

    if (url.pathname === "/create" && request.method === "POST") {
      const body = await request.json() as { hostTokenHash?: string };
      if (!body.hostTokenHash || !/^[a-f0-9]{64}$/.test(body.hostTokenHash)) {
        return new Response("Invalid room credentials", { status: 400 });
      }
      await this.ctx.storage.put("room", {
        createdAt: Date.now(),
        hostTokenHash: body.hostTokenHash,
        hostConnected: false,
        guestConnected: false,
      });
      await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS);
      return new Response("created");
    }

    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("WebSocket required", { status: 426 });
    }

    const room = await this.ctx.storage.get<{
      createdAt: number;
      hostTokenHash: string;
      hostConnected: boolean;
      guestConnected: boolean;
    }>("room");
    if (!room || Date.now() - room.createdAt > ROOM_TTL_MS) {
      return new Response("Pairing code expired", { status: 410 });
    }

    const role = url.searchParams.get("role");
    if (role !== "host" && role !== "guest") return new Response("Invalid peer role", { status: 400 });
    if (role === "host") {
      const suppliedHash = await digest(url.searchParams.get("token") ?? "");
      if (suppliedHash !== room.hostTokenHash || room.hostConnected) {
        return new Response("Host authentication failed", { status: 401 });
      }
      room.hostConnected = true;
    } else {
      if (!room.hostConnected || room.guestConnected) {
        return new Response("Host must connect first or room is full", { status: 409 });
      }
      room.guestConnected = true;
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ role, connectedAt: Date.now() } satisfies PeerAttachment);
    await this.ctx.storage.put("room", room);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    const attachment = ws.deserializeAttachment() as PeerAttachment | null;
    if (!attachment || !["host", "guest"].includes(attachment.role)) {
      ws.close(1008, "Invalid session");
      return;
    }

    const text = typeof message === "string"
      ? message
      : new TextDecoder().decode(message);
    if (new TextEncoder().encode(text).byteLength > MAX_MESSAGE_BYTES) {
      ws.close(1009, "Message too large");
      return;
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(text) as Record<string, unknown>;
    } catch {
      ws.close(1003, "JSON messages required");
      return;
    }
    if (!payload || typeof payload !== "object" || typeof payload.type !== "string" || !ALLOWED_SIGNAL_TYPES.has(payload.type)) {
      ws.close(1008, "Unsupported signaling message");
      return;
    }

    const forwarded = JSON.stringify({ ...payload, from: attachment.role });
    for (const peer of this.ctx.getWebSockets()) {
      if (peer !== ws && peer.readyState === WebSocket.OPEN) peer.send(forwarded);
    }
  }

  async webSocketClose(ws: WebSocket, code: number, reason: string): Promise<void> {
    const attachment = ws.deserializeAttachment() as PeerAttachment | null;
    const room = await this.ctx.storage.get<{
      createdAt: number;
      hostTokenHash: string;
      hostConnected: boolean;
      guestConnected: boolean;
    }>("room");
    if (room && attachment) {
      if (attachment.role === "host") room.hostConnected = false;
      if (attachment.role === "guest") room.guestConnected = false;
      await this.ctx.storage.put("room", room);
    }
    if (code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code)) ws.close(code, reason);
    else ws.close();
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    ws.close(1011, "WebSocket error");
  }

  async alarm(): Promise<void> {
    for (const ws of this.ctx.getWebSockets()) ws.close(1000, "Pairing expired");
    await this.ctx.storage.deleteAll();
  }
}
