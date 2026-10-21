import { home, type Room } from "../config/home";
import { isOn, useHome } from "../core/store";

// Top-down SVG plan tilted with CSS 3D to get the "maquette on a table" look.
// Each light is a radial glow; brightness drives its opacity. A real project
// can swap the vector drawing for a 3D render as <image> and keep the glows.
export function FloorPlan() {
  const { entities, call } = useHome();

  const toggleRoom = (room: Room) => {
    const ids = room.lights.map((l) => l.entity_id);
    const anyOn = ids.some((id) => isOn(entities[id]));
    call("light", anyOn ? "turn_off" : "turn_on", { entity_id: ids });
  };

  const lights = home.rooms.flatMap((r) => r.lights);
  const litCount = lights.filter((l) => isOn(entities[l.entity_id])).length;
  const darkness = 0.7 - (litCount / lights.length) * 0.45;

  return (
    <div className="plan-stage">
      <svg className="plan" viewBox="0 0 1000 700" role="img" aria-label="План дома">
        <defs>
          <radialGradient id="glow">
            <stop offset="0%" stopColor="#ffe3a3" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#ffc56b" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ffb347" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="poolGlow">
            <stop offset="0%" stopColor="#9ff3ff" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#22c3e6" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="water" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1fb6e0" />
            <stop offset="100%" stopColor="#0a6fa8" />
          </linearGradient>
          <pattern id="grass" width="12" height="12" patternUnits="userSpaceOnUse">
            <rect width="12" height="12" fill="#1f3d2a" />
            <circle cx="3" cy="4" r="1.2" fill="#2c5a3b" />
            <circle cx="9" cy="9" r="1.2" fill="#2c5a3b" />
          </pattern>
        </defs>

        {/* lot + garden */}
        <rect x="10" y="10" width="980" height="680" rx="8" fill="url(#grass)" />
        <rect x="40" y="40" width="920" height="420" fill="#e9edf5" />
        {/* driveway */}
        <rect x="160" y="470" width="660" height="210" fill="#4a5162" />
        <Car x={300} y={500} color="#f4f6fa" />
        <Car x={560} y={500} color="#14161c" />

        {/* pool deck + water */}
        <rect x="620" y="60" width="320" height="190" fill="#d7dbe4" />
        <rect x="650" y="80" width="260" height="120" rx="6" fill="url(#water)" />
        <rect x="660" y="215" width="70" height="22" rx="4" fill="#fff" opacity="0.9" />
        <rect x="745" y="215" width="70" height="22" rx="4" fill="#fff" opacity="0.9" />

        {/* kitchen island + dining */}
        <rect x="360" y="120" width="140" height="40" rx="4" fill="#fff" stroke="#c9ced8" />
        <circle cx="540" cy="150" r="32" fill="#f4efe6" stroke="#c9ced8" />
        {/* living furniture */}
        <rect x="380" y="300" width="160" height="40" rx="18" fill="#f2f2f2" stroke="#c9ced8" />
        <rect x="420" y="360" width="80" height="44" rx="22" fill="#d9cdb8" />
        <rect x="580" y="320" width="40" height="40" rx="10" fill="#fff" stroke="#c9ced8" />
        <rect x="630" y="320" width="40" height="40" rx="10" fill="#fff" stroke="#c9ced8" />
        {/* stairs */}
        {Array.from({ length: 9 }).map((_, i) => (
          <rect key={i} x={90} y={290 + i * 17} width={160} height={14} fill="#f8f9fc" stroke="#c9ced8" />
        ))}
        {/* service fixtures */}
        <rect x="80" y="80" width="60" height="60" rx="6" fill="#fff" stroke="#c9ced8" />
        <circle cx="110" cy="110" r="18" fill="none" stroke="#9aa3b5" strokeWidth="3" />
        <rect x="200" y="80" width="50" height="40" rx="10" fill="#fff" stroke="#c9ced8" />

        {/* walls */}
        <g stroke="#2b3245" strokeWidth="8" fill="none" strokeLinecap="square">
          <path d="M40 40H600M40 40V460H620M280 40V250M40 250H280M280 450V460M300 250h120M500 250h100M620 40v80M620 200v60M620 260v200" />
        </g>
        {/* palms around garden */}
        {[
          [30, 520],
          [30, 600],
          [130, 660],
          [880, 660],
          [960, 520],
          [960, 380],
          [960, 260],
        ].map(([x, y], i) => (
          <Palm key={i} x={x} y={y} />
        ))}

        {/* night overlay — fades as more lights are on */}
        <rect x="0" y="0" width="1000" height="700" fill="#050a24" opacity={darkness} style={{ transition: "opacity .6s" }} pointerEvents="none" />

        {/* light glows */}
        <g style={{ mixBlendMode: "screen" }} pointerEvents="none">
          {home.rooms.map((room) =>
            room.lights.map((l) => {
              const e = entities[l.entity_id];
              const on = isOn(e);
              const b = (e?.attributes.brightness ?? 255) / 255;
              return (
                <circle
                  key={l.entity_id}
                  cx={l.x}
                  cy={l.y}
                  r={room.id === "pool" ? 110 : 95}
                  fill={room.id === "pool" ? "url(#poolGlow)" : "url(#glow)"}
                  opacity={on ? 0.35 + 0.65 * b : 0}
                  style={{ transition: "opacity .5s" }}
                />
              );
            }),
          )}
        </g>

        {/* tap targets */}
        {home.rooms.map((room) => {
          const on = room.lights.filter((l) => isOn(entities[l.entity_id])).length;
          const { x, y, w, h } = room.area;
          return (
            <g key={room.id} className="room-hit" onClick={() => toggleRoom(room)}>
              <rect x={x} y={y} width={w} height={h} fill="transparent" />
              <g transform={`translate(${x + w / 2} ${y + h / 2})`} className="room-label">
                <rect x={-58} y={-16} width={116} height={32} rx={16} />
                <circle cx={-40} cy={0} r={6} fill={on ? "#ffd36b" : "#5d6684"} />
                <text x={6} y={5} textAnchor="middle">
                  {room.name}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function Car({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="90" height="160" rx="30" fill={color} stroke="#0008" />
      <rect x="12" y="35" width="66" height="30" rx="8" fill="#22324a" />
      <rect x="12" y="105" width="66" height="22" rx="8" fill="#22324a" />
    </g>
  );
}

function Palm({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="#2f7a46" opacity="0.95">
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} rx="22" ry="7" transform={`rotate(${a}) translate(16 0)`} />
      ))}
      <circle r="5" fill="#6b4a2b" />
    </g>
  );
}
