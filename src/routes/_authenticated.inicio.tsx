import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarDays, Wallet, Crown, Check, Plus, ArrowUpRight, Users, MessageCircle } from "lucide-react";
import { openNovoHorario } from "./_authenticated";
import { Avatar, Sheet, StatusPill } from "@/components/recorte/ui";
import { ClientDetailContent } from "@/components/recorte/ClientDetail";
import { HeaderSearch } from "@/components/recorte/HeaderSearch";
import { NotificationBell } from "@/components/recorte/NotificationBell";
import { brl, todayISO, useStore, useUser, type Appointment, type Service } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/inicio")({
  head: () => ({ meta: [{ title: "Início — Recorte" }, { name: "description", content: "Resumo do dia da sua barbearia." }, { property: "og:title", content: "Início — Recorte" }, { property: "og:description", content: "Resumo do dia da sua barbearia." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Inicio,
});

const greet = () => { const h = new Date().getHours(); return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"; };
const nowHM = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };

function Inicio() {
  const user = useUser();
  const { appointments, clients, services } = useStore((s) => s);
  const [fichaFor, setFichaFor] = useState<string | null>(null);
  const today = appointments.filter((a) => a.date === todayISO()).sort((a, b) => a.start.localeCompare(b.start));
  const next = today.find((a) => a.status !== "concluido" && a.start >= nowHM()) ?? today.find((a) => a.status !== "concluido");
  const cl = (id: string) => clients.find((c) => c.id === id);
  const sv = (id: string) => services.find((s) => s.id === id);
  const doneCount = today.filter((a) => a.status === "concluido").length;
  const dayPct = today.length > 0 ? Math.round((doneCount / today.length) * 100) : 0;
  const earned = today.filter((a) => a.status === "concluido").reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0);
  const club = clients.filter((c) => c.club);
  const late = clients.filter((c) => c.status === "atrasado");
  const limit = clients.filter((c) => c.status === "limite");
  const nextClient = next ? cl(next.clientId) : null;

  if (!user) return null;
  return (
    <div className="mx-auto max-w-6xl p-5 md:p-8">
      <header className="flex flex-wrap items-center gap-4">
        <div className="flex-1">
          <span className="text-xs font-bold tracking-widest text-gold uppercase">{greet()}</span>
          <h1 className="text-2xl font-bold md:text-3xl">{user.name}</h1>
          <p className="text-sm text-muted-foreground first-letter:uppercase">{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <HeaderSearch className="order-last w-full md:order-none md:w-72" />
        <NotificationBell />
        <button onClick={openNovoHorario} className="hidden h-10 items-center gap-1 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground shadow-gold md:flex"><Plus className="h-4 w-4" />Novo horário</button>
      </header>

      {/* Atalhos rápidos: as ações mais usadas, sempre no mesmo lugar e a um toque */}
      <div className="mt-5 grid grid-cols-4 gap-2.5 md:flex md:gap-3 [&>*]:md:w-28">
        <QuickAction icon={<Plus />} label="Horário" onClick={openNovoHorario} />
        <QuickAction icon={<Users />} label="Cliente" to="/clientes" />
        <QuickAction icon={<Wallet />} label="Receber" to="/financeiro" />
        <QuickAction icon={<MessageCircle />} label="Cobrar" badge={late.length || undefined} onClick={() => { const c = late[0]; if (c?.phone) window.open(`https://wa.me/55${c.phone.replace(/\D/g, "")}`, "_blank", "noopener,noreferrer"); }} disabled={late.length === 0} />
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-[1.7fr_1fr]">
        {/* Hero: próximo horário */}
        <div className="relative overflow-hidden rounded-3xl bg-ink p-6 text-ink-foreground md:p-8">
          <div className="gold-line absolute top-10 right-0 h-px w-2/3 -rotate-6 opacity-70" />
          <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-gold/10 blur-2xl" />
          <p className="text-sm font-semibold tracking-wide text-ink-muted uppercase">Próximo horário</p>
          {next ? (
            <>
              <p className="font-display mt-1 text-6xl font-bold tracking-tight md:text-7xl">{next.start}</p>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <Avatar name={nextClient?.name ?? "?"} dark />
                <div className="flex-1">
                  <b className="block text-lg">{sv(next.serviceId)?.name ?? "Serviço"} · {nextClient?.name ?? "Cliente"}</b>
                  <span className="text-sm text-ink-muted">com {next.barber}</span>
                </div>
                <StatusPill kind={nextClient?.status ?? "em_dia"} onDark />
              </div>
            </>
          ) : (
            <p className="mt-3 text-2xl font-bold text-ink-muted">Sem horários restantes hoje ✌️</p>
          )}
          <div className="mt-6 flex items-center gap-3 border-t border-ink-foreground/10 pt-5">
            <div className="h-1.5 flex-1 rounded-full bg-ink-foreground/10"><div className="h-full rounded-full bg-gold transition-all" style={{ width: `${dayPct}%` }} /></div>
            <span className="shrink-0 text-xs font-semibold text-ink-muted">{doneCount}/{today.length} concluídos hoje</span>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-1">
          <Stat icon={<CalendarDays />} label="Hoje" value={`${today.length}`} sub="horários" tone="ink" />
          <Stat icon={<Wallet />} label="Entrou hoje" value={brl(earned)} tone="success" />
          <Stat icon={<Crown />} label="Clube" value={`${club.filter((c) => c.status !== "atrasado").length}/${club.length}`} sub="em dia" tone="gold" className="col-span-2 md:col-span-1" />
        </div>
      </div>

      <WeekChart appointments={appointments} services={services} />

      <div className="mt-6 grid gap-6 md:grid-cols-[1.5fr_1fr]">
        <section className="overflow-hidden rounded-2xl border bg-card p-5">
          <h2 className="mb-4 font-bold">Agenda de hoje</h2>
          {today.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Nenhum horário marcado pra hoje.</p>
          ) : (
            <>
              {/* Desktop: tabela */}
              <table className="hidden w-full text-sm md:table">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="pb-2 font-medium">Horário</th>
                    <th className="pb-2 font-medium">Cliente</th>
                    <th className="pb-2 font-medium">Serviço</th>
                    <th className="pb-2 font-medium">Barbeiro</th>
                    <th className="pb-2 text-right font-medium">Valor</th>
                    <th className="pb-2 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {today.map((a) => {
                    const isNext = a.id === next?.id;
                    const s = sv(a.serviceId);
                    return (
                      <tr key={a.id} className={cn("border-b last:border-b-0", isNext ? "bg-accent" : "even:bg-muted/30")}>
                        <td className="py-2.5 font-semibold">{a.start}{isNext && <span className="ml-1.5 text-[10px] font-bold text-gold">PRÓXIMO</span>}</td>
                        <td className="py-2.5">{cl(a.clientId)?.name ?? "Cliente"}</td>
                        <td className="py-2.5 text-muted-foreground">{s?.name ?? "Serviço"}</td>
                        <td className="py-2.5 text-muted-foreground">{a.barber}</td>
                        <td className="py-2.5 text-right font-semibold">{brl(a.price ?? s?.price ?? 0)}</td>
                        <td className="py-2.5 text-right">{a.status === "concluido" ? <Check className="ml-auto h-4 w-4 text-success" /> : <StatusPill kind={a.status} />}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {/* Mobile: timeline */}
              <ol className="relative space-y-4 border-l-2 border-border pl-5 md:hidden">
                {today.map((a) => {
                  const isNext = a.id === next?.id;
                  const isDone = a.status === "concluido";
                  return (
                    <li key={a.id} className="relative">
                      <span className={cn("absolute top-1.5 -left-[25px] h-3 w-3 rounded-full ring-4 ring-card", isDone ? "bg-muted-foreground" : isNext ? "bg-gold" : "bg-foreground")} />
                      <div className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors", isNext && "bg-ink text-ink-foreground shadow-md", isDone && "opacity-60")}>
                        <span className={cn("w-12 shrink-0 font-semibold", !isNext && "text-muted-foreground")}>{a.start}</span>
                        <span className="flex-1 truncate">{sv(a.serviceId)?.name ?? "Serviço"} · {cl(a.clientId)?.name ?? "Cliente"}</span>
                        {isDone ? <Check className="h-4 w-4 shrink-0" /> : isNext ? <span className="shrink-0 text-xs font-bold text-gold">PRÓXIMO</span> : null}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </section>
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-3 font-bold">Precisa de atenção</h2>
          {late.length === 0 && limit.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Tudo em dia por aqui. 🎉</p>
          ) : (
            <div className="space-y-3">
              {late.length > 0 && <Alert kind="atrasado" title={late.map((c) => c.name).join(", ")} sub={`${late.length} assinante(s) do Clube`} action="Cobrar" onClick={() => { const c = late[0]; if (c?.phone) window.open(`https://wa.me/55${c.phone.replace(/\D/g, "")}`, "_blank", "noopener,noreferrer"); }} />}
              {limit.length > 0 && <Alert kind="limite" title={limit.map((c) => c.name).join(", ")} sub="Usou todos os cortes do plano" action="Ver ficha" onClick={() => setFichaFor(limit[0]?.id ?? null)} />}
            </div>
          )}
        </section>
      </div>
      <button onClick={openNovoHorario} className="mt-6 flex h-12 w-full items-center justify-center gap-1 rounded-xl bg-primary font-bold text-primary-foreground shadow-gold md:hidden"><Plus className="h-4 w-4" />Novo horário</button>
      {fichaFor && <Sheet onClose={() => setFichaFor(null)}><ClientDetailContent id={fichaFor} onClose={() => setFichaFor(null)} /></Sheet>}
    </div>
  );
}

const TONE = {
  ink: "bg-muted text-foreground",
  success: "bg-success/15 text-success",
  gold: "bg-gold/15 text-gold",
} as const;

function Stat({ icon, label, value, sub, tone = "ink", className }: { icon: React.ReactNode; label: string; value: string; sub?: string; tone?: keyof typeof TONE; className?: string }) {
  return (
    <div className={cn("flex flex-col rounded-2xl border bg-card p-5", className)}>
      <span className={cn("flex h-10 w-10 items-center justify-center rounded-full [&_svg]:h-4 [&_svg]:w-4", TONE[tone])}>{icon}</span>
      <p className="mt-3 text-sm text-muted-foreground">{label}</p>
      <p className="font-display text-2xl font-bold tracking-tight">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

function WeekChart({ appointments, services }: { appointments: Appointment[]; services: Service[] }) {
  const sv = (id: string) => services.find((s) => s.id === id);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
  const data = days.map((d) => {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const total = appointments.filter((a) => a.date === iso && a.status === "concluido").reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0);
    return { label: d.toLocaleDateString("pt-BR", { weekday: "short" }).slice(0, 3), value: total, isToday: iso === todayISO() };
  });
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <section className="mt-6 rounded-2xl border bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-bold">Faturamento · últimos 7 dias</h2>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><span className="h-2 w-2 rounded-full bg-gold" />Recebido</span>
      </div>
      <div className="mt-5 flex h-36 items-end gap-3">
        {data.map((d) => (
          <div key={d.label} className="group flex flex-1 flex-col items-center gap-2">
            <div className="relative flex h-28 w-full items-end justify-center">
              <div
                title={brl(d.value)}
                className={cn("w-full max-w-10 rounded-t-md transition-all", d.isToday ? "bg-gold" : "bg-ink/80 group-hover:bg-ink")}
                style={{ height: `${Math.max((d.value / max) * 100, d.value > 0 ? 6 : 2)}%` }}
              />
              {d.value > 0 && <span className="pointer-events-none absolute -top-5 text-[10px] font-semibold text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">{brl(d.value)}</span>}
            </div>
            <span className={cn("text-xs capitalize", d.isToday ? "font-bold text-foreground" : "text-muted-foreground")}>{d.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function QuickAction({ icon, label, onClick, to, badge, disabled }: { icon: React.ReactNode; label: string; onClick?: () => void; to?: string; badge?: number | undefined; disabled?: boolean }) {
  const inner = (
    <>
      <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-muted transition-colors [&_svg]:h-4.5 [&_svg]:w-4.5 [.group:hover_&]:bg-ink [.group:hover_&]:text-ink-foreground">
        {icon}
        {!!badge && <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-destructive-foreground">{badge}</span>}
      </span>
      <span className="text-xs font-semibold">{label}</span>
    </>
  );
  const cls = cn(
    "group flex flex-col items-center gap-1.5 rounded-xl border bg-card py-3 shadow-sm transition-all",
    disabled ? "cursor-not-allowed opacity-40" : "hover:-translate-y-0.5 hover:border-foreground/30 hover:shadow-md active:translate-y-0",
  );
  if (to) return <Link to={to} className={cls}>{inner}</Link>;
  return <button onClick={onClick} disabled={disabled} className={cls}>{inner}</button>;
}

function Alert({ kind, title, sub, action, onClick }: { kind: "atrasado" | "limite"; title: string; sub: string; action: string; onClick?: () => void }) {
  return (
    <div className={cn("flex items-center gap-3 rounded-xl border-2 p-3", kind === "atrasado" ? "border-destructive/20 bg-destructive/5" : "border-warning/30 bg-warning/10")}>
      <div className="flex-1"><StatusPill kind={kind} /><p className="mt-1 text-sm font-bold">{title}</p><p className="text-xs text-muted-foreground">{sub}</p></div>
      <button onClick={onClick} className="flex shrink-0 items-center gap-1 rounded-lg border-2 border-foreground px-3 py-1 text-sm font-semibold hover:bg-foreground hover:text-background">{action}<ArrowUpRight className="h-3.5 w-3.5" /></button>
    </div>
  );
}
