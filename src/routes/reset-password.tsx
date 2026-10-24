import { pageIdentity } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AuthShell } from "@/components/recorte/AuthShell";
import { Field, GoldButton } from "@/components/recorte/ui";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  staticData: { sitemap: false },
  head: () => ({
    links: pageIdentity("/reset-password").links, meta: [...pageIdentity("/reset-password").meta,{ title: "Nova senha — Recorte" }, { name: "description", content: "Crie uma nova senha para sua conta Recorte." }, { property: "og:title", content: "Nova senha — Recorte" }, { property: "og:description", content: "Recupere o acesso à sua barbearia." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ResetPassword,
});
function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [recovery, setRecovery] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    setRecovery(new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery");
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => { if (event === "PASSWORD_RECOVERY") setRecovery(true); });
    return () => subscription.unsubscribe();
  }, []);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8 || password !== confirm) { toast.error("Use pelo menos 8 caracteres e confirme a mesma senha."); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) { toast.error("Link inválido ou expirado. Solicite outro link."); return; }
      setDone(true);
    } catch { toast.error("Não foi possível alterar a senha. Tente novamente."); }
    finally { setBusy(false); }
  };
  return <AuthShell title={<>Todo mês,<br />um recorte.</>} subtitle="Sua barbearia no Recorte.">
    <h2 className="text-3xl font-bold">Nova senha</h2>
    {done ? <p role="status" className="mt-6">Senha alterada. <Link to="/entrar" className="underline">Entrar no Recorte</Link></p> : recovery ? <form onSubmit={submit} className="mt-6 space-y-4"><Field label="Nova senha" password required value={password} onChange={(e) => setPassword(e.target.value)} /><Field label="Confirmar senha" password required value={confirm} onChange={(e) => setConfirm(e.target.value)} /><GoldButton type="submit" disabled={busy}>{busy ? "Salvando…" : "Salvar nova senha"}</GoldButton></form> : <p className="mt-6">Abra o link recebido por e-mail. <Link to="/esqueci-senha" className="underline">Solicitar outro link</Link></p>}
  </AuthShell>;
}