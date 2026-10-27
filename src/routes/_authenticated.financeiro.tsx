import { pageIdentity } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, AlertCircle, Target, Search, Wallet, TrendingDown, TrendingUp, Banknote, CreditCard, Landmark, HandCoins, ArrowUpRight, QrCode as QrCodeIcon } from "lucide-react";
import { toast } from "sonner";
import { Avatar, Field, GoldButton } from "@/components/recorte/ui";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { brl, setState, todayISO, uid, useStore, type Client, type PaymentMethod } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/financeiro")({
  staticData: { sitemap: false },
  head: () => ({
    links: pageIdentity("/financeiro").links, meta: [...pageIdentity("/financeiro").meta,{ title: "Financeiro — Recorte" }, { name: "description", content: "Entradas, despesas e Pix da sua barbearia." }, { property: "og:title", content: "Financeiro — Recorte" }, { property: "og:description", content: "Entradas, despesas e Pix da sua barbearia." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Financeiro,
});

const PERIODS = ["Hoje", "Semana", "Mês"] as const;
type Period = (typeof PERIODS)[number];
const CATEGORIES = ["Produtos", "Aluguel", "Contas", "Equipamentos", "Outros"];
const METHODS: { v: PaymentMethod; label: string }[] = [
  { v: "pix", label: "Pix" },
  { v: "credito", label: "Crédito" },
  { v: "debito", label: "Débito" },
  { v: "dinheiro", label: "Dinheiro" },
  { v: "fiado", label: "Fiado" },
];
const methodLabel = (m: PaymentMethod) => METHODS.find((x) => x.v === m)?.label ?? m;
const METHOD_ICON: Record<PaymentMethod, typeof Banknote> = { pix: QrCodeIcon, credito: CreditCard, debito: Landmark, dinheiro: Banknote, fiado: HandCoins };
const monthKey = () => todayISO().slice(0, 7);

const rangeStart = (period: Period) => {
  const d = new Date();
  if (period === "Hoje") d.setHours(0, 0, 0, 0);
  else if (period === "Semana") d.setDate(d.getDate() - d.getDay());
  else d.setDate(1);
  return d;
};
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const weekOf = (dateISO: string) => Math.floor((Number(dateISO.slice(8, 10)) - 1) / 7);

function Financeiro() {
  const { appointments, clients, services, expenses, payments, goals } = useStore((s) => s);
  const [period, setPeriod] = useState<Period>("Mês");
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [pixOpen, setPixOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);
  const start = iso(rangeStart(period));
  const today = todayISO();
  const sv = (id: string) => services.find((s) => s.id === id);
  const cl = (id: string) => clients.find((c) => c.id === id);

  const incomeAppts = appointments.filter((a) => a.status !== "pix_pendente" && a.date >= start && a.date <= today);
  const periodPayments = payments.filter((p) => p.method !== "fiado" && p.date >= start && p.date <= today);
  const income = incomeAppts.reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0) + periodPayments.reduce((n, p) => n + p.amount, 0);
  const periodExpenses = expenses.filter((e) => e.date >= start && e.date <= today);
  const spent = periodExpenses.reduce((n, e) => n + e.amount, 0);
  const profit = income - spent;

  const pendingPix = appointments.filter((a) => a.status === "pix_pendente").sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
  const fiadoPending = payments.filter((p) => p.method === "fiado");
  const pendingTotal = pendingPix.reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0) + fiadoPending.reduce((n, p) => n + p.amount, 0);
  const pendingClients = new Set([...pendingPix.map((a) => a.clientId), ...fiadoPending.map((p) => p.clientId)]).size;

  const clubIncome = incomeAppts.filter((a) => cl(a.clientId)?.club).reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0);
  const avulsoIncome = incomeAppts.filter((a) => !cl(a.clientId)?.club).reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0) + periodPayments.reduce((n, p) => n + p.amount, 0);
  const clubPct = income > 0 ? Math.round((clubIncome / income) * 100) : 0;

  const methodBreakdown = METHODS.filter((m) => m.v !== "fiado").map((m) => ({ ...m, total: periodPayments.filter((p) => p.method === m.v).reduce((n, p) => n + p.amount, 0) }));
  const methodTotal = methodBreakdown.reduce((n, m) => n + m.total, 0);
  const cardTotal = (methodBreakdown.find((m) => m.v === "credito")?.total ?? 0) + (methodBreakdown.find((m) => m.v === "debito")?.total ?? 0);

  const month = monthKey();
  const goal = goals.find((g) => g.month === month);
  const monthStart = `${month}-01`;
  const monthApptIncome = appointments.filter((a) => a.status !== "pix_pendente" && a.date >= monthStart && a.date <= today).reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0);
  const monthPaymentIncome = payments.filter((p) => p.method !== "fiado" && p.date >= monthStart && p.date <= today).reduce((n, p) => n + p.amount, 0);
  const monthIncome = monthApptIncome + monthPaymentIncome;
  const avgTicket = services.length > 0 ? services.reduce((n, s) => n + s.price, 0) / services.length : 40;
  const goalPct = goal ? Math.min(100, Math.round((monthIncome / goal.amount) * 100)) : 0;
  const remaining = goal ? Math.max(0, goal.amount - monthIncome) : 0;
  const cutsNeeded = goal ? Math.ceil(remaining / avgTicket) : 0;
  const daysLeftInMonth = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate() - Number(today.slice(8, 10)) + 1;

  const receivableOn = (dateISO: string) =>
    pendingPix.filter((a) => a.date === dateISO).reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0) +
    fiadoPending.filter((p) => p.date === dateISO).reduce((n, p) => n + p.amount, 0);
  const receivableInWeek = (i: number) =>
    pendingPix.filter((a) => weekOf(a.date) === i).reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0) +
    fiadoPending.filter((p) => weekOf(p.date) === i).reduce((n, p) => n + p.amount, 0);

  const buckets = period === "Mês"
    ? Array.from({ length: 5 }, (_, i) => ({ label: `Sem ${i + 1}`, income: incomeAppts.filter((a) => weekOf(a.date) === i).reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0), expense: periodExpenses.filter((e) => weekOf(e.date) === i).reduce((n, e) => n + e.amount, 0), receivable: receivableInWeek(i) })).filter((b, i, arr) => b.income > 0 || b.expense > 0 || b.receivable > 0 || i < arr.length - 1)
    : period === "Semana"
      ? Array.from({ length: 7 }, (_, i) => { const d = new Date(rangeStart("Semana")); d.setDate(d.getDate() + i); const di = iso(d); return { label: d.toLocaleDateString("pt-BR", { weekday: "short" }).slice(0, 3), income: incomeAppts.filter((a) => a.date === di).reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0), expense: periodExpenses.filter((e) => e.date === di).reduce((n, e) => n + e.amount, 0), receivable: receivableOn(di) }; })
      : [{ label: "Hoje", income, expense: spent, receivable: receivableOn(today) }];
  const maxBucket = Math.max(1, ...buckets.map((b) => Math.max(b.income, b.expense, b.receivable)));

  const moves = [
    ...incomeAppts.map((a) => ({ id: a.id, date: a.date, label: `${sv(a.serviceId)?.name ?? "Serviço"} · ${cl(a.clientId)?.name ?? "Cliente"}`, amount: a.price ?? sv(a.serviceId)?.price ?? 0, kind: "in" as const })),
    ...periodPayments.map((p) => ({ id: p.id, date: p.date, label: `${cl(p.clientId)?.name ?? "Cliente"} · ${methodLabel(p.method)}`, amount: p.amount, kind: "in" as const })),
    ...periodExpenses.map((e) => ({ id: e.id, date: e.date, label: e.description || e.category, amount: -e.amount, kind: "out" as const })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);

  const confirmPix = async (id: string) => {
    try { await setState((s) => ({ ...s, appointments: s.appointments.map((a) => (a.id === id ? { ...a, status: "confirmado" } : a)) })); toast.success("Pix confirmado"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
  };
  const confirmAllPix = async () => {
    try { await setState((s) => ({ ...s, appointments: s.appointments.map((a) => (a.status === "pix_pendente" ? { ...a, status: "confirmado" } : a)) })); toast.success("Recebimentos confirmados"); setPixOpen(false); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
  };

  return (
    <div className="mx-auto max-w-6xl p-5 md:p-8">
      <header className="flex flex-wrap items-center gap-3">
        <div className="flex-1"><h1 className="text-2xl font-bold">Financeiro</h1><p className="text-sm text-muted-foreground first-letter:uppercase">{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p></div>
        <div className="flex overflow-hidden rounded-lg border">
          {PERIODS.map((p) => <button key={p} onClick={() => setPeriod(p)} className={cn("px-3 py-1.5 text-sm font-semibold", period === p ? "bg-ink text-ink-foreground" : "text-muted-foreground")}>{p}</button>)}
        </div>
      </header>

      <div className="mt-5 grid gap-4 md:grid-cols-[1fr_1fr_1.2fr]">
        <div className="flex items-center gap-3 rounded-2xl border bg-card p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-success/15 text-success"><TrendingUp className="h-[18px] w-[18px]" /></span>
          <div className="min-w-0"><p className="text-sm text-muted-foreground">Entradas</p><p className="font-display text-xl font-bold tracking-tight">{brl(income)}</p></div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border bg-card p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive"><TrendingDown className="h-[18px] w-[18px]" /></span>
          <div className="min-w-0"><p className="text-sm text-muted-foreground">Despesas</p><p className="font-display text-xl font-bold tracking-tight">{brl(spent)}</p></div>
        </div>
        <div className="relative flex items-center gap-3 overflow-hidden rounded-2xl bg-ink p-5 text-ink-foreground">
          <div className="gold-line absolute top-4 right-0 h-px w-2/3 -rotate-6 opacity-60" />
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold"><Wallet className="h-[18px] w-[18px]" /></span>
          <div className="min-w-0"><p className="text-sm text-ink-muted">Lucro estimado</p><p className="font-display text-xl font-bold tracking-tight text-gold">{brl(profit)}</p></div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <button onClick={() => setExpenseOpen(true)} className="flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-gold"><Plus className="h-4 w-4" />Lançar despesa</button>
        <button onClick={() => setPaymentOpen(true)} className="flex h-11 items-center gap-2 rounded-xl border-2 border-foreground px-5 text-sm font-bold"><Plus className="h-4 w-4" />Registrar recebimento</button>
      </div>

      <section className="mt-4 rounded-2xl border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-bold"><Target className="h-4 w-4 text-gold" />Meta do mês</h2>
          <button onClick={() => setGoalOpen(true)} className="text-sm font-semibold underline">{goal ? "Editar meta" : "Definir meta"}</button>
        </div>
        {goal ? (
          <>
            <div className="mt-3 flex items-end justify-between text-sm"><span className="font-bold">{brl(monthIncome)}</span><span className="text-muted-foreground">meta {brl(goal.amount)}</span></div>
            <div className="mt-1.5 h-2.5 rounded-full bg-muted"><div className="h-full rounded-full bg-gold transition-all" style={{ width: `${goalPct}%` }} /></div>
            <p className="mt-2 text-sm text-muted-foreground">
              {remaining > 0
                ? <>Faltam <b className="text-foreground">{brl(remaining)}</b> · cerca de <b className="text-foreground">{cutsNeeded} corte{cutsNeeded !== 1 ? "s" : ""}</b> (ticket médio {brl(avgTicket)}) {daysLeftInMonth > 0 && <>em {daysLeftInMonth} dia{daysLeftInMonth !== 1 ? "s" : ""}</>}</>
                : <>Meta batida! 🎉 Você já passou {brl(monthIncome - goal.amount)} da meta.</>}
            </p>
          </>
        ) : <p className="mt-2 text-sm text-muted-foreground">Defina quanto quer faturar neste mês pra acompanhar o progresso e saber quantos cortes faltam.</p>}
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-5 font-bold">Por {period === "Mês" ? "semana" : period === "Semana" ? "dia" : "hoje"}</h2>
          <div className="relative h-44">
            <div className="absolute inset-x-0 top-0 h-px bg-border" /><div className="absolute inset-x-0 top-1/2 h-px bg-border/60" /><div className="absolute inset-x-0 bottom-0 h-px bg-border" />
            <div className="flex h-full items-end gap-1">
              {buckets.map((b, i) => (
                <div key={i} className="group flex flex-1 flex-col items-center justify-end gap-1 self-stretch">
                  <div className="flex h-full w-full items-end justify-center gap-[3px]">
                    {b.income > 0 && (
                      <div className="group/bar relative flex w-3 flex-col justify-end rounded-t-[3px] bg-ink transition-[filter] hover:brightness-110" style={{ height: `${Math.max((b.income / maxBucket) * 100, 3)}%` }}>
                        <span className="pointer-events-none absolute -top-6 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded bg-ink px-1.5 py-0.5 text-[10px] font-semibold text-ink-foreground opacity-0 shadow-md transition-opacity group-hover/bar:opacity-100">{brl(b.income)}</span>
                      </div>
                    )}
                    {b.expense > 0 && (
                      <div className="group/bar relative flex w-3 flex-col justify-end rounded-t-[3px] bg-muted-foreground/30 transition-[filter] hover:brightness-90" style={{ height: `${Math.max((b.expense / maxBucket) * 100, 3)}%` }}>
                        <span className="pointer-events-none absolute -top-6 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded bg-ink px-1.5 py-0.5 text-[10px] font-semibold text-ink-foreground opacity-0 shadow-md transition-opacity group-hover/bar:opacity-100">{brl(b.expense)}</span>
                      </div>
                    )}
                    {b.receivable > 0 && (
                      <div className="group/bar relative flex w-3 flex-col justify-end rounded-t-[3px] bg-gold transition-[filter] hover:brightness-110" style={{ height: `${Math.max((b.receivable / maxBucket) * 100, 3)}%` }}>
                        <span className="pointer-events-none absolute -top-6 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded bg-ink px-1.5 py-0.5 text-[10px] font-semibold text-ink-foreground opacity-0 shadow-md transition-opacity group-hover/bar:opacity-100">{brl(b.receivable)}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-1 flex gap-1">{buckets.map((b, i) => <span key={i} className="flex-1 text-center text-xs text-muted-foreground">{b.label}</span>)}</div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ink" />Entradas</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-muted-foreground/30" />Despesas</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-gold" />A receber</span>
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-4 font-bold">De onde vem</h2>
          {income > 0 ? (
            <div className="flex items-center gap-5">
              <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0 -rotate-90">
                <circle cx="50" cy="50" r="40" fill="none" stroke="var(--border)" strokeWidth="14" />
                <circle cx="50" cy="50" r="40" fill="none" stroke="var(--ink)" strokeWidth="14" strokeDasharray={`${((100 - clubPct) / 100) * 251.2} 251.2`} strokeLinecap="round" />
                <circle cx="50" cy="50" r="40" fill="none" stroke="var(--gold)" strokeWidth="14" strokeDasharray={`${(clubPct / 100) * 251.2} 251.2`} strokeDashoffset={`-${((100 - clubPct) / 100) * 251.2}`} strokeLinecap="round" />
                <text x="50" y="50" textAnchor="middle" dominantBaseline="central" className="rotate-90 fill-foreground font-display text-[15px] font-bold" style={{ transformOrigin: "50px 50px" }}>{brl(income).replace("R$ ", "")}</text>
              </svg>
              <div className="space-y-2 text-sm">
                <p className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-gold" />Clube · {brl(clubIncome)} · {clubPct}%</p>
                <p className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ink" />Avulso · {brl(avulsoIncome)} · {100 - clubPct}%</p>
              </div>
            </div>
          ) : <p className="text-sm text-muted-foreground">Sem entradas no período.</p>}
        </section>
      </div>

      <section className="mt-4 rounded-2xl border bg-card p-5">
        <h2 className="mb-3 font-bold">Formas de recebimento</h2>
        {methodTotal === 0 ? <p className="text-sm text-muted-foreground">Nenhum recebimento manual registrado no período. Use "Registrar recebimento" abaixo.</p> : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {methodBreakdown.map((m) => {
                const Icon = METHOD_ICON[m.v];
                return (
                  <div key={m.v} className="rounded-xl bg-muted p-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-card text-foreground"><Icon className="h-4 w-4" /></span>
                    <p className="mt-2 text-xs text-muted-foreground">{m.label}</p>
                    <p className="font-bold">{brl(m.total)}</p>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Crédito + Débito: <b className="text-foreground">{brl(cardTotal)}</b></p>
          </>
        )}
      </section>

      {pendingPix.length > 0 && (
        <button onClick={() => setPixOpen(true)} className="mt-4 flex w-full items-center justify-between rounded-xl bg-warning/15 px-4 py-3 text-left text-sm ring-1 ring-warning/30">
          <span className="flex items-center gap-3 font-semibold"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-warning/25"><AlertCircle className="h-4 w-4" /></span>{pendingPix.length} Pix pra confirmar · {brl(pendingTotal)}</span>
          <span className="flex shrink-0 items-center gap-1 font-bold underline">Confirmar<ArrowUpRight className="h-3.5 w-3.5" /></span>
        </button>
      )}

      <Link to="/financeiro/a-receber" className="mt-4 flex items-center justify-between rounded-2xl border bg-card p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted"><HandCoins className="h-4 w-4" /></span>
          <div><p className="text-sm text-muted-foreground">A receber</p><p className="text-xl font-bold">{brl(pendingTotal)}</p><p className="text-xs text-muted-foreground">{pendingClients} cliente(s)</p></div>
        </div>
        <span className="flex shrink-0 items-center gap-1 text-sm font-semibold underline">Ver detalhes<ArrowUpRight className="h-3.5 w-3.5" /></span>
      </Link>

      <section className="mt-6 rounded-2xl border bg-card p-5">
        <h2 className="mb-3 font-bold">Últimas movimentações</h2>
        {moves.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma movimentação neste período.</p> : (
          <ul className="divide-y">
            {moves.map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", m.kind === "in" ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive")}>
                  {m.kind === "in" ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{m.label}</span>
                  <span className="text-xs text-muted-foreground">{m.date.split("-").reverse().slice(0, 2).join("/")}</span>
                </span>
                <b className={cn("shrink-0", m.kind === "in" ? "text-success" : "text-destructive")}>{m.kind === "in" ? "+" : "−"}{brl(Math.abs(m.amount))}</b>
              </li>
            ))}
          </ul>
        )}
      </section>

      {expenseOpen && <NovaDespesa onClose={() => setExpenseOpen(false)} />}
      {paymentOpen && <RegistrarRecebimento clients={clients} onClose={() => setPaymentOpen(false)} />}
      {goalOpen && <DefinirMeta current={goal?.amount} onClose={() => setGoalOpen(false)} />}

      <Sheet open={pixOpen} onOpenChange={(o) => !o && setPixOpen(false)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-warning/15 text-warning"><QrCodeIcon className="h-5 w-5" /></span>
            <div><h2 className="text-xl font-bold">Confirmar Pix</h2><p className="text-sm text-muted-foreground">{pendingPix.length} pra confirmar</p></div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">O Recorte não acessa seu dinheiro. Confirme aqui quando o Pix cair na sua conta.</p>
          <ul className="mt-4 space-y-2">
            {pendingPix.map((a) => {
              const s = sv(a.serviceId); const c = cl(a.clientId);
              return (
                <li key={a.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                  <div><b>{c?.name ?? "Cliente"} · {s?.name ?? "Serviço"}</b><br /><span className="text-xs text-muted-foreground">{a.date.split("-").reverse().slice(0, 2).join("/")} · {brl(a.price ?? s?.price ?? 0)}</span></div>
                  <button onClick={() => void confirmPix(a.id)} className="rounded-lg border-2 border-foreground px-2 py-1 text-xs font-semibold">Recebi</button>
                </li>
              );
            })}
          </ul>
          <GoldButton onClick={confirmAllPix} arrow={false} className="mt-5 w-full">Confirmar {pendingPix.length} recebimento{pendingPix.length > 1 ? "s" : ""}</GoldButton>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function NovaDespesa({ onClose }: { onClose: () => void }) {
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>(CATEGORIES[0] ?? "Outros");
  const [date, setDate] = useState(todayISO());
  const [recurring, setRecurring] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(amount.replace(",", "."));
    if (!Number.isFinite(n) || n <= 0) { toast.error("Informe um valor válido."); return; }
    setBusy(true);
    try {
      await setState((s) => ({ ...s, expenses: [...s.expenses, { id: uid(), date, amount: n, description: description.trim(), category, recurring }] }));
      toast.success("Despesa lançada!"); onClose();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  };
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive"><TrendingDown className="h-5 w-5" /></span>
          <h2 className="text-xl font-bold">Lançar despesa</h2>
        </div>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label="Valor" type="number" min={0} step="0.01" autoFocus placeholder="0,00" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <Field label="Descrição" autoComplete="off" placeholder="Ex.: Produtos de barba" value={description} onChange={(e) => setDescription(e.target.value)} />
          <div>
            <p className="mb-2 text-sm font-medium">Categoria</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => <button key={c} type="button" onClick={() => setCategory(c)} className={cn("rounded-full px-3 py-1.5 text-sm", category === c ? "bg-ink text-ink-foreground" : "bg-muted")}>{c}</button>)}
            </div>
          </div>
          <Field label="Data" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <button type="button" onClick={() => setRecurring(!recurring)} className="flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-sm">
            Repetir todo mês
            <span className={cn("relative h-5 w-9 rounded-full transition-colors", recurring ? "bg-gold" : "bg-muted")}><span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-card transition-transform", recurring ? "translate-x-4" : "translate-x-0.5")} /></span>
          </button>
          <GoldButton type="submit" disabled={busy} arrow={false} className="w-full">{busy ? "Salvando…" : "Salvar despesa"}</GoldButton>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function RegistrarRecebimento({ clients, onClose }: { clients: Client[]; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [clientId, setClientId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("pix");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const filtered = clients.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()) || c.phone.includes(q));
  const client = clients.find((c) => c.id === clientId);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) { toast.error("Escolha o cliente."); return; }
    const n = Number(amount.replace(",", "."));
    if (!Number.isFinite(n) || n <= 0) { toast.error("Informe um valor válido."); return; }
    setBusy(true);
    try {
      const entry = { id: uid(), date, clientId, amount: n, method, ...(note.trim() ? { note: note.trim() } : {}) };
      await setState((s) => ({ ...s, payments: [...s.payments, entry] }));
      toast.success(method === "fiado" ? "Fiado registrado!" : "Recebimento registrado!"); onClose();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  };
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-success/15 text-success"><TrendingUp className="h-5 w-5" /></span>
          <h2 className="text-xl font-bold">Registrar recebimento</h2>
        </div>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium">Cliente</p>
            {client ? (
              <button type="button" onClick={() => setClientId(null)} className="flex w-full items-center gap-3 rounded-lg border-2 border-foreground p-2 text-left text-sm">
                <Avatar name={client.name} dark /><span className="flex-1 font-semibold">{client.name}</span><span className="text-xs text-muted-foreground underline">Trocar</span>
              </button>
            ) : (
              <div>
              <label className="flex h-11 items-center gap-2 rounded-lg border px-3"><Search className="h-4 w-4" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar cliente ou telefone" className="w-full bg-transparent text-base outline-none md:text-sm" /></label>
              <div className="mt-2 max-h-40 space-y-1 overflow-auto">
                {filtered.map((c) => (
                  <button key={c.id} type="button" onClick={() => setClientId(c.id)} className="flex w-full items-center gap-2.5 rounded-lg bg-muted p-2 text-left text-sm transition-colors hover:bg-accent">
                    <Avatar name={c.name} dark />
                    <span className="min-w-0"><b className="block truncate">{c.name}</b><span className="block truncate text-xs text-muted-foreground">{c.phone || "Sem telefone"}</span></span>
                  </button>
                ))}
                {filtered.length === 0 && <p className="p-2 text-sm text-muted-foreground">Nenhum cliente encontrado.</p>}
              </div>
              </div>
            )}
          </div>
          <Field label="Valor" type="number" min={0} step="0.01" placeholder="0,00" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <div>
            <p className="mb-2 text-sm font-medium">Forma de pagamento</p>
            <div className="grid grid-cols-3 gap-2">
              {METHODS.map((m) => <button key={m.v} type="button" onClick={() => setMethod(m.v)} className={cn("rounded-full px-3 py-1.5 text-center text-sm font-semibold transition-colors", method === m.v ? "bg-ink text-ink-foreground" : "bg-muted hover:bg-accent")}>{m.label}</button>)}
            </div>
            {method === "fiado" && <p className="mt-1.5 text-xs text-muted-foreground">Fiado entra em "A receber" até você marcar como recebido.</p>}
          </div>
          <Field label="Data" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <Field label="Nota (opcional)" autoComplete="off" placeholder="Ex.: Corte + barba" value={note} onChange={(e) => setNote(e.target.value)} />
          <GoldButton type="submit" disabled={busy} arrow={false} className="w-full">{busy ? "Salvando…" : "Salvar"}</GoldButton>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function DefinirMeta({ current, onClose }: { current?: number | undefined; onClose: () => void }) {
  const [amount, setAmount] = useState(current ? String(current) : "");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(amount.replace(",", "."));
    if (!Number.isFinite(n) || n <= 0) { toast.error("Informe um valor válido."); return; }
    setBusy(true);
    try {
      const month = monthKey();
      await setState((s) => ({ ...s, goals: [...s.goals.filter((g) => g.month !== month), { month, amount: n }] }));
      toast.success("Meta definida!"); onClose();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  };
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold"><Target className="h-5 w-5" /></span>
          <h2 className="text-xl font-bold">Meta do mês</h2>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">Quanto você quer faturar este mês? A gente mostra quantos cortes faltam pra chegar lá.</p>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label="Meta do mês (R$)" type="number" min={0} step="1" autoFocus placeholder="Ex.: 10000" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <GoldButton type="submit" disabled={busy} arrow={false} className="w-full">{busy ? "Salvando…" : "Salvar meta"}</GoldButton>
        </form>
      </SheetContent>
    </Sheet>
  );
}
