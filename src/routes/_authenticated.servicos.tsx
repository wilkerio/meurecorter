import { pageIdentity } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Plus, X, Scissors, Pencil, Trash2, Clock, Upload, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Field, GoldButton, OutlineButton } from "@/components/recorte/ui";
import { brl, setState, uid, useStore, type Service } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

const GALLERY: { label: string; url: string }[] = [
  { label: "Corte masculino", url: "https://images.pexels.com/photos/7447136/pexels-photo-7447136.jpeg?auto=compress&cs=tinysrgb&w=400" },
  { label: "Degradê", url: "https://images.pexels.com/photos/12464841/pexels-photo-12464841.jpeg?auto=compress&cs=tinysrgb&w=400" },
  { label: "Barba", url: "https://images.pexels.com/photos/7697667/pexels-photo-7697667.jpeg?auto=compress&cs=tinysrgb&w=400" },
  { label: "Coloração", url: "https://images.pexels.com/photos/8468125/pexels-photo-8468125.jpeg?auto=compress&cs=tinysrgb&w=400" },
  { label: "Descoloração", url: "https://images.pexels.com/photos/29555682/pexels-photo-29555682.jpeg?auto=compress&cs=tinysrgb&w=400" },
  { label: "Corte infantil", url: "https://images.pexels.com/photos/16098673/pexels-photo-16098673.jpeg?auto=compress&cs=tinysrgb&w=400" },
  { label: "Sobrancelha", url: "https://images.pexels.com/photos/6135621/pexels-photo-6135621.jpeg?auto=compress&cs=tinysrgb&w=400" },
  { label: "Corte feminino", url: "https://images.pexels.com/photos/10593034/pexels-photo-10593034.jpeg?auto=compress&cs=tinysrgb&w=400" },
];

export const Route = createFileRoute("/_authenticated/servicos")({
  staticData: { sitemap: false },
  head: () => ({
    links: pageIdentity("/servicos").links, meta: [...pageIdentity("/servicos").meta,{ title: "Serviços — Recorte" }, { name: "description", content: "Serviços, duração e preço da sua barbearia." }, { property: "og:title", content: "Serviços — Recorte" }, { property: "og:description", content: "Serviços, duração e preço." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Servicos,
});

function Servicos() {
  const { services, clubPlans } = useStore((s) => s);
  const [editing, setEditing] = useState<Service | null>(null);
  const [creating, setCreating] = useState(false);
  const [removing, setRemoving] = useState<Service | null>(null);
  const usedInPlan = (id: string) => clubPlans.some((p) => p.services.some((s) => s.serviceId === id));

  const remove = async (s: Service) => {
    try { await setState((st) => ({ ...st, services: st.services.filter((x) => x.id !== s.id) })); toast.success("Serviço removido."); setRemoving(null); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
  };

  return (
    <div className="mx-auto max-w-4xl p-5 md:p-8">
      <header className="flex flex-wrap items-center gap-3">
        <div className="flex-1"><h1 className="text-2xl font-bold">Serviços</h1><p className="text-sm text-muted-foreground">{services.length} serviço{services.length !== 1 ? "s" : ""} cadastrado{services.length !== 1 ? "s" : ""}</p></div>
        <button onClick={() => setCreating(true)} className="flex h-10 items-center gap-1 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground shadow-gold"><Plus className="h-4 w-4" />Novo serviço</button>
      </header>

      {services.length === 0 ? (
        <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          <Scissors className="h-8 w-8" />
          <p className="mt-3 font-semibold text-foreground">Nenhum serviço ainda</p>
          <p className="mt-1 text-sm">Cadastre os serviços que você oferece.</p>
          <button onClick={() => setCreating(true)} className="mt-4 h-10 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground shadow-gold">+ Novo serviço</button>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <div key={s.id} className="group overflow-hidden rounded-2xl border bg-card">
              <div className="relative aspect-[4/3] bg-muted">
                {s.image ? <img src={s.image} alt={s.name} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center"><Scissors className="h-8 w-8 text-muted-foreground" /></div>}
                <span className="absolute top-2 right-2 rounded-full bg-ink/80 px-2.5 py-1 text-xs font-bold text-ink-foreground backdrop-blur-sm">{brl(s.price)}</span>
                <div className="absolute top-2 left-2 flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                  <button onClick={() => setEditing(s)} className="rounded-full bg-card/90 p-1.5 shadow-sm" aria-label="Editar"><Pencil className="h-3.5 w-3.5" /></button>
                  <button onClick={() => setRemoving(s)} className="rounded-full bg-card/90 p-1.5 text-destructive shadow-sm" aria-label="Excluir"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
              <div className="p-4">
                <b className="block truncate">{s.name}</b>
                <span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="h-3 w-3" />{s.minutes} min</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {(editing || creating) && <ServicoForm service={editing} onClose={() => { setEditing(null); setCreating(false); }} />}

      {removing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-6" onClick={() => setRemoving(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-card p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold">Excluir {removing.name}?</h2>
            {usedInPlan(removing.id) && <p className="mt-2 text-sm text-destructive">Esse serviço está incluído em um plano do Clube. Removê-lo pode afetar os assinantes.</p>}
            <p className="mt-2 text-sm text-muted-foreground">Agendamentos antigos continuam no histórico.</p>
            <div className="mt-5 flex gap-2">
              <OutlineButton onClick={() => setRemoving(null)} className="flex-1 justify-center">Cancelar</OutlineButton>
              <button onClick={() => void remove(removing)} className="flex-1 rounded-lg bg-destructive text-sm font-bold text-destructive-foreground">Excluir</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ServicoForm({ service, onClose }: { service: Service | null; onClose: () => void }) {
  const [name, setName] = useState(service?.name ?? "");
  const [minutes, setMinutes] = useState(service ? String(service.minutes) : "30");
  const [price, setPrice] = useState(service ? String(service.price) : "");
  const [image, setImage] = useState(service?.image ?? "");
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const uploadOwn = async (file: File | null | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Sessão expirada.");
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${user.id}/servico-${uid()}.${ext}`;
      const { error } = await supabase.storage.from("portfolio").upload(path, file, { contentType: file.type });
      if (error) throw error;
      setImage(supabase.storage.from("portfolio").getPublicUrl(path).data.publicUrl);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível enviar a imagem."); }
    finally { setUploading(false); if (fileInput.current) fileInput.current.value = ""; }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const m = Number(minutes); const p = Number(price.replace(",", "."));
    if (!name.trim() || !Number.isFinite(m) || m <= 0 || !Number.isFinite(p) || p < 0) { toast.error("Preencha nome, duração e preço corretamente."); return; }
    setBusy(true);
    try {
      const entry: Service = { id: service?.id ?? uid(), name: name.trim(), minutes: m, price: p, ...(image ? { image } : {}) };
      await setState((s) => ({ ...s, services: service ? s.services.map((x) => (x.id === service.id ? entry : x)) : [...s.services, entry] }));
      toast.success(service ? "Serviço atualizado!" : "Serviço criado!"); onClose();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink/60 md:items-center md:p-6" onClick={onClose}>
      <div className="flex w-full flex-col overflow-auto bg-card p-6 md:max-w-sm md:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <h2 className="text-2xl font-bold">{service ? "Editar serviço" : "Novo serviço"}</h2>
          <button onClick={onClose} className="rounded-full border p-2" aria-label="Fechar"><X className="h-4 w-4" /></button>
        </div>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label="Nome" autoFocus required autoComplete="off" placeholder="Ex.: Corte" value={name} onChange={(e) => setName(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Duração (min)" type="number" min={5} step={5} required value={minutes} onChange={(e) => setMinutes(e.target.value)} />
            <Field label="Preço (R$)" type="number" min={0} step="1" required placeholder="40" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">Imagem do serviço</p>
            <div className="flex items-center gap-3">
              {image ? <img src={image} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" /> : <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-muted"><Scissors className="h-5 w-5 text-muted-foreground" /></span>}
              <div className="flex-1 space-y-1">
                <button type="button" onClick={() => fileInput.current?.click()} disabled={uploading} className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border-2 border-foreground text-sm font-semibold disabled:opacity-60">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{uploading ? "Enviando…" : "Enviar minha foto"}
                </button>
                <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => void uploadOwn(e.target.files?.[0])} />
                {image && <button type="button" onClick={() => setImage("")} className="w-full text-center text-xs text-muted-foreground underline">Remover imagem</button>}
              </div>
            </div>
            <p className="mb-1.5 mt-3 text-xs font-medium text-muted-foreground">OU ESCOLHA DO BANCO DE IMAGENS</p>
            <div className="grid grid-cols-4 gap-2">
              {GALLERY.map((g) => (
                <button key={g.url} type="button" onClick={() => setImage(g.url)} title={g.label} className={cn("aspect-square overflow-hidden rounded-lg ring-2", image === g.url ? "ring-gold" : "ring-transparent hover:ring-border")}>
                  <img src={g.url} alt={g.label} className="h-full w-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <OutlineButton type="button" onClick={onClose} className="flex-1 justify-center">Cancelar</OutlineButton>
            <GoldButton type="submit" disabled={busy} arrow={false} className="flex-1 justify-center">{busy ? "Salvando…" : "Salvar serviço"}</GoldButton>
          </div>
        </form>
      </div>
    </div>
  );
}
