import { pageIdentity } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, MessageCircle, Check } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/recorte/ui";
import { brl, setState, todayISO, useStore } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/financeiro/a-receber")({
  staticData: { sitemap: false },
  head: () => ({
    links: pageIdentity("/financeiro/a-receber").links, meta: [...pageIdentity("/financeiro/a-receber").meta,{ title: "A receber — Recorte" }, { name: "description", content: "Pagamentos em aberto dos seus clientes." }, { property: "og:title", content: "A receber — Recorte" }, { property: "og:description", content: "Pagamentos em aberto dos seus clientes." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AReceber,
});

const daysSince = (dateISO: string) => Math.floor((Date.parse(todayISO()) - Date.parse(dateISO)) / 86400000);

function AReceber() {
  const { appointments, clients, services, payments } = useStore((s) => s);
  const sv = (id: string) => services.find((s) => s.id === id);
  const cl = (id: string) => clients.find((c) => c.id === id);

  const pendingAppts = appointments.filter((a) => a.status === "pix_pendente").map((a) => ({ kind: "appt" as const, id: a.id, clientId: a.clientId, date: a.date, amount: a.price ?? sv(a.serviceId)?.price ?? 0, label: sv(a.serviceId)?.name ?? "Serviço", tag: "Pix" }));
  const pendingFiado = payments.filter((p) => p.method === "fiado").map((p) => ({ kind: "payment" as const, id: p.id, clientId: p.clientId, date: p.date, amount: p.amount, label: p.note || "Fiado", tag: "Fiado" }));
  const pending = [...pendingAppts, ...pendingFiado].sort((a, b) => a.date.localeCompare(b.date));
  const total = pending.reduce((n, p) => n + p.amount, 0);

  const receive = async (item: (typeof pending)[number]) => {
    try {
      if (item.kind === "appt") await setState((s) => ({ ...s, appointments: s.appointments.map((a) => (a.id === item.id ? { ...a, status: "confirmado" } : a)) }));
      else await setState((s) => ({ ...s, payments: s.payments.map((p) => (p.id === item.id ? { ...p, method: "dinheiro" } : p)) }));
      toast.success("Recebimento confirmado");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
  };
  const cobrar = (phone: string) => window.open(`https://wa.me/55${phone.replace(/\D/g, "")}`, "_blank", "noopener,noreferrer");

  return (
    <div className="mx-auto max-w-4xl p-5 md:p-8">
      <Link to="/financeiro" className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ChevronLeft className="h-4 w-4" />Financeiro</Link>
      <h1 className="mt-3 text-2xl font-bold">A receber</h1>
      <div className="mt-4 flex flex-wrap gap-4">
        <div className="rounded-2xl bg-ink p-5 text-ink-foreground"><p className="text-sm text-ink-muted">Em aberto</p><p className="text-2xl font-bold text-gold">{brl(total)}</p><p className="text-xs text-ink-muted">{new Set(pending.map((p) => p.clientId)).size} cliente(s)</p></div>
      </div>

      {pending.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          <Check className="h-8 w-8" />
          <p className="mt-3 font-semibold text-foreground">Tudo recebido</p>
          <p className="mt-1 text-sm">Nenhum Pix ou fiado pendente no momento.</p>
        </div>
      ) : (
        <ul className="mt-6 space-y-2">
          {pending.map((item) => {
            const c = cl(item.clientId);
            if (!c) return null;
            const days = daysSince(item.date);
            return (
              <li key={`${item.kind}-${item.id}`} className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3">
                <Avatar name={c.name} dark />
                <div className="flex-1">
                  <b className="block">{c.name} <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">{item.tag}</span></b>
                  <span className="text-sm text-muted-foreground">{item.label} · {item.date.split("-").reverse().slice(0, 2).join("/")} · <span className="text-destructive">Em aberto há {days} dia{days !== 1 ? "s" : ""}</span></span>
                </div>
                <b className="text-lg">{brl(item.amount)}</b>
                <button onClick={() => cobrar(c.phone)} className="flex h-9 items-center gap-1 rounded-lg border-2 border-foreground px-3 text-sm font-semibold"><MessageCircle className="h-4 w-4" />Cobrar</button>
                <button onClick={() => void receive(item)} className="flex h-9 items-center gap-1 rounded-lg bg-primary px-3 text-sm font-bold text-primary-foreground shadow-gold">Receber</button>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-4 text-xs text-muted-foreground">O Recorte não recebe nem repassa seus pagamentos. Você confirma aqui quando o dinheiro cair na sua conta.</p>
    </div>
  );
}
