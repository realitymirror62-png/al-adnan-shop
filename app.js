(() => {
  const body = document.body;
  const langButton = document.querySelector(".language-switch");
  const langLabel = langButton?.querySelector("span");
  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".main-nav");

  function setLanguage(language) {
    const isBangla = language === "bn";
    document.documentElement.lang = isBangla ? "bn" : "en";
    body.classList.toggle("lang-bn", isBangla);
    document.querySelectorAll("[data-en][data-bn]").forEach((element) => {
      element.innerHTML = isBangla ? element.dataset.bn : element.dataset.en;
    });
    if (langLabel) langLabel.textContent = isBangla ? "EN" : "বাংলা";
    if (langButton) {
      langButton.setAttribute("aria-pressed", String(isBangla));
      langButton.setAttribute("aria-label", isBangla ? "Switch to English" : "বাংলায় পরিবর্তন করুন");
    }
    try { localStorage.setItem("alAdnanLanguage", language); } catch (_) {}
  }

  langButton?.addEventListener("click", () => {
    setLanguage(document.documentElement.lang === "bn" ? "en" : "bn");
  });

  menuButton?.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  });

  nav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuButton?.setAttribute("aria-expanded", "false");
  }));

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  try {
    const savedLanguage = localStorage.getItem("alAdnanLanguage");
    if (savedLanguage === "bn") setLanguage("bn");
  } catch (_) {}
})();