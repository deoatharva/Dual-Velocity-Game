import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RaceCanvas } from "../components/game/RaceCanvas";
import { PlayerHUD, DebugOverlay } from "../components/hud/RaceHUD";
import { NeonButton } from "../components/ui-kit/NeonButton";
import { createRace, type RaceRuntime } from "../game/engine";
import { useGame } from "../game/store";
import { audio } from "../game/audio";
import { clearKeys } from "../game/input";
import { RACE_LAPS } from "../game/config";

export function RaceScreen() {
  const settings = useGame((s) => s.settings);
  const carPicks = useGame((s) => s.cars);
  const paused = useGame((s) => s.paused);
  const setPaused = useGame((s) => s.setPaused);
  const debug = useGame((s) => s.debug);
  const toggleDebug = useGame((s) => s.toggleDebug);
  const finishRace = useGame((s) => s.finishRace);
  const restart = useGame((s) => s.restart);
  const go = useGame((s) => s.go);
  const raceKey = useGame((s) => s.raceKey);

  const race = useMemo<RaceRuntime>(() => createRace(carPicks), [carPicks, raceKey]);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const [, tick] = useReducer((n: number) => n + 1, 0);
  const [fps, setFps] = useState(60);

  // HUD refresh at ~20Hz instead of every frame
  useEffect(() => {
    const id = window.setInterval(tick, 50);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let frames = 0;
    let last = performance.now();
    let raf = 0;
    const loop = () => {
      frames++;
      const now = performance.now();
      if (now - last >= 1000) {
        setFps(frames);
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // audio lifecycle
  useEffect(() => {
    audio.resume();
    audio.applySettings({
      master: settings.master,
      music: settings.musicOn ? settings.music : 0,
      sfx: settings.sfxOn ? settings.sfx : 0,
    });
    audio.startEngines();
    if (settings.musicOn) audio.startMusic();
    return () => {
      audio.stopEngines();
      audio.stopMusic();
    };
  }, [raceKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // keys: pause + debug
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        e.preventDefault();
        clearKeys();
        setPaused(!useGame.getState().paused);
      }
      if (e.code === "F3") {
        e.preventDefault();
        toggleDebug();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setPaused, toggleDebug]);

  const onFinish = useCallback(
    (r: RaceRuntime) => {
      const [a, b] = r.cars;
      const winner = a.finishTime <= b.finishTime ? 0 : 1;
      audio.stopEngines();
      audio.stopMusic();
      audio.victory();
      finishRace({
        winner,
        times: [a.finishTime, b.finishTime],
        bestLaps: [a.bestLap, b.bestLap],
        photoFinish: Math.abs(a.finishTime - b.finishTime) < 0.6,
      });
    },
    [finishRace],
  );

  const counting = race.phase === "countdown";
  const countNumber = Math.ceil(race.countdown - 1);

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      <RaceCanvas race={race} settings={settings} pausedRef={pausedRef} onFinish={onFinish} />

      {/* split divider */}
      <div className="pointer-events-none absolute left-0 right-0 top-1/2 z-20 h-[3px] -translate-y-1/2 bg-gradient-to-r from-transparent via-primary/80 to-transparent shadow-[0_0_18px_var(--color-primary)]" />

      {/* per-player HUDs */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-1/2">
        <PlayerHUD race={race} player={0} />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1/2">
        <PlayerHUD race={race} player={1} />
      </div>

      {/* speed vignette */}
      {settings.screenEffects && (
        <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.6))]" />
      )}

      {/* countdown */}
      <AnimatePresence>
        {counting && (
          <motion.div
            key={countNumber}
            initial={{ scale: 2.2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
          >
            <span className="font-display text-[9rem] font-black text-primary text-glow">
              {countNumber > 0 ? countNumber : "GO!"}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {debug && <DebugOverlay race={race} fps={fps} />}

      {/* pause menu */}
      <AnimatePresence>
        {paused && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          >
            <div className="w-80">
              <h2 className="mb-6 text-center font-display text-4xl font-black tracking-[0.3em] text-primary text-glow">
                PAUSED
              </h2>
              <div className="space-y-2">
                <NeonButton onClick={() => setPaused(false)}>Resume</NeonButton>
                <NeonButton variant="ghost" onClick={() => restart()}>
                  Restart Race
                </NeonButton>
                <NeonButton variant="ghost" onClick={() => go("howto")}>
                  Controls
                </NeonButton>
                <NeonButton variant="ghost" onClick={() => go("settings")}>
                  Settings
                </NeonButton>
                <NeonButton
                  variant="danger"
                  onClick={() => {
                    setPaused(false);
                    go("menu");
                  }}
                >
                  Main Menu
                </NeonButton>
              </div>
              <p className="mt-4 text-center font-mono text-[10px] tracking-[0.3em] text-muted-foreground">
                {RACE_LAPS} LAPS · NEON CIRCUIT
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
