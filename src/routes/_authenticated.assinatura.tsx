import { pageIdentity } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ChangeEvent } from "react";
import { Check, CreditCard, ShieldCheck, Loader2, Info } from "lucide-react";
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

const PRICE: Record<Plan, number> = { essencial: 14.9, profissional: 49.9, total: 75.9 };
const PLAN_NAME: Record<Plan, string> = { essencial: "Essencial", profissional: "Profissional", total: "Total" };
const PLAN_DESC: Record<Plan, string> = {
  essencial: "Agenda completa, clientes e serviços ilimitados e perfil público com agendamento.",
  profissional: "Tudo do Essencial + financeiro com metas, contas a receber e Pedidos do link público.",
  total: "Tudo do Profissional + Clube de assinatura ilimitado e portfólio de fotos.",
};
const CYCLE_MONTHS: Record<Cycle, number> = { mensal: 1, semestral: 6, anual: 12 };
const CYCLE_LABEL: Record<Cycle, string> = { mensal: "mensal", semestral: "a cada 6 meses", anual: "a cada 12 meses" };
const onlyDigits = (v: string) => v.replace(/\D/g, "");
const fmtCard = (v: string) => onlyDigits(v).slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");
const fmtExp = (v: string) => { const d = onlyDigits(v).slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };
const fmtCep = (v: string) => { const d = onlyDigits(v).slice(0, 8); return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d; };
const brl = (n: number) => `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;
const fmtDate = (d: string) => d.split("-").reverse().join("/");

type SubRow = { owner_id: string; plan: Plan; cycle: Cycle; status: string; current_period_end: string | null; card_brand?: string | null; card_last4?: string | null; card_exp?: string | null };
const EMPTY_CARD = { number: "", holderName: "", exp: "", ccv: "", cep: "", addressNumber: "", phone: "" };

function Assinatura() {
  const [plan, setPlan] = useState<Plan>("total");
  const [cycle, setCycle] = useState<Cycle>("mensal");
  const [card, setCard] = useState(EMPTY_CARD);
  const [cpfCnpj, setCpfCnpj] = useState("");
  const [busy, setBusy] = useState(false);
  const [sub, setSub] = useState<SubRow | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [editingCard, setEditingCard] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const loadSub = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("subscriptions").select("*").eq("owner_id", user.id).maybeSingle();
    setSub(data as SubRow | null);
    setLoaded(true);
    window.dispatchEvent(new Event("recorte:sub-changed"));
  };
  useEffect(() => {
    void loadSub();
    const onFocus = () => void loadSub();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  // Quem já tem assinatura começa com o plano/ciclo atuais selecionados.
  const hasSub = !!sub && sub.status !== "canceled";
  useEffect(() => {
    if (sub && sub.status !== "canceled") { setPlan(sub.plan); setCycle(sub.cycle); }
  }, [sub?.plan, sub?.cycle, sub?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const total = Number((PRICE[plan] * CYCLE_MONTHS[cycle]).toFixed(2));
  const samePlan = hasSub && sub!.plan === plan && sub!.cycle === cycle;
  const showCardForm = !hasSub || editingCard;

  const setC = (k: keyof typeof card) => (e: ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    const f = k === "number" ? fmtCard(v) : k === "exp" ? fmtExp(v) : k === "cep" ? fmtCep(v) : k === "ccv" ? onlyDigits(v).slice(0, 4) : v;
    setCard((c) => ({ ...c, [k]: f }));
  };

  // Valida o formulário do cartão e devolve o corpo da requisição (ou null após exibir o erro).
  const readCardBody = (): Record<string, unknown> | null => {
    const cleanCpf = onlyDigits(cpfCnpj);
    if (cleanCpf.length !== 11 && cleanCpf.length !== 14) { toast.error("Informe um CPF ou CNPJ válido."); return null; }
    const [mm, yy] = card.exp.split("/");
    if (onlyDigits(card.number).length < 13 || !card.holderName.trim() || !mm || mm.length !== 2 || Number(mm) < 1 || Number(mm) > 12 || !yy || yy.length !== 2 || onlyDigits(card.ccv).length < 3) { toast.error("Confira os dados do cartão."); return null; }
    if (onlyDigits(card.cep).length !== 8 || !card.addressNumber.trim() || onlyDigits(card.phone).length < 10) { toast.error("Informe CEP, número e telefone do titular."); return null; }
    return {
      cpfCnpj: cleanCpf,
      card: { holderName: card.holderName.trim(), number: onlyDigits(card.number), expiryMonth: mm, expiryYear: `20${yy}`, ccv: onlyDigits(card.ccv) },
      holder: { postalCode: onlyDigits(card.cep), addressNumber: card.addressNumber.trim(), phone: onlyDigits(card.phone) },
    };
  };

  const call = async (body: Record<string, unknown>, fallback: string) => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("asaas-checkout", { body });
      if (error) {
        const ctx = (error as { context?: Response }).context;
        const detail = ctx && typeof ctx.json === "function" ? await ctx.json().catch(() => null) : null;
        throw new Error(detail?.error || fallback);
      }
      if (data?.error) throw new Error(data.error);
      return data as Record<string, unknown>;
    } catch (e) { toast.error(e instanceof Error ? e.message : fallback); return null; }
    finally { setBusy(false); }
  };

  const assinar = async () => {
    const cardBody = readCardBody();
    if (!cardBody) return;
    const data = await call({ action: "subscribe", plan, cycle, ...cardBody }, "Não foi possível criar a assinatura.");
    if (!data) return;
    setCard(EMPTY_CARD);
    toast.success(data["trial"] ? "Cartão cadastrado! Seu teste de 7 dias começou." : "Assinatura criada!");
    await loadSub();
  };

  const trocarPlano = async () => {
    const data = await call({ action: "change_plan", plan, cycle }, "Não foi possível alterar o plano.");
    if (!data) return;
    toast.success("Plano alterado!");
    await loadSub();
  };

  const salvarCartao = async () => {
    const cardBody = readCardBody();
    if (!cardBody) return;
    const data = await call({ action: "update_card", ...cardBody }, "Não foi possível atualizar o cartão.");
    if (!data) return;
    setCard(EMPTY_CARD); setEditingCard(false);
    toast.success("Cartão atualizado!");
    await loadSub();
  };

  const cancelar = async () => {
    const data = await call({ action: "cancel" }, "Não foi possível cancelar a assinatura.");
    if (!data) return;
    setConfirmCancel(false); setEditingCard(false);
    toast.success("Assinatura cancelada.");
    await loadSub();
  };

  const cardForm = (
    <div className="mt-5 grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2"><Field label="Número do cartão" inputMode="numeric" autoComplete="cc-number" placeholder="0000 0000 0000 0000" value={card.number} onChange={setC("number")} /></div>
      <div className="sm:col-span-2"><Field label="Nome impresso no cartão" autoComplete="cc-name" value={card.holderName} onChange={setC("holderName")} /></div>
      <Field label="Validade" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/AA" value={card.exp} onChange={setC("exp")} />
      <Field label="CVV" inputMode="numeric" autoComplete="cc-csc" placeholder="123" value={card.ccv} onChange={setC("ccv")} />
      <Field label="CEP" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" value={card.cep} onChange={setC("cep")} />
      <Field label="Nº do endereço" autoComplete="off" value={card.addressNumber} onChange={setC("addressNumber")} />
      <div className="sm:col-span-2"><Field label="Telefone do titular" inputMode="tel" autoComplete="tel" placeholder="(11) 99999-9999" value={card.phone} onChange={setC("phone")} /></div>
      <div className="sm:col-span-2"><Field label="CPF ou CNPJ do titular" autoComplete="off" placeholder="000.000.000-00" value={cpfCnpj} onChange={(e) => setCpfCnpj(e.target.value)} /></div>
      <p className="text-xs text-muted-foreground sm:col-span-2">Os dados do cartão vão direto ao Asaas e não ficam salvos no Recorte.</p>
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl p-5 md:p-8">
      <header><h1 className="text-2xl font-bold">Assinatura</h1><p className="text-sm text-muted-foreground">{hasSub ? "Gerencie seu plano e seu cartão." : "Escolha o plano e cadastre o cartão. Pagamento somente no cartão de crédito."}</p></header>

      {sub?.status === "active" && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-success/10 p-4 text-sm ring-1 ring-success/25">
          <ShieldCheck className="h-5 w-5 shrink-0 text-success" />
          <p>Assinatura <b className="text-success">ativa</b> · plano {PLAN_NAME[sub.plan]} · {CYCLE_LABEL[sub.cycle]}{sub.current_period_end && ` · próxima cobrança ${fmtDate(sub.current_period_end)}`}</p>
        </div>
      )}
      {sub?.status === "pending" && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-warning/10 p-4 text-sm ring-1 ring-warning/30">
          <Info className="h-5 w-5 shrink-0" />
          <p>Cartão cadastrado · plano {PLAN_NAME[sub.plan]} · {CYCLE_LABEL[sub.cycle]}{sub.current_period_end && <>. Primeira cobrança em <b>{fmtDate(sub.current_period_end)}</b> (depois do teste grátis).</>}</p>
        </div>
      )}
      {sub?.status === "overdue" && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-destructive/10 p-4 text-sm ring-1 ring-destructive/25">
          <p>Sua última cobrança está <b className="text-destructive">em atraso</b>. Atualize o cartão abaixo para tentar de novo.</p>
        </div>
      )}
      {sub?.status === "canceled" && (
        <div className="mt-5 rounded-2xl bg-muted p-4 text-sm">Sua assinatura foi cancelada. Você pode assinar de novo quando quiser.</div>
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

        {!loaded && <div className="mt-5 flex justify-center"><Loader2 className="h-5 w-5 animate-spin" /></div>}

        {loaded && !hasSub && (
          <>
            <p className="mt-5 flex items-center gap-2 text-sm font-medium"><CreditCard className="h-4 w-4" />Cartão de crédito</p>
            {cardForm}
            <GoldButton onClick={assinar} disabled={busy} arrow={false} className="mt-5 w-full">{busy ? "Cadastrando cartão…" : `Testar 7 dias e assinar por ${brl(total)}`}</GoldButton>
            <p className="mt-2 text-center text-xs text-muted-foreground">Você só é cobrado depois dos 7 dias de teste. Cancele quando quiser.</p>
          </>
        )}

        {loaded && hasSub && (
          <div className="mt-5 space-y-3 border-t pt-5">
            {!samePlan && (
              <GoldButton onClick={trocarPlano} disabled={busy} arrow={false} className="w-full">{busy ? "Alterando…" : `Trocar para ${PLAN_NAME[plan]} · ${brl(total)} ${CYCLE_LABEL[cycle]}`}</GoldButton>
            )}

            <div className="flex items-center gap-3 rounded-xl bg-muted p-4">
              <CreditCard className="h-6 w-6 shrink-0" />
              <div className="text-sm">
                <p className="text-xs text-muted-foreground">Cartão cadastrado</p>
                {sub?.card_last4
                  ? <p className="font-semibold">{sub.card_brand ?? "Cartão"} •••• {sub.card_last4}{sub.card_exp && <span className="font-normal text-muted-foreground"> · vence {sub.card_exp}</span>}</p>
                  : <p className="font-semibold">Cartão de crédito cadastrado</p>}
              </div>
            </div>

            {!editingCard ? (
              <button onClick={() => setEditingCard(true)} className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border-2 border-foreground text-sm font-semibold"><CreditCard className="h-4 w-4" />Alterar cartão</button>
            ) : (
              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-sm font-semibold">Novo cartão</p>
                {cardForm}
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button onClick={() => { setEditingCard(false); setCard(EMPTY_CARD); }} disabled={busy} className="h-11 rounded-lg bg-muted text-sm font-semibold">Voltar</button>
                  <button onClick={salvarCartao} disabled={busy} className="h-11 rounded-lg bg-ink text-sm font-semibold text-ink-foreground">{busy ? "Salvando…" : "Salvar cartão"}</button>
                </div>
              </div>
            )}

            {!confirmCancel ? (
              <button onClick={() => setConfirmCancel(true)} className="w-full py-2 text-sm font-semibold text-destructive underline">Cancelar assinatura</button>
            ) : (
              <div className="rounded-xl bg-destructive/10 p-4 text-sm ring-1 ring-destructive/25">
                <p>Tem certeza? A cobrança é interrompida e você não será mais cobrado.</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button onClick={() => setConfirmCancel(false)} disabled={busy} className="h-10 rounded-lg bg-muted font-semibold">Manter assinatura</button>
                  <button onClick={cancelar} disabled={busy} className="h-10 rounded-lg bg-destructive font-semibold text-white">{busy ? "Cancelando…" : "Sim, cancelar"}</button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
