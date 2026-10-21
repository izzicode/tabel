// Entity model mirrors Home Assistant's state objects so the UI works the same
// against the demo backend and a real HA instance.
export interface EntityState {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
  last_changed?: string;
}

export type Entities = Record<string, EntityState>;

export type ConnectionStatus = "connecting" | "connected" | "disconnected" | "error";

export interface Provider {
  readonly kind: "demo" | "homeassistant";
  connect(onEntities: (entities: Entities) => void, onStatus: (s: ConnectionStatus, msg?: string) => void): Promise<void>;
  callService(domain: string, service: string, data?: Record<string, any>): Promise<void>;
  disconnect(): void;
  /** Absolute URL for a camera snapshot/stream, if the backend can serve one. */
  cameraUrl?(entity: EntityState): string | undefined;
}
