import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { audio } from "../../game/audio";

interface Props {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "danger";
  className?: string;
  disabled?: boolean;
}

export function NeonButton({
  children,
  onClick,
  variant = "primary",
  className = "",
  disabled,
}: Props) {
  const styles: Record<string, string> = {
    primary:
      "border-primary/70 text-primary shadow-[0_0_18px_-4px_var(--color-primary)] hover:bg-primary/15",
    ghost: "border-white/15 text-foreground/80 hover:border-white/40 hover:bg-white/5",
    danger: "border-destructive/70 text-destructive hover:bg-destructive/15",
  };
  return (
    <motion.button
      {...(disabled ? {} : { whileHover: { scale: 1.035, x: 4 }, whileTap: { scale: 0.97 } })}
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        audio.ui();
        onClick?.();
      }}
      className={`group relative w-full overflow-hidden border-l-2 bg-black/40 px-6 py-3 text-left font-display text-sm tracking-[0.28em] uppercase backdrop-blur-md transition-colors disabled:opacity-40 ${styles[variant]} ${className}`}
    >
      <span className="relative z-10">{children}</span>
      <span className="absolute inset-y-0 left-0 w-0 bg-gradient-to-r from-white/10 to-transparent transition-all duration-300 group-hover:w-full" />
    </motion.button>
  );
}

export function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 font-mono text-[10px] tracking-[0.2em] text-muted-foreground">
        {label}
      </span>
      <div className="flex gap-1">
        {Array.from({ length: 10 }).map((_, i) => (
          <span
            key={i}
            className="h-3 w-2.5 skew-x-[-18deg] rounded-[1px]"
            style={{
              background: i < value ? color : "rgba(255,255,255,0.09)",
              boxShadow: i < value ? `0 0 8px ${color}` : undefined,
            }}
          />
        ))}
      </div>
    </div>
  );
}
