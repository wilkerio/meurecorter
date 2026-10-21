import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, ArrowLeft, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/recorte/AuthShell";
import { Field, GoldButton } from "@/components/recorte/ui";

export const Route = createFileRoute("/esqueci-senha")({
  head: () => ({
    meta: [
      { title: "Esqueceu a senha? — Recorte" },
      { name: "description", content: "Receba um link para criar uma nova senha no Recorte." },
      { property: "og:title", content: "Esqueceu a senha? — Recorte" },
      { property: "og:description", content: "Receba um link para criar uma nova senha." },
    ],
  }),
  component: Forgot,
});

function Forgot() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <AuthShell title={<>Todo mês,<br />um recorte.</>} subtitle="Agenda, clientes e dinheiro da sua barbearia, no celular e no computador.">
      <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm"><ArrowLeft className="h-4 w-4" />Voltar para o login</Link>
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-gold bg-accent"><LockKeyhole className="h-7 w-7" /></div>
        <h2 className="mt-4 text-2xl font-bold">Esqueceu a senha?</h2>
        <p className="mt-1 text-muted-foreground">Sem problema. Digite seu e-mail e enviaremos um link para você criar uma nova senha.</p>
      </div>
      {sent ? (
        <p className="mt-6 rounded-xl bg-accent p-4 text-center text-sm">Se existir uma conta para <b>{email}</b>, você vai receber o link em instantes.</p>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); toast.success("Link enviado!"); }} className="mt-6 space-y-4">
          <Field label="E-mail" icon={<Mail />} type="email" required placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <GoldButton type="submit" className="w-full">Enviar link</GoldButton>
        </form>
      )}
      <p className="mt-5 text-center text-muted-foreground">Lembrou a senha? <Link to="/" className="font-bold text-foreground underline">Entrar</Link></p>
    </AuthShell>
  );
}
