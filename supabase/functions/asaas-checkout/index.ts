import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const PLAN_PRICE: Record<string, number> = { essencial: 19.9, total: 79.9 };
const CYCLE_MONTHS: Record<string, number> = { mensal: 1, semestral: 6, anual: 12 };
const CYCLE_ASAAS: Record<string, string> = { mensal: "MONTHLY", semestral: "SEMIANNUALLY", anual: "YEARLY" };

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
    const { plan, cycle, billingType, cpfCnpj, name } = body as { plan?: string; cycle?: string; billingType?: "PIX" | "CREDIT_CARD"; cpfCnpj?: string; name?: string };

    if (!plan || !(plan in PLAN_PRICE)) return json({ error: "Plano inválido." }, 400);
    if (!cycle || !(cycle in CYCLE_MONTHS)) return json({ error: "Ciclo inválido." }, 400);
    if (billingType !== "PIX" && billingType !== "CREDIT_CARD") return json({ error: "Forma de pagamento inválida." }, 400);
    const cleanCpf = (cpfCnpj ?? "").replace(/\D/g, "");
    if (cleanCpf.length !== 11 && cleanCpf.length !== 14) return json({ error: "Informe um CPF ou CNPJ válido." }, 400);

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
      if (!custRes.ok) return json({ error: cust.errors?.[0]?.description ?? "Não foi possível cadastrar o cliente no Asaas." }, 400);
      customerId = cust.id;
    }

    // Cancel a previous pending/overdue subscription before creating a new one (plan/cycle change)
    if (existing?.asaas_subscription_id && existing.status !== "active") {
      await fetch(`${base}/subscriptions/${existing.asaas_subscription_id}`, { method: "DELETE", headers: asaasHeaders }).catch(() => {});
    }

    const value = Number((PLAN_PRICE[plan] * CYCLE_MONTHS[cycle]).toFixed(2));
    const nextDueDate = new Date();
    nextDueDate.setDate(nextDueDate.getDate() + 1);

    const subRes = await fetch(`${base}/subscriptions`, {
      method: "POST",
      headers: asaasHeaders,
      body: JSON.stringify({
        customer: customerId,
        // Asaas rejects billingType "PIX" on /subscriptions (invalid_billingType) for this account.
        // "UNDEFINED" is accepted and the resulting payment still exposes a Pix QR code.
        billingType: billingType === "PIX" ? "UNDEFINED" : billingType,
        value,
        nextDueDate: nextDueDate.toISOString().slice(0, 10),
        cycle: CYCLE_ASAAS[cycle],
        description: `Recorte - Plano ${plan === "essencial" ? "Essencial" : "Total"} (${cycle})`,
      }),
    });
    const asaasSub = await subRes.json();
    if (!subRes.ok) return json({ error: asaasSub.errors?.[0]?.description ?? "Não foi possível criar a assinatura." }, 400);

    await admin.from("subscriptions").upsert({
      owner_id: user.id,
      plan,
      cycle,
      status: "pending",
      asaas_customer_id: customerId,
      asaas_subscription_id: asaasSub.id,
      updated_at: new Date().toISOString(),
    });

    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

    // Retry até o Asaas terminar de gerar o primeiro payment da assinatura.
    let firstPayment: { id: string; invoiceUrl?: string } | null = null;
    for (let attempt = 0; attempt < 5 && !firstPayment; attempt++) {
      if (attempt > 0) await sleep(1000);
      try {
        const paysRes = await fetch(`${base}/subscriptions/${asaasSub.id}/payments`, { headers: asaasHeaders });
        if (paysRes.ok) {
          const pays = await paysRes.json();
          firstPayment = pays.data?.[0] ?? null;
        }
      } catch {
        // tenta de novo
      }
    }

    // Retry até encodedImage vir preenchido.
    let pix: { payload?: string; encodedImage?: string } | null = null;
    if (billingType === "PIX" && firstPayment?.id) {
      for (let attempt = 0; attempt < 5 && !pix?.encodedImage; attempt++) {
        if (attempt > 0) await sleep(1000);
        try {
          const pixRes = await fetch(`${base}/payments/${firstPayment.id}/pixQrCode`, { headers: asaasHeaders });
          if (pixRes.ok) {
            const data = await pixRes.json();
            if (data?.encodedImage) pix = data;
          }
        } catch {
          // tenta de novo
        }
      }
    }

    if (billingType === "PIX" && !pix) {
      return json({ error: "Cobrança criada, mas o QR Code Pix ainda não ficou pronto. Atualize a página em alguns segundos." }, 202);
    }

    if (pix) {
      await admin.from("subscriptions").update({ pix_payload: pix.payload ?? null, pix_qr: pix.encodedImage ?? null }).eq("owner_id", user.id);
    } else if (billingType === "PIX") {
      return json({ error: "Cobrança criada, mas o QR Code Pix ainda não ficou pronto. Atualize a página em alguns segundos." }, 202);
    }

    return json({ subscriptionId: asaasSub.id, invoiceUrl: firstPayment?.invoiceUrl ?? null, pix });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Erro inesperado." }, 500);
  }
});
