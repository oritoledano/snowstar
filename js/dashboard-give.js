/* Audioctor > App > Give: a free plan or a discount for somebody, in one place (2026-12-31).
 *
 * Ori: "giving someone a discount or a free plan has to be simple; the dashboard has code, and give, and keys, and I am
 * lost". It took the place of three things: Give a plan, Gift link and New code. Two words to choose from, one thing to
 * fill in, and a message ready to send. Whatever is made here works the same on an iPhone, a Mac and a PC: it lands on
 * the person's Snowstar account, and Audioctor's Sign in finds it.
 *
 *   Free, by email   POST /audioctor/gift       {email, months}            (audioctor-usage.js)
 *   Free, by link    POST /audioctor/gift/code  {months, uses, note}       (audioctor-gift.js)
 *   Discount, a link POST /audioctor/coupon     {kind, value, max_uses, note} (audioctor.js), on the first year
 *   the links open apps/audioctor-gift.html: ?g= free, ?c= a discount
 *
 * Every live line in Given can be sent again (2027-01-01, Ori: "there is no way to see the link she gets, so that I can send
 * it again"): Message opens the same message, for a plan given by email too; Copy link is there where there is a link.
 *
 * html(data, view) draws; wire(root, data, view, act) gives the buttons their work.
 */
(function () {
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const PAGE = 'https://snowstar.company/apps/audioctor-gift.html';
  const STORE = 'https://apps.apple.com/app/audioctor/id6833722693', SITE = 'https://snowstar.company/apps/audioctor.html';
  const day = (t, l) => new Date(t * 1000).toLocaleDateString(l || 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const LONG = [[1, '1 month', 'חודש'], [3, '3 months', '3 חודשים'], [6, '6 months', 'חצי שנה'], [12, '1 year', 'שנה']];      // a key takes 400 days at most
  const long = (m, he) => { const l = LONG.find((x) => x[0] === m); return l ? l[he ? 2 : 1] : m + (he ? ' חודשים' : ' months'); };
  const usd = (c) => '$' + (c % 100 ? (c / 100).toFixed(2) : c / 100);
  const worth = (c) => c.kind === 'percent' ? (c.value >= 100 ? 'Free first year' : c.value + '% off') : c.kind === 'usd' ? usd(c.value) + ' off' : '₪' + Math.round(c.value / 100) + ' off';
  const offUrl = (c) => `${PAGE}?c=${encodeURIComponent(c.code)}`, short = (u) => String(u || '').replace(/^https:\/\//, '');
  const nameOf = (note) => { const m = /\(([^)]*)\)\s*$/.exec(note || ''); return m ? m[1] : ''; };

  const fresh = () => ({ kind: 'free', by: 'email', months: 12, off: 50, who: 'one', made: null });

  const CSS = `<style>
    .gv{max-width:640px}
    .gv-two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 22px}
    .gv-two button{font:600 1.05rem/1 var(--font-display,inherit);padding:18px;border-radius:14px;border:1px solid var(--line);background:none;color:var(--muted);cursor:pointer}
    .gv-two button.on{color:var(--on-accent,#1b1020);background:var(--grad);border-color:transparent}
    .gv-q{margin:0 0 8px;font-size:.92rem;color:var(--text);font-weight:600}
    .gv-in{width:100%;box-sizing:border-box;font:inherit;font-size:1rem;color:var(--text);background:var(--panel-2,rgba(128,128,128,.07));border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin:0 0 6px;outline:none}
    .gv-in:focus{border-color:var(--amber,#8fd8ff)}
    .gv-alt{background:none;border:0;padding:4px 0;margin:0 0 16px;color:var(--muted);font:inherit;font-size:.86rem;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
    .gv-chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 20px;align-items:center}
    .gv-chips button{font:inherit;font-size:.9rem;padding:10px 16px;border-radius:99px;border:1px solid var(--line);background:none;color:var(--text);cursor:pointer}
    .gv-chips button.on{border-color:var(--text);background:var(--text);color:var(--bg,#111)}
    .gv-chips input{width:92px;margin:0;padding:9px 12px;font-size:.9rem}
    .gv-go{width:100%;font:700 1rem/1 var(--font-display,inherit);padding:17px;border:0;border-radius:14px;background:#c8f23a;color:#0a0f00;cursor:pointer}
    .gv-go:disabled{opacity:.5;cursor:default}
    .gv-bad{color:#f87171;font-size:.9rem;margin:10px 0 0;min-height:1.2em}
    .gv :is(button,input):focus-visible{outline:2px solid var(--amber,#8fd8ff);outline-offset:2px}
    .gv-msg{white-space:pre-wrap;overflow-wrap:anywhere;margin:0 0 14px;padding:16px 18px;border-radius:14px;background:var(--panel-2,rgba(128,128,128,.09));font:inherit;font-size:.95rem;line-height:1.55;color:var(--text)}
    .gv-also{display:flex;gap:8px;margin:8px 0 0}
    .gv-also>*{flex:1;text-align:center;font:600 .92rem/1 var(--font-display,inherit);padding:14px 10px;border-radius:12px;border:1px solid var(--line);background:none;color:var(--text);text-decoration:none;cursor:pointer}
    .gv-acts{white-space:nowrap;text-align:right}
    .gv-url{display:block;margin-top:3px;font-size:.8rem;opacity:.6;overflow-wrap:anywhere}
    @media (max-width:640px){
      .gv-two button{padding:16px 8px}
      .gv-list thead{display:none}
      .gv-list,.gv-list tbody{display:block}
      .gv-list tr{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:14px 0;border-bottom:1px solid var(--line)}
      .gv-list td{display:block;border:0;padding:0}
      .gv-list td:empty{display:none}
      .gv-list td:first-child,.gv-list .gv-acts{flex:0 0 100%}
      .gv-list .gv-acts{text-align:left;margin-top:4px}
    }
  </style>`;

  /* the message to send, in both languages */
  function words(m, he) {
    if (m.type === 'email') return he
      ? `קיבלת את Audioctor חינם עד ${day(m.until, 'he-IL')}.\n\nאייפון:\n${STORE}\nמחשב:\n${SITE}\n\nפותחים, לוחצים Sign in ונכנסים עם:\n${m.email}\n\nכבר מחוברים? Sign out, ואז שוב Sign in.`
      : `You have Audioctor, free until ${day(m.until)}.\n\niPhone:\n${STORE}\nComputer:\n${SITE}\n\nOpen it, press Sign in and use:\n${m.email}\n\nSigned in already? Sign out, then Sign in again.`;
    if (m.type === 'link') return he
      ? `מתנה: ${long(m.months, true)} של Audioctor, חינם.\nפותחים, נרשמים ולוחצים Take it:\n${m.url}`
      : `A gift: ${long(m.months)} of Audioctor, free.\nOpen it, sign up and press Take it:\n${m.url}`;
    const off = m.kind === 'percent' ? m.value + '%' : usd(m.value * 100), price = m.now != null ? [usd(m.now), usd(m.was)] : null;
    return he
      ? `השנה הראשונה של Audioctor ב־${off} הנחה${price ? `:\n${price[0]} במקום ${price[1]}` : '.'}\n${m.url}`
      : `${off} off your first year of Audioctor${price ? `: ${price[0]} instead of ${price[1]}` : ''}.\n${m.url}`;
  }

  const chips = (name, list, at) => list.map(([v, t]) => `<button type="button" data-${name}="${v}" class="${String(v) === String(at) ? 'on' : ''}" aria-pressed="${String(v) === String(at)}">${t}</button>`).join('');

  function form(v) {
    if (v.made) {
      const he = v.lang !== 'en';
      return `<p class="gv-q">Ready. Send this:</p>
        <div class="gv-chips">${chips('lang', [['he', 'עברית'], ['en', 'English']], he ? 'he' : 'en')}</div>
        <pre class="gv-msg" dir="${he ? 'rtl' : 'ltr'}">${esc(words(v.made, he))}</pre>
        <button class="gv-go" type="button" data-copy>Copy the message</button>
        ${v.made.url ? `<div class="gv-also"><button type="button" data-copy-link="${esc(v.made.url)}">Copy only the link</button><a href="https://wa.me/?text=${encodeURIComponent(words(v.made, he))}" target="_blank" rel="noopener">WhatsApp</a></div>` : ''}
        <button class="gv-alt" type="button" data-again style="margin:14px 0 0">Give another</button>`;
    }
    const two = `<div class="gv-two">${[['free', 'Free'], ['off', 'Discount']].map(([k, t]) => `<button type="button" data-kind="${k}" class="${v.kind === k ? 'on' : ''}" aria-pressed="${v.kind === k}">${t}</button>`).join('')}</div>`;
    if (v.kind === 'free') return `${two}
      ${v.by === 'email'
        ? `<p class="gv-q">Their email</p><input class="gv-in" id="gv-email" type="email" maxlength="120" placeholder="name@example.com" value="${esc(v.email || '')}" aria-label="Their email">
           <button class="gv-alt" type="button" data-by="link">I don’t have their email</button>`
        : `<p class="gv-q">Who is it for?</p><input class="gv-in" id="gv-name" type="text" maxlength="60" placeholder="A name, only you see it" value="${esc(v.name || '')}" aria-label="Who is it for">
           <button class="gv-alt" type="button" data-by="email">I have their email</button>
           <p class="gv-q">How many people?</p><div class="gv-chips">${chips('uses', [[1, 'One'], [5, '5'], [10, '10'], [50, '50']], v.uses || 1)}</div>`}
      <p class="gv-q">For how long?</p><div class="gv-chips">${chips('months', LONG.map((l) => [l[0], l[1]]), v.months)}</div>
      <button class="gv-go" type="button" data-go>${v.by === 'email' ? 'Give it' : 'Make the link'}</button><p class="gv-bad" role="status"></p>`;
    return `${two}
      <p class="gv-q">How much off the first year?</p><div class="gv-chips">${chips('off', [[20, '20%'], [30, '30%'], [50, '50%'], [70, '70%']], v.off)}
        <input class="gv-in" id="gv-off" type="number" min="1" max="99" placeholder="Other %" aria-label="Another percent" value="${[20, 30, 50, 70].includes(v.off) ? '' : v.off}"></div>
      <p class="gv-q">For whom?</p><div class="gv-chips">${chips('who', [['one', 'One person'], ['all', 'Anyone with the link']], v.who)}</div>
      <input class="gv-in" id="gv-name" type="text" maxlength="60" placeholder="A name, only you see it" value="${esc(v.name || '')}" aria-label="A name" style="margin-bottom:20px">
      <button class="gv-go" type="button" data-go>Make the link</button><p class="gv-bad" role="status"></p>`;
  }

  /* everything given, one line each, newest first */
  function lines(d) {
    const now = Date.now() / 1000, out = [], KIND = { mac: 'Mac', windows: 'PC', ios: 'iPhone', android: 'Android' };
    const pill = (t, good) => `<span class="pill${good ? ' good' : ''}">${t}</span>`;
    const byCode = new Map((d.codes || []).map((c) => [String(c.id), c]));
    (d.gifts || []).forEach((g) => {
      const c = byCode.get((/^giftcode-(\d+)-/.exec(g.ext_ref || '') || [])[1]), on = g.status === 'active' && !(g.expires_at && g.expires_at < now);
      const dev = g.platforms ? [...new Set(String(g.platforms).split(',').map((p) => KIND[p] || 'device'))].join(', ') : '';
      out.push({ at: g.created_at, who: `<b>${esc(g.email)}</b>${c && c.note ? ` <small style="opacity:.6">${esc(c.note)}</small>` : ''}`, what: 'Free',
        state: on ? pill(dev ? 'using it' : 'given', true) + (dev ? ` <small style="opacity:.6">${esc(dev)}</small>` : '') : pill(g.status === 'active' ? 'over' : 'stopped'),
        until: g.expires_at ? day(g.expires_at) : '', act: on ? `<button class="rv-btn" data-again-gift="${g.id}" type="button">Message</button> <button class="rv-btn" data-stop="gift" data-id="${g.id}" type="button">Stop</button>` : '' });
    });
    (d.codes || []).filter((c) => c.state === 'open').forEach((c) => out.push({ at: c.created_at, who: `<b>${esc(c.note || 'A link')}</b><span class="gv-url">${esc(short(c.url))}</span>`, what: 'Free, ' + long(c.months),
      state: pill(c.used ? `${c.used} of ${c.uses} took it` : 'not taken yet'), until: c.expires_at ? day(c.expires_at) : '',
      act: `<button class="rv-btn" data-copy-link="${esc(c.url)}" type="button">Copy link</button> <button class="rv-btn" data-again-code="${c.id}" type="button">Message</button> <button class="rv-btn" data-stop="link" data-id="${c.id}" type="button">Stop</button>` }));
    (d.coupons || []).forEach((c) => {
      const spent = c.max_uses && c.used >= c.max_uses, over = c.expires_at && c.expires_at < now, on = c.active && !spent && !over;
      out.push({ at: c.created_at, who: `<b>${esc(nameOf(c.note) || c.for_email || (c.max_uses === 1 ? 'One person' : 'Anyone'))}</b><span class="gv-url">${esc(on ? short(offUrl(c)) : c.code)}</span>`, what: worth(c),
        state: spent ? pill('used', true) : !c.active ? pill('stopped') : over ? pill('over') : pill(c.used ? `used ${c.used}${c.max_uses ? ' of ' + c.max_uses : ' times'}` : 'not used yet'),
        until: c.expires_at ? day(c.expires_at) : '',
        act: on ? `<button class="rv-btn" data-copy-link="${esc(offUrl(c))}" type="button">Copy link</button> <button class="rv-btn" data-again-off="${c.id}" type="button">Message</button> <button class="rv-btn" data-stop="off" data-id="${c.id}" type="button">Stop</button>` : '' });
    });
    return out.sort((a, b) => (b.at || 0) - (a.at || 0));
  }

  function html(d, v) {
    const rows = lines(d);
    return `<div>${CSS}<div class="db-panel"><div class="gv">${form(v)}</div></div>
      <div class="db-panel" style="margin-top:14px"><h2>Given <span class="pill">${rows.length}</span></h2>
      ${rows.length ? `<table class="gv-list"><thead><tr><th>Who</th><th>What</th><th>State</th><th>Until</th><th></th></tr></thead><tbody>${rows.map((r) =>
        `<tr><td>${r.who}</td><td>${r.what}</td><td>${r.state}</td><td>${r.until}</td><td class="gv-acts">${r.act}</td></tr>`).join('')}</tbody></table>`
        : '<p class="db-empty">Nothing given yet.</p>'}</div></div>`;
  }

  const SAY = { bad_email: 'That email doesn’t look right.', bad_uses: 'How many people: 1 to 1000.', code_taken: 'Press it again.', bad_value: 'From 1 to 99 percent.', forbidden: 'Sign in with the owner’s account.' };

  /** act: {post, again (read and draw), redraw (draw only)} */
  function wire(root, d, v, act) {
    const $ = (s) => root.querySelector(s), all = (s, f) => root.querySelectorAll(s).forEach((b) => b.addEventListener('click', () => f(b)));
    const keep = () => { const e = $('#gv-email'), n = $('#gv-name'), o = $('#gv-off'); if (e) v.email = e.value.trim(); if (n) v.name = n.value.trim(); if (o && o.value) v.off = Math.round(+o.value); };
    const set = (k, x) => { keep(); v[k] = x; act.redraw(); };
    all('[data-kind]', (b) => set('kind', b.dataset.kind));
    all('[data-by]', (b) => { set('by', b.dataset.by); const f = document.querySelector('#gv-email,#gv-name'); if (f) f.focus(); });
    all('[data-months]', (b) => set('months', +b.dataset.months));
    all('[data-uses]', (b) => set('uses', +b.dataset.uses));
    all('[data-who]', (b) => set('who', b.dataset.who));
    all('[data-off]', (b) => { const o = $('#gv-off'); if (o) o.value = ''; set('off', +b.dataset.off); });
    all('[data-lang]', (b) => set('lang', b.dataset.lang));
    all('[data-again]', () => { Object.assign(v, fresh(), { kind: v.kind, lang: v.lang, email: '', name: '', uses: 1 }); act.redraw(); });
    all('[data-copy]', async (b) => {
      const t = words(v.made, v.lang !== 'en');
      try { await navigator.clipboard.writeText(t); b.textContent = 'Copied'; } catch (e) { window.prompt('Copy this', t); }
      setTimeout(() => { b.textContent = 'Copy the message'; }, 2000);
    });
    all('[data-copy-link]', async (b) => {
      const was = b.textContent;
      try { await navigator.clipboard.writeText(b.dataset.copyLink); b.textContent = 'Copied'; } catch (e) { window.prompt('Copy this', b.dataset.copyLink); }
      setTimeout(() => { b.textContent = was; }, 2000);
    });
    const deal = async (c) => {
      const p = await act.post('/audioctor/coupon/check', { code: c.code }).catch(() => null);
      return { type: 'off', kind: c.kind === 'percent' ? 'percent' : 'usd', value: c.value, url: offUrl(c), now: p && p.ok ? p.usdCents : null, was: p && p.ok ? p.listCents : null };
    };
    const show = async (made) => { v.made = made; await act.again(); const p = document.querySelector('.gv'); if (p) p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    all('[data-again-gift]', (b) => { const g = d.gifts.find((x) => x.id === +b.dataset.againGift); show({ type: 'email', email: g.email, until: g.expires_at }); });
    all('[data-again-code]', (b) => { const c = d.codes.find((x) => x.id === +b.dataset.againCode); show({ type: 'link', months: c.months, url: c.url }); });
    all('[data-again-off]', async (b) => { const c = d.coupons.find((x) => x.id === +b.dataset.againOff); show(await deal(c.kind === 'usd' ? { ...c, value: c.value / 100 } : c)); });
    all('[data-stop]', async (b) => {
      const k = b.dataset.stop, id = +b.dataset.id;
      if (!confirm(k === 'gift' ? 'Stop this plan now? A device that has it already keeps it until its own end date.' : 'Stop this link? Whoever used it already keeps what they got.')) return;
      await act.post(k === 'gift' ? '/audioctor/gift/end' : k === 'link' ? '/audioctor/gift/code/end' : '/audioctor/coupon', k === 'off' ? { toggle: id } : { id }).catch(() => null);
      act.again();
    });
    const go = $('[data-go]'), bad = $('.gv-bad');
    const send = async () => {
      keep(); bad.textContent = ''; go.disabled = true;
      let r = null, made = null;
      if (v.kind === 'free' && v.by === 'email') {
        r = await act.post('/audioctor/gift', { email: v.email, months: v.months, note: '' }).catch(() => null);
        if (r && r.ok) made = { type: 'email', email: r.email, until: r.expires_at };
      } else if (v.kind === 'free') {
        r = await act.post('/audioctor/gift/code', { months: v.months, uses: v.uses || 1, note: v.name || '' }).catch(() => null);
        if (r && r.ok) made = { type: 'link', months: r.months, url: r.url };
      } else if (!(v.off >= 1 && v.off <= 99)) r = { error: 'bad_value' };
      else {
        r = await act.post('/audioctor/coupon', { kind: 'percent', value: v.off, max_uses: v.who === 'one' ? 1 : 0, note: 'Discount' + (v.name ? ` (${v.name.replace(/[()]/g, '')})` : '') }).catch(() => null);
        if (r && r.ok) made = await deal(r);
      }
      if (made) { show(made); return; }
      go.disabled = false; bad.textContent = r ? SAY[r.error] || r.error || 'That did not work.' : 'Could not reach Snowstar. Try again.';
    };
    if (go) go.addEventListener('click', send);
    root.querySelectorAll('.gv-in').forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter' && go) send(); }));
  }

  window.SnowstarGive = { html, wire, fresh };
})();
