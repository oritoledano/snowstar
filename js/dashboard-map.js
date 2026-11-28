/* Audioctor > Map 3D: the operation as a model you can turn.
 *
 * Ori, 2026-11-27: "as little text as possible, a 3D illustration that helps me understand
 * our architecture". So: four platform cubes in a row. Behind each, its lane of small
 * cubes, one per step of the chain in the order the sound goes through them, then the
 * newer features; a gap in a lane is a step that platform does not have. Above, the teams
 * (a wire cube is an empty seat), piped to what they touch. In front, the money: one cube
 * per place that sells, a small one per plan. Click a cube for what it is built from.
 *
 * The data is the same document the Owed page reads (/api/ops/ledger): the ledger's
 * tables and ledger/map/*.md, sent by contracts/push.sh. Nothing is edited from here.
 *
 * Ori, 2026-11-28: "each cube can be a shape, a figure or an icon, so it is plain who it is
 * and what it does", and "what goes to GitHub and what goes to Cloudflare, and where". So a
 * thing with a role is an icon standing on a tile (the tile's colour is its state), only the
 * ordered steps stay small cubes, and a fourth layer on the left is the servers
 * (ledger/map/servers.md) with what travels between them (wires.md) as dots moving along
 * the pipes: bone to GitHub, orange to Cloudflare, blue to Apple. The chips at the top
 * switch a layer off.
 *
 * Ori, 2026-11-28, later: "add the models we work with", and "when a cube is clicked it sends
 * out branches that show the components connected to it". So the models are a fifth layer on
 * the right (ledger/map/parts.md, kind model; lime is a clear licence, gold one to watch, pink
 * one that moved upstream, from map/models.md and contracts/models.mjs). A clicked step opens
 * into a ring of what it is built from; a clicked model lights a pipe to every step that
 * uses it.
 *
 * Ori, 2026-11-29: "give the map room", "another view, a virtual office you can move in, a
 * room per department and which role answers for each area", and a Biz Dev team with the
 * model work under it. So everything stands further apart; each team has its areas behind it
 * (ledger/map/areas.md), like a platform has its steps; and Office is the same teams as rooms
 * on one floor: the role stands at the back, each area is a desk, a click or an arrow key
 * walks you in.
 *
 * Ori, 2026-11-29, later: "let me add notes and ideas, put them on the map and tie each to a
 * cube". So every panel ends with what was written about that thing and a box to write more
 * (the Worker's /api/ops/notes keeps them in D1, shared/ledger.js). A thing with notes wears
 * a small white count, and Notes at the top lists them all; a line there takes you to its
 * thing. A note is marked done, never deleted.
 *
 * No library: cubes are eight points turned and projected onto a 2D canvas, drawn far to
 * near. That is all this picture needs, and the dashboard stays without a dependency.
 */
(function () {
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const stateOf = (c) => (/^done/.test(c) ? 'done' : /^todo/.test(c) ? 'todo' : /^n\/a/.test(c) ? 'na' : 'ask');
  const noteOf = (c) => String(c || '').replace(/^(done|todo|n\/a|\?)\s*/, '');
  const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
  const LIME = [200, 242, 58], PINK = [255, 92, 138], BONE = [243, 237, 220], BLUE = [110, 200, 255], GOLD = [255, 200, 87], ORANGE = [246, 130, 31];
  const ICON = { mac: 'laptop', win: 'monitor', ios: 'phone', android: 'android', creem: 'card', 'app store': 'bag', 'google play': 'play', plan: 'coin',
    'product and code': 'code', design: 'pen', marketing: 'horn', sales: 'tag', users: 'people', legal: 'scales', finance: 'dollar', 'biz dev': 'chart' };
  const OWNER = { github: BONE, cloudflare: ORANGE, ori: LIME, apple: BLUE };
  const LAYERS = [['product', 'Product'], ['people', 'People'], ['money', 'Money'], ['servers', 'Servers'], ['models', 'Models']];
  const PICON = { model: 'net', own: 'code', system: 'gear', runtime: 'stack', service: 'cloud' };
  const riskCol = (p) => (p.moved ? PINK : p.risk === 'ok' ? LIME : p.risk === 'watch' ? GOLD : PINK);
  const PKEY = { mac: 'mac', windows: 'win', iphone: 'ios', android: 'android' };
  const PNAME = { mac: 'macOS', win: 'Windows', ios: 'iPhone', android: 'Android' };
  const AWORD = { done: 'running', todo: 'not started', ask: 'not checked', na: 'not needed' };
  const WORD = { done: 'there', todo: 'missing', ask: 'not checked', na: 'not needed' };
  const KIND = { model: PINK, own: LIME, system: BLUE, runtime: BONE, service: GOLD };

  const CSS = `<style>
    .sm{position:relative;background:#0b0a08;border-radius:16px;overflow:hidden;height:min(78vh,760px);min-height:520px;color:#f3eddc}
    .sm canvas{display:block;width:100%;height:100%;cursor:grab;touch-action:none}
    .sm canvas.drag{cursor:grabbing}
    .sm-key{position:absolute;left:16px;bottom:14px;display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:rgba(243,237,220,.6);pointer-events:none}
    .sm-key i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px;box-sizing:border-box}
    .sm-top{position:absolute;left:14px;top:14px;right:14px;display:flex;gap:8px 14px;flex-wrap:wrap;align-items:center;pointer-events:none}
    .sm-top>*{pointer-events:auto}
    .sm-layers,.sm-rooms,.sm-view{display:flex;gap:6px;flex-wrap:wrap}
    .sm-rooms{display:none}
    .sm.office .sm-rooms{display:flex}.sm.office .sm-layers{display:none}
    .sm:focus{outline:none}
    .sm-top button{background:#c8f23a;color:#1d2a00;border:0;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer}
    .sm-top button.off{background:#181713;color:rgba(243,237,220,.55);box-shadow:inset 0 0 0 1px rgba(243,237,220,.2)}
    .sm-view{background:#181713;border-radius:999px;padding:3px;gap:2px;box-shadow:inset 0 0 0 1px rgba(243,237,220,.2)}
    .sm-view button{background:none;color:rgba(243,237,220,.7);padding:5px 14px}
    .sm-view button.on{background:#f3eddc;color:#0b0a08}
    .sm-rooms button{background:#181713;color:rgba(243,237,220,.8);box-shadow:inset 0 0 0 1px rgba(243,237,220,.2)}
    .sm-rooms button.on{background:#c8f23a;color:#1d2a00;box-shadow:none}
    .sm-tip{position:absolute;pointer-events:none;background:#181713;border:1px solid rgba(243,237,220,.25);border-radius:8px;padding:5px 9px;font-size:12px;font-weight:600;white-space:nowrap;display:none}
    .sm-panel{position:absolute;top:58px;right:14px;width:270px;max-height:calc(100% - 110px);overflow:auto;background:rgba(24,23,19,.94);border:1px solid rgba(243,237,220,.14);border-radius:14px;padding:16px;display:none}
    .sm-panel h3{margin:0 0 4px;font-size:17px;color:#f3eddc}
    .sm-panel .sm-sub{font-size:12px;color:rgba(243,237,220,.55);margin:0 0 12px}
    .sm-x{position:absolute;top:8px;right:10px;background:none;border:0;color:rgba(243,237,220,.6);font-size:20px;cursor:pointer;line-height:1}
    .sm-flow{display:flex;flex-direction:column;gap:0}
    .sm-part{display:flex;align-items:center;gap:10px;padding:8px 10px;background:#0b0a08;border:1px solid rgba(243,237,220,.12);border-radius:10px;font-size:13px}
    .sm-part b{flex:none;width:14px;height:14px;border-radius:3px}
    .sm-part em{margin-left:auto;font-style:normal;font-size:12px;color:rgba(243,237,220,.6);white-space:nowrap}
    .sm-part u{flex:none;width:8px;height:8px;border-radius:50%;text-decoration:none}
    .sm-arrow{align-self:center;width:2px;height:12px;background:rgba(243,237,220,.3)}
    .sm-plats{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:0 0 14px}
    .sm-plats span{text-align:center;font-size:12px;padding:6px 2px;border-radius:8px;border:1px solid rgba(243,237,220,.12);color:rgba(243,237,220,.7)}
    .sm-plats span.done{background:#c8f23a;color:#1d2a00;border-color:transparent;font-weight:700}
    .sm-plats span.todo{background:#ff5c8a;color:#2a0010;border-color:transparent;font-weight:700}
    .sm-plats span.ask{border-color:#ff5c8a;color:#ff5c8a}
    .sm-plats span.na{opacity:.35}
    .sm-row{display:flex;justify-content:space-between;gap:10px;font-size:13px;padding:6px 0;border-bottom:1px solid rgba(243,237,220,.08)}
    .sm-row em{font-style:normal;color:rgba(243,237,220,.6)}
    .sm-what{font-size:13px;line-height:1.45;color:#f3eddc;background:rgba(200,242,58,.08);border-left:3px solid #c8f23a;border-radius:6px;padding:9px 11px;margin:0 0 12px}
    .sm-note{font-size:12px;color:rgba(243,237,220,.55);margin:10px 0 0}
    .sm-kinds{display:flex;gap:10px;flex-wrap:wrap;font-size:12px;color:rgba(243,237,220,.55);margin-top:12px}
    .sm-kinds i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px}
    .sm-notes{margin-top:16px;padding-top:12px;border-top:1px solid rgba(243,237,220,.14)}
    .sm-notes h4{margin:0 0 8px;font-size:13px;color:rgba(243,237,220,.7);font-weight:700}
    .sm-n{display:flex;gap:8px;align-items:flex-start;font-size:13px;line-height:1.4;padding:8px 10px;margin:0 0 6px;background:#0b0a08;border-radius:10px;border-left:3px solid #f3eddc}
    .sm-n.idea{border-left-color:#ffc857}
    .sm-n span{flex:1;white-space:pre-wrap;overflow-wrap:anywhere}
    .sm-n small{display:block;font-size:12px;color:rgba(243,237,220,.55)}
    .sm-n[data-go]{cursor:pointer}
    .sm-n button{flex:none;background:none;border:1px solid rgba(243,237,220,.3);color:#f3eddc;border-radius:6px;width:24px;height:24px;cursor:pointer;font-size:13px;line-height:1;padding:0}
    .sm-notes textarea{width:100%;box-sizing:border-box;min-height:64px;background:#0b0a08;color:#f3eddc;border:1px solid rgba(243,237,220,.25);border-radius:10px;padding:8px 10px;font:13px/1.4 system-ui,sans-serif;resize:vertical}
    .sm-nb{display:flex;gap:6px;margin-top:6px}
    .sm-nb button{flex:1;border:0;border-radius:999px;padding:7px 10px;font-size:12px;font-weight:700;cursor:pointer;background:#f3eddc;color:#0b0a08}
    .sm-nb button[data-add=idea]{background:#ffc857}
    .sm-top button.sm-all{background:#181713;color:#f3eddc;box-shadow:inset 0 0 0 1px rgba(243,237,220,.35);margin-left:auto}
    @media (max-width:760px){.sm-panel{left:14px;right:14px;width:auto;top:auto;bottom:44px;max-height:50%}}
  </style>`;
  const rgb = (c, k) => `rgb(${c.map((x) => Math.round(Math.min(255, x * k))).join(',')})`;
  const rgba = (c, a) => `rgba(${c.join(',')},${a})`;

  function html(d) {
    if (!d || !d.ledger) {
      return CSS + `<div class="sm" style="height:auto;min-height:0;padding:22px">Nothing has been sent yet. Run <code>contracts/push.sh</code> from the SNOWSTAR folder.</div>`;
    }
    return CSS + `<div class="sm" id="sm-root" tabindex="0"><canvas></canvas><div class="sm-top"><div class="sm-view"><button data-view="map" class="on">Map</button><button data-view="office">Office</button></div>
      <div class="sm-layers">${LAYERS.map(([k, l]) => `<button data-layer="${k}">${l}</button>`).join('')}</div><div class="sm-rooms"></div><button class="sm-all">Notes</button></div><div class="sm-tip"></div><div class="sm-panel"></div>
      <div class="sm-key"><span><i style="background:#c8f23a"></i>there</span><span><i style="background:#ff5c8a"></i>missing</span>
      <span><i style="border:2px solid #ff5c8a"></i>not checked</span><span><i style="border:2px dashed rgba(243,237,220,.7)"></i>empty seat</span>
      <span><i style="background:#ffc857"></i>licence to watch</span><span><i style="background:#f3eddc"></i>GitHub</span><span><i style="background:#f6821f"></i>Cloudflare</span><span><i style="background:#6ec8ff"></i>Apple</span>
      <span class="sm-hint">drag to turn · scroll to zoom · click anything</span></div></div>`;
  }

  /* ── the scene: a flat list of cubes and pipes in world units ─────────────── */
  function build(v, owed) {
    const cubes = [], pipes = [], m = v.map || {};
    let S_wires = [];
    const teamTouch = [], named = {};
    const parts = Object.fromEntries((m.parts || []).map((p) => [p.id, p]));
    const add = (c) => { cubes.push(c); return c; };
    const pipe = (a, b, col, w, layer, flow) => pipes.push({ a, b, col: col || BONE, w: w || 1, layer: layer || 'product', flow });
    const col = (st) => (st === 'done' ? LIME : PINK);

    /* platforms, in a row */
    const plats = (v.packages || []).map((p, i, all) => {
      const key = PKEY[String(p.platform).toLowerCase()] || String(p.platform).toLowerCase();
      const live = stateOf(p.site) === 'done' ? noteOf(p.site).split(/\s/)[0] : '';
      const open = (live && live !== p.built) || ['todo', 'ask'].includes(stateOf(p.site)) || ['todo', 'ask'].includes(stateOf(p.store));
      return add({ kind: 'platform', key, name: PNAME[key] || p.platform, sub: String(p.built).split(/[\s,]/)[0], x: (i - (all.length - 1) / 2) * 6.4, y: 0, z: 0, s: 2,
        c: open ? PINK : LIME, label: true, data: p, icon: ICON[key] || 'box', layer: 'product' });
    });
    const byKey = Object.fromEntries(plats.map((p) => [p.key, p]));

    /* the lane behind each platform: the chain's steps in order, then the newer features */
    const steps = (m.chain || []).map((r) => ({ id: 'step:' + r.step, name: r.step, cell: (k) => r[k] || '?', from: list(r.from), chain: true }))
      .concat((v.features || []).map((f) => ({ id: 'feat:' + f.feature, name: f.feature, since: f.since, cell: (k) => f.cells[k] || '?', from: [], chain: false })));
    for (const p of plats) {
      let prev = p;
      steps.forEach((s, j) => {
        const st = stateOf(s.cell(p.key));
        if (st === 'na') return;                       /* a gap: this platform does not have the step */
        const cube = add({ kind: 'step', key: s.id, name: s.name, x: p.x, y: -0.45, z: 2.6 + j * 1.05 + (s.chain ? 0 : 1), s: 0.56,
          c: col(st), wire: st === 'ask', data: { step: s, platform: p.key, cell: s.cell(p.key) }, layer: 'product' });
        pipe(prev, cube, cube.c, 1.2);
        prev = cube;
      });
    }

    /* money, in front: a cube per place that sells, a small one per plan */
    const chans = [];
    for (const r of m.money || []) {
      let ch = chans.find((c) => c.name === r.channel);
      if (!ch) chans.push(ch = { name: r.channel, rows: [] });
      ch.rows.push(r);
    }
    const chanCube = {};
    chans.forEach((ch, i) => {
      const live = ch.rows.some((r) => stateOf(r.status) === 'done'), ask = ch.rows.some((r) => stateOf(r.status) === 'ask');
      const cube = chanCube[ch.name.toLowerCase()] = add({ kind: 'money', key: 'money:' + ch.name, name: ch.name, x: (i - (chans.length - 1) / 2) * 7.5, y: -0.2, z: -8.5, s: 1.6,
        c: live ? GOLD : PINK, wire: !live && ask, label: true, data: ch, icon: ICON[ch.name.toLowerCase()] || 'coin', layer: 'money' });
      const sells = new Set(ch.rows.flatMap((r) => list(r.sells)));
      for (const k of sells) if (byKey[k]) pipe(cube, byKey[k], cube.c, 1.6, 'money');
      ch.rows.forEach((r, j) => {
        const st = stateOf(r.status);
        const pc = add({ kind: 'plan', key: 'plan:' + ch.name + r.plan, name: r.plan + (r.price ? ' ' + r.price : ''), x: cube.x + (j - (ch.rows.length - 1) / 2) * 2.3, y: -0.55, z: -11.6, s: 0.75,
          c: st === 'done' ? GOLD : PINK, wire: st === 'ask', data: { plan: r, channel: ch.name }, icon: ICON.plan, layer: 'money' });
        pipe(pc, cube, pc.c, 1, 'money');
      });
    });

    /* teams, above: a wire cube is a seat nobody but Ori fills */
    const areas = {}, teamCube = {};
    for (const r of m.areas || []) (areas[r.team] = areas[r.team] || []).push(r);
    const short = (n) => (String(n).length <= 9 ? String(n) : String(n).split(' ')[0]);
    (m.teams || []).forEach((t, i, all) => {
      const open = /^open$/i.test(t.seat);
      const cube = teamCube[t.team] = add({ kind: 'team', key: 'team:' + t.team, name: short(t.team), x: (i - (all.length - 1) / 2) * 5.4, y: 6.6, z: 9, s: 1.5,
        c: BONE, wire: open, label: true, data: t, icon: ICON[String(t.team).toLowerCase()] || 'person', layer: 'people', areas: areas[t.team] || [] });
      let prev = cube;                                  /* its areas behind it, as a platform has its steps */
      cube.areas.forEach((a, j) => {
        const st = stateOf(a.status);
        const k = add({ kind: 'area', key: 'area:' + t.team + ':' + a.area, name: a.area, x: cube.x, y: cube.y - 0.45, z: cube.z + 2 + j * 1.05, s: 0.56,
          c: col(st), wire: st === 'ask', data: { area: a, team: t }, layer: 'people' });
        pipe(prev, k, k.c, 1.1, 'people'); prev = k;
      });
      for (const k of list(t.touches)) {
        teamTouch.push([cube, k]);
      }
    });

    /* the films Marketing has to make (videos.md): a second, finer lane beside its areas */
    if (teamCube.Marketing) (v.videos || []).forEach((r, j) => {
      const st = stateOf(r.status), mk = teamCube.Marketing;
      add({ kind: 'video', key: 'video:' + r.video, name: r.video, x: mk.x + 1.15, y: mk.y - 0.5, z: mk.z + 2 + j * 0.62, s: 0.4, c: col(st), wire: st === 'ask', data: r, layer: 'people' });
    });

    /* servers, on the left: a column per owner (Ori's Mac, GitHub, Cloudflare), and what
       travels between them. A wire may also end at a platform or at a place that sells. */
    const srv = {}, tiers = {};
    for (const r of m.servers || []) (tiers[r.tier] = tiers[r.tier] || []).push(r);
    for (const [tier, rows] of Object.entries(tiers)) {
      rows.forEach((r, i) => {
        srv[r.id] = add({ kind: 'server', key: 'srv:' + r.id, name: r.name, x: -34 + Number(tier) * 6, y: 0, z: 4 + (i - (rows.length - 1) / 2) * 5.6, s: 1.5,
          c: OWNER[String(r.owner).toLowerCase()] || BONE, label: true, data: r, icon: r.icon || 'box', layer: 'servers' });
      });
    }
    const end = (k) => srv[k] || byKey[k] || chanCube[String(k).toLowerCase()];
    const wires = [];
    for (const w of m.wires || []) {
      const a = end(w.from), b = end(w.to);
      if (!a || !b) continue;
      const st = stateOf(w.status);
      const colr = st !== 'done' ? PINK : b.kind === 'server' ? b.c : b.kind === 'money' ? BLUE : a.kind === 'server' ? a.c : BONE;
      pipe(a, b, colr, 1.5, 'servers', st === 'done');
      wires.push({ w, a, b });
    }
    S_wires = wires;

    /* the pages, in front of GitHub: one token per group of pages.md, fed by Pages */
    const PGROUP = { Main: 'Product pages', Search: 'Search pages', Audiences: 'Audience pages' };
    const groups = [];
    for (const r of v.pages || []) { let g = groups.find((x) => x.id === r.group); if (!g) groups.push(g = { id: r.group, rows: [] }); g.rows.push(r); }
    groups.forEach((g, i) => {
      const open = g.rows.filter((r) => /^(todo|\?)/.test(r.status)).length, name = PGROUP[g.id] || g.id + ' pages';
      const node = named[name.toLowerCase()] = add({ kind: 'pages', key: 'pages:' + g.id, name, sub: (g.rows.length - open) + '/' + g.rows.length, x: -30 + i * 6, y: 0, z: -9, s: 1.5,
        c: open ? PINK : LIME, label: true, data: g, icon: 'page', layer: 'servers' });
      if (srv['gh-pages']) pipe(srv['gh-pages'], node, BONE, 1.2, 'servers', true);
    });
    for (const c of cubes) if (c.icon && !named[c.name.toLowerCase()]) named[c.name.toLowerCase()] = c;
    const find = (k) => byKey[k] || srv[k] || chanCube[String(k).toLowerCase()] || named[String(k).toLowerCase()];
    for (const [cube, k] of teamTouch) { const to = find(k); if (to) { pipe(cube, to, BONE, 0.6, 'people'); (cube.touch = cube.touch || []).push(to.name); } }
    const what = Object.fromEntries((m.glossary || []).map((g) => [String(g.name).toLowerCase(), g.what]));
    for (const id in parts) parts[id].what = what[String(parts[id].name).toLowerCase()] || '';

    /* the models, on the right: one token each. Where it lives and the revision last looked
       at come from map/models.md; "moved" is an owed line contracts/models.mjs wrote. */
    const models = {};
    for (const r of m.models || []) {
      (models[r.part] = models[r.part] || []).push(r);
      if ((owed || []).some((o) => String(o.text).startsWith('Model ' + r.id + ':')) && parts[r.part]) parts[r.part].moved = true;
    }
    Object.values(parts).filter((p) => p.kind === 'model').forEach((p, i) => {
      add({ kind: 'part', key: 'part:' + p.id, name: String(p.name).split(' ')[0], sub: p.moved ? 'moved upstream' : '', x: 17.5 + (i % 2) * 6, y: 0, z: -4 + Math.floor(i / 2) * 5.6, s: 1.5,
        c: riskCol(p), wire: p.risk === '?', label: true, data: p, icon: PICON.model, layer: 'models' });
    });
    for (const c of cubes) c.what = c.kind === 'part' ? c.data.what : what[c.name.toLowerCase()] || '';

    /* the office: the same teams as rooms on one floor, two rows with a corridor between.
       The role stands at the back of its room, each area is a desk. */
    const oc = [], rooms = [], teams = m.teams || [], n = Math.ceil(teams.length / 2);
    teams.forEach((t, i) => {
      const row = i < n ? 1 : -1, k = i < n ? i : i - n, inRow = i < n ? n : teams.length - n, cx = (k - (inRow - 1) / 2) * 9;
      const src = teamCube[t.team], room = { team: t, name: t.team, cx, cz: row * 5.2, x0: cx - 4, x1: cx + 4, z0: Math.min(row * 1.7, row * 8.7), z1: Math.max(row * 1.7, row * 8.7), row, col: k };
      room.boss = { kind: 'team', key: 'team:' + t.team, name: t.role || t.team, sub: /^open$/i.test(t.seat) ? 'empty seat' : t.seat, x: cx, y: 0.8, z: row * 7.3, s: 1.6, c: BONE, wire: src.wire,
        label: true, data: t, icon: src.icon, layer: 'office', room, areas: src.areas, touch: src.touch, what: src.what };
      oc.push(room.boss);
      src.areas.forEach((a, j, all) => {
        const r = Math.floor(j / 4), q = j % 4, cnt = Math.min(4, all.length - r * 4), st = stateOf(a.status);
        oc.push({ kind: 'area', key: 'area:' + t.team + ':' + a.area, name: a.area, x: cx + (q - (cnt - 1) / 2) * (cnt < 3 ? 3.9 : 1.9), y: 0.32, z: row * (5.2 - r * 2.1), s: 0.64,
          c: col(st), wire: st === 'ask', label: true, quiet: true, low: q % 2, data: { area: a, team: t }, layer: 'office', room });
      });
      if (t.team === 'Marketing') (v.videos || []).forEach((r, j, all) => {   /* the films, on two shelves along the back wall */
        const per = Math.ceil(all.length / 2), st = stateOf(r.status);
        oc.push({ kind: 'video', key: 'video:' + r.video, name: r.video, x: cx - 3.5 + (j % per) * (7 / Math.max(1, per - 1)), y: 0.28 + Math.floor(j / per) * 0.62, z: row * 8.3, s: 0.42,
          c: col(st), wire: st === 'ask', data: r, layer: 'office', room });
      });
      rooms.push(room);
    });
    const you = { kind: 'you', key: 'you', name: 'You', x: 0, y: 0.45, z: 0, s: 0.9, c: LIME, icon: 'person', label: true, layer: 'office', path: [] };
    oc.push(you);
    return { cubes, pipes, parts, steps, wires: S_wires, models, office: { cubes: oc, pipes: [], rooms, you } };
  }

  /* ── the panel: what the clicked cube is, as chips and dots ───────────────── */
  function panelHtml(c, S, v) {
    const x = '<button class="sm-x" aria-label="Close">×</button>';
    const W = c.what ? `<p class="sm-what">${esc(c.what)}</p>` : '';
    if (c.kind === 'step') {
      const s = c.data.step;
      const plats = ['mac', 'win', 'ios', 'android'].map((k) => {
        const st = stateOf(s.cell(k));
        return `<span class="${st}" title="${esc(WORD[st] + (noteOf(s.cell(k)) ? '. ' + noteOf(s.cell(k)) : ''))}">${PNAME[k]}</span>`;
      }).join('');
      const flow = s.from.map((id) => S.parts[id] || { id, name: id, kind: 'own', licence: '?', risk: '?' }).map((p) =>
        `<div class="sm-part" title="${esc([p.what, p.note].filter(Boolean).join(' '))}"><b style="background:${rgb(KIND[p.kind] || BONE, 1)}"></b>${esc(p.name)}<em>${esc(p.licence || '')}</em>
          <u style="background:${p.risk === 'ok' ? '#c8f23a' : '#ff5c8a'}" title="${p.risk === 'ok' ? 'licence clear' : p.risk === 'watch' ? 'licence to watch' : 'licence not checked'}"></u></div>`).join('<div class="sm-arrow"></div>');
      return `${x}<h3>${esc(s.name)}</h3><p class="sm-sub">${s.chain ? 'step of the chain' : 'feature' + (s.since ? ' since ' + esc(s.since) : '')}</p>
        <div class="sm-plats">${plats}</div>
        ${flow ? `<div class="sm-flow">${flow}</div><div class="sm-kinds">${Object.entries(KIND).map(([k, col]) => `<span><i style="background:${rgb(col, 1)}"></i>${k}</span>`).join('')}</div>`
          : '<p class="sm-note">What it is built from is not written down yet (ledger/map/chain.md).</p>'}`;
    }
    if (c.kind === 'platform') {
      const p = c.data, row = (l, cell) => `<div class="sm-row">${l}<em>${stateOf(cell) === 'done' ? esc(noteOf(cell).split(/\s/)[0]) : WORD[stateOf(cell)]}</em></div>`;
      const mine = S.cubes.filter((k) => k.kind === 'step' && k.data.platform === c.key);
      const n = (st) => mine.filter((k) => stateOf(k.data.cell) === st).length;
      return `${x}<h3>${esc(c.name)}</h3><p class="sm-sub">newest build ${esc(p.built)}</p>${W}${row('On the site', p.site)}${row('In the store', p.store)}
        <div class="sm-row">Steps and features there<em>${n('done')}</em></div><div class="sm-row">Missing<em>${n('todo')}</em></div><div class="sm-row">Not checked<em>${n('ask')}</em></div>
        ${p.note ? `<p class="sm-note">${esc(p.note)}</p>` : ''}`;
    }
    if (c.kind === 'money' || c.kind === 'plan') {
      const ch = c.kind === 'money' ? c.data : { name: c.data.channel, rows: [c.data.plan] };
      return `${x}<h3>${esc(ch.name)}</h3><p class="sm-sub">money in, by plan</p>${c.kind === 'money' ? W : ''}${ch.rows.map((r) =>
        `<div class="sm-row" title="${esc(r.note || '')}">${esc(r.plan)}<em>${esc(r.price || '')} · ${stateOf(r.status) === 'done' ? 'on sale' : WORD[stateOf(r.status)]}</em></div>`).join('')}
        ${ch.rows.map((r) => r.note ? `<p class="sm-note">${esc(r.plan)}: ${esc(r.note)}</p>` : '').join('')}`;
    }
    if (c.kind === 'server') {
      const r = c.data, line = (o, out) => `<div class="sm-row" title="${esc(o.w.note || noteOf(o.w.status))}">${out ? '→ ' + esc(o.b.name) : '← ' + esc(o.a.name)}<em>${esc(o.w.carries)}${stateOf(o.w.status) === 'done' ? '' : ' · ' + WORD[stateOf(o.w.status)]}</em></div>`;
      return `${x}<h3>${esc(r.name)}</h3><p class="sm-sub">${esc(r.owner)}${r.note ? ' · ' + esc(r.note) : ''}</p>${W || `<p class="sm-note" style="margin:0 0 10px">${esc(r.holds)}</p>`}
        ${S.wires.filter((o) => o.a === c).map((o) => line(o, true)).join('')}${S.wires.filter((o) => o.b === c).map((o) => line(o, false)).join('')}`;
    }
    if (c.kind === 'pages') {
      return `${x}<h3>${esc(c.name)}</h3><p class="sm-sub">${esc(c.sub)} live on the site</p>${W}${c.data.rows.map((r) =>
        `<div class="sm-row" title="${esc(r.note || '')}">${esc(r.page)}<em style="color:${/^done/.test(r.status) ? '#c8f23a' : '#ff5c8a'}">${/^done/.test(r.status) ? 'live' : /^todo/.test(r.status) ? 'missing' : 'not checked'}</em></div>`).join('')}`;
    }
    if (c.kind === 'part') {
      const p = c.data, used = S.steps.filter((s) => s.from.includes(p.id));
      const risk = p.risk === 'ok' ? 'clear' : p.risk === 'watch' ? 'to watch' : 'not checked';
      return `${x}<h3>${esc(p.name)}</h3><p class="sm-sub">${esc(p.kind)} · ${esc(p.licence || '')}</p>${p.what ? `<p class="sm-what">${esc(p.what)}</p>` : ''}
        ${p.moved ? '<div class="sm-row" style="color:#ff5c8a">Moved upstream<em style="color:#ff5c8a">look at it</em></div>' : ''}
        <div class="sm-row">Licence<em style="color:${p.risk === 'ok' ? '#c8f23a' : '#ffc857'}">${risk}</em></div>
        ${(S.models[p.id] || []).map((r) => `<div class="sm-row" title="${esc(r.note || '')}">${esc(r.source.replace(/^hf:/, 'Hugging Face: ').replace(/^gh:/, 'GitHub: '))}<em>${esc(r.seen)} · ${esc(r.checked)}</em></div>`).join('')}
        ${used.length ? `<div class="sm-row">Used in<em style="text-align:right">${esc(used.map((s) => s.name).join(', '))}</em></div>` : ''}
        ${p.note ? `<p class="sm-note">${esc(p.note)}</p>` : ''}${p.kind === 'model' && !(S.models[p.id] || []).length ? '<p class="sm-note">Nobody watches this one for changes (ledger/map/models.md).</p>' : ''}`;
    }
    if (c.kind === 'video') {
      const r = c.data, st = stateOf(r.status);
      return `${x}<h3>${esc(r.video)}</h3><p class="sm-sub">a film Marketing has to make · ${esc(r.group)}</p>
        <div class="sm-row">Today<em style="color:${st === 'done' ? '#c8f23a' : '#ff5c8a'}">${st === 'done' ? 'posted' : st === 'todo' ? 'to make' : 'not checked'}</em></div>
        ${r.note ? `<p class="sm-note">${esc(r.note)}</p>` : ''}`;
    }
    if (c.kind === 'area') {
      const a = c.data.area, t = c.data.team, st = stateOf(a.status);
      return `${x}<h3>${esc(a.area)}</h3><p class="sm-sub">an area of ${esc(t.team)}</p>
        <div class="sm-row">Today<em style="color:${st === 'done' ? '#c8f23a' : '#ff5c8a'}">${AWORD[st]}</em></div>
        <div class="sm-row">Answers for it<em style="text-align:right">${esc(t.role || t.team)}</em></div>
        <div class="sm-row">In that seat<em style="text-align:right">${/^open$/i.test(t.seat) ? 'nobody: Ori does it' : esc(t.seat)}</em></div>
        ${a.note ? `<p class="sm-note">${esc(a.note)}</p>` : ''}`;
    }
    const t = c.data, open = /^open$/i.test(t.seat);
    const pages = (v.pages || []).filter((r) => /^(todo|\?)/.test(r.status)).length, videos = (v.videos || []).filter((r) => /^(todo|\?)/.test(r.status)).length;
    return `${x}<h3>${esc(t.team)}</h3><p class="sm-sub">${open ? 'empty seat: Ori does it today' : esc(t.seat)}</p>${W}
      ${t.role ? `<div class="sm-row">Role<em style="text-align:right">${esc(t.role)}</em></div>` : ''}
      ${t.how ? `<div class="sm-row">Up to 15 people<em style="text-align:right">${esc(t.how)}</em></div>` : ''}
      ${(c.areas || []).map((a) => { const st = stateOf(a.status); return `<div class="sm-row" title="${esc(a.note || '')}">${esc(a.area)}<em style="white-space:nowrap;color:${st === 'done' ? '#c8f23a' : '#ff5c8a'}">${AWORD[st]}</em></div>`; }).join('')}
      <div class="sm-row">Touches<em style="text-align:right">${esc((c.touch || []).join(', '))}</em></div>
      ${t.team === 'Marketing' ? `<div class="sm-row">Pages missing<em>${pages}</em></div><div class="sm-row">Videos missing<em>${videos}</em></div>` : ''}
      ${t.note ? `<p class="sm-note">${esc(t.note)}</p>` : ''}`;
  }

  /* ── the canvas: turn, project, draw far to near ──────────────────────────── */
  const CORNERS = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
  const FACES = [[[0, 1, 2, 3], [0, 0, -1]], [[5, 4, 7, 6], [0, 0, 1]], [[4, 0, 3, 7], [-1, 0, 0]], [[1, 5, 6, 2], [1, 0, 0]], [[3, 2, 6, 7], [0, 1, 0]], [[4, 5, 1, 0], [0, -1, 0]]];
  const EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];

  function mount(root, d) {
    if (!root || !d || !d.ledger) return;
    const v = (d.ledger.verticals || []).find((x) => x.id === 'audioctor') || (d.ledger.verticals || [])[0];
    if (!v) return;
    const S = build(v, d.ledger.owed), cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
    const tip = root.querySelector('.sm-tip'), panel = root.querySelector('.sm-panel');
    let yaw = -0.55, pitch = 0.5, zoom = 1, W = 0, H = 0, sel = null, hover = null, auto = true, raf = 0;
    let CENTER = [-5, 1.4, 6];
    let mode = 'map', active = null, cam = null;        /* office: the room you are in, and where the eye is going */
    const O = S.office, kept = { office: { yaw: -0.2, pitch: 0.9, zoom: 1.55, CENTER: [0, 2.6, 0] } };
    const scene = () => (mode === 'office' ? O : S);
    let fan = [], fanPipes = [];                        /* what the clicked thing sent out */
    const hid = {};                                     /* layers switched off */
    let tick = 0;
    const rot = (x, y, z) => {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      return [x1, y * cp + z1 * sp, -y * sp + z1 * cp];   /* the eye is above: far things rise on the screen */
    };
    const proj = (x, y, z) => {
      const [a, b, c] = rot(x - CENTER[0], y - CENTER[1], z - CENTER[2]);
      const k = (Math.min(W, H * 1.6) / 68) * zoom * (60 / (60 + c));
      return [W / 2 + a * k, H * 0.43 - b * k, c, k];
    };
    function size() {
      const r = root.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    /* A glyph is a few strokes in a box from -1 to 1 (y down), drawn at u pixels per unit. */
    function glyph(name, cx, cy, u, ink) {
      const X = (x) => cx + x * u, Y = (y) => cy + y * u;
      const L = (...q) => { ctx.beginPath(); for (let i = 0; i < q.length; i += 2) (i ? ctx.lineTo(X(q[i]), Y(q[i + 1])) : ctx.moveTo(X(q[i]), Y(q[i + 1]))); ctx.stroke(); };
      const P = (...q) => { ctx.beginPath(); for (let i = 0; i < q.length; i += 2) (i ? ctx.lineTo(X(q[i]), Y(q[i + 1])) : ctx.moveTo(X(q[i]), Y(q[i + 1]))); ctx.closePath(); ctx.stroke(); };
      const C = (x, y, r, fill) => { ctx.beginPath(); ctx.arc(X(x), Y(y), r * u, 0, 7); fill ? ctx.fill() : ctx.stroke(); };
      const A = (x, y, r, a, b) => { ctx.beginPath(); ctx.arc(X(x), Y(y), r * u, a, b); ctx.stroke(); };
      const E = (x, y, rx, ry, a, b) => { ctx.beginPath(); ctx.ellipse(X(x), Y(y), rx * u, ry * u, 0, a == null ? 0 : a, b == null ? 7 : b); ctx.stroke(); };
      const T = (t, size) => { ctx.font = `800 ${size * u}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, cx, cy + 0.04 * u); };
      const head = (x, y, k) => { C(x, y - 0.3 * k, 0.26 * k); A(x, y + 0.62 * k, 0.52 * k, Math.PI, 0); };
      ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = Math.max(1.4, u * 0.14); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const G = {
        laptop: () => { P(-0.55, -0.5, 0.55, -0.5, 0.55, 0.25, -0.55, 0.25); L(-0.8, 0.5, 0.8, 0.5); },
        monitor: () => { P(-0.7, -0.55, 0.7, -0.55, 0.7, 0.25, -0.7, 0.25); L(0, 0.25, 0, 0.58); L(-0.35, 0.6, 0.35, 0.6); },
        phone: () => { P(-0.36, -0.7, 0.36, -0.7, 0.36, 0.7, -0.36, 0.7); C(0, 0.47, 0.07, true); },
        android: () => { P(-0.36, -0.55, 0.36, -0.55, 0.36, 0.72, -0.36, 0.72); L(-0.18, -0.58, -0.34, -0.85); L(0.18, -0.58, 0.34, -0.85); C(-0.14, -0.3, 0.06, true); C(0.14, -0.3, 0.06, true); },
        card: () => { P(-0.7, -0.45, 0.7, -0.45, 0.7, 0.45, -0.7, 0.45); L(-0.7, -0.15, 0.7, -0.15); L(-0.45, 0.2, -0.1, 0.2); },
        bag: () => { P(-0.52, -0.25, 0.52, -0.25, 0.6, 0.68, -0.6, 0.68); A(0, -0.25, 0.28, Math.PI, 0); },
        play: () => { P(-0.4, -0.6, 0.6, 0, -0.4, 0.6); },
        coin: () => { C(0, 0, 0.55); T('$', 0.8); },
        dollar: () => { T('$', 1.5); },
        code: () => { L(-0.25, -0.45, -0.7, 0, -0.25, 0.45); L(0.25, -0.45, 0.7, 0, 0.25, 0.45); L(0.12, -0.6, -0.12, 0.6); },
        pen: () => { P(-0.62, 0.62, -0.5, 0.25, 0.3, -0.55, 0.6, -0.25, -0.2, 0.55); L(0.1, -0.35, 0.4, -0.05); },
        horn: () => { P(-0.7, -0.18, -0.25, -0.18, 0.5, -0.6, 0.5, 0.6, -0.25, 0.18, -0.7, 0.18); L(-0.45, 0.2, -0.35, 0.65); },
        tag: () => { P(-0.7, 0, -0.15, -0.52, 0.68, -0.52, 0.68, 0.52, -0.15, 0.52); C(0.02, 0, 0.11); },
        person: () => head(0, 0, 1),
        people: () => { head(-0.32, 0.05, 0.75); head(0.36, 0.05, 0.75); },
        scales: () => { L(0, -0.65, 0, 0.6); L(-0.4, 0.62, 0.4, 0.62); L(-0.62, -0.4, 0.62, -0.4); A(-0.55, -0.1, 0.24, 0, Math.PI); A(0.55, -0.1, 0.24, 0, Math.PI); },
        repo: () => { C(-0.32, -0.5, 0.17); C(-0.32, 0.5, 0.17); C(0.4, -0.12, 0.17); L(-0.32, -0.33, -0.32, 0.33); L(-0.32, 0.2, 0.28, 0.02); },
        gear: () => { C(0, 0, 0.36); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; L(Math.cos(a) * 0.46, Math.sin(a) * 0.46, Math.cos(a) * 0.7, Math.sin(a) * 0.7); } },
        globe: () => { C(0, 0, 0.65); E(0, 0, 0.28, 0.65); L(-0.65, 0, 0.65, 0); },
        fork: () => { L(-0.7, 0, -0.1, 0); L(-0.1, 0, 0.5, -0.45); L(-0.1, 0, 0.5, 0.45); L(0.25, -0.5, 0.55, -0.48, 0.5, -0.18); L(0.25, 0.5, 0.55, 0.48, 0.5, 0.18); },
        cloud: () => { A(-0.3, 0.12, 0.3, Math.PI * 0.5, Math.PI * 1.5); A(0, -0.12, 0.36, Math.PI * 1.05, Math.PI * 1.95); A(0.36, 0.12, 0.3, Math.PI * 1.5, Math.PI * 0.5); L(-0.3, 0.42, 0.36, 0.42); },
        db: () => { E(0, -0.45, 0.52, 0.2); L(-0.52, -0.45, -0.52, 0.45); L(0.52, -0.45, 0.52, 0.45); E(0, 0.45, 0.52, 0.2, 0, Math.PI); E(0, 0, 0.52, 0.2, 0, Math.PI); },
        bucket: () => { E(0, -0.4, 0.58, 0.18); L(-0.58, -0.4, -0.4, 0.55); L(0.58, -0.4, 0.4, 0.55); E(0, 0.55, 0.4, 0.13, 0, Math.PI); },
        page: () => { P(-0.48, -0.68, 0.2, -0.68, 0.5, -0.38, 0.5, 0.68, -0.48, 0.68); L(-0.22, -0.1, 0.24, -0.1); L(-0.22, 0.2, 0.24, 0.2); L(-0.22, 0.48, 0.08, 0.48); },
        chart: () => { L(-0.62, -0.6, -0.62, 0.6, 0.65, 0.6); L(-0.35, 0.3, -0.05, -0.02, 0.2, 0.16, 0.56, -0.42); L(0.3, -0.45, 0.58, -0.45, 0.58, -0.17); },
        net: () => { ctx.beginPath(); [0, -0.8, 0.2, -0.2, 0.8, 0, 0.2, 0.2, 0, 0.8, -0.2, 0.2, -0.8, 0, -0.2, -0.2].forEach((q, i, all) => { if (i % 2) return; (i ? ctx.lineTo(X(q), Y(all[i + 1])) : ctx.moveTo(X(q), Y(all[i + 1]))); }); ctx.closePath(); ctx.fill(); },
        stack: () => { P(-0.65, -0.3, 0, -0.62, 0.65, -0.3, 0, 0.02); L(-0.65, 0.05, 0, 0.37, 0.65, 0.05); L(-0.65, 0.38, 0, 0.7, 0.65, 0.38); },
        box: () => { P(-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5); },
      };
      (G[name] || G.box)();
    }
    /* A thing with a role: a round token standing on its tile, the glyph says who it is,
       the colour says how it stands. An empty seat is a dashed ring. */
    function drawIcon(c) {
      const h = c.s / 2, on = sel && sel.key === c.key, hot = hover === c;
      const tile = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((o) => proj(c.x + o[0] * h * 0.8, c.y - h, c.z + o[1] * h * 0.8));
      ctx.beginPath(); tile.forEach((q, n) => (n ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
      ctx.fillStyle = rgba(c.c, 0.16); ctx.fill();
      const p = proj(c.x, c.y + h * 0.2, c.z), r = Math.max(9, h * p[3] * 0.92), foot = proj(c.x, c.y - h, c.z);
      ctx.strokeStyle = rgba(c.c, 0.6); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p[0], p[1] + r); ctx.lineTo(foot[0], foot[1]); ctx.stroke();
      ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7);
      if (c.wire) {
        ctx.fillStyle = '#0b0a08'; ctx.fill(); ctx.setLineDash([5, 4]); ctx.strokeStyle = rgba(c.c, 0.9); ctx.lineWidth = hot || on ? 2.6 : 1.6; ctx.stroke(); ctx.setLineDash([]);
        glyph(c.icon, p[0], p[1], r * 0.78, rgba(c.c, 0.75));
      } else {
        ctx.fillStyle = rgb(c.c, hot ? 1.12 : 1); ctx.fill();
        glyph(c.icon, p[0], p[1], r * 0.78, '#0b0a08');
      }
      c.sx = p[0]; c.sy = p[1]; c.sr = r; c.depth = p[2];
      if (on) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1], r + 5, 0, 7); ctx.stroke(); }
      c.foot = foot;
    }
    function drawLabel(c) {                              /* names go on last, over everything */
      const foot = c.foot;
      if (c.label && foot) {
        const big = c.kind === 'platform';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(11,10,8,.85)'; ctx.lineJoin = 'round';
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#f3eddc'; ctx.font = `700 ${big ? 14 : 12}px system-ui,sans-serif`;
        ctx.strokeText(c.name, foot[0], foot[1] + 18); ctx.fillText(c.name, foot[0], foot[1] + 18);
        if (c.sub) { ctx.fillStyle = 'rgba(243,237,220,.6)'; ctx.font = '12px system-ui,sans-serif'; ctx.strokeText(c.sub, foot[0], foot[1] + 33); ctx.fillText(c.sub, foot[0], foot[1] + 33); }
      }
    }
    function drawCube(c) {
      if (c.icon) return drawIcon(c);
      const h = c.s / 2, pts = CORNERS.map((o) => proj(c.x + o[0] * h, c.y + o[1] * h, c.z + o[2] * h));
      const on = sel && sel.key === c.key, hot = hover === c;
      if (c.wire) {
        ctx.fillStyle = rgba(c.c, on ? 0.22 : 0.07);
        for (const [idx] of FACES) { ctx.beginPath(); idx.forEach((i, n) => (n ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1]))); ctx.closePath(); ctx.fill(); }
        ctx.strokeStyle = rgba(c.c, 0.9); ctx.lineWidth = hot || on ? 2.4 : 1.4;
        ctx.beginPath(); for (const [a, b] of EDGES) { ctx.moveTo(pts[a][0], pts[a][1]); ctx.lineTo(pts[b][0], pts[b][1]); } ctx.stroke();
      } else {
        for (const [idx, n] of FACES) {
          const r = rot(n[0], n[1], n[2]);
          if (r[2] >= 0) continue;                       /* turned away from the eye */
          const lit = 0.5 + 0.5 * Math.max(0, r[0] * -0.35 + r[1] * 0.75 + r[2] * -0.55);
          ctx.fillStyle = rgb(c.c, (hot ? 1.15 : 1) * lit);
          ctx.beginPath(); idx.forEach((i, k) => (k ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1]))); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(11,10,8,.55)'; ctx.lineWidth = 1; ctx.stroke();
        }
      }
      const p = proj(c.x, c.y, c.z);
      c.sx = p[0]; c.sy = p[1]; c.sr = h * p[3] * 1.15; c.depth = p[2];
      if (on) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1], c.sr * 1.25, 0, 7); ctx.stroke(); }
      c.tag = c.label && !(c.quiet && active !== c.room) ? proj(c.x, c.y - h, c.z) : null;
      if (c.label && !c.quiet) {
        const below = proj(c.x, c.y - h, c.z);
        ctx.textAlign = 'center'; ctx.fillStyle = '#f3eddc'; ctx.font = `700 ${c.kind === 'platform' ? 14 : 12}px system-ui,sans-serif`;
        ctx.fillText(c.name, below[0], below[1] + 18 + c.sr * 0.25);
        if (c.sub) { ctx.fillStyle = 'rgba(243,237,220,.6)'; ctx.font = '12px system-ui,sans-serif'; ctx.fillText(c.sub, below[0], below[1] + 33 + c.sr * 0.25); }
      }
    }
    function frame() {
      if (!document.body.contains(cv)) return;           /* the dashboard painted another page */
      if (auto && mode === 'map') yaw += 0.0016;
      if (cam) {                                        /* the eye glides to the room; it does not jump */
        CENTER = CENTER.map((q, i) => q + (cam.c[i] - q) * 0.1);
        if (cam.zoom) zoom += (cam.zoom - zoom) * 0.1;
      }
      ctx.clearRect(0, 0, W, H);
      tick++;
      if (mode === 'office') { walk(); floor(); }
      const Sc = scene(), off = mode === 'office' ? {} : hid;
      for (const c of S.cubes) if (off[c.layer]) c.sr = 0;
      for (const f of fan) {                            /* a branch grows out of its cube: it moves, it does not fade */
        const t = Math.min(1, (tick - f.born) / 18), e = 1 - (1 - t) * (1 - t) * (1 - t);
        f.x = f.from.x + (f.tx - f.from.x) * e; f.y = f.from.y + (f.ty - f.from.y) * e; f.z = f.from.z + (f.tz - f.from.z) * e;
      }
      const items = Sc.cubes.concat(fan).filter((c) => !off[c.layer]).map((c) => ({ c, z: proj(c.x, c.y, c.z)[2] }))
        .concat(Sc.pipes.concat(fanPipes).filter((p) => !off[p.layer] && !off[p.a.layer] && !off[p.b.layer]).map((p) => ({ p, z: (proj(p.a.x, p.a.y, p.a.z)[2] + proj(p.b.x, p.b.y, p.b.z)[2]) / 2 + 0.01 })));
      items.sort((a, b) => b.z - a.z);
      for (const it of items) {
        if (it.c) { drawCube(it.c); continue; }
        const a = proj(it.p.a.x, it.p.a.y, it.p.a.z), b = proj(it.p.b.x, it.p.b.y, it.p.b.z);
        const lit = sel && (sel === it.p.a || sel === it.p.b);
        ctx.strokeStyle = rgba(it.p.col, lit ? 0.95 : sel ? 0.12 : 0.34); ctx.lineWidth = it.p.w * (lit ? 2.2 : 1) * Math.max(0.6, a[3] / 26); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        if (it.p.flow && (!sel || lit)) {                 /* what travels: a dot going from a to b */
          const t = ((tick * 0.006 + (it.p.a.x + it.p.b.z) * 0.13) % 1 + 1) % 1;
          ctx.fillStyle = rgba(it.p.col, 1); ctx.beginPath(); ctx.arc(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.max(2.5, a[3] / 9), 0, 7); ctx.fill();
        }
      }
      for (const it of items) if (it.c && it.c.icon) drawLabel(it.c);
      if (mode === 'office') names(items);
      for (const it of items) {                          /* a white count on what has notes */
        const c = it.c, n = c && counts[noteKey(c)];
        if (!n || !c.sr) continue;
        const x = c.sx + c.sr * 0.72, y = c.sy - c.sr * 0.72;
        ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#0b0a08'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#0b0a08'; ctx.font = '800 12px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n > 9 ? '9+' : n, x, y + 0.5);
      }
      raf = requestAnimationFrame(frame);
    }
    /* the floor of the office: the corridor, then each room with its back and side walls.
       The room you are in is lit. Drawn first, so everything stands on it. */
    const quad = (pts, fill, line) => {
      ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (line) { ctx.strokeStyle = line; ctx.lineWidth = 1.2; ctx.stroke(); }
    };
    function floor() {
      const xs = O.rooms.map((r) => r.x0).concat(O.rooms.map((r) => r.x1)), a = Math.min(...xs), b = Math.max(...xs);
      quad([[a, -1.7], [b, -1.7], [b, 1.7], [a, 1.7]].map(([x, z]) => proj(x, 0, z)), 'rgba(243,237,220,.03)');
      for (const r of [...O.rooms].sort((p, q) => proj(q.cx, 0, q.cz)[2] - proj(p.cx, 0, p.cz)[2])) {
        const on = r === active, back = r.row > 0 ? r.z1 : r.z0, front = r.row > 0 ? r.z0 : r.z1, hgt = 2.1;
        r.poly = [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]].map(([x, z]) => proj(x, 0, z));
        quad(r.poly, on ? 'rgba(200,242,58,.13)' : 'rgba(243,237,220,.055)', on ? 'rgba(200,242,58,.8)' : 'rgba(243,237,220,.22)');
        for (const w of [[r.x0, back, r.x1, back], [r.x0, front, r.x0, back], [r.x1, front, r.x1, back]]) {
          quad([proj(w[0], 0, w[1]), proj(w[2], 0, w[3]), proj(w[2], hgt, w[3]), proj(w[0], hgt, w[1])], on ? 'rgba(200,242,58,.07)' : 'rgba(243,237,220,.04)', on ? 'rgba(200,242,58,.45)' : 'rgba(243,237,220,.14)');
        }
      }
    }
    /* the names: each room's on its floor by the door, and the desks of the room you are in */
    function names(items) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(11,10,8,.9)';
      for (const r of O.rooms) {
        const p = r.row > 0 ? proj(r.cx, 2.75, r.z1) : proj(r.cx, 0, r.z0 - 1.3);   /* a sign over the far wall, or on the floor in front */
        ctx.font = `800 ${Math.max(13, Math.min(20, p[3] * 0.72))}px system-ui,sans-serif`; ctx.fillStyle = r === active ? '#c8f23a' : '#f3eddc';
        ctx.strokeText(r.name, p[0], p[1]); ctx.fillText(r.name, p[0], p[1]);
      }
      ctx.font = '600 12px system-ui,sans-serif'; ctx.fillStyle = '#f3eddc';
      for (const it of items) {
        const c = it.c;
        if (!c || !c.quiet || !c.tag) continue;
        const y = c.tag[1] + 20 + (c.low ? 15 : 0);
        ctx.strokeText(c.name, c.tag[0], y); ctx.fillText(c.name, c.tag[0], y);
      }
    }
    /* you walk: out of the room to the corridor, along it, in through the next door */
    function walk() {
      const y = O.you, to = y.path[0];
      if (!to) return;
      const dx = to[0] - y.x, dz = to[1] - y.z, d = Math.hypot(dx, dz), step = 0.42;
      if (d <= step) { y.x = to[0]; y.z = to[1]; y.path.shift(); } else { y.x += dx / d * step; y.z += dz / d * step; }
    }
    function enter(room) {
      active = room;
      cam = room ? { c: [room.cx + (W > 760 ? 1.6 : 0), 0.6, room.cz], zoom: 3 } : { c: [0, 2.6, 0], zoom: 1.55 };
      O.you.path = room ? [[O.you.x, 0], [room.cx - 3.2, 0], [room.cx - 3.2, room.row * 2.1]] : [[O.you.x, 0], [0, 0]];
      root.querySelectorAll('.sm-rooms button').forEach((b) => b.classList.toggle('on', b.dataset.room === (room ? room.name : '')));
    }
    function view(m) {
      if (m === mode) return;
      kept[mode] = { yaw, pitch, zoom, CENTER };
      mode = m; fan = []; fanPipes = []; sel = null; panel.style.display = 'none'; cam = null; hover = null;
      ({ yaw, pitch, zoom, CENTER } = kept[mode]);
      root.classList.toggle('office', mode === 'office');
      root.querySelectorAll('.sm-view button').forEach((b) => b.classList.toggle('on', b.dataset.view === mode));
      root.querySelector('.sm-hint').textContent = mode === 'office' ? 'click a room or use the arrow keys · Esc for the whole floor · drag to turn' : 'drag to turn · scroll to zoom · click anything';
    }
    const inside = (poly, x, y) => { let hit = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; } return hit; };
    const pick = (e) => {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, off = mode === 'office' ? {} : hid;
      let best = null;
      for (const c of scene().cubes.concat(fan)) if (c.sr && !off[c.layer] && c.kind !== 'you' && Math.hypot(c.sx - x, c.sy - y) < Math.max(9, c.sr) && (!best || c.depth < best.depth)) best = c;
      if (!best && mode === 'office') { const room = O.rooms.find((q) => q.poly && inside(q.poly, x, y)); if (room) best = room.boss; }
      return best;
    };
    /* A step opens into a ring of what it is built from, standing over it. A model lights
       a pipe to every step, on every platform, that uses it. */
    function spread(c) {
      fan = []; fanPipes = [];
      if (!c) return;
      if (c.kind === 'step') {
        const ids = c.data.step.from, n = ids.length, R = n === 1 ? 0 : n === 2 ? 1.4 : 2.3;
        ids.forEach((id, i) => {
          const p = S.parts[id] || { id, name: id, kind: 'own', risk: '?', licence: '?' }, a = (i / n) * Math.PI * 2 + 0.6;
          const sat = { kind: 'part', key: 'fan:' + id, fan: true, from: c, born: tick, name: String(p.name).replace(/ \(.*\)$/, ''), icon: PICON[p.kind] || 'box', c: riskCol(p), wire: p.risk === '?',
            label: true, layer: c.layer, data: p, what: p.what, s: 1.15, x: c.x, y: c.y, z: c.z, tx: c.x + Math.cos(a) * R, ty: c.y + 3.4, tz: c.z + Math.sin(a) * R };
          fan.push(sat); fanPipes.push({ a: c, b: sat, col: sat.c, w: 1.4, layer: c.layer });
        });
      } else if (c.kind === 'part') {
        for (const k of S.cubes) if (k.kind === 'step' && k.data.step.from.includes(c.data.id)) fanPipes.push({ a: c, b: k, col: c.c, w: 1.3, layer: 'models', flow: true });
      }
    }
    function select(c) {
      if (c && c.fan) {                                 /* a branch: go to the model itself when it is on the map */
        const real = S.cubes.find((k) => k.key === 'part:' + c.data.id);
        if (real && !hid.models) c = real;
      }
      if (c && c.room && c.room !== active) enter(c.room);
      if (!(c && c.fan)) spread(c);
      sel = c;
      if (!c) { panel.style.display = 'none'; return; }
      show();
    }
    /* the notes: what was written about the thing in the panel, and a box to write more */
    let notes = [], counts = {}, notesSay = '';
    const noteKey = (c) => (c.fan ? 'part:' + c.data.id : c.key);
    const ask = (body) => fetch('/api/ops/notes', body ? { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { credentials: 'same-origin' }).then((r) => r.json());
    const one = (n, go) => `<div class="sm-n ${n.kind === 'idea' ? 'idea' : ''}"${go ? ` data-go="${esc(n.cube)}"` : ''}><span dir="auto">${go ? `<small>${n.kind === 'idea' ? 'Idea' : 'Note'} · ${esc(n.name)}</small>` : ''}${esc(n.text)}</span><button data-done="${n.id}" title="Done" aria-label="Done">✓</button></div>`;
    function recount() {
      counts = {}; for (const n of notes) counts[n.cube] = (counts[n.cube] || 0) + 1;
      root.querySelector('.sm-all').textContent = 'Notes' + (notes.length ? ' ' + notes.length : '');
    }
    function wire() {
      panel.querySelector('.sm-x').onclick = () => select(null);
      panel.querySelectorAll('[data-done]').forEach((b) => { b.onclick = (e) => {
        e.stopPropagation();
        const id = Number(b.dataset.done);
        ask({ done: id }).then((r) => { if (!r.ok) return; notes = notes.filter((n) => n.id !== id); recount(); sel ? show() : all(); });
      }; });
      panel.querySelectorAll('[data-add]').forEach((b) => { b.onclick = () => {
        const box = panel.querySelector('textarea'), text = box.value.trim(), say = panel.querySelector('.sm-nerr');
        if (!text) { box.focus(); return; }
        ask({ cube: noteKey(sel), name: sel.kind === 'step' ? sel.data.step.name : sel.kind === 'team' ? sel.data.team : sel.name, kind: b.dataset.add, text })
          .then((r) => { if (!r.ok) { say.textContent = r.missing ? 'Notes are not switched on yet: the table is missing.' : 'Not saved. ' + (r.error || ''); return; } notes.unshift(r.note); recount(); show(); })
          .catch(() => { say.textContent = 'Not saved: the server did not answer.'; });
      }; });
      panel.querySelectorAll('[data-go]').forEach((el) => { el.onclick = () => {
        const key = el.dataset.go, here = scene().cubes.find((c) => c.key === key);
        if (!here) view(mode === 'office' ? 'map' : 'office');
        const c = scene().cubes.find((k) => k.key === key);
        if (c) { delete hid[c.layer]; root.querySelectorAll('.sm-layers button').forEach((b) => b.classList.toggle('off', !!hid[b.dataset.layer])); select(c); }
      }; });
    }
    function show() {
      const mine = notes.filter((n) => n.cube === noteKey(sel));
      panel.innerHTML = panelHtml(sel, S, v) + `<div class="sm-notes"><h4>Notes and ideas</h4>${mine.map((n) => one(n)).join('')}
        <textarea dir="auto" placeholder="Write a note or an idea about this"></textarea>
        <div class="sm-nb"><button data-add="note">Add note</button><button data-add="idea">Add idea</button></div><p class="sm-note sm-nerr">${esc(notesSay)}</p></div>`;
      panel.style.display = 'block'; wire();
    }
    function all() {                                    /* every open note, newest first; a line takes you to its thing */
      spread(null); sel = null;
      panel.innerHTML = `<button class="sm-x" aria-label="Close">×</button><h3>Notes and ideas</h3><p class="sm-sub">${notes.length ? notes.length + ' open. Click one to go to its thing.' : 'None yet. Click anything on the map and write one.'}</p>
        ${notes.map((n) => one(n, true)).join('')}<p class="sm-note">${esc(notesSay)}</p>`;
      panel.style.display = 'block'; wire();
    }
    root.querySelector('.sm-all').onclick = all;
    ask().then((r) => { notes = r.notes || []; notesSay = r.missing ? 'Notes are not switched on yet: the table is missing.' : ''; recount(); if (sel) show(); })
      .catch(() => { notesSay = 'Notes could not be read.'; });
    let down = null;
    cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false }; cv.setPointerCapture(e.pointerId); cv.classList.add('drag'); auto = false; });
    cv.addEventListener('pointermove', (e) => {
      if (down) {
        const dx = e.clientX - down.x, dy = e.clientY - down.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) down.moved = true;
        yaw = down.yaw + dx * 0.008; pitch = Math.max(0.05, Math.min(1.45, down.pitch + dy * 0.006));
        tip.style.display = 'none'; return;
      }
      hover = pick(e);
      if (hover) {
        const r = root.getBoundingClientRect();
        tip.textContent = hover.name + (hover.kind === 'step' ? ' · ' + PNAME[hover.data.platform] : hover.kind === 'area' ? ' · ' + hover.data.team.team : hover.kind === 'video' ? ' · film' : '');
        tip.style.display = 'block'; tip.style.left = Math.min(r.width - 180, e.clientX - r.left + 14) + 'px'; tip.style.top = (e.clientY - r.top + 14) + 'px';
      } else tip.style.display = 'none';
      cv.style.cursor = hover ? 'pointer' : '';
    });
    cv.addEventListener('pointerup', (e) => { cv.classList.remove('drag'); if (down && !down.moved) select(pick(e)); down = null; });
    cv.addEventListener('pointerleave', () => { hover = null; tip.style.display = 'none'; });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); auto = false; if (cam) cam.zoom = 0; zoom = Math.max(0.5, Math.min(3.2, zoom * (e.deltaY < 0 ? 1.08 : 0.93))); }, { passive: false });
    root.querySelectorAll('.sm-layers button').forEach((b) => { b.onclick = () => {
      const k = b.dataset.layer; hid[k] = !hid[k]; b.classList.toggle('off', !!hid[k]);
      if (sel && hid[sel.layer]) select(null);
    }; });
    root.querySelectorAll('.sm-view button').forEach((b) => { b.onclick = () => view(b.dataset.view); });
    root.querySelector('.sm-rooms').innerHTML = '<button data-room="" class="on">Whole floor</button>' + O.rooms.map((r) => `<button data-room="${esc(r.name)}">${esc(r.name)}</button>`).join('');
    root.querySelectorAll('.sm-rooms button').forEach((b) => { b.onclick = () => {
      const room = O.rooms.find((r) => r.name === b.dataset.room);
      if (room) select(room.boss); else { select(null); enter(null); }
    }; });
    root.addEventListener('keydown', (e) => {
      if (mode !== 'office' || /^(TEXTAREA|INPUT)$/.test(e.target.tagName)) return;
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (e.key === 'Escape') { select(null); enter(null); return; }
      if (!d) return;
      e.preventDefault();
      let to = O.rooms[0];
      if (active) {
        const row = d[1] ? d[1] : active.row, same = O.rooms.filter((r) => r.row === row);
        to = d[1] ? same.reduce((a, b) => (Math.abs(b.cx - active.cx) < Math.abs(a.cx - active.cx) ? b : a), same[0]) : same.find((r) => r.col === active.col + d[0]);
      }
      if (to) select(to.boss);
    });
    window.addEventListener('resize', size);
    size(); cancelAnimationFrame(raf); frame();
    return { select: (key) => select(scene().cubes.find((c) => c.key === key) || null), scene: S, view };
  }
  window.SnowstarMap = { html, mount };
})();
