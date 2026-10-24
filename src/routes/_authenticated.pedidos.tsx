import { pageIdentity } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, X, Inbox, Search, Image as ImageIcon, Clock, CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/recorte/ui";
import { supabase } from "@/integrations/supabase/client";
import { brl, setState, uid, useStore, useUser, type ApptStatus } from "@/lib/store";

const toMin = (t: string) => { const [h = 0, m = 0] = t.split(":").map(Number); return h * 60 + m; };
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/pedidos")({
  staticData: { sitemap: false },
  head: () => ({
    links: pageIdentity("/pedidos").links, meta: [...pageIdentity("/pedidos").meta,{ title: "Pedidos — Recorte" }, { name: "description", content: "Pedidos de agendamento vindos da sua página pública." }, { property: "og:title", content: "Pedidos — Recorte" }, { property: "og:description", content: "Pedidos vindos do link público." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Pedidos,
});

type BookingRequest = Tables<"booking_requests">;

function Pedidos() {
  const { clients, appointments, services } = useStore((s) => s);
  const user = useUser();
  const [requests, setRequests] = useState<BookingRequest[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const code = (id: string) => id.slice(0, 8).toUpperCase();
  const filtered = (requests ?? []).filter((r) => !q.trim() || code(r.id).includes(q.trim().toUpperCase()) || r.client_name.toLowerCase().includes(q.toLowerCase()) || r.client_phone.includes(q));

  const load = () => {
    supabase.from("booking_requests").select("*").eq("status", "pix_pendente").order("created_at", { ascending: false }).then(({ data }) => setRequests(data ?? []));
  };
  useEffect(() => { load(); }, []);

  const accept = async (r: BookingRequest) => {
    const duration = services.find((s) => s.id === r.service_id)?.minutes ?? 30;
    const start = toMin(r.start);
    const end = start + duration;
    const clash = appointments.some((a) => {
      if (a.barber !== (r.barber ?? "") || a.date !== r.date) return false;
      const aStart = toMin(a.start);
      const aEnd = aStart + (services.find((x) => x.id === a.serviceId)?.minutes ?? 30);
      return start < aEnd && aStart < end;
    });
    if (clash && !confirm(`${r.barber || "O barbeiro"} já tem horário marcado nesse período. Aceitar mesmo assim?`)) return;
    setBusyId(r.id);
    try {
      let clientId = clients.find((c) => c.phone === r.client_phone)?.id ?? null;
      await setState((s) => {
        let nextClients = s.clients;
        if (!clientId) {
          clientId = uid();
          nextClients = [...s.clients, { id: clientId, name: r.client_name, phone: r.client_phone, club: false, cutsUsed: 0, cutsTotal: 0 }];
        }
        const status: ApptStatus = "pix_pendente";
        return {
          ...s,
          clients: nextClients,
          appointments: [...s.appointments, { id: uid(), clientId: clientId!, serviceId: r.service_id ?? "", barber: r.barber || user?.name || "Sem barbeiro", date: r.date, start: r.start, status, price: r.amount }],
        };
      });
      const { error } = await supabase.from("booking_requests").delete().eq("id", r.id);
      if (error) throw error;
      toast.success("Pedido aceito e adicionado à agenda!");
      load();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível aceitar."); }
    finally { setBusyId(null); }
  };

  const reject = async (r: BookingRequest) => {
    setBusyId(r.id);
    try { await supabase.from("booking_requests").delete().eq("id", r.id); toast("Pedido recusado"); load(); }
    catch { toast.error("Não foi possível recusar."); }
    finally { setBusyId(null); }
  };

  const total = (requests ?? []).reduce((n, r) => n + r.amount, 0);

  return (
    <div className="mx-auto max-w-4xl p-5 md:p-8">
      <header className="flex flex-wrap items-center gap-4">
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Pedidos</h1>
          <p className="text-sm text-muted-foreground">Agendamentos vindos da sua página pública.</p>
        </div>
        {requests !== null && requests.length > 0 && (
          <div className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold/15 text-gold"><Inbox className="h-4 w-4" /></span>
            <div><p className="text-xs text-muted-foreground">Pendentes</p><p className="font-display font-bold">{requests.length} · {brl(total)}</p></div>
          </div>
        )}
      </header>

      <label className="mt-4 flex h-10 items-center gap-2 rounded-lg border px-3"><Search className="h-4 w-4" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por código, nome ou telefone" className="w-full bg-transparent text-base outline-none md:text-sm" /></label>

      {requests === null ? (
        <p className="p-8 text-center text-sm text-muted-foreground">Carregando…</p>
      ) : filtered.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          <Inbox className="h-8 w-8" />
          <p className="mt-3 font-semibold text-foreground">{requests.length === 0 ? "Nenhum pedido pendente" : "Nenhum pedido com esse código"}</p>
          <p className="mt-1 text-sm">{requests.length === 0 ? "Pedidos feitos no seu link público (/b/…) aparecem aqui." : "Confere o código com o cliente."}</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {filtered.map((r) => (
            <li key={r.id} className="rounded-2xl border bg-card p-4">
              <div className="flex items-start gap-3">
                <Avatar name={r.client_name} dark />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <b className="truncate">{r.client_name}</b>
                    <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">{code(r.id)}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{r.client_phone}</p>
                </div>
                <b className="shrink-0 text-lg">{brl(r.amount)}</b>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5"><ImageIcon className="h-3.5 w-3.5" />{r.service_name}{r.barber && ` · com ${r.barber}`}</span>
                <span className="flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" />{r.date.split("-").reverse().slice(0, 2).join("/")}</span>
                <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{r.start}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {r.receipt_url && <a href={r.receipt_url} target="_blank" rel="noreferrer" className="flex h-9 items-center gap-1 rounded-lg border-2 border-foreground px-3 text-sm font-semibold hover:bg-foreground hover:text-background"><ImageIcon className="h-4 w-4" />Comprovante</a>}
                <button disabled={busyId === r.id} onClick={() => void reject(r)} className="flex h-9 items-center gap-1 rounded-lg border-2 border-foreground px-3 text-sm font-semibold hover:bg-destructive hover:text-destructive-foreground hover:border-destructive"><X className="h-4 w-4" />Recusar</button>
                <button disabled={busyId === r.id} onClick={() => void accept(r)} className="ml-auto flex h-9 items-center gap-1 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground shadow-gold"><Check className="h-4 w-4" />Aceitar</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
