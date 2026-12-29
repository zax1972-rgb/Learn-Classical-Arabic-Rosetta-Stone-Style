"""Meaning of every word in the sentences: from the word lists, from content/gloss.txt (without vowels, or with them where two words share their letters), and by taking off joined letters."""
import os,re,sys
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
import parse,phon
G={}
for l in open(os.path.join(HERE,'content','gloss.txt'),encoding='utf-8'):
    if l.strip(): a,b=l.rstrip('\n').split(' ',1);G[re.sub('([\u064b-\u0650\u0652])(\u0651)',r'\2\1',a)]=b
W={};WB={}
for u in parse.units:
    for x in u['w']: W.setdefault(x['u'],x['e']);WB.setdefault(parse.letters(x['u']),x['e'])
short=lambda e:re.sub(r'^(a|an) ','',e)
def core(t):
    b=parse.letters(t)
    return G.get(t) or W.get(t) or G.get(b) or WB.get(b) or (b.endswith('ا') and (G.get(b[:-1]) or WB.get(b[:-1]))) or None
def the(t):
    b=parse.letters(t)
    if b.startswith('ال') and len(b)>4:
        g=WB.get(b[2:]) or G.get(b[2:])
        if g: return g if '(a name)' in g else 'the '+g
    if b.startswith('لل'):
        g=G.get(b[2:]) or WB.get(b[2:])
        if g: return 'for the '+g
PRE=[('و','and '),('ف','then '),('ب','by '),('ل','for '),('ك','like ')]
def mean(t):
    g=core(t) or the(t)
    if g: return g
    for p,e in PRE:
        if t[0]==p and len(t)>4 and t[1] in parse.MARKS:
            r=t[2:];g=core(r) or the(r)
            if g: return e+g
need=[]
LEX={}
for u in parse.units:
    for x in u['w']+u['s']:
        for t in phon.toks(re.sub('[⟦⟧]','',x['u'])):
            if t in LEX: continue
            g=mean(t);LEX[t]=[phon.roman(t),g or ''];
            if not g: need.append(t)
if __name__=='__main__': print(len(LEX),'missing',len(need),' '.join(need));print(phon.bad)
