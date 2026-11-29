export const RACE_LAPS = 3;
export const CHECKPOINT_COUNT = 12;
export const ROAD_WIDTH = 15;
export const CURVE_SAMPLES = 900;

import type { Idx } from "../types/idx";

export interface CarSpec {
  id: string;
  name: string;
  subtitle: string;
  color: string;
  accent: string;
  topSpeed: number; // units/s
  accel: number;
  handling: number;
  nitro: number;
  stats: { speed: number; accel: number; handling: number; nitro: number };
}

export const CARS: Idx<CarSpec> = [
  {
    id: "street-fury",
    name: "STREET FURY",
    subtitle: "Balanced all-rounder",
    color: "#ff3b6b",
    accent: "#ffd166",
    topSpeed: 62,
    accel: 26,
    handling: 2.0,
    nitro: 1.0,
    stats: { speed: 8, accel: 8, handling: 8, nitro: 8 },
  },
  {
    id: "velocity-gt",
    name: "VELOCITY GT",
    subtitle: "Top speed monster",
    color: "#27e1ff",
    accent: "#ffffff",
    topSpeed: 72,
    accel: 22,
    handling: 1.65,
    nitro: 1.0,
    stats: { speed: 10, accel: 6, handling: 6, nitro: 8 },
  },
  {
    id: "torque-x",
    name: "TORQUE X",
    subtitle: "Explosive acceleration",
    color: "#ffb020",
    accent: "#2b2b2b",
    topSpeed: 60,
    accel: 34,
    handling: 1.9,
    nitro: 1.2,
    stats: { speed: 7, accel: 10, handling: 7, nitro: 9 },
  },
  {
    id: "phantom-rs",
    name: "PHANTOM RS",
    subtitle: "Razor-sharp handling",
    color: "#a463ff",
    accent: "#22ffa7",
    topSpeed: 64,
    accel: 25,
    handling: 2.45,
    nitro: 0.9,
    stats: { speed: 8, accel: 8, handling: 10, nitro: 7 },
  },
];

export const PLAYER_COLORS: Idx<string> = ["#22d3ee", "#f43f5e"];

export const CONTROLS = [
  { label: "Accelerate", p1: "W", p2: "↑" },
  { label: "Brake / Reverse", p1: "S", p2: "↓" },
  { label: "Steer Left", p1: "A", p2: "←" },
  { label: "Steer Right", p1: "D", p2: "→" },
  { label: "Nitro", p1: "SHIFT", p2: "ENTER" },
];
