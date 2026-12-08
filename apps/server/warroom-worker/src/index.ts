export interface Env {
  WAR_ROOM: DurableObjectNamespace;
}

/**
 * Isolated per-squad Durable Object relaying Yjs CRDT updates,
 * live cursor presence, and corkboard string mutations for 2-4 players.
 */
export class WarRoomDurableObject {
  private readonly ctx: DurableObjectState;

  constructor(ctx: DurableObjectState) {
    this.ctx = ctx;
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket upgrade for War Room sync', { status: 426 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    const sockets = this.ctx.getWebSockets();
    for (const peer of sockets) {
      if (peer !== ws && peer.readyState === WebSocket.OPEN) {
        peer.send(message);
      }
    }
  }

  async webSocketClose(ws: WebSocket, code: number, reason: string): Promise<void> {
    ws.close(code, reason);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const squadMatch = url.pathname.match(/^\/warroom\/([a-zA-Z0-9_-]{3,48})$/);
    if (!squadMatch) {
      return new Response('Project CID War Room CRDT Relay Online', { status: 200 });
    }

    const squadId = squadMatch[1];
    const id = env.WAR_ROOM.idFromName(squadId);
    return env.WAR_ROOM.get(id).fetch(request);
  },
};
