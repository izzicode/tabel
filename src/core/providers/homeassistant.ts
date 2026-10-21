import {
  callService,
  createConnection,
  createLongLivedTokenAuth,
  subscribeEntities,
  ERR_CANNOT_CONNECT,
  ERR_INVALID_AUTH,
  type Connection,
  type HassEntities,
} from "home-assistant-js-websocket";
import type { ConnectionStatus, Entities, EntityState, Provider } from "../types";

// Real backend: Home Assistant WebSocket API authenticated with a long-lived
// access token (HA profile → Security → Long-lived access tokens).
export class HomeAssistantProvider implements Provider {
  readonly kind = "homeassistant" as const;
  private conn?: Connection;
  private unsub?: () => void;

  constructor(private url: string, private token: string) {
    this.url = url.replace(/\/+$/, "");
  }

  async connect(onEntities: (e: Entities) => void, onStatus: (s: ConnectionStatus, msg?: string) => void) {
    onStatus("connecting");
    try {
      const auth = createLongLivedTokenAuth(this.url, this.token);
      this.conn = await createConnection({ auth });
      this.conn.addEventListener("ready", () => onStatus("connected"));
      this.conn.addEventListener("disconnected", () => onStatus("disconnected"));
      this.unsub = subscribeEntities(this.conn, (ents: HassEntities) => onEntities(ents as unknown as Entities));
      onStatus("connected");
    } catch (err) {
      const msg =
        err === ERR_INVALID_AUTH ? "Неверный токен" : err === ERR_CANNOT_CONNECT ? "Сервер недоступен" : String(err);
      onStatus("error", msg);
      throw err;
    }
  }

  async callService(domain: string, service: string, data?: Record<string, any>) {
    if (!this.conn) throw new Error("Not connected");
    await callService(this.conn, domain, service, data);
  }

  disconnect() {
    this.unsub?.();
    this.conn?.close();
  }

  cameraUrl(entity: EntityState) {
    const token = entity.attributes.access_token;
    return token ? `${this.url}/api/camera_proxy_stream/${entity.entity_id}?token=${token}` : undefined;
  }
}
