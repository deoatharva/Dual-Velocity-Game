import * as THREE from "three";
import { samples } from "./track";
import { ROAD_WIDTH } from "./config";

const N = samples.length;

function ribbon(inner: number, outer: number, yOffset: number, repeatV = 40) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const s = samples[i % N];
    const a = s.pos.clone().addScaledVector(s.side, inner);
    const b = s.pos.clone().addScaledVector(s.side, outer);
    pos.push(a.x, a.y + yOffset, a.z, b.x, b.y + yOffset, b.z);
    const v = (i / N) * repeatV;
    uv.push(0, v, 1, v);
  }
  for (let i = 0; i < N; i++) {
    const o = i * 2;
    idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildRoad() {
  return ribbon(-ROAD_WIDTH / 2, ROAD_WIDTH / 2, 0.02, 120);
}

export function buildShoulders() {
  const a = ribbon(-ROAD_WIDTH / 2 - 4.5, -ROAD_WIDTH / 2, 0.0, 60);
  const b = ribbon(ROAD_WIDTH / 2, ROAD_WIDTH / 2 + 4.5, 0.0, 60);
  return [a, b];
}

export function buildEdgeLines() {
  const a = ribbon(-ROAD_WIDTH / 2 + 0.25, -ROAD_WIDTH / 2 + 0.65, 0.06, 1);
  const b = ribbon(ROAD_WIDTH / 2 - 0.65, ROAD_WIDTH / 2 - 0.25, 0.06, 1);
  return [a, b];
}

/** Dashed center line as one merged geometry. */
export function buildCenterDashes() {
  const pos: number[] = [];
  const idx: number[] = [];
  let v = 0;
  const step = 14;
  const len = 7;
  for (let i = 0; i < N; i += step) {
    const s0 = samples[i];
    const s1 = samples[(i + len) % N];
    const w = 0.22;
    const p = [
      s0.pos.clone().addScaledVector(s0.side, -w),
      s0.pos.clone().addScaledVector(s0.side, w),
      s1.pos.clone().addScaledVector(s1.side, -w),
      s1.pos.clone().addScaledVector(s1.side, w),
    ];
    p.forEach((q) => pos.push(q.x, q.y + 0.07, q.z));
    idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3);
    v += 4;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Vertical neon barrier walls on both sides. */
export function buildBarriers(height = 1.5) {
  const make = (lateral: number) => {
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const s = samples[i % N];
      const base = s.pos.clone().addScaledVector(s.side, lateral);
      pos.push(base.x, base.y, base.z, base.x, base.y + height, base.z);
    }
    for (let i = 0; i < N; i++) {
      const o = i * 2;
      idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
      idx.push(o + 1, o + 2, o, o + 3, o + 2, o + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  return [make(-(ROAD_WIDTH / 2 + 3.4)), make(ROAD_WIDTH / 2 + 3.4)];
}

/** Procedural asphalt texture. */
export function asphaltTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#3c414e";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) {
      const g = 55 + Math.random() * 70;
      ctx.fillStyle = `rgba(${g},${g + 4},${g + 10},${Math.random() * 0.5})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function windowTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0a0c14";
    ctx.fillRect(0, 0, 64, 128);
    const palette = ["#43e6ff", "#ff5c8a", "#ffd166", "#8ef7c5"];
    for (let y = 4; y < 124; y += 8) {
      for (let x = 4; x < 60; x += 8) {
        if (Math.random() > 0.45) {
          ctx.fillStyle = palette[Math.floor(Math.random() * palette.length)];
          ctx.globalAlpha = 0.35 + Math.random() * 0.65;
          ctx.fillRect(x, y, 4, 5);
        }
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function grassTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#1b2a26";
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 2200; i++) {
      ctx.fillStyle = `rgba(${20 + Math.random() * 30},${40 + Math.random() * 40},${35 + Math.random() * 30},0.6)`;
      ctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 3);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(60, 60);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
