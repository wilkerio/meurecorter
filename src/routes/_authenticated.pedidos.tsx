import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, X, Inbox } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/recorte/ui";
import { supabase } from "@/integrations/supabase/client";
import { brl, setState, uid, useStore, type ApptStatus } from "@/lib/store";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/pedidos")({
  head: () => ({ meta: [{ title: "Pedidos — Recorte" }, { name: "description", content: "Pedidos de agendamento vindos da sua página pública." }, { property: "og:title", content: "Pedidos — Recorte" }, { property: "og:description", content: "Pedidos vindos do link público." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Pedidos,
});

type BookingRequest = Tables<"booking_requests">;

function Pedidos() {
  const { clients } = useStore((s) => s);
  const [requests, setRequests] = useState<BookingRequest[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    supabase.from("booking_requests").select("*").eq("status", "pix_pendente").order("created_at", { ascending: false }).then(({ data }) => setRequests(data ?? []));
  };
  useEffect(() => { load(); }, []);

  const accept = async (r: BookingRequest) => {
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
          appointments: [...s.appointments, { id: uid(), clientId: clientId!, serviceId: r.service_id ?? "", barber: r.barber ?? "", date: r.date, start: r.start, status, price: r.amount }],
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

  return (
    <div className="mx-auto max-w-4xl p-5 md:p-8">
      <header><h1 className="text-2xl font-bold">Pedidos</h1><p className="text-sm text-muted-foreground">Agendamentos vindos da sua página pública.</p></header>

      <div className="mt-5 overflow-hidden rounded-2xl border bg-card">
        {requests === null ? (
          <p className="p-8 text-center text-sm text-muted-foreground">Carregando…</p>
        ) : requests.length === 0 ? (
          <div className="flex flex-col items-center p-10 text-center text-muted-foreground">
            <Inbox className="h-8 w-8" />
            <p className="mt-3 font-semibold text-foreground">Nenhum pedido pendente</p>
            <p className="mt-1 text-sm">Pedidos feitos no seu link público (/b/…) aparecem aqui.</p>
          </div>
        ) : (
          <ul>
            {requests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 border-t p-4 first:border-t-0">
                <Avatar name={r.client_name} dark />
                <div className="flex-1">
                  <b className="block">{r.client_name} · {r.client_phone}</b>
                  <span className="text-sm text-muted-foreground">{r.service_name} {r.barber && `· com ${r.barber}`} · {r.date.split("-").reverse().slice(0, 2).join("/")} às {r.start}</span>
                </div>
                <b>{brl(r.amount)}</b>
                <button disabled={busyId === r.id} onClick={() => void reject(r)} className="flex h-9 items-center gap-1 rounded-lg border-2 border-foreground px-3 text-sm font-semibold"><X className="h-4 w-4" />Recusar</button>
                <button disabled={busyId === r.id} onClick={() => void accept(r)} className="flex h-9 items-center gap-1 rounded-lg bg-primary px-3 text-sm font-bold text-primary-foreground shadow-gold"><Check className="h-4 w-4" />Aceitar</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
