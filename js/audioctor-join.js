/* ═══════════ Audioctor's way in: sign-up and sign-in (2026-12-31, Ori: "wow, and inviting") ═══════════
   The account card (js/account-ui.js) on Audioctor's pages becomes a whole screen: black, one line, two fields, and the app's own
   lava ball beside them. The ball answers: every key moves it, a field that is right sends it a drop and it warms and grows, and when
   the account is made it fills the screen. js/account-ui.js loads this file and apps/audioctor-join.css where the page is Audioctor's;
   the form, its checks and its calls stay there. On apps/audioctor-connect.html (body.aj-page) the ball is the page's own, under
   every step. Without WebGL the ball is a still one (CSS); with reduced motion it stands. */
(function () {
  'use strict';
  const modal = document.querySelector('.auth-modal'); if (!modal || modal.classList.contains('aj')) return;
  const card = modal.querySelector('.auth-card'), form = modal.querySelector('#authForm'), body = modal.querySelector('.auth-body'), ok = modal.querySelector('.auth-ok');
  if (!document.querySelector('link[href*="Archivo"]')) { const f = document.createElement('link'); f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap'; document.head.append(f); }
  const page = document.body.classList.contains('aj-page'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (t, c) => { const e = document.createElement(t); e.className = c; return e; };

  /* the card: a seat for the ball, the password that can be looked at, Google first */
  const seat = el('div', 'aj-seat'); seat.setAttribute('aria-hidden', 'true'); card.prepend(seat); modal.classList.add('aj');
  const mark = el('img', 'aj-mark'); mark.src = '/apps/audioctor-logo.png?v=2'; mark.alt = 'Audioctor'; if (!page) card.prepend(mark);
  const pw = form.password, eye = el('button', 'aj-eye'); eye.type = 'button'; eye.textContent = 'Show'; eye.setAttribute('aria-label', 'Show the password');
  pw.parentElement.append(eye);
  const hide = () => { pw.type = 'password'; eye.textContent = 'Show'; eye.setAttribute('aria-label', 'Show the password'); };
  eye.addEventListener('click', (e) => { e.preventDefault(); if (pw.type === 'text') hide(); else { pw.type = 'text'; eye.textContent = 'Hide'; eye.setAttribute('aria-label', 'Hide the password'); } pw.focus(); });
  form.email.placeholder = 'you@example.com'; form.email.inputMode = 'email'; form.email.autocapitalize = 'off'; form.email.spellcheck = false;
  const social = body.querySelector('.auth-social'), alt = body.querySelector('.auth-alt'); body.insertBefore(social, form); body.insertBefore(alt, form);

  /* ── the ball ── */
  const cv = el('canvas', 'aj-lava'); cv.setAttribute('aria-hidden', 'true'); (page ? document.body : modal).prepend(cv);
  const FS = `precision highp float;uniform vec2 size;uniform float t,scale,heat,amp,tall;uniform vec3 b[7];
float hash2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),u.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),u.x),u.y);}
float f4(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
float f3(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
vec3 ramp(float v){v=clamp(v,0.,1.)*4.;vec3 a=vec3(.30,.22,.66),b=vec3(.62,.34,.80),c=vec3(.96,.42,.62),d=vec3(.98,.66,.42),e=vec3(.96,.88,.60);return v<1.?mix(a,b,v):v<2.?mix(b,c,v-1.):v<3.?mix(c,d,v-2.):mix(d,e,v-3.);}
vec3 liquid(vec2 p,float t){vec2 q=vec2(f4(p+.03*t),f4(p+vec2(5.2,1.3)-.025*t));vec2 r=vec2(f4(p+2.2*q+vec2(1.7,9.2)+.04*t),f4(p+2.2*q+vec2(8.3,2.8)-.03*t));vec2 w=p+2.4*r;float m=smoothstep(.25,.75,f4(w)),g=pow(1.-abs(2.*f3(w*4.+.05*t)-1.),3.),v=.04+.9*clamp(.86*m+.14*g,0.,1.);return ramp(v*mix(.74,1.06,heat)+.05*heat);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
void main(){vec2 p=vec2(gl_FragCoord.x,tall-gl_FragCoord.y)/scale,q=p-b[0].xy;float R=b[0].z,a=atan(q.y,q.x);
float wob=sin(3.*a+t*1.3)*.5+sin(5.*a-t*.9)*.3+sin(2.*a+t*.6)*.2,buzz=amp*(sin(17.*a+t*9.)*.6+sin(29.*a-t*13.)*.4);
float d=length(q)-R-wob*.022*R-buzz*.028*R;for(int i=1;i<7;i++)if(b[i].z>.5)d=smin(d,length(p-b[i].xy)-b[i].z,R*.52);
if(d>R*.9){gl_FragColor=vec4(0.);return;}
float in1=1.-smoothstep(-.8,.8,d),deep=clamp(-d/R,0.,1.),dome=sqrt(max(0.,1.-(1.-deep)*(1.-deep)));vec3 col=vec3(0.);
if(d<1.){vec2 bend=q*(1.+.55*(1.-dome))/(R*1.05);col=liquid(bend+vec2(3.1,7.7),t*1.1);vec2 n=normalize(q+1e-4)*(1.-dome);
col*=.62+.5*dome;col*=1.-.34*clamp(dot(n,vec2(.55,.83)),0.,1.);col+=vec3(1.,.55,.75)*pow(1.-deep,9.)*.34;
vec2 h=(q-vec2(-.34,-.52)*R)/(R*vec2(.42,.23));float s=max(0.,1.-dot(h,h));col+=vec3(1.,.97,.94)*s*s*.34;}
float o=max(d,0.),glow=(1.-in1)*(exp(-o/(R*.06))*.42+exp(-o/(R*.30))*.26*(1.-smoothstep(R*.5,R*.9,o)));vec3 gc=mix(vec3(.55,.36,1.),vec3(1.,.42,.55),heat);
gl_FragColor=vec4(col*in1+gc*glow,clamp(in1+glow,0.,1.));}`;
  let gl = null, u = {}, k = 1;
  (function () {
    const x = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!x) return;
    const sh = (kind, s) => { const o = x.createShader(kind); x.shaderSource(o, s); x.compileShader(o); return o; }, p = x.createProgram();
    x.attachShader(p, sh(x.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); x.attachShader(p, sh(x.FRAGMENT_SHADER, FS)); x.linkProgram(p); if (!x.getProgramParameter(p, x.LINK_STATUS)) return;
    x.useProgram(p); x.bindBuffer(x.ARRAY_BUFFER, x.createBuffer()); x.bufferData(x.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), x.STATIC_DRAW);
    const a = x.getAttribLocation(p, 'p'); x.enableVertexAttribArray(a); x.vertexAttribPointer(a, 2, x.FLOAT, false, 0, 0);
    ['size', 't', 'scale', 'heat', 'amp', 'tall', 'b'].forEach((n) => (u[n] = x.getUniformLocation(p, n))); gl = x;
  })();
  document.documentElement.classList.toggle('aj-flat', !gl);
  cv.addEventListener('webglcontextlost', () => { gl = null; document.documentElement.classList.add('aj-flat'); });

  const S = { x: 0, y: 0, r: 0, heat: 0, amp: 0, kick: 0, flood: 0, set: false }, to = { heat: 0, flood: 0, grow: 0 }, drops = [], at = { x: 0, y: 0 };
  let raf = 0, was = 0, slow = 0, t = 40 * Math.random();
  const clamp = (v) => Math.min(1, Math.max(0, v)), shown = () => !modal.hidden || page;
  const where = () => { const s = !modal.hidden ? seat : document.querySelector('.aj-page-seat') || seat, r = s.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.min(r.width, r.height) / 2 }; };
  function size() { const w = innerWidth, h = innerHeight, W = Math.round(w * k), H = Math.round(h * k); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } }
  function frame(ms) {
    raf = 0; if (!shown() || !gl) return; const dt = Math.min(.05, (ms - was) / 1000 || .016); was = ms; t += dt * (1 + 1.5 * S.amp);
    // a computer that cannot keep up gets fewer points, not fewer frames
    if (dt < .049) slow = slow * .96 + (dt > .026 ? .04 : 0); if (slow > .7 && k > .85) { k *= .8; slow = 0; }
    size(); const w = where(), e = still || !S.set ? 1 : 1 - Math.exp(-dt * 5.5); S.set = true;
    S.x += (w.x + (still ? 0 : at.x) - S.x) * e; S.y += (w.y + (still ? 0 : at.y) - S.y) * e; S.r += (w.r * (1 + to.grow) - S.r) * e;
    S.heat += (to.heat - S.heat) * (still ? 1 : 1 - Math.exp(-dt * 2.6)); S.amp *= Math.exp(-dt * 3.4); S.kick *= Math.exp(-dt * 4.2); S.flood += (to.flood - S.flood) * (1 - Math.exp(-dt * (to.flood ? 3.4 : 5)));
    const far = Math.hypot(innerWidth, innerHeight) * 1.1, R = (S.r * (1 + .05 * S.kick + (still ? 0 : .012 * Math.sin(t * 1.1)))) * (1 - S.flood) + far * S.flood, b = [S.x, S.y, R];
    for (let i = 0; i < 3; i++) { const a = t * (.23 + .07 * i) + i * 2.3, d = S.r * (1.04 + .32 * Math.sin(t * .37 + i * 1.9)); b.push(S.x + Math.cos(a) * d, S.y + Math.sin(a * 1.13) * d, S.r * [.2, .15, .11][i] * (1 - S.flood)); }
    for (let i = drops.length - 1; i >= 0; i--) { const q = drops[i]; q.u += dt / .85; if (q.u >= 1) { drops.splice(i, 1); S.kick = 1; S.amp = Math.max(S.amp, .8); } }
    for (let i = 0; i < 3; i++) { const q = drops[i]; if (!q) { b.push(0, 0, 0); continue; } const v = q.u * q.u * (3 - 2 * q.u), y = Math.sin(v * Math.PI) * -90; b.push(q.x + (S.x - q.x) * v, q.y + (S.y - q.y) * v + y, 15 + 10 * v); }
    gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(u.size, innerWidth, innerHeight); gl.uniform1f(u.t, t % 1200); gl.uniform1f(u.scale, k); gl.uniform1f(u.heat, S.heat); gl.uniform1f(u.amp, clamp(S.amp)); gl.uniform1f(u.tall, cv.height); gl.uniform3fv(u.b, new Float32Array(b)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!still || S.flood > .001 && S.flood < .999) next();
  }
  const next = () => { if (!raf && gl) raf = requestAnimationFrame(frame); };
  k = Math.min(1.5, devicePixelRatio || 1); addEventListener('resize', next); addEventListener('scroll', next, { passive: true });
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { at.x = (e.clientX / innerWidth - .5) * 34; at.y = (e.clientY / innerHeight - .5) * 34; }, { passive: true });

  /* what the form tells it */
  const right = { email: false, password: false };
  const good = (n) => n === 'email' ? /^\S+@\S+\.\S{2,}$/.test(form.email.value.trim()) : pw.value.length >= 8;
  function look(n, typed) {
    const g = good(n); form[n].closest('.auth-field').classList.toggle('good', g);
    if (g && !right[n] && typed && !still) { const r = form[n].getBoundingClientRect(); if (drops.length < 3) drops.push({ x: r.left + 26, y: r.top + r.height / 2, u: 0 }); }
    right[n] = g; const c = +right.email + +right.password; to.heat = .28 + .36 * c; to.grow = .06 * c; next();
  }
  ['email', 'password'].forEach((n) => { form[n].addEventListener('input', () => { if (!still) S.amp = Math.min(1, S.amp + .3); look(n, true); }); form[n].addEventListener('change', () => look(n, true)); });
  const typing = () => modal.classList.toggle('aj-typing', form.contains(document.activeElement) && document.activeElement.matches('input:not([type=checkbox])'));
  form.addEventListener('focusin', typing); form.addEventListener('focusout', () => setTimeout(typing, 60));

  /* opened, done, closed: seen on the card itself, so account-ui.js knows nothing of a ball */
  function state() {
    if (modal.hidden) { hide(); modal.classList.remove('aj-typing', 'aj-in'); to.flood = 0; } else requestAnimationFrame(() => modal.classList.add('aj-in'));
    if (!modal.hidden && !ok.hidden) { to.flood = 1; to.heat = 1; S.amp = 1; } else to.flood = 0;
    document.documentElement.classList.toggle('aj-flood', !modal.hidden && !ok.hidden); look('email'); look('password'); next();
  }
  new MutationObserver(state).observe(modal, { attributes: true, attributeFilter: ['hidden'] }); new MutationObserver(state).observe(ok, { attributes: true, attributeFilter: ['hidden'] });
  // account-ui.js empties the password by itself (a wrong one, an email that has an account): the tick goes with it
  new MutationObserver(() => { look('email'); look('password'); }).observe(body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });
  /* the page's steps can call on it too: a good answer is a kick, the end is warm */
  window.AudioctorBall = { kick() { S.kick = 1; S.amp = 1; next(); }, warm(v) { to.heat = v; next(); } };
  state();
})();
