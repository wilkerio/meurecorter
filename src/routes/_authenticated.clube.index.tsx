import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, X, Crown, MessageCircle, Search, Wallet, Sparkles, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { Avatar, GoldButton, Sheet, StatusPill } from "@/components/recorte/ui";
import { ClubMemberDetailContent } from "@/components/recorte/ClubMemberDetail";
import { brl, planTotal, setState, todayISO, uid, usageTotal, useStore, type PaymentMethod } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/clube/")({
  head: () => ({ meta: [{ title: "Clube — Recorte" }, { name: "description", content: "Planos de assinatura e assinantes." }, { property: "og:title", content: "Clube — Recorte" }, { property: "og:description", content: "Planos de assinatura e assinantes." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Clube,
});

const TABS = ["Todos", "Em dia", "Atrasados", "Limite"] as const;

function Clube() {
  const { clients, clubPlans } = useStore((s) => s);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Todos");
  const [sel, setSel] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [chargeFor, setChargeFor] = useState<string | null>(null);
  const [fichaFor, setFichaFor] = useState<string | null>(null);

  const subs = clients.filter((c) => c.club);
  const list = subs.filter((c) => tab === "Todos" || (tab === "Em dia" && c.status === "em_dia") || (tab === "Atrasados" && c.status === "atrasado") || (tab === "Limite" && c.status === "limite"));
  const emDia = subs.filter((c) => c.status === "em_dia").length;
  const atrasados = subs.filter((c) => c.status === "atrasado").length;
  const mrr = subs.reduce((n, c) => n + (clubPlans.find((p) => p.id === c.planId)?.price ?? 0), 0);
  const emDiaPct = subs.length > 0 ? Math.round((emDia / subs.length) * 100) : 0;
  const current = clients.find((c) => c.id === sel) ?? null;
  const planOf = (c: typeof clients[number]) => clubPlans.find((p) => p.id === c.planId);

  return (
    <div className="mx-auto max-w-6xl p-5 md:p-8">
      <header className="flex flex-wrap items-center gap-3">
        <div className="flex-1"><h1 className="text-2xl font-bold">Clube</h1><p className="text-sm text-muted-foreground">{subs.length} assinante{subs.length !== 1 ? "s" : ""} · {brl(mrr)}/mês</p></div>
        <Link to="/clube/planos" className="flex h-10 items-center gap-1 rounded-lg border-2 border-foreground px-4 text-sm font-bold hover:bg-foreground hover:text-background"><Sparkles className="h-4 w-4" />Planos do Clube</Link>
        <button onClick={() => setNewOpen(true)} className="flex h-10 items-center gap-1 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground shadow-gold"><Plus className="h-4 w-4" />Novo assinante</button>
      </header>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <section className="flex items-center gap-4 rounded-2xl border bg-card p-5 md:col-span-1">
          <div className="relative h-16 w-16 shrink-0 rounded-full" style={{ background: `conic-gradient(var(--success) 0% ${emDiaPct}%, var(--destructive) ${emDiaPct}% 100%)` }}>
            <div className="absolute inset-1.5 flex items-center justify-center rounded-full bg-card text-xs font-bold">{emDiaPct}%</div>
          </div>
          <div className="text-sm"><b className="block">Assinantes · {subs.length} ativos</b><span className="flex items-center gap-1.5 text-success"><span className="h-1.5 w-1.5 rounded-full bg-success" />{emDia} em dia</span><span className="flex items-center gap-1.5 text-destructive"><span className="h-1.5 w-1.5 rounded-full bg-destructive" />{atrasados} atrasado{atrasados !== 1 ? "s" : ""}</span></div>
        </section>
        <div className="rounded-2xl border bg-card p-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-success/15 text-success"><Wallet className="h-4 w-4" /></span>
          <p className="mt-3 text-sm text-muted-foreground">Receita recorrente</p>
          <p className="font-display text-2xl font-bold tracking-tight">{brl(mrr)}<span className="text-sm font-normal text-muted-foreground">/mês</span></p>
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-ink p-5 text-ink-foreground">
          <div className="gold-line absolute top-4 right-0 h-px w-2/3 -rotate-6 opacity-60" />
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold/15 text-gold"><Crown className="h-4 w-4" /></span>
          <p className="mt-3 text-sm text-ink-muted">Em dia</p>
          <p className="font-display text-2xl font-bold tracking-tight text-gold">{emDiaPct}%</p>
        </div>
      </div>

      <div className="mt-4 flex gap-2">{TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={cn("rounded-full px-3 py-1 text-sm", tab === t ? "bg-ink text-ink-foreground" : "bg-muted")}>{t}</button>)}</div>

      <div className="mt-4 grid gap-4 md:grid-cols-[1.6fr_1fr]">
        <div className="overflow-hidden rounded-2xl border bg-card">
          {list.length === 0 ? (
            <div className="flex flex-col items-center p-10 text-center text-muted-foreground">
              <Crown className="h-8 w-8" />
              <p className="mt-3 font-semibold text-foreground">Nenhum assinante aqui</p>
              <p className="mt-1 text-sm">{subs.length === 0 ? "Adicione o primeiro assinante do Clube." : "Ninguém nesse filtro."}</p>
            </div>
          ) : (
            <>
              {/* Desktop: tabela */}
              <table className="hidden w-full text-sm md:table">
                <thead className="bg-muted text-left text-xs text-muted-foreground"><tr><th className="p-3 font-medium">Assinante</th><th className="font-medium">Plano</th><th className="font-medium">Atendimentos</th><th className="font-medium">Status</th><th className="font-medium">Vencimento</th></tr></thead>
                <tbody>
                  {list.map((c) => {
                    const plan = planOf(c);
                    return (
                      <tr key={c.id} className={cn("cursor-pointer border-t transition-colors", sel === c.id && "bg-accent")} onClick={() => setSel(c.id)}>
                        <td className="p-3"><span className="flex items-center gap-3 font-semibold"><Avatar name={c.name} dark />{c.name}</span></td>
                        <td>{plan?.name ?? <span className="text-muted-foreground">—</span>}</td>
                        <td className="text-muted-foreground">{(() => { const total = plan ? planTotal(plan) : 0; return total === null ? "Ilimitado" : `${usageTotal(c.usage)}/${total}`; })()}</td>
                        <td>{c.status ? <StatusPill kind={c.status} /> : "—"}</td>
                        <td className="text-muted-foreground">{c.renewDay ? `Dia ${c.renewDay}` : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {/* Mobile: cards */}
              <ul className="divide-y md:hidden">
                {list.map((c) => {
                  const plan = planOf(c);
                  const total = plan ? planTotal(plan) : 0;
                  return (
                    <li key={c.id}>
                      <button onClick={() => setSel(c.id)} className={cn("flex w-full items-center gap-3 p-3 text-left", sel === c.id && "bg-accent")}>
                        <Avatar name={c.name} dark />
                        <span className="min-w-0 flex-1">
                          <b className="block truncate">{c.name}</b>
                          <span className="text-xs text-muted-foreground">{plan?.name ?? "Sem plano"} · {total === null ? "ilimitado" : `${usageTotal(c.usage)}/${total}`}</span>
                        </span>
                        {c.status && <StatusPill kind={c.status} />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        {current ? (() => {
          const plan = planOf(current);
          const total = plan ? planTotal(plan) : null;
          const used = usageTotal(current.usage);
          const pct = total ? Math.min(100, Math.round((used / total) * 100)) : 100;
          return (
            <aside className="h-fit overflow-hidden rounded-2xl border bg-card">
              <div className="relative bg-ink p-5 text-ink-foreground">
                <div className="gold-line absolute top-4 right-0 h-px w-2/3 -rotate-6 opacity-60" />
                <div className="flex items-center gap-3">
                  <Avatar name={current.name} dark />
                  <div className="min-w-0 flex-1"><h2 className="truncate font-bold">{current.name}</h2><p className="text-xs text-ink-muted">{current.renewDay ? `Vence dia ${current.renewDay}` : plan?.name ?? "Sem plano"}</p></div>
                  {current.status && <StatusPill kind={current.status} onDark />}
                </div>
                <div className="mt-4 rounded-xl bg-ink-foreground/5 p-4 ring-1 ring-ink-foreground/10">
                  <p className="text-xs text-ink-muted">{plan?.name ?? "Sem plano"} · {plan ? brl(plan.price) : ""}/mês</p>
                  <p className="mt-1 font-bold">{total !== null ? `${used} de ${total} atendimentos usados` : "Atendimentos ilimitados"}</p>
                  {total !== null && <div className="mt-2 h-1.5 rounded-full bg-sidebar-accent"><div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} /></div>}
                </div>
              </div>
              <div className="space-y-2 p-5">
                {current.status === "atrasado" && <GoldButton onClick={() => setChargeFor(current.id)} arrow={false} className="flex w-full items-center justify-center gap-2"><MessageCircle className="h-4 w-4" />Cobrar</GoldButton>}
                <button onClick={() => setFichaFor(current.id)} className="flex w-full items-center justify-center gap-1 text-center text-sm font-semibold underline">Abrir ficha completa<ArrowUpRight className="h-3.5 w-3.5" /></button>
              </div>
            </aside>
          );
        })() : (
          <aside className="hidden h-fit flex-col items-center rounded-2xl border border-dashed p-8 text-center text-muted-foreground md:flex">
            <Crown className="h-8 w-8" />
            <p className="mt-3 font-semibold text-foreground">Nenhum assinante selecionado</p>
            <p className="mt-1 text-sm">Clique em um assinante na lista para ver o resumo.</p>
          </aside>
        )}
      </div>

      {newOpen && <NovoAssinante onClose={() => setNewOpen(false)} />}
      {chargeFor && <Cobrar clientId={chargeFor} onClose={() => setChargeFor(null)} />}
      {fichaFor && <Sheet onClose={() => setFichaFor(null)}><ClubMemberDetailContent id={fichaFor} onClose={() => setFichaFor(null)} /></Sheet>}
    </div>
  );
}

function NovoAssinante({ onClose }: { onClose: () => void }) {
  const { clients, clubPlans } = useStore((s) => s);
  const [q, setQ] = useState("");
  const [clientId, setClientId] = useState<string | null>(null);
  const [planId, setPlanId] = useState(clubPlans[0]?.id ?? "");
  const [renewDay, setRenewDay] = useState(5);
  const [firstPaid, setFirstPaid] = useState(true);
  const [method, setMethod] = useState<PaymentMethod>("pix");
  const [busy, setBusy] = useState(false);
  const eligible = clients.filter((c) => !c.club);
  const filtered = eligible.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()) || c.phone.includes(q));
  const client = clients.find((c) => c.id === clientId);
  const plan = clubPlans.find((p) => p.id === planId);

  const submit = async () => {
    if (!clientId || !plan) { toast.error("Escolha o cliente e o plano."); return; }
    setBusy(true);
    try {
      const total = planTotal(plan);
      await setState((s) => ({
        ...s,
        clients: s.clients.map((c) => (c.id === clientId ? { ...c, club: true, status: "em_dia", cutsUsed: 0, cutsTotal: total ?? 0, usage: {}, planId: plan.id, renewDay } : c)),
        payments: firstPaid ? [...s.payments, { id: uid(), date: todayISO(), clientId, amount: plan.price, method, note: `${plan.name} · 1ª mensalidade` }] : s.payments,
      }));
      toast.success("Assinante adicionado ao Clube!"); onClose();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink/60 md:items-center md:p-6" onClick={onClose}>
      <div className="flex w-full flex-col overflow-auto bg-card p-6 md:max-w-sm md:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <h2 className="text-2xl font-bold">Novo assinante</h2>
          <button onClick={onClose} className="rounded-full border p-2" aria-label="Fechar"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-5 space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium">Cliente</p>
            {client ? (
              <button type="button" onClick={() => setClientId(null)} className="flex w-full items-center gap-3 rounded-lg border-2 border-foreground p-2 text-left text-sm">
                <Avatar name={client.name} dark /><span className="flex-1 font-semibold">{client.name}</span><span className="text-xs text-muted-foreground underline">Trocar</span>
              </button>
            ) : (
              <div>
                <label className="flex h-11 items-center gap-2 rounded-lg border px-3"><Search className="h-4 w-4" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar cliente" className="w-full bg-transparent text-base outline-none md:text-sm" /></label>
                <div className="mt-2 max-h-32 space-y-1 overflow-auto">
                  {filtered.map((c) => <button key={c.id} type="button" onClick={() => setClientId(c.id)} className="flex w-full items-center gap-2 rounded-lg bg-muted p-2 text-left text-sm"><Avatar name={c.name} dark />{c.name}</button>)}
                  {filtered.length === 0 && <p className="p-2 text-sm text-muted-foreground">Nenhum cliente disponível.</p>}
                </div>
              </div>
            )}
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Plano</p>
            <div className="space-y-2">
              {clubPlans.map((p) => { const total = planTotal(p); return (
                <button key={p.id} type="button" onClick={() => setPlanId(p.id)} className={cn("flex w-full items-center justify-between rounded-lg border-2 p-2.5 text-left text-sm", planId === p.id ? "border-foreground" : "border-transparent bg-muted")}>
                  <span><b>{p.name}</b><br /><span className="text-xs text-muted-foreground">{total === null ? "Ilimitado" : `${total} atendimentos/mês`}</span></span>
                  <b>{brl(p.price)}/mês</b>
                </button>
              ); })}
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Dia de vencimento</p>
            <div className="flex flex-wrap items-center gap-2">
              {[5, 10, 15, 20].map((d) => <button key={d} type="button" onClick={() => setRenewDay(d)} className={cn("h-9 w-9 shrink-0 rounded-full text-sm", renewDay === d ? "bg-ink text-ink-foreground" : "bg-muted")}>{d}</button>)}
              <label className="flex h-9 items-center gap-1.5 rounded-full bg-muted px-3 text-sm has-[:focus]:bg-card has-[:focus]:ring-2 has-[:focus]:ring-gold">
                Dia
                <input type="number" min={1} max={31} value={renewDay} onChange={(e) => setRenewDay(Math.min(31, Math.max(1, Number(e.target.value) || 1)))} className="w-10 bg-transparent text-center outline-none" />
              </label>
            </div>
          </div>
          <button type="button" onClick={() => setFirstPaid(!firstPaid)} className="flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-sm">
            <span>Primeiro pagamento<br /><span className="text-xs font-normal text-muted-foreground">já recebido agora</span></span>
            <span className={cn("relative h-5 w-9 rounded-full transition-colors", firstPaid ? "bg-gold" : "bg-muted")}><span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-card transition-transform", firstPaid ? "translate-x-4" : "translate-x-0.5")} /></span>
          </button>
          {firstPaid && (
            <div className="grid grid-cols-2 gap-2">
              {(["pix", "credito", "debito", "dinheiro"] as const).map((m) => <button key={m} type="button" onClick={() => setMethod(m)} className={cn("rounded-lg py-2 text-sm font-semibold capitalize", method === m ? "bg-ink text-ink-foreground" : "bg-muted")}>{m}</button>)}
            </div>
          )}
          {plan && <div className="rounded-lg bg-muted p-3 text-sm"><div className="flex justify-between"><span className="text-muted-foreground">Resumo</span><b>{plan.name}</b></div><div className="flex justify-between"><span className="text-muted-foreground">Vencimento</span><b>Dia {renewDay}</b></div></div>}
          <GoldButton onClick={submit} disabled={busy} arrow={false} className="w-full">{busy ? "Salvando…" : "Adicionar ao Clube"}</GoldButton>
        </div>
      </div>
    </div>
  );
}

function Cobrar({ clientId, onClose }: { clientId: string; onClose: () => void }) {
  const { clients, clubPlans } = useStore((s) => s);
  const [busy, setBusy] = useState(false);
  const c = clients.find((x) => x.id === clientId);
  const plan = clubPlans.find((p) => p.id === c?.planId);
  if (!c || !plan) return null;
  const msg = `Oi, ${c.name}! Tudo bem? Passando pra lembrar que a mensalidade do seu Clube na Recorte (${plan.name} · ${brl(plan.price)}) está em aberto. Pode confirmar o pagamento quando puder? Obrigado!`;
  const wa = `https://wa.me/55${c.phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;
  const markPaid = async () => {
    setBusy(true);
    try {
      await setState((s) => ({ ...s, clients: s.clients.map((x) => (x.id === clientId ? { ...x, status: "em_dia" } : x)), payments: [...s.payments, { id: uid(), date: todayISO(), clientId, amount: plan.price, method: "pix", note: `${plan.name} · mensalidade` }] }));
      toast.success("Pagamento confirmado!"); onClose();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink/60 md:items-center md:p-6" onClick={onClose}>
      <div className="flex w-full flex-col overflow-auto bg-card p-6 md:max-w-sm md:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <h2 className="text-2xl font-bold">Cobrar {c.name}</h2>
          <button onClick={onClose} className="rounded-full border p-2" aria-label="Fechar"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-2"><StatusPill kind="atrasado" /></div>
        <p className="mt-3 text-sm text-muted-foreground">{msg}</p>
        <div className="mt-5 space-y-2">
          <a href={wa} target="_blank" rel="noreferrer" className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primary-foreground shadow-gold"><MessageCircle className="h-4 w-4" />Abrir WhatsApp</a>
          <button onClick={() => void markPaid()} disabled={busy} className="h-11 w-full rounded-xl border-2 border-foreground text-sm font-semibold">{busy ? "Salvando…" : "Marcar como pago"}</button>
        </div>
      </div>
    </div>
  );
}
