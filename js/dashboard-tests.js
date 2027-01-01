/* Audioctor > App > Tests: how far a new copy gets, and changes tried against each other (2026-12-31).
 *
 * html(d, view) draws GET /api/audioctor/ab/admin; wire(root, d, view, act) gives the buttons their work. The numbers, the
 * intervals and the verdicts are the Worker's (audioctor-ab.js): nothing is decided here. A test that is not full yet
 * shows its rates and says not to read them: stopping on a good day is how a false winner is made.
 */
(function () {
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const APP = { ios: 'iPhone', mac: 'Mac (site)', 'mac-store': 'Mac App Store', win: 'Windows', android: 'Android' };
  const STEP = { first_open: 'Opened the app', tour_done: 'Closed the tour', first_file: 'Opened a first file', first_cure: 'A first cure was ready',
    first_slide: 'Moved the ball', first_tool: 'Opened a first tool', export_asked: 'Tapped Export', first_export: 'Exported a first file',
    wall_hit: 'Ran out of the free minute', paywall_seen: 'Saw the plans', buy_tapped: 'Tapped to buy', trial_started: 'Started the free week', plan_started: 'Bought with no free week',
    sign_in: 'Signed in', notify_allowed: 'Allowed notifications' };
  const CHAIN = ['first_open', 'first_file', 'first_cure', 'export_asked', 'first_export', 'paywall_seen', 'buy_tapped', 'trial_started'];
  const num = (n) => Number(n || 0).toLocaleString('en-US');
  const pc = (x, dp = 1) => (x == null ? '' : (x * 100).toFixed(dp) + '%');
  const pts = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x * 100).toFixed(1);
  // z for the two levels of care, by versions held against a (1 or 2); 80 real ones found in 100
  const Z = { '0.05': [1.959964, 2.241403], '0.2': [1.281552, 1.644854] };
  const needed = (p1, lift, alpha, versions) => {
    const p2 = p1 * (1 + lift), m = (p1 + p2) / 2, z = Z[alpha][versions - 2];
    return Math.ceil(((z * Math.sqrt(2 * m * (1 - m)) + 0.841621 * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) / (p2 - p1)) ** 2);
  };
  const span = (days) => days < 60 ? `about ${num(Math.ceil(days))} days` : days < 700 ? `about ${Math.round(days / 30)} months` : `about ${Math.round(days / 365)} years`;

  const CSS = `<style>
    .ab-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:14px 0 12px}
    .ab-row select,.ab-form input,.ab-form select,.ab-form textarea{background:var(--bg);border:1px solid var(--line);border-radius:9px;padding:8px 10px;color:var(--text);font:inherit;font-size:.86rem;box-sizing:border-box}
    .ab-steps td:first-child{white-space:nowrap}.ab-steps .bar{height:8px;border-radius:0 4px 4px 0;background:var(--coral);min-width:0}
    .ab-steps td.b{width:46%}
    .ab-say{font-size:1rem;margin:0 0 12px;color:var(--text)}.ab-say b{font-weight:700}
    .ab-why{color:var(--muted);font-size:.84rem;margin:-6px 0 12px}
    .ab-panel h2{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.ab-panel h2 code{font-size:.74rem;color:var(--muted);font-weight:400}
    .ab-int{position:relative;height:18px;min-width:180px;border-bottom:1px solid var(--line)}
    .ab-int i{position:absolute;top:8px;height:2px;background:var(--coral)}.ab-int b{position:absolute;top:4px;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:var(--coral);box-shadow:0 0 0 2px var(--panel)}
    .ab-early .ab-int{opacity:.45}.ab-scroll{overflow-x:auto}.ab-panel,.db-main{min-width:0}
    .ab-fill{height:6px;border-radius:3px;background:var(--line);margin:0 0 14px;overflow:hidden;max-width:420px}.ab-fill i{display:block;height:100%;background:var(--coral)}
    .ab-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px 16px}
    .ab-form label>span{display:block;font-size:.72rem;color:var(--muted);margin-bottom:5px}.ab-form label>*:not(span){width:100%}
    .ab-form .wide{grid-column:1/-1}.ab-need{grid-column:1/-1;font-size:1rem;margin:4px 0}
    .ab-note{color:var(--muted);font-size:.8rem;margin:10px 0 0}
  </style>`;

  function steps(d) {
    const by = Object.fromEntries(d.funnel.map((f) => [f.event, f])), all = by.first_open.n;
    if (!all) return `<p class="db-empty">No new copy has told us anything in these days. The counts begin with the first app version that has them.</p>`;
    // the place most people are lost, along the way to the free week
    let worst = null;
    for (let i = 1; i < CHAIN.length; i++) { const a = by[CHAIN[i - 1]].n, b = by[CHAIN[i]].n; if (a >= 20 && a > b && (!worst || a - b > worst.lost)) worst = { from: CHAIN[i - 1], to: CHAIN[i], lost: a - b, of: a }; }
    return `${worst ? `<p class="ab-say">Most are lost between <b>${STEP[worst.from].toLowerCase()}</b> and <b>${STEP[worst.to].toLowerCase()}</b>: ${num(worst.lost)} of ${num(worst.of)}.</p>` : ''}
      <div class="ab-scroll"><table class="ab-steps"><thead><tr><th>Step</th><th style="text-align:right">Copies</th><th style="text-align:right">Of all</th><th></th><th>How</th></tr></thead><tbody>
      <tr><td>Downloaded</td><td class="num">?</td><td class="num"></td><td class="b"></td><td><span class="ab-note">Apple's count, by its reports key: not connected yet</span></td></tr>
      ${d.funnel.map((f) => `<tr title="${STEP[f.event]}: ${num(f.n)} of ${num(all)} new copies"><td>${STEP[f.event]}</td><td class="num">${num(f.n)}</td><td class="num">${pc(f.n / all, 0)}</td>
        <td class="b"><span class="bar" style="width:${(f.n / all * 100).toFixed(1)}%"></span></td>
        <td>${Object.entries(f.detail).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${esc(k)} ${num(n)}`).join(' · ')}</td></tr>`).join('')}</tbody></table></div>`;
  }

  function say(t) {
    const [a, ...rest] = t.arms, name = (k) => `“${esc(t.arms.find((x) => x.key === k).name)}”`;
    if (t.status === 'shipped') return `Decided: everybody gets <b>${name(t.winner)}</b>.`;
    if (t.status === 'stopped') return `Stopped: everybody gets today's version, <b>${name('a')}</b>.`;
    if (t.verdict === 'draft') return `Not started. It needs <b>${num(t.per_arm)}</b> copies for each version.`;
    if (t.verdict === 'broken') return `<b>Don't read this one.</b> The copies are not split as they should be (${t.arms.map((x) => num(x.n)).join(' to ')}): the app hands the versions out wrongly.`;
    if (t.verdict === 'waiting') {
      const left = t.daysLeft == null ? 'Nobody new has seen it in the last two weeks.' : t.daysLeft > 120
        ? `At this pace, ${span(t.daysLeft)} more: too long. Try a bigger change, or an earlier step.` : `At this pace, ${span(t.daysLeft)} more.`;
      return `<b>Too early to tell.</b> ${num(t.least)} of the ${num(t.per_arm)} copies each version needs. ${left}`;
    }
    if (t.verdict === 'same') return `<b>No difference found.</b> ${rest.map((x) => `If ${name(x.key)} changes anything, it is between ${pts(x.vs.lo)} and ${pts(x.vs.hi)} points.`).join(' ')} Keep the one you like.`;
    const k = t.verdict.slice(4);
    if (k === 'a') return `<b>Today's version is better.</b> ${rest.map((x) => `${name(x.key)}: ${pc(x.rate)} against ${pc(a.rate)}.`).join(' ')}`;
    const w = t.arms.find((x) => x.key === k);
    return `<b>${name(k)} wins:</b> ${pc(w.rate)} against ${pc(a.rate)}. The real gain is between ${pts(w.vs.lo)} and ${pts(w.vs.hi)} points.`;
  }

  function test(t) {
    const top = Math.max(0.01, ...t.arms.map((x) => (x.ripe ? x.hi : 0))) * 1.05, early = t.verdict === 'waiting' || t.verdict === 'broken';
    const pill = { draft: '', running: 'good', stopped: '', shipped: 'good' }[t.status], b = (act, label, cls = '') => `<button type="button" class="rv-btn ${cls}" data-ab="${act}" data-key="${esc(t.key)}">${label}</button>`;
    const others = Object.keys(STEP).filter((e) => e !== 'first_open' && e !== t.goal && t.arms.some((x) => x.after[e]) && !t.arms.every((x) => x.ripe && x.after[e] && x.after[e].n / x.ripe > 0.995));
    const split = t.arms.map((x) => (x.after[t.goal] || { d: {} }).d), kinds = [...new Set(split.flatMap((d) => Object.keys(d)))];
    return `<div class="db-panel ab-panel${early ? ' ab-early' : ''}"><h2>${esc(t.name)} <span class="pill ${pill}">${t.status}</span> <code>${esc(t.key)}</code></h2>
      ${t.why ? `<p class="ab-why">${esc(t.why)}</p>` : ''}
      <p class="ab-say">${say(t)}</p>
      ${t.verdict === 'waiting' ? `<div class="ab-fill" title="${num(t.least)} of ${num(t.per_arm)}"><i style="width:${Math.min(100, t.least / t.per_arm * 100).toFixed(1)}%"></i></div>` : ''}
      ${t.started_at ? `<div class="ab-scroll"><table><thead><tr><th>Version</th><th style="text-align:right">Saw it</th><th style="text-align:right">Counted</th><th style="text-align:right">${STEP[t.goal]}</th><th style="text-align:right">Rate</th><th>Where the true rate is</th></tr></thead><tbody>
        ${t.arms.map((x) => `<tr><td>${esc(x.name)}${x.key === 'a' ? ' <span class="pill">today</span>' : ''}</td><td class="num">${num(x.n)}</td><td class="num">${num(x.ripe)}</td><td class="num">${num(x.hit)}</td><td class="num">${pc(x.rate)}</td>
          <td>${x.ripe ? `<div class="ab-int" title="${esc(x.name)}: ${pc(x.rate)}, the true rate is likely between ${pc(x.lo)} and ${pc(x.hi)}"><i style="left:${(x.lo / top * 100).toFixed(1)}%;width:${((x.hi - x.lo) / top * 100).toFixed(1)}%"></i><b style="left:${(x.rate / top * 100).toFixed(1)}%"></b></div>` : ''}</td></tr>`).join('')}</tbody></table></div>
        ${kinds.length || others.length ? `<p class="ab-note">${kinds.length ? `${STEP[t.goal]}, which: ${t.arms.map((x, i) => `${esc(x.name)}: ${kinds.map((k) => `${esc(k)} ${num(split[i][k])}`).join(', ')}`).join(' · ')}. ` : ''}${others.length ? `Also, of those who saw it: ${others.map((e) => `${STEP[e].toLowerCase()} ${t.arms.map((x) => pc(x.ripe ? (x.after[e] || { n: 0 }).n / x.ripe : null, 0)).join(' / ')}`).join(' · ')}.` : ''}</p>` : ''}` : ''}
      <p class="ab-note">${t.apps.map((a) => APP[a]).join(', ')}${t.min_version ? ` from ${esc(t.min_version)}` : ''} · ${t.audience === 'new' ? 'new copies only' : 'every copy'}${t.share < 100 ? ` · ${t.share}% of them` : ''} · counted: the first ${num(t.per_arm)} of each version, ${t.window_days} day${t.window_days === 1 ? '' : 's'} after they saw it · made to find ${pc(t.baseline, 0)} becoming ${pc(t.baseline * (1 + t.lift), 0)}${t.alpha > 0.1 ? ' · quick: one false winner in five' : ''}</p>
      <div class="ab-row">${t.status === 'draft' ? b('start', 'Start', 'rv-ok') + b('delete', 'Delete', 'rv-no') : ''}
        ${t.status === 'running' ? t.arms.map((x) => b('ship:' + x.key, `Everybody gets “${esc(x.name)}”`, t.verdict === 'win:' + x.key ? 'rv-ok' : '')).join('') : ''}
        ${t.status === 'running' || t.status === 'shipped' ? b('stop', 'Stop, back to today', 'rv-no') : ''}</div></div>`;
  }

  function form(d) {
    const goals = d.events.filter((e) => e !== 'first_open');
    return `<div class="db-panel"><h2>A new test</h2><div class="ab-form">
      <label class="wide"><span>What is tested</span><input data-f="name" placeholder="Plans sheet: which plan comes first"></label>
      <label class="wide"><span>Why: what was seen, what is believed, what will show it</span><textarea data-f="why" rows="2"></textarea></label>
      <label><span>Key, as the app asks for it</span><input data-f="key" placeholder="plans-first"></label>
      <label><span>Today's version</span><input data-f="a" placeholder="Monthly first"></label>
      <label><span>The change</span><input data-f="b" placeholder="Yearly first"></label>
      <label><span>Another change (can be left empty)</span><input data-f="c"></label>
      <label><span>What decides</span><select data-f="goal">${goals.map((e) => `<option value="${e}"${e === 'first_cure' ? ' selected' : ''}>${STEP[e]}</option>`).join('')}</select></label>
      <label><span>Counted within, days</span><input data-f="window_days" type="number" min="1" max="30" value="3"></label>
      <label><span>App</span><select data-f="app">${Object.entries(APP).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
      <label><span>From version</span><input data-f="min_version" placeholder="1.8"></label>
      <label><span>Who</span><select data-f="audience"><option value="new">New copies only</option><option value="all">Every copy</option></select></label>
      <label><span>Today's rate, %</span><input data-f="baseline" type="number" min="0.1" max="99" step="0.1" value="40"></label>
      <label><span>Smallest change worth finding, % more</span><input data-f="lift" type="number" min="1" step="1" value="40"></label>
      <label><span>Care</span><select data-f="alpha"><option value="0.05">Careful: one false winner in 20</option><option value="0.2">Quick: one false winner in 5</option></select></label>
      <label><span>New copies a day that will see it</span><input data-f="pace" type="number" min="0.1" step="0.1" value="${Math.max(0.1, d.perDay).toFixed(1)}"></label>
      <p class="ab-need" data-need></p>
      <div class="wide"><button type="button" class="rv-btn rv-ok" data-ab="create">Make it</button> <span class="ab-note" data-said>It is made as a draft. Nothing reaches the apps until Start.</span></div></div></div>`;
  }

  function html(d, view) {
    return `${CSS}<div>
      <div class="ab-row">${[7, 30, 90].map((n) => `<button type="button" class="rv-btn${n === view.days ? ' rv-ok' : ''}" data-abdays="${n}">${n} days</button>`).join('')}
        <select data-abapp aria-label="App"><option value="">Every app</option>${Object.entries(APP).map(([k, n]) => `<option value="${k}"${k === view.app ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="db-panel"><h2>A new copy's first steps <span class="pill">${num(d.funnel[0].n)} new · ${d.perDay.toFixed(1)} a day</span></h2>${steps(d)}</div>
      ${d.tests.map(test).join('') || '<p class="db-empty">No tests yet.</p>'}
      ${form(d)}</div>`;
  }

  const WRONG = { key_taken: 'That key was used before. Take another.', bad_key: 'The key: small letters, digits and hyphens.', two_or_three_versions: 'Give today\'s version and the change.',
    bad_rates: 'Those rates do not work together: the changed rate has to stay under 100%.', bad_settings: 'Look again at the days and the version.', not_now: 'The test has moved on. Refresh.' };
  function wire(root, d, view, act) {
    const f = (k) => root.querySelector(`[data-f="${k}"]`), val = (k) => f(k).value.trim();
    const need = () => {
      const p = val('baseline') / 100, l = val('lift') / 100, pace = +val('pace'), k = val('c') ? 3 : 2, el = root.querySelector('[data-need]');
      if (!(p > 0 && l > 0 && p * (1 + l) < 1)) { el.textContent = 'The changed rate has to stay under 100%.'; return; }
      const n = needed(p, l, val('alpha'), k), days = n * k / pace + +val('window_days');
      el.innerHTML = `To find ${pc(p, 0)} becoming ${pc(p * (1 + l), 0)}: <b>${num(n)}</b> copies for each version, ${num(n * k)} in all. At ${pace} a day, <b>${span(days)}</b>.${days > 120 ? ' Too long: a bigger change, or an earlier step.' : ''}`;
    };
    root.querySelectorAll('.ab-form input,.ab-form select').forEach((x) => x.addEventListener('input', need)); need();
    root.querySelectorAll('[data-abdays]').forEach((x) => x.addEventListener('click', () => { view.days = +x.dataset.abdays; act.again(); }));
    root.querySelector('[data-abapp]').addEventListener('change', (e) => { view.app = e.target.value; act.again(); });
    root.querySelectorAll('[data-ab]').forEach((x) => x.addEventListener('click', async () => {
      const [what, winner] = x.dataset.ab.split(':'), t = d.tests.find((q) => q.key === x.dataset.key);
      let body = { do: what, key: x.dataset.key, winner };
      if (what === 'create') body = { do: 'create', key: val('key'), name: val('name'), why: val('why'), variants: ['a', 'b', 'c'].map(val).filter(Boolean), goal: val('goal'), window_days: +val('window_days'),
        apps: [val('app')], min_version: val('min_version'), audience: val('audience'), baseline: val('baseline') / 100, lift: val('lift') / 100, alpha: +val('alpha') };
      else if (what === 'ship' && !confirm(`${t.verdict === 'win:' + winner ? '' : 'The numbers do not show this one winning. '}Give “${t.arms.find((q) => q.key === winner).name}” to everybody? The test ends.`)) return;
      else if (what === 'stop' && !confirm('Stop it? Everybody goes back to today\'s version.')) return;
      else if (what === 'delete' && !confirm('Delete this draft?')) return;
      const r = await act.post(body).catch(() => null);
      if (r && r.ok) return act.again();
      const said = what === 'create' ? root.querySelector('[data-said]') : null, words = (r && WRONG[r.error]) || 'Could not do that. Try again.';
      if (said) said.textContent = words; else alert(words);
    }));
  }
  window.SnowstarTests = { html, wire };
})();
