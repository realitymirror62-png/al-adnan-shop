(() => {
  "use strict";
  const SUPABASE_URL = "https://petfwpyhgtbsbmhdnmsv.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_SBrShmrl_HjKanTftUIrHw_wXxqSNJJ";
  const message = document.getElementById("admin-message");
  const list = document.getElementById("admin-orders");
  const count = document.getElementById("admin-count");
  const refreshButton = document.getElementById("admin-refresh");
  const logoutButton = document.getElementById("admin-logout");
  const labels = { pending: "নতুন / Pending", in_progress: "কাজ চলছে", completed: "সম্পন্ন", cancelled: "বাতিল" };
  let client;
  let accessToken = "";
  const say = (text, error = false) => { message.textContent = text; message.classList.toggle("is-error", error); };
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  async function api(method = "GET", body) {
    const response = await fetch("/.netlify/functions/admin-orders", {
      method,
      headers: { Authorization: "Bearer " + accessToken, ...(body ? { "Content-Type": "application/json" } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "অনুরোধটি সম্পন্ন হয়নি।");
    return data;
  }
  function renderOrder(order) {
    const card = element("article", "dashboard-card admin-order");
    const head = element("div", "admin-order-head");
    const title = element("div");
    title.append(element("strong", "", order.order_number), element("p", "", order.service_name + " · " + new Date(order.created_at).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" })));
    const badge = element("span", "order-status", labels[order.status] || order.status);
    head.append(title, badge);
    const customer = element("div", "admin-customer");
    customer.append(element("strong", "", order.customer_name), element("span", "", order.customer_phone || "ফোন নম্বর দেওয়া হয়নি"));
    const description = element("p", "admin-description", order.description);
    const controls = element("form", "admin-edit-form");
    const statusLabel = element("label", "", "অর্ডারের অবস্থা");
    const statusSelect = document.createElement("select");
    for (const [value, label] of Object.entries(labels)) {
      const option = document.createElement("option"); option.value = value; option.textContent = label; statusSelect.append(option);
    }
    statusSelect.value = order.status;
    statusLabel.append(statusSelect);
    const amountLabel = element("label", "", "মূল্য (BDT) · ফাঁকা রাখলে আলোচনা সাপেক্ষে");
    const amountInput = document.createElement("input");
    amountInput.type = "number"; amountInput.min = "0"; amountInput.max = "100000000"; amountInput.step = "0.01"; amountInput.inputMode = "decimal";
    amountInput.placeholder = "যেমন: 2500"; amountInput.value = order.amount == null ? "" : String(order.amount);
    amountLabel.append(amountInput);
    const save = element("button", "button button-green", "আপডেট সংরক্ষণ");
    save.type = "submit";
    const statusMessage = element("p", "admin-save-message");
    controls.append(statusLabel, amountLabel, save, statusMessage);
    controls.addEventListener("submit", async event => {
      event.preventDefault(); save.disabled = true; statusMessage.textContent = "সংরক্ষণ হচ্ছে…";
      try {
        await api("PATCH", { id: order.id, status: statusSelect.value, amount: amountInput.value.trim() });
        statusMessage.textContent = "সফলভাবে আপডেট হয়েছে।";
        await loadOrders();
      } catch (error) { statusMessage.textContent = error.message; }
      finally { save.disabled = false; }
    });
    card.append(head, customer, description, controls);
    return card;
  }
  async function loadOrders() {
    refreshButton.disabled = true; say("অর্ডার তালিকা আপডেট হচ্ছে…");
    try {
      const data = await api();
      list.replaceChildren();
      count.textContent = "মোট " + data.orders.length + "টি অর্ডার · সর্বশেষ ১০০টি";
      if (!data.orders.length) list.append(element("div", "dashboard-card", "এখনো কোনো অর্ডার আসেনি।"));
      else data.orders.forEach(order => list.append(renderOrder(order)));
      say("অর্ডার তালিকা আপডেট হয়েছে।");
    } catch (error) {
      say(error.message, true);
      if (error.message.includes("অনুমতি") || error.message.includes("sign in")) {
        list.replaceChildren(element("div", "dashboard-card", "এই অ্যাকাউন্টের Admin অনুমতি নেই অথবা সেশন শেষ হয়েছে।"));
      }
    } finally { refreshButton.disabled = false; }
  }
  async function start() {
    try {
      if (!window.supabase?.createClient) throw new Error("অ্যাকাউন্ট সেবা লোড হয়নি।");
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
      const { data, error } = await client.auth.getSession();
      if (error || !data.session) { window.location.replace("./?signin=required#customer-portal"); return; }
      accessToken = data.session.access_token;
      const { data: userData } = await client.auth.getUser();
      if (!userData.user) { window.location.replace("./?signin=required#customer-portal"); return; }
      await loadOrders();
    } catch (error) { say(error.message || "অ্যাডমিন পেজ খোলা যায়নি।", true); }
  }
  refreshButton.addEventListener("click", loadOrders);
  logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    const { error } = await client.auth.signOut();
    if (error) { say(error.message, true); logoutButton.disabled = false; return; }
    window.location.replace("./");
  });
  start();
})();