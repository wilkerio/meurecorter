import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, MessageCircle, Plus } from "lucide-react";
import { openNovoHorario } from "./_authenticated";
import { Avatar, StatusPill } from "@/components/recorte/ui";
import { toast } from "sonner";
import { brl, setState, useStore } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/clientes/$id")({
  head: () => ({ meta: [{ title: "Ficha do cliente — Recorte" }, { name: "description", content: "Histórico, plano e preferências do cliente." }, { property: "og:title", content: "Ficha do cliente — Recorte" }, { property: "og:description", content: "Histórico, plano e preferências do cliente." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Ficha,
});

function Ficha() {
  const { id } = Route.useParams();
  const { clients, appointments, services } = useStore((s) => s);
  const c = clients.find((x) => x.id === id);
  if (!c) return <div className="p-8">Cliente não encontrado. <Link to="/clientes" className="underline">Voltar</Link></div>;
  const hist = appointments.filter((a) => a.clientId === id).sort((a, b) => b.date.localeCompare(a.date) || b.start.localeCompare(a.start));
  const sv = (sid: string) => services.find((s) => s.id === sid);
  const wa = `https://wa.me/55${c.phone.replace(/\D/g, "")}`;
  const months = ["Mai", "Jun", "Jul", "Ago", "Set", "Out"];
  const bars = [2, 3, 1, 4, 3, Math.max(1, hist.length)];

  return (
    <div className="mx-auto max-w-6xl p-5 md:p-8">
      <Link to="/clientes" className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ChevronLeft className="h-4 w-4" />Clientes</Link>
      <header className="mt-3 flex flex-wrap items-center gap-3">
        <Avatar name={c.name} dark />
        <div className="flex-1"><h1 className="flex items-center gap-2 text-2xl font-bold">{c.name}{c.status && <StatusPill kind={c.status} />}</h1><p className="text-sm text-muted-foreground">{c.club ? "Cliente do Clube" : "Sem plano"} · {c.phone}</p></div>
        <a href={wa} target="_blank" rel="noreferrer" className="flex h-9 items-center gap-1 rounded-lg border-2 border-foreground px-3 text-sm font-semibold"><MessageCircle className="h-4 w-4" />Chamar no WhatsApp</a>
        <button onClick={openNovoHorario} className="flex h-9 items-center gap-1 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground"><Plus className="h-4 w-4" />Agendar</button>
      </header>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-ink p-5 text-ink-foreground">
          <p className="text-sm text-ink-muted">{c.club ? "Plano 4 cortes" : "Plano"}</p>
          <p className="text-xl font-bold">{c.club ? `${c.cutsUsed} de ${c.cutsTotal} cortes usados` : "Sem plano"}</p>
          {c.club && <div className="mt-3 h-1.5 rounded-full bg-sidebar-accent"><div className="h-full rounded-full bg-gold" style={{ width: `${(c.cutsUsed / c.cutsTotal) * 100}%` }} /></div>}
          {!c.club && <button onClick={() => void setState((s) => ({ ...s, clients: s.clients.map((x) => (x.id === id ? { ...x, club: true, status: "em_dia", cutsTotal: 4 } : x)) })).catch((e) => toast.error(e.message))} className="mt-3 rounded-lg bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground">Adicionar ao Clube</button>}
        </div>
        <div className="rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">Último atendimento</p><p className="text-xl font-bold">{c.lastVisit ?? "—"}</p></div>
        <div className="rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">Preferências</p><p className="text-sm font-semibold">{c.notes ?? "Nenhuma anotação"}</p></div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-3 font-bold">Histórico de atendimentos</h2>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Data</th><th>Serviço</th><th>Barbeiro</th><th className="text-right">Valor</th></tr></thead>
            <tbody>{hist.map((a) => <tr key={a.id} className="border-t"><td className="py-2">{a.date.split("-").reverse().slice(0, 2).join("/")}</td><td>{sv(a.serviceId)?.name ?? "Serviço"}</td><td>{a.barber}</td><td className="text-right">{brl(a.price ?? sv(a.serviceId)?.price ?? 0)}</td></tr>)}</tbody>
          </table>
          {hist.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">Sem atendimentos ainda.</p>}
        </section>
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-4 font-bold">Visitas por mês</h2>
          <div className="flex h-40 items-end gap-3">
            {bars.map((b, i) => <div key={i} className="flex flex-1 flex-col items-center gap-1"><div className={i === bars.length - 1 ? "w-full rounded bg-gold" : "w-full rounded bg-ink"} style={{ height: `${b * 25}%` }} /><span className="text-xs text-muted-foreground">{months[i]}</span></div>)}
          </div>
        </section>
      </div>
    </div>
  );
}
