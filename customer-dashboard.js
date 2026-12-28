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