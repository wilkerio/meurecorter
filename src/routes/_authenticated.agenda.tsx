import { pageIdentity } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { Fragment, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Check, CalendarX, Scissors, CalendarClock, QrCode, X } from "lucide-react";
import { toast } from "sonner";
import { openNovoHorario } from "./_authenticated";
import { Avatar, StatusPill } from "@/components/recorte/ui";
import { brl, setState, todayISO, useStore, useUser, type ApptStatus } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/agenda")({
  staticData: { sitemap: false },
  head: () => ({
    links: pageIdentity("/agenda").links, meta: [...pageIdentity("/agenda").meta,{ title: "Agenda — Recorte" }, { name: "description", content: "Agenda do dia por barbeiro." }, { property: "og:title", content: "Agenda — Recorte" }, { property: "og:description", content: "Agenda do dia por barbeiro." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Agenda,
});

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const toMin = (t: string) => { const [h = 0, m = 0] = t.split(":").map(Number); return h * 60 + m; };
const addMin = (t: string, m: number) => { const x = toMin(t) + m; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };

const DAY_START = 9 * 60;
const DAY_END = 20 * 60;

function Agenda() {
  const user = useUser();
  const { appointments, clients, services, barbers: teamBarbers } = useStore((s) => s);
  const [date, setDate] = useState(todayISO());
  const [filter, setFilter] = useState("Todos");
  const [sel, setSel] = useState<string | null>(null);
  const d = new Date(date + "T12:00");
  const shift = (n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); setDate(iso(x)); };
  const barberOf = (a: { barber: string }) => a.barber || user?.name || "Sem barbeiro";
  const day = appointments.filter((a) => a.date === date && (filter === "Todos" || barberOf(a) === filter)).sort((a, b) => a.start.localeCompare(b.start));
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
  const barbers = [...new Set([...(user ? [user.name] : []), ...teamBarbers.map((b) => b.name), ...appointments.map(barberOf)])].filter(Boolean);
  const columns = filter === "Todos" ? barbers : [filter];
  const isToday = date === todayISO();
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const showNowLine = isToday && nowMin >= DAY_START && nowMin <= DAY_END;
  const concludedCount = day.filter((a) => a.status === "concluido").length;
  const dayEarned = day.filter((a) => a.status === "concluido").reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0);
  const lunchStart = user?.shop.lunchStart ? toMin(user.shop.lunchStart) : null;
  const lunchEnd = user?.shop.lunchEnd ? toMin(user.shop.lunchEnd) : null;
  const hasLunch = lunchStart !== null && lunchEnd !== null && lunchEnd > lunchStart;

  return (
    <div className="mx-auto max-w-6xl p-5 md:p-8">
      <header className="flex flex-wrap items-center gap-3">
        <div className="flex-1">
          <h1 className="text-2xl font-bold first-letter:uppercase md:text-3xl">{d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span>{day.length} horário{day.length !== 1 ? "s" : ""}</span>
            {concludedCount > 0 && <span className="flex items-center gap-1"><Check className="h-3.5 w-3.5 text-success" />{concludedCount} concluído{concludedCount !== 1 ? "s" : ""}</span>}
            {dayEarned > 0 && <span className="font-semibold text-success">{brl(dayEarned)} faturado</span>}
            {showNowLine && <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-ink-foreground">agora {String(now.getHours()).padStart(2, "0")}:{String(now.getMinutes()).padStart(2, "0")}</span>}
          </div>
        </div>
        <div className="flex items-center gap-1 rounded-lg border p-1">
          <button onClick={() => shift(-1)} className="rounded-md p-1.5 hover:bg-muted" aria-label="Dia anterior"><ChevronLeft className="h-4 w-4" /></button>
          <button onClick={() => setDate(todayISO())} className={cn("rounded-md px-3 py-1 text-sm font-semibold", isToday ? "bg-ink text-ink-foreground" : "hover:bg-muted")}>Hoje</button>
          <button onClick={() => shift(1)} className="rounded-md p-1.5 hover:bg-muted" aria-label="Próximo dia"><ChevronRight className="h-4 w-4" /></button>
        </div>
        <div className="hidden overflow-hidden rounded-lg border md:flex">
          <span className="bg-ink px-3 py-1.5 text-sm font-semibold text-ink-foreground">Dia</span>
          <span title="Em breve" className="cursor-not-allowed px-3 py-1.5 text-sm text-muted-foreground/50">Semana</span>
        </div>
        <button onClick={openNovoHorario} className="hidden h-10 items-center gap-1 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground shadow-gold md:flex"><Plus className="h-4 w-4" />Novo horário</button>
      </header>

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
        <div className="ml-auto hidden items-center gap-3 text-xs text-muted-foreground md:flex">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-muted-foreground" />Concluído</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-success" />Confirmado</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-warning" />Pix pendente</span>
        </div>
        {concludedCount > 0 && <span className="ml-auto flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground md:hidden"><Check className="h-3.5 w-3.5" />{concludedCount} atendimento{concludedCount > 1 ? "s" : ""} concluído{concludedCount > 1 ? "s" : ""}</span>}
      </div>

      <div className="mt-5 grid gap-6 md:grid-cols-[1.6fr_1fr]">
        {/* Desktop: agenda em lista, sem grade de horas vazias nem scroll interno */}
        <div className={cn("hidden overflow-hidden rounded-2xl border bg-card md:grid", columns.length > 1 && "md:grid-cols-2")}>
          {columns.map((b, bi) => {
            const items = day.filter((a) => barberOf(a) === b);
            return (
              <div key={b} className={cn(columns.length > 1 && bi === 0 && "md:border-r")}>
                <div className="flex items-center gap-2 border-b bg-muted/30 px-4 py-3">
                  <Avatar name={b} dark />
                  <div className="text-sm"><b className="block leading-tight">{b}</b><span className="text-xs text-muted-foreground">{items.length} horário{items.length !== 1 ? "s" : ""}</span></div>
                </div>
                {items.length === 0 ? (
                  <p className="p-6 text-center text-sm text-muted-foreground">Sem horários marcados.</p>
                ) : (
                  <ul className="divide-y">
                    {items.map((a, i) => {
                      const s = sv(a.serviceId); const client = cl(a.clientId);
                      if (!s || !client) return null;
                      const isCurrent = current?.id === a.id;
                      const showLunchBefore = hasLunch && toMin(a.start) >= (lunchEnd as number) && (i === 0 || toMin(items[i - 1]?.start ?? "0") < (lunchEnd as number));
                      return (
                        <Fragment key={a.id}>
                          {showLunchBefore && (
                            <li key={`lunch-${b}`} className="flex items-center gap-2 bg-muted/20 px-4 py-2 text-xs text-muted-foreground">
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/40" />Almoço · {user?.shop.lunchStart}–{user?.shop.lunchEnd}
                            </li>
                          )}
                          <li key={a.id}>
                            <button onClick={() => setSel(a.id)} className={cn("flex w-full items-center gap-3 px-4 py-3 text-left transition-colors", isCurrent ? "bg-ink text-ink-foreground" : "hover:bg-muted/50")}>
                              <span className={cn("w-12 shrink-0 text-sm font-semibold", !isCurrent && "text-foreground")}>{a.start}</span>
                              <span className="min-w-0 flex-1">
                                <b className="block truncate text-sm">{s.name} · {client.name}</b>
                                <span className={cn("block text-xs", isCurrent ? "opacity-70" : "text-muted-foreground")}>{a.start} – {addMin(a.start, s.minutes)}</span>
                              </span>
                              <StatusPill kind={a.status} onDark={isCurrent} />
                            </button>
                          </li>
                        </Fragment>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>

        {/* Mobile: simple list */}
        <ul className="space-y-2.5 md:hidden">
          {day.length === 0 && (
            <li className="flex flex-col items-center rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
              <CalendarX className="h-8 w-8" />
              <p className="mt-3 font-semibold text-foreground">Nenhum horário neste dia</p>
              <button onClick={openNovoHorario} className="mt-4 h-10 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground shadow-gold">+ Novo horário</button>
            </li>
          )}
          {day.map((a) => {
            const s = sv(a.serviceId);
            const client = cl(a.clientId);
            if (!s || !client) return null;
            const isDark = a.status === "confirmado";
            return (
              <li key={a.id}>
                <button onClick={() => setSel(a.id)} className={cn("flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left shadow-sm transition-colors", current?.id === a.id ? "border-gold" : "border-transparent", a.status === "concluido" ? "bg-muted text-muted-foreground" : isDark ? "bg-ink text-ink-foreground" : "bg-card")}>
                  <Avatar name={client.name} dark={isDark} />
                  <span className="flex-1 min-w-0 text-sm">
                    <b className="block truncate">{s.name} · {client.name}</b>
                    <span className={cn("block text-xs", isDark ? "opacity-70" : "text-muted-foreground")}>{a.start} – {addMin(a.start, s.minutes)} · {barberOf(a)}</span>
                  </span>
                  <StatusPill kind={a.status} onDark={isDark} />
                </button>
              </li>
            );
          })}
        </ul>

        {current && (() => {
          const c = cl(current.clientId); const s = sv(current.serviceId);
          if (!c || !s) return null;
          return (
            <aside className="h-fit overflow-hidden rounded-2xl border bg-card">
              <div className="relative bg-ink p-5 text-ink-foreground">
                <div className="gold-line absolute top-4 right-0 h-px w-2/3 -rotate-6 opacity-60" />
                <div className="flex items-start justify-between">
                  <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">Detalhes do horário</p>
                  <StatusPill kind={current.status} onDark />
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <Avatar name={c.name} dark />
                  <div><h2 className="text-xl font-bold">{c.name}</h2><p className="text-sm text-ink-muted">{s.name}</p></div>
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-sm text-ink-muted"><CalendarClock className="h-4 w-4" />{current.start} – {addMin(current.start, s.minutes)} · com {current.barber}</p>
              </div>
              <div className="p-5">
                <dl className="space-y-2 text-sm">
                  <Row k="Serviço" v={`${s.name} · ${s.minutes} min`} />
                  <Row k="Valor" v={brl(current.price ?? s.price)} />
                  {c.club && <Row k="Clube" v={`${c.cutsUsed} de ${c.cutsTotal} cortes usados`} />}
                </dl>
                <div className="mt-5 space-y-2">
                  {current.status === "pix_pendente" && <button onClick={() => void setStatus(current.id, "confirmado")} className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border-2 border-foreground text-sm font-semibold hover:bg-foreground hover:text-background"><QrCode className="h-4 w-4" />Confirmar Pix</button>}
                  {current.status !== "concluido" && <button onClick={() => void setStatus(current.id, "concluido")} className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-bold text-primary-foreground shadow-gold"><Scissors className="h-4 w-4" />Iniciar atendimento</button>}
                  <button onClick={openNovoHorario} className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border-2 border-foreground text-sm font-semibold hover:bg-foreground hover:text-background"><CalendarClock className="h-4 w-4" />Remarcar</button>
                  <button onClick={() => cancel(current.id)} className="flex h-10 w-full items-center justify-center gap-1 text-center text-sm text-destructive underline"><X className="h-3.5 w-3.5" />Cancelar horário</button>
                </div>
              </div>
            </aside>
          );
        })()}
        {!current && (
          <aside className="hidden h-fit overflow-hidden rounded-2xl border bg-card md:block">
            <div className="border-b p-5">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{isToday ? "Hoje" : d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</p>
              <h2 className="mt-1 font-bold">Agenda do dia</h2>
            </div>
            {day.length === 0 ? (
              <div className="flex flex-col items-center p-8 text-center text-muted-foreground">
                <CalendarX className="h-8 w-8" />
                <p className="mt-3 font-semibold text-foreground">Nenhum horário neste dia</p>
                <button onClick={openNovoHorario} className="mt-4 h-10 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground shadow-gold">+ Novo horário</button>
              </div>
            ) : (
              <ul className="divide-y">
                {day.map((a) => {
                  const s = sv(a.serviceId); const client = cl(a.clientId);
                  if (!s || !client) return null;
                  return (
                    <li key={a.id}>
                      <button onClick={() => setSel(a.id)} className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-muted/50">
                        <span className={cn("h-2 w-2 shrink-0 rounded-full", a.status === "concluido" ? "bg-muted-foreground" : a.status === "confirmado" ? "bg-success" : "bg-warning")} />
                        <span className="min-w-0 flex-1">
                          <b className="block truncate text-sm">{s.name} · {client.name}</b>
                          <span className="block text-xs text-muted-foreground">{a.start} – {addMin(a.start, s.minutes)} · {barberOf(a)}</span>
                        </span>
                        <StatusPill kind={a.status} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="border-t p-4">
              <button onClick={openNovoHorario} className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border-2 border-foreground text-sm font-semibold hover:bg-foreground hover:text-background"><Plus className="h-4 w-4" />Novo horário</button>
            </div>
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
