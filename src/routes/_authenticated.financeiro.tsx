import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, X, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Field, GoldButton } from "@/components/recorte/ui";
import { brl, setState, todayISO, uid, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/financeiro")({
  head: () => ({ meta: [{ title: "Financeiro — Recorte" }, { name: "description", content: "Entradas, despesas e Pix da sua barbearia." }, { property: "og:title", content: "Financeiro — Recorte" }, { property: "og:description", content: "Entradas, despesas e Pix da sua barbearia." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Financeiro,
});

const PERIODS = ["Hoje", "Semana", "Mês"] as const;
type Period = (typeof PERIODS)[number];
const CATEGORIES = ["Produtos", "Aluguel", "Contas", "Equipamentos", "Outros"];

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
  const { appointments, clients, services, expenses } = useStore((s) => s);
  const [period, setPeriod] = useState<Period>("Mês");
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [pixOpen, setPixOpen] = useState(false);
  const start = iso(rangeStart(period));
  const today = todayISO();
  const sv = (id: string) => services.find((s) => s.id === id);
  const cl = (id: string) => clients.find((c) => c.id === id);

  const incomeAppts = appointments.filter((a) => a.status !== "pix_pendente" && a.date >= start && a.date <= today);
  const income = incomeAppts.reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0);
  const periodExpenses = expenses.filter((e) => e.date >= start && e.date <= today);
  const spent = periodExpenses.reduce((n, e) => n + e.amount, 0);
  const profit = income - spent;

  const pendingPix = appointments.filter((a) => a.status === "pix_pendente").sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
  const pendingTotal = pendingPix.reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0);

  const clubIncome = incomeAppts.filter((a) => cl(a.clientId)?.club).reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0);
  const avulsoIncome = income - clubIncome;
  const clubPct = income > 0 ? Math.round((clubIncome / income) * 100) : 0;

  const buckets = period === "Mês"
    ? Array.from({ length: 5 }, (_, i) => ({ label: `Sem ${i + 1}`, income: incomeAppts.filter((a) => weekOf(a.date) === i).reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0), expense: periodExpenses.filter((e) => weekOf(e.date) === i).reduce((n, e) => n + e.amount, 0) })).filter((b, i, arr) => b.income > 0 || b.expense > 0 || i < arr.length - 1)
    : period === "Semana"
      ? Array.from({ length: 7 }, (_, i) => { const d = new Date(rangeStart("Semana")); d.setDate(d.getDate() + i); const di = iso(d); return { label: d.toLocaleDateString("pt-BR", { weekday: "short" }).slice(0, 3), income: incomeAppts.filter((a) => a.date === di).reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0), expense: periodExpenses.filter((e) => e.date === di).reduce((n, e) => n + e.amount, 0) }; })
      : [{ label: "Hoje", income, expense: spent }];
  const maxBucket = Math.max(1, ...buckets.map((b) => Math.max(b.income, b.expense)));

  const moves = [
    ...incomeAppts.map((a) => ({ id: a.id, date: a.date, label: `${sv(a.serviceId)?.name ?? "Serviço"} · ${cl(a.clientId)?.name ?? "Cliente"}`, amount: a.price ?? sv(a.serviceId)?.price ?? 0, kind: "in" as const }),
    ),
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

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">Entradas</p><p className="text-2xl font-bold">{brl(income)}</p></div>
        <div className="rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">Despesas</p><p className="text-2xl font-bold">{brl(spent)}</p></div>
        <div className="rounded-2xl bg-ink p-5 text-ink-foreground"><p className="text-sm text-ink-muted">Lucro estimado</p><p className="text-2xl font-bold text-gold">{brl(profit)}</p></div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-4 font-bold">Por {period === "Mês" ? "semana" : period === "Semana" ? "dia" : "hoje"}</h2>
          <div className="flex h-32 items-end gap-3">
            {buckets.map((b, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-24 w-full items-end justify-center gap-1">
                  <div className="w-2.5 rounded bg-ink" style={{ height: `${(b.income / maxBucket) * 100}%` }} />
                  <div className="w-2.5 rounded bg-muted-foreground/30" style={{ height: `${(b.expense / maxBucket) * 100}%` }} />
                </div>
                <span className="text-xs text-muted-foreground">{b.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-4 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ink" />Entradas</span><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-muted-foreground/30" />Despesas</span></div>
        </section>

        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-4 font-bold">De onde vem</h2>
          {income > 0 ? (
            <div className="flex items-center gap-4">
              <div className="h-24 w-24 shrink-0 rounded-full" style={{ background: `conic-gradient(var(--gold) 0% ${clubPct}%, var(--ink) ${clubPct}% 100%)` }} />
              <div className="space-y-2 text-sm">
                <p className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-gold" />Clube · {brl(clubIncome)} · {clubPct}%</p>
                <p className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ink" />Avulso · {brl(avulsoIncome)} · {100 - clubPct}%</p>
              </div>
            </div>
          ) : <p className="text-sm text-muted-foreground">Sem entradas no período.</p>}
        </section>
      </div>

      {pendingPix.length > 0 && (
        <button onClick={() => setPixOpen(true)} className="mt-4 flex w-full items-center justify-between rounded-xl bg-warning/20 px-4 py-3 text-left text-sm">
          <span className="flex items-center gap-2 font-semibold"><AlertCircle className="h-4 w-4" />{pendingPix.length} Pix pra confirmar · {brl(pendingTotal)}</span>
          <span className="font-bold underline">Confirmar →</span>
        </button>
      )}

      <Link to="/financeiro/a-receber" className="mt-4 flex items-center justify-between rounded-2xl border bg-card p-5">
        <div><p className="text-sm text-muted-foreground">A receber</p><p className="text-xl font-bold">{brl(pendingTotal)}</p><p className="text-xs text-muted-foreground">{new Set(pendingPix.map((a) => a.clientId)).size} cliente(s)</p></div>
        <span className="text-sm font-semibold underline">Ver detalhes →</span>
      </Link>

      <button onClick={() => setExpenseOpen(true)} className="mt-4 flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-gold"><Plus className="h-4 w-4" />Lançar despesa</button>

      <section className="mt-6 rounded-2xl border bg-card p-5">
        <h2 className="mb-3 font-bold">Últimas movimentações</h2>
        {moves.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma movimentação neste período.</p> : (
          <table className="w-full text-sm">
            <thead className="hidden text-left text-xs text-muted-foreground md:table-header-group"><tr><th className="py-2">Data</th><th>Movimentação</th><th className="text-right">Valor</th></tr></thead>
            <tbody>
              {moves.map((m) => (
                <tr key={m.id} className="border-t">
                  <td className="py-2 text-muted-foreground">{m.date.split("-").reverse().slice(0, 2).join("/")}</td>
                  <td>{m.label}</td>
                  <td className={cn("text-right font-semibold", m.kind === "in" ? "text-success" : "text-destructive")}>{m.kind === "in" ? "+" : "−"}{brl(Math.abs(m.amount))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {expenseOpen && <NovaDespesa onClose={() => setExpenseOpen(false)} />}

      {pixOpen && (
        <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink/60 md:items-center md:p-6" onClick={() => setPixOpen(false)}>
          <div className="flex w-full flex-col overflow-auto bg-card p-6 md:max-w-sm md:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div><h2 className="text-2xl font-bold">Confirmar Pix</h2><p className="text-sm text-muted-foreground">{pendingPix.length} pra confirmar</p></div>
              <button onClick={() => setPixOpen(false)} className="rounded-full border p-1.5" aria-label="Fechar"><X className="h-4 w-4" /></button>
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
          </div>
        </div>
      )}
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
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink/60 md:items-center md:p-6" onClick={onClose}>
      <div className="flex w-full flex-col overflow-auto bg-card p-6 md:max-w-sm md:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <h2 className="text-2xl font-bold">Lançar despesa</h2>
          <button onClick={onClose} className="rounded-full border p-1.5" aria-label="Fechar"><X className="h-4 w-4" /></button>
        </div>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label="Valor" type="number" min={0} step="0.01" autoFocus required placeholder="0,00" value={amount} onChange={(e) => setAmount(e.target.value)} />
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
      </div>
    </div>
  );
}
