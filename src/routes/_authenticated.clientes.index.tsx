import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, Plus, Users, Crown, UserPlus } from "lucide-react";
import { Avatar, StatusPill } from "@/components/recorte/ui";
import { setState, uid, useStore } from "@/lib/store";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/clientes/")({
  head: () => ({ meta: [{ title: "Clientes — Recorte" }, { name: "description", content: "Todos os clientes e assinantes do Clube." }, { property: "og:title", content: "Clientes — Recorte" }, { property: "og:description", content: "Todos os clientes e assinantes do Clube." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Clientes,
});

const TABS = ["Todos", "Clube", "Atrasados", "Sem plano"];

function Clientes() {
  const clients = useStore((s) => s.clients);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("Todos");
  const list = clients.filter((c) => (c.name.toLowerCase().includes(q.toLowerCase()) || c.phone.includes(q)) && (tab === "Todos" || (tab === "Clube" && c.club) || (tab === "Atrasados" && c.status === "atrasado") || (tab === "Sem plano" && !c.club)));
  const add = async () => {
    const name = prompt("Nome do cliente?"); if (!name) return;
    const phone = prompt("WhatsApp?") || "";
    try { await setState((s) => ({ ...s, clients: [...s.clients, { id: uid(), name, phone, club: false, cutsUsed: 0, cutsTotal: 0 }] })); toast.success("Cliente cadastrado!"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
  };
  return (
    <div className="mx-auto max-w-6xl p-5 md:p-8">
      <header className="flex flex-wrap items-center gap-3">
        <div className="flex-1"><h1 className="text-2xl font-bold">Clientes</h1><p className="text-sm text-muted-foreground">{clients.length} clientes · {clients.filter((c) => c.club).length} no Clube</p></div>
        <button onClick={add} className="flex h-10 items-center gap-1 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground"><Plus className="h-4 w-4" />Novo cliente</button>
      </header>
      <div className="mt-5 hidden gap-4 md:grid md:grid-cols-3">
        <Card icon={<Users />} label="Total de clientes" v={clients.length} />
        <Card icon={<Crown />} label="No Clube" v={clients.filter((c) => c.club).length} />
        <Card icon={<UserPlus />} label="Sem plano" v={clients.filter((c) => !c.club).length} />
      </div>
      <label className="mt-5 flex h-10 items-center gap-2 rounded-lg border px-3"><Search className="h-4 w-4" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome ou telefone" className="w-full bg-transparent text-sm outline-none" /></label>
      <div className="mt-3 flex gap-2">{TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={cn("rounded-full px-3 py-1 text-sm", tab === t ? "bg-ink text-ink-foreground" : "bg-muted")}>{t}</button>)}</div>
      <div className="mt-4 overflow-hidden rounded-2xl border bg-card">
        <table className="w-full text-sm">
          <thead className="hidden bg-muted text-left text-xs text-muted-foreground md:table-header-group"><tr><th className="p-3">Cliente</th><th>Plano</th><th>Status</th><th>Última visita</th><th>Telefone</th></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id} className="border-t">
                <td className="p-3"><Link to="/clientes/$id" params={{ id: c.id }} className="flex items-center gap-3 font-semibold"><Avatar name={c.name} dark />{c.name}<span className="ml-auto md:hidden">{c.status && <StatusPill kind={c.status} />}</span></Link></td>
                <td className="hidden md:table-cell">{c.club ? `Plano 4 cortes · ${c.cutsUsed} de ${c.cutsTotal}` : "Sem plano"}</td>
                <td className="hidden md:table-cell">{c.status ? <StatusPill kind={c.status} /> : "—"}</td>
                <td className="hidden md:table-cell">{c.lastVisit ?? "—"}</td>
                <td className="hidden md:table-cell">{c.phone}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Card({ icon, label, v }: { icon: React.ReactNode; label: string; v: number }) {
  return <div className="rounded-2xl border bg-card p-4 [&_svg]:h-5 [&_svg]:w-5">{icon}<p className="mt-2 text-xs text-muted-foreground">{label}</p><p className="text-2xl font-bold">{v}</p></div>;
}
