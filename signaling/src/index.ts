export interface Env { ROOMS: DurableObjectNamespace<Room> }

const headers = { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "content-type" };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers });
    if (url.pathname === "/health") return Response.json({ ok: true, service: "torvis-signaling" });
    if (url.pathname === "/v1/rooms" && request.method === "POST") {
      const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), n => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32]).join("");
      const id = env.ROOMS.idFromName(code);
      const room = env.ROOMS.get(id);
      const response = await room.fetch("https://room/create", { method: "POST" });
      if (!response.ok) return new Response("Could not create room", { status: 503, headers });
      return Response.json({ code, expiresInSeconds: 600 }, { headers });
    }
    const match = url.pathname.match(/^\/v1\/rooms\/([A-HJ-NP-Z2-9]{6})\/ws$/);
    if (match && request.headers.get("Upgrade") === "websocket") {
      const id = env.ROOMS.idFromName(match[1]);
      return env.ROOMS.get(id).fetch(request);
    }
    return new Response("Not found", { status: 404, headers });
  }
};

export class Room {
  private state: DurableObjectState;
  private sockets = new Set<WebSocket>();
  constructor(state: DurableObjectState) { this.state = state; }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/create") {
      await this.state.storage.put("createdAt", Date.now());
      return new Response("created");
    }
    if (request.headers.get("Upgrade") !== "websocket") return new Response("WebSocket required", { status: 426 });
    const createdAt = await this.state.storage.get<number>("createdAt");
    if (!createdAt || Date.now() - createdAt > 10 * 60 * 1000) return new Response("Pairing code expired", { status: 410 });
    if (this.sockets.size >= 2) return new Response("Room is full", { status: 409 });
    const pair = new WebSocketPair();
    const client = pair[0], server = pair[1];
    server.accept();
    this.sockets.add(server);
    server.addEventListener("message", event => {
      const data = typeof event.data === "string" ? event.data : "";
      if (data.length > 64000) { server.close(1009, "Message too large"); return; }
      for (const peer of this.sockets) if (peer !== server && peer.readyState === WebSocket.OPEN) peer.send(data);
    });
    const remove = () => { this.sockets.delete(server); };
    server.addEventListener("close", remove);
    server.addEventListener("error", remove);
    return new Response(null, { status: 101, webSocket: client });
  }
}
