import { useMemo } from "react";
import { motion } from "framer-motion";
import { NeonButton } from "../components/ui-kit/NeonButton";
import { ShowroomCanvas } from "../components/game/ShowroomCanvas";
import { CARS, PLAYER_COLORS } from "../game/config";
import { formatTime, useGame } from "../game/store";

export function ResultsScreen() {
  const result = useGame((s) => s.result);
  const stats = useGame((s) => s.stats);
  const carPicks = useGame((s) => s.cars);
  const restart = useGame((s) => s.restart);
  const go = useGame((s) => s.go);

  const confetti = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        delay: Math.random() * 1.5,
        dur: 2.5 + Math.random() * 2.5,
        color: ["#22d3ee", "#f43f5e", "#ffd166", "#a463ff"][i % 4],
      })),
    [],
  );

  if (!result) {
    return (
      <div className="flex h-full items-center justify-center bg-background">
        <NeonButton onClick={() => go("menu")}>Main Menu</NeonButton>
      </div>
    );
  }

  const winner = result.winner;
  const order: (0 | 1)[] = result.times[0] <= result.times[1] ? [0, 1] : [1, 0];
  const bestLap = Math.min(
    ...result.bestLaps.filter((x): x is number => typeof x === "number" && x > 0),
  );
  const bestLapPlayer = result.bestLaps[0] === bestLap ? 0 : 1;

  return (
    <div className="relative h-full w-full overflow-hidden bg-background">
      <ShowroomCanvas
        spec={CARS[carPicks[winner]]}
        color={PLAYER_COLORS[winner]}
        spin={0.6}
        className="absolute inset-0 opacity-60"
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,transparent,rgba(3,5,12,0.94))]" />

      {/* confetti */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {confetti.map((c) => (
          <motion.span
            key={c.id}
            className="absolute top-[-5%] h-3 w-1.5 rounded-sm"
            style={{ left: `${c.x}%`, background: c.color }}
            animate={{ y: ["0vh", "105vh"], rotate: [0, 540] }}
            transition={{ duration: c.dur, delay: c.delay, repeat: Infinity, ease: "linear" }}
          />
        ))}
      </div>

      <div className="relative z-10 flex h-full flex-col items-center justify-center px-6">
        {result.photoFinish && (
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="mb-2 rounded-full border border-amber-300 px-5 py-1 font-mono text-[11px] tracking-[0.35em] text-amber-300"
          >
            PHOTO FINISH!
          </motion.div>
        )}
        <motion.h1
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 180, damping: 14 }}
          className="font-display text-6xl font-black tracking-tight"
          style={{ color: PLAYER_COLORS[winner], textShadow: `0 0 40px ${PLAYER_COLORS[winner]}` }}
        >
          🏆 PLAYER {winner + 1} WINS!
        </motion.h1>
        <p className="mt-2 font-mono text-[11px] tracking-[0.45em] text-muted-foreground">
          DUAL VELOCITY · NEON CIRCUIT
        </p>

        <div className="mt-8 w-[520px] max-w-[90vw] rounded-2xl border border-white/10 bg-black/55 p-6 backdrop-blur-md">
          <div className="font-mono text-[10px] tracking-[0.35em] text-muted-foreground">
            FINAL RESULTS
          </div>
          {order.map((p, i) => (
            <div
              key={p}
              className="mt-3 flex items-center justify-between border-b border-white/5 pb-2"
            >
              <div className="flex items-center gap-3">
                <span className="font-display text-2xl font-black text-white/50">
                  {i === 0 ? "1st" : "2nd"}
                </span>
                <span
                  className="font-display text-lg font-bold tracking-widest"
                  style={{ color: PLAYER_COLORS[p] }}
                >
                  PLAYER {p + 1}
                </span>
                <span className="font-mono text-[10px] tracking-[0.2em] text-muted-foreground">
                  {CARS[carPicks[p]].name}
                </span>
              </div>
              <span className="font-mono text-lg tabular-nums text-foreground">
                {formatTime(result.times[p])}
              </span>
            </div>
          ))}
          <div className="mt-4 flex justify-between font-mono text-[11px] tracking-[0.2em] text-muted-foreground">
            <span>
              BEST LAP · PLAYER {bestLapPlayer + 1}{" "}
              <b className="text-foreground">{formatTime(bestLap)}</b>
            </span>
            <span>
              CAREER {stats.p1Wins} - {stats.p2Wins}
            </span>
          </div>
        </div>

        <div className="mt-8 flex w-[520px] max-w-[90vw] gap-3">
          <NeonButton onClick={() => restart()}>Rematch</NeonButton>
          <NeonButton variant="ghost" onClick={() => go("cars")}>
            Change Cars
          </NeonButton>
          <NeonButton variant="ghost" onClick={() => go("menu")}>
            Main Menu
          </NeonButton>
        </div>
      </div>
    </div>
  );
}
