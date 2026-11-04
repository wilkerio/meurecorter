import { pageIdentity } from "@/lib/seo";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, Lock, User, Phone, Users, Check } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/recorte/AuthShell";
import { Field, GoldButton, PasswordStrengthMeter } from "@/components/recorte/ui";
import { ShieldCheck } from "lucide-react";
import { signup } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/cadastro")({
  staticData: { sitemap: true },
  head: () => ({
    links: pageIdentity("/cadastro").links,
    meta: [...pageIdentity("/cadastro").meta,
      { title: "Crie sua conta — Recorte" },
      { name: "description", content: "Teste o Recorte por 7 dias grátis e escolha o plano que cabe na sua barbearia." },
      { property: "og:title", content: "Crie sua conta — Recorte" },
      { property: "og:description", content: "Teste 7 dias grátis e escolha o plano que cabe na sua barbearia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Signup,
});

function Signup() {
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", whatsapp: "", email: "", password: "" });
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mode, setMode] = useState<"solo" | "team">("solo");
  const [terms, setTerms] = useState(true);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.password.length < 8) { toast.error("A senha precisa ter no mínimo 8 caracteres."); return; }
    if (f.password !== confirmPassword) { toast.error("As senhas não coincidem."); return; }
    if (!terms) { toast.error("Aceite os termos para continuar."); return; }
    setBusy(true);
    try {
      const result = await signup({ ...f, mode });
      if (result.error) { toast.error(result.error); return; }
      if (result.confirmed) await nav({ to: "/onboarding" });
      else setSent(true);
    } catch { toast.error("Não foi possível criar sua conta. Tente novamente."); }
    finally { setBusy(false); }
  };
  const opt = (v: "solo" | "team", icon: React.ReactNode, label: string) => (
    <button
      type="button"
      onClick={() => setMode(v)}
      className={cn(
        "relative flex min-h-[4.5rem] items-center gap-3 rounded-xl border-2 p-3.5 text-left text-sm transition-all",
        mode === v ? "border-gold bg-accent shadow-[0_0_0_4px_color-mix(in_oklab,var(--gold)_14%,transparent)]" : "border-border/60 bg-field/40 hover:border-foreground/30",
      )}
    >
      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", mode === v ? "bg-gold text-ink" : "bg-muted text-muted-foreground")}>{icon}</span>
      <span className="leading-snug font-medium">{label}</span>
      {mode === v && <span className="absolute -top-2 -right-2 rounded-full bg-gold p-0.5 text-ink shadow-gold"><Check className="h-3 w-3" strokeWidth={3} /></span>}
    </button>
  );
  return (
    <AuthShell title={<>Todo mês,<br />um recorte.</>} mobileTitle="Teste 7 dias grátis." subtitle="Teste por 7 dias e escolha o plano que cabe na sua barbearia.">
      <span className="hidden text-xs font-bold tracking-[0.2em] text-gold uppercase md:block md:text-center">Comece agora</span>
      <h2 className="mt-1 text-3xl font-bold md:text-center">Crie sua conta</h2>
      <p className="mt-1 text-muted-foreground md:text-center">Preencha os dados abaixo para começar.</p>
      {sent ? <p role="status" className="mt-5 rounded-lg bg-accent p-4">Confira seu e-mail e clique no link para confirmar sua conta. Depois, entre para configurar sua barbearia.</p> : <form onSubmit={submit} className="mt-6 space-y-5">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Seu nome" icon={<User />} required autoComplete="off" placeholder="Seu nome" value={f.name} onChange={set("name")} />
          <Field label="WhatsApp" icon={<Phone />} required autoComplete="off" placeholder="(00) 00000-0000" value={f.whatsapp} onChange={set("whatsapp")} />
        </div>
        <Field label="E-mail" icon={<Mail />} type="email" required autoComplete="off" placeholder="seu@email.com" value={f.email} onChange={set("email")} />
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <Field label="Senha" icon={<Lock />} password required autoComplete="new-password" placeholder="Mín. 8 dígitos" value={f.password} onChange={set("password")} />
            <PasswordStrengthMeter password={f.password} />
          </div>
          <div>
            <Field
              label="Confirmar senha"
              icon={<Lock />}
              password
              required
              autoComplete="new-password"
              placeholder="Repita a senha"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            {confirmPassword && confirmPassword !== f.password
              ? <p className="mt-1.5 text-xs text-destructive">As senhas não coincidem</p>
              : confirmPassword && <p className="mt-1.5 text-xs text-success">Senhas conferem</p>}
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium text-foreground">Como você trabalha?</p>
          <div className="grid grid-cols-2 gap-3">
            {opt("solo", <User className="h-4 w-4" />, "Sou barbeiro autônomo")}
            {opt("team", <Users className="h-4 w-4" />, "Tenho uma barbearia com equipe")}
          </div>
        </div>
        <label className="flex items-start gap-2.5 text-xs text-muted-foreground">
          <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-gold" />
          <span>Li e aceito os <a className="font-medium text-foreground underline underline-offset-2">Termos de uso</a> e a <a className="font-medium text-foreground underline underline-offset-2">Política de Privacidade</a>.</span>
        </label>
        <GoldButton type="submit" disabled={busy} className="w-full">{busy ? "Criando conta…" : "Criar conta"}</GoldButton>
        <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5" />Seus dados ficam só na sua conta — nenhum outro barbeiro tem acesso.</p>
      </form>}
      <p className="mt-6 border-t border-border/60 pt-5 text-center text-muted-foreground">Já tem conta? <Link to="/entrar" className="font-bold text-foreground underline underline-offset-2">Entrar</Link></p>
    </AuthShell>
  );
}
