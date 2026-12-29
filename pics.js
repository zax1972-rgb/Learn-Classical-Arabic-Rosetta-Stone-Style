/* Draws every picture in the course from a short code, such as  boy*3  or  eat@past  or  pos:under .
   name          a picture in pics/            a+b    side by side          a>b a<b  a is more than b, a is less than b
   name*3        three of them                 !a     crossed out (not)     ?a    asked about
   near:a far:a  this one, that one over there
   a@past @now @fut @habit   when it happens   a@I @we @you @aap @he @they  who it belongs to or is about
   num: clk: cal: day: pos: pro: q: tag:  numbers, clocks, days, places, people, question words and prices (made by tools/cards.py) */
'use strict';
window.Pics = (() => {
const C = { teal: '#0c5a61', line: '#a9cfcd' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NQ = (x, y, s, f, st = '') => `<path transform="translate(${x} ${y}) scale(${s / 200}) translate(-96 -98)" d="M92 197Q67 172 52 158Q37 145 26 136Q15 126 0 116V106Q7 95 20 79Q33 63 48 46Q64 30 77 17Q90 4 96 0H106Q147 26 170 47Q192 68 192 92Q192 117 164 145Q135 173 100 197Z" fill="${f}" ${st}/>`;

/* when it happens: the three dots stand for past, now and future */
const TIME = { past: [1, 0, 0], now: [0, 1, 0], fut: [0, 0, 1], habit: [1, 1, 1] };
const time = m => `<svg class="tm" viewBox="0 0 96 34" aria-hidden="true"><rect x="1" y="1" width="94" height="32" rx="16" fill="#fff" stroke="${C.teal}" stroke-width="2"/><path d="M14 17H82" stroke="${C.line}" stroke-width="3"/>${TIME[m].map((on, i) => NQ(21 + i * 27, 17, on ? 24 : 13, on ? C.teal : '#fff', `stroke="${C.teal}" stroke-width="${on ? 0 : 26}"`)).join('')}</svg>`;

let lazy = false, src = (dir, name) => `${dir}/${name}.webp`;
const img = (dir, n, c = '') => `<img class="${c}" src="${src(dir, n)}" alt="" draggable="false" decoding="async"${lazy ? ' loading="lazy"' : ''}>`;
// numbers, clocks and so on are pictures too: clk:3:45 is pics/clk-345.webp
const name = x => /^(num|clk|cal|day|pos|pro|q|tag):/.test(x) ? x.replace(':', '-').replace(/[: ]/g, '').toLowerCase() : x;
const one = x => img('pics', name(x), x === 'allah' ? 'ph whole' : 'ph'); // the name of Allah is never cropped
function part(x) {
  let no = false, ask = false, how = '', n = 1, m;
  while ((m = /^([!?])/.exec(x))) { if (m[1] === '!') no = true; else ask = true; x = x.slice(1); }
  if ((m = /^(near|far):/.exec(x))) { how = m[1]; x = x.slice(m[0].length); }
  if ((m = /\*(\d)$/.exec(x))) { n = +m[1]; x = x.slice(0, -2); }
  const o = one(x), body = n > 1 ? `<span class="many m${n}">${`<span>${o}</span>`.repeat(n)}</span>` : o;
  const hand = how ? img('pics', 'hand-down', 'hand') : '';
  return `<span class="pt1 ${no ? 'no' : ''} ${how}">${how ? `${how === 'far' ? img('pics', 'meadow', 'ph') : ''}<span class="wh">${body}</span>${hand}` : body}${no ? '<svg class="x" viewBox="0 0 100 100" aria-hidden="true"><path d="M12 12 88 88M88 12 12 88"/></svg>' : ''}${ask ? '<span class="ask" lang="ar" aria-hidden="true">؟</span>' : ''}</span>`;
}
function draw(p, label = '') {
  const m = /^(.*?)(?:@(\w+))?$/.exec(p), mod = m[2]; let b = m[1], cmp = b.includes('>') ? 'cmp gt' : b.includes('<') ? 'cmp lt' : '';
  let whole = ''; if (b[0] === '?' && /[+<>]/.test(b)) { whole = '<span class="ask" lang="ar" aria-hidden="true">؟</span>'; b = b.slice(1); }
  const ps = b.split(/[+<>]/);
  return `<span class="pic n${ps.length} ${cmp}" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}>${ps.map(part).join('')}${whole}${TIME[mod] ? time(mod) : mod ? `<span class="wb">${one('pro:' + mod)}</span>` : ''}</span>`;
}
return { draw, setSrc: f => { src = f; }, setLazy: v => { lazy = v; } };
})();
