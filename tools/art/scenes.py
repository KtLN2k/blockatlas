import sys
from kit import *
which=sys.argv[1]; SP=int(sys.argv[2]) if len(sys.argv)>2 else 16; K=float(sys.argv[3]) if len(sys.argv)>3 else .5
s=reset()
def out(w,h,name=None): render(f'/home/claude/art/raw_{which}.png',int(w*K),int(h*K),SP)
def comp(stops,sun=None,**k):
    from PIL import Image; sz=Image.open(f'/home/claude/art/raw_{which}.png').size; compose(f'/home/claude/art/raw_{which}.png',f'/home/claude/art/scene_{which}.png',stops,sz,sun,**k)
if which=='maker':
    # an original character: a young mapmaker in a yellow raincoat, with a grey heron
    v=Vox(420,300,240,origin=(-210,0,-12),seed=51); q=v.r
    hf=np.round(3+3*np.sin(h2(v,lambda x,y:x/45+y/60))+h2(v,lambda x,y:np.clip((y-120)/9,0,14))).astype(int); lake=h2(v,lambda x,y:((x-70)/95)**2+((y-128)/30)**2<1); hf=np.where(lake,-4,hf); ground(v,hf); sea(v,1,lake[:,:,None]&(v.m==0),('#4a9fdc','#5fb0e6','#3d90cd'),.01)
    # castle
    wl=['#c3cad6','#b5bdcb','#d0d6e0']; rf=('#6f87b0','#6079a3','#8197bd'); z=at(v,hf,20,215)
    v.box(-52,112,205,250,z-6,z+46,wl,.05); v.bricks((v.X>=-52)&(v.X<112)&(v.Y==205)&(v.Z<z+46)&(v.m>0),9,5,.9)
    for a in range(-52,112,7): v.box(a,a+4,204,208,z+46,z+51,wl,.05)
    for x,y,r,h,rh in ((-52,205,12,66,34),(112,205,12,60,34),(4,215,11,92,46),(56,215,11,86,44),(30,232,15,122,60),(-22,226,9,78,38),(84,228,9,74,36)): tower(v,x,y,z,r,h,wl,rf,rh,'#5b6b8a',sq=False,lit=.35)
    v.box(18,44,203,206,z,z+30,['#8a93a6'],.05); v.box(21,41,202,205,z,z+26,['#6b4a2e','#5c3e26'],.07); 
    for x in range(-40,110,17): 
        if not 12<x<48: v.box(x,x+4,203,205,z+18,z+30,['#ffb648'] if q.random()<.5 else ['#5b6b8a'],.04,GLOW if q.random()<.4 else SOLID)
    for x,c in ((4,'#e8902e'),(56,'#e8902e'),(30,'#4f9a3a')): 
        for k in range(12): v.box(x,x+12-k%5,214,215,z+142+k-(0 if x!=30 else -45)-6*(x==56),z+143+k-(0 if x!=30 else -45)-6*(x==56),[c],.04)
    for _ in range(60):
        x,y=q.integers(-205,205),q.integers(150,290)
        if (-70<x<130 and 195<y) or lake[x+210,y] : continue
        z1=at(v,hf,x,y); (pine if q.random()<.45 else tree)(v,x,y,z1,q.uniform(.8,1.5))
    for x,y,k in ((-190,96,2.4),(-168,150,1.9),(196,110,2.2),(176,150,1.7)): tree(v,x,y,at(v,hf,x,y),k,LEAF1)
    # workbench with a map
    gz=lambda x,y: at(v,hf,x,y); X0,Y0=-44,44; g=gz(X0,Y0); wd=['#a8713a','#9a6430','#b57d43']
    v.box(X0-34,X0+38,Y0-14,Y0+16,g+26,g+30,wd,.06); 
    for x in range(X0-34,X0+38,9): v.box(x,x+1,Y0-14,Y0+16,g+29,g+30,'#7a4a20')
    for a in (X0-32,X0+32): 
        for b in (Y0-12,Y0+11): v.box(a,a+5,b,b+4,g-3,g+26,['#7a4a20','#6b3f1c'],.07)
    v.box(X0-32,X0+37,Y0,Y0+3,g+9,g+12,['#7a4a20'],.07)
    v.box(X0-26,X0+26,Y0-12,Y0+13,g+30,g+31,['#fbf3dd','#f5ebcf'],.015)
    MX=v._box(X0-26,X0+26,Y0-12,Y0+13,g+30,g+31); xs=v.X[MX[0],0,0]; ys=v.Y[0,MX[1],0]; xx,yy=np.meshgrid(xs,ys,indexing='ij'); land=(np.sin(xx/6.5)+np.cos(yy/4.5+xx/11.)>.35)&(abs(xx-X0)<23)&(abs(yy-Y0)<10); v.c[MX]=np.where(land[:,:,None,None],rgb('#7dbb4e'),np.where(((abs(xx-X0)<23)&(abs(yy-Y0)<10))[:,:,None,None],rgb('#a8daf2'),v.c[MX])).astype(np.uint8)
    for a,b in ((-14,3),(9,-4)): v.box(X0+a,X0+a+1,Y0+b,Y0+b+1,g+31,g+36,'#7a4a22'); v.ball(X0+a,Y0+b,g+38,2.6,['#f28a1f','#ff9d38'],.03)
    # a little model house on the table
    house(v,X0+27,Y0-4,g+30+6,9,8,6,6,'#f3d9ae',('#b5522c','#a34624'),'x',cols=1,door=False,ov=1); v.box(X0+27,X0+36,Y0-4,Y0+4,g+30,g+36,['#f3d9ae'],.03)
    v.box(X0-33,X0-29,Y0-3,Y0+1,g+30,g+36,['#c8402f'],.04)
    # the mapmaker stands behind the bench, holding a pencil
    px,py=X0-4,Y0+27; g2=gz(px,py); coat=['#f4b81e','#eeb015','#f8c232']; skin=['#c98a5e','#c4845a']; hair=['#7c2f1a','#8a3720','#6c2815']
    v.box(px-8,px-1,py-4,py+4,g2-2,g2+10,['#2f6d6a','#2a625f'],.05); v.box(px+1,px+8,py-4,py+4,g2-2,g2+10,['#2f6d6a','#2a625f'],.05)
    for k in range(34): w=11-(k*.09); v.box(px-w,px+w,py-7,py+7,g2+10+k,g2+11+k,coat,.035)
    v.box(px-1,px+1,py-8,py-6,g2+12,g2+42,'#d39a10'); 
    for k in (18,26,34): v.box(px+2,px+4,py-8,py-7,g2+k,g2+k+2,'#7a4a20')
    v.line((px-13,py,g2+38),(px-17,py-13,g2+31),3.2,coat,.035); v.ball(px-17,py-16,g2+31,3.2,skin,.02); v.line((px+13,py,g2+38),(px+17,py-12,g2+36),3.2,coat,.035); v.ball(px+17,py-15,g2+36,3.2,skin,.02); v.line((px+17,py-18,g2+33),(px+20,py-15,g2+46),1,['#2f79c2'],.03)
    v.box(px-13,px+13,py-10,py+10,g2+44,g2+48,['#3f9a8c','#378b7e'],.04)
    hz=g2+48; v.ball(px,py,hz+13,14,skin,.015,sq=.95,power=3.4); v.ball(px,py+3,hz+16,15.2,hair,.06,sq=.95,power=3.2); sl=v._box(px-12,px+12,py-14,py-6,hz+2,hz+19); v.fill(sl,skin,.015,SOLID,(v.Y[:,sl[1],:]>=py-13)&(v.Y[:,sl[1],:]<py-6)); v.box(px-12,px+12,py-15,py-13,hz+18,hz+23,hair,.06); v.box(px-12,px-6,py-15,py-13,hz+15,hz+19,hair,.06)
    for a in (-6,5): v.box(px+a-1,px+a+2,py-15,py-13,hz+9,hz+14,'#2b1a14'); v.box(px+a+1,px+a+2,py-15,py-13,hz+12,hz+14,'#ffffff')
    v.box(px-4,px+5,py-15,py-13,hz+4,hz+5,'#8a3d2c'); v.box(px-6,px-4,py-15,py-13,hz+5,hz+6,'#8a3d2c'); v.box(px+5,px+7,py-15,py-13,hz+5,hz+6,'#8a3d2c'); v.box(px-10,px-7,py-14,py-13,hz+6,hz+8,'#dd8f72'); v.box(px+8,px+11,py-14,py-13,hz+6,hz+8,'#dd8f72')
    for a in (-17,16): v.ball(px+a,py+2,hz+9,4.6,hair,.06); v.ball(px+a,py+2,hz+2,3.6,hair,.06); v.box(px+a-3,px+a+4,py-1,py+5,hz+5,hz+7,['#3f9a8c'],.03)
    v.ball(px,py+1,hz+28,14.5,['#f4b81e','#eeb015'],.03,sq=.42); v.box(px-18,px+19,py-16,py+16,hz+24,hz+26,['#eeb015','#e6a60e'],.03)
    # heron
    hx,hy=X0+58,Y0+4; g3=gz(hx,hy); gr=['#8fa3b8','#8197ad','#9db0c3']
    for a in (-3,3): v.box(hx+a,hx+a+1,hy,hy+1,g3,g3+20,'#d9822b'); v.box(hx+a-3,hx+a+2,hy-3,hy+1,g3,g3+1,'#d9822b')
    v.ball(hx+2,hy,g3+27,10,gr,.05,sq=.72); v.box(hx+9,hx+20,hy-4,hy+4,g3+24,g3+29,['#5f7389','#54687e'],.05); 
    for k in range(24): o=5*math.sin(k/24*5.2); v.box(hx-8-o*.8-2,hx-8-o*.8+3,hy-2,hy+3,g3+30+k,g3+31+k,['#dfe6ee','#eef2f6'],.02)
    v.ball(hx-7,hy,g3+56,5,['#eef2f6','#ffffff'],.02,sq=.85); v.box(hx-9,hx+8,hy-3,hy+4,g3+58,g3+61,['#34475c'],.04); v.box(hx+3,hx+13,hy-1,hy+2,g3+56,g3+59,['#34475c'],.04); v.box(hx-24,hx-11,hy-1,hy+2,g3+55,g3+57,['#f0a030','#e8932a'],.03); v.box(hx-10,hx-8,hy-6,hy-4,g3+56,g3+58,'#1d1d1d')
    # flowers and grass
    for _ in range(420):
        x,y=q.integers(-205,205),q.integers(2,120)
        if lake[x+210,y] or (X0-36<x<X0+40 and Y0-16<y<Y0+18): continue
        z1=gz(x,y); h=q.integers(2,7); v.box(x,x+1,y,y+1,z1,z1+h,['#4f9222','#6cac30','#86c044'],.06)
        if q.random()<.22:
            c=[['#ffffff'],['#ffd23f'],['#e63a34'],['#6c97ff'],['#ff8fb0']][q.integers(0,5)]; b=2 if y<60 else 1; v.box(x-b,x+b+1,y,y+1,z1+h,z1+h+1,c,.02); v.box(x,x+1,y-b,y+b+1,z1+h,z1+h+1,c,.02); v.box(x,x+1,y,y+1,z1+h+1,z1+h+2,'#ffd23f')
    for x,y in ((40,20),(90,34),(-120,30),(150,60)): v.leaves(x,y,gz(x,y)+4,8,LEAF2)
    to_mesh(v,cull=(2,5)); mt=mountains(300,60,110,[(20,30,80,52),(80,35,104,60),(150,30,66,50),(215,34,98,64),(275,30,76,50)],15,['#7ea07a','#86aa82'],['#93a1b6','#8795ab'],'#b4cdea',.58,['#f6faff','#e8f0fb'],.55); to_mesh(mt,'mt',offset=(-600,560,-30),scale=4,cull=(2,5))
    cloudmesh([(-180,470,250,34,11),(170,480,290,44,13),(20,500,330,26,8)]); light((.5,.62,-.62),3.6,(1,.90,.74),2,(.66,.79,1),.75)
    camera((-8,80,73),(0,1),math.radians(7),330,math.radians(44)); out(1400,1000); comp([(0,'#6fb0ea'),(.5,'#b9dcf7'),(.85,'#eaf5fb')])
if which=='footer':
    v=Vox(760,300,150,origin=(-380,0,-14),seed=61); q=v.r
    hf=h2(v,lambda x,y: 4+np.clip((np.abs(x)-150)/5.,0,34)*np.clip(y/60,.2,1.6)+4*np.sin(x/38.+y/50.)); lake=h2(v,lambda x,y:((x-10)/(120+.4*y))**2+((y-105)/70)**2<1); hf=np.where(lake,-4,hf); hf=(np.round(hf/2)*2).astype(int); ground(v,hf); sea(v,1,lake[:,:,None]&(v.m==0),('#6db8e8','#7fc4ee','#5caade'),.008)
    for _ in range(150):
        x,y=q.integers(-375,375),q.integers(8,290)
        if lake[x+380,y] or abs(x)<135: continue
        (pine if q.random()<.5 else tree)(v,x,y,at(v,hf,x,y),q.uniform(.9,1.9))
    # small mill on the left hill
    x,y=-250,60; z=at(v,hf,x,y); v.clear(x-34,x+34,0,y+10,z,z+130)
    for k in range(60): v.box(x-13+k*.09,x+13-k*.09,y-13+k*.09,y+13-k*.09,z-4+k,z-3+k,['#8d8a90','#7f7c83'] if k<12 else ['#a9713a','#9c6532','#b77d43'],.06)
    for k in range(14): v.box(x-12+k*.8,x+12-k*.8,y-12+k*.8,y+12-k*.8,z+56+k,z+57+k,['#6b431f','#5c3818'],.08)
    v.box(x-3,x+3,y-13,y-11,z+28,z+34,['#ffb648'],.04,GLOW)
    for i in range(4):
        a=.55+i*math.pi/2; ux,uz=math.cos(a),math.sin(a); X_,Z_=-uz,ux
        for t in np.arange(2,40,.5):
            v.box(x+ux*t,x+ux*t+2,y-18,y-16,z+58+uz*t,z+60+uz*t,['#6b3f1c'],.05)
            if t>9:
                for w in np.arange(2,9,.5): v.box(x+ux*t+X_*w,x+ux*t+X_*w+1,y-17,y-16,z+58+uz*t+Z_*w,z+59+uz*t+Z_*w,['#8a5a2e'] if int(t)%6==0 else ['#fbf1dc'],.03)
    house(v,196,46,at(v,hf,206,50),30,24,20,18,'#b57b40',('#6b431f','#5c3818'),'y',lit=1,cols=2); house(v,250,80,at(v,hf,262,86),26,22,18,16,'#f0dcb4',('#b5522c','#a34624'),'y',lit=1,cols=2)
    for _ in range(500):
        x,y=q.integers(-375,375),q.integers(1,90)
        if lake[x+380,y]: continue
        z1=at(v,hf,x,y); h=q.integers(2,6); v.box(x,x+1,y,y+1,z1,z1+h,['#4f9222','#6cac30','#86c044'],.06)
        if q.random()<.2: v.box(x-1,x+2,y,y+1,z1+h,z1+h+1,[['#ffffff','#ffd23f','#e63a34','#ff8fb0'][q.integers(0,4)]],.02)
    to_mesh(v,cull=(2,5))
    for i,(off,sc,a,hz,z0) in enumerate([((-1000,640,0),4.0,.62,'#c3d9ec',0),((-1500,1000,0),5.2,.78,'#d6e6f1',1)]):
        mt=mountains(440,60,110,[(20,30,96,60),(80,35,78,56),(140,30,58,46),(215,32,44,44),(290,30,62,50),(350,34,90,60),(415,30,104,62)],17+i,['#7ea58a','#88ae92'],['#93a5b9','#8799ae'],hz,a,['#f6faff','#eef4fb'],.6); to_mesh(mt,'mt',offset=off,scale=sc,cull=(2,5))
    far=Vox(400,150,3,seed=5); far.box(0,400,0,150,0,3,['#8dbb74','#96c27e','#86b56e'],.04); to_mesh(far,'far',offset=(-1200,298,1),scale=6,cull=(2,5))
    light((.45,.62,-.62),3.5,(1,.92,.78),2,(.70,.82,1),.8); camera((0,100,96),(0,1),math.radians(5),480,math.radians(72)); out(2400,1000)
if which=='globe':
    import json
    N=132; v=Vox(N,N,N,origin=(-66,-66,-66),seed=71); land=np.load('/home/claude/art/land.npy'); land[590:630,:]&=(land[560:600,:]|land[620:660,:]); R=50
    d=np.sqrt(v.X**2+v.Y**2+v.Z**2); lat=np.degrees(np.arcsin(np.clip(v.Z/np.maximum(d,1e-6),-1,1))); lon=np.degrees(np.arctan2(v.Y+0*v.Z,v.X+0*v.Z)+0)+112; lon=(lon+540)%360-180
    ix=np.clip(((90-lat)/180*land.shape[0]).astype(int),0,land.shape[0]-1); iy=np.clip(((lon+180)/360*land.shape[1]).astype(int),0,land.shape[1]-1); L=land[ix,np.broadcast_to(iy,ix.shape)]
    n=v.noise(9,3); H=R+np.where(L,2.5+np.round(np.clip(n,0,3)*1.6),0)
    v.where(d<=R,['#3b9de0','#2f8fd6','#4aa9e6'],.03,WATER); m=L&(d<=H)&(d>R-2); v.where(m,['#5fa829','#69b22d','#4f9a22','#74bd34'],.06); v.where(m&(abs(lat)>68),['#ffffff','#eef4fa'],.02); v.where(L&(n>1.35)&(d<=H)&(d>R),['#a08a5c','#b09a6a'],.05); v.where((lat<-66)&(d<=R+2),['#ffffff','#eef4fa'],.02)
    des=L&(d<=H)&(d>R-2)&(lat>12)&(lat<32)&(lon>-18)&(lon<60); v.where(des,['#e2c27a','#d8b56a','#ebcf8c'],.05)
    pins=[(51.9,4.6),(50.1,14.4),(32.05,34.75),(6,20),(-25,25),(60,60),(40.8,-20)]
    for la,lo in pins[:3]+pins[4:5]:
        a=math.radians(lo-112); b=math.radians(la); u=np.array([math.cos(b)*math.cos(a),math.cos(b)*math.sin(a),math.sin(b)]); p=u*(R+2); v.line(p,u*(R+9),1,['#7a4a22'],.05); v.ball(*(u*(R+12)),4,['#f28a1f','#ff9d38','#e67c12'],.03)
    to_mesh(v); light((.55,.62,-.60),3.6,(1,.93,.82),3,(.72,.84,1),.8); camera((0,0,0),(.45,.9),math.radians(20),700,math.radians(11.2)); out(900,900)
if which=='plot':
    v=Vox(130,130,110,origin=(-10,-10,-70),seed=81); q=v.r; N=108; B=7; bn=v.blocknoise(B,3); bx,by,bz=[(a//B)*B+B/2 for a in (v.X,v.Y,v.Z)]
    d=np.maximum(abs(bx-54),abs(by-54))*.62+np.hypot(bx-54,by-54)*.38; half=62*(1-(np.clip(-bz-6,0,60)/62))**.8; rock=(d+(bn-.5)*14<half)&(v.Z<-6)&(v.Z>-66)&(v.X>=0)&(v.Y>=0)&(v.X<N)&(v.Y<N); v.where(rock,EARTH,.1); st=rock&(v.Z<-22-8*v.blocknoise(B,5)); v.where(st,['#85828a','#7a777f','#928e94'],.05); v.bricks(st,B,B,.68)
    ins=(v.X>=0)&(v.X<N)&(v.Y>=0)&(v.Y<N); drip=(np.abs((np.sin(v.X*1.7+v.Y*2.9)*43758.5)%1)*6).astype(int); rim=(v.X<2)|(v.Y<2); v.where(ins&(v.Z<-3)&(v.Z>=-12),EARTH,.1); v.where(ins&(v.Z<0)&((v.Z>=-4)|(rim&(v.Z>=-5-drip))),['#43801b','#4d8f20','#3a7217','#5a9f27'],.07); v.where(ins&(v.Z==-1),['#5f9c27','#69a92e','#558f22','#74b435'],.05)
    P0,P1=24,86; v.where((v.X>=P0)&(v.X<P1)&(v.Y>=P0)&(v.Y<P1)&(v.Z==-1),['#c9a36a','#b8925a','#d6b27a'],.06)
    for a in range(P0,P1,10): 
        for b in (P0,P1-2): v.box(a,a+5,b,b+2,0,1,['#ffffff'],.01); v.box(b,b+2,a,a+5,0,1,['#ffffff'],.01)
    for a in (P0,P1-3):
        for b in (P0,P1-3): v.box(a,a+3,b,b+3,0,14,['#8a5426','#7a4a20'],.07); v.box(a,a+3,b,b+3,12,15,['#f28a1f'],.03)
    v.box(54,56,54,56,0,46,['#7a4a22','#6b3f1c'],.06)
    for k in range(17): v.box(56,56+int(26-abs(k-8)*1.1),54+round(1.4*math.sin(k/3)),56+round(1.4*math.sin(k/3)),28+k,29+k,['#f28a1f','#ff9d38','#ee8418'],.03)
    crate=lambda x,y,w:(v.box(x,x+w,y,y+w,0,w,['#a8713a','#9a6430'],.06),v.box(x-1,x+w+1,y-1,y+w+1,w-1,w+1,['#7a4a20'],.06),v.box(x-1,x+w+1,y-1,y+w+1,0,1,['#7a4a20'],.06)); crate(66,30,10); crate(78,32,7)
    for i in range(3):
        for j in range(3-i): v.box(32+j*9+i*4,40+j*9+i*4,68,74,i*5,i*5+4,['#c96a42','#bb5f39','#d5764c'],.05)
    for _ in range(170):
        x,y=q.integers(1,107),q.integers(1,107)
        if P0-3<x<P1+3 and P0-3<y<P1+3: continue
        h=q.integers(2,6); v.box(x,x+1,y,y+1,0,h,['#4f9222','#6cac30','#86c044'],.06)
        if q.random()<.16: v.box(x-1,x+2,y,y+1,h,h+1,[['#ffffff','#ffd23f','#e63a34'][q.integers(0,3)]],.02)
    tree(v,98,98,0,1.1,LEAF1); tree(v,12,97,0,.8,LEAF2)
    to_mesh(v,cull=(0,2)); light((.62,.36,-.72),3.7,(1,.90,.74),2,(.72,.83,1),.68); camera((54,54,-10),(.637,.771),math.radians(24),1200,math.radians(8.4)); out(1000,900)
if which=='logo':
    v=Vox(26,26,46,origin=(-13,-13,-16),seed=91); q=v.r; X,Y,Z=v.X,v.Y,v.Z
    a=11-np.clip(-Z-6,0,20)*.75; v.where((abs(X+.5)<a)&(abs(Y+.5)<a)&(Z<0)&(Z>=-15),['#8a4f28','#9a5c30','#7a4422'],.05); v.where((abs(X+.5)<11)&(abs(Y+.5)<11)&(Z<0)&(Z>=-4),['#5aa827','#69b22d','#4f9a22'],.05); v.where((abs(X+.5)<11)&(abs(Y+.5)<11)&(Z==-1),['#7cc43a','#6fba33'],.04)
    for z in range(0,24):
        r=1+min(7,(z)*.52) if z<13 else 7.4; 
        if z<13: v.where((X+.5)**2+(Y+.5)**2<=r*r*.9+.3*0+0,['#f5a52a'],.02) if False else None
    v.where(((X+.5)**2+(Y+.5)**2+(Z-16)**2<=64)&(Z>=12),['#f7a72c','#ffb63f'],.03); v.where(((X+.5)**2+(Y+.5)**2<=((Z-0)*.62)**2)&(Z<=12)&(Z>=1),['#f7a72c','#ee9a1c'],.03)
    f=np.array([-.637,-.771]); c=f*7.5; v.where((X+.5-c[0])**2+(Y+.5-c[1])**2+(Z-16)**2<=13,['#ffffff'],.01)
    to_mesh(v,cull=(0,2)); light((.62,.36,-.72),3.4,(1,.95,.85),3,(.8,.87,1),.9); camera((0,0,4),(.637,.771),math.radians(26),300,math.radians(9.4)); K=1; out(256,256)
if which=='worldmap':
    from PIL import Image
    land=np.load('/home/claude/art/land.npy')[70:830]; W_,H_=520,220; im=np.asarray(Image.fromarray((land*255).astype(np.uint8)).resize((W_,H_),Image.BOX))[::-1].T>120
    v=Vox(W_,H_,40,origin=(-260,0,0),seed=95); q=v.r; n=v.noise(16,3)[:,:,:1]; h=np.where(im,5+np.round(np.clip(n[:,:,0],0,2)*2.2),0)[:,:,None]
    v.where(v.Z<3,['#4aa3e0','#3f97d6','#58aee8'],.03,WATER); v.where((v.Z<h),['#6aac2f','#5b9d27','#79ba38','#6fb133'],.05); lat=(v.Y/220.*133-56); v.where((v.Z<h)&(lat>67),['#ffffff','#eef4fa'],.02); v.where((v.Z<h)&(abs(lat-23)<8)&(v.X>-30)&(v.X<90),['#e2c27a','#d8b56a'],.05)
    for la,lo in ((51.9,4.6),(47.5,13.6),(50.1,14.4),(32.05,34.75),(40.8,-74),(-33.8,151),(35.4,138.7),(-22.9,-43.2)):
        x=(lo+180)/360*520-260; y=(la+56)/133*220; z=6; v.line((x,y,z),(x,y,z+9),1,['#7a4a22'],.04); v.ball(x,y,z+13,5,['#f28a1f','#ff9d38'],.03)
    to_mesh(v,cull=(2,5)); light((.5,.45,-.74),3.5,(1,.9,.76),3,(.70,.82,1),.8); camera((-12,112,0),(0,1),math.radians(48),700,math.radians(27)); out(1200,760); comp([(0,'#8cc7ee'),(1,'#4aa3e0')])
