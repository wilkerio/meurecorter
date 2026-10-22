import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey);

    const { data: expectedToken } = await admin.rpc("get_secret", { p_name: "asaas_webhook_token" });
    const token = req.headers.get("asaas-access-token");
    if (!expectedToken || token !== expectedToken) return new Response("Unauthorized", { status: 401 });

    const event = await req.json().catch(() => null);
    const payment = event?.payment;
    if (!payment?.subscription) return new Response("ok");

    const eventType = event.event as string;
    let newStatus: string | null = null;
    if (eventType === "PAYMENT_CONFIRMED" || eventType === "PAYMENT_RECEIVED") newStatus = "active";
    else if (eventType === "PAYMENT_OVERDUE") newStatus = "overdue";
    else if (eventType === "PAYMENT_DELETED" || eventType === "PAYMENT_REFUNDED") newStatus = "canceled";

    if (newStatus) {
      await admin
        .from("subscriptions")
        .update({ status: newStatus, current_period_end: payment.dueDate ?? null, updated_at: new Date().toISOString() })
        .eq("asaas_subscription_id", payment.subscription);
    }

    return new Response("ok");
  } catch (e) {
    console.error("[asaas-webhook]", e);
    return new Response("ok"); // always 200 so Asaas doesn't retry endlessly on our bugs
  }
});
