/* ═══════════ Owner dashboard — stats, members, artists, submissions, mail ═══
   One page for everything the owner checks: the analytics that lived on
   stats.html, the review queue and outbox from review.html, plus the artist
   roster. Old URLs redirect here. Owner-only — everyone else gets the gate. */
(function () {
  const app = document.getElementById('app');
  const esc = (s) => String(s == null ? '' : s).replace(/</g, '&lt;');
  const fmt = (ts) => new Date(ts * 1000).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const fmtD = (ts) => new Date(ts * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const fmtDur = (s) => { s = Math.round(s); return s < 60 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  /* Fifteen tabs in one row read as fifteen unrelated things. Grouped by WHOSE
     work they are: the people buying, the people supplying, and the machine.
     The order inside each group is the order you actually touch them. */
  /* Grouped by WHOSE work a tab is, and now by which property it belongs to —
     the verticals each have their own shelf, with the cross-property views
     (what everyone asks for, who they are, what the machine is doing) sitting
     above them rather than being filed under one product. */
  /* ── the shape of the place ────────────────────────────────────────────
     Twenty-three screens in one flat row, grouped by how they were built
     rather than by what they are about. Two levels now: a property, then a
     page, then tabs within it. The rules that decided where things went:

       · A vertical owns a page when the page is only about that vertical.
         Invoices and Payouts both iterate LICENCES, so they are Mutra, not
         a "Money" department that exists nowhere in the business.
       · People stay global. Somebody who signed up to try StreamDAW is not a
         Mutra user, and their email is worth keeping either way — one page
         with a filter beats the same person split across four screens.
       · Jobs is the agency price-offer archive. It has nothing to do with the
         catalogue and belongs to Snowstar.
       · Inbox is one screen for all four verticals because it is one job.
         Four inboxes would be four places to check for the same thing.

     `tabs` are the sub-pages within a page. Where a screen already had its own
     chip row (submissions, licensing, inbox, stats) the chips move up here, so
     they live in the URL and survive a refresh. */
  const NAV = [
    { key: 'general', label: 'General', pages: [
      { key: 'ask',       label: 'Ask' },
      { key: 'overview',  label: 'Overview',  tabs: ['today', 'traffic', 'demand'] },
      { key: 'visits',    label: 'Visits' },
      { key: 'money',     label: 'Money' },
      { key: 'owed',      label: 'Owed' },
      { key: 'inbox',     label: 'Inbox',     tabs: ['new', 'open', 'done'] },
      { key: 'people',    label: 'People' },
      { key: 'reset',     label: 'Clear tests' },
      { key: 'editor',    label: 'Editor',    tabs: ['notes', 'coupons', 'newsletter'] },
    ] },
    { key: 'mutra', label: 'Mutra', pages: [
      { key: 'artists',   label: 'Artists',   tabs: ['roster', 'submissions', 'upload'] },
      { key: 'licensing', label: 'Licensing', tabs: ['requests', 'granted', 'invoices', 'payouts'] },
      { key: 'catalogue', label: 'Catalogue', tabs: ['packs', 'characters', 'pricing'] },
      { key: 'msystem',   label: 'System',    tabs: ['storage', 'notifications'] },
    ] },
    { key: 'snowstash', label: 'Snowstash', pages: [
      { key: 'stash',     label: 'Scans',     tabs: ['scans', 'codes'] },
    ] },
    { key: 'audioctor', label: 'Audioctor', pages: [
      { key: 'ad', label: 'App', tabs: ['subscribers', 'people', 'usage', 'tests', 'give', 'keys', 'reports', 'orders', 'codes', 'releases'] },
      { key: 'flow', label: 'Releases' },
      { key: 'map', label: 'Map 3D' },
    ] },
    { key: 'streamdaw', label: 'StreamDAW', pages: [
      { key: 'sdaw', label: 'App', tabs: ['orders', 'subscriptions', 'health', 'people', 'keys', 'reports', 'codes', 'releases', 'updates'] },
    ] },
    { key: 'snowstar', label: 'Snowstar', pages: [
      { key: 'jobs',      label: 'Jobs' },
    ] },
    { key: 'system', label: 'System', pages: [
      { key: 'health',    label: 'Health',    tabs: ['routes', 'people', 'errors'] },
      { key: 'alerts',    label: 'Alerts' },
      { key: 'pipeline',  label: 'Pipeline' },
    ] },
  ];

  /* What was put off, and where each feature has landed (js/dashboard-ledger.js draws it;
     the Worker's shared/ledger.js hands over the copy contracts/push.sh sent). */
  async function paintOwed() {
    paint(window.SnowstarLedger.html(await get('/ops/ledger')));
  }
  /* The same copy, drawn as the operation in 3D: platforms, the chain behind each, teams,
     money (js/dashboard-map.js). mount() starts the canvas once the page is in the DOM. */
  /* And as lines: each version on its way from built to the site (js/dashboard-flow.js). */
  async function paintFlow() {
    paint(window.SnowstarFlow.html(await get('/ops/ledger')));
  }
  async function paintMap() {
    const d = await get('/ops/ledger');
    paint(window.SnowstarMap.html(d));
    window.SnowstarMap.mount(document.getElementById('sm-root'), d);
  }

  /* Old single-word hashes still work. Every bookmark, every `data-go` card on
     the overview, and every link in a sent email keeps resolving. */
  const LEGACY = {
    ask: 'general/ask',
    visits: 'general/visits',
    money: 'general/money',
    audioctor: 'audioctor/ad/subscribers',
    overview: 'general/overview/today', stats: 'general/overview/traffic',
    demand: 'general/overview/demand', inbox: 'general/inbox/new',
    members: 'general/people', notes: 'general/editor/notes',
    coupons: 'general/editor/coupons',
    submissions: 'mutra/artists/submissions', artists: 'mutra/artists/roster',
    upload: 'mutra/artists/upload', licensing: 'mutra/licensing/requests',
    invoices: 'mutra/licensing/invoices', payouts: 'mutra/licensing/payouts',
    packs: 'mutra/catalogue/packs', characters: 'mutra/catalogue/characters',
    pricing: 'mutra/catalogue/pricing', storage: 'mutra/msystem/storage',
    notifications: 'mutra/msystem/notifications',
    stashscans: 'snowstash/stash/scans', stashcodes: 'snowstash/stash/codes',
    jobs: 'snowstar/jobs', alerts: 'system/alerts', pipeline: 'system/pipeline',
    // parked, but still reachable by hash for the same reason it always was
    clearlist: 'general/people',
  };

  const pageOf = (g, p) => (NAV.find((x) => x.key === g) || { pages: [] })
    .pages.find((x) => x.key === p);

  let group = 'general', page = 'overview', tab = 'today';
  function readHash() {
    let h = (location.hash || '').replace('#', '');
    if (LEGACY[h]) h = LEGACY[h];
    const [g, p, t] = h.split('/');
    const pg = pageOf(g, p);
    if (!pg) { group = 'general'; page = 'overview'; tab = 'today'; return; }
    group = g; page = p;
    tab = (pg.tabs && pg.tabs.includes(t)) ? t : (pg.tabs ? pg.tabs[0] : '');
  }
  readHash();
  const href = () => group + '/' + page + (tab ? '/' + tab : '');
  let days = 30, subTab = 'pending';
  /* Which submissions are ticked, and whose. Module-level because every review
     action ends in load(), which rebuilds the list — kept anywhere more local
     and a batch would lose its selection the moment one row was decided. */
  const subPicked = new Set();
  let subArtist = '';
  /* Which submission rows are open. Module-level because every review action
     ends in load(), which rebuilds the list from scratch — kept anywhere more
     local and a row would slam shut the moment you approved the track in it. */
  const openSubs = new Set();

  const get = (p) => fetch('/api' + p, { credentials: 'same-origin' }).then((r) => {
    if (r.status === 403) throw new Error('forbidden');
    return r.json();
  });
  const post = (p, body) => fetch('/api' + p, {
    method: 'POST', credentials: 'same-origin',
    headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  }).then((r) => r.json());

  function gate() {
    app.innerHTML = `<div class="db-gate"><h1 style="font-family:var(--font-display)">Dashboard</h1>
      <p style="color:var(--muted);margin:14px 0 22px">This page is for the site owner.</p>
      <a class="mbtn mbtn-solid" href="index.html">Back to the site</a></div>`;
  }

  function table(rows, cols, opts = {}) {
    if (!rows.length) return '<p class="db-empty">Nothing yet.</p>';
    const max = opts.barKey ? Math.max(...rows.map((r) => r[opts.barKey] || 0)) : 0;
    return `<table><thead><tr>${cols.map((c) => `<th${c.num ? ' style="text-align:right"' : ''}>${c.label}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr${opts.rowAttr ? opts.rowAttr(r) : ''}>${cols.map((c) => {
        let v = c.get(r);
        if (c.bar && max) v = `${v} <span class="bar" style="width:${Math.round((r[opts.barKey] / max) * 90)}px"></span>`;
        return `<td class="${c.num ? 'num' : ''}">${v}</td>`;
      }).join('')}</tr>`).join('')}</tbody></table>`;
  }

  /* Every other tab slug reads fine as its own label; these two would show as
     "stashscans" / "stashcodes", so they get a spoken name. */
  const TAB_LABEL = { stashscans: 'scans', stashcodes: 'codes' };

  /* Money and dates, once. These existed five times each, and the copies were
     NOT identical — some rounded to whole shekels, some showed agora, some said
     '—' for an empty date and one said 'never'. Collapsing them to a single
     shape would have silently changed what several screens display, and on a
     catalogue where a 99% coupon turns ₪449 into ₪4.49 the difference between
     toFixed(0) and toFixed(2) is the difference between right and wrong. So the
     differences are parameters, and every call site keeps exactly what it showed. */
  const money = (agorot, dp = 2) => '₪' + (Number(agorot || 0) / 100).toFixed(dp);
  const when = (t, { time = false, empty = '—' } = {}) => (t
    ? new Date(t * 1000)[time ? 'toLocaleString' : 'toLocaleDateString']()
    : empty);

  /* A rail down the side, the pages of the current property beside it, and the
     page's own tabs above the content. The rail is the only thing that survives
     a repaint unchanged, which is the point: you always know where you are. */
  /* Which groups the owner has folded open besides the one he is in. Lives for
     the session rather than in storage: the rail should come back predictable
     on a fresh load, not remember a shape from last week. */
  const railOpen = new Set();

  const shell = (inner) => {
    const g = NAV.find((x) => x.key === group) || NAV[0];
    const pg = pageOf(group, page) || g.pages[0];
    return `
    <div class="db-shell">
      <nav class="db-rail">
        <h1>Dashboard</h1>
        ${NAV.map((n) => {
          const isOpen = railOpen.has(n.key) || n.key === group;
          return `
          <div class="db-railgroup${n.key === group ? ' on' : ''}${isOpen ? ' open' : ''}">
            <button class="db-railhead" data-g="${n.key}" aria-expanded="${isOpen}">
              <svg class="db-chev" viewBox="0 0 12 12" width="9" height="9" aria-hidden="true"><path d="M3 1l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              <span>${n.label}</span>
              <i class="db-railcount">${n.pages.length}</i>
            </button>
            <div class="db-railpages"><div class="db-railpages-in">${n.pages.map((p) => `
              <button class="db-railpage${p.key === page && n.key === group ? ' on' : ''}"
                      data-g="${n.key}" data-p="${p.key}">${p.label}</button>`).join('')}</div></div>
          </div>`; }).join('')}
      </nav>
      <div class="db-main">
        <div class="db-crumb">
          <span>${g.label}</span><b>${pg ? pg.label : ''}</b>
        </div>
        ${pg && pg.tabs ? `<div class="db-subtabs">${pg.tabs.map((t) =>
          `<button class="db-subtab${t === tab ? ' on' : ''}" data-t="${t}">${t}</button>`).join('')}</div>` : ''}
        ${inner}
      </div>
    </div>`;
  };

  function paint(inner) {
    app.innerHTML = shell(inner);
    /* A heading does two jobs now that the rail is an accordion, and which one
       depends on where you already are. A shut group opens AND goes to its
       first page, because a heading that shows nothing when clicked is still a
       dead end. The group you are already in just shuts, so the rail can be
       folded down to the one property you are working on. */
    app.querySelectorAll('.db-railhead').forEach((b) => b.addEventListener('click', () => {
      const n = NAV.find((x) => x.key === b.dataset.g);
      if (!n || !n.pages.length) return;
      if (n.key === group) {
        const box = b.closest('.db-railgroup');
        const shut = box.classList.toggle('open');
        b.setAttribute('aria-expanded', String(shut));
        if (shut) railOpen.add(n.key); else railOpen.delete(n.key);
        return;
      }
      railOpen.add(n.key);
      go(n.key, n.pages[0].key);
    }));
    app.querySelectorAll('.db-railpage').forEach((b) =>
      b.addEventListener('click', () => go(b.dataset.g, b.dataset.p)));
    /* Sub-tabs replace rather than push: flicking between a page's tabs is
       looking around, not navigating, and it should not fill the back button. */
    app.querySelectorAll('.db-subtab').forEach((b) => b.addEventListener('click', () => {
      tab = b.dataset.t;
      history.replaceState(null, '', '#' + href());
      load();
    }));
  }

  function go(g, p, t) {
    const pg = pageOf(g, p);
    if (!pg) return;
    group = g; page = p;
    tab = (pg.tabs && pg.tabs.includes(t)) ? t : (pg.tabs ? pg.tabs[0] : '');
    history.pushState(null, '', '#' + href());
    load();
  }
  // The overview's KPI cards deep-link by old single-word name; keep that working.
  window.dbGo = (slug) => {
    const target = LEGACY[slug] || slug;
    const [g, p, t] = target.split('/');
    go(g, p, t);
  };

  /* One painter per page/tab. This was a twenty-four branch if-ladder testing a
     single variable; as a table it is the same information, except the nav can
     now be checked against it rather than drifting away from it — see the
     coverage assertion at the bottom of this file. */
  const ROUTES = {
    'general/ask':                 () => paintAsk(),
    'general/visits':              () => paintVisits(),
    'general/money':               () => paintMoney(),
    'general/owed':                () => paintOwed(),
    'audioctor/flow':              () => paintFlow(),
    'audioctor/map':               () => paintMap(),
    'general/overview/today':      () => paintOverview(),
    'general/overview/traffic':    () => paintStats(),
    'general/overview/demand':     () => paintDemand(),
    'general/inbox':               () => paintInbox(),
    'general/people':              () => paintMembers(),
    'general/reset':               () => paintReset(),
    'general/editor/notes':        () => paintNotes(),
    'general/editor/coupons':      () => paintCoupons(),
    'general/editor/newsletter':   () => paintNewsletter(),
    'mutra/artists/roster':        () => paintArtists(),
    'mutra/artists/submissions':   () => paintSubmissions(),
    'mutra/artists/upload':        () => paintUpload(),
    'mutra/licensing/requests':    () => paintLicensing(),
    'mutra/licensing/granted':     () => paintLicensing(),
    'mutra/licensing/invoices':    () => paintInvoices(),
    'mutra/licensing/payouts':     () => paintPayouts(),
    'mutra/catalogue/packs':       () => paintCollections('pack'),
    'mutra/catalogue/characters':  () => paintCollections('character'),
    'mutra/catalogue/pricing':     () => paintPricing(),
    'mutra/msystem/storage':       () => paintStorage(),
    'mutra/msystem/notifications': () => paintMail(),
    'snowstash/stash/scans':       () => paintStashScans(),
    'snowstash/stash/codes':       () => paintStashCodes(),
    'audioctor/ad/subscribers':    () => paintAudioctor('subscribers'),
    'audioctor/ad/people':         () => paintAudioctor('people'),
    'audioctor/ad/usage':          () => paintAudioctorUsage(),
    'audioctor/ad/tests':          () => paintAudioctorTests(),
    'audioctor/ad/give':           () => paintAudioctorGive(),
    'audioctor/ad/keys':           () => paintAudioctor('keys'),
    'audioctor/ad/reports':        () => paintAudioctorReports(),
    'audioctor/ad/orders':         () => paintAudioctor('orders'),
    'audioctor/ad/codes':          () => paintAudioctor('codes'),
    'audioctor/ad/releases':       () => paintAudioctor('releases'),
    'streamdaw/sdaw/orders':       () => paintStreamdaw('orders'),
    'streamdaw/sdaw/subscriptions': () => paintStreamdaw('subscriptions'),
    'streamdaw/sdaw/people':       () => paintStreamdaw('people'),
    'streamdaw/sdaw/keys':         () => paintStreamdaw('keys'),
    'streamdaw/sdaw/reports':      () => paintStreamdawReports(),
    'streamdaw/sdaw/health':       () => paintStreamdawHealth(),
    'streamdaw/sdaw/codes':        () => paintStreamdaw('codes'),
    'streamdaw/sdaw/releases':     () => paintStreamdaw('releases'),
    'streamdaw/sdaw/updates':      () => paintStreamdawUpdates(),
    'snowstar/jobs':               () => paintJobs(),
    'system/health/routes':        () => paintHealth('routes'),
    'system/health/people':        () => paintHealth('people'),
    'system/health/errors':        () => paintHealth('errors'),
    'system/alerts':               () => paintAlerts(),
    'system/pipeline':             () => paintPipeline(),
  };

  async function load() {
    /* `return await`, not `return`. Returning the promise from inside the try
       hands the rejection to nobody — a signed-out visitor got an uncaught
       "forbidden" in the console instead of the sign-in gate below. */
    try {
      /* Inbox and Licensing keep their own chip state, so their tabs address
         one painter; everything else is a page per tab. */
      if (page === 'inbox') { inboxTab = tab; return await paintInbox(); }
      if (page === 'licensing' && (tab === 'requests' || tab === 'granted')) {
        licTab = tab === 'requests' ? 'new' : 'granted';
        return await paintLicensing();
      }
      const fn = ROUTES[href()] || ROUTES[group + '/' + page];
      if (fn) return await fn();
      paint('<p class="db-empty">That page has moved. Pick one from the left.</p>');
    } catch (e) {
      if (e.message === 'forbidden') gate();
      else paint(`<p class="db-empty">Couldn’t load that right now — try a refresh.</p>`);
    }
  }



  /* ── approve / reject, with somewhere to say why ──────────────────────────
     A native prompt() cannot be styled, cannot be reopened, blocks the page
     while it is up, and — the reason it had to go — is indistinguishable from
     a browser warning, so it read as an error rather than a question. This is
     a field under the row, which also means the note can be written while the
     declaration is open next to it. */
  function openReviewNote(item, status) {
    const box = item.querySelector('.rv-review');
    if (!box) return;
    const approving = status === 'approved';
    box.hidden = false;
    box.innerHTML = `
      <label class="rv-fld"><span>${approving
        ? 'Note to the artist (optional)'
        : 'Tell them why — they will see this'}</span>
        <textarea class="rv-rnote" rows="2" placeholder="${approving
          ? 'Anything you want them to know'
          : 'The reason, in your words'}"></textarea></label>
      <label class="rv-quiet"><input type="checkbox" class="rv-notify" checked>
        <span>Email the artist</span></label>
      <div class="rv-racts">
        <button type="button" class="rv-btn ${approving ? 'rv-ok' : 'rv-no'} rv-rgo">${
          approving ? 'Approve' : 'Reject'}</button>
        <button type="button" class="rv-btn rv-rcancel">Cancel</button>
      </div>
      <p class="rv-hint">Untick to decide without telling them — for re-filing a
        stem, fixing a mis-tag, or tracks already agreed face to face.</p>`;
    const ta = box.querySelector('.rv-rnote');
    ta.focus();
    const notifyBox = box.querySelector('.rv-notify');
    const goBtn = box.querySelector('.rv-rgo');
    const syncLabel = () => {
      goBtn.textContent = (approving ? 'Approve' : 'Reject')
        + (notifyBox.checked ? ' and notify' : ' quietly');
    };
    notifyBox.addEventListener('change', syncLabel); syncLabel();
    box.querySelector('.rv-rcancel').addEventListener('click', () => {
      box.hidden = true; box.innerHTML = '';
    });
    box.querySelector('.rv-rgo').addEventListener('click', () => {
      const notify = box.querySelector('.rv-notify').checked;
      if (!approving && notify && !ta.value.trim()) {
        // A rejection with no reason is the one case worth blocking: the artist
        // gets an email that tells them nothing and they will just ask.
        // Only when it is actually being sent — a silent reject needs no speech.
        ta.focus();
        box.querySelector('.rv-hint').textContent = 'A reason, please — they only get this once.';
        return;
      }
      commitReview(item, status, ta.value.trim(), notify);
    });
  }

  /* Deleting an artist takes their uploads, their declarations and their
     account with it, so it asks the server what that means BEFORE asking the
     human anything. The confirm number is the server's own count: a dashboard
     left open since three more uploads arrived cannot delete files it never
     listed. Sold tracks refuse outright — that record is owed to a buyer. */
  async function deleteArtistFlow(who, body, say) {
    const dry = await post('/artists/delete', body);
    if (!dry || dry.error) {
      say((dry && dry.hint) || 'Could not read what that would delete.');
      return false;
    }
    const bits = [`${dry.subs} upload${dry.subs === 1 ? '' : 's'}`];
    if (dry.decls) bits.push(`${dry.decls} signed declaration${dry.decls === 1 ? '' : 's'}`);
    if (dry.collabs) bits.push(`${dry.collabs} credit${dry.collabs === 1 ? '' : 's'}`);
    let warn = '';
    if (dry.sold && dry.sold.length) {
      say(`${who} has tracks that have been licensed (${dry.sold.join(', ')}). `
        + 'That record has to stand — revoke those licences first if it really must go.');
      return false;
    }
    if (dry.published && dry.published.length) {
      warn = `\n\n${dry.published.length} of their tracks are LIVE in the catalogue `
        + `(${dry.published.slice(0, 4).join(', ')}${dry.published.length > 4 ? '…' : ''}). `
        + 'Deleting leaves those rows in the catalogue with no owner behind them.';
    }
    if (!confirm(`Delete ${who}?\n\nThis takes ${bits.join(', ')}.`
      + `${warn}\n\nAudio moves to trash rather than being destroyed. Nothing else can be undone.`)) return false;
    const r = await post('/artists/delete',
      { ...body, confirm: dry.subs, force: !!(dry.published && dry.published.length) });
    if (!r || !r.ok) {
      say(r && r.error === 'confirm_mismatch'
        ? 'Their uploads changed while you were reading. Reloading.'
        : (r && r.hint) || 'Could not delete that.');
      return false;
    }
    return true;
  }

  async function commitReview(item, status, note, notify = true) {
    const id = Number(item.dataset.id);
    const go = item.querySelector('.rv-rgo');
    if (go) { go.disabled = true; go.textContent = 'Saving…'; }
    const r = await post('/submissions/review', { id, status, note, notify });
    if (r && r.error) {
      if (go) { go.disabled = false; go.textContent = 'Try again'; }
      return;
    }
    load();
  }

  /** Amend a filed declaration. The signed text and signature are never
      touched — that is the legal artefact. This edits the routing copy on
      top of it: title, splits, controllers, the ACUM flag and the lane,
      which is what decides who gets paid and whether a track can self-serve.
      A genuine SHARE change still needs a fresh signature from the artist. */
  function openDeclEditor(item, items) {
    const box = item.querySelector('.rv-editor');
    if (!box.hidden) { box.hidden = true; box.innerHTML = ''; return; }
    const id = Number(item.dataset.id);
    const s = items.find((x) => x.id === id) || {};
    let collabs = [];
    try { collabs = JSON.parse(s.collabs || '[]'); } catch {}
    let ctrl = {};
    try { ctrl = JSON.parse(s.controllers || '{}'); } catch {}
    const controllers = ctrl.controllers || [];

    const cRow = (c = {}) => `
      <div class="rv-crow">
        <input placeholder="Name" value="${esc(c.name || '')}" data-f="name">
        <input placeholder="their@email.com" value="${esc(c.email || '')}" data-f="email">
        <input placeholder="%" value="${c.share_bp ? c.share_bp / 100 : ''}" data-f="pct">
        <button type="button" class="rv-x">✕</button>
      </div>`;
    const kRow = (c = {}) => `
      <div class="rv-krow">
        <input placeholder="Label, publisher or agent" value="${esc(c.name || '')}" data-f="name">
        <select data-f="scope">${['recording', 'song', 'both'].map((o) =>
          `<option${c.scope === o ? ' selected' : ''}>${o}</option>`).join('')}</select>
        <input placeholder="Territory" value="${esc(c.territory || '')}" data-f="territory">
        <button type="button" class="rv-x">✕</button>
      </div>`;

    box.hidden = false;
    box.innerHTML = `
      <label class="rv-fld"><span>Title</span><input class="rv-title" value="${esc(s.title || '')}" maxlength="200"></label>
      <div class="rv-fld"><span>Splits — co-owners</span><div class="rv-collabs">${collabs.map(cRow).join('')}</div>
        <button type="button" class="rv-add" data-add="collab">＋ Add co-owner</button>
        <p class="rv-hint">Editing a share here changes who gets paid but does <b>not</b> re-sign anything — the snapshot inside the signed declaration stays as filed. A real change of share needs a fresh signature from the artist.</p></div>
      <div class="rv-fld"><span>Controlled by</span><div class="rv-ctrls">${controllers.map(kRow).join('')}</div>
        <button type="button" class="rv-add" data-add="ctrl">＋ Add</button></div>
      <label class="rv-chk"><input type="checkbox" class="rv-acumbox"${s.acum ? ' checked' : ''}>
        <span>Registered with ACUM or another society</span></label>
      <label class="rv-fld"><span>Lane</span><select class="rv-lanesel">
        <option value="quote"${s.lane !== 'instant' ? ' selected' : ''}>Custom quote</option>
        <option value="instant"${s.lane === 'instant' ? ' selected' : ''}>Instant licence</option>
      </select></label>
      <div class="rv-acts"><button type="button" class="rv-btn rv-ok rv-savedecl">Save changes</button>
        <span class="rv-stat"></span></div>`;

    const bind = () => box.querySelectorAll('.rv-x').forEach((x) =>
      x.addEventListener('click', () => { x.parentElement.remove(); }));
    bind();
    box.querySelectorAll('.rv-add').forEach((b) => b.addEventListener('click', () => {
      const which = b.dataset.add;
      const host = box.querySelector(which === 'collab' ? '.rv-collabs' : '.rv-ctrls');
      host.insertAdjacentHTML('beforeend', which === 'collab' ? cRow() : kRow());
      bind();
    }));

    box.querySelector('.rv-savedecl').addEventListener('click', async () => {
      const stat = box.querySelector('.rv-stat');
      stat.textContent = 'Saving…';
      const read = (sel, fields) => [...box.querySelectorAll(sel)].map((r) => {
        const o = {};
        fields.forEach((f) => { o[f] = r.querySelector(`[data-f="${f}"]`).value.trim(); });
        return o;
      });
      const body = {
        id,
        title: box.querySelector('.rv-title').value,
        acum: box.querySelector('.rv-acumbox').checked,
        lane: box.querySelector('.rv-lanesel').value,
        collaborators: read('.rv-crow', ['name', 'email', 'pct'])
          .filter((c) => c.name || c.email).map((c) => ({ name: c.name, email: c.email, share_pct: parseFloat(c.pct) || 0 })),
        controllers: read('.rv-krow', ['name', 'scope', 'territory']).filter((c) => c.name),
      };
      try {
        const r = await fetch('/api/submissions/amend', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'failed');
        stat.textContent = 'Saved.';
        setTimeout(load, 500);
      } catch (e) {
        stat.textContent = e.message === 'shares_exceed_100'
          ? 'Those shares add up to more than 100%.' : 'Couldn’t save that.';
      }
    });
  }


  /* ── upload: the same two-step flow artists.html uses (file to R2 first,
        declaration on submit), for uploading as yourself or on behalf of a
        managed artist who will countersign later. ── */
  let upStaged = [];
  let upNextId = 1;

  async function paintUpload() {
    let managed = [];
    try { managed = (await get('/artistreg')).artists || []; } catch {}
    paint(`
      <section class="db-card">
        <h3>Upload tracks</h3>
        <label class="up-field"><span>Official artist name</span>
          <select id="upAs">
            <option value="">Myself</option>
            ${managed.map((a) => `<option value="${a.id}">${esc(a.name)}${a.claimed_user_id ? ' ✓ claimed' : ''}${a.email ? '' : ' · no profile yet'}</option>`).join('')}
            <option value="new">＋ New artist…</option>
          </select></label>
        <div class="up-field"><span>Also credit</span>
          <div id="upAlsoRows"></div>
          <button type="button" class="rv-add" id="upAlsoAdd">＋ Add another artist</button>
          <p class="rv-hint">Anyone added here gets a record in your roster, so you can build their
            profile and assign more tracks to them later.</p>
        </div>
        <div id="upNew" hidden class="up-2col">
          <label class="up-field"><span>Their name</span><input id="upNewName" maxlength="80"></label>
          <label class="up-field"><span>Their email</span><input id="upNewEmail" type="email" maxlength="254"></label>
        </div>
        <label class="up-drop" id="upDrop">
          <b>Drop audio here</b> or click to choose — wav, mp3, aiff, flac, m4a, ogg
          <input type="file" id="upFile" multiple accept=".wav,.mp3,.aif,.aiff,.flac,.m4a,.ogg" hidden>
        </label>
        <ul class="up-list" id="upList" hidden></ul>

        <div id="upRights" hidden>
          <div class="up-field"><span>Ownership &amp; control</span>
            <label class="up-chk"><input type="checkbox" id="upShared"> <span>Shared ownership with someone else</span></label>
            <label class="up-chk"><input type="checkbox" id="upControlled"> <span>Someone else has a say in commercial use</span></label>
          </div>
          <div id="upCollabs" hidden><div id="upCollabRows"></div>
            <button type="button" class="rv-add" id="upAddCollab">＋ Add co-owner</button>
            <p class="rv-hint" id="upShareLeft"></p></div>
          <div id="upCtrls" hidden><div id="upCtrlRows"></div>
            <button type="button" class="rv-add" id="upAddCtrl">＋ Add whoever has a say</button></div>
          <label class="up-chk"><input type="checkbox" id="upAcum"> <span>Registered with ACUM or another society</span></label>
          <blockquote class="up-decl" id="upDecl"></blockquote>
          <label class="up-chk"><input type="checkbox" id="upAgree"> <span>I confirm the above</span></label>
          <label class="up-field"><span>Type your full legal name to sign</span><input id="upSign" maxlength="120"></label>
          <p class="up-lane" id="upLane"></p>
          <button class="rv-btn rv-ok" id="upSubmit" disabled>Submit</button>
          <span class="rv-stat" id="upStat"></span>
        </div>
      </section>`);

    const $$ = (x) => document.getElementById(x);
    $$('upAs').addEventListener('change', () => { $$('upNew').hidden = $$('upAs').value !== 'new'; upSync(); });
    $$('upDrop').addEventListener('click', () => $$('upFile').click());
    ['dragover', 'dragenter'].forEach((e) => $$('upDrop').addEventListener(e, (ev) => { ev.preventDefault(); $$('upDrop').classList.add('over'); }));
    ['dragleave', 'drop'].forEach((e) => $$('upDrop').addEventListener(e, (ev) => { ev.preventDefault(); $$('upDrop').classList.remove('over'); }));
    $$('upDrop').addEventListener('drop', (ev) => upStage([...ev.dataTransfer.files]));
    $$('upFile').addEventListener('change', () => { upStage([...$$('upFile').files]); $$('upFile').value = ''; });
    ['upShared', 'upControlled', 'upAcum', 'upAgree'].forEach((id) => $$(id).addEventListener('change', upSync));
    $$('upSign').addEventListener('input', upSync);
    $$('upAddCollab').addEventListener('click', () => { upRow('upCollabRows', 'collab'); upSync(); });
    $$('upAddCtrl').addEventListener('click', () => { upRow('upCtrlRows', 'ctrl'); upSync(); });
    $$('upAlsoAdd').addEventListener('click', () => {
      const host = $$('upAlsoRows');
      host.insertAdjacentHTML('beforeend',
        `<div class="up-also"><input data-f="name" list="up-roster" placeholder="Artist or stage name" maxlength="120">
         <button type="button" class="rv-x">✕</button></div>
         <datalist id="up-roster">${managed.map((a) => `<option value="${esc(a.name)}">`).join('')}</datalist>`);
      host.querySelectorAll('.rv-x').forEach((x) => { x.onclick = () => { x.parentElement.remove(); }; });
    });
    $$('upSubmit').addEventListener('click', upSubmit);
    upStaged = [];
    upPaint();
  }

  function upRow(host, kind) {
    const el = document.getElementById(host);
    el.insertAdjacentHTML('beforeend', kind === 'collab'
      ? `<div class="rv-crow"><input placeholder="Name" data-f="name"><input placeholder="their@email.com" data-f="email"><input placeholder="%" data-f="pct"><button type="button" class="rv-x">✕</button></div>`
      : `<div class="rv-krow"><input placeholder="Label, publisher or agent" data-f="name"><select data-f="scope"><option>recording</option><option>song</option><option>both</option></select><input placeholder="Territory" data-f="territory"><button type="button" class="rv-x">✕</button></div>`);
    el.querySelectorAll('.rv-x').forEach((x) => { x.onclick = () => { x.parentElement.remove(); upSync(); }; });
    el.querySelectorAll('input,select').forEach((i) => { i.oninput = upSync; });
  }

  function upStage(files) {
    const ok = files.filter((f) => /\.(wav|mp3|aiff?|flac|m4a|ogg)$/i.test(f.name));
    for (const f of ok) {
      if (f.size > 95 * 1024 * 1024) continue;
      const item = { _id: upNextId++, file: f, title: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim(), key: null, pct: 0, error: null };
      upStaged.push(item);
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', '/api/artist/upload?filename=' + encodeURIComponent(f.name));
      xhr.withCredentials = true;
      xhr.upload.onprogress = (e) => { if (e.lengthComputable) { item.pct = Math.round(e.loaded / e.total * 100); upPaint(); } };
      xhr.onload = () => {
        try { const d = JSON.parse(xhr.responseText); xhr.status === 200 ? (item.key = d.key) : (item.error = d.error || 'failed'); }
        catch { item.error = 'failed'; }
        upPaint();
      };
      xhr.onerror = () => { item.error = 'network'; upPaint(); };
      xhr.send(f);
    }
    upPaint();
  }

  function upPaint() {
    const list = document.getElementById('upList');
    if (!list) return;
    list.hidden = !upStaged.length;
    document.getElementById('upRights').hidden = !upStaged.length;
    list.innerHTML = upStaged.map((s, i) => `<li><b>${esc(s.title)}</b>
      <span>${s.error ? '⚠ ' + esc(s.error) : s.key ? 'uploaded ✓' : 'uploading… ' + s.pct + '%'}</span>
      <button type="button" data-i="${i}" class="rv-x">✕</button></li>`).join('');
    list.querySelectorAll('.rv-x').forEach((b) => { b.onclick = () => { upStaged.splice(Number(b.dataset.i), 1); upPaint(); }; });
    upSync();
  }

  const UP_DECL = {
    solo: 'This track is entirely mine. I made it and own all rights to it — the composition and the recording. Any samples, loops or presets are licensed for commercial use. Mutra may license it to clients worldwide.',
    shared: 'I share ownership of this track. The list of co-owners and their shares is complete and correct. Every co-owner has given me permission to submit it and let Mutra license it to clients worldwide.',
    behalf: 'Submitted by Snowstar on behalf of the credited artist, who has confirmed the ownership details above are correct and authorises Mutra to license this track to clients worldwide.',
  };

  function upSync() {
    const $$ = (x) => document.getElementById(x);
    if (!$$('upRights')) return;
    const behalf = $$('upAs').value !== '';
    const shared = !behalf && $$('upShared').checked;
    const controlled = !behalf && $$('upControlled').checked;
    const kind = behalf ? 'behalf' : (shared ? 'shared' : 'solo');
    $$('upDecl').textContent = UP_DECL[kind];
    $$('upCollabs').hidden = !(shared || behalf);
    $$('upCtrls').hidden = !controlled;
    if ((shared || behalf) && !$$('upCollabRows').children.length && shared) upRow('upCollabRows', 'collab');
    if (controlled && !$$('upCtrlRows').children.length) upRow('upCtrlRows', 'ctrl');

    const collabs = upRead('upCollabRows', ['name', 'email', 'pct']);
    let sharesOk = true;
    if (shared) {
      const bps = collabs.map((c) => Math.round(parseFloat(c.pct || 0) * 100));
      const left = 10000 - bps.reduce((a, b) => a + b, 0);
      $$('upShareLeft').textContent = left >= 1
        ? `That leaves you with ${Number((left / 100).toFixed(2))}%.`
        : 'Shares total more than 100% — you must keep a share.';
      sharesOk = left >= 1 && collabs.length > 0 && collabs.every((c, i) =>
        c.name.length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email) && bps[i] >= 1);
    } else { $$('upShareLeft').textContent = ''; }
    const ctrls = upRead('upCtrlRows', ['name', 'scope', 'territory']).filter((c) => c.name);
    const ctrlOk = !controlled || ctrls.length > 0;

    const lane = (shared || controlled || (behalf && collabs.length)) ? 'quote' : 'instant';
    const laneEl = $$('upLane');
    laneEl.className = 'up-lane ' + lane;
    laneEl.textContent = lane === 'instant'
      ? 'Clear to license — instant lane.'
      : 'Custom quote — every licence comes through you first.';

    const ready = upStaged.length && upStaged.every((s) => s.key || s.error) && upStaged.some((s) => s.key);
    const signed = $$('upAgree').checked && $$('upSign').value.trim().length >= 2;
    $$('upSubmit').disabled = !(ready && signed && sharesOk && ctrlOk);
    const n = upStaged.filter((s) => s.key).length;
    $$('upSubmit').textContent = n ? `Submit ${n} track${n === 1 ? '' : 's'}` : 'Submit';
  }

  function upRead(host, fields) {
    return [...document.getElementById(host).children].map((r) => {
      const o = {}; fields.forEach((f) => { o[f] = r.querySelector(`[data-f="${f}"]`).value.trim(); }); return o;
    }).filter((o) => o.name || o.email);
  }

  async function upSubmit() {
    const $$ = (x) => document.getElementById(x);
    const stat = $$('upStat');
    $$('upSubmit').disabled = true;
    stat.textContent = 'Submitting…';
    try {
      let managedId = null;
      const as = $$('upAs').value;
      if (as === 'new') {
        const r = await post('/managed-artists', { name: $$('upNewName').value.trim(), email: $$('upNewEmail').value.trim() });
        if (r.error) throw new Error(r.error);
        managedId = r.id;
      } else if (as) managedId = Number(as);

      // every extra credited name becomes a real roster record
      const also = [...document.querySelectorAll('#upAlsoRows [data-f="name"]')]
        .map((i) => i.value.trim()).filter((v) => v.length >= 2);
      if (also.length) { try { await post('/artistreg/ensure', { names: also }); } catch {} }

      const behalf = !!managedId;
      const shared = !behalf && $$('upShared').checked;
      const controlled = !behalf && $$('upControlled').checked;
      const declaration = {
        kind: behalf ? 'behalf' : (shared ? 'shared' : 'solo'),
        signed_name: $$('upSign').value.trim(),
        acum: $$('upAcum').checked,
        collaborators: (shared || behalf)
          ? upRead('upCollabRows', ['name', 'email', 'pct']).map((c) => ({ name: c.name, email: c.email, share_pct: parseFloat(c.pct) || 0 }))
          : [],
        controllers: controlled ? upRead('upCtrlRows', ['name', 'scope', 'territory']).filter((c) => c.name) : [],
      };
      let done = 0;
      for (const s of upStaged.filter((x) => x.key && !x.done)) {
        const r = await post('/artist/submissions', { title: s.title, key: s.key, declaration, managed_artist_id: managedId || undefined });
        if (r.error) throw new Error(r.error);
        s.done = true; done++;
      }
      upStaged = upStaged.filter((s) => !s.done);
      stat.textContent = `${done} submitted — they're in the review queue.`;
      upPaint();
    } catch (e) {
      stat.textContent = 'Couldn’t submit: ' + e.message;
      upSync();
    }
  }


  /* ── clearlist: channels licensees have asked us to whitelist ── */
  async function paintClearlistAdmin() {
    const d = await get('/channels/all');
    const P = d.platforms || {};
    const rows = d.channels || [];
    const pending = rows.filter((c) => c.status === 'pending');
    paint(`
      <div class="pl-intro">
        <h2>Clearlist</h2>
        <p>Channels licensees have asked us to whitelist. A licence doesn't stop Content ID —
        it matches audio, not paperwork — so a properly licensed track can still collect an
        automated claim unless the channel is whitelisted in advance.
        <b>${pending.length} waiting.</b></p>
      </div>
      ${rows.length ? `<table class="pl-tbl cl-admin">
        <thead><tr><th>Who</th><th>Platform</th><th>Channel</th><th>Added</th><th>Status</th><th></th></tr></thead>
        <tbody>${rows.map((c) => `
          <tr data-id="${c.id}">
            <td>${esc(c.name || c.email)}</td>
            <td>${esc((P[c.platform] || {}).label || c.platform)}</td>
            <td class="cl-a-val">${esc(c.value)}</td>
            <td>${fmt(c.created_at)}</td>
            <td><span class="cl-status ${esc(c.status)}">${c.status === 'cleared' ? 'cleared'
              : c.status === 'rejected' ? 'not cleared' : 'pending'}</span></td>
            <td class="cl-a-acts">
              ${c.status !== 'cleared' ? '<button class="rv-btn rv-ok" data-s="cleared">Mark cleared</button>' : ''}
              ${c.status !== 'rejected' ? '<button class="rv-btn" data-s="rejected">Can’t clear</button>' : ''}
              ${c.status !== 'pending' ? '<button class="rv-btn" data-s="pending">Back to pending</button>' : ''}
            </td>
          </tr>`).join('')}</tbody></table>`
        : '<p class="db-empty">No channels submitted yet.</p>'}`);

    app.querySelectorAll('.cl-a-acts .rv-btn').forEach((b) => b.addEventListener('click', async () => {
      const id = Number(b.closest('tr').dataset.id);
      b.disabled = true;
      try { await post('/channels/status', { id, status: b.dataset.s }); await paintClearlistAdmin(); }
      catch { b.disabled = false; }
    }));
  }

  /* ── pipeline: how a track and a licence actually move through the system,
        which addresses exist and what each is for. Reference, not live data —
        it changes when the architecture changes, not minute to minute. ── */
  function paintPipeline() {
    const stage = (n, title, body, who) => `
      <li class="pl-step">
        <span class="pl-n">${n}</span>
        <div><b>${title}</b><p>${body}</p>${who ? `<span class="pl-who">${who}</span>` : ''}</div>
      </li>`;

    paint(`
      <div class="pl-intro">
        <h2>How a track gets from an artist to a licensed client</h2>
        <p>Two pipelines run side by side: the legal one decides <em>whether</em> a track
        can be licensed and on what terms, the technical one moves the bytes. They meet
        at review, and again at the point of licence.</p>
      </div>

      <div class="pl-cols">
        <section class="db-card pl-col">
          <h3>Legal pipeline</h3>
          <ol class="pl-list">
            ${stage(1, 'Artist declares', 'Ownership and control are asked separately. Owning a track outright and controlling its commercial use are different things — a label, distributor, sub-publisher or sync agent can hold the second without the first.', 'artist')}
            ${stage(2, 'Lane is set by the server', 'Wholly owned and wholly controlled → instant. Anything else → custom quote. The browser proposes; the worker decides and stores it on the submission.', 'automatic')}
            ${stage(3, 'Co-owners recorded, not contacted', 'Splits are stored in whole basis points and must leave the uploader a share. Invitations are queued unsent.', 'automatic')}
            ${stage(4, 'You review', 'Approve or reject in Submissions. Nothing reaches a co-owner or a controlling party until you release it from Notifications.', 'you')}
            ${stage(5, 'Licence issued', 'Instant-lane tracks self-serve. Quote-lane tracks route to you, and only then do you approach whoever else has a say.', 'you / client')}
          </ol>
          <p class="pl-note"><b>Not promised anywhere:</b> collecting or accounting for PRO
          royalties, and no cue-sheet commitment. Public performance stays between the
          licensee and their society.</p>
        </section>

        <section class="db-card pl-col">
          <h3>Technical pipeline</h3>
          <ol class="pl-list">
            ${stage(1, 'Upload', 'Audio streams straight to R2 the moment it is dropped — never gated on paperwork. The signed declaration attaches on submit.', 'artists.html')}
            ${stage(2, 'Stored', 'Originals in the snowstar-mutra R2 bucket; rows in the snowstar-members D1 database. Served over cdn.snowstar.company.', 'Cloudflare')}
            ${stage(3, 'Catalog', 'js/mutra-data.js ships as a static file. Your edits live server-side as per-slug patches and merge over it at load, so regenerating the file never wipes an edit.', 'D1 track_overrides')}
            ${stage(4, 'Site', 'GitHub Pages serves the static site. /api/* is a Cloudflare Worker on the same origin, so the session cookie stays first-party and HttpOnly.', 'Pages + Worker')}
            ${stage(5, 'Mail out', 'Resend sends. Cloudflare Email Routing receives and forwards. They live on different hostnames and do not conflict.', 'Resend')}
          </ol>
          <p class="pl-note"><b>Pending:</b> snowstar.company is not yet verified in Resend, so
          outbound still uses the sandbox sender and only reaches you. The branded addresses
          below switch on by themselves once it is.</p>
        </section>
      </div>

      <section class="db-card">
        <h3>Addresses</h3>
        <table class="pl-tbl">
          <thead><tr><th>Address</th><th>Direction</th><th>What it is for</th></tr></thead>
          <tbody>
            <tr><td><code>submissions@</code></td><td>in</td><td>Artist signups and new uploads land here. Internal.</td></tr>
            <tr><td><code>artists@</code></td><td>out</td><td>Us contacting signed-up artists.</td></tr>
            <tr><td><code>legal@</code></td><td>out</td><td>Co-owner and rights-holder contact on a new submission. Reply-to matches.</td></tr>
            <tr><td><code>hello@</code></td><td>in / out</td><td>General enquiries. Reply-to on everything transactional.</td></tr>
            <tr><td><code>licensing@</code>, <code>info@</code>, <code>ori@</code></td><td>in</td><td>Existing aliases, all forwarding to you.</td></tr>
            <tr><td>catch-all</td><td>in</td><td>Anything else at the domain, so a misspelling never bounces.</td></tr>
          </tbody>
        </table>
        <p class="pl-note">Cloudflare Email Routing, 8 of 200 rules used, free with no forwarding
        cap. It receives and forwards only — sending as these addresses is Resend's job.</p>
      </section>

      <section class="db-card">
        <h3>Where mail can actually originate</h3>
        <ul class="pl-flat">
          <li><b>Password resets</b> — sent immediately to whoever asked. Not gated, by design.</li>
          <li><b>New-submission alerts</b> — to you only.</li>
          <li><b>Daily digest</b> — to you only, 07:00 UTC via cron.</li>
          <li><b>Co-owner invitations</b> — <b>queued unsent</b>. They wait in Notifications until you approve each one.</li>
          <li><b>Managed artists you upload for</b> — receive nothing at all, ever.</li>
        </ul>
      </section>`);
  }

  /* ── overview ── */
  async function paintOverview() {
    const [stats, subs, mail, artists] = await Promise.all([
      get('/stats?days=30'), get('/submissions?status=pending'),
      get('/mailbox'), get('/artists'),
    ]);
    const t = stats.totals || {};
    const pendingMail = (mail.outbox || []).filter((m) => !m.sent_at).length;
    const card = (n, label, to) => `<div class="db-card" data-go="${to}"><b class="grad-text">${n}</b><span>${label}</span></div>`;
    paint(`
      <div class="db-cards">
        ${card(t.visits || 0, 'Visits · 30d', 'stats')}
        ${card(t.plays || 0, 'Plays · 30d', 'stats')}
        ${card((stats.members || []).length, 'Members', 'members')}
        ${card((artists.artists || []).length, 'Artists', 'artists')}
        ${card((subs.submissions || []).length, 'Pending tracks', 'submissions')}
        ${card(pendingMail, 'Mail to approve', 'notifications')}
      </div>
      <div class="db-grid">
        <div class="db-panel"><h2>Most played · 30d</h2>
          ${table((stats.topTracks || []).slice(0, 8), [
            { label: 'Track', get: (r) => esc(r.slug) },
            { label: 'Plays', num: true, bar: true, get: (r) => r.plays },
          ], { barKey: 'plays' })}</div>
        <div class="db-panel"><h2>Quick actions</h2>
          <p class="db-empty" style="padding-top:4px">
            <a href="index.html#work" style="text-decoration:underline">Edit works</a> ·
            <a href="index.html#clients" style="text-decoration:underline">Edit client logos</a> ·
            <a href="artists.html" style="text-decoration:underline">Upload as artist</a> ·
            <a href="mutra.html" style="text-decoration:underline">Open the catalog</a></p>
          <p class="db-empty">Site texts, sections and note pins are edited on the pages themselves — sign in and use the floating pill.</p></div>
      </div>`);
    // The cards name their destination the old way; dbGo maps it to the new nav.
    app.querySelectorAll('[data-go]').forEach((c) =>
      c.addEventListener('click', () => window.dbGo(c.dataset.go)));
  }

  /* ── the newsletter ──────────────────────────────────────────────────
     What this replaces: members.filter(newsletter).map(email) copied to the
     clipboard. The opt-in column had been collected honestly since the first
     signup and never once used to send anything.

     Sending is off by default and the screen says so, because Resend's free
     tier is 100 a day — a list of 400 is a queue that drains over five days,
     not a button. Everything except the actual sending works meanwhile:
     audiences, drafts, both templates, and a test to yourself with a live
     unsubscribe link in it. */
  let draft = null;
  async function paintNewsletter() {
    const d = await get('/newsletter');
    const a = (draft && draft.audience) || {};
    const qs = new URLSearchParams({
      ...(a.vertical ? { vertical: a.vertical } : {}),
      ...(a.intent ? { intent: a.intent } : {}),
      ...(a.artistsOnly ? { artists: '1' } : {}),
      ...(a.hasLicensed ? { licensed: '1' } : {}),
      ...(a.hasUploaded ? { uploaded: '1' } : {}),
      ...(a.optedInOnly === false ? { all: '1' } : {}),
    }).toString();
    const aud = await get('/newsletter/audience' + (qs ? '?' + qs : ''));

    paint(`
      <div class="db-panel"><h2>Newsletter
        <span class="pill ${d.sending ? 'good' : 'warn'}">${d.sending ? 'sending on' : 'sending off'}</span></h2>
        <p class="db-empty" style="padding-top:0">Cloudflare's mail binding only reaches verified
          addresses — in practice just you — so everything goes through Resend, whose free tier is
          <b>${d.daily_cap} a day</b>. A list of 400 is a queue that drains over days rather than a
          button that fires once. Drafts, audiences, templates and a test to yourself all work with
          sending switched off.</p>
        <div class="st-door">
          <button class="rv-btn ${d.sending ? '' : 'rv-ok'}" data-send="${d.sending ? 'off' : 'on'}">${
            d.sending ? 'Switch sending off' : 'Switch sending on'}</button>
        </div>
      </div>

      <div class="db-panel"><h2>Who it goes to <span class="pill">${aud.count || 0}</span></h2>
        <p class="db-empty" style="padding-top:0">Built from what people have actually done, not from a
          tag somebody remembered to set. Opted-out addresses are excluded whatever the filter says —
          ${aud.suppressed || 0} on the suppression list.</p>
        <div class="sd-new">
          <select id="nl-vert"><option value="">Any vertical</option>${
            ['mutra', 'snowstar', 'snowstash', 'streamdaw'].map((v) =>
            `<option value="${v}"${a.vertical === v ? ' selected' : ''}>${v}</option>`).join('')}</select>
          <select id="nl-intent"><option value="">Any intent</option>${
            ['license', 'sell', 'claim', 'app', 'scan'].map((v) =>
            `<option value="${v}"${a.intent === v ? ' selected' : ''}>came to ${v}</option>`).join('')}</select>
          <label class="rv-quiet"><input type="checkbox" id="nl-art"${a.artistsOnly ? ' checked' : ''}><span>artists only</span></label>
          <label class="rv-quiet"><input type="checkbox" id="nl-lic"${a.hasLicensed ? ' checked' : ''}><span>has licensed</span></label>
          <label class="rv-quiet"><input type="checkbox" id="nl-upl"${a.hasUploaded ? ' checked' : ''}><span>has uploaded</span></label>
          <button class="rv-btn" id="nl-recount">Count</button>
        </div>
        ${aud.count ? `<p class="rv-note">${aud.count} ${aud.count === 1 ? 'person' : 'people'} —
          about ${aud.days} day${aud.days === 1 ? '' : 's'} to send at ${aud.daily_cap}/day.
          First few: ${(aud.sample || []).slice(0, 5).map((e) => esc(e)).join(', ')}</p>`
          : '<p class="rv-note">Nobody matches that. Note the default is opted-in only.</p>'}
      </div>

      <div class="db-panel"><h2>Write it</h2>
        <div class="nl-form">
          <input id="nl-subject" placeholder="Subject" maxlength="200" value="${esc((draft && draft.subject) || '')}">
          <input id="nl-pre" placeholder="Preview line — what shows next to the subject" maxlength="200"
                 value="${esc((draft && draft.preheader) || '')}">
          <textarea id="nl-body" rows="12" placeholder="Blank line between paragraphs. No HTML needed.">${
            esc((draft && draft.body) || '')}</textarea>
          <div class="st-door">
            <select id="nl-tpl">
              <option value="dark"${(draft && draft.template) === 'dark' ? ' selected' : ''}>Dark — like the site</option>
              <option value="cream"${(draft && draft.template) === 'cream' ? ' selected' : ''}>Cream — like the welcome email</option>
            </select>
            <button class="rv-btn" id="nl-save">Save draft</button>
            <button class="rv-btn" id="nl-test">Send me a test</button>
            <button class="rv-btn rv-ok" id="nl-queue">Queue to ${aud.count || 0}</button>
            <span class="rv-note" id="nl-said"></span>
          </div>
        </div>
      </div>

      <div class="db-panel"><h2>Sent <span class="pill">${(d.campaigns || []).length}</span></h2>
        ${table(d.campaigns || [], [
          { label: 'Subject', get: (c) => esc(c.subject) },
          { label: 'State', get: (c) => `<span class="pill ${
              c.status === 'sent' ? 'good' : c.status === 'stopped' ? 'warn' : ''}">${esc(c.status)}</span>` },
          { label: 'Sent', num: true, get: (c) => `${c.sent || 0}${c.total ? ' / ' + c.total : ''}` },
          { label: 'Opted out', num: true, get: (c) => c.unsubs || 0 },
          { label: 'When', num: true, get: (c) => when(c.queued_at || c.created_at) },
          { label: '', get: (c) => (c.status === 'queued' || c.status === 'sending'
              ? `<button class="chip nl-stop" data-id="${c.id}">Stop</button>`
              : `<button class="chip nl-edit" data-id="${c.id}">Reuse</button>`) },
        ])}</div>`);

    const said = (m) => { const e = document.getElementById('nl-said'); if (e) e.textContent = m; };
    const readAudience = () => ({
      vertical: document.getElementById('nl-vert').value || null,
      intent: document.getElementById('nl-intent').value || null,
      artistsOnly: document.getElementById('nl-art').checked,
      hasLicensed: document.getElementById('nl-lic').checked,
      hasUploaded: document.getElementById('nl-upl').checked,
    });
    const readDraft = () => ({
      id: draft && draft.id,
      subject: document.getElementById('nl-subject').value.trim(),
      preheader: document.getElementById('nl-pre').value.trim(),
      body: document.getElementById('nl-body').value,
      template: document.getElementById('nl-tpl').value,
      audience: readAudience(),
    });

    document.getElementById('nl-recount').addEventListener('click', () => {
      draft = { ...(draft || {}), ...readDraft() };
      load();
    });
    document.getElementById('nl-save').addEventListener('click', async () => {
      const r = await post('/newsletter', readDraft());
      if (!r || !r.ok) { said('Subject and body, please.'); return; }
      draft = { ...readDraft(), id: r.id };
      said('Saved.');
    });
    document.getElementById('nl-test').addEventListener('click', async () => {
      said('Saving, then sending…');
      const saved = await post('/newsletter', readDraft());
      if (!saved || !saved.ok) { said('Subject and body, please.'); return; }
      draft = { ...readDraft(), id: saved.id };
      const r = await post('/newsletter/test', { id: saved.id });
      said(r && r.ok ? `Sent to ${r.to} — with a working unsubscribe link in it.`
                     : 'Could not send the test' + (r && r.detail ? ': ' + r.detail : '.'));
    });
    document.getElementById('nl-queue').addEventListener('click', async () => {
      if (!confirm(`Queue this to ${aud.count} ${aud.count === 1 ? 'person' : 'people'}?\n\n`
        + `The list is frozen now, so somebody joining tomorrow will not be mailed.\n`
        + `${d.sending ? `It will go out at ${d.daily_cap} a day.`
                       : 'Sending is OFF, so nothing leaves until you switch it on.'}`)) return;
      const r = await post('/newsletter', { ...readDraft(), queue: true });
      said(r && r.ok ? `Queued to ${r.queued}.` : 'Could not queue that.');
      draft = null;
      load();
    });
    document.querySelectorAll('.nl-stop').forEach((b) => b.addEventListener('click', async () => {
      await post('/newsletter', { stop: Number(b.dataset.id) }); load();
    }));
    document.querySelectorAll('.nl-edit').forEach((b) => b.addEventListener('click', () => {
      const c = (d.campaigns || []).find((x) => x.id === Number(b.dataset.id));
      if (!c) return;
      /* Reuse copies the text into a NEW draft rather than reopening a sent
         one — editing something already delivered would make the record lie. */
      draft = { subject: c.subject, preheader: c.preheader, body: c.body,
                template: c.template, audience: {} };
      load();
    }));
    app.querySelectorAll('[data-send]').forEach((b) => b.addEventListener('click', async () => {
      const on = b.dataset.send === 'on';
      if (on && !confirm('Switch sending on?\n\nQueued campaigns will start going out at '
        + `${d.daily_cap} a day from the next daily run.`)) return;
      await post('/texts', { key: 'config.newsletter-sending', html: on ? 'on' : 'off' });
      load();
    }));
  }

  /* ── clearing test data ───────────────────────────────────────────────
     The platform gets demonstrated, and demonstrating it leaves rows. This is
     the screen for taking them back out, built so it can be used in a hurry
     without that being dangerous: nothing happens until you have read what
     would go, and the confirm number comes from the server rather than from
     this page, so a tab left open while three more uploads arrived cannot
     clear rows it never showed you. */
  let resetEmail = '';
  async function paintReset() {
    const members = (await get('/stats?days=30')).members || [];
    const archive = (await get('/reset/archive')).people || [];
    const pre = resetEmail
      ? await get('/reset/preview?email=' + encodeURIComponent(resetEmail)).catch(() => null)
      : null;

    const rows = pre && pre.counts ? Object.entries(pre.counts).sort((a, b) => b[1] - a[1]) : [];
    paint(`
      <div class="db-panel"><h2>Clear test data</h2>
        <p class="db-empty" style="padding-top:0">Three depths, each including the one before it.
          <b>Activity</b> takes what they did — requests, messages, tracked events — and leaves the
          account and its music alone. <b>Uploads</b> adds their tracks, with the audio moved to
          trash rather than destroyed. <b>Account</b> adds the login itself.
          Since 14 October 2026 <b>Account</b> erases the person everywhere, as the privacy policy
          promises: nothing is archived. Their orders and payments stay for tax, stripped of the
          person. <b>Erase this person</b> is the same for someone who asked to be deleted: owning
          StreamDAW does not stop it. Payments are marked as tests and hidden, never deleted — the
          card was charged at HYP whether or not we keep a row for it.</p>
        <div class="sd-new">
          <input id="rs-email" list="dl-reset" placeholder="Which account?" value="${esc(resetEmail)}" style="flex:2 1 260px">
          <button class="rv-btn" id="rs-look">Show me what would go</button>
        </div>
        ${dl('dl-reset', members.map((m) => m.email))}
        ${!pre ? '' : pre.error ? `<p class="rv-note">${esc(pre.error)}</p>` : `
          <div class="rs-box">
            <b>${esc((pre.account && (pre.account.artist_name || pre.account.name)) || resetEmail)}</b>
            ${pre.account ? `<span class="rv-note">joined ${when(pre.account.created_at)} via ${
              esc(pre.account.signup_source || 'unknown')}</span>` : '<span class="rv-note">no account — loose rows only</span>'}
            ${pre.blocked ? `<div class="db-warn warn" style="margin-top:10px">${esc(pre.blocked)}</div>` : ''}
            ${rows.length ? `<table style="margin-top:10px"><tbody>${rows.map(([t, n]) =>
              `<tr><td>${esc(t.replace(/_/g, ' '))}</td><td class="num">${n}</td></tr>`).join('')}</tbody></table>`
              : '<p class="db-empty">Nothing to clear.</p>'}
            ${pre.money && pre.money.rows ? `<p class="rv-note">${pre.money.rows} payment${
              pre.money.rows === 1 ? '' : 's'} totalling ${money(pre.money.agorot, 2)} will be marked
              as tests and hidden, not deleted.</p>` : ''}
            ${pre.published && pre.published.length ? `<p class="rv-note">Live in the catalogue:
              ${pre.published.map((x) => esc(x)).join(', ')} — these come out too.</p>` : ''}
            ${pre.kept && Object.keys(pre.kept).length ? `<p class="rv-note">Kept if the account goes (tax, agreements):
              ${Object.entries(pre.kept).map(([t, n]) => `${n} ${esc(t.replace(/_/g, ' '))}`).join(', ')}.</p>` : ''}
            ${rows.length && (!pre.blocked || !pre.eraseBlocked) ? `<div class="rs-acts">
              ${[...(!pre.blocked ? [['activity', 'Clear activity'], ['uploads', 'Clear activity + uploads'],
                 ['account', 'Clear everything (erases the person)']] : []),
                 ...(!pre.eraseBlocked ? [['erase', 'Erase this person (they asked)']] : [])].map(([t, label]) =>
                `<button class="rv-btn ${t === 'account' || t === 'erase' ? 'rv-no' : ''} rs-go" data-tier="${t}"
                         data-confirm="${pre.confirm}">${label}</button>`).join('')}
            </div>` : ''}
          </div>`}
      </div>

      <div class="db-panel"><h2>Archived people <span class="pill">${archive.length}</span></h2>
        <p class="db-empty" style="padding-top:0">Accounts cleared before 14 October 2026, under the
          old rule that kept the address. Nothing is added here any more, and erasing a person
          removes their row.</p>
        ${table(archive, [
          { label: 'Email', get: (p) => esc(p.email) },
          { label: 'Name', get: (p) => esc(p.artist_name || p.name || '') },
          { label: 'Came from', get: (p) => esc(p.source || '') },
          { label: 'Why', get: (p) => esc(p.reason || '') },
          { label: 'Cleared', num: true, get: (p) => when(p.archived_at) },
        ])}</div>`);

    const look = document.getElementById('rs-look');
    if (look) look.addEventListener('click', () => {
      resetEmail = (document.getElementById('rs-email').value || '').trim();
      load();
    });
    document.querySelectorAll('.rs-go').forEach((b) => b.addEventListener('click', async () => {
      const tier = b.dataset.tier;
      const label = { activity: 'their activity', uploads: 'their activity and uploads',
                      account: 'EVERYTHING, including the account', erase: 'EVERYTHING about this person' }[tier];
      if (!confirm(`Clear ${label} for ${resetEmail}?\n\n`
        + (tier === 'account' || tier === 'erase' ? 'Nothing is archived: the person is erased. Orders stay for tax, without them. ' : '')
        + (tier === 'erase' ? 'Their payments stay in the books (real, not marked as tests). ' : 'Payments are hidden, not deleted. ')
        + 'Audio goes to trash. This cannot be undone.')) return;
      b.disabled = true; b.textContent = 'Clearing…';
      const r = await post('/reset/apply',
        { email: resetEmail, tier, confirm: Number(b.dataset.confirm) });
      if (!r || !r.ok) {
        alert(r && r.error === 'confirm_mismatch'
          ? 'Their data changed while this was open. Reloading so you can look again.'
          : (r && r.hint) || 'Could not clear that.');
        load();
        return;
      }
      alert('Cleared: ' + (r.done || []).join(', ') + '.');
      resetEmail = '';
      load();
    }));
  }

  /* Bug reports. Separate fetch from the rest of the StreamDAW admin because these
     are long free text and arrive on their own schedule. */
  /* Audioctor's problem reports. The same triage as StreamDAW's, against
     /api/audioctor/reports. The app has to be wired to post to
     /api/audioctor/report before anything arrives, and the empty state says
     that rather than leaving a blank table to be read as "no problems". */
  async function paintAudioctorReports() {
    const d = await get('/audioctor/reports');
    const rows = d.reports || [];
    const fresh = rows.filter((r) => r.status === 'new').length;
    const ctx = (c) => {
      if (!c) return '';
      try {
        const o = JSON.parse(c);
        return Object.entries(o).filter(([, v]) => v !== null && v !== '')
          .map(([k, v]) => `${k}=${typeof v === 'object' ? JSON.stringify(v) : v}`).join(' · ').slice(0, 300);
      } catch { return String(c).slice(0, 200); }
    };
    paint(`<div>
      ${fresh ? `<div class="db-warn warn" style="margin-bottom:16px"><b>${fresh} unread
        ${fresh === 1 ? 'report' : 'reports'}.</b></div>` : ''}
      <div class="db-panel"><h2>Problem reports <span class="pill">${rows.length}</span></h2>
        ${rows.length ? '' : `<p class="db-empty" style="padding-top:0">Nothing here — and that is
          not the same as nobody having trouble. The channel exists
          (<code>POST /api/audioctor/report</code>, no account needed) but the app does not send to
          it yet. Until it does, this table stays empty whatever happens.</p>`}
        ${table(rows, [
          { label: 'When', get: (r) => when(r.created_at, { time: true }) },
          { label: 'From', get: (r) => `${esc(r.source)}${r.email ? '<br><small>' + esc(r.email) + '</small>' : ''}` },
          { label: 'What', get: (r) => `${r.status === 'new' ? '<b style="color:#e8b04b">● </b>' : ''}${esc(r.body)}
              <br><small style="opacity:.6">${esc(ctx(r.context))}</small>` },
          { label: '', get: (r) => r.status === 'closed' ? ''
              : `<button class="chip ad-rep" data-id="${r.id}" data-to="${r.status === 'new' ? 'seen' : 'closed'}">${
                  r.status === 'new' ? 'mark read' : 'close'}</button>` },
        ])}</div></div>`);

    document.querySelectorAll('.ad-rep').forEach((b) => b.addEventListener('click', async () => {
      await post('/audioctor/reports', { id: Number(b.dataset.id), status: b.dataset.to });
      load();
    }));
  }

  async function paintStreamdawReports() {
    const d = await get('/streamdaw/reports');
    const rows = d.reports || [];
    const fresh = rows.filter((r) => r.status === 'new').length;
    const dt = (t) => when(t, { time: true });
    const ctx = (c) => {
      if (!c) return '';
      try {
        const o = JSON.parse(c);
        return Object.entries(o).filter(([, v]) => v !== null && v !== '')
          .map(([k, v]) => `${k}=${typeof v === 'object' ? JSON.stringify(v) : v}`).join(' · ').slice(0, 300);
      } catch { return String(c).slice(0, 200); }
    };
    paint(`
      ${fresh ? `<div class="db-warn warn" style="margin-bottom:16px"><b>${fresh} unread
        ${fresh === 1 ? 'report' : 'reports'}.</b></div>` : ''}
      <div class="db-panel"><h2>Bug reports <span class="pill">${rows.length}</span></h2>
        <p class="db-empty" style="padding-top:0">Sent from the plug-in's ⓘ panel and from the
          listener page. No account needed — a report that requires signing in is a report
          nobody sends.</p>
        ${table(rows, [
          { label: 'When', get: (r) => dt(r.created_at) },
          { label: 'From', get: (r) => `${esc(r.source)}${r.email ? '<br><small>' + esc(r.email) + '</small>' : ''}` },
          { label: 'What', get: (r) => `${r.status === 'new' ? '<b style="color:#e8b04b">● </b>' : ''}${esc(r.body)}
              <br><small style="opacity:.6">${esc(ctx(r.context))}</small>` },
          { label: '', get: (r) => r.status === 'closed' ? ''
              : `<button class="chip sd-rep" data-id="${r.id}" data-to="${r.status === 'new' ? 'seen' : 'closed'}">${
                  r.status === 'new' ? 'mark read' : 'close'}</button>` },
        ])}</div>`);
    document.querySelectorAll('.sd-rep').forEach((b) => b.addEventListener('click', async () => {
      await post('/streamdaw/reports', { id: Number(b.dataset.id), status: b.dataset.to });
      load();
    }));
  }

  /* StreamDAW › App › health. Every StreamDAW Mac runs its own relay; while a stream is on
     air that relay posts a heartbeat every 30 s (worker/src/streamdaw-telemetry.js): who is
     connected and how each one's line holds up, as their own page measures it. Live first,
     then the last 24 hours. A row opens that stream: its people now and its last six hours.
     Refreshes itself every 10 s while the tab is open. Nothing here names anybody: ids are
     hashes, the Mac is its licence's hashed machine id. */
  let sdHealthSel = null, sdHealthTimer = null;
  async function paintStreamdawHealth() {
    const d = await get('/streamdaw/health');
    const t = d.totals || {}, rows = d.streams || [];
    const dash = '<span style="opacity:.4">—</span>';
    const n = (v, dp = 0) => (v == null ? dash : Number(v).toFixed(dp));
    const dur = (sec) => { sec = Math.max(0, sec | 0); const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, x = sec % 60;
      return h ? `${h}h ${String(m).padStart(2, '0')}m` : m ? `${m}m ${String(x).padStart(2, '0')}s` : `${x}s`; };
    const ago = (sec) => (sec < 5 ? 'now' : sec < 90 ? `${sec}s ago` : sec < 5400 ? `${Math.round(sec / 60)}m ago` : `${Math.round(sec / 3600)}h ago`);
    // a number worth a look (amber) or hurting somebody (red)
    const grade = (v, warn, bad, dp = 0, sfx = '') => (v == null ? dash
      : `<span style="${v >= bad ? 'color:#ef4444;font-weight:600' : v >= warn ? 'color:#eab308' : ''}">${Number(v).toFixed(dp)}${sfx}</span>`);
    const low = (v, warn, bad) => (v == null ? dash
      : `<span style="${v <= bad ? 'color:#ef4444;font-weight:600' : v <= warn ? 'color:#eab308' : ''}">${Math.round(v)}</span>`);
    const STATUS = { on: ['On', '#34d399'], paused: ['Paused', '#eab308'], 'no-signal': ['No signal', '#ef4444'], off: ['Off', 'var(--muted)'] };
    const status = (s) => { const [label, c] = STATUS[s.status] || [s.status, 'var(--muted)'];
      return `<span style="display:inline-flex;align-items:center;gap:6px;font-weight:600"><i style="width:8px;height:8px;border-radius:50%;background:${c};display:inline-block"></i>${esc(label)}</span>`
        + (s.ended ? `<br><small style="opacity:.6">${esc(s.ended)}</small>` : ''); };

    if (sdHealthSel && !rows.some((r) => r.id === sdHealthSel)) sdHealthSel = null;
    let detail = '';
    if (sdHealthSel) {
      const one = await get('/streamdaw/health/stream?id=' + encodeURIComponent(sdHealthSel));
      const S = one.samples || [], LEVEL = ['fine', 'strained', 'in trouble'];
      const spark = (key, colour, label) => {
        const pts = S.filter((x) => x[key] != null);
        if (pts.length < 2) return `<p class="db-empty" style="padding:6px 0">${label}: not enough samples yet.</p>`;
        const t0 = pts[0].at, t1 = pts[pts.length - 1].at, top = Math.max(1, ...pts.map((x) => x[key])) * 1.15, W = 600, H = 60;
        const path = pts.map((x, i) => `${i ? 'L' : 'M'}${((x.at - t0) / Math.max(1, t1 - t0) * W).toFixed(1)},${(H - 2 - x[key] / top * (H - 6)).toFixed(1)}`).join('');
        return `<div style="margin:4px 0 12px"><small style="color:var(--muted);letter-spacing:.08em;text-transform:uppercase">${label} · up to ${Math.round(Math.max(...pts.map((x) => x[key])) * 10) / 10}</small>
          <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:60px;display:block">
          <path d="${path}" fill="none" stroke="${colour}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg></div>`;
      };
      const st = one.stream || {};
      detail = `<div class="db-panel"><h2>Mac ${esc((st.machine || '?').slice(0, 6))} <span class="pill">${esc(st.mode === 'inEar' ? 'in-ear' : 'live')}</span>
          <span class="pill">${esc(st.source || '?')}</span> <span class="pill">${n(st.tracks)} track(s)</span></h2>
        <div class="db-grid">${spark('a_jitter_ms', '#eab308', 'Audio jitter, ms')}${spark('a_loss_pct', '#ef4444', 'Audio loss, %')}
          ${spark('listeners', 'currentColor', 'People')}${spark('v_fps', '#34d399', 'Video frames a second')}</div>
        ${table(one.people || [], [
          { label: 'Person', get: (p) => `<code>${esc(p.id || '?')}</code>` },
          { label: 'Device', get: (p) => esc(p.kind) },
          { label: 'Connected', get: (p) => dur(p.sec), num: true },
          { label: 'Play', get: (p) => (p.playing ? 'on' : '<span style="opacity:.5">off</span>') },
          { label: 'Health', get: (p) => `<span style="${p.level === 2 ? 'color:#ef4444' : p.level === 1 ? 'color:#eab308' : ''}">${LEVEL[p.level || 0]}</span>` },
          { label: 'Buffer ms', get: (p) => (p.audio ? low(p.audio.marginMs, 120, 60) : dash), num: true },
          { label: 'RTT ms', get: (p) => n(p.audio && p.audio.rttMs), num: true },
          { label: 'Jitter ms', get: (p) => grade(p.audio && p.audio.jitterMs, 20, 60, 1), num: true },
          { label: 'Loss', get: (p) => grade(p.audio && p.audio.lossPct, 0.5, 3, 1, '%'), num: true },
          { label: 'Underruns', get: (p) => grade(p.audio && p.audio.underruns, 1, 10), num: true },
          { label: 'kb/s', get: (p) => n(p.audio && p.audio.kbps), num: true },
          { label: 'FPS', get: (p) => (p.video ? low(p.video.fps, 12, 6) : dash), num: true },
          { label: 'Dropped', get: (p) => (p.video ? grade(p.video.dropped, 30, 300) : dash), num: true },
          { label: 'Video loss', get: (p) => (p.video ? grade(p.video.lostPct, 1, 5, 1, '%') : dash), num: true },
        ])}
        <p class="db-empty" style="padding-bottom:0">Measured by each listener's own page: jitter is how unevenly the audio arrives
          against how evenly it was sent; loss is packets that never came; buffer is the audio held ahead of the playhead.</p></div>`;
    }

    paint(`
      <div class="db-kpis">
        <div class="db-kpi"><b>${t.liveStreams || 0}</b><span>Live streams</span></div>
        <div class="db-kpi"><b>${t.peopleNow || 0}</b><span>Connected now</span></div>
        <div class="db-kpi"><b>${t.sittings24h || 0}</b><span>Sittings, 24 h</span></div>
        <div class="db-kpi"><b>${t.minutesConnected24h || 0}</b><span>Minutes connected, 24 h</span></div>
        <div class="db-kpi"><b>${t.machines24h || 0}</b><span>Macs, 24 h</span></div>
        <div class="db-kpi"><b>${t.freeLimitHits24h || 0}</b><span>Free hour used up, 24 h</span></div>
      </div>
      <div class="db-panel" style="margin-top:16px"><h2>Streams, last 24 hours <span class="pill">${rows.length}</span></h2>
        ${rows.length ? table(rows, [
          { label: 'Status', get: status },
          { label: 'Mac', get: (s) => `<code>${esc((s.machine || '?').slice(0, 6))}</code>` },
          { label: 'Plan · app', get: (s) => `${esc(s.tier || '?')} · ${esc(s.app || '?')}` },
          { label: 'On air', get: (s) => dur(s.on_air_sec), num: true },
          { label: 'Connected', get: (s) => dur(s.connected_sec), num: true },
          { label: 'People', get: (s) => `${n(s.listeners)}<span style="opacity:.5"> / ${n(s.peak)}</span>`, num: true },
          { label: 'Jitter ms', get: (s) => `${grade(s.a_jitter_ms, 20, 60, 1)}<span style="opacity:.5"> / ${n(s.a_jitter_max_ms, 1)}</span>`, num: true },
          { label: 'Loss', get: (s) => grade(s.a_loss_pct, 0.5, 3, 1, '%'), num: true },
          { label: 'Underruns', get: (s) => grade(s.a_underruns, 1, 10), num: true },
          { label: 'Audio kb/s', get: (s) => n(s.a_kbps), num: true },
          { label: 'FPS', get: (s) => (s.v_fps == null ? dash : low(s.v_fps, 12, 6)), num: true },
          { label: 'Dropped', get: (s) => grade(s.v_dropped, 30, 300), num: true },
          { label: 'Heard', get: (s) => ago(s.ageSec), num: true },
        ], { rowAttr: (s) => ` data-sd="${esc(s.id)}" style="cursor:pointer${s.id === sdHealthSel ? ';background:rgba(128,128,128,.12)' : ''}"` })
        : '<p class="db-empty">No StreamDAW stream has reported in the last 24 hours. Each one reports while it is on air, when its host has Settings › Usage on.</p>'}
      </div>
      ${detail}`);
    document.querySelectorAll('[data-sd]').forEach((tr) => tr.addEventListener('click', () => {
      sdHealthSel = tr.dataset.sd === sdHealthSel ? null : tr.dataset.sd;
      load();
    }));
    clearTimeout(sdHealthTimer);
    sdHealthTimer = setTimeout(() => { if (href() === 'streamdaw/sdaw/health' && !document.hidden) load(); }, 10000);
  }

  /* StreamDAW › App › updates (2026-10-15, worker/src/streamdaw-updates.js). Every StreamDAW app
     asks at launch and once a day, with its version, the relay + pages bundle it runs, and a random
     install id (never its machine id): that is what "in use" counts. Bundles are published from the
     StreamDAW repo (scripts/publish-bundle.sh); here they can be pulled (every app stops using one
     within a day, when nobody is in a session). An app version can be marked:
       nag        a stronger banner on its control page ("please update"), closed for 4 hours at a time
       dangerous  GO LIVE refused with your message and the download link (a session already on air is not cut)
     Offline, a Mac never blocks. The notes of the version marked latest (Releases) are its "what's new". */
  async function paintStreamdawUpdates() {
    const d = await get('/streamdaw/updates/admin');
    const t = d.totals || {}, apps = d.apps || [], bundles = d.bundles || [], relays = d.relays || [];
    const attr = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const POL = { ok: ['ok', ''], nag: ['nag', 'warn'], dangerous: ['dangerous', 'warn'] };
    const pol = (p) => { const [l, c] = POL[p] || POL.ok; return `<span class="pill ${c}"${p === 'dangerous' ? ' style="color:#ef4444;border-color:rgba(239,68,68,.5)"' : ''}>${l}</span>`; };
    const relayName = (v) => (v === '0' || !v ? "the app's own" : esc(v));
    paint(`
      <div class="db-kpis">
        <div class="db-kpi"><b>${t.installs7d || 0}</b><span>Macs seen, 7 days</span></div>
        <div class="db-kpi"><b>${t.installs30d || 0}</b><span>Macs seen, 30 days</span></div>
        <div class="db-kpi"><b>${t.onLatest7d || 0}</b><span>On the latest (${esc(d.latest || '—')}), 7 days</span></div>
        <div class="db-kpi"><b>${bundles.filter((b) => b.status === 'active').length}</b><span>Bundles live</span></div>
      </div>
      <div class="db-panel" style="margin-top:16px"><h2>App versions <span class="pill">${apps.length}</span></h2>
        <p class="db-empty" style="padding-top:0">Counted from the daily update check. <b>nag</b>: a stronger banner on that
          version's control page. <b>dangerous</b>: GO LIVE refused there, with your message and the download link.
          The latest's notes are its "what's new". Offline Macs are never blocked.</p>
        ${table(apps, [
          { label: 'Version', get: (a) => `<b>${esc(a.version)}</b>${a.version === d.latest ? ' <span class="pill good">latest</span>' : ''}` },
          { label: 'Macs 1 d', num: true, get: (a) => a.installs1d || 0 },
          { label: '7 d', num: true, get: (a) => a.installs7d || 0 },
          { label: '30 d', num: true, get: (a) => a.installs30d || 0 },
          { label: 'Word', get: (a) => pol(a.policy) },
          { label: 'Set', get: (a) => `<div class="sd-new" style="margin:0;padding:6px 8px" data-ver="${attr(a.version)}">
              <select class="sdu-pol">${['ok', 'nag', 'dangerous'].map((p) => `<option value="${p}"${p === a.policy ? ' selected' : ''}>${p}</option>`).join('')}</select>
              <input class="sdu-msg" placeholder="Message (nag / dangerous)" maxlength="400" value="${attr(a.message)}">
              <input class="sdu-notes" placeholder="What's new (while latest)" maxlength="1200" value="${attr(a.notes)}">
              <button class="rv-btn rv-ok sdu-save">Save</button></div>` },
        ])}
        <div class="sd-new" id="sdu-add" style="margin-top:10px">
          <input id="sdu-ver" placeholder="Another version, e.g. 0.5.8" style="width:160px">
          <select id="sdu-pol"><option value="nag">nag</option><option value="dangerous">dangerous</option><option value="ok">ok</option></select>
          <input id="sdu-msg" placeholder="Message" maxlength="400">
          <button class="rv-btn rv-ok" id="sdu-addbtn">Set</button>
        </div>
        <p class="rv-note" id="sdu-said"></p></div>
      <div class="db-panel"><h2>Relay + pages bundles <span class="pill">${bundles.length}</span></h2>
        <p class="db-empty" style="padding-top:0">Published from the StreamDAW repo: <code>bash scripts/publish-bundle.sh --min-app &lt;first app with updates&gt; --notes "…" --upload</code>.
          Signed on your Mac; each app checks the signature and every file, switches only when nobody is in a session,
          and rolls a bundle back by itself if its relay crashes at start twice (<b>crashed</b>). Pulled: every app leaves it within a day.</p>
        ${table(bundles, [
          { label: 'Bundle', get: (b) => `<b>${esc(b.version)}</b><br><small style="opacity:.6">${esc((b.notes || '').slice(0, 140))}</small>` },
          { label: 'For apps', get: (b) => esc(b.min_app_version) + '+' },
          { label: 'Size', num: true, get: (b) => human(b.bytes) },
          { label: 'Running 7 d', num: true, get: (b) => b.running || 0 },
          { label: 'Crashed', num: true, get: (b) => (b.crashed ? `<b style="color:#ef4444">${b.crashed}</b>` : 0) },
          { label: 'State', get: (b) => (b.status === 'active' ? '<span class="pill good">live</span>' : '<span class="pill warn">pulled</span>') },
          { label: '', get: (b) => `<button class="chip sdu-bundle" data-ver="${attr(b.version)}" data-to="${b.status === 'active' ? 'pulled' : 'active'}">${b.status === 'active' ? 'pull' : 'put back'}</button>` },
          { label: 'Published', num: true, get: (b) => when(b.created_at, { time: true }) },
        ])}</div>
      <div class="db-panel"><h2>Relays running, 7 days</h2>
        ${table(relays, [
          { label: 'Relay + pages', get: (r) => relayName(r.version) },
          { label: 'Macs', num: true, get: (r) => r.installs7d || 0 },
        ])}</div>`);
    const said = (m) => { const el = document.getElementById('sdu-said'); if (el) el.textContent = m; };
    const setPolicy = async (version, policy, message, notes) => {
      if (policy === 'dangerous' && !confirm(`Mark ${version} dangerous? Every Mac on it will refuse GO LIVE (with your message) until it updates.`)) return;
      const r = await post('/streamdaw/updates/admin', { op: 'policy', version, policy, message, notes });
      if (!r || !r.ok) { said(r && r.error === 'bad_version' ? 'That is not a version (like 0.5.8).' : 'Not saved.'); return; }
      load();
    };
    document.querySelectorAll('.sdu-save').forEach((b) => b.addEventListener('click', () => {
      const row = b.closest('[data-ver]');
      setPolicy(row.dataset.ver, row.querySelector('.sdu-pol').value, row.querySelector('.sdu-msg').value.trim(), row.querySelector('.sdu-notes').value.trim());
    }));
    const add = document.getElementById('sdu-addbtn');
    if (add) add.addEventListener('click', () => setPolicy((document.getElementById('sdu-ver').value || '').trim(),
      document.getElementById('sdu-pol').value, (document.getElementById('sdu-msg').value || '').trim(), ''));
    document.querySelectorAll('.sdu-bundle').forEach((b) => b.addEventListener('click', async () => {
      if (b.dataset.to === 'pulled' && !confirm(`Pull bundle ${b.dataset.ver}? Every app running it goes back to the previous one, when nobody is in a session.`)) return;
      const r = await post('/streamdaw/updates/admin', { op: 'bundle', version: b.dataset.ver, status: b.dataset.to });
      if (!r || !r.ok) { alert('That did not go through.'); return; }
      load();
    }));
  }

  /* ── StreamDAW ────────────────────────────────────────────────────────
     The app has had a checkout, entitlements, download tokens and an
     admin-gated coupon endpoint for weeks with nothing on this side calling
     any of it. Four views over one fetch, because they are four questions
     about the same eight rows and re-fetching per tab would be slower and no
     clearer. */
  async function paintStreamdaw(view) {
    const d = await get('/streamdaw/admin');
    const st = d.stats || {};
    const dt = (t) => when(t, { time: true });

    /* Said first, in red, before any table: a pointer to nothing is the whole
       reason this screen was worth building. */
    const blocked = d.blocked ? `
      <div class="db-warn warn" style="margin-bottom:16px">
        <b>Nobody can install the app.</b> ${esc(d.blocked.says)}
        Upload the build to the <code>snowstar-apps</code> bucket, then register it
        under <b>Releases</b>.
      </div>` : '';

    const kpis = `
      <div class="db-kpis">
        <div class="db-kpi"><b>${st.active || 0}</b><span>active licences</span></div>
        <div class="db-kpi"><b>${money(st.revenue || 0, 0)}</b><span>taken</span></div>
        <div class="db-kpi"><b>${st.abandoned || 0}</b><span>left at checkout</span></div>
        <div class="db-kpi"><b>${st.downloads || 0}</b><span>downloads</span></div>
        <div class="db-kpi"><b>${st.freeDownloads14d || 0}</b><span>free downloads, 14 days</span></div>
      </div>`;

    if (view === 'orders') {
      /* Charged but not verified: the card paid and nothing was granted. Reconcile asks HYP again
         (the return it kept) and grants exactly as a verified return; when HYP cannot be asked (a
         return without a signature), it asks for the transaction Id from the HYP portal instead. */
      const owed = (o) => o.status === 'charged_unverified' || o.status === 'verify_failed';
      const stuck = (d.orders || []).filter((o) => o.status === 'charged_unverified');
      const out = paint(`${blocked}${kpis}
        ${stuck.length ? `<div class="db-warn warn" style="margin-bottom:16px"><b>${stuck.length} order(s) charged and not granted.</b>
          The card paid, HYP's check did not confirm it. Press Reconcile on each.</div>` : ''}
        <div class="db-panel"><h2>Orders <span class="pill">${(d.orders || []).length}</span></h2>
          <p class="db-empty" style="padding-top:0"><b>Started</b> means they reached the card page
            and did not come back — not a sale, and not counted as one. ${st.abandoned || 0} of
            ${st.orders || 0} ended that way.</p>
          ${table(d.orders || [], [
            { label: 'Ref', get: (o) => esc(o.ref) },
            { label: 'Who', get: (o) => esc(o.user_name || o.email || '—') },
            { label: 'Plan', get: (o) => esc(o.plan || '—') },
            { label: 'Amount', num: true, get: (o) => (o.amount ? money(o.amount, 0) : 'free') },
            { label: 'Code', get: (o) => esc(o.coupon || '') },
            { label: 'State', get: (o) => `<span class="pill ${
                o.status === 'granted' ? 'good' : o.status === 'started' || owed(o) ? 'warn' : ''}">${esc(o.status)}</span>`
                + (o.hyp_id ? `<br><small>HYP ${esc(o.hyp_id)}</small>` : '') },
            { label: 'When', num: true, get: (o) => dt(o.created_at) },
            { label: '', get: (o) => (owed(o) ? `<button class="chip sd-recon" data-ref="${esc(o.ref)}">Reconcile</button>` : '') },
          ])}</div>`);
      document.querySelectorAll('.sd-recon').forEach((b) => b.addEventListener('click', async () => {
        const ref = b.dataset.ref;
        if (!window.confirm(`Ask HYP about ${ref}? If HYP confirms it, the order is granted like a verified return: Pro, the download link, the key request and the receipt email.`)) return;
        b.disabled = true;
        let r = await post('/streamdaw/reconcile', { ref }).catch(() => null);
        if (r && r.error === 'confirm_in_portal') {
          const typed = window.prompt(`${r.says}\n\nIf it does, type that transaction Id here to grant the order:`, '');
          if (!typed || !typed.trim()) { paintStreamdaw('orders'); return; }
          r = await post('/streamdaw/reconcile', { ref, hyp_id: typed.trim(), portal_checked: true }).catch(() => null);
        }
        window.alert(r && r.ok
          ? (r.already ? `${ref} was already granted.` : `${ref} granted (${r.via === 'verify' ? 'HYP confirmed it' : 'checked in the HYP portal'}). The receipt is on its way.`)
          : r && r.error === 'confirm_in_portal' ? `Not granted: that is not transaction ${r.hyp_id}.`
          : `Not granted: ${r ? r.error + (r.ccode ? ` (HYP CCode ${r.ccode})` : '') : 'no answer'}.`);
        paintStreamdaw('orders');
      }));
      return out;
    }

    /* Pro Monthly (worker/src/streamdaw-subs.js). The cron charges each card token on its day; a
       charge HYP never answered locks that subscription until it is settled here by hand (find the
       ref in HYP's report first), and an "end now" cancel leaves a refund to make in HYP. */
    if (view === 'subscriptions') {
      const subs = d.subscriptions || [], ss = d.subStats || {};
      const stuck = subs.filter((x) => x.charging_at), owed = subs.filter((x) => x.refund_status === 'owed');
      const out = paint(`
        <div class="db-kpis">
          <div class="db-kpi"><b>${ss.active || 0}</b><span>running</span></div>
          <div class="db-kpi"><b>${money(ss.mrr || 0, 2)}</b><span>a month (MRR)</span></div>
          <div class="db-kpi"><b>${ss.pastDue || 0}</b><span>payment due</span></div>
          <div class="db-kpi"><b>${money(ss.refundsOwed || 0, 2)}</b><span>refunds to make</span></div>
        </div>
        ${stuck.length ? `<div class="db-warn warn" style="margin-bottom:16px"><b>${stuck.length} charge(s) got no answer from HYP.</b>
          Find the ref (SDR-…) in HYP's transaction report, then press Paid or Not charged. Nothing is charged on these until you do.</div>` : ''}
        ${owed.length ? `<div class="db-warn warn" style="margin-bottom:16px"><b>${owed.length} refund(s) to make</b> (cancelled with "end now"):
          refund the amount on the last charge in the HYP portal, then press Refunded.</div>` : ''}
        <div class="db-panel"><h2>Pro Monthly <span class="pill">${subs.length}</span></h2>
          ${table(subs, [
            { label: 'Who', get: (x) => `<b>${esc(x.user_name || '—')}</b><br><small>${esc(x.email)}</small>` },
            { label: 'State', get: (x) => `<span class="pill ${x.status === 'active' ? 'good' : x.status === 'past_due' ? 'warn' : ''}">${esc(x.status)}</span>`
                + (x.cancel_when ? `<br><small>cancelled (${esc(x.cancel_when)}, ${esc(x.cancel_via || '')})</small>` : '') },
            { label: 'A month', num: true, get: (x) => money(x.amount, 2) },
            { label: 'Months', num: true, get: (x) => x.periods },
            { label: 'Paid to', num: true, get: (x) => when(x.paid_through) },
            { label: 'Next charge', num: true, get: (x) => (x.next_charge_at ? when(x.next_charge_at) : '—') + (x.attempts ? `<br><small>${x.attempts} failed</small>` : '') },
            { label: 'Card', get: (x) => (x.card_last4 ? '•' + esc(x.card_last4) : '') + (x.has_token ? '' : ' <small>no token</small>') },
            { label: 'Note', get: (x) => esc(x.last_error || '') + (x.refund_due ? `<br><small>refund ${money(x.refund_due, 2)} ${esc(x.refund_status || '')}</small>` : '') },
            { label: '', get: (x) => (x.charging_at ? `<button class="chip sd-sub" data-id="${x.id}" data-act="paid">Paid</button> <button class="chip sd-sub" data-id="${x.id}" data-act="notcharged">Not charged</button>` : '')
                + (x.refund_status === 'owed' ? ` <button class="chip sd-sub" data-id="${x.id}" data-act="refunded">Refunded</button>` : '')
                + (x.status === 'active' || x.status === 'past_due' ? ` <button class="chip sd-sub" data-id="${x.id}" data-act="cancel">Cancel</button>` : '') },
          ])}</div>
        <div class="db-panel"><h2>Charges <span class="pill">${(d.subCharges || []).length}</span></h2>
          ${table(d.subCharges || [], [
            { label: 'Ref', get: (c) => `<code>${esc(c.ref)}</code>` },
            { label: 'Who', get: (c) => esc(c.email) },
            { label: 'Month', num: true, get: (c) => c.period_no + (c.attempt > 1 ? ` <small>try ${c.attempt}</small>` : '') },
            { label: 'Amount', num: true, get: (c) => money(c.amount, 2) },
            { label: 'State', get: (c) => `<span class="pill ${c.status === 'paid' ? 'good' : c.status === 'unknown' || c.status === 'charging' ? 'warn' : ''}">${esc(c.status)}</span>`
                + (c.ccode && c.ccode !== '0' ? ` <small>CCode ${esc(c.ccode)}</small>` : '') + (c.error ? `<br><small>${esc(c.error)}</small>` : '') },
            { label: 'HYP Id', get: (c) => esc(c.hyp_id || '') },
            { label: 'When', num: true, get: (c) => dt(c.created_at) },
          ])}</div>`);
      document.querySelectorAll('.sd-sub').forEach((b) => b.addEventListener('click', async () => {
        const act = b.dataset.act;
        const ask = { paid: 'HYP shows this charge as approved? It is recorded as paid and the month moves on.', notcharged: 'HYP has no such charge? It will be tried again at the next run.',
          refunded: 'Refunded in the HYP portal?', cancel: 'Cancel this subscription at the end of its paid month? The customer is emailed.' }[act];
        if (!window.confirm(ask)) return;
        const hyp_id = act === 'paid' ? (window.prompt('HYP transaction Id (optional):') || '') : '';
        const r = await post('/streamdaw/subscription/admin', { id: Number(b.dataset.id), action: act, hyp_id });
        if (r && r.error) window.alert(r.error);
        paintStreamdaw('subscriptions');
      }));
      return out;
    }

    if (view === 'people') {
      return paint(`${blocked}${kpis}
        <div class="db-panel"><h2>Who owns it <span class="pill">${(d.entitlements || []).length}</span></h2>
          <p class="db-empty" style="padding-top:0">An entitlement is keyed to the email, not the
            account — a purchase can arrive before the buyer has ever signed in.</p>
          ${table(d.entitlements || [], [
            { label: 'Email', get: (e) => esc(e.email || '—') },
            { label: 'Plan', get: (e) => esc(e.plan || '—') },
            { label: 'How', get: (e) => esc(e.source || '—') },
            { label: 'Paid', num: true, get: (e) => (e.amount ? money(e.amount, 0) : 'free') },
            { label: 'Downloads', num: true, get: (e) => e.downloads || 0 },
            { label: 'State', get: (e) => `<span class="pill ${
                e.revoked_at ? 'warn' : 'good'}">${e.revoked_at ? 'revoked' : esc(e.status)}</span>` },
            { label: 'Since', num: true, get: (e) => when(e.created_at) },
          ])}</div>
        ${trialPanel(d.onTrial)}`);
    }

    /* Downloaded it, or on the trial (2026-10-15): everyone who took the free installer or connected a
       Mac, and what their connected Macs did. A Mac shows up once the app's first start connected it
       (apps/streamdaw-connect.html); an installer from before 0.5.9 never asks, so "—". */
    function trialPanel(t) {
      const rows = (t && t.people) || [];
      const mins = (m) => (m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min');
      return `<div class="db-panel"><h2>Downloaded or on the trial <span class="pill">${rows.length}</span></h2>
        <p class="db-empty" style="padding-top:0">${t && t.ok === false ? 'The table for connected Macs is not there yet (worker/schema-streamdaw-macs.sql).'
          : 'Everyone who downloaded the free installer or connected a Mac. Use is what their connected Macs sent (stream health); a Mac is connected at the app\'s first start from 0.5.9 on.'}</p>
        ${table(rows, [
          { label: 'Who', get: (p) => esc(p.name || '—') + (p.email ? '<br><span class="db-note">' + esc(p.email) + '</span>' : '') },
          { label: 'Downloaded', num: true, get: (p) => (p.lastDownload ? when(p.lastDownload, { time: true }) + (p.version ? ' · ' + esc(p.version) : '') : '—') },
          { label: 'Macs', num: true, get: (p) => p.macs || '—' },
          { label: 'Now', get: (p) => (p.tier ? `<span class="pill ${p.tier === 'pro' ? 'good' : ''}">${esc(p.tier)}</span>` + (p.app ? ' ' + esc(p.app) : '') : '—') },
          { label: 'Sittings', num: true, get: (p) => (p.macs ? p.sittings : '—') },
          { label: 'On air', num: true, get: (p) => (p.macs ? mins(p.onAirMin || 0) : '—') },
          { label: 'Most people', num: true, get: (p) => (p.macs ? p.peak : '—') },
          { label: 'Last stream', num: true, get: (p) => (p.lastStream ? when(Math.floor(p.lastStream / 1000), { time: true }) : '—') },
        ])}</div>`;
    }

    /* Licence keys. These are people who have PAID and cannot use what they
       bought until someone runs the keygen, so pending ones come first and the
       command is pre-filled — the whole job is copy, run, paste back. */
    if (view === 'keys') {
      const acts = d.activations || [];
      const pending = acts.filter((a) => a.status === 'pending');
      /* The name is what listeners see as the host; the email rides in the key for the
         buyer's own licence panel. Same command as the "[Admin] Mint…" email. */
      const clean = (t) => String(t || '').replace(/["$`\\]/g, '');
      // The Worker's own command (the v2 pair, and --expires for a key with an end: Pro Monthly);
      // this one only for a Worker from before 2026-10-14 that does not send it.
      const cmd = (a) => a.mint || (`~/.cache/streamdaw/bin/streamdaw-keygen --keyfile ~/.cache/streamdaw/license-keypair-v2.txt `
        + `--name "${clean(a.owner_name)}" `
        + `--email "${clean(a.email).toLowerCase()}" --machines ${a.machine_id}`);
      return paint(`${kpis}
        ${pending.length ? `<div class="db-warn warn" style="margin-bottom:16px">
          <b>${pending.length} ${pending.length === 1 ? 'person has' : 'people have'} paid and cannot
          unlock the app.</b> Run the command on each row, then paste the key back.</div>` : ''}
        <div class="db-panel"><h2>Licence keys <span class="pill">${acts.length}</span></h2>
          <p class="db-empty" style="padding-top:0">Keys are signed with the private key on your own
            Mac — it never touches the server. The minter there (scripts/licence-minter.mjs) sends
            a buyer's first two Macs within a minute while the Mac is awake; anything still waiting
            here is yours to send by hand.</p>
          ${table(acts, [
            { label: 'Who', get: (a) => `<b>${esc(a.owner_name || '—')}</b><br><small>${esc(a.email)}</small>` },
            { label: 'Machine', get: (a) => `<code>${esc(a.machine_id)}</code>` },
            { label: 'Asked', get: (a) => dt(a.requested_at) },
            { label: 'State', get: (a) => a.status === 'issued'
                ? `<span class="pill">issued ${dt(a.issued_at)}</span>`
                : a.status === 'rejected' ? '<span class="pill">rejected</span>'
                : a.status === 'renewing' ? `<span class="pill warn">next month's key, to ${when(a.expires_at)}</span>`
                : a.status === 'deactivated' ? '<span class="pill">deactivated</span>'
                : a.status === 'limit' ? '<b style="color:#e8b04b">over the 2-Mac limit</b>'
                : '<b style="color:#e8b04b">waiting</b>' },
            { label: '', get: (a) => a.status === 'issued' || a.status === 'rejected' || a.status === 'deactivated' ? '' :
                `<button class="chip sd-sign" data-id="${a.id}">Sign here</button>
                 <button class="chip sd-cmd" data-cmd="${esc(cmd(a))}">Copy command</button>
                 <button class="chip sd-key" data-id="${a.id}">Paste key…</button>` },
          ])}</div>`);
      return wireStreamdaw();
    }

    if (view === 'codes') {
      /* Codes for StreamDAW: % or $ off for some payments, or free months with no card; for some products or all;
         how many uses; until when; new customers only. A %/$ code becomes a discount at the reseller the first time
         someone uses it (worker/src/creem-streamdaw.js); a free code never reaches the reseller at all.

         The two prices endpoints are asked for the selling state rather than the admin payload, because that is
         where it is decided: each one answers billing.open once its products and webhook exist (2026-11-13). */
      const [sdSell, adSell] = await Promise.all([
        fetch('/api/streamdaw/prices', { credentials: 'include' }).then((r) => r.json()).catch(() => ({})),
        fetch('/api/audioctor/prices', { credentials: 'include' }).then((r) => r.json()).catch(() => ({})),
      ]);
      const sells = (x, cr) => {
        const open = !!(x && x.open);
        const where = cr && cr.environment === 'live' ? 'live' : 'test mode';
        return open ? `<span class="pill good">selling</span> ${esc(where)}: the products, their prices and the webhook are made.`
                    : `<span class="pill warn">not selling</span> The products, prices and webhook are not made yet (${esc(where)}).`;
      };
      const PRODS = [['all', 'All products'], ['splits', 'Splits'], ['station', 'Station'], ['record', 'Record'], ['compare', 'Compare'], ['party', 'Party']];
      const worth = (c) => {
        const n = Number(c.months || 0);
        if (c.kind === 'free') return `${n} month${n === 1 ? '' : 's'} free`;
        const off = c.kind === 'amount' ? '$' + Math.round(c.value / 100) + ' off' : c.value + '% off';
        return off + (n === 0 ? ', every payment' : n === 1 ? ', first payment' : `, first ${n} payments`);
      };
      paint(`${kpis}
        <div class="db-panel"><h2>Billing <span class="pill">Creem</span></h2>
          <p class="db-empty" style="padding-top:0">StreamDAW: ${(sdSell.billing || {}).billing === 'creem'
            ? sells(sdSell.billing, sdSell.creem) : 'the reseller is off: STREAMDAW_BILLING is not "creem", or CREEM_API_KEY is not set.'}</p>
          <p class="db-empty" style="padding-top:8px">Audioctor: ${adSell.billing === 'creem'
            ? sells(adSell, adSell.creem) : 'the reseller is off: AUDIOCTOR_BILLING is not "creem", or CREEM_API_KEY is not set.'}</p>
          <p class="rv-note" style="margin-top:8px">Both are made on their own the first time someone asks for the
            prices, so there is nothing to press here. Creem is the merchant of record for the apps: it charges the
            card, adds the buyer's own tax and emails them the invoice. Mutra's licences are charged through Max and
            invoiced from morning \u2014 see Money for both in one list.</p>
        </div>
        <div class="db-panel"><h2>Discount codes <span class="pill">${(d.coupons || []).length}</span></h2>
          <p class="db-empty" style="padding-top:0">A code goes in a link (<code>snowstar.company/apps/streamdaw.html?c=CODE</code>)
            or is typed behind "Have a code?" at checkout. Separate from Mutra's codes on purpose.</p>
          <div class="sd-new" style="flex-wrap:wrap">
            <input id="sd-code" placeholder="Code (blank: made up)" maxlength="40">
            <select id="sd-kind"><option value="percent">% off</option><option value="amount">$ off</option><option value="free">Free months</option></select>
            <input id="sd-val" type="number" min="1" placeholder="% or $" style="width:90px">
            <input id="sd-months" type="number" min="0" max="36" placeholder="Payments" title="% or $ off: how many payments it applies to (0 = every one). Free: how many months." style="width:100px">
            <select id="sd-prod" multiple size="3" title="Which products (none picked: all)" style="min-width:140px">${PRODS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>
            <input id="sd-max" type="number" min="0" placeholder="Max uses" style="width:100px">
            <input id="sd-until" type="date" title="Last day it works (blank: no end)">
            <label class="rv-quiet"><input type="checkbox" id="sd-first"><span>new customers only</span></label>
            <input id="sd-note" placeholder="What it is for" maxlength="200">
            <button class="rv-btn rv-ok" id="sd-make">Create</button>
          </div>
          <p class="rv-note" id="sd-hint">% or $ off: Payments = how many payments get it (1 = the first only, 0 = every one). Free months: no card, granted at once.</p>
          ${table(d.coupons || [], [
            { label: 'Code', get: (c) => `<b>${esc(c.code)}</b>` },
            { label: 'Worth', get: (c) => esc(worth(c)) },
            { label: 'For', get: (c) => esc(c.products ? c.products.split(',').map((x) => (PRODS.find((p) => p[0] === x) || [x, x])[1]).join(', ') : 'everything') + (c.first_only ? ' · new customers' : '') },
            { label: 'Used', num: true, get: (c) => `${c.used || 0}${c.max_uses ? ' / ' + c.max_uses : ''}` },
            { label: 'Until', get: (c) => (c.expires_at ? when(c.expires_at) : '—') },
            { label: 'Note', get: (c) => esc(c.note || '') },
            { label: '', get: (c) => `<button class="chip sd-tog" data-id="${c.id}">${
                c.active ? 'on' : 'off'}</button> <button class="chip sd-del" data-id="${c.id}">✕</button>` },
          ])}</div>`);
      return wireStreamdaw();
    }

    // releases
    const out = `${blocked}
      <div class="db-panel"><h2>Releases <span class="pill">${(d.releases || []).length}</span></h2>
        <p class="db-empty" style="padding-top:0">The installer is uploaded to R2 with wrangler —
          it is hundreds of megabytes and has no business travelling through a Worker. This records
          which build customers are served:<br>
          <code>npx wrangler r2 object put snowstar-apps/apps/StreamDAW-1.0.pkg --remote --file ./StreamDAW.pkg</code>
        </p>
        <div class="sd-new">
          <input id="sd-key" placeholder="apps/StreamDAW-1.0.pkg" style="flex:2 1 260px">
          <input id="sd-ver" placeholder="1.0.0" style="width:110px">
          <label class="rv-quiet"><input type="checkbox" id="sd-latest" checked><span>serve this one</span></label>
          <button class="rv-btn rv-ok" id="sd-add">Register</button>
        </div>
        <p class="rv-note" id="sd-said"></p>
        ${table(d.releases || [], [
          { label: 'Version', get: (r) => `<b>${esc(r.version)}</b>` },
          { label: 'File', get: (r) => esc(r.filename || r.r2_key) },
          { label: 'Size', num: true, get: (r) => human(r.bytes) },
          { label: 'Serving', get: (r) => (r.is_latest
              ? '<span class="pill good">live</span>'
              : `<button class="chip sd-promote" data-key="${esc(r.r2_key)}">make live</button>`) },
          { label: 'Added', num: true, get: (r) => when(r.created_at) },
        ])}</div>`;
    paint(out);
    wireStreamdaw();
  }

  /* Wired after paint rather than inside it, because paint() replaces the DOM
     and listeners on replaced nodes do nothing — the same rule the account
     panel's accordion learned. */
  function wireStreamdaw() {
    const said = document.getElementById('sd-said');
    const say = (m) => { if (said) said.textContent = m; };

    /* Licence keys. Copy the pre-filled keygen command, run it, paste the key
       back — the buyer is emailed automatically. */
    document.querySelectorAll('.sd-cmd').forEach((b) => b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.cmd); b.textContent = 'Copied'; }
      catch { window.prompt('Copy this command:', b.dataset.cmd); }
      setTimeout(() => { b.textContent = 'Copy command'; }, 1600);
    }));
    // "Sign here": the Worker signs this request with its own pair now, past the Mac limit too.
    document.querySelectorAll('.sd-sign').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Sign and send this key now?')) return;
      b.disabled = true; b.textContent = 'Signing…';
      const r = await post('/streamdaw/activation/issue', { id: Number(b.dataset.id), mint: true });
      if (!r || !r.ok) { b.disabled = false; b.textContent = 'Sign here'; alert((r && r.error) || 'That did not go through.'); return; }
      load();          // the row flips to "issued" and the buyer has their email
    }));
    document.querySelectorAll('.sd-key').forEach((b) => b.addEventListener('click', async () => {
      // Everything keygen printed is fine: the Worker keeps the key's hex and reads the serial.
      const key = window.prompt('Paste everything keygen printed:');
      if (key === null) return;
      if (key.trim().length < 40) { alert('That looks truncated — paste everything keygen printed.'); return; }
      b.disabled = true; b.textContent = 'Sending…';
      const r = await post('/streamdaw/activation/issue', { id: Number(b.dataset.id), key: key.trim() });
      if (!r || !r.ok) { b.disabled = false; b.textContent = 'Paste key…'; alert((r && r.error) || 'That did not go through.'); return; }
      load();          // the row flips to "issued" and the buyer has their email
    }));
    const add = document.getElementById('sd-add');
    if (add) add.addEventListener('click', async () => {
      const r2_key = (document.getElementById('sd-key').value || '').trim();
      const version = (document.getElementById('sd-ver').value || '').trim();
      if (!r2_key || !version) { say('Both the key and a version, please.'); return; }
      add.disabled = true; say('Checking the bucket…');
      const r = await post('/streamdaw/release', {
        r2_key, version, is_latest: document.getElementById('sd-latest').checked });
      add.disabled = false;
      if (!r || !r.ok) {
        say(r && r.hint ? r.hint
          : r && r.error === 'need_key_and_version' ? 'Both the key and a version, please.'
          : 'Could not register that build.');
        return;
      }
      load();
    });
    document.querySelectorAll('.sd-promote').forEach((b) => b.addEventListener('click', async () => {
      await post('/streamdaw/release', { promote: b.dataset.key });
      load();
    }));
    const make = document.getElementById('sd-make');
    if (make) make.addEventListener('click', async () => {
      const kind = document.getElementById('sd-kind').value;
      const value = Number(document.getElementById('sd-val').value);
      if (kind !== 'free' && (!Number.isFinite(value) || value <= 0)) { document.getElementById('sd-val').focus(); return; }
      if (kind === 'free' && !(Number(document.getElementById('sd-months').value) > 0)) { document.getElementById('sd-months').focus(); return; }
      make.disabled = true;
      const until = document.getElementById('sd-until').value;
      const r = await post('/streamdaw/coupon', {
        code: (document.getElementById('sd-code').value || '').trim(),
        kind,
        value: kind === 'free' ? 100 : value,
        months: Number(document.getElementById('sd-months').value) || 0,
        products: [...document.getElementById('sd-prod').selectedOptions].map((o) => o.value).join(','),
        max_uses: Number(document.getElementById('sd-max').value) || 0,
        expires_at: until ? Math.floor(Date.parse(until + 'T23:59:59') / 1000) : null,
        first_only: document.getElementById('sd-first').checked ? 1 : 0,
        note: (document.getElementById('sd-note').value || '').trim(),
      });
      make.disabled = false;
      if (!r || !r.ok) { alert(r && r.error === 'code_taken' ? 'That code is taken.' : r && r.reason ? r.reason : 'Could not create it.'); return; }
      load();
    });
    document.querySelectorAll('.sd-tog').forEach((b) => b.addEventListener('click', async () => {
      await post('/streamdaw/coupon', { toggle: Number(b.dataset.id) }); load();
    }));
    document.querySelectorAll('.sd-del').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Delete this code? Anyone holding it will be turned away.')) return;
      await post('/streamdaw/coupon', { remove: Number(b.dataset.id) }); load();
    }));
  }

  /* ── stats (ported from stats.html) ── */
  async function paintStats() {
    const d = await get('/stats?days=' + days);
    const t = d.totals || {};
    paint(`
      <div style="display:flex;gap:8px;margin-bottom:16px">${[7, 30, 90].map((n) =>
        `<button class="chip ${n === days ? 'active' : ''}" data-days="${n}">${n} days</button>`).join('')}</div>
      <div class="db-cards">
        <div class="db-card"><b class="grad-text">${t.visits || 0}</b><span>Visits</span></div>
        <div class="db-card"><b class="grad-text">${t.plays || 0}</b><span>Track plays</span></div>
        <div class="db-card"><b class="grad-text">${t.licenses || 0}</b><span>License clicks</span></div>
        <div class="db-card"><b class="grad-text">${t.views || 0}</b><span>Page views</span></div>
      </div>
      <div class="db-grid">
        <div class="db-panel"><h2>Most played tracks</h2>${table(d.topTracks || [], [
          { label: 'Track', get: (r) => esc(r.slug) },
          { label: 'Plays', num: true, bar: true, get: (r) => r.plays },
          { label: 'People', num: true, get: (r) => r.listeners },
        ], { barKey: 'plays' })}</div>
        <div class="db-panel"><h2>License clicks</h2>${table(d.licenses || [], [
          { label: 'Track', get: (r) => esc(r.slug) },
          { label: 'Clicks', num: true, bar: true, get: (r) => r.clicks },
        ], { barKey: 'clicks' })}</div>
        <div class="db-panel"><h2>Where they came from</h2>${table(d.referrers || [], [
          { label: 'Source', get: (r) => esc(r.src) },
          { label: 'Visits', num: true, bar: true, get: (r) => r.visits },
        ], { barKey: 'visits' })}</div>
        <div class="db-panel"><h2>Countries</h2>${table(d.countries || [], [
          { label: 'Country', get: (r) => esc(r.country) },
          { label: 'Visits', num: true, bar: true, get: (r) => r.visits },
        ], { barKey: 'visits' })}</div>
        <div class="db-panel" style="grid-column:1/-1"><h2>Track engagement <span class="pill">order tried vs. time spent</span></h2>
          <p class="db-empty" style="padding-top:0">Avg. position is which try in a session a track usually is (1st, 2nd…) —
            low position + short avg. listen means people reach it early and bail; that's your optimization signal.</p>
          ${table(d.engagement || [], [
            { label: 'Track', get: (r) => esc(r.slug) },
            { label: 'Tried by', num: true, get: (r) => r.sessions },
            { label: 'Avg. position', num: true, get: (r) => r.avg_position ? Number(r.avg_position).toFixed(1) : '—' },
            { label: 'Listens (timed)', num: true, get: (r) => r.listens || '—' },
            { label: 'Avg. listened', num: true, get: (r) => r.avg_duration ? fmtDur(r.avg_duration) : '—' },
          ])}</div>
        <div class="db-panel" style="grid-column:1/-1"><h2>Behavior <span class="pill">the intent engine</span></h2>
          <p class="db-empty" style="padding-top:0">A <b>behavior</b> row is the intent engine deciding a visitor
            was browsing and hesitating (with how deep they were and their score). <b>promo_seen</b> is a strip
            shown at that moment; <b>promo_click</b> is the strip earning a click — seen without clicks means the
            moment was right but the offer was not. Frustrated visitors are deliberately shown nothing.</p>
          ${(d.promos || []).length ? table(d.promos, [
            { label: 'Event', get: (r) => esc(r.type) },
            { label: 'Detail', get: (r) => esc(r.detail || '—') },
            { label: 'Count', num: true, bar: true, get: (r) => r.n },
          ], { barKey: 'n' }) : '<p class="db-empty">Nothing yet — it fills in as visitors browse the catalogue.</p>'}
          <p class="db-empty" style="margin-top:10px">Deeper session replays and heatmaps: create a free
            <a href="https://clarity.microsoft.com" target="_blank" rel="noopener">Microsoft Clarity</a> project
            yourself (I can't open accounts for you), then paste its Project ID —
            <input id="clarity-id" placeholder="Clarity project id" style="font:inherit;font-size:.84rem;
              background:var(--panel-2,rgba(0,0,0,.2));border:1px solid var(--line);border-radius:8px;
              color:var(--text);padding:5px 9px;width:150px">
            <button class="rv-btn" id="clarity-save">Save</button>
            <span id="clarity-msg"></span></p></div>
        <div class="db-panel" style="grid-column:1/-1"><h2>Recent visits <span class="pill">click a row for the journey</span></h2>
          ${table(d.recent || [], [
            { label: 'When', get: (r) => fmt(r.last_ts) },
            { label: 'Who', get: (r) => r.member_email ? `<b>${esc(r.member_name || r.member_email)}</b>` : '<span style="color:var(--dim,var(--muted))">anonymous</span>' },
            { label: 'From', get: (r) => esc((r.country || '—') + (r.referrer ? ' · ' + r.referrer : '')) },
            { label: 'Views', num: true, get: (r) => r.views },
            { label: 'Plays', num: true, get: (r) => r.plays },
            { label: 'License', num: true, get: (r) => r.licenses || '' },
          ], { rowAttr: (r) => ` class="click" data-sid="${esc(r.session_id)}"` })}
          <div id="jrn"></div></div>
        <div class="db-panel" style="grid-column:1/-1"><h2>By day</h2>${table(d.daily || [], [
          { label: 'Day', get: (r) => esc(r.day) },
          { label: 'Visits', num: true, bar: true, get: (r) => r.visits },
          { label: 'Plays', num: true, get: (r) => r.plays },
        ], { barKey: 'visits' })}</div>
      </div>`);
    /* The Clarity id lives in site_texts so mutra.html (which already fetches
       texts) can load the snippet without a new endpoint. Not a secret — it
       ships in the page source of every site that uses Clarity. */
    (async () => {
      const inp = app.querySelector('#clarity-id');
      if (!inp) return;
      try { inp.value = ((await get('/texts')).texts || {})['config.clarity-id'] || ''; } catch {}
      app.querySelector('#clarity-save').onclick = async () => {
        const r = await post('/texts', { key: 'config.clarity-id', html: inp.value.trim() });
        app.querySelector('#clarity-msg').textContent = r.ok ? 'Saved — live on next page load.' : (r.error || 'failed');
      };
    })();
    app.querySelectorAll('[data-days]').forEach((b) =>
      b.addEventListener('click', () => { days = +b.dataset.days; load(); }));
    app.querySelectorAll('tr.click').forEach((tr) =>
      tr.addEventListener('click', async () => {
        const box = document.getElementById('jrn');
        box.innerHTML = '<p class="db-empty">Loading journey…</p>';
        const j = await get('/journey?sid=' + encodeURIComponent(tr.dataset.sid)).catch(() => null);
        if (!j) { box.innerHTML = '<p class="db-empty">Couldn’t load that journey.</p>'; return; }
        const verb = { view: 'opened', play: 'played', play_end: 'stopped listening to', license: 'clicked License on', search: 'searched for', favorite: 'favorited', download: 'downloaded' };
        const who = j.member ? `<p class="db-empty" style="padding:0 0 8px"><b style="color:var(--text)">${esc(j.member.name || j.member.email)}</b> was signed in during this visit</p>` : '';
        box.innerHTML = who + `<ul class="jrn">${(j.events || []).map((e) =>
          `<li>${new Date(e.ts * 1000).toLocaleTimeString()} — ${verb[e.type] || esc(e.type)} <b>${esc(e.detail || e.page || '')}</b>${e.duration ? ` <span style="color:var(--dim,var(--muted))">(${fmtDur(e.duration)})</span>` : ''}</li>`).join('')}</ul>`;
      }));
  }

  /* ── members ── */
  async function paintMembers() {
    const d = await get('/stats?days=30');
    const members = d.members || [];
    paint(`<div class="db-panel"><h2>Members <span class="pill">${members.length} signed up</span>
      <button class="chip" id="copyEmails" style="float:right">Copy emails</button></h2>
      <p class="db-empty" id="memberErr" hidden style="color:#f87171;padding:0 4px 12px"></p>
      <table><thead><tr>
        <th>Email</th><th>Name</th><th>Joined via</th><th>Newsletter</th>
        <th style="text-align:right">Favorites</th><th>Joined</th><th>Last seen</th><th></th>
      </tr></thead><tbody>${members.map((r) => `
        <tr data-id="${esc(r.id)}">
          <td><button class="mem-open" type="button">${esc(r.email)}</button></td>
          <td class="mem-name">${esc(r.name || '—')}</td>
          <td>${esc(r.signup_source || 'password')}</td>
          <td class="mem-news">${r.newsletter ? 'yes' : '—'}</td>
          <td class="num">${r.favs}</td>
          <td>${fmt(r.created_at)}</td>
          <td>${r.last_login_at ? fmt(r.last_login_at) : '—'}</td>
          <td style="white-space:nowrap">
            <button class="chip mem-edit" title="Edit">✎</button>
            <button class="chip mem-del" title="Remove">✕</button>
          </td>
        </tr>`).join('')}</tbody></table></div>`);

    app.querySelectorAll('.mem-open').forEach((b) =>
      b.addEventListener('click', () => openMember(b.closest('tr').dataset.id)));

    const copy = document.getElementById('copyEmails');
    if (copy) copy.addEventListener('click', () => {
      const list = members.filter((m) => m.newsletter).map((m) => m.email);
      navigator.clipboard.writeText(list.join(', '));
      copy.textContent = list.length ? `Copied ${list.length} opted-in` : 'Nobody opted in yet';
      setTimeout(() => { copy.textContent = 'Copy emails'; }, 2500);
    });

    const errEl = document.getElementById('memberErr');
    const showErr = (msg) => { errEl.textContent = msg; errEl.hidden = false; };

    app.querySelectorAll('.mem-edit').forEach((btn) => btn.addEventListener('click', () => {
      const tr = btn.closest('tr');
      const id = tr.dataset.id;
      const member = members.find((m) => String(m.id) === id);
      if (tr.querySelector('.mem-editrow')) return; // already editing
      const nameCell = tr.querySelector('.mem-name');
      const newsCell = tr.querySelector('.mem-news');
      nameCell.innerHTML = `<input class="mem-editrow" style="width:100%;background:var(--panel-2,rgba(0,0,0,.2));
        border:1px solid var(--line);border-radius:8px;color:var(--text);font:inherit;padding:5px 8px"
        value="${esc(member.name || '')}">`;
      newsCell.innerHTML = `<label style="cursor:pointer"><input type="checkbox" ${member.newsletter ? 'checked' : ''}> yes</label>`;

      // swap in a fresh button (cloning drops the "open the editor" listener
      // above) so exactly one handler — Save — is ever attached at a time
      const saveBtn = btn.cloneNode(true);
      saveBtn.textContent = '✓'; saveBtn.title = 'Save';
      btn.replaceWith(saveBtn);
      saveBtn.addEventListener('click', async () => {
        errEl.hidden = true;
        const name = nameCell.querySelector('input').value.trim();
        const newsletter = newsCell.querySelector('input').checked;
        saveBtn.disabled = true;
        try {
          const r = await post('/members/update', { id, name, newsletter });
          if (r.error) { showErr('Couldn’t save that — try again.'); saveBtn.disabled = false; return; }
          member.name = name; member.newsletter = newsletter;
          await paintMembers();
        } catch { showErr('Couldn’t save that — try again.'); saveBtn.disabled = false; }
      });
    }));

    app.querySelectorAll('.mem-del').forEach((btn) => btn.addEventListener('click', async () => {
      const tr = btn.closest('tr');
      const id = tr.dataset.id;
      const member = members.find((m) => String(m.id) === id);
      if (!confirm(`Remove ${member.email}? This can’t be undone.`)) return;
      errEl.hidden = true;
      btn.disabled = true;
      try {
        const r = await post('/members/delete', { id });
        if (r.error) {
          /* An artist always trips has_rights_history — they uploaded, which is
             the whole point of them. Rather than dead-ending there, offer the
             delete that knows how to take the uploads too. */
          if (r.error === 'has_rights_history') {
            btn.disabled = false;
            const ok = await deleteArtistFlow(member.email, { user_id: id }, showErr);
            if (ok) await paintMembers();
            return;
          }
          showErr(r.error === 'cannot_delete_self'
            ? 'You can’t remove your own account.' : 'Couldn’t remove that — try again.');
          btn.disabled = false;
          return;
        }
        await paintMembers();
      } catch { showErr('Couldn’t remove that — try again.'); btn.disabled = false; }
    }));
  }

  /* ── artists ── */
  /* ── artists: a profile you can actually edit ─────────────────────────────
     This was a read-only table of six columns. The write endpoint existed and
     nothing called it, and the list query returned no id, so a row on screen
     could not even be addressed. Both are fixed server-side; this is the card
     that uses it. Photo, name, bio, links and supporting videos, for account
     artists and for the ones you upload on behalf of alike. */
  let openArtists = new Set();

  async function paintArtists() {
    const d = await get('/artists/profiles');
    const artists = d.artists || [];
    const members = d.members || [];
    const kindWord = { ghost: 'awaiting signup', claimed: 'claimed', account: 'has account' };

    const rowsHtml = artists.map((a) => `
      <div class="ar-card${openArtists.has(a.pid) ? ' open' : ''}" data-pid="${esc(a.pid)}">
        <div class="ar-head" role="button" tabindex="0">
          <span class="rv-caret">▸</span>
          ${a.avatar ? `<img class="ar-av" src="${esc(a.avatar)}" alt="">`
                     : '<span class="ar-av ar-none"></span>'}
          <b>${esc(a.name || '(no name)')}</b>
          <span class="who">${esc(a.email || '—')}</span>
          <span class="meta">${a.uploads} uploaded · ${a.approved} accepted</span>
          <span class="pill">${kindWord[a.kind] || a.kind}</span>
          ${a.waiting ? '<span class="pill ar-wait">signed up — link them</span>' : ''}
        </div>
        <div class="ar-body">
          <div class="ar-grid">
            <label class="ar-f"><span>Name</span><input name="name" value="${esc(a.name)}" maxlength="120"></label>
            <label class="ar-f"><span>Email</span><input name="email" value="${esc(a.email)}" maxlength="254"
              ${a.kind === 'account' ? 'disabled title="This is the address they sign in with — change it in Members"' : ''}></label>
          </div>
          <label class="ar-f"><span>About</span><textarea name="bio" rows="4" maxlength="4000">${esc(a.bio)}</textarea></label>
          <div class="ar-grid">
            <label class="ar-f"><span>Profile photo</span>
              <input type="file" class="ar-photo" accept="image/jpeg,image/png,image/webp,image/avif"></label>
            <div class="ar-f"><span>Current</span>
              ${a.avatar ? `<a href="${esc(a.avatar)}" target="_blank" rel="noopener">view</a>` : '<i>none</i>'}</div>
          </div>
          <div class="ar-sub"><span>Links</span>
            <div class="ar-list ar-links">${(a.links.length ? a.links : [{ platform: '', url: '' }]).map((l) => `
              <div class="ar-row"><input placeholder="Spotify" value="${esc(l.platform)}" data-k="platform" maxlength="80">
                <input placeholder="https://…" value="${esc(l.url)}" data-k="url" maxlength="400">
                <button class="ar-x" type="button" title="Remove">×</button></div>`).join('')}</div>
            <button class="rv-btn ar-add" data-for="links" type="button">+ link</button></div>
          <div class="ar-sub"><span>Supporting videos</span>
            <div class="ar-list ar-videos">${(a.videos.length ? a.videos : [{ title: '', url: '' }]).map((v) => `
              <div class="ar-row"><input placeholder="What it is" value="${esc(v.title)}" data-k="title" maxlength="80">
                <input placeholder="YouTube / Vimeo URL" value="${esc(v.url)}" data-k="url" maxlength="400">
                <button class="ar-x" type="button" title="Remove">×</button></div>`).join('')}</div>
            <button class="rv-btn ar-add" data-for="videos" type="button">+ video</button></div>
          ${a.waiting ? `
          <div class="ar-claim">
            <b>${esc(a.waiting.email)} has signed up with this artist's email.</b>
            <p>Linking gives them their tracks, their earnings and anything waiting for their
              signature. It is not automatic because typing an address is not proof of owning
              one — you confirming it is.</p>
            <button class="rv-btn rv-ok ar-link" type="button">Link to their account</button>
          </div>` : ''}
          ${a.managers ? `
          <div class="ar-sub"><span>Managed by</span>
            <p class="db-empty" style="padding:0 0 7px;font-size:.8rem">Members who upload for this
              artist. More than one is fine — a manager and a label, or two halves of a duo.</p>
            <div class="ar-mans">${a.managers.length ? a.managers.map((mn) => `
              <span class="ar-man" data-email="${esc(mn.email)}">${esc(mn.name || mn.email)}
                <button class="ar-mx" type="button" title="Take this member off">×</button></span>`).join('')
              : '<i class="ar-nomans">Nobody yet — uploads for this artist are unattributed.</i>'}</div>
            <div class="ar-row" style="grid-template-columns:1fr auto;margin-top:8px">
              <input class="ar-mnew" list="dl-members" placeholder="member@email.com">
              <button class="rv-btn ar-madd" type="button">Assign</button></div>
          </div>` : ''}
          <div class="rv-acts"><button class="rv-btn rv-ok ar-save" type="button">Save profile</button>
            ${a.managers ? `<button class="rv-btn rv-no ar-del" type="button"
              data-uploads="${a.uploads || 0}"
              >Delete artist${a.uploads ? ` and ${a.uploads} upload${a.uploads === 1 ? '' : 's'}` : ''}</button>` : ''}
            <span class="ar-said"></span></div>
        </div>
      </div>`).join('');

    paint(`<div class="db-panel"><h2>Artists <span class="pill">${artists.length}</span></h2>
      <p class="db-empty" style="padding-top:0">Click a name to edit their profile. “Awaiting signup”
        artists are ones you upload for — they claim the profile, and countersign their declarations,
        when they create an account with that email. Everything here is what shows on their public page.</p>
      ${rowsHtml || '<p class="db-empty">No artists yet.</p>'}
      <datalist id="dl-members">${members.map((mm) =>
        `<option value="${esc(mm.email)}">${esc(mm.name || '')}</option>`).join('')}</datalist>
      </div>`);

    app.querySelectorAll('.ar-head').forEach((h) => {
      const card = h.closest('.ar-card'), pid = card.dataset.pid;
      const toggle = () => {
        const open = card.classList.toggle('open');
        if (open) openArtists.add(pid); else openArtists.delete(pid);
      };
      h.addEventListener('click', toggle);
      h.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
      });
    });

    const rowHtml = (kind) => kind === 'links'
      ? `<div class="ar-row"><input placeholder="Spotify" data-k="platform" maxlength="80">
           <input placeholder="https://…" data-k="url" maxlength="400">
           <button class="ar-x" type="button" title="Remove">×</button></div>`
      : `<div class="ar-row"><input placeholder="What it is" data-k="title" maxlength="80">
           <input placeholder="YouTube / Vimeo URL" data-k="url" maxlength="400">
           <button class="ar-x" type="button" title="Remove">×</button></div>`;

    app.querySelectorAll('.ar-add').forEach((b) => b.addEventListener('click', () => {
      const kind = b.dataset.for;
      b.closest('.ar-sub').querySelector('.ar-list').insertAdjacentHTML('beforeend', rowHtml(kind));
    }));
    app.addEventListener('click', (e) => {
      const x = e.target.closest('.ar-x');
      if (x) x.closest('.ar-row').remove();
    });

    /* Photo goes up on its own the moment it is chosen, and the server writes
       the URL — a file input that only takes effect on Save is the one everyone
       forgets to press. */
    app.querySelectorAll('.ar-photo').forEach((inp) => inp.addEventListener('change', async () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const card = inp.closest('.ar-card');
      const said = card.querySelector('.ar-said');
      said.textContent = 'Uploading photo…';
      const r = await fetch('/api/artists/photo?pid=' + encodeURIComponent(card.dataset.pid), {
        method: 'PUT', credentials: 'same-origin',
        headers: { 'content-type': f.type }, body: f,
      }).then((x) => x.json()).catch(() => null);
      said.textContent = r && r.ok ? 'Photo saved.' : 'Photo failed.';
      if (r && r.ok) {
        const av = card.querySelector('.ar-av');
        if (av) { const img = document.createElement('img'); img.className = 'ar-av';
                  img.src = r.url; av.replaceWith(img); }
      }
    }));

    /* Assigning and de-assigning both reload, because a manager list that
       disagrees with the server is worse than a moment's flicker — this is who
       gets paid and who gets told. */
    app.querySelectorAll('.ar-link').forEach((b) => b.addEventListener('click', async () => {
      const card = b.closest('.ar-card');
      const r = await post('/artists/claim', { pid: card.dataset.pid });
      if (r && r.ok) load();
      else card.querySelector('.ar-said').textContent = (r && r.detail) || 'Could not link that account.';
    }));

    app.querySelectorAll('.ar-madd').forEach((b) => b.addEventListener('click', async () => {
      const card = b.closest('.ar-card');
      const inp = card.querySelector('.ar-mnew');
      const said = card.querySelector('.ar-said');
      const email = (inp.value || '').trim();
      if (!email) return;
      const r = await post('/artists/managers', { pid: card.dataset.pid, email });
      if (r && r.ok) load();
      else said.textContent = (r && r.detail) || (r && r.error) || 'Could not assign that member.';
    }));
    app.querySelectorAll('.ar-mx').forEach((b) => b.addEventListener('click', async () => {
      const card = b.closest('.ar-card');
      const email = b.closest('.ar-man').dataset.email;
      if (!confirm(`Take ${email} off this artist?\n\nTheir uploads stay where they are — this only removes the link.`)) return;
      const r = await post('/artists/managers', { pid: card.dataset.pid, email, remove: true });
      if (r && r.ok) load();
    }));

    app.querySelectorAll('.ar-del').forEach((b) => b.addEventListener('click', async () => {
      const card = b.closest('.ar-card');
      const name = card.querySelector('b').textContent;
      const said = card.querySelector('.ar-said');
      const say = (m) => { said.textContent = m; };
      // With uploads behind them, the delete has to take those too; without
      // any, the old profile-only endpoint is still the lighter, right call.
      if (Number(b.dataset.uploads) > 0) {
        // pid is 'u:<user id>' for an account and 'm:<row id>' for a managed
        // profile — the delete needs to know which, they are different objects.
        const pid = String(card.dataset.pid || '');
        const body = pid.startsWith('m:') ? { managed_id: Number(pid.slice(2)) }
                                          : { user_id: pid.slice(2) };
        const ok = await deleteArtistFlow(name, body, say);
        if (ok) load();
        return;
      }
      if (!confirm(`Delete ${name}?\n\nThis removes the artist and who manages them. It cannot be undone.`)) return;
      const r = await fetch('/api/artists/profiles?pid=' + encodeURIComponent(card.dataset.pid),
        { method: 'DELETE', credentials: 'same-origin' }).then((x) => x.json()).catch(() => null);
      if (r && r.ok) load();
      else say((r && r.detail) || 'Could not delete that artist.');
    }));

    app.querySelectorAll('.ar-save').forEach((b) => b.addEventListener('click', async () => {
      const card = b.closest('.ar-card');
      const said = card.querySelector('.ar-said');
      const val = (n) => (card.querySelector(`[name="${n}"]`) || {}).value;
      const listOf = (sel, keys) => [...card.querySelectorAll(sel + ' .ar-row')].map((r) => {
        const o = {};
        keys.forEach((k) => { o[k] = (r.querySelector(`[data-k="${k}"]`) || {}).value || ''; });
        return o;
      }).filter((o) => keys.every((k) => o[k].trim()));

      const body = { pid: card.dataset.pid, name: val('name'), bio: val('bio'),
        links: listOf('.ar-links', ['platform', 'url']),
        videos: listOf('.ar-videos', ['title', 'url']) };
      if (card.querySelector('[name="email"]') && !card.querySelector('[name="email"]').disabled) {
        body.email = val('email');
      }
      b.disabled = true; said.textContent = 'Saving…';
      const r = await post('/artists/profiles', body);
      b.disabled = false;
      said.textContent = r && r.ok ? 'Saved.' : (r && r.error) || 'Could not save.';
    }));
  }

/* ── submissions (ported from review.html) ── */
  async function paintSubmissions() {
    const d = await get('/submissions?status=' + subTab);
    let items = d.submissions || [];
    if (subArtist) items = items.filter((s) => s.email === subArtist);
    const declBlock = (s) => {
      if (!s.decl_kind) return '';
      let splits = [];
      try { splits = JSON.parse(s.splits_snapshot || '[]'); } catch {}
      const kindWord = { solo: 'Owns 100%', shared: 'Shared ownership', behalf: 'Uploaded by you on behalf' }[s.decl_kind] || s.decl_kind;
      return `<div class="rv-decl"><b>${kindWord}</b> — signed “${esc(s.signed_name)}”
        ${s.acum ? ' · <span class="rv-acum">⚠ ACUM/royalty-society registered</span>' : ''}
        ${splits.length ? '<br>Splits: ' + splits.map((c) =>
          `${esc(c.name)} (${esc(c.email)}) ${(c.share_bp / 100).toFixed(c.share_bp % 100 ? 2 : 0)}%`).join(' · ') : ''}
        ${s.decl_kind === 'behalf' ? '<br>Evidence: ' + (s.evidence_kind
          ? esc(s.evidence_kind) + (s.evidence_note ? ' — ' + esc(s.evidence_note) : '')
          : '<i>none on file — get a “reply YES” from the artist</i>') : ''}
        ${ctrlLine(s)}</div>`;
    };
    /** Whoever has a say in commercial use without owning a share. */
    const ctrlLine = (s) => {
      let c = {};
      try { c = JSON.parse(s.controllers || '{}'); } catch {}
      const list = c.controllers || [];
      const bits = [];
      if (list.length) bits.push('Controlled by: ' + list.map((x) => {
        const contact = [x.email, x.phone].filter(Boolean).map(esc).join(' / ');
        return `${esc(x.name)} (${esc(x.scope)}${x.territory ? ', ' + esc(x.territory) : ''})`
             + (contact ? ` — ${contact}` : ' — <i>no contact given</i>');
      }).join(' · '));
      if (c.approval) bits.push(c.approval === 'all' ? 'all co-owners must agree' : 'any co-owner can approve');
      return bits.length ? '<br>' + bits.join(' — ') : '';
    };
    const laneChip = (s) => s.lane
      ? `<span class="rv-lane ${s.lane}">${s.lane === 'instant' ? 'instant licence' : 'custom quote'}</span>` : '';

    /* What the uploader actually told us: tempo, key, voice, their own tags and
       any streaming links. All of it was being written to the submission and
       never read back, so a review decision was made on the title and the audio
       alone. Links are checked against http(s) before they become an anchor —
       they are text somebody else typed. */
    const safeUrl = (u) => {
      const v = String(u == null ? '' : u);
      return /^https?:\/\/[^"'<>\s]+$/i.test(v) ? v : '';
    };
    const metaBlock = (s) => {
      let m = {};
      try { m = JSON.parse(s.meta || '{}') || {}; } catch { /* older rows have none */ }
      const tags = Array.isArray(m.tags) ? m.tags : [];
      const links = Array.isArray(m.links) ? m.links : [];
      const facts = [
        m.bpm ? `${m.bpm} BPM` : '',
        m.key ? `${m.key}${m.scale ? ' ' + m.scale : ''}` : '',
        m.vocal || '',
        m.duration ? fmtDur(m.duration) : '',
      ].filter(Boolean);
      if (!facts.length && !tags.length && !links.length && !m.lyrics) return '';
      return `<div class="rv-meta">
        ${facts.length ? `<div class="rv-facts">${facts.map((f) => `<span>${esc(f)}</span>`).join('')}</div>` : ''}
        ${tags.length ? `<div class="rv-tags">${tags.map((t) =>
          `<span class="tagpill">${esc(t)}</span>`).join('')}</div>` : ''}
        ${links.length ? `<div class="rv-links">${links.map((l) => {
          const u = safeUrl(l && l.url);
          return u ? `<a href="${esc(u)}" target="_blank" rel="noopener nofollow">${
            esc((l && l.platform) || 'link')}</a>` : '';
        }).join('')}</div>` : ''}
        ${m.lyrics ? `<details class="rv-lyrics"><summary>Lyrics</summary><pre>${
          esc(m.lyrics)}</pre></details>` : ''}
      </div>`;
    };
    /* The question thread. Shown on the row rather than hidden behind a click,
       because the whole point is that the next person to open this track sees
       that something was already asked — and whether it came back. */
    const qaBlock = (s) => {
      let m = {};
      try { m = JSON.parse(s.meta || '{}') || {}; } catch {}
      const thread = Array.isArray(m.questions) ? m.questions : [];
      if (!thread.length) return '';
      return `<div class="rv-qa">${thread.map((q) => `
        <div class="rv-q"><b>Asked:</b> ${esc(q.q)}
          <span class="rv-qwhen">${q.asked_at ? fmt(q.asked_at) : ''}</span></div>
        ${q.a ? `<div class="rv-a"><b>They said:</b> ${esc(q.a)}
          <span class="rv-qwhen">${q.answered_at ? fmt(q.answered_at) : ''}</span></div>`
          : '<div class="rv-a waiting">Waiting for an answer</div>'}`).join('')}</div>`;
    };

    /* One artist arrives with thirty tracks; deciding them one dialog at a
       time is how a backlog becomes a month old. The bar acts on the ticked
       rows and nothing else. */
    const uploaders = [...new Map(items.map((s) =>
      [s.email || s.artist_name, { who: s.artist_name || s.email, email: s.email, uid: s.user_id }])).values()];
    paint(`
      <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap">${
        [['pending', 'pending'], ['info', 'waiting on them'], ['approved', 'approved'], ['rejected', 'rejected']].map(([t, label]) =>
          `<button class="chip ${t === subTab ? 'active' : ''}" data-st="${t}">${label}</button>`).join('')}
        ${uploaders.length > 1 ? `<select class="rv-byart" aria-label="Filter by uploader">
          <option value="">Everyone</option>${uploaders.map((u) =>
            `<option value="${esc(u.email || '')}"${subArtist === u.email ? ' selected' : ''}>${esc(u.who)}</option>`).join('')}
        </select>` : ''}
      </div>
      <div class="rv-bulkbar">
        <label><input type="checkbox" class="rv-all"> Select all shown</label>
        <span class="rv-count">${subPicked.size} selected</span>
        <label class="rv-quiet"><input type="checkbox" class="rv-bnotify" checked>
          <span>Email them</span></label>
        <span class="rv-bulkacts">
          <button class="rv-btn rv-ok" data-bulk="approved">Approve selected</button>
          <button class="rv-btn rv-no" data-bulk="rejected">Reject selected</button>
          <button class="rv-btn" data-bulk="pending">Back to pending</button>
          <button class="rv-btn" data-grid="1">Edit titles…</button>
          <button class="rv-btn" data-versions="1">Find versions…</button>
          <button class="rv-btn" data-tags="1">Genres &amp; moods…</button>
        </span>
      </div>
      ${items.length ? items.map((s) => `
        <div class="rv-item${openSubs.has(s.id) ? ' open' : ''}" data-id="${s.id}">
          <div class="rv-top rv-head" role="button" tabindex="0"
               aria-expanded="${openSubs.has(s.id)}"><span class="rv-caret">▸</span>
            <input type="checkbox" class="rv-pick" data-id="${s.id}"
                   aria-label="Select ${esc(s.title)}" ${subPicked.has(s.id) ? 'checked' : ''}>
            <b>${esc(s.title)}</b>
            <span class="who">${esc(s.artist_name || s.email)}</span>
            <span class="meta">${(s.size / 1048576).toFixed(1)}MB · ${esc(s.ext)} · ${fmt(s.created_at)}</span>
            ${laneChip(s)}${s.status === 'approved' ? (s.published_slug
              ? `<span class="rv-pub live">in catalog</span>`
              : `<span class="rv-pub">not in catalog yet</span>`) : ''}</div>
          <div class="rv-body">
          ${metaBlock(s)}
          ${declBlock(s)}
          ${s.artist_note ? `<p class="rv-note">Artist: “${esc(s.artist_note)}”</p>` : ''}
          ${s.review_note ? `<p class="rv-note">You: “${esc(s.review_note)}”</p>` : ''}
          ${qaBlock(s)}
          <audio controls preload="none" src="/api/artist/file?id=${s.id}"></audio>
          <div class="rv-acts">
            ${subTab !== 'approved' ? '<button class="rv-btn rv-ok" data-a="approved">Approve</button>' : ''}
            ${subTab !== 'rejected' ? '<button class="rv-btn rv-no" data-a="rejected">Reject</button>' : ''}
            ${subTab !== 'pending' ? '<button class="rv-btn" data-a="pending">Back to pending</button>' : ''}
            <button class="rv-btn rv-edit" type="button">Edit details</button>
            <button class="rv-btn rv-anal" type="button" data-id="${s.id}">Analyze</button>
            <button class="rv-btn rv-lyr" type="button" data-id="${s.id}">Get lyrics</button>
            <button class="rv-btn rv-ask" type="button" data-id="${s.id}">Ask the artist…</button>
            <button class="rv-btn rv-tag" type="button" data-id="${s.id}"
              data-slug="${esc(s.published_slug || '')}">Genres &amp; moods…</button>
            <button class="rv-btn rv-no rv-del" type="button" data-id="${s.id}"
              style="margin-left:auto">Delete</button>
          </div>
          <div class="rv-askbox" hidden></div>
          <div class="rv-tagbox" hidden></div>
          <div class="rv-anal-out" hidden></div>
          <div class="rv-review" hidden></div>
          <div class="rv-editor" hidden></div>
          </div></div>`).join('')
      : `<p class="db-empty">${subTab === 'pending' ? 'Nothing waiting — inbox zero.' : 'Nothing here yet.'}</p>`}
      <p class="db-empty">Approving marks a track for the catalog — it does <b>not</b> publish it.
        The audio stays in the private submissions area until it is analysed, given a waveform and
        artwork, and added to the catalog file. Ask Claude to “process approved uploads” to take
        them live.</p>`);
    /* Click the header to open a row. Not the whole row: the body holds the
       player, the approve buttons and the editor, and a click anywhere in it
       collapsing the thing you were working in would be maddening. */
    app.querySelectorAll('.rv-head').forEach((h) => {
      const item = h.closest('.rv-item');
      const id = Number(item.dataset.id);
      const toggle = () => {
        const open = item.classList.toggle('open');
        h.setAttribute('aria-expanded', String(open));
        if (open) openSubs.add(id); else openSubs.delete(id);
      };
      h.addEventListener('click', toggle);
      h.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
      });
    });

    app.querySelectorAll('[data-st]').forEach((b) =>
      b.addEventListener('click', () => { subTab = b.dataset.st; subPicked.clear(); load(); }));
    const byArt = app.querySelector('.rv-byart');
    if (byArt) byArt.addEventListener('change', () => { subArtist = byArt.value; subPicked.clear(); load(); });

    /* ── selection ── */
    const countEl = app.querySelector('.rv-count');
    const syncCount = () => { if (countEl) countEl.textContent = `${subPicked.size} selected`; };
    app.querySelectorAll('.rv-pick').forEach((c) => {
      c.addEventListener('click', (e) => e.stopPropagation());   // ticking must not open the row
      c.addEventListener('change', () => {
        const id = Number(c.dataset.id);
        if (c.checked) subPicked.add(id); else subPicked.delete(id);
        syncCount();
      });
    });
    const allBox = app.querySelector('.rv-all');
    if (allBox) allBox.addEventListener('change', () => {
      app.querySelectorAll('.rv-pick').forEach((c) => {
        c.checked = allBox.checked;
        const id = Number(c.dataset.id);
        if (allBox.checked) subPicked.add(id); else subPicked.delete(id);
      });
      syncCount();
    });

    /* ── bulk decisions ── */
    app.querySelectorAll('[data-bulk]').forEach((b) => b.addEventListener('click', async () => {
      const ids = [...subPicked];
      if (!ids.length) return alert('Tick some rows first.');
      const status = b.dataset.bulk;
      const nb = app.querySelector('.rv-bnotify');
      const notify = !nb || nb.checked;
      let note = '';
      if (status === 'rejected' && notify) {
        note = prompt(`Rejecting ${ids.length} track${ids.length === 1 ? '' : 's'}.\n\n`
          + 'Reason (sent to the artist, one message per track):') || '';
        if (!note.trim()) return;
      } else if (!confirm(`${status === 'approved' ? 'Approve' : status === 'rejected' ? 'Reject' : 'Move back to pending'} ${ids.length} track${ids.length === 1 ? '' : 's'}`
          + `${notify ? '' : ' — no email, they will not be told'}?`)) {
        return;
      }
      b.disabled = true; b.textContent = 'Working…';
      const r = await post('/submissions/bulk-review', { ids, status, note, notify });
      alert(r.ok ? `${r.done.length} done${r.failed.length ? `, ${r.failed.length} failed` : ''}.`
                 : (r.error || 'failed'));
      subPicked.clear();
      load();
    }));

    /* ── genres and moods ────────────────────────────────────────────────
       Every track published from a submission arrived untagged, which is
       invisible to every filter on the catalogue — so "we don't guess about
       your music" quietly meant "nobody can find your music". The model
       proposes from the catalogue's own vocabulary and this is where you
       disagree with it: the chips are all editable, and nothing is written
       until Save. A tag outside the vocabulary is not offered at all, because
       one the filter does not list is one no buyer can search for. */
    function tagEditor(box, rows, vocab) {
      const state = new Map(rows.map((r) => [r.id || r.slug, {
        genres: [...(r.genres || [])], moods: [...(r.moods || [])],
        characteristics: [...(r.characteristics || [])],
        slug: r.slug, id: r.id, title: r.title, error: r.error,
      }]));
      const chips = (key, field, opts) => {
        const on = state.get(key)[field];
        return opts.map((o) => `<button type="button" class="chip tg${
          on.includes(o) ? ' active' : ''}" data-k="${esc(String(key))}"
          data-f="${field}" data-v="${esc(o)}">${esc(o)}</button>`).join('');
      };
      const draw = () => {
        box.innerHTML = `
          ${[...state.entries()].map(([key, t]) => `
            <div class="tg-track">
              <b>${esc(t.title || t.slug || '')}</b>
              ${t.error ? `<span class="rv-note">— the model did not answer (${esc(t.error)}); pick by hand</span>` : ''}
              ${!t.slug ? '<span class="rv-note">— not in the catalogue yet, saved to the upload</span>' : ''}
              <div class="tg-row"><span>Genres</span><div>${chips(key, 'genres', vocab.genres)}</div></div>
              <div class="tg-row"><span>Moods</span><div>${chips(key, 'moods', vocab.moods)}</div></div>
              <div class="tg-row"><span>Feel</span><div>${chips(key, 'characteristics', vocab.characteristics)}</div></div>
            </div>`).join('')}
          <div class="rv-racts">
            <button type="button" class="rv-btn rv-ok tg-save">Save ${state.size === 1 ? '' : state.size + ' tracks'}</button>
            <button type="button" class="rv-btn tg-cancel">Cancel</button>
            <span class="tg-said"></span>
          </div>`;
        box.querySelectorAll('.tg').forEach((c) => c.addEventListener('click', () => {
          const t = state.get(c.dataset.k) || state.get(Number(c.dataset.k));
          const list = t[c.dataset.f];
          const i = list.indexOf(c.dataset.v);
          if (i === -1) list.push(c.dataset.v); else list.splice(i, 1);
          c.classList.toggle('active', i === -1);
        }));
        box.querySelector('.tg-cancel').addEventListener('click', () => {
          box.hidden = true; box.innerHTML = '';
        });
        box.querySelector('.tg-save').addEventListener('click', async () => {
          const said = box.querySelector('.tg-said');
          const btn = box.querySelector('.tg-save');
          btn.disabled = true; said.textContent = 'Saving…';
          const live = [...state.values()].filter((t) => t.slug);
          const draft = [...state.values()].filter((t) => !t.slug && t.id);
          let okCount = 0;
          if (live.length) {
            const r = await post('/catalog/tag', { items: live.map((t) => ({
              slug: t.slug, genres: t.genres, moods: t.moods, characteristics: t.characteristics })) });
            okCount += (r && r.done ? r.done.length : 0);
          }
          /* Not published yet: the tags ride along in the upload's own metadata
             so they are already there when it is published, instead of being
             typed twice. */
          for (const t of draft) {
            const r = await post('/submissions/bulk-edit', { edits: [{ id: t.id, meta: {
              genres: t.genres, moods: t.moods, characteristics: t.characteristics } }] });
            if (r && r.ok) okCount++;
          }
          said.textContent = `${okCount} saved.`;
          setTimeout(() => { box.hidden = true; box.innerHTML = ''; load(); }, 700);
        });
      };
      draw();
    }

    async function askForTags(box, ids) {
      box.hidden = false;
      box.innerHTML = '<p class="rv-note">Listening to what we know about '
        + `${ids.length === 1 ? 'it' : 'them'}…</p>`;
      const r = await post('/intake/tags', ids.length === 1 ? { id: ids[0] } : { ids });
      if (!r || !r.ok) {
        box.innerHTML = `<p class="rv-note">Could not get suggestions${
          r && r.error ? ' — ' + esc(r.error) : ''}.</p>`;
        return;
      }
      tagEditor(box, r.suggestions, r.vocab);
    }

    app.querySelectorAll('.rv-tag').forEach((b) => b.addEventListener('click', () => {
      const box = b.closest('.rv-item').querySelector('.rv-tagbox');
      if (!box.hidden) { box.hidden = true; box.innerHTML = ''; return; }
      askForTags(box, [Number(b.dataset.id)]);
    }));

    const tagsBtn = app.querySelector('[data-tags]');
    if (tagsBtn) tagsBtn.addEventListener('click', () => {
      const ids = [...subPicked];
      if (!ids.length) return alert('Tick some rows first.');
      let box = app.querySelector('.rv-bulktag');
      if (!box) {
        box = document.createElement('div');
        box.className = 'rv-tagbox rv-bulktag';
        app.querySelector('.rv-bulkbar').after(box);
      }
      askForTags(box, ids);
    });

    /* Deleting an upload, as opposed to rejecting it. Rejecting says "not for
       the catalogue" and keeps the record; this is for the ones that should
       never have been a row — a duplicate, a test, a file sent twice. */
    app.querySelectorAll('.rv-del').forEach((b) => b.addEventListener('click', async () => {
      const item = b.closest('.rv-item');
      const title = item.querySelector('b').textContent;
      if (!confirm(`Delete “${title}” entirely?\n\nThe row, its rights declaration and its `
        + 'credits go. The audio moves to trash rather than being destroyed. '
        + 'Rejecting is the gentler option if you only mean "not this one".')) return;
      b.disabled = true; b.textContent = 'Deleting…';
      const r = await post('/submissions/delete', { id: Number(b.dataset.id) });
      if (r && r.ok) { subPicked.delete(Number(b.dataset.id)); load(); return; }
      b.disabled = false; b.textContent = 'Delete';
      alert((r && r.hint) || (r && r.error) || 'Could not delete that.');
    }));

    /* ── ask for more detail ──────────────────────────────────────────────
       The third answer to "approve or reject?". Presets because the same four
       questions come up every time, free text because the fifth one never is. */
    const ASK_PRESETS = [
      'Who sings on this? Full name, and are they credited or a session vocalist?',
      'Is any part of this AI-generated — vocals, instruments, or the whole track?',
      'Does it contain any sample, loop pack or interpolation? If so, from where?',
      'Is this registered with ACUM or another society, and under whose name?',
      'Is this a version or a stem of another track you sent?',
    ];
    app.querySelectorAll('.rv-ask').forEach((b) => b.addEventListener('click', () => {
      const item = b.closest('.rv-item');
      const box = item.querySelector('.rv-askbox');
      if (!box.hidden) { box.hidden = true; box.innerHTML = ''; return; }
      box.hidden = false;
      box.innerHTML = `
        <label class="rv-fld"><span>What do you need to know?</span>
          <textarea class="rv-qtext" rows="3"
            placeholder="Who is the singer? Is it AI made?"></textarea></label>
        <div class="rv-qpre">${ASK_PRESETS.map((q, i) =>
          `<button type="button" class="chip" data-pre="${i}">${esc(q.split('?')[0])}?</button>`).join('')}</div>
        <label class="rv-quiet"><input type="checkbox" class="rv-qnotify" checked>
          <span>Email the question</span></label>
        <div class="rv-racts">
          <button type="button" class="rv-btn rv-ok rv-qgo">Send question</button>
          <button type="button" class="rv-btn rv-qcancel">Cancel</button>
        </div>
        <p class="rv-hint">The track moves to <b>waiting on them</b> and stays out of
          the pending pile. They can answer by reply or on their uploads page.</p>`;
      const ta = box.querySelector('.rv-qtext');
      ta.focus();
      box.querySelectorAll('[data-pre]').forEach((c) => c.addEventListener('click', () => {
        const q = ASK_PRESETS[Number(c.dataset.pre)];
        ta.value = ta.value.trim() ? ta.value.trim() + '\n' + q : q;   // stack them
        ta.focus();
      }));
      box.querySelector('.rv-qcancel').addEventListener('click', () => {
        box.hidden = true; box.innerHTML = '';
      });
      box.querySelector('.rv-qgo').addEventListener('click', async () => {
        const question = ta.value.trim();
        if (!question) { ta.focus(); return; }
        const go = box.querySelector('.rv-qgo');
        go.disabled = true; go.textContent = 'Sending…';
        const r = await post('/submissions/ask', {
          id: Number(b.dataset.id), question,
          notify: box.querySelector('.rv-qnotify').checked,
        });
        if (!r || r.error) { go.disabled = false; go.textContent = 'Try again'; return; }
        load();
      });
    }));

    /* Lyrics straight off the file, through Whisper on the Workers AI binding.
       An instrumental transcribes to noise, so the server only saves a result
       that has enough real words to be lyrics — and says so when it does not. */
    app.querySelectorAll('.rv-lyr').forEach((b) => b.addEventListener('click', async () => {
      const id = Number(b.dataset.id);
      b.disabled = true; b.textContent = 'Listening…';
      const r = await post('/intake/transcribe', { id });
      b.disabled = false; b.textContent = 'Get lyrics';
      if (!r || r.error) { alert((r && r.error) || 'failed'); return; }
      if (!r.saved) {
        alert(`No lyrics found — ${r.words} word${r.words === 1 ? '' : 's'} came back, which reads as an instrumental.`);
        return;
      }
      alert(`Saved ${r.words} words${r.truncated ? ' (from the first minutes of the file)' : ''}.`);
      load();
    }));

    /* ── the title grid ──────────────────────────────────────────────────
       Thirty files named after their bounce settings is the normal state of a
       first delivery. This is one text field per track, all on screen, saved in
       one request — the fastest possible path from "Untitled_04_final_v2" to a
       catalogue name. */
    const gridBtn = app.querySelector('[data-grid]');
    if (gridBtn) gridBtn.addEventListener('click', () => {
      const rows = items.filter((x) => !subPicked.size || subPicked.has(x.id));
      if (!rows.length) return;
      const box = document.createElement('div');
      box.className = 'rv-gridwrap';
      box.innerHTML = `<div class="rv-grid">
        <div class="rv-gridhead"><b>Rename ${rows.length} track${rows.length === 1 ? '' : 's'}</b>
          <span>Title, and how it licenses. Blank titles are left alone.</span></div>
        ${rows.map((x) => `
          <label class="rv-gridrow" data-id="${x.id}">
            <input class="rv-gt" value="${esc(x.title || '')}" maxlength="200">
            <select class="rv-gl">
              <option value="">— lane —</option>
              <option value="instant"${x.lane === 'instant' ? ' selected' : ''}>Instant licence</option>
              <option value="quote"${x.lane === 'quote' ? ' selected' : ''}>Custom quote</option>
              <option value="demo"${x.lane === 'demo' ? ' selected' : ''}>Play only</option>
            </select>
          </label>`).join('')}
        <div class="rv-gridfoot">
          <button class="rv-btn rv-ok" data-g="save">Save all</button>
          <button class="rv-btn" data-g="close">Cancel</button>
          <span class="rv-gridmsg"></span>
        </div></div>`;
      app.prepend(box);
      box.querySelector('[data-g="close"]').addEventListener('click', () => box.remove());
      box.querySelector('[data-g="save"]').addEventListener('click', async (ev) => {
        const edits = [...box.querySelectorAll('.rv-gridrow')].map((r) => {
          const e = { id: Number(r.dataset.id) };
          const t = r.querySelector('.rv-gt').value.trim();
          const l = r.querySelector('.rv-gl').value;
          if (t) e.title = t;
          if (l) e.lane = l;
          return e;
        });
        ev.target.disabled = true; ev.target.textContent = 'Saving…';
        const r = await post('/submissions/bulk-edit', { edits });
        box.querySelector('.rv-gridmsg').textContent = r.ok ? `Saved ${r.saved.length}.` : (r.error || 'failed');
        if (r.ok) { box.remove(); load(); }
      });
    });

    /* ── versions of the same song ───────────────────────────────────────
       Grouped by arithmetic, not by a model: the reason is printed next to
       every group so this is agreeing with an argument, not trusting a
       verdict. Accepting a group stacks the versions under the longest cut. */
    const verBtn = app.querySelector('[data-versions]');
    if (verBtn) verBtn.addEventListener('click', async () => {
      verBtn.disabled = true; verBtn.textContent = 'Looking…';
      const uid = (items.find((x) => subPicked.has(x.id)) || items[0] || {}).user_id || '';
      const d2 = await get('/intake/versions?status=' + subTab + (uid ? '&user_id=' + encodeURIComponent(uid) : ''));
      verBtn.disabled = false; verBtn.textContent = 'Find versions…';
      const groups = (d2 && d2.groups) || [];
      const box = document.createElement('div');
      box.className = 'rv-gridwrap';
      box.innerHTML = `<div class="rv-grid">
        <div class="rv-gridhead"><b>${groups.length} possible song${groups.length === 1 ? '' : 's'} with more than one version</b>
          <span>Scanned ${d2.scanned || 0} uploads. Each group shows why it was grouped.</span></div>
        ${groups.length ? groups.map((g, i) => `
          <div class="rv-vgroup" data-i="${i}">
            <div class="rv-vhead"><b>${esc(g.key)}</b>
              <span class="rv-vkind ${g.kind}">${g.kind === 'stems' ? 'parts of one track' : 'versions of one song'}</span>
              <span class="rv-vconf ${g.confidence}">${g.confidence} confidence</span>
              <span class="rv-vwhy">${esc(g.why)}</span></div>
            <ul class="rv-vlist">${g.items.map((t) => `
              <li>${t.id === g.parent.id ? '<b>parent</b> ' : ''}${esc(t.title)}
                <span>${t.bpm ? t.bpm + ' BPM' : ''}${t.dur ? ' · ' + fmtDur(t.dur) : ''}</span></li>`).join('')}
            </ul>
          </div>`).join('')
          : '<p class="db-empty">Nothing looks like a version of anything else.</p>'}
        <div class="rv-gridfoot"><button class="rv-btn" data-g="close">Close</button>
          <span class="rv-gridmsg">Parts of one track are stems — publish the full mix and keep the rest
            out of the catalogue. Versions get stacked under the parent once published.</span></div></div>`;
      app.prepend(box);
      box.querySelector('[data-g="close"]').addEventListener('click', () => box.remove());
    });

    app.querySelectorAll('.rv-edit').forEach((b) =>
      b.addEventListener('click', () => openDeclEditor(b.closest('.rv-item'), items)));

    /* Analyse the audio that is already in R2, on any tab. What it measures it
       measures honestly: tempo and key come back null when the detector is not
       confident, and instruments, moods and genres are not detected at all
       rather than guessed. Saving writes only the fields that came back. */
    app.querySelectorAll('.rv-anal').forEach((b) => b.addEventListener('click', async () => {
      const out = b.closest('.rv-item').querySelector('.rv-anal-out');
      out.hidden = false;
      if (!window.mutraReanalyse) { out.innerHTML = '<p class="rv-note">Analyser not loaded.</p>'; return; }
      b.disabled = true;
      const id = Number(b.dataset.id);
      out.innerHTML = '<p class="rv-note">Starting…</p>';
      try {
        const r = await mutraReanalyse.analyseSubmission(id, (st) => {
          out.innerHTML = `<p class="rv-note">${esc(st)}</p>`;
        });
        out.innerHTML = `<div class="rv-meta">
          <div class="rv-facts">
            <span>${esc(mutraReanalyse.fmt(r.duration || 0))}</span>
            <span>${r.bpm ? r.bpm + ' BPM' : 'tempo unclear'}</span>
            <span>${r.key ? esc(r.key + (r.scale ? ' ' + r.scale : '')) : 'key unclear'}</span>
            <span>${r.vocal ? esc(r.vocal) + (r.vocalConfidence < 0.5 ? ' (unsure)' : '') : 'voice unclear'}</span>
          </div>
          <p class="rv-note" style="margin:0">Not detected: instruments, moods, genres —
            these need a model this site does not have, so they are left for you rather
            than guessed.${r.bpmAlternatives && r.bpmAlternatives.length > 1
              ? ` Tempo could also be ${r.bpmAlternatives.filter((x) => x !== r.bpm).join(' or ')}.` : ''}</p>
          <div><button class="rv-btn rv-ok rv-anal-save" type="button">Save to the track</button></div>
        </div>`;
        out.querySelector('.rv-anal-save').onclick = async (e) => {
          e.target.disabled = true;
          const meta = {};
          for (const k of ['duration', 'bpm', 'key', 'scale', 'vocal']) {
            if (r[k] !== null && r[k] !== undefined) meta[k] = r[k];
          }
          const res = await post('/artist/submissions/update', { id, meta });
          e.target.textContent = res.ok ? 'Saved' : (res.error || 'Failed');
          if (res.ok) load();
        };
      } catch (err) {
        out.innerHTML = `<p class="rv-note">Could not analyse: ${esc(String(err.message || err))}</p>`;
      }
      b.disabled = false;
    }));
    /* [data-a], not .rv-btn. "Edit details" also carries .rv-btn, so the old
       selector bound the status handler to it as well: one click opened the
       editor AND fired a native prompt, and whichever way you answered, the
       review POST re-rendered the list and threw the editor away. That is the
       "snowstar.company says" box that made editing impossible. */
    app.querySelectorAll('.rv-item .rv-btn[data-a]').forEach((b) =>
      b.addEventListener('click', () => {
        const item = b.closest('.rv-item');
        const status = b.dataset.a;
        // Back-to-pending is a filing action with nothing to say about it.
        if (status === 'pending') return commitReview(item, status, '');
        openReviewNote(item, status);
      }));
  }

  /* ── pricing classes ────────────────────────────────────────────────────
     A multiplier is not a price. "1.8x" tells nobody whether the result is
     sane, so every change previews the actual shekels it produces across every
     band before it is saved. */
  async function paintPricing() {
    const d = await get('/pricing/classes');
    const cls = d.classes || {};
    const pv = d.preview || {};
    const buyers = d.buyers || {};
    const bandIds = Object.keys(buyers);

    paint(`
      <div class="db-panel">
        <h2>Price classes</h2>
        <p class="db-empty" style="padding-top:0">Each class multiplies the WHOLE ladder —
          every buyer band and every term together — so the relationships between them stay
          as they were solved. <b>C is the catalogue as it stands</b>; nothing moves at 100%.
          All three sell self-serve — whether a track needs a quote is a rights question,
          set per track, not a price tier.</p>

        <table class="pc-table">
          <tr><th></th><th>Of the baseline</th>
            ${bandIds.filter((b) => buyers[b].base != null).map((b) =>
              `<th>${esc(buyers[b].short)}</th>`).join('')}</tr>
          ${['A', 'B', 'C', 'D'].map((c) => `
            <tr data-c="${c}">
              <td class="pc-name"><b>${c}</b></td>
              <td><input class="pc-pct" type="number" min="10" max="2000" step="5"
                    value="${Math.round((cls[c]?.mult ?? 1) * 100)}"> %</td>
              ${bandIds.filter((b) => buyers[b].base != null).map((b) =>
                `<td class="pc-cell" data-b="${b}">₪${(pv[c]?.[b] ?? '')}</td>`).join('')}
            </tr>`).join('')}
        </table>
        <p class="db-empty">Prices shown are the twelve-month Standard figure per band.
          Terms multiply on top, unchanged.</p>
        <div class="rv-acts">
          <button class="rv-btn rv-ok" id="pcSave">Save</button>
          <span class="pc-msg"></span>
        </div>
      </div>`);

    // live preview: type a percentage, see the shekels move before saving
    const repaint = () => {
      app.querySelectorAll('.pc-table tr[data-c]').forEach((row) => {
        const pct = Number(row.querySelector('.pc-pct').value) / 100;
        row.querySelectorAll('.pc-cell').forEach((td) => {
          const base = buyers[td.dataset.b].base;
          td.textContent = '₪' + Math.max(0, Math.round(base * pct / 10) * 10 - 1).toLocaleString();
        });
      });
    };
    app.querySelectorAll('.pc-pct').forEach((i) =>
      i.addEventListener('input', repaint));

    document.getElementById('pcSave').addEventListener('click', async () => {
      const body = {};
      app.querySelectorAll('.pc-table tr[data-c]').forEach((row) => {
        body[row.dataset.c] = { pct: Number(row.querySelector('.pc-pct').value) };
      });
      const msg = app.querySelector('.pc-msg');
      msg.textContent = 'Saving…';
      const r = await post('/pricing/classes', body);
      msg.textContent = r && r.ok ? 'Saved — live now.' : 'Could not save.';
    });
  }

  /* ── inbox: what came in through Get in touch ──────────────────────────
     Sorted by urgency, not by time. A Content ID claim is blocking somebody's
     launch and a rights dispute has a clock on it; a pre-sales question does
     not. Newest-first would bury both under whatever arrived since. */
  let inboxTab = 'new';
  const BRANCH_LABEL = {
    'a2-quote': 'Quote', 'a3-question': 'Pre-sales', 'b1-claim': 'CLAIM',
    'b2-account': 'Licence/invoice', 'b3-renew': 'Renewal',
    'c2-artist': 'Artist', 'd1-rights': 'RIGHTS', 'd3-other': 'General',
  };

  async function paintInbox() {
    const d = await get('/messages?status=' + encodeURIComponent(inboxTab));
    const msgs = d.messages || [];
    const c = d.counts || {};
    paint(`
      <div class="db-panel">
        <h2>Inbox <span class="pill">${c.new || 0} new</span></h2>
        <p class="db-empty" style="padding-top:0">Claims and rights disputes first — those
          have a clock on them. Everything else by arrival.</p>
        <div style="display:flex;gap:8px;margin:12px 0 14px">
          ${[['new', 'New'], ['open', 'Open'], ['done', 'Done']].map(([v, t]) =>
            `<button class="chip ${v === inboxTab ? 'active' : ''}" data-ib="${v}">${t}${
              c[v] ? ` (${c[v]})` : ''}</button>`).join('')}
        </div>
        ${msgs.length ? msgs.map((m) => `
          <div class="rv-item ib-msg" data-id="${m.id}">
            <div class="rv-top">
              <b class="${m.priority === 'claim' || m.priority === 'rights' ? 'ib-urgent' : ''}">${
                esc(BRANCH_LABEL[m.branch] || m.branch)}</b>
              <span class="who">${esc(m.name || m.email)}</span>
              <span class="meta">${esc(m.ref)} · ${fmt(m.created_at)}</span>
            </div>
            ${m.track ? `<p class="rv-note">Track: <b>${esc(m.track)}</b></p>` : ''}
            ${m.video_url ? `<p class="rv-note">Video:
              <a href="${esc(m.video_url)}" target="_blank" rel="noopener noreferrer">${esc(m.video_url)}</a>
              ${m.platform ? ' · ' + esc(m.platform) : ''}</p>` : ''}
            ${m.order_ref ? `<p class="rv-note">Ref: ${esc(m.order_ref)}</p>` : ''}
            <p class="rv-note ib-body">${esc(m.message)}</p>
            <div class="rv-acts">
              <a class="rv-btn" href="mailto:${esc(m.email)}?subject=${
                encodeURIComponent('Re: ' + m.ref)}">Reply</a>
              ${inboxTab !== 'open' ? `<button class="rv-btn ib-set" data-s="open">Working on it</button>` : ''}
              ${inboxTab !== 'done' ? `<button class="rv-btn rv-ok ib-set" data-s="done">Done</button>` : ''}
              ${inboxTab !== 'new' ? `<button class="rv-btn ib-set" data-s="new">Back to new</button>` : ''}
            </div>
          </div>`).join('')
        : '<p class="db-empty">Nothing here.</p>'}
      </div>`);

    app.querySelectorAll('[data-ib]').forEach((b) =>
      b.addEventListener('click', () => { inboxTab = b.dataset.ib; load(); }));
    app.querySelectorAll('.ib-set').forEach((b) =>
      b.addEventListener('click', async () => {
        await post('/messages/status',
          { id: Number(b.closest('.ib-msg').dataset.id), status: b.dataset.s });
        load();
      }));
  }

  /* ── notifications (ported from review.html) ── */
  async function paintMail() {
    const mail = await get('/mailbox');
    const pending = (mail.outbox || []).filter((m) => !m.sent_at);
    const sent = (mail.outbox || []).filter((m) => m.sent_at).slice(0, 12);
    paint(`
      <p class="db-empty" style="padding-top:0"><b>Only co-owner and control messages wait here.</b>
        Approvals, rejections, renames and earnings notices now send themselves the moment they are
        made — this queue is for the mail that carries legal weight. ${mail.mail_live
        ? 'Sending goes straight to the recipient.'
        : 'Until the send domain is verified, “Approve &amp; send” delivers the email to YOUR inbox with a forward-to banner — you forward it yourself.'}</p>
      ${pending.length ? pending.map((m) => `
        <details class="rv-mrow" data-id="${m.id}">
          <summary><b>${esc(m.to_name || m.to_email)}</b>
            <span style="color:var(--muted)">${esc(m.to_email)}${m.title ? ' · re “' + esc(m.title) + '”' : ''}</span>
            ${m.last_error ? `<span class="rv-err">last try failed: ${esc(m.last_error)}</span>` : ''}
            <button class="rv-btn rv-ok rv-send" style="margin-left:auto">Approve &amp; send</button>
            <button class="rv-btn rv-mdel">Delete</button></summary>
          <pre>${esc(m.body)}</pre></details>`).join('')
      : '<p class="db-empty">No notifications waiting.</p>'}
      ${sent.length ? '<p class="db-empty">Recently sent:</p>' + sent.map((m) => `
        <div class="rv-mrow"><b>${esc(m.to_email)}</b>
          ${m.sent_at ? `<span class="rv-sent">${m.sent_how === 'direct' ? 'sent' : 'delivered to you for forwarding'} · ${fmt(m.sent_at)}</span>`
            : `<span class="rv-err">failed: ${esc(m.last_error)}</span>`}</div>`).join('') : ''}`);
    app.querySelectorAll('.rv-mdel').forEach((b) =>
      b.addEventListener('click', async (e) => {
        e.preventDefault();
        const id = Number(b.closest('.rv-mrow').dataset.id);
        if (!confirm('Delete this message without sending it?\n\nOnly unsent mail can be deleted.')) return;
        b.disabled = true; b.textContent = 'Deleting…';
        const r = await post('/mailbox/delete', { ids: [id] });
        if (!r.ok) { b.disabled = false; b.textContent = 'Delete'; alert(r.error || 'failed'); return; }
        load();
      }));

    app.querySelectorAll('.rv-send').forEach((b) =>
      b.addEventListener('click', async (e) => {
        e.preventDefault();
        b.disabled = true; b.textContent = 'Sending…';
        await post('/mailbox/send', { ids: [Number(b.closest('.rv-mrow').dataset.id)] });
        load();
      }));
  }

  /* ── licensing: the approval queue ── */
  /* Granting is the one operation here that gives away the product, so the
     sheet is deliberately obstructive: you pick the payment, you TYPE the
     amount that arrived, and you read back what you are about to permit. None
     of those can be satisfied by a mis-click. */
  const ILS = (agorot) => '₪' + (Number(agorot || 0) / 100).toLocaleString(undefined, { minimumFractionDigits: 0 });

  let licTab = 'new';
  async function paintLicensing() {
    const d = await get('/licence/queue?status=' + encodeURIComponent(licTab));
    const reqs = d.requests || [];
    const pays = (d.payments || []).filter((p) => p.unapplied > 0);
    const c = d.counts || {};

    paint(`
      <div class="db-panel">
        <h2>Licensing
          <span class="pill">${c.new || 0} waiting</span>
          <span class="pill">${c.granted || 0} granted</span>
          ${c.declined ? `<span class="pill">${c.declined} declined</span>` : ''}
        </h2>
        <p class="db-empty" style="padding-top:0">Oldest first. Money and permission are recorded
          separately — record a payment when it lands, then release the track against it.</p>

        <h4 style="margin-top:6px">Money received, not yet applied
          <span class="pill">${pays.length}</span>
          <button class="chip" id="lcAddPay" style="float:right">Record a payment</button></h4>
        ${pays.length ? `<div class="mem-list">${pays.map((p) => `
          <div class="mem-row"><b>${ILS(p.unapplied)}</b>
            <span>${esc(p.method)}</span>${p.reference ? `<span>ref ${esc(p.reference)}</span>` : ''}
            ${p.email ? `<span>${esc(p.email)}</span>` : ''}
            <span class="mem-when">${fmt(p.ts)}</span></div>`).join('')}</div>`
          : '<p class="db-empty" style="padding:4px 0 10px">Nothing unassigned.</p>'}

        <div style="display:flex;gap:8px;margin:14px 0 12px">
          ${[['new', 'Waiting'], ['granted', 'Granted'], ['declined', 'Declined']].map(([v, t]) =>
            `<button class="chip ${v === licTab ? 'active' : ''}" data-lt="${v}">${t}${
              c[v] ? ` (${c[v]})` : v === 'granted' && c.granted ? ` (${c.granted})` : ''}</button>`).join('')}
        </div>

        <h4>${licTab === 'granted' ? 'Granted licences' : licTab === 'declined' ? 'Declined' : 'Requests'}</h4>
        ${licTab === 'granted' ? (reqs.length ? `
          <p class="db-empty" style="padding-top:0">Soonest to end first, because the next thing to do
            about a licence is its renewal. <b>Trail</b> reads list → what a code took off → what the
            card actually took → whether a tax document exists, so the four numbers that used to live
            in four tables can be compared at a glance.</p>
          <table><thead><tr>
            <th>Track</th><th>Who</th><th>Project</th><th>Runs</th>
            <th class="num">Trail</th><th>Doc</th><th></th>
          </tr></thead><tbody>${reqs.map((l) => {
            const nowS = Math.floor(Date.now() / 1000);
            const gone = l.revoked_at ? 'revoked' : (l.expires_at && l.expires_at < nowS ? 'expired' : null);
            const left = l.expires_at ? Math.round((l.expires_at - nowS) / 86400) : null;
            /* The coupon is recoverable only from the request note, which is
               where createRequest stamps it. */
            const cut = /\[coupon (\S+) -₪([\d.]+)\]/.exec(String(l.req_note || ''));
            const listAmt = l.list_amount != null ? l.list_amount : l.amount;
            const mismatch = l.paid && Math.abs(Math.round(l.amount * 1.18) - l.paid) > 2;
            return `<tr class="${gone ? 'is-off' : ''}">
              <td><b>${esc(l.slug)}</b><br><span class="mem-when">${esc(l.ref)}</span></td>
              <td>${esc(l.licensee_name || l.user_name || l.email || '')}</td>
              <td>${esc(l.project_name || '—')}</td>
              <td>${gone
                  ? `<span class="pill warn">${gone}</span>`
                  : l.expires_at
                    ? `${when(l.expires_at)}<br><span class="mem-when">${
                        left <= 30 ? '<b>' + left + ' days left</b>' : left + ' days left'}</span>`
                    : '<span class="pill">no end date</span>'}</td>
              <td class="num">${money(listAmt, 0)}${cut ? ` <span class="mem-when">−₪${esc(cut[2])} ${esc(cut[1])}</span>` : ''}
                  <br>${l.paid ? money(l.paid, 2) + ' taken' : '<span class="mem-when">nothing taken</span>'}
                  ${mismatch ? '<br><span class="pill warn">check</span>' : ''}</td>
              <td>${l.invoice_number
                  ? `<span class="pill good">${esc(l.invoice_number)}</span>`
                  : l.invoice_status
                    ? `<span class="pill ${l.invoice_status === 'failed' ? 'warn' : ''}">${esc(l.invoice_status)}</span>`
                    : '<span class="mem-when">none</span>'}</td>
              <td><a class="chip" href="/api/licence/certificate?ref=${encodeURIComponent(l.ref)}"
                     target="_blank" rel="noopener">Cert</a>
                  ${gone ? '' : `<button class="chip lc-revoke" data-id="${l.id}" data-ref="${esc(l.ref)}">Revoke</button>`}</td>
            </tr>`; }).join('')}</tbody></table>`
          : '<p class="db-empty">Nothing granted yet.</p>')
        : reqs.length ? reqs.map((r) => `
          <div class="rv-item lc-req" data-id="${r.id}">
            <div class="rv-top">
              <b>${esc(r.slug)}</b>
              <span class="who">${esc(d.tiers[r.tier] ? d.tiers[r.tier].label : r.tier)}</span>
              <span class="meta">${esc(r.ref)} · ${esc(r.user_name || r.email)} · ${fmt(r.created_at)}</span>
              ${r.lane === 'quote'
                ? '<span class="lc-quote">quote lane — someone else has a say</span>'
                : `<span class="rv-sent">list ${ILS(r.list_amount)}</span>`}
            </div>
            ${r.licensee_name ? `<p class="rv-note">For: ${esc(r.licensee_name)}${r.licensee_tax_id ? ' · ' + esc(r.licensee_tax_id) : ''}</p>` : ''}
            ${(r.use_where || r.use_territory || r.use_duration) ? `<p class="rv-note">
              ${r.use_where ? 'Where: ' + esc(r.use_where) + '. ' : ''}
              ${r.use_territory ? 'Territory: ' + esc(r.use_territory) + '. ' : ''}
              ${r.use_duration ? 'For: ' + esc(r.use_duration) + '.' : ''}</p>` : ''}
            ${r.note ? `<p class="rv-note">“${esc(r.note)}”</p>` : ''}
            <div class="rv-acts">
              <button class="rv-btn rv-ok lc-open">Grant licence…</button>
              <button class="rv-btn lc-decline">Decline</button>
            </div>
            <div class="lc-sheet" hidden></div>
          </div>`).join('')
        : `<p class="db-empty">${licTab === 'declined' ? 'Nothing declined.' : 'Nothing waiting.'}</p>`}
      </div>`);

    app.querySelectorAll('[data-lt]').forEach((b) =>
      b.addEventListener('click', () => { licTab = b.dataset.lt; load(); }));

    // Revoking is the one destructive act on this screen, so it asks for a
    // reason in the row rather than firing on the click.
    app.querySelectorAll('.lc-revoke').forEach((b) => b.addEventListener('click', async () => {
      const row = b.closest('.mem-row');
      if (row.querySelector('.lc-rv')) return;
      const wrap = document.createElement('span');
      wrap.className = 'lc-rv';
      wrap.innerHTML = `<input placeholder="Why is this being revoked?" maxlength="200">
        <button class="chip lc-rvgo">Revoke</button>`;
      row.appendChild(wrap);
      const inp = wrap.querySelector('input');
      inp.focus();
      wrap.querySelector('.lc-rvgo').addEventListener('click', async () => {
        if (!inp.value.trim()) { inp.focus(); return; }
        const go = wrap.querySelector('.lc-rvgo');
        go.disabled = true; go.textContent = 'Revoking…';
        const r = await post('/licence/revoke',
          { id: Number(b.dataset.id) || undefined, ref: b.dataset.ref, reason: inp.value.trim() });
        /* Checking the answer, which this never did — so a revoke that failed
           looked exactly like one that worked until the row came back. */
        if (!r || !r.ok) {
          go.disabled = false; go.textContent = 'Try again';
          alert({ reason_required: 'This one is older than half an hour — give a reason.',
                  not_found: 'That licence is already revoked, or gone.',
                }[r && r.error] || 'Could not revoke that.');
          return;
        }
        load();
      });
    }));

    const payOpts = pays.map((p) =>
      `<option value="${p.id}" data-amt="${p.unapplied}">${ILS(p.unapplied)} · ${esc(p.method)}${p.reference ? ' · ' + esc(p.reference) : ''}</option>`).join('');

    app.querySelectorAll('.lc-req .lc-open').forEach((btn) => btn.addEventListener('click', () => {
      const item = btn.closest('.lc-req');
      const r = reqs.find((x) => x.id === Number(item.dataset.id));
      const sheet = item.querySelector('.lc-sheet');
      if (!sheet.hidden) { sheet.hidden = true; return; }
      sheet.hidden = false;
      const listShek = (r.list_amount || 0) / 100;
      sheet.innerHTML = `
        <div class="lc-grid">
          <label class="te-f"><span>Payment received</span>
            <select class="lc-pay">
              <option value="">— none (this is a comp) —</option>${payOpts}
            </select></label>
          <label class="te-f"><span>Amount received (₪, ex-VAT)</span>
            <input class="lc-amt" type="number" min="0" step="1" placeholder="${listShek || ''}"></label>
          <label class="te-f"><span>Licensee (business name)</span>
            <input class="lc-name" maxlength="200" value="${esc(r.licensee_name || '')}"></label>
          <label class="te-f"><span>ח.פ / ע.מ</span>
            <input class="lc-tax" maxlength="40" value="${esc(r.licensee_tax_id || '')}"></label>
        </div>
        ${r.lane === 'quote' ? `
          <label class="ar-check lc-ctl"><input type="checkbox" class="lc-cleared">
            <span>I have confirmed with the other rights holder that this use is cleared</span></label>` : ''}
        <p class="lc-readback"></p>
        <div class="rv-acts">
          <button class="rv-btn rv-ok lc-go" disabled>Grant</button>
          <span class="lc-msg"></span>
        </div>`;

      const sel = sheet.querySelector('.lc-pay'), amt = sheet.querySelector('.lc-amt');
      const go = sheet.querySelector('.lc-go'), read = sheet.querySelector('.lc-readback');
      const cleared = sheet.querySelector('.lc-cleared');

      const sync = () => {
        const pid = sel.value;
        const expect = pid ? Number(sel.selectedOptions[0].dataset.amt) : null;
        const typed = Math.round(Number(amt.value) * 100);
        const isComp = !pid;
        // the amount has to be TYPED and has to match the payment. A mis-click
        // cannot produce a number, which is the whole point.
        let ok = Number.isFinite(typed) && amt.value !== '';
        if (!isComp) ok = ok && typed === expect;
        if (r.lane === 'quote') ok = ok && cleared && cleared.checked;
        go.disabled = !ok;
        read.textContent = ok
          ? `${isComp ? 'No payment (comp).' : ILS(typed) + ' received by ' + sel.selectedOptions[0].textContent.split(' · ')[1] + '.'} `
            + `Grant ${sheet.querySelector('.lc-name').value || r.email} a ${d.tiers[r.tier] ? d.tiers[r.tier].label : r.tier} licence for ${r.slug}.`
          : (!isComp && amt.value !== '' && typed !== expect)
            ? `Doesn't match the payment (${ILS(expect)}).`
            : 'Pick a payment and type the amount received.';
      };
      [sel, amt, sheet.querySelector('.lc-name')].forEach((el) => el.addEventListener('input', sync));
      if (cleared) cleared.addEventListener('change', sync);
      sync();

      go.addEventListener('click', async () => {
        go.disabled = true;
        const msg = sheet.querySelector('.lc-msg');
        msg.textContent = 'Granting…';
        const res = await post('/licence/grant', {
          request_id: r.id,
          payment_id: sel.value ? Number(sel.value) : null,
          amount: Number(amt.value),
          reason: sel.value ? 'paid' : 'comp',
          licensee_name: sheet.querySelector('.lc-name').value,
          licensee_tax_id: sheet.querySelector('.lc-tax').value,
          scope_text: read.textContent,
          controller_cleared: cleared ? cleared.checked : false,
        }).catch((e) => ({ error: e.message }));
        if (res && res.ok) load();
        else { msg.textContent = 'Failed: ' + ((res && res.error) || 'unknown'); go.disabled = false; }
      });
    }));

    app.querySelectorAll('.lc-decline').forEach((b) => b.addEventListener('click', async () => {
      const id = Number(b.closest('.lc-req').dataset.id);
      const note = prompt('Why? (the requester sees this)') || '';
      await post('/licence/decline', { id, note });
      load();
    }));

    const addPay = document.getElementById('lcAddPay');
    if (addPay) addPay.addEventListener('click', async () => {
      const amount = prompt('Amount received in ₪ (including VAT):');
      if (!amount) return;
      const method = prompt('How? bank / bit / paybox / cash / card', 'bit');
      if (!method) return;
      const reference = prompt('Reference they quoted (the MU-… code), if any:') || '';
      const res = await post('/licence/payment', { amount: Number(amount), method, reference })
        .catch((e) => ({ error: e.message }));
      if (res && res.error) alert('Could not record: ' + res.error);
      load();
    });
  }

  /* ── one member, everything about them ── */
  /* Opened from the members table. Sections that have no data are OMITTED
     rather than rendered empty — a drawer of eight "none yet" headings tells
     you nothing and buries the two facts that matter. */
  async function openMember(id) {
    const host = document.createElement('div');
    host.className = 'mem-drawer';
    host.innerHTML = '<div class="mem-sheet"><p class="db-empty">Loading…</p></div>';
    document.body.appendChild(host);
    const close = () => host.remove();
    host.addEventListener('click', (e) => { if (e.target === host) close(); });
    addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { close(); removeEventListener('keydown', esc); }
    });

    let d;
    try { d = await get('/members/detail?id=' + encodeURIComponent(id)); }
    catch (e) { host.querySelector('.mem-sheet').innerHTML =
      `<p class="db-empty" style="color:#f87171">Could not load: ${esc(e.message)}</p>`; return; }

    const m = d.member, t = d.totals;
    const money = (a, c) => (c === 'ILS' || !c ? '\u20aa' : c + ' ') + Number(a || 0).toLocaleString();
    const section = (title, rows, render) => rows && rows.length
      ? `<h4>${title} <span class="pill">${rows.length}</span></h4><div class="mem-list">${rows.map(render).join('')}</div>` : '';
    const field = (k, v) => v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '';

    host.querySelector('.mem-sheet').innerHTML = `
      <button class="mem-x" aria-label="Close">&times;</button>
      <h3>${esc(m.name || m.email)}</h3>
      <p class="mem-sub">${esc(m.email)}${m.admin ? ' · owner' : ''}${m.artist ? ' · artist' : ''}
        ${m.email_verified ? '' : ' · <span style="color:#f59e0b">email unverified</span>'}</p>

      <dl class="mem-fields">
        ${field('Name', [m.first_name, m.last_name].filter(Boolean).join(' ') || m.name)}
        ${field('Company', m.company)}
        ${field('Role', m.role)}
        ${field('Country', m.country)}
        ${field('Phone', m.phone)}
        ${field('Artist name', m.artist_name)}
        ${field('Signed up via', m.signup_source || 'password')}
        ${field('Sign-in providers', (d.providers || []).join(', '))}
        ${field('Newsletter', m.newsletter ? 'opted in' : 'no')}
        ${field('Joined', fmt(m.created_at))}
        ${field('Last seen', m.last_login_at ? fmt(m.last_login_at) : 'never')}
      </dl>

      <div class="mem-tallies">
        <span>${t.downloads} downloads</span><span>${t.favorites} favorites</span>
        <span>${t.payments} payments</span><span>${t.invoices} invoices</span>
        ${t.submissions ? `<span>${t.submissions} uploads</span>` : ''}
      </div>

      ${!d.payments.length && !d.invoices.length
        ? '<p class="db-empty" style="padding:10px 0 0">No payments or invoices recorded. Those arrive with the checkout work \u2014 nothing is missing here yet.</p>' : ''}

      ${section('Payments', d.payments, (p) => `<div class="mem-row"><b>${money(p.amount, p.currency)}</b>
        <span>${esc(p.method || '')}</span><span>${esc(p.status || '')}</span>
        <span class="mem-when">${p.ts ? fmt(p.ts) : ''}</span></div>`)}
      ${section('Invoices', d.invoices, (i) => `<div class="mem-row"><b>${esc(i.number || i.id)}</b>
        <span>${money(i.amount, i.currency)}</span><span class="mem-when">${i.ts ? fmt(i.ts) : ''}</span></div>`)}
      ${section('Downloads', d.downloads, (x) => `<div class="mem-row"><b>${esc(x.slug)}</b>
        <span class="mem-when">${fmt(x.ts)}</span></div>`)}
      ${section('Most played', d.plays, (x) => `<div class="mem-row"><b>${esc(x.slug || '\u2014')}</b>
        <span class="mem-when">${x.n} plays</span></div>`)}
      ${section('Favorites', d.favorites, (x) => `<div class="mem-row"><b>${esc(x.slug)}</b>
        <span class="mem-when">${esc(x.product || '')}</span></div>`)}
      ${section('Uploads', d.submissions, (x) => `<div class="mem-row"><b>${esc(x.title)}</b>
        <span>${esc(x.status)}</span><span class="mem-when">${x.published_slug ? 'in catalog' : ''}</span></div>`)}
      ${section('Channels to clear', d.channels, (c) => `<div class="mem-row"><b>${esc(c.value)}</b>
        <span>${esc(c.platform)}</span><span class="mem-when">${esc(c.status)}</span></div>`)}`;

    host.querySelector('.mem-x').addEventListener('click', close);
  }

  /* ── alerts: what the site emailed YOU, and the switch that stops it ── */
  /* These used to exist only in an inbox — sent and forgotten, with no way to
     see from here what had gone out or to stop it without a redeploy. The log
     records suppressed alerts too, so muting is reversible and you can read
     what you would have received while it was off. */
  /* How far back Health looks. Module-level rather than in the hash: the window
     is a lens on one page, not a place you would bookmark or send to somebody. */
  let healthHours = 24;

  /** System → Health. The server measuring itself, per endpoint and per person.
   *
   *  Before this, a 500 went to console.error inside an isolate that was gone a
   *  second later — so the honest answer to "has anything been failing?" was
   *  that nobody could know. Everything on this page is new signal, which is
   *  also why it starts empty: it only knows what has happened since it shipped.
   */
  async function paintHealth(view) {
    const d = await get('/health?h=' + healthHours);
    const dt = (t) => when(t, { time: true });

    if (d.error === 'no_log') {
      return paint(`<div class="db-panel"><h2>Health</h2>
        <p class="db-empty" style="padding-top:0">The request log table is not there yet.
          Apply <code>worker/schema-health.sql</code> to <code>snowstar-members</code> and this
          page fills itself from the next request onward.</p>
        <pre style="white-space:pre-wrap">${esc(d.note || '')}</pre></div>`);
    }

    const t = d.totals || {};
    const ms = (v) => (v == null ? '—' : v + 'ms');
    /* p95 earns its place next to the mean: one request in twenty taking four
       seconds barely moves an average that thousands of 20ms reads hold down,
       and it is the one in twenty that people notice. */
    const kpis = `
      <div class="db-kpis">
        <div class="db-kpi"><b>${(t.n || 0).toLocaleString()}</b><span>requests</span></div>
        <div class="db-kpi"><b>${t.errs || 0}</b><span>failed (5xx)</span></div>
        <div class="db-kpi"><b>${ms(t.p50_ms)}</b><span>typical</span></div>
        <div class="db-kpi"><b>${ms(t.p95_ms)}</b><span>slowest 1 in 20</span></div>
        <div class="db-kpi"><b>${t.people || 0}</b><span>signed-in people</span></div>
      </div>`;

    const WINDOWS = [[24, '24 hours'], [72, '3 days'], [168, '7 days'], [336, '14 days']];
    const windows = `<div class="he-win">${WINDOWS.map(([h, label]) =>
      `<button class="chip${healthHours === h ? ' active' : ''}" data-h="${h}">${label}</button>`).join('')}
      <span class="rv-hint" style="margin-left:auto">Kept ${d.keep_days || 14} days, then dropped.</span></div>`;

    // A sparkline, not a chart: the only question it answers is "was it level".
    const tl = d.timeline || [];
    const peak = Math.max(1, ...tl.map((r) => r.n || 0));
    const spark = tl.length < 2 ? '' : `
      <div class="he-spark" title="requests per hour">
        ${tl.map((r) => `<i style="height:${Math.max(2, Math.round((r.n / peak) * 34))}px${
          r.errs ? ';background:var(--coral)' : ''}" title="${dt(r.hour)} · ${r.n} requests${
          r.errs ? ', ' + r.errs + ' failed' : ''}"></i>`).join('')}
      </div>`;

    const head = kpis + windows + spark;

    let body;
    if (view === 'people') {
      /* Signed-out traffic is most of it and appears in the totals but not here:
         this log holds no IP and no fingerprint, so a request nobody signed in
         for is counted and attributed to nobody. That is deliberate. */
      body = `<div class="db-panel"><h2>Per person <span class="pill">${(d.people || []).length}</span></h2>
        <p class="db-empty" style="padding-top:0">Only signed-in requests can be attributed —
          anonymous traffic is in the totals above and nowhere in this table, because
          nothing here records an address.</p>
        ${table(d.people || [], [
          { label: 'Who', get: (r) => esc(r.name || r.email || ('#' + r.user_id)) },
          { label: 'Requests', num: true, bar: true, get: (r) => (r.n || 0).toLocaleString() },
          { label: 'Failed', num: true, get: (r) => (r.errs ? `<span class="pill warn">${r.errs}</span>` : '0') },
          { label: 'Typical', num: true, get: (r) => ms(r.avg_ms) },
          { label: 'Worst', num: true, get: (r) => ms(r.max_ms) },
          { label: 'Last seen', num: true, get: (r) => dt(r.last_ts) },
        ], { barKey: 'n' })}</div>`;
    } else if (view === 'errors') {
      body = `<div class="db-panel"><h2>What broke <span class="pill">${(d.errors || []).length}</span></h2>
        <p class="db-empty" style="padding-top:0">Every 500 the Worker threw, with the stack that
          used to go to the console and disappear with the isolate. A 4xx is a request being
          refused on purpose and is not here — those are counted per endpoint.</p>
        ${(d.errors || []).length ? (d.errors || []).map((r) => `
          <details class="rv-mrow">
            <summary>
              <b>${esc(r.method)} ${esc(r.route)}</b>
              <span class="pill warn">${r.status}</span>
              <span style="color:var(--muted)">${esc(r.email || 'signed out')}</span>
              <span style="margin-left:auto;color:var(--muted)">${dt(r.ts)}${r.ray ? ' · ' + esc(r.ray) : ''}</span>
            </summary>
            <pre style="white-space:pre-wrap">${esc(r.detail || 'no stack recorded')}</pre>
          </details>`).join('')
        : '<p class="db-empty">Nothing has failed in this window.</p>'}</div>`;
    } else {
      body = `<div class="db-panel"><h2>Per endpoint <span class="pill">${(d.routes || []).length}</span></h2>
        <p class="db-empty" style="padding-top:0">The forty busiest. Share pages collapse into
          <code>/t/:slug</code> — a crawler walking all four hundred would otherwise bury
          everything else. Refused counts 4xx: sign-in walls and validation, not faults.</p>
        ${table(d.routes || [], [
          { label: 'Endpoint', get: (r) => `<code>${esc(r.route)}</code>` },
          { label: 'Method', get: (r) => esc(r.method) },
          { label: 'Requests', num: true, bar: true, get: (r) => (r.n || 0).toLocaleString() },
          { label: 'Failed', num: true, get: (r) => (r.errs ? `<span class="pill warn">${r.errs}</span>` : '0') },
          { label: 'Refused', num: true, get: (r) => r.refused || 0 },
          { label: 'Typical', num: true, get: (r) => ms(r.avg_ms) },
          { label: 'Worst', num: true, get: (r) => ms(r.max_ms) },
        ], { barKey: 'n' })}</div>`;
    }

    paint(head + body);

    app.querySelectorAll('.he-win .chip[data-h]').forEach((b) => b.addEventListener('click', () => {
      healthHours = +b.dataset.h;
      paintHealth(view);
    }));
  }

  async function paintAlerts() {
    const d = await get('/alerts');
    const rows = d.alerts || [];
    const badge = { sent: 'rv-sent', failed: 'rv-err', suppressed: 'rv-mut' };
    const counts = rows.reduce((a, r) => (a[r.status] = (a[r.status] || 0) + 1, a), {});
    const kinds = d.kinds || {};
    const labels = d.labels || {};
    paint(`
      <div class="al-switch ${d.muted ? 'off' : 'on'}">
        <div>
          <b>Automated email is ${d.muted ? 'OFF' : 'ON'}</b>
          <p>${d.muted
            ? 'Nothing is being emailed to you. Alerts are still recorded below, so you can turn this back on and lose nothing in between.'
            : 'Each kind can be silenced on its own below. Suppressed alerts are still logged, so turning one back on loses nothing in between.'}</p>
        </div>
        <button class="rv-btn ${d.muted ? 'rv-ok' : ''}" id="alMute">${d.muted ? 'Turn all on' : 'Stop everything'}</button>
      </div>

      <div class="al-kinds">
        ${Object.entries(labels).map(([k, meta]) => `
          <label class="al-kind${kinds[k] ? ' off' : ''}">
            <input type="checkbox" data-kind="${k}"${kinds[k] ? '' : ' checked'}>
            <span><b>${esc(meta.label)}</b><i>${esc(meta.note)}</i></span>
          </label>`).join('')}
        <p class="rv-hint">Claims and rights disputes always send, even with messages
          switched off — muting “a message came in” should not silence a legal notice.</p>
      </div>
      <p class="db-empty" style="padding-top:0">
        ${rows.length ? `${rows.length} logged · ${counts.sent || 0} sent, ${counts.suppressed || 0} suppressed, ${counts.failed || 0} failed`
                      : 'Nothing logged yet. Alerts sent before this log existed are only in your inbox.'}</p>
      ${rows.map((r) => `
        <details class="rv-mrow">
          <summary>
            <b>${esc(r.subject)}</b>
            <span style="color:var(--muted)">${r.kind === 'digest' ? 'daily digest' : 'visitor'}</span>
            <span class="${badge[r.status] || ''}">${r.status}${r.note ? ' · ' + esc(r.note) : ''}</span>
            <span style="margin-left:auto;color:var(--muted)">${fmt(r.ts)}</span>
          </summary>
          <pre>${esc(r.body)}</pre></details>`).join('')}`);

    app.querySelectorAll('.al-kind input[data-kind]').forEach((cb) =>
      cb.addEventListener('change', async () => {
        cb.disabled = true;
        await post('/alerts/mute', { kind: cb.dataset.kind, muted: !cb.checked });
        load();
      }));

    const btn = document.getElementById('alMute');
    if (btn) btn.addEventListener('click', async () => {
      btn.disabled = true; btn.textContent = 'Saving\u2026';
      await post('/alerts/mute', { muted: !d.muted });
      load();
    });
  }

  /* ── storage: R2 + D1 (worker) and the Pages repo (GitHub public API) ── */
  const GB = 1024 ** 3, MB = 1024 ** 2;
  const human = (b) => b == null ? '—' : b >= GB ? (b / GB).toFixed(2) + ' GB' : b >= MB ? (b / MB).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB';
  const BUCKET_NAMES = {
    media:   'snowstar-mutra — catalogue audio, art, video',
    masters: 'snowstar-masters — delivered masters and submissions',
    apps:    'snowstar-apps — installers',
  };
  const PREFIX_NAMES = { audio: 'Mutra — audio', covers: 'Mutra — cover art', waves: 'Mutra — waveforms',
    work: 'Snowstar — work films', 'work-thumbs': 'Snowstar — work thumbs', clients: 'Client logos',
    submissions: 'Artist submissions', '(root)': 'Other' };

  function gauge(label, used, limit, note) {
    const pct = limit ? Math.min(100, (used / limit) * 100) : 0;
    const warn = pct > 80;
    return `<div style="margin-bottom:16px">
      <div style="display:flex;justify-content:space-between;font-size:.85rem;margin-bottom:6px">
        <b>${label}</b><span style="color:${warn ? '#f87171' : 'var(--muted)'}">
          ${human(used)} of ${human(limit)} · ${pct.toFixed(pct < 10 ? 1 : 0)}%</span></div>
      <div style="height:8px;border-radius:4px;background:var(--tint,rgba(128,128,128,.12));overflow:hidden">
        <div style="height:100%;width:${pct}%;background:${warn ? '#f87171' : 'var(--grad)'};border-radius:4px"></div></div>
      ${note ? `<p class="db-empty" style="padding:6px 0 0">${note}</p>` : ''}</div>`;
  }

  async function paintStorage() {
    const s = await get('/storage');
    const trash = await get('/storage/trash').catch(() => ({ count: 0, bytes: 0, items: [] }));
    const texts = await get('/texts').then((d) => d.texts || {}).catch(() => ({}));
    const mode = (texts['config.submissions-open'] || 'auto').trim();
    const auto = (texts['config.submissions-auto'] || 'open').trim();
    const door = { mode, closed: mode === 'closed' || (mode === 'auto' && auto === 'closed') };
    const waitN = Number(texts['config.waitlist-count'] || 0);
    let gh = null;
    try {
      const repo = await fetch('https://api.github.com/repos/oritoledano/snowstar').then((r) => r.ok ? r.json() : null);
      if (repo && repo.size != null) gh = repo.size * 1024; // API reports KB
    } catch {}
    const rows = Object.entries(s.r2.prefixes || {}).sort((a, b) => b[1] - a[1]);
    paint(`
      <div class="db-panel"><h2>Cloudflare R2 <span class="pill">${s.r2.count} files</span></h2>
        ${gauge('All buckets', s.r2.total, s.r2.limit,
          s.r2.over > 0
            ? `Over the 10 GB free allowance by ${human(s.r2.over)} — about $${
                (s.r2.overage_usd_month || 0).toFixed(3)} a month at $0.015/GB. Egress stays free.`
            : 'Free tier: 10 GB storage, zero egress fees.')}
        ${s.r2.over > 0 ? `<p class="db-warn">Billed, but for cents: R2 charges per GB-month
          beyond the allowance, so ${human(s.r2.over)} over costs roughly $${
            (s.r2.overage_usd_month || 0).toFixed(3)}/month — not the kind of overage that
          surprises you. It only matters as a trend: every master and every cover adds to it.</p>` : ''}
        ${table(Object.entries(s.r2.buckets || {}), [
          { label: 'Bucket', get: (r) => BUCKET_NAMES[r[0]] || esc(r[0]) },
          { label: 'Files', num: true, get: (r) => r[1].count },
          { label: 'Size', num: true, bar: true, get: (r) => human(r[1].bytes) },
        ], { barKey: 2 })}
        ${s.r2.uploads && s.r2.uploads.total ? `
          <div class="rv-reclaim">
            <b>${human(s.r2.uploads.total)} of that is raw uploads.</b>
            Nothing on the site serves these — they are the artist's original file,
            kept in case it is ever needed again. What they became decides whether
            they can go:
            <table class="up-split">
              <tr><td>${human(s.r2.uploads.fulls)}</td><td>full versions — the originals worth keeping</td></tr>
              <tr><td>${human(s.r2.uploads.stems)}</td><td>stems and alternate cuts (${s.r2.uploads.stem_files} files)
                — the master, stream and preview survive without them</td></tr>
              <tr><td>${human(s.r2.uploads.rejected)}</td><td>behind a rejection (${s.r2.uploads.rejected_files} files)</td></tr>
              <tr><td>${human(s.r2.uploads.pending)}</td><td>still waiting for a decision — leave alone</td></tr>
            </table>
            <div class="up-acts">
              ${s.r2.uploads.stems ? `<button class="rv-btn" id="st-stems">Drop stem originals — ${human(s.r2.uploads.stems)}</button>` : ''}
              ${s.r2.uploads.rejected ? `<button class="rv-btn" id="st-rej">Drop rejected originals over 30 days old</button>` : ''}
            </div>
          </div>` : ''}
        ${s.r2.reclaimable && s.r2.reclaimable.staleCovers.count
          ? `<div class="rv-reclaim">
              <b>${human(s.r2.reclaimable.staleCovers.bytes)} is dead weight.</b>
              Every artwork upload writes a new file and the one it replaced stays on disk.
              ${s.r2.reclaimable.staleCovers.count} superseded cover${
                s.r2.reclaimable.staleCovers.count === 1 ? '' : 's'} — nothing on the site
              points at them.
              <button class="rv-btn" id="st-reclaim">Delete the old covers</button>
            </div>`
          : ''}
        <h3 class="st-h3">Where it goes</h3>
        ${table(Object.entries(s.r2.categories || {}).sort((a, b) => b[1].bytes - a[1].bytes), [
          { label: 'What', get: (r) => esc(r[0]) },
          { label: 'Files', num: true, get: (r) => r[1].count },
          { label: 'Size', num: true, bar: true, get: (r) => human(r[1].bytes) },
        ], { barKey: 2 })}
        <details class="rv-lyrics"><summary>Raw key prefixes</summary>
        ${table(rows, [
          { label: 'What', get: (r) => PREFIX_NAMES[r[0]] || esc(r[0]) },
          { label: 'Size', num: true, get: (r) => human(r[1]) },
          { label: 'Share', num: true, bar: true, get: (r) => (r[1] / s.r2.total * 100).toFixed(1) + '%' },
        ], { barKey: 1 })}</details></div>
      <div class="db-panel"><h2>By artist <span class="pill">${(s.r2.artists || []).length}</span></h2>
        <p class="db-empty" style="padding-top:0">What each artist has actually sent us.
          “Held” is what their uploads still occupy — a stem whose original was dropped
          counts nothing, which is why it can read lower than the file count suggests.</p>
        ${table((s.r2.artists || []).filter((a) => a.files), [
          { label: 'Artist', get: (a) => esc(a.artist || '—') },
          { label: 'Files', num: true, get: (a) => a.files },
          { label: 'Live', num: true, get: (a) => a.published || 0 },
          { label: 'Waiting', num: true, get: (a) => a.pending || 0 },
          { label: 'Held', num: true, bar: true, get: (a) => human(a.held) },
        ], { barKey: 'held' })}</div>

      <div class="db-panel"><h2>New submissions
        <span class="pill ${door.closed ? 'warn' : 'good'}">${door.closed ? 'closed' : 'open'}</span></h2>
        <p class="db-empty" style="padding-top:0">In <b>auto</b> the door shuts by itself once
          storage passes the ceiling and opens again when it drops — an artist meets a warm note
          and an email box rather than a failed upload. Force it either way when you need to.</p>
        <div class="st-door">
          ${['auto', 'open', 'closed'].map((m) => `<button class="rv-btn ${
            door.mode === m ? 'rv-ok' : ''}" data-door="${m}">${
            { auto: 'Automatic', open: 'Always open', closed: 'Closed now' }[m]}</button>`).join('')}
          <label class="st-ceil">Close at
            <input id="st-ceiling" type="number" min="1" max="500" step="1" value="${s.r2.ceiling_gb || 9}"> GB
          </label>
          <button class="rv-btn" id="st-ceilsave">Save</button>
        </div>
        ${door.closed ? `<p class="db-warn" style="margin-top:12px">Artists cannot upload right now.
          ${door.mode === 'auto' ? 'Storage is over the ceiling — free some space below and this reopens itself.'
                                 : 'You closed it by hand.'}</p>` : ''}
        ${waitN ? `<p class="db-empty">${waitN} artist${waitN === 1 ? '' : 's'} asked to be told when we reopen.</p>` : ''}
      </div>

      <div class="db-panel"><h2>Trash <span class="pill">${trash.count || 0} file${
          trash.count === 1 ? '' : 's'}</span></h2>
        <p class="db-empty" style="padding-top:0">A rejected upload used to stay in the live
          bucket forever — off the catalogue, still stored, still billed. Rejecting now moves
          the audio here instead of deleting it, because rejections get reversed. Emptying is
          the one thing on this page that cannot be undone.</p>
        ${trash.count
          ? `${table((trash.items || []).slice(0, 12), [
               { label: 'File', get: (r) => esc(String(r.key).replace(/^trash\//, '')) },
               { label: 'Size', num: true, get: (r) => human(r.size) },
               { label: 'Binned', num: true, get: (r) => r.at ? fmtD(r.at) : '—' },
             ])}
             <div style="display:flex;gap:8px;align-items:center;margin-top:12px">
               <button class="rv-btn rv-no" id="tr-empty">Empty trash — ${human(trash.bytes)}</button>
               <span class="db-empty" style="padding:0">${trash.count} file${
                 trash.count === 1 ? '' : 's'} deleted for good.</span>
             </div>`
          : '<p class="db-empty">Empty. Nothing rejected is taking up space.</p>'}
      </div>
      <div class="db-grid">
        <div class="db-panel"><h2>Cloudflare D1 — accounts &amp; data</h2>
          ${table(Object.entries(s.d1.tables || {}).sort((a, b) => b[1] - a[1]).slice(0, 12), [
            { label: 'Table', get: (r) => esc(r[0]) },
            { label: 'Rows', num: true, bar: true, get: (r) => r[1] },
          ], { barKey: 1 })}
          <p class="db-empty">Everything editable lives here — members, works, submissions, rights records, notes.
          The database is a few MB; the free-tier ceiling is ${esc(s.d1.limit_note || '500MB')}.</p></div>
        <div class="db-panel"><h2>GitHub — the site itself</h2>
          ${gh != null
            ? gauge('Pages repository', gh, GB, 'GitHub Pages soft limit is 1 GB. The big videos moved to R2, so this stays lean.')
            : '<p class="db-empty">Couldn’t reach the GitHub API just now (rate limit) — try again in a minute.</p>'}</div>
      </div>`);

    /* Both of these destroy an artist's ORIGINAL file, not a derivative, so
       each states exactly what survives and what does not before it runs. */
    const sweep = (id, body, ask) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener('click', async () => {
        if (!confirm(ask)) return;
        btn.disabled = true; btn.textContent = 'Working…';
        const r = await post('/storage/reclaim', { trash: false, covers: false, ...body });
        alert(r && r.ok
          ? `Deleted ${r.deleted} file${r.deleted === 1 ? '' : 's'}, freed ${human(r.freed)}.`
          : 'Could not run that.');
        load();
      });
    };
    sweep('st-stems', { stems: true },
      'Delete the original uploads behind every stem and alternate cut?\n\n'
      + 'The published 192k master, the stream copy and the watermarked preview all stay, '
      + 'so every one of these tracks remains playable and licensable. What goes is the '
      + 'ability to re-render them from the source file one day.\n\nThis cannot be undone.');
    sweep('st-rej', { rejected: true, grace_days: 30 },
      'Delete the original uploads behind rejections older than 30 days?\n\n'
      + 'Recent rejections are left alone — a decision made this month may still be '
      + 'argued about. Older ones are gone for good, and there is no derivative to '
      + 'fall back on: a rejected track was never published.\n\nThis cannot be undone.');

    app.querySelectorAll('[data-door]').forEach((b) => b.addEventListener('click', async () => {
      const m = b.dataset.door;
      if (m === 'closed' && !confirm('Close submissions now?\n\n'
        + 'Artists will see a note saying we are not taking music at the moment, with a box '
        + 'to be told when we reopen. Nothing already uploaded is affected.')) return;
      await post('/texts', { key: 'config.submissions-open', html: m });
      load();
    }));
    const ceilSave = document.getElementById('st-ceilsave');
    if (ceilSave) ceilSave.addEventListener('click', async () => {
      const v = Number(document.getElementById('st-ceiling').value);
      if (!Number.isFinite(v) || v < 1) return;
      await post('/texts', { key: 'config.storage-ceiling-gb', html: String(v) });
      load();
    });

    const reclaimBtn = document.getElementById('st-reclaim');
    if (reclaimBtn) reclaimBtn.addEventListener('click', async () => {
      const rc = s.r2.reclaimable.staleCovers;
      if (!confirm(`Delete ${rc.count} superseded cover file${rc.count === 1 ? '' : 's'}?\n\n`
        + `Frees ${human(rc.bytes)}. The newest artwork for every track is kept — only the `
        + `versions it replaced go. This cannot be undone.`)) return;
      reclaimBtn.disabled = true; reclaimBtn.textContent = 'Deleting…';
      // trash:false — the trash panel below owns that, with its own count guard.
      const r = await post('/storage/reclaim', { covers: true, trash: false });
      if (r && r.ok) alert(`Deleted ${r.deleted} file${r.deleted === 1 ? '' : 's'}, freed ${human(r.freed)}.`);
      else alert('Could not reclaim.');
      load();
    });

    const emptyBtn = document.getElementById('tr-empty');
    if (emptyBtn) emptyBtn.addEventListener('click', async () => {
      if (!confirm(`Delete ${trash.count} rejected file${trash.count === 1 ? '' : 's'} for good?\n\n`
                 + `This frees ${human(trash.bytes)} and cannot be undone.`)) return;
      emptyBtn.disabled = true;
      emptyBtn.textContent = 'Emptying…';
      // The count goes with the request: a page left open since before three
      // more rejections must not be able to delete files it never listed.
      const r = await fetch(`/api/storage/trash?confirm=${trash.count}`,
        { method: 'DELETE', credentials: 'same-origin' }).then((x) => x.json()).catch(() => null);
      if (r && r.ok) { alert(`Deleted ${r.deleted} file${r.deleted === 1 ? '' : 's'}.`); load(); }
      else {
        alert(r && r.error === 'confirm_mismatch'
          ? 'The trash changed since this page loaded. Refreshing.'
          : 'Could not empty the trash.');
        load();
      }
    });
  }

  /* ── jobs: the ledger of work sold ──────────────────────────────────────
     Every row is editable in place. There is no "edit" mode and no save
     button, because the reason ledgers like this go stale is that updating
     one cell costs four clicks; here it costs one, and the save happens when
     the field loses focus.

     Edits are merged into the stored row object rather than assembled from
     the inputs alone. The server rewrites every column on update, so a field
     the table does not show — work_id, source, the original filename this
     row was parsed out of — would be blanked by anything that only sent what
     was on screen. */
  let jobsAll = [], jobsMeta = {}, jobQ = '', jobYear = '', jobLic = '';

  const jobYears = () => [...new Set(jobsAll.map((j) => (j.job_date || '').slice(0, 4))
    .filter(Boolean))].sort().reverse();

  function jobsShown() {
    const q = jobQ.trim().toLowerCase();
    return jobsAll.filter((j) => {
      if (jobYear && (j.job_date || '').slice(0, 4) !== jobYear) return false;
      // Three-way, so "no licence" means an established no rather than
      // sweeping in every row nobody has looked at yet.
      if (jobLic === 'y' && j.licensed !== 1) return false;
      if (jobLic === 'n' && j.licensed !== 0) return false;
      if (jobLic === '?' && j.licensed != null) return false;
      if (!q) return true;
      return [j.project, j.client, j.agency, j.service, j.lic_media,
        j.lic_territory, j.note, j.source].some((v) => v && String(v).toLowerCase().includes(q));
    });
  }

  const dl = (id, list) => `<datalist id="${id}">${
    list.map((v) => `<option value="${esc(v)}">`).join('')}</datalist>`;

  async function paintJobs() {
    const d = await get('/jobs');
    jobsAll = d.jobs || [];
    jobsMeta = d;

    paint(`
      <div class="db-panel jb-panel">
        <h2>Jobs <span class="pill" id="jb-count"></span></h2>
        <p class="db-empty" style="padding-top:0">Every piece of work sold, and — the part
          that is nowhere else — exactly what licence went with it. Read out of the price-offer
          archive twice over, by two readers who never saw each other’s answers: a cell is
          filled only where both read it off the page and agreed. Where they didn’t, it is
          blank and the ● says why. Type in any cell; it saves when you click away.</p>

        <div class="jb-bar">
          <input id="jb-q" class="jb-search" type="search" placeholder="Search project, client, anything…" value="${esc(jobQ)}">
          <select id="jb-year"><option value="">All years</option>${
            jobYears().map((y) => `<option value="${y}"${y === jobYear ? ' selected' : ''}>${y}</option>`).join('')}</select>
          <select id="jb-lic"><option value="">Any licence state</option>
            <option value="y"${jobLic === 'y' ? ' selected' : ''}>Licensed</option>
            <option value="n"${jobLic === 'n' ? ' selected' : ''}>No licence</option>
            <option value="?"${jobLic === '?' ? ' selected' : ''}>Licence unknown</option></select>
          <button class="rv-btn rv-ok" id="jb-new">+ New job</button>
          <a class="rv-btn" id="jb-csv" href="/api/jobs/export">Export CSV</a>
        </div>

        ${dl('dl-service', jobsMeta.services || [])}
        ${dl('dl-media', jobsMeta.media || [])}
        ${dl('dl-terr', jobsMeta.territories || [])}
        ${dl('dl-period', ['6 months', '1 year', '2 years', '3 years', 'Perpetual', 'Campaign only', 'Unlimited'])}
        ${dl('dl-client', [...new Set(jobsAll.map((j) => j.client).filter(Boolean))].sort())}

        <div class="jb-scroll">
          <table class="jb-table"><thead><tr>
            <th style="width:118px">Date</th><th>Project</th><th>Client</th><th style="width:150px">Service</th>
            <th style="width:44px" title="Was a licence granted?">Lic</th>
            <th style="width:130px">Media</th><th style="width:110px">Period</th>
            <th style="width:110px">Territory</th><th style="width:56px" title="Cuts, derivatives, versions">Cuts</th>
            <th style="width:28px"></th>
          </tr></thead><tbody id="jb-body"></tbody></table>
        </div>
      </div>`);

    const body = document.getElementById('jb-body');

    function fill() {
      const rows = jobsShown();
      document.getElementById('jb-count').textContent =
        rows.length === jobsAll.length ? `${jobsAll.length} jobs`
                                       : `${rows.length} of ${jobsAll.length}`;
      body.innerHTML = rows.length ? rows.map((j) => {
        const t = (n, v, extra = '') =>
          `<input name="${n}" value="${esc(v == null ? '' : v)}"${extra}>`;
        // Three states: granted, not granted, and nobody has checked. Only an
        // explicit "no" dims the licence columns — an unknown row must not look
        // like a settled answer.
        const L = j.licensed == null ? '?' : (j.licensed ? 'y' : 'n');
        return `<tr data-id="${j.id}" class="${L === 'n' ? 'jb-nolic' : L === '?' ? 'jb-unk' : ''}">
          <td>${t('job_date', j.job_date, ' type="date"')}</td>
          <td class="jb-proj">${t('project', j.project, j.work_title ? ` title="Portfolio: ${esc(j.work_title)}"` : '')}${
            j.work_id ? '<span class="jb-link" title="Linked to a portfolio work">◆</span>' : ''}</td>
          <td>${t('client', j.client, ' list="dl-client"')}</td>
          <td>${t('service', j.service, ' list="dl-service"')}</td>
          <td class="jb-c"><button class="jb-lic jb-lic-${L}" data-l="${L}" title="${
            L === 'y' ? 'A licence was granted' : L === 'n' ? 'No licence — click to cycle'
                      : 'Not known — the document does not say. Click to set.'}">${
            L === 'y' ? '✓' : L === 'n' ? '✕' : '–'}</button></td>
          <td>${t('lic_media', j.lic_media, ' list="dl-media"')}</td>
          <td>${t('lic_period', j.lic_period, ' list="dl-period"')}</td>
          <td>${t('lic_territory', j.lic_territory, ' list="dl-terr"')}</td>
          <td>${t('versions', j.versions, ' type="number" min="0" class="jb-n"')}</td>
          <td class="jb-c jb-acts">
            <button class="jb-note${j.note ? ' has' : ''}" title="${
              j.note ? esc(j.note) : 'Add a note'}">${j.note ? '●' : '○'}</button>
            <button class="jb-del" title="Delete this row">×</button></td>
        </tr>`;
      }).join('')
        : `<tr><td colspan="10"><p class="db-empty">Nothing matches.</p></td></tr>`;
    }

    /* Notes matter more here than in most tables: most of this ledger was read
       off scanned offers by two independent readers, and a blank licence cell
       means one of two very different things — the document did not say, or the
       readers did not agree. The note is where that distinction lives, so it
       needs to be one click away rather than CSV-only. */
    function toggleNote(tr) {
      const open = tr.nextElementSibling;
      if (open && open.classList.contains('jb-noterow')) { open.remove(); return; }
      body.querySelectorAll('.jb-noterow').forEach((r) => r.remove());
      const j = jobsAll.find((x) => x.id === Number(tr.dataset.id));
      const row = document.createElement('tr');
      row.className = 'jb-noterow';
      row.innerHTML = `<td colspan="10"><textarea placeholder="Why this row looks the way it does — what the document said, what it didn’t.">${
        esc(j && j.note ? j.note : '')}</textarea></td>`;
      tr.after(row);
      const ta = row.querySelector('textarea');
      ta.focus();
      ta.addEventListener('change', async () => {
        if (!j) return;
        j.note = ta.value;
        await post('/jobs', j);
        const b = tr.querySelector('.jb-note');
        b.classList.toggle('has', !!j.note);
        b.textContent = j.note ? '●' : '○';
        b.title = j.note || 'Add a note';
      });
    }

    async function save(tr) {
      const id = Number(tr.dataset.id);
      const j = jobsAll.find((x) => x.id === id);
      if (!j) return;
      tr.querySelectorAll('input[name]').forEach((el) => { j[el.name] = el.value; });
      const L = tr.querySelector('.jb-lic').dataset.l;
      j.licensed = L === 'y' ? 1 : L === 'n' ? 0 : null;
      tr.classList.toggle('jb-nolic', L === 'n');
      tr.classList.toggle('jb-unk', L === '?');
      tr.classList.add('jb-saving');
      const r = await post('/jobs', j);
      tr.classList.remove('jb-saving');
      // A row that failed to save must not look saved — the whole value of a
      // ledger is that what is on screen is what is stored.
      tr.classList.toggle('jb-bad', !r.ok);
    }

    body.addEventListener('change', (e) => {
      const tr = e.target.closest('tr[data-id]');
      if (tr && e.target.name) save(tr);
    });
    body.addEventListener('click', async (e) => {
      const lb = e.target.closest('.jb-lic');
      if (lb) {                                   // unknown -> yes -> no -> unknown
        const next = { '?': 'y', y: 'n', n: '?' }[lb.dataset.l];
        lb.dataset.l = next;
        lb.className = 'jb-lic jb-lic-' + next;
        lb.textContent = next === 'y' ? '✓' : next === 'n' ? '✕' : '–';
        return save(lb.closest('tr'));
      }
      const nb = e.target.closest('.jb-note');
      if (nb) return toggleNote(nb.closest('tr'));
      const b = e.target.closest('.jb-del');
      if (!b) return;
      const tr = b.closest('tr'), id = Number(tr.dataset.id);
      const j = jobsAll.find((x) => x.id === id);
      if (!confirm(`Delete “${j ? j.project : id}”? This can’t be undone.`)) return;
      await post('/jobs', { remove: id });
      jobsAll = jobsAll.filter((x) => x.id !== id);
      fill();
    });

    document.getElementById('jb-q').addEventListener('input', (e) => { jobQ = e.target.value; fill(); });
    document.getElementById('jb-year').addEventListener('change', (e) => { jobYear = e.target.value; fill(); });
    document.getElementById('jb-lic').addEventListener('change', (e) => { jobLic = e.target.value; fill(); });

    document.getElementById('jb-new').addEventListener('click', async () => {
      const r = await post('/jobs', { project: 'Untitled job', job_date: new Date().toISOString().slice(0, 10) });
      if (!r.ok) return;
      // Clear the filters, or the new row is created into a view that hides it.
      jobQ = ''; jobYear = ''; jobLic = '';
      document.getElementById('jb-q').value = '';
      document.getElementById('jb-year').value = '';
      document.getElementById('jb-lic').value = '';
      jobsAll.unshift({ id: r.id, project: 'Untitled job', licensed: 0,
        job_date: new Date().toISOString().slice(0, 10) });
      fill();
      const el = body.querySelector('tr [name="project"]');
      if (el) { el.focus(); el.select(); }
    });

    fill();
  }

  /* ── site notes ───────────────────────────────────────────────────────────
     Every note left with "Draw & note" on any page, in one list.

     Without this the feature was a black hole: a note was only visible as a pin
     on the exact page it was drawn on, so there was no way to see what you had
     flagged, and no way to work through it. The API could already list across
     pages — nothing ever called it. */
  async function paintNotes() {
    const d = await get('/notes').catch(() => ({ notes: [] }));
    const open = d.notes || [];
    const done = (await get('/notes?status=done').catch(() => ({ notes: [] }))).notes || [];

    const row = (n, isDone) => `<div class="nt-row">
      <div class="nt-main">
        <b>${esc(n.note || '(drawing only)')}</b>
        <span class="inv-sub">${esc(n.page || '/')}${n.near ? ' · near ' + esc(n.near) : ''} · ${
          n.drawing ? 'has a drawing · ' : ''}${when(n.created_at)}</span>
      </div>
      <a class="rv-btn" href="${esc(n.page || '/')}" target="_blank" rel="noopener">Open page</a>
      ${isDone ? '' : `<button class="rv-btn rv-ok" data-done="${n.id}">Mark done</button>`}
    </div>`;

    paint(`<div class="db-panel">
      <h2>Site notes <span class="pill">${open.length} open</span></h2>
      <p class="db-empty" style="padding-top:0">Notes and drawings left with “Draw &amp; note” on
        any page. Each one records the page, the nearest element and where on the page it was
        drawn — which is what makes it more useful than a screenshot: it says <em>where</em>,
        not just what.</p>
      ${open.length ? `<div class="inv-list">${open.map((n) => row(n, false)).join('')}</div>`
        : `<p class="db-empty">No open notes. On any page, turn on edit mode and drag across
           whatever needs changing — it lands here.</p>`}
      ${done.length ? `<h3 style="margin-top:26px">Done <span class="pill">${done.length}</span></h3>
        <div class="inv-list" style="opacity:.55">${done.map((n) => row(n, true)).join('')}</div>` : ''}
    </div>`);

    app.querySelectorAll('[data-done]').forEach((b) => b.onclick = async () => {
      b.disabled = true;
      await post('/notes', { id: Number(b.dataset.done), status: 'done' });
      load();
    });
  }

  /* ── invoices ─────────────────────────────────────────────────────────────
     Every paid licence is listed with the document it WOULD produce, and
     nothing is sent until you press the button. A tax invoice cannot be
     deleted once issued — only cancelled with a credit note — so the one-click
     gate is deliberate, not a stepping stone to automatic. */
  async function paintInvoices() {
    // The connection check runs on open rather than on a button. Which business
    // your invoices come from is the first thing you need to know here, so it
    // should not be something you have to think to ask for.
    const [d, who] = await Promise.all([
      get('/invoices'),
      get('/invoices/whoami').catch((e) => ({ ok: false, detail: String(e) })),
    ]);
    const ils = (n) => money(n);

    const setup = d.configured ? '' : `<div class="db-warn">
      <b>Not connected yet.</b> Green Invoice needs two Worker secrets. In
      <code>worker/</code> run <code>npx wrangler secret put GREENINVOICE_ID</code> and then
      <code>npx wrangler secret put GREENINVOICE_SECRET</code>, pasting the key and secret from
      morning → Settings → API. Regenerate the key first if it has ever been on screen.
      Until then this page lists what is waiting but cannot send it.</div>`;

    /* The business bar, always on screen. Locking is the safety catch that stops
       a document going into the wrong company's books, so it lives here in the
       open rather than behind a button somebody has to know to press. */
    const b = who.business;
    const list = who.businesses || (b ? [b] : []);
    const bar = !who.ok
      ? `<div class="db-warn"><b>Not connected.</b> ${esc(who.detail || who.error || '')}</div>`
      : `<div class="db-warn${who.drifted || !who.pinned ? ' warn' : ' good'}">
          ${who.drifted
            ? '<b>The business changed since you locked it. Issuing is blocked.</b><br>'
            : who.pinned ? '' : '<b>Nothing is locked yet — issuing is blocked until you pick one.</b><br>'}
          Issuing from <b><bdi>${esc((b && (b.name || b.nameEn)) || '—')}</bdi></b>${
            b && b.taxId ? ` · ${esc(b.taxId)}` : ''}.
          ${list.length > 1 ? `This login owns ${list.length} businesses and morning always uses whichever
            is default — a setting that can be changed on their website. Lock one so a change stops
            issuing instead of quietly switching your books.` : ''}
          <div class="inv-locks">${list.map((x) => `
            <button class="rv-btn${x.id === who.pinned ? ' rv-ok' : ''}" data-pin="${esc(x.id)}"
              data-pinname="${esc(x.name || x.id)}">${x.id === who.pinned ? '✓ Locked — ' : 'Lock to '}<bdi>${
              esc(x.nameEn || x.name || x.id)}</bdi></button>`).join('')}
            <button class="rv-btn" id="inv-who">Re-check</button></div>
          <details style="margin-top:8px"><summary style="cursor:pointer">Raw reply</summary>
            <pre style="white-space:pre-wrap;font-size:.72rem;margin-top:8px">${
              esc(JSON.stringify(who.raw || who.tried, null, 1))}</pre></details></div>`;

    paint(`<div class="db-panel">
      <h2>Invoices <span class="pill">${d.pending.length} to issue</span></h2>
      ${bar}
      <p class="db-empty" style="padding-top:0">Paid licences that have no tax document yet.
        Check the name and the amount, then issue — it goes straight to your morning account as a
        חשבונית מס/קבלה and the customer gets the PDF link.</p>
      ${setup}

      ${d.pending.length ? `<label class="inv-mail">
          <input type="checkbox" id="inv-email"> Email the customer their invoice
          <span class="inv-sub" style="display:inline">— morning sends it automatically when this is on.
            Leave it off while testing.</span>
        </label>
        <div class="inv-list">${d.pending.map((p) => `
        <div class="inv-row">
          <div class="inv-main">
            <b>${esc(p.licensee_name || p.email || '—')}</b>
            <span class="inv-sub">${esc(p.ref)} · ${esc(p.slug)}${p.project_name ? ' · ' + esc(p.project_name) : ''}</span>
          </div>
          <div class="inv-money">
            <b>${ils(Math.round(p.amount * 1.18))}</b>
            <span class="inv-sub">${ils(p.amount)} + VAT · ${when(p.granted_at)}</span>
          </div>
          <button class="rv-btn" data-skip="${p.id}" data-ref="${esc(p.ref)}"
            title="Never invoice this one">Skip</button>
          <button class="rv-btn" data-preview="${p.id}"${d.configured ? '' : ' disabled'}>Preview</button>
          <button class="rv-btn rv-ok" data-issue="${p.id}"${d.configured ? '' : ' disabled'}>Issue</button>
        </div>`).join('')}</div>`
        : '<p class="db-empty">Nothing waiting. Every paid licence has its document.</p>'}

      ${d.issued.length ? `<h3 style="margin-top:26px">Issued</h3>
        <div class="inv-list">${d.issued.map((i) => `
          <div class="inv-row${i.status === 'failed' ? ' bad' : ''}">
            <div class="inv-main">
              <b>${esc(i.number || i.status)}</b>
              <span class="inv-sub">${esc(i.licence_ref || '')}${i.last_error ? ' · ' + esc(i.last_error) : ''}</span>
            </div>
            <div class="inv-money"><b>${ils(i.amount || 0)}</b>
              <span class="inv-sub">${when(i.issued_at || i.ts)}</span></div>
            ${i.url ? `<a class="rv-btn" href="${esc(i.url)}" target="_blank" rel="noopener">PDF</a>`
              : `<button class="rv-btn" data-retry="${i.licence_id}">Retry</button>`}
          </div>`).join('')}</div>` : ''}

      ${(d.skipped || []).length ? `<h3 style="margin-top:26px">Never invoice
        <span class="pill">${d.skipped.length}</span></h3>
        <div class="inv-list">${d.skipped.map((s) => `
          <div class="inv-row" style="opacity:.6">
            <div class="inv-main"><b>${esc(s.licence_ref)}</b>
              <span class="inv-sub">${esc(s.reason || 'skipped')}</span></div>
            <div class="inv-money"><b>${ils(s.amount || 0)}</b>
              <span class="inv-sub">${when(s.ts)}</span></div>
          </div>`).join('')}</div>` : ''}
    </div>`);

    /* Locking, and re-checking. Both just reload the panel, which re-reads the
       business — one render path, so the bar can never disagree with itself. */
    app.querySelectorAll('[data-pin]').forEach((pb) => pb.onclick = async () => {
      await post('/invoices/pin', { business_id: pb.dataset.pin, name: pb.dataset.pinname });
      load();
    });
    const recheck = app.querySelector('#inv-who');
    if (recheck) recheck.onclick = () => { recheck.textContent = 'Checking…'; load(); };


    /* Preview renders the exact document morning would produce, without creating
       one. It is the closest thing to a draft the API has — there is no draft for
       outgoing documents, and issuing is final the moment it returns. */
    app.querySelectorAll('[data-preview]').forEach((b) => b.onclick = async () => {
      b.disabled = true; b.textContent = 'Rendering…';
      const r = await post('/invoices/preview', { licence_id: Number(b.dataset.preview) });
      b.disabled = false; b.textContent = 'Preview';
      if (!r.ok) { alert(r.detail || JSON.stringify(r.body || r.error)); return; }
      const bytes = Uint8Array.from(atob(r.pdf), (c) => c.charCodeAt(0));
      window.open(URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })), '_blank');
    });

    app.querySelectorAll('[data-issue]').forEach((b) => b.onclick = async () => {
      b.disabled = true; b.textContent = 'Issuing…';
      const sendMail = !!(app.querySelector('#inv-email') || {}).checked;
      const r = await post('/invoices/issue',
        { licence_id: Number(b.dataset.issue), email: sendMail });
      if (r.error) { b.textContent = 'Failed'; alert(r.detail || r.error); }
      load();
    });
    app.querySelectorAll('[data-retry]').forEach((b) => b.onclick = async () => {
      await post('/invoices/retry', { licence_id: Number(b.dataset.retry) }); load();
    });

    /* Skipping is how a test payment leaves the queue for good. It is confirmed
       because it is not undoable from this screen, and it takes the same unique
       index as a real issue — so a skipped licence cannot later be invoiced by
       accident. */
    app.querySelectorAll('[data-skip]').forEach((b) => b.onclick = async () => {
      if (!confirm(`Never invoice ${b.dataset.ref}?\n\nIt leaves the queue permanently. `
        + 'Use this for test payments.')) return;
      b.disabled = true;
      await post('/invoices/skip', { licence_id: Number(b.dataset.skip), reason: 'test payment' });
      load();
    });
  }

  /* ── coupons ──────────────────────────────────────────────────────────────
     Codes are generated here and redeemed in the licence funnel. The discount
     itself is applied server-side at the moment the price is snapshotted — the
     browser never gets to decide what something costs. */
  /* Who is owed what, per the ledger earnings.js keeps — and the deal each
     artist is on. Money moves by hand (bank or Bit) and is RECORDED here with
     a reference; ₪100 is the monthly payout threshold, so rows past it are
     what this month's run must cover. */
  async function paintPayouts() {
    const d = await get('/earnings');
    const ils = (n) => money(n);
    const termOf = {}; (d.terms || []).forEach((t) => { termOf[t.email.toLowerCase()] = t.share_bp; });
    const people = d.people || [];
    const due = people.filter((p) => p.owed >= 10000);

    paint(`<div class="db-panel">
      <h2>Payouts <span class="pill">${due.length} past ₪100</span></h2>
      <p class="db-empty" style="padding-top:0">The ledger accrues every shareholder's cut the moment a
        licence is paid. Money moves by hand — bank or Bit — and is recorded here with a reference.
        Balances under ₪100 roll forward. Deals default to 50/50; a changed share applies to future
        sales only, never to rows already accrued.</p>
      ${people.length ? table(people, [
        { label: 'Artist', get: (p) => `<b>${esc(p.name || '')}</b><br><span style="color:var(--muted);font-size:.78rem">${esc(p.email)}</span>` },
        { label: 'Owed', num: true, get: (p) => p.owed >= 10000
            ? `<b style="color:var(--amber,#ffc24b)">${ils(p.owed)}</b>` : ils(p.owed) },
        { label: 'Paid to date', num: true, get: (p) => ils(p.paid) },
        { label: 'Share', num: true, get: (p) => ((termOf[p.email.toLowerCase()] ?? d.default_share_bp) / 100) + '%' },
        { label: 'Lines', num: true, get: (p) => String(p.lines) },
        { label: '', get: (p) => `<button class="rv-btn po-share" data-e="${esc(p.email)}">Share…</button>
            ${p.owed > 0 ? `<button class="rv-btn rv-ok po-pay" data-e="${esc(p.email)}" data-o="${p.owed}">Mark paid</button>` : ''}` },
      ]) : '<p class="db-empty">No earnings yet — the first paid licence of an uploaded track starts the ledger.</p>'}

      <h2 style="margin-top:26px">Payout log</h2>
      ${(d.payouts || []).length ? table(d.payouts, [
        { label: 'When', get: (p) => fmtD(p.paid_at) },
        { label: 'Artist', get: (p) => esc(p.email) },
        { label: 'Total', num: true, get: (p) => ils(p.total) },
        { label: 'Lines', num: true, get: (p) => String(p.lines) },
        { label: 'Reference', get: (p) => esc(p.payout_ref) },
      ]) : '<p class="db-empty">No settlements recorded yet.</p>'}

      <h2 style="margin-top:26px">Recent earnings</h2>
      ${(d.recent || []).length ? table(d.recent, [
        { label: 'When', get: (e) => fmt(e.created_at) },
        { label: 'Track', get: (e) => esc(e.slug) },
        { label: 'Artist', get: (e) => esc(e.email) },
        { label: 'Licence', num: true, get: (e) => ils(e.gross_agorot) },
        { label: 'Their cut', num: true, get: (e) => ils(e.amount_agorot) },
        { label: 'Status', get: (e) => e.status === 'paid' ? '<span class="pill">paid</span>' : 'accrued' },
      ]) : '<p class="db-empty">Nothing yet.</p>'}
    </div>`);

    app.querySelectorAll('.po-pay').forEach((b) => b.addEventListener('click', async () => {
      const email = b.dataset.e;
      const ref = prompt(`Mark ${ils(Number(b.dataset.o))} to ${email} as paid.\n\n`
        + 'Reference (bank transfer / Bit / receipt no.) — required:');
      if (!ref || !ref.trim()) return;
      const r = await post('/earnings/settle', { email, reference: ref.trim() });
      alert(r.ok ? `Recorded: ${ils(r.settled_agorot)} over ${r.lines} lines.` : (r.error || 'failed'));
      load();
    }));
    app.querySelectorAll('.po-share').forEach((b) => b.addEventListener('click', async () => {
      const email = b.dataset.e;
      const cur = (termOf[email.toLowerCase()] ?? d.default_share_bp) / 100;
      const v = prompt(`Artist share for ${email} — percent of each licence fee.\n`
        + `Current: ${cur}%. Blank = back to the default 50.`, String(cur));
      if (v === null) return;
      const r = await post('/earnings/terms', { email, share_pct: v.trim() === '' ? null : Number(v) });
      alert(r.ok ? `Share set: ${r.share_pct}% for future sales.` : (r.error || 'failed'));
      load();
    }));
  }


  /* ── Demand: what people asked for, and from which property ───────────────
     Two numbers the owner used to count by hand — REQUESTS (a person asking
     for a licence, a quote or the app) and AI REQUESTS (the describe-it agent
     and anything else spending model tokens for a visitor) — split by the page
     they came from, because seven agent searches on Mutra and seven on
     Snowstash are different businesses. */
  const VERTICALS = [
    { key: '/mutra.html',   name: 'Mutra' },
    { key: '/artists.html', name: 'Mutra · artists' },
    { key: '/artist.html',  name: 'Mutra · artist page' },
    { key: '/snowstash.html', name: 'Snowstash' },
    { key: '/apps/streamdaw.html', name: 'StreamDAW' },
    { key: '/apps/audioctor.html', name: 'Audioctor' },
    { key: '/apps/',        name: 'Apps' },
    { key: '/apps/index.html', name: 'Apps' },
    { key: '/index.html',   name: 'Snowstar' },
    { key: '/',             name: 'Snowstar' },
  ];
  const verticalOf = (page) => {
    const hit = VERTICALS.find((v) => v.key === page);
    return hit ? hit.name : (page || 'other');
  };

  async function paintDemand() {
    const d = await get('/demand?days=' + days);
    const rows = d.byPage || [];

    // page × type -> one row per property
    const by = {};
    for (const r of rows) {
      const name = verticalOf(r.page);
      const o = (by[name] ||= { name, view: 0, 'agent-search': 0, 'license-open': 0,
                                checkout: 0, 'contact-open': 0, promo_click: 0 });
      o[r.type] = (o[r.type] || 0) + r.n;
    }
    const list = Object.values(by).sort((a, b) =>
      (b['agent-search'] + b['license-open'] + b.checkout + b['contact-open'])
      - (a['agent-search'] + a['license-open'] + a.checkout + a['contact-open']));

    const lic = d.licenceRequests || [];
    const sum = (f) => lic.filter(f).reduce((n, r) => n + r.n, 0);
    const totalReq = sum(() => true);
    const quoteReq = sum((r) => r.lane === 'quote');
    const granted = sum((r) => r.status === 'granted');
    const aiTotal = list.reduce((n, r) => n + (r['agent-search'] || 0), 0);

    paint(`<div class="db-panel">
      <h2>Demand <span class="pill">last ${d.days} days</span></h2>
      <p class="db-empty" style="padding-top:0">Every ask that reached us, and where it came from.
        A <b>request</b> is a person asking for something — a licence, a quote, the app.
        An <b>AI request</b> is a describe-it search: a brief in their own words, answered by the model.</p>
      <div class="db-kpis">
        <div class="db-kpi"><b>${totalReq}</b><span>licence requests</span></div>
        <div class="db-kpi"><b>${quoteReq}</b><span>needed a quote</span></div>
        <div class="db-kpi"><b>${granted}</b><span>granted</span></div>
        <div class="db-kpi"><b>${aiTotal}</b><span>AI requests</span></div>
        <div class="db-kpi"><b>${d.streamdawOrders || 0}</b><span>StreamDAW orders</span></div>
        <div class="db-kpi"><b>${d.messages || 0}</b><span>messages</span></div>
      </div>

      <h2 style="margin-top:26px">By property</h2>
      ${list.length ? table(list, [
        { label: 'Property', get: (r) => `<b>${esc(r.name)}</b>` },
        { label: 'AI requests', num: true, get: (r) => String(r['agent-search'] || 0) },
        { label: 'Licence opened', num: true, get: (r) => String(r['license-open'] || 0) },
        { label: 'Checkout', num: true, get: (r) => String(r.checkout || 0) },
        { label: 'Contact', num: true, get: (r) => String(r['contact-open'] || 0) },
        { label: 'Ad clicks', num: true, get: (r) => String(r.promo_click || 0) },
        { label: 'Views', num: true, get: (r) => String(r.view || 0) },
      ]) : '<p class="db-empty">No activity in this window.</p>'}

      <h2 style="margin-top:26px">What they asked the agent</h2>
      ${(d.recentAi || []).length ? table(d.recentAi, [
        { label: 'When', get: (r) => fmt(r.ts) },
        { label: 'Property', get: (r) => esc(verticalOf(r.page)) },
        { label: 'Their words', get: (r) => esc(r.detail) },
      ]) : '<p class="db-empty">No describe-it searches yet in this window.</p>'}
    </div>`);
  }

  /* ── Snowstash: what has been scanned, and what has been paid ───────────
     Scans are cheap (three keyless APIs from the Worker), so the number that
     matters here is not cost but conversion: how many scans turned into an
     unlocked report, and how many of those were a free service grant rather
     than a card. */
  async function paintStashScans() {
    const d = await get('/snowstash/admin');
    const scans = d.scans || [], orders = d.orders || [];
    const ils = (n) => money(n, 0);
    const paid = orders.filter((o) => o.status === 'granted');
    const free = paid.filter((o) => !o.amount);

    paint(`<div class="db-panel">
      <h2>Snowstash scans <span class="pill">${scans.length} total</span></h2>
      <p class="db-note">${paid.length} report${paid.length === 1 ? '' : 's'} unlocked ·
        ${free.length} on a service code · ${ils(paid.reduce((a, o) => a + (o.amount || 0), 0))} taken.
        Scans run inside this Worker — no extra server, no per-scan cost.</p>
      ${scans.length ? table(scans, [
        { label: 'When', get: (r) => when(r.created_at, { time: true }) },
        { label: 'Artist', get: (r) => esc(r.artist_name) },
        { label: 'Who', get: (r) => esc(r.email || '—') },
        { label: 'Health', get: (r) => (r.health == null ? '—' : r.health + '/100') },
        { label: 'Claimable', get: (r) => (r.claimable == null ? '—' : String(r.claimable)) },
        { label: 'To fix', get: (r) => (r.attention == null ? '—' : String(r.attention)) },
        { label: 'Status', get: (r) => esc(r.status) },
        { label: 'Report', get: (r) => (r.unlocked ? 'unlocked' : 'preview') },
      ]) : '<p class="db-empty">No scans yet.</p>'}
    </div>
    <div class="db-panel">
      <h2>Report orders</h2>
      ${orders.length ? table(orders, [
        { label: 'When', get: (r) => when(r.created_at, { time: true }) },
        { label: 'Ref', get: (r) => esc(r.ref) },
        { label: 'Who', get: (r) => esc(r.email) },
        { label: 'Amount', get: (r) => (r.amount ? ils(r.amount) : 'free') },
        { label: 'Code', get: (r) => esc(r.coupon || '—') },
        { label: 'Status', get: (r) => esc(r.status) },
      ]) : '<p class="db-empty">No orders yet.</p>'}
    </div>`);
  }

  async function paintStashCodes() {
    const d = await post('/snowstash/coupon', { list: 1 });
    const cs = d.coupons || [];

    paint(`<div class="db-panel">
      <h2>Snowstash codes <span class="pill">${cs.filter((c) => c.active).length} live</span></h2>
      <p class="db-note">A code that takes the price to zero is honoured as a free grant —
        the checkout skips the card gateway entirely, because it refuses a zero authorisation.
        These never redeem a Mutra licence or a StreamDAW licence.</p>
      <div class="db-form" id="stashNew">
        <input id="scCode" placeholder="CODE (blank = generated)">
        <select id="scKind"><option value="percent">% off</option><option value="amount">₪ off</option></select>
        <input id="scValue" type="number" min="1" placeholder="100" style="max-width:7rem">
        <input id="scUses" type="number" min="0" placeholder="max uses (0 = ∞)" style="max-width:11rem">
        <input id="scNote" placeholder="note">
        <button class="db-btn" id="scAdd">Create</button>
      </div>
      ${cs.length ? table(cs, [
        { label: 'Code', get: (r) => `<code>${esc(r.code)}</code>` },
        { label: 'Worth', get: (r) => (r.kind === 'percent' ? r.value + '% off' : '₪' + (r.value / 100).toFixed(0) + ' off') },
        { label: 'Used', get: (r) => r.used + (r.max_uses ? ' / ' + r.max_uses : '') },
        { label: 'Expires', get: (r) => when(r.expires_at, { empty: 'never' }) },
        { label: 'Live', get: (r) => (r.active ? 'yes' : 'no') },
        { label: 'Note', get: (r) => esc(r.note || '—') },
        { label: '', get: (r) => `<button class="db-btn ghost" data-sc-toggle="${r.id}">${r.active ? 'Pause' : 'Resume'}</button>` },
      ]) : '<p class="db-empty">No codes yet.</p>'}
    </div>`);

    const add = document.getElementById('scAdd');
    if (add) add.onclick = async () => {
      const body = {
        code: document.getElementById('scCode').value.trim(),
        kind: document.getElementById('scKind').value,
        value: Number(document.getElementById('scValue').value),
        max_uses: Number(document.getElementById('scUses').value) || 0,
        note: document.getElementById('scNote').value.trim(),
      };
      if (!body.value) return;
      const r = await post('/snowstash/coupon', body);
      if (r.error) { alert(r.error === 'code_taken' ? 'That code already exists.' : 'Could not create that code.'); return; }
      paintStashCodes();
    };
    document.querySelectorAll('[data-sc-toggle]').forEach((b) => {
      b.onclick = async () => { await post('/snowstash/coupon', { toggle: Number(b.dataset.scToggle) }); paintStashCodes(); };
    });
  }

  /* Money — every vertical in one list, with one rule for what counts.
     Three tables disagree about "real": Mutra has an is_test flag, the apps'
     orders have a status where 'started' is an abandoned cart, and Creem has
     an env where only creem-live took a card. Each row says which rule it was
     judged by, and the ones that fail are shown rather than hidden, because a
     transaction that disappears quietly is how you come to trust a wrong
     total. See worker/src/money.js. */
  let moneyDays = 365;

  async function paintMoney() {
    const d = await get('/money?days=' + moneyDays);
    const t = d.totals || {};
    const ils = (n) => '₪' + (Number(n || 0) / 100).toFixed(2);

    const row = (r) => [
      { label: 'When', get: (x) => when(x.when, { time: true }) },
      { label: 'Where', get: (x) => `<span class="pill">${esc(x.vertical)}</span>` },
      { label: 'Who', get: (x) => esc(x.who || 'unknown') },
      { label: 'What', get: (x) => esc(x.what || '') },
      { label: 'Amount', num: true, get: (x) => x.amount
          ? `${x.currency === 'USD' ? '$' : '₪'}${(x.amount / 100).toFixed(2)}`
          : x.subscription ? '<span style="color:var(--muted)">subscription</span>' : '—' },
      { label: 'Notes', get: (x) => [
          x.why ? `<span style="color:var(--muted)">${esc(x.why)}</span>` : '',
          ...(x.flags || []).map((f) => `<span style="color:${/failed|not linked|no licence/.test(f) ? '#f87171' : 'var(--muted)'}">${esc(f)}</span>`),
        ].filter(Boolean).join('<br>') },
    ];

    paint(`<div class="db-panel">
      <h2>Money <span class="pill">every vertical</span></h2>
      <div style="display:flex;gap:8px;margin:0 0 16px">${[30, 365, 3650].map((n) =>
        `<button class="chip ${n === moneyDays ? 'active' : ''}" data-mdays="${n}">${
          n === 30 ? 'This month' : n === 365 ? 'This year' : 'Everything'}</button>`).join('')}</div>

      <div class="db-cards">
        <div class="db-card"><b class="grad-text">${ils(t.takenIls)}</b><span>Taken, in shekels</span></div>
        <div class="db-card"><b class="grad-text">${t.paidTransactions || 0}</b><span>Paid transactions</span></div>
        <div class="db-card"><b class="grad-text">${t.liveSubscriptions || 0}</b><span>Live subscriptions</span></div>
        <div class="db-card"><b class="grad-text">${t.rehearsals || 0}</b><span>Rehearsals</span></div>
      </div>

      ${(t.invoiceFailures || t.unlinked) ? `<div class="db-warn warn" style="margin-top:16px">
        <b>${t.invoiceFailures ? `${t.invoiceFailures} payment${t.invoiceFailures === 1 ? '' : 's'} with no tax invoice` : ''}${
          t.invoiceFailures && t.unlinked ? ', and ' : ''}${
          t.unlinked ? `${t.unlinked} not linked to what was bought` : ''}.</b>
        Money arrived and the paperwork did not follow it.</div>` : ''}

      <p class="db-empty" style="padding:14px 4px 10px">Only shekels are added up. The apps sell in
        dollars through Creem, which holds the amounts, so those are counted as subscriptions rather
        than given a figure this dashboard would be inventing.</p>

      <div class="db-panel" style="margin-top:4px"><h2>Real <span class="pill good">${(d.real || []).length}</span></h2>
        ${(d.real || []).length ? table(d.real, row(), { rowAttr: (x) => x.flags && x.flags.length ? ' style="background:rgba(248,113,113,.05)"' : '' })
          : '<p class="db-empty">Nothing yet in this window.</p>'}</div>

      <div class="db-panel" style="margin-top:14px"><h2>Rehearsals <span class="pill">${(d.rehearsals || []).length}</span></h2>
        <p class="db-empty" style="padding-top:0">Abandoned carts, test mode, sandbox rows and payments
          the invoice pipeline itself called a test. Shown rather than dropped — each says why.</p>
        ${(d.rehearsals || []).length ? table(d.rehearsals, row()) : '<p class="db-empty">None.</p>'}</div>
    </div>`);

    app.querySelectorAll('[data-mdays]').forEach((b) =>
      b.addEventListener('click', () => { moneyDays = +b.dataset.mdays; load(); }));
  }

  /* Audioctor — the same six questions StreamDAW's page answers, for the app
     that had no page at all. Everything comes from /api/audioctor/admin.
     The subscribers tab reads d.creem, which is the table the Creem webhook
     actually writes: the endpoint's older subs fields read the HYP-era table
     and have been empty since the move, which is why a live monthly customer
     was nowhere in this dashboard. */
  // how long somebody has been a subscriber, read as a span rather than a count
  const spanDays = (n) => (n >= 365 ? `${Math.floor(n / 365)}y ${Math.floor((n % 365) / 30)}m`
    : n >= 30 ? `${Math.floor(n / 30)}m ${n % 30}d` : `${n}d`);

  /* The App Store (2026-11-17, Ori: an iPhone purchase through Apple was nowhere here). Apple's server notifications
     (worker audioctor-appstore.js): one row per subscription, Production apart from Sandbox (TestFlight and Xcode
     purchases cost nothing and are kept out of the figures, as Creem's tests are). Apple gives no name or email. */
  function appStorePanel(a) {
    if (!a) return '';
    const plan = (p) => /year/.test(p || '') ? 'Yearly' : /month/.test(p || '') ? 'Monthly' : esc(p || '');
    const price = (s) => s.price != null ? `${(s.price / 1000).toFixed(2)} ${esc(s.currency || '')}` : '';
    const rows = (list) => table(list, [
      { label: 'Plan', get: (s) => `<b>${plan(s.product_id)}</b>` },
      { label: 'Status', get: (s) => `<span class="pill${s.status === 'active' ? ' good' : ''}">${esc(s.status || '')}${s.auto_renew === 0 ? ' · renewal off' : ''}</span>` },
      { label: 'Country', get: (s) => esc(s.storefront || '') },
      { label: 'Price', num: true, get: price },
      { label: 'Since', get: (s) => when(s.first_purchase) },
      { label: 'Paid to', get: (s) => when(s.expires_date) },
      { label: 'Last word', get: (s) => esc([s.last_type, s.last_subtype].filter(Boolean).join(' · ').toLowerCase()) },
    ]);
    const live = (a.subs || []).filter((s) => s.environment === 'Production'), sand = (a.subs || []).filter((s) => s.environment !== 'Production');
    return `<div class="db-panel" style="margin-top:14px"><h2>App Store <span class="pill">iPhone · Mac App Store</span></h2>
      <div class="db-cards"><div class="db-card"><b class="grad-text">${(a.live || {}).active || 0}</b><span>Paying through Apple</span></div>
        <div class="db-card"><b class="grad-text">${(a.live || {}).total || 0}</b><span>Ever subscribed (Apple)</span></div>
        <div class="db-card"><b class="grad-text">${a.sandbox || 0}</b><span>Sandbox / TestFlight</span></div></div>
      ${live.length ? rows(live) : `<p class="db-empty">No App Store subscription yet${a.lastEvent ? '' : ' (and no word from Apple: is the notification URL set in App Store Connect?)'}.</p>`}
      ${sand.length ? `<h3 style="margin:16px 0 6px">Sandbox <span class="pill">${sand.length}</span></h3>${rows(sand)}` : ''}</div>`;
  }

  /* Every Mac that runs Audioctor (0.1.13+, its daily update check: a one-way hash of the machine, never the ID).
     A Mac is counted here when it has a licence key (audioctor_activations) or pressed Sign in inside the app
     (audioctor_connect.user_id) — worker/src/audioctor/audioctor.js builds the account map from those two tables only.
     2026-11-26: the old wording said "known to an account" / "not signed in" and read as "this person never registered",
     which sent Ori hunting a download leak that does not exist. A free user who signed up on the site, downloaded and
     never pressed Sign in in the app matches NEITHER table, and there is no join key that could rescue them:
     audioctor_free_downloads stores a user_id and no machine, and the daily check sends a machine hash and no account.
     So "no key yet" is the only honest reading of a blank cell. The sentence that used to sit under the cards —
     "Macs well past that mean an installer was passed on" — was deleted with it: it compared a LIMIT 100 list of download
     EVENTS against a LIMIT 500 list of distinct machines, so it fired forever once there were 100 download rows. */
  function installsPanel(list, downloaders) {
    const week = Date.now() / 1000 - 7 * 86400;
    const known = list.filter((r) => r.account).length;
    return `<div class="db-panel" style="margin-top:14px"><h2>Macs running Audioctor <span class="pill">0.1.13 and later</span></h2>
      <div class="db-cards"><div class="db-card"><b class="grad-text">${list.length}</b><span>Macs</span></div>
        <div class="db-card"><b class="grad-text">${list.filter((r) => r.first_seen > week).length}</b><span>New this week</span></div>
        <div class="db-card"><b class="grad-text">${list.filter((r) => r.last_seen > week).length}</b><span>Used this week</span></div>
        <div class="db-card"><b class="grad-text">${known}</b><span>Has a key or signed in from the app</span></div></div>
      <p class="db-empty" style="padding-top:0">${downloaders} download rows by signed-in people (capped at 100, so it is a sample, not a total).</p>
      ${list.length ? table(list, [
        { label: 'Mac', get: (r) => `<code>${esc(r.machine_hash.slice(0, 8))}</code>` },
        { label: 'Account', get: (r) => r.account ? esc(r.account.name || r.account.email) : '<span class="pill">no key yet</span>' },
        { label: 'Version', get: (r) => esc(r.app_version || '') },
        { label: 'Plan', get: (r) => esc(r.plan || '') },
        { label: 'Chip', get: (r) => r.arch === 'arm64' ? 'Apple' : r.arch === 'x86_64' ? 'Intel' : '' },
        { label: 'macOS', get: (r) => esc(r.os || '') },
        { label: 'Country', get: (r) => esc(r.country || '') },
        { label: 'First seen', get: (r) => when(r.first_seen, { time: true }) },
        { label: 'Last seen', get: (r) => when(r.last_seen) },
      ]) : '<p class="db-empty">None yet: the first count comes from 0.1.13.</p>'}</div>`;
  }

  // A signed-in Audioctor device as the dashboard names it: its kind, what it calls itself, the start of its ID
  const AD_DEVICE = { mac: 'Mac', windows: 'PC', ios: 'iPhone', android: 'Android' };
  const adDevice = (r) => `<b>${esc(AD_DEVICE[r.platform] || 'device')}</b>`
    + (r.device_name && !/^(iPhone|iPad)$/.test(r.device_name) ? ` · ${esc(r.device_name)}` : '')
    + ` <code style="opacity:.55">${esc(String(r.machine_id || '').slice(0, 10))}</code>`;

  async function paintAudioctor(tab) {
    const d = await get('/audioctor/admin');
    const c = d.creem || { subs: [], live: {}, test: {} };
    const live = c.live || {}, test = c.test || {};
    const liveSubs = (c.subs || []).filter((s) => s.live);
    const testSubs = (c.subs || []).filter((s) => !s.live);
    const st = d.stats || {};

    const warn = d.blocked
      ? `<p class="db-empty" style="color:#f87171;padding:0 4px 12px">${esc(d.blocked.says)}</p>` : '';

    const subsTable = (list) => table(list, [
      { label: 'Who', get: (s) => `<b>${esc(s.user_name || s.email)}</b>` },
      { label: 'Plan', get: (s) => esc(s.plan) },
      { label: 'Status', get: (s) => s.cancel_at
          ? `<span class="pill">ending ${when(s.endingOn)}</span>`
          : `<span class="pill${s.running ? ' good' : ''}">${esc(s.status)}</span>` },
      { label: 'Subscriber for', num: true, get: (s) => spanDays(s.forDays) },
      { label: 'Since', get: (s) => when(s.created_at) },
      { label: 'Next charge', get: (s) => s.cancel_at ? '—' : when(s.next_billed_at) },
    ]);

    let body = '';
    if (tab === 'subscribers') {
      body = `
        <div class="db-cards">
          <div class="db-card"><b class="grad-text">${live.running || 0}</b><span>Paying now</span></div>
          <div class="db-card"><b class="grad-text">${live.ending || 0}</b><span>Ending (renewal off)</span></div>
          <div class="db-card"><b class="grad-text">${live.stopped || 0}</b><span>Stopped</span></div>
          <div class="db-card"><b class="grad-text">${spanDays(live.longestDays || 0)}</b><span>Longest subscriber</span></div>
        </div>
        <div class="db-panel" style="margin-top:14px"><h2>Real customers <span class="pill">Creem live</span></h2>
          ${liveSubs.length ? subsTable(liveSubs)
            : '<p class="db-empty">Nobody is on a live subscription yet.</p>'}</div>
        ${appStorePanel(d.appstore)}
        <div class="db-panel" style="margin-top:14px"><h2>Tests <span class="pill">${testSubs.length}</span></h2>
          <p class="db-empty" style="padding-top:0">Creem test mode, and the rows from the store being tried out
            before it opened. Kept apart from
            the figures above on purpose — counting a rehearsal as a customer is how you end up believing
            you have four of them.</p>
          ${testSubs.length ? subsTable(testSubs) : '<p class="db-empty">None.</p>'}</div>`;
    } else if (tab === 'people') {
      body = `
        <div class="db-cards">
          <div class="db-card"><b class="grad-text">${(d.onTrial || []).length}</b><span>Took the free app</span></div>
          <div class="db-card"><b class="grad-text">${st.active || 0}</b><span>Active entitlements</span></div>
          <div class="db-card"><b class="grad-text">${st.downloads || 0}</b><span>Paid downloads</span></div>
          <div class="db-card"><b class="grad-text">${st.freeDownloads14d || 0}</b><span>Free downloads, 14d</span></div>
        </div>
        ${installsPanel(d.installs || [], (d.onTrial || []).length)}
        <div class="db-panel" style="margin-top:14px"><h2>Who took the free app</h2>
          ${table(d.onTrial || [], [
            { label: 'Who', get: (r) => esc(r.name || r.email || 'not signed in') },
            { label: 'Version', get: (r) => esc(r.version || '') },
            { label: 'When', get: (r) => when(r.created_at, { time: true }) },
          ])}</div>`;
    } else if (tab === 'keys') {
      /* Devices per account (2026-12-08, Ori: the licence goes by the account, as on the iPhone; tell an iPhone from a
         Mac, a PC and an Android). The kind comes from the app's Sign in (audioctor-connect.js platformOf); a key asked
         for by machine ID says "device". Waiting first: somebody has paid and that device is not unlocked yet. */
      const acts = d.activations || [];
      const waiting = acts.filter((r) => ['pending', 'renewing', 'limit'].includes(r.status));
      const byAcct = new Map();
      for (const r of acts) { const k = String(r.email || ''); if (!byAcct.has(k)) byAcct.set(k, []); byAcct.get(k).push(r); }
      const listed = [...byAcct.values()].flatMap((list) => list.map((r, i) => ({ ...r, first: i === 0 })));
      const pill = (r) => `<span class="pill${r.status === 'issued' ? ' good' : ''}">${esc(r.status === 'deactivated' ? 'removed' : r.status)}</span>`;
      body = `${waiting.length ? `<div class="db-panel"><h2>Waiting <span class="pill">${waiting.length}</span></h2>
          <p class="db-empty" style="padding-top:0">Somebody has paid and this device is not unlocked yet.</p>
          ${table(waiting, [
            { label: 'Who', get: (r) => esc(r.owner_name || r.email) },
            { label: 'Device', get: adDevice },
            { label: 'Status', get: pill },
            { label: 'Asked', get: (r) => when(r.requested_at, { time: true }) },
          ])}</div>` : ''}
        <div class="db-panel"${waiting.length ? ' style="margin-top:14px"' : ''}><h2>Devices by account <span class="pill">${byAcct.size}</span></h2>
          ${table(listed, [
            { label: 'Account', get: (r) => r.first ? `<b>${esc(r.owner_name || r.email)}</b>${r.owner_name ? `<br><span style="opacity:.65">${esc(r.email)}</span>` : ''}` : '' },
            { label: 'Device', get: adDevice },
            { label: 'Status', get: pill },
            { label: 'Last seen', get: (r) => when(r.seen_at || r.issued_at) },
            { label: 'Since', get: (r) => when(r.issued_at || r.requested_at) },
          ])}</div>`;
    } else if (tab === 'orders') {
      body = `
        <div class="db-cards">
          <div class="db-card"><b class="grad-text">${st.granted || 0}</b><span>Granted</span></div>
          <div class="db-card"><b class="grad-text">${st.abandoned || 0}</b><span>Abandoned</span></div>
          <div class="db-card"><b class="grad-text">${st.free || 0}</b><span>Free</span></div>
          <div class="db-card"><b class="grad-text">${money(st.revenue, 0)}</b><span>Settled</span></div>
        </div>
        <div class="db-panel" style="margin-top:14px"><h2>Orders</h2>
          ${table(d.orders || [], [
            { label: 'Ref', get: (r) => `<code>${esc(r.ref)}</code>` },
            { label: 'Who', get: (r) => esc(r.user_name || r.email) },
            { label: 'Plan', get: (r) => esc(r.plan || '') },
            { label: 'Amount', num: true, get: (r) => r.amount ? money(r.amount) : 'free' },
            { label: 'Status', get: (r) => `<span class="pill${r.status === 'granted' ? ' good' : ''}">${esc(r.status)}</span>` },
            { label: 'When', get: (r) => when(r.created_at, { time: true }) },
          ])}</div>`;
    } else if (tab === 'codes') {
      // A new code here (2026-11-17, Ori: "let me make codes from the dashboard"): the gift (a free first year for one
      // person, bound to their email, as Gal's and Dalit's) or a discount; POST /audioctor/coupon (audioctor.js)
      body = `<div class="db-panel"><h2>New code</h2>
        <div class="ar-grid">
          <label class="ar-f"><span>For (name)</span><input id="adc-name" type="text" maxlength="60" placeholder="Dalit Nemirovsky"></label>
          <label class="ar-f"><span>Only for this email (blank = anyone with the link)</span><input id="adc-email" type="email" maxlength="120" placeholder="their sign-in email"></label>
          <label class="ar-f"><span>What it gives</span><select id="adc-kind">
            <option value="gift">A free first year</option><option value="percent">% off the first year</option>
            <option value="usd">$ off the first year</option></select></label>
          <label class="ar-f"><span>How much</span><input id="adc-value" type="number" min="1" value="100" disabled></label>
          <label class="ar-f"><span>Uses (0 = no limit)</span><input id="adc-uses" type="number" min="0" value="1"></label>
          <div class="ar-f"><span>&nbsp;</span><button class="rv-btn rv-ok" id="adc-make" type="button">Make the code</button></div>
        </div>
        <p class="db-empty adc-said" style="padding:10px 0 0"></p></div>
        <div class="db-panel" style="margin-top:14px"><h2>Discount codes</h2>
        ${table(d.coupons || [], [
          { label: 'Code', get: (r) => `<code>${esc(r.code)}</code>` },
          { label: 'Worth', get: (r) => r.kind === 'percent' ? r.value + '%' : money(r.value, 0) },
          { label: 'Used', num: true, get: (r) => r.max_uses ? `${r.used}/${r.max_uses}` : String(r.used) },
          { label: 'Expires', get: (r) => when(r.expires_at) },
          { label: 'On', get: (r) => r.active ? 'yes' : 'no' },
          { label: 'For', get: (r) => (r.for_email ? esc(r.for_email) : 'anyone') },
          { label: 'Link', get: (r) => copyLinkBtn(codeLink('audioctor', r.code)) },
        ])}
        </div>`;
    } else {
      body = `<div class="db-panel"><h2>Releases</h2>
        ${table(d.releases || [], [
          { label: 'Version', get: (r) => esc(r.version) },
          { label: 'File', get: (r) => esc(r.filename || r.r2_key || '') },
          { label: 'Size', num: true, get: (r) => r.bytes ? (r.bytes / 1048576).toFixed(1) + ' MB' : '—' },
          { label: 'Latest', get: (r) => r.is_latest ? '<span class="pill good">yes</span>' : '' },
          { label: 'When', get: (r) => when(r.created_at) },
        ])}</div>`;
    }

    paint(`<div>${warn}${body}</div>`);
    if (tab === 'codes') { wireCopy(); wireAdCode(); }
  }

  function wireAdCode() {
    const $id = (x) => document.getElementById(x);
    const kind = $id('adc-kind'), value = $id('adc-value'), said = document.querySelector('.adc-said');
    if (!kind) return;
    kind.addEventListener('change', () => { value.disabled = kind.value === 'gift'; if (kind.value === 'gift') value.value = 100; });
    $id('adc-make').addEventListener('click', async () => {
      const name = $id('adc-name').value.trim(), email = $id('adc-email').value.trim(), k = kind.value;
      const r = await post('/audioctor/coupon', {
        kind: k === 'usd' ? 'usd' : 'percent', value: k === 'gift' ? 100 : Number(value.value),
        code: k === 'gift' ? 'GIFT-' + Math.random().toString(36).slice(2, 8).toUpperCase().replace(/[^A-Z0-9]/g, 'X') : '',
        max_uses: Number($id('adc-uses').value) || 0, for_email: email,
        note: (k === 'gift' ? 'A free year: gift' : 'Code') + (name ? ` (${name})` : ''),
      }).catch(() => null);
      if (r && r.ok) {
        const url = codeLink('audioctor', r.code);
        await paintAudioctor('codes');
        const s2 = document.querySelector('.adc-said');
        if (s2) { s2.innerHTML = `Made <code>${esc(r.code)}</code>${name ? ' for ' + esc(name) : ''} · send this link: <a href="${esc(url)}" target="_blank" rel="noopener">${esc(url)}</a> ${copyLinkBtn(url)}`; wireCopy(); }
      } else said.textContent = r && r.error === 'bad_email' ? 'That email doesn\u2019t look right.'
        : r && r.error === 'code_taken' ? 'That code already exists. Try again.' : (r && r.error) || 'Could not make that code.';
    });
  }

  /* Usage (2026-12-05, Ori: "who downloaded, who uses it, when, how many files were opened and exported, which tools
     were used"). Every Audioctor app sends its counts once a day: a random id per copy, the version, plan and country,
     and per day the files opened and exported, minutes, and which tools touched how many files. Nothing about what is in
     a file. A Mac from the site is joined to its account where it has a key or signed in; the store copies are not
     (Apple's privacy answer for them). /api/audioctor/usage/admin (worker audioctor-usage.js). */
  let usageDays = 30;
  const APP_NAME = { mac: 'Mac (site)', 'mac-store': 'Mac App Store', win: 'Windows', ios: 'iPhone', android: 'Android' };
  async function paintAudioctorUsage() {
    const d = await get('/audioctor/usage/admin?days=' + usageDays);
    const t = d.totals || { apps: {} };
    const days = (d.perDay || []).slice().reverse();
    const mins = (n) => n >= 60 ? `${Math.floor(n / 60)}h ${n % 60}m` : `${n || 0}m`;
    const appsLine = (o) => Object.entries(o || {}).map(([k, n]) => `${esc(APP_NAME[k] || k)} ${n}`).join(' · ');
    const pick = [7, 30, 90].map((n) => `<button class="rv-btn${n === usageDays ? ' rv-ok' : ''}" data-udays="${n}" type="button">${n} days</button>`).join(' ');
    paint(`<div>
      <div class="db-cards">
        <div class="db-card"><b class="grad-text">${t.copies || 0}</b><span>Copies that ever reported</span></div>
        <div class="db-card"><b class="grad-text">${t.active1 || 0}</b><span>Used today</span></div>
        <div class="db-card"><b class="grad-text">${t.active7 || 0}</b><span>Used this week</span></div>
        <div class="db-card"><b class="grad-text">${t.active30 || 0}</b><span>Used this month</span></div>
      </div>
      <div class="db-cards" style="margin-top:10px">${Object.keys(APP_NAME).map((k) => `<div class="db-card"><b class="grad-text">${((t.apps || {})[k] || {}).copies || 0}</b>
        <span>${APP_NAME[k]} · ${((t.apps || {})[k] || {}).active7 || 0} this week</span></div>`).join('')}</div>
      <p class="db-empty" style="padding:10px 0 0">Copies count from the version that sends usage (Mac 0.1.24, and each other app's next build). Older
        copies are not here: Macs from the site since 0.1.13 are under People › Macs. App Store downloads by day come from Apple's reports.</p>
      <div style="margin:14px 0 0">${pick}</div>
      <div class="db-panel" style="margin-top:10px"><h2>Day by day</h2>
        ${table(days, [
          { label: 'Day', get: (r) => esc(r.day) },
          { label: 'Copies used', num: true, bar: true, get: (r) => r.active },
          { label: 'New', num: true, get: (r) => r.fresh || '' },
          { label: 'Files in', num: true, get: (r) => r.opened || '' },
          { label: 'Files out', num: true, get: (r) => r.exported || '' },
          { label: 'Time', num: true, get: (r) => r.minutes ? mins(r.minutes) : '' },
          { label: 'Apps', get: (r) => appsLine(r.apps) },
        ], { barKey: 'active' })}</div>
      <div class="db-panel" style="margin-top:14px"><h2>Tools <span class="pill">files each was used on</span></h2>
        ${table(d.tools || [], [
          { label: 'Tool', get: (r) => `<b>${esc(r.tool)}</b>` },
          { label: 'Files', num: true, bar: true, get: (r) => r.files },
          { label: 'Copies', num: true, get: (r) => r.copies },
          { label: 'Apps', get: (r) => appsLine(r.apps) },
        ], { barKey: 'files' })}</div>
      <div class="db-panel" style="margin-top:14px"><h2>Copies <span class="pill">newest use first</span></h2>
        ${table(d.installs || [], [
          { label: 'Copy', get: (r) => `<code>${esc(r.install)}</code>` },
          { label: 'App', get: (r) => esc(APP_NAME[r.app] || r.app) },
          { label: 'Who', get: (r) => r.account ? esc(r.account) : '' },
          { label: 'Version', get: (r) => esc(r.version || '') },
          { label: 'Plan', get: (r) => esc(r.plan || '') },
          { label: 'Country', get: (r) => esc(r.country || '') },
          { label: 'Days used', num: true, get: (r) => r.days || '' },
          { label: 'In', num: true, get: (r) => r.opened || '' },
          { label: 'Out', num: true, get: (r) => r.exported || '' },
          { label: 'Time', num: true, get: (r) => r.minutes ? mins(r.minutes) : '' },
          { label: 'First', get: (r) => when(r.first_seen) },
          { label: 'Last', get: (r) => when(r.last_seen, { time: true }) },
        ])}</div></div>`);
    app.querySelectorAll('[data-udays]').forEach((b) =>
      b.addEventListener('click', () => { usageDays = +b.dataset.udays; paintAudioctorUsage(); }));
  }

  /* Tests (2026-12-31, Ori: what happens after the download, and changes tried against each other): a new copy's first
     steps, and every test with what its numbers allow. /api/audioctor/ab/* (worker audioctor-ab.js); drawn by dashboard-tests.js. */
  const abView = { days: 30, app: '' };
  async function paintAudioctorTests() {
    const d = await get(`/audioctor/ab/admin?days=${abView.days}&app=${abView.app}`);
    paint(window.SnowstarTests.html(d, abView));
    window.SnowstarTests.wire(app, d, abView, { again: paintAudioctorTests, post: (b) => post('/audioctor/ab/test', b) });
  }

  /* Give (2026-12-05): a plan for an email, at once and free, no code and no checkout. Ori sent his daughter a gift
     code and the iPhone took her to the App Store's checkout, where there is nowhere to type it. The person signs in
     with that email in Audioctor and the plan is there; the key ends when the plan does. POST /api/audioctor/gift. */
  async function paintAudioctorGive() {
    const [d, gc] = await Promise.all([get('/audioctor/gift'), get('/audioctor/gift/codes').catch(() => ({ codes: [] }))]);
    const now = Date.now() / 1000;
    const state = (g) => g.status !== 'active' ? `<span class="pill">ended ${when(g.revoked_at)}</span>`
      : g.expires_at && g.expires_at < now ? '<span class="pill">over</span>' : '<span class="pill good">active</span>';
    paint(`<div><div class="db-panel"><h2>Give a plan</h2>
      <div class="ar-grid">
        <label class="ar-f"><span>Their email (the one they sign in with)</span><input id="adg-email" type="email" maxlength="120" placeholder="name@example.com"></label>
        <label class="ar-f"><span>For</span><select id="adg-months">
          <option value="1">1 month</option><option value="3">3 months</option><option value="6">6 months</option>
          <option value="12" selected>1 year</option><option value="24">2 years</option></select></label>
        <label class="ar-f"><span>Note (only you see it)</span><input id="adg-note" type="text" maxlength="80" placeholder="Elia"></label>
        <div class="ar-f"><span>&nbsp;</span><button class="rv-btn rv-ok" id="adg-give" type="button">Give</button></div>
      </div>
      <p class="db-empty adg-said" style="padding:10px 0 0">No email is sent: tell them to open Audioctor, press Sign in and use this
        email. The Mac and Windows apps have Sign in now; the iPhone and Android apps get it in their next build.</p></div>
      <div class="db-panel" style="margin-top:14px"><h2>Gift link</h2>
      <div class="ar-grid">
        <label class="ar-f"><span>Each person gets</span><select id="agc-months">
          <option value="1">1 month</option><option value="3">3 months</option><option value="6">6 months</option>
          <option value="12" selected>1 year</option><option value="24">2 years</option></select></label>
        <label class="ar-f"><span>How many people</span><input id="agc-uses" type="number" min="1" max="1000" value="1"></label>
        <label class="ar-f"><span>Note (only you see it)</span><input id="agc-note" type="text" maxlength="80" placeholder="Shayna"></label>
        <div class="ar-f"><span>&nbsp;</span><button class="rv-btn rv-ok" id="agc-make" type="button">Make the link</button></div>
      </div>
      <p class="db-empty agc-said" style="padding:10px 0 0">No email needed: send the link. They open it, make an account or sign in
        (email or Google) and press Take it. The plan lands on their account and shows under Given; then Sign in in
        any Audioctor app. Never inside the iPhone app: the link is for a browser.</p>
      ${(gc.codes || []).length ? table(gc.codes, [
          { label: 'Note', get: (c) => `<b>${esc(c.note || '—')}</b>` },
          { label: 'Code', get: (c) => `<code>${esc(c.code)}</code>` },
          { label: 'Gives', get: (c) => c.months === 12 ? '1 year' : c.months === 1 ? '1 month' : c.months % 12 ? c.months + ' months' : (c.months / 12) + ' years' },
          { label: 'Taken', num: true, get: (c) => `${c.used}/${c.uses}` },
          { label: 'By', get: (c) => (c.taken || []).map((t) => `${esc(t.email)} <small style="opacity:.6">${when(t.at)}</small>`).join('<br>') || '' },
          { label: 'State', get: (c) => c.state === 'open' ? '<span class="pill good">open</span>' : `<span class="pill">${esc(c.state.replace('_', ' '))}</span>` },
          { label: 'Link', get: (c) => c.state === 'open' ? copyLinkBtn(c.url) : '' },
          { label: '', get: (c) => c.state === 'open' ? `<button class="rv-btn" data-gcend="${c.id}" type="button">Switch off</button>` : '' },
        ]) : ''}</div>
      <div class="db-panel" style="margin-top:14px"><h2>Given <span class="pill">${(d.gifts || []).length}</span></h2>
        ${table(d.gifts || [], [
          { label: 'Email', get: (g) => `<b>${esc(g.email)}</b>` },
          { label: 'State', get: state },
          { label: 'Given', get: (g) => when(g.created_at) },
          { label: 'Until', get: (g) => when(g.expires_at) },
          { label: 'Devices', get: (g) => g.platforms ? esc(String(g.platforms).split(',').map((p) => ({ mac: 'Mac', windows: 'PC', ios: 'iPhone', android: 'Android' }[p] || 'device')).join(', ')) : (g.devices || '') },
          { label: '', get: (g) => g.status === 'active' ? `<button class="rv-btn" data-gend="${g.id}" type="button">End now</button>` : '' },
        ])}</div></div>`);
    const $id = (x) => document.getElementById(x);
    $id('adg-give').addEventListener('click', async () => {
      const said = document.querySelector('.adg-said');
      const r = await post('/audioctor/gift', { email: $id('adg-email').value.trim(), months: Number($id('adg-months').value),
        note: $id('adg-note').value.trim() }).catch(() => null);
      if (r && r.ok) {
        await paintAudioctorGive();
        const s2 = document.querySelector('.adg-said');
        if (s2) s2.innerHTML = `Given: <b>${esc(r.email)}</b> until ${when(r.expires_at)}. Tell them: open Audioctor, Sign in, with this email.`;
      } else said.textContent = r && r.error === 'bad_email' ? 'That email doesn’t look right.' : (r && r.error) || 'Could not give it.';
    });
    app.querySelectorAll('[data-gend]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('End this plan now? A key already on their device keeps working to its own end date.')) return;
      await post('/audioctor/gift/end', { id: +b.dataset.gend }).catch(() => null);
      paintAudioctorGive();
    }));
    /* Gift link (2026-12-14, Ori: give Shayna a plan "without asking people for their emails"). A code with a length,
       a number of people and a note; the link opens apps/audioctor-gift.html, where they sign up or in and take it.
       POST /api/audioctor/gift/code (worker audioctor-gift.js). */
    $id('agc-make').addEventListener('click', async () => {
      const said = document.querySelector('.agc-said');
      const r = await post('/audioctor/gift/code', { months: Number($id('agc-months').value), uses: Number($id('agc-uses').value),
        note: $id('agc-note').value.trim() }).catch(() => null);
      if (r && r.ok) {
        await paintAudioctorGive();
        const s2 = document.querySelector('.agc-said');
        if (s2) { s2.innerHTML = `Made${r.note ? ' for <b>' + esc(r.note) + '</b>' : ''}: send this link · <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.url)}</a> ${copyLinkBtn(r.url)}`; wireCopy(); }
      } else said.textContent = r && r.error === 'bad_uses' ? 'How many people: 1 to 1000.' : (r && r.error) || 'Could not make the link.';
    });
    app.querySelectorAll('[data-gcend]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Switch this link off? Plans already taken with it keep running (End now on each, under Given).')) return;
      await post('/audioctor/gift/code/end', { id: +b.dataset.gcend }).catch(() => null);
      paintAudioctorGive();
    }));
    wireCopy();
  }

  /* Visits — one row per visit, the whole visit in it.
     Traffic counts; this one is for reading a person. Everything here comes
     from /api/visits (worker/src/visits.js), which derives time-on-page from
     the gap to the next event because events.duration is track listening time,
     not page time. The last page of a visit has no next event, so its dwell is
     unknown and says so rather than showing a zero. */
  let visitDays = 1;

  const dur = (s) => {
    if (!s && s !== 0) return '—';
    s = Math.round(s);
    if (s < 60) return s + 's';
    if (s < 3600) return Math.floor(s / 60) + 'm ' + (s % 60) + 's';
    return Math.floor(s / 3600) + 'h ' + Math.round((s % 3600) / 60) + 'm';
  };
  const clock = (ts) => new Date(ts * 1000).toLocaleString(undefined,
    { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  // "/apps/streamdaw.html" reads as "streamdaw" in a table; "/" reads as "home"
  const shortPage = (p) => {
    if (!p) return '—';
    if (p === '/' || p === '/index.html') return 'home';
    return p.replace(/^\//, '').replace(/\.html$/, '').replace(/\/$/, '') || 'home';
  };

  async function paintVisits() {
    const d = await get('/visits?days=' + visitDays + '&limit=80');
    const vs = d.visits || [];
    const t = d.totals || {};

    const who = (v) => {
      if (!v.who) return '<span style="color:var(--muted)">visitor</span>';
      const name = esc(v.who.name || v.who.email);
      return v.who.signedUpNow
        ? `<b>${name}</b> <span class="pill good">signed up here</span>`
        : `<b>${name}</b>`;
    };

    paint(`<div class="db-panel">
      <h2>Visits <span class="pill">${t.visits || 0} in ${visitDays === 1 ? 'the last day' : visitDays + ' days'}</span></h2>
      <div style="display:flex;gap:8px;margin:0 0 16px">${[1, 7, 30].map((n) =>
        `<button class="chip ${n === visitDays ? 'active' : ''}" data-vdays="${n}">${
          n === 1 ? 'Today' : n + ' days'}</button>`).join('')}</div>

      <div class="db-cards">
        <div class="db-card"><b class="grad-text">${t.visits || 0}</b><span>Visits</span></div>
        <div class="db-card"><b class="grad-text">${dur(t.avgSeconds)}</b><span>Average time on site</span></div>
        <div class="db-card"><b class="grad-text">${t.bounced || 0}</b><span>One page only</span></div>
        <div class="db-card"><b class="grad-text">${t.signedIn || 0}</b><span>Signed in</span></div>
        <div class="db-card"><b class="grad-text">${t.signedUp || 0}</b><span>Signed up here</span></div>
      </div>

      <p class="db-empty" style="padding:14px 4px 10px">Arrived is local time. Stay is the time
        actually spent — the gaps between what they did, added up — not arrival to last event,
        because a tab left open stretches that to hours. A visit with one event has no length. Lingered is the page with
        the most time on it, measured as the gap to the next thing they did and capped at 30
        minutes — the page they left on has no next event, so it is never the one shown.
        Click a row for the whole path.</p>

      ${vs.length ? table(vs, [
        { label: 'Arrived', get: (v) => clock(v.started) },
        /* The span and the time actually spent. They agree for a normal visit;
           when they do not, the tab was left open, and saying "19h" with no
           qualification is how an average gets ruined. */
        { label: 'Stay', num: true, get: (v) => v.idle
            ? `${dur(v.active)} <span style="color:var(--muted)" title="Tab left open — the visit spans ${dur(v.seconds)}">· idle after</span>`
            : dur(v.active || v.seconds) },
        { label: 'Who', get: who },
        { label: 'Pages', num: true, get: (v) => v.pages || 0 },
        { label: 'Entered', get: (v) => esc(shortPage(v.entry)) },
        { label: 'Lingered', get: (v) => v.longest
            ? `${esc(shortPage(v.longest.page))} <span style="color:var(--muted)">${dur(v.longest.seconds)}</span>`
            : '—' },
        { label: 'Left from', get: (v) => esc(shortPage(v.exit)) },
        { label: 'From', get: (v) => esc([v.country, v.referrer].filter(Boolean).join(' · ') || 'direct') },
      ], { rowAttr: (v) => ` class="click" data-vsid="${esc(v.sid)}"` })
      : '<p class="db-empty">Nothing in that window. Tracking only counts visitors who accept analytics.</p>'}
      <div id="vpath"></div></div>`);

    app.querySelectorAll('[data-vdays]').forEach((b) =>
      b.addEventListener('click', () => { visitDays = +b.dataset.vdays; load(); }));

    const verb = { view: 'opened', play: 'played', play_end: 'stopped', license: 'clicked licence on',
                   search: 'searched', favorite: 'favourited', download: 'downloaded' };
    app.querySelectorAll('tr.click').forEach((tr) =>
      tr.addEventListener('click', () => {
        const v = vs.find((x) => x.sid === tr.dataset.vsid);
        const box = document.getElementById('vpath');
        if (!v) { box.innerHTML = ''; return; }
        box.innerHTML = `<div class="db-panel" style="margin-top:14px">
          <h2>The path <span class="pill">${clock(v.started)} · ${dur(v.seconds)}</span></h2>
          <ul class="jrn">${v.steps.map((s) => `<li>+${dur(s.at)} — ${
            esc(verb[s.type] || s.type)} <b>${esc(s.page ? shortPage(s.page) : s.detail)}</b>${
            s.detail && s.page ? ` <span style="color:var(--muted)">${esc(s.detail)}</span>` : ''}${
            s.dwell ? ` <span style="color:var(--muted)">· stayed ${dur(s.dwell)}</span>` : ''}</li>`).join('')}</ul>
          ${v.moreSteps ? `<p class="db-empty">…and ${v.moreSteps} more.</p>` : ''}
          <p class="db-empty">Left from <b>${esc(shortPage(v.exit))}</b>. How long they stayed on
            that last page cannot be known — nothing followed it.</p></div>`;
        box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }));
  }

  /* Ask — plain language in, one of the Worker's fixed skills out.
     The model never writes anything: a request for a code comes back as a
     filled-in form, which this posts to /api/coupons like the Editor does, so
     a confused answer costs a glance rather than a live discount. */
  const secs = (n) => {
    n = Math.max(0, Math.round(Number(n) || 0));
    if (!n) return '—';
    if (n < 60) return n + 's';
    if (n < 3600) return Math.floor(n / 60) + 'm ' + (n % 60) + 's';
    return Math.floor(n / 3600) + 'h ' + Math.round((n % 3600) / 60) + 'm';
  };

  const ASK_EGS = [
    'Which page did people spend the most time on this week?',
    'How long did visits last in the last 30 days?',
    'Who stayed longest this week and what did they do?',
    'Where did the visits come from?',
    'Make me a code for Mutra only, 70% off, for a week',
    'Show me the discount codes',
  ];

  function paintAsk() {
    paint(`<div class="db-panel">
      <h2>Ask</h2>
      <p class="db-empty" style="padding-top:0">One line, in your own words. It reads the same
        numbers the other pages do, and it can draft a discount code for you to check. It cannot
        change anything by itself — a code is only made when you press Create.</p>

      <div class="cp-new" style="grid-template-columns:1fr auto">
        <label class="ar-f"><span>Your question</span>
          <input id="ask-q" maxlength="600" placeholder="Which page did people spend the most time on this week?"></label>
        <div class="ar-f"><span>&nbsp;</span><button class="rv-btn rv-ok" id="ask-go">Ask</button></div>
      </div>
      <p class="cp-said" id="ask-eg">${ASK_EGS.map((e) =>
        `<button class="rv-btn ask-eg" style="margin:0 6px 6px 0">${esc(e)}</button>`).join('')}</p>
      <div id="ask-out"></div></div>`);

    const out = document.getElementById('ask-out');
    const q = document.getElementById('ask-q');

    const cell = (v, kind) => (kind === 'secs' ? secs(v)
      : kind === 'date' ? when(v)
      : kind === 'num' ? String(v == null ? '' : v)
      : esc(v));

    function showAnswer(r) {
      const cols = (r.columns || []).map((label, i) => ({
        label, num: (r.kinds || [])[i] === 'num' || (r.kinds || [])[i] === 'secs',
        get: (row) => cell(row[i], (r.kinds || [])[i]),
      }));
      out.innerHTML = `<div class="db-panel" style="margin-top:14px">
        ${r.say ? `<p><b>${esc(r.say)}</b></p>` : ''}
        ${r.title ? `<h2 style="margin-top:0">${esc(r.title)}</h2>` : ''}
        ${(r.rows || []).length ? table(r.rows, cols) : '<p class="db-empty">Nothing in that window.</p>'}
        ${r.note ? `<p class="db-empty" style="padding-top:8px">${esc(r.note)}</p>` : ''}</div>`;
    }

    function showProposal(r) {
      const b = r.body || {};
      const opt = (v, label, sel) => `<option value="${v}"${sel === v ? ' selected' : ''}>${label}</option>`;
      out.innerHTML = `<div class="db-panel" style="margin-top:14px">
        <p><b>${esc(r.say || 'Check it and press Create.')}</b></p>
        <div class="cp-new">
          <label class="ar-f"><span>Discount</span>
            <div class="cp-row2">
              <input id="ak-val" type="number" min="1" value="${b.value || ''}">
              <select id="ak-kind">${opt('percent', '% off', b.kind)}${opt('amount', '₪ off', b.kind)}</select>
            </div></label>
          <label class="ar-f"><span>Which property</span>
            <select id="ak-scope">
              ${b.scope ? '' : '<option value="">— pick one —</option>'}
              ${opt('mutra', 'Mutra — music licensing', b.scope)}
              ${opt('all', 'All properties', b.scope)}
              ${opt('streamdaw', 'StreamDAW', b.scope)}
              ${opt('audioctor', 'Audioctor', b.scope)}
              ${opt('snowstash', 'Snowstash', b.scope)}
              ${opt('snowstar', 'Snowstar', b.scope)}
            </select></label>
          <label class="ar-f"><span>Expires${b.lasts_days ? ` (in ${b.lasts_days} days)` : ''}</span>
            <input id="ak-exp" type="date" value="${b.expires_at
              ? new Date(b.expires_at * 1000).toISOString().slice(0, 10) : ''}"></label>
          <label class="ar-f"><span>Max uses (0 = unlimited)</span>
            <input id="ak-max" type="number" min="0" value="${b.max_uses || 0}"></label>
          <label class="ar-f"><span>Code (blank = generate)</span>
            <input id="ak-code" maxlength="40" value="${esc(b.code || '')}"></label>
          <label class="ar-f"><span>Note to self</span>
            <input id="ak-note" maxlength="200" value="${esc(b.note || '')}"></label>
          <div class="ar-f"><span>&nbsp;</span><button class="rv-btn rv-ok" id="ak-make">Create code</button></div>
        </div>
        <p class="cp-said" id="ak-said">${r.missing && r.missing.length
          ? 'Fill in ' + esc(r.missing.join(', and ')) + ' before you create it.' : ''}</p></div>`;

      document.getElementById('ak-make').addEventListener('click', async () => {
        const said = document.getElementById('ak-said');
        const scope = document.getElementById('ak-scope').value;
        const value = Number(document.getElementById('ak-val').value);
        if (!scope) { said.textContent = 'Pick which property it is for.'; return; }
        if (!(value > 0)) { said.textContent = 'Put in how big the discount is.'; return; }
        const exp = document.getElementById('ak-exp').value;
        said.textContent = 'Creating…';
        const res = await post('/coupons', {
          scope, value, kind: document.getElementById('ak-kind').value,
          max_uses: Number(document.getElementById('ak-max').value) || 0,
          code: document.getElementById('ak-code').value.trim(),
          note: document.getElementById('ak-note').value.trim(),
          expires_at: exp ? Math.floor(new Date(exp + 'T23:59:59').getTime() / 1000) : null,
        });
        said.textContent = res && res.ok
          ? `Made: ${res.code}. It is live now, and it is in Editor › Discount codes.`
          : `Not made: ${(res && res.error) || 'something went wrong'}.`;
      });
    }

    async function ask(text) {
      if (!text) return;
      out.innerHTML = '<p class="db-empty">Thinking…</p>';
      const r = await post('/assistant', { ask: text });
      if (!r || !r.ok) {
        out.innerHTML = `<p class="db-empty">${esc(
          !r ? 'No answer came back.'
          : r.reason === 'no_ai_binding' ? 'The model is not switched on for this Worker.'
          : r.reason === 'ai_failed' ? 'The model did not answer in time. Try once more.'
          : r.reason === 'unparseable' ? 'The model answered with something I could not read. Try saying it differently.'
          : r.reason === 'forbidden' ? 'Owners only.'
          : 'That did not work: ' + (r.detail || r.reason || ''))}</p>`;
        return;
      }
      if (r.kind === 'propose') return showProposal(r);
      if (r.kind === 'ask') { out.innerHTML = `<p class="db-empty">${esc(r.say)}</p>`; return; }
      showAnswer(r);
    }

    document.getElementById('ask-go').addEventListener('click', () => ask(q.value.trim()));
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') ask(q.value.trim()); });
    document.getElementById('ask-eg').addEventListener('click', (e) => {
      const b = e.target.closest('.ask-eg');
      if (!b) return;
      q.value = b.textContent;
      ask(q.value);
    });
  }

  /* A code's share link (2026-11-15, Ori: "how do I send it, and how does he claim it"): the app's own page with
     ?c=, which checks the code and carries it to checkout. A free one (100%) grants there with no card. */
  const CODE_PAGES = { audioctor: 'apps/audioctor.html', streamdaw: 'apps/streamdaw.html' };
  const codeLink = (scope, code) => (CODE_PAGES[scope] ? `https://snowstar.company/${CODE_PAGES[scope]}?c=${encodeURIComponent(code)}#pricing` : '');
  const copyLinkBtn = (url) => (url ? `<button class="rv-btn cp-copy" data-url="${esc(url)}" title="${esc(url)}">Copy link</button>` : '—');
  function wireCopy() {
    app.querySelectorAll('.cp-copy').forEach((b) => b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.url); b.textContent = 'Copied'; }
      catch (e) { window.prompt('Copy this link', b.dataset.url); }
      setTimeout(() => { b.textContent = 'Copy link'; }, 2000);
    }));
  }

  async function paintCoupons() {
    const d = await get('/coupons');
    const cs = d.coupons || [];
    const ils = (n) => money(n, 0);

    paint(`<div class="db-panel">
      <h2>Discount codes <span class="pill">${cs.filter((c) => c.active).length} live</span></h2>
      <p class="db-empty" style="padding-top:0">A code cuts the price at checkout. It is applied on the
        server after the price is worked out, so what somebody is charged is exactly the discount you
        set — and a code cannot be faked from the browser.</p>

      <div class="cp-new">
        <label class="ar-f"><span>Discount</span>
          <div class="cp-row2">
            <input id="cp-val" type="number" min="1" value="20">
            <select id="cp-kind"><option value="percent">% off</option><option value="amount">₪ off</option></select>
          </div></label>
        <label class="ar-f"><span>Code (blank = generate)</span>
          <input id="cp-code" placeholder="e.g. SUMMER25" maxlength="40"></label>
        <label class="ar-f"><span>Prefix for generated</span><input id="cp-prefix" placeholder="MUTRA" maxlength="12"></label>
        <label class="ar-f"><span>Max uses (0 = unlimited)</span><input id="cp-max" type="number" min="0" value="0"></label>
        <label class="ar-f"><span>Minimum spend ₪</span><input id="cp-min" type="number" min="0" value="0"></label>
        <label class="ar-f"><span>Which property</span>
          <select id="cp-scope">
            <option value="mutra">Mutra — music licensing</option>
            <option value="all">All properties</option>
            <option value="streamdaw">StreamDAW</option>
            <option value="audioctor">Audioctor</option>
            <option value="snowstash">Snowstash</option>
            <option value="snowstar">Snowstar</option>
          </select></label>
        <label class="ar-f"><span>Uses per person (0 = no limit)</span>
          <input id="cp-peruser" type="number" min="0" value="0"></label>
        <label class="ar-f"><span>Classes it applies to</span>
          <input id="cp-cls" placeholder="blank = all, e.g. CD" maxlength="4"></label>
        <label class="ar-f"><span>Expires</span><input id="cp-exp" type="date"></label>
        <label class="ar-f"><span>Note to self</span><input id="cp-note" maxlength="200" placeholder="Black Friday"></label>
        <label class="ar-f"><span>Only for this email (blank = anyone)</span>
          <input id="cp-for" type="email" maxlength="120" placeholder="their sign-in email"></label>
        <div class="ar-f"><span>&nbsp;</span><button class="rv-btn rv-ok" id="cp-make">Create code</button></div>
      </div>
      <p class="cp-said"></p>

      ${cs.length ? table(cs, [
        { label: 'Code', get: (c) => `<code class="cp-code">${esc(c.code)}</code>` },
        { label: 'Worth', get: (c) => c.kind === 'percent' ? c.value + '%' : ils(c.value) },
        /* Two different senses of "applies to" were collapsed into one column:
           WHICH PROPERTY a code belongs to, and which price classes within it.
           They are separate questions and a StreamDAW code has no classes. */
        { label: 'Property', get: (c) => `<span class="pill${
            c.scope === 'all' ? ' good' : ''}">${esc(c.scope || 'mutra')}</span>` },
        { label: 'Classes', get: (c) => esc(c.classes || 'all') },
        { label: 'Per person', num: true, get: (c) => (c.first_purchase_only
            ? 'first buy' : c.per_user_limit ? c.per_user_limit : '∞') },
        { label: 'Min', get: (c) => (c.min_amount ? ils(c.min_amount) : '—') },
        { label: 'Used', num: true, get: (c) => c.max_uses ? `${c.used}/${c.max_uses}` : String(c.used) },
        { label: 'Expires', get: (c) => when(c.expires_at) },
        { label: 'Note', get: (c) => esc(c.note || '') },
        { label: 'For', get: (c) => (c.for_email ? `<span class="pill">${esc(c.for_email)}</span>` : 'anyone') },
        { label: 'Link', get: (c) => copyLinkBtn(codeLink(c.scope, c.code)) },
        { label: '', get: (c) => `<button class="rv-btn cp-tog" data-id="${c.id}">${
            c.active ? 'On' : 'Off'}</button> <button class="rv-btn cp-del" data-id="${c.id}">×</button>` },
      ], { rowAttr: (c) => c.active ? '' : ' style="opacity:.45"' })
      : '<p class="db-empty">No codes yet.</p>'}</div>`);

    const said = document.querySelector('.cp-said');
    document.getElementById('cp-make').addEventListener('click', async () => {
      const exp = document.getElementById('cp-exp').value;
      const r = await post('/coupons', {
        kind: document.getElementById('cp-kind').value,
        value: Number(document.getElementById('cp-val').value),
        code: document.getElementById('cp-code').value,
        prefix: document.getElementById('cp-prefix').value,
        max_uses: Number(document.getElementById('cp-max').value),
        min_amount: Number(document.getElementById('cp-min').value),
        classes: document.getElementById('cp-cls').value,
        scope: document.getElementById('cp-scope').value,
        per_user_limit: Number(document.getElementById('cp-peruser').value) || 0,
        note: document.getElementById('cp-note').value,
        for_email: document.getElementById('cp-for').value.trim(),
        expires_at: exp ? Math.floor(new Date(exp + 'T23:59:59').getTime() / 1000) : null,
      });
      if (r && r.ok) {
        const url = codeLink(document.getElementById('cp-scope').value, r.code);
        await load();
        const s2 = document.querySelector('.cp-said');
        if (s2) { s2.innerHTML = `Created <code>${esc(r.code)}</code>${url ? ` · send this link: <a href="${esc(url)}" target="_blank" rel="noopener">${esc(url)}</a> ${copyLinkBtn(url)}` : ''}`; wireCopy(); }
      }
      else said.textContent = r && r.error === 'bad_email' ? 'That email doesn\u2019t look right.'
        : r && r.error === 'code_taken' ? 'That code already exists.'
        : (r && r.error) || 'Could not create that code.';
    });
    wireCopy();
    app.querySelectorAll('.cp-tog').forEach((b) => b.addEventListener('click', async () => {
      await post('/coupons', { toggle: Number(b.dataset.id) }); load();
    }));
    app.querySelectorAll('.cp-del').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Delete this code? Anyone holding it will get "no such code".')) return;
      await post('/coupons', { remove: Number(b.dataset.id) }); load();
    }));
  }

  /* ── packs ────────────────────────────────────────────────────────────────
     Named groups of tracks, with two switches: one per pack, and one for the
     whole dropdown. A new pack starts hidden, because an empty pack is not
     something a visitor should meet and creating-then-filling is otherwise a
     race the visitor can lose. */
  let openPacks = new Set();

  const COLL = {
    pack: { title: 'Packs', one: 'pack',
      blurb: 'Named groups of tracks — the “Packs” dropdown on the catalogue.',
      newPh: 'New pack name — e.g. Advertising Essentials' },
    character: { title: 'Characters', one: 'character',
      blurb: 'A character stands for a sound. A suited agent with a pistol says spy thriller before '
           + 'a single tag is read; a fairy-tale creature says children’s film. Each one groups the '
           + 'tracks that fit it, and gets its own package artwork.',
      newPh: 'New character — e.g. The Secret Agent' },
  };

  async function paintCollections(kind) {
    const W = COLL[kind];
    const d = await get('/collections?kind=' + kind);
    const packs = d.collections || [];
    paint(`<div class="db-panel">
      <h2>${W.title} <span class="pill">${packs.length}</span></h2>
      <p class="db-empty" style="padding-top:0">${W.blurb} Each one has its own show/hide, and the
        switch below hides the whole dropdown while you are still building them.</p>

      <label class="pk-shelf"><input type="checkbox" id="pk-shelf" ${d.shelfHidden ? 'checked' : ''}>
        <span>Hide the entire ${W.title} dropdown from visitors</span></label>

      <div class="ar-row" style="grid-template-columns:1fr auto;margin:14px 0 18px">
        <input id="pk-new" placeholder="${W.newPh}" maxlength="120">
        <button class="rv-btn rv-ok" id="pk-add">Create ${W.one}</button>
      </div>
      <p class="cp-said" id="pk-said"></p>

      ${packs.length ? packs.map((c) => `
        <div class="pk-card${openPacks.has(c.id) ? ' open' : ''}" data-id="${c.id}">
          <div class="pk-head" role="button" tabindex="0">
            <span class="rv-caret">▸</span>
            <b>${esc(c.name)}</b>
            <span class="meta">${c.count} track${c.count === 1 ? '' : 's'}</span>
            <span class="pill ${c.hidden ? 'pk-off' : 'pk-on'}">${c.hidden ? 'hidden' : 'live'}</span>
          </div>
          <div class="pk-body">
            <div class="ar-grid">
              <label class="ar-f"><span>Name</span><input class="pk-name" value="${esc(c.name)}" maxlength="120"></label>
              ${kind === 'pack' ? `<label class="ar-f"><span>Blurb</span>
                <input class="pk-blurb" value="${esc(c.blurb)}" maxlength="400"
                  placeholder="One line, shown on the pack"></label>` : ''}
            </div>
            <label class="pk-vis"><input type="checkbox" class="pk-hide" ${c.hidden ? 'checked' : ''}>
              <span>Hidden from visitors</span></label>
            ${kind === 'character' ? `
            <label class="ar-f"><span>How they look — used to draw the package</span>
              <textarea class="pk-look" rows="2" maxlength="400"
                placeholder="A suited secret agent in a doorway, pistol low, neon behind him">${esc(c.blurb)}</textarea></label>
            <div class="pk-art">
              ${c.art ? `<img src="${esc(c.art)}" alt="">` : ''}
              <label class="rv-btn pk-artbtn">${c.art ? 'Replace artwork' : 'Upload artwork'}
                <input type="file" class="pk-artfile" accept="image/jpeg,image/png,image/webp,image/avif" hidden></label>
              <span class="db-empty" style="padding:0;font-size:.78rem">A tall portrait works best —
                the package crops to a case shape and the lower third is covered by the title.</span>
            </div>` : ''}
            <label class="ar-f"><span>Tracks in this ${W.one}</span>
              <textarea class="pk-slugs" rows="3" placeholder="One slug per line, or comma separated">${
                esc((c.tracks || []).join(', '))}</textarea></label>
            <p class="db-empty" style="padding:4px 0 8px;font-size:.78rem">Paste slugs, or tick tracks
              in the catalogue’s Edit mode and use bulk edit. Removing a slug here takes it out of the pack;
              the track itself is untouched.</p>
            <div class="rv-acts">
              <button class="rv-btn rv-ok pk-save">Save</button>
              <button class="rv-btn rv-no pk-del">Delete pack</button>
              <span class="pk-msg"></span>
            </div>
          </div>
        </div>`).join('')
      : '<p class="db-empty">No packs yet.</p>'}</div>`);

    document.getElementById('pk-shelf').addEventListener('change', async (e) => {
      await post('/collections', { kind, shelf_hidden: e.target.checked });
      document.getElementById('pk-said').textContent = e.target.checked
        ? 'The Packs dropdown is hidden from visitors.' : 'The Packs dropdown is visible.';
    });

    document.getElementById('pk-add').addEventListener('click', async () => {
      const name = document.getElementById('pk-new').value.trim();
      if (name.length < 2) return;
      const r = await post('/collections', { kind, name });
      const said = document.getElementById('pk-said');
      if (r && r.ok) { said.textContent = `Created “${r.name}” — hidden until you show it.`; load(); }
      else said.textContent = r && r.error === 'name_taken' ? 'There is already a pack with that name.'
        : (r && r.error) || 'Could not create that pack.';
    });

    app.querySelectorAll('.pk-head').forEach((h) => {
      const card = h.closest('.pk-card'), id = Number(card.dataset.id);
      const toggle = () => {
        const open = card.classList.toggle('open');
        if (open) openPacks.add(id); else openPacks.delete(id);
      };
      h.addEventListener('click', toggle);
      h.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
      });
    });

    /* Art uploads on choosing, like the artist photo — a file input that only
       takes effect on Save is the one everyone forgets to press. */
    app.querySelectorAll('.pk-artfile').forEach((inp) => inp.addEventListener('change', async () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const card = inp.closest('.pk-card');
      const msg = card.querySelector('.pk-msg');
      msg.textContent = 'Uploading artwork…';
      const r = await fetch('/api/collections/art?id=' + card.dataset.id, {
        method: 'PUT', credentials: 'same-origin',
        headers: { 'content-type': f.type }, body: f,
      }).then((x) => x.json()).catch(() => null);
      msg.textContent = r && r.ok ? 'Artwork saved.' : 'Artwork failed.';
      if (r && r.ok) load();
    }));

    app.querySelectorAll('.pk-save').forEach((b) => b.addEventListener('click', async () => {
      const card = b.closest('.pk-card'), id = Number(card.dataset.id);
      const msg = card.querySelector('.pk-msg');
      msg.textContent = 'Saving…';
      const look = card.querySelector('.pk-look');
      const r1 = await post('/collections', { id, kind,
        name: card.querySelector('.pk-name').value,
        blurb: look ? look.value : card.querySelector('.pk-blurb').value,
        hidden: card.querySelector('.pk-hide').checked });
      /* Membership is replaced, not merged: the box shows what is in the pack,
         so what it says after an edit has to be what the pack contains. */
      const want = card.querySelector('.pk-slugs').value
        .split(/[\n,]+/).map((x) => x.trim()).filter(Boolean);
      const had = (packs.find((c) => c.id === id) || {}).tracks || [];
      const add = want.filter((x) => !had.includes(x));
      const gone = had.filter((x) => !want.includes(x));
      if (gone.length) await post('/collections/tracks', { id, slugs: gone, remove: true });
      if (add.length) await post('/collections/tracks', { id, slugs: add });
      msg.textContent = r1 && r1.ok ? `Saved · +${add.length} −${gone.length}` : 'Could not save.';
      if (r1 && r1.ok) load();
    }));

    app.querySelectorAll('.pk-del').forEach((b) => b.addEventListener('click', async () => {
      const card = b.closest('.pk-card');
      const name = card.querySelector('b').textContent;
      if (!confirm(`Delete the ${W.one} “${name}”?\n\nThe tracks stay in the catalogue — only the grouping goes.`)) return;
      const r = await post('/collections', { remove: Number(card.dataset.id) });
      if (r && r.ok) load();
    }));
  }

  addEventListener('hashchange', () => {
    const before = href();
    readHash();
    if (href() !== before) load();
  });

  /* Every page in the nav must have a painter, and every painter must be
     reachable from the nav. A route table and a menu that drift apart give you
     a button that does nothing, which is the failure this catches at load
     rather than when somebody clicks it. */
  (function checkNav() {
    const wanted = [];
    for (const g of NAV) for (const p of g.pages) {
      if (p.tabs) p.tabs.forEach((t) => wanted.push(`${g.key}/${p.key}/${t}`));
      else wanted.push(`${g.key}/${p.key}`);
    }
    const missing = wanted.filter((w) =>
      !ROUTES[w] && !ROUTES[w.split('/').slice(0, 2).join('/')]);
    const orphan = Object.keys(ROUTES).filter((r) =>
      !wanted.includes(r) && !wanted.some((w) => w.startsWith(r + '/')));
    if (missing.length) console.warn('dashboard: nav entries with no painter →', missing);
    if (orphan.length) console.warn('dashboard: painters not in the nav →', orphan);
  })();

  (function boot(n) {
    if (window.SnowstarAccount && SnowstarAccount.ready) return load();
    if (n > 40) return load();
    setTimeout(() => boot(n + 1), 100);
  })(0);
})();
