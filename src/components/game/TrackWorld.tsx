import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  asphaltTexture,
  buildBarriers,
  buildCenterDashes,
  buildEdgeLines,
  buildRoad,
  buildShoulders,
  grassTexture,
  windowTexture,
} from "../../game/geometry";
import { PICKUPS, samples } from "../../game/track";
import { ROAD_WIDTH } from "../../game/config";
import type { RaceRuntime } from "../../game/engine";

function mulberry(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function TrackWorld({ quality, race }: { quality: string; race: RaceRuntime }) {
  const shadows = quality === "HIGH";
  const geo = useMemo(
    () => ({
      road: buildRoad(),
      shoulders: buildShoulders(),
      edges: buildEdgeLines(),
      dashes: buildCenterDashes(),
      barriers: buildBarriers(),
    }),
    [],
  );
  const asphalt = useMemo(() => asphaltTexture(), []);
  const grass = useMemo(() => grassTexture(), []);
  const windows = useMemo(() => windowTexture(), []);

  const lampCount = quality === "LOW" ? 18 : quality === "MEDIUM" ? 28 : 40;
  const lamps = useMemo(() => {
    const out: { pos: THREE.Vector3; rot: number; side: number }[] = [];
    const step = Math.floor(samples.length / lampCount);
    for (let i = 0; i < samples.length; i += step) {
      const s = samples[i];
      const side = (i / step) % 2 === 0 ? 1 : -1;
      out.push({
        pos: s.pos.clone().addScaledVector(s.side, side * (ROAD_WIDTH / 2 + 4.6)),
        rot: Math.atan2(s.tangent.x, s.tangent.z),
        side,
      });
    }
    return out;
  }, [lampCount]);

  const buildings = useMemo(() => {
    const rnd = mulberry(1337);
    const out: { pos: [number, number, number]; scale: [number, number, number]; hue: string }[] =
      [];
    const hues = ["#1a1f2e", "#161a26", "#1d1830"];
    const count = quality === "LOW" ? 28 : 56;
    for (let i = 0; i < count; i++) {
      const s = samples[Math.floor(rnd() * samples.length)];
      const side = rnd() > 0.5 ? 1 : -1;
      const dist = 34 + rnd() * 95;
      const h = 16 + rnd() * 62;
      const w = 10 + rnd() * 16;
      const p = s.pos.clone().addScaledVector(s.side, side * dist);
      out.push({
        pos: [p.x, h / 2 - 1, p.z],
        scale: [w, h, w * (0.7 + rnd() * 0.6)],
        hue: hues[Math.floor(rnd() * hues.length)]!,
      });
    }
    return out;
  }, [quality]);

  const mountains = useMemo(() => {
    const rnd = mulberry(99);
    return Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2 + rnd() * 0.2;
      const r = 520 + rnd() * 140;
      return {
        pos: [Math.cos(a) * r + 50, -4, Math.sin(a) * r + 20] as [number, number, number],
        r: 90 + rnd() * 70,
        h: 90 + rnd() * 130,
      };
    });
  }, []);

  const startIdx = 0;
  const startSample = samples[startIdx];

  return (
    <group>
      {/* ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]} receiveShadow={shadows}>
        <planeGeometry args={[3000, 3000]} />
        <meshStandardMaterial map={grass} color="#283a42" roughness={1} />
      </mesh>

      {/* shoulders */}
      {geo.shoulders.map((g, i) => (
        <mesh key={i} geometry={g} receiveShadow={shadows}>
          <meshStandardMaterial color="#2c313e" roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {/* road */}
      <mesh geometry={geo.road} receiveShadow={shadows}>
        <meshStandardMaterial
          map={asphalt}
          color="#9aa0b4"
          metalness={0.3}
          roughness={0.45}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* markings */}
      {geo.edges.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial
            color="#eaf6ff"
            emissive="#7fe6ff"
            emissiveIntensity={1.3}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      ))}
      <mesh geometry={geo.dashes}>
        <meshStandardMaterial
          color="#ffffff"
          emissive="#ffffff"
          emissiveIntensity={0.5}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* neon barriers */}
      {geo.barriers.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial
            color="#0b1020"
            emissive={i === 0 ? "#ff2f6d" : "#22d3ee"}
            emissiveIntensity={1.1}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* start / finish line */}
      <group
        position={[startSample.pos.x, startSample.pos.y + 0.09, startSample.pos.z]}
        rotation={[0, Math.atan2(startSample.tangent.x, startSample.tangent.z), 0]}
      >
        {Array.from({ length: 10 }).map((_, i) =>
          Array.from({ length: 2 }).map((__, j) => (
            <mesh
              key={`${i}-${j}`}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[-ROAD_WIDTH / 2 + 0.75 + i * 1.5, 0, -0.75 + j * 1.5]}
            >
              <planeGeometry args={[1.5, 1.5]} />
              <meshStandardMaterial color={(i + j) % 2 === 0 ? "#f5f7ff" : "#0c0e14"} />
            </mesh>
          )),
        )}
        {/* finish gantry */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (ROAD_WIDTH / 2 + 1.4), 3, 0]}>
            <boxGeometry args={[0.6, 6, 0.6]} />
            <meshStandardMaterial color="#161b26" metalness={0.7} roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[0, 6.2, 0]}>
          <boxGeometry args={[ROAD_WIDTH + 3.4, 1.6, 0.5]} />
          <meshStandardMaterial
            color="#0d1220"
            emissive="#22d3ee"
            emissiveIntensity={0.9}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* street lamps */}
      {lamps.map((l, i) => (
        <group key={i} position={[l.pos.x, l.pos.y, l.pos.z]} rotation={[0, l.rot, 0]}>
          <mesh position={[0, 3, 0]} castShadow={false}>
            <cylinderGeometry args={[0.16, 0.22, 6, 6]} />
            <meshStandardMaterial color="#141822" metalness={0.6} roughness={0.5} />
          </mesh>
          <mesh position={[-l.side * 1.4, 6, 0]}>
            <boxGeometry args={[2.8, 0.2, 0.4]} />
            <meshStandardMaterial color="#141822" />
          </mesh>
          <mesh position={[-l.side * 2.6, 5.8, 0]}>
            <boxGeometry args={[1.2, 0.25, 0.7]} />
            <meshStandardMaterial
              color="#fff1c9"
              emissive={i % 3 === 0 ? "#ff5c8a" : "#9fe9ff"}
              emissiveIntensity={3}
              toneMapped={false}
            />
          </mesh>
          {i % 3 === 0 && (
            <pointLight
              position={[-l.side * 2.6, 5.4, 0]}
              color={"#9fe9ff"}
              intensity={30}
              distance={30}
            />
          )}
        </group>
      ))}

      {/* city buildings */}
      {buildings.map((b, i) => (
        <mesh key={i} position={b.pos} scale={b.scale}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            color={b.hue}
            emissiveMap={windows}
            emissive="#ffffff"
            emissiveIntensity={0.9}
            metalness={0.3}
            roughness={0.7}
          />
        </mesh>
      ))}

      {/* distant mountains */}
      {mountains.map((m, i) => (
        <mesh key={i} position={m.pos}>
          <coneGeometry args={[m.r, m.h, 5]} />
          <meshStandardMaterial color="#0c1220" roughness={1} />
        </mesh>
      ))}

      <Pickups race={race} />
    </group>
  );
}

function Pickups({ race }: { race: RaceRuntime }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    refs.current.forEach((g, i) => {
      if (!g) return;
      const taken = race.pickups[i]?.taken;
      g.visible = !taken;
      g.rotation.y = t * 2 + i;
      g.position.y = PICKUPS[i].pos.y + Math.sin(t * 2.5 + i) * 0.3;
    });
  });
  return (
    <>
      {PICKUPS.map((p, i) => (
        <group
          key={p.id}
          ref={(g) => {
            refs.current[i] = g;
          }}
          position={[p.pos.x, p.pos.y, p.pos.z]}
        >
          <mesh>
            <octahedronGeometry args={[0.9, 0]} />
            <meshStandardMaterial
              color="#7ef9ff"
              emissive="#22d3ee"
              emissiveIntensity={3}
              toneMapped={false}
              transparent
              opacity={0.9}
            />
          </mesh>
          <pointLight color="#22d3ee" intensity={16} distance={12} />
        </group>
      ))}
    </>
  );
}
