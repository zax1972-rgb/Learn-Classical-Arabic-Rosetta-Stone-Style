"""Reads the lesson files in tools/content and checks them against the book (book.json).
   # part | == lesson | W word=meaning=picture[=m or f] | S sentence=picture | Q 23:1 the sentence above is from the Qur'an | X exercise sentence=meaning=picture :: i'rab of each word
   K the book's grammar terms, with vowels | A the answers to the book's questions
   In a sentence:  *word  makes the three endings of a noun the choices;  ^word  the endings of a verb;  [right|wrong|wrong]  gives them outright."""
import json,os,re,sys
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
import phon
C=os.path.join(HERE,'content');P=os.path.join(HERE,'..','pics')
BOOK=json.load(open(os.path.join(C,'book.json'),encoding='utf-8'))
MARKS='\u064b\u064c\u064d\u064e\u064f\u0650\u0651\u0652\u0670'
bare=lambda t:re.sub('['+MARKS+'\u0640]','',t)
letters=lambda t:re.sub(r'[^\u0621-\u064a]','',bare(t))
FA='فعل ماضٍ مبني على الفتح'
CODE={'F':FA,'FT':'فعل ماضٍ مبني على السكون، والتاء ضمير متصل فاعل','Fta':FA+'، والتاء للتأنيث ساكنة','Fm':'فعل ماضٍ مبني للمجهول، مبني على الفتح','fa':'فاعل مرفوع وعلامة رفعه الضمة','na':'نائب فاعل مرفوع وعلامة رفعه الضمة','faw':'فاعل مرفوع وعلامة رفعه الواو لأنه جمع مذكر سالم','mb':'مبتدأ مرفوع وعلامة رفعه الضمة','kh':'خبر مرفوع وعلامة رفعه الضمة','mf':'مفعول به منصوب وعلامة نصبه الفتحة','mf2':'مفعول به ثانٍ منصوب وعلامة نصبه الفتحة','mm':'مفعول مطلق منصوب وعلامة نصبه الفتحة','md':'مضاف إليه مجرور وعلامة جره الكسرة','H':'حرف جر مبني على السكون','bi':'حرف جر مبني على الكسر','nR':'نعت مرفوع وعلامة رفعه الضمة','nJ':'نعت مجرور وعلامة جره الكسرة','tmz':'تمييز منصوب وعلامة نصبه الفتحة','hal':'حرف استفهام مبني على السكون لا محل له','hal2':'حال منصوب وعلامة نصبه الفتحة','lam':'حرف نفي وجزم وقلب مبني على السكون','lan':'حرف نفي ونصب واستقبال مبني على السكون','vj':'فعل مضارع مجزوم بلم وعلامة جزمه السكون','vn':'فعل مضارع منصوب بلن وعلامة نصبه الفتحة','vr':'فعل مضارع مرفوع وعلامة رفعه الضمة','qad':'حرف تحقيق مبني على السكون','ka':'ضمير متصل مبني في محل جر مضاف إليه','ya':'حرف نداء مبني على السكون','zm':'ظرف مكان منصوب وعلامة نصبه الفتحة، وهو مضاف','zz':'ظرف زمان منصوب وعلامة نصبه الفتحة','kana':'فعل ماضٍ ناقص مبني على الفتح','inna':'حرف توكيد ونصب مبني على الفتح','illa':'أداة استثناء مبنية على السكون','ma':'حرف نفي مبني على السكون','wa':'حرف عطف مبني على الفتح','am':'فعل أمر مبني على السكون، والفاعل ضمير مستتر تقديره أنت','ism':'اسم إشارة مبني في محل رفع مبتدأ','in':'حرف شرط جازم مبني على السكون'}
def code(c):
    c=c.strip()
    if c.startswith('j:'): return f'اسم مجرور ب{ {"الباء":"الباء"}.get(c[2:],c[2:]) } وعلامة جره الكسرة'
    if c in CODE: return CODE[c]
    assert re.search('[\u0600-\u06ff]',c),('unknown code',c);return c
def three(w,verb=False):
    e=w[-1]
    if verb:
        assert e in '\u064e\u064f\u0652',w;return [w]+[w[:-1]+x for x in '\u064f\u064e\u0652' if x!=e]
    if e in '\u064e\u064f\u0650': return [w]+[w[:-1]+x for x in '\u064f\u064e\u0650' if x!=e]
    if e=='ا': base=w[:-2]
    else: base=w[:-1];assert e in '\u064b\u064c\u064d',w
    alif='' if base[-1] in 'ةء' and (base[-1]=='ة' or base[-2:-1]=='ا') else 'ا'
    a={'u':base+'\u064c','a':base+'\u064b'+alif,'i':base+'\u064d'};assert w in a.values(),(w,a)
    return [w]+[x for x in a.values() if x!=w]
def gap(s):
    m=re.search(r'\[(.*?)\]',s)
    if m: o=m[1].split('|');t=s.replace(m[0],'⟦'+o[0]+'⟧')
    else:
        m=re.search(r'([*^])(\S+)',s);assert m,s;o=three(m[2],m[1]=='^');t=s.replace(m[0],'⟦'+m[2]+'⟧')
    assert len(set(o))==3,s
    return t,o
END={'?':'؟','!':'!'}
# Slips in the book's own i'rab that are put right here: (lesson, the word, what the slides say, what the app says)
SLIPS=[(37,'تقلْ','فعل الشرط مجزوم بحذف حرف العلة','فعل الشرط مجزوم وعلامة جزمه السكون، وحُذفت الواو لالتقاء الساكنين'),
(41,'أحسِنْ','مبني على الفتح','مبني على الفتح المقدر'),
(44,'خلا','مبني على الفتح المقدر على الألف','مبني على السكون'),
(47,'إمّا','مبني على الفتح','مبني على السكون'),
(47,'حتى','مبني على السكون المقدر على الألف','مبني على السكون'),
(49,'بلى','مبني على السكون المقدر','مبني على السكون'),
(53,'أمّا','مبني على الفتح','مبني على السكون')]
used=set()
# هم and المفلحونَ share one entry on the slides; they are two words with two roles
SPLIT={(49,'المفلحونَ'):[['هم','ضمير فصل لا محل له'],['المفلحونَ','خبر إنَّ مرفوع وعلامة رفعه الواو لأنه جمع مذكر سالم']]}
def right(n,segs):
    out=[]
    segs=[y for w,a in segs for y in (SPLIT.get((n,w)) or [[w,a]])]
    for w,a in segs:
        for k,(l,x,old,new) in enumerate(SLIPS):
            if l==n and x==w and old in a: a=a.replace(old,new);used.add(k)
        out.append([w,a])
    return out
# a vowelless ending takes a passing vowel before another vowelless letter; the i'rab says so
PASSING={'مِنَ':'الفتح','عَنِ':'الكسر','هَلِ':'الكسر','لَوِ':'الكسر','أَنِ':'الكسر','أَوِ':'الكسر','اُكْتُبِ':'الكسر'}
def passing(segs):
    for k in range(len(segs)-1): # عندي: the kasra before the ya is not the case ending
        if letters(segs[k][0])=='عند' and letters(segs[k+1][0])=='ي': segs[k]=[segs[k][0],segs[k][1].replace('الفتحة، وهو','الفتحة المقدرة على ما قبل ياء المتكلم، وهو')]
    return [[w,a.replace('مبني على السكون','مبني على السكون، وحُرّك ب'+PASSING[w]+' لالتقاء الساكنين',1).replace('الساكنين لا محل','الساكنين، لا محل')] if w in PASSING and 'لالتقاء' not in a else [w,a] for w,a in segs]
def cut(sentence,segs):
    """gives the pieces of the book's i'rab their full vowels, by finding their letters in the vowelled sentence"""
    s=re.sub('[⟦⟧]','',sentence);cells=re.findall('[^'+MARKS+']['+MARKS+']*',s);pos=0;out=[]
    for seg,an in segs:
        g=letters(seg)
        g={'بـ':'ب','الواو':'و','الفاء':'ف','الألف':'ا'}.get(seg.strip(),g)
        k=pos;buf='';j=0;ok=True;st=None
        for st in range(pos,min(len(cells),pos+9)): # a joining letter may be skipped
            buf='';j=0;k=st
            while j<len(g) and k<len(cells):
                l=letters(cells[k])
                if not l: buf+=cells[k];k+=1;continue
                if l!=g[j]: break
                buf+=cells[k];j+=1;k+=1
            if j==len(g): break
        if j==len(g) and g: out.append([buf.strip()+('ـ' if seg.strip()=='بـ' else ''),an]);pos=k
        else: out.append([seg,an]);loose.append((s,seg))
    return out
units=[];stages=[];loose=[];errs=[]
def load():
    u=None
    for f in ('l1.txt','l2.txt','l3.txt'):
        for n,l in enumerate(open(os.path.join(C,f),encoding='utf-8'),1):
            l=re.sub('([\u064b-\u0650\u0652])(\u0651)',r'\2\1',l.rstrip('\n'))
            if not l: continue
            if l[0]=='#': a,b=l[2:].split('|');stages.append({'en':a,'ar':b});continue
            if l[:2]=='==':
                b=BOOK[int(l[3:])-1];u={'id':l[3:].strip(),'en':b['en'],'ar':b['ar'],'st':len(stages)-1,'k':[],'w':[],'s':[],'q':[],'b':b};units.append(u);continue
            k,r=l.split(' ',1)
            if k=='W':
                p=r.split('=');u['w'].append({'u':p[0],'e':p[1],'p':p[2],**({'g':p[3]} if len(p)>3 else {})})
            elif k=='S':
                p=r.rsplit('=',1);b=u['b']['s'][len(u['s'])];t,o=gap(p[0]);e=b['e']
                if letters(re.sub('[⟦⟧]','',t))!=letters(b['a']): errs.append((u['id'],p[0],b['a']))
                m=re.search(r'([.!?])(?: \(.*\))?$',e);t+=END.get(m[1] if m else '.','.')
                u['s'].append({'u':t,'e':e,'p':p[1],'o':o,'i':passing(cut(t,right(int(u['id']),b['i'])))})
            elif k=='Q': u['s'][-1]['vs']=r   # the sentence is from the Qur'an: its reference
            elif k=='X':
                r,irab=r.split(' :: ');p=r.split('=');t,o=gap(p[0]);pl=re.sub('[⟦⟧]','',t);x=[letters(q) for q in u['b']['x']]
                if letters(pl) not in x: errs.append((u['id'],'X',pl,u['b']['x']))
                w=pl.split();segs=[];items=irab.split(';')
                merged='أَحَدَ عَشَرَ~' in irab
                if merged:
                    segs=[(w[0],code(items[0])),('أَحَدَ عَشَرَ',code(items[1].split('~')[1])),(w[3],code(items[2]))]
                else:
                    if len(items)!=len(w): errs.append((u['id'],'words',len(w),'analyses',len(items),pl));continue
                    for a,b in zip(w,items):
                        if '~' in b:
                            for y in b.split('&'): c,d=y.split('~');segs.append((c.strip(),code(d)))
                        else: segs.append((a,code(b)))
                u['s'].append({'u':t+END.get(p[1][-1],'.'),'e':p[1],'p':p[2],'o':o,'i':passing([list(z) for z in segs]),'x':1})
            elif k=='K':
                T=r.split('|');flat=[(c,g['t']) for g in u['b']['k'] for c in g['c']]
                if len(T)!=len(flat): errs.append((u['id'],'terms',len(T),len(flat)));continue
                for a,(c,g) in zip(T,flat):
                    if a!='-' and letters(a).replace('ا','')!=letters(c[0]).replace('ا',''): errs.append((u['id'],'term',a,c[0]))
                    u['k'].append({'u':c[0] if a=='-' else a,'n':c[1],'d':c[2],'g':g,'v':a!='-'})
            elif k=='A': u['q'].append([u['b']['q'][len(u['q'])],r])
            else: errs.append((f,n,l))
load()
if len(used)!=len(SLIPS): errs.append(('corrections not used',[SLIPS[k] for k in range(len(SLIPS)) if k not in used]))
def texts():
    o=[]
    for u in units:
        for x in u['w']+u['s']: o.append(re.sub('[⟦⟧]','',x['u']))
        o+=[k['u'] for k in u['k'] if k['v']]
    import lexicon
    return list(dict.fromkeys(o+list(lexicon.LEX)))
def split_pic(p):
    m=re.match(r'^(.*?)(?:@(\w+))?$',p);out=[]
    for x in re.split(r'[+<>]',m[1]):
        x=re.sub(r'^[!?]+','',x);x=re.sub(r'^(near|far):','',x);x=re.sub(r'\*\d+$','',x);out.append(x)
    return out,m[2]
CARD=r'^(num|clk|cal|day|pos|pro|q|tag):'
def name(x): return re.sub('[: ]','',x.replace(':','-',1)).lower() if re.match(CARD,x) else x
have={f[:-5] for f in os.listdir(P)} if os.path.isdir(P) else set()
pics=set();bad=set();nocard=set()
def use(x):
    n=name(x)
    if n in have: pics.add(n)
    elif re.match(CARD,x): nocard.add(x)
    else: bad.add(x)
for u in units:
    for k in 'ws':
        seen={}
        for it in u[k]:
            xs,who=split_pic(it['p'])
            for x in xs: use(x)
            if who in('I','we','you','aap','he','they'): use('pro:'+who)
            if re.search('near:|far:',it['p']): use('hand-down')
            if 'far:' in it['p']: use('meadow')
            if it['p'] in seen: errs.append(('same picture',u['id'],k,it['p'],it['u'],seen[it['p']]))
            seen[it['p']]=it['u']
if __name__=='__main__':
    for e in errs: print('CHECK',e)
    print('loose',len(loose),loose[:40]);print('missing',sorted(bad));print('cards',sorted(nocard));print(len(units),'lessons',sum(len(u['w'])for u in units),'words',sum(len(u['s'])for u in units),'sentences',sum(len(u['k'])for u in units),'terms',sum(len(u['q'])for u in units),'answers')
