export default async (request) => {
  const json = (statusCode, payload) => new Response(JSON.stringify(payload), {
    status: statusCode,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });

  const supabaseUrl = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !anonKey || !serviceKey) {
    return json(503, { error: "Order service is not configured yet." });
  }

  const authorization = request.headers.get("authorization") || "";
  if (!authorization.startsWith("Bearer ")) return json(401, { error: "Please sign in again." });
  const accessToken = authorization.slice(7).trim();
  if (!accessToken) return json(401, { error: "Please sign in again." });

  let userResponse;
  try {
    userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${accessToken}` }
    });
  } catch {
    return json(502, { error: "Could not verify your account. Please try again." });
  }
  if (!userResponse.ok) return json(401, { error: "Your session has expired. Please sign in again." });
  const user = await userResponse.json();
  if (!user?.id || !user.email_confirmed_at) return json(403, { error: "Please confirm your email before placing an order." });

  let body;
  try { body = await request.json(); } catch { return json(400, { error: "Invalid request." }); }
  const allowedServices = [
    "Website Development", "Graphic Design & Branding", "Video Production & Editing",
    "Digital Marketing", "Social Media Management", "Digital Business Setup", "Other / Custom Request"
  ];
  const serviceName = String(body.service_name || "").trim();
  const description = String(body.description || "").trim();
  if (!allowedServices.includes(serviceName)) return json(400, { error: "Please select a valid service." });
  if (description.length < 10 || description.length > 3000) {
    return json(400, { error: "Please describe your request in 10 to 3000 characters." });
  }

  const now = new Date();
  const datePart = now.toISOString().slice(2, 10).replaceAll("-", "");
  const randomPart = crypto.randomUUID().replaceAll("-", "").slice(0, 8).toUpperCase();
  const order = {
    user_id: user.id,
    order_number: `ADS-${datePart}-${randomPart}`,
    service_name: serviceName,
    description,
    amount: null,
    currency: "BDT",
    status: "pending",
    tracking_token: crypto.randomUUID()
  };

  let insertResponse;
  try {
    insertResponse = await fetch(`${supabaseUrl}/rest/v1/orders`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
        Prefer: "return=representation"
      },
      body: JSON.stringify(order)
    });
  } catch {
    return json(502, { error: "The order could not be saved. Please try again." });
  }
  if (!insertResponse.ok) {
    return json(502, { error: "The order could not be saved. Please contact support if this continues." });
  }
  const rows = await insertResponse.json();
  const saved = rows?.[0];
  if (!saved?.id) return json(502, { error: "The order could not be confirmed. Please refresh your dashboard." });
  return json(201, {
    order: {
      id: saved.id,
      order_number: saved.order_number,
      service_name: saved.service_name,
      status: saved.status,
      created_at: saved.created_at
    }
  });
};
