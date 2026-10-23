import { useState, type ReactNode, type InputHTMLAttributes, type ButtonHTMLAttributes } from "react";
import { Eye, EyeOff, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 44" className={className} aria-hidden>
      <path d="M2 2h20c9 0 15 5 15 13 0 6-3 10-8 12l10 15H27l-9-13h-4v13H2z" fill="currentColor" />
      <path d="M2 26 L36 12 L36 17 L14 27 v15 H2z" className="fill-gold" />
      <path d="M14 13h8c3 0 5 1 5 4" fill="none" />
    </svg>
  );
}

export function Logo({ withText = true, className }: { withText?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 text-ink-foreground", className)}>
      <LogoMark className="h-9 w-8" />
      {withText && <span className="font-display text-2xl font-bold tracking-wide">RECORTE</span>}
    </div>
  );
}

export function Field({ label, icon, password, className, ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: string; icon?: ReactNode; password?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <label className={cn("block", className)}>
      {label && <span className="mb-1.5 block text-sm font-medium text-foreground">{label}</span>}
      <span className="flex h-12 items-center gap-2.5 rounded-xl border-2 border-border/60 bg-field px-3.5 transition-colors focus-within:border-gold focus-within:bg-card focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--gold)_18%,transparent)]">
        {icon && <span className="shrink-0 text-muted-foreground [&_svg]:h-[18px] [&_svg]:w-[18px]">{icon}</span>}
        <input
          {...props}
          type={password ? (show ? "text" : "password") : props.type}
          className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground/70 md:text-[15px]"
        />
        {password && (
          <button type="button" onClick={() => setShow(!show)} aria-label="Mostrar senha" className="shrink-0 text-muted-foreground hover:text-foreground">
            {show ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
          </button>
        )}
      </span>
    </label>
  );
}

export function passwordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

export function PasswordStrengthMeter({ password }: { password: string }) {
  if (!password) return null;
  const score = passwordStrength(password);
  const labels = ["Fraca", "Razoável", "Boa", "Forte"];
  const colors = ["bg-destructive", "bg-warning", "bg-gold", "bg-success"];
  const idx = Math.max(0, Math.min(score, 4) - 1);
  return (
    <div className="mt-1.5">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn("h-1 flex-1 rounded-full transition-colors", i <= idx ? colors[idx] : "bg-muted")} />
        ))}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Senha {labels[idx]}</p>
    </div>
  );
}

export function GoldButton({ children, className, arrow = true, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { arrow?: boolean }) {
  return (
    <button
      {...p}
      className={cn(
        "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-display text-base font-bold tracking-tight text-primary-foreground shadow-gold transition-all duration-150 hover:-translate-y-px hover:shadow-lg hover:brightness-105 active:translate-y-0 active:scale-[.98] disabled:translate-y-0 disabled:opacity-60 disabled:shadow-none",
        className,
      )}
    >
      {children}
      {arrow && <ChevronRight className="h-4 w-4" />}
    </button>
  );
}

export function OutlineButton({ children, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...p} className={cn("inline-flex h-10 items-center justify-center gap-2 rounded-lg border-2 border-foreground bg-card px-4 text-sm font-semibold transition-colors hover:bg-foreground hover:text-background", className)}>
      {children}
    </button>
  );
}

export function StatusPill({ kind, onDark }: { kind: "em_dia" | "atrasado" | "limite" | "concluido" | "confirmado" | "pix_pendente"; onDark?: boolean }) {
  const map = {
    em_dia: ["Em dia", "bg-success/10 text-success ring-1 ring-success/25", "bg-success text-white"],
    atrasado: ["Atrasado", "bg-destructive/10 text-destructive ring-1 ring-destructive/25", "bg-destructive text-white"],
    limite: ["Limite atingido", "bg-warning/15 text-foreground ring-1 ring-warning/40", "bg-gold text-ink"],
    concluido: ["Concluído", "bg-muted text-muted-foreground ring-1 ring-border", "bg-white/15 text-white ring-1 ring-white/20"],
    confirmado: ["Confirmado", "bg-success/10 text-success ring-1 ring-success/25", "bg-success text-white"],
    pix_pendente: ["Pix pendente", "bg-warning/15 text-foreground ring-1 ring-warning/40", "bg-gold text-ink"],
  } as const;
  const [t, light, dark] = map[kind];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap shadow-sm", onDark ? dark : light)}>
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
      {t}
    </span>
  );
}

export function Avatar({ name, dark }: { name: string; dark?: boolean }) {
  return (
    <span className={cn("inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ring-1 ring-black/5", dark ? "bg-gradient-to-br from-ink to-ink/80 text-ink-foreground" : "bg-gradient-to-br from-muted to-muted/70 text-foreground")}>
      {name[0]}
    </span>
  );
}

export function Sheet({ onClose, children, className }: { onClose: () => void; children: ReactNode; className?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink/60 md:items-center md:p-6" onClick={onClose}>
      <div className={cn("relative flex w-full flex-col overflow-auto bg-card md:max-h-[90vh] md:w-full md:max-w-3xl md:rounded-2xl", className)} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}
