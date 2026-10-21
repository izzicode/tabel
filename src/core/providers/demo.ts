import { home } from "../../config/home";
import type { ConnectionStatus, Entities, EntityState, Provider } from "../types";

// In-memory backend that speaks the same service vocabulary as Home Assistant,
// so the whole UI can be developed and demoed without any hardware.
export class DemoProvider implements Provider {
  readonly kind = "demo" as const;
  private entities: Entities = {};
  private emit: (e: Entities) => void = () => {};
  private timer?: number;

  async connect(onEntities: (e: Entities) => void, onStatus: (s: ConnectionStatus) => void) {
    this.emit = onEntities;
    this.entities = initialEntities();
    onStatus("connected");
    this.publish();
    // Slowly drifting sensor values make the dashboard feel alive.
    this.timer = window.setInterval(() => {
      const w = this.entities[home.weather];
      const t = Math.round((w.attributes.temperature + (Math.random() - 0.5) * 0.2) * 10) / 10;
      this.set(home.weather, { attributes: { ...w.attributes, temperature: t } });
      this.publish();
    }, 15000);
  }

  disconnect() {
    window.clearInterval(this.timer);
  }

  async callService(domain: string, service: string, data: Record<string, any> = {}) {
    const ids: string[] = data.entity_id ? [data.entity_id].flat() : [];
    for (const id of ids) this.apply(domain, service, id, data);
    this.publish();
  }

  private apply(domain: string, service: string, id: string, data: Record<string, any>): void {
    const cur = this.entities[id];
    if (!cur) return;
    switch (`${domain}.${service}`) {
      case "light.turn_on": {
        const pct = data.brightness_pct != null ? Math.round(data.brightness_pct * 2.55) : undefined;
        return this.set(id, {
          state: "on",
          attributes: { ...cur.attributes, brightness: data.brightness ?? pct ?? cur.attributes.brightness ?? 255 },
        });
      }
      case "light.turn_off":
        return this.set(id, { state: "off" });
      case "light.toggle":
        return this.apply("light", cur.state === "on" ? "turn_off" : "turn_on", id, data);
      case "scene.turn_on": {
        const scene = home.scenes.find((s) => s.entity_id === id);
        for (const [lid, s] of Object.entries(scene?.demo ?? {})) {
          this.apply("light", s.state === "on" ? "turn_on" : "turn_off", lid, { brightness: s.brightness });
        }
        return this.set(id, { state: new Date().toISOString() });
      }
      case "cover.open_cover":
        return this.set(id, { state: "open", attributes: { ...cur.attributes, current_position: 100 } });
      case "cover.close_cover":
        return this.set(id, { state: "closed", attributes: { ...cur.attributes, current_position: 0 } });
      case "cover.set_cover_position": {
        const p = Number(data.position);
        return this.set(id, { state: p > 0 ? "open" : "closed", attributes: { ...cur.attributes, current_position: p } });
      }
      case "climate.set_temperature":
        return this.set(id, { attributes: { ...cur.attributes, temperature: data.temperature } });
      case "climate.set_hvac_mode":
        return this.set(id, { state: data.hvac_mode });
      case "alarm_control_panel.alarm_arm_away":
        return this.set(id, { state: "armed_away" });
      case "alarm_control_panel.alarm_arm_home":
        return this.set(id, { state: "armed_home" });
      case "alarm_control_panel.alarm_disarm":
        return this.set(id, { state: "disarmed" });
    }
  }

  private set(id: string, patch: Partial<EntityState>) {
    this.entities[id] = { ...this.entities[id], ...patch, last_changed: new Date().toISOString() };
  }

  private publish() {
    this.emit({ ...this.entities });
  }
}

function initialEntities(): Entities {
  const e: Entities = {};
  const add = (entity_id: string, state: string, attributes: Record<string, any> = {}) => {
    e[entity_id] = { entity_id, state, attributes, last_changed: new Date().toISOString() };
  };
  const onAtStart = new Set(["light.living_main", "light.kitchen_island", "light.kitchen_dining", "light.pool_1", "light.garden_palms", "light.garden_path"]);
  for (const room of home.rooms) {
    for (const l of room.lights) {
      add(l.entity_id, onAtStart.has(l.entity_id) ? "on" : "off", { friendly_name: l.name, brightness: 255 });
    }
  }
  for (const s of home.scenes) add(s.entity_id, "unknown", { friendly_name: s.name });
  add(home.weather, "partlycloudy", { temperature: 24.6, humidity: 58, friendly_name: "Погода" });
  add(home.climate, "cool", {
    friendly_name: "Кондиционер",
    temperature: 23,
    current_temperature: 24.1,
    min_temp: 16,
    max_temp: 30,
    hvac_modes: ["off", "cool", "heat", "auto"],
  });
  add(home.alarm, "armed_home", { friendly_name: "Сигнализация" });
  for (const c of home.covers) add(c, "closed", { friendly_name: c, current_position: 0 });
  for (const c of home.cameras) add(c.entity_id, "idle", { friendly_name: c.name });
  return e;
}
