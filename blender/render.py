import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from shoot import *; from shoot import ST
OUT="full-day" if DAY else "full"; os.makedirs(S+OUT,exist_ok=True)
g=ST.build(); cam=setup(1600,900,40); K=30
def inv(e):
    lo,hi=0.,1.
    for _ in range(40):
        m=(lo+hi)/2
        if m*m*m*(m*(m*6-15)+10)<e: lo=m
        else: hi=m
    return lo
shoot(cam,*g,[float(i) for i in range(7)],S+OUT+'/h%s.png',list(range(7)))
SC.render.resolution_x,SC.render.resolution_y=1120,630; SC.cycles.samples=18
order=sorted(range(1,K),key=lambda k:(k%2,k%4,k))  # even steps first: usable early
for ks in([k for k in order if k%2==0],[k for k in order if k%2]):
    for a in range(6): shoot(cam,*g,[a+inv(k/K) for k in ks],S+OUT+'/t%d-%%s.png'%a,['%02d'%k for k in ks])
print('ALL DONE',flush=True)
