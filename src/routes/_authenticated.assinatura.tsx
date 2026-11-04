import { pageIdentity } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Check, Copy, CreditCard, FileText, QrCode, ShieldCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Field, GoldButton } from "@/components/recorte/ui";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/assinatura")({
  staticData: { sitemap: false },
  head: () => ({
    links: pageIdentity("/assinatura").links, meta: [...pageIdentity("/assinatura").meta,{ title: "Assinatura — Recorte" }, { name: "description", content: "Planos e pagamento da sua assinatura do Recorte." }, { property: "og:title", content: "Assinatura — Recorte" }, { property: "og:description", content: "Planos do Recorte." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Assinatura,
});

type Plan = "essencial" | "profissional" | "total";
type Cycle = "mensal" | "semestral" | "anual";
type Billing = "PIX" | "CREDIT_CARD" | "BOLETO";

const PRICE: Record<Plan, number> = { essencial: 14.9, profissional: 49.9, total: 75.9 };
const PLAN_NAME: Record<Plan, string> = { essencial: "Essencial", profissional: "Profissional", total: "Total" };
const PLAN_DESC: Record<Plan, string> = {
  essencial: "Agenda completa, clientes e serviços ilimitados e perfil público com agendamento.",
  profissional: "Tudo do Essencial + financeiro com metas, contas a receber e Pedidos do link público.",
  total: "Tudo do Profissional + Clube de assinatura ilimitado e portfólio de fotos.",
};
const CYCLE_MONTHS: Record<Cycle, number> = { mensal: 1, semestral: 6, anual: 12 };
const CYCLE_LABEL: Record<Cycle, string> = { mensal: "mensal", semestral: "a cada 6 meses", anual: "a cada 12 meses" };
const BILLING_OPTIONS: { value: Billing; label: string; icon: typeof CreditCard }[] = [
  { value: "PIX", label: "Pix", icon: QrCode },
  { value: "CREDIT_CARD", label: "Cartão", icon: CreditCard },
  { value: "BOLETO", label: "Boleto", icon: FileText },
];
const onlyDigits = (v: string) => v.replace(/\D/g, "");
const fmtCard = (v: string) => onlyDigits(v).slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");
const fmtExp = (v: string) => { const d = onlyDigits(v).slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };
const fmtCep = (v: string) => { const d = onlyDigits(v).slice(0, 8); return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d; };
const brl = (n: number) => `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

type SubRow = { owner_id: string; plan: Plan; cycle: Cycle; status: string; current_period_end: string | null; pix_payload: string | null; pix_qr: string | null };

function Assinatura() {
  const [plan, setPlan] = useState<Plan>("total");
  const [cycle, setCycle] = useState<Cycle>("mensal");
  const [billingType, setBillingType] = useState<Billing>("PIX");
  const [card, setCard] = useState({ number: "", holderName: "", exp: "", ccv: "", cep: "", addressNumber: "", phone: "" });
  const [pix, setPix] = useState<{ payload?: string | undefined; encodedImage?: string | undefined } | null>(null);
  const [cardNote, setCardNote] = useState<string | null>(null);
  const [cpfCnpj, setCpfCnpj] = useState("");
  const [busy, setBusy] = useState(false);
  const [sub, setSub] = useState<SubRow | null>(null);
  const [invoiceUrl, setInvoiceUrl] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadSub = () => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      supabase.from("subscriptions").select("*").eq("owner_id", user.id).maybeSingle().then(({ data }) => {
        const row = data as SubRow | null;
        setSub(row);
        if (row?.status === "pending" && row.pix_qr) setPix({ payload: row.pix_payload ?? undefined, encodedImage: row.pix_qr ?? undefined });
        if (row?.status !== "pending" && pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
      });
    });
  };
  // Busca o QR Pix da cobrança pendente, tentando algumas vezes até o Asaas deixar pronto.
  const [pixLoading, setPixLoading] = useState(false);
  const pixTries = useRef(0);
  const fetchPix = async () => {
    setPixLoading(true);
    for (pixTries.current = 0; pixTries.current < 10; pixTries.current++) {
      const { data } = await supabase.functions.invoke("asaas-checkout", { body: { refreshPix: true } });
      if (data?.pix?.encodedImage) { setPix({ payload: data.pix.payload ?? undefined, encodedImage: data.pix.encodedImage }); break; }
      if (data && data.pix === null && pixTries.current >= 3) break;
      await new Promise((r) => setTimeout(r, 1500));
    }
    setPixLoading(false);
  };

  useEffect(() => {
    loadSub();
    pollRef.current = setInterval(loadSub, 5000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  const autoPix = useRef(false);
  useEffect(() => {
    if (sub?.status === "pending" && !pix && !sub.pix_qr && !autoPix.current) { autoPix.current = true; void fetchPix(); }
  }, [sub]); // eslint-disable-line react-hooks/exhaustive-deps

  const total = Number((PRICE[plan] * CYCLE_MONTHS[cycle]).toFixed(2));

  const assinar = async () => {
    const cleanCpf = cpfCnpj.replace(/\D/g, "");
    if (cleanCpf.length !== 11 && cleanCpf.length !== 14) { toast.error("Informe um CPF ou CNPJ válido."); return; }
    let cardBody: Record<string, unknown> = {};
    if (billingType === "CREDIT_CARD") {
      const [mm, yy] = card.exp.split("/");
      if (onlyDigits(card.number).length < 13 || !card.holderName.trim() || !mm || mm.length !== 2 || Number(mm) < 1 || Number(mm) > 12 || !yy || yy.length !== 2 || onlyDigits(card.ccv).length < 3) { toast.error("Confira os dados do cartão."); return; }
      if (onlyDigits(card.cep).length !== 8 || !card.addressNumber.trim() || onlyDigits(card.phone).length < 10) { toast.error("Informe CEP, número e telefone do titular."); return; }
      cardBody = {
        card: { holderName: card.holderName.trim(), number: onlyDigits(card.number), expiryMonth: mm, expiryYear: `20${yy}`, ccv: onlyDigits(card.ccv) },
        holder: { postalCode: onlyDigits(card.cep), addressNumber: card.addressNumber.trim(), phone: onlyDigits(card.phone) },
      };
    }
    setBusy(true);
    setInvoiceUrl(null); setPix(null); setCardNote(null);
    try {
      const { data, error } = await supabase.functions.invoke("asaas-checkout", { body: { plan, cycle, billingType, cpfCnpj: cleanCpf, ...cardBody } });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data?.pix) setPix(data.pix);
      if (data?.pixPending) void fetchPix();
      if (data?.invoiceUrl) {
        window.open(data.invoiceUrl, "_blank", "noopener,noreferrer");
        setInvoiceUrl(data.invoiceUrl);
      }
      if (data?.card) {
        setCard({ number: "", holderName: "", exp: "", ccv: "", cep: "", addressNumber: "", phone: "" });
        setCardNote(`Cartão cadastrado! Primeira cobrança em ${String(data.firstChargeDate).split("-").reverse().join("/")}, depois dos 7 dias de teste.`);
      }
      toast.success(data?.card ? "Cartão cadastrado!" : "Cobrança gerada! Finalize o pagamento pra ativar.");
      loadSub();
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = setInterval(loadSub, 5000);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível gerar a cobrança."); }
    finally { setBusy(false); }
  };

  const copyPix = async () => {
    if (!pix?.payload) return;
    try { await navigator.clipboard.writeText(pix.payload); toast.success("Código Pix copiado!"); }
    catch { toast.error("Não foi possível copiar."); }
  };
  const setC = (k: keyof typeof card) => (e: ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    const f = k === "number" ? fmtCard(v) : k === "exp" ? fmtExp(v) : k === "cep" ? fmtCep(v) : k === "ccv" ? onlyDigits(v).slice(0, 4) : v;
    setCard((c) => ({ ...c, [k]: f }));
  };

  return (
    <div className="mx-auto max-w-3xl p-5 md:p-8">
      <header><h1 className="text-2xl font-bold">Assinatura</h1><p className="text-sm text-muted-foreground">Escolha o plano e a forma de pagamento.</p></header>

      {sub?.status === "active" && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-success/10 p-4 text-sm ring-1 ring-success/25">
          <ShieldCheck className="h-5 w-5 shrink-0 text-success" />
          <p>Assinatura <b className="text-success">ativa</b> · plano {PLAN_NAME[sub.plan]} · {CYCLE_LABEL[sub.cycle]}{sub.current_period_end && ` · próxima cobrança ${sub.current_period_end.split("-").reverse().join("/")}`}</p>
        </div>
      )}
      {sub?.status === "pending" && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-warning/10 p-4 text-sm ring-1 ring-warning/30">
          <Loader2 className="h-5 w-5 shrink-0 animate-spin" />
          <p>Cobrança gerada, aguardando confirmação do pagamento.</p>
        </div>
      )}
      {sub?.status === "overdue" && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-destructive/10 p-4 text-sm ring-1 ring-destructive/25">
          <p>Sua última cobrança está <b className="text-destructive">em atraso</b>. Gere uma nova abaixo.</p>
        </div>
      )}

      <section className="mt-5 grid gap-4 md:grid-cols-3">
        {(["essencial", "profissional", "total"] as const).map((p) => (
          <button key={p} onClick={() => setPlan(p)} className={cn("rounded-2xl border-2 p-5 text-left transition-colors", plan === p ? "border-gold bg-accent" : "border-border hover:border-foreground/30")}>
            <div className="flex items-center justify-between">
              <b className="text-lg">{PLAN_NAME[p]}</b>
              {plan === p && <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold text-ink"><Check className="h-3 w-3" strokeWidth={3} /></span>}
            </div>
            <p className="mt-1 text-2xl font-bold">{brl(PRICE[p])}<span className="text-sm font-normal text-muted-foreground">/mês</span></p>
            <p className="mt-2 text-sm text-muted-foreground">{PLAN_DESC[p]}</p>
          </button>
        ))}
      </section>

      <section className="mt-5 rounded-2xl border bg-card p-5">
        <p className="mb-2 text-sm font-medium">Ciclo de cobrança</p>
        <div className="grid grid-cols-3 gap-2">
          {(["mensal", "semestral", "anual"] as const).map((c) => (
            <button key={c} onClick={() => setCycle(c)} className={cn("rounded-lg py-2.5 text-sm font-semibold capitalize", cycle === c ? "bg-ink text-ink-foreground" : "bg-muted")}>{c}</button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Cobrança de {brl(total)} {CYCLE_LABEL[cycle]} (mesmo valor mensal, só muda a frequência).</p>

        <p className="mt-5 mb-2 text-sm font-medium">Forma de pagamento</p>
        <div className="grid grid-cols-3 gap-2">
          {BILLING_OPTIONS.map(({ value, label, icon: Icon }) => (
            <button key={value} onClick={() => setBillingType(value)} className={cn("flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold", billingType === value ? "bg-ink text-ink-foreground" : "bg-muted")}><Icon className="h-4 w-4" />{label}</button>
          ))}
        </div>

        {billingType === "CREDIT_CARD" && (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Número do cartão" inputMode="numeric" autoComplete="cc-number" placeholder="0000 0000 0000 0000" value={card.number} onChange={setC("number")} /></div>
            <div className="sm:col-span-2"><Field label="Nome impresso no cartão" autoComplete="cc-name" value={card.holderName} onChange={setC("holderName")} /></div>
            <Field label="Validade" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/AA" value={card.exp} onChange={setC("exp")} />
            <Field label="CVV" inputMode="numeric" autoComplete="cc-csc" placeholder="123" value={card.ccv} onChange={setC("ccv")} />
            <Field label="CEP" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" value={card.cep} onChange={setC("cep")} />
            <Field label="Nº do endereço" autoComplete="off" value={card.addressNumber} onChange={setC("addressNumber")} />
            <div className="sm:col-span-2"><Field label="Telefone do titular" inputMode="tel" autoComplete="tel" placeholder="(11) 99999-9999" value={card.phone} onChange={setC("phone")} /></div>
            <p className="text-xs text-muted-foreground sm:col-span-2">Os dados do cartão vão direto ao Asaas e não ficam salvos no Recorte. A primeira cobrança só acontece após os 7 dias de teste.</p>
          </div>
        )}

        <div className="mt-5">
          <Field label="CPF ou CNPJ" autoComplete="off" placeholder="000.000.000-00" value={cpfCnpj} onChange={(e) => setCpfCnpj(e.target.value)} />
          <p className="mt-1 text-xs text-muted-foreground">Exigido pelo Asaas pra emitir a cobrança.</p>
        </div>

        <GoldButton onClick={assinar} disabled={busy} arrow={false} className="mt-5 w-full">{busy ? "Gerando cobrança…" : billingType === "PIX" ? `Gerar Pix de ${brl(total)}` : billingType === "BOLETO" ? `Gerar boleto de ${brl(total)}` : `Testar 7 dias e assinar por ${brl(total)}`}</GoldButton>

        {cardNote && <p className="mt-4 rounded-xl bg-success/10 p-3 text-center text-sm ring-1 ring-success/25">{cardNote}</p>}

        {pixLoading && !pix && (
          <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-muted p-4 text-sm"><Loader2 className="h-4 w-4 animate-spin" />Gerando seu QR Code Pix…</div>
        )}

        {pix && (
          <div className="mt-5 flex flex-col items-center rounded-xl bg-muted p-4 text-center">
            {pix.encodedImage && <img src={`data:image/png;base64,${pix.encodedImage}`} alt="QR Code Pix" className="h-44 w-44 rounded-lg bg-white p-2" />}
            <button onClick={copyPix} className="mt-3 flex h-10 items-center gap-2 rounded-lg border-2 border-foreground px-4 text-sm font-semibold"><Copy className="h-4 w-4" />Copiar código Pix</button>
            <p className="mt-2 text-xs text-muted-foreground">Confirmamos automaticamente assim que o pagamento cair.</p>
          </div>
        )}

        {invoiceUrl && (
          <a href={invoiceUrl} target="_blank" rel="noreferrer" className="mt-3 block text-center text-sm font-semibold underline">Abrir o boleto novamente →</a>
        )}
      </section>
    </div>
  );
}
