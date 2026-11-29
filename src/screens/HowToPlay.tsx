import { CONTROLS, PLAYER_COLORS, RACE_LAPS } from "../game/config";
import { NeonButton } from "../components/ui-kit/NeonButton";
import { useGame } from "../game/store";

function Key({ children, color }: { children: string; color: string }) {
  return (
    <span
      className="inline-flex min-w-11 items-center justify-center rounded-md border px-3 py-2 font-mono text-xs tracking-widest"
      style={{ borderColor: color, color, boxShadow: `0 0 14px -4px ${color}` }}
    >
      {children}
    </span>
  );
}

export function HowToPlay() {
  const back = useGame((s) => s.back);
  const go = useGame((s) => s.go);
  return (
    <div className="flex h-full flex-col bg-background">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <h2 className="font-display text-xl font-black tracking-[0.3em]">HOW TO PLAY</h2>
        <div className="w-40">
          <NeonButton variant="ghost" onClick={back}>
            Back
          </NeonButton>
        </div>
      </header>
      <div className="flex flex-1 items-center justify-center gap-12 px-10">
        {[0, 1].map((p) => (
          <div
            key={p}
            className="w-80 rounded-2xl border border-white/10 bg-black/40 p-6 backdrop-blur"
          >
            <div
              className="mb-4 font-display text-lg font-black tracking-[0.3em]"
              style={{ color: PLAYER_COLORS[p] }}
            >
              PLAYER {p + 1}
            </div>
            <div className="space-y-3">
              {CONTROLS.map((c) => (
                <div key={c.label} className="flex items-center justify-between">
                  <span className="font-mono text-[11px] tracking-[0.2em] text-muted-foreground">
                    {c.label}
                  </span>
                  <Key color={PLAYER_COLORS[p]}>{p === 0 ? c.p1 : c.p2}</Key>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <footer className="border-t border-white/10 px-10 py-6 text-center">
        <p className="mx-auto max-w-2xl text-sm text-muted-foreground">
          Complete {RACE_LAPS} laps through every checkpoint. Grab the glowing boost gates to refill
          nitro, avoid the barriers, and use nitro strategically on the long straights. The first
          driver across the line wins. Press <b className="text-foreground">ESC</b> to pause,{" "}
          <b className="text-foreground">F3</b> for the debug overlay.
        </p>
        <div className="mx-auto mt-5 w-56">
          <NeonButton onClick={() => go("cars")}>Race Now</NeonButton>
        </div>
      </footer>
    </div>
  );
}
