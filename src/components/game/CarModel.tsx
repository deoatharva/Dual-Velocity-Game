import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { CarRuntime } from "../../game/engine";

interface Props {
  car: CarRuntime;
  playerColor: string;
  shadows: boolean;
}

/** Procedural stylized racer: body, cabin, wheels, lights, spoiler, exhaust flame. */
export function CarModel({ car, playerColor, shadows }: Props) {
  const group = useRef<THREE.Group>(null);
  const wheels = useRef<(THREE.Mesh | null)[]>([]);
  const flame = useRef<THREE.Mesh>(null);
  const brake = useRef<THREE.MeshStandardMaterial>(null);
  const body = useRef<THREE.Group>(null);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    g.position.copy(car.pos);
    g.rotation.y = car.heading;
    // body roll & pitch for arcade feel
    if (body.current) {
      const roll = -car.steerVis * 0.12 * Math.min(1, Math.abs(car.speed) / 30);
      body.current.rotation.z += (roll - body.current.rotation.z) * Math.min(1, dt * 8);
      const pitch = THREE.MathUtils.clamp(-car.speed / car.spec.topSpeed, -1, 1) * 0.035;
      body.current.rotation.x += (pitch - body.current.rotation.x) * Math.min(1, dt * 6);
    }
    wheels.current.forEach((w, i) => {
      if (!w) return;
      w.rotation.x = car.wheelSpin;
      if (i < 2) w.rotation.y = car.steerVis * 0.45;
    });
    if (flame.current) {
      const s = car.boosting ? 1 + Math.random() * 0.6 : 0.001;
      flame.current.scale.set(s * 0.8, s * 0.8, s * 1.6);
      flame.current.visible = car.boosting;
    }
    if (brake.current) {
      brake.current.emissiveIntensity = car.speed < 6 || car.collisionFlash > 0 ? 4 : 1.2;
    }
  });

  const c = car.spec.color;
  const accent = car.spec.accent;

  return (
    <group ref={group}>
      <group ref={body}>
        {/* chassis */}
        <mesh position={[0, 0.35, 0]} castShadow={shadows}>
          <boxGeometry args={[1.9, 0.45, 4.2]} />
          <meshStandardMaterial color={c} metalness={0.75} roughness={0.28} />
        </mesh>
        {/* nose wedge */}
        <mesh position={[0, 0.3, 2.1]} castShadow={shadows}>
          <boxGeometry args={[1.75, 0.3, 0.9]} />
          <meshStandardMaterial color={c} metalness={0.8} roughness={0.25} />
        </mesh>
        {/* cabin */}
        <mesh position={[0, 0.78, -0.15]} castShadow={shadows}>
          <boxGeometry args={[1.5, 0.5, 1.9]} />
          <meshStandardMaterial
            color="#0a0e18"
            metalness={0.4}
            roughness={0.1}
            emissive={accent}
            emissiveIntensity={0.08}
          />
        </mesh>
        {/* roof stripe / player identity */}
        <mesh position={[0, 1.04, -0.15]}>
          <boxGeometry args={[0.5, 0.04, 1.8]} />
          <meshStandardMaterial color={playerColor} emissive={playerColor} emissiveIntensity={2.4} />
        </mesh>
        {/* side skirts */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 1.0, 0.2, 0]}>
            <boxGeometry args={[0.12, 0.16, 3.2]} />
            <meshStandardMaterial
              color={playerColor}
              emissive={playerColor}
              emissiveIntensity={1.6}
            />
          </mesh>
        ))}
        {/* spoiler */}
        <mesh position={[0, 0.95, -2.0]} castShadow={shadows}>
          <boxGeometry args={[1.9, 0.08, 0.6]} />
          <meshStandardMaterial color={accent} metalness={0.6} roughness={0.4} />
        </mesh>
        {[-0.75, 0.75].map((x) => (
          <mesh key={x} position={[x, 0.72, -1.95]}>
            <boxGeometry args={[0.1, 0.42, 0.2]} />
            <meshStandardMaterial color="#12141c" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
        {/* headlights */}
        {[-0.6, 0.6].map((x) => (
          <mesh key={x} position={[x, 0.4, 2.52]}>
            <boxGeometry args={[0.45, 0.16, 0.08]} />
            <meshStandardMaterial color="#fffbe6" emissive="#fff3c4" emissiveIntensity={5} />
          </mesh>
        ))}
        {/* taillights */}
        {[-0.65, 0.65].map((x) => (
          <mesh key={x} position={[x, 0.5, -2.12]}>
            <boxGeometry args={[0.5, 0.12, 0.06]} />
            <meshStandardMaterial
              ref={x < 0 ? brake : null}
              color="#ff2244"
              emissive="#ff2244"
              emissiveIntensity={1.4}
            />
          </mesh>
        ))}
        {/* exhaust + nitro flame */}
        <mesh position={[0, 0.28, -2.2]}>
          <cylinderGeometry args={[0.12, 0.12, 0.3, 8]} />
          <meshStandardMaterial color="#2a2f3a" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh ref={flame} position={[0, 0.28, -2.7]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.28, 1.4, 8, 1, true]} />
          <meshBasicMaterial color="#66ccff" transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* wheels */}
      {(
        [
          [-0.95, 0.34, 1.35],
          [0.95, 0.34, 1.35],
          [-0.95, 0.34, -1.35],
          [0.95, 0.34, -1.35],
        ] as [number, number, number][]
      ).map((p, i) => (
        <group key={i} position={p}>
          <mesh
            ref={(m) => {
              wheels.current[i] = m;
            }}
            rotation={[0, 0, Math.PI / 2]}
            castShadow={shadows}
          >
            <cylinderGeometry args={[0.36, 0.36, 0.3, 14]} />
            <meshStandardMaterial color="#0d0f14" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* fake contact shadow / underglow */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.6, 5]} />
        <meshBasicMaterial color={playerColor} transparent opacity={0.18} depthWrite={false} />
      </mesh>
      <pointLight color={playerColor} intensity={12} distance={9} position={[0, 0.4, 0]} />
    </group>
  );
}
