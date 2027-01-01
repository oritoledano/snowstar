/* ═══════════ Audioctor: a gift link, taken (apps/audioctor-gift.html, 2026-12-14) ═══════════
   Ori made a code in the dashboard (Audioctor › App › Give › Gift link) and sent its link, ?g=XXXXX-XXXXX. The person
   makes an account or signs in (email or Google; Facebook's button stays hidden until its app exists: the round trip
   comes back here with ?g kept), presses
   Take it, and the plan lands on that account (worker/src/audioctor/audioctor-gift.js). Then Sign in in any Audioctor
   app picks it up. Opened with no code, the page asks for one.
     POST /api/audioctor/gift/look  {g} → {state, reason, months, signedIn, email, until, has}
     POST /api/audioctor/gift/take  {g} → {ok, until} | {error, reason}
   ?c=CODE (2026-12-31, Ori: "giving someone a discount or a free plan has to be simple"): a discount on the first year,
   one link for every device, an iPhone too: the price, Get it, Creem's checkout, and back here (?paid=1).
     POST /api/audioctor/coupon/check {code} → {ok, label, usdCents, listCents, kind, value} | {reason}
     POST /api/audioctor/checkout     {plan: 'year', coupon, offer: true} → {creem: {checkoutUrl}} | {free}
   Never inside the iPhone app (App Review 3.1.1): nothing the app opens links here. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const yr = $('yr'); if (yr) yr.textContent = new Date().getFullYear();
  const PANELS = ['gfWait', 'gfType', 'gfBad', 'gfAnon', 'gfAsk', 'gfDeal', 'gfDone'];
  const TITLES = { gfWait: 'For you.', gfType: 'Your code?', gfBad: 'Not this one.', gfAnon: 'It\u2019s on us.', gfAsk: 'It\u2019s on us.', gfDone: 'It\u2019s yours.' };
  let step = '';
  const show = (id) => {
    PANELS.forEach((p) => { const el = $(p); if (el) el.hidden = p !== id; });
    if (TITLES[id]) $('gfTitle').textContent = TITLES[id];
    const B = window.AudioctorBall; if (B && id !== step) { B.warm(id === 'gfBad' ? .1 : 1); if (step) B.kick(); } step = id;
  };
  const fill = (cls, text) => document.querySelectorAll('.' + cls).forEach((el) => { el.textContent = text; });
  const norm = (v) => { const s = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10); return s.length === 10 ? s.slice(0, 5) + '-' + s.slice(5) : ''; };
  const day = (sec) => new Date(sec * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  const length = (m) => m === 12 ? 'a year' : m % 12 ? (m === 1 ? 'a month' : m + ' months') : (m / 12) + ' years';
  const acct = () => window.SnowstarAccount;
  async function ready() { const M = acct(); if (!M || M.ready) return; await new Promise((r) => { const off = M.onChange(() => { off(); r(); }); }); }
  const post = (path, body) => fetch(path, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, d: await r.json().catch(() => ({})) }));

  const q = new URLSearchParams(location.search);
  let g = norm(q.get('g')), c = String(q.get('c') || '').trim().toUpperCase().slice(0, 40), deal = null;
  const usd = (cents) => '$' + (cents % 100 ? (cents / 100).toFixed(2) : cents / 100);

  function done(email, until) {
    fill('gfEmail', email || '');
    $('gfUntil').textContent = until ? day(until) : ''; $('gfTill').hidden = !until; $('gfOn').hidden = !email;
    // An iPhone sees the App Store first; a computer, its own download.
    const ua = navigator.userAgent;
    const mobile = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const win = /Windows/.test(ua);
    const box = document.querySelector('.gf-get');
    const pc = win && !box.querySelector('[data-os="win"]').hidden;   // Windows is hidden since 2026-12-31
    const order = mobile ? ['ios', 'mac', 'win'] : pc ? ['win', 'mac', 'ios'] : ['mac', 'ios', 'win'];
    order.forEach((k, i) => {
      const a = box.querySelector(k === 'ios' ? '[data-store="ios"]' : `[data-os="${k}"]`);
      if (!a) return;
      a.classList.toggle('ink', i === 0); a.classList.toggle('ghost', i !== 0);
      box.appendChild(a);
    });
    show('gfDone');
  }

  /* a discount: what it costs now, and the way to pay */
  async function drawDeal() {
    if (!deal) {
      const { status, d } = await post('/api/audioctor/coupon/check', { code: c }).catch(() => ({ status: 0, d: {} }));
      if (!d.ok) { $('gfBadText').textContent = status ? d.reason || 'Check the link you were sent.' : 'Could not reach Snowstar. Check the connection and open the link again.'; show('gfBad'); return; }
      deal = d;
    }
    $('gfTitle').textContent = deal.free ? 'It\u2019s on us.' : deal.kind === 'percent' ? deal.value + '% off.' : usd(deal.off) + ' off.';
    $('gfNow').textContent = usd(deal.usdCents); $('gfWas').textContent = $('gfThen').textContent = usd(deal.listCents);
    show('gfDeal');
  }
  async function buy() {
    const b = $('gfBuy');
    if (b.dataset.busy) return;
    await ready();
    const M = acct();
    if (!(M && M.user)) { openAuth('signup', buy); return; }
    b.dataset.busy = '1'; $('gfBuyMsg').textContent = '';
    try {
      const { status, d } = await post('/api/audioctor/checkout', { plan: 'year', coupon: c, offer: true });
      if (status === 401) { openAuth('login', buy); return; }
      if (d.creem && /^https:\/\//.test(d.creem.checkoutUrl || '')) { location.href = d.creem.checkoutUrl; return; }
      if (d.free) { done(M.user.email, 0); return; }
      $('gfBuyMsg').textContent = d.reason || 'Checkout could not open. Nothing was charged. Please try again.';
    } catch (e) {
      $('gfBuyMsg').textContent = 'Checkout could not open. Nothing was charged. Please try again.';
    } finally { delete b.dataset.busy; }
  }

  async function draw() {
    if (q.get('paid') === '1') {
      await ready();
      const M = acct();
      done(M && M.user ? M.user.email : '', 0);
      $('gfFine').textContent = 'Your receipt comes by email. The plan reaches Audioctor within a minute.';
      return;
    }
    if (!g && c) { drawDeal(); return; }
    if (!g) { show('gfType'); return; }
    await ready();
    const { status, d } = await post('/api/audioctor/gift/look', { g }).catch(() => ({ status: 0, d: {} }));
    if (status !== 200) { $('gfBadText').textContent = status === 429 ? 'Too many tries. Wait a little and open the link again.' : 'Could not reach Snowstar. Check the connection and open the link again.'; show('gfBad'); return; }
    if (d.months) {
      const len = length(d.months);       // "A year" where it starts a sentence
      document.querySelectorAll('.gfLen').forEach((el) => { el.textContent = el.closest('#gfAsk') ? len[0].toUpperCase() + len.slice(1) : len; });
    }
    if (d.state === 'taken') { done(d.email, d.until); return; }
    if (d.state !== 'open') { $('gfBadText').textContent = d.reason || 'Check the link you were sent.'; show('gfBad'); return; }
    if (!d.signedIn) { show('gfAnon'); return; }
    fill('gfEmail', d.email || '');
    $('gfMsg').textContent = d.has ? (d.has.until ? 'This account has Audioctor until ' + day(d.has.until) + ' already.' : 'This account owns Audioctor already.') : '';
    show('gfAsk');
  }

  async function take() {
    const b = $('gfTake');
    if (b.dataset.busy) return;
    b.dataset.busy = '1'; $('gfMsg').textContent = '';
    try {
      const { status, d } = await post('/api/audioctor/gift/take', { g });
      if (status === 401) { openAuth('login'); return; }
      if (d.ok) { done(d.email, d.until); return; }
      if (d.error === 'has_plan') { $('gfMsg').textContent = d.reason; return; }
      if (status === 404 || status === 410) { $('gfBadText').textContent = d.reason || 'Check the link you were sent.'; show('gfBad'); return; }
      $('gfMsg').textContent = d.reason || 'That did not work. Press Take it again.';
    } catch (e) {
      $('gfMsg').textContent = 'Could not reach Snowstar. Check the connection and try again.';
    } finally { delete b.dataset.busy; }
  }

  function openAuth(mode, then) {
    const open = window.SnowstarOpenAuth || window.MutraOpenAuth;
    if (!open) { alert('Sign-in is loading. One moment, then try again.'); return; }
    if (window.SnowstarAuthResume) window.SnowstarAuthResume(then || (() => draw()));
    open(mode, mode !== 'signup' ? 'Sign in, and it is yours.' : deal && !deal.free ? 'Your account first, then the payment.' : 'Your free account. No card.', 'audioctor');
  }

  $('gfSignup').addEventListener('click', () => openAuth('signup'));
  $('gfSignin').addEventListener('click', () => openAuth('login'));
  $('gfTake').addEventListener('click', take);
  $('gfBuy').addEventListener('click', buy);
  $('gfOther').addEventListener('click', () => {
    const M = acct();
    if (M && M.logout) M.logout().then(() => openAuth('login')); else openAuth('login');
  });
  $('gfForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = norm($('gfInput').value);
    const other = $('gfInput').value.trim().toUpperCase();
    if (!other) return;
    if (v && other.replace(/[^A-Z0-9]/g, '').length === 10 && !/^(ADCT|GIFT)/.test(other)) g = v; else c = other;      // a gift's ten letters, or a discount's own name
    history.replaceState(null, '', location.pathname + (g ? '?g=' + g : '?c=' + encodeURIComponent(c)));
    show('gfWait'); draw();
  });

  draw();
  (function () { const M = acct(); if (M && M.onChange) M.onChange(() => { draw(); }); })();
})();
