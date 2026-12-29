"""Takes the lessons out of the PowerPoint (Hidayat al-Nahw, 56 lessons) into content/book.json. Used once.
   python3 tools/book.py slides.pptx tools/content/book.json"""
import json,re,sys
from pptx import Presentation
p=Presentation(sys.argv[1]);L=[];cur=None
for s in list(p.slides)[3:]:
    t=[(sh.text_frame.text.strip()) for sh in s.shapes if sh.has_text_frame and sh.text_frame.text.strip()]
    if re.fullmatch(r'Lesson \d+',t[0]): cur={'n':int(t[0][7:]),'en':t[1],'ar':t[2],'k':[],'s':[],'q':[],'x':[]};L.append(cur);continue
    if 'Worked example' in t[0]:
        cur['s'].append({'a':t[2],'e':t[1],'i':[[t[k],t[k+1]] for k in range(3,len(t),2)]});continue
    if 'Remaining questions' in t[0]:
        for x in t[1:]:
            if x.startswith('أَعرِبْ'): cur['x']=[y.strip() for y in x.split(':',1)[1].split('—')]
            else: cur['q']+=[y.strip() for y in re.split(r'\n',x) if y.strip()]
        continue
    c=[];i=1
    body=[x for x in t[1:]]
    while i<len(t):
        if re.fullmatch(r'[1-9]',t[i]) and i+3<len(t)+0: c.append(t[i+1:i+4]);i+=4
        else: print('?',cur['n'],t[i:]);break
    cur['k'].append({'t':t[0],'c':c})
for l in L: l['q']=[q for q in l['q'] if 'Contents' not in q and "Give the i'rab" not in q] # the two i'rab exercises are kept in x
json.dump(L,open(sys.argv[2],'w'),ensure_ascii=False,indent=0)
print(len(L),'lessons,',sum(len(x['s']) for x in L),'examples')
