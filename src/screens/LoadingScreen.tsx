import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useGame } from "../game/store";

const STEPS = [
  "INITIALIZING ENGINE...",
  "LOADING TRACK...",
  "LOADING VEHICLES...",
  "LOADING ENVIRONMENT...",
  "READY",
];

export function LoadingScreen() {
  const go = useGame((s) => s.go);
  const hydrate = useGame((s) => s.hydrate);
  const [pct, setPct] = useState(0);

  useEffect(() => {
    hydrate();
    const id = window.setInterval(() => {
      setPct((p) => {
        const next = p + 3 + Math.random() * 6;
        if (next >= 100) {
          clearInterval(id);
          window.setTimeout(() => go("menu"), 350);
          return 100;
        }
        return next;
      });
    }, 60);
    return () => clearInterval(id);
  }, [go, hydrate]);

  const step = STEPS[Math.min(STEPS.length - 1, Math.floor((pct / 100) * STEPS.length))];

  return (
    <div className="flex h-full flex-col items-center justify-center bg-background">
      <motion.h1
        initial={{ opacity: 0, letterSpacing: "0.6em" }}
        animate={{ opacity: 1, letterSpacing: "0.15em" }}
        transition={{ duration: 1 }}
        className="font-display text-5xl font-black text-primary text-glow"
      >
        DUAL VELOCITY
      </motion.h1>
      <p className="mt-3 font-mono text-[10px] tracking-[0.45em] text-muted-foreground">
        TWO DRIVERS. ONE TRACK. ONE WINNER.
      </p>
      <div className="mt-10 h-1 w-96 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full bg-primary shadow-[0_0_16px_var(--color-primary)] transition-[width] duration-100"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-3 flex w-96 justify-between font-mono text-[10px] tracking-[0.25em] text-muted-foreground">
        <span>{step}</span>
        <span>{Math.round(pct)}%</span>
      </div>
    </div>
  );
}
