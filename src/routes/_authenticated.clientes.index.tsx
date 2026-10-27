import { pageIdentity } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search, Plus, Users, Crown, Clock3, UserX, X, User, Phone } from "lucide-react";
import { Avatar, StatusPill, GoldButton, Field } from "@/components/recorte/ui";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { ClientDetailContent } from "@/components/recorte/ClientDetail";
import { setState, todayISO, uid, useStore } from "@/lib/store";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/clientes/")({
  staticData: { sitemap: false },
  head: () => ({
    links: pageIdentity("/clientes").links, meta: [...pageIdentity("/clientes").meta,{ title: "Clientes — Recorte" }, { name: "description", content: "Todos os clientes e assinantes do Clube." }, { property: "og:title", content: "Clientes — Recorte" }, { property: "og:description", content: "Todos os clientes e assinantes do Clube." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Clientes,
});

const TABS = ["Todos", "Clube", "Atrasados", "Sem plano"];

function Clientes() {
  const clients = useStore((s) => s.clients);
  const appointments = useStore((s) => s.appointments);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("Todos");
  const [newOpen, setNewOpen] = useState(false);
  const [fichaFor, setFichaFor] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [savingNew, setSavingNew] = useState(false);
  const list = clients.filter((c) => (c.name.toLowerCase().includes(q.toLowerCase()) || c.phone.includes(q)) && (tab === "Todos" || (tab === "Clube" && c.club) || (tab === "Atrasados" && c.status === "atrasado") || (tab === "Sem plano" && !c.club)));
  const lastVisitDate = (id: string) => appointments.filter((a) => a.clientId === id).map((a) => a.date).sort().at(-1) ?? null;
  const daysSince = (iso: string) => Math.floor((Date.parse(todayISO()) - Date.parse(iso)) / 86400000);
  const noVisit30 = clients.filter((c) => { const v = lastVisitDate(c.id); return !v || daysSince(v) >= 30; }).length;
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) { toast.error("Informe o nome do cliente."); return; }
    setSavingNew(true);
    try {
      const id = uid();
      await setState((s) => ({ ...s, clients: [...s.clients, { id, name: newName.trim(), phone: newPhone.trim(), club: false, cutsUsed: 0, cutsTotal: 0 }] }));
      setFichaFor(id); toast.success("Cliente cadastrado!");
      setNewOpen(false); setNewName(""); setNewPhone("");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setSavingNew(false); }
  };
  return (
    <div className="mx-auto max-w-6xl p-5 md:p-8">
      <header className="flex flex-wrap items-center gap-3">
        <div className="flex-1"><h1 className="text-2xl font-bold">Clientes</h1><p className="text-sm text-muted-foreground">{clients.length} clientes · {clients.filter((c) => c.club).length} no Clube</p></div>
        <button onClick={() => setNewOpen(true)} className="flex h-10 items-center gap-1 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground shadow-gold"><Plus className="h-4 w-4" />Novo cliente</button>
      </header>
      <div className="mt-5 hidden divide-x rounded-2xl border bg-card md:grid md:grid-cols-3">
        <Stat icon={<Users />} label="Total de clientes" v={clients.length} tone="ink" />
        <Stat icon={<Crown />} label="No Clube" v={clients.filter((c) => c.club).length} tone="gold" />
        <Stat icon={<Clock3 />} label="Sem visita há 30 dias" v={noVisit30} tone={noVisit30 > 0 ? "warn" : "ink"} />
      </div>
      <label className="mt-5 flex h-10 items-center gap-2 rounded-lg border px-3"><Search className="h-4 w-4" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome ou telefone" className="w-full bg-transparent text-base outline-none md:text-sm" /></label>
      <div className="mt-3 flex gap-2">{TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={cn("rounded-full px-3 py-1 text-sm", tab === t ? "bg-ink text-ink-foreground" : "bg-muted")}>{t}</button>)}</div>

      <div className="mt-4">
        <div className="overflow-hidden rounded-2xl border bg-card">
          {list.length === 0 ? (
            <div className="flex flex-col items-center p-10 text-center text-muted-foreground">
              <UserX className="h-8 w-8" />
              <p className="mt-3 font-semibold text-foreground">Nenhum cliente encontrado</p>
              <p className="mt-1 text-sm">{q ? "Tente buscar por outro nome ou telefone." : "Cadastre seu primeiro cliente para começar."}</p>
            </div>
          ) : (
            <>
              {/* Desktop: tabela */}
              <table className="hidden w-full text-sm md:table">
                <thead className="bg-muted text-left text-xs text-muted-foreground"><tr><th className="p-3 font-medium">Cliente</th><th className="font-medium">Plano</th><th className="font-medium">Status</th><th className="font-medium">Última visita</th><th className="font-medium">Próximo horário</th></tr></thead>
                <tbody>
                  {list.map((c) => {
                    const v = lastVisitDate(c.id);
                    const next = appointments.filter((a) => a.clientId === c.id && a.date >= todayISO()).sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start))[0];
                    return (
                      <tr key={c.id} className="cursor-pointer border-t transition-colors hover:bg-muted/50" onClick={() => setFichaFor(c.id)}>
                        <td className="p-3">
                          <span className="flex items-center gap-3">
                            <Avatar name={c.name} dark />
                            <span className="min-w-0"><b className="block truncate font-semibold">{c.name}</b><span className="block truncate text-xs text-muted-foreground">{c.phone || "Sem telefone"}</span></span>
                          </span>
                        </td>
                        <td>{c.club ? `Plano 4 cortes · ${c.cutsUsed} de ${c.cutsTotal}` : <span className="text-muted-foreground">Sem plano</span>}</td>
                        <td>{c.status ? <StatusPill kind={c.status} /> : <span className="text-muted-foreground">—</span>}</td>
                        <td className="text-muted-foreground">{v ? v.split("-").reverse().slice(0, 2).join("/") : "—"}</td>
                        <td className="text-muted-foreground">{next ? `${next.date.split("-").reverse().slice(0, 2).join("/")}, ${next.start}` : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {/* Mobile: cards */}
              <ul className="divide-y md:hidden">
                {list.map((c) => {
                  const v = lastVisitDate(c.id);
                  return (
                    <li key={c.id}>
                      <button onClick={() => setFichaFor(c.id)} className="flex w-full items-center gap-3 p-3 text-left active:bg-muted">
                        <Avatar name={c.name} dark />
                        <span className="min-w-0 flex-1">
                          <b className="block truncate">{c.name}</b>
                          <span className="block truncate text-xs text-muted-foreground">{c.phone || "Sem telefone"}</span>
                          <span className="text-xs text-muted-foreground">{c.club ? `Clube · ${c.cutsUsed}/${c.cutsTotal}` : "Sem plano"} {v && `· última visita ${v.split("-").reverse().slice(0, 2).join("/")}`}</span>
                        </span>
                        {c.status && <StatusPill kind={c.status} />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

      </div>

      {newOpen && (
        <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink/60 md:items-center md:p-6" onClick={() => setNewOpen(false)}>
          <div className="flex w-full flex-col overflow-auto bg-card p-6 md:max-w-sm md:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <h2 className="text-2xl font-bold">Novo cliente</h2>
              <button onClick={() => setNewOpen(false)} className="rounded-full border p-2" aria-label="Fechar"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={add} className="mt-5 space-y-4">
              <Field label="Nome" icon={<User />} autoFocus required autoComplete="off" placeholder="Nome do cliente" value={newName} onChange={(e) => setNewName(e.target.value)} />
              <Field label="WhatsApp" icon={<Phone />} autoComplete="off" placeholder="(00) 00000-0000" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />
              <GoldButton type="submit" disabled={savingNew} className="w-full" arrow={false}>{savingNew ? "Salvando…" : "Cadastrar cliente"}</GoldButton>
            </form>
          </div>
        </div>
      )}
      <Sheet open={!!fichaFor} onOpenChange={(o) => !o && setFichaFor(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-xl">
          {fichaFor && <ClientDetailContent id={fichaFor} onClose={() => setFichaFor(null)} dense />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

const CARD_TONE = { ink: "bg-muted text-foreground", gold: "bg-gold/15 text-gold", warn: "bg-warning/15 text-warning" } as const;

function Stat({ icon, label, v, tone = "ink" }: { icon: React.ReactNode; label: string; v: number; tone?: keyof typeof CARD_TONE }) {
  return (
    <div className="flex items-center gap-3 p-5">
      <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl [&_svg]:h-[18px] [&_svg]:w-[18px]", CARD_TONE[tone])}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-muted-foreground">{label}</p>
        <p className="font-display text-xl font-bold tracking-tight">{v}</p>
      </div>
    </div>
  );
}
