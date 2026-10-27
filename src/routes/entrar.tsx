import { pageIdentity } from "@/lib/seo";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Mail, Lock } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/recorte/AuthShell";
import { Field, GoldButton } from "@/components/recorte/ui";
import { getState, login, useUser } from "@/lib/store";

export const Route = createFileRoute("/entrar")({
  staticData: { sitemap: true },
  head: () => ({
    links: pageIdentity("/entrar").links,
    meta: [...pageIdentity("/entrar").meta,
      { title: "Entrar — Recorte" },
      { name: "description", content: "Acesse a agenda, os clientes e o dinheiro da sua barbearia." },
      { property: "og:title", content: "Entrar — Recorte" },
      { property: "og:description", content: "Agenda, clientes e dinheiro da sua barbearia, no celular e no computador." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Login,
});

function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const user = useUser();
  useEffect(() => { if (user) void nav({ to: user.onboarded ? "/inicio" : "/onboarding" }); }, [user, nav]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const err = await login(email, pw).catch(() => "Não foi possível entrar. Tente novamente.");
    setBusy(false);
    if (err) { toast.error(err); return; }
    const s = getState();
    const u = s.users.find((x) => x.email === s.sessionEmail);
    nav({ to: u?.onboarded ? "/inicio" : "/onboarding" });
  };
  return (
    <AuthShell
      title={<>Todo mês,<br />um recorte.</>}
      subtitle="Agenda, clientes e dinheiro da sua barbearia, no celular e no computador."
    >
      <h2 className="text-3xl font-bold">Entre no Recorte</h2>
      <p className="mt-1 text-muted-foreground">Acesse sua agenda e seus clientes.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field label="E-mail" icon={<Mail />} type="email" required placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Senha" icon={<Lock />} password required placeholder="••••••" value={pw} onChange={(e) => setPw(e.target.value)} />
        <div className="text-right"><Link to="/esqueci-senha" className="text-sm underline underline-offset-2">Esqueci minha senha</Link></div>
        <GoldButton type="submit" disabled={busy} className="w-full">{busy ? "Entrando…" : "Entrar"}</GoldButton>
        <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground"><Lock className="h-3.5 w-3.5" />Conexão segura — seus dados nunca são compartilhados.</p>
      </form>
      <p className="mt-5 text-center text-muted-foreground">Ainda não tem conta? <Link to="/cadastro" className="font-bold text-foreground underline">Criar conta grátis</Link></p>
    </AuthShell>
  );
}
