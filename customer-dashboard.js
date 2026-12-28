(() => {
  "use strict";
  const SUPABASE_URL = "https://petfwpyhgtbsbmhdnmsv.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_SBrShmrl_HjKanTftUIrHw_wXxqSNJJ";
  const message = document.getElementById("dashboard-message");
  const form = document.getElementById("profile-form");
  const nameInput = document.getElementById("profile-name");
  const emailInput = document.getElementById("profile-email");
  const phoneInput = document.getElementById("profile-phone");
  const welcomeName = document.getElementById("welcome-name");
  const orderForm = document.getElementById("order-form");
  const orderMessage = document.getElementById("order-message");
  const ordersList = document.getElementById("orders-list");
  let client;
  const say = (text, error = false) => { message.textContent = text; message.classList.toggle("is-error", error); };
  async function start() {
    try {
      if (!window.supabase?.createClient) throw new Error("অ্যাকাউন্ট সেবা লোড হয়নি। পেজটি আবার খুলুন।");
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
      const { data: auth, error: authError } = await client.auth.getUser();
      if (authError || !auth.user) {
        window.location.replace("./?signin=required#customer-portal");
        return;
      }
      const user = auth.user;
      emailInput.value = user.email || "";
      const { data: profile, error } = await client.from("profiles").select("full_name, phone").eq("id", user.id).maybeSingle();
      if (error) throw error;
      const fullName = profile?.full_name || user.user_metadata?.full_name || "";
      nameInput.value = fullName;
      phoneInput.value = profile?.phone || "";
      welcomeName.textContent = fullName || user.email || "Customer";
      await loadOrders();
    } catch (error) {
      say(error.message || "প্রোফাইল তথ্য লোড করা যায়নি।", true);
    }
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true; say("তথ্য সংরক্ষণ হচ্ছে…");
    try {
      const { data: auth, error: authError } = await client.auth.getUser();
      if (authError || !auth.user) throw new Error("সেশন শেষ হয়েছে। আবার লগইন করুন।");
      const full_name = nameInput.value.trim();
      const phone = phoneInput.value.trim();
      if (!full_name) throw new Error("আপনার পূর্ণ নাম লিখুন।");
      const { error } = await client.from("profiles").upsert(
        { id: auth.user.id, full_name, phone, updated_at: new Date().toISOString() },
        { onConflict: "id" }
      );
      if (error) throw error;
      await client.auth.updateUser({ data: { full_name } });
      welcomeName.textContent = full_name;
      say("আপনার প্রোফাইল সফলভাবে আপডেট হয়েছে।");
    } catch (error) {
      say(error.message || "পরিবর্তন সংরক্ষণ করা যায়নি।", true);
    } finally { submit.disabled = false; }
  });

  const orderStatusLabels = {
    pending: "অনুরোধ গ্রহণ করা হয়েছে",
    in_progress: "কাজ চলছে",
    completed: "সম্পন্ন",
    cancelled: "বাতিল"
  };
  async function loadOrders() {
    if (!ordersList) return;
    const { data, error } = await client.from("orders")
      .select("id, order_number, service_name, description, amount, currency, status, created_at")
      .order("created_at", { ascending: false });
    if (error) {
      ordersList.textContent = "অর্ডার তালিকা লোড করা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।";
      return;
    }
    ordersList.replaceChildren();
    if (!data?.length) {
      const empty = document.createElement("p");
      empty.className = "dashboard-note";
      empty.textContent = "এখনো কোনো অর্ডার অনুরোধ পাঠানো হয়নি।";
      ordersList.append(empty);
      return;
    }
    data.forEach(order => {
      const item = document.createElement("article");
      item.className = "order-item";
      const top = document.createElement("div");
      top.className = "order-item-top";
      const number = document.createElement("strong");
      number.textContent = order.order_number;
      const status = document.createElement("span");
      status.className = "order-status";
      status.textContent = orderStatusLabels[order.status] || "অবস্থা আপডেট হচ্ছে";
      top.append(number, status);
      const service = document.createElement("h4");
      service.textContent = order.service_name;
      const description = document.createElement("p");
      description.textContent = order.description;
      const meta = document.createElement("small");
      meta.textContent = new Date(order.created_at).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" }) +
        " · " + (order.amount == null ? "মূল্য আলোচনা সাপেক্ষে" : Number(order.amount).toLocaleString("bn-BD") + " " + (order.currency || "BDT"));
      item.append(top, service, description, meta);
      ordersList.append(item);
    });
  }

  orderForm?.addEventListener("submit", async event => {
    event.preventDefault();
    const submit = orderForm.querySelector('[type="submit"]');
    const service_name = document.getElementById("order-service").value;
    const description = document.getElementById("order-description").value.trim();
    submit.disabled = true;
    orderMessage.textContent = "আপনার অনুরোধ পাঠানো হচ্ছে…";
    orderMessage.classList.remove("is-error");
    try {
      const { data: sessionData, error: sessionError } = await client.auth.getSession();
      if (sessionError || !sessionData.session?.access_token) throw new Error("সেশন শেষ হয়েছে। আবার লগইন করুন।");
      const response = await fetch("/.netlify/functions/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + sessionData.session.access_token
        },
        body: JSON.stringify({ service_name, description })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "অর্ডার অনুরোধ পাঠানো যায়নি।");
      orderForm.reset();
      orderMessage.textContent = "অনুরোধ পাঠানো হয়েছে। আপনার অর্ডার নম্বর: " + result.order.order_number;
      await loadOrders();
    } catch (error) {
      orderMessage.textContent = error.message || "অনুরোধ পাঠানো যায়নি।";
      orderMessage.classList.add("is-error");
    } finally {
      submit.disabled = false;
    }
  });

  document.getElementById("dashboard-logout").addEventListener("click", async () => {
    const button = document.getElementById("dashboard-logout");
    button.disabled = true;
    try {
      const { error } = await client.auth.signOut();
      if (error) throw error;
      window.location.replace("./");
    } catch (error) { say(error.message || "লগআউট করা যায়নি।", true); button.disabled = false; }
  });
  start();
})();