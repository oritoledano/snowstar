/* ═══════════ Audioctor devices page (apps/audioctor-unlock.html), Audioctor's (js/streamdaw-unlock.js) ══════════════
   Since 2026-12-08 (Ori: the licence goes by the account, as on the iPhone) the page lists the devices signed in to
   the plan (Mac, PC, iPhone, Android: the app says which when it signs in), each with Remove to free its place. Asking
   for a key by machine ID stays, folded away, for apps older than Sign in (0.1.11 and before).
   Before: an owner turned a machine ID into a key. This lived in the sale page's pricing
   section ("Unlock your Mac.") until 2026-10-10; it moved here so the sale page
   sells, and owners have a page of their own (linked from the sale page, its
   footer, and the account menu's Audioctor entry).

   Same Worker calls as before:
     GET  /api/audioctor/activations   → {owned, activations:[{machine_id,status,key_text,…}]}
                                          (401 signed out; owned:false without a plan)
     POST /api/audioctor/activate      {machineId, name} → {status:'issued', key}
                                          | {status:'pending', soon} | {error}
   The machine can arrive as ?machine=AD… (from the app) or from the sale page's
   checkout in this tab (sessionStorage 'ad_machine'). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const yr = $('yr'); if (yr) yr.textContent = new Date().getFullYear();
  const MACHINE_RE = /^AD[0-9A-F]{12,20}$/;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const q = new URLSearchParams(location.search);
  (function () {
    const m = (q.get('machine') || '').trim().toUpperCase();
    if (MACHINE_RE.test(m)) { try { sessionStorage.setItem('ad_machine', m); } catch (e) {} }
  })();
  function forMac() { try { const m = sessionStorage.getItem('ad_machine'); return MACHINE_RE.test(m || '') ? m : null; } catch (e) { return null; } }

  const PANELS = ['ulWait', 'ulAnon', 'ulNone', 'ulOwner'];
  function show(id) { PANELS.forEach((p) => { const el = $(p); if (el) el.hidden = p !== id; }); }

  const acct = () => window.SnowstarAccount;
  async function ready() { const M = acct(); if (!M || M.ready) return; await new Promise((r) => { const off = M.onChange(() => { off(); r(); }); }); }

  let last = null;            // the account the page was last drawn for
  let acts = [];              // this purchase's Macs, newest first
  async function init(force) {
    await ready();
    const M = acct(), user = M && M.user;
    const who = user ? (user.email || user.id || 'x') : '';
    if (!force && who === last) return;
    last = who;
    if (!user) { show('ulAnon'); return; }
    show('ulWait');
    let d = null;
    try {
      const r = await fetch('/api/audioctor/activations', { credentials: 'include' });
      if (r.status === 401) { show('ulAnon'); return; }
      d = await r.json();
    } catch (e) {
      show('ulWait'); $('ulWait').innerHTML = '<p>Could not reach your account. Check the connection and reload the page.</p>'; return;
    }
    if (!d || !d.owned) { $('ulWho').textContent = user.email || user.name || ''; show('ulNone'); return; }
    show('ulOwner');
    const name = $('licName'); if (name && !name.value && user.name && !String(user.name).includes('@')) name.value = user.name;
    acts = d.activations || [];
    drawMacs();
    const mac = forMac(), field = $('licMachine');
    if (mac) $('ulOld').open = true;               // came from an old app's Get a plan: its machine ID is in hand
    if (mac && field && !field.value) field.value = mac;
    // Came for a Mac that already has its key: show it straight away.
    const here = mac && acts.find((a) => a.machine_id === mac && a.status === 'issued' && a.key_text);
    if (here) showKey(here.key_text, here.machine_id);
    else if (mac && acts.some((a) => a.machine_id === mac && a.status === 'pending'))
      licMsg('Your request for this Mac is in. The key arrives by email and appears here.');
  }

  function when(t) { if (!t) return ''; const d = new Date(Number(t) * 1000); return isNaN(d) ? '' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); }
  // A device: its kind (from the app's Sign in), what it calls itself, when it signed in and was last heard from
  const KIND = { mac: 'Mac', windows: 'PC', ios: 'iPhone', android: 'Android' };
  const named = (a) => (a.device_name && !/^(iPhone|iPad)$/.test(a.device_name) ? a.device_name : '');
  const label = (a) => (KIND[a.platform] || 'Device') + (named(a) ? ' · ' + named(a) : '');
  function drawMacs() {
    const list = $('macs'); if (!list) return;
    const live = acts.map((a, i) => ({ a, i })).filter(({ a }) => ['issued', 'renewing', 'pending', 'limit'].includes(a.status));
    if (!live.length) { list.innerHTML = '<li class="none">No device yet. Open Audioctor, click the licence line and press Sign in with this email.</li>'; return; }
    list.innerHTML = live.map(({ a, i }) => {
      const st = a.status === 'pending' ? 'Unlocking…'
        : a.status === 'limit' ? 'Over the 2-device limit: remove another, then press Sign in on it again'
        : 'Signed in ' + when(a.issued_at || a.requested_at) + (a.seen_at ? ' · last seen ' + when(a.seen_at) : '');
      return '<li><span class="dv"><b>' + esc(label(a)) + '</b><small>' + esc(st) + '</small><code>' + esc(a.machine_id) + '</code></span>'
        + '<button class="btn ghost sm" type="button" data-off="' + i + '">Remove</button></li>';
    }).join('');
  }
  function devMsg(t, kind) { const m = $('devMsg'); if (m) { m.textContent = t; m.className = 'lmsg' + (kind ? ' ' + kind : ''); } }
  // Remove: frees the device's place (2 per plan) at once, and a plan stops renewing there. A key works offline, so the
  // device keeps what it has until its end, or until Sign out there: say so plainly.
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-off]'); if (!b) return;
    const a = acts[Number(b.dataset.off)]; if (!a) return;
    if (!confirm('Remove ' + label(a) + '?\n\nIts place is free for another device at once, and a plan stops renewing there. '
      + 'To stop Audioctor on it now, press Sign out in its licence window.')) return;
    b.disabled = true;
    try {
      const r = await fetch('/api/audioctor/deactivate', { method: 'POST', credentials: 'include',
        headers: { 'content-type': 'application/json' }, body: JSON.stringify({ machineId: a.machine_id }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { devMsg(d.error || 'That did not go through.', 'bad'); b.disabled = false; return; }
      devMsg(label(a) + ' is removed: its place is free for another device.', 'ok');
      refresh();
    } catch (err) { devMsg('Network trouble. Try again.', 'bad'); b.disabled = false; }
  });

  function licMsg(t, kind) { const m = $('licMsg'); if (m) { m.textContent = t; m.className = 'lmsg' + (kind ? ' ' + kind : ''); } }
  function showKey(k, machine) {
    $('licForm').hidden = true;
    $('licKeyWrap').hidden = false;
    $('licKey').value = k;
    $('licKeyFor').textContent = machine || '';
  }
  function another() {
    $('licKeyWrap').hidden = true; $('licForm').hidden = false;
    const f = $('licMachine'); f.value = ''; f.focus(); licMsg('');
  }

  // A key the Worker could not sign at once waits for the owner: watch for it for a few minutes.
  async function licWait(t0, machine) {
    try {
      const r = await fetch('/api/audioctor/activations', { credentials: 'include' }); const d = await r.json();
      acts = d.activations || acts; drawMacs();
      const issued = acts.find((a) => a.status === 'issued' && a.key_text && a.machine_id === machine);
      if (issued) { showKey(issued.key_text, machine); return; }
    } catch (e) {}
    if (Date.now() - t0 < 5 * 60000) setTimeout(() => licWait(t0, machine), 10000);
    else licMsg('Your key is taking longer than usual. It arrives by email, and appears here when you come back.');
  }

  async function licRequest() {
    const name = $('licName').value.trim();
    const machine = $('licMachine').value.trim().toUpperCase();
    if (!machine) { licMsg('Paste the machine ID from the licence line in Audioctor first.', 'bad'); return; }
    if (!MACHINE_RE.test(machine)) { licMsg('That does not look like a machine ID. It starts with AD: copy it from the licence line in Audioctor.', 'bad'); return; }
    const btn = $('licSend'); btn.disabled = true; licMsg('Sending…');
    try {
      const r = await fetch('/api/audioctor/activate', { method: 'POST', credentials: 'include',
        headers: { 'content-type': 'application/json' }, body: JSON.stringify({ machineId: machine, name }) });
      const d = await r.json();
      if (r.status === 401) { btn.disabled = false; last = null; init(true); return; }
      if (!r.ok) { licMsg(d.error || 'That did not go through.', 'bad'); btn.disabled = false; return; }
      try { sessionStorage.setItem('ad_machine', machine); } catch (e) {}
      if (d.status === 'issued' && d.key) { btn.disabled = false; showKey(d.key, machine); refresh(); return; }
      if (d.status === 'limit') { licMsg(d.error || 'Deactivate one of your Macs first, then ask again.', 'bad'); btn.disabled = false; refresh(); return; }
      if (d.soon) { licMsg('Got it. Your key is being made: it appears here and arrives by email, usually within a minute.', 'ok'); licWait(Date.now(), machine); }
      else licMsg('Got it: we emailed you a confirmation. Your key arrives in a second email, usually within a day, and appears here.', 'ok');
      btn.disabled = false; refresh();
    } catch (e) { licMsg('Network trouble. Try again.', 'bad'); btn.disabled = false; }
  }
  async function refresh() {
    try { const r = await fetch('/api/audioctor/activations', { credentials: 'include' }); const d = await r.json(); acts = d.activations || []; drawMacs(); } catch (e) {}
  }

  $('licSend').addEventListener('click', licRequest);
  $('licMachine').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); licRequest(); } });
  $('licAnother').addEventListener('click', another);
  $('licCopy').addEventListener('click', () => {
    const t = $('licKey'), c = $('licCopy');
    const done = () => { c.textContent = 'Copied'; setTimeout(() => { c.textContent = 'Copy key'; }, 1500); };
    const old = () => { t.select(); try { document.execCommand('copy'); done(); } catch (e) {} };
    if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(done, old); else old();
  });
  $('ulSignin').addEventListener('click', () => {
    const open = window.SnowstarOpenAuth || window.MutraOpenAuth;
    if (!open) { alert('Sign-in is loading. One moment, then try again.'); return; }
    open('login', 'Sign in with the email you bought your plan with.');
  });

  init();
  // Signing in or out (the lightbox, the account menu) redraws the page for that account.
  (function () { const M = acct(); if (M && M.onChange) M.onChange(() => { init(); }); })();
})();
