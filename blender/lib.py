import bpy, bmesh, math, random, os
from mathutils import Vector, Matrix, Euler
S=os.path.join(os.path.dirname(os.path.abspath(__file__)),''); T=S+'tex/'
D=bpy.data; C=bpy.context
bpy.ops.wm.read_factory_settings(use_empty=True)
SC=C.scene; DAY=os.environ.get('FILM')=='day'; LK=3.2 if DAY else 2.8
random.seed(3)
def srgb(h):
    if isinstance(h,int): h=((h>>16&255)/255,(h>>8&255)/255,(h&255)/255)
    return tuple((c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in h)+(1,)
# ---------- materials ----------
class M:
    def __init__(s,name):
        s.m=D.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.t.nodes.clear()
        s.o=s.t.nodes.new('ShaderNodeOutputMaterial'); s.b=s.t.nodes.new('ShaderNodeBsdfPrincipled'); s.l(s.b.outputs[0],s.o.inputs[0])
    def l(s,a,b): s.t.links.new(a,b)
    def n(s,k,**kw):
        x=s.t.nodes.new(k)
        for a,v in kw.items():
            if a[0]=='_': x.inputs[a[1:].replace('_',' ')].default_value=v
            else: setattr(x,a,v)
        return x
    def set(s,**kw):
        for k,v in kw.items(): s.b.inputs[k.replace('_',' ')].default_value=v
        return s
    def coords(s,scale=(1,1,1),world=False):
        if world: g=s.n('ShaderNodeNewGeometry').outputs['Position']
        else:
            tc=s.n('ShaderNodeTexCoord').outputs['Object']; oi=s.n('ShaderNodeObjectInfo').outputs['Random']
            add=s.n('ShaderNodeVectorMath',operation='ADD'); mul=s.n('ShaderNodeMath',operation='MULTIPLY'); mul.inputs[1].default_value=37
            s.l(oi,mul.inputs[0]); s.l(tc,add.inputs[0]); s.l(mul.outputs[0],add.inputs[1]); g=add.outputs[0]
        mp=s.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value=scale; s.l(g,mp.inputs[0]); return mp.outputs[0]
    def noise(s,v,scale,detail=6,rough=.55,dist=0):
        x=s.n('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=scale; x.inputs['Detail'].default_value=detail; x.inputs['Roughness'].default_value=rough; x.inputs['Distortion'].default_value=dist
        s.l(v,x.inputs['Vector']); return x.outputs[0]
    def ramp(s,f,stops):
        r=s.n('ShaderNodeValToRGB'); e=r.color_ramp.elements
        while len(e)<len(stops): e.new(.5)
        for k,(p,c) in zip(e,stops): k.position=p; k.color=c if len(c)==4 else tuple(c)+(1,)
        s.l(f,r.inputs[0]); return r.outputs[0]
    def rng(s,f,lo,hi,a=0.,b=1.):
        r=s.n('ShaderNodeMapRange'); 
        for i,v in enumerate((a,b,lo,hi)): r.inputs[i+1].default_value=v
        s.l(f,r.inputs[0]); return r.outputs[0]
    def bump(s,f,strength=.2,dist=.01):
        b=s.n('ShaderNodeBump'); b.inputs['Strength'].default_value=strength; b.inputs['Distance'].default_value=dist
        s.l(f,b.inputs['Height']); 
        if s.b.inputs['Normal'].links: s.l(s.b.inputs['Normal'].links[0].from_socket,b.inputs['Normal'])
        s.l(b.outputs[0],s.b.inputs['Normal']); return s
def g3(v): return (v,v,v,1)
def paint(name,col,rough=.5,bump=.08,metal=0,coat=0,wear=.06):
    m=M(name); c=srgb(col); m.set(Metallic=metal,Coat_Weight=coat)
    v=m.coords(); n=m.noise(v,3.1); f=m.noise(v,90,3)
    lo=tuple(x*(1-wear*2.2) for x in c[:3])+(1,); hi=tuple(min(1,x*(1+wear)) for x in c[:3])+(1,)
    m.l(m.ramp(n,[(.3,lo),(.7,hi)]),m.b.inputs['Base Color']); m.l(m.rng(n,rough*.78,min(1,rough*1.22),.3,.7),m.b.inputs['Roughness'])
    if bump: m.bump(f,bump,.002)
    return m.m
def wood(name,dark,light,axis=0,island=False,rough=.38,scale=1):
    m=M(name); sc=[14*scale]*3; sc[axis]=1.1*scale
    v=m.coords(tuple(sc),world=False)
    if island:
        r=m.n('ShaderNodeNewGeometry').outputs['Random Per Island']; mu=m.n('ShaderNodeMath',operation='MULTIPLY'); mu.inputs[1].default_value=91; m.l(r,mu.inputs[0])
        ad=m.n('ShaderNodeVectorMath',operation='ADD'); m.l(v,ad.inputs[0]); m.l(mu.outputs[0],ad.inputs[1]); v=ad.outputs[0]
    a=m.noise(v,1.1,9,.62,1.4); fine=m.noise(v,6,6,.7)
    col=m.ramp(a,[(.28,srgb(dark)),(.5,tuple((x+y)/2 for x,y in zip(srgb(dark),srgb(light)))),(.72,srgb(light))])
    if island:
        hs=m.n('ShaderNodeHueSaturation'); m.l(col,hs.inputs['Color']); m.l(m.rng(r,.62,1.25),hs.inputs['Value']); m.l(m.rng(r,.88,1.08),hs.inputs['Saturation']); col=hs.outputs[0]
    m.l(col,m.b.inputs['Base Color']); m.l(m.rng(fine,rough*.75,rough*1.35,.3,.7),m.b.inputs['Roughness']); m.bump(fine,.16,.004); m.set(Coat_Weight=.12,Coat_Roughness=.25)
    return m.m
def concrete(name,dark,light,rough=.62,world=True,polish=0):
    m=M(name); v=m.coords(world=world); a=m.noise(v,.55,10,.62,.3); b=m.noise(v,26,8,.7); vo=m.n('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=9; m.l(v,vo.inputs['Vector'])
    m.l(m.ramp(a,[(.3,srgb(dark)),(.7,srgb(light))]),m.b.inputs['Base Color']); m.l(m.rng(a,rough*.7,rough*1.2,.3,.7),m.b.inputs['Roughness'])
    m.bump(b,.22,.006); m.bump(m.ramp(vo.outputs[0],[(0,g3(0)),(.1,g3(1))]),.25 if not polish else .04,.006); m.set(Coat_Weight=polish,Coat_Roughness=.12)
    return m.m
def metal(name,col,rough=.28,brush=None):
    m=M(name); m.set(Base_Color=srgb(col),Metallic=1.)
    sc=[1,1,1]
    if brush is not None: sc=[160]*3; sc[brush]=2
    v=m.coords(tuple(sc)); n=m.noise(v,1 if brush is not None else 5,5); m.l(m.rng(n,rough*.65,rough*1.4,.3,.7),m.b.inputs['Roughness'])
    if brush is not None: m.bump(n,.05,.001)
    return m.m
def emit(name,col,k):
    m=M(name); m.set(Base_Color=(0,0,0,1),Emission_Color=srgb(col),Emission_Strength=k); return m.m
def glass(name,col=0xffffff,rough=.0,thin=False):
    m=M(name)
    if thin: # clear pane: mostly transparent, keeps light paths cheap
        t=m.n('ShaderNodeBsdfTransparent'); t.inputs[0].default_value=srgb(col); g=m.n('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.01; mx=m.n('ShaderNodeMixShader'); f=m.n('ShaderNodeFresnel'); f.inputs[0].default_value=1.45
        m.l(f.outputs[0],mx.inputs[0]); m.l(t.outputs[0],mx.inputs[1]); m.l(g.outputs[0],mx.inputs[2]); m.l(mx.outputs[0],m.o.inputs[0])
    else: m.set(Base_Color=srgb(col),Transmission_Weight=1.,Roughness=rough,IOR=1.45)
    return m.m
def fabric(name,col,scale=230,rough=.92):
    m=M(name); v=m.coords(); w=m.n('ShaderNodeTexWave'); w.inputs['Scale'].default_value=scale/3; w.inputs['Distortion'].default_value=1.5; m.l(v,w.inputs['Vector']); w2=m.n('ShaderNodeTexWave',bands_direction='Y'); w2.inputs['Scale'].default_value=scale/3; w2.inputs['Distortion'].default_value=1.5; m.l(v,w2.inputs['Vector'])
    c=srgb(col); n=m.noise(v,7); m.l(m.ramp(n,[(.3,tuple(x*.7 for x in c[:3])),(.7,c)]),m.b.inputs['Base Color']); m.set(Roughness=rough,Sheen_Weight=.35); m.bump(w.outputs[1],.3,.002); m.bump(w2.outputs[1],.3,.002); return m.m
def screen(name,img,k=1.6):
    m=M(name); i=m.n('ShaderNodeTexImage'); i.image=D.images.load(T+img,check_existing=True); m.l(i.outputs[0],m.b.inputs['Emission Color']); m.set(Base_Color=(.004,.004,.005,1),Emission_Strength=k,Roughness=.12,Coat_Weight=.6,Coat_Roughness=.03); return m.m
def picture(name,img,rough=.6):
    m=M(name); i=m.n('ShaderNodeTexImage'); i.image=D.images.load(T+img,check_existing=True); m.l(i.outputs[0],m.b.inputs['Base Color']); m.set(Roughness=rough); return m.m
# ---------- geometry. args in (x, height, z-toward-viewer) like the old set ----------
COL=SC.collection
def P(p): return Vector((p[0],-p[2],p[1]))
def R(r): return Euler((r[0],-r[2] if False else r[2],r[1]))
_cache={}; ORG=[Matrix.Identity(4)]
def put(me,pos,rot=(0,0,0),scale=None,mat=None,name='o'):
    o=D.objects.new(name,me); COL.objects.link(o)
    m=Matrix.Translation(P(pos))@Euler((rot[0],-rot[2],rot[1])).to_matrix().to_4x4()
    if scale: m=m@Matrix.Diagonal((*scale,1))
    o.matrix_world=ORG[-1]@m
    return o
class at:
    def __init__(s,x,h,z,ry=0,k=1): s.m=Matrix.Translation(P((x,h,z)))@Matrix.Rotation(ry,4,'Z')@Matrix.Scale(k,4)
    def __enter__(s): ORG.append(ORG[-1]@s.m)
    def __exit__(s,*a): ORG.pop()
def _mesh(key,mat,fn,smooth=True):
    k=(key,mat.name)
    if k not in _cache:
        bm=bmesh.new(); fn(bm); me=D.meshes.new('m'); bm.to_mesh(me); bm.free(); me.materials.append(mat)
        if smooth:
            me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(35))
        _cache[k]=me
    return _cache[k]
def box(size,pos,mat,r=.012,rot=(0,0,0),seg=2):
    w,h,d=[round(x,4) for x in size]; r=min(r,min(w,h,d)*.49)
    def f(bm):
        bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(w,d,h),verts=bm.verts)
        if r>.0004: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=r,segments=seg,profile=.5,affect='EDGES')
    return put(_mesh(('b',w,h,d,r,seg),mat,f),pos,rot)
def cyl(r1,r2,h,pos,mat,rot=(0,0,0),n=40,bev=.004):
    """r1 is the top radius"""
    def f(bm):
        bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r2,radius2=r1,depth=h)
        if bev: 
            e=[e for e in bm.edges if any(len(x.verts)>4 for x in e.link_faces)]
            bmesh.ops.bevel(bm,geom=e,offset=min(bev,h*.3,max(r1,r2)*.3),segments=2,affect='EDGES')
    return put(_mesh(('c',r1,r2,h,n,bev),mat,f),pos,rot)
def ball(r,pos,mat,sc=None):
    return put(_mesh(('s',r),mat,lambda bm:bmesh.ops.create_uvsphere(bm,u_segments=32,v_segments=20,radius=r)),pos,(0,0,0),sc)
def lathe(prof,pos,mat,n=48):
    def f(bm):
        rows=[[bm.verts.new((r*math.cos(a*2*math.pi/n),r*math.sin(a*2*math.pi/n),z)) for a in range(n)] for r,z in prof]
        for a,b in zip(rows,rows[1:]):
            for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    return put(_mesh(('l',tuple(prof),n),mat,f),pos)
def torus(R_,r,pos,mat,rot=(0,0,0)):
    def f(bm):
        n,k=40,12
        v=[[bm.verts.new(((R_+r*math.cos(b*2*math.pi/k))*math.cos(a*2*math.pi/n),(R_+r*math.cos(b*2*math.pi/k))*math.sin(a*2*math.pi/n),r*math.sin(b*2*math.pi/k))) for b in range(k)] for a in range(n)]
        for a in range(n):
            for b in range(k): bm.faces.new((v[a][b],v[(a+1)%n][b],v[(a+1)%n][(b+1)%k],v[a][(b+1)%k]))
    return put(_mesh(('t',R_,r),mat,f),pos,rot)
def plane(w,h,pos,mat,rot=(0,0,0)):
    """upright picture plane facing the viewer (+z), with UVs"""
    k=('p',w,h,mat.name)
    if k not in _cache:
        me=D.meshes.new('p'); me.from_pydata([(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)],[],[(0,1,2,3)]); uv=me.uv_layers.new()
        for i,c in enumerate([(0,0),(1,0),(1,1),(0,1)]): uv.data[i].uv=c
        me.materials.append(mat); _cache[k]=me
    return put(_cache[k],pos,rot)
def cable(pts,r,mat,smooth=True,name='cable'):
    cu=D.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=4; cu.resolution_u=10; cu.use_fill_caps=True
    sp=cu.splines.new('BEZIER' if smooth else 'POLY')
    q=sp.bezier_points if smooth else sp.points; q.add(len(pts)-1)
    for b,p in zip(q,pts):
        v=P(p)
        if smooth: b.co=v; b.handle_left_type=b.handle_right_type='AUTO'
        else: b.co=(*v,1)
    cu.materials.append(mat); o=D.objects.new(name,cu); COL.objects.link(o); o.matrix_world=ORG[-1]; return o
_fonts={}
def text(s,size,pos,mat,rot=(0,0,0),font=None,ext=.0,bev=0,align='CENTER'):
    cu=D.curves.new('t','FONT'); cu.body=s; cu.size=size; cu.align_x=align; cu.align_y='CENTER'; cu.extrude=ext; cu.bevel_depth=bev
    if font: 
        _fonts.setdefault(font,D.fonts.load(font)); cu.font=_fonts[font]
    cu.materials.append(mat); return put(cu,pos,(rot[0]+math.pi/2,rot[1],rot[2]))
def glb(name,pos,ry=0,size=1.,axis=2,k=None):
    """import once, then instance; `size` is the wanted extent along blender axis"""
    if name not in _cache:
        before=set(D.objects); bpy.ops.import_scene.gltf(filepath=S+f"m/{name.split('#')[0]}.glb"); new=[o for o in D.objects if o not in before]
        C.view_layer.update()
        ms=[o for o in new if o.type=='MESH']; pts=[o.matrix_world@Vector(c) for o in ms for c in o.bound_box]
        lo=Vector([min(p[i] for p in pts) for i in range(3)]); hi=Vector([max(p[i] for p in pts) for i in range(3)])
        col=D.collections.new(name); off=Matrix.Translation(-Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z)))
        for o in ms:
            mw=off@o.matrix_world; o.parent=None; o.animation_data_clear(); o.matrix_world=mw
            for c in o.users_collection: c.objects.unlink(o)
            col.objects.link(o)
        for o in new:
            if o not in ms: D.objects.remove(o)
        if '#' in name: # repaint: '#rrggbb' replaces the saturated body colour
            for m in {sl.material for o in ms for sl in o.material_slots if sl.material}:
                b=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None) if m.node_tree else None
                if not b: continue
                src=b.inputs['Base Color']; print('  mat',m.name,bool(src.links),[round(x,2) for x in src.default_value][:3])
                if 'paint' in m.name.lower() or (not src.links and src.default_value[0]>.25 and src.default_value[1]<.15):
                    for l in list(src.links): m.node_tree.links.remove(l)
                    src.default_value=srgb(int(name.split('#')[1],16))
        _cache[name]=(col,hi-lo); print(name,[round(x,3) for x in hi-lo])
    col,ext=_cache[name]; k=k or size/ext[axis]
    e=D.objects.new(name,None); e.instance_type='COLLECTION'; e.instance_collection=col; COL.objects.link(e)
    e.matrix_world=ORG[-1]@Matrix.Translation(P(pos))@Matrix.Rotation(ry,4,'Z')@Matrix.Scale(k,4); return e
def area(pos,size,power,col,rot=(0,0,0),shape='RECTANGLE',spread=math.pi):
    l=D.lights.new('a','AREA'); l.shape=shape; l.size=size[0]; l.size_y=size[1]; l.energy=power*globals()['LK']; l.color=srgb(col)[:3]; l.spread=spread
    o=put(l,pos,rot); o.visible_camera=False; return o
def spot(pos,tgt,power,col,ang=50,blend=.6,r=.04):
    l=D.lights.new('s','SPOT'); l.energy=power*globals()['LK']; l.color=srgb(col)[:3]; l.spot_size=math.radians(ang); l.spot_blend=blend; l.shadow_soft_size=r
    o=D.objects.new('s',l); COL.objects.link(o); a=ORG[-1]@P(pos); b=ORG[-1]@P(tgt); o.location=a; o.rotation_euler=(b-a).to_track_quat('-Z','Y').to_euler(); return o
def point(pos,power,col,r=.05):
    l=D.lights.new('p','POINT'); l.energy=power*globals()['LK']; l.color=srgb(col)[:3]; l.shadow_soft_size=r; return put(l,pos)
