import { useEffect, useState } from "react";
import { home, type Room } from "../config/home";
import { isOn, isUnavailable, useEntity, useHome } from "../core/store";
import { Icon } from "./Icon";

const roomLights = (room: Room) => room.lights.map((l) => l.entity_id);

function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function LeftPanel() {
  const { entities, status, call } = useHome();
  const now = useClock();
  const [lastScene, setLastScene] = useState<string>();
  const unavailable = Object.values(entities).filter((e) => e.state === "unavailable").length;
  const ok = status === "connected" && unavailable === 0;
  const greeting = now.getHours() < 12 ? "Доброе утро" : now.getHours() < 18 ? "Добрый день" : "Добрый вечер";

  return (
    <aside className="col left">
      <div className="clock">
        <Icon name="clock" size={16} />
        {now.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}
        <span className="muted">{now.toLocaleDateString("ru-RU", { weekday: "short", day: "numeric", month: "short" })}</span>
      </div>

      <div className="tile">
        <span className="badge" style={{ background: "#2a3a8f" }}>
          <Icon name="sliders" size={18} />
        </span>
        <div>
          <b>
            {greeting}, {home.owner}
          </b>
          <small>Всё под контролем</small>
        </div>
      </div>

      <div className="tile accent">
        <span className="badge" style={{ background: "#ffffff22" }}>
          <Icon name="home" size={18} />
        </span>
        <div>
          <b>Дом</b>
          <small>Все системы</small>
        </div>
      </div>

      <div className="tile">
        <span className="badge" style={{ background: ok ? "#1f9d6b" : "#c2452d" }}>
          <Icon name={ok ? "check" : "x"} size={18} />
        </span>
        <div>
          <b>Общий статус</b>
          <small>{ok ? "Всё в порядке" : status !== "connected" ? "Нет связи" : `Недоступно: ${unavailable}`}</small>
        </div>
      </div>

      <h4>Сцены освещения</h4>
      {home.scenes.map((s) => {
        const active = lastScene === s.entity_id;
        return (
          <button
            key={s.entity_id}
            className={`tile scene ${active ? "active" : ""}`}
            style={active ? { background: s.color, color: "#141a33" } : undefined}
            onClick={() => {
              setLastScene(s.entity_id);
              call("scene", "turn_on", { entity_id: s.entity_id });
            }}
          >
            <span className="badge" style={{ background: active ? "#ffffff55" : s.color + "33", color: active ? "#141a33" : s.color }}>
              <Icon name={s.icon} size={18} />
            </span>
            <div>
              <b>{s.name}</b>
              <small>{active ? "Активна" : s.subtitle}</small>
            </div>
            <span className="play">
              <Icon name="play" size={12} />
            </span>
          </button>
        );
      })}
    </aside>
  );
}

export function LightsPanel() {
  const { entities, call } = useHome();
  const [open, setOpen] = useState<string>();

  return (
    <aside className="col right">
      <h4>Освещение по комнатам</h4>
      {home.rooms.map((room) => {
        const ids = roomLights(room);
        const on = ids.filter((id) => isOn(entities[id])).length;
        const expanded = open === room.id;
        return (
          <div key={room.id} className={`room-card ${on ? "lit" : ""}`}>
            <div className="room-row" onClick={() => setOpen(expanded ? undefined : room.id)}>
              <span className="badge round" style={{ background: room.color }}>
                <Icon name={room.icon} size={18} />
              </span>
              <div className="grow">
                <b>{room.name}</b>
                <small>{on ? `${on} из ${ids.length} вкл.` : `${ids.length} светильн.`}</small>
              </div>
              <Icon name="bulb" size={16} className={on ? "bulb on" : "bulb"} />
              <Switch
                on={on > 0}
                onChange={(v) => call("light", v ? "turn_on" : "turn_off", { entity_id: ids })}
              />
            </div>
            {expanded && (
              <div className="room-lights">
                {room.lights.map((l) => (
                  <LightRow key={l.entity_id} id={l.entity_id} name={l.name} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </aside>
  );
}

export function LightRow({ id, name }: { id: string; name: string }) {
  const { call } = useHome();
  const e = useEntity(id);
  const on = isOn(e);
  const pct = Math.round(((e?.attributes.brightness ?? 255) / 255) * 100);
  return (
    <div className={`light-row ${isUnavailable(e) ? "na" : ""}`}>
      <span className="grow">{name}</span>
      <input
        type="range"
        min={1}
        max={100}
        value={on ? pct : 0}
        disabled={isUnavailable(e)}
        onChange={(ev) => call("light", "turn_on", { entity_id: id, brightness_pct: Number(ev.target.value) })}
      />
      <Switch on={on} disabled={isUnavailable(e)} onChange={(v) => call("light", v ? "turn_on" : "turn_off", { entity_id: id })} />
    </div>
  );
}

export function Switch({ on, onChange, disabled }: { on: boolean; onChange(v: boolean): void; disabled?: boolean }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      disabled={disabled}
      className={`switch ${on ? "on" : ""}`}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!on);
      }}
    >
      <span />
    </button>
  );
}

export function BottomBar() {
  const { entities, call } = useHome();
  const climate = useEntity(home.climate);
  const alarm = useEntity(home.alarm);
  const covers = home.covers.map((id) => entities[id]).filter(Boolean);
  const openCount = covers.filter((c) => c.state !== "closed").length;
  const armed = alarm?.state.startsWith("armed");
  const target = climate?.attributes.temperature ?? 22;
  const setTemp = (d: number) => {
    const t = Math.min(climate?.attributes.max_temp ?? 30, Math.max(climate?.attributes.min_temp ?? 16, target + d));
    call("climate", "set_temperature", { entity_id: home.climate, temperature: t });
  };

  return (
    <footer className="bottom">
      <div className="tile wide">
        <span className="badge" style={{ background: "#3f7cff" }}>
          <Icon name="thermo" size={18} />
        </span>
        <div className="grow">
          <b>Температура</b>
          <small>
            {climate ? `${target} °C · ${climate.state === "off" ? "выкл." : "сейчас " + climate.attributes.current_temperature + " °C"}` : "недоступно"}
          </small>
        </div>
        <button className="icon-btn" onClick={() => setTemp(-0.5)} aria-label="Холоднее">
          <Icon name="minus" size={16} />
        </button>
        <button className="icon-btn" onClick={() => setTemp(0.5)} aria-label="Теплее">
          <Icon name="plus" size={16} />
        </button>
      </div>

      <div className="tile wide">
        <span className="badge" style={{ background: "#5a64ff" }}>
          <Icon name="curtains" size={18} />
        </span>
        <div className="grow">
          <b>Шторы</b>
          <small>{openCount === 0 ? "Все закрыты" : openCount === covers.length ? "Все открыты" : `Открыто: ${openCount}`}</small>
        </div>
        <button className="icon-btn" onClick={() => call("cover", "open_cover", { entity_id: home.covers })} aria-label="Открыть">
          <Icon name="up" size={16} />
        </button>
        <button className="icon-btn" onClick={() => call("cover", "close_cover", { entity_id: home.covers })} aria-label="Закрыть">
          <Icon name="down" size={16} />
        </button>
      </div>

      <div className="tile wide">
        <span className="badge" style={{ background: armed ? "#1f9d6b" : "#6b7390" }}>
          <Icon name="shield" size={18} />
        </span>
        <div className="grow">
          <b>Безопасность</b>
          <small>{!alarm ? "недоступно" : armed ? "Дом под охраной" : "Охрана снята"}</small>
        </div>
        <button
          className={`pill ${armed ? "on" : ""}`}
          onClick={() => call("alarm_control_panel", armed ? "alarm_disarm" : "alarm_arm_home", { entity_id: home.alarm })}
        >
          {armed ? "Включена" : "Выключена"}
        </button>
      </div>
    </footer>
  );
}
