import { useState } from "react";
import { home } from "../config/home";
import { isOn, useEntity, useHome, type Settings } from "../core/store";
import { Icon } from "./Icon";
import { LightRow, Switch } from "./Panels";

export type Tab = "overview" | "cameras" | "rooms";

const tabs: { id: Tab; label: string; icon: string }[] = [
  { id: "overview", label: "Обзор", icon: "home" },
  { id: "cameras", label: "Камеры", icon: "camera" },
  { id: "rooms", label: "Комнаты", icon: "grid" },
];

export function Header({ tab, onTab, onSettings }: { tab: Tab; onTab(t: Tab): void; onSettings(): void }) {
  const weather = useEntity(home.weather);
  const { provider, status } = useHome();
  return (
    <header className="header">
      <nav className="tabs">
        {tabs.map((t) => (
          <button key={t.id} className={tab === t.id ? "active" : ""} onClick={() => onTab(t.id)}>
            <Icon name={t.icon} size={16} />
            {t.label}
          </button>
        ))}
      </nav>
      <div className="header-right">
        <span className={`conn ${status}`} title={status}>
          {provider.kind === "demo" ? "Демо" : "Home Assistant"}
        </span>
        {weather && (
          <span className="weather">
            <Icon name="cloud" size={16} />
            {weather.attributes.temperature} °C
          </span>
        )}
        <button className="icon-btn" onClick={onSettings} aria-label="Настройки">
          <Icon name="settings" size={16} />
        </button>
      </div>
    </header>
  );
}

export function CamerasView() {
  const { entities, provider } = useHome();
  return (
    <div className="cameras">
      {home.cameras.map((c) => {
        const e = entities[c.entity_id];
        const url = e && provider.cameraUrl?.(e);
        return (
          <figure key={c.entity_id} className="camera">
            {url ? <img src={url} alt={c.name} /> : <div className="camera-placeholder">{e ? "Демо-поток" : "Камера недоступна"}</div>}
            <figcaption>
              <span className="rec" /> {c.name}
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}

export function RoomsView() {
  const { entities, call } = useHome();
  return (
    <div className="rooms-grid">
      {home.rooms.map((room) => {
        const ids = room.lights.map((l) => l.entity_id);
        const on = ids.filter((id) => isOn(entities[id])).length;
        return (
          <section key={room.id} className={`room-panel ${on ? "lit" : ""}`}>
            <div className="room-row">
              <span className="badge round" style={{ background: room.color }}>
                <Icon name={room.icon} size={18} />
              </span>
              <div className="grow">
                <b>{room.name}</b>
                <small>
                  {on} из {ids.length} вкл.
                </small>
              </div>
              <Switch on={on > 0} onChange={(v) => call("light", v ? "turn_on" : "turn_off", { entity_id: ids })} />
            </div>
            {room.lights.map((l) => (
              <LightRow key={l.entity_id} id={l.entity_id} name={l.name} />
            ))}
          </section>
        );
      })}
    </div>
  );
}

export function SettingsDialog({ onClose }: { onClose(): void }) {
  const { settings, saveSettings, status, statusMessage } = useHome();
  const [draft, setDraft] = useState<Settings>(settings);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form
        className="modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          saveSettings(draft);
        }}
      >
        <div className="room-row">
          <h3 className="grow">Подключение</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Закрыть">
            <Icon name="x" size={16} />
          </button>
        </div>
        <label className="radio">
          <input type="radio" checked={draft.mode === "demo"} onChange={() => setDraft({ ...draft, mode: "demo" })} />
          Демо-режим (без оборудования)
        </label>
        <label className="radio">
          <input
            type="radio"
            checked={draft.mode === "homeassistant"}
            onChange={() => setDraft({ ...draft, mode: "homeassistant" })}
          />
          Home Assistant
        </label>
        <label>
          Адрес сервера
          <input
            placeholder="http://homeassistant.local:8123"
            value={draft.url}
            disabled={draft.mode === "demo"}
            onChange={(e) => setDraft({ ...draft, url: e.target.value })}
          />
        </label>
        <label>
          Long-lived access token
          <input
            type="password"
            placeholder="Профиль → Безопасность → Долгосрочные токены"
            value={draft.token}
            disabled={draft.mode === "demo"}
            onChange={(e) => setDraft({ ...draft, token: e.target.value })}
          />
        </label>
        <p className="muted">
          Статус: {status}
          {statusMessage ? ` — ${statusMessage}` : ""}
        </p>
        <button className="primary" type="submit">
          Подключить
        </button>
      </form>
    </div>
  );
}
