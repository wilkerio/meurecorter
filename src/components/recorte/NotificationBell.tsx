import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Bell, AlertCircle, Crown, Inbox, Clock } from "lucide-react";
import { useStore } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

type Item = { id: string; icon: typeof Bell; text: string; sub: string; onClick: () => void };

export function NotificationBell() {
  const nav = useNavigate();
  const { clients, appointments } = useStore((s) => s);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = () => { supabase.from("booking_requests").select("id", { count: "exact", head: true }).eq("status", "pix_pendente").then(({ count }) => setPending(count ?? 0)); };
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const late = clients.filter((c) => c.status === "atrasado");
  const limit = clients.filter((c) => c.status === "limite");
  const pixApptPending = appointments.filter((a) => a.status === "pix_pendente").length;

  const items: Item[] = [
    ...(pending > 0 ? [{ id: "pedidos", icon: Inbox, text: `${pending} pedido${pending > 1 ? "s" : ""} novo${pending > 1 ? "s" : ""}`, sub: "Vindos da sua página pública", onClick: () => nav({ to: "/pedidos" }) }] : []),
    ...(pixApptPending > 0 ? [{ id: "pix", icon: Clock, text: `${pixApptPending} Pix pra confirmar`, sub: "Agendamentos aguardando pagamento", onClick: () => nav({ to: "/financeiro" }) }] : []),
    ...late.map((c) => ({ id: `late-${c.id}`, icon: AlertCircle, text: `${c.name} está atrasado`, sub: "Mensalidade do Clube em aberto", onClick: () => nav({ to: "/clube" }) })),
    ...limit.map((c) => ({ id: `limit-${c.id}`, icon: Crown, text: `${c.name} atingiu o limite`, sub: "Usou todos os cortes do plano", onClick: () => nav({ to: "/clube" }) })),
  ];

  return (
    <div ref={boxRef} className="relative">
      <button onClick={() => setOpen(!open)} className="relative" aria-label="Notificações">
        <Bell className="h-5 w-5" />
        {items.length > 0 && <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[9px] font-bold text-ink">{items.length}</span>}
      </button>
      {open && (
        <div className="absolute top-full right-0 z-30 mt-2 w-80 overflow-hidden rounded-xl border bg-card shadow-lg">
          <p className="border-b p-3 text-sm font-bold">Notificações</p>
          {items.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">Tudo em dia por aqui.</p>
          ) : (
            <ul className="max-h-80 overflow-auto">
              {items.map((it) => {
                const Icon = it.icon;
                return (
                  <li key={it.id}>
                    <button onClick={() => { it.onClick(); setOpen(false); }} className="flex w-full items-start gap-3 border-t p-3 text-left first:border-t-0 hover:bg-muted">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted"><Icon className="h-4 w-4" /></span>
                      <span className="flex-1"><b className="block text-sm">{it.text}</b><span className="text-xs text-muted-foreground">{it.sub}</span></span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
