import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, Plus, X, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Field, GoldButton, OutlineButton } from "@/components/recorte/ui";
import { brl, setState, uid, useStore, type ClubPlan } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/clube/planos")({
  head: () => ({ meta: [{ title: "Planos do Clube — Recorte" }, { name: "description", content: "Crie e edite os planos de assinatura da sua barbearia." }, { property: "og:title", content: "Planos do Clube — Recorte" }, { property: "og:description", content: "Crie e edite os planos de assinatura." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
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
        {clubPlans.map((p) => (
          <div key={p.id} className="rounded-2xl border bg-card p-5">
            <div className="flex items-start justify-between">
              <div><p className="text-sm text-muted-foreground">Plano</p><h2 className="text-xl font-bold">{p.name}</h2></div>
              <button onClick={() => setEditing(p)} className="rounded-full border p-1.5" aria-label="Editar plano"><Pencil className="h-4 w-4" /></button>
            </div>
            <p className="mt-2 text-2xl font-bold">{brl(p.price)}<span className="text-sm font-normal text-muted-foreground">/mês</span></p>
            <p className="mt-1 text-sm text-muted-foreground">{p.cutsLimit ? `${p.cutsLimit} cortes/mês` : "Cortes ilimitados"} · {subsOf(p.id)} assinante{subsOf(p.id) !== 1 ? "s" : ""}</p>
            <div className="mt-3 border-t pt-3 text-sm">
              <p className="font-semibold">Serviços incluídos</p>
              <p className="text-muted-foreground">{p.serviceIds.map(svName).join(", ") || "Nenhum"}</p>
              {p.benefits && <><p className="mt-2 font-semibold">Benefícios</p><p className="text-muted-foreground">{p.benefits}</p></>}
            </div>
          </div>
        ))}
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
  const [unlimited, setUnlimited] = useState(plan ? plan.cutsLimit === null : false);
  const [cutsLimit, setCutsLimit] = useState(plan?.cutsLimit ? String(plan.cutsLimit) : "4");
  const [serviceIds, setServiceIds] = useState<string[]>(plan?.serviceIds ?? []);
  const [benefits, setBenefits] = useState(plan?.benefits ?? "");
  const [busy, setBusy] = useState(false);

  const toggleService = (id: string) => setServiceIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(price.replace(",", "."));
    if (!name.trim() || !Number.isFinite(n) || n <= 0) { toast.error("Preencha nome e preço do plano."); return; }
    setBusy(true);
    try {
      const entry: ClubPlan = { id: plan?.id ?? uid(), name: name.trim(), price: n, cutsLimit: unlimited ? null : Number(cutsLimit) || 1, serviceIds, ...(benefits.trim() ? { benefits: benefits.trim() } : {}) };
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
          <button onClick={onClose} className="rounded-full border p-1.5" aria-label="Fechar"><X className="h-4 w-4" /></button>
        </div>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label="Nome" autoFocus required autoComplete="off" placeholder="Ex.: Plano 4 cortes" value={name} onChange={(e) => setName(e.target.value)} />
          <Field label="Preço mensal (R$)" type="number" min={0} step="1" required placeholder="89" value={price} onChange={(e) => setPrice(e.target.value)} />
          <div>
            <p className="mb-2 text-sm font-medium">Limite de cortes</p>
            <div className="flex items-center gap-2">
              <input type="number" min={1} disabled={unlimited} value={cutsLimit} onChange={(e) => setCutsLimit(e.target.value)} className="h-10 w-20 rounded-lg border bg-field px-3 text-sm disabled:opacity-50" />
              <span className="text-sm text-muted-foreground">cortes/mês</span>
              <button type="button" onClick={() => setUnlimited(!unlimited)} className={cn("ml-auto rounded-full px-3 py-1.5 text-sm", unlimited ? "bg-ink text-ink-foreground" : "bg-muted")}>Ilimitado</button>
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Serviços incluídos</p>
            <div className="flex flex-wrap gap-2">
              {services.map((s) => <button key={s.id} type="button" onClick={() => toggleService(s.id)} className={cn("rounded-full px-3 py-1.5 text-sm", serviceIds.includes(s.id) ? "bg-ink text-ink-foreground" : "bg-muted")}>{s.name}</button>)}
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
