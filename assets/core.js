/* لمحة — الأدوات المشتركة: الربط بـ Supabase، الدخول، والواجهة */
(function () {
  "use strict";
  const CFG = window.LAMHA_CONFIG || {};
  const L = (window.Lamha = {});
  L.NAME = "لمحة";
  L.cfg = CFG;
  L.demo = !(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);

  L.STATES = ["الخرطوم", "الجزيرة", "نهر النيل", "الشمالية", "البحر الأحمر", "كسلا", "القضارف", "سنار",
    "النيل الأبيض", "النيل الأزرق", "شمال كردفان", "جنوب كردفان", "غرب كردفان", "شمال دارفور",
    "جنوب دارفور", "شرق دارفور", "غرب دارفور", "وسط دارفور"];

  /* ---------------- أدوات صغيرة ---------------- */
  L.$ = (s, r = document) => r.querySelector(s);
  L.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  L.esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  L.usd = (micros, digits) => {
    const v = Number(micros || 0) / 1e6;
    const d = digits ?? (Math.abs(v) < 0.1 && v !== 0 ? 4 : 2);
    return "$" + v.toFixed(d);
  };
  L.int = (n) => Number(n || 0).toLocaleString("en-US");
  L.date = (d) => d ? new Date(d).toLocaleDateString("ar-SD-u-nu-latn", { day: "numeric", month: "short" }) : "";
  L.dateTime = (d) => d ? new Date(d).toLocaleString("ar-SD-u-nu-latn", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";
  L.dayName = (d) => new Date(d + "T12:00:00").toLocaleDateString("ar-SD", { weekday: "short" });
  L.param = (k) => new URLSearchParams(location.search).get(k);
  L.sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  L.ICONS = {
    menu: '<path d="M4 7h16M4 12h16M4 17h10" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>',
    home: '<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/>',
    chart: '<path d="M5 20V10M12 20V4M19 20v-7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
    wallet: '<path d="M4 7a2 2 0 0 1 2-2h11v4M4 7v10a2 2 0 0 0 2 2h14V9H6a2 2 0 0 1-2-2z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/><circle cx="16" cy="14" r="1.4" fill="currentColor"/>',
    gear: '<circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    users: '<circle cx="9" cy="9" r="3.2" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5M15.5 6.2a3 3 0 0 1 0 5.6M17.5 14.8c1.5.6 2.6 2 3 4.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/>',
    info: '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    coins: '<ellipse cx="9" cy="7" rx="6" ry="2.6" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M3 7v5c0 1.4 2.7 2.6 6 2.6s6-1.2 6-2.6V7M9 17.2c.9 1.1 3.2 1.8 6 1.8 3.3 0 6-1.2 6-2.6v-5c0-1.2-2-2.2-4.6-2.5" stroke="currentColor" stroke-width="1.8" fill="none"/>',
    shield: '<path d="M12 3l7 3v5c0 5-3.2 8.3-7 10-3.8-1.7-7-5-7-10V6z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/><path d="M9 12l2 2 4-4" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
    megaphone: '<path d="M4 10v4h3l8 4V6l-8 4zM18 9.5a3.5 3.5 0 0 1 0 5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M7 14l1.5 5h2.5l-1-4.4" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/>',
    plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    out: '<path d="M14 5h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h9" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/>',
    sun: '<circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" stroke="currentColor" stroke-width="1.8" fill="none"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.8" fill="none"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
    gift: '<rect x="4" y="9" width="16" height="11" rx="1.5" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M3 9h18M12 9v11M12 9c-2-4-6-4-6-1.5S10 9 12 9zm0 0c2-4 6-4 6-1.5S14 9 12 9z" stroke="currentColor" stroke-width="1.8" fill="none"/>',
    clock: '<circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M12 7.5V12l3 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/>',
    inbox: '<path d="M4 13l2.5-7h11L20 13v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 13h4.5l1 2h5l1-2H20" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
    doc: '<path d="M7 3h7l4 4v14H7zM14 3v4h4M9.5 12h6M9.5 16h6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/>'
  };
  L.icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${L.ICONS[n] || ""}</svg>`;

  /* ---------------- رسائل الأخطاء ---------------- */
  const ERR = {
    LM_AUTH: "سجّل دخولك أول.",
    LM_INVITE_REQUIRED: "التسجيل كمشاهد محتاج رابط دعوة. اطلب الرابط من صاحب دعوة.",
    LM_DAILY_CAP: "خلصت إعلانات الليلة. تعال بكرة.",
    LM_DEVICE_CAP: "الجهاز ده وصل حد الإعلانات اليومي.",
    LM_NETWORK_CAP: "الشبكة دي وصلت حدها اليومي. جرّب بكرة.",
    LM_AD_UNAVAILABLE: "الإعلان ده ما متاح هسه.",
    LM_ALREADY_VIEWED: "شفت الإعلان ده الليلة.",
    LM_TOO_EARLY: "لسه الوقت ما كمل.",
    LM_BAD_SESSION: "المشاهدة دي انتهت. ارجع للرئيسية.",
    LM_SUSPENDED: "الحساب موقوف. تواصل مع الدعم.",
    LM_LOW_TRUST: "حسابك تحت المراجعة، فالسحب موقوف مؤقتا.",
    LM_NO_PAYOUT: "حدّد طريقة السحب أول.",
    LM_PENDING_WITHDRAWAL: "عندك طلب سحب لسه تحت المراجعة.",
    LM_BELOW_MIN: "رصيدك المتاح أقل من حد السحب.",
    LM_BAD_ADDRESS: "العنوان ده ما صحيح. راجع الأرقام والحروف.",
    LM_ADDRESS_TAKEN: "العنوان ده مربوط بحساب تاني.",
    LM_BAD_METHOD: "طريقة الدفع ما معروفة.",
    LM_NOT_ADVERTISER: "الحساب ده ما حساب معلن.",
    LM_BAD_OPTIONS: "الخيارات لازم تكون من 2 لحدي 4.",
    LM_BAD_LINK: "الرابط لازم يبدأ بـ https://",
    LM_BAD_PACKAGE: "اختار باقة.",
    LM_NOT_FOUND: "ما لقينا العنصر ده.",
    LM_LOCKED: "الحملة دي ما بتتعدل في حالتها الحالية.",
    LM_DUPLICATE_REFERENCE: "رقم العملية ده اتسجل قبل كده.",
    LM_NOT_ADMIN: "الحساب ده ما عنده صلاحية الإدارة.",
    LM_NO_CONFIRMED_PAYMENT: "أكّد دفعة الحملة أول، أو فعّلها كحملة مجانية.",
    LM_REF_REQUIRED: "اكتب رقم عملية التحويل.",
    "Invalid login credentials": "الإيميل أو كلمة السر غلط.",
    "Email not confirmed": "أكّد إيميلك أول من الرسالة الوصلتك.",
    "User already registered": "الإيميل ده مسجّل. سجّل دخول.",
    "Database error saving new user": "التسجيل كمشاهد محتاج رابط دعوة صالح.",
    "Failed to fetch": "ما في اتصال بالإنترنت. جرّب تاني."
  };
  L.errText = (e) => {
    const m = String((e && (e.message || e.error_description || e)) || "");
    for (const k in ERR) if (m.includes(k)) return ERR[k];
    if (/password/i.test(m) && /6|short|least/i.test(m)) return "كلمة السر لازم تكون 8 حروف على الأقل.";
    return "حصلت مشكلة: " + m.slice(0, 120);
  };

  /* ---------------- الواجهة ---------------- */
  L.toast = (msg, kind) => {
    let box = L.$(".toasts");
    if (!box) { box = document.createElement("div"); box.className = "toasts"; box.setAttribute("role", "status"); document.body.appendChild(box); }
    const t = document.createElement("div");
    t.className = "toast " + (kind || "");
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => { t.style.transition = "opacity .3s"; t.style.opacity = "0"; setTimeout(() => t.remove(), 320); }, 3200);
  };
  L.fail = (e) => L.toast(L.errText(e), "bad");

  L.sheet = (html, onMount) => {
    const w = document.createElement("div");
    w.className = "sheet-wrap";
    w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
    const close = () => { w.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    w.addEventListener("click", (e) => { if (e.target === w || e.target.closest("[data-close]")) close(); });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(w);
    const first = w.querySelector("input,select,textarea,button:not([data-close])");
    if (first) setTimeout(() => first.focus(), 60);
    if (onMount) onMount(w.querySelector(".sheet"), close);
    return close;
  };

  L.confirm = (title, body, okText, danger) => new Promise((res) => {
    L.sheet(`<h2>${L.esc(title)}</h2><p class="muted">${L.esc(body)}</p>
      <div class="row" style="margin-top:16px"><button class="btn ${danger ? "warn" : ""}" data-ok>${L.esc(okText)}</button><button class="btn ghost" data-close>رجوع</button></div>`,
    (s, close) => {
      s.querySelector("[data-ok]").onclick = () => { close(); res(true); };
      s.closest(".sheet-wrap").addEventListener("click", (e) => { if (e.target.closest("[data-close]") || e.target.classList.contains("sheet-wrap")) res(false); });
    });
  });

  L.prompt = (title, label, okText, opts = {}) => new Promise((res) => {
    L.sheet(`<h2>${L.esc(title)}</h2>${opts.body ? `<p class="muted">${L.esc(opts.body)}</p>` : ""}
      <label class="field"><span>${L.esc(label)}</span><input class="input ${opts.ltr ? "ltr" : ""}" data-v value="${L.esc(opts.value || "")}"></label>
      <div class="row"><button class="btn ${opts.danger ? "warn" : ""}" data-ok>${L.esc(okText)}</button><button class="btn ghost" data-close>رجوع</button></div>`,
    (s, close) => {
      const inp = s.querySelector("[data-v]");
      const go = () => { if (opts.required && !inp.value.trim()) { inp.focus(); return; } close(); res(inp.value.trim()); };
      s.querySelector("[data-ok]").onclick = go;
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
      s.closest(".sheet-wrap").addEventListener("click", (e) => { if (e.target.closest("[data-close]") || e.target.classList.contains("sheet-wrap")) res(null); });
    });
  });

  L.copy = async (text) => {
    try { await navigator.clipboard.writeText(text); L.toast("اتنسخ", "ok"); }
    catch { L.toast("ما قدرنا ننسخ. انسخه يدويا.", "bad"); }
  };

  L.countUp = (el, toMicros, ms = 900) => {
    const from = Number(el.dataset.v || 0);
    const to = Number(toMicros || 0);
    el.dataset.v = to;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || from === to) { el.textContent = L.usd(to); return; }
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = L.usd(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // عملة ذهبية بتطير لعداد الرصيد (لحظة الاحتفال الوحيدة في الموقع)
  L.coinFly = (fromEl, toEl) => {
    if (!fromEl || !toEl || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
    for (let i = 0; i < 6; i++) {
      const c = document.createElement("i");
      c.className = "coin";
      c.style.left = a.left + a.width / 2 - 13 + "px";
      c.style.top = a.top + a.height / 2 - 13 + "px";
      document.body.appendChild(c);
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      c.animate([
        { transform: "translate(0,0) scale(.6)", opacity: 0 },
        { transform: `translate(${dx * .3 + (i - 3) * 14}px, ${dy * .3 - 60}px) scale(1)`, opacity: 1, offset: .35 },
        { transform: `translate(${dx}px, ${dy}px) scale(.5)`, opacity: .2 }
      ], { duration: 900 + i * 70, easing: "cubic-bezier(.4,.1,.3,1)" }).onfinish = () => c.remove();
    }
  };

  L.theme = {
    get: () => localStorage.getItem("lamha-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
    apply() { document.documentElement.dataset.theme = this.get(); },
    toggle() { localStorage.setItem("lamha-theme", this.get() === "dark" ? "light" : "dark"); this.apply(); }
  };
  L.theme.apply();

  L.drawer = {
    open() { L.$(".drawer").classList.add("on"); L.$(".scrim").classList.add("on"); L.$(".drawer .navlink")?.focus(); },
    close() { L.$(".drawer")?.classList.remove("on"); L.$(".scrim")?.classList.remove("on"); }
  };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") L.drawer.close(); });

  L.bars = (days, key, alt) => {
    const max = Math.max(1, ...days.map((d) => Number(d[key] || 0)));
    return `<div class="chart">${days.map((d, i) => `<div class="col ${alt ? "alt" : ""}" title="${L.esc(d.day)}: ${L.esc(d[key])}">
      <i style="height:${Math.max(2, (Number(d[key] || 0) / max) * 100)}%;animation-delay:${i * 55}ms"></i><small>${L.esc(d.label ?? L.dayName(d.day))}</small></div>`).join("")}</div>`;
  };

  L.statusChip = (s) => {
    const m = {
      pending_payment: ["بانتظار الدفع", "gold"], pending_review: ["تحت المراجعة", "gold"], active: ["شغّالة", "ok"],
      paused: ["موقوفة مؤقتا", ""], completed: ["اكتملت", "brand"], rejected: ["مرفوضة", "bad"],
      pending: ["تحت المراجعة", "gold"], confirmed: ["مؤكدة", "ok"], paid: ["اتدفع", "ok"]
    }[s] || [s, ""];
    return `<span class="chip ${m[1]}">${m[0]}</span>`;
  };

  if (L.demo) {
    document.addEventListener("DOMContentLoaded", () => {
      const r = document.createElement("div");
      r.className = "demo-ribbon";
      r.innerHTML = "<b>وضع التجربة:</b> البيانات وهمية ومحفوظة في متصفحك بس. اربط Supabase في config.js عشان يشتغل فعلا.";
      document.body.prepend(r);
    });
  }

  /* ---------------- بصمة الجهاز ---------------- */
  L.fingerprint = async () => {
    if (L._fp) return L._fp;
    try {
      const FP = await import("https://cdn.jsdelivr.net/npm/@fingerprintjs/fingerprintjs@5.3.0/+esm");
      const agent = await FP.load();
      L._fp = (await agent.get()).visitorId;
    } catch {
      let id = localStorage.getItem("lamha-device");
      if (!id) { id = "ls-" + crypto.randomUUID(); localStorage.setItem("lamha-device", id); }
      L._fp = id;
    }
    return L._fp;
  };

  /* ---------------- Cloudflare Turnstile (اختياري) ---------------- */
  L.turnstile = {
    enabled: !!CFG.TURNSTILE_SITE_KEY && !L.demo,
    token: null,
    async mount(el) {
      if (!this.enabled || !el) return;
      if (!window.turnstile) {
        await new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
      }
      el.innerHTML = "";
      window.turnstile.render(el, { sitekey: CFG.TURNSTILE_SITE_KEY, language: "ar", callback: (t) => (this.token = t), "expired-callback": () => (this.token = null) });
    },
    reset() { this.token = null; try { window.turnstile && window.turnstile.reset(); } catch {} }
  };

  /* ---------------- واجهة البيانات (Supabase) ---------------- */
  function liveApi() {
    const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: true, detectSessionInUrl: true } });
    const ok = ({ data, error }) => { if (error) throw error; return data; };
    const rpc = async (fn, args) => ok(await sb.rpc(fn, args || {}));
    const site = CFG.SITE_URL || location.origin + location.pathname.replace(/[^/]*$/, "");
    return {
      sb, mode: "live",
      async session() { return ok(await sb.auth.getSession()).session; },
      onAuth(cb) { sb.auth.onAuthStateChange((ev, s) => cb(ev, s)); },
      async signUp({ email, password, meta, page }) {
        const r = ok(await sb.auth.signUp({ email, password, options: { data: meta, emailRedirectTo: site + (page || ""), captchaToken: L.turnstile.token || undefined } }));
        return { needsConfirm: !r.session };
      },
      async signIn({ email, password }) { return ok(await sb.auth.signInWithPassword({ email, password, options: { captchaToken: L.turnstile.token || undefined } })); },
      async signOut() { await sb.auth.signOut(); },
      async resetPassword(email, page) { return ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: site + (page || ""), captchaToken: L.turnstile.token || undefined })); },
      async updatePassword(password) { return ok(await sb.auth.updateUser({ password })); },
      checkInvite: (code) => rpc("check_invite", { p_code: code }),
      publicStats: () => rpc("public_stats"),
      async packages() { return ok(await sb.from("packages").select("*").order("sort")); },
      async settings() { return ok(await sb.from("app_settings").select("*").single()); },
      // المشاهد
      dashboard: () => rpc("my_dashboard"),
      listAds: () => rpc("list_ads"),
      startView: (id, fp) => rpc("start_view", { p_campaign: id, p_fp: fp }),
      getQuestion: (sid) => rpc("get_question", { p_session: sid }),
      completeView: (sid, a) => rpc("complete_view", { p_session: sid, p_answer: a }),
      recordClick: (sid) => rpc("record_click", { p_session: sid }),
      requestWithdrawal: () => rpc("request_withdrawal"),
      setPayout: (m, a, n) => rpc("set_payout", { p_method: m, p_address: a, p_name: n }),
      updateProfile: (p) => rpc("update_my_profile", { p }),
      registerDevice: (fp) => rpc("register_device", { p_fp: fp }),
      async myWithdrawals() { return ok(await sb.from("withdrawals").select("*").order("created_at", { ascending: false }).limit(30)); },
      async myLedger() { return ok(await sb.from("ledger").select("*").order("id", { ascending: false }).limit(40)); },
      // المعلن
      async myCampaigns() { return ok(await sb.from("campaigns").select("*").order("created_at", { ascending: false })); },
      async campaignPayments(id) { return ok(await sb.from("payments_in").select("*").eq("campaign_id", id).order("created_at", { ascending: false })); },
      saveCampaign: (p) => rpc("save_campaign", { p }),
      submitPayment: (id, method, usd, sdg, ref) => rpc("submit_payment", { p_campaign: id, p_method: method, p_amount_usd: usd, p_amount_sdg: sdg, p_reference: ref }),
      setPaused: (id, b) => rpc("set_campaign_paused", { p_campaign: id, p_paused: b }),
      campaignStats: (id) => rpc("campaign_daily_stats", { p_campaign: id }),
      async uploadMedia(file) {
        const uid = (await this.session()).user.id;
        const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
        const path = `${uid}/${Date.now()}.${ext}`;
        ok(await sb.storage.from("ad-media").upload(path, file, { cacheControl: "31536000", upsert: false }));
        return sb.storage.from("ad-media").getPublicUrl(path).data.publicUrl;
      },
      // الإدارة
      isAdmin: () => rpc("is_admin"),
      adminOverview: () => rpc("admin_overview"),
      async adminCampaigns(statuses) {
        return ok(await sb.from("campaigns").select("*, advertiser:profiles!campaigns_advertiser_id_fkey(full_name,business_name,email,phone), payments:payments_in(*)")
          .in("status", statuses).order("created_at", { ascending: false }).limit(100));
      },
      async adminWithdrawals(status) {
        return ok(await sb.from("withdrawals").select("*, user:profiles!withdrawals_user_id_fkey(full_name,email,trust_score,phone)")
          .eq("status", status).order("created_at", { ascending: status === "pending" }).limit(200));
      },
      adminApprove: (id, free) => rpc("admin_approve_campaign", { p_campaign: id, p_free: !!free }),
      adminReject: (id, reason) => rpc("admin_reject_campaign", { p_campaign: id, p_reason: reason }),
      adminConfirmPayment: (id, yes, note) => rpc("admin_confirm_payment", { p_payment: id, p_confirm: yes, p_note: note || null }),
      adminMarkWithdrawal: (id, paid, ref, note) => rpc("admin_mark_withdrawal", { p_withdrawal: id, p_paid: paid, p_ref: ref || null, p_note: note || null }),
      adminSuspicious: () => rpc("admin_suspicious"),
      adminSetUser: (id, status, trust) => rpc("admin_set_user", { p_user: id, p_status: status, p_trust: trust }),
      adminVoidUser: (id, reason) => rpc("admin_void_user", { p_user: id, p_reason: reason }),
      adminUpdateSettings: (p) => rpc("admin_update_settings", { p })
    };
  }

  L.ready = (async () => {
    if (L.demo) {
      await new Promise((res) => { const s = document.createElement("script"); s.src = "assets/demo.js"; s.onload = res; document.head.appendChild(s); });
      L.api = window.LamhaDemoApi();
    } else {
      L.api = liveApi();
    }
    return L.api;
  })();

  /* ---------------- شاشة الدخول والتسجيل ---------------- */
  // opts: { role: 'viewer'|'advertiser'|'admin', page: 'index.html', intro: html }
  L.renderAuth = (root, opts) => {
    const ref = (L.param("ref") || localStorage.getItem("lamha-ref") || "").toUpperCase();
    if (L.param("ref")) localStorage.setItem("lamha-ref", ref);
    let mode = opts.startWith || (ref && opts.role === "viewer" ? "signup" : "login");
    const canSignup = opts.role !== "admin";
    const draw = () => {
      root.innerHTML = `
      <div class="panel" id="auth">
        ${canSignup ? `<div class="seg" role="group" aria-label="نوع الدخول" style="margin-bottom:16px">
          <button type="button" data-m="login" aria-pressed="${mode === "login"}">دخول</button>
          <button type="button" data-m="signup" aria-pressed="${mode === "signup"}">حساب جديد</button></div>` : ""}
        <form novalidate>
          ${mode === "signup" ? `
            <label class="field"><span>اسمك الكامل</span><input class="input" name="full_name" required autocomplete="name" maxlength="80"></label>
            ${opts.role === "advertiser" ? `<label class="field"><span>اسم المحل أو الشركة</span><input class="input" name="business_name" required maxlength="80"></label>
              <label class="field"><span>رقم واتساب للتواصل</span><input class="input ltr" name="phone" inputmode="tel" placeholder="+249" maxlength="20"></label>` : `
              <label class="field"><span>ولايتك</span><select class="input" name="state" required><option value="">اختار</option>${L.STATES.map((s) => `<option>${s}</option>`).join("")}</select>
                <span class="hint">بنعرض ليك إعلانات محلات ولايتك.</span></label>
              <label class="field"><span>كود الدعوة</span><input class="input ltr" name="ref" value="${L.esc(ref)}" maxlength="12" autocapitalize="characters"></label>`}
          ` : ""}
          <label class="field"><span>الإيميل</span><input class="input ltr" name="email" type="email" required autocomplete="email"></label>
          ${mode !== "reset" ? `<label class="field"><span>كلمة السر</span><input class="input ltr" name="password" type="password" required minlength="8" autocomplete="${mode === "signup" ? "new-password" : "current-password"}"></label>` : ""}
          ${mode === "signup" ? `<label class="row small muted" style="margin:-4px 0 14px;flex-wrap:nowrap;align-items:flex-start;gap:8px"><input type="checkbox" name="terms" required style="margin-top:6px">
             <span>قريت <a href="#" data-open="terms">الشروط والخصوصية</a> ووافقت عليها.</span></label>` : ""}
          <div class="ts"></div>
          <button class="btn block" type="submit">${mode === "login" ? "دخول" : mode === "signup" ? "إنشاء الحساب" : "أرسل رابط تغيير كلمة السر"}</button>
          ${mode === "login" ? `<button type="button" class="btn ghost block" style="margin-top:10px" data-m="reset">نسيت كلمة السر</button>` : ""}
          ${mode === "reset" ? `<button type="button" class="btn ghost block" style="margin-top:10px" data-m="login">رجوع للدخول</button>` : ""}
          <p class="msg small" style="margin-top:12px" aria-live="polite"></p>
        </form>
      </div>`;
      L.$$("[data-m]", root).forEach((b) => (b.onclick = () => { mode = b.dataset.m; draw(); }));
      L.$$("[data-open]", root).forEach((a) => (a.onclick = (e) => { e.preventDefault(); opts.onOpen && opts.onOpen(a.dataset.open); }));
      L.turnstile.mount(L.$(".ts", root));
      const form = L.$("form", root), msg = L.$(".msg", root);
      form.onsubmit = async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(form));
        const btn = L.$("button[type=submit]", form);
        msg.textContent = ""; msg.style.color = "";
        if (!/^\S+@\S+\.\S+$/.test(f.email || "")) { msg.textContent = "اكتب إيميل صحيح."; return; }
        if (mode !== "reset" && (f.password || "").length < 8) { msg.textContent = "كلمة السر لازم تكون 8 حروف على الأقل."; return; }
        if (mode === "signup") {
          if (!f.full_name?.trim()) { msg.textContent = "اكتب اسمك."; return; }
          if (opts.role === "advertiser" && !f.business_name?.trim()) { msg.textContent = "اكتب اسم المحل."; return; }
          if (opts.role === "viewer" && !f.state) { msg.textContent = "اختار ولايتك."; return; }
          if (!form.elements.namedItem("terms").checked) { msg.textContent = "لازم توافق على الشروط."; return; }
        }
        if (L.turnstile.enabled && !L.turnstile.token) { msg.textContent = "كمّل خطوة التحقق فوق الزر."; return; }
        btn.disabled = true;
        try {
          const api = await L.ready;
          if (mode === "login") {
            await api.signIn({ email: f.email.trim(), password: f.password });
          } else if (mode === "reset") {
            await api.resetPassword(f.email.trim(), opts.page);
            msg.style.color = "var(--nile)"; msg.textContent = "رسلنا ليك رابط في الإيميل. افتحه من نفس الجهاز.";
          } else {
            if (opts.role === "viewer") {
              const inv = await api.checkInvite(f.ref || "");
              if (inv.required && !inv.valid) { msg.textContent = L.errText("LM_INVITE_REQUIRED"); btn.disabled = false; return; }
            }
            const meta = { full_name: f.full_name.trim(), role: opts.role === "advertiser" ? "advertiser" : "viewer" };
            if (f.business_name) meta.business_name = f.business_name.trim();
            if (f.phone) meta.phone = f.phone.trim();
            if (f.state) meta.state = f.state;
            if (f.ref) meta.ref = f.ref.trim().toUpperCase();
            const r = await api.signUp({ email: f.email.trim(), password: f.password, meta, page: opts.page });
            if (r.needsConfirm) {
              root.innerHTML = `<div class="panel empty">${L.icon("inbox")}<h3>أكّد إيميلك</h3><p class="muted">رسلنا رسالة لـ <span class="num">${L.esc(f.email)}</span>. افتح الرابط فيها، وبعدين سجّل دخول.</p></div>`;
              return;
            }
          }
        } catch (err) { msg.textContent = L.errText(err); L.turnstile.reset(); }
        btn.disabled = false;
      };
    };
    draw();
  };

  L.recoveryForm = () => new Promise((res) => {
    L.sheet(`<h2>كلمة سر جديدة</h2><label class="field"><span>كلمة السر الجديدة</span><input class="input ltr" type="password" minlength="8" data-v autocomplete="new-password"></label>
      <button class="btn block" data-ok>حفظ كلمة السر</button>`, (s, close) => {
      s.querySelector("[data-ok]").onclick = async () => {
        const v = s.querySelector("[data-v]").value;
        if (v.length < 8) return L.toast("8 حروف على الأقل", "bad");
        try { await L.api.updatePassword(v); L.toast("اتحفظت كلمة السر", "ok"); close(); res(true); } catch (e) { L.fail(e); }
      };
    });
  });
})();
