import * as THREE from "three";
import { CHECKPOINT_COUNT, CURVE_SAMPLES, ROAD_WIDTH } from "./config";
import type { Idx } from "../types/idx";

const CONTROL_POINTS: [number, number, number][] = [
  [0, 0, 0],
  [0, 0, -70],
  [18, 2, -130],
  [70, 4, -162],
  [122, 2, -140],
  [132, 0, -88],
  [100, 0, -42],
  [58, 0, -8],
  [80, -2, 42],
  [142, -2, 84],
  [162, 1, 132],
  [120, 4, 172],
  [58, 7, 178],
  [-2, 7, 152],
  [-42, 4, 112],
  [-52, 1, 60],
  [-30, 0, 20],
];

export const curve = new THREE.CatmullRomCurve3(
  CONTROL_POINTS.map((p) => new THREE.Vector3(...p)),
  true,
  "catmullrom",
  0.5,
);

export interface TrackSample {
  pos: THREE.Vector3;
  tangent: THREE.Vector3;
  side: THREE.Vector3; // normalized right vector (xz plane)
}

export const samples: Idx<TrackSample> = [];
for (let i = 0; i < CURVE_SAMPLES; i++) {
  const t = i / CURVE_SAMPLES;
  const pos = curve.getPointAt(t);
  const tangent = curve.getTangentAt(t).normalize();
  const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
  samples.push({ pos, tangent, side });
}

export const trackLength = curve.getLength();
export const halfWidth = ROAD_WIDTH / 2;

/** Track-space info for a world position. */
export interface TrackInfo {
  index: number;
  progress: number; // 0..1 around lap
  lateral: number; // signed distance from centerline
  height: number;
  tangent: THREE.Vector3;
  side: THREE.Vector3;
  center: THREE.Vector3;
}

const _v = new THREE.Vector3();

export function locate(pos: THREE.Vector3, hint = -1): TrackInfo {
  let best = 0;
  let bestD = Infinity;
  if (hint >= 0) {
    for (let o = -60; o <= 60; o++) {
      const i = (hint + o + CURVE_SAMPLES) % CURVE_SAMPLES;
      const s = samples[i];
      const d = (s.pos.x - pos.x) ** 2 + (s.pos.z - pos.z) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
  } else {
    for (let i = 0; i < CURVE_SAMPLES; i++) {
      const s = samples[i];
      const d = (s.pos.x - pos.x) ** 2 + (s.pos.z - pos.z) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
  }
  const s = samples[best];
  _v.copy(pos).sub(s.pos);
  const lateral = _v.x * s.side.x + _v.z * s.side.z;
  return {
    index: best,
    progress: best / CURVE_SAMPLES,
    lateral,
    height: s.pos.y,
    tangent: s.tangent,
    side: s.side,
    center: s.pos,
  };
}

export function checkpointOf(progress: number) {
  return Math.floor(progress * CHECKPOINT_COUNT) % CHECKPOINT_COUNT;
}

export const checkpoints: Idx<TrackSample> = Array.from({ length: CHECKPOINT_COUNT }, (_, i) => {
  const idx = Math.floor((i / CHECKPOINT_COUNT) * CURVE_SAMPLES);
  return samples[idx];
});

/** Grid start positions just behind the start line. */
export function startTransform(playerIndex: number) {
  const idx = (CURVE_SAMPLES - 26 - playerIndex * 20) % CURVE_SAMPLES;
  const s = samples[idx];
  const lateral = playerIndex === 0 ? -3.6 : 3.6;
  const pos = s.pos
    .clone()
    .add(s.side.clone().multiplyScalar(lateral))
    .setY(s.pos.y + 0.5);
  const heading = Math.atan2(s.tangent.x, s.tangent.z);
  return { pos, heading, index: idx };
}

// Boost pickups placed around the loop
export const PICKUPS: Idx<{ pos: THREE.Vector3; id: number }> = [
  0.08, 0.19, 0.3, 0.42, 0.55, 0.66, 0.78, 0.9,
].map((t, id) => {
  const idx = Math.floor(t * CURVE_SAMPLES);
  const s = samples[idx];
  const lat = id % 2 === 0 ? -3.5 : 3.5;
  return {
    id,
    pos: s.pos.clone().add(s.side.clone().multiplyScalar(lat)).setY(s.pos.y + 1.4),
  };
});

/** 2D bounds for minimap projection */
export const bounds = (() => {
  let minX = Infinity,
    maxX = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity;
  for (const s of samples) {
    minX = Math.min(minX, s.pos.x);
    maxX = Math.max(maxX, s.pos.x);
    minZ = Math.min(minZ, s.pos.z);
    maxZ = Math.max(maxZ, s.pos.z);
  }
  const pad = 20;
  return { minX: minX - pad, maxX: maxX + pad, minZ: minZ - pad, maxZ: maxZ + pad };
})();

export function miniPath(size: number) {
  const w = bounds.maxX - bounds.minX;
  const h = bounds.maxZ - bounds.minZ;
  const scale = size / Math.max(w, h);
  const ox = (size - w * scale) / 2;
  const oy = (size - h * scale) / 2;
  const project = (p: THREE.Vector3) => ({
    x: (p.x - bounds.minX) * scale + ox,
    y: (p.z - bounds.minZ) * scale + oy,
  });
  const pts: string[] = [];
  for (let i = 0; i < samples.length; i += 12) {
    const { x, y } = project(samples[i].pos);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return { d: `M${pts.join(" L")} Z`, project };
}
