"""Pronunciation of fully vowelled Arabic: sounds for the voice, and the roman letters shown in the app.
   Endings are always said in full (kitaabun, not kitaab), because this course is about endings."""
import re
H='\u064b\u064c\u064d\u064e\u064f\u0650\u0651\u0652\u0670'
TN={'\u064b':'a','\u064c':'u','\u064d':'i'};SV={'\u064e':'a','\u064f':'u','\u0650':'i'};SK='\u0652';SH='\u0651'
FIX=[('هَذ','هٰذ'),('ذَلِك','ذٰلِك'),('هَؤُل','هٰؤُل'),('لَكِنْ','لٰكِنْ'),('لَكِنِ','لٰكِنِ'),('لَكِنَّ','لٰكِنَّ'),('أُولَئِ','أُلٰئِ')]
ROM={'ء':'ʾ','ب':'b','ت':'t','ث':'th','ج':'j','ح':'ḥ','خ':'kh','د':'d','ذ':'dh','ر':'r','ز':'z','س':'s','ش':'sh','ص':'ṣ','ض':'ḍ','ط':'ṭ','ظ':'ẓ','ع':'ʿ','غ':'gh','ف':'f','ق':'q','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','و':'w','ي':'y'}
def cells(w): # letter + its marks
    return [(m[0][0],m[0][1:]) for m in re.finditer('[^'+H+'][' +H+']*',w)]
def sounds(w):
    """-> (wasl vowel or '', [(kind, letter or vowel, length)]): kind C or V"""
    for a,b in FIX: w=w.replace(a,b)
    c=cells(w);o=[];wasl='';i=0;n=len(c)
    def lastV(): return o[-1] if o and o[-1][0]=='V' else None
    while i<n:
        l,m=c[i];nx=c[i+1] if i+1<n else None
        if l=='ا':
            if i==0:
                wasl=next((SV[x] for x in m if x in SV),None) or ('a' if nx and nx[0]=='ل' else 'i')
            elif i==n-1 or not nx: # last letter
                v=lastV()
                if v and v[1]=='a' and not v[2].startswith('t'): o[-1]=('V','a','L')
            else:
                v=lastV();art=nx[0]=='ل' and ((SK in nx[1]) or (SH in nx[1]) or (not nx[1]))
                if v and v[1]=='a' and v[2]=='S' and not art and SK not in nx[1]: o[-1]=('V','a','L')
            i+=1;continue
        if l=='آ': o+=[('C','ء',0),('V','a','L')];i+=1;continue
        if l=='ى':
            v=lastV()
            if v and v[2]=='S': o[-1]=('V','a','L')
            i+=1;continue
        if l in 'أإؤئء': l='ء'
        if l=='ة': l='ت'
        if l=='ل' and not m and nx and SH in nx[1]: i+=1;continue # sun letter
        v=lastV()
        if l=='و' and not m and i==n-1 and o and o[-1][2]=='t': i+=1;continue # عمرٌو
        if l=='و' and (not m or m==SK) and v:
            if v[1]=='u': o[-1]=('V','u','L');i+=1;continue
            if v[1]=='a': o.append(('G','و',0));i+=1;continue
        if l=='ي' and (not m or m==SK) and v:
            if v[1]=='i': o[-1]=('V','i','L');i+=1;continue
            if v[1]=='a': o.append(('G','ي',0));i+=1;continue
        assert l in ROM,(w,l,m)
        o.append(('C',l,0))
        if SH in m: o.append(('C',l,0))
        vow=[x for x in m if x in SV or x in TN]
        if '\u0670' in m: o.append(('V','a','L'))
        elif vow:
            x=vow[0]
            if x in SV: o.append(('V',SV[x],'S'))
            else: o+=[('V',TN[x],'t'),('C','ن','t')]
        elif SK not in m and l!='ن' and i<n-1 and not(l=='ل'): bad.append((w,l))
        i+=1
    # the name Allah: long a after the double lam
    for k in range(len(o)-3):
        if o[k][:2]==('C','ل') and o[k+1][:2]==('C','ل') and o[k+2]==('V','a','S') and o[k+3][:2]==('C','ه') and re.search('ل[َِ]?لَّه',w): o[k+2]=('V','a','L')
    if w=='أَنَا': o[-1]=('V','a','S')
    return wasl,o
bad=[]
TOK=r'[^\s.؟?،,!:;()\[\]⟦⟧«»"]+'
def toks(s): return re.findall(TOK,s)
def roman(w):
    wasl,o=sounds(w);r=''
    if re.search('ل[َِ]?لَّه',w):
        x=''.join({'a':'ā'}.get(a,a) if t=='V' and n=='L' else a if t=='V' else ROM[a] for t,a,n in o);return ('A' if wasl else '')+x
    art=re.match(r'^(ا|[وفبكت]َا|[بل]ِا)ل(?![َُِ]|َّ[ذت])',w) or re.match('^الِا',w)
    if wasl: r=wasl
    lit=[]
    for k,(t,x,n) in enumerate(o):
        if t=='V': lit.append({'a':'ā','i':'ī','u':'ū'}[x] if n=='L' else x)
        else:
            y=ROM[x];lit.append('' if (x=='ء' and k==0) else y)
    if wasl and art and lit: return wasl+lit[0]+'-'+''.join(lit[1:])
    if art: return lit[0]+lit[1]+'-'+lit[2]+'-'+''.join(lit[3:])
    return r+''.join(lit)
# the sounds the voice knows
SOUND=dict(zip('ءبتثجحخدذرزسشصضطظعغفقكلمنهوي',['<','b','t','^','j','H','x','d','*','r','z','s','$','S','D','T','Z','E','g','f','q','k','l','m','n','h','w','y']))
VOWELS={'a','u','i','aa','uu','ii'}
def spoken(s):
    """-> the sounds of a sentence, word by word, joined as in connected speech"""
    out=[];prev=None
    for t in re.findall(r'[.؟،!:]|'+TOK,s):
        if t in '.؟،!:':
            if out: out[-1].append({'؟':'?','،':',',':':','}.get(t,t))
            prev=None;continue
        wasl,o=sounds(t);w=[];k=0
        if wasl:
            if prev is None: w=['<',wasl]
            elif prev=='C': out[-1].append('i')         # two vowelless letters meet
            elif prev=='L': out[-1][-1]=out[-1][-1][0]  # a long vowel is shortened
        while k<len(o):
            kind,x,n=o[k]
            if kind=='V': w.append(x*2 if n=='L' else x)
            else:
                w.append(SOUND[x])
                if kind=='C' and k+1<len(o) and o[k+1][:2]==('C',x): w.append('_dbl_');k+=1
            k+=1
        out.append(w);prev='C' if o[-1][0]!='V' else o[-1][2]
    r=[]
    for i,w in enumerate(out): r+=(['_+_'] if i else [])+w
    return r
if __name__=='__main__':
    for t in ['كَتَبَ الطَّالِبُ الدَّرْسَ.','فِي الْبَيْتِ رَجُلٌ.','اللَّهُ رَبُّنَا.','هَذَا كَاتِبٌ الدَّرْسَ.','جَاءَ زَيْدٌ وَعَمْرٌو.','يَا أَيُّهَا النَّاسُ!','اِجْلِسْ حَيْثُ جَلَسَ زَيْدٌ.','وَاللَّهِ لَتَنْصُرَنَّ الْحَقَّ!','مَرَرْتُ بِامْرَأَةٍ كَرِيمَةٍ.','كَتَبُوا الدَّرْسَ.','لِلَّهِ الْأَمْرُ مِنْ قَبْلُ.','فَتًى','الْجُمْلَةُ الِاسْمِيَّةُ','قِيَامُ','بِكَمْ دِرْهَمٍ اِشْتَرَيْتَ الْكِتَابَ؟','أُولَئِكَ الْمُؤْمِنُونَ.','وَالِدَانِ','نَوْمٌ']:
        print(t,' '.join(spoken(t)),' '.join(map(roman,toks(t))),bad)
