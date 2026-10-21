import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { openNovoHorario } from "./_authenticated";
import { StatusPill } from "@/components/recorte/ui";
import { setState, todayISO, useStore, useUser, type ApptStatus } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/agenda")({
  head: () => ({ meta: [{ title: "Agenda — Recorte" }, { name: "description", content: "Agenda do dia por barbeiro." }, { property: "og:title", content: "Agenda — Recorte" }, { property: "og:description", content: "Agenda do dia por barbeiro." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Agenda,
});

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addMin = (t: string, m: number) => { const [h = 0, mm = 0] = t.split(":").map(Number); const x = h * 60 + mm + m; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };

function Agenda() {
  const user = useUser();
  const { appointments, clients, services } = useStore((s) => s);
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

  return (
    <div className="mx-auto max-w-6xl p-5 md:p-8">
      <header className="flex flex-wrap items-center gap-3">
        <button onClick={() => shift(-1)} className="rounded border p-1"><ChevronLeft className="h-4 w-4" /></button>
        <button onClick={() => shift(1)} className="rounded border p-1"><ChevronRight className="h-4 w-4" /></button>
        <button onClick={() => setDate(todayISO())} className="rounded border-2 border-foreground px-3 py-0.5 text-sm">Hoje</button>
        <h1 className="flex-1 text-2xl font-bold first-letter:uppercase">{d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</h1>
        <button onClick={openNovoHorario} className="hidden h-10 items-center gap-1 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground md:flex"><Plus className="h-4 w-4" />Novo horário</button>
      </header>

      <div className="mt-4 flex gap-2 md:hidden">
        {week.map((w) => (
          <button key={iso(w)} onClick={() => setDate(iso(w))} className={cn("flex flex-1 flex-col items-center rounded-lg py-1.5 text-xs", iso(w) === date ? "bg-ink text-ink-foreground" : "")}>
            <span className="capitalize">{w.toLocaleDateString("pt-BR", { weekday: "short" }).slice(0, 3)}</span><b className="text-base">{w.getDate()}</b>
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {[...new Set(["Todos", ...(user ? [user.name] : []), ...appointments.map((a) => a.barber)])].map((b) => <button key={b} onClick={() => setFilter(b)} className={cn("rounded-full px-3 py-1 text-sm", filter === b ? "bg-ink text-ink-foreground" : "bg-muted")}>{b}</button>)}
      </div>

      <div className="mt-5 grid gap-6 md:grid-cols-[1.6fr_1fr]">
        <ul className="space-y-2">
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
      </div>
      <button onClick={openNovoHorario} className="mt-6 flex h-12 w-full items-center justify-center gap-1 rounded-xl bg-primary font-bold text-primary-foreground shadow-gold md:hidden"><Plus className="h-4 w-4" />Novo horário</button>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>;
}
