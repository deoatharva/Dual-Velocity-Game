import { AnimatePresence, motion } from "framer-motion";
import { Minimap } from "./Minimap";
import { PLAYER_COLORS, RACE_LAPS, CHECKPOINT_COUNT } from "../../game/config";
import { formatTime } from "../../game/store";
import type { RaceRuntime } from "../../game/engine";

function Bar({ value, color, glow }: { value: number; color: string; glow?: boolean }) {
  return (
    <div className="h-2 w-40 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/15">
      <div
        className="h-full rounded-full transition-[width] duration-100"
        style={{
          width: `${Math.max(0, Math.min(1, value)) * 100}%`,
          background: color,
          boxShadow: glow ? `0 0 12px ${color}` : undefined,
        }}
      />
    </div>
  );
}

export function PlayerHUD({ race, player }: { race: RaceRuntime; player: 0 | 1 }) {
  const car = race.cars[player];
  const color = PLAYER_COLORS[player];
  const speed = Math.round(Math.abs(car.speed) * 3.2);
  const lapDisplay = Math.min(car.lap + 1, RACE_LAPS);
  const events = race.events.filter((e) => e.player === player && race.time - e.t < 2.2).slice(-2);

  return (
    <div className="pointer-events-none absolute inset-0 select-none font-mono">
      {/* top-left panel */}
      <div className="absolute left-4 top-4 rounded-xl border border-white/10 bg-black/45 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <span
            className="rounded-md px-2 py-0.5 text-sm font-bold tracking-widest text-black"
            style={{ background: color, boxShadow: `0 0 16px ${color}` }}
          >
            P{player + 1}
          </span>
          <span className="text-xs tracking-[0.25em] text-white/60">
            LAP <span className="text-base text-white">{lapDisplay}</span>/{RACE_LAPS}
          </span>
          <span className="text-xs tracking-[0.25em] text-white/60">
            POS <span className="text-base text-white">{car.rank}</span>/2
          </span>
        </div>
        <div className="mt-2 space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="w-12 text-[10px] tracking-widest text-white/45">SPD</span>
            <Bar value={Math.abs(car.speed) / car.spec.topSpeed} color={color} />
            <span className="w-16 text-right text-sm text-white/90">{speed} km/h</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-12 text-[10px] tracking-widest text-white/45">NOS</span>
            <Bar value={car.nitro} color="#7ef9ff" glow={car.boosting} />
            <span className="w-16 text-right text-xs text-white/60">
              {Math.round(car.nitro * 100)}%
            </span>
          </div>
        </div>
      </div>

      {/* timer */}
      <div className="absolute right-4 top-4 rounded-xl border border-white/10 bg-black/45 px-4 py-2 text-right backdrop-blur-md">
        <div className="text-[10px] tracking-[0.3em] text-white/45">TIME</div>
        <div className="text-xl tabular-nums text-white">
          {formatTime(car.finished ? car.finishTime : race.time)}
        </div>
        <div className="text-[10px] tracking-widest text-white/40">
          BEST {formatTime(car.bestLap)}
        </div>
      </div>

      {/* minimap */}
      <div className="absolute bottom-3 right-4">
        <Minimap race={race} self={player} />
      </div>

      {/* offroad / finished flags */}
      {car.offroad && !car.finished && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-sm font-bold tracking-[0.3em] text-amber-300">
          OFF TRACK
        </div>
      )}
      {car.finished && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
          <div className="text-3xl font-black tracking-[0.2em]" style={{ color }}>
            FINISHED
          </div>
          <div className="text-lg text-white/80">{formatTime(car.finishTime)}</div>
        </div>
      )}

      {/* event toasts */}
      <div className="absolute left-1/2 top-16 flex -translate-x-1/2 flex-col items-center gap-1">
        <AnimatePresence>
          {events.map((e) => (
            <motion.div
              key={e.id}
              initial={{ opacity: 0, y: -12, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="rounded-full border px-4 py-1 text-xs font-bold tracking-[0.25em] backdrop-blur"
              style={{ borderColor: color, color, background: "rgba(0,0,0,0.5)" }}
            >
              {e.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function DebugOverlay({ race, fps }: { race: RaceRuntime; fps: number }) {
  const [a, b] = race.cars;
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 rounded-lg border border-emerald-400/40 bg-black/80 p-3 font-mono text-[11px] leading-relaxed text-emerald-300">
      <div>FPS: {fps}</div>
      <div>PHASE: {race.phase}</div>
      {[a, b].map((c) => (
        <div key={c.index}>
          P{c.index + 1} spd {Math.abs(c.speed).toFixed(1)} | lap {c.lap} | cp {c.cpPassed}/
          {CHECKPOINT_COUNT} | next {c.nextCp} | pos {c.rank} | prog {c.progress.toFixed(3)}
        </div>
      ))}
    </div>
  );
}
