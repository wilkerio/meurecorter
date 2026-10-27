import { pageIdentity } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, Plus, X, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Field, GoldButton, OutlineButton } from "@/components/recorte/ui";
import { brl, planTotal, setState, uid, useStore, type ClubPlan, type PlanService } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/clube/planos")({
  staticData: { sitemap: false },
  head: () => ({
    links: pageIdentity("/clube/planos").links, meta: [...pageIdentity("/clube/planos").meta,{ title: "Planos do Clube — Recorte" }, { name: "description", content: "Crie e edite os planos de assinatura da sua barbearia." }, { property: "og:title", content: "Planos do Clube — Recorte" }, { property: "og:description", content: "Crie e edite os planos de assinatura." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Planos,
});

function Planos() {
  const { clubPlans, clients, services } = useStore((s) => s);
  const [editing, setEditing] = useState<ClubPlan | null>(null);
  const [creating, setCreating] = useState(false);
  const revenue = clients.filter((c) => c.club).reduce((n, c) => n + (clubPlans.find((p) => p.id === c.planId)?.price ?? 0), 0);
  const svName = (id: string) => services.find((s) => s.id === id)?.name ?? id;
  const subsOf = (planId: string) => clients.filter((c) => c.club && c.planId === planId).length;

  return (
    <div className="mx-auto max-w-5xl p-5 md:p-8">
      <Link to="/clube" className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ChevronLeft className="h-4 w-4" />Clube</Link>
      <header className="mt-3 flex flex-wrap items-center gap-3">
        <div className="flex-1"><h1 className="text-2xl font-bold">Planos do Clube</h1><p className="text-sm text-muted-foreground">Receita prevista: {brl(revenue)}/mês</p></div>
        <button onClick={() => setCreating(true)} className="flex h-10 items-center gap-1 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground shadow-gold"><Plus className="h-4 w-4" />Novo plano</button>
      </header>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {clubPlans.map((p) => {
          const total = planTotal(p);
          return (
            <div key={p.id} className="rounded-2xl border bg-card p-5">
              <div className="flex items-start justify-between">
                <div><p className="text-sm text-muted-foreground">Plano</p><h2 className="text-xl font-bold">{p.name}</h2></div>
                <button onClick={() => setEditing(p)} className="rounded-full border p-2" aria-label="Editar plano"><Pencil className="h-4 w-4" /></button>
              </div>
              <p className="mt-2 text-2xl font-bold">{brl(p.price)}<span className="text-sm font-normal text-muted-foreground">/mês</span></p>
              <p className="mt-1 text-sm text-muted-foreground">{total === null ? "Cortes ilimitados" : `${total} atendimento${total !== 1 ? "s" : ""}/mês`} · {subsOf(p.id)} assinante{subsOf(p.id) !== 1 ? "s" : ""}</p>
              <div className="mt-3 border-t pt-3 text-sm">
                <p className="font-semibold">Serviços incluídos</p>
                {p.services.length === 0 ? <p className="text-muted-foreground">Nenhum</p> : (
                  <ul className="mt-1 space-y-0.5 text-muted-foreground">
                    {p.services.map((s) => <li key={s.serviceId} className="flex justify-between"><span>{svName(s.serviceId)}</span><span>{s.limit === null ? "Ilimitado" : `${s.limit}/mês`}</span></li>)}
                  </ul>
                )}
                {p.benefits && <><p className="mt-2 font-semibold">Benefícios</p><p className="text-muted-foreground">{p.benefits}</p></>}
              </div>
            </div>
          );
        })}
        {clubPlans.length === 0 && <p className="text-sm text-muted-foreground">Nenhum plano criado ainda.</p>}
      </div>

      {(editing || creating) && <PlanoForm plan={editing} onClose={() => { setEditing(null); setCreating(false); }} />}
    </div>
  );
}

function PlanoForm({ plan, onClose }: { plan: ClubPlan | null; onClose: () => void }) {
  const services = useStore((s) => s.services);
  const [name, setName] = useState(plan?.name ?? "");
  const [price, setPrice] = useState(plan ? String(plan.price) : "");
  const [rows, setRows] = useState<Record<string, { on: boolean; limit: string; unlimited: boolean }>>(() => {
    const init: Record<string, { on: boolean; limit: string; unlimited: boolean }> = {};
    for (const s of services) {
      const found = plan?.services.find((x) => x.serviceId === s.id);
      init[s.id] = { on: !!found, limit: found?.limit != null ? String(found.limit) : "4", unlimited: found ? found.limit === null : false };
    }
    return init;
  });
  const [benefits, setBenefits] = useState(plan?.benefits ?? "");
  const [busy, setBusy] = useState(false);

  const setRow = (id: string, patch: Partial<{ on: boolean; limit: string; unlimited: boolean }>) => setRows((r) => ({ ...r, [id]: { ...r[id]!, ...patch } }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(price.replace(",", "."));
    const planServices: PlanService[] = services.filter((s) => rows[s.id]?.on).map((s) => ({ serviceId: s.id, limit: rows[s.id]!.unlimited ? null : Number(rows[s.id]!.limit) || 1 }));
    if (!name.trim() || !Number.isFinite(n) || n <= 0) { toast.error("Preencha nome e preço do plano."); return; }
    if (planServices.length === 0) { toast.error("Escolha pelo menos um serviço."); return; }
    setBusy(true);
    try {
      const entry: ClubPlan = { id: plan?.id ?? uid(), name: name.trim(), price: n, services: planServices, ...(benefits.trim() ? { benefits: benefits.trim() } : {}) };
      await setState((s) => ({ ...s, clubPlans: plan ? s.clubPlans.map((p) => (p.id === plan.id ? entry : p)) : [...s.clubPlans, entry] }));
      toast.success(plan ? "Plano atualizado!" : "Plano criado!"); onClose();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink/60 md:items-center md:p-6" onClick={onClose}>
      <div className="flex w-full flex-col overflow-auto bg-card p-6 md:max-w-sm md:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <h2 className="text-2xl font-bold">{plan ? "Editar plano" : "Novo plano"}</h2>
          <button onClick={onClose} className="rounded-full border p-2" aria-label="Fechar"><X className="h-4 w-4" /></button>
        </div>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label="Nome" autoFocus required autoComplete="off" placeholder="Ex.: Plano 4 cortes" value={name} onChange={(e) => setName(e.target.value)} />
          <Field label="Preço mensal (R$)" type="number" min={0} step="1" required placeholder="89" value={price} onChange={(e) => setPrice(e.target.value)} />
          <div>
            <p className="mb-2 text-sm font-medium">Serviços e quantas vezes por mês</p>
            <div className="space-y-2">
              {services.map((s) => {
                const row = rows[s.id]!;
                return (
                  <div key={s.id} className={cn("rounded-lg border-2 p-2.5", row.on ? "border-foreground" : "border-transparent bg-muted")}>
                    <button type="button" onClick={() => setRow(s.id, { on: !row.on })} className="flex w-full items-center justify-between text-left text-sm font-semibold">
                      {s.name}
                      <span className={cn("flex h-5 w-5 items-center justify-center rounded border-2", row.on ? "border-foreground bg-foreground text-background" : "border-muted-foreground/40")}>{row.on && "✓"}</span>
                    </button>
                    {row.on && (
                      <div className="mt-2 flex items-center gap-2">
                        <input type="number" min={1} disabled={row.unlimited} value={row.limit} onChange={(e) => setRow(s.id, { limit: e.target.value })} className="h-9 w-16 rounded-lg border bg-field px-2 text-sm disabled:opacity-50" />
                        <span className="text-xs text-muted-foreground">vezes/mês</span>
                        <button type="button" onClick={() => setRow(s.id, { unlimited: !row.unlimited })} className={cn("ml-auto rounded-full px-2.5 py-1 text-xs", row.unlimited ? "bg-ink text-ink-foreground" : "bg-card")}>Ilimitado</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <Field label="Benefícios (opcional)" autoComplete="off" placeholder="Ex.: Prioridade na agenda, desconto em produtos" value={benefits} onChange={(e) => setBenefits(e.target.value)} />
          <div className="flex gap-2">
            <OutlineButton type="button" onClick={onClose} className="flex-1 justify-center">Cancelar</OutlineButton>
            <GoldButton type="submit" disabled={busy} arrow={false} className="flex-1 justify-center">{busy ? "Salvando…" : "Salvar plano"}</GoldButton>
          </div>
        </form>
      </div>
    </div>
  );
}
