import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Check, CalendarX } from "lucide-react";
import { toast } from "sonner";
import { openNovoHorario } from "./_authenticated";
import { Avatar, StatusPill } from "@/components/recorte/ui";
import { setState, todayISO, useStore, useUser, type ApptStatus } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/agenda")({
  head: () => ({ meta: [{ title: "Agenda — Recorte" }, { name: "description", content: "Agenda do dia por barbeiro." }, { property: "og:title", content: "Agenda — Recorte" }, { property: "og:description", content: "Agenda do dia por barbeiro." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Agenda,
});

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const toMin = (t: string) => { const [h = 0, m = 0] = t.split(":").map(Number); return h * 60 + m; };
const addMin = (t: string, m: number) => { const x = toMin(t) + m; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };

const DAY_START = 9 * 60;
const DAY_END = 20 * 60;
const ROW_H = 64; // px per hour
const toY = (min: number) => ((min - DAY_START) / 60) * ROW_H;

const BORDER: Record<ApptStatus, string> = { concluido: "border-border", confirmado: "border-success/50", pix_pendente: "border-warning" };

function Agenda() {
  const user = useUser();
  const { appointments, clients, services, barbers: teamBarbers } = useStore((s) => s);
  const [date, setDate] = useState(todayISO());
  const [filter, setFilter] = useState("Todos");
  const [sel, setSel] = useState<string | null>(null);
  const d = new Date(date + "T12:00");
  const shift = (n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); setDate(iso(x)); };
  const day = appointments.filter((a) => a.date === date && (filter === "Todos" || a.barber === filter)).sort((a, b) => a.start.localeCompare(b.start));
  const cl = (id: string) => clients.find((c) => c.id === id);
  const sv = (id: string) => services.find((s) => s.id === id);
  const current = appointments.find((a) => a.id === sel) ?? day.find((a) => a.status !== "concluido");
  const setStatus = async (id: string, status: ApptStatus) => {
    try { await setState((s) => ({ ...s, appointments: s.appointments.map((a) => (a.id === id ? { ...a, status } : a)) })); toast.success(status === "concluido" ? "Atendimento concluído" : "Pix confirmado"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
  };
  const cancel = async (id: string) => {
    try { await setState((s) => ({ ...s, appointments: s.appointments.filter((a) => a.id !== id) })); setSel(null); toast("Horário cancelado"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
  };
  const week = Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() - 2 + i); return x; });
  const barbers = [...new Set([...(user ? [user.name] : []), ...teamBarbers.map((b) => b.name), ...appointments.map((a) => a.barber)])];
  const columns = filter === "Todos" ? barbers : [filter];
  const isToday = date === todayISO();
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const showNowLine = isToday && nowMin >= DAY_START && nowMin <= DAY_END;
  const hours = Array.from({ length: DAY_END / 60 - DAY_START / 60 + 1 }, (_, i) => DAY_START / 60 + i);
  const concludedCount = day.filter((a) => a.status === "concluido").length;
  const lunchStart = user?.shop.lunchStart ? toMin(user.shop.lunchStart) : null;
  const lunchEnd = user?.shop.lunchEnd ? toMin(user.shop.lunchEnd) : null;
  const hasLunch = lunchStart !== null && lunchEnd !== null && lunchEnd > lunchStart;

  const block = (a: typeof appointments[number]) => {
    const s = sv(a.serviceId);
    const client = cl(a.clientId);
    if (!s || !client) return null;
    const isCurrent = current?.id === a.id;
    const top = toY(toMin(a.start));
    const height = Math.max((s.minutes / 60) * ROW_H - 4, 34);
    return (
      <button
        key={a.id}
        onClick={() => setSel(a.id)}
        style={{ top, height }}
        className={cn(
          "absolute inset-x-0 overflow-hidden rounded-lg border-2 px-2.5 py-1.5 text-left text-xs transition-colors",
          isCurrent ? "border-foreground bg-ink text-ink-foreground shadow-lg" : cn("bg-card", BORDER[a.status]),
        )}
      >
        <b className="block truncate">{s.name} · {client.name}</b>
        <span className={cn("block truncate", isCurrent ? "opacity-70" : "text-muted-foreground")}>{a.start} – {addMin(a.start, s.minutes)}</span>
        <span className="mt-0.5 inline-block"><StatusPill kind={a.status} onDark={isCurrent} /></span>
      </button>
    );
  };

  return (
    <div className="mx-auto max-w-6xl p-5 md:p-8">
      <header className="flex flex-wrap items-center gap-3">
        <button onClick={() => shift(-1)} className="rounded border p-1"><ChevronLeft className="h-4 w-4" /></button>
        <button onClick={() => shift(1)} className="rounded border p-1"><ChevronRight className="h-4 w-4" /></button>
        <button onClick={() => setDate(todayISO())} className="rounded border-2 border-foreground px-3 py-0.5 text-sm">Hoje</button>
        <h1 className="flex-1 text-2xl font-bold first-letter:uppercase">{d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</h1>
        <div className="hidden overflow-hidden rounded-lg border md:flex">
          <span className="bg-ink px-3 py-1.5 text-sm font-semibold text-ink-foreground">Dia</span>
          <span title="Em breve" className="cursor-not-allowed px-3 py-1.5 text-sm text-muted-foreground/50">Semana</span>
        </div>
        <button onClick={openNovoHorario} className="hidden h-10 items-center gap-1 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground shadow-gold md:flex"><Plus className="h-4 w-4" />Novo horário</button>
      </header>

      <div className="mt-4 hidden items-center gap-4 text-xs text-muted-foreground md:flex">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-muted-foreground" />Concluído</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-success" />Confirmado</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-warning" />Pix pendente</span>
      </div>

      {/* Mobile date strip */}
      <div className="mt-4 flex gap-2 md:hidden">
        {week.map((w) => (
          <button key={iso(w)} onClick={() => setDate(iso(w))} className={cn("flex flex-1 flex-col items-center rounded-lg py-1.5 text-xs", iso(w) === date ? "bg-ink text-ink-foreground" : "")}>
            <span className="capitalize">{w.toLocaleDateString("pt-BR", { weekday: "short" }).slice(0, 3)}</span><b className="text-base">{w.getDate()}</b>
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {["Todos", ...barbers].map((b) => <button key={b} onClick={() => setFilter(b)} className={cn("rounded-full px-3 py-1 text-sm", filter === b ? "bg-ink text-ink-foreground" : "bg-muted")}>{b}</button>)}
        {concludedCount > 0 && <span className="ml-auto flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground md:hidden"><Check className="h-3.5 w-3.5" />{concludedCount} atendimento{concludedCount > 1 ? "s" : ""} concluído{concludedCount > 1 ? "s" : ""}</span>}
      </div>

      <div className="mt-5 grid gap-6 md:grid-cols-[1.6fr_1fr]">
        {/* Desktop: timeline grid by barber */}
        <div className="hidden overflow-x-auto rounded-2xl border bg-card md:block">
          <div className="grid" style={{ gridTemplateColumns: `3.5rem repeat(${columns.length}, minmax(10rem, 1fr))` }}>
            <div className="border-b" />
            {columns.map((b) => (
              <div key={b} className="flex items-center gap-2 border-b border-l px-3 py-2">
                <Avatar name={b} dark />
                <div className="text-sm"><b className="block leading-tight">{b}</b><span className="text-xs text-muted-foreground">{day.filter((a) => a.barber === b).length} horário{day.filter((a) => a.barber === b).length !== 1 ? "s" : ""}</span></div>
              </div>
            ))}
            <div className="relative" style={{ height: ROW_H * (hours.length - 1) }}>
              {hours.map((h) => <div key={h} className="relative border-t text-right text-xs text-muted-foreground" style={{ height: ROW_H }}><span className="absolute -top-2 right-1.5 bg-card px-0.5">{String(h).padStart(2, "0")}:00</span></div>)}
              {showNowLine && (
                <span className="absolute right-1.5 -translate-y-1/2 rounded-full border-2 border-foreground bg-card px-1.5 py-0.5 text-[10px] font-bold" style={{ top: toY(nowMin) }}>
                  {String(now.getHours()).padStart(2, "0")}:{String(now.getMinutes()).padStart(2, "0")}
                </span>
              )}
            </div>
            {columns.map((b) => (
              <div key={b} className="relative border-l" style={{ height: ROW_H * (hours.length - 1) }}>
                {hours.slice(0, -1).map((h) => <div key={h} className="border-t" style={{ height: ROW_H }} />)}
                {hasLunch && (
                  <div className="absolute inset-x-1 bg-muted/40" style={{ top: toY(lunchStart), height: toY(lunchEnd) - toY(lunchStart) }}>
                    <span className="flex h-full items-center justify-center text-xs text-muted-foreground">Almoço</span>
                  </div>
                )}
                {day.filter((a) => a.barber === b).map(block)}
                {showNowLine && (
                  <div className="absolute inset-x-0 z-10 flex items-center gap-1" style={{ top: toY(nowMin) }}>
                    <div className="h-px flex-1 bg-gold" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Mobile: simple list */}
        <ul className="space-y-2 md:hidden">
          {day.length === 0 && <li className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">Nenhum horário neste dia.</li>}
          {day.map((a) => {
            const s = sv(a.serviceId);
            const client = cl(a.clientId);
            if (!s || !client) return null;
            return (
              <li key={a.id}>
                <button onClick={() => setSel(a.id)} className={cn("flex w-full items-center gap-4 rounded-xl border-2 p-3 text-left", current?.id === a.id ? "border-foreground" : "border-transparent", a.status === "concluido" ? "bg-muted text-muted-foreground" : a.status === "confirmado" ? "bg-ink text-ink-foreground" : "bg-accent")}>
                  <span className="w-12 text-sm font-semibold">{a.start}</span>
                  <span className="flex-1 text-sm"><b>{s.name} · {client.name}</b><br /><span className="text-xs opacity-70">{a.start} – {addMin(a.start, s.minutes)} · com {a.barber}</span></span>
                  <StatusPill kind={a.status} />
                </button>
              </li>
            );
          })}
        </ul>

        {current && (() => {
          const c = cl(current.clientId); const s = sv(current.serviceId);
          if (!c || !s) return null;
          return (
            <aside className="h-fit rounded-2xl border bg-card p-5">
              <p className="text-sm text-muted-foreground">Detalhes do horário</p>
              <h2 className="mt-1 text-2xl font-bold">{s.name} · {c.name}</h2>
              <p className="text-sm text-muted-foreground">{current.start} – {addMin(current.start, s.minutes)} · com {current.barber}</p>
              <div className="mt-2"><StatusPill kind={current.status} /></div>
              <dl className="mt-4 space-y-2 border-t pt-4 text-sm">
                <Row k="Cliente" v={c.name} /><Row k="Serviço" v={`${s.name} · ${s.minutes} min`} />
                {c.club && <Row k="Clube" v={`${c.cutsUsed} de ${c.cutsTotal} cortes usados`} />}
              </dl>
              <div className="mt-5 space-y-2">
                {current.status === "pix_pendente" && <button onClick={() => void setStatus(current.id, "confirmado")} className="h-10 w-full rounded-lg border-2 border-foreground text-sm font-semibold">Confirmar Pix</button>}
                {current.status !== "concluido" && <button onClick={() => void setStatus(current.id, "concluido")} className="h-10 w-full rounded-lg bg-primary text-sm font-bold text-primary-foreground">Iniciar atendimento</button>}
                <button onClick={openNovoHorario} className="h-10 w-full rounded-lg border-2 border-foreground text-sm font-semibold">Remarcar</button>
                <button onClick={() => cancel(current.id)} className="w-full text-center text-sm underline">Cancelar horário</button>
              </div>
            </aside>
          );
        })()}
        {!current && (
          <aside className="hidden h-fit flex-col items-center rounded-2xl border border-dashed p-8 text-center text-muted-foreground md:flex">
            <CalendarX className="h-8 w-8" />
            <p className="mt-3 font-semibold text-foreground">Nenhum horário selecionado</p>
            <p className="mt-1 text-sm">Escolha um horário na agenda ao lado para ver os detalhes, ou marque um novo horário.</p>
            <button onClick={openNovoHorario} className="mt-4 h-10 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground shadow-gold">+ Novo horário</button>
          </aside>
        )}
      </div>
      <button onClick={openNovoHorario} className="mt-6 flex h-12 w-full items-center justify-center gap-1 rounded-xl bg-primary font-bold text-primary-foreground shadow-gold md:hidden"><Plus className="h-4 w-4" />Novo horário</button>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>;
}
