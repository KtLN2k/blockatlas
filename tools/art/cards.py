import sys
from kit import *
which=sys.argv[1]; S=int(sys.argv[2]) if len(sys.argv)>2 else 500; SP=int(sys.argv[3]) if len(sys.argv)>3 else 24
s=reset(); W,H=S,S
def finish(stops,sun=None,**k):
    render(f'/home/claude/art/raw_{which}.png',W,H,SP); compose(f'/home/claude/art/raw_{which}.png',f'/home/claude/art/card_{which}.png',stops,(W,H),sun,**k)
if which=='windmill':
    v=Vox(300,260,190,origin=(-150,0,-12),seed=11)
    hf=np.round(4+3*np.sin(h2(v,lambda x,y:x/60+y/80))+h2(v,lambda x,y:np.clip((y-120)/22,0,6))).astype(int)
    canal=h2(v,lambda x,y:np.abs(x+62-(y-60)*.12-6*np.sin(y/40))<17); hf=np.where(canal,-3,hf); ground(v,hf)
    sea(v,1,canal[:,:,None]&(v.m==0),foam=.01)
    wheat=~canal&h2(v,lambda x,y:(y<118)&(np.abs(x+62-(y-60)*.12-6*np.sin(y/40))>21)&~((np.abs(x-34+y*.1)<7)&(y>10)))
    hh=(v.r.integers(6,12,hf.shape))*wheat*(v.r.random(hf.shape)<.72); z=v.Z; h=hf[:,:,None]; m=(z>=h)&(z<h+hh[:,:,None])
    v.where(m,['#d99a2b','#e8b03c','#c98a22'],.07); v.where(m&(z>=h+hh[:,:,None]-3),['#f6cf62','#ffdc7a','#efc04c'],.05)
    path=h2(v,lambda x,y:(np.abs(x-34+y*.1)<7)&(y>10)&(y<130)); v.where(path[:,:,None]&(z<h)&(z>=h-1),['#c9a36a','#b8925a'],.08)
    def mill(x,y,s,wall,ang=.62):
        z=at(v,hf,x,y); R=int(17*s); HH=int(74*s)
        for k in range(-3,HH):
            q=R*(1-.42*k/HH); sl,X,Y,Z=v.local(x,y,z+k,R+2); d=np.maximum(np.maximum(abs(X-x),abs(Y-y)),(abs(X-x)+abs(Y-y))*.72); c=['#8d8a90','#7f7c83','#9b989e'] if k<14*s else wall; v.fill(sl,c,.06,SOLID,(d<=q)&(Z==z+k))
            if k>14*s and k%int(9*s+1)==0: v.fill(sl,['#7a4a22','#6b3f1c'],.06,SOLID,(d<=q)&(d>q-1.3)&(Z==z+k))
        v.box(x-R-4*s,x+R+4*s,y-R-4*s,y+R+4*s,z+26*s,z+26*s+2,['#8a5426','#7a4a20'],.08)
        for a in np.arange(-R-4*s,R+4*s,5): v.box(x+a,x+a+1,y-R-4*s,y-R-4*s+1,z+26*s,z+26*s+6*s,'#7a4a20'); 
        v.box(x-R-4*s,x+R+4*s,y-R-4*s,y-R-4*s+1,z+26*s+6*s,z+26*s+6*s+1,'#8a5426')
        for k in range(int(20*s)): q=R*.66*np.cos(k/(20*s)*1.5)+1; sl,X,Y,Z=v.local(x,y,z+HH+k,R+2); v.fill(sl,['#6b431f','#5c3818','#7a4e26'],.08,SOLID,(np.maximum(abs(X-x),abs(Y-y))<=q)&(Z==z+HH+k))
        v.box(x-4*s,x+4*s,y-R*1.0-1,y-R*.9+2,z,z+15*s,['#6b3f1c'],.06)
        for zz in (36,54): v.box(x-3*s,x+3*s,y-R*.82-1,y-R*.6,z+zz*s,z+zz*s+7*s,['#ffb648','#ff9f2e'],.05,GLOW)
        cz=z+HH+7*s; yy=int(y-R*.62-6*s); v.box(x-3*s,x+3*s,yy-1,y,cz-3*s,cz+3*s,['#5c3416'],.06); L=52*s
        for i in range(4):
            a=ang+i*math.pi/2; ux,uz=math.cos(a),math.sin(a); px,pz=-uz,ux
            for t in np.arange(3*s,L,.5):
                for w in np.arange(-1,1.1,.5): v.box(x+ux*t+px*w,x+ux*t+px*w+1,yy-1,yy+1,cz+uz*t+pz*w,cz+uz*t+pz*w+1,['#6b3f1c','#7a4a22'],.05)
                if t>11*s:
                    for w in np.arange(1.5,11*s,.5):
                        g=(int(t)%int(6*s+1)==0) or w>10*s-1; v.box(x+ux*t+px*w,x+ux*t+px*w+1,yy,yy+1,cz+uz*t+pz*w,cz+uz*t+pz*w+1,['#8a5a2e'] if g else ['#fbf1dc','#f3e6ca'],.03)
    mill(6,96,1.08,['#a9713a','#9c6532','#b77d43']); mill(-104,196,.62,['#e9d7b3','#dfcba3'],.3); mill(108,214,.5,['#a9713a','#9c6532'],1.0)
    for x,y,q in [(-128,120,1.5),(-96,140,1.1),(82,136,1.3),(112,120,1.6),(136,150,1.4),(-20,220,1.2),(50,230,1.1),(-60,235,1.),(132,60,1.2),(88,190,1.)]: tree(v,x,y,at(v,hf,x,y),q,LEAF2)
    for _ in range(60):
        x,y=v.r.integers(-150,150),v.r.integers(2,40); i,j=x+150,y
        if wheat[i,j]: v.box(x,x+2,y,y+2,hf[i,j]+9,hf[i,j]+12,[['#e63a34','#4f7ff0','#ffffff'][v.r.integers(0,3)]],.03)
    to_mesh(v,cull=(2,5)); mt=mountains(260,60,90,[(30,30,58,46),(85,35,74,50),(140,30,50,40),(190,34,80,54),(240,30,60,44)],3,['#5f8f58','#6d9b60'],['#8794a8','#7c8aa0'],'#a9c6ea',.55,['#f4f8ff','#e6eefb'],.6); to_mesh(mt,'mt',offset=(-520,470,-20),scale=4,cull=(2,5))
    cloudmesh([(-150,380,215,30,11),(120,400,250,36,12),(20,420,190,20,7),(210,390,170,24,8)])
    light((.55,.62,-.62),3.6,(1,.88,.68),2,(.62,.78,1),.7); camera((0,90,71),(0,1),math.radians(7),330,math.radians(37)); finish([(0,'#5b9fe6'),(.45,'#a8d3f7'),(.75,'#fbe8c4')],(.83,.2,.045,'#ffe9a8'))
if which=='prague':
    v=Vox(330,280,230,origin=(-165,0,-14),seed=21)
    hill=lambda x,y: 4+62*np.exp(-(((x-10)/120)**2+((y-205)/88)**2)); hf=h2(v,lambda x,y:hill(x,y)-np.clip((62-y)/4,0,16)); hf=np.round(hf/3)*3; hf=hf.astype(int); ground(v,hf,GRASS,STONE)
    sea(v,-1,foam=.012); q=v.r
    roofs=[('#b5522c','#a34624','#c4623a'),('#c0592f','#ad4b27','#cf6b40'),('#a64a2a','#944022','#b75a37')]; walls=['#f3e3bd','#f0d3a8','#e8c5a2','#f6ecd4','#e2d3b8','#efc9b0','#d9dcc4']
    spots=[(x+q.integers(-3,4),y,q.integers(16,25)) for y in (64,92,118,142) for x in range(-160,150,25)]
    for x,y,w in spots:
        if abs(x+w/2+58)<16 and y<80: continue
        z=at(v,hf,x+w//2,y); h=int(q.integers(20,34)); 
        if hill(x,y)>58: continue
        house(v,x,y,z,w,16,h,int(q.integers(11,16)),walls[q.integers(0,7)],roofs[q.integers(0,3)],'y' if q.random()<.6 else 'x',lit=.25,rows=2,cols=2+(w>20))
        if q.random()<.4: v.box(x+3,x+6,y+8,y+11,z+h,z+h+16,['#9c5a3c'],.06)
    z0=at(v,hf,10,205); v.box(-78,104,186,232,z0-22,z0+22,['#ecdcb6','#e4d2a8'],.035); 
    for x in range(-74,100,11): 
        for zz in (z0+2,z0+11): v.box(x,x+4,185,186,zz,zz+6,['#5a5148'],.04)
    for k in range(9): v.box(-80,106,184+k,234-k,z0+22+k,z0+23+k,['#a8482a','#983f23','#b85735'],.07)
    dk=('#3f4d56','#364249','#4a5a64'); st=['#cdbd9c','#bfae8c','#d8c9aa']
    v.box(-14,46,196,226,z0,z0+58,st,.05); 
    for k in range(17): v.box(-16,48,194+k,228-k,z0+58+k,z0+59+k,dk,.08)
    for x in (-12,14): tower(v,x,190,z0,9,86,st,dk,46,lit=.3)
    tower(v,44,204,z0,8,104,st,('#4f8a72','#437a64','#5b9a80'),40,lit=.3)
    for x in (-13,-5,3,11,19,27,35): v.box(x,x+3,192,196,z0+20,z0+48,['#4b5b6a','#5b6d7d'],.05); 
    for x,r,h in ((-78,8,44),(104,8,48),(-46,6,36),(76,6,40)): tower(v,x,186,z0-14,r,h,['#ecdcb6'],('#b5522c','#a34624'),24,lit=.3)
    # bridge
    for y in range(24,66):
        v.box(-68,-48,y,y+1,5,10,['#a89878','#9c8c6c','#b5a585'],.06); v.box(-68,-66,y,y+1,10,13,['#b5a585','#a89878'],.05); v.box(-50,-48,y,y+1,10,13,['#b5a585','#a89878'],.05)
    v.box(-165,-68,24,40,5,10,['#a89878','#9c8c6c','#b5a585'],.06); v.box(-68,165,24,40,5,10,['#a89878','#9c8c6c','#b5a585'],.06)
    for a,b in ((24,26),(38,40)): v.box(-165,165,a,b,10,13,['#b5a585','#a89878'],.05)
    for y in range(24,40):
        for x in range(-165,165):
            d=(x+165)%44-22; top=6-int((d*d)/40); 
            if abs(d)>16: v.box(x,x+1,y,y+1,-14,6,['#a89878','#9c8c6c','#b5a585'],.06)
            elif top>-8: v.box(x,x+1,y,y+1,max(-1,int(5-(16-abs(d))*.0)) if abs(d)>13 else 4,6,['#a89878','#9c8c6c'],.06)
    tower(v,-58,32,8,8,38,['#b5a585','#a89878'],dk,22,lit=.5); tower(v,96,32,8,7,30,['#b5a585','#a89878'],dk,18,lit=.5)
    for x in range(-150,160,22): v.box(x,x+2,24,26,13,21,['#6d6252'],.05)
    for _ in range(46):
        x,y=q.integers(-160,160),q.integers(120,275); z=at(v,hf,x,y)
        if v.m[x+165,y,z+3+14]==0 and v.m[np.clip(x+165+6,0,329),y,z+3+14]==0: tree(v,x,y,z,q.uniform(.6,1.),LEAF2 if q.random()<.5 else LEAF1)
    for x in range(-160,160,19):
        if v.m[x+165,56,14+4]==0: tree(v,x+q.integers(-4,4),55,at(v,hf,x,56),.6,LEAF2)
    to_mesh(v,cull=(2,5)); cloudmesh([(-170,420,240,34,11),(150,440,270,40,13),(-20,460,300,26,8)],('#f0c9b8','#f8dccb','#fdeee0','#fff8ef'))
    light((.58,.60,-.52),3.7,(1,.83,.60),2,(.66,.74,1),.72); camera((6,120,90),(0,1),math.radians(8),380,math.radians(41)); finish([(0,'#6aa3dd'),(.4,'#b6d2ee'),(.62,'#ffd9b0'),(.8,'#ffe9cf')],(.16,.3,.04,'#ffd58a'))
if which=='jaffa':
    v=Vox(330,250,210,origin=(-165,0,-12),seed=31); q=v.r
    hf=h2(v,lambda x,y: np.where(y<92-(x>40)*18, -9, 5+np.clip((y-100)*.42,0,52)*np.exp(-((x+20)/170)**2))); hf=(np.round(hf/4)*4).astype(int); hf=np.where(hf<-4,-9,hf); ground(v,hf,['#d9c08c','#cfb57f','#e2ca98'],['#b99a66','#a98a58'],3)
    sea(v,1,None,('#1f7fb8','#2b8fc7','#186fa6'),.015)
    lime=['#e9cf9c','#e3c58d','#f0d9ab','#dcbb80','#f3e0b8']; 
    for y in (100,122,144,166,190):
        for x in range(-162,150,25):
            w=int(q.integers(18,27)); z=at(v,hf,x+w//2,y+8); h=int(q.integers(20,36)); col=lime[q.integers(0,5)]; v.box(x,x+w,y,y+20,z-24,z+h,[col],.045); v.box(x-1,x+w+1,y-1,y+21,z+h-1,z+h+2,['#d3b176','#c9a468'],.05)
            for r in range(2):
                for c in range(2):
                    wx=x+4+c*(w//2); wz=z+5+r*13; on=q.random()<.35
                    if wz+8<z+h-2: 
                        v.box(wx,wx+5,y-1,y,wz,wz+7,['#ffb648','#ff9f2e'] if on else ['#3b6f8f','#2f5d7a'],.05,GLOW if on else SOLID); v.box(wx+1,wx+4,y-1,y,wz+7,wz+9,['#ffb648'] if on else ['#3b6f8f'],.05,GLOW if on else SOLID)
            if q.random()<.35: k=8; sl,X,Y,Z=v.local(x+w/2,y+10,z+h,k+1); v.fill(sl,['#f3e6cb','#e9d9b8'],.03,SOLID,(X-x-w/2)**2+(Y-y-10)**2+(Z-z-h)**2<=k*k)
            elif q.random()<.4: v.box(x+3,x+w-3,y+3,y+4,z+h+2,z+h+8,['#c0592f','#3b8f86','#e8b04a'],.04)
            if q.random()<.3: v.leaves(x+q.integers(2,w),y-2,z+4,4,LEAF2)
    # church tower and clock tower
    tower(v,-26,176,at(v,hf,-26,176),10,78,['#d9a878','#cf9b69','#e2b486'],('#a8482a','#983f23'),16,lit=.6); 
    tower(v,58,112,8,9,72,['#efd9a9','#e6cd97'],('#8f5a34','#7d4c2a'),18,lit=.2)
    for z in (62,): sl,X,Y,Z=v.local(59,102,z+4,7); v.fill(sl,['#fffaf0'],.01,SOLID,((X-58)**2+(Z-z-4)**2<=26)&(Y==102)); v.box(58,59,101,102,z+4,z+8,'#2b2b2b'); v.box(58,61,101,102,z+4,z+5,'#2b2b2b')
    v.box(-165,165,86,100,-9,5,['#c8ad78','#bb9f6a','#d3ba86'],.06); v.bricks((v.Y<88)&(v.Y>=86)&(v.Z<5),8,4,.82); v.box(20,34,34,88,-3,4,['#8a5426','#7a4a20','#96602e'],.08); 
    for y in range(36,88,12): 
        for x in (20,33): v.box(x,x+2,y,y+2,-9,8,['#6b3f1c'],.07)
    def boat(x,y,L,hull,stripe,sail=None,cabin=True):
        for k in range(7):
            w=5+k*.5; e=L/2+k*.8
            for a in np.arange(-e,e): t=abs(a)/e; b=w*(1-t**3); v.box(x+a,x+a+1,y-b,y+b,-1+k,k,[stripe if k==5 else hull],.04)
        e=L/2
        for a in np.arange(-e+3,e-3): b=4.5*(1-(abs(a)/e)**3); v.box(x+a,x+a+1,y-b+1,y+b-1,5,6,['#a8743c','#98672f'],.06)
        if cabin: v.box(x-e*.45,x-e*.45+10,y-4,y+4,5,14,['#fbf6ea'],.02); v.box(x-e*.45+1,x-e*.45+9,y-5,y-4,9,12,['#3b6f8f'],.04); v.box(x-e*.45-1,x-e*.45+11,y-5,y+5,14,16,[hull],.04)
        v.box(x+4,x+5,y,y+1,5,34 if sail else 24,['#7a4a22'],.05)
        if sail:
            for k in range(24): v.box(x+6,x+6+(24-k)*.7,y,y+1,9+k,10+k,[sail],.03)
    boat(-78,50,46,'#2f79c2','#ffffff'); boat(76,40,52,'#c8402f','#ffffff','#fff3dc',False); boat(-14,22,38,'#2f9a6b','#f7d154'); boat(118,70,34,'#e8a83a','#ffffff'); boat(-128,74,34,'#ffffff','#2f79c2','#ffe2b8',False)
    for x,y in [(-150,96),(-60,97),(96,96),(140,97)]:
        for k in range(26): v.box(x+k*.12,x+k*.12+3,y,y+3,5+k,6+k,BARK,.08)
        for a in np.arange(0,6.28,.7):
            for t in np.arange(0,15,.5): v.box(x+4+math.cos(a)*t,x+6+math.cos(a)*t,y+math.sin(a)*t,y+2+math.sin(a)*t,31+3*math.sin(t/5)-t*t*.045,33+3*math.sin(t/5)-t*t*.045,['#3f7f1c','#549624','#2f6a15'],.08,LEAF)
    to_mesh(v,cull=(2,5)); cloudmesh([(-150,420,215,40,9),(120,430,240,44,10),(10,440,190,26,6)],('#e89a86','#f4b79a','#fbd3b0','#ffe8cc'))
    light((.72,.44,-.40),4.0,(1,.72,.45),2,(.72,.70,.95),.75); camera((0,95,62),(0,1),math.radians(9),330,math.radians(38)); finish([(0,'#5f86c4'),(.28,'#b99bc4'),(.48,'#ffae7a'),(.66,'#ffd79a'),(1,'#ffe9c2')],(.2,.42,.05,'#ffb55e'),sat=1.08)
if which=='hallstatt':
    v=Vox(340,270,250,origin=(-170,0,-12),seed=41); q=v.r
    n=gaussian_filter(np.random.default_rng(4).standard_normal((340,270)),9); n/=n.std()
    base=h2(v,lambda x,y: np.where(y<88-10*np.sin(x/37.),-9, 5+np.clip(y-128+18*np.cos(x/60.),0,200)*(.80+.42*np.cos((x-95)/62.)))); hf=np.where(base>8,base+n*7,base); hf=np.clip(np.where(base<0,-9,np.round(hf/2)*2),-9,226).astype(int)
    ground(v,hf,['#4f8a26','#5a982b','#457d20','#67a634'],['#7d7a80','#6f6c73','#8b888e'],3); gy=np.abs(np.gradient(hf.astype(float),axis=1)); cliff=(gy>2.6)&(hf>50); v.where(cliff[:,:,None]&(v.Z<hf[:,:,None])&(v.Z>=hf[:,:,None]-6),['#8d8a90','#7d7a81','#9c999f'],.07)
    sea(v,1,None,('#2b7f8f','#358e9c','#24707f'),.008)
    cw=['#f7efdf','#e9d3b0','#d9b98c','#f1dcc0','#cfe0cf','#f3c9a8']; rf=[('#6b4a34','#5c3e2a','#7a563e'),('#8f4a30','#7d3f28','#a0573a')]
    for y,xs in ((90,range(-164,150,27)),(112,range(-152,150,29)),(134,range(-120,130,31))):
        for x in xs:
            if -34<x<26 and y<130: continue
            w=int(q.integers(18,24)); z=max(5,at(v,hf,x+w//2,y+4)); h=int(q.integers(20,30)); house(v,x,y,z,w,18,h,14,cw[q.integers(0,6)],rf[q.integers(0,2)],'y',lit=.45,rows=2,cols=2,timber=['#6b4423','#7a5030'],ov=3)
            v.box(x-1,x+w+1,y-4,y,z+h//2-1,z+h//2,['#7a5030'],.06); 
            for a in range(x,x+w): 
                if q.random()<.7: v.box(a,a+1,y-5,y-4,z+h//2,z+h//2+2,[['#e63a34','#ff7aa0','#4b9a22','#ffffff'][q.integers(0,4)]],.04)
    v.box(-34,30,86,134,-9,6,['#9a979d','#8d8a90','#a7a4aa'],.06); house(v,-12,100,6,34,26,28,16,'#fbf5e6',('#5a5f66','#4c5157','#686e76'),'x',lit=.6,rows=1,cols=4,door=False,ov=2); tower(v,-20,108,6,8,56,['#fbf5e6','#f3ebd8'],('#4a5a52','#3e4d46','#586a61'),58,lit=.6)
    sl,X,Y,Z=v.local(-20,99,50,6); v.fill(sl,['#2f5d7a'],.01,SOLID,((X+20)**2+(Z-50)**2<=20)&(Y==99)); v.box(-20,-19,98,99,50,54,'#ffd66e')
    v.box(-170,170,84,90,-9,4,['#8d8a90','#7d7a81','#9c999f'],.06); v.box(52,64,48,88,-2,3,['#8a5426','#7a4a20'],.08)
    for y in range(50,88,11): v.box(52,54,y,y+2,-9,6,'#6b3f1c'); v.box(62,64,y,y+2,-9,6,'#6b3f1c')
    for x,y,c in ((90,58,'#7a4a22'),(-70,46,'#a8602c')):
        for k in range(5):
            e=15+k; 
            for a in np.arange(-e,e): b=4*(1-(abs(a)/e)**3)+.6; v.box(x+a,x+a+1,y-b,y+b,k-1,k,[c],.07)
    # swans
    for x,y in ((-20,40),(-8,34),(20,52)): v.box(x,x+6,y,y+3,1,4,['#ffffff'],.01); v.box(x-1,x+1,y+1,y+2,3,8,['#ffffff'],.01); v.box(x-3,x-1,y+1,y+2,7,8,['#f29b2e'],.02)
    for _ in range(430):
        x,y=q.integers(-166,166),q.integers(128,266); z=at(v,hf,x,y)
        if cliff[x+170,y] or v.m[x+170,y,min(249,z+12+4)]!=0 or z>200: continue
        pine(v,x,y,z,q.uniform(.55,.95))
    for x in range(-160,165,24): 
        if abs(x)>44: tree(v,x+q.integers(-3,4),87,4,.5,LEAF2)
    to_mesh(v,cull=(2,5)); mt=mountains(260,60,130,[(20,30,100,60),(80,35,122,62),(150,30,92,52),(215,34,126,66)],8,['#5d8567','#527a5d'],['#8c98ab','#7f8ca1'],'#a5c4e6',.5,['#f6faff','#e8f0fb'],.52,8); to_mesh(mt,'mt',offset=(-520,520,-30),scale=4,cull=(2,5))
    cloudmesh([(-140,470,330,34,10),(130,480,300,40,12)]); light((.5,.66,-.62),3.6,(1,.90,.72),2,(.62,.78,1),.72); camera((0,100,84),(0,1),math.radians(7.5),350,math.radians(40)); finish([(0,'#4f97e0'),(.5,'#a9d3f5'),(.9,'#e6f2fb')])
