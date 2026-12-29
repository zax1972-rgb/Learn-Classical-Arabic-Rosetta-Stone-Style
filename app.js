/* Classical Arabic in Pictures: the interface. Every word, sentence and rule lives in course.js, which tools/build.py writes. */
'use strict';
(() => {
const D = window.COURSE, B = window.BUNDLE || null, root = document.documentElement;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#main'), pop = $('#pop'), dlg = $('#dlg'), play = $('#play');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const nq = c => `<svg class="nq ${c}" viewBox="-10 -10 212 217" aria-hidden="true"><use href="#nq"/></svg>`;
const plural = (n, a, b = a + 's') => `${n.toLocaleString('en-GB')} ${n === 1 ? a : b}`;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = ms => new Promise(f => setTimeout(f, ms));
const DAY = 864e5, GAPS = [0, 1, 3, 7, 16, 35, 90];

/* ---------- saved data (this device only) ---------- */
const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
};
const prefs = Object.assign({ en: 1, ro: 0, size: 1, theme: 'auto', rate: 1, mic: 'auto' }, ls.get('apc:prefs', {}));
const fresh = () => ({ a: {}, w: {}, t: {}, last: null }); // a: steps, w: words, t: tests
let ST = ls.get('apc:students', null); if (!ST?.list?.length) ST = { me: '1', list: [{ id: '1', name: '' }] };
const student = () => ST.list.find(x => x.id === ST.me) || ST.list[0], pkey = id => id === '1' ? 'apc:p' : 'apc:p:' + id;
const loadP = () => Object.assign(fresh(), ls.get(pkey(student().id), {}));
let P = loadP();
const save = () => ls.set(pkey(student().id), P), saveST = () => ls.set('apc:students', ST), savePrefs = () => { ls.set('apc:prefs', prefs); applyPrefs(); };
function applyPrefs() {
  if (prefs.theme === 'auto') delete root.dataset.theme; else root.dataset.theme = prefs.theme;
  root.dataset.en = prefs.en ? 1 : 0; if (prefs.ro) root.dataset.ro = 1; else delete root.dataset.ro;
  root.style.setProperty('--us', prefs.size * 1.22);
}
applyPrefs();

/* ---------- the course ---------- */
const U = D.units, by = {};
U.forEach((u, i) => {
  u.ix = i; by[u.id] = u; u.name = 'Lesson ' + u.id; u.no = u.id;
  u.w.forEach(x => { x.t = 'w'; x.un = u; }); u.k.forEach(x => { x.t = 'k'; x.un = u; });
  u.s.forEach(x => { x.t = 's'; x.un = u; x.i = x.i.map(([w, n]) => ({ w, ar: D.an[n][0], en: D.an[n][1], r: D.an[n][2], k: D.an[n][3], g: D.an[n][4] })); });
  u.sets = []; u.k.forEach(k => { const g = u.sets[u.sets.length - 1]; if (g && g.t === k.g) g.k.push(k); else u.sets.push({ t: k.g, k: [k] }); });
});
const WORDS = new Map(); U.forEach(u => u.w.forEach(x => { if (!WORDS.has(x.u)) WORDS.set(x.u, x); }));
const ACT = {
  pics: { n: 'Pictures', d: 'Look, listen and tap', i: 'grid' }, listen: { n: 'Listening', d: 'Hear it, then find it', i: 'ear' },
  read: { n: 'Reading', d: 'Read it, then find it', i: 'book' }, gram: { n: 'Grammar', d: 'The rules, then the missing word', i: 'gap' },
  irab: { n: 'I‘rab', d: 'Analyse every word', i: 'list' },
  write: { n: 'Writing', d: 'Build sentences and spell words', i: 'pen' }, speak: { n: 'Speaking', d: 'Say it aloud', i: 'mic' },
  test: { n: 'Test', d: 'Words and grammar', i: 'quiz' },
};
const PASS = 80;
const acts = () => ['pics', 'listen', 'read', 'gram', 'irab', 'write', 'speak'], flow = u => [...acts(u), 'test'];
const actName = (u, a) => ACT[a].n, actDesc = (u, a) => ACT[a].d;
const score = (u, a) => a === 'test' ? P.t[u.id]?.b : P.a[u.id]?.[a];
const state = (u, a) => { const v = score(u, a); return v == null ? '' : v >= PASS ? 'done' : 'seen'; };
const passed = u => state(u, 'test') === 'done';
function nextStep() {
  const from = P.last ? by[P.last[0]]?.ix ?? 0 : 0;
  for (let k = 0; k < U.length; k++) { const u = U[(from + k) % U.length], a = flow(u).find(a => state(u, a) !== 'done'); if (a) return [u, a]; }
  return [U[0], 'pics'];
}

/* ---------- Arabic text ---------- */
const plain = t => String(t ?? '').replace(/[⟦⟧]/g, '');
const TOK = /[^\s.؟?،!:()⟦⟧]+/g;
const toks = t => plain(t).match(TOK) || [];
const words = t => { // each word can be tapped
  let o = '', on = false, at = 0, m; const re = /([⟦⟧])|([^\s.؟?،!:()⟦⟧]+)/g, s = String(t).replace(/([^\s⟦])⟦(.+?)⟧/g, '$1$2'); // a joined letter stays joined
  while ((m = re.exec(s))) {
    o += esc(s.slice(at, m.index)); at = re.lastIndex;
    if (m[1]) on = m[1] === '⟦'; else o += D.lex[m[2]] ? `<span class="w${on ? ' hl' : ''}">${esc(m[2])}</span>` : esc(m[2]);
  }
  return o + esc(s.slice(at));
};
const ur = (t, tag = 'p', c = '') => `<${tag} class="ur ${c}" lang="ar" dir="rtl">${words(t)}</${tag}>`;
const urx = (t, tag = 'span', c = '') => `<${tag} class="ur ${c}" lang="ar" dir="rtl">${esc(plain(t))}</${tag}>`;
const PUN = { '؟': '?', '،': ',' };
const roman = t => { const s = plain(t).replace(TOK, w => D.lex[w]?.[0] ?? w).replace(/[؟،]/g, c => PUN[c]); return s; };
const ro = (x, c = '') => `<span class="ro ${c}" lang="ar-Latn">${esc(x.t === 's' ? roman(x.u) : toks(x.u).map(w => D.lex[w]?.[0] ?? '').join(' '))}</span>`;
const vs = x => x.vs ? ` <span class="vs">Qur’an ${x.vs}</span>` : ''; // the sentence is an extract from the Qur'an
const en = (x, c = '') => `<span class="en ${c}">${esc(x.e)}</span>${vs(x)}`;
const tip = t => esc(t).replace(/&quot;(.+?)&quot;/g, '“$1”').replace(/ - /g, ' – ').replace(/\*\*(.+?)\*\*/g, (_, x) => `<b class="hl">${x}</b>`).replace(/[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF](?:[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF\s،←…]*[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF])?/g, m => `<span class="ur" lang="ar" dir="rtl">${words(m)}</span>`);

/* ---------- pictures and recordings ---------- */
const blobs = {};
const fromB64 = (b, type) => { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type }); };
const local = (k, type) => blobs[k] ||= URL.createObjectURL(fromB64(B[k], type));
const picUrl = n => B ? local('pics/' + n, 'image/webp') : `pics/${n}.webp?${D.ph[n]}`;
Pics.setSrc((_, n) => picUrl(n));
const pic = (x, label) => Pics.draw(x.p, label ?? x.e);
const SILENT = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAAAA';
const snd = {
  el: new Audio(), urls: new Map(), n: 0, un: false, cut: null,
  // Safari on iPhone and iPad only lets a sound player start by itself once it has been started inside a tap
  unlock() { if (this.un) return; this.un = true; if (!this.el.src) this.el.src = SILENT; try { this.el.play().catch(() => {}); } catch {} },
  url(id) {
    if (this.urls.has(id)) return this.urls.get(id);
    const q = (B ? Promise.resolve().then(() => fromB64(B['audio/' + id], 'audio/mpeg')) : fetch(`audio/${id}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })).then(b => URL.createObjectURL(b));
    this.urls.set(id, q); q.catch(() => this.urls.delete(id));
    if (this.urls.size > 160) { const [k, v] = this.urls.entries().next().value; this.urls.delete(k); v.then(u => URL.revokeObjectURL(u), () => {}); }
    return q;
  },
  stop() { this.n++; this.cut?.(); try { this.el.pause(); } catch {} $$('.say.on').forEach(b => b.classList.remove('on')); },
  // resolves true when the clip has been heard to the end
  async play(src, btn) {
    this.stop(); const me = this.n, el = this.el;
    btn?.classList.add('on');
    try {
      const u = src.startsWith?.('blob:') ? src : await this.url(src); if (me !== this.n) return false;
      el.src = u; el.playbackRate = src.startsWith?.('blob:') ? 1 : prefs.rate; el.preservesPitch = true;
      const end = new Promise(f => { this.cut = f; el.onended = f; el.onerror = f; });
      await el.play(); await end;
    } catch (e) {
      if (me === this.n && e?.name !== 'AbortError') toast(e?.name === 'NotAllowedError' ? 'Tap the speaker to hear it.' : 'This recording is not on your device yet. Connect to the internet, or use the download button on the home page.');
      await wait(400);
    }
    btn?.classList.remove('on'); return me === this.n;
  },
};
for (const t of ['touchend', 'click', 'keydown']) addEventListener(t, () => snd.unlock(), { capture: true, passive: true });
const sayB = (x, c = '') => `<button class="say ${c}" data-say="${x.a}" aria-label="Listen">${ic('say')}</button>`;

/* ---------- visitors ---------- */
// Unique visitors, through GoatCounter (no cookies, nothing personal), as on the other websites. Only on the live website.
// A device is counted the first time it opens the site, and not again unless its browser data is cleared.
const VIS = { gc: 'https://zax1972.goatcounter.com', path: '/Learn-Classical-Arabic-Rosetta-Stone-Style/unique-visitors', n: 0, mine: !!ls.get('apc:counted') };
function drawVisits() { const e = $('#visits'), n = VIS.n && Math.max(VIS.n, +VIS.mine); if (!e) return; e.hidden = !n; if (n) e.textContent = `👁️ ${n.toLocaleString('en-GB')} unique visitor${n === 1 ? '' : 's'}`; }
// GoatCounter keeps each answer for hours; a different start date each hour, all before this site began, gets a fresh one
const readVisits = () => fetch(`${VIS.gc}/counter/${encodeURIComponent(VIS.path)}.json?start=2026-11-${String(new Date().getUTCHours() + 1).padStart(2, '0')}`)
  .then(r => r.ok || r.status === 404 ? r.json() : Promise.reject()).then(j => { VIS.n = Math.max(parseInt(String(j.count || 0).replace(/\D/g, ''), 10) || 0, +VIS.mine); drawVisits(); }).catch(() => {});
function countVisit() {
  if (!/\.github\.io$/.test(location.hostname) || !navigator.onLine) return;
  if (VIS.mine) return readVisits();
  window.goatcounter = { no_onload: true, no_events: true };
  const s = document.createElement('script'); s.async = true; s.dataset.goatcounter = VIS.gc + '/count'; s.src = 'https://gc.zgo.at/count.js';
  s.onload = () => {
    // no_session: pupils who share one school connection are still counted separately
    try { const g = window.goatcounter; if (!g.filter()) { g.count({ path: VIS.path, title: 'Classical Arabic in Pictures: unique visitors', no_session: true }); VIS.mine = true; ls.set('apc:counted', 1); } } catch {}
    setTimeout(readVisits, 900);
  };
  s.onerror = readVisits; document.head.append(s);
}

/* ---------- small helpers ---------- */
let toastT; const toast = t => { const e = $('#toast'); e.textContent = t; clearTimeout(toastT); toastT = setTimeout(() => { e.textContent = ''; }, 4600); };
function openDlg(title, html) {
  closePop(); dlg.innerHTML = `<div class="dh"><h2>${title}</h2><button class="ib" data-act="dlg-x" aria-label="Close">${ic('close')}</button></div><div>${html}</div>`;
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
}
function show(html, title) { closePop(); main.innerHTML = html; document.title = title ? `${title} | Classical Arabic in Pictures` : 'Classical Arabic in Pictures'; }
const closePop = () => { pop.hidden = true; $$('.w.on').forEach(e => e.classList.remove('on')); };
function openPop(el) {
  const w = el.textContent, l = D.lex[w]; if (!l) return;
  closePop(); el.classList.add('on');
  pop.innerHTML = `<div class="r1">${urx(w, 'p')}${l[2] ? `<button class="say lo" data-say="${l[2]}" aria-label="Listen">${ic('say')}</button>` : ''}</div><p class="g">${esc(l[1])}</p><p class="ro keep">${esc(l[0])}</p>`;
  pop.hidden = false;
  const r = el.getBoundingClientRect(), h = pop.offsetHeight, wd = pop.offsetWidth;
  pop.style.left = Math.max(10, Math.min(innerWidth - wd - 10, r.left + r.width / 2 - wd / 2)) + 'px';
  pop.style.top = (r.bottom + h + 10 < innerHeight ? r.bottom + 6 : Math.max(8, r.top - h - 6)) + 'px';
  if (l[2]) snd.play(l[2], $('.say', pop));
}

/* ---------- words to come back to ---------- */
const dueWords = () => Object.entries(P.w).filter(([k, v]) => v[1] <= Date.now() && WORDS.has(k)).map(([k]) => WORDS.get(k));
function grade(x, ok, step) { // step: a review answer moves a known word further away
  if (x.t !== 'w') return; const v = P.w[x.u];
  if (!ok) P.w[x.u] = [0, Date.now()];
  else if (step) { const b = Math.min((v?.[0] ?? 0) + 1, GAPS.length - 1); P.w[x.u] = [b, Date.now() + GAPS[b] * DAY]; }
}

/* ================= exercises ================= */
let run = 0, stage, foot, onKey = null;
const keyed = () => $$('[data-k]', stage).filter(b => !b.disabled && b.offsetParent);
function shell(title) {
  Pics.setLazy(false);
  document.body.classList.add('playing'); play.hidden = false;
  play.innerHTML = `<div class="pt"><button class="ib" data-act="quit" aria-label="Stop and go back">${ic('close')}</button><div class="bar" role="progressbar" aria-label="Progress"><i></i></div><span class="cnt"></span>
   <button class="ib" data-act="slow" aria-label="Slow speech" aria-pressed="${prefs.rate < 1}">${ic(prefs.rate < 1 ? 'slow' : 'speed')}</button><button class="ib" data-act="display" aria-label="Display and sound">${ic('aa')}</button></div>
   <div class="stage" tabindex="-1" aria-label="${esc(title)}"></div><div class="foot" aria-live="polite"></div>`;
  stage = $('.stage', play); foot = $('.foot', play);
}
const setFoot = (cls, html = '', btn = '') => { foot.className = 'foot ' + cls; foot.innerHTML = `<div class="m">${html}</div>${btn ? `<button class="btn main" data-next>${btn}</button>` : ''}`; };
const pressed = () => new Promise(f => { foot.onclick = e => { if (e.target.closest('[data-next]')) { foot.onclick = null; f(); } }; });
const praise = () => ['Yes', 'Right', 'Well done', 'Correct'][Math.random() * 4 | 0];
const back = x => `<b class="ur" lang="ar" dir="rtl" style="font-size:1.25rem;line-height:1.9;font-weight:400">${words(x.u)}</b>${ro(x)} ${en(x)}`;
// Nothing moves on by itself once an answer is showing: it stays until the student presses Next
async function next() { const go = pressed(); $('[data-next]', foot).focus({ preventScroll: true }); await go; snd.stop(); }
// Shows the answer, says it, and waits for Next
async function settle(x, first, sayIt = true) {
  const me = run; setFoot(first ? 'good' : '', back(x), 'Next');
  if (sayIt) snd.play(x.a); await next();
  return me === run;
}
const picCard = (x, i, cap = '') => `<button class="card" data-i="${i}" data-k="${i + 1}">${pic(x)}${cap ? `<span class="cap">${cap}</span>` : '<span class="cap"></span>'}</button>`;
const capOf = x => `${urx(x.u)}${ro(x)}${en(x)}`;
const mark = (b, ok) => { b.classList.remove('good', 'bad'); void b.offsetWidth; b.classList.add(ok ? 'good' : 'bad'); if (b.classList.contains('card')) { $('.mk', b)?.remove(); b.insertAdjacentHTML('beforeend', `<span class="mk pop-in">${ic(ok ? 'check' : 'close')}</span>`); if (!ok) setTimeout(() => { if (b.classList.contains('bad')) { b.classList.remove('bad'); $('.mk', b)?.remove(); } }, 900); } };
// waits for a tap on one of the answers; each wrong tap calls miss
const choose = (sel, right, miss) => new Promise(done => {
  let n = 0;
  stage.onclick = e => {
    const b = e.target.closest(sel); if (!b || b.disabled) return;
    if (right(b)) { stage.onclick = null; mark(b, true); done(n === 0); }
    else { n++; mark(b, false); miss?.(n, b); }
  };
});
const others = (x, pool, n) => { // different picture, different words
  const seen = new Set([x.p]), txt = new Set([plain(x.u)]), o = [];
  for (const y of shuffle(pool)) if (!seen.has(y.p) && !txt.has(plain(y.u))) { seen.add(y.p); txt.add(plain(y.u)); o.push(y); if (o.length === n) break; }
  return o;
};
const pool = x => { const p = x.un[x.t]; return p.length > 5 ? p : [...p, ...U[Math.max(0, x.un.ix - 1)][x.t]]; };

/* meet four new words */
const meet = xs => async () => {
  const me = run;
  stage.innerHTML = `<p class="ask-l">Look and listen. Tap a picture to hear it again.</p><div class="grid">${xs.map((x, i) => picCard(x, i, capOf(x))).join('')}</div>`;
  setFoot('', '', 'Next'); const go = pressed(); let own = false, over = false; go.then(() => { over = true; });
  const one = async i => { const c = $$('.card', stage)[i]; $$('.card.lit', stage).forEach(b => b.classList.remove('lit')); c.classList.add('lit'); const r = await snd.play(xs[i].a); if (me === run) c.classList.remove('lit'); return r && !over; };
  stage.onclick = e => { const b = e.target.closest('.card'); if (b) { own = true; one(+b.dataset.i); } };
  (async () => { await wait(350); for (let i = 0; i < xs.length && !own && !over && me === run; i++) { if (!await one(i)) break; await wait(450); } })();
  await go; stage.onclick = null; return { ok: 0, of: 0 };
};
/* four pictures; hear (and see) each one in turn and tap it */
const hunt = (xs, text = true) => async () => {
  const me = run; let ok = 0; const seen = new Set();
  xs = xs.filter(x => !seen.has(x.p) && seen.add(x.p)); const show = shuffle(xs), order = shuffle(xs);
  stage.innerHTML = `<div class="prompt"></div><div class="grid">${show.map((x, i) => picCard(x, i)).join('')}</div>`;
  for (const x of order) {
    $('.prompt', stage).innerHTML = `${sayB(x, 'pop-in')}${text ? ur(x.u, 'p') : ''}`; setFoot('', text ? 'Tap the picture that matches.' : 'Tap the picture you hear.');
    snd.play(x.a, $('.prompt .say', stage));
    const first = await choose('.card', b => show[b.dataset.i] === x, n => { grade(x, false); snd.play(x.a, $('.prompt .say', stage)); if (n > 1) $$('.card', stage)[show.indexOf(x)].classList.add('sel'); });
    if (me !== run) return; ok += first;
    const c = $$('.card', stage)[show.indexOf(x)]; c.classList.remove('sel'); $('.cap', c).innerHTML = capOf(x);
    if (!await settle(x, first, false)) return;
  }
  return { ok, of: order.length };
};
/* see a picture, choose the words */
const which = x => async () => {
  const me = run, op = shuffle([x, ...others(x, pool(x), 2)]);
  stage.innerHTML = `<p class="ask-l">What does the picture show?</p><div class="single">${pic(x)}</div><div class="opts ${x.t === 'w' ? 'row' : ''}">${op.map((o, i) => `<button class="opt" data-i="${i}" data-k="${i + 1}">${urx(o.u)}</button>`).join('')}</div>`; setFoot('');
  const first = await choose('.opt', b => op[b.dataset.i] === x, (n, b) => { grade(x, false); b.disabled = true; });
  if (me !== run) return; await settle(x, first); return { ok: +first, of: 1 };
};
/* read the words, choose the picture */
const readPic = x => async () => {
  const me = run, op = shuffle([x, ...others(x, pool(x), 3)]);
  stage.innerHTML = `<p class="ask-l">Read, then tap the picture.</p><div class="prompt">${ur(x.u)}</div><div class="grid">${op.map((o, i) => picCard(o, i)).join('')}</div>`; setFoot('');
  const first = await choose('.card', b => op[b.dataset.i] === x, () => grade(x, false));
  if (me !== run) return; await settle(x, first); return { ok: +first, of: 1 };
};
/* hear it only */
const hearPic = x => async () => {
  const me = run, op = shuffle([x, ...others(x, pool(x), 3)]);
  stage.innerHTML = `<p class="ask-l">Listen, then tap the picture.</p><div class="prompt">${sayB(x, 'bigsay')}</div><div class="grid">${op.map((o, i) => picCard(o, i)).join('')}</div>`; setFoot('');
  snd.play(x.a, $('.say', stage));
  const first = await choose('.card', b => op[b.dataset.i] === x, () => { grade(x, false); snd.play(x.a, $('.say', stage)); });
  if (me !== run) return; await settle(x, first, false); return { ok: +first, of: 1 };
};
const hearText = x => async () => {
  const me = run, op = shuffle([x, ...others(x, pool(x), 2)]);
  stage.innerHTML = `<p class="ask-l">Which one do you hear?</p><div class="prompt">${sayB(x, 'bigsay')}</div><div class="opts">${op.map((o, i) => `<button class="opt" data-i="${i}" data-k="${i + 1}">${urx(o.u)}</button>`).join('')}</div>`; setFoot('');
  snd.play(x.a, $('.say', stage));
  const first = await choose('.opt', b => op[b.dataset.i] === x, (n, b) => { grade(x, false); b.disabled = true; snd.play(x.a, $('.say', stage)); });
  if (me !== run) return; await settle(x, first, false); return { ok: +first, of: 1 };
};
/* put four captions under four pictures */
const match = xs => async () => {
  const me = run, a = shuffle(xs), b = shuffle(xs); let ok = 0, pick = null, left = xs.length; const missed = new Set();
  stage.innerHTML = `<p class="ask-l">Tap a word, then tap its picture.</p><div class="grid mt">${a.map((x, i) => picCard(x, i)).join('')}</div><div class="opts mto">${b.map((x, i) => `<button class="opt" data-i="${i}" data-k="${i + 1}">${urx(x.u)}</button>`).join('')}</div>`; setFoot('');
  await new Promise(done => {
    stage.onclick = async e => {
      const o = e.target.closest('.opt'), c = e.target.closest('.card');
      if (o) { $$('.opt.sel', stage).forEach(z => z.classList.remove('sel')); o.classList.add('sel'); pick = o; snd.play(b[o.dataset.i].a); return; }
      if (!c || c.classList.contains('good')) return;
      if (!pick) { toast('Tap a word first.'); return; }
      const x = b[pick.dataset.i];
      if (a[c.dataset.i] === x) { mark(c, true); $('.cap', c).innerHTML = capOf(x); pick.classList.remove('sel'); pick.classList.add('gone'); pick.disabled = true; pick = null; if (!missed.has(x)) ok++; if (!--left) { stage.onclick = null; done(); } }
      else { missed.add(x); grade(x, false); mark(c, false); }
    };
  });
  if (me !== run) return; setFoot('good', `<b>${praise()}</b>`, 'Next'); await next(); return { ok, of: xs.length };
};
/* grammar */
const termCard = k => `<li><div class="th">${urx(k.u, 'b')}${k.a ? sayB(k, 'lo') : ''}</div><b class="tn">${tip(k.n)}</b><p>${tip(k.d)}</p></li>`;
const ruleSet = g => `<div class="rules"><h3>${tip(g.t)}</h3><ul class="tl">${g.k.map(termCard).join('')}</ul></div>`;
const tips = g => async () => {
  stage.innerHTML = `<p class="ask-l">Read the rule. Tap a speaker to hear the Arabic term.</p>${ruleSet(g)}`;
  setFoot('', '', 'Next'); await pressed(); snd.stop(); return { ok: 0, of: 0 };
};
const gap = x => async () => {
  const me = run, op = shuffle(x.o), m = /^(.*)⟦(.+)⟧(.*)$/.exec(x.u);
  stage.innerHTML = `<div class="single" style="width:min(32vh,270px)">${pic(x)}</div><div class="prompt"><p class="ur" lang="ar" dir="rtl">${words(m[1])}<span class="slot">&nbsp;</span>${words(m[3])}</p></div><p class="en keep">${esc(x.e)}</p><div class="opts row">${op.map((o, i) => `<button class="opt" data-i="${i}" data-k="${i + 1}">${urx(o)}</button>`).join('')}</div>`;
  setFoot('', 'Choose the missing word.');
  const first = await choose('.opt', b => op[b.dataset.i] === x.o[0], (n, b) => { b.disabled = true; });
  if (me !== run) return; const s = $('.slot', stage); s.textContent = x.o[0]; s.classList.add('good');
  setFoot(first ? 'good' : '', first ? `<b>${praise()}</b>` : `<b>The answer is ${urx(x.o[0])}</b>`, 'Next');
  snd.play(x.a); await next(); return { ok: +first, of: 1 };
};
/* i'rab: what each word is, its case and its sign */
const an = p => `${urx(p.ar, 'span', 'ana')}<small class="en keep">${esc(p.en)}</small>`;
const irabTable = (x, hide = -1) => `<ol class="ir">${x.i.map((p, i) => `<li class="${i === hide ? 'ask' : ''}">${urx(p.w, 'b')}<span class="an">${i === hide ? '<i>?</i>' : an(p)}</span></li>`).join('')}</ol>`;
const worked = x => async () => {
  stage.innerHTML = `<p class="ask-l">A worked example from the book. Read what each word is.</p><div class="single xs">${pic(x)}</div><div class="prompt">${sayB(x)}${ur(x.u)}</div>${en(x, 'keep')}${irabTable(x)}`;
  setFoot('', '', 'Next'); snd.play(x.a, $('.say', stage)); await pressed(); snd.stop(); return { ok: 0, of: 0 };
};
// three analyses to choose from. The wrong ones are for the same kind of word (verb, particle or noun),
// and never one that could also be called right: DOUBT holds the roles that overlap
const DOUBT = [['substitute', 'explaining noun', 'emphasis', 'adjective', 'joined noun', 'joining particle and the joined noun'],
  ['noun after a genitive particle', 'second term of an iḍāfah', 'genitive particle and its noun', 'the name of Allah'],
  ['past verb', 'the lām of the reply and its verb'], ['past verb', 'past verb with its doer attached', 'verb and its doer', 'verb, doer and object', 'verb of the condition', 'mā (not) and its verb', 'passive past verb', 'defective past verb (sister of kāna)', 'verb of nearness or hope', 'verb of the heart, with its doer attached', 'verb of surprise', 'fixed verb of praise or blame'], ['past verb', 'past verb with its doer attached', 'verb and its doer', 'verb, doer and object', 'verb of the reply', 'mā (not) and its verb', 'passive past verb', 'defective past verb (sister of kāna)', 'verb of nearness or hope', 'verb of the heart, with its doer attached', 'verb of surprise', 'fixed verb of praise or blame'],
  ['present verb', 'passive present verb', 'defective present verb', 'lan and its verb', 'maṣdar particle and its verb', 'the lām of emphasis and a present verb', 'the lām of the reply and its verb'],
  ['present verb', 'passive present verb', 'defective present verb', 'verb of the condition'], ['present verb', 'passive present verb', 'defective present verb', 'verb of the reply'],
  ['subject (starts the sentence)', 'subject and predicate', 'subject, placed after its predicate', 'the one praised or blamed', 'demonstrative noun', 'detached pronoun', 'the mā of surprise'],
  ['predicate', 'predicate, placed first', 'subject and predicate', 'predicate of a sister of kāna', 'predicate of a sister of inna', 'predicate of mā', 'the distinguishing lām and the predicate', 'the lām of emphasis and the predicate'],
  ['noun of a sister of kāna', 'noun of kāda or ʿasā'], ['noun of a sister of inna', 'noun of the lā of total negation'], ['object', 'first object', 'second object', 'object of purpose', 'object of accompaniment'], ['object of purpose', 'ḥāl (state)'],
  ['question noun', 'conditional noun', 'kam of abundance', 'adverb of time', 'adverb of place', 'indeclinable noun', 'relative noun'],
  ['extra particle', 'genitive particle', 'particle of oath'], ['particle of negation', 'lam: negates and makes jussive', 'lan: negates the future', 'the lā of prohibition'], ['particle of emphasis (inna)', 'sister of inna', 'lightened particle'],
  ['conditional particle', 'particle of explanation', 'maṣdar particle'], ['attached pronoun', 'letter of address', 'separating pronoun'], ['verbal noun (acts as a verb)', 'sound noun']];
const clash = (a, b) => a === b || DOUBT.some(g => g.includes(a) && g.includes(b));
// the opening word of an analysis: a wrong answer must not begin with something the right one also says, such as مبتدأ
const HEAD = /^(فاعل|مبتدأ|خبر|مفعول|نعت|بدل|توكيد|حال|تمييز|مستثنى|منادى|معطوف|نائب فاعل)/;
const analyses = (x, i) => {
  const p = x.i[i], o = [p], near = [x.un, ...[1, 2, 3].map(n => U[x.un.ix - n]).filter(Boolean)], far = shuffle(U.filter(u => !near.includes(u)));
  const fit = q => q.g && q.k === p.k && !o.some(z => clash(z.r, q.r)) && !(HEAD.test(q.ar) && p.ar.includes(HEAD.exec(q.ar)[0]));
  for (const u of [...near, ...far]) { if (o.length === 3) break; for (const q of shuffle(u.s.flatMap(y => y.i))) { if (o.length === 3) break; if (fit(q)) o.push(q); } }
  return shuffle(o);
};
const canAsk = x => x.i.map((p, i) => i).filter(i => !/^(attached pronoun|letter of address)$/.test(x.i[i].r));
const parse = (x, i) => async () => {
  const me = run, p = x.i[i], op = analyses(x, i);
  stage.innerHTML = `<div class="single xs">${pic(x)}</div><div class="prompt">${sayB(x)}${ur(x.u)}</div>${en(x)}<p class="qw">What is ${urx(p.w, 'b')}?</p><div class="opts">${op.map((o, k) => `<button class="opt ano" data-i="${k}" data-k="${k + 1}">${an(o)}</button>`).join('')}</div>`; setFoot('');
  const first = await choose('.opt', b => op[b.dataset.i] === p, (n, b) => { b.disabled = true; });
  if (me !== run) return; setFoot(first ? 'good' : '', `${first ? `<b>${praise()}</b> ` : ''}${urx(p.w, 'b')} ${esc(p.en)}`, 'Next'); snd.play(x.a); await next(); return me === run ? { ok: +first, of: 1 } : undefined;
};
/* writing */
const orders = t => { return [t.join(' ')]; };
const build = x => async () => {
  const me = run, t = toks(x.u), good = orders(t); let bank = shuffle(t.map((w, i) => ({ w, i }))), first = true;
  if (t.length > 2 && bank.map(b => b.w).join(' ') === t.join(' ')) bank.reverse();
  let line = [];
  stage.innerHTML = `<div class="single" style="width:min(26vh,230px)">${pic(x)}</div><div class="wave">${sayB(x)}<p class="en keep">${esc(x.e)}</p></div><div class="line" aria-label="Your sentence"></div><div class="bank"></div>`;
  setFoot('', 'Tap the words in order. Arabic runs from right to left.');
  const draw = () => {
    $('.line', stage).innerHTML = line.map((b, i) => `<button class="tw" data-out="${i}">${urx(b.w)}</button>`).join('');
    $('.bank', stage).innerHTML = bank.map((b, i) => `<button class="tw" data-in="${i}" data-k="${i + 1}" ${line.includes(b) ? 'disabled' : ''}>${urx(b.w)}</button>`).join('');
  }; draw();
  await new Promise(done => {
    stage.onclick = async e => {
      const a = e.target.closest('[data-in]'), z = e.target.closest('[data-out]');
      if (a) { const b = bank[a.dataset.in]; line.push(b); if (D.lex[b.w]?.[2]) snd.play(D.lex[b.w][2]); } else if (z) line.splice(+z.dataset.out, 1); else return;
      draw(); if (line.length < t.length) return;
      if (good.includes(line.map(b => b.w).join(' '))) { stage.onclick = null; $$('.line .tw', stage).forEach(b => b.classList.add('opt', 'good')); return done(); }
      if (first) first = false; const keep = []; for (let i = 0; i < line.length && line[i].w === t[i]; i++) keep.push(line[i]);
      $$('.line .tw', stage).forEach((b, i) => { if (i >= keep.length) b.classList.add('opt', 'bad'); }); setFoot('bad', '<b>Not in that order.</b> The words that are right have stayed. Try the rest again.');
      await wait(900); line = keep; draw();
    };
  });
  if (me !== run) return; await settle(x, first); return { ok: +first, of: 1 };
};
const DIA = /[\u064B-\u0652\u0670]/g, letters = w => [...w.replace(DIA, '')];
const spellable = x => x.t === 'w' && !/\s/.test(x.u) && letters(x.u).length > 2 && letters(x.u).length < 8;
const spell = x => async () => {
  const me = run, t = letters(x.u), all = letters('ابتثجحخدذرزسشصضطظعغفقكلمنهوي'); let first = true, got = [];
  const bank = shuffle([...t, ...shuffle(all.filter(c => !t.includes(c))).slice(0, 2)]).map((c, i) => ({ c, i }));
  stage.innerHTML = `<div class="single" style="width:min(28vh,250px)">${pic(x)}</div><div class="wave">${sayB(x)}<p class="en keep">${esc(x.e)}</p></div><div class="wave"><div class="spell ur" lang="ar" dir="rtl"></div><button class="ib" data-undo aria-label="Undo the last letter">${ic('undo')}</button></div><div class="bank"></div>`;
  setFoot('', 'Tap the letters in order to spell the word.'); snd.play(x.a, $('.say', stage));
  const draw = () => { $('.spell', stage).textContent = got.map(b => b.c).join('') || '\u00a0'; $('.bank', stage).innerHTML = bank.map((b, i) => `<button class="tw lt" data-in="${i}" ${got.includes(b) ? 'disabled' : ''}>${urx(b.c)}</button>`).join(''); }; draw();
  await new Promise(done => {
    stage.onclick = async e => {
      if (e.target.closest('[data-undo]')) { got.pop(); return draw(); }
      const a = e.target.closest('[data-in]'); if (!a || got.length >= t.length) return; got.push(bank[a.dataset.in]); draw();
      if (got.length < t.length) return;
      if (got.map(b => b.c).join('') === t.join('')) { stage.onclick = null; $('.spell', stage).style.color = 'var(--good)'; return done(); }
      first = false; grade(x, false); $('.spell', stage).style.color = 'var(--bad)'; setFoot('bad', '<b>Not quite.</b> The letters that are right have stayed.');
      await wait(900); const k = []; for (let i = 0; i < got.length && got[i].c === t[i]; i++) k.push(got[i]); got = k; $('.spell', stage).style.color = ''; draw();
    };
  });
  if (me !== run) return; await settle(x, first); return { ok: +first, of: 1 };
};
/* speaking */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const nrm = t => plain(t).replace(DIA, '').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[أإآٱ]/g, 'ا').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '');
const dist = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[b.length]; };
let recog = null, tape = null;
const hush = () => { try { recog?.abort(); } catch {} recog = null; try { tape?.state === 'recording' && tape.stop(); } catch {} };
const hearMe = () => new Promise((ok, no) => {
  const r = recog = new SR(); let done = false; r.lang = 'ar-SA'; r.interimResults = false; r.maxAlternatives = 5;
  r.onresult = e => { done = true; ok([...e.results[0]].map(a => a.transcript)); }; r.onerror = e => { done = true; no(e.error); }; r.onend = () => { if (!done) no('no-speech'); };
  try { r.start(); } catch (e) { no(e.name); }
});
const speak = x => async () => {
  const me = run, t = toks(x.u);
  return await new Promise(done => {
    let mine = null, tries = 0;
    const auto = () => prefs.mic === 'auto' && SR && navigator.onLine !== false;
    const paint = (state = '') => {
      stage.innerHTML = `<div class="single" style="width:min(30vh,260px)">${pic(x)}</div><div class="prompt">${sayB(x)}<p class="ur" lang="ar" dir="rtl">${words(x.u)}</p></div><p>${ro(x, 'keep')}</p>${en(x)}
      <button class="mic ${state}" data-mic aria-label="${state ? 'Stop' : 'Speak'}">${ic(state ? 'stop' : 'mic')}</button>
      <div class="wave">${mine ? `<button class="btn small" data-mine>${ic('say')}Your voice</button><button class="btn small" data-both>${ic('say')}Compare both</button>` : ''}${SR ? `<button class="link" data-mode>${auto() ? 'I’ll compare it myself' : 'Check my speech for me'}</button>` : ''}</div>`;
    };
    const ask = () => setFoot('', auto() ? 'Listen, tap the microphone, then say it. Your browser’s own speech service checks it over the internet.' : 'Tap the microphone, say it, then tap again to stop. Your recording stays on this device.', 'Skip');
    const finish = ok => { hush(); stage.onclick = foot.onclick = null; if (mine) URL.revokeObjectURL(mine); done({ ok, of: 1 }); };
    foot.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v === 'yes') finish(1); else if (b.dataset.v === 'no') { paint(); ask(); } else if ('next' in b.dataset) finish(b.textContent === 'Next' ? 1 : 0); };
    stage.onclick = async e => {
      if (e.target.closest('[data-mode]')) { prefs.mic = auto() ? 'self' : 'auto'; savePrefs(); hush(); paint(); return ask(); }
      if (e.target.closest('[data-mine]')) return snd.play(mine);
      if (e.target.closest('[data-both]')) { if (await snd.play(x.a)) snd.play(mine); return; }
      if (!e.target.closest('[data-mic]')) return;
      if (tape?.state === 'recording') return tape.stop(); if (recog) return hush();
      snd.stop();
      if (auto()) {
        paint('on'); setFoot('', '<b>Listening. Say it now.</b>', 'Skip');
        try {
          const alts = await hearMe(); recog = null; if (me !== run) return; tries++;
          let best = null; for (const a of alts) { const h = (nrm(a).match(TOK) || []), hit = t.map(w => h.some(v => { const n = nrm(w); const d = dist(v, n); return !d || (d === 1 && (n.length > 3 || (n.length === 3 && v[0] === n[0]))) || (d === 2 && n.length > 6); })); const s = hit.filter(Boolean).length / t.length; if (!best || s > best.s) best = { s, hit, a }; }
          paint(); const p = $('.prompt .ur', stage); let k = 0; $$('.w', p).forEach(w => w.classList.add('sw', best.hit[k++] ? 'good' : 'bad'));
          if (best.s >= .6) { setFoot('good', `<b>${praise()}</b> Heard: ${urx(best.a)}`, 'Next'); }
          else setFoot('bad', `<b>Try again.</b> Heard: ${urx(best.a)}`, tries > 2 ? 'Skip' : '');
        } catch (err) {
          recog = null; if (me !== run) return; paint();
          if (err === 'no-speech' || err === 'aborted') setFoot('', 'Nothing was heard. Tap the microphone and try again.', 'Skip');
          else { prefs.mic = 'self'; savePrefs(); paint(); ask(); toast(err === 'not-allowed' ? 'The microphone is switched off for this page. Allow it in your browser’s settings.' : 'Automatic checking is not available here, so record yourself and compare.'); }
        }
        return;
      }
      try {
        const st = await navigator.mediaDevices.getUserMedia({ audio: true }), bits = []; const rec = tape = new MediaRecorder(st);
        rec.ondataavailable = d => bits.push(d.data);
        rec.onstop = () => { st.getTracks().forEach(z => z.stop()); if (me !== run) return; if (mine) URL.revokeObjectURL(mine); mine = URL.createObjectURL(new Blob(bits, { type: rec.mimeType })); paint(); foot.className = 'foot'; foot.innerHTML = '<div class="m">Did you sound like the teacher?</div><button class="btn small" data-v="no">Try again</button><button class="btn main small" data-v="yes" style="margin-left:0">Yes, next</button>'; (async () => { if (await snd.play(x.a)) snd.play(mine); })(); };
        rec.start(); paint('on'); setFoot('', '<b>Recording.</b> Tap again when you have finished.', ''); setTimeout(() => { if (rec.state === 'recording') rec.stop(); }, 9000);
      } catch { toast('The microphone could not be used. Allow it for this page in your browser’s settings.'); }
    };
    paint(); ask(); snd.play(x.a, $('.prompt .say', stage));
  });
};
/* ---------- putting a lesson together ---------- */
const groups = a => { const n = Math.max(1, Math.ceil(a.length / 4)), o = Array.from({ length: n }, () => []); let k = 0; for (let i = 0; i < n; i++) { const s = Math.ceil((a.length - k) / (n - i)); o[i] = a.slice(k, k + s); k += s; } return o; };
const four = (g, all) => { const s = new Set(g.map(x => x.p)), o = [...g]; for (const x of shuffle(all)) { if (o.length >= 4) break; if (!s.has(x.p)) { s.add(x.p); o.push(x); } } return o; };
function plan(u, a) {
  const S = shuffle(u.s), W = shuffle(u.w), L = [];
  if (a === 'pics') {
    groups(u.w).forEach((g, i) => { const q = four(g, u.w); L.push(meet(g), hunt(q)); L.push(i % 2 ? which(g[Math.random() * g.length | 0]) : match(four(g, u.w))); });
    groups(u.s).forEach((g, i) => { L.push(hunt(four(g, u.s))); if (i % 2 === 0) L.push(which(g[Math.random() * g.length | 0])); });
  } else if (a === 'listen') { shuffle([...S.slice(0, 7), ...W.slice(0, 4)]).slice(0, 10).forEach((x, i) => L.push(i % 2 ? hearText(x) : hearPic(x))); }
  else if (a === 'read') { shuffle([...S.slice(0, 8), ...W.slice(0, 2)]).slice(0, 10).forEach((x, i) => L.push(i % 3 === 1 && x.t === 's' ? which(x) : readPic(x))); }
  else if (a === 'gram') { u.sets.forEach(g => L.push(tips(g))); S.filter(x => x.o).forEach(x => L.push(gap(x))); }
  else if (a === 'irab') {
    const bk = u.s.filter(x => !x.x), ex = u.s.filter(x => x.x);
    bk.slice(0, 2).forEach(x => L.push(worked(x))); shuffle(bk).slice(0, 6).forEach(x => { const c = canAsk(x); if (c.length) L.push(parse(x, c[Math.random() * c.length | 0])); });
    ex.forEach(x => canAsk(x).forEach(i => L.push(parse(x, i)))); // the book's own exercise: every word of the sentence
  }
  else if (a === 'write') {
    const b = S.filter(x => { const n = toks(x.u).length; return n > 2 && n < 9; }).slice(0, 5), sp = W.filter(spellable).slice(0, 5);
    for (let i = 0; i < Math.max(b.length, sp.length); i++) { if (sp[i]) L.push(spell(sp[i])); if (b[i]) L.push(build(b[i])); }
  } else { const s = S.filter(x => toks(x.u).length < 8).slice(0, 4); [...W.slice(0, 3), ...s].forEach(x => L.push(speak(x))); }
  return L;
}
const progress = (i, n) => { $('.pt .bar i', play).style.width = 100 * i / n + '%'; $('.pt .cnt', play).textContent = `${Math.min(i + 1, n)} of ${n}`; };
async function start(title, list, end) {
  const me = ++run, all = []; shell(title); let ok = 0, of = 0;
  for (let i = 0; i < list.length; i++) {
    if (list.length > 1) progress(i, list.length); stage.scrollTop = 0; onKey = null;
    const r = await list[i](); if (me !== run || !r) return; ok += r.ok; of += r.of; all.push(r); stage.onclick = foot.onclick = null; save();
  }
  progress(list.length, list.length); $('.pt .cnt', play).textContent = ''; end(of ? Math.round(100 * ok / of) : 100, ok, of, all);
}
function result(score, ok, of, lead, buttons) {
  const n = Math.round(score / 20);
  stage.innerHTML = `<div class="res"><div class="five" role="img" aria-label="${n} out of 5">${[1, 2, 3, 4, 5].map(i => `<span class="pop-in" style="animation-delay:${i * .12}s">${nq(i <= n ? 'done' : '')}</span>`).join('')}</div><p class="big">${of > 1 ? `${ok} of ${of}` : 'Finished'}</p><p>${lead}</p><div class="acts" style="justify-content:center">${buttons}</div></div>`; setFoot('');
}
function playUnit(u, a) {
  P.last = [u.id, a]; save(); if (a === 'test') return playTest(u);
  start(`${u.name}, ${actName(u, a)}`, plan(u, a), (score, ok, of) => {
    const p = P.a[u.id] ||= {}; p[a] = Math.max(p[a] ?? 0, score);
    if (a === 'pics') u.w.forEach(x => { if (!P.w[x.u]) P.w[x.u] = [1, Date.now() + DAY]; }); save();
    const L = flow(u), nx = L[L.indexOf(a) + 1];
    result(score, ok, of, score >= 80 ? (of > 1 && a !== 'speak' ? 'Right first time. That step is complete.' : 'That step is complete.') : a === 'speak' ? 'Say at least 8 out of 10 aloud to complete this step.' : 'Get 8 out of 10 right first time to complete this step.',
      `${score < 80 ? `<button class="btn main" data-act="again" data-u="${u.id}" data-a="${a}">Do it again</button>` : ''}${nx ? `<a class="btn ${score >= 80 ? 'main' : ''}" href="#go-${u.id}-${nx}">Next: ${nx === 'test' ? 'the test' : esc(actName(u, nx))}</a>` : ''}<a class="btn quiet" href="#lesson-${u.id}">Back to the lesson</a>`);
  });
}
/* the test at the end of a lesson: one answer to each question, marked at the end */
const PART = { w: 'Words', g: 'Grammar' };
const near = (x, n) => { const e = new Set([x.e]), w = new Set([plain(x.u)]), o = []; for (const y of [...shuffle(x.un[x.t]), ...shuffle(U[Math.max(0, x.un.ix - 1)][x.t]), ...shuffle(U[Math.max(0, x.un.ix - 2)][x.t])]) if (!e.has(y.e) && !w.has(plain(y.u))) { e.add(y.e); w.add(plain(y.u)); o.push(y); if (o.length === n) break; } return o; };
const askT = (part, t) => `<p class="ask-l"><b>${PART[part]}:</b> ${t}</p>`;
const nextBtn = done => { setFoot('', '', 'Next'); foot.onclick = e => { if (e.target.closest('[data-next]')) { stage.onclick = foot.onclick = null; done(); } }; };
// q: part, x (what it tests), ask, body, opts, right, html (how an answer looks), say, cls, pick
const single = q => async () => {
  const op = q.fixed ? q.opts : shuffle(q.opts); let mine = null;
  stage.innerHTML = `${askT(q.part, q.ask)}${q.body}<div class="opts ${q.cls || ''}">${op.map((o, i) => `<button class="opt" data-i="${i}" data-k="${i + 1}" aria-pressed="false">${q.html(o)}</button>`).join('')}</div>`;
  setFoot('', 'Choose your answer. You can change it before you press Next.'); if (q.say) snd.play(q.say, $('.say', stage));
  await new Promise(done => { stage.onclick = e => { const b = e.target.closest('.opt'); if (!b) return; $$('.opt', stage).forEach(o => { o.classList.toggle('sel', o === b); o.setAttribute('aria-pressed', o === b); }); if (mine == null) nextBtn(done); mine = op[b.dataset.i]; q.pick?.(mine); }; });
  const ok = mine === q.right; grade(q.x, ok);
  return { ok: +ok, of: 1, part: q.part, x: q.x, ir: q.html === an ? q.right : null, miss: ok ? '' : q.html(mine) };
};
const eng = o => `<span>${esc(o.e)}</span>`, wrd = o => urx(o.u);
const T = {
  mean: (x, part) => single({ part, x, ask: 'what does this mean?', body: `<div class="prompt">${urx(x.u, 'p')}</div>`, opts: [x, ...near(x, 3)], right: x, html: eng, cls: 'duo' }),
  urdu: (x, part) => single({ part, x, ask: 'choose the Arabic.', body: `<div class="single sm">${pic(x)}</div><p class="tq">${esc(x.e)}</p>`, opts: [x, ...near(x, 3)], right: x, html: wrd, cls: x.t === 'w' ? 'duo' : '' }),
  heard: (x, part) => single({ part, x, ask: 'listen. What does it mean?', body: `<div class="prompt">${sayB(x, 'bigsay')}</div>`, opts: [x, ...near(x, 3)], right: x, html: eng, cls: 'duo', say: x.a }),
  gender: (x, part) => single({ part, x, ask: 'is this word masculine or feminine?', body: `<div class="prompt">${urx(x.u, 'p')}</div><p class="tq">${esc(x.e)}</p>`, opts: ['m', 'f'], right: x.g, html: o => `<span>${o === 'm' ? 'Masculine' : 'Feminine'}</span>`, cls: 'duo', fixed: true }),
  gap: (x, part) => { const m = /^(.*)⟦(.+)⟧(.*)$/.exec(x.u); return single({ part, x, ask: 'choose the missing word.', body: `<div class="prompt"><p class="ur" lang="ar" dir="rtl">${esc(m[1])}<span class="slot">&nbsp;</span>${esc(m[3])}</p></div><p class="tq">${esc(x.e)}</p>`, opts: x.o, right: x.o[0], html: o => urx(o), cls: 'row', pick: o => { $('.slot', stage).textContent = o; } }); },
  right: (x, part) => single({ part, x, ask: 'which sentence is correct?', body: `<p class="tq">${esc(x.e)}</p>`, opts: x.o, right: x.o[0], html: o => urx(x.u.replace(/⟦.+⟧/, o)) }),
  irab: (x, part) => { const c = canAsk(x), i = c[Math.random() * c.length | 0], p = x.i[i]; return single({ part, x, ask: 'what is this word in the sentence?', body: `<div class="prompt"><p class="ur" lang="ar" dir="rtl">${esc(plain(x.u))}</p></div><p class="qw">${urx(p.w, 'b')}</p>`, opts: analyses(x, i), right: p, html: an, cls: 'anos' }); },
  term: (x, part) => single({ part, x, ask: 'which rule is this?', body: `<div class="prompt">${urx(x.u, 'p')}</div>`, opts: [x, ...shuffle([...x.un.k, ...U[(x.un.ix + 1) % U.length].k, ...U[(x.un.ix + 9) % U.length].k]).filter((y, i, l) => y !== x && plain(y.u) !== plain(x.u) && y.d !== x.d && l.findIndex(z => z.d === y.d) === i).slice(0, 2)], right: x, html: o => `<span class="df">${tip(o.d).replace(/ class="w[^"]*"/g, '')}</span>` }),
  build: (x, part) => tiles(x, part, toks(x.u), shuffle(toks(x.u)), 'put the words in order.', ' '),
  spell: (x, part) => { const t = letters(x.u), all = letters('ابتثجحخدذرزسشصضطظعغفقكلمنهوي'); return tiles(x, part, t, shuffle([...t, ...shuffle(all.filter(c => !t.includes(c))).slice(0, 2)]), 'spell the word.', ''); },
};
const tiles = (x, part, t, bag, ask, gapc) => async () => {
  const bank = bag.map((c, i) => ({ c, i })); let got = [];
  stage.innerHTML = `${askT(part, ask)}<p class="tq">${esc(x.e)}</p>${gapc ? '<div class="line" aria-label="Your answer"></div>' : `<div class="wave"><div class="spell ur" lang="ar" dir="rtl"></div><button class="ib" data-undo aria-label="Undo the last letter">${ic('undo')}</button></div>`}<div class="bank"></div>`;
  const hint = () => setFoot('', gapc ? 'Tap the words in order, from right to left. Tap a word again to take it back.' : 'Tap the letters in order.');
  await new Promise(done => {
    const draw = () => {
      if (gapc) $('.line', stage).innerHTML = got.map((b, i) => `<button class="tw" data-out="${i}">${urx(b.c)}</button>`).join(''); else $('.spell', stage).textContent = got.map(b => b.c).join('') || '\u00a0';
      $('.bank', stage).innerHTML = bank.map((b, i) => `<button class="tw ${gapc ? '' : 'lt'}" data-in="${i}" ${got.includes(b) ? 'disabled' : ''}>${urx(b.c)}</button>`).join('');
      if (got.length === t.length) nextBtn(done); else hint();
    };
    stage.onclick = e => { const a = e.target.closest('[data-in]'), z = e.target.closest('[data-out]'); if (e.target.closest('[data-undo]')) got.pop(); else if (z) got.splice(+z.dataset.out, 1); else if (a && got.length < t.length) got.push(bank[a.dataset.in]); else return; draw(); };
    draw();
  });
  const mine = got.map(b => b.c).join(gapc), ok = gapc ? orders(t).includes(mine) : mine === t.join(''); grade(x, ok);
  return { ok: +ok, of: 1, part, x, miss: ok ? '' : urx(mine) };
};
const buildable = x => { const n = toks(x.u).length; return n > 2 && n < 9; };
// terms whose explanation gives the term itself away, or needs its neighbours, are left out of the test
const testable = u => u.k.filter(k => k.d.length > 24 && !new RegExp(plain(k.u).replace(DIA, '').split(' ')[0]).test(k.d.replace(DIA, '')) && !/^(مثاله|أخواتها|معناها|الترتيب|الحكم|أنواعها|أقسامه|الجواب|الشروط|السؤال)$/.test(k.u.replace(DIA, '')));
const TESTN = { spell: 2, irab: 6, term: 3, build: 2 };
function testPlan(u) {
  const q = [];
  shuffle(u.w).forEach((x, i) => q.push([T.mean, T.urdu, T.heard][i % 3](x, 'w')));
  shuffle(u.w.filter(spellable)).slice(0, TESTN.spell).forEach(x => q.push(T.spell(x, 'w')));
  shuffle(testable(u)).slice(0, TESTN.term).forEach(x => q.push(T.term(x, 'g')));
  shuffle(u.w.filter(x => x.g)).slice(0, 4).forEach(x => q.push(T.gender(x, 'g')));
  shuffle(u.s.filter(x => x.o)).slice(0, 6).forEach((x, i) => q.push(T[i % 2 ? 'right' : 'gap'](x, 'g')));
  shuffle(u.s.filter(x => canAsk(x).length)).slice(0, TESTN.irab).forEach(x => q.push(T.irab(x, 'g')));
  shuffle(u.s.filter(buildable)).slice(0, TESTN.build).forEach(x => q.push(T.build(x, 'g')));
  return q;
}
const testLen = u => testPlan(u).length;
let missed = [];
const meter = (name, [ok, of]) => `<div class="meter"><span>${name}</span><b>${ok} of ${of}</b><div class="pbar"><i style="width:${of ? 100 * ok / of : 0}%"></i></div></div>`;
function playTest(u) {
  start(`${u.name}, test`, testPlan(u), (pct, ok, of, all) => {
    const [a, b] = ['w', 'g'], sum = k => { const l = all.filter(r => r.part === k); return [l.reduce((s, r) => s + r.ok, 0), l.length]; }, va = sum(a), vb = sum(b);
    const o = P.t[u.id], best = !o || pct >= o.b; P.t[u.id] = { b: best ? pct : o.b, v: best ? va : o.v, g: best ? vb : o.g, n: (o?.n || 0) + 1, l: pct, d: Date.now() }; save();
    const bad = all.filter(r => !r.ok), seen = new Set(); missed = bad.filter(r => !seen.has(r.x) && seen.add(r.x)).map(r => ({ k: r.part === 'g' && r.x.o ? (r.ir ? 'i' : 'g') : r.x.t, x: r.x }));
    const nu = U[u.ix + 1], n = Math.round(pct / 20), good = pct >= PASS;
    stage.innerHTML = `<div class="res tres"><div class="five" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<span class="pop-in" style="animation-delay:${i * .12}s">${nq(i <= n ? 'done' : '')}</span>`).join('')}</div><p class="big">${pct}%</p><p>${good ? `<b>Passed.</b> ${esc(u.name)} is complete.` : `<b>Not passed yet.</b> The pass mark is ${PASS}%.`}${o ? ` Your best is ${P.t[u.id].b}%.` : ''}</p>
     <div class="meters">${meter(PART[a], va)}${meter(PART[b], vb)}</div>
     <div class="acts" style="justify-content:center">${good && nu ? `<a class="btn main" href="#lesson-${nu.id}">Next: ${esc(nu.name)}</a>` : ''}${good ? '' : `<button class="btn main" data-act="again" data-u="${u.id}" data-a="test">Take it again</button>`}${missed.length ? `<a class="btn" href="#cards-mistakes">${ic('cards')}Practise my mistakes</a>` : ''}<a class="btn quiet" href="#scores">My scores</a><a class="btn quiet" href="#lesson-${u.id}">Back to the lesson</a></div>
     ${bad.length ? `<h2>Look at these again</h2><ul class="sl miss">${bad.map(r => r.x.t === 'k' ? `<li class="nk"><div>${urx(r.x.u, 'p')}<span class="en keep">${tip(r.x.d)}</span><span class="you">You answered: ${r.miss}</span></div>${r.x.a ? sayB(r.x, 'lo') : ''}</li>` : `<li>${pic(r.x)}<div>${ur(r.x.u)}${ro(r.x)}<span class="en keep">${esc(r.x.e)}</span>${r.ir ? `<span class="rt">${urx(r.ir.w, 'b')} ${an(r.ir)}</span>` : ''}${r.x.g && r.part === 'g' && r.x.t === 'w' ? `<span class="en keep">${r.x.g === 'm' ? 'Masculine' : 'Feminine'}</span>` : ''}<span class="you">You answered: ${r.miss}</span></div>${sayB(r.x, 'lo')}</li>`).join('')}</ul>` : ''}</div>`;
    stage.scrollTop = 0; setFoot('');
  });
}
function review(list) {
  const L = shuffle(list).slice(0, 15), kinds = [hearPic, which, readPic, hearText];
  start('Review', L.map((x, i) => async () => { const r = await kinds[i % 4](x)(); if (r) grade(x, !!r.ok, true); return r; }), (score, ok, of) => { save(); const d = dueWords().length; result(score, ok, of, d ? `${plural(d, 'word')} still to review.` : 'Nothing left to review today.', `${d ? '<button class="btn main" data-act="review">Keep going</button>' : ''}<a class="btn quiet" href="#cards">Back</a>`); });
}
function stopPlay() { run++; Pics.setLazy(true); snd.stop(); hush(); play.hidden = true; play.innerHTML = ''; document.body.classList.remove('playing'); }

/* ================= pages ================= */
const heroArt = () => { const row = (y, n) => Array.from({ length: n }, (_, i) => `<use href="#nq" transform="translate(${1172 + (i - (n - 1) / 2) * 200} ${y}) scale(.62) translate(-96 -98)"/>`).join(''); return `<svg viewBox="-102 -1100 2549 1784" role="img" aria-label="Arabic"><g class="rule-l"><path d="M-102 0H2446"/></g><use href="#word"/><g class="dots">${row(-930, 5)}${row(514, 3)}</g></svg>`; };
const title = u => esc(u.en), titleUr = u => u.ur;
// a different picture for every lesson on the contents page
const THUMB = {}; { const used = new Set(), plainPic = x => !/^[!?]|[+<>*@:]/.test(x.p); U.forEach(u => { const c = [...u.s, ...u.w].filter(plainPic), x = c.find(y => !used.has(y.p)) || c[0]; used.add(x.p); THUMB[u.id] = x.p; }); }
const thumb = u => THUMB[u.id];
const nub = u => `<span class="nu ${state(u, 'test') || (P.a[u.id] ? 'seen' : '')}"><svg viewBox="-10 -10 212 217" aria-hidden="true"><use href="#nq"/></svg><b>${esc(u.no)}</b></span>`;
const pill = u => { const v = score(u, 'test'); return `<a class="tp ${state(u, 'test')}" href="#go-${u.id}-test" aria-label="${esc(u.name)} test, ${v == null ? 'not taken yet' : `best score ${v}%`}"><small>Test</small>${v == null ? '<b class="no">–</b>' : `<b>${v}%</b>`}</a>`; };
const row = (u, nx) => `<li class="ln ${nx ? 'next' : ''}"><a class="go" href="#lesson-${u.id}">${nub(u)}${Pics.draw(thumb(u))}<span class="ti"><b>${title(u)}</b>${urx(titleUr(u))}</span><span class="nqs" role="img" aria-label="${acts(u).filter(a => state(u, a) === 'done').length} of ${acts(u).length} steps complete">${acts(u).map(a => nq(state(u, a))).join('')}</span></a><a class="ib" href="#cards-${u.id}" aria-label="Flashcards for ${esc(u.name)}" title="Flashcards">${ic('cards')}</a>${pill(u)}</li>`;
function home() {
  const [u, a] = nextStep(), begun = Object.keys(P.a).length + Object.keys(P.t).length, due = dueWords().length, n = U.filter(passed).length, who = student().name;
  show(`<section class="hero"><div><h1>Contents</h1><p class="by">${who ? `${esc(who)}, you have passed ${n} of ${U.length} tests.` : 'All 56 lessons of Hidayat al-Nahw, with pictures and sound. Each one ends with a test.'}</p>
   <div class="acts"><a class="btn main" href="#go-${u.id}-${a}">${ic('play')}${begun ? `Continue: ${esc(u.name)}, ${esc(actName(u, a))}` : 'Start lesson 1'}</a>${due ? `<button class="btn" data-act="review">${ic('cards')}Review ${plural(due, 'word')}</button>` : ''}</div><div class="off" id="off"></div></div>
   <div class="word">${heroArt()}</div></section>
  <div class="toc">${D.stages.map((st, i) => `<section class="stg"><header><h2>Part ${i + 1}: ${esc(st.en)}</h2>${urx(st.ur)}</header><ul>${U.filter(x => x.st === i).map(x => row(x, begun && x === u)).join('')}</ul></section>`).join('')}</div>
  <section class="sec"><h2>What the marks on the pictures mean</h2><ul class="key">
   ${[['eat@past', 'Left dot: it already happened'], ['eat@now', 'Middle dot: it is happening now'], ['eat@fut', 'Right dot: it will happen'], ['eat@habit', 'All three dots: it happens regularly'], ['closedbook@I', 'The person in full colour is the one meant. Here, the speaker: “I” or “my”'], ['!key', 'A cross: not, or no'], ['?house', 'A question about it'], ['near:chair', 'Hand close: this'], ['far:chair', 'Hand far away: that']].map(([p, t]) => `<li>${Pics.draw(p)}<span>${t}</span></li>`).join('')}</ul></section>
  <section class="sec"><h2>About this course</h2><p class="note">The 56 lessons, their rules, example sentences and i‘rab come from the Hidayat al-Nahw (الهداية في النحو) lesson slides. The word lists, pictures, tests and answers to the questions were added for this app.</p><p class="note">Those additions were written with AI and the voice is computer-made. It reads every ending in full, even at a stop, so that you can hear the i‘rab. If something sounds or reads wrong, trust your teacher.</p><p class="note">Nine example sentences are from the Qur’an. They show their reference, and Shaykh Mahmoud Khalil al-Husary recites them.</p><p class="note">The website counts its visitors without cookies or personal details.</p></section>
  <p class="visits" id="visits" hidden></p>`);
  drawOff(); drawVisits();
}
function lesson(u) {
  const nx = acts(u).find(a => state(u, a) !== 'done');
  show(`<a class="back" href="#home">${ic('prev')}All lessons</a><header class="lh"><div><p class="en keep">${esc(u.name)}</p><h1>${esc(u.en)}</h1></div>${urx(u.ur, 'p')}</header>
  <div class="steps">${acts(u).map(a => `<a class="step ${a} ${a === nx ? 'next' : ''}" href="#go-${u.id}-${a}">${ic(ACT[a].i)}<span><b>${esc(actName(u, a))}</b><small>${esc(actDesc(u, a))}</small></span>${nq(state(u, a))}${P.a[u.id]?.[a] != null ? `<span class="sr">Best score ${P.a[u.id][a]}%</span>` : ''}</a>`).join('')}</div>
  <div class="ends"><a class="tst ${nx ? '' : 'next'}" href="#go-${u.id}-test">${ic('quiz')}<span><b>Lesson test</b><small>${testLen(u)} questions on the words, rules and i‘rab in this lesson</small></span>${P.t[u.id] ? `<span class="sc ${state(u, 'test')}">${P.t[u.id].b}%<small>best</small></span>` : ''}</a><a class="tst fcb" href="#cards-${u.id}">${ic('cards')}<span><b>Flashcards</b><small>Words, sentences, i‘rab and rules</small></span></a></div>
  <div class="ph2"><h2 class="tag r">The rules</h2></div><div class="rset">${u.sets.map(ruleSet).join('')}</div>
  ${u.w.length ? `<div class="ph2"><h2 class="tag v">Words</h2><span class="c">Tap to hear</span></div><div class="vl">${u.w.map(x => `<button class="vc" data-say="${x.a}">${pic(x)}${urx(x.u)}${ro(x)}${en(x)}${x.g ? `<span class="g">${x.g === 'm' ? 'masculine' : 'feminine'}</span>` : ''}</button>`).join('')}</div>` : ''}
  <div class="ph2"><h2 class="tag e">Sentences</h2><span class="c">Tap a word for its meaning</span></div><ul class="sl">${u.s.map(x => `<li>${pic(x)}<div>${ur(x.u)}${ro(x)}${en(x)}</div>${sayB(x, 'lo')}<details><summary>${x.x ? 'Your turn: give the i‘rab, then check it' : 'Show the i‘rab'}</summary>${irabTable(x)}</details></li>`).join('')}</ul>
  <div class="ph2"><h2 class="tag q">Questions from the book</h2><span class="c">Answer first, then check</span></div><ul class="qa">${u.q.map(([q, a]) => `<li><details><summary>${tip(q)}</summary><p>${tip(a)}</p></details></li>`).join('')}</ul>
  <div class="endt"><h2>${passed(u) ? 'You have passed this test' : 'Finished the lesson?'}</h2><p>${P.t[u.id] ? `Your best score is ${P.t[u.id].b}%.` : `Take the test to see how much you remember. The pass mark is ${PASS}%.`}</p><a class="btn main" href="#go-${u.id}-test">${ic('quiz')}${P.t[u.id] ? 'Take the test again' : 'Take the test'}</a></div>
  <div class="acts" style="justify-content:space-between;margin-top:24px">${U[u.ix - 1] ? `<a class="btn quiet" href="#lesson-${U[u.ix - 1].id}">${ic('prev')}${esc(U[u.ix - 1].name)}</a>` : '<span></span>'}${U[u.ix + 1] ? `<a class="btn quiet" href="#lesson-${U[u.ix + 1].id}">${esc(U[u.ix + 1].name)}${ic('next')}</a>` : ''}</div>`, u.name + ': ' + u.en);
}
/* ---------- flashcards for any lesson ---------- */
const FC = { from: '1', kind: 'all', first: 'ur', q: [], n: 0, i: 0, knew: 0, again: [], round: 1, open: false };
const KIND = { all: 'Everything', w: 'Words', s: 'Sentences', g: 'Endings', i: 'I‘rab', k: 'Rules' };
function deckOf(from, kind) {
  if (from === 'due') return dueWords().map(x => ({ k: 'w', x })); if (from === 'mistakes') return missed;
  const u = by[from], w = u.w.map(x => ({ k: 'w', x })), s = u.s.map(x => ({ k: 's', x })), g = u.s.filter(x => x.o).map(x => ({ k: 'g', x }));
  const i = u.s.map(x => ({ k: 'i', x })), k = u.k.map(x => ({ k: 'k', x }));
  return { w, s, g, i, k }[kind] || [...w, ...s.slice(0, 5), ...shuffle(g).slice(0, 5), ...shuffle(i).slice(0, 4), ...k];
}
function cardsPage(from) {
  if (from && (by[from] || (from === 'mistakes' && missed.length) || (from === 'due' && dueWords().length))) FC.from = from;
  else if (!from) FC.from = by[FC.from] ? FC.from : P.last?.[0] || '1'; else FC.from = P.last?.[0] || '1';
  const due = dueWords().length;
  show(`<header class="head"><h1>Flashcards</h1><p class="fc-p">Choose a lesson, look at the card, say the answer, then turn it over.</p></header>
  <div class="ctl"><label class="lab c1"><span>Cards from</span><select class="field" id="fcs">${due ? `<option value="due">Words to review today (${due})</option>` : ''}${missed.length ? `<option value="mistakes">Mistakes in my last test (${missed.length})</option>` : ''}${U.map(u => `<option value="${u.id}">${esc(u.name)}: ${title(u)}</option>`).join('')}</select></label>
  <div class="lab"><span>Practise</span><div class="seg" role="group" id="fck">${Object.entries(KIND).map(([k, t]) => `<button data-act="fc-kind" data-v="${k}">${t}</button>`).join('')}</div></div>
  <div class="lab c3"><span>Show first</span><button class="btn quiet" id="fcf" data-act="fc-first"></button></div></div><div id="fc" aria-live="polite"></div>`, 'Flashcards');
  $('#fcs').value = FC.from; deal();
}
function deal(list) {
  const own = !!by[FC.from]; $$('#fck button').forEach(b => { b.disabled = !own; b.setAttribute('aria-pressed', own && b.dataset.v === FC.kind); }); $('#fcf').innerHTML = `${FC.first === 'ur' ? 'Arabic' : 'English'} first${ic('swap')}`;
  FC.q = shuffle(list || deckOf(FC.from, FC.kind)); FC.n = FC.q.length; FC.i = 0; FC.knew = 0; FC.again = []; FC.round = list ? FC.round + 1 : 1; drawCard();
}
const blank = x => { const m = /^(.*)⟦(.+)⟧(.*)$/.exec(x.u); return `<p class="ur" lang="ar" dir="rtl">${esc(m[1])}<span class="slot">&nbsp;</span>${esc(m[3])}</p>`; };
function drawCard() {
  const b = $('#fc'); if (!b) return; const c = FC.q[FC.i]; FC.open = false;
  if (!c) {
    const miss = FC.again.length;
    b.innerHTML = !FC.n ? '<div class="empty"><p>There are no cards here yet.</p></div>' : `<div class="empty fin"><h2>${miss ? `You knew ${FC.knew} of ${FC.n}` : 'You knew every card'}</h2><div class="acts">${miss ? `<button class="btn main" data-act="fc-again">Practise the other ${miss}</button>` : ''}<button class="btn ${miss ? '' : 'main'}" data-act="fc-new">All the cards again</button>${by[FC.from] ? `<a class="btn" href="#go-${FC.from}-test">${ic('quiz')}Take the lesson test</a>` : ''}</div></div>`; return;
  }
  const { k, x } = c, say = x.a ? sayB(x, 'lo') : '', P2 = k === 'k' ? '' : `<div class="fp ${k === 'i' ? 'sm' : ''}">${pic(x, k === 'w' && FC.first === 'ur' ? 'Picture' : x.e)}</div>`, tag = `<span class="ft k-${k}">${{ w: 'Word', s: 'Sentence', g: 'Ending', i: 'I‘rab', k: 'Rule' }[k]}</span>`;
  const front = k === 'k' ? (FC.first === 'ur' ? `${urx(x.u, 'p')}<p class="fh">${tip(x.g)}</p><p class="fh">What does this mean?</p>` : `<p class="fe">${tip(x.d)}</p><p class="fh">Which rule or term is this?</p>`) : k === 'i' ? `${P2}${urx(x.u, 'p')}<p class="fe">${esc(x.e)}</p><p class="fh">Give the i‘rab of every word.</p>` : k === 'g' ? `${P2}${blank(x)}<p class="fe">${esc(x.e)}</p><p class="fh">Which word is missing?</p>` : FC.first === 'ur' ? `${P2}${urx(x.u, 'p')}<p class="fh">What does it mean?</p>` : `${P2}<p class="fe big">${esc(x.e)}</p><p class="fh">Say it in Arabic.</p>`;
  const rest = k === 'k' ? `${urx(x.u, 'p')}<p class="fe big">${tip(x.n)}</p><p class="fe">${tip(x.d)}</p>` : k === 'i' ? `${ur(x.u)}${vs(x)}${irabTable(x)}` : `${ur(x.u)}<p class="ro keep">${esc(k === 'w' ? toks(x.u).map(w => D.lex[w]?.[0] ?? '').join(' ') : roman(x.u))}</p><p class="fe ${k === 'w' ? 'big' : ''}">${esc(x.e)}</p>${vs(x)}${x.g ? `<p class="fh">${x.g === 'm' ? 'masculine' : 'feminine'}</p>` : ''}`;
  b.innerHTML = `<div class="pbar thin" role="progressbar" aria-label="Cards done" aria-valuemin="0" aria-valuemax="${FC.n}" aria-valuenow="${FC.i}"><i style="width:${100 * FC.i / FC.n}%"></i></div><p class="cnt2">Card ${FC.i + 1} of ${FC.n}${FC.round > 1 ? `, round ${FC.round}` : ''}</p>
  <div class="flip" id="flip"><div class="face fr" data-flip role="button" tabindex="0" aria-label="Turn the card over">${tag}${front}</div><div class="face bk" aria-hidden="true">${tag}${rest}<div class="acts">${say}${k === 'g' ? `<button class="btn small" data-act="fc-rule">See the rule</button>` : ''}</div></div></div>
  <div class="acts fa" id="fa"><button class="btn main" data-flip>Turn the card over</button></div>`;
}
function flipCard() {
  const f = $('#flip'), c = FC.q[FC.i]; if (!f || !c || FC.open) return; FC.open = true; f.classList.add('open'); $('.fr', f).inert = true; $('.bk', f).removeAttribute('aria-hidden');
  $('#fa').innerHTML = '<button class="btn bad" data-act="fc-no">Not yet</button><button class="btn main" data-act="fc-yes">I knew it</button>'; c.x.a && snd.play(c.x.a, $('.bk .say', f));
}
function rateCard(ok) { const c = FC.q[FC.i]; if (!c || !FC.open) return; if (c.k === 'w') grade(c.x, ok, true); if (ok) FC.knew++; else FC.again.push(c); save(); FC.i++; snd.stop(); drawCard(); }

/* ---------- the student's panel ---------- */
const when = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
function scoresPage() {
  const who = student(), done = U.filter(u => P.t[u.id]), n = U.filter(passed).length, avg = done.length ? Math.round(done.reduce((s, u) => s + P.t[u.id].b, 0) / done.length) : null, well = Object.values(P.w).filter(v => v[0] >= 3).length, met = Object.keys(P.w).length, [nu, na] = nextStep();
  const line = u => { const t = P.t[u.id], s = acts(u).filter(a => state(u, a) === 'done').length, f = (p, k) => p?.[1] ? `${p[0]}/${p[1]}` : '–';
    return `<tr class="${state(u, 'test')}"><th scope="row"><a href="#lesson-${u.id}"><span class="lnm">${esc(u.name)}</span> ${title(u)}</a></th><td data-l="Steps">${s}/${acts(u).length}</td><td data-l="Words">${f(t?.v, 'm')}</td><td data-l="Grammar">${f(t?.g, 'b')}</td><td data-l="Test" class="big">${t ? `<span class="sc ${state(u, 'test')}">${t.b}%</span>` : '–'}</td><td data-l="Taken">${t ? `${when(t.d)}<small>${plural(t.n, 'time')}</small>` : '–'}</td><td class="noprint"><a class="btn small ${t ? 'quiet' : ''}" href="#go-${u.id}-test">${t ? 'Retake' : 'Take test'}</a></td></tr>`; };
  show(`<header class="head sh"><div><h1>${who.name ? `${esc(who.name)}’s scores` : 'My scores'}</h1><p>Your best score in every test. The pass mark is ${PASS}%.</p></div><div class="acts noprint"><button class="btn small" data-act="who">${ic('user')}${who.name ? 'Change student' : 'Add my name'}</button>${done.length ? `<button class="btn small quiet" data-act="print">${ic('print')}Print or save as PDF</button>` : ''}</div></header>
  <div class="stats"><div><b>${n}<small> of ${U.length}</small></b><span>tests passed</span></div><div><b>${avg == null ? '–' : avg + '%'}</b><span>average best score</span></div><div><b>${met}</b><span>words met</span></div><div><b>${well}</b><span>words known well</span></div></div>
  ${done.length ? '' : `<div class="empty"><p>No tests taken yet. Every lesson has one at the end, and your score will appear here.</p><a class="btn main" href="#go-${nu.id}-${na}">${Object.keys(P.a).length ? 'Continue' : 'Start lesson 1'}</a></div>`}
  ${D.stages.map((st, i) => `<section class="sec"><h2>Part ${i + 1}: ${esc(st.en)}</h2><div class="tw2"><table class="scores"><thead><tr><th scope="col">Lesson</th><th scope="col">Steps</th><th scope="col">Words</th><th scope="col">Grammar</th><th scope="col">Test</th><th scope="col">Last taken</th><th class="noprint"><span class="sr">Take the test</span></th></tr></thead><tbody>${U.filter(u => u.st === i).map(line).join('')}</tbody></table></div></section>`).join('')}
  <p class="note noprint" style="margin-top:24px">Scores are kept on this device only. To move them to another device, or keep a copy, <button class="link" data-act="out">save them to a file</button> and load it there from the Aa menu.</p>`, 'My scores');
}
function studentsDlg() {
  openDlg('Students on this device', `<p class="note">Each student has their own scores and flashcards.</p><ul class="stl">${ST.list.map(x => `<li><button class="btn ${x.id === ST.me ? 'main' : 'quiet'}" data-act="who-is" data-v="${x.id}">${esc(x.name || 'Student without a name')}</button><button class="ib" data-act="who-name" data-v="${x.id}" aria-label="Change the name of ${esc(x.name || 'this student')}">${ic('pen')}</button>${ST.list.length > 1 ? `<button class="ib" data-act="who-del" data-v="${x.id}" aria-label="Remove ${esc(x.name || 'this student')}">${ic('close')}</button>` : ''}</li>`).join('')}</ul>
  <div class="set"><label for="nm">${ST.list.length === 1 && !student().name ? 'Your name' : 'Add another student'}</label><div class="acts" style="flex-wrap:nowrap"><input class="field" id="nm" maxlength="40" autocomplete="off" placeholder="Name"><button class="btn main" data-act="who-add">${ST.list.length === 1 && !student().name ? 'Save' : 'Add'}</button></div></div>`);
}
function whoIs(id) { save(); ST.me = id; saveST(); P = loadP(); missed = []; FC.from = P.last?.[0] || '1'; }
function wordsPage() {
  show(`<header class="head"><h1>Words</h1><p>All ${WORDS.size} words in the course. Tap one to hear it.</p></header><label class="sr" for="wq">Search</label><input class="field" id="wq" type="search" placeholder="Search in English, Arabic or roman letters" autocomplete="off" style="max-width:520px;margin-bottom:16px"><ul class="wl" id="wl"></ul>`, 'Words'); drawWords('');
}
const flat = s => s.normalize('NFD').replace(/[\u0300-\u036fʿʾ‘’']/g, '').toLowerCase();
function drawWords(q) {

  q = q.trim(); const f = flat(q), n = nrm(q); const l = [...WORDS.values()].filter(x => !q || flat(x.e).includes(f) || nrm(x.u).includes(n) || flat(toks(x.u).map(w => D.lex[w]?.[0] ?? '').join(' ')).includes(f));
  $('#wl').innerHTML = l.map(x => `<li>${pic(x)}<div>${esc(x.e)}<br><a class="en keep" href="#lesson-${x.un.id}">${esc(x.un.name)}</a></div><div>${urx(x.u, 'p')}</div>${sayB(x, 'lo')}</li>`).join('') || '<li style="display:block;padding:16px">No word matches that.</li>';
}

/* ---------- using it offline ---------- */
const MEDIA = 'arabic-pictures-media', mb = n => (n / 1048576).toFixed(n > 1e7 ? 0 : 1);
const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let off = { st: 'none', got: 0, all: D.bytes }, stopDl = null, askInstall = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); askInstall = e; drawOff(); }); addEventListener('appinstalled', () => { askInstall = null; drawOff(); });
const canKeep = 'caches' in window && 'serviceWorker' in navigator && isSecureContext;
async function files() { const r = await fetch('files.json', { cache: 'no-cache' }).catch(() => caches.match('files.json')); if (!r?.ok) throw new Error('list'); return r.json(); }
async function checkOff() { // what is already on this device?
  if (B || !canKeep) return;
  try { const c = await caches.open(MEDIA), have = new Set((await c.keys()).map(r => r.url)), l = await files(), base = new URL('.', location.href); let got = 0, all = 0; for (const [p, n] of l) { all += n; if (have.has(new URL(p, base).href)) got += n; }
    if (off.st !== 'busy') off = { st: got >= all ? 'done' : ls.get('apc:off', 0) ? 'part' : 'none', got, all }; } catch {}
  drawOff();
}
function drawOff() {
  const e = $('#off'); if (!e) return; const file = `<a class="link" href="offline/Classical-Arabic-in-Pictures.html" download="Classical-Arabic-in-Pictures.html" style="display:inline-flex;align-items:center">Or save it as one file for a computer or USB stick (${mb(D.single || off.all * 1.35)} MB)</a>`;
  const home = iPhone && !installed() ? '<p class="st"><b>On an iPhone or iPad:</b> first tap Share, then Add to Home Screen. Open it from there and press Download.</p>' : '';
  if (B) { e.innerHTML = `<p class="ok">${ic('check')}This is the offline copy. It needs no internet.</p>`; return; }
  if (!canKeep) { e.innerHTML = `<p class="st">This browser cannot keep the course inside it.</p>${file}`; return; }
  if (off.st === 'busy') e.innerHTML = `<div class="pbar" role="progressbar" aria-label="Download" aria-valuenow="${Math.round(100 * off.got / off.all)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${100 * off.got / off.all}%"></i></div><div class="acts" style="justify-content:space-between"><p class="st">Downloading: ${mb(off.got)} of ${mb(off.all)} MB. Keep this page open.</p><button class="link" data-act="dl-stop">Pause</button></div>`;
  else if (off.st === 'done') e.innerHTML = `<p class="ok">${ic('check')}Ready to use offline</p><p class="st">Every picture and recording is on this device.${installed() ? '' : ' Open this same page, or its Home Screen icon, without the internet.'}</p><div class="acts">${askInstall ? `<button class="btn small" data-act="install">${ic('save')}Add it to this device as an app</button>` : ''}<button class="link" data-act="dl-off">Remove the download</button></div>${file}`;
  else e.innerHTML = `<button class="btn dl" data-act="dl">${ic('save')}${off.st === 'part' ? `Carry on downloading (${mb(off.all - off.got)} MB left)` : 'Download for offline use'}</button><p class="st">${mb(off.all)} MB, once on each device. After that, every lesson works without the internet.</p>${home}${file}`;
}
async function download() {
  if (off.st === 'busy') return; const ac = new AbortController(); stopDl = () => ac.abort(); off.st = 'busy'; ls.set('apc:off', 1); drawOff();
  let bad = 0;
  try {
    try { navigator.storage?.persist?.(); } catch {}
    const reg = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; reg.update?.().catch(() => {});
    const c = await caches.open(MEDIA), base = new URL('.', location.href), l = (await files()).map(([p, n]) => [new URL(p, base).href, n]), have = new Set((await c.keys()).map(r => r.url)), todo = l.filter(([u]) => !have.has(u));
    off.all = l.reduce((s, x) => s + x[1], 0); off.got = off.all - todo.reduce((s, x) => s + x[1], 0); let i = 0, t = 0;
    const work = async () => {
      while (i < todo.length && !ac.signal.aborted) {
        const [u, n] = todo[i++]; let ok = false;
        for (let k = 0; k < 3 && !ok && !ac.signal.aborted; k++) { try { const r = await fetch(u, { signal: ac.signal }); if (r.ok) { await c.put(u, r); ok = true; } else await wait(500 * (k + 1)); } catch (e) { if (e.name === 'QuotaExceededError') throw e; if (!ac.signal.aborted) await wait(600 * (k + 1)); } }
        if (ok) off.got += n; else bad++; if (Date.now() - t > 150) { t = Date.now(); drawOff(); }
      }
    };
    await Promise.all([1, 2, 3, 4, 5, 6].map(work));
    if (!ac.signal.aborted && !bad) { const want = new Set(l.map(x => x[0])); for (const r of await c.keys()) if (!want.has(r.url)) c.delete(r); off.st = 'done'; toast('Downloaded. You can now use every lesson offline.'); }
    else { off.st = 'part'; if (bad) toast('The connection dropped. Press the button to carry on from where it stopped.'); }
  } catch (e) { off.st = 'part'; toast(e.name === 'QuotaExceededError' ? 'There is not enough free space on this device.' : 'The download could not start. Check your internet connection and try again.'); }
  drawOff();
}

/* ---------- settings ---------- */
const seg = (k, opts) => `<div class="seg" role="group">${opts.map(([v, t]) => `<button data-set="${k}" data-v="${v}" aria-pressed="${String(prefs[k]) === String(v)}">${t}</button>`).join('')}</div>`;
function settings() {
  openDlg('Display and sound', `<div class="set" style="margin-top:0"><span>English meanings</span>${seg('en', [[1, 'Show with the answer'], [0, 'Hide: pictures only']])}</div>
  <div class="set"><span>Roman letters under the Arabic</span>${seg('ro', [[1, 'Show'], [0, 'Hide']])}</div><div class="set"><span>Speech</span>${seg('rate', [[1, 'Normal'], [.8, 'Slow'], [.65, 'Very slow']])}</div>
  <div class="set"><span>Arabic text size</span><div class="size"><button class="ib" data-act="sz" data-v="-.1" aria-label="Smaller">${ic('minus')}</button><p class="ur" lang="ar" dir="rtl">هَذَا كِتَابٌ جَدِيدٌ.</p><button class="ib" data-act="sz" data-v=".1" aria-label="Larger">${ic('plus')}</button></div></div>
  <div class="set"><span>Colours</span>${seg('theme', [['auto', 'Match device'], ['light', 'Light'], ['dark', 'Dark']])}</div>
  <div class="set"><span>Your progress and scores</span><div class="acts"><button class="btn small" data-act="out">Save a copy</button><button class="btn small" data-act="in">Load a copy</button><button class="btn small quiet" data-act="wipe">Start again</button></div><p class="note">These are kept on this device only. To move them to another device, save a copy and load it there.</p></div>`);
}
function saveFile() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'arabic-in-pictures', name: student().name, p: P })], { type: 'application/json' })); a.download = `arabic-in-pictures${student().name ? '-' + student().name.trim().replace(/[^\p{L}\p{N}]+/gu, '-') : ''}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
function loadFile() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { try { const d = JSON.parse(await i.files[0].text()); if (d.app !== 'arabic-in-pictures' || !d.p?.a) throw 0; P = Object.assign(fresh(), d.p); save(); if (d.name && !student().name) { student().name = String(d.name).slice(0, 40); saveST(); } dlg.close(); route(); toast('Progress and scores loaded.'); } catch { toast('That is not a progress file from this app.'); } }; i.click(); }

/* ---------- moving around ---------- */
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'home', m = /^go-(\w+)-(\w+)$/.exec(h), l = /^lesson-(\w+)$/.exec(h), f = /^cards(?:-(\w+))?$/.exec(h);
  stopPlay(); closePop(); if (dlg.open) dlg.close();
  if (m && by[m[1]] && flow(by[m[1]]).includes(m[2])) { if (!main.firstChild) lesson(by[m[1]]); return playUnit(by[m[1]], m[2]); }
  if (l && by[l[1]]) lesson(by[l[1]]); else if (f || h === 'review') cardsPage(f?.[1]); else if (h === 'scores') scoresPage(); else if (h === 'words') wordsPage(); else home();
  const tab = f || h === 'review' ? 'cards' : h === 'scores' || h === 'words' ? h : 'home';
  $$('.top nav a').forEach(a => { if (a.hash === '#' + tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  scrollTo(0, 0);
}
const leave = () => { const m = /^#go-(\w+)-/.exec(location.hash); if (m) location.hash = '#lesson-' + m[1]; else { stopPlay(); route(); } };
const quit = () => { if (/-test$/.test(location.hash) && !$('.res', play)) openDlg('Leave the test?', '<p>Your answers so far will not be saved.</p><div class="acts" style="margin-top:16px"><button class="btn main" data-act="dlg-x">Carry on with the test</button><button class="btn quiet" data-act="leave">Leave</button></div>'); else leave(); };
addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const t = e.target, w = t.closest('.w'), fl = t.closest('[data-flip]'), s = t.closest('[data-say]'), a = t.closest('[data-act]')?.dataset, st = t.closest('[data-set]');
  if (w && !t.closest('button')) return openPop(w);
  if (!t.closest('#pop')) closePop();
  if (s) { const on = s.classList.contains('vc'); if (on) s.classList.add('on'); snd.play(s.dataset.say, s.classList.contains('say') ? s : null).then(() => s.classList.remove('on')); return; }
  if (fl) return flipCard();
  if (st) { const k = st.dataset.set; prefs[k] = k === 'theme' ? st.dataset.v : +st.dataset.v; savePrefs(); $$(`[data-set=${k}]`).forEach(b => b.setAttribute('aria-pressed', b === st)); const q = $('[data-act=slow]'); if (q) { q.innerHTML = ic(prefs.rate < 1 ? 'slow' : 'speed'); q.setAttribute('aria-pressed', prefs.rate < 1); } return; }
  if (t === dlg) return dlg.close(); if (!a) return;
  switch (a.act) {
    case 'quit': return quit(); case 'leave': dlg.close(); return leave(); case 'dlg-x': return dlg.close(); case 'display': return settings();
    case 'slow': prefs.rate = prefs.rate < 1 ? 1 : .8; savePrefs(); { const q = $('[data-act=slow]'); q.innerHTML = ic(prefs.rate < 1 ? 'slow' : 'speed'); q.setAttribute('aria-pressed', prefs.rate < 1); } return toast(prefs.rate < 1 ? 'Slow speech' : 'Normal speech');
    case 'again': return playUnit(by[a.u], a.a); case 'review': return review(dueWords());
    case 'dl': return download(); case 'dl-stop': return stopDl?.();
    case 'dl-off': return caches.delete(MEDIA).then(() => { ls.set('apc:off', 0); off.st = 'none'; off.got = 0; drawOff(); toast('Download removed. Your progress is still here.'); });
    case 'install': askInstall?.prompt(); askInstall = null; return drawOff();
    case 'sz': prefs.size = Math.max(.8, Math.min(1.5, +(prefs.size + +a.v).toFixed(2))); return savePrefs();
    case 'out': return saveFile(); case 'in': return loadFile();
    case 'wipe': return openDlg('Start again?', `<p>This clears ${student().name ? esc(student().name) + '’s' : 'your'} finished steps, test scores and reviewed words on this device. It cannot be undone.</p><div class="acts" style="margin-top:16px"><button class="btn main" data-act="wipe-yes">Clear my progress</button><button class="btn quiet" data-act="dlg-x">Keep it</button></div>`);
    case 'wipe-yes': P = fresh(); save(); dlg.close(); location.hash = '#home'; return route();
    case 'fc-new': return deal(); case 'fc-again': return deal(FC.again); case 'fc-yes': return rateCard(true); case 'fc-no': return rateCard(false);
    case 'fc-kind': FC.kind = a.v; return deal(); case 'fc-first': FC.first = FC.first === 'ur' ? 'en' : 'ur'; return deal();
    case 'fc-rule': { const x = FC.q[FC.i].x; return openDlg('The rules', `<div class="rset one">${x.un.sets.map(ruleSet).join('')}</div>`); }
    case 'print': return print(); case 'who': return studentsDlg();
    case 'who-is': whoIs(a.v); dlg.close(); route(); return toast(`${student().name || 'This student'} is learning now.`);
    case 'who-name': { const x = ST.list.find(z => z.id === a.v), n = $('#nm'); n.value = x.name; n.dataset.id = x.id; n.focus(); $('[data-act=who-add]').textContent = 'Save'; $('label[for=nm]').textContent = 'New name'; return; }
    case 'who-add': { const n = $('#nm'), v = n.value.trim(); if (!v) return n.focus(); const x = n.dataset.id ? ST.list.find(z => z.id === n.dataset.id) : ST.list.length === 1 && !student().name ? student() : null;
      if (x) { x.name = v; saveST(); } else { const id = Date.now().toString(36); ST.list.push({ id, name: v }); whoIs(id); } dlg.close(); return route(); }
    case 'who-del': { const x = ST.list.find(z => z.id === a.v); return openDlg(`Remove ${esc(x.name || 'this student')}?`, `<p>Their scores and progress on this device will be deleted. This cannot be undone.</p><div class="acts" style="margin-top:16px"><button class="btn main" data-act="who-gone" data-v="${x.id}">Remove</button><button class="btn quiet" data-act="who">Keep</button></div>`); }
    case 'who-gone': { try { localStorage.removeItem(pkey(a.v)); } catch {} ST.list = ST.list.filter(z => z.id !== a.v); if (ST.me === a.v) { ST.me = ST.list[0].id; P = loadP(); } saveST(); dlg.close(); return route(); }
  }
});
document.addEventListener('input', e => { if (e.target.id === 'wq') drawWords(e.target.value); });
document.addEventListener('change', e => { if (e.target.id === 'fcs') { FC.from = e.target.value; deal(); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !pop.hidden) return closePop();
  if (e.target.id === 'nm' && e.key === 'Enter') { e.preventDefault(); return $('[data-act=who-add]').click(); }
  if (play.hidden && !dlg.open && $('#flip') && !/^(INPUT|SELECT)$/.test(e.target.tagName)) {
    if ((e.key === ' ' || e.key === 'Enter') && (!FC.open || !e.target.closest?.('button,a'))) { e.preventDefault(); return FC.open ? rateCard(true) : flipCard(); }
    if (FC.open && (e.key === '1' || e.key === 'ArrowLeft')) return rateCard(false); if (FC.open && (e.key === '2' || e.key === 'ArrowRight')) return rateCard(true);
  }
  if (play.hidden || dlg.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^[1-9]$/.test(e.key)) { const b = keyed().find(b => b.dataset.k === e.key); if (b) { e.preventDefault(); b.click(); } }
  else if ((e.key === ' ' || e.key === 'r') && !/^(BUTTON|A|INPUT|SELECT)$/.test(document.activeElement?.tagName)) { const b = $('.say', stage); if (b) { e.preventDefault(); b.click(); } }
  else if (e.key === 'Enter' && !/^(BUTTON|A)$/.test(document.activeElement?.tagName)) { const b = $('.btn.main', foot) || $('.btn.main', stage); if (b) { e.preventDefault(); b.click(); } }
  else if (e.key === 'Escape') quit();
});
addEventListener('scroll', closePop, { passive: true });

if (!B && 'serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
route(); checkOff(); countVisit();
window.UPC = { U, plan, testPlan, testLen, P: () => P, start, T, K: { worked, parse, meet, hunt, which, readPic, hearPic, hearText, match, tips, gap, build, spell, speak } }; // for tests
})();
