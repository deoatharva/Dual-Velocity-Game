import { NeonButton } from "../components/ui-kit/NeonButton";
import { useGame, type Settings } from "../game/store";
import { audio } from "../game/audio";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-white/5 py-3">
      <span className="font-mono text-[11px] tracking-[0.25em] text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => {
        audio.ui();
        onChange(!on);
      }}
      className={`h-6 w-14 rounded-full border transition-colors ${on ? "border-primary bg-primary/30" : "border-white/20 bg-white/5"}`}
    >
      <span
        className={`block h-4 w-4 rounded-full transition-transform ${on ? "translate-x-9 bg-primary" : "translate-x-1 bg-white/40"}`}
      />
    </button>
  );
}

function Slider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <input
      type="range"
      min={0}
      max={1}
      step={0.05}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="h-1.5 w-44 cursor-pointer appearance-none rounded-full bg-white/15 accent-[var(--color-primary)]"
    />
  );
}

export function SettingsScreen() {
  const s = useGame((st) => st.settings);
  const set = useGame((st) => st.setSettings);
  const back = useGame((st) => st.back);
  const stats = useGame((st) => st.stats);

  const patch = (p: Partial<Settings>) => {
    set(p);
    audio.applySettings({
      master: (p.master ?? s.master) * ((p.sfxOn ?? s.sfxOn) ? 1 : 1),
      music: (p.musicOn ?? s.musicOn) ? (p.music ?? s.music) : 0,
      sfx: (p.sfxOn ?? s.sfxOn) ? (p.sfx ?? s.sfx) : 0,
    });
  };

  return (
    <div className="flex h-full flex-col bg-background">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <h2 className="font-display text-xl font-black tracking-[0.3em]">SETTINGS</h2>
        <div className="w-40">
          <NeonButton variant="ghost" onClick={back}>
            Back
          </NeonButton>
        </div>
      </header>
      <div className="mx-auto w-full max-w-2xl flex-1 overflow-auto px-6 py-8">
        <h3 className="font-display text-sm tracking-[0.35em] text-primary">GRAPHICS</h3>
        <Row label="QUALITY">
          {(["LOW", "MEDIUM", "HIGH"] as const).map((q) => (
            <button
              key={q}
              onClick={() => {
                audio.ui();
                set({ quality: q });
              }}
              className={`border px-3 py-1 font-mono text-[10px] tracking-[0.2em] ${s.quality === q ? "border-primary text-primary" : "border-white/15 text-muted-foreground"}`}
            >
              {q}
            </button>
          ))}
        </Row>

        <h3 className="mt-8 font-display text-sm tracking-[0.35em] text-primary">AUDIO</h3>
        <Row label="MASTER VOLUME">
          <Slider value={s.master} onChange={(v) => patch({ master: v })} />
        </Row>
        <Row label="MUSIC">
          <Toggle on={s.musicOn} onChange={(v) => patch({ musicOn: v })} />
          <Slider value={s.music} onChange={(v) => patch({ music: v })} />
        </Row>
        <Row label="SFX">
          <Toggle on={s.sfxOn} onChange={(v) => patch({ sfxOn: v })} />
          <Slider value={s.sfx} onChange={(v) => patch({ sfx: v })} />
        </Row>

        <h3 className="mt-8 font-display text-sm tracking-[0.35em] text-primary">GAMEPLAY</h3>
        <Row label="CAMERA SHAKE">
          <Toggle on={s.cameraShake} onChange={(v) => set({ cameraShake: v })} />
        </Row>
        <Row label="SCREEN EFFECTS">
          <Toggle on={s.screenEffects} onChange={(v) => set({ screenEffects: v })} />
        </Row>

        <h3 className="mt-8 font-display text-sm tracking-[0.35em] text-primary">CAREER STATS</h3>
        <div className="mt-3 grid grid-cols-3 gap-3 font-mono text-xs">
          <div className="rounded-lg border border-white/10 bg-white/5 p-3">
            P1 WINS <b className="block text-lg text-foreground">{stats.p1Wins}</b>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-3">
            P2 WINS <b className="block text-lg text-foreground">{stats.p2Wins}</b>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-3">
            RACES <b className="block text-lg text-foreground">{stats.races}</b>
          </div>
        </div>
      </div>
    </div>
  );
}
