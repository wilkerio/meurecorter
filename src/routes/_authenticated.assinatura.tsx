import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Check, Copy, CreditCard, QrCode, ShieldCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Field, GoldButton } from "@/components/recorte/ui";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/assinatura")({
  head: () => ({ meta: [{ title: "Assinatura — Recorte" }, { name: "description", content: "Planos e pagamento da sua assinatura do Recorte." }, { property: "og:title", content: "Assinatura — Recorte" }, { property: "og:description", content: "Planos do Recorte." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Assinatura,
});

type Plan = "essencial" | "total";
type Cycle = "mensal" | "semestral" | "anual";
type Billing = "PIX" | "CREDIT_CARD";

const PRICE: Record<Plan, number> = { essencial: 19.9, total: 79.9 };
const CYCLE_MONTHS: Record<Cycle, number> = { mensal: 1, semestral: 6, anual: 12 };
const CYCLE_LABEL: Record<Cycle, string> = { mensal: "mensal", semestral: "a cada 6 meses", anual: "a cada 12 meses" };
const brl = (n: number) => `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

type SubRow = { owner_id: string; plan: Plan; cycle: Cycle; status: string; current_period_end: string | null; pix_payload: string | null; pix_qr: string | null };

function Assinatura() {
  const [plan, setPlan] = useState<Plan>("total");
  const [cycle, setCycle] = useState<Cycle>("mensal");
  const [billingType, setBillingType] = useState<Billing>("PIX");
  const [cpfCnpj, setCpfCnpj] = useState("");
  const [busy, setBusy] = useState(false);
  const [sub, setSub] = useState<SubRow | null>(null);
  const [pix, setPix] = useState<{ payload?: string | undefined; encodedImage?: string | undefined } | null>(null);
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
  useEffect(() => {
    loadSub();
    pollRef.current = setInterval(loadSub, 5000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  const total = Number((PRICE[plan] * CYCLE_MONTHS[cycle]).toFixed(2));

  const assinar = async () => {
    const cleanCpf = cpfCnpj.replace(/\D/g, "");
    if (cleanCpf.length !== 11 && cleanCpf.length !== 14) { toast.error("Informe um CPF ou CNPJ válido."); return; }
    setBusy(true);
    setPix(null); setInvoiceUrl(null);
    try {
      const { data, error } = await supabase.functions.invoke("asaas-checkout", { body: { plan, cycle, billingType, cpfCnpj: cleanCpf } });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (billingType === "CREDIT_CARD" && data?.invoiceUrl) {
        window.open(data.invoiceUrl, "_blank", "noopener,noreferrer");
        setInvoiceUrl(data.invoiceUrl);
      }
      if (billingType === "PIX" && data?.pix) setPix(data.pix);
      toast.success("Cobrança gerada! Finalize o pagamento pra ativar.");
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

  return (
    <div className="mx-auto max-w-3xl p-5 md:p-8">
      <header><h1 className="text-2xl font-bold">Assinatura</h1><p className="text-sm text-muted-foreground">Escolha o plano e a forma de pagamento.</p></header>

      {sub?.status === "active" && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-success/10 p-4 text-sm ring-1 ring-success/25">
          <ShieldCheck className="h-5 w-5 shrink-0 text-success" />
          <p>Assinatura <b className="text-success">ativa</b> · plano {sub.plan === "essencial" ? "Essencial" : "Total"} · {CYCLE_LABEL[sub.cycle]}{sub.current_period_end && ` · próxima cobrança ${sub.current_period_end.split("-").reverse().join("/")}`}</p>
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

      <section className="mt-5 grid gap-4 md:grid-cols-2">
        {(["essencial", "total"] as const).map((p) => (
          <button key={p} onClick={() => setPlan(p)} className={cn("rounded-2xl border-2 p-5 text-left transition-colors", plan === p ? "border-gold bg-accent" : "border-border hover:border-foreground/30")}>
            <div className="flex items-center justify-between">
              <b className="text-lg">{p === "essencial" ? "Essencial" : "Total"}</b>
              {plan === p && <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold text-ink"><Check className="h-3 w-3" strokeWidth={3} /></span>}
            </div>
            <p className="mt-1 text-2xl font-bold">{brl(PRICE[p])}<span className="text-sm font-normal text-muted-foreground">/mês</span></p>
            <p className="mt-2 text-sm text-muted-foreground">{p === "essencial" ? "Agenda, clientes e perfil público." : "Tudo do Essencial + Clube, financeiro completo e Pedidos."}</p>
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
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setBillingType("PIX")} className={cn("flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold", billingType === "PIX" ? "bg-ink text-ink-foreground" : "bg-muted")}><QrCode className="h-4 w-4" />Pix</button>
          <button onClick={() => setBillingType("CREDIT_CARD")} className={cn("flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold", billingType === "CREDIT_CARD" ? "bg-ink text-ink-foreground" : "bg-muted")}><CreditCard className="h-4 w-4" />Cartão</button>
        </div>

        <div className="mt-5">
          <Field label="CPF ou CNPJ" autoComplete="off" placeholder="000.000.000-00" value={cpfCnpj} onChange={(e) => setCpfCnpj(e.target.value)} />
          <p className="mt-1 text-xs text-muted-foreground">Exigido pelo Asaas pra emitir a cobrança.</p>
        </div>

        <GoldButton onClick={assinar} disabled={busy} arrow={false} className="mt-5 w-full">{busy ? "Gerando cobrança…" : `Assinar por ${brl(total)}`}</GoldButton>

        {billingType === "CREDIT_CARD" && invoiceUrl && (
          <a href={invoiceUrl} target="_blank" rel="noreferrer" className="mt-3 block text-center text-sm font-semibold underline">Abrir checkout do cartão novamente →</a>
        )}

        {pix && (
          <div className="mt-5 flex flex-col items-center rounded-xl bg-muted p-4 text-center">
            {pix.encodedImage && <img src={`data:image/png;base64,${pix.encodedImage}`} alt="QR Code Pix" className="h-44 w-44 rounded-lg bg-white p-2" />}
            <button onClick={copyPix} className="mt-3 flex h-10 items-center gap-2 rounded-lg border-2 border-foreground px-4 text-sm font-semibold"><Copy className="h-4 w-4" />Copiar código Pix</button>
            <p className="mt-2 text-xs text-muted-foreground">Confirmamos automaticamente assim que o pagamento cair.</p>
          </div>
        )}
      </section>
    </div>
  );
}
