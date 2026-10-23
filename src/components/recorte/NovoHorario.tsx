import { useState } from "react";
import { X, Search, Scissors, Clock } from "lucide-react";
import { toast } from "sonner";
import { Avatar, StatusPill, Field } from "./ui";
import { brl, setState, todayISO, uid, useStore, useUser } from "@/lib/store";
import { cn } from "@/lib/utils";

const toMin = (t: string) => { const [h = 0, m = 0] = t.split(":").map(Number); return h * 60 + m; };
const toHM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;



export function NovoHorario({ open, onClose }: { open: boolean; onClose: () => void }) {
  const user = useUser();
  const barbers = useStore((s) => s.barbers);
  const BARBERS = [...(user ? [user.name] : []), ...barbers.map((b) => b.name)];
  const [busy, setBusy] = useState(false);
  const clients = useStore((s) => s.clients);
  const services = useStore((s) => s.services);
  const appointments = useStore((s) => s.appointments);
  const [step, setStep] = useState(1);
  const [q, setQ] = useState("");
  const [clientId, setClientId] = useState<string | null>(null);
  const [serviceId, setServiceId] = useState<string>(services[0]?.id ?? "");
  const [price, setPrice] = useState<number | null>(null);
  const [barber, setBarber] = useState<string>(user?.name ?? "");
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState("");
  if (!open) return null;

  const client = clients.find((c) => c.id === clientId);
  const service = services.find((s) => s.id === serviceId);
  const finalPrice = price ?? service?.price ?? 0;
  const pickService = (id: string) => { setServiceId(id); setPrice(null); };
  const filtered = clients.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()) || c.phone.includes(q));
  const close = () => { setStep(1); setClientId(null); onClose(); };
  const newClient = async () => {
    const name = prompt("Nome do cliente?");
    if (!name) return;
    const id = uid();
    const phone = prompt("WhatsApp?") || "";
    setBusy(true);
    try { await setState((s) => ({ ...s, clients: [...s.clients, { id, name, phone, club: false, cutsUsed: 0, cutsTotal: 0 }] })); setClientId(id); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  };
  const next = async () => {
    if (busy) return;
    if (!clientId) return toast.error("Escolha um cliente.");
    if (!service) return toast.error("Escolha um serviço.");
    if (step === 1) return setStep(2);
    if (!date || !time) return toast.error("Informe data e horário.");
    if (date < todayISO()) return toast.error("Não é possível marcar em uma data que já passou.");
    if (date === todayISO() && toMin(time) <= new Date().getHours() * 60 + new Date().getMinutes()) return toast.error("Esse horário já passou. Escolha um horário futuro.");
    const usedBarber = barber || user?.name || "";
    const start = toMin(time);
    const end = start + service.minutes;
    const clash = appointments.some((a) => {
      if (a.barber !== usedBarber || a.date !== date) return false;
      const s = services.find((x) => x.id === a.serviceId);
      const aStart = toMin(a.start);
      const aEnd = aStart + (s?.minutes ?? 30);
      return start < aEnd && aStart < end;
    });
    if (clash) return toast.error(`${usedBarber} já tem horário marcado nesse período. Escolha outro horário.`);
    setBusy(true);
    try {
      await setState((s) => ({ ...s, appointments: [...s.appointments, { id: uid(), clientId, serviceId, barber: barber || user?.name || "", date, start: time, status: "confirmado", price: finalPrice }] }));
      toast.success("Horário marcado!"); close();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  };
  const d = new Date(date + "T12:00");
  const usedBarberName = barber || user?.name || "";
  const isPastDate = date < todayISO();
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const isToday = date === todayISO();
  const timeIsPast = isToday && !!time && toMin(time) <= nowMin;

  const suggestedSlots = (() => {
    if (!service) return [];
    const openMin = toMin(user?.shop.open || "09:00");
    const closeMin = toMin(user?.shop.close || "20:00");
    const lunchStart = user?.shop.lunchStart ? toMin(user.shop.lunchStart) : null;
    const lunchEnd = user?.shop.lunchEnd ? toMin(user.shop.lunchEnd) : null;
    const dayAppts = appointments.filter((a) => a.barber === usedBarberName && a.date === date);
    const slots: string[] = [];
    for (let start = openMin; start + service.minutes <= closeMin; start += 15) {
      if (isToday && start <= nowMin) continue;
      const end = start + service.minutes;
      if (lunchStart !== null && lunchEnd !== null && start < lunchEnd && lunchStart < end) continue;
      const clash = dayAppts.some((a) => {
        const s = services.find((x) => x.id === a.serviceId);
        const aStart = toMin(a.start);
        const aEnd = aStart + (s?.minutes ?? 30);
        return start < aEnd && aStart < end;
      });
      if (!clash) slots.push(toHM(start));
      if (slots.length >= 8) break;
    }
    return slots;
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink/60 md:items-center md:p-6" onClick={close}>
      <div className="flex w-full flex-col overflow-auto bg-card p-6 md:max-w-3xl md:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold">Novo horário</h2>
            <p className="text-sm text-muted-foreground first-letter:uppercase">{d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</p>
          </div>
          <button onClick={close} className="rounded-full border p-2" aria-label="Fechar"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-4 h-1.5 rounded-full bg-muted"><div className={cn("h-full rounded-full bg-gold transition-all", step === 1 ? "w-1/2" : "w-full")} /></div>
        <p className="mt-2 text-center text-sm text-muted-foreground">Passo {step} de 2</p>

        {step === 1 ? (
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            <div>
              <p className="mb-2 font-bold">Cliente</p>
              <label className="flex h-10 items-center gap-2 rounded-lg border-2 border-foreground px-3"><Search className="h-4 w-4" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar cliente ou telefone" className="w-full bg-transparent text-base outline-none md:text-sm" /></label>
              <div className="mt-3 max-h-64 space-y-2 overflow-auto">
                {filtered.map((c) => (
                  <button key={c.id} onClick={() => setClientId(c.id)} className={cn("flex w-full items-center gap-3 rounded-lg border-2 p-2 text-left", clientId === c.id ? "border-foreground" : "border-transparent bg-muted")}>
                    <Avatar name={c.name} />
                    <span className="min-w-0 flex-1 text-sm">
                      <b className="block truncate">{c.name}</b>
                      <span className="block truncate text-xs text-muted-foreground">{c.phone || "Sem telefone"}{c.club ? ` · Clube ${c.cutsUsed}/${c.cutsTotal}` : ""}</span>
                    </span>
                    {c.status && <StatusPill kind={c.status} />}
                  </button>
                ))}
              </div>
              <button disabled={busy} onClick={newClient} className="mt-3 text-sm font-bold underline">+ Cadastrar novo cliente</button>
            </div>
            <div>
              <p className="mb-2 font-bold">Serviço</p>
              <div className="space-y-2">
                {services.map((s) => {
                  const selected = serviceId === s.id;
                  return (
                    <div key={s.id} onClick={() => pickService(s.id)} className={cn("flex w-full cursor-pointer items-center gap-3 rounded-lg border-2 p-2.5 text-left text-sm", selected ? "border-foreground" : "border-transparent bg-muted")}>
                      <Scissors className="h-4 w-4 shrink-0" /><span className="flex-1"><b>{s.name}</b> · {s.minutes} min</span>
                      {selected ? (
                        <span className="flex items-center gap-0.5 font-bold" onClick={(e) => e.stopPropagation()}>
                          R$<input type="number" min={0} step={1} value={price ?? s.price} onChange={(e) => setPrice(Number(e.target.value) || 0)} className="w-14 rounded-md border border-border bg-card px-1 py-0.5 text-right outline-none focus:border-gold" />
                        </span>
                      ) : <b>{brl(s.price)}</b>}
                    </div>
                  );
                })}
              </div>
              <p className="mt-4 mb-2 font-bold">Barbeiro</p>
              <div className="flex gap-2">
                {BARBERS.map((b) => <button key={b} onClick={() => setBarber(b)} className={cn("flex items-center gap-2 rounded-full px-3 py-1.5 text-sm", barber === b ? "bg-ink text-ink-foreground" : "bg-muted")}><Avatar name={b} />{b}</button>)}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Data" type="date" min={todayISO()} value={date} onChange={(e) => { setDate(e.target.value); setTime(""); }} />
              <Field label="Horário" icon={<Clock />} type="time" min={isToday ? toHM(nowMin + 1) : undefined} value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
            {isPastDate && <p className="mt-2 text-sm text-destructive">Escolha uma data a partir de hoje.</p>}
            {timeIsPast && <p className="mt-2 text-sm text-destructive">Esse horário já passou. Escolha um horário futuro.</p>}
            <div className="mt-4">
              <p className="mb-2 text-sm font-semibold text-muted-foreground">Horários livres para {usedBarberName || "o barbeiro"}</p>
              {suggestedSlots.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum horário livre encontrado — tente outro dia.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {suggestedSlots.map((t) => (
                    <button key={t} onClick={() => setTime(t)} className={cn("rounded-full border-2 px-3 py-1.5 text-sm font-semibold", time === t ? "border-foreground bg-ink text-ink-foreground" : "border-transparent bg-muted hover:border-foreground/30")}>{t}</button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-3 pt-6 md:mt-6">
          <div className="flex flex-1 items-center justify-between rounded-lg bg-muted px-4 py-2.5 text-sm">
            <span>{client ? `${client.name} · ${service?.name} com ${barber}` : "Selecione o cliente"}</span>
            <b>{service && brl(finalPrice)}</b>
          </div>
          <button onClick={step === 2 ? () => setStep(1) : close} className="h-10 rounded-lg border-2 border-foreground px-4 text-sm font-semibold">{step === 2 ? "Voltar" : "Cancelar"}</button>
          <button disabled={busy || (step === 2 && (isPastDate || timeIsPast || !time))} onClick={next} className="h-10 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground shadow-gold disabled:cursor-not-allowed disabled:opacity-50">{step === 1 ? "Continuar →" : "Marcar horário"}</button>
        </div>
      </div>
    </div>
  );
}
