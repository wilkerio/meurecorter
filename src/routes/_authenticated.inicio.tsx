import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, Bell, CalendarDays, Wallet, Crown, Check, Plus } from "lucide-react";
import { openNovoHorario } from "./_authenticated";
import { Sheet, StatusPill } from "@/components/recorte/ui";
import { ClientDetailContent } from "@/components/recorte/ClientDetail";
import { brl, todayISO, useStore, useUser } from "@/lib/store";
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
  const earned = today.filter((a) => a.status === "concluido").reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0);
  const club = clients.filter((c) => c.club);
  const late = clients.filter((c) => c.status === "atrasado");
  const limit = clients.filter((c) => c.status === "limite");

  if (!user) return null;
  return (
    <div className="mx-auto max-w-6xl p-5 md:p-8">
      <header className="flex flex-wrap items-center gap-4">
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{greet()}, {user.name}</h1>
          <p className="text-sm text-muted-foreground first-letter:uppercase">{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <Link to="/clientes" className="order-last flex h-10 w-full items-center gap-2 rounded-lg border px-3 text-sm text-muted-foreground md:order-none md:w-72"><Search className="h-4 w-4" />Buscar cliente ou telefone</Link>
        <span className="relative"><Bell className="h-5 w-5" /><span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-gold" /></span>
        <button onClick={openNovoHorario} className="hidden h-10 items-center gap-1 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground md:flex"><Plus className="h-4 w-4" />Novo horário</button>
      </header>

      <div className="mt-6 grid gap-4 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div className="relative col-span-full overflow-hidden rounded-2xl bg-ink p-5 text-ink-foreground md:col-span-1">
          <div className="gold-line absolute top-6 right-0 h-px w-2/3 -rotate-12 opacity-70" />
          <p className="text-sm text-ink-muted">Próximo horário</p>
          {next ? <>
            <p className="font-display text-5xl font-bold">{next.start}</p>
            <div className="mt-1 flex items-end justify-between"><p><b>{sv(next.serviceId)?.name ?? "Serviço"} · {cl(next.clientId)?.name ?? "Cliente"}</b><br /><span className="text-sm text-ink-muted">com {next.barber}</span></p>{<StatusPill kind={cl(next.clientId)?.status ?? "em_dia"} />}</div>
          </> : <p className="mt-2 text-xl font-bold">Sem horários restantes</p>}
        </div>
        <Stat icon={<CalendarDays />} label="Hoje" value={`${today.length} horários`} />
        <Stat icon={<Wallet />} label="Entrou hoje" value={brl(earned)} />
        <Stat icon={<Crown />} label="Clube" value={`${club.filter((c) => c.status !== "atrasado").length} em dia`} sub={`de ${club.length} assinantes`} className="hidden md:block" />
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-3 font-bold">Agenda de hoje</h2>
          <ul className="space-y-1">
            {today.map((a) => {
              const isNext = a.id === next?.id;
              return (
                <li key={a.id} className={cn("flex items-center gap-4 rounded-lg px-3 py-2.5 text-sm", isNext && "border-2 border-foreground font-semibold", a.status === "concluido" && "text-muted-foreground")}>
                  <span className="w-12 text-muted-foreground">{a.start}</span>
                  <span className="flex-1">{sv(a.serviceId)?.name ?? "Serviço"} · {cl(a.clientId)?.name ?? "Cliente"} · {a.barber}</span>
                  {a.status === "concluido" ? <Check className="h-4 w-4 text-muted-foreground" /> : isNext ? <span className="text-xs">PRÓXIMO</span> : null}
                </li>
              );
            })}
          </ul>
        </section>
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-3 font-bold">Precisa de atenção</h2>
          <div className="space-y-3">
            {late.length > 0 && <Alert kind="atrasado" title={late.map((c) => c.name).join(", ")} sub={`${late.length} assinante(s) do Clube`} action="Cobrar" onClick={() => { const c = late[0]; if (c?.phone) window.open(`https://wa.me/55${c.phone.replace(/\D/g, "")}`, "_blank", "noopener,noreferrer"); }} />}
            {limit.length > 0 && <Alert kind="limite" title={limit.map((c) => c.name).join(", ")} sub="Usou todos os cortes do plano" action="Ver ficha" onClick={() => setFichaFor(limit[0]?.id ?? null)} />}
          </div>
        </section>
      </div>
      <button onClick={openNovoHorario} className="mt-6 flex h-12 w-full items-center justify-center gap-1 rounded-xl bg-primary font-bold text-primary-foreground shadow-gold md:hidden"><Plus className="h-4 w-4" />Novo horário</button>
      {fichaFor && <Sheet onClose={() => setFichaFor(null)}><ClientDetailContent id={fichaFor} onClose={() => setFichaFor(null)} /></Sheet>}
    </div>
  );
}

function Stat({ icon, label, value, sub, className }: { icon: React.ReactNode; label: string; value: string; sub?: string; className?: string }) {
  return (
    <div className={cn("rounded-2xl border bg-card p-5 [&_svg]:h-5 [&_svg]:w-5", className)}>
      {icon}<p className="mt-3 text-sm text-muted-foreground">{label}</p><p className="text-xl font-bold">{value}</p>{sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

function Alert({ kind, title, sub, action, onClick }: { kind: "atrasado" | "limite"; title: string; sub: string; action: string; onClick?: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border p-3">
      <div className="flex-1"><StatusPill kind={kind} /><p className="mt-1 text-sm font-bold">{title}</p><p className="text-xs text-muted-foreground">{sub}</p></div>
      <button onClick={onClick} className="rounded-lg border-2 border-foreground px-3 py-1 text-sm font-semibold">{action}</button>
    </div>
  );
}
