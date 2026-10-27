import { pageIdentity } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Field, GoldButton, Logo } from "@/components/recorte/ui";
import { supabase } from "@/integrations/supabase/client";
import { brl } from "@/lib/store";

export const Route = createFileRoute("/portal/$slug")({
  staticData: { sitemap: false },
  head: ({ params }) => ({
    links: pageIdentity(`/portal/${encodeURIComponent(params.slug)}`).links, meta: [{ property: "og:title", content: "Portal do assinante — Recorte" }, { property: "og:description", content: "Acompanhe seu plano do Clube." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, ...pageIdentity(`/portal/${encodeURIComponent(params.slug)}`).meta,{ title: "Portal do assinante — Recorte" }, { name: "description", content: "Acompanhe seu plano do Clube." }] }),
  component: Portal,
});

type Client = { id: string; name: string; club: boolean; cutsUsed: number; cutsTotal: number; status?: string; usage?: Record<string, number>; renewDay?: number };
type Plan = { id: string; name: string; price: number; services: { serviceId: string; limit: number | null }[] } | null;
type Appt = { id: string; date: string; start: string; serviceId: string };
type Payment = { id: string; date: string; amount: number; method: string; note?: string };
type Result = { client: Client; plan: Plan; appointments: Appt[]; payments: Payment[] };

function Portal() {
  const { slug } = Route.useParams();
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [tried, setTried] = useState(false);

  const lookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setBusy(true); setTried(true);
    try {
      const { data, error } = await supabase.rpc("get_member_portal", { p_slug: slug, p_phone: phone.trim() });
      if (error) throw error;
      setResult((data as unknown as Result) ?? null);
    } catch { toast.error("Não foi possível buscar seus dados."); }
    finally { setBusy(false); }
  };

  const usageTotal = (u?: Record<string, number>) => Object.values(u ?? {}).reduce((n, v) => n + v, 0);
  const planTotal = (p: Plan) => (!p ? null : p.services.some((s) => s.limit === null) ? null : p.services.reduce((n, s) => n + (s.limit ?? 0), 0));

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-md p-5 md:p-8">
        <Logo className="text-foreground [&_span]:text-xl" />
        <h1 className="mt-6 text-2xl font-bold">Portal do assinante</h1>
        <p className="mt-1 text-sm text-muted-foreground">Digite seu WhatsApp pra ver seu plano do Clube.</p>

        <form onSubmit={lookup} className="mt-5 flex gap-2">
          <Field placeholder="(00) 00000-0000" value={phone} onChange={(e) => setPhone(e.target.value)} className="flex-1" />
          <GoldButton type="submit" disabled={busy} arrow={false} className="h-12 shrink-0">{busy ? "…" : "Ver"}</GoldButton>
        </form>

        {tried && !busy && !result && (
          <p className="mt-6 rounded-xl bg-muted p-4 text-center text-sm text-muted-foreground">Não encontramos uma assinatura ativa com esse WhatsApp aqui.</p>
        )}

        {result && (() => {
          const total = planTotal(result.plan);
          const used = usageTotal(result.client.usage);
          const pct = total ? Math.min(100, Math.round((used / total) * 100)) : 100;
          return (
            <div className="mt-6 space-y-4">
              <div className="rounded-2xl bg-ink p-5 text-ink-foreground">
                <p className="text-sm text-ink-muted">Olá, {result.client.name}</p>
                <p className="mt-1 text-xl font-bold">{result.plan?.name ?? "Sem plano"} {result.plan && `· ${brl(result.plan.price)}/mês`}</p>
                <p className="mt-2 text-sm">{total !== null ? `${used} de ${total} atendimentos usados` : "Atendimentos ilimitados"}</p>
                {total !== null && <div className="mt-2 h-1.5 rounded-full bg-sidebar-accent"><div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} /></div>}
                {result.client.renewDay && <p className="mt-2 text-xs text-ink-muted">Vencimento todo dia {result.client.renewDay}</p>}
              </div>

              <section className="rounded-2xl border bg-card p-5">
                <h2 className="mb-2 font-bold">Últimos atendimentos</h2>
                {result.appointments.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum ainda.</p> : (
                  <ul className="space-y-1 text-sm">
                    {result.appointments.slice(0, 8).map((a) => <li key={a.id} className="flex justify-between border-t py-1.5 first:border-t-0">{a.date.split("-").reverse().slice(0, 2).join("/")} · {a.start}</li>)}
                  </ul>
                )}
              </section>

              <section className="rounded-2xl border bg-card p-5">
                <h2 className="mb-2 font-bold">Pagamentos</h2>
                {result.payments.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum ainda.</p> : (
                  <ul className="space-y-1 text-sm">
                    {result.payments.slice(0, 8).map((p) => <li key={p.id} className="flex justify-between border-t py-1.5 first:border-t-0"><span>{p.date.split("-").reverse().slice(0, 2).join("/")} · {p.note ?? p.method}</span><b>{brl(p.amount)}</b></li>)}
                  </ul>
                )}
              </section>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
