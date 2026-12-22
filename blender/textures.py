import numpy as np, random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os;S=os.path.dirname(os.path.abspath(__file__));R=S+'/../';T=S+'/tex/';os.makedirs(T,exist_ok=True)
import glob
fp=[f for f in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if any(k in f for k in('DejaVuSans.ttf','LiberationSans-Regular','Inter'))]
F=lambda s:ImageFont.truetype(fp[0],s)
for n in('lifeherba','lifeherba-mobile','campussetu','arthasocial','skycodehub'):Image.open(R+f'public/screenshots/{n}.webp').convert('RGB').save(T+n+'.png')
Image.open(R+'public/images/portrait-halftone.webp').convert('RGBA').save(T+'half.png')
bg=Image.new('RGBA',Image.open(T+'half.png').size,(255,90,31,255));bg.alpha_composite(Image.open(T+'half.png'));bg.convert('RGB').save(T+'half.png')
rng=np.random.default_rng(4);random.seed(4)
# lit facades at 64x96 px per bay: framed windows, curtains, blinds, lamps, dark glass
def facade(name,cols,rows,p,wall):
    c,h=64,96; im=Image.new('RGB',(cols*c,rows*h),wall); em=Image.new('RGB',(cols*c,rows*h)); a=ImageDraw.Draw(im); e=ImageDraw.Draw(em)
    for r in range(rows):
        busy=rng.random()<.35
        for q in range(cols):
            x,y=q*c+9,r*h+20; w,hh=46,58
            a.rectangle((x-3,y-3,x+w+3,y+hh+3),fill=(22,23,27)); a.rectangle((x,y,x+w,y+hh),fill=(8,11,18)); a.rectangle((x-5,y+hh+3,x+w+5,y+hh+7),fill=tuple(min(255,int(v*1.35)) for v in wall))
            if rng.random()<(p*1.7 if busy else p*.7):
                k=rng.uniform(.16,1)**1.3; col=np.array([[255,186,104],[255,214,160],[206,222,255]][rng.choice(3,p=[.6,.28,.12])])*k; f=lambda m:tuple(int(v*m) for v in col)
                for yy in range(hh): e.line((x,y+yy,x+w,y+yy),fill=f(1-.55*yy/hh))
                t=rng.random()
                if t<.35: b=int(rng.uniform(8,40)); [e.line((x,y+yy,x+w,y+yy),fill=f(.45 if yy%4<3 else .2)) for yy in range(b)]
                elif t<.65: v=int(rng.uniform(6,17)); e.rectangle((x,y,x+v,y+hh),fill=f(.36)); e.rectangle((x+w-v,y,x+w,y+hh),fill=f(.36))
                if rng.random()<.5: z=int(rng.uniform(2,28)); e.rectangle((x+z,y+hh-int(rng.uniform(10,26)),x+z+int(rng.uniform(6,18)),y+hh),fill=f(.14))
            for d in(a,e): d.rectangle((x+w//2-1,y,x+w//2+1,y+hh),fill=(14,15,18)); d.rectangle((x,y+18,x+w,y+20),fill=(14,15,18))
    im.save(T+name+'c.png'); em.save(T+name+'e.png')
facade('fac1',16,24,.34,(92,84,76)); facade('fac2',10,24,.24,(70,74,84)); facade('fac3',24,24,.42,(104,92,80))
# monitoring wall panels, 6 different layouts; labels only, no invented figures
names=['CPU by host','Requests','Latency','Memory','Service health','Network']
cols=[(115,191,250),(126,211,133),(255,152,80),(184,140,240),(126,211,133),(242,204,90)]
def dash(k,W=1280,H=720):
    im=Image.new('RGB',(W,H),(17,20,27));d=ImageDraw.Draw(im,'RGBA')
    d.rectangle((0,0,W,46),fill=(26,30,39));d.text((20,10),names[k],font=F(24),fill=(220,226,236))
    for i in range(3):d.ellipse((W-40-i*28,16,W-26-i*28,30),fill=(70,78,94))
    def chart(x,y,w,h,n,area=True,seed=0):
        d.rectangle((x,y,x+w,y+h),fill=(24,28,37),outline=(44,50,62))
        for g in range(1,6):
            yy=y+h*g/6;d.line((x+12,yy,x+w-12,yy),fill=(48,54,67))
        for g in range(1,9):
            xx=x+w*g/9;d.line((xx,y+12,xx,y+h-20),fill=(36,41,52))
        r=np.random.default_rng(seed)
        for s in range(n):
            v=np.cumsum(r.normal(0,1,140));v=np.convolve(v,np.ones(5)/5,'same');v=(v-v.min())/(np.ptp(v)+1e-6);v=v*.45+.12+.3*s/n
            pts=[(x+12+(w-24)*i/139,y+h-20-(h-44)*a) for i,a in enumerate(v)]
            c=cols[(k+s)%6]
            if area:d.polygon(pts+[(x+w-12,y+h-20),(x+12,y+h-20)],fill=c+(34,))
            d.line(pts,fill=c,width=3,joint='curve')
    if k==4:
        for r in range(9):
            for q in range(18):
                c=(52,140,92) if random.random()<.95 else (226,122,52);d.rounded_rectangle((24+q*69,66+r*70,24+q*69+60,66+r*70+60),6,fill=c);d.rectangle((32+q*69,78+r*70,32+q*69+30,82+r*70),fill=(255,255,255,120))
    elif k in(1,3):
        chart(20,64,820,400,3,True,k);
        d.rectangle((860,64,1260,464),fill=(24,28,37),outline=(44,50,62))
        for i in range(14):
            v=random.uniform(60,340);d.rectangle((880+i*26,450-v,898+i*26,450),fill=cols[k])
        for i in range(3):chart(20+i*418,482,404,220,1,True,k*9+i)
    else:
        for i in range(2):
            for j in range(2):chart(20+i*625,64+j*325,610,310,4 if i==j else 2,(i+j)%2==0,k*7+i*2+j)
    im.save(T+f'dash{k}.png')
for k in range(6):dash(k)
# code editor
im=Image.new('RGB',(1280,720),(20,22,30));d=ImageDraw.Draw(im);pal=[(198,120,221),(97,175,239),(152,195,121),(229,192,123),(171,178,191),(224,108,117)]
d.rectangle((0,0,230,720),fill=(26,28,38))
for i in range(22):d.rectangle((24+(i%3)*14,40+i*30,24+(i%3)*14+random.randint(60,140),50+i*30),fill=(92,99,116))
ind=0
for i in range(30):
    y=26+i*23;d.rectangle((250,y,264,y+8),fill=(60,66,80));x=290+ind*26
    if random.random()>.1:
        for _ in range(random.randint(1,6)):
            w=random.randint(18,120);d.rounded_rectangle((x,y,x+w,y+9),3,fill=random.choice(pal));x+=w+10
    ind=max(0,min(5,ind+random.choice([-1,0,0,1])))
im.save(T+'code.png')
# video call: camera-off tiles with a plain person glyph
def call(n,a,b,mic):
    W,H=1080,1350;im=Image.new('RGB',(W,H));px=np.linspace(0,1,H)[:,None,None]*np.ones((1,W,1));im=Image.fromarray((np.array(a)*(1-px)+np.array(b)*px).astype(np.uint8))
    d=ImageDraw.Draw(im,'RGBA');d.ellipse((290,330,790,830),fill=(255,255,255,30));d.ellipse((450,425,630,605),fill=(255,255,255,235));d.pieslice((370,630,710,970),180,360,fill=(255,255,255,235))
    d.rounded_rectangle((250,1130,830,1250),60,fill=(10,14,22,190))
    for i,c in enumerate([(70,78,94),(70,78,94),(70,78,94),(224,62,52)]):d.ellipse((290+i*136,1145,380+i*136,1235),fill=c)
    for i in range(9):
        h=12+int(34*abs(math.sin(i*1.3+mic)));d.rounded_rectangle((455+i*20,1050-h,465+i*20,1050+h),5,fill=(126,235,170))
    d.rounded_rectangle((740,70,1010,400),24,fill=(12,18,30,210));d.ellipse((835,150,915,230),fill=(255,255,255,190));d.pieslice((800,245,950,395),180,360,fill=(255,255,255,190))
    im.save(T+n)
call('call1.png',(196,120,62),(74,38,30),0);call('call2.png',(40,120,112),(14,40,54),2)
im=Image.new('RGB',(600,360),(243,239,230));d=ImageDraw.Draw(im)
for i in range(46):
    x=40+i*9;d.rectangle((x,190,x+random.choice([2,3,6]),320),fill=(20,20,20))
for i in range(4):d.rectangle((40,40+i*32,40+random.randint(160,380),52+i*32),fill=(40,40,40))
d.rectangle((470,40,560,130),outline=(20,20,20),width=6);im.save(T+'label.png')
print('ok',fp[0])
