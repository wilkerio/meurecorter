import { pageIdentity } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Store, MapPin, Clock, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Field, GoldButton } from "@/components/recorte/ui";
import { setState, useUser } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/configuracoes")({
  staticData: { sitemap: false },
  head: () => ({
    links: pageIdentity("/configuracoes").links, meta: [...pageIdentity("/configuracoes").meta,{ title: "Configurações — Recorte" }, { name: "description", content: "Dados da sua barbearia e chave Pix." }, { property: "og:title", content: "Configurações — Recorte" }, { property: "og:description", content: "Dados da barbearia e Pix." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Configuracoes,
});

const DAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const PIX_TYPES = ["Celular", "E-mail", "CPF/CNPJ", "Aleatória"];

function Configuracoes() {
  const user = useUser();
  const [shop, setShop] = useState(user?.shop ?? { name: "", address: "", days: [], open: "09:00", close: "19:00", lunchStart: "12:00", lunchEnd: "13:00" });
  const [pix, setPix] = useState(user?.pix ?? { type: "Celular", key: "" });
  const [busy, setBusy] = useState(false);

  if (!user) return null;

  const save = async () => {
    if (!shop.name.trim()) { toast.error("Informe o nome da barbearia."); return; }
    setBusy(true);
    try {
      await setState((s) => ({ ...s, users: s.users.map((u) => ({ ...u, shop, pix })) }));
      toast.success("Configurações salvas!");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-2xl p-5 md:p-8">
      <header><h1 className="text-2xl font-bold">Configurações</h1><p className="text-sm text-muted-foreground">Dados da sua barbearia e chave Pix.</p></header>

      <section className="mt-5 rounded-2xl border bg-card p-5">
        <h2 className="mb-4 flex items-center gap-2 font-bold"><Store className="h-4 w-4 text-gold" />Dados da barbearia</h2>
        <div className="space-y-4">
          <Field label="Nome da barbearia" placeholder="Ex.: Barbearia do Rafael" value={shop.name} onChange={(e) => setShop({ ...shop, name: e.target.value })} />
          <Field label="Endereço (opcional)" icon={<MapPin />} placeholder="Rua, número e bairro" value={shop.address} onChange={(e) => setShop({ ...shop, address: e.target.value })} />
          <div>
            <p className="mb-2 text-sm font-medium">Dias de atendimento</p>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((d) => {
                const on = shop.days.includes(d);
                return <button key={d} type="button" onClick={() => setShop({ ...shop, days: on ? shop.days.filter((x) => x !== d) : [...shop.days, d] })} className={cn("h-9 w-14 rounded-full text-sm", on ? "bg-ink text-ink-foreground" : "bg-muted text-muted-foreground")}>{d}</button>;
              })}
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Horário de atendimento</p>
            <div className="grid grid-cols-2 gap-3">
              <Field icon={<Clock />} type="time" value={shop.open} onChange={(e) => setShop({ ...shop, open: e.target.value })} />
              <Field icon={<Clock />} type="time" value={shop.close} onChange={(e) => setShop({ ...shop, close: e.target.value })} />
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Horário de almoço</p>
            <div className="grid grid-cols-2 gap-3">
              <Field icon={<Clock />} type="time" value={shop.lunchStart ?? "12:00"} onChange={(e) => setShop({ ...shop, lunchStart: e.target.value })} />
              <Field icon={<Clock />} type="time" value={shop.lunchEnd ?? "13:00"} onChange={(e) => setShop({ ...shop, lunchEnd: e.target.value })} />
            </div>
          </div>
        </div>
      </section>

      <section className="mt-4 rounded-2xl border bg-card p-5">
        <h2 className="mb-4 flex items-center gap-2 font-bold"><Wallet className="h-4 w-4 text-gold" />Chave Pix</h2>
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium">Tipo de chave</p>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {PIX_TYPES.map((t) => <button key={t} type="button" onClick={() => setPix({ ...pix, type: t })} className={cn("h-10 rounded-lg text-sm font-semibold", pix.type === t ? "bg-ink text-ink-foreground" : "bg-muted")}>{t}</button>)}
            </div>
          </div>
          <Field label="Chave Pix" placeholder={pix.type === "Celular" ? "(00) 00000-0000" : "Digite sua chave"} value={pix.key} onChange={(e) => setPix({ ...pix, key: e.target.value })} />
          <p className="text-xs text-muted-foreground">Essa chave aparece pros seus clientes pagarem direto na sua conta — o Recorte não recebe nem repassa pagamentos.</p>
        </div>
      </section>

      <GoldButton onClick={save} disabled={busy} arrow={false} className="mt-5 w-full md:w-auto">{busy ? "Salvando…" : "Salvar alterações"}</GoldButton>
    </div>
  );
}
