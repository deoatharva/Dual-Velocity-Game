import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CarModel } from "./CarModel";
import { TrackWorld } from "./TrackWorld";
import { stepRace, type RaceRuntime } from "../../game/engine";
import { PLAYER_COLORS } from "../../game/config";
import type { Settings } from "../../game/store";

const _off = new THREE.Vector3();
const _look = new THREE.Vector3();
const _fwd = new THREE.Vector3();

function updateCamera(
  cam: THREE.PerspectiveCamera,
  car: RaceRuntime["cars"][number],
  dt: number,
  shakeOn: boolean,
) {
  _fwd.set(Math.sin(car.heading), 0, Math.cos(car.heading));
  const ratio = THREE.MathUtils.clamp(Math.abs(car.speed) / car.spec.topSpeed, 0, 1.4);

  _off.copy(car.pos).addScaledVector(_fwd, -10.5 - ratio * 1.5);
  _off.y = car.pos.y + 4.4;
  cam.position.lerp(_off, 1 - Math.exp(-6 * dt));

  _look.copy(car.pos).addScaledVector(_fwd, 9);
  _look.y = car.pos.y + 1.5;
  cam.lookAt(_look);

  const targetFov = 62 + ratio * 12 + (car.boosting ? 8 : 0);
  cam.fov += (targetFov - cam.fov) * (1 - Math.exp(-5 * dt));

  if (shakeOn && car.shake > 0.01) {
    const s = car.shake * 0.35;
    cam.position.x += (Math.random() - 0.5) * s;
    cam.position.y += (Math.random() - 0.5) * s;
    cam.rotation.z += (Math.random() - 0.5) * car.shake * 0.03;
  }
  cam.updateProjectionMatrix();
}

function SceneContent({
  race,
  settings,
  pausedRef,
  onFinish,
}: {
  race: RaceRuntime;
  settings: Settings;
  pausedRef: React.RefObject<boolean>;
  onFinish: (r: RaceRuntime) => void;
}) {
  const { gl, scene, size, camera } = useThree();

  const cams = useMemo(() => {
    const a = new THREE.PerspectiveCamera(62, 1, 0.5, 2200);
    const b = new THREE.PerspectiveCamera(62, 1, 0.5, 2200);
    return [a, b] as [THREE.PerspectiveCamera, THREE.PerspectiveCamera];
  }, []);

  useEffect(() => {
    const aspect = size.width / (size.height / 2);
    cams.forEach((c) => {
      c.aspect = aspect;
      c.updateProjectionMatrix();
    });
  }, [cams, size]);

  useEffect(() => {
    gl.autoClear = false;
    return () => {
      gl.autoClear = true;
      gl.setScissorTest(false);
    };
  }, [gl]);

  // simulation + cameras
  useFrame((_, dt) => {
    if (pausedRef.current) return;
    stepRace(race, dt, { onFinish });
    updateCamera(cams[0], race.cars[0], Math.min(dt, 0.05), settings.cameraShake);
    updateCamera(cams[1], race.cars[1], Math.min(dt, 0.05), settings.cameraShake);
  }, 1);

  // split-screen render
  useFrame(() => {
    const w = size.width;
    const h = Math.floor(size.height / 2);
    gl.setScissorTest(true);
    gl.setViewport(0, h, w, size.height - h);
    gl.setScissor(0, h, w, size.height - h);
    gl.clear(true, true, false);
    gl.render(scene, cams[0]);

    gl.setViewport(0, 0, w, h);
    gl.setScissor(0, 0, w, h);
    gl.clear(true, true, false);
    gl.render(scene, cams[1]);
    gl.setScissorTest(false);
  }, 2);

  useEffect(() => {
    // keep default camera out of the way
    camera.position.set(0, 200, 0);
  }, [camera]);

  const shadows = settings.quality === "HIGH";

  return (
    <>
      <color attach="background" args={["#05060d"]} />
      <fog attach="fog" args={["#070a16", 60, 420]} />
      <hemisphereLight args={["#3a4c86", "#0d1220", 1.1]} />
      <ambientLight intensity={0.75} />
      <directionalLight
        position={[80, 120, -60]}
        intensity={0.55}
        color="#8fb4ff"
        castShadow={shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-120}
        shadow-camera-right={120}
        shadow-camera-top={120}
        shadow-camera-bottom={-120}
      />
      <Stars />
      <TrackWorld quality={settings.quality} race={race} />
      {race.cars.map((car, i) => (
        <CarModel key={i} car={car} playerColor={PLAYER_COLORS[i]} shadows={shadows} />
      ))}
    </>
  );
}

function Stars() {
  const geo = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i < 900; i++) {
      const a = Math.random() * Math.PI * 2;
      const y = 120 + Math.random() * 600;
      const r = 900 + Math.random() * 400;
      pts.push(Math.cos(a) * r, y, Math.sin(a) * r);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <points geometry={geo}>
      <pointsMaterial size={3} color="#9fd8ff" sizeAttenuation transparent opacity={0.8} />
    </points>
  );
}

export function RaceCanvas({
  race,
  settings,
  pausedRef,
  onFinish,
}: {
  race: RaceRuntime;
  settings: Settings;
  pausedRef: React.RefObject<boolean>;
  onFinish: (r: RaceRuntime) => void;
}) {
  const dpr: [number, number] =
    settings.quality === "LOW" ? [0.6, 1] : settings.quality === "MEDIUM" ? [1, 1.25] : [1, 1.75];
  return (
    <Canvas
      className="absolute inset-0"
      shadows={settings.quality === "HIGH"}
      dpr={dpr}
      gl={{ antialias: settings.quality !== "LOW", powerPreference: "high-performance" }}
      camera={{ position: [0, 200, 0], fov: 60 }}
    >
      <SceneContent race={race} settings={settings} pausedRef={pausedRef} onFinish={onFinish} />
    </Canvas>
  );
}
