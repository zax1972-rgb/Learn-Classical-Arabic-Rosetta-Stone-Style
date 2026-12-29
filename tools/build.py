#!/usr/bin/env python3
"""Turns tools/content into the files the app reads: course.js, files.json, sw.js's version and the one-file offline copy.
   Run:  python3 tools/build.py            (after changing a lesson, word, tip or picture)
   New Arabic text also needs a recording first: see tools/voice.py."""
import base64, collections, hashlib, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE)
import parse, lexicon, irab
p = lambda *a: os.path.join(ROOT, *a)
rd = lambda f, m='r': open(f, m, **({} if 'b' in m else {'encoding': 'utf-8'})).read()
sha = lambda b, n=8: hashlib.sha1(b).hexdigest()[:n]
voice = json.loads(rd(p('tools', 'voice-index.json')))          # Arabic text -> recording
trial = json.loads(rd(p('tools', 'voice-trial.json'))) if os.path.exists(p('tools', 'voice-trial.json')) else {}   # lesson -> its own recordings in another voice
clean = lambda t: re.sub('[⟦⟧]', '', t)
assert not parse.nocard, ('run  python3 tools/cards.py  first, to make', parse.nocard)
assert not parse.bad, ('pictures missing from pics/', parse.bad)
units, lost = [], []
def rec(t, u=None):
    a = trial.get(u, {}).get(clean(t)) or voice.get(clean(t))
    if not a: lost.append(clean(t))
    return a or ''
assert not parse.errs, parse.errs
AN, at = [], {}
times = collections.Counter(t for u in parse.units for x in u['s'] for _, t in x['i'])
def an(t): # each different i'rab phrase is kept once: Arabic, English, what the word is, whether it is a verb, particle or noun,
    # and whether it is general enough to be offered as a wrong answer elsewhere
    if t not in at: r, e = irab.english(t); assert r, t; at[t] = len(AN); AN.append([t, e, r, irab.kind(t), int(times[t] > 1 and not re.search('معطوف على|بدل من|لأيّ', t) and r not in ('attached pronoun', 'letter of address'))])
    return at[t]
for u in parse.units:
    units.append({'id': u['id'], 'en': u['en'], 'ur': u['ar'], 'st': u['st'], 'q': u['q'],
                  'k': [{'u': k['u'], 'n': k['n'], 'd': k['d'], 'g': k['g'], 'a': rec(k['u'], u['id']) if k['v'] else ''} for k in u['k']],
                  'w': [{**w, 'a': rec(w['u'], u['id'])} for w in u['w']],
                  **({'v': {t: a for t, a in trial[u['id']].items() if t in lexicon.LEX}} if u['id'] in trial else {}),
                  's': [{**{k: v for k, v in s.items() if k != 'i'}, 'i': [[w, an(t)] for w, t in s['i']], 'a': rec(s['u'], u['id'])} for s in u['s']]})
lex = {t: [r, g, voice.get(t, '')] for t, (r, g) in lexicon.LEX.items()}
stages = [{'en': s['en'], 'ur': s['ar']} for s in parse.stages]
if lost: print('No recording yet for:', lost)
# pictures that are really used
need = {'eat', 'key', 'house', 'chair', 'book', 'pro-i', 'hand-down', 'meadow', 'closedbook'} | parse.pics   # the first few are used on the home page
gone = [n for n in need if not os.path.exists(p('pics', n + '.webp'))]; assert not gone, gone
for f in os.listdir(p('pics')):
    if f[:-5] not in need: os.remove(p('pics', f))
ph = {n: sha(rd(p('pics', n + '.webp'), 'rb'), 6) for n in sorted(need)}
used = {x['a'] for u in units for x in u['w'] + u['s'] + u['k']} | {v[2] for v in lex.values()} | {a for u in units for a in u.get('v', {}).values()}; used.discard('')
for f in os.listdir(p('audio')):
    if f[:-4] not in used and not (trial and f[:-4] in voice.values()): os.remove(p('audio', f))   # during a trial the usual recordings are kept
files = [[f'pics/{n}.webp?{h}', os.path.getsize(p('pics', n + '.webp'))] for n, h in ph.items()] + [[f'audio/{a}.mp3', os.path.getsize(p('audio', a + '.mp3'))] for a in sorted(used)]
total = sum(n for _, n in files)
course = {'stages': stages, 'units': units, 'an': AN, 'lex': lex, 'ph': ph, 'bytes': total, 'single': 0}
js = lambda c: '/* Written by tools/build.py from tools/content. Change the content there, not here. */\nwindow.COURSE = ' + json.dumps(c, ensure_ascii=False, separators=(',', ':')) + ';\n'
# one file that holds everything, for a computer or USB stick
html, css = rd(p('index.html')), rd(p('style.css'))
css = re.sub(r'url\((fonts/[^)]+)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode(rd(p(m[1]), 'rb')).decode() + ')', css)
bundle = {**{f'pics/{n}': base64.b64encode(rd(p('pics', n + '.webp'), 'rb')).decode() for n in ph}, **{f'audio/{a}': base64.b64encode(rd(p('audio', a + '.mp3'), 'rb')).decode() for a in sorted(used)}}
def single(c):
    h = re.sub(r'<link rel="(?:manifest|preload|apple-touch-icon)"[^>]*>\n', '', html)
    h = h.replace('<link rel="icon" href="icon.svg" type="image/svg+xml">', '<link rel="icon" href="data:image/svg+xml;base64,' + base64.b64encode(rd(p('icon.svg'), 'rb')).decode() + '">')
    h = h.replace('<link rel="stylesheet" href="style.css">', '<style>' + css + '</style>')
    safe = lambda t: t.replace('</script', '<\\/script')
    return h.replace('<script src="course.js"></script>', '<script>' + safe(js(c)) + 'window.BUNDLE=' + json.dumps(bundle, separators=(',', ':')) + ';</script>').replace('<script src="pics.js"></script>', '<script>' + safe(rd(p('pics.js'))) + '</script>').replace('<script src="app.js"></script>', '<script>' + safe(rd(p('app.js'))) + '</script>')
course['single'] = len(single(course).encode())
open(p('offline', 'Classical-Arabic-in-Pictures.html'), 'w', encoding='utf-8').write(single(course))
open(p('course.js'), 'w', encoding='utf-8').write(js(course)); json.dump(files, open(p('files.json'), 'w'), separators=(',', ':'))
v = sha(b''.join(rd(p(f), 'rb') for f in ('index.html', 'style.css', 'course.js', 'pics.js', 'app.js', 'files.json', 'icon.svg')), 10)
sw = rd(p('sw.js')); open(p('sw.js'), 'w').write(re.sub(r"const V = '\w+'", f"const V = '{v}'", sw))
print(f"{len(units)} units, {len(ph)} pictures, {len(used)} recordings, {total / 1048576:.1f} MB to download, one-file copy {course['single'] / 1048576:.1f} MB, version {v}")
