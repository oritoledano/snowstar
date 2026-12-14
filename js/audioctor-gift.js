/* ═══════════ Audioctor: a gift link, taken (apps/audioctor-gift.html, 2026-12-14) ═══════════
   Ori made a code in the dashboard (Audioctor › App › Give › Gift link) and sent its link, ?g=XXXXX-XXXXX. The person
   makes an account or signs in (email or Google; Facebook's button stays hidden until its app exists: the round trip
   comes back here with ?g kept), presses
   Take it, and the plan lands on that account (worker/src/audioctor/audioctor-gift.js). Then Sign in in any Audioctor
   app picks it up. Opened with no code, the page asks for one.
     POST /api/audioctor/gift/look  {g} → {state, reason, months, signedIn, email, until, has}
     POST /api/audioctor/gift/take  {g} → {ok, until} | {error, reason}
   Never inside the iPhone app (App Review 3.1.1): nothing the app opens links here. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const yr = $('yr'); if (yr) yr.textContent = new Date().getFullYear();
  const PANELS = ['gfWait', 'gfType', 'gfBad', 'gfAnon', 'gfAsk', 'gfDone'];
  const show = (id) => PANELS.forEach((p) => { const el = $(p); if (el) el.hidden = p !== id; });
  const fill = (cls, text) => document.querySelectorAll('.' + cls).forEach((el) => { el.textContent = text; });
  const norm = (v) => { const s = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10); return s.length === 10 ? s.slice(0, 5) + '-' + s.slice(5) : ''; };
  const day = (sec) => new Date(sec * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  const length = (m) => m === 12 ? 'a year' : m % 12 ? (m === 1 ? 'a month' : m + ' months') : (m / 12) + ' years';
  const acct = () => window.SnowstarAccount;
  async function ready() { const M = acct(); if (!M || M.ready) return; await new Promise((r) => { const off = M.onChange(() => { off(); r(); }); }); }
  const post = (path, body) => fetch(path, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, d: await r.json().catch(() => ({})) }));

  let g = norm(new URLSearchParams(location.search).get('g'));

  function done(email, until) {
    fill('gfEmail', email || '');
    $('gfUntil').textContent = until ? day(until) : '';
    // An iPhone sees the App Store first; a computer, its own download.
    const ua = navigator.userAgent;
    const mobile = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const win = /Windows/.test(ua);
    const box = document.querySelector('.gf-get');
    const order = mobile ? ['ios', 'mac', 'win'] : win ? ['win', 'mac', 'ios'] : ['mac', 'ios', 'win'];
    order.forEach((k, i) => {
      const a = box.querySelector(k === 'ios' ? '[data-store="ios"]' : `[data-os="${k}"]`);
      if (!a) return;
      a.classList.toggle('ink', i === 0); a.classList.toggle('ghost', i !== 0);
      box.appendChild(a);
    });
    show('gfDone');
  }

  async function draw() {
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

  function openAuth(mode) {
    const open = window.SnowstarOpenAuth || window.MutraOpenAuth;
    if (!open) { alert('Sign-in is loading. One moment, then try again.'); return; }
    if (window.SnowstarAuthResume) window.SnowstarAuthResume(() => draw());
    open(mode, mode === 'signup' ? 'Make your Snowstar account to take your Audioctor gift.' : 'Sign in to take your Audioctor gift.', 'audioctor');
  }

  $('gfSignup').addEventListener('click', () => openAuth('signup'));
  $('gfSignin').addEventListener('click', () => openAuth('login'));
  $('gfTake').addEventListener('click', take);
  $('gfOther').addEventListener('click', () => {
    const M = acct();
    if (M && M.logout) M.logout().then(() => openAuth('login')); else openAuth('login');
  });
  $('gfForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = norm($('gfInput').value);
    if (!v) { $('gfTypeMsg').textContent = 'A code is ten letters and digits, like ABCDE-23456.'; return; }
    g = v;
    history.replaceState(null, '', location.pathname + '?g=' + v);
    show('gfWait'); draw();
  });

  draw();
  (function () { const M = acct(); if (M && M.onChange) M.onChange(() => { draw(); }); })();
})();
