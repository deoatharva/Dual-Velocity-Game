import { useEffect } from "react";
import { motion } from "framer-motion";
import { NeonButton, StatBar } from "../components/ui-kit/NeonButton";
import { ShowroomCanvas } from "../components/game/ShowroomCanvas";
import { CARS, CONTROLS, PLAYER_COLORS } from "../game/config";
import { persistCars, useGame } from "../game/store";
import { audio } from "../game/audio";
import { isDown } from "../game/input";

function PlayerPanel({ player }: { player: 0 | 1 }) {
  const carIndex = useGame((s) => s.cars[player]);
  const ready = useGame((s) => s.ready[player]);
  const pickCar = useGame((s) => s.pickCar);
  const setReady = useGame((s) => s.setReady);
  const spec = CARS[carIndex];
  const color = PLAYER_COLORS[player];

  return (
    <div
      className="relative flex flex-1 flex-col border-white/10 p-6"
      style={{ borderRightWidth: player === 0 ? 1 : 0 }}
    >
      <div className="flex items-center justify-between">
        <span
          className="rounded px-3 py-1 font-display text-sm font-bold tracking-[0.3em] text-black"
          style={{ background: color, boxShadow: `0 0 22px ${color}` }}
        >
          PLAYER {player + 1}
        </span>
        <span className="font-mono text-[10px] tracking-[0.2em] text-muted-foreground">
          {player === 0 ? "A / D to change · W to ready" : "← / → to change · ↑ to ready"}
        </span>
      </div>

      <div className="relative mt-4 h-56 overflow-hidden rounded-xl border border-white/10">
        <ShowroomCanvas spec={spec} color={color} spin={0.7} className="absolute inset-0" />
      </div>

      <motion.div key={spec.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <h3 className="mt-4 font-display text-2xl font-black tracking-wide" style={{ color }}>
          {spec.name}
        </h3>
        <p className="font-mono text-[11px] tracking-[0.2em] text-muted-foreground">
          {spec.subtitle}
        </p>
        <div className="mt-3 space-y-1.5">
          <StatBar label="SPEED" value={spec.stats.speed} color={color} />
          <StatBar label="ACCELERATION" value={spec.stats.accel} color={color} />
          <StatBar label="HANDLING" value={spec.stats.handling} color={color} />
          <StatBar label="NITRO" value={spec.stats.nitro} color={color} />
        </div>
      </motion.div>

      <div className="mt-4 flex gap-2">
        {CARS.map((c, i) => (
          <button
            key={c.id}
            onClick={() => {
              audio.ui();
              pickCar(player, i);
            }}
            className="h-1.5 flex-1 rounded-full transition-all"
            style={{ background: i === carIndex ? color : "rgba(255,255,255,0.12)" }}
            aria-label={`Select ${c.name} for player ${player + 1}`}
          />
        ))}
      </div>

      <div className="mt-4">
        <NeonButton
          variant={ready ? "primary" : "ghost"}
          onClick={() => {
            audio.confirm();
            setReady(player, !ready);
          }}
        >
          {ready ? "✓ Ready" : "Press to ready up"}
        </NeonButton>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-[10px] tracking-[0.18em] text-muted-foreground">
        {CONTROLS.map((c) => (
          <div key={c.label} className="flex justify-between border-b border-white/5 py-0.5">
            <span>{c.label}</span>
            <b className="text-foreground">{player === 0 ? c.p1 : c.p2}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CarSelect() {
  const go = useGame((s) => s.go);
  const cars = useGame((s) => s.cars);
  const ready = useGame((s) => s.ready);
  const pickCar = useGame((s) => s.pickCar);
  const setReady = useGame((s) => s.setReady);

  useEffect(() => persistCars(cars), [cars]);

  // keyboard navigation for both players simultaneously
  useEffect(() => {
    let last = 0;
    const apply = () => {
      const now = performance.now();
      if (now - last < 180) return;
      const acts: (() => void)[] = [];
      if (isDown("KeyA")) acts.push(() => pickCar(0, useGame.getState().cars[0] - 1));
      if (isDown("KeyD")) acts.push(() => pickCar(0, useGame.getState().cars[0] + 1));
      if (isDown("ArrowLeft")) acts.push(() => pickCar(1, useGame.getState().cars[1] - 1));
      if (isDown("ArrowRight")) acts.push(() => pickCar(1, useGame.getState().cars[1] + 1));
      if (isDown("KeyW")) acts.push(() => setReady(0, true));
      if (isDown("ArrowUp") || isDown("Enter")) acts.push(() => setReady(1, true));
      if (acts.length) {
        audio.ui();
        acts.forEach((a) => a());
        last = now;
      }
    };
    const id = window.setInterval(apply, 60);
    window.addEventListener("keydown", apply);
    return () => {
      clearInterval(id);
      window.removeEventListener("keydown", apply);
    };
  }, [pickCar, setReady]);


  const bothReady = ready[0] && ready[1];

  return (
    <div className="relative flex h-full flex-col bg-background">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <div>
          <h2 className="font-display text-xl font-black tracking-[0.3em] text-foreground">
            SELECT YOUR MACHINE
          </h2>
          <p className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground">
            NEON CIRCUIT · 3 LAPS · LOCAL SPLIT-SCREEN
          </p>
        </div>
        <div className="flex w-72 gap-2">
          <NeonButton variant="ghost" onClick={() => go("menu")}>
            Back
          </NeonButton>
          <NeonButton disabled={!bothReady} onClick={() => go("race")}>
            {bothReady ? "Start Race" : "Both must ready"}
          </NeonButton>
        </div>
      </header>
      <div className="flex flex-1 overflow-hidden">
        <PlayerPanel player={0} />
        <PlayerPanel player={1} />
      </div>
    </div>
  );
}
