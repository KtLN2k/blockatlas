from vox import *
GRASS=['#5f9c27','#69a92e','#558f22','#74b435']; EARTH=['#8a4f28','#7a4422','#9a5c30','#6b3a1c']; STONE=['#8d8a90','#807d84','#9a979d']
LEAF1=('#1f500e','#2f6a13','#417f19','#549620','#69ab2a'); LEAF2=('#2f6614','#417d1a','#589522','#71aa2d','#86b838'); PINE=('#17421c','#1f5424','#28652b','#357a35')
BARK=['#6b3f1c','#7a4a22','#5c3416']
def ground(v,hf,top=GRASS,body=EARTH,cap=2,jit=.06):
    """hf: 2D array of heights over the grid"""
    h=hf[:,:,None]; v.where((v.Z<h)&(v.Z>=h-cap),top,jit); v.where((v.Z<h-cap),body,.09)
def h2(v,f): return f(v.X[:,:,0].astype(float),v.Y[:,:,0].astype(float))
def at(v,hf,x,y): 
    i=int(np.clip(x-v.o[0],0,v.shape[0]-1)); j=int(np.clip(y-v.o[1],0,v.shape[1]-1)); return int(hf[i,j])
def tree(v,x,y,z,s=1.,cols=LEAF1,cell=2):
    h=int(14*s); w=max(2,int(4*s)); v.box(x-w/2,x+w/2,y-w/2,y+w/2,z-2,z+h+4,BARK,.1)
    for dx,dy,dz,r in [(0,0,8,9),(-6,1,4,7),(6,-1,4,7),(0,-5,3,7),(0,1,14,6)]: v.leaves(x+dx*s,y+dy*s,z+h+dz*s,r*s,cols=cols,cell=cell)
def pine(v,x,y,z,s=1.,cols=PINE):
    h=int(34*s); v.box(x-1,x+2,y-1,y+2,z-2,z+int(8*s),BARK,.1)
    pal=[rgb(c) for c in cols]
    for k in range(int(6*s),h):
        t=(k-6*s)/(h-6*s); r=(1-t)*9*s*(0.62+.38*(1-((k%max(3,int(5*s)))/max(3,int(5*s)))))+.6; sl,X,Y,Z=v.local(x,y,z+k,int(r)+1)
        m=(np.hypot(X-x,Y-y)<=r)&(Z==z+k); v.fill(sl,list(cols[1:] if k%max(3,int(5*s))<2 else cols[:3]),.08,LEAF,m)
def house(v,x,y,z,w,d,h,rh,wall='#f0e2c4',roof=('#b5522c','#a34624','#c4623a'),ridge='x',win='#4a4038',lit=.0,rows=1,cols=2,door=True,timber=None,ov=2):
    """front faces -y"""
    q=v.r; v.box(x,x+w,y,y+d,z-6,z+h,[wall],.035)
    if timber: 
        for a in (x,x+w-1): v.box(a,a+1,y-1,y,z,z+h,timber,.06)
        v.box(x,x+w,y-1,y,z+h-1,z+h,timber,.06); v.box(x,x+w,y-1,y,z+h//2,z+h//2+1,timber,.06)
    n=(d if ridge=='x' else w)/2+ov
    for k in range(int(n)+1):
        zz=z+h+int(k*rh/n)
        if ridge=='x': 
            for yy in (y-ov+k,y+d+ov-1-k): v.box(x-ov,x+w+ov,yy,yy+1,zz-1,zz+max(1,round(rh/n))+1,list(roof),.07 if k%3 else .02)
            v.box(x,x+w,y-ov+k,y+d+ov-k,z+h-1,zz,[wall],.03)
        else:
            for xx in (x-ov+k,x+w+ov-1-k): v.box(xx,xx+1,y-ov,y+d+ov,zz-1,zz+max(1,round(rh/n))+1,list(roof),.07 if k%3 else .02)
            v.box(max(x,x-ov+k+1),min(x+w,x+w+ov-k-1),y,y+d,z+h-1,zz,[wall],.03)
    ww=max(2,w//(cols*3)+0); 
    for r in range(rows):
        wz=z+int((r+.45)*h/rows); wh=max(3,int(h/rows*.38))
        for c in range(cols):
            wx=x+int((c+.5)*w/cols-ww/2)
            if door and r==0 and c==cols//2 and cols>1: v.box(wx,wx+ww+1,y-1,y,z,z+int(h/rows*.7),['#6b3f1c','#7a4a22'],.06); continue
            on=q.random()<lit; v.box(wx-1,wx+ww+1,y-1,y,wz-1,wz+wh+1,['#fbf6ea' if not timber else '#6b4423'],.03); v.box(wx,wx+ww,y-1,y,wz,wz+wh,['#ffb648','#ff9f2e'] if on else [win],.04,GLOW if on else SOLID)
def spire(v,x,y,z,r,h,cols,sq=False):
    for k in range(h):
        q=r*(1-k/h)+.4; sl,X,Y,Z=v.local(x,y,z+k,int(r)+1); m=((np.maximum(abs(X-x),abs(Y-y)) if sq else np.hypot(X-x,Y-y))<=q)&(Z==z+k); v.fill(sl,list(cols),.08,SOLID,m)
def tower(v,x,y,z,r,h,wall,roof,rh,win='#4a4038',sq=True,cren=False,lit=0):
    sl,X,Y,Z=v.local(x,y,z+h/2,max(int(r)+3,int(h/2)+8)); D=np.maximum(abs(X-x),abs(Y-y)) if sq else np.hypot(X-x,Y-y)
    v.fill(sl,list(wall) if isinstance(wall,(list,tuple)) else [wall],.045,SOLID,(D<=r)&(Z>=z-8)&(Z<z+h))
    v.fill(sl,['#d8cdb6','#cbbfa6'],.04,SOLID,(D<=r+1)&(Z>=z+h-2)&(Z<z+h))
    for k in range(1,max(2,h//16)+1):
        wz=z+int(h*k/(max(2,h//16)+1)); on=v.r.random()<lit
        v.box(x-1,x+2,y-r-1,y-r+1,wz,wz+5,['#ffb648'] if on else [win],.04,GLOW if on else SOLID)
    if cren:
        for a in range(-int(r)-1,int(r)+2,4): v.box(x+a,x+a+2,y-r-1,y-r+1,z+h,z+h+3,['#d8cdb6'],.05); v.box(x+a,x+a+2,y+r-1,y+r+1,z+h,z+h+3,['#d8cdb6'],.05)
    if roof: spire(v,x,y,z+h,r+1.6,rh,roof,sq); v.box(x,x+1,y,y+1,z+h+rh-1,z+h+rh+4,'#d9b44a')
def mountains(nx,ny,nz,peaks,seed,low,high,haze,a,snow=None,snowline=.62,rough=9):
    """a separate, coarser voxel mesh for the distance"""
    v=Vox(nx,ny,nz,seed=seed); X,Y=v.X[:,:,0].astype(float),v.Y[:,:,0].astype(float); r=np.random.default_rng(seed); h=np.zeros((nx,ny))
    for px,py,ph,pw in peaks: d=np.hypot((X-px)/pw,(Y-py)/pw*1.2); h=np.maximum(h,ph*np.clip(1-d,0,1)**1.12)
    n=gaussian_filter(r.standard_normal((nx,ny)),5); n/=n.std(); n2=gaussian_filter(r.standard_normal((nx,ny)),1.7); n2/=n2.std()
    h=np.where(h>1,h+n*rough*np.clip(h/40,0,1)+n2*rough*.35*np.clip(h/40,0,1),h); h=np.clip(h,1,nz-1).astype(int)
    H=h[:,:,None]; t=np.clip(v.Z/nz,0,1); v.where((v.Z<H)&(v.Z>=H-22),low,.06); hi=(v.Z<H)&(v.Z>=H-22)&(v.Z+n[:,:,None]*4>nz*.36); v.where(hi,high,.07)
    if snow: v.where((v.Z<H)&(v.Z>=H-22)&(v.Z+n2[:,:,None]*5>nz*snowline),snow,.02)
    v.c=np.where(v.m[...,None]>0,np.clip(v.c*(1-a)+rgb(haze)*a,0,255),0).astype(np.uint8); return v
def sea(v,z,mask=None,cols=('#2f86cc','#3b95d8','#2878bb'),foam=.02):
    n=v.noise(9,55)[:,:,:1]; m=(v.Z<z)&(v.m==0) if mask is None else mask&(v.Z<z); v.where(m,list(cols),.03,WATER); tp=m&(v.Z==z-1); v.where(tp&(n>1.0),['#6fbdeb'],.03,WATER); v.where(tp&(v.r.random(v.shape)<foam),['#cfeafa'],.02,WATER)
def cloudmesh(items,cols=('#d3dae6','#e6ebf2','#f7f9fc','#ffffff'),scale=2.):
    for i,(x,y,z,w,h) in enumerate(items):
        n=int(w*2.6)+12; c=Vox(n,int(h*3)+10,int(h*2.6)+8,seed=90+i); q=np.random.default_rng(90+i)
        for k in range(8): t=(k/7-.5)*2; r=h*(1-.62*abs(t))*q.uniform(.75,1.15)+1.5; c.leaves(n/2+t*w,h*1.5+5,h*.8+r*.3,r,cols=cols,sq=.7,cell=3,hole=0)
        to_mesh(c,'cloud',offset=(x-n/2*scale,y,z),scale=scale,cull=(2,))
def compose(fg,out,stops,size,sun=None,glow=None,sat=1.05,con=1.08,warm=(1.02,1,.97)):
    from PIL import Image, ImageFilter, ImageDraw
    from grade import grade
    w,h=size; ys=np.linspace(0,1,h); p=[s[0] for s in stops]; c=np.array([rgb(s[1]) for s in stops]); col=np.stack([np.interp(ys,p,c[:,i]) for i in range(3)],1)
    sky=Image.fromarray(np.repeat(col[:,None,:],w,1).astype(np.uint8)).convert('RGBA')
    if sun:
        x,y,r,cc=sun; L=Image.new('RGBA',(w,h),(*[int(q) for q in rgb(cc)],0)); d=ImageDraw.Draw(L); f=Image.new('L',(w,h),0); ImageDraw.Draw(f).ellipse([x*w-r*w*2.6,y*h-r*w*2.6,x*w+r*w*2.6,y*h+r*w*2.6],fill=120); f=f.filter(ImageFilter.GaussianBlur(r*w*.9)); L.putalpha(f); sky.alpha_composite(L)
        L=Image.new('RGBA',(w*2,h*2),(0,0,0,0)); ImageDraw.Draw(L).ellipse([(x*w-r*w)*2,(y*h-r*w)*2,(x*w+r*w)*2,(y*h+r*w)*2],fill=(*[int(q) for q in rgb('#fff6d6')],255)); sky.alpha_composite(L.resize((w,h),Image.LANCZOS))
    sky.alpha_composite(grade(fg,sat,con,warm)); sky.convert('RGB').save(out)
