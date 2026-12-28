(() => {
  "use strict";
  const SUPABASE_URL = "https://petfwpyhgtbsbmhdnmsv.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_SBrShmrl_HjKanTftUIrHw_wXxqSNJJ";
  const modal = document.getElementById("account-modal");
  if (!modal) return;
  const message = document.getElementById("account-message");
  const signupForm = document.getElementById("signup-form");
  const loginForm = document.getElementById("login-form");
  const resetForm = document.getElementById("reset-form");
  const updatePasswordForm = document.getElementById("update-password-form");
  const sessionBox = document.getElementById("account-session");
  const userLabel = document.getElementById("account-user");
  let client = null;
  let activeTab = "signup";

  function showMessage(text, error = false) {
    message.textContent = text;
    message.classList.toggle("is-error", error);
  }
  function setTab(tab) {
    activeTab = tab;
    signupForm.hidden = tab !== "signup";
    loginForm.hidden = tab !== "login";
    resetForm.hidden = tab !== "reset";
    updatePasswordForm.hidden = tab !== "update";
    sessionBox.hidden = true;
    modal.querySelectorAll("[data-account-tab]").forEach(button => {
      button.classList.toggle("active", button.dataset.accountTab === tab);
    });
    showMessage("");
  }
  function openModal(tab = "signup") {
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("account-lock");
    setTab(tab);
    if (client) refreshSession();
  }
  function closeModal() {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("account-lock");
  }
  function getClient() {
    if (!window.supabase?.createClient) throw new Error("অ্যাকাউন্ট সেবা লোড হয়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।");
    if (!client) client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    return client;
  }
  async function refreshSession() {
    try {
      const { data, error } = await getClient().auth.getSession();
      if (error) throw error;
      if (data.session?.user) {
        signupForm.hidden = loginForm.hidden = resetForm.hidden = updatePasswordForm.hidden = true;
        sessionBox.hidden = false;
        userLabel.textContent = "লগইন করা আছে: " + data.session.user.email;
      }
    } catch (error) { showMessage(error.message || "অ্যাকাউন্ট তথ্য পাওয়া যায়নি।", true); }
  }
  modal.querySelectorAll("[data-account-open]").forEach(button => button.addEventListener("click", () => openModal(button.dataset.accountOpen)));
  modal.querySelectorAll("[data-account-tab]").forEach(button => button.addEventListener("click", () => setTab(button.dataset.accountTab)));
  document.querySelectorAll("[data-account-open]").forEach(button => button.addEventListener("click", () => openModal(button.dataset.accountOpen)));
  modal.querySelector(".account-close").addEventListener("click", closeModal);
  modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && modal.classList.contains("is-open")) closeModal(); });

  signupForm.addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(signupForm);
    const full_name = String(data.get("full_name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const password = String(data.get("password") || "");
    const submit = signupForm.querySelector('[type="submit"]');
    submit.disabled = true; showMessage("অ্যাকাউন্ট তৈরি হচ্ছে…");
    try {
      const { data: result, error } = await getClient().auth.signUp({
        email, password, options: { emailRedirectTo: window.location.origin + "/account.html", data: { full_name } }
      });
      if (error) throw error;
      if (result.session) {
        showMessage("অ্যাকাউন্ট তৈরি হয়েছে। Dashboard-এ নেওয়া হচ্ছে…");
        window.location.assign("./account.html");
      } else {
        showMessage("অ্যাকাউন্ট তৈরি হয়েছে। ইমেইলে পাঠানো confirmation link খুলে ইমেইল নিশ্চিত করুন।");
        signupForm.reset();
      }
    } catch (error) { showMessage(error.message || "অ্যাকাউন্ট তৈরি করা যায়নি।", true); }
    finally { submit.disabled = false; }
  });

  loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(loginForm);
    const submit = loginForm.querySelector('[type="submit"]');
    submit.disabled = true; showMessage("লগইন হচ্ছে…");
    try {
      const { error } = await getClient().auth.signInWithPassword({
        email: String(data.get("email") || "").trim(), password: String(data.get("password") || "")
      });
      if (error) throw error;
      showMessage("সফলভাবে লগইন হয়েছে। Dashboard-এ নেওয়া হচ্ছে…");
      window.location.assign("./account.html");
    } catch (error) { showMessage(error.message || "লগইন করা যায়নি।", true); }
    finally { submit.disabled = false; }
  });

  resetForm.addEventListener("submit", async event => {
    event.preventDefault();
    const email = String(new FormData(resetForm).get("email") || "").trim();
    const submit = resetForm.querySelector('[type="submit"]');
    submit.disabled = true; showMessage("রিসেট লিংক পাঠানো হচ্ছে…");
    try {
      const { error } = await getClient().auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + "/account.html" });
      if (error) throw error;
      showMessage("ইমেইল দেওয়া থাকলে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।");
    } catch (error) { showMessage(error.message || "রিসেট লিংক পাঠানো যায়নি।", true); }
    finally { submit.disabled = false; }
  });


  updatePasswordForm.addEventListener("submit", async event => {
    event.preventDefault();
    const password = String(new FormData(updatePasswordForm).get("password") || "");
    const submit = updatePasswordForm.querySelector('[type="submit"]');
    submit.disabled = true; showMessage("নতুন পাসওয়ার্ড সংরক্ষণ হচ্ছে…");
    try {
      const { error } = await getClient().auth.updateUser({ password });
      if (error) throw error;
      updatePasswordForm.reset();
      setTab("login");
      showMessage("পাসওয়ার্ড পরিবর্তন হয়েছে। এখন নতুন পাসওয়ার্ড দিয়ে লগইন করুন।");
      const cleanUrl = window.location.pathname + window.location.search;
      window.history.replaceState({}, document.title, cleanUrl);
    } catch (error) { showMessage(error.message || "পাসওয়ার্ড পরিবর্তন করা যায়নি।", true); }
    finally { submit.disabled = false; }
  });

  document.getElementById("account-logout").addEventListener("click", async () => {
    try {
      const { error } = await getClient().auth.signOut();
      if (error) throw error;
      setTab("login"); showMessage("আপনি লগআউট করেছেন।");
    } catch (error) { showMessage(error.message || "লগআউট করা যায়নি।", true); }
  });

  try {
    const url = new URL(window.location.href);
    if (url.hash.includes("type=recovery")) {
      openModal("update");
      showMessage("নতুন পাসওয়ার্ড সেট করুন।");
    }
  } catch (_) {}
})();