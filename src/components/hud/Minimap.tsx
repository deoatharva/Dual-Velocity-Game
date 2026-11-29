import { useMemo } from "react";
import { miniPath, checkpoints } from "../../game/track";
import { PLAYER_COLORS } from "../../game/config";
import type { RaceRuntime } from "../../game/engine";

const SIZE = 112;

export function Minimap({ race, self }: { race: RaceRuntime; self: 0 | 1 }) {
  const { d, project } = useMemo(() => miniPath(SIZE), []);
  const cps = useMemo(() => checkpoints.map((c) => project(c.pos)), [project]);

  return (
    <svg width={SIZE} height={SIZE} className="drop-shadow-[0_0_10px_rgba(0,0,0,0.7)]">
      <rect
        x="0"
        y="0"
        width={SIZE}
        height={SIZE}
        rx="10"
        fill="rgba(6,10,20,0.62)"
        stroke="rgba(120,200,255,0.25)"
      />
      <path d={d} fill="none" stroke="rgba(150,220,255,0.35)" strokeWidth="5" />
      <path d={d} fill="none" stroke="rgba(180,240,255,0.9)" strokeWidth="1.2" />
      {cps.map((c, i) => (
        <circle key={i} cx={c.x} cy={c.y} r="1.4" fill="rgba(255,255,255,0.45)" />
      ))}
      {race.cars.map((car, i) => {
        const p = project(car.pos);
        return (
          <g key={i}>
            <circle
              cx={p.x}
              cy={p.y}
              r={i === self ? 4.2 : 3.2}
              fill={PLAYER_COLORS[i]}
              stroke={i === self ? "#fff" : "rgba(255,255,255,0.4)"}
              strokeWidth={i === self ? 1.4 : 0.8}
            />
            <line
              x1={p.x}
              y1={p.y}
              x2={p.x + Math.sin(car.heading) * 7}
              y2={p.y + Math.cos(car.heading) * 7}
              stroke={PLAYER_COLORS[i]}
              strokeWidth="1.6"
            />
          </g>
        );
      })}
    </svg>
  );
}
