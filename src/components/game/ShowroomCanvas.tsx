import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CarModel } from "./CarModel";
import type { CarRuntime } from "../../game/engine";
import type { CarSpec } from "../../game/config";

function makeShowCar(spec: CarSpec, driving: boolean): CarRuntime {
  return {
    index: 0,
    spec,
    pos: new THREE.Vector3(0, 0, 0),
    heading: 0,
    speed: driving ? 40 : 0,
    lateralVel: 0,
    nitro: 1,
    boosting: false,
    boostTimer: 0,
    lap: 0,
    nextCp: 0,
    cpPassed: 0,
    started: false,
    progress: 0,
    score: 0,
    trackIndex: 0,
    offroad: false,
    finished: false,
    finishTime: 0,
    lapStart: 0,
    bestLap: null,
    rank: 1,
    drift: 0,
    shake: 0,
    steerVis: 0,
    wheelSpin: 0,
    collisionFlash: 0,
    y: 0,
  };
}

function Turntable({ car, spin }: { car: CarRuntime; spin: number }) {
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current += dt;
    car.heading = t.current * spin;
    car.wheelSpin += dt * 6;
    car.pos.y = Math.sin(t.current * 1.4) * 0.06;
  });
  return null;
}

export function ShowroomCanvas({
  spec,
  color,
  spin = 0.5,
  className,
}: {
  spec: CarSpec;
  color: string;
  spin?: number;
  className?: string;
}) {
  const car = useMemo(() => makeShowCar(spec, true), [spec]);
  return (
    <div className={className}>
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [4.6, 2.4, 6.2], fov: 42 }}
      gl={{ antialias: true }}
    >
      <color attach="background" args={["#070912"]} />
      <fog attach="fog" args={["#070912", 12, 34]} />
      <ambientLight intensity={0.5} />
      <hemisphereLight args={["#4b6bff", "#08101c", 0.8]} />
      <spotLight position={[6, 10, 6]} angle={0.7} intensity={220} color="#9fd8ff" penumbra={0.8} />
      <spotLight position={[-7, 6, -5]} angle={0.8} intensity={160} color={color} penumbra={0.9} />
      <Turntable car={car} spin={spin} />
      <CarModel car={car} playerColor={color} shadows={false} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <circleGeometry args={[6, 48]} />
        <meshStandardMaterial color="#0b1020" metalness={0.9} roughness={0.25} />
      </mesh>
      <gridHelper args={[40, 40, color, "#16203a"]} position={[0, -0.01, 0]} />
    </Canvas>
    </div>
  );
}
