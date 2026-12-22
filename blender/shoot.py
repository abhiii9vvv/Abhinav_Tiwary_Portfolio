import os,sys,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from stage import *; import stage as ST
D2=math.pi/180; NT=24
# target, yaw, pitch, distance, fstop, focus point
SH=[((0,10.7,0),36,3,54,9,None),((-1.5,B(4)+1.25,-.9),27,8,9.6,1.6,(-3.2,B(4)+1,0)),((-.3,B(3)+1.4,-.9),16,6,9.6,1.6,(0,B(3)+1.2,.7)),((0,B(2)+1.3,-.9),20,8,9.8,1.6,(0,B(2)+1,-.3)),((.2,B(1)+1.35,-1),30,8,10,1.8,(1,B(1)+1.2,-1)),((-.3,B(0)+1.45,-1),17,6,9.8,1.6,(-.5,B(0)+1.1,-.4)),((0,10.9,0),46,7,55,9,None)]
def nearest(p): p=Vector(p); return min(range(len(PATH)),key=lambda i:(PATH[i]-p).length)
N=len(PATH)-1
STOP=[0,12,nearest((.75,B(3)+1.12,z4)),nearest((0,B(2)+2.72,z4-1.6)),nearest((.9,B(1)+2.58,z4-1.6)),N,N]
def setup(w,h,spp):
    r=SC.render; r.engine='CYCLES'; c=SC.cycles; c.device='CPU'; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True
    try: c.denoiser='OPENIMAGEDENOISE'
    except Exception as e: print('denoiser',e)
    c.max_bounces=7; c.diffuse_bounces=2; c.glossy_bounces=4; c.transmission_bounces=5; c.transparent_max_bounces=12; c.sample_clamp_indirect=4; c.caustics_reflective=c.caustics_refractive=False; c.blur_glossy=.6; c.use_light_tree=True
    r.resolution_x,r.resolution_y=w,h; r.use_persistent_data=True; r.image_settings.file_format='PNG'
    SC.view_settings.view_transform='AgX'
    for l in('AgX - Medium High Contrast','AgX - Punchy'):
        try: SC.view_settings.look=l; break
        except Exception: pass
    SC.view_settings.exposure=-.8 if DAY else .25
    cam=D.cameras.new('c'); cam.lens=38; cam.sensor_width=36; cam.shift_x=-.15; cam.dof.use_dof=True; cam.clip_end=600; o=D.objects.new('c',cam); COL.objects.link(o); SC.camera=o; return o
def pose(cam,trail,can,p):
    a=min(int(p),5); f=p-a
    rooms=['','studio','api','calls','cloud','ops','']
    for k,n_ in enumerate(rooms[1:6],1):
        if n_ in ST.PARTS: ST.PARTS[n_].hide_render = not(a in(0,5) and 0<f or p in(0,6) or abs(p-k)<=1.01) if p not in(1,5) else abs(p-k)>1.01
    if 'roof' in ST.PARTS: ST.PARTS['roof'].hide_render=1.4<p<=5
    f=p-a; e=f*f*f*(f*(f*6-15)+10); A,B_=SH[a],SH[a+1]; L=lambda x,y:x+(y-x)*e
    t=Vector([L(x,y) for x,y in zip(A[0],B_[0])]); yaw=L(A[1],B_[1])*D2; pit=L(A[2],B_[2])*D2; d=math.exp(L(math.log(A[3]),math.log(B_[3])))
    pos=t+Vector((math.sin(yaw)*math.cos(pit),math.sin(pit),math.cos(yaw)*math.cos(pit)))*d
    cam.location=P(pos); cam.rotation_euler=(P(t)-P(pos)).to_track_quat('-Z','Y').to_euler()
    fa=A[5] or t; fb=B_[5] or t; fp=Vector(fa).lerp(Vector(fb),e); fw=(P(t)-P(pos)).normalized(); cam.data.dof.focus_distance=(P(fp)-P(pos)).dot(fw); cam.data.dof.aperture_fstop=math.exp(L(math.log(A[4]),math.log(B_[4])))/3
    u=STOP[a]+(STOP[a+1]-STOP[a])*e; i=min(int(u),N-1); q=PATH[i].lerp(PATH[i+1],u-i); dr=P(PATH[min(i+4,N)])-P(PATH[max(i-4,0)])
    can.location=P(q); can.rotation_mode='QUATERNION'; can.rotation_quaternion=dr.to_track_quat('Z','Y'); trail.data.bevel_factor_end=max(.0001,u/N); trail.data.bevel_factor_mapping_end='SPLINE'
def shoot(cam,trail,can,ps,out,names=None):
    for i,p in enumerate(ps):
        pose(cam,trail,can,p); fn=out%(names[i] if names else i)
        if os.path.exists(fn): continue
        SC.render.filepath=fn[:-4]+'.tmp.png'; t=time.time(); bpy.ops.render.render(write_still=True); os.rename(fn[:-4]+'.tmp.png',fn); print('FRAME',fn[-12:],round(time.time()-t,1),flush=True)
