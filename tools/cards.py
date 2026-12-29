#!/usr/bin/env python3
"""Makes the pictures for numbers, clocks, calendars, prices, places and people from the painted parts in tools/paint.
   python3 tools/cards.py                 makes every one the lessons use that is not in pics/ yet
   python3 tools/cards.py clk:6:20 num:15 makes these again
   Needs:  pip install pillow numpy"""
import math, os, re, sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops
HERE=os.path.dirname(os.path.abspath(__file__));P=os.path.join(HERE,'paint','');OUT=os.path.join(HERE,'..','pics','');S=640
INK=(24,44,52);GOLD=((255,226,138),(238,158,48));CREAM=((255,250,230),(243,222,176));RED=((240,96,78),(188,40,44));TEAL=((74,178,170),(16,98,104));GREEN=((150,214,96),(52,140,62))
rnd=np.random.default_rng(4) # always the same paper grain
def noise(w,h,a=10,b=2.2):
    n=np.asarray(Image.fromarray((rnd.random((h//2+1,w//2+1))*255).astype('uint8')).resize((w,h),Image.BICUBIC).filter(ImageFilter.GaussianBlur(b))).astype('float32');return (n-n.mean())/max(1,n.std())*a
def fill(mask,cols,tex=7): # soft top-to-bottom colour with a little paper grain
    w,h=mask.size;bb=mask.getbbox() or (0,0,w,h);y=np.clip((np.arange(h)-bb[1])/max(1,bb[3]-bb[1]),0,1)[:,None,None];c=np.array(cols[0])*(1-y)+np.array(cols[1])*y
    c=np.repeat(c,w,1)+noise(w,h,tex)[:,:,None];o=Image.fromarray(np.clip(c,0,255).astype('uint8')).convert('RGBA');o.putalpha(mask);return o
def outlined(mask,cols,ink=9,hi=True,tex=5): # a painted shape with a dark ink line round it, like the paintings
    w,h=mask.size;big=mask.filter(ImageFilter.GaussianBlur(ink*.55)).point(lambda v:255 if v>26 else 0).filter(ImageFilter.GaussianBlur(1))
    o=Image.new('RGBA',(w,h));o.paste(Image.new('RGBA',(w,h),INK+(255,)),(0,0),big);o.alpha_composite(fill(mask,cols,tex))
    if hi: # light along the upper left edge
        e=ImageChops.subtract(mask,ImageChops.offset(mask,max(3,ink//2),max(3,ink//2))).filter(ImageFilter.GaussianBlur(1.4)).point(lambda v:int(v*.55));e=ImageChops.multiply(e,mask);l=Image.new('RGBA',(w,h),(255,255,255,0));l.putalpha(e);o.alpha_composite(l)
    return o
_f={}
def font(n,s):
    if (n,s) not in _f:_f[n,s]=ImageFont.truetype(P+n+'.woff2',s)
    return _f[n,s]
def letters(t,s,cols=GOLD,f='bhaijaan',ink=9,rtl=False):
    ft=font(f,s);d=ImageDraw.Draw(Image.new('L',(8,8)));kw=dict(direction='rtl',language='ar') if rtl else {};b=d.textbbox((0,0),t,font=ft,**kw);p=ink*3
    m=Image.new('L',(b[2]-b[0]+2*p,b[3]-b[1]+2*p));ImageDraw.Draw(m).text((p-b[0],p-b[1]),t,font=ft,fill=255,**kw);return outlined(m,cols,ink)
def shape(draw,size,cols,ink=9,hi=True,tex=3): # draw(d) paints white on a mask at 3 times the size
    m=Image.new('L',(size[0]*3,size[1]*3));draw(ImageDraw.Draw(m),3);return outlined(m.resize(size,Image.LANCZOS),cols,ink,hi,tex)
def part(n,h=None,w=None):
    im=Image.open(P+n+'.webp').convert('RGBA');k=(h/im.height) if h else (w/im.width) if w else 1;return im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.LANCZOS)
def put(b,o,cx,cy,anchor='c',shadow=.32,ang=0): # shadow: how dark; anchor c centre, b stands on cy
    if ang:o=o.rotate(ang,Image.BICUBIC,expand=True)
    x=round(cx-o.width/2);y=round(cy-o.height/2) if anchor=='c' else round(cy-o.height)
    if shadow:
        l=Image.new('L',b.size);l.paste(o.getchannel('A'),(x+7,y+10),o.getchannel('A'));l=l.filter(ImageFilter.GaussianBlur(9)).point(lambda v:int(v*shadow));sh=Image.new('RGBA',b.size,(8,48,54,0));sh.putalpha(l);b.alpha_composite(sh)
    t=Image.new('RGBA',b.size);t.paste(o,(x,y),o);b.alpha_composite(t);return b
def ground(b,cx,cy,w,a=.4): # the soft dark patch a thing stands on
    l=Image.new('L',b.size);ImageDraw.Draw(l).ellipse((cx-w/2,cy-w*.11,cx+w/2,cy+w*.11),fill=int(255*a));sh=Image.new('RGBA',b.size,(8,48,54,0));sh.putalpha(l.filter(ImageFilter.GaussianBlur(12)));b.alpha_composite(sh)
def bg(k=0,n='bg'):
    im=Image.open(P+n+'.webp').convert('RGB').resize((S,S),Image.LANCZOS);im=im.transpose(Image.FLIP_LEFT_RIGHT) if k&1 else im;im=im.transpose(Image.FLIP_TOP_BOTTOM) if k&2 else im;return im.convert('RGBA')
def done(b,n,q=86): b.convert('RGB').resize((320,320),Image.LANCZOS).save(OUT+n+'.webp',quality=q,method=6)
AR=lambda n:''.join('٠١٢٣٤٥٦٧٨٩'[int(c)] for c in str(n))
def num(n):
    b=bg(n%4);u=AR(n);k=len(u)
    if n<=12:
        per=n if n<=5 else 5 if n<=10 else 6;R=math.ceil(n/per);a=96 if R==1 else 84
        put(b,letters(u,{1:400,2:360}[k],ink=11),300 if k<2 else 290,225 if R==1 else 200)
        for i in range(n):
            r=i//per;c=min(per,n-r*per);x=S/2+(i%per-(c-1)/2)*(a+6);y=(538 if R==1 else 478+r*98);put(b,part('apple',h=a),x,y,shadow=.28)
    elif n==20:
        put(b,letters(u,360,ink=11),290,200)
        for i in range(20):put(b,part('apple',h=56),S/2+(i%10-4.5)*60,480+(i//10)*72,shadow=.25)
    else:put(b,letters(u,{2:400,3:330,4:270}[k],ink=11),S/2-(20 if k<3 else 0),350)
    w=letters(str(n),{1:120,2:112,3:104,4:96}[len(str(n))],CREAM,'baloo',ink=8);put(b,w,S-26-w.width/2+24,30+w.height/2-20,shadow=.2);done(b,f'num-{n}')
def clk(t):
    h,m=map(int,t.split(':'));b=bg((h+m)%4);cx,cy,k=S/2,262,1.07
    c=Image.open(P+'clock.webp').convert('RGBA');c=c.resize((int(c.width*k),int(c.height*k)),Image.LANCZOS);put(b,c,cx-(266-256)*k,cy-(258-256)*k,shadow=.4)
    def hand(ang,ln,w,cols):
        W=S*2;d=lambda dr,k:dr.polygon([(k*(S/2-w/2),k*(S/2+26)),(k*(S/2-w/2),k*(S/2-ln+w)),(k*S/2,k*(S/2-ln)),(k*(S/2+w/2),k*(S/2-ln+w)),(k*(S/2+w/2),k*(S/2+26))],fill=255)
        o=shape(d,(S,S),cols,6).rotate(-ang,Image.BICUBIC);put(b,o,cx,cy,shadow=.25)
    hand((h%12)*30+m/2,104,20,((60,92,100),(30,54,62)));hand(m*6,150,14,RED)
    put(b,shape(lambda d,k:d.ellipse((k*12,k*12,k*52,k*52),fill=255),(64,64),GOLD,6),cx,cy,shadow=.2)
    put(b,letters(t,108,GOLD,'baloo',ink=9),cx,580,shadow=.3);done(b,'clk-'+t.replace(':',''))
DAY=['الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت','الأحد']
def page(w,h,head=RED,body=CREAM,ink=9): # a calendar page
    o=shape(lambda d,k:d.rounded_rectangle((k*14,k*14,k*(w-14),k*(h-14)),k*min(w,h)*.08,fill=255),(w,h),body,ink)
    hh=int((h-28)*.27);m=Image.new('L',(w,h));ImageDraw.Draw(m).rounded_rectangle((14,14,w-14,h-14),min(w,h)*.08,fill=255);ImageDraw.Draw(m).rectangle((0,14+hh,w,h),fill=0);o.alpha_composite(fill(m,head))
    ImageDraw.Draw(o).line((14,14+hh,w-14,14+hh),fill=INK+(255,),width=max(3,ink//2+1));return o
def rings(b,cx,y,dx,s=1):
    for x in (cx-dx,cx+dx):put(b,shape(lambda d,k:d.rounded_rectangle((k*9*s,k*9*s,k*(9+16)*s,k*(9+70)*s),k*8*s,fill=255),(int(34*s),int(88*s)),((250,250,244),(168,178,180)),6),x,y,shadow=.25)
def cal(n):
    b=bg(n%4);put(b,page(500,500),S/2,336,shadow=.4);rings(b,S/2,96,130)
    put(b,letters(DAY[n-1] if n else '٧',126 if n else 230,((66,150,148),(12,84,92)),'bhaijaan',ink=5,rtl=bool(n)),S/2,350,shadow=0)
    for i in range(7):
        on=(not n) or i==n-1;s=52 if on and n else 40;put(b,shape(lambda d,k:d.ellipse((k*9,k*9,k*(s-9+9),k*(s-9+9)),fill=255),(s+9,s+9),GOLD if on else ((226,222,206),(204,198,178)),5,on),S/2+(i-3)*60,502,shadow=0)
    done(b,f'cal-{n}')
def day(v): # five days in a row, today under the sun
    b=bg(2 if v<0 else 0);put(b,part('sun',h=210),S/2,132,shadow=0)
    for i in sorted(range(-2,3),key=lambda i:i==v or (v==2 and i==-2)):
        on=i==v or (v==2 and i==-2);w,h=(168,186) if on else (112,124);o=page(w,h,RED if on else TEAL,GOLD if on else CREAM,8 if on else 6);put(b,o,S/2+i*116,374,shadow=.35)
        if on:put(b,part('handup',h=150),S/2+i*116+4,540,shadow=.3)
    done(b,f'day-{v}')
def pos(k):
    b=bg({'in':0,'on':1,'under':0,'behind':1,'front':0,'near':1,'far':0,'between':1}[k]);B=lambda h:part('crate',h=h);R=lambda h:part('redball',h=h);fl=560
    if k=='in':
        o=part('openbox',w=430);ground(b,S/2,fl,470);front=o.copy();y=fl-o.height/2;put(b,o,S/2,y,shadow=0)
        r=R(176);put(b,r,S/2+4,y-o.height/2+OPEN[1]*o.height-6,shadow=0)
        a=np.asarray(front).copy();yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]];a[...,3]=np.where(yy/a.shape[0]<np.interp(xx/a.shape[1],OPENX,OPENY),0,a[...,3]);put(b,Image.fromarray(a),S/2,y,shadow=0)
    if k=='on': ground(b,S/2,fl,430);put(b,B(300),S/2,fl,'b',0);put(b,R(170),S/2,fl-300*BTOP-6,'b',.25)
    if k=='under': ground(b,S/2,fl+14,520);t=part('wtable',w=560);put(b,t,S/2,fl+20,'b',.15);ground(b,S/2,fl+16,170);put(b,R(170),S/2,fl+22,'b',0)
    if k=='behind': ground(b,S/2,fl,450);put(b,R(230),S/2+118,fl-150,'b',.2);put(b,B(310),S/2-46,fl,'b',0)
    if k=='front': ground(b,S/2,fl-50,450);put(b,B(310),S/2,fl-60,'b',0);ground(b,S/2-30,fl+26,200,.5);put(b,R(200),S/2-30,fl+34,'b',0)
    if k=='near': ground(b,S/2,fl,560);put(b,B(290),S/2-100,fl,'b',0);put(b,R(160),S/2+162,fl+4,'b',.2)
    if k=='far':
        ground(b,130,fl,240);put(b,B(200),126,fl,'b',0);ground(b,S-86,fl,110);put(b,R(96),S-86,fl+2,'b',0)
        for i in range(6):put(b,shape(lambda d,k:d.ellipse((k*8,k*8,k*24,k*24),fill=255),(32,32),CREAM,5),272+i*40,fl-20,shadow=.2)
    if k=='between': ground(b,S/2,fl,600);put(b,B(158),128,fl,'b',0);put(b,B(158),S-128,fl,'b',0);put(b,R(138),S/2,fl+6,'b',.2)
    done(b,'pos-'+k)
def bubble(w,h,flip=False): # a painted speech bubble
    def d(dr,k):
        dr.rounded_rectangle((k*14,k*14,k*(w-14),k*(h-54)),k*(h-68)*.42,fill=255);x=w*.36;dr.polygon([(k*x,k*(h-70)),(k*(x+58),k*(h-70)),(k*(x-6),k*(h-12))],fill=255)
    o=shape(d,(w,h),((255,255,255),(232,240,240)),9);
    if flip:o=o.transpose(Image.FLIP_LEFT_RIGHT)
    for i in(-1,0,1):
        q=shape(lambda d,k:d.ellipse((k*6,k*6,k*30,k*30),fill=255),(36,36),((70,150,150),(18,92,100)),4);o.alpha_composite(q,(int(w/2+i*w*.2-18),int((h-40)/2-18)))
    return o
def faded(o):
    a=np.asarray(o).astype('float32');g=a[...,:3].mean(-1,keepdims=True);a[...,:3]=a[...,:3]*.25+g*.35+np.array([150,196,196])*.42;return Image.fromarray(np.clip(a,0,255).astype('uint8'))
def glow(b,cx,cy,r,col=(255,226,130)):
    l=Image.new('L',b.size);ImageDraw.Draw(l).ellipse((cx-r,cy-r,cx+r,cy+r),fill=235);l=l.filter(ImageFilter.GaussianBlur(26));o=Image.new('RGBA',b.size,col+(0,));o.putalpha(l);b.alpha_composite(o)
def pro(k):
    b=bg(0);L=[] # (who, height, x, bottom, is it the person meant)
    if k=='I': L=[('pB',330,512,S+6,0),('pA',470,222,S+6,1)];bu=(330,190,330,100,0)
    if k=='we': L=[('pB',290,548,S+6,0),('pC',420,360,S+6,1),('pA',450,168,S+6,1)];bu=(330,190,300,98,0)
    if k=='you': L=[('pA',330,130,S+6,0),('pB',470,430,S+6,1)];bu=(270,170,190,218,0)
    if k=='aap': L=[('pA',300,118,S+6,0),('pO',540,424,S+6,1)];bu=(250,160,150,262,0)
    if k=='he': L=[('pD',410,470,440,1),('pB',270,320,S+6,0),('pA',290,112,S+6,0)];bu=(240,160,140,272,0)
    if k=='they': L=[('pD',330,536,430,1),('pC',330,362,430,1),('pB',260,330,S+6,0),('pA',280,112,S+6,0)];bu=(230,155,130,282,0)
    for w,h,x,y,on in L:
        if on: glow(b,x,y-h*.55,h*.52)
    for w,h,x,y,on in L:
        o=part(w,h=h)
        if y<S: # someone further off: the picture melts away below the shoulders
            a=np.asarray(o).copy();r=np.clip((o.height-np.arange(o.height))/(o.height*.24),0,1)[:,None];a[...,3]=(a[...,3]*r).astype('uint8');o=Image.fromarray(a)
        put(b,o if on else faded(o),x,y,'b',.25 if y>=S else 0)
    w,h,x,y,f=bu;put(b,bubble(w,h),x,y,shadow=.25);done(b,'pro-'+k.lower())
def q(k):
    b=bg({'where':0,'when':1,'why':2,'who':3,'whom':0,'how':1,'howmuch':2}[k]);put(b,letters('؟',560,ink=12),236,300);o,h=dict(where=('pin',300),when=('clocksmall',290),why=('bulb',320),who=('unknown',400),whom=('point',160),how=('tools',280),howmuch=('',0))[k];put(b,part(o,h=h) if o else letters('123',190,RED,'baloo',ink=9),S-(180 if o!='point' else 172),S-(190 if k!='who' else 226),shadow=.35);done(b,'q-'+k)
def tag(t):
    b=bg(1);o=part('ptag',h=540).rotate(-3,Image.BICUBIC,expand=True);put(b,o,S/2,S/2+6,shadow=.4)
    for i,w in enumerate(t.split(' ')):
        c=((150,84,34),(96,48,18));n=len(t.split(' '));put(b,letters(w,170 if n<2 else 150,c,'baloo',ink=3),S/2+(26 if n<2 else 6+i*34),S/2+(56 if n<2 else -8+i*150),shadow=0,ang=14);done(b,'tag-'+t.replace(' ','').lower())
OPEN=(0,.2);OPENX=[0,.16,.5,.82,1];OPENY=[.42,.225,.385,.215,.42];BTOP=.86;SY=(255,342,200);SR=(320,240,112,34)

def god(): # the name of Allah, in gold, in a painted frame
    f=Image.open(P+'frame.webp').convert('RGBA').resize((S,S),Image.LANCZOS);l=letters('اللہ',250,GOLD,'nast',ink=5,rtl=True);k=min(330/l.width,300/l.height);l=l.resize((int(l.width*k),int(l.height*k)),Image.LANCZOS);put(f,l,S/2,S/2+4,shadow=.5);done(f,'allah')

def far(): put(bg(0,'meadow'),Image.new('RGBA',(2,2)),0,0).convert('RGB').resize((320,320),Image.LANCZOS).save(OUT+'meadow.webp',quality=84,method=6)
def hand(): h=Image.open(P+'handup.webp').rotate(180,expand=True);h.thumbnail((180,180),Image.LANCZOS);h.save(OUT+'hand-down.webp',quality=90,method=6)
def danger(): # a warning sign
    b=Image.open(P+'signy.webp').convert('RGBA').resize((S,S),Image.LANCZOS);put(b,letters('!',SY[2],((60,60,60),(24,28,34)),'baloo',ink=2),SY[0],SY[1],shadow=0);done(b,'danger')
def forbidden():
    b=Image.open(P+'signr.webp').convert('RGBA').resize((S,S),Image.LANCZOS);x,y,r,w=SR;o=shape(lambda d,k:d.rounded_rectangle((k*20,k*20,k*(20+2*r),k*(20+w)),k*w*.2,fill=255),(2*r+40,w+40),RED,7);put(b,o,x,y,shadow=0,ang=-45);done(b,'forbidden')
def then(): # first one thing, then the next
    b=bg(1);put(b,shape(lambda d,k:d.polygon([(k*12,k*62),(k*150,k*62),(k*150,k*16),(k*238,k*100),(k*150,k*184),(k*150,k*138),(k*12,k*138)],fill=255),(250,200),GREEN,9),S/2,S/2+30,shadow=.35);put(b,letters('1',330,GOLD,'baloo',ink=11),104,S/2+10);put(b,letters('2',330,GOLD,'baloo',ink=11),S-104,S/2+10);done(b,'then')

MAKE={'num':lambda v:num(int(v)),'clk':clk,'cal':lambda v:cal(int(v)),'day':lambda v:day(int(v)),'pos':pos,'pro':pro,'q':q,'tag':tag}
EXTRA={'hand-down':hand,'meadow':far,'danger':danger,'forbidden':forbidden,'then':then,'allah':god}
def make(code):
    if code in EXTRA:return EXTRA[code]()
    k,v=code.split(':',1);MAKE[k](v)
if __name__=='__main__':
    want=sys.argv[1:]
    if not want:
        sys.path.insert(0,HERE);import parse;want=sorted(parse.nocard)
    for c in want:make(c);print('Made',c)
