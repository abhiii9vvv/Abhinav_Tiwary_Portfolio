from lib import *
from lib import _mesh,_cache
FH=4; B=lambda i:i*FH+.15; TOP=20; FONT=S+'../app/fonts/redound-regular.ttf'
U=random.uniform
# palette of real materials
oak=wood('oak',0x6b4423,0xc08a52,0,island=True,rough=.34); walnut=wood('walnut',0x2c1810,0x6e452a,0); walnutV=wood('walnutV',0x2c1810,0x74492c,2,island=True); ply=wood('ply',0xa27a4c,0xd9b27f,0,rough=.55)
slab=concrete('slab',0x6d6c69,0xa09e99); dkconc=concrete('dkconc',0x2b2d31,0x45484d); pol=concrete('polished',0x4b4d50,0x77797c,.24,polish=.35); pave=concrete('pave',0x3c3d40,0x6b6b69,.5)
plaster=paint('plaster',0xd9d2c6,.86,.35,wear=.03); plasterN=paint('plasterN',0x1b2942,.85,.35); felt=fabric('felt',0x2d3f63,120); feltO=fabric('feltO',0xb84a20,120)
black=paint('black',0x121316,.42,.1); blackg=paint('blackg',0x0a0b0d,.16,0,coat=.5); steel=metal('steel',0x9a9da2,.34,0); steelV=metal('steelV',0x9a9da2,.34,2); iron=paint('iron',0x24262a,.45,.15,.6); brass=metal('brass',0xb88a3e,.24,0); brassP=metal('brassP',0xc79a4a,.2); chrome=metal('chrome',0xc8cbd0,.08); alu=metal('alu',0xb4b7bb,.38)
white=paint('whitep',0xdedcd6,.42,.05,coat=.15); orange=paint('orange',0xe0481a,.36,.06,coat=.3); red=paint('red',0xa81812,.22,.03,.35,coat=.8); navyp=paint('navyp',0x1a2f63,.4,.06,coat=.2); rubber=paint('rubber',0x0d0d0e,.85,.2); keyc=paint('keyc',0x2b2e35,.55,.03); keyo=paint('keyo',0xe0481a,.5,.03); paper=paint('paper',0xebe6da,.9,.1); card=paint('card',0xa87d4f,.88,.3,wear=.1); tape=paint('tape',0xb98d50,.3,0,coat=.3)
ceram=paint('ceram',0xe6e2d9,.18,0,coat=.8); ceramO=paint('ceramO',0xd9481c,.2,0,coat=.8); leather=paint('leather',0x3a2116,.45,.5); meshf=fabric('meshf',0x17191d,300); rugA=fabric('rugA',0x7b2f1c,60); rugB=fabric('rugB',0xc9b79a,60); rugC=fabric('rugC',0x1c2c4d,60)
glas=glass('glas',thin=True); cglass=glass('cglass',0xeef6ff,.0)
warm=emit('warm',0xffc68a,16); warmS=emit('warmS',0xffb46a,45); cool=emit('cool',0xd6e6ff,11); green=emit('green',0x39ff8a,9); amber=emit('amber',0xffa526,9); redL=emit('redL',0xff3a20,10); blueL=emit('blueL',0x58a8ff,9); neon=emit('neon',0xff4a14,13); neonW=emit('neonW',0xffd9b0,8)
PW=.13
def planks(y,x0,x1,z0,z1):
    """herringbone parquet, every block its own mesh island"""
    bm=bmesh.new(); L,Wd=.62,.124; s=math.sqrt(.5)
    n=60
    for i in range(-n,n):
        for j in range(-n,n):
            for k in(0,1):
                # classic herringbone lattice
                ux,uy=(i*Wd+j*L*1. , i*Wd-j*L*1.)
                cx,cy=(ux+(L/2 if k==0 else L+Wd/2), uy+(Wd/2 if k==0 else Wd-L/2))
                X=(cx-cy)*s; Y=(cx+cy)*s
                if not(x0-.4<X<x1+.4 and z0-.4<Y<z1+.4): continue
                a=math.pi/4+(0 if k==0 else math.pi/2)
                g=bmesh.ops.create_cube(bm,size=1,matrix=Matrix.Translation((X,-Y*-1*-1,U(-.0006,.0006)))@Matrix.Rotation(-a,4,'Z')@Matrix.Diagonal((L-.002,Wd-.002,.02,1)))
    me=D.meshes.new('parquet')
    for co,no in[((x0,0,0),(-1,0,0)),((x1,0,0),(1,0,0)),((0,-z1,0),(0,-1,0)),((0,-z0,0),(0,1,0))]:
        bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=co,plane_no=no,clear_outer=True)
    bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.is_manifold and abs(e.verts[0].co.z-e.verts[1].co.z)<.001 and e.verts[0].co.z>0],offset=.0025,segments=1,affect='EDGES')
    bm.to_mesh(me); me.materials.append(oak); put(me,(0,y,0))
def tiles(x0,x1,z0,z1,s,h,mat,gap=.004):
    nx,nz=round((x1-x0)/s),round((z1-z0)/s)
    for i in range(nx):
        for j in range(nz): box((s-gap,.02,s-gap),(x0+(i+.5)*s,h+U(-.0008,.0008),z0+(j+.5)*s),mat[(i*7+j*3)%len(mat)] if isinstance(mat,list) else mat,.002,seg=1)
def book(x,h,z,k=1,lay=False):
    pass
def books(x,h,z,w,d=.17,ry=0):
    cs=[0x7b2d1e,0x1d3557,0xd8cdb8,0x2f5d50,0xc77d2b,0x20232b,0x8a8f98,0x5b2a4a]
    x0=x
    while x<x0+w:
        t=U(.018,.045);hh=U(.19,.29); m=paintc(random.choice(cs)); lean=0
        box((t,hh,d*U(.8,1)),(x+t/2,h+hh/2,z),m,.003); box((t*.8,hh-.012,d*.7),(x+t/2,h+hh/2,z-.01),paper,.001,seg=1); 
        if random.random()<.6: box((t*1.01,.012,.004),(x+t/2,h+hh*.78,z+d*.45),brassP,.001,seg=1)
        x+=t+.002
_pc={}
def paintc(c):
    if c not in _pc: _pc[c]=paint('pc%x'%c,c,.6,.15)
    return _pc[c]
def keyboard(x,h,z,ry=0,acc=False):
    with at(x,h,z,ry):
        box((.44,.018,.14),(0,.012,0),black,.006,rot=(.06,0,0))
        for r in range(5):
            X=-.205; 
            ws={0:[1]*15,1:[1.5]+[1]*12+[1.5],2:[1.75]+[1]*11+[2.25],3:[2.25]+[1]*10+[2.75],4:[1.25]*3+[6.25]+[1.25]*4}[r]
            for q,wk in enumerate(ws):
                w=wk*.0273; box((w-.003,.011,.0235),(X+w/2,.027-.0016*(r-2),-.052+r*.0262),keyo if(acc and(q==0 and r==0 or (r==2 and q==len(ws)-1))) else keyc,.003,rot=(.06,0,0)); X+=w
def mouse(x,h,z,m=None): ball(.05,(x,h+.008,z),m or blackg,(.62,1.05,.42))
def mug(x,h,z,m=None,ry=0):
    with at(x,h,z,ry):
        lathe(((0,.003),(.036,.0),(.04,.006),(.041,.092),(.039,.095),(.036,.092),(.035,.012),(0,.01)),(0,0,0),m or ceram); torus(.027,.0055,(.045,.05,0),m or ceram,(math.pi/2,0,0)); cyl(.035,.035,.002,(0,.08,0),paintc(0x24130a),n=24,bev=0)
def monitor(x,h,z,w,hh,mat,ry=0,stand=True):
    with at(x,h,z,ry):
        c=.17+hh/2 if stand else 0
        box((w+.022,hh+.022,.022),(0,c,-.012),blackg,.005); box((w*.6,hh*.55,.035),(0,c,-.035),black,.012); plane(w,hh,(0,c,.0),mat)
        if stand: box((.05,.3,.03),(0,.2,-.06),alu,.006); box((.26,.012,.19),(0,.006,-.05),alu,.005)
def cupcable(pts,r=.004,m=None): cable(pts,r,m or rubber)
def chair(x,z,ry=0,m=None):
    m=m or meshf
    with at(x,0,z,ry):
        for k in range(5):
            a=k/5*6.283+.3; c,s_=math.cos(a),math.sin(a)
            cable([(0,.12,0),(c*.16,.105,s_*.16),(c*.3,.075,s_*.3)],.018,alu)
            for dz in(-.013,.013): cyl(.028,.028,.02,(c*.3-s_*dz,.03,s_*.3+c*dz),rubber,(math.pi/2,-a,0),24)
        cyl(.028,.028,.2,(0,.2,0),black,n=24); cyl(.018,.018,.2,(0,.33,0),chrome,n=24); box((.2,.045,.22),(0,.42,0),black,.015)
        box((.5,.075,.48),(0,.48,.01),m,.034,seg=5); 
        # curved mesh back in a frame
        prof=[(-.0,.6),(-.035,.72),(-.045,.86),(-.02,1.0),(.02,1.1)]
        for sx in(-.22,.22): cable([(sx,h_,-.24+d*1.0) for d,h_ in prof],.013,black)
        for i in range(17):
            t=i/16; h_=.61+t*.48; d=-.24-.045*math.sin(t*3.0)+.03*t
            cable([(-.22,h_,d),(-.1,h_,d-.035),(.1,h_,d-.035),(.22,h_,d)],.0085,m)
        cable([(0,.42,-.1),(0,.5,-.26),(0,.75,-.31)],.02,black); cable([(-.21,1.1,-.215),(0,1.115,-.25),(.21,1.1,-.215)],.013,black)
        for sx in(-1,1):
            cable([(sx*.1,.42,0),(sx*.27,.44,-.02),(sx*.3,.55,-.02),(sx*.3,.66,-.02)],.014,black); box((.075,.026,.25),(sx*.3,.68,.02),rubber,.012,seg=4)
def shell():
    for i in range(6):
        y=i*FH
        box((10.5,.3,6.5),(0,y,0),slab,.02)
        box((10.5,.34,.05),(0,y,3.27),iron,.006); box((.05,.34,6.5),(5.27,y,0),iron,.006)
        cable([(-5.24,y+.02,3.305),(5.3,y+.02,3.305)],.012,brass,False); cable([(5.305,y+.02,3.3),(5.305,y+.02,-3.2)],.012,brass,False)
        for q in range(27): cyl(.012,.012,.02,(-5.1+q*.4,y+.1,3.3),steel,(math.pi/2,0,0),12)
    for i in range(5):
        y=i*FH
        # H columns at the open corner, and along the front edge a thin balustrade of glass
        for x,z in((5.02,3.02),(5.02,-3.02),(-5.02,3.02)):
            for dz in(-.1,.1): box((.22,FH-.3,.022),(x,y+FH/2,z+dz),iron,.003)
            box((.02,FH-.3,.2),(x,y+FH/2,z),iron,.003)
            for h_ in(.18,FH-.18):
                box((.34,.025,.34),(x,y+h_,z),iron,.003)
                for a in(-.13,.13):
                    for b_ in(-.13,.13): cyl(.016,.016,.02,(x+a,y+h_+(.02 if h_<1 else -.02),z+b_),steel,n=6,bev=0)
        # ceiling services
        cy=y+FH-.15
        for z in(-1.7,.3,2.2): 
            for dz in(-.07,.07): box((10,.016,.1),(0,cy-.2 if dz>0 else cy-.02,z),iron,.002)
            box((10,.2,.012),(0,cy-.11,z),iron,.002)
        lathe_h=None
        cyl(.15,.15,9.6,(0,cy-.3,-1.1),alu,(0,0,math.pi/2),48)
        for q in range(17): cyl(.156,.156,.03,(-4.7+q*.6,cy-.3,-1.1),alu,(0,0,math.pi/2),48)
        for q in range(6): cable([(-4.4+q*1.75,cy,-1.1),(-4.4+q*1.75,cy-.15,-1.1)],.006,steel,False)
        cable([(-5,cy-.12,1.35),(5,cy-.12,1.35)],.018,red,False)
        for q in range(4):
            x=-3.6+q*2.4; cable([(x,cy-.12,1.35),(x,cy-.2,1.35)],.011,red,False); cyl(.022,.006,.02,(x,cy-.21,1.35),brass,n=16)
        for dz in(0,.05,.1): cable([(-5,cy-.08,-2.2+dz),(5,cy-.08,-2.2+dz)],.012,steel,False)
def windows(i,glazed=True):
    y=i*FH
    # left wall as steel-framed glazing
    for q in range(5): box((.07,FH-.3,.05),(-5.1,y+FH/2,-3+q*1.5),iron,.004)
    for h_ in(.2,1.05,2.9,FH-.2): box((.06,.05,6.1),(-5.1,y+h_,0),iron,.004)
    box((.012,FH-.3,6),(-5.1,y+FH/2,0),glas,.0)
def lights(i,z=.9,col=0xffd2a0,k=60,mat=None):
    y=B(i); area((0,y+3.1,3.0),(9,.5),46,0xffe9d2,(.75,0,0)); area((-3.6,y+3.2,.2),(1.6,3.5),16,0xdfe6ff)
    for x in(-2.6,.1,2.8):
        box((2.1,.05,.07),(x,y+3.05,z),black,.008); box((2.06,.012,.05),(x,y+3.022,z),mat or warm,.002); area((x,y+3.0,z),(2.0,.06),k,col)
        for dx in(-.8,.8): cable([(x+dx,y+3.07,z),(x+dx,y+3.7,z)],.003,steel,False)
# ===== FLOOR 5 studio
def studio():
    y=B(4); planks(y+.012,-4.98,5.1,-3,3.1); windows(4)
    box((10.2,3.7,.2),(0,y+1.85,-3.1),plaster,.0); box((10.0,.1,.02),(0,y+.07,-2.99),white,.004)
    for q in range(44): box((.045,3.45,.035),(2.62+q*.056,y+1.75,-2.98),walnutV,.004)
    with at(0,y,0):
        # rug: striped weave with fringe
        with at(-1.2,.022,.85):
            box((3.5,.016,2.3),(0,.008,0),rugA,.007); box((3.0,.004,1.8),(0,.0175,0),rugB,.001,seg=1); box((2.84,.005,1.64),(0,.0185,0),rugC,.001,seg=1)
            for a in range(-3,4):
                for b_ in range(-1,2):
                    if (a+b_)%2==0: box((.26,.003,.26),(a*.38,.022,b_*.5),rugA if a%2 else rugB,.001,rot=(0,math.pi/4,0),seg=1)
            for q in range(150):
                for sx in(-1,1): cable([(sx*1.75,.008,-1.13+q*.0152),(sx*1.8,.004,-1.13+q*.0152+U(-.008,.008))],.0025,rugB,False)
        # desk by the window
        with at(-4.0,0,-.1,math.pi/2):
            box((2.7,.045,.95),(0,.75,0),walnut,.008,seg=3)
            for sx in(-1.2,1.2):
                for a,b_ in(((sx,.73,.38),(sx,.02,.38)),((sx,.73,-.38),(sx,.02,-.38)),((sx,.02,-.38),(sx,.02,.38)),((sx,.72,-.38),(sx,.72,.38))): cable([a,b_],.02,iron,False)
            box((.44,.5,.55),(.9,.46,-.05),white,.008)
            for q in range(3): box((.42,.148,.012),(.9,.62-q*.158,.232),white,.003); box((.1,.01,.014),(.9,.68-q*.158,.245),brass,.003)
            monitor(0,.773,-.2,1.12,.63,screen('scr1','lifeherba.png',1.5)); monitor(-.93,.773,-.12,.62,.36,screen('scrc','code.png',1.3),.42)
            box((.96,.004,.42),(-.02,.7755,.2),leather,.002); keyboard(-.08,.778,.2,0,True); mouse(.3,.778,.2)
            mug(.62,.773,.16,ceramO,.6); 
            with at(-.95,.773,.24,.35): box((.21,.018,.29),(0,.009,0),paintc(0x1d3557),.003); box((.2,.012,.28),(.002,.012,.0),paper,.001); box((.008,.002,.3),(.07,.02,.0),keyo,.0005,seg=1); cyl(.004,.004,.14,(.02,.025,.02),brassP,(0,.5,math.pi/2),16)
            # phone on a stand
            with at(.52,.773,-.12,-.25): box((.08,.01,.08),(0,.005,0),alu,.004); box((.05,.1,.006),(0,.05,-.02),alu,.002,rot=(-.3,0,0)); box((.078,.162,.009),(0,.1,.004),blackg,.004,rot=(-.3,0,0),seg=4); plane(.071,.154,(0,.1015,.0093),screen('scrp','lifeherba-mobile.png',1.6),(-.3,0,0))
            # headphones on a hook
            torus(.085,.009,(1.15,.87,.1),black,(0,.4,0)); 
            for q in(-1,1): cyl(.036,.036,.03,(1.15+q*.08,.82,.1-q*.03),leather,(0,0,math.pi/2),28)
            cupcable([(0,.95,-.28),(.1,.75,-.45),(.4,.4,-.46),(.8,.02,-.5)]); cupcable([(-.9,.95,-.2),(-.7,.7,-.46),(-.2,.3,-.48),(.7,.02,-.52)])
            glb('AnisotropyBarnLamp',(1.18,.773,-.28),0,.42)
        chair(-3.0,-.15,-math.pi/2+.25)
        # wall screen on a walnut unit
        box((2.9,1.67,.04),(-.75,1.95,-2.96),blackg,.008); plane(2.84,1.6,(-.75,1.95,-2.935),screen('tv','lifeherba.png',1.25))
        box((3.5,.42,.42),(-.75,.42,-2.74),walnut,.008); 
        for q in range(4): box((.86,.4,.015),(-2.05+q*.868,.42,-2.525),walnutV,.004); cyl(.009,.009,.02,(-2.05+q*.868+(.36 if q%2==0 else -.36),.5,-2.51),brass,(math.pi/2,0,0),16)
        for q in(-2.3,.8): box((.03,.2,.34),(q,.1,-2.74),iron,.004)
        glb('BoomBox',(.6,.63,-2.72),.2,.42,0); glb('GlassVaseFlowers',(-2.15,.63,-2.72),0,.5); books(-1.75,.63,-2.76,.5); 
        # shelves above the desk side with books, and the framed print
        for h_ in(1.55,2.12):
            box((1.5,.035,.27),(-3.65,h_,-2.86),walnut,.004); books(-4.3,h_+.018,-2.86,.62)
            for q in(-4.25,-3.05): box((.02,.16,.02),(q,h_-.09,-2.96),brass,.003); box((.02,.02,.24),(q,h_-.025,-2.86),brass,.003)
        glb('AntiqueCamera',(-3.25,1.57,-2.86),.3,.32); books(-3.55,2.14,-2.86,.36)
        with at(1.65,1.95,-2.97):
            for sx in(-1,1): box((.03,1.28,.035),(sx*.49,0,0),walnut,.004); box((1.01,.03,.035),(0,sx*.63,0),walnut,.004)
            box((.96,1.24,.01),(0,0,-.005),paper,.001); plane(.8,1.06,(0,0,.003),picture('half','half.png'))
        # sofa corner
        glb('SheenWoodLeatherSofa',(3.2,.02,.05),-.5,.82); 
        with at(2.0,.02,1.75):
            cyl(.48,.48,.035,(0,.38,0),walnut,n=72,bev=.01)
            for q in range(3): a=q*2.094; cable([(math.cos(a)*.14,.36,math.sin(a)*.14),(math.cos(a)*.36,.0,math.sin(a)*.36)],.014,brass,False)
            glb('DiffuseTransmissionTeacup',(.15,.4,.1),.6,.075); box((.22,.02,.29),(-.2,.408,-.05),paintc(0x20232b),.003,rot=(0,.4,0)); box((.2,.016,.26),(-.19,.426,-.04),paintc(0xd8cdb8),.003,rot=(0,.15,0))
        glb('DiffuseTransmissionPlant',(4.45,.02,-1.9),.5,1.75); glb('DiffuseTransmissionPlant',(-4.45,.02,-2.3),2.2,1.25)
        # arc floor lamp
        cyl(.17,.18,.05,(4.6,.05,-.7),slab,n=48); cable([(4.6,.06,-.7),(4.62,1.5,-.65),(4.2,2.15,-.35),(3.55,2.05,0)],.012,brass); lathe(((.02,.13),(.05,.125),(.16,.02),(.17,.0),(.165,.0),(.045,.118)),(3.55,1.9,0),blackg); ball(.05,(3.55,1.93,0),warmS); point((3.55,1.87,0),28,0xffbe80,.06)
    lights(4,.9,0xffdcb4,46)
    for x in(-2,-.75,.5): spot((x,y+3.3,-1.6),(x,y+1.2,-2.95),26,0xffc98c,48)
    spot((1.65,y+3.3,-1.7),(1.65,y+1.9,-2.95),34,0xffd6a8,30)
# ===== FLOOR 4 api: 288 numbered brass post boxes
def api():
    y=B(3); tiles(-4.98,5.1,-3,3.1,.6,y+.01,[pol]); windows(3); box((10.2,3.7,.2),(0,y+1.85,-3.1),dkconc,0)
    with at(0,y,0):
        W,H=.335,.2; X0=-4.35; 
        box((24*W+.16,12*H+.16,.3),(X0+11.5*W,1.93,-2.9),walnut,.01); area((X0+11.5*W,3.42,-2.3),(8,.12),40,0xffe2bc,(.35,0,0)); box((24*W+.02,12*H+.02,.04),(X0+11.5*W,1.93,-2.755),black,.002)
        for k in range(288):
            q,r=k%24,k//24; x=X0+q*W; h_=.83+(11-r)*H
            if k==158:
                box((W-.03,H-.03,.01),(x,h_,-2.735),warmS,.0); point((x,h_,-2.62),7,0xff7a30,.05)
                with at(x-W/2+.012,h_,-2.72,-1.9): box((W-.014,H-.014,.018),(W/2-.007,0,0),brass,.004)
                continue
            box((W-.012,H-.012,.022),(x,h_,-2.728),brass,.004); box((W-.06,H-.1,.006),(x,h_+.018,-2.716),blackg,.002); 
            cyl(.011,.011,.012,(x+.1,h_-.063,-2.714),chrome,(math.pi/2,0,0),16,bev=.002); text(str(k+1),.04,(x-.08,h_-.064,-2.7165),black,ext=.0006)
        # roller conveyor and scan gate
        for z in(.22,1.18): box((7.9,.16,.045),(-.25,.72,z),orange,.006); box((7.9,.03,.075),(-.25,.8,z),steel,.004)
        for q in range(76): cyl(.032,.032,.93,(-4.12+q*.103,.755,.7),chrome if q%9==0 else steelV,(math.pi/2,0,0),24)
        for q in range(5):
            x=-3.9+q*1.85
            for z in(.26,1.14): box((.05,.64,.05),(x,.33,z),iron,.004); cyl(.045,.05,.02,(x,.02,z),rubber,n=20)
            box((.04,.04,.86),(x,.25,.7),iron,.004)
        with at(.0,0,.7):
            for z in(-.62,.62): box((.42,1.75,.09),(0,.9,z),white,.02,seg=4); box((.3,1.2,.012),(0,1.0,z+.05),blackg,.004)
            box((.42,.16,1.33),(0,1.76,0),white,.03,seg=4); box((.02,.018,1.05),(.2,1.675,0),green,.003); box((.02,.018,1.05),(-.2,1.675,0),green,.003); plane(.26,.146,(0,1.35,.679),screen('gate','dash4.png',2.2)); text('WEBHOOK',.05,(0,1.76,.667),black,ext=.001,font=FONT); point((0,1.55,0),5,0x39ff8a,.1)
            for q in range(3): cyl(.02,.02,.012,(-.1+q*.1,1.17,.68),[green,amber,redL][q],(math.pi/2,0,0),20)
        def parcel(x,w,h_,d,ry):
            with at(x,.79,.7,ry): box((w,h_,d),(0,h_/2,0),card,.006); box((.05,.002,d+.002),(0,h_+.0005,0),tape,.0005,seg=1); box((.05,h_*.4,.002),(0,h_*.8,d/2+.0008),tape,.0005,seg=1); plane(w*.42,w*.25,(-w*.2,h_*.45,d/2+.0015),picture('lab','label.png',.5))
        for a in((-3.2,.42,.26,.4,.1),(-2.35,.3,.18,.34,-.2),(-1.3,.5,.34,.42,.05),(1.35,.36,.22,.36,.18),(2.25,.46,.3,.4,-.08),(3.1,.28,.16,.3,.3)): parcel(*a)
        # card machine on a counter
        with at(4.15,0,1.95,-.35):
            box((.9,.95,.55),(0,.475,0),walnutV,.008); box((.96,.04,.6),(0,.97,0),dkconc,.006); 
            with at(-.1,.99,.05,.25):
                box((.1,.03,.2),(0,.045,0),black,.012,rot=(.35,0,0),seg=4); plane(.078,.06,(0,.085,-.035),screen('pos','lifeherba-mobile.png',1.6),(-math.pi/2+.35,0,0))
                for r in range(4):
                    for q in range(3): box((.018,.008,.013),(-.024+q*.024,.062-r*.0066,.012+r*.018),[ceram,ceram,ceram,[redL,amber,green][q]][r],.003,rot=(.35,0,0))
                box((.056,.0015,.088),(0,.022,.11),paintc(0x1d3557),.0005,rot=(.35,0,0))
            box((.06,.002,.3),(.25,.992,.02),paper,.0005,rot=(0,.3,0)); 
        glb('DiffuseTransmissionPlant',(-4.5,.02,2.3),1,1.35)
        # crates of post under the wall
        for q,x in enumerate((-3.6,-2.6,2.9)):
            with at(x,.02,-2.1,.06*q): 
                for h_ in(.06,.16,.26): 
                    for z in(-.2,.2): box((.62,.07,.016),(0,h_,z),ply,.003)
                    for sx in(-.31,.31): box((.016,.07,.4),(sx,h_,0),ply,.003)
                for e in range(14): box((.24,.15,.003),(-.24+e*.036,.26+U(-.02,.03),U(-.05,.05)),paper,.001,rot=(0,math.pi/2+U(-.1,.1),U(-.1,.1)),seg=1)
    lights(3,1.7,0xffe8d0,50)
    for q in range(7): spot((-4.0+q*1.2,y+3.35,-1.5),(-4.0+q*1.2,y+1.6,-2.9),44,0xffe6c4,56)
# ===== FLOOR 3 calls
def calls():
    y=B(2); tiles(-4.98,5.1,-3,3.1,.5,y+.008,[fabric('ct1',0x2b303b,90),fabric('ct2',0x323844,90)],.001); windows(2); box((10.2,3.7,.2),(0,y+1.85,-3.1),plasterN,0)
    with at(0,y,0):
        for q in range(62): box((.05,2.9,.05),(-2.05+q*.066,1.75,-2.96),walnutV,.004)
        for q in range(4):
            for r in range(3):
                for sx in(-4.45+q*.6,2.42+q*.6): box((.57,.94,.05),(sx,.65+r*.98,-2.97),feltO if(q*3+r*5)%7==0 else felt,.016,seg=3)
        for n_,x,ry,im in((0,-2.6,.42,'call1.png'),(1,2.6,-.42,'call2.png')):
            with at(x,0,-1.35,ry):
                box((1.24,1.55,.05),(0,1.62,0),blackg,.012,seg=3); plane(1.18,1.475,(0,1.63,.026),screen('c%d'%n_,im,1.15)); box((.18,.05,.05),(0,2.44,.01),black,.015); cyl(.014,.014,.006,(0,2.44,.037),glas,(math.pi/2,0,0),20); cyl(.004,.004,.004,(.05,2.44,.037),green,(math.pi/2,0,0),12)
                for sx in(-.18,.18): cable([(sx,.12,-.05),(sx,2.0,-.05)],.022,alu,False)
                box((.9,.04,.08),(0,.12,0),iron,.01); 
                for sx in(-.42,.42): box((.06,.04,.72),(sx,.1,0),iron,.01); [cyl(.035,.035,.025,(sx,.04,z),rubber,(0,0,math.pi/2),24) for z in(-.32,.32)]
                box((.7,.02,.24),(0,.72,.06),black,.006); box((.5,.07,.1),(0,.78,.06),blackg,.02,seg=4)
                cupcable([(.1,1.0,-.06),(.2,.5,-.1),(.3,.1,-.2),(.9,.012,-.5),(1.3,.012,-.9)],.006)
        # table with laptops and mics
        with at(0,0,.55):
            box((3.7,.05,1.15),(0,.74,0),walnut,.012,seg=3); box((.5,.012,.12),(0,.768,0),alu,.004)
            for sx in(-1.35,1.35): box((.09,.68,.7),(sx,.37,0),iron,.01); box((.2,.03,.86),(sx,.03,0),iron,.01)
            for sx in(-1.05,1.05):
                with at(sx,.766,-.1,.15*sx):
                    box((.33,.014,.23),(0,.008,0),alu,.005,seg=3); box((.33,.22,.007),(0,.12,-.135),alu,.003,rot=(-.28,0,0)); plane(.31,.195,(0,.122,-.1305),screen('lap%d'%(sx>0),['code.png','lifeherba.png'][sx>0],1.3),(-.28,0,0))
                    for r in range(5): [box((.017,.003,.015),(-.13+q*.02,.0165,-.075+r*.0185),black,.001,seg=1) for q in range(14)]
                    box((.1,.001,.06),(0,.0156,.07),steel,.0005,seg=1)
            for sx in(-.35,.4): cyl(.05,.055,.02,(sx,.775,.18),black,n=32); cable([(sx,.78,.18),(sx,.95,.16),(sx+.03,1.08,.08)],.004,black); cyl(.012,.01,.05,(sx+.03,1.1,.07),rubber,(-.7,0,0),20); torus(.0125,.0015,(sx+.03,1.08,.083),redL,(-.7,0,0))
            mug(.8,.766,.3,None,1); mug(-1.5,.766,.25,ceramO,2)
            for q in range(2): cyl(.028,.03,.09,(-.1+q*.12,.81,-.28),glas,n=28); 
            lathe(((.0,.0),(.05,.0),(.055,.02),(.055,.16),(.025,.2),(.028,.23),(.025,.23),(.022,.2),(.05,.158),(.05,.02),(0,.012)),(-.3,.766,-.3),glas)
        for sx in(-1.05,1.05): chair(sx,1.6,math.pi+.2*sx)
        # Redis: red anodised server under a glass case on a plinth
        with at(0,0,-1.75):
            box((.95,.85,.7),(0,.425,0),dkconc,.01)
            for q in range(3):
                h_=.93+q*.145; box((.78,.12,.52),(0,h_,0),red,.012,seg=3); box((.7,.07,.012),(0,h_,.262),black,.004)
                for u in range(10): box((.052,.052,.01),(-.3+u*.066,h_,.27),steel,.003); box((.016,.004,.004),(-.3+u*.066,h_-.018,.276),[amber,green][(u*q+u)%3>0],.001,seg=1)
            box((.94,.62,.68),(0,1.16,0),glas,.0); 
            for a in(-.47,.47): [box((.012,.62,.012),(a,1.16,b_),brass,.002) for b_ in(-.34,.34)]
            text('REDIS',.09,(0,.6,.353),brassP,font=FONT,ext=.003)
        glb('SheenChair',(4.1,.01,1.5),-.9,.85); glb('SpecularSilkPouf',(-4.0,.01,1.75),0,.42); glb('DiffuseTransmissionPlant',(4.55,.02,-2.3),1.9,1.6)
    lights(2,.55,0xffd8ae,46)
    for x in(-1.2,0,1.2): spot((x,y+3.3,-1.2),(x,y+1.0,-2.6),30,0xffc890,50)
    for x in(-4.3,-3.2,3.2,4.3): spot((x,y+3.35,-2.1),(x,y+.9,-2.97),16,0xffd0a0,55)
# ===== FLOOR 2 servers
def cloud():
    y=B(1); box((10.2,3.7,.2),(0,y+1.85,-3.1),dkconc,0); windows(1)
    perf=M('perf'); perf.set(Metallic=.2,Roughness=.45); v=perf.coords((1,1,1)); vo=perf.n('ShaderNodeTexVoronoi',feature='F1'); vo.inputs['Scale'].default_value=34; vo.inputs['Randomness'].default_value=0; perf.l(v,vo.inputs['Vector']); f=perf.ramp(vo.outputs[0],[(.28,g3(0)),(.33,g3(1))]); perf.l(perf.ramp(f,[(0,srgb(0x08090b)),(1,srgb(0xb9bcc0))]),perf.b.inputs['Base Color']); perf.bump(f,.5,.006)
    ft=paint('ftile',0xa9acb0,.36,.05,coat=.2); tiles(-4.98,5.1,-3,3.1,.6,y+.01,[ft,ft,perf.m,ft,ft,ft,perf.m],.005)
    mesh_=M('rmesh'); mesh_.set(Metallic=.6,Roughness=.4); v=mesh_.coords(); vo=mesh_.n('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=110; vo.inputs['Randomness'].default_value=0; mesh_.l(v,vo.inputs['Vector']); f=mesh_.ramp(vo.outputs[0],[(.3,g3(0)),(.36,g3(1))]); mesh_.l(mesh_.ramp(f,[(0,srgb(0x020203)),(1,srgb(0x3a3d43))]),mesh_.b.inputs['Base Color']); mesh_.bump(f,.5,.003)
    with at(0,y,0):
        cabs=[orange,paintc(0x2563b8),paintc(0xd8a21c),paintc(0xc9ccd2)]
        for r in range(6):
            with at(-1.55+r*.84,0,-2.35):
                for sx in(-.39,.39): box((.05,2.3,.95),(sx,1.17,0),black,.006); 
                box((.83,.05,.95),(0,2.32,0),black,.006); box((.83,.06,.95),(0,.05,0),black,.006); box((.76,2.2,.01),(0,1.2,-.4),black,.002)
                for sx in(-.345,.345): 
                    box((.03,2.2,.02),(sx,1.2,.43),steelV,.002)
                h_=.14; q=0
                while h_<2.2:
                    k=random.Random(r*31+q).choice(['s2','s2','s2','s1','sw','patch','s1']); 
                    if k=='s2':
                        box((.66,.083,.7),(0,h_+.043,.08),black,.003); box((.65,.078,.008),(0,h_+.043,.437),steel,.002)
                        for u in range(12): box((.048,.03,.012),(-.29+(u%12)*.0525,h_+.06,.442),mesh_.m,.002); box((.048,.03,.012),(-.29+u*.0525,h_+.026,.442),mesh_.m,.002); box((.005,.005,.004),(-.272+u*.0525,h_+.0695,.45),random.choice([green,green,blueL,amber]),0); box((.005,.005,.004),(-.272+u*.0525,h_+.0355,.45),random.choice([green,green,green,blueL]),0)
                        h_+=.09
                    elif k=='s1':
                        box((.66,.04,.7),(0,h_+.021,.08),black,.002); box((.65,.036,.008),(0,h_+.021,.437),mesh_.m,.002); box((.02,.008,.004),(.29,h_+.02,.443),blueL,.001); h_+=.045
                    else:
                        box((.66,.04,.3),(0,h_+.021,.28),black,.002); box((.65,.038,.008),(0,h_+.021,.437),black,.002)
                        for u in range(24):
                            x=-.3+u*.026; box((.017,.013,.006),(x,h_+.02,.44),rubber,.001); 
                            if random.random()<.7: box((.004,.003,.003),(x,h_+.033,.443),random.choice([green,green,amber]),0)
                            if random.random()<.72:
                                sx=-.35 if x<0 else .35; c=random.choice(cabs); d=U(.03,.075)
                                cable([(x,h_+.02,.445),(x,h_+.012-U(0,.02),.45+d),((x+sx)/2,h_-U(.03,.09),.46+d),(sx,h_-U(.05,.2),.45),(sx,max(.1,h_-U(.4,.8)),.42)],.0028,c)
                        h_+=.045
                    q+=1
                text('%02d'%(r+1),.09,(0,2.4,.44),white,ext=.002)
        # overhead ladder tray with bundles dropping in
        for z in(-2.55,-2.15): box((5.6,.06,.02),(.55,2.78,z),steel,.003)
        for q in range(24): box((.02,.02,.4),(-2.2+q*.24,2.765,-2.35),steel,.003)
        for q in range(16): 
            c=random.choice(cabs); z=-2.5+U(0,.3); cable([(-2.2,2.8+U(0,.03),z)]+[(-2.2+e*.8,2.79+U(0,.05),z+U(-.05,.05)) for e in range(1,7)]+[(3.35,2.8,z)],.007,c)
        for r in range(6):
            for q in range(7): c=random.choice(cabs); cable([(-1.7+r*.84+q*.04,2.8,-2.3),(-1.72+r*.84+q*.04,2.72,-2.22),(-1.68+r*.84+q*.035,2.5,-2.25),(-1.68+r*.84+q*.035,2.33,-2.3)],.006,c)
        # shipping containers, properly corrugated
        def crate(x,h_,z,m,ry=0):
            L,Hh,Dd=1.85,.8,.76
            with at(x,h_,z,ry):
                def f(bm):
                    pts=[]; n=22; p=L/n
                    for i in range(n): a=-L/2+i*p; pts+=[(a,0),(a+p*.3,0),(a+p*.5,.022),(a+p*.8,.022)]
                    pts.append((L/2,0))
                    for sgn in(-1,1):
                        lo=[bm.verts.new((px,sgn*(Dd/2-.028+d),.05)) for px,d in pts]; hi=[bm.verts.new((px,sgn*(Dd/2-.028+d),Hh-.05)) for px,d in pts]
                        for i in range(len(pts)-1): bm.faces.new((lo[i],lo[i+1],hi[i+1],hi[i]) if sgn<0 else (lo[i+1],lo[i],hi[i],hi[i+1]))
                put(_mesh(('crate',),m,f,False),(0,0,0))
                for h2 in(.03,Hh-.03):
                    for z2 in(-Dd/2+.02,Dd/2-.02): box((L,.06,.045),(0,h2,z2),m,.004)
                    for x2 in(-L/2+.02,L/2-.02): box((.045,.06,Dd),(x2,h2,0),m,.004)
                for x2 in(-L/2+.02,L/2-.02):
                    for z2 in(-Dd/2+.02,Dd/2-.02): 
                        box((.05,Hh,.05),(x2,Hh/2,z2),m,.004)
                        for h2 in(.035,Hh-.035): box((.08,.07,.075),(x2,h2,z2),steel,.004); 
                box((L-.04,.02,Dd-.04),(0,Hh-.025,0),m,.002); box((L-.04,.02,Dd-.04),(0,.05,0),m,.002); box((.02,Hh-.08,Dd-.06),(-L/2+.02,Hh/2,0),m,.002)
                for sz in(-1,1):
                    box((.02,Hh-.12,Dd/2-.05),(L/2-.01,Hh/2,sz*(Dd/4-.012)),m,.004)
                    for k in(.07,.24): cyl(.009,.009,Hh-.06,(L/2+.012,Hh/2,sz*k),steelV,n=16); box((.012,.012,.09),(L/2+.026,.34,sz*k+.03),steel,.002)
                with at(L/2+.004,Hh*.72,.17,math.pi/2): text('DOCKER',.075,(0,0,.002),white,font=FONT,ext=.0008)
                text('DOCKER',.2,(-.3,.42,Dd/2+.0),white,font=FONT,ext=.002)
        wearb=paint('cblue',0x1766a8,.48,.4,.1,wear=.2); wearo=paint('corng',0xb8431a,.5,.4,.1,wear=.2); wearg=paint('cgrey',0x8a9298,.5,.4,.1,wear=.2)
        crate(-3.75,.02,-1.95,wearb); crate(-3.72,.02,-1.1,wearo,.02); crate(-3.8,.83,-1.55,wearg,-.03); crate(-3.7,1.64,-1.6,wearb,.05)
        # RDS: polished steel storage tanks with sight glass
        for x,z,n_ in((2.7,.95,3),(3.95,.45,4)):
            for k in range(n_):
                h_=.12+k*.5; cyl(.5,.5,.4,(x,h_+.2,z),steel if k%2 else alu,n=96,bev=.03); cyl(.46,.46,.1,(x,h_+.45,z),black,n=64,bev=0); torus(.465,.012,(x,h_+.45,z),blueL)
                for q in range(28): a=q/28*6.283; cyl(.011,.011,.016,(x+math.cos(a)*.46,h_+.405,z+math.sin(a)*.46),steel,n=6,bev=0)
                box((.2,.1,.012),(x+.1,h_+.2,z+.492),black,.003,rot=(0,.2,0)); [cyl(.008,.008,.008,(x+.04+q*.04,h_+.2,z+.5),[green,green,amber][q],(math.pi/2,0,0),12) for q in range(3)]
            cyl(.5,.5,.05,(x,.12+n_*.5-.02,z),alu,n=96,bev=.015); torus(.12,.014,(x,.12+n_*.5+.05,z),orange); cyl(.02,.02,.1,(x,.12+n_*.5+.03,z),steelV,n=20); cyl(.56,.58,.1,(x,.06,z),dkconc,n=96)
            cable([(x-.4,.5,z-.3),(x-.6,.5,z-.6),(x-.7,1.8,z-1.2),(x-.8,2.75,-2.2)],.022,rubber)
        text('RDS',.17,(3.95,.82,.955),black,font=FONT,ext=.001)
        # trolley with crash laptop
        with at(.7,0,1.35,.3):
            for h_ in(.35,.92): box((.75,.025,.48),(0,h_,0),steel,.006)
            for sx in(-.35,.35): 
                for z in(-.21,.21): cable([(sx,.08,z),(sx,1.0,z)],.012,steel,False); cyl(.04,.04,.025,(sx,.045,z),rubber,(0,0,math.pi/2),24)
            box((.36,.015,.25),(0,.94,.03),black,.005); box((.36,.24,.008),(0,1.06,-.13),black,.003,rot=(-.3,0,0)); plane(.33,.2,(0,1.063,-.124),screen('lapc','code.png',1.5),(-.3,0,0)); [box((.018,.004,.016),(-.14+q*.0215,.95,-.045+r*.02),keyc,.001,seg=1) for q in range(14) for r in range(5)]
            box((.3,.1,.2),(-.15,.42,0),orange,.01); cyl(.1,.1,.06,(.2,.4,.05),paintc(0x2563b8),n=32)
        for q in range(9): box((.42,.002,.1),(-4.6+q*.62,.0215,2.72),paintc(0xd8a21c),0,rot=(0,.8,0),seg=1)
        cyl(.075,.075,.42,(4.75,.55,-2.7),red,n=32,bev=.02); cyl(.02,.03,.08,(4.75,.8,-2.7),black,n=16)
    lights(1,1.5,0xe2ecff,56,cool); area((.55,y+2.9,-1.3),(5,.2),55,0xd2e2ff)
    for x in(2.7,3.95): spot((x-.6,y+3.3,2.2),(x,y+.8,.6),40,0xdce8ff,45)
# ===== FLOOR 1 monitoring
def ops():
    y=B(0); tiles(-4.98,5.1,-3,3.1,1.02,y+.008,[pol],.003); box((10.2,3.7,.2),(0,y+1.85,-3.1),plasterN,0); windows(0)
    with at(0,y,0):
        box((7.1,2.75,.12),(-.5,1.95,-2.95),black,.01)
        for k in range(6):
            q,r=k%3,k//3; x=-.5+(q-1)*2.3; h_=2.6-r*1.31; box((2.28,1.29,.06),(x,h_,-2.87),blackg,.006); plane(2.24,1.25,(x,h_,-2.838),screen('d%d'%k,'dash%d.png'%k,1.5))
        # long desk
        with at(-.5,0,-.45):
            box((6.2,.045,1.0),(0,.76,0),walnut,.01,seg=3); box((6.1,.5,.03),(0,.48,-.4),felt,.01); box((6.2,.32,.03),(0,.93,-.47),felt,.012,seg=3)
            for sx in(-2.95,0,2.95): box((.07,.72,.8),(sx,.37,0),iron,.008); box((.16,.03,.95),(sx,.03,0),iron,.008)
            for s_,sx in enumerate((-1.6,1.45)):
                monitor(sx-.36,.783,-.18,.66,.38,screen('m%da'%s_,'dash%d.png'%(s_*2),1.2),.22); monitor(sx+.36,.783,-.18,.66,.38,screen('m%db'%s_,['code.png','dash5.png'][s_],1.2),-.22)
                box((.85,.004,.36),(sx,.785,.24),leather,.002); keyboard(sx-.05,.787,.24,0,s_==1); mouse(sx+.3,.787,.24); mug(sx-.62,.783,.12,[ceramO,ceram][s_],s_*2); 
                with at(sx+.66,.783,.2,-.3): box((.2,.014,.27),(0,.007,0),paper,.002); cyl(.004,.004,.14,(.02,.018,0),orange,(0,.7,math.pi/2),16)
                cupcable([(sx,.95,-.24),(sx,.7,-.44),(sx+.3,.3,-.44),(sx+.7,.02,-.5)])
                chair(sx+.05,.98,math.pi+(-.25 if s_ else .15))
            with at(0,.783,.05): box((.2,.06,.2),(0,.04,0),black,.012); box((.045,.05,.2),(-.06,.09,0),black,.016,rot=(0,0,0),seg=4); [box((.016,.006,.013),(.01+q*.024,.073,-.05+r*.022),keyc,.002) for q in range(3) for r in range(4)]
            glb('AnisotropyBarnLamp',(2.8,.783,-.15),-.5,.42)
            # headset
            torus(.08,.008,(-2.65,.86,.1),black,(0,.6,0)); [cyl(.034,.034,.026,(-2.65+q*.065,.82,.1-q*.045),leather,(0,.6,math.pi/2),28) for q in(-1,1)]
        # shelving, whiteboard, cooler
        with at(4.3,0,-2.55):
            for h_ in(.1,.62,1.14,1.66,2.18): box((1.15,.03,.45),(0,h_,0),steel,.004)
            for sx in(-.55,.55): [box((.03,2.25,.03),(sx,1.13,z),steelV,.003) for z in(-.2,.2)]
            for h_,m in((.12,card),(.64,card),(1.16,black),(1.68,card)):
                x=-.5
                while x<.3: w=U(.2,.36); hh=U(.16,.34); box((w,hh,.32),(x+w/2,h_+hh/2,0),m,.006); box((.05,.002,.322),(x+w/2,h_+hh,0),tape,0,seg=1) if m is card else plane(w*.5,.05,(x+w/2,h_+hh*.6,.1615),picture('lab','label.png')); x+=w+.02
        with at(-4.5,0,-2.4,.35): box((.34,1.0,.34),(0,.5,0),white,.03,seg=4); lathe(((.0,.0),(.06,.0),(.07,.06),(.14,.1),(.14,.4),(.12,.43),(0,.44)),(0,1.0,0),glass('bott',0xbfe0ff,.02,True)); box((.2,.2,.01),(0,.78,.172),black,.01); [cyl(.012,.012,.05,(q*.05,.84,.19),[blueL,redL][q>0],(math.pi/2,0,0),16) for q in(-1,1)]
        glb('GlamVelvetSofa' if os.path.exists(S+'m/GlamVelvetSofa.glb') else 'SheenWoodLeatherSofa',(3.75,.01,1.7),-1.1,.8); glb('DiffuseTransmissionPlant',(-4.45,.02,1.9),.3,1.5)
    lights(0,.4,0xffd3a4,26)
    for x in(-2.8,-.5,1.8): area((x,y+1.95,-2.7),(2.2,2.4),5,0xa8c4ff,(-math.pi/2,0,0))
# ===== roof
def roof():
    with at(0,TOP+.15,0):
        for w,d,x,z in((10.5,.2,0,-3.15),(10.5,.2,0,3.15),(.2,6.1,-5.15,0),(.2,6.1,5.15,0)): box((w,.55,d),(x,.27,z),slab,.02); box((w+.06,.04,d+.06),(x,.56,z),iron,.006)
        # sign: neon tube letters on a braced steel frame
        t=text('ABHINAV TIWARY',1.32,(0,1.75,1.35),neon,font=FONT,ext=0,bev=.0); C.view_layer.update(); k=8.7/t.dimensions.x; t.scale=(k,k,k); t.data.fill_mode='NONE'; t.data.bevel_depth=.022; t.data.bevel_resolution=3
        t2=text('ABHINAV TIWARY',1.32,(0,1.75,1.27),iron,font=FONT,ext=.03); t2.scale=(k,k,k)
        for h_ in(1.1,1.75,2.4): box((9.2,.05,.05),(0,h_,1.16),iron,.004)
        for q in range(8): x=-4.45+q*1.27; box((.05,2.5,.05),(x,1.25,1.12),iron,.004); cable([(x,2.35,1.1),(x,.02,-.05)],.02,iron,False); cable([(x,1.2,1.1),(x,.02,-.05)],.013,iron,False)
        area((0,1.75,1.6),(8.6,1.2),70,0xff5a20,(math.pi/2,0,0))
        # tank, plant, dish, cable
        for a in(-.55,.55): 
            for b_ in(-.55,.55): box((.07,1.0,.07),(-3.5+a,.5,-1.7+b_),iron,.004)
        box((1.4,.05,1.4),(-3.5,1.02,-1.7),iron,.004)
        lathe(((0,0),(.68,0),(.7,.03),(.7,.2),(.72,.22),(.7,.24),(.7,.5),(.72,.52),(.7,.54),(.7,.8),(.72,.82),(.7,.84),(.7,1.05),(.55,1.25),(.24,1.34),(.24,1.42),(0,1.43)),(-3.5,1.05,-1.7),black,72)
        for x in(-.9,.6,2.1):
            box((1.15,.85,.85),(x,.5,-1.9),white,.02,seg=3); cyl(.34,.34,.03,(x,.94,-1.9),black,n=48); [torus(.07+q*.065,.004,(x,.965,-1.9),steel) for q in range(5)]
            for q in range(9): box((1.0,.012,.02),(x,.2+q*.075,-1.47),iron,.003,rot=(.5,0,0))
            cable([(x+.4,.2,-1.45),(x+.5,.05,-1.2),(x+.9,.03,-.8),(4.6,.03,-.6)],.03,alu)
        cyl(.04,.05,.9,(4,.45,-1.6),steelV,n=24); lathe(tuple((r,r*r*.45) for r in(.0,.1,.2,.3,.4,.5,.6))+((.6,.17),),(4,.95,-1.6),white)
# ===== street and city
def city():
    if DAY: lib.LK=0  # street lamps are off
    wet=M('wet'); v=wet.coords(world=True); a=wet.noise(v,.8,7,.62,.3); g=wet.noise(v,42,8,.7); pud=wet.ramp(a,[(.33,g3(0)),(.43,g3(1))])
    wet.l(wet.ramp(a,[(.4,srgb(0x15171b)),(.65,srgb(0x34363a))]),wet.b.inputs['Base Color']); wet.l(wet.rng(pud,.06,.5),wet.b.inputs['Roughness']); b=wet.n('ShaderNodeBump'); wet.l(wet.rng(pud,.0,.5),b.inputs['Strength']); b.inputs['Distance'].default_value=.02; wet.l(g,b.inputs['Height']); wet.l(b.outputs[0],wet.b.inputs['Normal'])
    box((500,.1,500),(0,-.42,0),wet.m,0); 
    tiles(-9.6,9.6,-7.2,8.4,.8,-.2,[pave],.012); box((19.3,.28,15.7),(0,-.34,.6),slab,.02)
    lines=paint('lines',0xb9b6aa,.7,.4,wear=.25)
    for q in range(-14,15): box((1.6,.006,.13),(q*3.4,-.366,12.6),lines,0,seg=1)
    for z in(9.6,15.6): box((120,.006,.1),(0,-.366,z),lines,0,seg=1)
    for q in range(9): box((.5,.006,3),(-13.5+q*.95-3,-.365,12.6),lines,0,seg=1)
    # skyline with lit facades
    rr=random.Random(11); fm=[]
    for n_,(nx,ny) in(('fac1.png',(16,24)),('fac2.png',(10,24)),('fac3.png',(24,24))):
        m=M('f'+n_); i=m.n('ShaderNodeTexImage'); i.image=D.images.load(T+n_[:4]+'e.png'); m.l(i.outputs[0],m.b.inputs['Emission Color']); i2=m.n('ShaderNodeTexImage'); i2.image=D.images.load(T+n_[:4]+'c.png'); m.l(i2.outputs[0],m.b.inputs['Base Color']); m.bump(i2.outputs[0],.5,.12); m.set(Emission_Strength=0 if DAY else 2.6,Roughness=.5); cd=m.n('ShaderNodeCameraData'); hz=m.n('ShaderNodeEmission'); hz.inputs[0].default_value=srgb(0xb4cbe4 if DAY else 0x5a628a); hz.inputs[1].default_value=2.2 if DAY else .42; mx=m.n('ShaderNodeMixShader'); m.l(m.rng(cd.outputs['View Distance'],0,.86,60,360),mx.inputs[0]); m.l(m.b.outputs[0],mx.inputs[1]); m.l(hz.outputs[0],mx.inputs[2]); m.l(mx.outputs[0],m.o.inputs[0]); fm.append((m.m,nx,ny))
    stone=[concrete('st%d'%q,*c) for q,c in enumerate(((0x4a423a,0x6d6257),(0x3a3e47,0x5a6070),(0x574a3e,0x7a6a5a)))]
    def bld(x,z,w,h_,d,k):
        m,nx,ny=fm[k]; me=D.meshes.new('b'); a,b_=w/2,d/2; vs=[(-a,-b_,0),(a,-b_,0),(a,b_,0),(-a,b_,0),(-a,-b_,h_),(a,-b_,h_),(a,b_,h_),(-a,b_,h_)]; fs=[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]
        me.from_pydata(vs,[],fs); uv=me.uv_layers.new(); o_=rr.random()
        for fi,f in enumerate(fs):
            L=(w,d,w,d,0)[fi]; uu=round(L/2.1)/nx; vv=round(h_/3.3)/ny
            for li,c in zip(range(fi*4,fi*4+4),((0,0),(1,0),(1,1),(0,1))): uv.data[li].uv=(o_+c[0]*uu,c[1]*vv) if fi<4 else (0,0)
        me.materials.append(m); put(me,(x,-.4,z)); box((w+.5,.7,d+.5),(x,h_-.1,z),stone[k],0)
        if math.hypot(x,z)<150:
            nf=max(1,round(h_/3.3)); 
            for q in range(1,nf): box((w+.36,.24,d+.36),(x,q*h_/nf-.45,z),stone[k],0)
            box((w+.5,.5,d+.5),(x,-.2,z),stone[k],0)
            nb=max(2,round(w/4.2)); nd=max(2,round(d/4.2))
            for q in range(nb+1): box((.42,h_,.42),(x-w/2+q*w/nb,h_/2-.4,z+d/2+.05),stone[k],0)
            for q in range(nd+1): box((.42,h_,.42),(x+w/2+.05,h_/2-.4,z-d/2+q*d/nd),stone[k],0)
            for _ in range(int(nf*1.6)):
                f_=rr.randrange(1,nf) if nf>1 else 0; b_=rr.randrange(nb); px=x-w/2+(b_+.5)*w/nb; py=f_*h_/nf-.4
                if rr.random()<.55: box((w/nb-.6,.12,1.1),(px,py,z+d/2+.6),stone[k],0); box((w/nb-.6,.04,.04),(px,py+1.0,z+d/2+1.12),iron,0); [box((.03,1.0,.03),(px-(w/nb-.7)/2+e*(w/nb-.7)/7,py+.5,z+d/2+1.12),iron,0) for e in range(8)]
                else: box((.9,.6,.4),(px+.6,py+.75,z+d/2+.3),white,0)
        for _ in range(3): box((rr.uniform(1,2.5),rr.uniform(.6,1.8),rr.uniform(1,2)),(x+rr.uniform(-w/3,w/3),h_+.6,z+rr.uniform(-d/3,d/3)),dkconc,0)
        if h_>40: cable([(x,h_,z),(x,h_+7,z)],.09,iron,False); ball(.22,(x,h_+7,z),redL)
    # a street grid: each block is a raised pavement carrying two or three buildings
    lampg=[]
    for gx in range(-8,5):
        for gz in range(-9,3):
            cx,cz=gx*38+3,gz*36-26
            if gz>=-0 and cx>-50: continue
            if math.hypot(cx,cz)<40 and gz>=0: continue
            box((29,.24,27),(cx,-.27,cz),pave,0); far=math.hypot(cx,cz)
            for q in range(2):
                w=rr.uniform(11,13.5); d=rr.uniform(17,23); h_=rr.uniform(9,21)+(rr.random()**4)*62*min(1,far/140); bld(cx-7+q*14,cz,w,h_,d,rr.randrange(3))
            if far<170:
                for q in(-10,10):
                    x_,z_=cx+q,cz+14.2; cable([(x_,-.2,z_),(x_,4.8,z_),(x_,5.3,z_+.4),(x_,5.35,z_+1.4)],.05,iron); box((.2,.06,.6),(x_,5.3,z_+1.6),iron,0); box((.16,.02,.5),(x_,5.26,z_+1.6),warmS,0)
                    if far<105: spot((x_,5.2,z_+1.6),(x_,-.4,z_+1.8),800,0xffb873,125,.8,.15)
                for q in range(rr.randrange(2,5)): glb('CarConcept#'+rr.choice(('c9ccd0','15171b','23407a','c9ccd0','5a1512')),(cx-11+rr.randrange(5)*5.4,-.37,cz+16.3),math.pi/2*(1 if rr.random()<.5 else -1),4.4,1)
    glb('CarConcept#c9ccd0',(-7.2,-.37,10.7),math.pi/2,4.4,1); glb('CarConcept#15171b',(4.6,-.37,10.7),math.pi/2,4.4,1); glb('CarConcept#23407a',(-20.5,-.37,14.2),-math.pi/2,4.4,1)
    for sx in(-.62,.62): ball(.06,(-20.5+2.15,.3,14.2+sx),neonW); spot((-20.5+2.3,.3,14.2+sx),(-8,-.3,14.2+sx),260,0xfff0d8,40,.7)
    # street lamps, bollards, bench
    for x in(-12.2,-4,12.5):
        cable([(x,-.35,8.8),(x,4.6,8.8),(x,5.1,9.1),(x,5.2,9.9)],.045,iron); box((.2,.06,.6),(x,5.18,10.1),iron,.02); box((.14,.01,.45),(x,5.145,10.1),warmS,.002); spot((x,5.1,10.1),(x,-.4,10.1),700,0xffbe78,120,.8,.12)
    for q in range(11): x=-8.8+q*1.76; cyl(.05,.055,.7,(x,.16,8.0),iron,n=24,bev=.02); torus(.052,.008,(x,.42,8.0),steel)
    with at(-3.4,-.19,6.2):
        for q in range(4): box((1.8,.035,.09),(0,.45,-.18+q*.115),walnut,.006)
        for q in range(3): box((1.8,.09,.03),(0,.6+q*.12,-.27-q*.025),walnut,.006,rot=(-.2,0,0))
        for sx in(-.75,.75): cable([(sx,.0,.2),(sx,.43,.2),(sx,.44,-.24),(sx,.9,-.36)],.022,iron,False); cable([(sx,.43,-.22),(sx,0,-.28)],.022,iron,False)
    # planters and trees: recursive branches with instanced leaves
    leafm=[]
    for i,c in enumerate((0x2d4a22,0x3d5c28,0x4d6b2b)):
        m=M('leaf%d'%i); m.set(Base_Color=srgb(c),Roughness=.45,Transmission_Weight=0.); tr=m.n('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value=srgb(c); mx=m.n('ShaderNodeMixShader'); mx.inputs[0].default_value=.35; m.l(m.b.outputs[0],mx.inputs[1]); m.l(tr.outputs[0],mx.inputs[2]); m.l(mx.outputs[0],m.o.inputs[0]); leafm.append(m.m)
    bark=paint('bark',0x3b2c22,.95,.9,wear=.2)
    def tree(seed):
        r=random.Random(seed); tips=[]; cu=D.curves.new('tree','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=2; cu.materials.append(bark)
        def grow(p,d,L,rad,lv):
            sp=cu.splines.new('POLY'); n=5; sp.points.add(n-1); q=p.copy()
            for i in range(n):
                sp.points[i].co=(*q,1); sp.points[i].radius=rad*(1-.45*i/(n-1))
                if lv>1: tips.append(q.copy())
                if i<n-1: d=(d+Vector((r.gauss(0,.13),r.gauss(0,.13),.07))).normalized(); q=q+d*L/(n-1)
            if lv<4:
                for _ in range(3 if lv else 5):
                    a=r.uniform(0,6.283); s_=r.uniform(.5,.95); e=(d*(1-s_*.45)+Vector((math.cos(a)*s_,math.sin(a)*s_,.12))).normalized(); grow(q if lv or r.random()<.5 else q-d*L*.25,e,L*r.uniform(.6,.76),rad*.55,lv+1)
        grow(Vector((0,0,0)),Vector((0,0,1)),2.0,.1,0)
        vs=[];fs=[];mi=[]
        for t in tips:
            for _ in range(13):
                c=t+Vector((r.gauss(0,.17),r.gauss(0,.17),r.gauss(0,.15))); M_=Euler((r.uniform(-1.1,1.1),r.uniform(-1.1,1.1),r.uniform(0,6.3))).to_matrix(); s_=r.uniform(.045,.08); b0=len(vs)
                for lx,ly,lz in((0,0,0),(.42,.7,.12),(0,1.7,-.1),(-.42,.7,.12)): vs.append(c+M_@Vector((lx,ly,lz))*s_)
                fs+=[(b0,b0+1,b0+2),(b0,b0+2,b0+3)]; k=r.randrange(3); mi+=[k,k]
        me=D.meshes.new('leaves'); me.from_pydata(vs,[],fs); [me.materials.append(m) for m in leafm]; me.polygons.foreach_set('material_index',mi); return cu,me
    ts=[tree(5),tree(8)]
    for i,(x,z,s_) in enumerate(((-7.9,5.2,1.),(-8,-.6,1.1),(-7.8,-5.2,.95),(8.2,-5.4,1.05),(-13.5,7.4,1.15),(16,6.9,1.1),(8.7,1.2,.8))):
        cu,me=ts[i%2]
        for d in(cu,me): put(d,(x,-.15,z),(0,i*1.3,0),(s_,s_,s_))
        for a in(-.62,.62): box((1.32,.45,.08),(x,.02,z+a),iron,.006); box((.08,.45,1.32),(x+a,.02,z),iron,.006)
        box((1.16,.05,1.16),(x,.17,z),paintc(0x1f1610),.01); spot((x+.4,.25,z+.45),(x,3.2,z),110,0xffc98a,70)
def day_world():
    w=D.worlds.new('w'); SC.world=w; w.use_nodes=True; t=w.node_tree; t.nodes.clear(); N=t.nodes.new; o=N('ShaderNodeOutputWorld'); bg=N('ShaderNodeBackground'); t.links.new(bg.outputs[0],o.inputs[0])
    tc=N('ShaderNodeTexCoord'); sx=N('ShaderNodeSeparateXYZ'); t.links.new(tc.outputs['Generated'],sx.inputs[0]); r=N('ShaderNodeValToRGB'); e=r.color_ramp.elements
    for p,c in((0,0xcfe2f4),(.08,0x9cc4ec),(.3,0x5596dc),(1,0x2a66b4)): el=e.new(p) if p not in(0,1) else e[0 if p==0 else -1]; el.color=srgb(c)
    t.links.new(sx.outputs[2],r.inputs[0]); mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.3,1.3,4.5); t.links.new(tc.outputs['Generated'],mp.inputs[0])
    n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.4; n.inputs['Detail'].default_value=12; n.inputs['Roughness'].default_value=.58; t.links.new(mp.outputs[0],n.inputs['Vector'])
    cr=N('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.5; cr.color_ramp.elements[1].position=.72; cr.color_ramp.elements[1].color=(.9,.9,.9,1); t.links.new(n.outputs[0],cr.inputs[0])
    mx=N('ShaderNodeMix'); mx.data_type='RGBA'; t.links.new(cr.outputs[0],mx.inputs[0]); t.links.new(r.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(1,.985,.96,1); t.links.new(mx.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=2.4
    l=D.lights.new('sun','SUN'); l.energy=24; l.color=srgb(0xffefd8)[:3]; l.angle=.01; ob=D.objects.new('sun',l); COL.objects.link(ob)
    ob.rotation_euler=(-Vector((.95,-.8,.8))).to_track_quat('-Z','Y').to_euler()  # from the front right, into the open rooms
def world():
    if DAY: return day_world()
    w=D.worlds.new('w'); SC.world=w; w.use_nodes=True; t=w.node_tree; t.nodes.clear(); o=t.nodes.new('ShaderNodeOutputWorld'); bg=t.nodes.new('ShaderNodeBackground'); t.links.new(bg.outputs[0],o.inputs[0])
    tc=t.nodes.new('ShaderNodeTexCoord'); sx=t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(tc.outputs['Generated'],sx.inputs[0]); r=t.nodes.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
    for p,c in((.0,0xb0683f),(.05,0x9a6a66),(.14,0x4a5a86),(.35,0x1d3264),(1,0x0a1534)):
        el=e.new(p) if p not in(0,1) else e[0 if p==0 else -1]; el.color=srgb(c)
    t.links.new(sx.outputs[2],r.inputs[0]); 
    n=t.nodes.new('ShaderNodeTexNoise'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.2,1.2,7); t.links.new(tc.outputs['Generated'],mp.inputs[0]); t.links.new(mp.outputs[0],n.inputs['Vector']); n.inputs['Scale'].default_value=2.2; n.inputs['Detail'].default_value=9
    mx=t.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; cr=t.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.52; cr.color_ramp.elements[1].position=.8; cr.color_ramp.elements[1].color=(.5,.5,.5,1); t.links.new(n.outputs[0],cr.inputs[0]); t.links.new(cr.outputs[0],mx.inputs[0]); t.links.new(r.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=srgb(0x8d6a78); t.links.new(mx.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=1.35
    l=D.lights.new('moon','SUN'); l.energy=.35; l.color=srgb(0x9bb8ff)[:3]; l.angle=.15; ob=D.objects.new('moon',l); COL.objects.link(ob); ob.rotation_euler=(.9,0,.6)
# ===== tube
z4=.7
ROUTE=[(.95,B(4)+.75,-2.45),(4.72,B(4)+.75,-2.45),(4.72,B(3)+1.12,-2.45),(4.72,B(3)+1.12,z4),(-4.62,B(3)+1.12,z4),(-4.62,B(2)+2.72,z4),(-4.62,B(2)+2.72,z4-1.6),(4.72,B(2)+2.72,z4-1.6),(4.72,B(1)+2.58,z4-1.6),(-2.35,B(1)+2.58,z4-1.6),(-2.35,B(1)+.5,z4-1.6),(-2.35,B(1)+.5,.75),(-4.62,B(1)+.5,.75),(-4.62,B(0)+3.25,.75),(-.5,B(0)+3.25,.75),(-.5,B(0)+3.25,-2.55)]
def polyline(r=.3,step=.02):
    v=[Vector(p) for p in ROUTE]; pts=[v[0]]
    for i in range(1,len(v)-1):
        a=v[i]+(v[i-1]-v[i]).normalized()*r; b=v[i]+(v[i+1]-v[i]).normalized()*r
        pts+= [a]+[(1-t)**2*a+2*t*(1-t)*v[i]+t*t*b for t in[q/12 for q in range(1,12)]]+[b]
    pts.append(v[-1]); out=[pts[0]]
    for a,b in zip(pts,pts[1:]):
        L=(b-a).length; n=max(1,int(L/step)); out+=[a.lerp(b,q/n) for q in range(1,n+1)]
    return out
PATH=polyline()
def tube():
    v=PATH[::3]+[PATH[-1]]
    cable(v,.085,glas,False,'tube')
    for i in range(1,len(ROUTE)-1):
        p,a,b=[Vector(ROUTE[k]) for k in(i,i-1,i+1)]
        for q in(a,b):
            d=(q-p).normalized(); c=p+d*.34; rot=(math.pi/2,0,0) if abs(d.z)>.7 else((0,0,math.pi/2) if abs(d.x)>.7 else (0,0,0)); cyl(.1,.1,.05,tuple(c),brass,rot,36,bev=.008)
    for a,b in zip(ROUTE,ROUTE[1:]):
        a,b=Vector(a),Vector(b); L=(b-a).length; d=(b-a)/L; n=int(L/1.3)
        rot=(math.pi/2,0,0) if abs(d.z)>.7 else((0,0,math.pi/2) if abs(d.x)>.7 else (0,0,0))
        for k in range(1,n): cyl(.092,.092,.03,tuple(a+d*(L*k/n)),brass,rot,32,bev=.006)
    # lit filament that follows the canister
    g=cable(v,.011,neon,False,'trail'); 
    # the canister: brass caps, glass body, glowing core
    e=D.objects.new('can',None); COL.objects.link(e); ORG.append(Matrix.Identity(4))
    parts=[cyl(.062,.062,.05,(0,.12,0),brassP,n=32,bev=.012),cyl(.062,.062,.05,(0,-.12,0),brassP,n=32,bev=.012),cyl(.04,.04,.18,(0,0,0),emit('core',0xff7a2a,60),n=24),torus(.062,.007,(0,.09,0),leather),torus(.062,.007,(0,-.09,0),leather),point((0,0,0),16,0xff7a30,.05)]
    ORG.pop(); C.view_layer.update()
    for o in parts: mw=o.matrix_world.copy(); o.parent=e; o.matrix_world=mw
    return g,e
import lib
PARTS={}
def part(n_,f):
    c=D.collections.new(n_); SC.collection.children.link(c); PARTS[n_]=c
    for m_ in(lib,): m_.COL=c
    global COL; COL=c; f()
def build(only=None):
    world(); shell()
    for n_,f in dict(studio=studio,api=api,calls=calls,cloud=cloud,ops=ops,roof=roof,city=city).items():
        if only is None or n_ in only: part(n_,f)
    for o in [o for o in D.objects if o.type=='LIGHT' and o.data.energy==0]: D.objects.remove(o)
    part('base',lambda:None); return tube()
