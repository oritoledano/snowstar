/* ═══════════ Audioctor: the app's Sign in, in the browser (apps/audioctor-connect.html, 2026-11-17) ═══════════
   The app opened this page with ?c=<the page's id> (worker/src/audioctor/audioctor-connect.js). The person signs in
   (or makes an account), checks that the code matches the one in the app, and presses Connect; the app is polling and
   gets its key by itself. No plan on the account: the plans, and a checkout that comes back here (?paid=1); the key
   reaches the app the moment Creem tells the Worker.
     POST /api/audioctor/connect/info     {c} → {short, mac, signedIn, email, plan, approved, mine, done, expired}
     POST /api/audioctor/connect/approve  {c} → {ok, plan} | {error, reason}
     POST /api/audioctor/checkout         {plan, machine-less, connect: c} → {creem: {checkoutUrl}}
   ?from=ios (the iPhone's Sign in, Audioctor 1.5, 2026-12-06): sign in, or create a free account with email and password
   (1.5 asks for one at the first export, 2026-12-14). No plans, prices or checkout; an account without a plan reads "Done.
   Go back to Audioctor to export." (the app's poll gets no_plan and goes on). The page's CSS hides the rest under
   body.from-ios (App Review 3.1.1, 4.8).
   An iPhone from the version after 1.7 (2026-12-31, Ori: the code "looks odd and unrelated") opens the page in iOS's own
   sign-in sheet: info says back, so there is no code and nothing to press; approve answers with `back`, and
   audioctor://connected?s=<back> closes the sheet and hands it to that app alone.
   ?do=delete (2026-12-14, App Review 5.1.1(v): the iPhone's "Delete account" opens ?from=ios&do=delete; privacy.html links
   ?do=delete): sign in if need be, then delete the account everywhere with one press. No ?c, no Connect.
     POST /api/account/delete            {confirm: 'delete'} → {ok} | {error, reason}; signs the browser out  */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const yr = $('yr'); if (yr) yr.textContent = new Date().getFullYear();
  const q = new URLSearchParams(location.search);
  const c = q.get('c') || '';
  const ios = q.get('from') === 'ios';
  let DEV = ios ? 'iPhone' : 'Mac';           // a PC once the Worker says so (connect/info's platform, 2026-12-08)
  const del = q.get('do') === 'delete';
  const PANELS = ['cnWait', 'cnBad', 'cnAnon', 'cnAsk', 'cnPlans', 'cnNoPlan', 'cnDone', 'cnPaying', 'cnDelAnon', 'cnDel', 'cnDeleted'];
  const NOPLAN = ios ? 'cnNoPlan' : 'cnPlans';
  if (ios) {
    document.body.classList.add('from-ios');
  }
  /* one step at a time, each with its own line (2026-12-31); a step reached moves the ball (js/audioctor-join.js) */
  const TITLES = { cnBad: 'Once more.', cnAnon: 'Come on in.', cnAsk: 'Same code?', cnPlans: 'Pick a plan.', cnNoPlan: 'Connected.', cnDone: 'Unlocked.', cnPaying: 'Got it.', cnDeleted: 'Deleted.' };
  let step = '';
  const show = (id) => {
    PANELS.forEach((p) => { const el = $(p); if (el) el.hidden = p !== id; });
    if (TITLES[id] && !(del && id !== 'cnDeleted')) $('cnTitle').textContent = TITLES[id];
    const B = window.AudioctorBall; if (B && id !== step) { B.warm({ cnAsk: .7, cnBad: .1 }[id] || 1); if (step) B.kick(); } step = id;
  };
  const fill = (cls, text) => document.querySelectorAll('.' + cls).forEach((el) => { el.textContent = text; });
  const acct = () => window.SnowstarAccount;
  async function ready() { const M = acct(); if (!M || M.ready) return; await new Promise((r) => { const off = M.onChange(() => { off(); r(); }); }); }
  const post = (path, body) => fetch(path, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, d: await r.json().catch(() => ({})) }));
  const paid = q.get('paid') === '1';
  let timer = 0, asked = false;

  let deleted = false;
  async function drawDelete() {
    await ready();
    if (deleted) { show('cnDeleted'); return; }
    const M = acct(), u = M && M.user;
    if (!u) { show('cnDelAnon'); return; }
    fill('cnEmail', u.email || '');
    show('cnDel');
  }

  async function deleteAccount() {
    const b = $('cnDelGo');
    if (b.dataset.busy) return;
    b.dataset.busy = '1'; $('cnDelMsg').textContent = '';
    try {
      const { status, d } = await post('/api/account/delete', { confirm: 'delete' });
      if (status === 401) { openAuth('login'); return; }
      if (status !== 200) { $('cnDelMsg').textContent = d.reason || 'That did not work. Nothing was deleted. Please try again.'; return; }
      deleted = true; show('cnDeleted');
      const M = acct(); if (M && M.refresh) M.refresh().catch(() => {});
    } catch (e) {
      $('cnDelMsg').textContent = 'Could not reach Snowstar. Nothing was deleted. Check the connection and try again.';
    } finally { delete b.dataset.busy; }
  }

  async function draw() {
    if (del) return drawDelete();
    clearTimeout(timer);
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(c)) { show('cnBad'); return; }
    await ready();
    const { status, d } = await post('/api/audioctor/connect/info', { c }).catch(() => ({ status: 0, d: {} }));
    if (status !== 200) { show('cnBad'); return; }
    if (d.platform === 'windows' && !ios) DEV = 'PC';
    fill('cnMacName', d.mac || 'your ' + DEV);
    fill('cnEmail', d.email || '');
    $('cnShort').textContent = d.short || '';
    if (d.done) { show('cnDone'); return; }
    if (d.expired) { show('cnBad'); return; }
    // the fields at once, not behind a button: a new account from the iPhone (its first export asks for one), a sign-in from a computer
    if (!d.signedIn) { show('cnAnon'); if (!asked) { asked = true; openAuth(ios ? 'signup' : 'login'); } return; }
    if (d.approved && !d.mine) { $('cnBadText').textContent = 'Another account connected this ' + DEV + '. In Audioctor, press Sign in again.'; show('cnBad'); return; }
    if (d.back) { goBack(); return; }
    if (!d.approved) { show('cnAsk'); return; }
    if (d.plan) { show('cnDone'); return; }
    if (paid && !ios) { show('cnPaying'); timer = setTimeout(draw, 3000); return; }    // the webhook is on its way
    show(NOPLAN);
  }

  let going = false;
  async function goBack() {
    if (going) return; going = true;
    const { status, d } = await post('/api/audioctor/connect/approve', { c }).catch(() => ({ status: 0, d: {} }));
    going = false;
    if (status === 401) { openAuth('login'); return; }
    if (status !== 200 || !d.back) { $('cnBadText').textContent = d.reason || 'That did not work. Close this page and try again.'; show('cnBad'); return; }
    $('cnBack').href = 'audioctor://connected?s=' + encodeURIComponent(d.back); $('cnBack').hidden = false;
    show('cnNoPlan');
    location.href = $('cnBack').href;
  }

  async function connect() {
    const b = $('cnGo');
    if (b.dataset.busy) return;
    b.dataset.busy = '1'; $('cnMsg').textContent = '';
    try {
      const { status, d } = await post('/api/audioctor/connect/approve', { c });
      if (status === 401) { openAuth('login'); return; }
      if (status !== 200) { $('cnMsg').textContent = d.reason || 'That did not work. Press Sign in in Audioctor again.'; return; }
      show(d.plan ? 'cnDone' : NOPLAN);
    } catch (e) {
      $('cnMsg').textContent = 'Could not reach Snowstar. Check the connection and try again.';
    } finally { delete b.dataset.busy; }
  }

  async function buy(plan, button) {
    if (ios || button.dataset.busy) return;
    button.dataset.busy = '1'; $('cnBuyMsg').textContent = '';
    try {
      const { status, d } = await post('/api/audioctor/checkout', { plan, connect: c });
      if (status === 401) { openAuth('login'); return; }
      if (d.creem && /^https:\/\//.test(d.creem.checkoutUrl || '')) { location.href = d.creem.checkoutUrl; return; }
      if (d.free || d.error === 'already_subscribed' || d.error === 'owns_it') { draw(); return; }
      $('cnBuyMsg').textContent = d.reason || 'Checkout could not open. Nothing was charged. Please try again.';
    } catch (e) {
      $('cnBuyMsg').textContent = 'Checkout could not open. Nothing was charged. Please try again.';
    } finally { delete button.dataset.busy; }
  }

  function openAuth(mode) {
    const open = window.SnowstarOpenAuth || window.MutraOpenAuth;
    if (!open) { alert('Sign-in is loading. One moment, then try again.'); return; }
    if (window.SnowstarAuthResume) window.SnowstarAuthResume(() => draw());
    open(mode, reason(mode), 'audioctor');
  }
  const reason = (m) => del ? 'Sign in to the account you want to delete.'
    : m === 'signup' ? 'Your free Audioctor account.' : 'Sign in, and your ' + DEV + ' is connected.';
  // The card's own switch (New here? / Already have an account?) sets its general line: here, ours.
  [['.auth-to-signup button', 'signup'], ['.auth-to-login button', 'login']].forEach(([sel, m]) => {
    const b = document.querySelector(sel), sub = document.querySelector('.auth-modal .auth-sub');
    if (b && sub) b.addEventListener('click', () => { sub.textContent = reason(m); });
  });

  if (del) {
    document.body.classList.add('do-delete');
    document.title = 'Delete your account | Snowstar';
    $('cnTitle').textContent = 'Delete your account.';
    if (ios) { $('cnDelApple').hidden = false; $('cnDeletedText').textContent = 'It is gone from Mutra, StreamDAW and Audioctor. Go back to Audioctor.'; }
    $('cnDelSignin').addEventListener('click', () => openAuth('login'));
    $('cnDelGo').addEventListener('click', deleteAccount);
    $('cnDelOther').addEventListener('click', () => {
      const M = acct();
      if (M && M.logout) M.logout().then(() => openAuth('login')); else openAuth('login');
    });
  }
  $('cnSignin').addEventListener('click', () => openAuth('login'));
  $('cnSignup').addEventListener('click', () => openAuth('signup'));
  $('cnGo').addEventListener('click', connect);
  $('cnOther').addEventListener('click', () => {
    const M = acct();
    if (M && M.logout) M.logout().then(() => openAuth('login')); else openAuth('login');
  });
  document.querySelectorAll('#cnPlans [data-plan]').forEach((b) => b.addEventListener('click', () => buy(b.dataset.plan, b)));

  draw();
  (function () { const M = acct(); if (M && M.onChange) M.onChange(() => { draw(); }); })();
})();
