const keys = new Set<string>();
let installed = false;

const BLOCKED = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
  "Enter",
  "Tab",
  "F3",
]);

export function installInput() {
  if (installed || typeof window === "undefined") return () => {};
  installed = true;
  const down = (e: KeyboardEvent) => {
    keys.add(e.code);
    if (BLOCKED.has(e.code)) e.preventDefault();
  };
  const up = (e: KeyboardEvent) => keys.delete(e.code);
  const blur = () => keys.clear();
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", blur);
  return () => {
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
    window.removeEventListener("blur", blur);
    installed = false;
  };
}

export const isDown = (code: string) => keys.has(code);
export const clearKeys = () => keys.clear();

export interface PlayerInput {
  throttle: number;
  steer: number;
  nitro: boolean;
}

export function readInput(player: 0 | 1): PlayerInput {
  if (player === 0) {
    return {
      throttle: (isDown("KeyW") ? 1 : 0) - (isDown("KeyS") ? 1 : 0),
      steer: (isDown("KeyA") ? 1 : 0) - (isDown("KeyD") ? 1 : 0),
      nitro: isDown("ShiftLeft") || isDown("ShiftRight"),
    };
  }
  return {
    throttle: (isDown("ArrowUp") ? 1 : 0) - (isDown("ArrowDown") ? 1 : 0),
    steer: (isDown("ArrowLeft") ? 1 : 0) - (isDown("ArrowRight") ? 1 : 0),
    nitro: isDown("Enter") || isDown("NumpadEnter"),
  };
}
