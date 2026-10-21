import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, Lock, User, Phone, Users, Check } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/recorte/AuthShell";
import { Field, GoldButton } from "@/components/recorte/ui";
import { signup } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/cadastro")({
  head: () => ({
    meta: [
      { title: "Crie sua conta — Recorte" },
      { name: "description", content: "Comece grátis no plano Free do Recorte e evolua quando quiser." },
      { property: "og:title", content: "Crie sua conta — Recorte" },
      { property: "og:description", content: "Comece grátis no plano Free e evolua quando quiser." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Signup,
});

function Signup() {
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", whatsapp: "", email: "", password: "" });
  const [mode, setMode] = useState<"solo" | "team">("solo");
  const [terms, setTerms] = useState(true);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.password.length < 8) { toast.error("A senha precisa ter no mínimo 8 caracteres."); return; }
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
    <button type="button" onClick={() => setMode(v)} className={cn("relative flex min-h-16 items-center gap-3 rounded-xl border-2 p-3 text-left text-sm", mode === v ? "border-foreground" : "border-border")}>
      {icon}<span>{label}</span>
      {mode === v && <span className="absolute -top-2 -right-2 rounded-full bg-foreground p-0.5 text-background"><Check className="h-3 w-3" /></span>}
    </button>
  );
  return (
    <AuthShell title={<>Todo mês,<br />um recorte.</>} mobileTitle="Comece grátis." subtitle="Comece no plano Free e evolua quando quiser.">
      <h2 className="text-3xl font-bold md:text-center">Crie sua conta</h2>
      <p className="mt-1 text-muted-foreground md:text-center">Preencha os dados abaixo para começar.</p>
      {sent ? <p role="status" className="mt-5 rounded-lg bg-accent p-4">Confira seu e-mail e clique no link para confirmar sua conta. Depois, entre para configurar sua barbearia.</p> : <form onSubmit={submit} className="mt-5 space-y-3">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Seu nome" icon={<User />} required placeholder="Como você se chama?" value={f.name} onChange={set("name")} />
          <Field label="WhatsApp" icon={<Phone />} required placeholder="(00) 00000-0000" value={f.whatsapp} onChange={set("whatsapp")} />
          <Field label="E-mail" icon={<Mail />} type="email" required placeholder="seu@email.com" value={f.email} onChange={set("email")} />
          <Field label="Senha" icon={<Lock />} password required placeholder="Mínimo de 8 caracteres" value={f.password} onChange={set("password")} />
        </div>
        <p className="text-sm">Como você trabalha?</p>
        <div className="grid grid-cols-2 gap-3">
          {opt("solo", <User className="h-5 w-5 shrink-0" />, "Sou barbeiro autônomo")}
          {opt("team", <Users className="h-5 w-5 shrink-0" />, "Tenho uma barbearia com equipe")}
        </div>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="h-4 w-4 accent-foreground" />
          <span>Li e aceito os <u>Termos de uso</u> e a <u>Política de Privacidade</u>.</span>
        </label>
        <GoldButton type="submit" disabled={busy} className="w-full">{busy ? "Criando conta…" : "Criar conta"}</GoldButton>
      </form>}
      <p className="mt-4 text-center text-muted-foreground">Já tem conta? <Link to="/" className="font-bold text-foreground underline">Entrar</Link></p>
    </AuthShell>
  );
}
