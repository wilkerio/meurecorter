import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, Lock } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/recorte/AuthShell";
import { Field, GoldButton } from "@/components/recorte/ui";
import { getState, login } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Entrar — Recorte" },
      { name: "description", content: "Acesse a agenda, os clientes e o dinheiro da sua barbearia." },
      { property: "og:title", content: "Entrar — Recorte" },
      { property: "og:description", content: "Agenda, clientes e dinheiro da sua barbearia, no celular e no computador." },
    ],
  }),
  component: Login,
});

function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = login(email, pw);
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
        <GoldButton type="submit" className="w-full">Entrar</GoldButton>
      </form>
      <p className="mt-5 text-center text-muted-foreground">Ainda não tem conta? <Link to="/cadastro" className="font-bold text-foreground underline">Criar conta grátis</Link></p>
      <p className="mt-3 text-center text-xs text-muted-foreground">Demo: rafael@recorte.com / 12345678</p>
    </AuthShell>
  );
}
