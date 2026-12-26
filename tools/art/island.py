import sys, math, numpy as np
from vox import *
Q=sys.argv[1] if len(sys.argv)>1 else 'draft'
N=150; TOP=0
v=Vox(230,240,250,origin=(-40,-40,-135),seed=7)
X,Y,Z=v.X,v.Y,v.Z; r=v.r
# ---------- rock and earth: an upside-down pile of blocks
B=7
bx,by=(X//B)*B+B/2,(Y//B)*B+B/2; bz=(Z//B)*B+B/2
bn=v.blocknoise(B,3)
B2=14; big=v.blocknoise(B2,13)
cx,cy=74,72
d=np.maximum(np.abs(bx-cx),np.abs(by-cy))*.62+np.hypot(bx-cx,by-cy)*.38
depth=-bz
half=np.where(depth<26,82-depth*.42, 71*(1-((depth-26)/106).clip(0,1))**.92)
rough=np.clip(half/40,.25,1)
rock=(d+((bn-.5)*15+(big-.5)*22)*rough<half)&(Z<-6)&(Z>-131)
inside=(X>=0)&(X<N)&(Y>=0)&(Y<N)
rock&=inside|(Z<-30)&(d<72)
dirtline=-24-10*v.blocknoise(B,5)-4*np.sin(X/9.)-3*np.cos(Y/7.)
v.where(rock&(Z>=dirtline),['#8a4f28','#7a4422','#9a5c30','#6b3a1c'],.10)
stone=rock&(Z<dirtline)
v.where(stone,['#85828a','#7a777f','#928e94'],.05)
shade=.68+.38*v.blocknoise(B,9)+.32*v.blocknoise(B2,10)
v.c=np.where(stone[...,None],np.clip(v.c*shade[...,None],0,255),v.c).astype(np.uint8)
v.bricks(stone,B2,B,.66); fine=stone&(Z%3==0)&(v.blocknoise(B2,14)>.6); v.c=np.where(fine[...,None],(v.c*.84).astype(np.uint8),v.c)
# stones set in the earth, earth and moss in the stone
g=v.blocknoise(B,21); v.where(rock&(Z>=dirtline)&(Z<-12)&(g>.93),['#8b8a90','#76757b','#9a99a0'],.12)
v.where(stone&(g>.965)&(Z>-90),['#7a4422','#6b3a1c'],.12)
speck=r.random(v.shape)<.05; v.where(rock&(Z>=dirtline)&speck,['#5a2f15','#a8683a'],.05)
# ---------- soil edge and lawn
edge=inside&(Z>=-14)&(Z<0); wob=(2.2*np.sin(X/5.3+Y/8.1)+1.6*np.sin(Y/4.1)).astype(int)
v.where((X>=0+0*Z)&(X<N)&(Y>=0)&(Y<N)&(Z>=-14)&(Z<-4),['#8a4f28','#7a4422','#9a5c30','#6b3a1c'],.10)
drip=(np.abs((np.sin(X*1.7+Y*2.9)*43758.5)%1)*7).astype(int)
rim=(X<2)|(X>=N-2)|(Y<2)|(Y>=N-2)
v.where(inside&(Z<TOP)&((Z>=-5)|(rim&(Z>=-6-drip))),['#43801b','#4d8f20','#3a7217','#5a9f27'],.07)
top=inside&(Z==-1); v.where(top,['#5f9c27','#69a92e','#558f22','#74b435'],.05)
patch=v.noise(22,4)[:,:,:1]; v.where(top&(patch>.35),['#80b83a','#8fc044'],.05)
# ---------- pond and waterfall
v.clear(97,124,0,17,-6,0); v.box(97,124,0,17,-9,-3,['#2f8fd6','#3b9de0','#2580c6'],.05,WATER)
v.clear(97,124,0,3,-14,0)
n1=v.noise(5,8)
def falls(x0,x1,y0,y1,z0,z1):
    sl=v._box(x0,x1,y0,y1,z0,z1); q=np.random.default_rng(5); w=sl[0].stop-sl[0].start; h=sl[2].stop-sl[2].start
    base=q.random(w)*.35; streak=gaussian_filter(q.standard_normal((w,h)),(.5,7)); streak/=streak.std()
    foam=gaussian_filter(q.standard_normal((w,h)),(.9,1.8)); foam/=foam.std()
    for i in range(w):
        for k in range(h):
            t=base[i]+.42+.2*streak[i,k]+(.4 if foam[i,k]>1.5 else 0)+.35*max(0,1-k/12)
            col='#eefaff' if t>1.02 else '#a9dcf7' if t>.88 else '#58ade6' if t>.66 else '#2f86cc' if t>.42 else '#1f6fb5'
            v.m[sl[0].start+i,sl[1],sl[2].start+k]=WATER; v.c[sl[0].start+i,sl[1],sl[2].start+k]=np.clip(rgb(col)*q.normal(1,.03),0,255)
falls(97,124,-4,1,-70,-2); v.box(97,124,-3,4,-3,-1,['#7cc8f2','#bfe7fb','#e9f8ff','#4aa9e6'],.03,WATER)
v.box(97,124,-1,3,-9,-3,['#4aa9e6','#2b86cf'],.03,WATER)
# rocks round the pond
def rockpile(x,y,w,dp,h):
    v.box(x,x+w,y,y+dp,-4,h,['#8b8a90','#7c7b81','#97969c'],.05); m=(X>=x)&(X<x+w)&(Y>=y)&(Y<y+dp)&(Z>=-4)&(Z<h); v.bricks(m,6,5,.75)
for a in [(124,0,8,8,5),(118,15,9,8,6),(108,17,9,6,3),(125,8,7,8,8),(92,4,5,8,2),(92,12,6,6,4)]: rockpile(*a)
# ---------- stairs down the front
v.clear(66,84,-10,21,-34,3); v.where((X>=66)&(X<84)&(Y>=-4)&(Y<26)&(Z<-30)&(Z>-36-(Y+4)*1.1-6*v.blocknoise(6,77)),['#8a4f28','#7a4422','#9a5c30'],.1)
for i in range(7):
    z=-1-i*5; y=17-i*4; v.box(66,84,y,24,z-5,z,['#8d8783','#827c78','#98918c'],.05); v.box(66,84,y,y+1,z-1,z,['#b5aeaa'],.04); v.box(66,84,y,y+1,z-5,z-4,['#5f5a58'],.04)
# ---------- cabin
HX0,HX1,HY0,HY1=70,130,95,139; W=28
v.box(HX0-1,HX1+1,HY0-1,HY1+1,0,6,['#7b7a80','#6c6b71','#8c8b91'],.08); m=(X>=HX0-1)&(X<HX1+1)&(Y>=HY0-1)&(Y<HY1+1)&(Z>=0)&(Z<6); v.bricks(m,5,3,.7)
wood=['#a5672c','#99602a','#b07233']
v.box(HX0,HX1,HY0,HY1,6,6+W,wood,.05)
mid=(HX0+HX1)/2
def roofz(x): return 6+W+27-np.abs(x-mid)*.86
gable=(X>=HX0)&(X<HX1)&(Y>=HY0)&(Y<HY1)&(Z>=6+W)&(Z<roofz(X)-2); v.where(gable,wood,.05)
walls=(X>=HX0)&(X<HX1)&(Y>=HY0)&(Y<HY1)&(Z>=6)&(v.m==SOLID)
v.c=np.where((walls&((Z%4)==0))[...,None],(v.c*.66).astype(np.uint8),v.c)
for x in (HX0-1,HX1-4): 
    for y in (HY0-1,HY1-4): v.box(x,x+5,y,y+5,0,6+W,['#6e4119','#633a16','#7a4a1e'],.08)
v.box(HX0,HX1,HY0-1,HY0+1,6+W-2,6+W+1,['#6e4119','#7a4a1e'],.08)
# roof: stepped planks with overhang
OV=8
for y in range(HY0-7,HY1+6):
    for x in range(HX0-OV,HX1+OV):
        z=int(roofz(x+.5)); st=((abs(x+.5-mid))//5)%1
        band=int(abs(x+.5-mid)//5); lift=1 if (abs(x+.5-mid)%5)<2 else 0
        base=rgb(['#7a4c22','#6b411c','#855529','#72471f'][(band*7+(y+band*5)//13)%4])*r.normal(1,.05)*(.55 if (abs(x+.5-mid)%5)>=4 else .82 if (abs(x+.5-mid)%5)>=3 else 1)
        i,j=x-v.o[0],y-v.o[1]; k0,k1=z-3-v.o[2],z+1+lift-v.o[2]
        v.m[i,j,k0:k1]=SOLID; v.c[i,j,k0:k1]=np.clip(base*(.6 if y in (HY0-7,) and False else 1),0,255)
        if (y+band*4)%9==0: v.c[i,j,k0:k1]=(v.c[i,j,k0:k1]*.72).astype(np.uint8)
for y0 in (HY0-8,):  # bargeboard
    for x in range(HX0-OV,HX1+OV):
        z=int(roofz(x+.5)); v.box(x,x+1,y0,y0+2,z-4,z+2,['#8a5a2b','#7d5026'],.07)
v.box(mid-2,mid+2,HY0-8,HY1+7,int(roofz(mid))-1,int(roofz(mid))+3,['#7d5026','#6b431f'],.08)
# windows, door, porch
glass=['#ff9a1f','#ffae33','#f98412','#ffc04d']
def win_front(x0,x1,z0,z1):
    v.box(x0-2,x1+2,HY0-2,HY0,z0-2,z1+2,['#6e4119'],.08); v.box(x0,x1,HY0-2,HY0-1,z0,z1,glass,.05,GLOW); v.clear(x0,x1,HY0-2,HY0-1,z0,z1); v.box(x0,x1,HY0-1,HY0,z0,z1,glass,.05,GLOW)
    c=(x0+x1)//2; v.box(c,c+1,HY0-2,HY0-1,z0,z1,'#5b3512'); v.box(x0,x1,HY0-2,HY0-1,(z0+z1)//2,(z0+z1)//2+1,'#5b3512')
def flowers_box(x0,x1,y0,y1,z):
    v.box(x0,x1,y0,y1,z-3,z,['#7a3f1a','#8a4a20'],.08); 
    for x in range(int(x0),int(x1)):
        for y in range(int(y0),int(y1)):
            h=r.integers(1,4); v.box(x,x+1,y,y+1,z,z+h,['#3d8f24','#57a62c'],.1)
            if r.random()<.45: v.box(x,x+1,y,y+1,z+h,z+h+1,[['#e63a34','#ff6b5a','#ffffff','#ffd23f'][r.integers(0,4)]],.03)
win_front(75,84,16,28); win_front(112,123,15,28)
flowers_box(110,125,HY0-6,HY0-2,14)
v.box(93,106,HY0-2,HY0,8,29,['#6e4119'],.07); v.box(95,104,HY0-3,HY0-1,8,27,['#9a5a22','#8d5220'],.05); 
for x in (98,101): v.box(x,x+1,HY0-3,HY0-2,8,27,'#6f4018')
v.box(97,102,HY0-4,HY0-2,20,24,glass,.05,GLOW); v.box(102,103,HY0-4,HY0-3,15,17,'#f3d27a')
# left side window (faces -x)
y0,y1=106,121; v.box(HX0-2,HX0,y0-2,y1+2,13,30,['#6e4119'],.08); v.clear(HX0-2,HX0-1,y0,y1,15,28); v.box(HX0-1,HX0,y0,y1,15,28,glass,.05,GLOW)
for y in (110,113,116): v.box(HX0-2,HX0-1,y,y+1,15,28,'#5b3512')
for z in (19,24): v.box(HX0-2,HX0-1,y0,y1,z,z+1,'#5b3512')
flowers_box(HX0-7,HX0-2,y0-2,y1+2,13)
# attic window
v.box(96,104,HY0-2,HY0,42,51,['#6e4119'],.08); v.box(98,102,HY0-2,HY0-1,44,49,['#5a3a20'],.05)
# porch deck and steps
v.box(71,129,82,95,0,3,['#7c7b81','#6c6b71'],.08); v.box(70,130,81,95,3,6,['#c07c33','#b57430','#cb863a'],.05); 
for x in range(70,130,5): v.box(x,x+1,81,95,5,6,'#8d561f')
v.box(92,108,77,81,0,4,['#b57430','#a86a2a'],.05); v.box(92,108,73,77,0,2,['#908e94','#807e84'],.05)
for x in (72,124): v.box(x,x+4,83,87,6,36,['#6e4119','#7a4a1e'],.08)
v.box(70,130,82,86,33,36,['#6e4119','#7a4a1e'],.08)
# hanging lantern
v.box(89,90,86,87,28,34,'#3a3a3e'); v.box(87,92,84,89,22,28,['#ffb53a','#ff9f25'],.04,GLOW); v.box(86,93,83,90,28,30,'#3a3a3e'); v.box(87,92,84,89,21,22,'#3a3a3e')
# chimney and smoke
v.box(117,131,118,131,20,70,['#83828a','#74737a','#929199'],.09); m=(X>=117)&(X<131)&(Y>=118)&(Y<131)&(Z>=20)&(Z<70); v.bricks(m,5,4,.68)
v.box(115,133,116,133,67,71,['#8f8e95','#7f7e85'],.07); v.box(120,128,121,128,70,72,'#2c2c30')
def cloud(cx,cy,cz,w,h,cols=('#c3cad6','#d5dbe4','#e4e8ee','#eef1f5'),n=7,seed=0,V=None):
    V=V or v; q=np.random.default_rng(seed)
    for i in range(n):
        t=(i/(n-1)-.5)*2; rr=h*(1-.65*abs(t))*q.uniform(.7,1.15)+1.5
        V.leaves(cx+t*w*.77,cy-t*w*.64,cz+rr*.35,rr,cols=cols,sq=.7,cell=3,hole=0)
for i,(a,b,c,s) in enumerate([(124,124,78,2.0),(126,122,82,2.6),(129,120,87,2.9),(134,116,90,2.4)]): v.ball(a,b,c,s,['#f1f1f3','#e2e2e6','#ffffff'],.02,rough=.6,sq=.8)
# ---------- trees
bark=['#6b3f1c','#7a4a22','#5c3416','#85532a']
def trunk(x,y,h,w):
    for z in range(-1,h):
        k=w*(1+.55*max(0,1-z/6.)); v.box(x-k/2,x+k/2,y-k/2,y+k/2,z,z+1,bark,.10)
    for i in range(int(w)): v.c[int(x-w/2+i)-v.o[0], :, :]=v.c[int(x-w/2+i)-v.o[0], :, :]
rx,ry=.771,-.637
tx,ty=61,143
trunk(tx,ty,58,10)
v.line((tx,ty,36),(tx-14*rx,ty-14*ry,54),2,bark); v.line((tx,ty,38),(tx+14*rx,ty+14*ry,58),2,bark)
for sx,z,rad,dp in [(-23,49,18,0),(-2,60,15,-10),(-20,72,12,4),(0,84,18,0),(20,68,16,-2),(33,66,10,2),(8,70,15,8),(-10,62,15,10),(-33,56,10,4),(14,56,11,-6)]:
    v.leaves(tx+sx*rx+dp*.6,ty+sx*ry+dp*.7,z+3,rad*.98,cols=('#1f500e','#2f6a13','#417f19','#549620','#69ab2a'),cell=2)
trunk(143,92,20,6)
for sx,z,rad,dp in [(0,28,12,0),(-9,24,9,0),(9,24,9,2),(0,37,9,0),(0,25,11,-6)]: v.leaves(143+sx*rx+dp*.6,92+sx*ry+dp*.7,z,rad,cols=('#2f6614','#417d1a','#589522','#71aa2d','#86b838'),cell=2)
trunk(143,51,10,4)
for sx,z,rad in [(0,15,6.5),(-4,13,5),(4,14,5),(0,20,4.5)]: v.leaves(143+sx*rx,51+sx*ry,z,rad,cols=('#2c6415','#3f7f1c','#549624','#6aa92e'),cell=2)
dark=('#17450f','#205614','#2a6719','#37791f')
for x,y,z,rad in [(44,141,7,10),(54,134,6,8),(35,144,4,6),(134,132,5,8),(140,120,5,7),(43,28,3,6),(47,24,2,4)]: v.leaves(x,y,z,rad,cols=dark)
# ---------- garden
petals=[('#e63a34','#ff5b4d'),('#ffd23f','#ffbe1a'),('#ffffff','#fff3f3'),('#4f7ff0','#6c97ff'),('#ff8fb0','#ff7aa0')]
def free(x,y): return 0<=x<N and 0<=y<N and v.m[int(x)-v.o[0],int(y)-v.o[1],1-v.o[2]]==0 and not(64<x<86 and y<22) and not(95<x<126 and y<18)
def tuft(x,y,h):
    for i in range(int(h*1.3)+2):
        a,b=x+r.integers(-3,4),y+r.integers(-3,4)
        if free(a,b): v.box(a,a+1,b,b+1,0,r.integers(2,h+2),['#4f9222','#6cac30','#3f7d1b','#86c044'],.06)
def flower(x,y,h,k):
    if not free(x,y): return
    v.box(x,x+1,y,y+1,0,h,['#4b9a22'],.05); p=list(petals[k]); 
    for a,b,c in ((0,0,1),(1,0,0),(-1,0,0),(0,1,0),(0,-1,0)): v.box(x+a,x+a+1,y+b,y+b+1,h+c-1,h+c,p,.03)
    v.box(x,x+1,y,y+1,h,h+1,['#ffd23f' if k!=1 else '#d9822b'],.02)
def path(x,y): return (64<x<86 and y<22) or abs(x-(76+(y-10)*.36))<9 and y<78
for _ in range(95):
    e=r.random(); x,y=(r.integers(1,8),r.integers(2,148)) if e<.32 else (r.integers(2,148),r.integers(1,8)) if e<.62 else (r.integers(3,147),r.integers(3,147))
    if not path(x,y): tuft(x,y,r.integers(3,8))
for _ in range(46):
    x,y=r.integers(3,66),r.integers(3,146)
    if r.random()<.25: x,y=r.integers(86,146),r.integers(20,72)
    if not path(x,y): flower(x,y,r.integers(3,7),r.integers(0,5))
def fence(a,b,h=9,step=11):
    a,b=np.array(a,float),np.array(b,float); L=np.hypot(*(b-a)); n=int(L//step)
    for i in range(n+1):
        p=a+(b-a)*i/n; v.box(p[0]-1,p[0]+2,p[1]-1,p[1]+2,0,h+2,['#8a5426','#7a4a20','#96602e'],.08)
    for z in (3,7): v.line((*a,z),(*b,z),1,['#a0682f','#8f5b29'],.08)
fence((12,72),(20,136)); fence((126,30),(144,34),8,9)
def planter(x0,x1,y0,y1,h,density=.5,ks=(0,1,2,0)):
    v.box(x0,x1,y0,y1,0,h,['#7a4a20','#8a5426'],.08); v.box(x0+1,x1-1,y0+1,y1-1,h-1,h,['#4a2a12'],.1)
    for x in range(x0+1,x1-1):
        for y in range(y0+1,y1-1):
            if r.random()<.8: 
                q=r.integers(1,5); v.box(x,x+1,y,y+1,h,h+q,['#2f7d1c','#3f9324','#55a92c'],.1)
                if r.random()<density*.35: k=ks[r.integers(0,len(ks))]; v.box(x-1,x+1,y-1,y+1,h+q,h+q+2,list(petals[k]),.03)
planter(24,42,66,92,4,.38,(0,1,2,3,0)); planter(34,48,112,132,3,.05); planter(60,68,84,93,5,.1)
def crate(x,y,w,h):
    v.box(x,x+w,y,y+w,0,h,['#8a5426','#7a4a20'],.07); 
    for q in (0,w-1): v.box(x+q,x+q+1,y-1,y+w,0,h,'#5b3512'); v.box(x-1,x+w,y+q,y+q+1,0,h,'#5b3512')
    v.box(x-1,x+w,y-1,y+w,h-1,h+1,['#9a6230','#6b4019'],.07); v.box(x-1,x+w,y-1,y+w,h//2,h//2+1,'#5b3512')
crate(56,120,9,9); crate(76,68,11,9); v.clear(78,85,70,77,8,10); 
for i in range(26): x,y=77+r.integers(0,9),69+r.integers(0,9); v.box(x,x+1,y,y+1,9,9+r.integers(2,6),['#4aa52a','#69bd35'],.08)
crate(119,68,10,9)
for i,(a,b) in enumerate([(0,0),(5,0),(10,0),(2.5,4.4),(7.5,4.4)]):
    for x in range(-3,4):
        for z in range(-3,4):
            if x*x+z*z<=7: v.box(104+a+x,105+a+x,66,78,3+b+z,4+b+z,['#6b3f1c','#7a4a22'],.08); v.box(104+a+x,105+a+x,66,67,3+b+z,4+b+z,['#d9a866'] if (x*x+z*z)%4<2 else ['#b98146'],.04)
v.box(132,143,58,62,5,7,['#a0682f'],.07); v.box(133,135,59,61,0,5,'#7a4a20'); v.box(140,142,59,61,0,5,'#7a4a20')
# stepping stones
for i,y in enumerate(range(24,76,7)):
    for off in (-5,4):
        x=76+(y-10)*.36+off+r.integers(-1,2); yy=y+r.integers(-1,2)+(3 if off>0 else 0); w,q=r.integers(6,9),r.integers(4,6)
        v.box(x-w/2,x+w/2,yy,yy+q,0,1,['#b3aca4','#a29b94','#c2bbb2'],.05)
# lamp post
lx,ly=103,38
v.box(lx-3,lx+4,ly-3,ly+4,0,3,['#6b4019','#7a4a20'],.08); v.box(lx-1,lx+2,ly-1,ly+2,3,15,['#6b4019','#7a4a20'],.08)
v.box(lx-3,lx+4,ly-3,ly+4,15,16,'#38383c'); v.box(lx-2,lx+3,ly-2,ly+3,16,22,['#ffbf52','#ffab33'],.04,GLOW)
for a in (-3,3):
    for b in (-3,3): v.box(lx+a,lx+a+1,ly+b,ly+b+1,16,22,'#38383c')
v.box(lx-4,lx+5,ly-4,ly+5,22,24,'#43434a'); v.box(lx-2,lx+3,ly-2,ly+3,24,26,'#43434a'); v.box(lx,lx+1,ly,ly+1,26,29,'#43434a')
# ---------- vines, hanging roots
def vine(x,y,z,L,face):
    for i in range(L):
        for _ in range(3):
            a,b=(x-1-r.integers(0,2),y+r.integers(-2,3)) if face=='x' else (x+r.integers(-2,3),y-1-r.integers(0,2))
            v.box(a,a+1,b,b+1,z-i,z-i+1,['#4b9a22','#6bb530','#3b8420'],.1)
def surf(face,u,z):
    line=v.m[:,u-v.o[1],z-v.o[2]] if face=='x' else v.m[u-v.o[0],:,z-v.o[2]]
    k=np.argmax(line>0); return k+(v.o[0] if face=='x' else v.o[1]) if line.any() else None
for face,u,z,L in [('x',40,-6,14),('x',98,-10,10),('x',70,-44,20),('x',112,-40,26),('x',55,-70,22),('x',85,-78,14),('y',30,-6,8),('y',88,-26,20),('y',134,-4,20),('y',143,-6,12),('y',30,-58,18),('y',52,-66,24),('y',70,-88,18),('x',28,-96,14),('y',95,-10,8)]:
    p=surf(face,u,z)
    if p is not None: vine(p,u,z,L,'x') if face=='x' else vine(u,p,z,L,'y')
# moss caps on ledges below
under=(v.m==SOLID)&(Z<-34); above=np.zeros_like(v.m); above[:,:,:-1]=v.m[:,:,1:]
v.where(under&(above==0)&(v.blocknoise(B,33)>.78),['#4b8f24','#5ba32a','#3f7f20'],.1)
# ---------- mist where the water lands, small clouds, floating bits
mist=('#bcd6e8','#d4e5f0','#e6eff5','#f1f5f8')
for i,(a,b,c,w,h) in enumerate([(113,-6,-74,17,9),(98,-9,-84,16,9),(126,-2,-66,13,8),(84,-6,-90,12,6),(134,2,-76,11,5)]): cloud(a,b,c,w,h,mist,8,40+i)
for a,b,c,q in [(110,-6,-70,7),(104,-7,-79,6),(120,-4,-73,6)]: v.ball(a,b,c,q,['#9fd8f7','#5db4ea','#d9f1fd'],.04,WATER,sq=.5,rough=1.3)
print('voxels',int((v.m>0).sum()))
if __name__=='__main__':
    s=reset(); ob=to_mesh(v,'island',cull=(0,2))
    c=Vox(60,60,40,origin=(0,0,0),seed=3)
    def cl(V,cx,cy,cz,w,h,seed): cloud(cx,cy,cz,w,h,n=8,seed=seed,V=V)
    cl(c,30,30,14,16,10,2); to_mesh(c,'cloudL',offset=(-27,112,22),cull=(0,2))
    c2=Vox(60,60,40,seed=4); cl(c2,30,30,14,12,6,5); to_mesh(c2,'cloudB',offset=(-52,58,-102),cull=(0,2))
    c3=Vox(60,60,30,seed=5); cl(c3,30,30,10,9,3.4,6); to_mesh(c3,'cloudR',offset=(136,14,22),cull=(0,2))
    c4=Vox(12,12,12,seed=6); c4.box(2,7,2,7,2,8,['#8b8a90','#9a99a0'],.05); to_mesh(c4,'bit1',offset=(-20,122,4)); to_mesh(c4,'bit2',offset=(-34,92,-50))
    light((.62,.36,-.72),strength=3.7,color=(1,.90,.74),angle=2,sky_strength=.62)
    lamp((97,74,20),9000); lamp((lx+.5,ly-9,20),6000); lamp((60,113,22),9000); lamp((117,84,22),7000)
    camera((75,75,-9),(.637,.771),math.radians(18.5),1500,math.radians(10.25),shift=(.004,-.016))
    if Q=='draft': render('/home/claude/art/island_draft.png',540,600,24)
    else: render('/home/claude/art/island_full.png',1440,1600,int(Q))
