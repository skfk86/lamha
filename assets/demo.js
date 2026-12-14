/* لمحة — وضع التجربة: نفس واجهة البيانات، بس كلها وهمية داخل المتصفح.
   بيشتغل تلقائيا لما config.js يكون فاضي. ما بيتصل بأي سيرفر. */
window.LamhaDemoApi = function () {
  "use strict";
  const KEY = "lamha-demo-v1";
  const now = () => new Date().toISOString();
  const today = () => new Date().toISOString().slice(0, 10);
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
  const page = (location.pathname.split("/").pop() || "index.html").replace(".html", "") || "index";
  const roleForPage = page === "advertiser" ? "advertiser" : page === "admin" ? "admin" : "viewer";
  const img = (hue, word) => "data:image/svg+xml;utf8," + encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 340'><rect width='600' height='340' fill='hsl(${hue},45%,38%)'/><circle cx='470' cy='80' r='120' fill='hsl(${hue},55%,52%)'/><text x='300' y='200' font-family='Tahoma' font-size='64' fill='white' text-anchor='middle'>${word}</text></svg>`);

  function seed() {
    const s = {
      settings: { daily_cap: 5, view_seconds: 15, price_per_view_micros: 4000, viewer_share_pct: 40, hold_days: 7, min_withdraw_usdt_micros: 2000000,
        min_withdraw_bankak_micros: 3000000, referral_bonus_micros: 100000, require_invite: true, sdg_per_usd: 2600, bankak_account: "1234567",
        bankak_name: "علي محمد", usdt_address: "TXYZabcdefghijkmnopqrstuvwxyz12345", usdt_network: "TRC20", support_whatsapp: "" },
      packages: [
        { id: "trial", name: "تجربة", views: 1000, price_micros: 4000000, extras: null, sort: 1, active: true },
        { id: "shop", name: "محل", views: 5000, price_micros: 25000000, extras: "نشرة في صفحة طقس السودان الذكي", sort: 2, active: true },
        { id: "company", name: "شركة", views: 25000, price_micros: 100000000, extras: "استهداف بالولاية وتقرير أسبوعي", sort: 3, active: true }],
      users: {}, campaigns: [], payments: [], sessions: [], ledger: [], withdrawals: []
    };
    const adv = { id: "adv-1", email: "shop@demo.sd", full_name: "أحمد", business_name: "عطور الواحة", role: "advertiser", phone: "+249912345678", state: "الخرطوم", trust_score: 80, status: "active", referral_code: "ADV001", correct_count: 0, wrong_count: 0, created_at: now() };
    s.users[adv.id] = adv;
    const mk = (title, body, hue, word, q, opts, ci, done, status) => ({
      id: uid(), code: "LM-" + Math.random().toString(36).slice(2, 7).toUpperCase(), advertiser_id: adv.id, title, body, media_url: img(hue, word),
      link_url: "https://wa.me/249912345678", question: q, options: opts, correct_index: ci, target_state: null, package_id: "trial",
      views_target: 1000, price_micros: 4000000, views_done: done, wrong_count: Math.round(done * .08), clicks: Math.round(done * .05),
      spent_micros: done * 4000, status, is_free: false, reject_reason: null, created_at: now(), approved_at: now(), advertiser: adv });
    s.campaigns.push(
      mk("عطور الواحة: تخفيض العيد", "كل عطور العود بخصم 20% لحدي آخر الشهر. التوصيل داخل الخرطوم مجانا.", 340, "عطور الواحة", "كم نسبة الخصم في الإعلان؟", ["10%", "20%", "50%"], 1, 412, "active"),
      mk("طاقة النيل الشمسية", "ألواح وبطاريات بضمان سنتين، والتركيب في نفس اليوم.", 160, "طاقة النيل", "كم مدة الضمان؟", ["سنة", "سنتين", "خمس سنين"], 1, 880, "active"),
      mk("مطعم أم درمان", "فول وطعمية وعصير كركدي بارد كل صباح من 7.", 25, "مطعم أم درمان", "من الساعة كم بيفتح المطعم؟", ["7", "9", "12"], 0, 130, "active"),
      mk("دورة برمجة للمبتدئين", "تعلّم HTML وCSS وJavaScript بالعربي في 8 أسابيع.", 200, "دورة برمجة", "كم أسبوع مدة الدورة؟", ["4", "8", "12"], 1, 77, "active"),
      mk("موبايلات الريان", "أحدث الأجهزة بأقساط على 6 شهور.", 260, "موبايلات الريان", "الأقساط على كم شهر؟", ["3", "6", "12"], 1, 950, "active"),
      mk("صالون النجمة", "حلاقة وتصفيف بأسعار الطلاب.", 290, "صالون النجمة", "الأسعار مناسبة لمنو؟", ["الطلاب", "الموظفين"], 0, 0, "pending_review"));
    s.payments.push({ id: uid(), campaign_id: s.campaigns[5].id, advertiser_id: adv.id, method: "bankak", amount_usd: 4, amount_sdg: 10400, reference: "20261214-88123", status: "pending", created_at: now() });
    // مشاهد تجريبي فيه بيانات أسبوع
    const v = { id: "viewer-1", email: "viewer@demo.sd", full_name: "محمد", role: "viewer", state: "الخرطوم", trust_score: 78, status: "active", referral_code: "MHD7K2", correct_count: 31, wrong_count: 2, created_at: now(), payout_method: null };
    s.users[v.id] = v;
    for (let d = 6; d >= 1; d--) {
      const day = new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
      const n = [3, 5, 4, 5, 2, 5][6 - d];
      for (let i = 0; i < n; i++) {
        s.sessions.push({ id: uid(), user_id: v.id, campaign_id: s.campaigns[i % 5].id, view_date: day, status: "credited", reward_micros: 1600, started_at: now() });
        s.ledger.push({ id: s.ledger.length + 1, user_id: v.id, kind: "view_reward", bucket: d >= 5 ? "available" : "pending", amount_micros: 1600, created_at: new Date(Date.now() - d * 864e5).toISOString(), available_at: new Date(Date.now() + (7 - d) * 864e5).toISOString() });
      }
    }
    const sus = { id: "viewer-2", email: "farm@demo.sd", full_name: "حساب مشبوه", role: "viewer", trust_score: 22, status: "active", referral_code: "SUS001", correct_count: 40, wrong_count: 19, created_at: now() };
    s.users[sus.id] = sus;
    s.withdrawals.push({ id: uid(), user_id: sus.id, amount_micros: 2100000, method: "usdt", address: "TQ7nVpYbV4nLq2wU1eX9sJz3kE8rD5cB6a", payout_name: "سامي", network: "TRC20", status: "pending", created_at: now(), user: { full_name: "حساب مشبوه", email: "farm@demo.sd", trust_score: 22 } });
    return s;
  }
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { S = seed(); }
  const save = () => localStorage.setItem(KEY, JSON.stringify(S));
  save();
  const err = (code) => { throw new Error(code); };
  const wait = (ms = 220) => new Promise((r) => setTimeout(r, ms));
  let listeners = [];
  const sessKey = "lamha-demo-session-" + roleForPage;
  const me = () => { const id = localStorage.getItem(sessKey); return id && S.users[id]; };
  const need = () => me() || err("LM_AUTH");
  const reward = () => S.settings.price_per_view_micros * S.settings.viewer_share_pct / 100;
  const effCap = (t) => t >= 60 ? S.settings.daily_cap : t >= 30 ? Math.max(1, Math.floor(S.settings.daily_cap / 2)) : 0;
  const fire = (ev) => listeners.forEach((f) => f(ev, me() ? { user: { id: me().id, email: me().email } } : null));
  const ledgerSum = (u, bucket) => S.ledger.filter((l) => l.user_id === u && (!bucket || l.bucket === bucket)).reduce((a, l) => a + l.amount_micros, 0);
  // تحرير المعلّق تلقائيا في التجربة
  S.ledger.forEach((l) => { if (l.bucket === "pending" && new Date(l.available_at) <= new Date()) l.bucket = "available"; });

  return {
    mode: "demo",
    async session() { await wait(60); const u = me(); return u ? { user: { id: u.id, email: u.email } } : null; },
    onAuth(cb) { listeners.push(cb); },
    async signUp({ email, meta }) {
      await wait();
      const id = uid();
      S.users[id] = { id, email, full_name: meta.full_name, role: roleForPage === "admin" ? "admin" : meta.role, business_name: meta.business_name, phone: meta.phone, state: meta.state,
        trust_score: 80, status: "active", referral_code: Math.random().toString(36).slice(2, 8).toUpperCase(), correct_count: 0, wrong_count: 0, created_at: now() };
      save(); localStorage.setItem(sessKey, id); fire("SIGNED_IN"); return { needsConfirm: false };
    },
    async signIn({ email }) {
      await wait();
      let u = Object.values(S.users).find((x) => x.email === email && (x.role === roleForPage));
      if (!u) {
        if (roleForPage === "viewer") u = S.users["viewer-1"];
        else if (roleForPage === "advertiser") u = S.users["adv-1"];
        else { u = { id: "admin-1", email, full_name: "علوش", role: "admin", trust_score: 100, status: "active", referral_code: "ALOOSH", created_at: now() }; S.users[u.id] = u; save(); }
      }
      localStorage.setItem(sessKey, u.id); fire("SIGNED_IN");
    },
    async signOut() { localStorage.removeItem(sessKey); fire("SIGNED_OUT"); },
    async resetPassword() { await wait(); },
    async updatePassword() { await wait(); },
    async checkInvite(code) { await wait(80); return { required: S.settings.require_invite, valid: !!code && Object.values(S.users).some((u) => u.referral_code === String(code).toUpperCase()) || code === "DEMO" }; },
    async publicStats() {
      return { advertisers: 1, views: S.campaigns.reduce((a, c) => a + c.views_done, 0), paid_out_micros: 38400000, reward_micros: reward(), daily_cap: S.settings.daily_cap, require_invite: S.settings.require_invite };
    },
    async packages() { return S.packages; },
    async settings() { return S.settings; },
    async dashboard() {
      await wait(150);
      const u = need();
      const t = today();
      const week = [];
      for (let d = 6; d >= 0; d--) {
        const day = new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
        const ss = S.sessions.filter((x) => x.user_id === u.id && x.view_date === day && x.status === "credited");
        week.push({ day, micros: ss.reduce((a, x) => a + x.reward_micros, 0), views: ss.length });
      }
      return {
        profile: { ...u, trust: u.trust_score, correct: u.correct_count, wrong: u.wrong_count },
        today_used: S.sessions.filter((x) => x.user_id === u.id && x.view_date === t).length,
        cap: effCap(u.trust_score), base_cap: S.settings.daily_cap, view_seconds: S.settings.view_seconds, reward_micros: reward(),
        hold_days: S.settings.hold_days, pending_micros: ledgerSum(u.id, "pending"), available_micros: ledgerSum(u.id, "available"),
        total_earned_micros: S.ledger.filter((l) => l.user_id === u.id && ["view_reward", "referral_bonus", "fraud_reversal"].includes(l.kind)).reduce((a, l) => a + l.amount_micros, 0),
        min_usdt_micros: S.settings.min_withdraw_usdt_micros, min_bankak_micros: S.settings.min_withdraw_bankak_micros,
        referral_bonus_micros: S.settings.referral_bonus_micros, referrals: 3, referrals_paid: 1, week,
        total_views: S.sessions.filter((x) => x.user_id === u.id && x.status === "credited").length
      };
    },
    async listAds() {
      await wait(150);
      const u = need(); const t = today();
      const left = effCap(u.trust_score) - S.sessions.filter((x) => x.user_id === u.id && x.view_date === t).length;
      if (left <= 0 || u.status !== "active") return [];
      return S.campaigns.filter((c) => c.status === "active" && c.views_done < c.views_target && !S.sessions.some((x) => x.user_id === u.id && x.campaign_id === c.id && x.view_date === t))
        .slice(0, left).map((c) => ({ id: c.id, title: c.title, body: c.body, media_url: c.media_url, advertiser: c.advertiser?.business_name || "معلن", has_link: !!c.link_url }));
    },
    async startView(id) {
      await wait(); const u = need(); const t = today();
      if (S.sessions.filter((x) => x.user_id === u.id && x.view_date === t).length >= effCap(u.trust_score)) err("LM_DAILY_CAP");
      if (S.sessions.some((x) => x.user_id === u.id && x.campaign_id === id && x.view_date === t)) err("LM_ALREADY_VIEWED");
      const c = S.campaigns.find((x) => x.id === id) || err("LM_AD_UNAVAILABLE");
      const s = { id: uid(), user_id: u.id, campaign_id: id, view_date: t, status: "started", started_at: now(), reward_micros: 0 };
      S.sessions.push(s); save();
      return { session_id: s.id, seconds: S.settings.view_seconds, title: c.title, body: c.body, media_url: c.media_url };
    },
    async getQuestion(sid) {
      await wait(); const s = S.sessions.find((x) => x.id === sid) || err("LM_BAD_SESSION");
      if (Date.now() - new Date(s.started_at) < (S.settings.view_seconds - 1) * 1000) err("LM_TOO_EARLY");
      const c = S.campaigns.find((x) => x.id === s.campaign_id); return { question: c.question, options: c.options };
    },
    async completeView(sid, a) {
      await wait(350); const u = need(); const s = S.sessions.find((x) => x.id === sid && x.status === "started") || err("LM_BAD_SESSION");
      const c = S.campaigns.find((x) => x.id === s.campaign_id);
      s.answer_index = a;
      if (a !== c.correct_index) { s.status = "wrong"; c.wrong_count++; u.wrong_count++; u.trust_score = Math.max(0, u.trust_score - 3); save(); return { result: "wrong", correct_index: c.correct_index }; }
      s.status = "credited"; s.reward_micros = reward(); c.views_done++; c.spent_micros += 4000; u.correct_count++; u.trust_score = Math.min(100, u.trust_score + 1);
      S.ledger.push({ id: S.ledger.length + 1, user_id: u.id, kind: "view_reward", bucket: "pending", amount_micros: reward(), created_at: now(), available_at: new Date(Date.now() + 7 * 864e5).toISOString() });
      save(); return { result: "credited", reward_micros: reward(), has_link: !!c.link_url };
    },
    async recordClick(sid) { const s = S.sessions.find((x) => x.id === sid); const c = S.campaigns.find((x) => x.id === s.campaign_id); c.clicks++; save(); return c.link_url; },
    async requestWithdrawal() {
      await wait(); const u = need();
      if (!u.payout_method) err("LM_NO_PAYOUT");
      if (S.withdrawals.some((w) => w.user_id === u.id && w.status === "pending")) err("LM_PENDING_WITHDRAWAL");
      const a = ledgerSum(u.id, "available");
      if (a < (u.payout_method === "usdt" ? S.settings.min_withdraw_usdt_micros : S.settings.min_withdraw_bankak_micros)) err("LM_BELOW_MIN");
      const w = { id: uid(), user_id: u.id, amount_micros: a, method: u.payout_method, address: u.payout_address, payout_name: u.payout_name, status: "pending", created_at: now(), user: { full_name: u.full_name, email: u.email, trust_score: u.trust_score } };
      S.withdrawals.push(w); S.ledger.push({ id: S.ledger.length + 1, user_id: u.id, kind: "withdrawal", bucket: "available", amount_micros: -a, created_at: now() });
      save(); return { id: w.id, amount_micros: a };
    },
    async setPayout(m, a, n) {
      await wait(); const u = need();
      if (m === "usdt" && !/^(T[1-9A-HJ-NP-Za-km-z]{33}|0x[0-9a-fA-F]{40})$/.test(a.trim())) err("LM_BAD_ADDRESS");
      if (a.trim().length < 6) err("LM_BAD_ADDRESS");
      Object.assign(u, { payout_method: m, payout_address: a.trim(), payout_name: n }); save();
    },
    async updateProfile(p) { await wait(); const u = need(); ["full_name", "phone", "state", "business_name"].forEach((k) => { if (p[k] != null) u[k] = p[k]; }); save(); return u; },
    async registerDevice() {},
    async myWithdrawals() { const u = need(); return S.withdrawals.filter((w) => w.user_id === u.id).reverse(); },
    async myLedger() { const u = need(); return S.ledger.filter((l) => l.user_id === u.id).slice().reverse().slice(0, 40); },
    async myCampaigns() { await wait(150); const u = need(); return S.campaigns.filter((c) => c.advertiser_id === u.id || u.id === "adv-1" && c.advertiser_id === "adv-1").slice().reverse(); },
    async campaignPayments(id) { return S.payments.filter((p) => p.campaign_id === id); },
    async saveCampaign(p) {
      await wait(); const u = need();
      if (!p.options || p.options.filter(Boolean).length < 2) err("LM_BAD_OPTIONS");
      if (p.link_url && !/^https:\/\//i.test(p.link_url)) err("LM_BAD_LINK");
      if (p.id) { const c = S.campaigns.find((x) => x.id === p.id); Object.assign(c, p, { options: p.options.filter(Boolean) }); if (c.status === "rejected") c.status = "pending_review"; save(); return c; }
      const pk = S.packages.find((x) => x.id === p.package_id) || err("LM_BAD_PACKAGE");
      const c = { ...p, id: uid(), code: "LM-" + Math.random().toString(36).slice(2, 7).toUpperCase(), advertiser_id: u.id, options: p.options.filter(Boolean), views_target: pk.views, price_micros: pk.price_micros,
        views_done: 0, wrong_count: 0, clicks: 0, spent_micros: 0, status: "pending_payment", created_at: now(), advertiser: u };
      S.campaigns.push(c); save(); return c;
    },
    async submitPayment(id, method, usd, sdg, ref) {
      await wait(); const u = need();
      if (S.payments.some((p) => p.method === method && p.reference.toLowerCase() === ref.toLowerCase() && p.status !== "rejected")) err("LM_DUPLICATE_REFERENCE");
      S.payments.push({ id: uid(), campaign_id: id, advertiser_id: u.id, method, amount_usd: usd, amount_sdg: sdg, reference: ref, status: "pending", created_at: now() });
      const c = S.campaigns.find((x) => x.id === id); if (c.status === "pending_payment") c.status = "pending_review"; save(); return {};
    },
    async setPaused(id, b) { const c = S.campaigns.find((x) => x.id === id); c.status = b ? "paused" : "active"; save(); },
    async campaignStats(id) {
      const c = S.campaigns.find((x) => x.id === id); const out = [];
      for (let d = 13; d >= 0; d--) { const day = new Date(Date.now() - d * 864e5).toISOString().slice(0, 10); const v = c.views_done ? Math.round((c.views_done / 14) * (0.6 + ((d * 7) % 5) / 6)) : 0; out.push({ day, views: v, wrong: Math.round(v * .08), clicks: Math.round(v * .05) }); }
      return out;
    },
    async uploadMedia(file) { return await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(file); }); },
    async isAdmin() { return need().role === "admin"; },
    async adminOverview() {
      await wait(150);
      const week = []; for (let d = 13; d >= 0; d--) { const v = 40 + ((d * 37) % 60); week.push({ day: new Date(Date.now() - d * 864e5).toISOString().slice(0, 10), views: v, wrong: Math.round(v * .07) }); }
      return { viewers: 87, advertisers: 6, active_viewers_7d: 64, views_today: 212, wrong_today: 14, active_campaigns: S.campaigns.filter((c) => c.status === "active").length,
        pending_campaigns: S.campaigns.filter((c) => c.status === "pending_review").length, pending_payments: S.payments.filter((p) => p.status === "pending").length,
        pending_withdrawals: S.withdrawals.filter((w) => w.status === "pending").length, pending_withdrawals_micros: S.withdrawals.filter((w) => w.status === "pending").reduce((a, w) => a + w.amount_micros, 0),
        income_usd: 128, spent_micros: 98400000, viewer_owed_micros: 21500000, paid_out_micros: 38400000, suspicious: 3, week };
    },
    async adminCampaigns(st) { await wait(150); return S.campaigns.filter((c) => st.includes(c.status)).map((c) => ({ ...c, advertiser: S.users[c.advertiser_id], payments: S.payments.filter((p) => p.campaign_id === c.id) })).reverse(); },
    async adminWithdrawals(st) { await wait(150); return S.withdrawals.filter((w) => w.status === st); },
    async adminApprove(id, free) { const c = S.campaigns.find((x) => x.id === id); if (!free && !S.payments.some((p) => p.campaign_id === id && p.status === "confirmed")) err("LM_NO_CONFIRMED_PAYMENT"); c.status = "active"; c.is_free = !!free; save(); },
    async adminReject(id, reason) { const c = S.campaigns.find((x) => x.id === id); c.status = "rejected"; c.reject_reason = reason; save(); },
    async adminConfirmPayment(id, yes) { const p = S.payments.find((x) => x.id === id); p.status = yes ? "confirmed" : "rejected"; save(); },
    async adminMarkWithdrawal(id, paid, ref) { if (paid && !ref) err("LM_REF_REQUIRED"); const w = S.withdrawals.find((x) => x.id === id); w.status = paid ? "paid" : "rejected"; w.tx_ref = ref; save(); },
    async adminSuspicious() {
      return Object.values(S.users).filter((u) => u.role === "viewer").map((u) => ({ id: u.id, email: u.email, full_name: u.full_name, trust_score: u.trust_score, status: u.status, correct_count: u.correct_count, wrong_count: u.wrong_count, shared_devices: u.trust_score < 50 ? 4 : 0, views_7d: 30, created_at: u.created_at }))
        .sort((a, b) => a.trust_score - b.trust_score);
    },
    async adminSetUser(id, status, trust) { const u = S.users[id]; if (status) u.status = status; if (trust != null) u.trust_score = trust; save(); },
    async adminVoidUser(id) { const u = S.users[id]; u.status = "suspended"; u.trust_score = 0; save(); return 12; },
    async adminUpdateSettings(p) { Object.assign(S.settings, p); save(); }
  };
};
