import { pageIdentity } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MapPin, Clock, Scissors, Check, X, ChevronLeft, Paperclip, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Field, GoldButton, Logo, OutlineButton } from "@/components/recorte/ui";
import { supabase } from "@/integrations/supabase/client";
import { brl, todayISO, uid } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/b/$slug")({
  staticData: { sitemap: false },
  head: ({ params }) => ({
    links: pageIdentity(`/b/${encodeURIComponent(params.slug)}`).links, meta: [{ property: "og:title", content: "Agendar — Recorte" }, { property: "og:description", content: "Agende seu horário direto com a barbearia." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, ...pageIdentity(`/b/${encodeURIComponent(params.slug)}`).meta,{ title: "Agendar — Recorte" }, { name: "description", content: "Agende seu horário direto com a barbearia." }] }),
  component: PublicProfile,
});

type Profile = Tables<"public_profiles">;
type Service = { id: string; name: string; minutes: number; price: number; image?: string };

function PublicProfile() {
  const { slug } = Route.useParams();
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  const [bookingOpen, setBookingOpen] = useState(false);

  useEffect(() => {
    supabase.from("public_profiles").select("*").eq("slug", slug).maybeSingle().then(({ data }) => setProfile(data ?? null));
  }, [slug]);

  if (profile === undefined) return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Carregando…</div>;
  if (!profile) return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-2 p-8 text-center">
      <h1 className="text-xl font-bold">Página não encontrada</h1>
      <p className="text-muted-foreground">Confira o link com a barbearia.</p>
    </div>
  );

  const services = (profile.services as unknown as Service[]) ?? [];
  const barbers = (profile.barbers as unknown as string[]) ?? [];
  const photos = ((profile.photos as unknown as (string | { url: string; label?: string })[]) ?? []).map((p) => (typeof p === "string" ? { url: p } : p));
  const days = (profile.days as unknown as string[]) ?? [];

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl p-5 md:p-8">
        <Logo className="text-foreground [&_span]:text-xl" />
        <div className="mt-6 overflow-hidden rounded-2xl bg-ink text-ink-foreground">
          <div className="relative overflow-hidden p-5">
            <div className="gold-line absolute top-6 right-0 h-px w-2/3 -rotate-12 opacity-70" />
            <h1 className="text-2xl font-bold">{profile.name || "Barbearia"}</h1>
            {profile.address && <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted"><MapPin className="h-4 w-4" />{profile.address}</p>}
            {days.length > 0 && <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted"><Clock className="h-4 w-4" />{days.join(", ")} · {profile.open}–{profile.close}</p>}
            <GoldButton onClick={() => setBookingOpen(true)} className="mt-4">Agendar horário</GoldButton>
          </div>
        </div>

        <section className="mt-5 rounded-2xl border bg-card p-5">
          <h2 className="mb-1 font-bold">Serviços</h2>
          {services.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Nenhum serviço cadastrado ainda.</p> : (
            <ul className="mt-2 divide-y">
              {services.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-3 first:pt-2">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted"><Scissors className="h-4 w-4 text-foreground" /></span>
                  <span className="flex-1"><b className="block leading-tight">{s.name}</b><span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="h-3 w-3" />{s.minutes} min</span></span>
                  <b className="text-base">{brl(s.price)}</b>
                </li>
              ))}
            </ul>
          )}
        </section>

        {photos.length > 0 && (
          <section className="mt-5 rounded-2xl border bg-card p-5">
            <h2 className="mb-3 font-bold">Nosso trabalho</h2>
            <div className="grid grid-cols-3 gap-3">
              {photos.map((p) => (
                <div key={p.url}>
                  <img src={p.url} alt={p.label || "Trabalho da barbearia"} className="aspect-square w-full rounded-lg object-cover ring-1 ring-border transition-transform hover:scale-[1.03]" loading="lazy" />
                  {p.label && <p className="mt-1 truncate text-center text-xs text-muted-foreground">{p.label}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {barbers.length > 0 && (
          <section className="mt-5 rounded-2xl border bg-card p-5">
            <h2 className="mb-3 font-bold">Barbeiros</h2>
            <div className="flex flex-wrap gap-3">{barbers.map((b) => <span key={b} className="flex items-center gap-2 rounded-full bg-muted py-1.5 pr-4 pl-1.5 text-sm font-semibold"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs text-ink-foreground">{b[0]}</span>{b}</span>)}</div>
          </section>
        )}

        <button onClick={() => setBookingOpen(true)} className="mt-6 flex h-12 w-full items-center justify-center rounded-xl bg-primary font-bold text-primary-foreground shadow-gold">Agendar horário</button>
        <Link to="/portal/$slug" params={{ slug }} className="mt-4 block text-center text-sm font-semibold underline">Já é assinante do Clube? Acessar portal →</Link>
        <p className="mt-6 text-center text-xs text-muted-foreground">Feito com Recorte</p>
      </div>

      {bookingOpen && <BookingFlow profile={profile} services={services} barbers={barbers} onClose={() => setBookingOpen(false)} />}
    </div>
  );
}

type Step = "detalhes" | "contato" | "pix" | "confirmado";

function BookingFlow({ profile, services, barbers, onClose }: { profile: Profile; services: Service[]; barbers: string[]; onClose: () => void }) {
  const [step, setStep] = useState<Step>("detalhes");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [barber, setBarber] = useState(barbers[0] ?? "");
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState("10:00");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const service = services.find((s) => s.id === serviceId);

  const next = () => {
    if (!name.trim() || !phone.trim()) { toast.error("Informe seu nome e WhatsApp."); return; }
    setStep("pix");
  };

  const attachReceipt = async (file: File | null | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${uid()}.${ext}`;
      const { error } = await supabase.storage.from("comprovantes").upload(path, file, { contentType: file.type });
      if (error) throw error;
      setReceiptUrl(supabase.storage.from("comprovantes").getPublicUrl(path).data.publicUrl);
      toast.success("Comprovante anexado!");
    } catch { toast.error("Não foi possível enviar o comprovante."); }
    finally { setUploading(false); }
  };

  const confirmPaid = async () => {
    setBusy(true);
    try {
      const { data, error } = await supabase.from("booking_requests").insert({
        owner_id: profile.owner_id, client_name: name.trim(), client_phone: phone.trim(),
        service_id: serviceId || null, service_name: service?.name ?? "Serviço", barber: barber || null,
        date, start: time, amount: service?.price ?? 0, status: "pix_pendente", receipt_url: receiptUrl,
      }).select("id").single();
      if (error || !data) throw error ?? new Error("Falha ao enviar pedido");
      setCode(data.id.slice(0, 8).toUpperCase());
      setStep("confirmado");
    } catch { toast.error("Não foi possível enviar seu pedido. Tente novamente."); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink/60 md:items-center md:p-6" onClick={onClose}>
      <div className="flex w-full flex-col overflow-auto bg-card p-6 md:max-w-md md:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <h2 className="text-2xl font-bold">{step === "pix" ? "Pagar com Pix" : step === "confirmado" ? "Pedido enviado" : "Agendar horário"}</h2>
          <button onClick={onClose} className="rounded-full border p-2" aria-label="Fechar"><X className="h-4 w-4" /></button>
        </div>

        {step === "detalhes" && (
          <div className="mt-5 space-y-4">
            <div>
              <p className="mb-2 text-sm font-medium">Serviço</p>
              <div className="space-y-2">
                {services.map((s) => (
                  <button key={s.id} type="button" onClick={() => setServiceId(s.id)} className={cn("flex w-full items-center justify-between rounded-lg border-2 p-2.5 text-left text-sm", serviceId === s.id ? "border-foreground" : "border-transparent bg-muted")}>
                    <span><b>{s.name}</b> · {s.minutes} min</span><b>{brl(s.price)}</b>
                  </button>
                ))}
              </div>
            </div>
            {barbers.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-medium">Barbeiro</p>
                <div className="flex flex-wrap gap-2">{barbers.map((b) => <button key={b} type="button" onClick={() => setBarber(b)} className={cn("rounded-full px-3 py-1.5 text-sm", barber === b ? "bg-ink text-ink-foreground" : "bg-muted")}>{b}</button>)}</div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Data" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              <Field label="Horário" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
            <GoldButton onClick={() => setStep("contato")} className="w-full">Continuar</GoldButton>
          </div>
        )}

        {step === "contato" && (
          <div className="mt-5 space-y-4">
            <Field label="Seu nome" autoFocus required autoComplete="off" placeholder="Como você se chama?" value={name} onChange={(e) => setName(e.target.value)} />
            <Field label="WhatsApp" required autoComplete="off" placeholder="(00) 00000-0000" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <div className="flex gap-2">
              <OutlineButton type="button" onClick={() => setStep("detalhes")} className="flex-1 justify-center"><ChevronLeft className="h-4 w-4" />Voltar</OutlineButton>
              <GoldButton onClick={next} className="flex-1 justify-center">Continuar</GoldButton>
            </div>
          </div>
        )}

        {step === "pix" && (
          <div className="mt-5 space-y-4">
            <p className="text-sm text-muted-foreground">Pague <b className="text-foreground">{brl(service?.price ?? 0)}</b> via Pix pra garantir seu horário.</p>
            <div className="rounded-xl bg-muted p-4 text-sm">
              <p className="text-xs font-semibold text-muted-foreground">CHAVE PIX ({profile.pix_type || "chave"})</p>
              <p className="mt-1 font-bold">{profile.pix_key || "Combine o pagamento direto com a barbearia"}</p>
            </div>
            <div>
              <p className="mb-1.5 text-sm font-medium">Comprovante (opcional)</p>
              {receiptUrl ? (
                <div className="flex min-w-0 items-center gap-2 rounded-lg border-2 border-success/50 bg-success/10 p-2.5 text-sm">
                  <Check className="h-4 w-4 shrink-0 text-success" /><span className="min-w-0 flex-1 truncate">Comprovante anexado</span>
                  <button type="button" onClick={() => setReceiptUrl(null)} className="shrink-0 text-xs underline">Trocar</button>
                </div>
              ) : (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed p-3 text-sm text-muted-foreground hover:border-foreground/40">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
                  {uploading ? "Enviando…" : "Anexar print do Pix"}
                  <input type="file" accept="image/*" hidden disabled={uploading} onChange={(e) => void attachReceipt(e.target.files?.[0])} />
                </label>
              )}
              <p className="mt-1 text-xs text-muted-foreground">Anexar o print ajuda a barbearia a confirmar mais rápido.</p>
            </div>
            <p className="text-xs text-muted-foreground">Depois de pagar, toque no botão abaixo. A barbearia confirma seu horário assim que receber.</p>
            <GoldButton onClick={confirmPaid} disabled={busy || uploading} className="w-full">{busy ? "Enviando…" : "Já paguei"}</GoldButton>
          </div>
        )}

        {step === "confirmado" && (
          <div className="mt-5 flex flex-col items-center text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-success/15"><Check className="h-7 w-7 text-success" /></span>
            <p className="mt-3 font-bold">Pedido enviado!</p>
            <p className="mt-1 text-sm text-muted-foreground">A barbearia vai confirmar seu horário em breve. Guarde o código abaixo.</p>
            <img src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=RECORTE-${code}`} alt="QR do pedido" className="mt-4 h-40 w-40 rounded-lg border" />
            <p className="mt-2 font-display text-lg font-bold tracking-widest">{code}</p>
            <button onClick={onClose} className="mt-5 h-11 w-full rounded-xl border-2 border-foreground text-sm font-semibold">Fechar</button>
          </div>
        )}
      </div>
    </div>
  );
}
