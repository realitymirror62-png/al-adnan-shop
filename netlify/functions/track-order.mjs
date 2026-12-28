export const config = {
  rateLimit: { action: "rate_limit", aggregateBy: "ip", windowSize: 60, windowLimit: 10 }
};

export default async (request) => {
  const json = (status, payload) => new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return json(503, { error: "Tracking service is not configured yet." });

  let body;
  try { body = await request.json(); } catch { return json(400, { error: "অনুগ্রহ করে সঠিক তথ্য দিন।" }); }
  const orderNumber = String(body.order_number || "").trim().toUpperCase();
  const email = String(body.email || "").trim().toLowerCase();
  if (!/^ADS-\d{6}-[A-F0-9]{8}$/.test(orderNumber) || email.length < 5 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json(400, { error: "অর্ডার নম্বর ও ইমেইল ঠিকভাবে লিখুন।" });
  }

  const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };
  try {
    const orderUrl = new URL(`${supabaseUrl}/rest/v1/orders`);
    orderUrl.searchParams.set("select", "id,order_number,user_id,service_name,status,amount,currency,created_at,updated_at");
    orderUrl.searchParams.set("order_number", `eq.${orderNumber}`);
    orderUrl.searchParams.set("limit", "1");
    const orderResponse = await fetch(orderUrl, { headers });
    if (!orderResponse.ok) return json(502, { error: "এখন অর্ডার যাচাই করা যাচ্ছে না। পরে আবার চেষ্টা করুন।" });
    const rows = await orderResponse.json();
    const order = rows?.[0];
    if (!order?.user_id) return json(404, { error: "অর্ডার নম্বর বা ইমেইল মেলেনি। আবার যাচাই করুন।" });

    const userResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(order.user_id)}`, { headers });
    if (!userResponse.ok) return json(502, { error: "এখন অর্ডার যাচাই করা যাচ্ছে না। পরে আবার চেষ্টা করুন।" });
    const userData = await userResponse.json();
    const ownerEmail = String(userData?.user?.email || "").trim().toLowerCase();
    if (!ownerEmail || ownerEmail !== email) return json(404, { error: "অর্ডার নম্বর বা ইমেইল মেলেনি। আবার যাচাই করুন।" });

    return json(200, { order: {
      order_number: order.order_number,
      service_name: order.service_name,
      status: order.status,
      amount: order.amount,
      currency: order.currency,
      created_at: order.created_at,
      updated_at: order.updated_at
    }});
  } catch {
    return json(502, { error: "এখন অর্ডার যাচাই করা যাচ্ছে না। পরে আবার চেষ্টা করুন।" });
  }
};
