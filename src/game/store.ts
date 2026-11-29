import { create } from "zustand";
import { CARS } from "./config";

export type Screen =
  | "loading"
  | "menu"
  | "cars"
  | "track"
  | "howto"
  | "settings"
  | "race"
  | "results";

export interface Settings {
  quality: "LOW" | "MEDIUM" | "HIGH";
  master: number;
  music: number;
  sfx: number;
  musicOn: boolean;
  sfxOn: boolean;
  cameraShake: boolean;
  screenEffects: boolean;
}

export interface Stats {
  p1Wins: number;
  p2Wins: number;
  races: number;
  bestLap: number | null;
  bestRace: number | null;
}

const DEFAULT_SETTINGS: Settings = {
  quality: "HIGH",
  master: 0.8,
  music: 0.5,
  sfx: 0.8,
  musicOn: true,
  sfxOn: true,
  cameraShake: true,
  screenEffects: true,
};

const DEFAULT_STATS: Stats = { p1Wins: 0, p2Wins: 0, races: 0, bestLap: null, bestRace: null };

function load<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

export interface RaceResult {
  winner: 0 | 1;
  times: [number, number];
  bestLaps: [number | null, number | null];
  photoFinish: boolean;
}

interface GameStore {
  screen: Screen;
  prevScreen: Screen;
  cars: [number, number];
  ready: [boolean, boolean];
  settings: Settings;
  stats: Stats;
  paused: boolean;
  debug: boolean;
  result: RaceResult | null;
  raceKey: number;
  go: (s: Screen) => void;
  back: () => void;
  pickCar: (p: 0 | 1, i: number) => void;
  setReady: (p: 0 | 1, v: boolean) => void;
  setSettings: (patch: Partial<Settings>) => void;
  setPaused: (v: boolean) => void;
  toggleDebug: () => void;
  finishRace: (r: RaceResult) => void;
  restart: () => void;
  hydrate: () => void;
}

export const useGame = create<GameStore>((set, get) => ({
  screen: "loading",
  prevScreen: "menu",
  cars: [0, 1],
  ready: [false, false],
  settings: DEFAULT_SETTINGS,
  stats: DEFAULT_STATS,
  paused: false,
  debug: false,
  result: null,
  raceKey: 0,
  go: (s) => set((st) => ({ screen: s, prevScreen: st.screen })),
  back: () => set((st) => ({ screen: st.prevScreen === st.screen ? "menu" : st.prevScreen })),
  pickCar: (p, i) =>
    set((st) => {
      const cars = [...st.cars] as [number, number];
      cars[p] = ((i % CARS.length) + CARS.length) % CARS.length;
      return { cars };
    }),
  setReady: (p, v) =>
    set((st) => {
      const ready = [...st.ready] as [boolean, boolean];
      ready[p] = v;
      return { ready };
    }),
  setSettings: (patch) =>
    set((st) => {
      const settings = { ...st.settings, ...patch };
      save("dv.settings", settings);
      return { settings };
    }),
  setPaused: (v) => set({ paused: v }),
  toggleDebug: () => set((st) => ({ debug: !st.debug })),
  finishRace: (r) => {
    const st = get();
    const stats: Stats = {
      races: st.stats.races + 1,
      p1Wins: st.stats.p1Wins + (r.winner === 0 ? 1 : 0),
      p2Wins: st.stats.p2Wins + (r.winner === 1 ? 1 : 0),
      bestLap: [st.stats.bestLap, ...r.bestLaps]
        .filter((x): x is number => typeof x === "number" && x > 0)
        .reduce<number | null>((a, b) => (a === null ? b : Math.min(a, b)), null),
      bestRace: [st.stats.bestRace, Math.min(...r.times)]
        .filter((x): x is number => typeof x === "number" && x > 0)
        .reduce<number | null>((a, b) => (a === null ? b : Math.min(a, b)), null),
    };
    save("dv.stats", stats);
    set({ result: r, stats, screen: "results", paused: false });
  },
  restart: () =>
    set((st) => ({ raceKey: st.raceKey + 1, screen: "race", paused: false, result: null })),
  hydrate: () =>
    set({
      settings: load("dv.settings", DEFAULT_SETTINGS),
      stats: load("dv.stats", DEFAULT_STATS),
      cars: load<{ v: [number, number] }>("dv.cars", { v: [0, 1] }).v,
    }),
}));

export function persistCars(cars: [number, number]) {
  save("dv.cars", { v: cars });
}

export function formatTime(t: number | null) {
  if (t === null || !isFinite(t) || t <= 0) return "--:--.--";
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const cs = Math.floor((t % 1) * 100);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}
