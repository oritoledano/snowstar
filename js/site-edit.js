/* ═══════════ Site editor — text overrides, section visibility, markup notes ═══════════
   Loaded by BOTH sites. Two very different jobs share this file:

   1. HYDRATION (every visitor): fetch the owner's saved text overrides and
      apply them to [data-txt] elements; hide sections he switched off.
      Elements without an override keep their built-in copy — zero flicker.

   2. EDITOR (owner only): a floating pill offering
        · Texts — click any outlined text and type straight into the page
        · Draw & note — pencil strokes + numbered note pins, saved with the
          page so Claude can read them ("check my site notes") and do the work
        · Sections — show/hide whole sections
   Styles are injected here so both sites' stylesheets stay untouched. */
(function () {
  const PAGE = location.pathname.replace(/^\/(index.html)?$/, '/') || '/';

  /* A hidden section must also vanish from the menus: a numbered menu link to
     a display:none anchor is a dead click. Any nav link pointing at a hidden
     section's id is hidden with it, and the 01/02 numbering closes ranks so
     the menu never counts ghosts. Runs at hydration and again on every save. */
  function syncMenus(hiddenIds) {
    document.querySelectorAll('nav a[href^="#"]').forEach((a) => {
      const id = a.getAttribute('href').slice(1);
      a.style.display = hiddenIds.includes(id) ? 'none' : '';
    });
    renumberMenus();
  }

  /** 01/02/03 closes ranks so the menu never counts something it is not
   *  showing. Called by both the section sync and the property sync. */
  function renumberMenus() {
    /* Per panel, not per menu: each vertical's pages are their own 01, 02, 03. A menu with no
       rail (the artist pages' own, say) is still numbered as one list. */
    const boxes = [...document.querySelectorAll('.ss-pane')];
    document.querySelectorAll('nav').forEach((n) => { if (!n.dataset.ssRail) boxes.push(n); });
    boxes.forEach((nav) => {
      let n = 0;
      nav.querySelectorAll('a').forEach((a) => {
        const num = a.querySelector('i');
        if (!num || a.style.display === 'none') return;
        n += 1;
        num.textContent = String(n).padStart(2, '0');
      });
    });
  }

  /* ── properties: a vertical, hidden across the whole site ──────────────────
     Sections are per page and anchor-linked. A PROPERTY is a whole vertical —
     its own page, its teaser on the home page, and a link in every menu on
     every other page. The Sections panel could hide the teaser, but only on the
     page you happened to be standing on, and it cannot touch a link to another
     page at all: syncMenus matches a[href^="#"] and a product link is
     "snowstash.html". So taking Snowstash down meant five separate saves and
     still left every menu pointing at it.

     One switch, stored once under a site-wide key, applied on every page by the
     hydration every visitor already runs. Section and menu are separate because
     they answer different questions: "stop advertising this" and "stop showing
     this", and the owner may well want the first without the second. */
  /* One row per vertical. `role` is the word under its mark in the menu's rail (Studio,
     Catalog, Shop); `links` is what the rail opens beside it — written here so that ANY page
     can show ANY vertical's menu without loading it. The page you are actually on ignores
     this list and uses its own markup, so its wording, numbering and anchors stay the page's
     own. An href starting with # is relative to that vertical's page. */
  const PROPERTIES = [
    { id: 'snowstar',  label: 'Snowstar',  role: 'Studio',  page: 'index.html',
      lock: 'assets/rail-snowstar.png?v=3', lockW: 47, lockH: 63, product: true,
      links: [['Work', '#work'], ['Services', '#services'], ['Clients', '#clients'],
              ['About', '#about'], ['Contact', '#contact']] },
    { id: 'mutra',     label: 'Mutra',     role: 'Catalog', page: 'mutra.html',
      lock: 'assets/rail-mutra.png?v=3', lockW: 112, lockH: 63, product: true,
      links: [['Browse', '#catalog'], ['How licensing works', '#faq'],
              ['Submit music', '/artists.html'], ['Get in touch', '#contact']] },
    /* The shop. Its panel is the apps themselves (the two rows below), and a small crumb
       leads to /apps/ for anyone who wants to see the shop itself — no "All apps" row. */
    { id: 'apps',      label: 'Apps',      role: 'Shop',    page: 'apps/',
      lock: 'assets/rail-apps.png?v=3', lockW: 68, lockH: 63, product: true, group: true },
    { id: 'streamdaw', label: 'StreamDAW', page: 'streamdaw.html', dir: 'apps/',
      mark: 'assets/sdaw-word-trim.png?v=1',     product: true, under: 'apps' },
    { id: 'audioctor', label: 'Audioctor', page: 'audioctor.html', dir: 'apps/',
      mark: 'assets/audioctor-word-trim.png?v=1', product: true, under: 'apps' },
    { id: 'snowstash', label: 'Snowstash', role: 'Royalties', page: 'snowstash.html',
      lock: 'assets/rail-snowstash.png?v=3', lockW: 156, lockH: 63, product: true,
      links: [['Overview', '#hero'], ['How it works', '#how'], ['Run a check', '#cand']] },
    // Not a vertical of its own — the artists' door into Mutra, listed with Mutra's pages.
    { id: 'artists',   label: 'For artists', page: 'artists.html', ofVert: 'mutra' },
  ];
  const PROP_KEY = 'config.properties';

  /* ── look: size and air, in steps, never in pixels ────────────────────────
     Two things the owner asked for on 2026-11-16: make a text bigger or smaller,
     and give a block more room, without either one breaking on a phone.

     SIZE is a percentage on a <span class="se-fs"> wrapped round the block's own
     contents, so it rides in the saved HTML with the text and needs no CSS of its
     own (the editor's stylesheet is admin-only — a visitor never loads it). A
     percentage on font-size resolves against the PARENT, and the parent here is
     the block itself, whose size is whatever its clamp()/vw rule works out to at
     that viewport. So 125% is a quarter bigger at every width, and the authored
     responsive scale is still the thing doing the scaling.

     AIR is em of padding added above or below, stored per block in one row per
     page. padding, not margin, because padding ADDS to the margin the stylesheet
     already gave the block instead of replacing it: there is no breakpoint at
     which this can fight the CSS, and nothing responsive is ever frozen into a
     number. em, so the gap tracks the block's own responsive font-size. The one
     cost is a block with authored padding of its own (a table cell, a card),
     where the override replaces it — visible at once in the page, and one step
     back to 0 undoes it.

     Both are clamped to a fixed list of steps here AND again on the way in from
     the API, so a bad stored value can only ever mean "no override". */
  const LAYOUT_KEY = 'layout.' + PAGE;
  const FS_STEPS = [70, 80, 90, 100, 110, 125, 150, 175, 200];
  const SP_STEPS = [0, 0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4];
  let layout = {};          // data-txt key -> { t, b, c, f, w, a }
  let layout0 = '';         // what the server last said, for Discard
  const spStep = (n) => (SP_STEPS.includes(+n) ? +n : null);

  /* ── width and align, asked for on 2027-01-02 ───────────────────────────────
     WIDTH is a percentage of the block's own container, and it is allowed to go
     past it: over 100 the block grows BOTH ways and stays centred, because the
     same expression feeds the width and the margin —

         width:         min(N%, 96vw)
         margin-inline: calc((100% - min(N%, 96vw)) / 2)

     At N under 100 that margin is positive and the block narrows; over 100 it is
     negative and the block breaks out. One formula, no breakpoint, nothing frozen
     at the width it was measured at. 96vw rather than 100vw is deliberate: 100vw
     counts the scrollbar on a desktop and gives every page a sideways scroll.

     100 is NOT stored. It is the page's own width, so it means "no override" and
     the key is dropped — the same contract as Size's 100% and Air's 0.

     Two parents this cannot work on, both found by measuring the real page rather
     than by reasoning (2027-01-02, home page at 375):

       · a parent whose width DEPENDS on the child — a flex item, an inline-block,
         anything shrink-to-fit. The % margin resolves against a parent that the
         child's own growth is moving, so the box lands somewhere other than the
         arithmetic says. home.hero.cta-showreel measured 336 where 360 was due.
       · a parent of zero width (home.services.* sit in one). (0 - 360) / 2 is
         -180px of margin and the block leaves the screen to the left, where it
         makes no scrollbar and simply cannot be seen.

     So the step is applied, measured, and rolled back if the block left the
     viewport or did not land where the formula promised. whyNoWidth() refuses the
     two cheap cases up front so the control greys out instead of taking a click
     that does nothing, exactly as Air does on an inline block.

     ALIGN is plain text-align, in the same row. justify is the "distribution"
     asked for. Both are physical (left/right, not start/end) because that is what
     the buttons draw, and this site carries Hebrew as well as English. */
  const W_STEPS = [60, 70, 80, 90, 100, 115, 130, 150, 175, 'full'];
  const ALIGNS = ['left', 'center', 'right', 'justify'];
  /** 100 and anything off the list mean no override. 'full' is the screen. */
  const wStep = (v) => {
    if (v === 'full') return 'full';
    const n = +v;
    return W_STEPS.includes(n) && n !== 100 ? n : null;
  };
  const aStep = (v) => (ALIGNS.includes(String(v)) ? String(v) : null);
  /** The one expression that both the width and the margin are built from. */
  const wCss = (w) => (w === 'full' ? '96vw' : 'min(' + w + '%,96vw)');

  /* ── colour and font, asked for on 2026-11-17 ───────────────────────────────
     Both live in the same layout row as the air, and NOT in the block's saved
     HTML. Three reasons, and the first is the one that decides it:

     1. A block's `style` attribute is not part of its own innerHTML, which is
        all that /api/texts stores — so a colour set on the block itself could
        never be saved. The alternative is a wrapper <span> like the one Size
        uses, and then Size's span and this one have to agree about which wraps
        which on every re-wrap. One row, keyed the same way as the air, has no
        such order to get wrong.
     2. It works on a block that contains other blocks. Size is refused there
        (a span cannot wrap block-level children) but colour and font simply
        inherit, so a whole section can be recoloured in one click.
     3. Nothing is ever written into the text, so a colour change cannot make
        the dirty-compare think the words changed.

     What is stored is validated both ways: a colour is six hex digits or it is
     nothing, and a font is an ID FROM THE TABLE BELOW or it is nothing. The
     font's stack and its stylesheet URL are only ever read from this table, so
     no stored string ever reaches a `style` property or a URL. */
  const COLOR_RE = /^#[0-9a-f]{6}$/;
  const cStep = (v) => (typeof v === 'string' && COLOR_RE.test(v.toLowerCase()) ? v.toLowerCase() : null);

  /* The site's own library — every family already used somewhere on
     snowstar.company, so a block can only ever be set in a face the site
     already owns. `g` is the Google Fonts query; Commit Mono is self-hosted
     (assets/fonts/commit-mono.woff2, MIT) and carries `face` instead. */
  const FONTS = [
    { id: 'inter',     label: 'Inter',            stack: '"Inter",system-ui,sans-serif',               g: 'Inter:wght@400;500;600;700' },
    { id: 'sora',      label: 'Sora',             stack: '"Sora",system-ui,sans-serif',                g: 'Sora:wght@400;500;600;700;800' },
    { id: 'anton',     label: 'Anton',            stack: '"Anton",Impact,sans-serif',                  g: 'Anton' },
    { id: 'fraunces',  label: 'Fraunces',         stack: '"Fraunces",Georgia,serif',                   g: 'Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;0,9..144,900;1,9..144,500' },
    { id: 'grotesk',   label: 'Space Grotesk',    stack: '"Space Grotesk",system-ui,sans-serif',       g: 'Space+Grotesk:wght@400;500;600;700' },
    { id: 'unbounded', label: 'Unbounded',        stack: '"Unbounded",system-ui,sans-serif',           g: 'Unbounded:wght@500;700;800' },
    { id: 'oswald',    label: 'Oswald',           stack: '"Oswald",Impact,sans-serif',                 g: 'Oswald:wght@400;500;600' },
    { id: 'barlow',    label: 'Barlow Condensed', stack: '"Barlow Condensed",Impact,sans-serif',       g: 'Barlow+Condensed:wght@500;600;700' },
    { id: 'marker',    label: 'Permanent Marker', stack: '"Permanent Marker",cursive',                 g: 'Permanent+Marker' },
    { id: 'plex',      label: 'IBM Plex Mono',    stack: '"IBM Plex Mono",ui-monospace,monospace',     g: 'IBM+Plex+Mono:wght@400;500' },
    { id: 'commit',    label: 'Commit Mono',      stack: '"Commit Mono",ui-monospace,monospace',       face: '/assets/fonts/commit-mono.woff2' },
  ];
  const fontOf = (id) => FONTS.find((f) => f.id === id) || null;
  /* The quick colours are the design system's TOKENS, not the hex they happen to
     be right now. The site has three skins and a light/dark toggle (css/skins.css,
     js/mutra-skin.js), all of them redefining --text, --muted, --dim, --coral and
     --amber; a stored #eef3fb picked in the dark is 1.0:1 against bone-light's
     #f7f4ee and the admin never sees it, because the toggle is the visitor's. A
     token flips with the page. Each carries the studio stylesheet's own value as
     the fallback, for the pages that never load skins.css.
     The picker and the eyedropper still store an absolute hex — that is what they
     are for, and a colour chosen off a photo has no token to be. */
  const TOKENS = [
    { id: 'text',   label: 'Text',   css: 'var(--text,#eef3fb)' },
    { id: 'muted',  label: 'Muted',  css: 'var(--muted,#93a0b8)' },
    { id: 'dim',    label: 'Dim',    css: 'var(--dim,#7d786f)' },
    { id: 'accent', label: 'Accent', css: 'var(--coral,var(--ice,#e0b48b))' },
    { id: 'warm',   label: 'Warm',   css: 'var(--amber,#d9744a)' },
  ];
  const tokenOf = (v) => TOKENS.find((t) => t.id === v) || null;
  /** A stored colour is either a token id or six hex digits. Anything else is nothing. */
  const colorCss = (v) => { const t = tokenOf(v); return t ? t.css : cStep(v); };

  /* A page loads only the fonts its own markup needs, so a block set in a face
     that page never asked for would quietly fall back to the stack's second
     name. This adds the stylesheet the moment the face is actually used — on
     hydration for every visitor, and in the editor as soon as it is picked. */
  const fontsOn = new Set();
  function ensureFont(id) {
    const f = fontOf(id);
    if (!f || fontsOn.has(id)) return;
    fontsOn.add(id);
    if (f.g) {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=' + f.g + '&display=swap';
      document.head.appendChild(l);
    } else if (f.face) {
      const st = document.createElement('style');
      st.textContent = '@font-face{font-family:"' + f.label + '";src:url("' + f.face +
        '") format("woff2");font-weight:400;font-style:normal;font-display:swap}';
      document.head.appendChild(st);
    }
  }

  /* ── the look is ONE generated stylesheet, never an element's style attribute ──
     Written this way on 2026-11-17 after review, for two reasons that each cost a
     visitor-facing bug when the look was painted inline:

     1. `el.style.color = ''` does not mean "leave it alone". It REMOVES that
        declaration from the element's own style attribute — the same place the
        page's markup keeps its authored colour. artists.html:433 and :440,
        contact.html:52, snowstash.html:569-570 and two streamdaw pages all carry
        one. So a row of the only shape that existed before colour and font — air
        only, {t}/{b} — deleted its block's colour for every visitor, and the one
        control that looked like the undo ("× back to the page's own colour") was
        what did it. The padding half of that had been live since Air shipped.
     2. A block's style attribute is not part of its own innerHTML, but it IS part
        of its keyed PARENT's. autoKeys keys a <li> and the <a> inside it on
        purpose, so colouring the <a> made the untouched <li> count as dirty and
        stored the child's inline style inside the parent's text row — which then
        freezes that sentence against every future edit to the HTML. The same
        shape as the contenteditable leak found on 2026-11-16.

     A stylesheet touches no attribute, so neither can happen, and Discard is a
     re-render rather than a list of properties to put back.

     Two things the rules need. The selector is built ONLY from keys matching the
     shape the API itself enforces on a row key, so nothing stored can close the
     bracket and write CSS of its own. And they carry !important with a doubled
     attribute selector, because what they override may be !important already:
     .service-tags and .about-locales are, on five keyed blocks of the home page,
     where an inline colour was silently doing nothing at all. */
  const KEY_OK = /^[a-z0-9][a-z0-9./-]{1,80}$/;
  let lookSheet = null;
  /** Rebuilt whole, every time: on hydration for everyone, and on every step and
   *  every Discard in the editor. Each value goes through its own validator, so a
   *  row stored wrong — or truncated — can only ever mean "no override". */
  function renderLook(map) {
    const out = [];
    for (const [key, v] of Object.entries(map || {})) {
      if (!KEY_OK.test(key) || !v || typeof v !== 'object') continue;
      const d = [];
      const t = spStep(v.t), b = spStep(v.b);
      if (t) d.push('padding-top:' + t + 'em!important');
      if (b) d.push('padding-bottom:' + b + 'em!important');
      const c = colorCss(v.c);
      if (c) d.push('color:' + c + '!important');
      const f = fontOf(v.f);
      if (f) { d.push('font-family:' + f.stack + '!important'); ensureFont(f.id); }
      const w = wStep(v.w);
      if (w) {
        const W = wCss(w);
        /* max-width has to go too: a container with its own max-width would cap
           the breakout and the margin would then centre a box that never grew. */
        d.push('width:' + W + '!important', 'max-width:none!important',
               'margin-inline:calc((100% - ' + W + ')/2)!important');
      }
      const a = aStep(v.a);
      if (a) d.push('text-align:' + a + '!important');
      if (d.length) out.push('[data-txt="' + key + '"][data-txt]{' + d.join(';') + '}');
    }
    if (!lookSheet) {
      if (!out.length) return;
      lookSheet = document.createElement('style');
      lookSheet.id = 'se-look';
      document.head.appendChild(lookSheet);
    }
    lookSheet.textContent = out.join('\n');
  }

  /* A span round block-level children would be invalid markup and would drag those
     children's own sizes with it, so only a leaf text block can be scaled. */
  const BLOCKISH = 'p,div,section,article,aside,header,footer,nav,form,table,figure,ul,ol,li,h1,h2,h3,h4,h5,h6';
  const canSize = (el) => !el.querySelector(BLOCKISH);
  /* Vertical padding on a non-replaced `display:inline` box paints but adds no layout space,
     so Air on one of those does nothing at all — and autoKeys does key inline blocks (a,
     button, label, and any span it reaches). The control is disabled there rather than left
     to click with no effect. inline-block and inline-flex do honour padding, so only exactly
     `inline` is refused. */
  const canAir = (el) => { try { return getComputedStyle(el).display !== 'inline'; } catch { return true } };

  /* The two parents Width cannot be built on, refused before the click rather than
     after it. Everything else is caught by measuring the result — see widthTo(). */
  function whyNoWidth(el) {
    if (!el) return 'Nothing is selected';
    try {
      if (getComputedStyle(el).display === 'inline') return 'This block is inline — width does not apply to it';
      const p = el.parentElement;
      if (!p) return 'This block has no container to measure against';
      if (p.getBoundingClientRect().width < 1) return 'The box around this block has no width of its own to work from';
    } catch { /* measuring failed: let the measured rollback be the guard */ }
    return '';
  }

  const sizeOf = (el) => {
    const s = el.querySelector('span.se-fs');
    const n = s ? parseFloat(s.style.fontSize) : 100;
    return FS_STEPS.includes(n) ? n : 100;
  };
  /** Idempotent: every existing wrapper is unwrapped first, so stepping twice
   *  cannot nest two spans and multiply the scale. */
  function setSize(el, pct) {
    el.querySelectorAll('span.se-fs').forEach((s) => {
      while (s.firstChild) s.parentNode.insertBefore(s.firstChild, s);
      s.remove();
    });
    el.normalize();
    if (pct === 100 || !FS_STEPS.includes(pct)) return;
    const s = document.createElement('span');
    s.className = 'se-fs';
    s.style.fontSize = pct + '%';
    while (el.firstChild) s.appendChild(el.firstChild);
    el.appendChild(s);
  }

  /** Is this page the property's own page? */
  function isCurrent(p) {
    const path = location.pathname;
    const own = '/' + (p.dir || '') + p.page;
    // a directory page and its index.html are the same page
    if (p.page.endsWith('/')) return path === own || path === own + 'index.html';
    // and only the site root is the Snowstar page: /apps/index.html is not
    if (p.page === 'index.html') return path === '/' || path === '/index.html';
    return path.endsWith('/' + p.page) || path === own;
  }

  /** Does this href point at that property's page? Matches 'snowstash.html',
   *  '/snowstash.html', '../snowstash.html' and 'apps/streamdaw.html' alike,
   *  and tolerates a query or a hash on the end. */
  function pointsAt(href, page) {
    const bare = String(href || '').split('?')[0].split('#')[0];
    return bare.endsWith(page);
  }

  /* ── the Products block, from one list ─────────────────────────────────────
     It was written by hand in seven files, which is why it had already drifted:
     every page listed itself except the home page, which left Snowstar out
     entirely. Adding a vertical meant seven edits and remembering all seven.

     The decision this settles: every vertical is listed on every page,
     INCLUDING the one you are on, where it is marked and made inert rather than
     removed. A menu that changes shape per page is a worse map of a business
     than one that always shows the same rooms and greys out the one you are
     standing in — and it is the behaviour three of the four pages already had.

     Hidden verticals are the same rule from the other side: a vertical switched
     off in the menu loses its row everywhere, its own page included. Static
     markup stays as the no-JS baseline; this only corrects it. */
  /* ── the menu: a rail of verticals, a panel of pages ───────────────────────
     Ori, 2026-10-23, with Waves' menu as the reference: "clicking a vertical shows that
     vertical's menu beside it". So the Products list is gone. In its place the rail carries
     one button per vertical — its mark, and the word for what it is — and beside it stands
     that vertical's own pages. Pressing a vertical shows what is inside it; it does not take
     you there. The links do that.

     The page you are on keeps ITS OWN markup as its panel, so the wording, the numbering and
     the anchors are the page's, not a copy of them here. Every other vertical's panel is
     built from PROPERTIES.links. With no JavaScript the static list in the markup is what
     shows, which is why it stays in all nine pages. */

  const ROOT_OF = { mutra: ['/mutra.html', '/artists.html', '/artist.html'] };

  /** Which vertical does this page belong to? */
  function vertHere() {
    const path = location.pathname;
    if (path.startsWith('/apps/')) return 'apps';
    if (ROOT_OF.mutra.some((x) => path === x || path.endsWith(x))) return 'mutra';
    if (path.endsWith('/snowstash.html')) return 'snowstash';
    return 'snowstar';
  }

  /** The mark, or the label set in the menu's own type when a vertical has no wordmark. */
  /* One baked image per vertical: the mark and the word under it are a single PNG, so their
     relationship is fixed, it is the same on every page whatever that page's fonts are, and
     there is no text in the rail to select, re-flow or mis-set. Drawn at 4x in
     scratchpad/lock/make.js, shown at a quarter of that. The art is white, so a light menu
     inverts it — dressRail decides that from the menu's own background. */
  function vertFace(p) {
    if (!p.lock) return `<span class="ss-name">${p.label}</span>`;
    return `<img class="ss-lock" src="/${p.lock}" alt="${p.label}"`
      + ` width="${p.lockW}" height="${p.lockH}" style="--w:${p.lockW}px">`;
  }

  /** '#faq' on the vertical's page, '/artists.html' as it stands, from any depth. */
  function hrefIn(p, href, onIt) {
    if (!href.startsWith('#')) return href;
    return onIt ? href : '/' + (p.dir || '') + p.page + href;
  }

  function buildMenu(hidden) {
    const here = vertHere();
    const verts = PROPERTIES.filter((p) => p.product && !p.under && !(hidden[p.id] || {}).menu);
    const kids = (id) => PROPERTIES.filter((p) => p.under === id && !(hidden[p.id] || {}).menu);

    document.querySelectorAll('nav').forEach((nav) => {
      const div = [...nav.children].find((n) => n.classList && n.classList.contains('menu-div'));
      if (!div || nav.dataset.ssRail) return;        // not a menu, or already built
      nav.dataset.ssRail = '1';
      if (nav.parentElement) nav.parentElement.dataset.ssMenu = '1';

      // the page's own links are everything before the divider; the old product list goes
      const own = [];
      for (let n = nav.firstElementChild; n && n !== div; ) {
        const next = n.nextElementSibling;
        if (n.tagName === 'A') own.push(n);
        n = next;
      }
      for (let n = div; n; ) { const next = n.nextElementSibling; n.remove(); n = next; }

      const rail = document.createElement('div');
      rail.className = 'ss-rail';
      rail.setAttribute('aria-label', 'Snowstar');
      const panes = document.createElement('div');
      panes.className = 'ss-panes';

      verts.forEach((p) => {
        const onIt = p.id === here;
        /* A link, not a button: hovering shows what is inside the vertical, pressing it goes
           to the vertical's own page — apple.com's rule, which is what Ori asked for. */
        const tab = document.createElement('a');
        tab.className = 'ss-vert' + (onIt ? ' ss-at on' : '');
        tab.href = '/' + (p.dir || '') + p.page;
        tab.dataset.vert = p.id;
        if (onIt) tab.setAttribute('aria-current', 'page');
        tab.innerHTML = vertFace(p) + (onIt ? '<i class="ss-dot" aria-hidden="true"></i>' : '');
        rail.appendChild(tab);

        const pane = document.createElement('div');
        pane.className = 'ss-pane';
        pane.dataset.vert = p.id;
        if (!onIt) pane.hidden = true;
        /* No heading inside the panel: the rail already says which vertical this is, and the
           name of it is a link in the rail rather than a line of type in here. */

        if (onIt && own.length) {
          own.forEach((a) => pane.appendChild(a));   // the page's own, moved across
        } else if (p.group) {
          kids(p.id).forEach((k) => {                // the shop: the apps themselves
            const a = document.createElement('a');
            a.href = '/' + (k.dir || '') + k.page;
            a.innerHTML = `<i></i><span class="lbl">${k.label}</span>`;
            a.classList.toggle('now', isCurrent(k));
            pane.appendChild(a);
          });
        } else {
          (p.links || []).forEach(([label, href]) => {
            const a = document.createElement('a');
            a.href = hrefIn(p, href, false);
            a.innerHTML = `<i></i><span class="lbl">${label}</span>`;
            pane.appendChild(a);
          });
        }
        panes.appendChild(pane);
      });

      nav.classList.add('ss-doors');
      nav.append(rail, panes);
      dressRail(nav);

      const show = (id) => {
        rail.querySelectorAll('.ss-vert').forEach((t) => t.classList.toggle('on', t.dataset.vert === id));
        panes.querySelectorAll('.ss-pane').forEach((x) => { x.hidden = x.dataset.vert !== id; });
        renumberMenus();
      };
      const over = (e) => { const t = e.target.closest('.ss-vert'); if (t) show(t.dataset.vert); };
      rail.addEventListener('mouseover', over);
      rail.addEventListener('focusin', over);
      /* With a mouse the panel is already open by the time the click lands, so the link goes
         where it says. With a finger there is no hover, so the first tap opens it and the
         second one goes — one rule covering both. */
      rail.addEventListener('click', (e) => {
        const t = e.target.closest('.ss-vert');
        if (t && !t.classList.contains('on')) { e.preventDefault(); show(t.dataset.vert); }
      });
    });
  }

  /* The rail's own type: a menu row's size lives on each page's own selector (.menu-nav a,
     .mmenu-nav a, .menu nav a, .sd-menu a), which a <button> matches in none of the six
     stylesheets. So the row's computed type is copied onto the rail, and every em inside it
     — the role word, the crumb, the wordmark slot — is measured against that. */
  /** White art on a light menu would vanish, so the rail asks the menu what colour it is. */
  function inkOrSnow(nav) {
    for (let el = nav; el && el !== document.documentElement; el = el.parentElement) {
      const bg = getComputedStyle(el).backgroundColor;
      const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(bg);
      if (!m || (m[4] !== undefined && +m[4] < 0.5)) continue;
      const lum = (0.2126 * +m[1] + 0.7152 * +m[2] + 0.0722 * +m[3]) / 255;
      return lum > 0.55 ? 'ink' : 'snow';
    }
    return 'snow';
  }

  function dressRail(nav) {
    const kin = nav.querySelector('.ss-pane a');
    if (!kin) return;
    const c = getComputedStyle(kin);
    nav.style.setProperty('--ss-row', `${c.fontStyle} ${c.fontWeight} ${c.fontSize}/${c.lineHeight} ${c.fontFamily}`);
    nav.style.setProperty('--ss-size', c.fontSize);
    nav.style.setProperty('--ss-track', c.letterSpacing === 'normal' ? '0' : c.letterSpacing);
    nav.style.setProperty('--ss-case', c.textTransform);
    nav.classList.toggle('ss-ink', inkOrSnow(nav) === 'ink');
  }

  /* ── the menu footer, from one definition ──────────────────────────────────
     Only the home page carried the contact block. Mutra, the artist pages and
     the dashboard had an email and a one-line note; Snowstash had a single
     line; StreamDAW had no footer at all. So "how do I reach these people"
     had a different answer depending on which door you came through.

     One block now, rendered into whatever footer each menu already has — or
     into a footer created for the menu that had none. The currency toggle
     rides here too rather than in the nav bar, which is where it was asked to
     go and also where it belongs: it is a preference, not a destination, and
     the nav bar is for destinations. */
  const CONTACT = {
    mail: 'hello@snowstar.company',
    tel: [['Israel', '+972.54.449.8389'], ['US', '+1.847.440.4615']],
    social: [
      ['Vimeo', 'https://vimeo.com/snowstarcompany',
       'M23.977 6.416c-.105 2.338-1.739 5.543-4.894 9.609-3.268 4.247-6.026 6.37-8.29 6.37-1.409 0-2.578-1.294-3.553-3.881L5.322 11.4C4.603 8.816 3.834 7.522 3.01 7.522c-.179 0-.806.378-1.881 1.132L0 7.197a315.065 315.065 0 0 0 3.501-3.128C5.08 2.701 6.266 1.984 7.055 1.91c1.867-.18 3.016 1.1 3.447 3.838.465 2.953.789 4.789.971 5.507.539 2.45 1.131 3.674 1.776 3.674.502 0 1.256-.796 2.265-2.385 1.004-1.589 1.54-2.797 1.612-3.628.144-1.371-.395-2.061-1.614-2.061-.574 0-1.167.121-1.777.391 1.186-3.868 3.434-5.757 6.762-5.637 2.473.06 3.628 1.664 3.48 4.807z'],
      ['Instagram', 'https://www.instagram.com/snowstar.company',
       'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0 5.838a5.999 5.999 0 1 0 0 11.998 5.999 5.999 0 0 0 0-11.998zm0 9.896a3.897 3.897 0 1 1 0-7.794 3.897 3.897 0 0 1 0 7.794zm6.24-11.3a1.402 1.402 0 1 0 0 2.804 1.402 1.402 0 0 0 0-2.804z'],
      ['Facebook', 'https://www.facebook.com/snowstar.company',
       'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z'],
    ],
  };

  function footHtml() {
    return `<a class="ss-mail" href="mailto:${CONTACT.mail}">${CONTACT.mail}</a>
      <div class="ss-tel">${CONTACT.tel.map(([k, v]) =>
        `<span>${k}&nbsp;<a href="tel:${v.replace(/[^+\d]/g, '')}">${v}</a></span>`).join('<i>&middot;</i>')}</div>
      <div class="ss-row">
        <div class="ss-soc">${CONTACT.social.map(([name, href, d]) =>
          `<a href="${href}" target="_blank" rel="noopener" aria-label="${name}"><svg viewBox="0 0 24 24"
             width="20" height="20"><path fill="currentColor" d="${d}"/></svg></a>`).join('')}</div>
        <span class="ss-cur" data-currency-switcher aria-label="Currency"></span>
      </div>`;
  }

  function syncMenuFoot() {
    document.querySelectorAll('nav').forEach((nav) => {
      // only the real menus — the ones the rail was built into (buildMenu marks them)
      if (!nav.dataset.ssRail) return;
      const menu = nav.parentElement;
      if (!menu) return;
      let foot = menu.querySelector('[class*="menu-foot"], .ss-foot');
      if (!foot) {
        // StreamDAW's menu had no footer at all
        foot = document.createElement('div');
        foot.className = 'ss-foot';
        menu.appendChild(foot);
      }
      foot.classList.add('ss-foot');
      foot.innerHTML = footHtml();
      /* StreamDAW had already moved a switcher into its own menu before this
         existed, so without this the menu would end up with two. Exactly one,
         and it is the one in the canonical footer. */
      menu.querySelectorAll('[data-currency-switcher]').forEach((el) => {
        if (!foot.contains(el)) (el.closest('.menu-cur') || el).remove();
      });
      const cur = foot.querySelector('[data-currency-switcher]');
      /* money.js mounts at DOMContentLoaded and this runs after a fetch, so the
         switcher it is looking for does not exist yet when it looks. Mount it
         here instead; Money.mount is idempotent. */
      if (cur && window.Money) window.Money.mount(cur);
    });
  }

  /* Injected rather than added to four stylesheets, two of which live inside
     their own page. Everything inherits colour, so one block serves a night
     menu and a paper one. No flash to worry about: a menu footer is only ever
     seen after somebody opens the menu. */
  /* The one door's own styling, injected for the same reason the footer's is: the Products
     block appears in six stylesheets, two of them inside their own page. The rows inside a
     group are still <a> inside the menu's container, so every page's own type, colour and
     hover already reach them — only the disclosure itself needs dressing, and it inherits
     colour so one block serves a night menu and a paper one. */
  /* The rail's own styling, injected for the same reason the footer's is: the menu appears in
     six stylesheets, two of them inside their own page. Everything here inherits colour and
     type from the menu it lands in — one block serves a night menu and a paper one — and the
     links inside a panel are still <a> inside that menu's container, so each page's own row
     styling reaches them untouched. */
  function railCss() {
    if (document.getElementById('ss-rail-css')) return;
    /* the menu's own two faces, so every page's menu is set the same whatever that page
       otherwise loads (Anton for the pages, Barlow Condensed for their numbers) */
    const pre = document.createElement('link');
    pre.rel = 'preconnect'; pre.href = 'https://fonts.gstatic.com'; pre.crossOrigin = '';
    const f = document.createElement('link');
    f.rel = 'stylesheet';
    f.href = 'https://fonts.googleapis.com/css2?family=Anton&family=Barlow+Condensed:wght@700&display=swap';
    document.head.append(pre, f);
    const st = document.createElement('style');
    st.id = 'ss-rail-css';
    st.textContent = `
      /* A row across the top, a panel underneath. Every vertical sits in a cell of the same
         width, so nothing moves when another one opens, and the row and the pages below share
         one left edge and one centre. No rules, no bars, no plates: what is open is lit, and
         the page you are on keeps a dot. */
      .ss-doors.ss-doors{display:flex;flex-direction:column;align-items:stretch;gap:0;
        width:100%;max-width:min(920px,100%);margin:0 auto}
      .ss-rail{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);
        width:100%;gap:0;padding:0;margin:0;border:0;justify-items:center}
      .ss-doors .ss-rail .ss-vert{display:flex;flex-direction:column;align-items:center;
        justify-content:flex-end;gap:0;position:relative;width:100%;min-width:0;max-width:none;
        min-height:0;padding:4px 2px 15px;margin:0;border:0;border-radius:0;background:none;
        box-shadow:none;cursor:pointer;color:inherit;text-align:center;opacity:.62;
        text-decoration:none;text-transform:none;letter-spacing:normal;outline:none;
        transform:none;transition:opacity .25s ease}
      .ss-doors .ss-rail .ss-vert:hover{opacity:.9;background:none;transform:none}
      .ss-doors .ss-rail .ss-vert.on{opacity:1}
      .ss-doors .ss-rail .ss-vert:focus-visible{outline:2px solid currentColor;outline-offset:1px}
      /* the mark and its word are one image, centred: fixed, and nothing to re-flow */
      .ss-doors .ss-rail .ss-vert img.ss-lock{display:block;height:auto;width:var(--w);
        max-width:100%;filter:none}
      .ss-doors.ss-ink .ss-rail .ss-vert img.ss-lock{filter:invert(1)}
      .ss-doors .ss-rail .ss-name{display:block;font-size:19px;line-height:1}
      /* the page you are actually on, marked without a line */
      .ss-doors .ss-rail .ss-vert .ss-dot{position:absolute;left:50%;bottom:5px;width:4px;height:4px;
        margin-left:-2px;border-radius:50%;background:currentColor;opacity:.8}
      .ss-panes{width:100%;padding:clamp(26px,3.2vw,44px) 0 0}
      .ss-pane{display:flex;flex-direction:column;gap:clamp(2px,.5vw,8px)}
      .ss-pane[hidden]{display:none}
      /* One face for the pages, on every page: a menu row used to be set in whatever display
         font that page happened to load, so Apps read differently from Mutra and from the
         studio. Three selectors deep, because each page styles its own menu links. */
      .ss-doors .ss-panes .ss-pane a{display:flex;align-items:baseline;gap:clamp(10px,1.2vw,18px);
        width:max-content;max-width:100%;min-height:0;padding:0;margin:0;border:0;border-radius:0;
        background:none;box-shadow:none;transform:none;
        font-family:Anton,"Arial Narrow",Impact,sans-serif;font-weight:400;font-style:normal;
        font-size:clamp(26px,3.8vw,48px);line-height:1.12;letter-spacing:.012em;
        text-transform:uppercase;text-decoration:none;color:inherit;opacity:.88;
        transition:opacity .2s ease,transform .25s ease}
      .ss-doors .ss-panes .ss-pane a:hover{opacity:1;transform:translateX(5px);background:none}
      .ss-doors .ss-panes .ss-pane a.now{opacity:.42}
      .ss-doors .ss-panes .ss-pane a i{font-style:normal;font-weight:700;line-height:1;flex:none;
        font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-size:.26em;
        letter-spacing:.2em;opacity:.5;min-width:2.6em;color:inherit}
      .ss-doors .ss-panes .ss-pane a .lbl{display:block;transform:none}
      /* a phone: two by two, so nothing is cut and nothing moves */
      @media (max-width:640px){
        .ss-rail{grid-auto-flow:row;grid-template-columns:repeat(2,minmax(0,1fr));
          grid-auto-columns:auto;gap:2px 8px}
        .ss-doors .ss-rail .ss-vert{padding:8px 2px 14px}
        .ss-panes{padding-top:20px}
      }
    `;
    document.head.appendChild(st);
  }

  function footCss() {
    if (document.getElementById('ss-foot-css')) return;
    const st = document.createElement('style');
    st.id = 'ss-foot-css';
    st.textContent = `
      .ss-foot{display:flex;flex-direction:column;align-items:flex-start;gap:12px;margin-top:auto}
      /* Every one of these menus styles its links by container — .sd-menu a,
         .st-menu a — at display size and uppercase, and this footer lives
         inside those containers. Without an explicit reset the phone numbers
         came out set at 3.2rem. Two classes deep so it outranks them rather
         than relying on being injected last. */
      .ss-foot a{font:inherit;font-size:inherit;letter-spacing:inherit;
        text-transform:none;line-height:1.35;display:inline;color:inherit;text-decoration:none}
      .ss-foot a.ss-mail{font-size:clamp(.98rem,2vw,1.3rem);font-weight:600;
        border-bottom:1px solid currentColor;padding-bottom:2px;line-height:1.2}
      .ss-foot .ss-tel{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:.76rem;
        letter-spacing:.09em;text-transform:uppercase;opacity:.62;line-height:1.4}
      .ss-foot .ss-tel a{font-size:inherit;letter-spacing:inherit;text-transform:inherit}
      .ss-foot .ss-tel a:hover{text-decoration:underline}
      .ss-tel i{font-style:normal;opacity:.5}
      .ss-row{display:flex;align-items:center;gap:18px;flex-wrap:wrap;width:100%}
      .ss-soc{display:flex;gap:14px}
      .ss-foot .ss-soc a{color:inherit;opacity:.55;transition:opacity .2s,transform .2s;display:block;
        font-size:0;border:0;padding:0}
      .ss-soc a:hover{opacity:1;transform:translateY(-2px)}
      .ss-cur{margin-left:auto}
      .ss-cur .cur-btn{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;
        border:1px solid color-mix(in srgb,currentColor 32%,transparent);background:none;
        color:inherit;font:600 .95rem/1 inherit;cursor:pointer;padding:0 0 1px;transition:.2s}
      .ss-cur .cur-btn:hover{border-color:currentColor}
    `;
    document.head.appendChild(st);
  }

  function applyProperties(state) {
    if (!state) return;
    PROPERTIES.forEach((p) => {
      const s = state[p.id] || {};
      if (s.section) {
        const el = document.getElementById(p.id);
        if (el) el.style.display = 'none';
      }
      if (s.menu) {
        /* Menus only, not every link in the page body. "Hide it from the menu"
           is about how the site advertises itself; a link inside an article is
           a sentence, and removing words from sentences is the Remove row tool
           doing a different job. */
        document.querySelectorAll('nav a[href], #mmenu a[href], .mmenu a[href]').forEach((a) => {
          if (pointsAt(a.getAttribute('href'), p.page)) a.style.display = 'none';
        });
      }
    });
    renumberMenus();
  }

  /* The two injected stylesheets go in before anything is fetched. They used to ride on the
     /api/texts promise, which left a window — first paint to the network settling — where the
     static menu door showed a browser's own disclosure triangle and a 16px label, and the
     contact block had no styling at all. Neither block depends on the answer. */
  /* Both of these are for the menu buildMenu() assembles, and buildMenu only ever runs on a
     nav that has a .menu-div child — 16 of the 25 pages. On the others they injected a
     stylesheet matching nothing plus two Google Fonts requests for Anton and Barlow
     Condensed, which nothing on such a page asks for. That was harmless until 2026-11-16,
     when this file started loading on pages with no menu at all so that their copy could be
     edited; dead weight on those pages is the thing to avoid, not to inherit. */
  if (document.querySelector('nav > .menu-div')) {
    footCss();
    railCss();
  }

  /* ── auto keys (2026-10-29): every text editable without naming it in the HTML ──
     A page whose <main> carries data-autotxt (the StreamDAW pages) gets a key on each text block that has
     none: "auto.<page>.<hash of its built-in words>". A key made from the words, not the block's place, so
     moving a block keeps its edit, and rewriting the built-in words starts it clean (the old edit was for
     other words). Blocks the page's own scripts fill or price (an id, data-usd/data-ils, a form field)
     are left alone: an edit there would freeze a live number. Runs before the texts are applied. */
  (function autoKeys() {
    const main = document.querySelector('main[data-autotxt]');
    if (!main) return;
    const BLOCK = 'p,h1,h2,h3,h4,h5,h6,li,figcaption,summary,dt,dd,td,th,blockquote,a,button,label';
    const LIVE = '[data-txt],[data-usd],[data-ils],[data-cur],[id],input,select,textarea,video,canvas,script';
    const slug = PAGE.toLowerCase().replace(/\.html$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(-40) || 'home';
    const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
    const seen = new Map();
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    const picked = new Set();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.nodeValue.trim()) continue;
      const p = n.parentElement;
      if (!p || p.closest('svg,script,style,[data-txt],[contenteditable]')) continue;
      const el = p.closest(BLOCK) || p;
      if (!main.contains(el) || el === main || picked.has(el) || el.id || el.querySelector(LIVE) || el.closest('[data-txt]')) continue;
      picked.add(el);
    }
    picked.forEach((el) => {
      const words = el.textContent.replace(/\s+/g, ' ').trim().slice(0, 400);
      const base = 'auto.' + slug + '.' + hash(words);
      const k = (seen.get(base) || 0) + 1; seen.set(base, k);
      el.dataset.txt = k > 1 ? base + '-' + k : base;
    });
  })();

  /* ── the editor's own attributes must never reach the stored HTML ─────────
     A keyed block can contain another keyed block — a <p> with a keyed <a> inside it,
     which autoKeys does on purpose, because both are text someone may want to change.
     enterText then puts class="se-editable" contenteditable="true" on BOTH, and
     putting them on the child CHANGES THE PARENT'S innerHTML. So the parent counted
     as dirty although nobody had touched it, and was saved with those attributes
     baked into its child.

     Found on 2026-11-16: five of the 52 rows live on snowstar.company carried
     contenteditable="true", which made that text editable for every visitor of the
     StreamDAW and Audioctor pages. Nothing showed it — .se-editable's outline is in
     the editor's own stylesheet, which only an admin ever loads.

     So: capture clean, compare clean, save clean — and strip on hydration too, which
     repairs the rows already stored for every visitor without a D1 write. The next
     save of each of those blocks writes the clean version back. */
  /* And what a paste brings (2026-11-17): copying one outlined block into another copies it
     with the browser's computed styles inline — the editor's own outline among them
     ("outline: … solid 1.5px !important"), which then framed Audioctor's hero for every
     visitor — and with that block's own key (data-txt="audioctor.last.title"), so the hero
     carried a second copy of the bottom headline's key. The outline goes, and a named key
     inside another block goes (an auto. key there is the page's own nesting, kept). */
  function strip(root) {
    root.querySelectorAll('[contenteditable],.se-editable').forEach((n) => {
      n.removeAttribute('contenteditable');
      n.classList.remove('se-editable');
      if (!n.classList.length) n.removeAttribute('class');
    });
    root.querySelectorAll('[style*="outline"]').forEach((n) => {
      n.style.removeProperty('outline'); n.style.removeProperty('outline-offset');
      if (!n.getAttribute('style').trim()) n.removeAttribute('style');
    });
    root.querySelectorAll('[data-txt]').forEach((n) => { if (!n.dataset.txt.startsWith('auto.')) n.removeAttribute('data-txt'); });
    return root;
  }
  const cleanOf = (el) => strip(el.cloneNode(true)).innerHTML;
  const cleanStr = (html) => {
    if (!/contenteditable|se-editable|outline|data-txt="(?!auto\.)/.test(html)) return html;   // the normal case, untouched
    const t = document.createElement('template');
    t.innerHTML = html;
    strip(t.content);
    return t.innerHTML;
  };

  // ── 1. hydration — runs for everyone, fails silent ──
  const hydrate = fetch('/api/texts')
    .then((r) => (r.ok ? r.json() : { texts: {} }))
    .then(({ texts }) => {
      let props = {};
      const rows = [];
      for (const [key, html] of Object.entries(texts)) {
        if (key === 'rows.removed.' + PAGE) {
          try { JSON.parse(html).forEach((sel) => {
            document.querySelectorAll(sel).forEach((el) => el.remove());
          }); } catch {}
          continue;
        }
        if (key === PROP_KEY) {
          try { props = JSON.parse(html) || {}; applyProperties(props); } catch {}
          continue;
        }
        if (key === 'sections.hidden.' + PAGE) {
          try {
            const ids = JSON.parse(html);
            ids.forEach((id) => {
              const el = document.getElementById(id);
              if (el) el.style.display = 'none';
            });
            syncMenus(ids);
          } catch {}
          continue;
        }
        if (key === LAYOUT_KEY) {
          layout0 = html;
          try { layout = JSON.parse(html) || {}; renderLook(layout); } catch { layout = {}; }
          continue;
        }
        rows.push([key, html]);
      }
      /* Outermost block first. A keyed block can contain another keyed block — autoKeys
         keys a <p> and the <a> inside it on purpose, both being text someone may want to
         change — and assigning the parent's innerHTML throws away whatever the child's own
         row had just put there. Object.entries order is the D1 table's, not the document's,
         so with the two applied in table order the newer edit on the inner block was lost
         on about every other load, with nothing to show why. Depth is measured before any
         assignment, and each element is looked up again at the moment it is applied,
         because applying a parent replaces the child node the first lookup found. */
      const depthOf = (el) => { let d = 0; for (let n = el; n; n = n.parentElement) d += 1; return d; };
      rows
        .map(([key, html]) => {
          let el = null;
          try { el = document.querySelector(`[data-txt="${key}"]`); } catch { return null }
          return el ? { key, html, d: depthOf(el) } : null;
        })
        .filter(Boolean)
        .sort((a, b) => a.d - b.d)
        .forEach(({ key, html }) => {
          let el = null;
          try { el = document.querySelector(`[data-txt="${key}"]`); } catch { return }
          if (el) el.innerHTML = cleanStr(html);
        });
      /* Always, not only when a config exists — the home page needs its own
         Snowstar row inserted whether or not anything has ever been hidden. */
      buildMenu(props);
      syncMenuFoot();
      renumberMenus();
      return texts;
    })
    .catch(() => { buildMenu({}); syncMenuFoot(); renumberMenus(); return {}; });

  // ── 2. editor — only ever wakes up for the admin ──
  const M = window.SnowstarAccount;
  if (!M) return;
  let built = false;
  let pill, mode = null; // null | 'text' | 'draw'

  function boot() {
    if (!M.user || !M.user.admin || built) return;
    built = true;
    injectCss();
    buildPill();
  }
  M.onChange(boot);
  /* A microtask, not a straight call. boot() reaches buildPill() and from there loadPins(),
     and both touch `let` bindings declared further down this file — `pill`, then `pinLayer`.
     Calling boot() here synchronously only ever worked because account.js resolves the
     session over the network, so M.user was still null and boot returned at its first line;
     the moment a session was known at parse time it threw a TDZ ReferenceError and the admin
     got no editor at all, with the failure buried in the console. Moving one declaration up
     only moved the error to the next one — `pinLayer` proved that on 2026-11-16. A microtask
     runs after this whole script has been evaluated, so every binding exists, and it is
     still well before first paint. */
  queueMicrotask(boot);

  const api = async (path, body) => {
    const res = await fetch('/api' + path, {
      method: 'POST', credentials: 'same-origin',
      headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || 'request_failed');
    return d;
  };

  function toast(msg) {
    let t = document.querySelector('.se-toast');
    if (!t) { t = document.createElement('div'); t.className = 'se-toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2400);
  }

  // ─────────── floating pill ───────────
  hydrate.then((texts) => {
    try { savedSels = JSON.parse((texts && texts['rows.removed.' + PAGE]) || '[]'); } catch {}
  });

  function buildPill() {
    pill = document.createElement('div');
    pill.className = 'se-pill';
    pill.innerHTML = `
      <button data-m="text" title="Edit texts">✎ Texts</button>
      <button data-m="draw" title="Pencil + note pins">✏ Draw &amp; note</button>
      <button data-m="notes" title="Show/hide saved notes">◉ Notes</button>
      <button data-m="sections" title="Show/hide sections">▤ Sections</button>
      <button data-m="rows" title="Remove any row from this page">⌫ Remove row</button>`;
    document.body.appendChild(pill);
    pill.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const m = b.dataset.m;
      if (m === 'text') mode === 'text' ? exitText() : enterText();
      if (m === 'draw') mode === 'draw' ? exitDraw(true) : enterDraw();
      if (m === 'notes') toggleNotes();
      if (m === 'sections') sectionsPanel();
      if (m === 'rows') mode === 'rows' ? exitRows() : enterRows();
    });
    loadPins();
  }
  const lit = (m, on) => pill.querySelector(`[data-m="${m}"]`).classList.toggle('on', on);

  // ─────────── text editing ───────────
  let originals = new Map();
  let saveBar, cur = null, layoutDirty = false;

  function enterText() {
    if (mode === 'draw') exitDraw(false);
    mode = 'text'; lit('text', true);
    originals.clear();
    document.querySelectorAll('[data-txt]').forEach((el) => {
      originals.set(el, cleanOf(el));
      el.classList.add('se-editable');
      el.setAttribute('contenteditable', 'true');
      el.addEventListener('input', markDirty);
      el.addEventListener('focusin', pickBlock);
    });
    saveBar = document.createElement('div');
    saveBar.className = 'se-savebar';
    saveBar.innerHTML = `<span id="seHint">Click any outlined text and type</span>
      <span class="se-fmt" hidden>
        <b>Size</b>
        <button data-fs="-" title="Smaller">A&minus;</button><i data-v="fs">100%</i><button data-fs="+" title="Bigger">A+</button>
        <b>Air &uarr;</b>
        <button data-sp="t-" title="Less room above">&minus;</button><i data-v="t">0</i><button data-sp="t+" title="More room above">+</button>
        <b>Air &darr;</b>
        <button data-sp="b-" title="Less room below">&minus;</button><i data-v="b">0</i><button data-sp="b+" title="More room below">+</button>
        <b>Width</b>
        <button data-w="-" title="Narrower">&#8677;&#8676;</button><i data-v="w">100%</i><button data-w="+" title="Wider — and past the box it sits in">&#8676;&#8677;</button>
        <b>Align</b>
        <button data-al="left" title="Left">&#8612;</button><button data-al="center" title="Centre">&#8596;</button><button data-al="right" title="Right">&#8614;</button><button data-al="justify" title="Justify — spread to both edges">&#8801;</button>
        <button data-alx title="Back to the page's own alignment">&times;</button>
        <b>Font</b>
        <select data-ff title="The site's own fonts">${fontOpts()}</select>
        <b>Colour</b>
        ${TOKENS.map((t) => `<button class="se-sw" data-sw="${t.id}" style="background:${t.css}" title="${t.label} — follows the page's theme"></button>`).join('')}
        <input type="color" data-fc title="Any colour" value="#e0b48b">
        <button data-eye title="Pick a colour from anywhere on the screen" hidden>&#9673;</button>
        <button data-fcx title="Back to the page's own colour">&times;</button>
      </span>
      <button class="se-primary" id="seSave" disabled>Save changes</button>
      <button id="seDiscard">Discard</button>`;
    document.body.appendChild(saveBar);
    saveBar.querySelector('#seSave').addEventListener('click', saveTexts);
    saveBar.querySelector('#seDiscard').addEventListener('click', exitText);
    /* The caret must stay in the block while a button is clicked, so the default
       is swallowed — but doing that over the <select> stops it opening and over
       <input type="color"> stops the picker, so those two are exempt. Losing the
       caret to them costs nothing: `cur` is only ever reassigned by a focusin on
       another keyed block. */
    const fmtEl = saveBar.querySelector('.se-fmt');
    fmtEl.addEventListener('mousedown', (e) => { if (!e.target.closest('select,input')) e.preventDefault(); });
    fmtEl.addEventListener('click', onFmt);
    fmtEl.querySelector('[data-ff]').addEventListener('change', onFont);
    fmtEl.querySelector('[data-fc]').addEventListener('input', (e) => putColor(e.target.value));
    if (window.EyeDropper) fmtEl.querySelector('[data-eye]').hidden = false;
    /* Admin only, and only once the editor is open: load every family in the
       library so the dropdown shows each name in its own face. */
    FONTS.forEach((f) => ensureFont(f.id));
    cur = null;
  }

  const fontOpts = () => '<option value="">Page default</option>' + FONTS.map((f) =>
    `<option value="${f.id}" style="font-family:${f.stack.replace(/"/g, '&quot;')}">${f.label}</option>`).join('');

  /* ── size and air, on whichever block has the caret ─────────────────────── */
  /* The INNERMOST keyed block, from the event's target — not e.currentTarget. focusin
     bubbles, and a keyed block can sit inside another keyed block, so clicking into the
     <a> in a <li> fired this on the <a> and then again on the <li>, and the last one to
     run won: the toolbar always ended up pointing at the outer block, so the inner one
     could not be sized at all and the Air control claimed to work on a line where it
     cannot. Reading closest('[data-txt]') off the target gives the same answer whichever
     listener runs. */
  function pickBlock(e) {
    const t = e.target && e.target.closest ? e.target.closest('[data-txt]') : null;
    cur = t || e.currentTarget;
    syncFmt();
  }

  const stepped = (list, now, dir) => {
    const i = Math.max(0, list.indexOf(now));
    return list[Math.min(list.length - 1, Math.max(0, i + dir))];
  };

  /** Writes one property of the current block's row, drops the row when nothing
   *  is left in it, repaints the block and marks the bar dirty. */
  function putLook(patch) {
    if (!cur) return;
    const key = cur.dataset.txt;
    const row = layout[key] || (layout[key] = {});
    Object.assign(row, patch);
    for (const k of ['t', 'b', 'c', 'f', 'w', 'a']) if (!row[k]) delete row[k];
    if (!Object.keys(row).length) delete layout[key];
    renderLook(layout);
    layoutDirty = true;
    markDirty();
    syncFmt();
  }
  /** The width the formula promises for this step, in px, from the SAME basis the
   *  CSS uses: the container's CONTENT box. width:% and margin:% both resolve
   *  against it, never against its border box — a padded container is why 60% of an
   *  827px-wide parent measured 468 on the home page and not the 496 that the
   *  border box would give. Comparing against the wrong basis here would roll back
   *  every legitimate step on every padded container on the site. */
  function widthWant(el, step) {
    const cap = innerWidth * 0.96;
    if (step === 'full') return cap;
    const p = el.parentElement, cs = getComputedStyle(p);
    const content = p.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    return Math.min((content * step) / 100, cap);
  }

  /** Applies a width step, then checks the page did what the formula promised, and
   *  puts it back when it did not. The two parents this catches are in the note
   *  beside W_STEPS; both of them lose the block off the side of the screen, where
   *  it makes no scrollbar and a visitor simply never sees it. */
  function widthTo(el, next) {
    const before = (layout[el.dataset.txt] || {}).w || '';
    putLook({ w: next === 100 ? '' : next });
    if (next === 100) { showGuides(el); return; }
    const r = el.getBoundingClientRect();
    const off = r.left < -0.5 || r.right > innerWidth + 0.5;
    const wrong = Math.abs(r.width - widthWant(el, next)) > 3;
    if (off || wrong) {
      putLook({ w: before });
      toast(off
        ? 'That width puts the block off the edge of the screen — the box it sits in is not centred on the page'
        : 'The box around this block resizes with it, so a width past its edge cannot hold');
      return;
    }
    showGuides(el);
  }

  /* ── the guides, asked for on 2027-01-02 ─────────────────────────────────────
     The middle, the box's own edges, and the thirds. Drawn over the page while a
     width or an alignment is being set, and gone again by themselves: nothing here
     is stored, nothing is in the saved HTML, and a visitor never loads any of it.

     What "snapping" means when the steps are a fixed list rather than a drag: the
     list already holds the places worth landing on, so the guide's job is to tell
     you when the block has landed on one. A line the block's edge or middle meets
     within 2px lights up. */
  let guideT = null;
  function showGuides(el) {
    if (!el || !saveBar) return;
    let g = document.querySelector('.se-guides');
    if (!g) { g = document.createElement('div'); g.className = 'se-guides'; document.body.appendChild(g); }
    const r = el.getBoundingClientRect();
    const p = el.parentElement ? el.parentElement.getBoundingClientRect() : r;
    const near = (x) => Math.abs(r.left - x) < 2 || Math.abs(r.right - x) < 2
      || Math.abs((r.left + r.right) / 2 - x) < 2;
    const line = (x, k) => `<i class="se-g ${k}${near(x) ? ' on' : ''}" style="left:${(x / innerWidth) * 100}%"></i>`;
    g.innerHTML = line(innerWidth / 2, 'mid') + line(p.left, 'box') + line(p.right, 'box')
      + line(innerWidth / 3, 'third') + line((innerWidth * 2) / 3, 'third')
      + `<i class="se-gbox" style="left:${(r.left / innerWidth) * 100}%;width:${(r.width / innerWidth) * 100}%;`
      + `top:${r.top}px;height:${r.height}px"></i>`;
    g.classList.add('show');
    clearTimeout(guideT);
    guideT = setTimeout(() => g.classList.remove('show'), 1600);
  }

  const putColor = (v) => { if (colorCss(v) && canColor(cur)) putLook({ c: tokenOf(v) ? v : cStep(v) }); };
  function onFont(e) {
    const f = fontOf(e.target.value);
    if (f) ensureFont(f.id);
    putLook({ f: f ? f.id : '' });
  }

  function onFmt(e) {
    const b = e.target.closest('button');
    if (!b || !cur || !saveBar) return;
    if (b.dataset.fs) {
      if (!canSize(cur)) return;
      setSize(cur, stepped(FS_STEPS, sizeOf(cur), b.dataset.fs === '+' ? 1 : -1));
      markDirty();
      syncFmt();
    } else if (b.dataset.sp) {
      if (!canAir(cur)) return;
      const side = b.dataset.sp[0];
      const row = layout[cur.dataset.txt] || {};
      putLook({ [side]: stepped(SP_STEPS, spStep(row[side]) || 0, b.dataset.sp[1] === '+' ? 1 : -1) });
    } else if (b.dataset.w) {
      const why = whyNoWidth(cur);
      if (why) { toast(why); return; }
      const row = layout[cur.dataset.txt] || {};
      widthTo(cur, stepped(W_STEPS, wStep(row.w) || 100, b.dataset.w === '+' ? 1 : -1));
    } else if (b.dataset.al) {
      /* Clicking the alignment a block already has takes it off again, so the
         four buttons are a group you can leave as well as enter. */
      const row = layout[cur.dataset.txt] || {};
      putLook({ a: aStep(row.a) === b.dataset.al ? '' : b.dataset.al });
      showGuides(cur);
    } else if (b.hasAttribute('data-alx')) {
      putLook({ a: '' });
      showGuides(cur);
    } else if (b.dataset.sw) {
      putColor(b.dataset.sw);
    } else if (b.hasAttribute('data-fcx')) {
      putLook({ c: '' });
    } else if (b.hasAttribute('data-eye') && window.EyeDropper) {
      /* The native eyedropper reads a pixel from anywhere on the screen, so a
         colour can be lifted off a photo, a logo, another tab. Chrome and Edge
         have it; where it is missing the button never shows and the colour
         input's own panel (which carries the OS magnifier on a Mac) is the way in. */
      new window.EyeDropper().open()
        .then((r) => putColor(r && r.sRGBHex))
        .catch(() => {});
    }
  }

  /* The one place a colour cannot work: a heading painted by the brand gradient
     (background-clip:text over a transparent colour — .grad and .grad-text)
     ignores `color` entirely, because there is no colour being painted. The
     control greys out there and says why, as Air does on an inline block,
     rather than looking like it worked. */
  const canColor = (el) => {
    if (!el) return false;
    try {
      const cs = getComputedStyle(el);
      return (cs.webkitBackgroundClip || cs.backgroundClip) !== 'text';
    } catch { return true }
  };
  /** The colour the stylesheet is painting right now, as hex, so the picker opens
   *  on the block's real colour instead of an arbitrary default. */
  const hexNow = (el) => {
    try {
      const m = getComputedStyle(el).color.match(/[\d.]+/g);
      return m ? '#' + m.slice(0, 3).map((n) => Math.round(+n).toString(16).padStart(2, '0')).join('') : '#eef3fb';
    } catch { return '#eef3fb' }
  };

  function syncFmt() {
    if (!saveBar) return;
    const fmt = saveBar.querySelector('.se-fmt');
    if (!cur) { fmt.hidden = true; return; }
    const row = layout[cur.dataset.txt] || {};
    fmt.hidden = false;
    fmt.querySelector('[data-v="fs"]').textContent = sizeOf(cur) + '%';
    fmt.querySelector('[data-v="t"]').textContent = String(spStep(row.t) || 0);
    fmt.querySelector('[data-v="b"]').textContent = String(spStep(row.b) || 0);
    const air = canAir(cur);
    fmt.querySelectorAll('[data-fs]').forEach((btn) => { btn.disabled = !canSize(cur); });
    fmt.querySelectorAll('[data-sp]').forEach((btn) => {
      btn.disabled = !air;
      btn.title = air ? btn.title.replace(/ — .*$/, '') : 'This block is inline — vertical padding adds no space';
    });
    if (!air) { fmt.querySelector('[data-v="t"]').textContent = '–'; fmt.querySelector('[data-v="b"]').textContent = '–'; }
    /* Width: the value, and the reason when it is refused — the same shape Air
       uses, so a greyed control always says what is wrong with this block. */
    const why = whyNoWidth(cur);
    const w = wStep(row.w);
    fmt.querySelector('[data-v="w"]').textContent = why ? '–' : (w === 'full' ? 'full' : (w || 100) + '%');
    fmt.querySelectorAll('[data-w]').forEach((btn) => {
      btn.disabled = !!why;
      btn.title = why || btn.title.replace(/ — the box .*$/, '');
    });
    /* Align: the four are a group, and the one in force is held down. */
    const a = aStep(row.a);
    fmt.querySelectorAll('[data-al]').forEach((btn) => {
      btn.classList.toggle('on', btn.dataset.al === a);
      btn.setAttribute('aria-pressed', String(btn.dataset.al === a));
    });
    fmt.querySelector('[data-alx]').disabled = !a;
    fmt.querySelector('[data-ff]').value = fontOf(row.f) ? row.f : '';
    const ok = canColor(cur);
    const fc = fmt.querySelector('[data-fc]');
    /* `input` fires on every drag inside the native picker, so syncFmt runs with
       the panel open — writing .value back into the control it is being driven
       from is how a picker loses its grip. Leave it alone while it has focus. */
    if (document.activeElement !== fc) fc.value = cStep(row.c) || hexNow(cur);
    fc.classList.toggle('on', !!cStep(row.c));
    fmt.querySelectorAll('.se-sw').forEach((b) => b.classList.toggle('on', b.dataset.sw === row.c));
    fmt.querySelectorAll('[data-fc],[data-sw],[data-eye],[data-fcx]').forEach((n) => { n.disabled = !ok; });
    fmt.querySelector('[data-fcx]').title = ok
      ? "Back to the page's own colour"
      : 'This block is painted by the brand gradient — a colour has no effect on it';
  }

  function markDirty() {
    saveBar.querySelector('#seSave').disabled = false;
    saveBar.querySelector('#seHint').textContent = 'Unsaved changes';
  }

  async function saveTexts() {
    const dirty = [...originals].filter(([el, orig]) => cleanOf(el) !== orig);
    const btn = saveBar.querySelector('#seSave');
    btn.disabled = true; btn.textContent = 'Saving…';
    try {
      for (const [el] of dirty) {
        await api('/texts', { key: el.dataset.txt, html: cleanOf(el) });
      }
      const look = layoutDirty;
      if (look) {
        const body = Object.keys(layout).length ? JSON.stringify(layout) : '';
        /* One row carries every block's look on this page, and saveText truncates
           at 20 000 characters — which would leave invalid JSON and lose every
           override on the page at the next load, silently. Refuse before the
           write instead. A row is ~55 characters, so this is ~340 blocks. */
        if (body.length > 19000) throw new Error('too many look overrides on this page to store in one row');
        await api('/texts', { key: LAYOUT_KEY, html: body });
        layout0 = body; layoutDirty = false;
      }
      toast(`Saved ${dirty.length} text${dirty.length === 1 ? '' : 's'}${look ? ' and the look' : ''} — live now`);
      // keep the new text in place; just leave edit mode
      originals.clear();
      teardownText();
    } catch (e) {
      btn.disabled = false; btn.textContent = 'Save changes';
      toast('Couldn’t save: ' + e.message);
    }
  }

  function exitText() {
    // revert anything unsaved — the text, and the air
    originals.forEach((html, el) => { if (cleanOf(el) !== html) el.innerHTML = html; });
    if (layoutDirty) {
      /* One re-render from what the server last said puts everything back —
         there is no list of properties to restore, because nothing was ever
         written onto an element. */
      try { layout = JSON.parse(layout0 || '{}') || {}; } catch { layout = {}; }
      renderLook(layout);
      layoutDirty = false;
    }
    teardownText();
  }
  function teardownText() {
    document.querySelectorAll('[data-txt]').forEach((el) => {
      el.classList.remove('se-editable');
      /* and the empty class attribute it leaves behind on a block that had none
         of its own, which strip() removes but this did not. The two disagreeing
         is enough: on the SECOND entry into Texts in one page life, a keyed
         child was captured with class="" and saved without it, so every keyed
         block containing a keyed child counted as dirty untouched. On
         contact.html that was all eight address lines — eight sentences given a
         stored override nobody asked for, each one then frozen against any
         later edit to the HTML. Found on 2026-11-17 by review of the colour
         work; it predates it, and the first pass through the editor never
         showed it. */
      if (!el.classList.length) el.removeAttribute('class');
      el.removeAttribute('contenteditable');
      el.removeEventListener('input', markDirty);
      el.removeEventListener('focusin', pickBlock);
    });
    cur = null;
    if (saveBar) saveBar.remove();
    mode = null; lit('text', false);
  }

  // ─────────── pencil + note pins ───────────
  let canvas, ctx, strokes = [], stroke = null, overlay;

  const docH = () => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
  const relX = (px) => px / document.documentElement.clientWidth;
  const relY = (px) => px / docH();

  function enterDraw() {
    if (mode === 'text') exitText();
    mode = 'draw'; lit('draw', true);
    overlay = document.createElement('div');
    overlay.className = 'se-overlay';
    canvas = document.createElement('canvas');
    canvas.width = document.documentElement.clientWidth;
    canvas.height = docH();
    overlay.appendChild(canvas);
    document.body.appendChild(overlay);
    ctx = canvas.getContext('2d');
    ctx.strokeStyle = '#ff5470'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    strokes = [];

    canvas.addEventListener('pointerdown', (e) => {
      stroke = [[e.pageX, e.pageY]];
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!stroke) return;
      const [px, py] = stroke[stroke.length - 1];
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(e.pageX, e.pageY); ctx.stroke();
      stroke.push([e.pageX, e.pageY]);
    });
    canvas.addEventListener('pointerup', () => {
      if (stroke && stroke.length > 1) strokes.push(stroke);
      else if (stroke) pinAt(stroke[0][0], stroke[0][1]);   // a tap = a pin
      stroke = null;
    });

    saveBar = document.createElement('div');
    saveBar.className = 'se-savebar';
    saveBar.innerHTML = `<span>Draw with the pencil, or tap once to drop a note pin</span>
      <button class="se-primary" id="seDrawSave">Save note</button>
      <button id="seDrawCancel">Cancel</button>`;
    document.body.appendChild(saveBar);
    saveBar.querySelector('#seDrawSave').addEventListener('click', () => finishDrawing());
    saveBar.querySelector('#seDrawCancel').addEventListener('click', () => exitDraw(false));
  }

  function nearestText(x, y) {
    overlay.style.pointerEvents = 'none';
    const el = document.elementFromPoint(x - scrollX, y - scrollY);
    overlay.style.pointerEvents = '';
    const host = el && el.closest('[data-txt], h1, h2, h3, section, article');
    if (!host) return '';
    const key = host.dataset && host.dataset.txt ? host.dataset.txt + ': ' : '';
    return (key + (host.textContent || '').trim().replace(/\s+/g, ' ')).slice(0, 200);
  }

  async function pinAt(x, y) {
    const note = prompt('Note for Claude / yourself:');
    if (!note || !note.trim()) return;
    try {
      await api('/notes', { page: PAGE, x: relX(x), y: relY(y),
        vw: document.documentElement.clientWidth, near: nearestText(x, y), note: note.trim() });
      toast('Note pinned');
      loadPins(true);
    } catch (e) { toast('Couldn’t save the note: ' + e.message); }
  }

  async function finishDrawing() {
    if (!strokes.length) { exitDraw(false); return; }
    const note = prompt('What should happen here? (saved with the drawing)') || '';
    const [fx, fy] = strokes[0][0];
    const drawing = JSON.stringify(strokes.map((s) => s.map(([x, y]) => [relX(x), relY(y)])));
    try {
      await api('/notes', { page: PAGE, x: relX(fx), y: relY(fy),
        vw: document.documentElement.clientWidth, near: nearestText(fx, fy),
        note: note.trim(), drawing });
      toast('Drawing saved');
      exitDraw(false);
      loadPins(true);
    } catch (e) { toast('Couldn’t save: ' + e.message); }
  }

  function exitDraw(save) {
    if (overlay) overlay.remove();
    if (saveBar) saveBar.remove();
    strokes = []; stroke = null;
    mode = null; lit('draw', false);
  }

  // ─────────── viewing saved notes ───────────
  let pinsShown = true, pinLayer;

  async function loadPins(refresh) {
    if (pinLayer) { pinLayer.remove(); pinLayer = null; }
    if (!pinsShown) return;
    let notes;
    try {
      const res = await fetch('/api/notes?page=' + encodeURIComponent(PAGE), { credentials: 'same-origin' });
      const d = await res.json().catch(() => ({}));
      // A 403 or a 500 still parses as JSON, so without this check a broken
      // endpoint produced an empty list and looked exactly like "no notes".
      if (!res.ok || d.error) throw new Error(d.error || ('http_' + res.status));
      notes = d.notes || [];
    } catch (e) { lit('notes', false); toast('Notes unavailable: ' + e.message); return; }
    if (!notes.length) { lit('notes', false); return; }
    lit('notes', true);

    pinLayer = document.createElement('div');
    pinLayer.className = 'se-pinlayer';
    const H = docH(), W = document.documentElement.clientWidth;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    notes.forEach((n) => {
      if (!n.drawing) return;
      try {
        JSON.parse(n.drawing).forEach((s) => {
          const p = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
          p.setAttribute('points', s.map(([x, y]) => `${x * W},${y * H}`).join(' '));
          p.setAttribute('fill', 'none'); p.setAttribute('stroke', '#ff5470');
          p.setAttribute('stroke-width', '3'); p.setAttribute('stroke-linecap', 'round');
          svg.appendChild(p);
        });
      } catch {}
    });
    pinLayer.appendChild(svg);

    notes.forEach((n, i) => {
      const pin = document.createElement('button');
      pin.className = 'se-pin';
      pin.textContent = i + 1;
      pin.style.left = (n.x * W) + 'px';
      pin.style.top = (n.y * H) + 'px';
      pin.title = n.note || '(drawing)';
      pin.addEventListener('click', () => openPin(n, pin));
      pinLayer.appendChild(pin);
    });
    document.body.appendChild(pinLayer);
  }

  function openPin(n, pin) {
    document.querySelectorAll('.se-pop').forEach((p) => p.remove());
    const pop = document.createElement('div');
    pop.className = 'se-pop';
    pop.innerHTML = `<p>${(n.note || '(drawing only)').replace(/</g, '&lt;')}</p>
      <div><button class="se-primary" data-a="done">Mark done</button>
      <button data-a="del">Delete</button><button data-a="close">Close</button></div>`;
    pop.style.left = pin.style.left; pop.style.top = pin.style.top;
    pop.addEventListener('click', async (e) => {
      const a = e.target.dataset && e.target.dataset.a;
      if (!a) return;
      if (a === 'done') { await api('/notes', { id: n.id, status: 'done' }); toast('Done'); }
      if (a === 'del') { await api('/notes/delete', { id: n.id }); toast('Deleted'); }
      pop.remove();
      if (a !== 'close') loadPins(true);
    });
    pinLayer.appendChild(pop);
  }

  /* Pins are already on screen at boot, so this button only ever hides or
     re-shows them — and it used to do that with no feedback whatsoever. On the
     hide press loadPins() returned before reaching lit(), so the lamp never
     went out; with no notes on the page, pressing it changed nothing at all,
     which is why it read as broken rather than as empty. */
  async function toggleNotes() {
    pinsShown = !pinsShown;
    lit('notes', pinsShown);
    if (!pinsShown) { loadPins(); toast('Notes hidden'); return; }
    await loadPins();
    if (!pinLayer) toast('No notes on this page yet — drag on the page to leave one');
  }


  /* ─────────── remove a row ───────────────────────────────────────────────
     Sections hides the blocks the page declares; this removes ANY row the
     owner points at, whether or not anybody thought to give it an id. The
     element is taken out of the document rather than hidden, so its space
     goes with it — a hidden row still holds its parent's gap open.

     Every removal is stored as a CSS path and replayed for visitors at
     hydration. Undo pops the last path and puts the element back where it
     was, which is why the node is kept rather than discarded. */
  let rowsOn = false;
  let removed = [];            // [{ sel, el, parent, next }]
  let savedSels = [];          // what the server already knows about

  /** A path specific enough to find this element again, and short enough to
   *  survive small edits: an id wins outright, otherwise nth-of-type from the
   *  nearest id'd ancestor. */
  function pathOf(el) {
    if (el.id) return '#' + CSS.escape(el.id);
    const parts = [];
    let n = el;
    while (n && n !== document.body) {
      if (n.id) { parts.unshift('#' + CSS.escape(n.id)); break; }
      const tag = n.tagName.toLowerCase();
      const sibs = [...n.parentElement.children].filter((c) => c.tagName === n.tagName);
      parts.unshift(sibs.length > 1 ? `${tag}:nth-of-type(${sibs.indexOf(n) + 1})` : tag);
      n = n.parentElement;
    }
    return parts.join('>');
  }

  /** The block the owner means: walk up from the hovered node to the biggest
   *  ancestor that is still narrower than the page — a row, not the page. */
  function rowUnder(target) {
    let el = target;
    while (el && el !== document.body) {
      const r = el.getBoundingClientRect();
      if (r.height > 24 && r.width > 60
          && el.parentElement && el.parentElement !== document.body) return el;
      el = el.parentElement;
    }
    return null;
  }

  let hoverEl = null;
  const onOver = (e) => {
    if (!rowsOn) return;
    const el = rowUnder(e.target);
    if (el === hoverEl) return;
    if (hoverEl) hoverEl.classList.remove('se-rowpick');
    hoverEl = el;
    if (hoverEl) hoverEl.classList.add('se-rowpick');
  };
  const onPick = (e) => {
    if (!rowsOn) return;
    if (e.target.closest('.se-pill') || e.target.closest('.se-rowbar')) return;
    e.preventDefault(); e.stopPropagation();
    const el = rowUnder(e.target);
    if (!el) return;
    el.classList.remove('se-rowpick');
    const sel = pathOf(el);
    removed.push({ sel, el, parent: el.parentElement, next: el.nextElementSibling });
    el.remove();
    hoverEl = null;
    drawRowBar();
  };

  function enterRows() {
    if (mode === 'draw') exitDraw(false);
    if (mode === 'text') exitText();
    mode = 'rows'; rowsOn = true; lit('rows', true);
    document.addEventListener('mouseover', onOver, true);
    document.addEventListener('click', onPick, true);
    drawRowBar();
    toast('Click any row to remove it');
  }

  function exitRows() {
    rowsOn = false; mode = null; lit('rows', false);
    document.removeEventListener('mouseover', onOver, true);
    document.removeEventListener('click', onPick, true);
    if (hoverEl) hoverEl.classList.remove('se-rowpick');
    hoverEl = null;
    const bar = document.querySelector('.se-rowbar'); if (bar) bar.remove();
  }

  function undoRow() {
    const last = removed.pop();
    if (!last) return;
    if (last.next && last.next.parentElement === last.parent) last.parent.insertBefore(last.el, last.next);
    else last.parent.appendChild(last.el);
    drawRowBar();
  }

  function drawRowBar() {
    let bar = document.querySelector('.se-rowbar');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'se-rowbar';
      document.body.appendChild(bar);
      bar.addEventListener('click', async (e) => {
        const a = e.target.dataset && e.target.dataset.a;
        if (a === 'undo') return undoRow();
        if (a === 'close') { while (removed.length) undoRow(); return exitRows(); }
        if (a === 'save') {
          const sels = [...savedSels, ...removed.map((r) => r.sel)];
          try {
            await api('/texts', { key: 'rows.removed.' + PAGE, html: sels.length ? JSON.stringify(sels) : '' });
            savedSels = sels; removed = [];
            toast('Rows removed — live now');
            exitRows();
          } catch (err) { toast('Couldn’t save: ' + err.message); }
        }
        if (a === 'restore') {
          try {
            await api('/texts', { key: 'rows.removed.' + PAGE, html: '' });
            savedSels = [];
            toast('All removed rows restored — reload to see them');
          } catch (err) { toast('Couldn’t restore: ' + err.message); }
        }
      });
    }
    bar.innerHTML = `<span>${removed.length} row${removed.length === 1 ? '' : 's'} removed</span>
      <button data-a="undo"${removed.length ? '' : ' disabled'}>Undo</button>
      <button class="se-primary" data-a="save"${removed.length ? '' : ' disabled'}>Save</button>
      <button data-a="restore" title="Bring back every row removed on this page">Restore all</button>
      <button data-a="close">Cancel</button>`;
  }

  // ─────────── section visibility ───────────
  async function sectionsPanel() {
    document.querySelectorAll('.se-pop').forEach((p) => p.remove());
    const key = 'sections.hidden.' + PAGE;
    const texts = await hydrate;
    let hidden = [];
    try { hidden = JSON.parse((texts && texts[key]) || '[]'); } catch {}
    const sections = [...document.querySelectorAll('main section[id], body > section[id]')];

    let props = {};
    try { props = JSON.parse((texts && texts[PROP_KEY]) || '{}') || {}; } catch {}

    /* Properties first, because they are the bigger lever and the one that
       works from whichever page you happen to be on. artists.html has no
       <main>, so the sections list below is empty there — which used to make
       this whole panel refuse to open. It opens now regardless. */
    const propRows = PROPERTIES.map((p) => {
      const s2 = props[p.id] || {};
      return `<label class="se-prop"><b>${p.label}</b>
        <span><input type="checkbox" data-prop="${p.id}" data-k="section"${s2.section ? ' checked' : ''}> hide section</span>
        <span><input type="checkbox" data-prop="${p.id}" data-k="menu"${s2.menu ? ' checked' : ''}> hide from menu</span>
      </label>`;
    }).join('');

    const pop = document.createElement('div');
    pop.className = 'se-pop se-sections';
    pop.innerHTML = '<p>Across the whole site</p>' + propRows
      + (sections.length
          ? '<p>Sections on this page</p>' + sections.map((s) => {
              const h = s.querySelector('h1,h2,h3');
              const label = (h ? h.textContent : s.id).trim().replace(/\s+/g, ' ').slice(0, 40);
              const off = hidden.includes(s.id) || s.style.display === 'none';
              return `<label><input type="checkbox" data-id="${s.id}" ${off ? '' : 'checked'}> ${label}</label>`;
            }).join('')
          : '<p class="se-none">No sections on this page</p>')
      + '<div><button class="se-primary" data-a="save">Save</button><button data-a="close">Close</button></div>';
    document.body.appendChild(pop);
    pop.style.position = 'fixed'; pop.style.right = '18px'; pop.style.bottom = '74px';
    pop.style.left = 'auto'; pop.style.top = 'auto';

    pop.addEventListener('click', async (e) => {
      const a = e.target.dataset && e.target.dataset.a;
      if (a === 'close') pop.remove();
      if (a === 'save') {
        // A ticked SECTION box means shown; a ticked PROPERTY box means hidden.
        // Opposite senses, because each reads naturally next to its own label.
        const off = [...pop.querySelectorAll('input[data-id]')]
          .filter((i) => !i.checked).map((i) => i.dataset.id);
        const next = {};
        pop.querySelectorAll('input[data-prop]').forEach((i) => {
          if (!i.checked) return;
          (next[i.dataset.prop] = next[i.dataset.prop] || {})[i.dataset.k] = true;
        });
        try {
          await api('/texts', { key, html: off.length ? JSON.stringify(off) : '' });
          await api('/texts', { key: PROP_KEY, html: Object.keys(next).length ? JSON.stringify(next) : '' });
          sections.forEach((s) => { s.style.display = off.includes(s.id) ? 'none' : ''; });
          syncMenus(off);
          /* Showing something again needs a reload: these only ever set
             display:none, so there is nothing to put back without re-reading
             the page's own markup. Hiding is live; unhiding says so. */
          /* The rail is built once per load from the list of visible verticals, so a vertical
             switched off now is removed by hand rather than rebuilt: applyProperties hides any
             link to it, and its rail button and panel go with it. */
          applyProperties(next);
          Object.keys(next).forEach((id) => {
            if (!(next[id] || {}).menu) return;
            document.querySelectorAll(`.ss-vert[data-vert="${id}"], .ss-pane[data-vert="${id}"]`)
              .forEach((el) => el.remove());
          });
          toast('Saved — hiding is live, showing again needs a reload');
          pop.remove();
        } catch (err) { toast('Couldn’t save: ' + err.message); }
      }
    });
  }

  // ─────────── styles ───────────
  function injectCss() {
    const css = `
    .se-pill{position:fixed;right:18px;bottom:18px;z-index:90;display:flex;gap:6px;padding:6px;
      border-radius:99px;border:1px solid rgba(235,225,210,.25);background:rgba(8,11,20,.92);
      backdrop-filter:blur(8px);box-shadow:0 12px 34px rgba(0,0,0,.5)}
    .se-pill button{border:0;background:none;color:#a8a29a;font:600 .72rem/1 system-ui,sans-serif;
      letter-spacing:.05em;text-transform:uppercase;padding:8px 11px;border-radius:99px;cursor:pointer;white-space:nowrap}
    .se-pill button:hover{color:#fff}
    .se-pill button.on{background:linear-gradient(100deg,#efe7d8,#e0b48b,#d9744a);color:#121110}
    .se-editable{outline:1.5px dashed rgba(224,180,139,.6)!important;outline-offset:3px;cursor:text;min-height:1em}
    .se-editable:hover,.se-editable:focus{outline-style:solid!important;outline-color:#e0b48b!important}
    .se-rowpick{outline:2px solid #ff3d8b!important;outline-offset:-2px;
      background:rgba(255,61,139,.10)!important;cursor:crosshair!important}
    .se-rowbar{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);z-index:95;
      display:flex;gap:8px;align-items:center;padding:9px 12px;border-radius:12px;
      background:#161617;border:1px solid rgba(235,225,210,.16);
      box-shadow:0 12px 34px rgba(0,0,0,.5);font:600 .74rem/1 system-ui,sans-serif;color:#a8a29a}
    .se-rowbar button{border:0;background:rgba(235,225,210,.08);color:#e7e0d5;
      font:600 .72rem/1 system-ui,sans-serif;padding:7px 12px;border-radius:8px;cursor:pointer}
    .se-rowbar button:disabled{opacity:.4;cursor:default}
    .se-rowbar .se-primary{background:#ff3d8b;color:#fff}
    /* width:max-content, because a fixed box with left:50% and no width gets
       shrink-to-fit over the space LEFT of its left edge — half the viewport.
       At 375 that made the bar 188px wide and 251px tall before today's two new
       controls were in it, which is half a phone screen of toolbar. max-content
       clamped by max-width gives it the real 96vw: 360 x 140 as it was, 360 x 171
       with the font and colour groups. */
    .se-savebar{position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:95;display:flex;
      flex-wrap:wrap;justify-content:center;width:max-content;max-width:min(96vw,1000px);
      gap:10px;align-items:center;padding:10px 16px;border-radius:14px;border:1px solid rgba(235,225,210,.25);
      background:rgba(8,11,20,.95);color:#a8a29a;font:500 .82rem system-ui,sans-serif;box-shadow:0 12px 34px rgba(0,0,0,.5)}
    .se-savebar button{border:1px solid rgba(235,225,210,.25);background:none;color:#f2ede4;font:600 .78rem system-ui;
      padding:8px 14px;border-radius:9px;cursor:pointer}
    .se-savebar button:disabled{opacity:.45;cursor:default}
    .se-fmt{display:inline-flex;align-items:center;gap:3px;flex-wrap:wrap;padding:0 10px;
      border-left:1px solid rgba(235,225,210,.18);border-right:1px solid rgba(235,225,210,.18)}
    .se-fmt b{margin:0 3px 0 7px;font:600 .6rem/1 system-ui,sans-serif;letter-spacing:.09em;
      text-transform:uppercase;opacity:.6;white-space:nowrap}
    .se-fmt b:first-child{margin-left:0}
    .se-fmt i{min-width:36px;text-align:center;font:600 .74rem/1 system-ui,sans-serif;font-style:normal;color:#f2ede4}
    .se-savebar .se-fmt button{padding:5px 9px;font-size:.72rem;line-height:1}
    .se-fmt select{background:#161617;color:#f2ede4;border:1px solid rgba(235,225,210,.25);
      border-radius:8px;padding:5px 7px;font:600 .72rem system-ui,sans-serif;max-width:132px}
    .se-savebar .se-fmt button.se-sw{width:17px;height:17px;padding:0;border-radius:5px;
      border:1px solid rgba(0,0,0,.45);box-shadow:0 0 0 1px rgba(235,225,210,.25)}
    .se-savebar .se-fmt button.se-sw.on{box-shadow:0 0 0 2px #e0b48b}
    .se-savebar .se-fmt button[data-al].on{background:#e0b48b;color:#161617;border-color:#e0b48b}
    /* The guides: over everything, through to nothing. Admin-only, like the rest
       of this stylesheet — it is injected when the editor opens and a visitor
       never loads it, so these rules cannot reach a reader's page. */
    .se-guides{position:fixed;inset:0;z-index:2147483000;pointer-events:none;
      opacity:0;transition:opacity .14s ease}
    .se-guides.show{opacity:1}
    .se-guides .se-g{position:absolute;top:0;bottom:0;width:1px;margin-left:-.5px;
      background:rgba(235,225,210,.2)}
    .se-guides .se-g.mid{background:rgba(224,180,139,.45)}
    .se-guides .se-g.third{background:rgba(235,225,210,.12)}
    .se-guides .se-g.on{background:#e0b48b;box-shadow:0 0 0 1px rgba(224,180,139,.3)}
    .se-guides .se-gbox{position:absolute;border:1px dashed rgba(224,180,139,.7);border-radius:2px}
    @media (prefers-reduced-motion:reduce){.se-guides{transition:none}}
    .se-fmt input[type="color"]{width:28px;height:24px;padding:0;cursor:pointer;background:none;
      border:1px solid rgba(235,225,210,.25);border-radius:7px}
    .se-fmt input[type="color"].on{border-color:#e0b48b}
    .se-fmt input[type="color"]:disabled{opacity:.4;cursor:default}
    .se-fmt input[type="color"]::-webkit-color-swatch-wrapper{padding:2px}
    .se-fmt input[type="color"]::-webkit-color-swatch{border:0;border-radius:4px}
    /* the quick swatches are the first thing to go when the bar has to wrap on a phone;
       the full picker beside them does everything they do */
    @media (max-width:640px){.se-fmt .se-sw{display:none}}
    .se-primary{background:linear-gradient(100deg,#efe7d8,#e0b48b,#d9744a)!important;color:#121110!important;border-color:transparent!important}
    .se-overlay{position:absolute;top:0;left:0;z-index:85;cursor:crosshair}
    .se-overlay canvas{display:block;touch-action:none}
    .se-pinlayer{position:absolute;top:0;left:0;width:100%;z-index:84;pointer-events:none}
    .se-pinlayer svg{position:absolute;top:0;left:0;pointer-events:none}
    .se-pin{position:absolute;transform:translate(-50%,-50%);width:26px;height:26px;border-radius:50%;
      border:2px solid #fff;background:#ff5470;color:#fff;font:700 .72rem system-ui;cursor:pointer;
      pointer-events:auto;box-shadow:0 4px 14px rgba(0,0,0,.45)}
    .se-pop{position:absolute;z-index:96;transform:translate(-50%,12px);max-width:300px;padding:12px 14px;
      border-radius:12px;border:1px solid rgba(235,225,210,.3);background:rgba(8,11,20,.97);color:#f2ede4;
      font:500 .84rem/1.45 system-ui;pointer-events:auto;box-shadow:0 16px 40px rgba(0,0,0,.55)}
    .se-pop p{margin:0 0 10px}
    .se-pop div{display:flex;gap:6px;flex-wrap:wrap}
    .se-pop button{border:1px solid rgba(235,225,210,.3);background:none;color:#f2ede4;font:600 .72rem system-ui;
      padding:6px 10px;border-radius:8px;cursor:pointer}
    .se-sections label{display:block;margin:6px 0;cursor:pointer;color:#c9d4e8}
    .se-sections p{margin:12px 0 4px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;opacity:.6}
    .se-sections p:first-child{margin-top:0}
    .se-none{opacity:.45}
    .se-prop{display:flex;align-items:center;gap:10px;flex-wrap:wrap;
      border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:6px 9px;margin:5px 0}
    .se-prop b{min-width:86px;font-weight:600}
    .se-prop span{display:inline-flex;align-items:center;gap:4px;font-size:12px;opacity:.85}
    .se-sections div{margin-top:10px}
    .se-toast{position:fixed;left:50%;transform:translate(-50%,10px);bottom:64px;z-index:97;opacity:0;
      padding:9px 16px;border-radius:10px;background:rgba(8,11,20,.95);border:1px solid rgba(224,180,139,.4);
      color:#f2ede4;font:500 .82rem system-ui;transition:.25s;pointer-events:none}
    .se-toast.show{opacity:1;transform:translate(-50%,0)}
    @media (max-width:640px){.se-pill{right:10px;bottom:10px}.se-pill button{padding:8px 8px;font-size:.64rem}}`;
    const s = document.createElement('style');
    s.textContent = css;
    document.head.appendChild(s);
  }
})();
