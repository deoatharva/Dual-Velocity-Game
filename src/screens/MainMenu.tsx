import { motion } from "framer-motion";
import { NeonButton } from "../components/ui-kit/NeonButton";
import { ShowroomCanvas } from "../components/game/ShowroomCanvas";
import { CARS } from "../game/config";
import { useGame, formatTime } from "../game/store";

export function MainMenu() {
  const go = useGame((s) => s.go);
  const stats = useGame((s) => s.stats);
  const carPick = useGame((s) => s.cars[0]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-background">
      <ShowroomCanvas
        spec={CARS[carPick]}
        color="#22d3ee"
        spin={0.35}
        className="absolute inset-0 opacity-70"
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,transparent,rgba(3,5,12,0.92))]" />
      <div className="scanlines pointer-events-none absolute inset-0" />

      <div className="relative z-10 flex h-full items-center px-[7vw]">
        <div className="w-[420px] max-w-[46vw]">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="font-mono text-[11px] tracking-[0.55em] text-primary">
              LOCAL MULTIPLAYER
            </div>
            <h1 className="mt-2 font-display text-6xl font-black leading-none tracking-tight text-foreground">
              DUAL
              <br />
              <span className="text-glow text-primary">VELOCITY</span>
            </h1>
            <p className="mt-3 font-mono text-xs tracking-[0.25em] text-muted-foreground">
              TWO DRIVERS. ONE TRACK. ONE WINNER.
            </p>
          </motion.div>

          <motion.div
            className="mt-8 space-y-2"
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.2 } } }}
          >
            {[
              { label: "2 Player Race", action: () => go("cars") },
              { label: "Car Select", action: () => go("cars") },
              { label: "Track Select", action: () => go("track") },
              { label: "How To Play", action: () => go("howto") },
              { label: "Settings", action: () => go("settings") },
            ].map((item, i) => (
              <motion.div
                key={item.label}
                variants={{ hidden: { opacity: 0, x: -20 }, show: { opacity: 1, x: 0 } }}
              >
                <NeonButton variant={i === 0 ? "primary" : "ghost"} onClick={item.action}>
                  {item.label}
                </NeonButton>
              </motion.div>
            ))}
          </motion.div>

          <div className="mt-8 flex gap-6 font-mono text-[10px] tracking-[0.2em] text-muted-foreground">
            <span>
              P1 WINS <b className="text-foreground">{stats.p1Wins}</b>
            </span>
            <span>
              P2 WINS <b className="text-foreground">{stats.p2Wins}</b>
            </span>
            <span>
              RACES <b className="text-foreground">{stats.races}</b>
            </span>
            <span>
              BEST LAP <b className="text-foreground">{formatTime(stats.bestLap)}</b>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
