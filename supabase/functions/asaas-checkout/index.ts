import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const PLAN_PRICE: Record<string, number> = { essencial: 14.9, profissional: 49.9, total: 75.9 };
const PLAN_NAME: Record<string, string> = { essencial: "Essencial", profissional: "Profissional", total: "Total" };
const TRIAL_DAYS = 7;
const CYCLE_MONTHS: Record<string, number> = { mensal: 1, semestral: 6, anual: 12 };
const CYCLE_ASAAS: Record<string, string> = { mensal: "MONTHLY", semestral: "SEMIANNUALLY", anual: "YEARLY" };

type Card = { holderName?: string; number?: string; expiryMonth?: string; expiryYear?: string; ccv?: string };
type Holder = { postalCode?: string; addressNumber?: string; phone?: string };

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...CORS } });
}

const digits = (v?: string) => (v ?? "").replace(/\D/g, "");

// Brand + last 4 digits + expiry only (never the full number or CVV), to show "which card is registered".
function cardSummary(card: Card) {
  const n = digits(card.number);
  const brand = /^4/.test(n) ? "Visa"
    : /^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(n) ? "Mastercard"
    : /^(4011|4312|4389|4514|4576|5041|5066|5067|509|6277|6362|6363|650|6516|6550)/.test(n) ? "Elo"
    : /^3[47]/.test(n) ? "Amex"
    : /^(38|60)/.test(n) ? "Hipercard"
    : /^(36|30[0-5])/.test(n) ? "Diners"
    : "Cartão";
  const exp = `${(card.expiryMonth ?? "").padStart(2, "0")}/${digits(card.expiryYear).slice(-2)}`;
  return { card_brand: brand, card_last4: n.slice(-4), card_exp: exp };
}

// Returns an error message when the card / holder data is incomplete, otherwise null.
function validateCard(card?: Card, holder?: Holder): string | null {
  if (!card?.holderName?.trim() || digits(card.number).length < 13 || digits(card.number).length > 19) return "Confira os dados do cartão.";
  if (!/^\d{1,2}$/.test(card.expiryMonth ?? "") || digits(card.expiryYear).length !== 4) return "Validade do cartão inválida.";
  if (digits(card.ccv).length < 3) return "CVV inválido.";
  if (digits(holder?.postalCode).length !== 8 || !holder?.addressNumber?.trim() || digits(holder?.phone).length < 10) return "Informe CEP, número do endereço e telefone do titular.";
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Não autenticado." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) return json({ error: "Sessão inválida. Entre novamente." }, 401);

    const body = await req.json().catch(() => ({}));
    const { action = "subscribe", plan, cycle, cpfCnpj, name, card, holder } = body as {
      action?: "subscribe" | "update_card" | "change_plan" | "cancel"; plan?: string; cycle?: string; cpfCnpj?: string; name?: string; card?: Card; holder?: Holder;
    };

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: apiKey, error: keyErr } = await admin.rpc("get_secret", { p_name: "asaas_api_key" });
    if (keyErr || !apiKey) return json({ error: "Integração de pagamento não configurada." }, 500);

    const base = apiKey.includes("prod") ? "https://api.asaas.com/v3" : "https://sandbox.asaas.com/api/v3";
    const asaasHeaders = { "Content-Type": "application/json", access_token: apiKey };
    const asaasError = (data: { errors?: { description?: string }[] }, fallback: string) => data?.errors?.[0]?.description ?? fallback;

    const { data: existing } = await admin.from("subscriptions").select("asaas_customer_id, asaas_subscription_id, status, plan, cycle, current_period_end").eq("owner_id", user.id).maybeSingle();
    const hasLive = !!existing?.asaas_subscription_id && existing.status !== "canceled";
    const remoteIp = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "0.0.0.0";

    const cardPayload = (cleanCpf: string) => ({
      creditCard: {
        holderName: card!.holderName!.trim(),
        number: digits(card!.number),
        expiryMonth: card!.expiryMonth!.padStart(2, "0"),
        expiryYear: digits(card!.expiryYear),
        ccv: digits(card!.ccv),
      },
      creditCardHolderInfo: {
        name: card!.holderName!.trim(),
        email: user.email,
        cpfCnpj: cleanCpf,
        postalCode: digits(holder!.postalCode),
        addressNumber: holder!.addressNumber!.trim(),
        phone: digits(holder!.phone),
      },
      remoteIp,
    });

    // ---- Cancel the subscription ----
    if (action === "cancel") {
      if (!hasLive) return json({ error: "Você não tem assinatura ativa." }, 400);
      const res = await fetch(`${base}/subscriptions/${existing!.asaas_subscription_id}`, { method: "DELETE", headers: asaasHeaders });
      if (!res.ok && res.status !== 404) { const d = await res.json().catch(() => ({})); console.error("asaas cancel error", res.status, JSON.stringify(d)); return json({ error: asaasError(d, "Não foi possível cancelar a assinatura.") }, 400); }
      await admin.from("subscriptions").update({ status: "canceled", updated_at: new Date().toISOString() }).eq("owner_id", user.id);
      return json({ canceled: true });
    }

    // ---- Change the card of the current subscription ----
    if (action === "update_card") {
      if (!hasLive) return json({ error: "Você não tem assinatura para atualizar." }, 400);
      const cleanCpf = digits(cpfCnpj);
      if (cleanCpf.length !== 11 && cleanCpf.length !== 14) return json({ error: "Informe um CPF ou CNPJ válido." }, 400);
      const invalid = validateCard(card, holder);
      if (invalid) return json({ error: invalid }, 400);
      const res = await fetch(`${base}/subscriptions/${existing!.asaas_subscription_id}/creditCard`, { method: "PUT", headers: asaasHeaders, body: JSON.stringify(cardPayload(cleanCpf)) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) { console.error("asaas update card error", res.status, JSON.stringify(d)); return json({ error: asaasError(d, "Não foi possível atualizar o cartão.") }, 400); }
      // Best effort: fails silently if the card_* columns were not created yet.
      await admin.from("subscriptions").update(cardSummary(card!)).eq("owner_id", user.id);
      return json({ cardUpdated: true });
    }

    // ---- Change plan / cycle of the current subscription ----
    if (action === "change_plan") {
      if (!hasLive) return json({ error: "Você não tem assinatura para alterar." }, 400);
      if (!plan || !(plan in PLAN_PRICE)) return json({ error: "Plano inválido." }, 400);
      if (!cycle || !(cycle in CYCLE_MONTHS)) return json({ error: "Ciclo inválido." }, 400);
      const value = Number((PLAN_PRICE[plan] * CYCLE_MONTHS[cycle]).toFixed(2));
      const res = await fetch(`${base}/subscriptions/${existing!.asaas_subscription_id}`, {
        method: "PUT",
        headers: asaasHeaders,
        body: JSON.stringify({ value, cycle: CYCLE_ASAAS[cycle], description: `Recorte - Plano ${PLAN_NAME[plan]} (${cycle})`, updatePendingPayments: true }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) { console.error("asaas change plan error", res.status, JSON.stringify(d)); return json({ error: asaasError(d, "Não foi possível alterar o plano.") }, 400); }
      await admin.from("subscriptions").update({ plan, cycle, updated_at: new Date().toISOString() }).eq("owner_id", user.id);
      return json({ planChanged: true });
    }

    // ---- New subscription (card only) ----
    if (hasLive) return json({ error: "Você já tem uma assinatura. Use alterar plano ou alterar cartão." }, 400);
    if (!plan || !(plan in PLAN_PRICE)) return json({ error: "Plano inválido." }, 400);
    if (!cycle || !(cycle in CYCLE_MONTHS)) return json({ error: "Ciclo inválido." }, 400);
    const cleanCpf = digits(cpfCnpj);
    if (cleanCpf.length !== 11 && cleanCpf.length !== 14) return json({ error: "Informe um CPF ou CNPJ válido." }, 400);
    const invalid = validateCard(card, holder);
    if (invalid) return json({ error: invalid }, 400);

    let customerId = existing?.asaas_customer_id as string | undefined;
    if (!customerId) {
      const custRes = await fetch(`${base}/customers`, {
        method: "POST",
        headers: asaasHeaders,
        body: JSON.stringify({ name: name?.trim() || user.email, email: user.email, cpfCnpj: cleanCpf }),
      });
      const cust = await custRes.json();
      if (!custRes.ok) { console.error("asaas customer error", custRes.status, JSON.stringify(cust)); return json({ error: asaasError(cust, "Não foi possível cadastrar o cliente no Asaas.") }, 400); }
      customerId = cust.id;
    }

    const value = Number((PLAN_PRICE[plan] * CYCLE_MONTHS[cycle]).toFixed(2));
    // The 7-day trial is only for the first subscription; resubscribing after a cancellation charges tomorrow.
    const trialDays = existing ? 1 : TRIAL_DAYS;
    const nextDueDate = new Date();
    nextDueDate.setDate(nextDueDate.getDate() + trialDays);
    const firstChargeDate = nextDueDate.toISOString().slice(0, 10);

    const subRes = await fetch(`${base}/subscriptions`, {
      method: "POST",
      headers: asaasHeaders,
      body: JSON.stringify({
        ...cardPayload(cleanCpf),
        customer: customerId,
        billingType: "CREDIT_CARD",
        value,
        nextDueDate: firstChargeDate,
        cycle: CYCLE_ASAAS[cycle],
        description: `Recorte - Plano ${PLAN_NAME[plan]} (${cycle})`,
      }),
    });
    const asaasSub = await subRes.json();
    if (!subRes.ok) { console.error("asaas subscription error", subRes.status, JSON.stringify(asaasSub)); return json({ error: asaasError(asaasSub, "Não foi possível criar a assinatura.") }, 400); }

    await admin.from("subscriptions").upsert({
      owner_id: user.id,
      plan,
      cycle,
      status: "pending",
      current_period_end: firstChargeDate,
      asaas_customer_id: customerId,
      asaas_subscription_id: asaasSub.id,
      pix_payload: null,
      pix_qr: null,
      updated_at: new Date().toISOString(),
    });

    await admin.from("subscriptions").update(cardSummary(card!)).eq("owner_id", user.id);

    return json({ subscriptionId: asaasSub.id, firstChargeDate, trial: !existing });
  } catch (e) {
    console.error("asaas-checkout unexpected", e);
    return json({ error: e instanceof Error ? e.message : "Erro inesperado." }, 500);
  }
});
