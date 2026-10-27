import { pageIdentity } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Store, Copy, Share2, Image as ImageIcon, Plus, X, Phone, Wallet, Loader2, Scissors, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Avatar, Field, GoldButton, OutlineButton } from "@/components/recorte/ui";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { brl, setState, slugify, todayISO, uid, useStore, useUser, type Barber, type ShopPhoto } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

const MAX_PHOTO_MB = 5;

export const Route = createFileRoute("/_authenticated/meu-trabalho")({
  staticData: { sitemap: false },
  head: () => ({
    links: pageIdentity("/meu-trabalho").links, meta: [...pageIdentity("/meu-trabalho").meta,{ title: "Meu trabalho — Recorte" }, { name: "description", content: "Perfil público, serviços e barbeiros da sua barbearia." }, { property: "og:title", content: "Meu trabalho — Recorte" }, { property: "og:description", content: "Perfil público, serviços e barbeiros." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: MeuTrabalho,
});

const TABS = ["Perfil público", "Barbeiros"] as const;

function MeuTrabalho() {
  const user = useUser();
  const { services, barbers, appointments } = useStore((s) => s);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Perfil público");
  const [newBarberOpen, setNewBarberOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [slug, setSlug] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user: authUser } }) => {
      if (!authUser) return;
      supabase.from("public_profiles").select("slug").eq("owner_id", authUser.id).maybeSingle().then(({ data }) => {
        setSlug(data?.slug ?? `${slugify(user?.shop.name || user?.name || "barbearia")}-${authUser.id.slice(0, 6)}`);
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!user) return null;
  const link = `${typeof window !== "undefined" ? window.location.origin : "meurecorte.com.br"}/b/${slug ?? "…"}`;
  const photos = user.shop.photos ?? [];

  const addPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) { toast.error("Sessão expirada. Entre novamente."); return; }
    setUploading(true);
    try {
      const uploaded: ShopPhoto[] = [];
      for (const file of Array.from(files)) {
        if (file.size > MAX_PHOTO_MB * 1024 * 1024) { toast.error(`${file.name} passa de ${MAX_PHOTO_MB}MB.`); continue; }
        const ext = file.name.split(".").pop() || "jpg";
        const path = `${authUser.id}/${uid()}.${ext}`;
        const { error } = await supabase.storage.from("portfolio").upload(path, file, { contentType: file.type });
        if (error) { toast.error(`Não foi possível enviar ${file.name}.`); continue; }
        uploaded.push({ url: supabase.storage.from("portfolio").getPublicUrl(path).data.publicUrl });
      }
      if (uploaded.length > 0) {
        await setState((s) => ({ ...s, users: s.users.map((u) => ({ ...u, shop: { ...u.shop, photos: [...(u.shop.photos ?? []), ...uploaded] } })) }));
        toast.success(`${uploaded.length} foto${uploaded.length > 1 ? "s" : ""} adicionada${uploaded.length > 1 ? "s" : ""}!`);
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível enviar as fotos."); }
    finally { setUploading(false); if (fileInput.current) fileInput.current.value = ""; }
  };

  const removePhoto = async (url: string) => {
    try {
      const path = url.split("/portfolio/")[1];
      if (path) await supabase.storage.from("portfolio").remove([decodeURIComponent(path)]);
      await setState((s) => ({ ...s, users: s.users.map((u) => ({ ...u, shop: { ...u.shop, photos: (u.shop.photos ?? []).filter((p) => p.url !== url) } })) }));
      toast.success("Foto removida.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível remover."); }
  };

  const renamePhoto = async (url: string, label: string) => {
    try { await setState((s) => ({ ...s, users: s.users.map((u) => ({ ...u, shop: { ...u.shop, photos: (u.shop.photos ?? []).map((p) => (p.url === url ? { ...p, ...(label.trim() ? { label: label.trim() } : {}) } : p)) } })) })); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar o nome."); }
  };

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(link); toast.success("Link copiado!"); }
    catch { toast.error("Não foi possível copiar. Copie manualmente."); }
  };
  const shareLink = async () => {
    if (navigator.share) { try { await navigator.share({ title: user.shop.name || "Recorte", url: link }); } catch { /* cancelado */ } }
    else void copyLink();
  };

  const month = todayISO().slice(0, 7);
  const thisMonth = appointments.filter((a) => a.date.startsWith(month) && a.status !== "pix_pendente");
  const countFor = (name: string) => thisMonth.filter((a) => a.barber === name).length;
  const maxCount = Math.max(1, ...[user.name, ...barbers.map((b) => b.name)].map(countFor));

  return (
    <div className="mx-auto max-w-5xl p-5 md:p-8">
      <header><h1 className="text-2xl font-bold">Meu trabalho</h1></header>
      <div className="mt-4 flex gap-2">{TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={cn("rounded-full px-3 py-1.5 text-sm font-semibold", tab === t ? "bg-ink text-ink-foreground" : "bg-muted")}>{t}</button>)}</div>

      {tab === "Perfil público" ? (
        <div className="mt-5 grid min-w-0 gap-4 md:grid-cols-[1fr_1fr]">
          <div className="min-w-0 space-y-4">
            <section className="relative overflow-hidden rounded-2xl bg-ink p-5 text-ink-foreground">
              <div className="gold-line absolute top-4 right-0 h-px w-2/3 -rotate-6 opacity-60" />
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold"><Store className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1"><b className="block truncate">{user.shop.name || "Sua barbearia"}</b><span className="text-sm text-ink-muted">{user.shop.address || "Endereço não informado"}</span></div>
              </div>
              <p className="mt-3 text-sm text-ink-muted">{user.shop.days.join(", ")} · {user.shop.open}–{user.shop.close}</p>
              <p className="mt-4 text-xs font-semibold tracking-wide text-ink-muted uppercase">Link público</p>
              <div className="mt-1 flex min-w-0 items-center gap-2">
                <p className="min-w-0 flex-1 truncate rounded-lg bg-ink-foreground/10 px-3 py-2 text-sm ring-1 ring-ink-foreground/10">{link}</p>
                <button onClick={copyLink} className="flex h-9 shrink-0 items-center gap-1 rounded-lg border-2 border-ink-foreground/30 px-3 text-sm font-semibold hover:bg-ink-foreground hover:text-ink"><Copy className="h-4 w-4" />Copiar</button>
              </div>
              <div className="mt-3 flex gap-2">
                <a href={link} target="_blank" rel="noreferrer" className="flex h-10 flex-1 items-center justify-center rounded-lg border-2 border-ink-foreground/30 text-sm font-semibold hover:bg-ink-foreground hover:text-ink">Ver como cliente</a>
                <button onClick={shareLink} className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-bold text-primary-foreground shadow-gold"><Share2 className="h-4 w-4" />Compartilhar</button>
              </div>
            </section>

            <section className="rounded-2xl border bg-card p-5">
              <div className="flex items-center justify-between"><h2 className="font-bold">Serviços e preços</h2><Link to="/servicos" className="text-sm font-semibold underline">Gerenciar →</Link></div>
              {services.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Nenhum serviço cadastrado ainda.</p> : (
                <ul className="mt-2 divide-y">
                  {services.map((s) => (
                    <li key={s.id} className="flex items-center gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
                      {s.image ? <img src={s.image} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" /> : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted"><Scissors className="h-4 w-4" /></span>}
                      <span className="flex-1">{s.name} · {s.minutes} min</span>
                      <b>{brl(s.price)}</b>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="h-fit rounded-2xl border bg-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">Nosso trabalho</h2>
              <button onClick={() => fileInput.current?.click()} disabled={uploading} className="flex items-center gap-1 text-sm font-semibold underline disabled:opacity-60">{uploading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}Adicionar foto</button>
              <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => void addPhotos(e.target.files)} />
            </div>
            {photos.length === 0 ? (
              <button onClick={() => fileInput.current?.click()} className="mt-3 flex w-full flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center text-muted-foreground hover:border-foreground/40">
                <ImageIcon className="h-8 w-8" />
                <p className="text-sm">Mostre fotos dos seus cortes pros clientes. Toque pra adicionar.</p>
              </button>
            ) : (
              <div className="mt-3 grid grid-cols-3 gap-3">
                {photos.map((p) => (
                  <div key={p.url} className="group">
                    <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
                      <img src={p.url} alt={p.label || "Trabalho da barbearia"} className="h-full w-full object-cover" loading="lazy" />
                      <button onClick={() => void removePhoto(p.url)} aria-label="Remover foto" className="absolute top-1 right-1 rounded-full bg-ink/80 p-1 text-ink-foreground opacity-0 transition-opacity group-hover:opacity-100"><X className="h-3 w-3" /></button>
                    </div>
                    <input
                      defaultValue={p.label ?? ""}
                      onBlur={(e) => { if (e.target.value !== (p.label ?? "")) void renamePhoto(p.url, e.target.value); }}
                      placeholder="Ex.: Degradê"
                      className="mt-1 w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-center text-xs outline-none placeholder:text-muted-foreground/60 hover:border-border focus:border-gold focus:bg-card"
                    />
                  </div>
                ))}
                <button onClick={() => fileInput.current?.click()} disabled={uploading} className="flex aspect-square items-center justify-center self-start rounded-lg border border-dashed text-muted-foreground hover:border-foreground/40 disabled:opacity-60"><Plus className="h-5 w-5" /></button>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="mt-5">
          <div className="grid gap-4 md:grid-cols-2">
            <BarberCard name={user.name} phone={user.whatsapp} pixKey={user.pix.key} count={countFor(user.name)} isOwner />
            {barbers.map((b) => <BarberCard key={b.id} name={b.name} phone={b.phone} pixKey={b.pixKey} count={countFor(b.name)} />)}
          </div>

          <section className="mt-4 rounded-2xl border bg-card p-5">
            <h2 className="mb-3 font-bold">Atendimentos em {new Date(month + "-02").toLocaleDateString("pt-BR", { month: "long" })}</h2>
            <div className="space-y-2">
              {[{ name: user.name, isOwner: true }, ...barbers.map((b) => ({ name: b.name, isOwner: false }))].map((b) => {
                const n = countFor(b.name);
                return (
                  <div key={b.name} className="flex items-center gap-3 text-sm">
                    <span className="w-20 shrink-0 truncate">{b.name}</span>
                    <div className="h-2.5 flex-1 rounded-full bg-muted"><div className={cn("h-full rounded-full", b.isOwner ? "bg-gold" : "bg-ink")} style={{ width: `${(n / maxCount) * 100}%` }} /></div>
                    <span className="w-6 shrink-0 text-right text-xs text-muted-foreground">{n}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <button onClick={() => setNewBarberOpen(true)} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primary-foreground shadow-gold"><Plus className="h-4 w-4" />Novo barbeiro</button>
        </div>
      )}

      {newBarberOpen && <NovoBarbeiro onClose={() => setNewBarberOpen(false)} />}
    </div>
  );
}

function BarberCard({ name, phone, pixKey, count, isOwner }: { name: string; phone?: string | undefined; pixKey?: string | undefined; count: number; isOwner?: boolean }) {
  return (
    <div className="rounded-2xl border bg-card p-5">
      <div className="flex items-center gap-3">
        <Avatar name={name} dark />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2"><b className="truncate">{name}</b>{isOwner && <span className="shrink-0 rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-bold text-gold">DONO</span>}</div>
          <span className="text-xs text-muted-foreground">{count} atendimento{count !== 1 ? "s" : ""} no mês</span>
        </div>
      </div>
      <div className="mt-3 space-y-1.5 border-t pt-3 text-sm text-muted-foreground">
        {phone && <p className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" />{phone}</p>}
        {pixKey && <p className="flex items-center gap-1.5"><Wallet className="h-3.5 w-3.5" />Chave Pix •••• {pixKey.slice(-4)}</p>}
        {!phone && !pixKey && <p>Sem contato cadastrado.</p>}
      </div>
    </div>
  );
}

function NovoBarbeiro({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pixKey, setPixKey] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { toast.error("Informe o nome do barbeiro."); return; }
    setBusy(true);
    try {
      const entry: Barber = { id: uid(), name: name.trim(), ...(phone.trim() ? { phone: phone.trim() } : {}), ...(pixKey.trim() ? { pixKey: pixKey.trim() } : {}) };
      await setState((s) => ({ ...s, barbers: [...s.barbers, entry] }));
      toast.success("Barbeiro adicionado!"); onClose();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  };
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold"><UserPlus className="h-5 w-5" /></span>
          <h2 className="text-xl font-bold">Novo barbeiro</h2>
        </div>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label="Nome" autoFocus autoComplete="off" placeholder="Nome do barbeiro" value={name} onChange={(e) => setName(e.target.value)} />
          <Field label="WhatsApp (opcional)" autoComplete="off" placeholder="(00) 00000-0000" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Field label="Chave Pix (opcional)" autoComplete="off" placeholder="Para repasse de comissão" value={pixKey} onChange={(e) => setPixKey(e.target.value)} />
          <div className="flex gap-2">
            <OutlineButton type="button" onClick={onClose} className="flex-1 justify-center">Cancelar</OutlineButton>
            <GoldButton type="submit" disabled={busy} arrow={false} className="flex-1 justify-center">{busy ? "Salvando…" : "Adicionar"}</GoldButton>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
