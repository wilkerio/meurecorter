import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const PLAN_PRICE: Record<string, number> = { essencial: 14.9, profissional: 49.9, total: 75.9 };
const PLAN_NAME: Record<string, string> = { essencial: "Essencial", profissional: "Profissional", total: "Total" };
const TRIAL_DAYS = 7;
const CYCLE_MONTHS: Record<string, number> = { mensal: 1, semestral: 6, anual: 12 };
const CYCLE_ASAAS: Record<string, string> = { mensal: "MONTHLY", semestral: "SEMIANNUALLY", anual: "YEARLY" };

// Asaas rejects billingType "PIX" on /subscriptions for this account (invalid_billingType).
// "UNDEFINED" is accepted and the first payment still exposes a Pix QR code.
const BILLING_ASAAS: Record<string, string> = { PIX: "UNDEFINED", CREDIT_CARD: "CREDIT_CARD", BOLETO: "BOLETO" };

type Card = { holderName?: string; number?: string; expiryMonth?: string; expiryYear?: string; ccv?: string };
type Holder = { postalCode?: string; addressNumber?: string; phone?: string };

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...CORS } });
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
    const { plan, cycle, billingType, cpfCnpj, name, card, holder } = body as { plan?: string; cycle?: string; billingType?: string; cpfCnpj?: string; name?: string; card?: Card; holder?: Holder };

    // Re-fetch the Pix QR of the pending subscription (used when it was not ready at checkout time).
    if ((body as { refreshPix?: boolean }).refreshPix) {
      const adm = createClient(supabaseUrl, serviceKey);
      const { data: key } = await adm.rpc("get_secret", { p_name: "asaas_api_key" });
      if (!key) return json({ error: "Integração de pagamento não configurada." }, 500);
      const b = key.includes("prod") ? "https://api.asaas.com/v3" : "https://sandbox.asaas.com/api/v3";
      const h = { "Content-Type": "application/json", access_token: key };
      const { data: row } = await adm.from("subscriptions").select("asaas_subscription_id, status, pix_payload, pix_qr").eq("owner_id", user.id).maybeSingle();
      if (!row?.asaas_subscription_id || row.status !== "pending") return json({ pix: null });
      if (row.pix_qr) return json({ pix: { payload: row.pix_payload, encodedImage: row.pix_qr } });
      const paysRes = await fetch(`${b}/subscriptions/${row.asaas_subscription_id}/payments`, { headers: h });
      const pay = paysRes.ok ? (await paysRes.json()).data?.[0] : null;
      if (!pay?.id) return json({ pix: null });
      const pixRes = await fetch(`${b}/payments/${pay.id}/pixQrCode`, { headers: h });
      const d = pixRes.ok ? await pixRes.json() : null;
      if (!d?.encodedImage) return json({ pix: null });
      await adm.from("subscriptions").update({ pix_payload: d.payload ?? null, pix_qr: d.encodedImage }).eq("owner_id", user.id);
      return json({ pix: d });
    }

    if (!plan || !(plan in PLAN_PRICE)) return json({ error: "Plano inválido." }, 400);
    if (!cycle || !(cycle in CYCLE_MONTHS)) return json({ error: "Ciclo inválido." }, 400);
    if (!billingType || !(billingType in BILLING_ASAAS)) return json({ error: "Forma de pagamento inválida." }, 400);
    const cleanCpf = (cpfCnpj ?? "").replace(/\D/g, "");
    if (cleanCpf.length !== 11 && cleanCpf.length !== 14) return json({ error: "Informe um CPF ou CNPJ válido." }, 400);

    if (billingType === "CREDIT_CARD") {
      const digits = (v?: string) => (v ?? "").replace(/\D/g, "");
      if (!card?.holderName?.trim() || digits(card.number).length < 13 || digits(card.number).length > 19) return json({ error: "Confira os dados do cartão." }, 400);
      if (!/^\d{1,2}$/.test(card.expiryMonth ?? "") || digits(card.expiryYear).length !== 4) return json({ error: "Validade do cartão inválida." }, 400);
      if (digits(card.ccv).length < 3) return json({ error: "CVV inválido." }, 400);
      if (digits(holder?.postalCode).length !== 8 || !holder?.addressNumber?.trim() || digits(holder?.phone).length < 10) return json({ error: "Informe CEP, número do endereço e telefone do titular." }, 400);
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: apiKey, error: keyErr } = await admin.rpc("get_secret", { p_name: "asaas_api_key" });
    if (keyErr || !apiKey) return json({ error: "Integração de pagamento não configurada." }, 500);

    const isProd = apiKey.includes("prod");
    const base = isProd ? "https://api.asaas.com/v3" : "https://sandbox.asaas.com/api/v3";
    const asaasHeaders = { "Content-Type": "application/json", access_token: apiKey };

    const { data: existing } = await admin.from("subscriptions").select("asaas_customer_id, asaas_subscription_id, status").eq("owner_id", user.id).maybeSingle();

    let customerId = existing?.asaas_customer_id as string | undefined;
    if (!customerId) {
      const custRes = await fetch(`${base}/customers`, {
        method: "POST",
        headers: asaasHeaders,
        body: JSON.stringify({ name: name?.trim() || user.email, email: user.email, cpfCnpj: cleanCpf }),
      });
      const cust = await custRes.json();
      if (!custRes.ok) { console.error("asaas customer error", custRes.status, JSON.stringify(cust)); return json({ error: cust.errors?.[0]?.description ?? "Não foi possível cadastrar o cliente no Asaas." }, 400); }
      customerId = cust.id;
    }

    // Cancel a previous pending/overdue subscription before creating a new one (plan/cycle change)
    if (existing?.asaas_subscription_id && existing.status !== "active") {
      await fetch(`${base}/subscriptions/${existing.asaas_subscription_id}`, { method: "DELETE", headers: asaasHeaders }).catch(() => {});
    }

    const value = Number((PLAN_PRICE[plan] * CYCLE_MONTHS[cycle]).toFixed(2));
    const nextDueDate = new Date();
    nextDueDate.setDate(nextDueDate.getDate() + TRIAL_DAYS);

    const cardPayload = billingType === "CREDIT_CARD" && card && holder ? {
      creditCard: {
        holderName: card.holderName!.trim(),
        number: card.number!.replace(/\D/g, ""),
        expiryMonth: card.expiryMonth!.padStart(2, "0"),
        expiryYear: card.expiryYear!.replace(/\D/g, ""),
        ccv: card.ccv!.replace(/\D/g, ""),
      },
      creditCardHolderInfo: {
        name: card.holderName!.trim(),
        email: user.email,
        cpfCnpj: cleanCpf,
        postalCode: holder.postalCode!.replace(/\D/g, ""),
        addressNumber: holder.addressNumber!.trim(),
        phone: holder.phone!.replace(/\D/g, ""),
      },
      remoteIp: (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "0.0.0.0",
    } : {};

    const subRes = await fetch(`${base}/subscriptions`, {
      method: "POST",
      headers: asaasHeaders,
      body: JSON.stringify({
        ...cardPayload,
        customer: customerId,
        billingType: BILLING_ASAAS[billingType],
        value,
        nextDueDate: nextDueDate.toISOString().slice(0, 10),
        cycle: CYCLE_ASAAS[cycle],
        description: `Recorte - Plano ${PLAN_NAME[plan]} (${cycle})`,
      }),
    });
    const asaasSub = await subRes.json();
    if (!subRes.ok) { console.error("asaas subscription error", subRes.status, JSON.stringify(asaasSub)); return json({ error: asaasSub.errors?.[0]?.description ?? "Não foi possível criar a assinatura." }, 400); }

    await admin.from("subscriptions").upsert({
      owner_id: user.id,
      plan,
      cycle,
      status: "pending",
      asaas_customer_id: customerId,
      asaas_subscription_id: asaasSub.id,
      pix_payload: null,
      pix_qr: null,
      updated_at: new Date().toISOString(),
    });

    // Card: Asaas tokenizes the card and charges it on the due date (end of the trial).
    if (billingType === "CREDIT_CARD") return json({ subscriptionId: asaasSub.id, card: true, firstChargeDate: nextDueDate.toISOString().slice(0, 10) });

    // Pix/Boleto: the first payment is generated asynchronously by Asaas.
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    let payment: { id: string; invoiceUrl?: string } | null = null;
    for (let attempt = 0; attempt < 8 && !payment; attempt++) {
      if (attempt > 0) await sleep(600);
      try {
        const paysRes = await fetch(`${base}/subscriptions/${asaasSub.id}/payments`, { headers: asaasHeaders });
        if (paysRes.ok) payment = (await paysRes.json()).data?.[0] ?? null;
      } catch {
        // tenta de novo
      }
    }

    if (billingType === "PIX") {
      let pix: { payload?: string; encodedImage?: string } | null = null;
      for (let attempt = 0; attempt < 8 && payment?.id && !pix?.encodedImage; attempt++) {
        if (attempt > 0) await sleep(600);
        try {
          const pixRes = await fetch(`${base}/payments/${payment.id}/pixQrCode`, { headers: asaasHeaders });
          if (pixRes.ok) { const d = await pixRes.json(); if (d?.encodedImage) pix = d; }
        } catch {
          // tenta de novo
        }
      }
      if (!pix) return json({ subscriptionId: asaasSub.id, pixPending: true });
      await admin.from("subscriptions").update({ pix_payload: pix.payload ?? null, pix_qr: pix.encodedImage ?? null }).eq("owner_id", user.id);
      return json({ subscriptionId: asaasSub.id, pix });
    }

    if (!payment?.invoiceUrl) return json({ error: "Cobrança criada, mas o boleto ainda não ficou pronto. Atualize a página em alguns segundos." }, 202);
    return json({ subscriptionId: asaasSub.id, invoiceUrl: payment.invoiceUrl });
  } catch (e) {
    console.error("asaas-checkout unexpected", e);
    return json({ error: e instanceof Error ? e.message : "Erro inesperado." }, 500);
  }
});
