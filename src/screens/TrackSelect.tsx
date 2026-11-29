import { miniPath } from "../game/track";
import { NeonButton } from "../components/ui-kit/NeonButton";
import { useGame } from "../game/store";

export function TrackSelect() {
  const go = useGame((s) => s.go);
  const { d } = miniPath(260);

  return (
    <div className="flex h-full flex-col bg-background">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <h2 className="font-display text-xl font-black tracking-[0.3em]">TRACK SELECT</h2>
        <div className="w-40">
          <NeonButton variant="ghost" onClick={() => go("menu")}>
            Back
          </NeonButton>
        </div>
      </header>
      <div className="flex flex-1 items-center justify-center gap-10 px-10">
        <div className="rounded-2xl border border-primary/40 bg-black/50 p-6 shadow-[0_0_60px_-20px_var(--color-primary)]">
          <svg width={260} height={260}>
            <path d={d} fill="none" stroke="rgba(34,211,238,0.25)" strokeWidth="14" />
            <path d={d} fill="none" stroke="#22d3ee" strokeWidth="2" />
          </svg>
        </div>
        <div className="max-w-md">
          <div className="font-mono text-[10px] tracking-[0.4em] text-primary">TRACK 01</div>
          <h3 className="font-display text-4xl font-black tracking-wide">NEON CIRCUIT</h3>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            A futuristic night loop through a glowing skyline: long straights, a tight hairpin,
            elevation changes over the bridge, and an S-curve run to the finish. 12 checkpoints, 3
            laps, boost gates on every sector.
          </p>
          <div className="mt-5 grid grid-cols-3 gap-3 font-mono text-[11px]">
            {[
              ["LENGTH", "1.6 KM"],
              ["LAPS", "3"],
              ["TIME", "NIGHT"],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                <div className="text-[9px] tracking-[0.25em] text-muted-foreground">{k}</div>
                <div className="text-base text-foreground">{v}</div>
              </div>
            ))}
          </div>
          <div className="mt-6 w-56">
            <NeonButton onClick={() => go("cars")}>Choose Cars</NeonButton>
          </div>
        </div>
      </div>
    </div>
  );
}
