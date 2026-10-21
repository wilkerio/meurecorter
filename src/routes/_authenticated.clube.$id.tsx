import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, MessageCircle, Pencil, X } from "lucide-react";
import { toast } from "sonner";
import { Avatar, Field, GoldButton, OutlineButton, StatusPill } from "@/components/recorte/ui";
import { brl, planTotal, setState, todayISO, uid, usageTotal, useStore, useUser, type ClubPlan } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/clube/$id")({
  head: () => ({ meta: [{ title: "Ficha do assinante — Recorte" }, { name: "description", content: "Plano, histórico e pagamentos do assinante." }, { property: "og:title", content: "Ficha do assinante — Recorte" }, { property: "og:description", content: "Plano, histórico e pagamentos do assinante." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Ficha,
});

function Ficha() {
  const { id } = Route.useParams();
  const { clients, clubPlans, appointments, services, payments } = useStore((s) => s);
  const [editOpen, setEditOpen] = useState(false);
  const [useOpen, setUseOpen] = useState(false);
  const c = clients.find((x) => x.id === id);
  if (!c) return <div className="p-8">Assinante não encontrado. <Link to="/clube" className="underline">Voltar</Link></div>;
  const plan = clubPlans.find((p) => p.id === c.planId);
  const planServiceIds = plan?.services.map((s) => s.serviceId) ?? [];
  const sv = (sid: string) => services.find((s) => s.id === sid);
  const cuts = appointments.filter((a) => a.clientId === id && planServiceIds.includes(a.serviceId)).sort((a, b) => b.date.localeCompare(a.date));
  const pays = payments.filter((p) => p.clientId === id).sort((a, b) => b.date.localeCompare(a.date));
  const wa = `https://wa.me/55${c.phone.replace(/\D/g, "")}`;
  const total = plan ? planTotal(plan) : null;
  const used = usageTotal(c.usage);
  const pct = total ? Math.min(100, Math.round((used / total) * 100)) : 100;
  const lifetime = appointments.filter((a) => a.clientId === id && a.status !== "pix_pendente").reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0) + payments.filter((p) => p.clientId === id && p.method !== "fiado").reduce((n, p) => n + p.amount, 0);

  const markPaid = async () => {
    if (!plan) return;
    try {
      await setState((s) => ({ ...s, clients: s.clients.map((x) => (x.id === id ? { ...x, status: "em_dia" } : x)), payments: [...s.payments, { id: uid(), date: todayISO(), clientId: id, amount: plan.price, method: "pix", note: `${plan.name} · mensalidade` }] }));
      toast.success("Pagamento confirmado!");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
  };

  return (
    <div className="mx-auto max-w-6xl p-5 md:p-8">
      <Link to="/clube" className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ChevronLeft className="h-4 w-4" />Clube</Link>
      <header className="mt-3 flex flex-wrap items-center gap-3">
        <Avatar name={c.name} dark />
        <div className="flex-1"><h1 className="flex items-center gap-2 text-2xl font-bold">{c.name}{c.status && <StatusPill kind={c.status} />}</h1><p className="text-sm text-muted-foreground">Cliente do Clube · {c.phone}</p></div>
        <button onClick={() => setEditOpen(true)} className="flex h-9 items-center gap-1 rounded-lg border-2 border-foreground px-3 text-sm font-semibold"><Pencil className="h-4 w-4" />Editar</button>
        <a href={wa} target="_blank" rel="noreferrer" className="flex h-9 items-center gap-1 rounded-lg border-2 border-foreground px-3 text-sm font-semibold"><MessageCircle className="h-4 w-4" />Chamar no WhatsApp</a>
        {c.status === "atrasado" ? <GoldButton onClick={markPaid} arrow={false}>Marcar pago</GoldButton> : <GoldButton onClick={() => setUseOpen(true)} arrow={false}>Usar hoje</GoldButton>}
      </header>

      <div className="mt-6 grid gap-4 md:grid-cols-4">
        <div className="rounded-2xl bg-ink p-5 text-ink-foreground md:col-span-1">
          <p className="text-sm text-ink-muted">{plan?.name ?? "Sem plano"} {plan && `· ${brl(plan.price)}/mês`}</p>
          <p className="text-xl font-bold">{total !== null ? `${used} de ${total} atendimentos usados` : "Atendimentos ilimitados"}</p>
          {total !== null && <div className="mt-3 h-1.5 rounded-full bg-sidebar-accent"><div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} /></div>}
          {plan && (
            <ul className="mt-3 space-y-1 border-t border-ink-foreground/20 pt-3 text-xs text-ink-muted">
              {plan.services.map((ps) => <li key={ps.serviceId} className="flex justify-between"><span>{sv(ps.serviceId)?.name ?? ps.serviceId}</span><span>{ps.limit === null ? `${c.usage?.[ps.serviceId] ?? 0} usados` : `${c.usage?.[ps.serviceId] ?? 0}/${ps.limit}`}</span></li>)}
            </ul>
          )}
          {c.renewDay && <p className="mt-2 text-xs text-ink-muted">Vence em dia {c.renewDay}</p>}
        </div>
        <div className="rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">Próximo horário</p><p className="text-xl font-bold">{(() => { const n = appointments.filter((a) => a.clientId === id && a.date >= todayISO()).sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start))[0]; return n ? `${n.date.split("-").reverse().slice(0, 2).join("/")}, ${n.start}` : "—"; })()}</p></div>
        <div className="rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">Última visita</p><p className="text-xl font-bold">{c.lastVisit ?? "—"}</p></div>
        <div className="rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">Total trazido</p><p className="text-xl font-bold text-gold">{brl(lifetime)}</p></div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-3 font-bold">Histórico de cortes</h2>
          {cuts.length === 0 ? <p className="py-4 text-center text-sm text-muted-foreground">Nenhum corte registrado ainda.</p> : (
            <ul className="space-y-1 text-sm">
              {cuts.map((a) => <li key={a.id} className="flex justify-between border-t py-2 first:border-t-0"><span>{a.date.split("-").reverse().slice(0, 2).join("/")} · {sv(a.serviceId)?.name ?? "Serviço"}</span><span className="text-muted-foreground">com {a.barber}</span></li>)}
            </ul>
          )}
        </section>
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-3 font-bold">Pagamentos</h2>
          {pays.length === 0 ? <p className="py-4 text-center text-sm text-muted-foreground">Nenhum pagamento registrado ainda.</p> : (
            <ul className="space-y-1 text-sm">
              {pays.map((p) => <li key={p.id} className="flex justify-between border-t py-2 first:border-t-0"><span>{p.date.split("-").reverse().slice(0, 2).join("/")} · {p.note ?? p.method}</span><b>{brl(p.amount)}</b></li>)}
            </ul>
          )}
        </section>
      </div>

      {editOpen && <EditarAssinante clientId={id} onClose={() => setEditOpen(false)} />}
      {useOpen && plan && <UsarHoje clientId={id} plan={plan} onClose={() => setUseOpen(false)} />}
    </div>
  );
}

function UsarHoje({ clientId, plan, onClose }: { clientId: string; plan: ClubPlan; onClose: () => void }) {
  const { clients, services } = useStore((s) => s);
  const user = useUser();
  const [busy, setBusy] = useState(false);
  const c = clients.find((x) => x.id === clientId);
  const sv = (sid: string) => services.find((s) => s.id === sid);
  if (!c) return null;

  const use = async (serviceId: string, limit: number | null) => {
    const usedNow = c.usage?.[serviceId] ?? 0;
    if (limit !== null && usedNow >= limit) { toast.error("Limite desse serviço no plano já foi atingido."); return; }
    setBusy(true);
    try {
      const now = new Date();
      const start = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      await setState((s) => {
        const usage = { ...(c.usage ?? {}), [serviceId]: usedNow + 1 };
        const total = planTotal(plan);
        const used = usageTotal(usage);
        return {
          ...s,
          clients: s.clients.map((x) => (x.id === clientId ? { ...x, usage, cutsUsed: used, lastVisit: todayISO(), status: total !== null && used >= total ? "limite" : "em_dia" } : x)),
          appointments: [...s.appointments, { id: uid(), clientId, serviceId, barber: user?.name ?? "", date: todayISO(), start, status: "concluido", price: 0 }],
        };
      });
      toast.success("Atendimento registrado!"); onClose();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink/60 md:items-center md:p-6" onClick={onClose}>
      <div className="flex w-full flex-col overflow-auto bg-card p-6 md:max-w-sm md:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <h2 className="text-2xl font-bold">Qual serviço hoje?</h2>
          <button onClick={onClose} className="rounded-full border p-1.5" aria-label="Fechar"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-5 space-y-2">
          {plan.services.map((ps) => {
            const usedNow = c.usage?.[ps.serviceId] ?? 0;
            const atLimit = ps.limit !== null && usedNow >= ps.limit;
            return (
              <button key={ps.serviceId} type="button" disabled={busy || atLimit} onClick={() => void use(ps.serviceId, ps.limit)} className={cn("flex w-full items-center justify-between rounded-lg border-2 p-3 text-left text-sm", atLimit ? "border-transparent bg-muted text-muted-foreground" : "border-transparent bg-muted hover:border-foreground")}>
                <span className="font-semibold">{sv(ps.serviceId)?.name ?? ps.serviceId}</span>
                <span>{ps.limit === null ? `${usedNow} usados` : `${usedNow}/${ps.limit}`}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function EditarAssinante({ clientId, onClose }: { clientId: string; onClose: () => void }) {
  const { clients, clubPlans } = useStore((s) => s);
  const c = clients.find((x) => x.id === clientId);
  const [planId, setPlanId] = useState(c?.planId ?? clubPlans[0]?.id ?? "");
  const [renewDay, setRenewDay] = useState(c?.renewDay ?? 5);
  const [notes, setNotes] = useState(c?.notes ?? "");
  const [busy, setBusy] = useState(false);
  if (!c) return null;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const plan = clubPlans.find((p) => p.id === planId);
    setBusy(true);
    try {
      const total = plan ? planTotal(plan) : 0;
      await setState((s) => ({ ...s, clients: s.clients.map((x) => (x.id === clientId ? { ...x, planId, renewDay, ...(notes.trim() ? { notes: notes.trim() } : {}), cutsTotal: total ?? 0 } : x)) }));
      toast.success("Assinatura atualizada!"); onClose();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink/60 md:items-center md:p-6" onClick={onClose}>
      <div className="flex w-full flex-col overflow-auto bg-card p-6 md:max-w-sm md:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-2xl font-bold">Editar assinatura</h2>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium">Plano</p>
            <select value={planId} onChange={(e) => setPlanId(e.target.value)} className="h-11 w-full rounded-lg border bg-field px-3 text-sm">
              {clubPlans.map((p) => <option key={p.id} value={p.id}>{p.name} · {brl(p.price)}/mês</option>)}
            </select>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Dia de vencimento</p>
            <input type="number" min={1} max={28} value={renewDay} onChange={(e) => setRenewDay(Number(e.target.value) || 1)} className="h-11 w-full rounded-lg border bg-field px-3 text-sm" />
          </div>
          <Field label="Preferências / notas" autoComplete="off" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="flex gap-2">
            <OutlineButton type="button" onClick={onClose} className="flex-1 justify-center">Cancelar</OutlineButton>
            <GoldButton type="submit" disabled={busy} arrow={false} className="flex-1 justify-center">{busy ? "Salvando…" : "Salvar"}</GoldButton>
          </div>
        </form>
      </div>
    </div>
  );
}
