(() => {
  const body=document.body, langButton=document.querySelector(".language-switch");
  const menuButton=document.querySelector(".menu-toggle"), nav=document.querySelector(".nav");
  function setLanguage(lang){
    const bn=lang==="bn";document.documentElement.lang=bn?"bn":"en";body.classList.toggle("lang-bn",bn);
    document.querySelectorAll("[data-en][data-bn]").forEach(el=>{el.innerHTML=bn?el.dataset.bn:el.dataset.en;});
    if(langButton){langButton.textContent=bn?"EN":"বাংলা";langButton.setAttribute("aria-label",bn?"Switch to English":"বাংলায় পরিবর্তন করুন");}
    try{localStorage.setItem("alAdnanLanguage",lang);}catch(_){}
  }
  langButton?.addEventListener("click",()=>setLanguage(document.documentElement.lang==="bn"?"en":"bn"));
  menuButton?.addEventListener("click",()=>{const open=nav.classList.toggle("open");menuButton.setAttribute("aria-expanded",String(open));menuButton.setAttribute("aria-label",open?"মেনু বন্ধ করুন":"মেনু খুলুন");});
  nav?.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{nav.classList.remove("open");menuButton?.setAttribute("aria-expanded","false");}));
  const year=document.getElementById("year");if(year)year.textContent=new Date().getFullYear();
  try{if(localStorage.getItem("alAdnanLanguage")==="en")setLanguage("en");}catch(_){}
})();