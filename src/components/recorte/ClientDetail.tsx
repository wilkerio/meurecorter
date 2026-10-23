import { Link } from "@tanstack/react-router";
import { MessageCircle, Plus, X, AlertTriangle } from "lucide-react";
import { openNovoHorario } from "@/routes/_authenticated";
import { Avatar, StatusPill } from "./ui";
import { brl, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function ClientDetailContent({ id, onClose, dense }: { id: string; onClose?: () => void; dense?: boolean }) {
  const { clients, appointments, services, payments } = useStore((s) => s);
  const c = clients.find((x) => x.id === id);
  if (!c) return <div className="p-6">Cliente não encontrado.</div>;
  const hist = appointments.filter((a) => a.clientId === id).sort((a, b) => b.date.localeCompare(a.date) || b.start.localeCompare(a.start));
  const sv = (sid: string) => services.find((s) => s.id === sid);
  const pendingAppts = hist.filter((a) => a.status === "pix_pendente");
  const pendingPayments = payments.filter((p) => p.clientId === id && p.method === "fiado");
  const debt = pendingAppts.reduce((n, a) => n + (a.price ?? sv(a.serviceId)?.price ?? 0), 0) + pendingPayments.reduce((n, p) => n + p.amount, 0);
  const waMsg = debt > 0
    ? `Oi, ${c.name}! Tudo bem? Aqui ficou pendente ${brl(debt)} do atendimento. Pode me mandar o comprovante do Pix quando puder? Obrigado!`
    : `Oi, ${c.name}! Aqui é da barbearia, passando pra falar com você.`;
  const wa = `https://wa.me/55${c.phone.replace(/\D/g, "")}?text=${encodeURIComponent(waMsg)}`;
  const months = ["Mai", "Jun", "Jul", "Ago", "Set", "Out"];
  const bars = [2, 3, 1, 4, 3, Math.max(1, hist.length)];

  return (
    <div className={cn("p-5", !dense && "md:p-6")}>
      {onClose && !dense && <button onClick={onClose} className="absolute top-4 right-4 rounded-full border p-2" aria-label="Fechar"><X className="h-4 w-4" /></button>}
      <header className={cn("flex flex-wrap items-center gap-3", !dense && "pr-8")}>
        <Avatar name={c.name} dark />
        <div className="flex-1"><h1 className="flex items-center gap-2 text-2xl font-bold">{c.name}{c.status && <StatusPill kind={c.status} />}</h1><p className="text-sm text-muted-foreground">{c.club ? "Cliente do Clube" : "Sem plano"} · {c.phone}</p></div>
        <a href={wa} target="_blank" rel="noreferrer" className="flex h-9 items-center gap-1 rounded-lg border-2 border-foreground px-3 text-sm font-semibold"><MessageCircle className="h-4 w-4" />Chamar no WhatsApp</a>
        <button onClick={() => { onClose?.(); openNovoHorario(); }} className="flex h-9 items-center gap-1 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground"><Plus className="h-4 w-4" />Agendar</button>
      </header>

      {debt > 0 && (
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-destructive/10 p-4 text-sm">
          <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" />
          <p className="flex-1"><b className="text-destructive">{c.name} está devendo {brl(debt)}.</b> {pendingAppts.length > 0 ? `${pendingAppts.length} atendimento(s) com Pix em aberto.` : "Pagamento fiado em aberto."} Mostre esta tela pro cliente ou cobre pelo WhatsApp.</p>
        </div>
      )}

      <div className={cn("mt-6 grid gap-4", dense ? "grid-cols-2" : "md:grid-cols-4")}>
        <div className="rounded-2xl bg-ink p-5 text-ink-foreground">
          <p className="text-sm text-ink-muted">{c.club ? "Plano 4 cortes" : "Plano"}</p>
          <p className="text-xl font-bold">{c.club ? `${c.cutsUsed} de ${c.cutsTotal} cortes usados` : "Sem plano"}</p>
          {c.club && <div className="mt-3 h-1.5 rounded-full bg-sidebar-accent"><div className="h-full rounded-full bg-gold" style={{ width: `${(c.cutsUsed / c.cutsTotal) * 100}%` }} /></div>}
          {!c.club && <Link to="/clube" onClick={onClose} className="mt-3 inline-block rounded-lg bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground">Adicionar ao Clube</Link>}
        </div>
        <div className="rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">Último atendimento</p><p className="text-xl font-bold">{c.lastVisit ?? "—"}</p></div>
        <div className={debt > 0 ? "rounded-2xl border-2 border-destructive/40 bg-destructive/5 p-5" : "rounded-2xl border bg-card p-5"}>
          <p className="text-sm text-muted-foreground">Situação financeira</p>
          <p className={debt > 0 ? "text-xl font-bold text-destructive" : "text-xl font-bold text-success"}>{debt > 0 ? `Deve ${brl(debt)}` : "Em dia"}</p>
        </div>
        <div className="rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">Preferências</p><p className="text-sm font-semibold">{c.notes ?? "Nenhuma anotação"}</p></div>
      </div>

      <div className={cn("mt-6 grid gap-6", !dense && "md:grid-cols-[1.5fr_1fr]")}>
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
