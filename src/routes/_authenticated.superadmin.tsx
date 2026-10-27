import { pageIdentity } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShieldAlert, Wallet, Users, UserCheck, Crown, Clock, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/superadmin")({
  staticData: { sitemap: false },
  head: () => ({
    links: pageIdentity("/superadmin").links, meta: [{ property: "og:title", content: "Super Admin — Recorte" }, { property: "og:description", content: "Painel interno do Recorte." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, ...pageIdentity("/superadmin").meta,{ title: "Super Admin — Recorte" }, { name: "description", content: "Painel interno do Recorte." }] }),
  component: SuperAdmin,
});

const ADMIN_EMAIL = "wilkergpt@gmail.com";

type Stats = {
  total_accounts: number;
  active_accounts_30d: number;
  total_end_clients: number;
  active_subs_essencial: number;
  active_subs_total: number;
  pending_subs: number;
  overdue_subs: number;
  mrr: number;
};

const brl = (n: number) => `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

function SuperAdmin() {
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => setEmail(user?.email ?? null));
  }, []);

  useEffect(() => {
    if (email !== ADMIN_EMAIL) return;
    supabase.rpc("get_admin_stats").then(({ data, error }) => {
      if (error) setError(error.message);
      else setStats(data as unknown as Stats);
    });
  }, [email]);

  if (email === undefined) return <p className="p-8 text-muted-foreground">Carregando…</p>;
  if (email !== ADMIN_EMAIL) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center p-10 text-center text-muted-foreground">
        <ShieldAlert className="h-10 w-10" />
        <p className="mt-3 font-semibold text-foreground">Acesso restrito</p>
        <p className="mt-1 text-sm">Essa tela é só pra administração do Recorte.</p>
      </div>
    );
  }
  if (error) return <div className="p-8 text-destructive">Não foi possível carregar: {error}</div>;
  if (!stats) return <p className="p-8 text-muted-foreground">Carregando…</p>;

  const activeSubs = stats.active_subs_essencial + stats.active_subs_total;

  return (
    <div className="mx-auto max-w-5xl p-5 md:p-8">
      <header><h1 className="text-2xl font-bold">Super Admin</h1><p className="text-sm text-muted-foreground">Visão geral do Recorte como negócio.</p></header>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <div className="relative overflow-hidden rounded-2xl bg-ink p-5 text-ink-foreground">
          <div className="gold-line absolute top-4 right-0 h-px w-2/3 -rotate-6 opacity-60" />
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold/15 text-gold"><Wallet className="h-4 w-4" /></span>
          <p className="mt-3 text-sm text-ink-muted">Receita recorrente (MRR)</p>
          <p className="font-display text-3xl font-bold tracking-tight text-gold">{brl(stats.mrr)}</p>
        </div>
        <div className="rounded-2xl border bg-card p-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-success/15 text-success"><UserCheck className="h-4 w-4" /></span>
          <p className="mt-3 text-sm text-muted-foreground">Assinaturas ativas</p>
          <p className="font-display text-3xl font-bold tracking-tight">{activeSubs}</p>
          <p className="text-xs text-muted-foreground">{stats.active_subs_essencial} Essencial · {stats.active_subs_total} Total</p>
        </div>
        <div className="rounded-2xl border bg-card p-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-foreground"><Users className="h-4 w-4" /></span>
          <p className="mt-3 text-sm text-muted-foreground">Contas cadastradas</p>
          <p className="font-display text-3xl font-bold tracking-tight">{stats.total_accounts}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border bg-card p-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-foreground"><Clock className="h-4 w-4" /></span>
          <p className="mt-3 text-sm text-muted-foreground">Ativos nos últimos 30 dias</p>
          <p className="font-display text-2xl font-bold tracking-tight">{stats.active_accounts_30d}</p>
          <p className="text-xs text-muted-foreground">de {stats.total_accounts} contas</p>
        </div>
        <div className="rounded-2xl border bg-card p-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold/15 text-gold"><Crown className="h-4 w-4" /></span>
          <p className="mt-3 text-sm text-muted-foreground">Clientes finais (em todas as barbearias)</p>
          <p className="font-display text-2xl font-bold tracking-tight">{stats.total_end_clients}</p>
        </div>
        <div className="rounded-2xl border bg-card p-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-warning/15 text-warning"><AlertTriangle className="h-4 w-4" /></span>
          <p className="mt-3 text-sm text-muted-foreground">Pendentes / em atraso</p>
          <p className="font-display text-2xl font-bold tracking-tight">{stats.pending_subs} / {stats.overdue_subs}</p>
        </div>
      </div>
    </div>
  );
}
