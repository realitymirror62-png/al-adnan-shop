export const config = {
  rateLimit: { action: "rate_limit", aggregateBy: "ip", windowSize: 60, windowLimit: 30 }
};

const json = (status, payload) => new Response(JSON.stringify(payload), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});

export default async (request) => {
  if (!["GET", "PATCH"].includes(request.method)) return json(405, { error: "Method not allowed." });

  const supabaseUrl = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  if (!supabaseUrl || !anonKey || !serviceKey || !adminEmail) {
    return json(503, { error: "Admin service is not configured." });
  }

  const authorization = request.headers.get("authorization") || "";
  if (!authorization.startsWith("Bearer ")) return json(401, { error: "Please sign in." });
  const token = authorization.slice(7).trim();
  if (!token) return json(401, { error: "Please sign in." });

  let userResponse;
  try {
    userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${token}` }
    });
  } catch {
    return json(502, { error: "Could not verify your session." });
  }
  if (!userResponse.ok) return json(401, { error: "Your session has expired. Please sign in again." });
  const user = await userResponse.json();
  if (!user?.id || String(user.email || "").trim().toLowerCase() !== adminEmail) {
    return json(403, { error: "এই অ্যাকাউন্টের Admin অনুমতি নেই।" });
  }

  const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };
  if (request.method === "GET") {
    try {
      const url = new URL(`${supabaseUrl}/rest/v1/orders`);
      url.searchParams.set("select", "id,user_id,order_number,service_name,description,amount,currency,status,created_at,updated_at");
      url.searchParams.set("order", "created_at.desc");
      url.searchParams.set("limit", "100");
      const response = await fetch(url, { headers });
      if (!response.ok) return json(502, { error: "অর্ডার তালিকা আনা যায়নি।" });
      const orders = await response.json();
      const ids = [...new Set(orders.map(order => order.user_id).filter(Boolean))];
      let profiles = [];
      if (ids.length) {
        const profileUrl = new URL(`${supabaseUrl}/rest/v1/profiles`);
        profileUrl.searchParams.set("select", "id,full_name,phone");
        profileUrl.searchParams.set("id", `in.(${ids.join(",")})`);
        const profileResponse = await fetch(profileUrl, { headers });
        if (profileResponse.ok) profiles = await profileResponse.json();
      }
      const profileMap = new Map(profiles.map(profile => [profile.id, profile]));
      const result = orders.map(order => {
        const profile = profileMap.get(order.user_id) || {};
        return {
          id: order.id,
          order_number: order.order_number,
          service_name: order.service_name,
          description: order.description,
          amount: order.amount,
          currency: order.currency,
          status: order.status,
          created_at: order.created_at,
          updated_at: order.updated_at,
          customer_name: profile.full_name || "নাম দেওয়া হয়নি",
          customer_phone: profile.phone || ""
        };
      });
      return json(200, { orders: result });
    } catch {
      return json(502, { error: "অর্ডার তালিকা আনা যায়নি।" });
    }
  }

  let body;
  try { body = await request.json(); } catch { return json(400, { error: "Invalid request." }); }
  const id = String(body.id || "");
  const status = String(body.status || "");
  const allowedStatuses = ["pending", "in_progress", "completed", "cancelled"];
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) || !allowedStatuses.includes(status)) {
    return json(400, { error: "অর্ডারের তথ্য সঠিক নয়।" });
  }
  let amount = null;
  if (body.amount !== "" && body.amount !== null && body.amount !== undefined) {
    amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount < 0 || amount > 100000000) {
      return json(400, { error: "সঠিক মূল্য লিখুন।" });
    }
  }

  try {
    const updateUrl = new URL(`${supabaseUrl}/rest/v1/orders`);
    updateUrl.searchParams.set("id", `eq.${id}`);
    const response = await fetch(updateUrl, {
      method: "PATCH",
      headers: { ...headers, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify({ status, amount, updated_at: new Date().toISOString() })
    });
    if (!response.ok) return json(502, { error: "অর্ডার আপডেট করা যায়নি।" });
    const rows = await response.json();
    if (!rows?.length) return json(404, { error: "অর্ডারটি পাওয়া যায়নি।" });
    return json(200, { success: true });
  } catch {
    return json(502, { error: "অর্ডার আপডেট করা যায়নি।" });
  }
};
