import { DurableObject } from "cloudflare:workers";

/*
 * Relay do Soninho: junta dois telemóveis que não conseguem falar diretamente.
 * Só reencaminha bytes já cifrados entre os telemóveis; não os consegue ler, não guarda nem regista nada.
 */
const text = (s, status = 200) => new Response(s, { status, headers: { "cache-control": "no-store" } });

async function sameKey(a, b) {
  const h = (s) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  const [x, y] = await Promise.all([h(a), h(b)]);
  return crypto.subtle.timingSafeEqual(x, y);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/") return text("Relay do Soninho a funcionar.");
    // Sem uma chave a sério, não abre a ninguém.
    if (!env.ACCESS_KEY || env.ACCESS_KEY.length < 12) return text("Falta definir ACCESS_KEY com 12 ou mais caracteres.", 503);
    const given = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
    if (!(await sameKey(given, env.ACCESS_KEY))) return text("Chave errada.", 401);
    if (url.pathname === "/check") return text("ok");
    const room = url.pathname.match(/^\/room\/([0-9a-f]{32})$/)?.[1];
    if (!room) return text("Não existe.", 404);
    if (request.headers.get("upgrade") !== "websocket") return text("Só WebSocket.", 426);
    return env.ROOM.get(env.ROOM.idFromName(room)).fetch(request);
  },
};

const MAX_CALLS = 6;

/** Um quarto. O telemóvel do bebé espera em «wait»; cada pai que chega abre uma chamada, com um WebSocket de cada lado. */
export class Room extends DurableObject {
  async fetch(request) {
    const q = new URL(request.url).searchParams;
    const [client, server] = Object.values(new WebSocketPair());
    const refuse = (code, why) => { server.accept(); server.close(code, why); return new Response(null, { status: 101, webSocket: client }); };
    switch (q.get("as")) {
      case "wait":
        // Só um telemóvel espera: o mais recente substitui uma ligação que tenha ficado morta.
        for (const w of this.ctx.getWebSockets("wait")) this.end(w, 4000, "substituída");
        this.ctx.acceptWebSocket(server, ["wait"]);
        break;
      case "call": {
        const waiting = this.ctx.getWebSockets("wait");
        if (!waiting.length) return refuse(4404, "sem bebé");
        if (this.ctx.getWebSockets("parent").length >= MAX_CALLS) return refuse(4429, "cheio");
        const n = crypto.randomUUID();
        this.ctx.acceptWebSocket(server, ["parent", "p:" + n]);
        server.serializeAttachment({ peer: "b:" + n });
        for (const w of waiting) try { w.send(n); } catch {}
        break;
      }
      case "answer": {
        const n = q.get("n") || "";
        if (!this.ctx.getWebSockets("p:" + n).length || this.ctx.getWebSockets("b:" + n).length) return refuse(4404, "já não está");
        this.ctx.acceptWebSocket(server, ["b:" + n]);
        server.serializeAttachment({ peer: "p:" + n });
        break;
      }
      default: return text("Pedido inválido.", 400);
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  end(ws, code, why) { try { ws.close(code, why); } catch {} }
  peers(ws) { const p = ws.deserializeAttachment()?.peer; return p ? this.ctx.getWebSockets(p) : []; }

  webSocketMessage(ws, message) { for (const o of this.peers(ws)) try { o.send(message); } catch { this.end(ws, 4001, "o outro lado saiu"); } }
  webSocketClose(ws) { for (const o of this.peers(ws)) this.end(o, 4001, "o outro lado saiu"); this.end(ws, 1000, ""); }
  webSocketError(ws) { this.webSocketClose(ws); }
}
