import * as THREE from "three";
import { CARS, CHECKPOINT_COUNT, RACE_LAPS, type CarSpec } from "./config";
import { PICKUPS, halfWidth, locate, samples, startTransform } from "./track";
import { audio } from "./audio";
import { readInput } from "./input";
import type { Idx } from "../types/idx";

export interface CarRuntime {
  index: 0 | 1;
  spec: CarSpec;
  pos: THREE.Vector3;
  heading: number;
  speed: number;
  lateralVel: number;
  nitro: number; // 0..1
  boosting: boolean;
  boostTimer: number;
  lap: number; // completed laps
  nextCp: number;
  cpPassed: number;
  started: boolean;
  progress: number; // 0..1 within lap
  score: number;
  trackIndex: number;
  offroad: boolean;
  finished: boolean;
  finishTime: number;
  lapStart: number;
  bestLap: number | null;
  rank: 1 | 2;
  drift: number;
  shake: number;
  steerVis: number;
  wheelSpin: number;
  collisionFlash: number;
  y: number;
}

export interface RaceEvent {
  id: number;
  player: 0 | 1 | null;
  text: string;
  t: number;
}

export interface RaceRuntime {
  phase: "countdown" | "racing" | "finished";
  countdown: number;
  time: number;
  cars: [CarRuntime, CarRuntime];
  pickups: Idx<{ taken: boolean; respawn: number }>;
  events: RaceEvent[];
  finishOrder: (0 | 1)[];
  lastCountdownBeep: number;
  finalLapAnnounced: [boolean, boolean];
}

let eventId = 0;

function makeCar(i: 0 | 1, specIndex: number): CarRuntime {
  const spec = CARS[specIndex % CARS.length];
  const st = startTransform(i);
  return {
    index: i,
    spec,
    pos: st.pos.clone(),
    heading: st.heading,
    speed: 0,
    lateralVel: 0,
    nitro: 0.5,
    boosting: false,
    boostTimer: 0,
    lap: 0,
    nextCp: 0,
    cpPassed: 0,
    started: false,
    progress: st.index / samples.length,
    score: 0,
    trackIndex: st.index,
    offroad: false,
    finished: false,
    finishTime: 0,
    lapStart: 0,
    bestLap: null,
    rank: (i + 1) as 1 | 2,
    drift: 0,
    shake: 0,
    steerVis: 0,
    wheelSpin: 0,
    collisionFlash: 0,
    y: st.pos.y,
  };
}

export function createRace(carPicks: [number, number]): RaceRuntime {
  return {
    phase: "countdown",
    countdown: 3.999,
    time: 0,
    cars: [makeCar(0, carPicks[0]), makeCar(1, carPicks[1])],
    pickups: PICKUPS.map(() => ({ taken: false, respawn: 0 })),
    events: [],
    finishOrder: [],
    lastCountdownBeep: -1,
    finalLapAnnounced: [false, false],
  };
}

export function pushEvent(race: RaceRuntime, text: string, player: 0 | 1 | null) {
  race.events.push({ id: ++eventId, text, player, t: race.time });
  if (race.events.length > 6) race.events.shift();
}

const _fwd = new THREE.Vector3();
const _tmp = new THREE.Vector3();

export function stepRace(
  race: RaceRuntime,
  dtRaw: number,
  opts: { onFinish: (r: RaceRuntime) => void },
) {
  const dt = Math.min(dtRaw, 0.05);

  if (race.phase === "countdown") {
    race.countdown -= dt;
    const n = Math.ceil(race.countdown - 1);
    if (n !== race.lastCountdownBeep && n >= 0) {
      race.lastCountdownBeep = n;
      audio.countdown(n);
    }
    if (race.countdown <= 0) {
      race.phase = "racing";
      race.countdown = 0;
      pushEvent(race, "GO!", null);
    }
  } else if (race.phase === "racing") {
    race.time += dt;
  }

  const driving = race.phase !== "countdown";

  for (const car of race.cars) {
    const input = driving && !car.finished ? readInput(car.index) : { throttle: 0, steer: 0, nitro: false };
    const spec = car.spec;

    // --- nitro ---
    if (input.nitro && car.nitro > 0.02 && !car.finished) {
      car.boosting = true;
      car.nitro = Math.max(0, car.nitro - dt * 0.35);
      if (car.boostTimer <= 0) audio.boost();
      car.boostTimer = 0.4;
    } else {
      car.boosting = false;
      car.nitro = Math.min(1, car.nitro + dt * 0.045);
    }
    car.boostTimer = Math.max(0, car.boostTimer - dt);

    // --- longitudinal ---
    const info = locate(car.pos, car.trackIndex);
    car.trackIndex = info.index;
    const absLat = Math.abs(info.lateral);
    car.offroad = absLat > halfWidth;

    const boostMul = car.boosting ? 1.45 : 1;
    const gripMul = car.offroad ? 0.55 : 1;
    const maxSpeed = spec.topSpeed * boostMul * (car.offroad ? 0.55 : 1);

    if (input.throttle > 0) {
      car.speed += spec.accel * boostMul * gripMul * dt;
    } else if (input.throttle < 0) {
      car.speed -= (car.speed > 0 ? 46 : 16) * dt;
    }
    // drag / rolling resistance (frame-rate independent)
    car.speed *= Math.exp(-(car.offroad ? 1.6 : 0.55) * dt);
    car.speed = THREE.MathUtils.clamp(car.speed, -18, maxSpeed);

    // --- steering ---
    const speedFactor = THREE.MathUtils.clamp(Math.abs(car.speed) / 20, 0, 1);
    const turn = input.steer * spec.handling * speedFactor * (car.offroad ? 0.7 : 1);
    car.heading += turn * dt * (car.speed < 0 ? -1 : 1);
    car.steerVis += (input.steer - car.steerVis) * (1 - Math.exp(-12 * dt));
    car.drift +=
      (Math.abs(turn) * speedFactor * (Math.abs(car.speed) > spec.topSpeed * 0.55 ? 1 : 0.2) -
        car.drift) *
      (1 - Math.exp(-6 * dt));

    // --- integrate ---
    _fwd.set(Math.sin(car.heading), 0, Math.cos(car.heading));
    car.pos.addScaledVector(_fwd, car.speed * dt);
    car.wheelSpin += car.speed * dt * 1.4;

    // --- barriers ---
    const after = locate(car.pos, car.trackIndex);
    car.trackIndex = after.index;
    const limit = halfWidth + 3.2;
    if (Math.abs(after.lateral) > limit) {
      const over = Math.abs(after.lateral) - limit;
      const dir = Math.sign(after.lateral);
      car.pos.addScaledVector(after.side, -dir * over * 1.02);
      car.speed *= 0.72;
      car.shake = Math.min(1, car.shake + 0.35);
      car.collisionFlash = 0.3;
      if (Math.abs(car.speed) > 12) audio.collide();
    }

    // --- ground height ---
    car.y += (after.height + 0.45 - car.y) * (1 - Math.exp(-10 * dt));
    car.pos.y = car.y;

    // --- lap / checkpoints ---
    const prog = after.index / samples.length;
    const cp = Math.floor(prog * CHECKPOINT_COUNT) % CHECKPOINT_COUNT;
    if (!car.finished && cp === car.nextCp) {
      if (cp === 0 && car.started) {
        const lapTime = race.time - car.lapStart;
        car.lapStart = race.time;
        if (lapTime > 5 && (car.bestLap === null || lapTime < car.bestLap)) car.bestLap = lapTime;
        car.lap += 1;
        car.cpPassed = 0;
        if (car.lap >= RACE_LAPS) {
          car.finished = true;
          car.finishTime = race.time;
          race.finishOrder.push(car.index);
          audio.lap();
          pushEvent(race, `PLAYER ${car.index + 1} FINISHED!`, car.index);
        } else {
          audio.lap();
          pushEvent(race, `LAP ${car.lap + 1}/${RACE_LAPS}`, car.index);
          if (car.lap === RACE_LAPS - 1 && !race.finalLapAnnounced[car.index]) {
            race.finalLapAnnounced[car.index] = true;
            pushEvent(race, "FINAL LAP!", car.index);
          }
        }
        car.nextCp = 1;
      } else {
        car.cpPassed += 1;
        car.nextCp = (cp + 1) % CHECKPOINT_COUNT;
        if (cp >= 1) car.started = true;
      }
    }
    car.progress = prog;
    car.score = car.lap + prog;

    // --- shake decay ---
    car.shake *= Math.exp(-4 * dt);
    car.collisionFlash = Math.max(0, car.collisionFlash - dt);
    if (car.boosting) car.shake = Math.max(car.shake, 0.18);

    audio.updateEngine(
      car.index,
      THREE.MathUtils.clamp(Math.abs(car.speed) / spec.topSpeed, 0, 1),
      car.boosting,
    );
  }

  // --- car vs car ---
  const [a, b] = race.cars;
  _tmp.copy(b.pos).sub(a.pos);
  _tmp.y = 0;
  const d = _tmp.length();
  if (d < 3.4 && d > 0.0001) {
    _tmp.multiplyScalar(1 / d);
    const push = (3.4 - d) * 0.55;
    a.pos.addScaledVector(_tmp, -push);
    b.pos.addScaledVector(_tmp, push);
    a.speed *= 0.93;
    b.speed *= 0.93;
    a.shake = Math.min(1, a.shake + 0.2);
    b.shake = Math.min(1, b.shake + 0.2);
    a.collisionFlash = b.collisionFlash = 0.25;
    if (Math.abs(a.speed - b.speed) > 8) audio.collide();
  }

  // --- pickups ---
  race.pickups.forEach((p, i) => {
    if (p.taken) {
      p.respawn -= dt;
      if (p.respawn <= 0) p.taken = false;
      return;
    }
    for (const car of race.cars) {
      if (car.pos.distanceToSquared(PICKUPS[i].pos) < 12) {
        p.taken = true;
        p.respawn = 6;
        car.nitro = Math.min(1, car.nitro + 0.25);
        audio.pickup();
        pushEvent(race, "+25% NITRO", car.index);
        break;
      }
    }
  });

  // --- ranking ---
  const prevRank = race.cars.map((c) => c.rank);
  const leader = a.score >= b.score ? a : b;
  const other = leader === a ? b : a;
  leader.rank = 1;
  other.rank = 2;
  if (race.phase === "racing" && prevRank[leader.index] === 2) {
    pushEvent(race, `PLAYER ${leader.index + 1} TAKES THE LEAD!`, leader.index);
  }

  if (race.phase === "racing" && race.cars.every((c) => c.finished)) {
    race.phase = "finished";
    opts.onFinish(race);
  }
}
