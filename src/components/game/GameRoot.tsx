import { Component, useEffect, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useGame } from "../../game/store";
import { installInput } from "../../game/input";
import { audio } from "../../game/audio";
import { LoadingScreen } from "../../screens/LoadingScreen";
import { MainMenu } from "../../screens/MainMenu";
import { CarSelect } from "../../screens/CarSelect";
import { TrackSelect } from "../../screens/TrackSelect";
import { HowToPlay } from "../../screens/HowToPlay";
import { SettingsScreen } from "../../screens/SettingsScreen";
import { RaceScreen } from "../../screens/RaceScreen";
import { ResultsScreen } from "../../screens/ResultsScreen";

class GameErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  override render() {
    if (this.state.error) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-4 bg-background p-8 text-center">
          <h1 className="font-display text-3xl font-black text-primary">DUAL VELOCITY</h1>
          <p className="max-w-md text-sm text-muted-foreground">
            The 3D renderer could not start on this device. Try another browser or enable hardware
            acceleration.
          </p>
          <button
            className="border border-primary/60 px-4 py-2 font-mono text-xs tracking-widest text-primary"
            onClick={() => this.setState({ error: null })}
          >
            RETRY
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function GameRoot() {
  const screen = useGame((s) => s.screen);

  useEffect(() => installInput(), []);

  useEffect(() => {
    const unlock = () => audio.resume();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const screens: Record<string, React.ReactNode> = {
    loading: <LoadingScreen />,
    menu: <MainMenu />,
    cars: <CarSelect />,
    track: <TrackSelect />,
    howto: <HowToPlay />,
    settings: <SettingsScreen />,
    race: <RaceScreen />,
    results: <ResultsScreen />,
  };

  return (
    <GameErrorBoundary>
      <div className="fixed inset-0 overflow-hidden bg-background text-foreground">
        <AnimatePresence mode="wait">
          <motion.div
            key={screen}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="h-full w-full"
          >
            {screens[screen]}
          </motion.div>
        </AnimatePresence>
      </div>
    </GameErrorBoundary>
  );
}
