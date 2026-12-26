"""Small voxel toolkit: paint coloured voxels in numpy, render with Blender Cycles.
All art made with it is drawn from scratch by code. No game assets are used."""
import numpy as np, math, sys, time
from scipy.ndimage import gaussian_filter
SOLID, WATER, GLOW, LEAF = 1, 2, 3, 4
def rgb(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in (0,2,4)],float)

class Vox:
    def __init__(s, nx, ny, nz, origin=(0,0,0), seed=1):
        s.o=np.array(origin); s.m=np.zeros((nx,ny,nz),np.uint8); s.c=np.zeros((nx,ny,nz,3),np.uint8)
        s.r=np.random.default_rng(seed); s.shape=(nx,ny,nz)
        s.X,s.Y,s.Z=np.ogrid[0:nx,0:ny,0:nz]; s.X=s.X+origin[0]; s.Y=s.Y+origin[1]; s.Z=s.Z+origin[2]
    def noise(s, scale, seed=0):
        """smooth 3D noise, about -1..1"""
        r=np.random.default_rng(seed); n=tuple(int(math.ceil(k/scale))+3 for k in s.shape)
        g=r.standard_normal(n).astype(np.float32)
        from scipy.ndimage import map_coordinates
        out=np.empty(s.shape,np.float32); xs=np.arange(s.shape[0])/scale; ys=np.arange(s.shape[1])/scale
        yy,xx=np.meshgrid(ys,xs)
        for k in range(s.shape[2]): out[:,:,k]=map_coordinates(g,[xx,yy,np.full_like(xx,k/scale)],order=1,mode='nearest')
        return out
    def blocknoise(s, size, seed=0):
        """one random value 0..1 per block of voxels"""
        r=np.random.default_rng(seed); n=tuple(k//size+2 for k in s.shape); g=r.random(n).astype(np.float32)
        ix=[(np.arange(k)//size) for k in s.shape]; return g[np.ix_(*ix)]
    def _box(s,x0,x1,y0,y1,z0,z1):
        lo=np.array([x0,y0,z0])-s.o; hi=np.array([x1,y1,z1])-s.o
        lo=np.clip(np.round(lo).astype(int),0,s.shape); hi=np.clip(np.round(hi).astype(int),0,s.shape)
        return tuple(slice(a,max(a,b)) for a,b in zip(lo,hi))
    def fill(s, sl, col, jit=.10, mat=SOLID, mask=None):
        """col: hex or list of hex (random pick per voxel)"""
        sub=s.m[sl]
        if sub.size==0: return
        cols=np.array([rgb(c) for c in (col if isinstance(col,(list,tuple)) else [col])])
        pick=cols[s.r.integers(0,len(cols),sub.shape)]
        c=np.clip(pick*(1+s.r.normal(0,jit,sub.shape))[...,None],0,255).astype(np.uint8)
        if mask is None: s.m[sl]=mat; s.c[sl]=c
        else:
            mask=np.broadcast_to(mask,sub.shape); s.m[sl]=np.where(mask,mat,sub); s.c[sl]=np.where(mask[...,None],c,s.c[sl])
    def box(s,x0,x1,y0,y1,z0,z1,col,jit=.10,mat=SOLID): s.fill(s._box(x0,x1,y0,y1,z0,z1),col,jit,mat)
    def clear(s,x0,x1,y0,y1,z0,z1): s.m[s._box(x0,x1,y0,y1,z0,z1)]=0
    def where(s,mask,col,jit=.10,mat=SOLID): s.fill((slice(None),)*3,col,jit,mat,mask)
    def local(s,cx,cy,cz,r):
        sl=s._box(cx-r-1,cx+r+2,cy-r-1,cy+r+2,cz-r-1,cz+r+2)
        return sl,s.X[sl[0],:,:],s.Y[:,sl[1],:],s.Z[:,:,sl[2]]
    def ball(s,cx,cy,cz,r,col,jit=.12,mat=SOLID,sq=1.0,rough=0,power=2.0):
        sl,X,Y,Z=s.local(cx,cy,cz,int(r*max(1,1/sq))+3)
        d=(np.abs(X-cx)**power+np.abs(Y-cy)**power+np.abs((Z-cz)/sq)**power)**(1/power)
        if rough: d=d+s.r.normal(0,rough,d.shape)
        s.fill(sl,col,jit,mat,d<=r)
    def leaves(s,cx,cy,cz,r,cols=('#2f7d1c','#3d931f','#4fa526','#64b52d'),sq=.86,cell=3,hole=.05):
        """a rounded clump of small leaf blocks, brighter on top"""
        R=int(r*1.25)+cell+1; sl,X,Y,Z=s.local(cx,cy,cz,R)
        qx=(X//cell)*cell+cell/2; qy=(Y//cell)*cell+cell/2; qz=(Z//cell)*cell+cell/2
        d=np.sqrt((qx-cx)**2+(qy-cy)**2+((qz-cz)/sq)**2)
        h=(np.sin(qx*12.9898+qy*78.233+qz*37.719)*43758.5453)%1
        mask=d+h*cell*1.3<=r+cell*.4
        h2=(np.sin(qx*3.17+qy*8.7+qz*5.3)*2341.77)%1
        up=np.clip(((qz-cz)/r+1)/2,0,1); t=np.clip(up*.75+h2*.45-.1,0,.999)
        pal=np.array([rgb(c) for c in cols]); c=pal[(t*len(cols)).astype(int)]
        c=np.clip(c*(1+s.r.normal(0,.09 if hole else .015,mask.shape))[...,None],0,255).astype(np.uint8)
        hole=s.r.random(mask.shape)<hole
        mask=mask&~hole; mask=np.broadcast_to(mask,s.m[sl].shape)
        s.m[sl]=np.where(mask,LEAF,s.m[sl]); s.c[sl]=np.where(mask[...,None],c,s.c[sl])
    def line(s,a,b,r,col,jit=.12,mat=SOLID):
        a,b=np.array(a,float),np.array(b,float); n=int(np.abs(b-a).max())+1
        for t in np.linspace(0,1,n+1):
            p=a+(b-a)*t; s.box(*[v for q in p for v in (q-r,q+r)] if r>=1 else [v for q in p for v in (round(q),round(q)+1)],col,jit,mat)
    def tint(s, mask, col, a):
        """blend existing colours towards col"""
        k=(mask*a)[...,None] if not np.isscalar(a) or mask.ndim else a
        s.c=np.where(s.m[...,None]>0,np.clip(s.c*(1-k)+rgb(col)*k,0,255),s.c).astype(np.uint8)
    def bricks(s, mask, bw, bh, dark=.72):
        """thin darker joints, for stone and planks"""
        j=((s.Z%bh)==0)|((((s.X+s.Y)+(s.Z//bh)%2*(bw//2))%bw)==0)
        s.c=np.where((mask&j)[...,None],(s.c*dark).astype(np.uint8),s.c)

DIRS=[((1,0,0),[(1,0,0),(1,1,0),(1,1,1),(1,0,1)]),((-1,0,0),[(0,0,0),(0,0,1),(0,1,1),(0,1,0)]),
      ((0,1,0),[(0,1,0),(0,1,1),(1,1,1),(1,1,0)]),((0,-1,0),[(0,0,0),(1,0,0),(1,0,1),(0,0,1)]),
      ((0,0,1),[(0,0,1),(1,0,1),(1,1,1),(0,1,1)]),((0,0,-1),[(0,0,0),(0,1,0),(1,1,0),(1,0,0)])]
def srgb2lin(c): c=c/255.; return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)

def to_mesh(v,name='vox',offset=(0,0,0),cull=None,scale=1.0):
    """only faces that touch air become geometry; cull drops directions the camera never sees"""
    import bpy
    P=np.pad(v.m,1); core=P[1:-1,1:-1,1:-1]; V=[];C=[];E=[];G=[]
    for i,(d,quad) in enumerate(DIRS):
        if cull and i in cull: continue
        nb=P[1+d[0]:P.shape[0]-1+d[0],1+d[1]:P.shape[1]-1+d[1],1+d[2]:P.shape[2]-1+d[2]]
        idx=np.argwhere((core>0)&(nb==0)|((core>0)&(core!=WATER)&(nb==WATER)))
        if not len(idx): continue
        V.append((idx[:,None,:]+np.array(quad)[None]).reshape(-1,3)); t=tuple(idx.T)
        C.append(srgb2lin(v.c[t].astype(float))); m=core[t]; E.append((m==GLOW).astype(np.float32)); G.append((m==WATER).astype(np.float32))
    V=np.concatenate(V).astype(np.float32); V=(V+v.o)*scale+np.array(offset); C=np.concatenate(C); E=np.concatenate(E); G=np.concatenate(G); n=len(C)
    me=bpy.data.meshes.new(name); me.vertices.add(n*4); me.vertices.foreach_set('co',V.astype(np.float32).ravel())
    me.loops.add(n*4); me.loops.foreach_set('vertex_index',np.arange(n*4,dtype=np.int32))
    me.polygons.add(n); me.polygons.foreach_set('loop_start',np.arange(0,n*4,4,dtype=np.int32))
    a=me.attributes.new('col','FLOAT_COLOR','FACE'); a.data.foreach_set('color',np.c_[C,np.ones(n)].astype(np.float32).ravel())
    for nm,val in (('emit',E),('wet',G)): b=me.attributes.new(nm,'FLOAT','FACE'); b.data.foreach_set('value',val)
    me.update(); ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob); ob.data.materials.append(material()); print(name,n,'faces',flush=True); return ob
_mat=None
def material(glow=1.5):
    global _mat
    import bpy
    if _mat: return _mat
    m=bpy.data.materials.new('vox'); 
    try: m.use_nodes=True
    except Exception: pass
    nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    def attr(nm): a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name=nm; return a
    c=attr('col'); nt.links.new(c.outputs['Color'],b.inputs['Base Color']); nt.links.new(c.outputs['Color'],b.inputs['Emission Color'])
    e=attr('emit'); mu=nt.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=glow; nt.links.new(e.outputs['Fac'],mu.inputs[0]); nt.links.new(mu.outputs[0],b.inputs['Emission Strength'])
    w=attr('wet'); r=nt.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=.85; r.inputs['To Max'].default_value=.25; nt.links.new(w.outputs['Fac'],r.inputs['Value']); nt.links.new(r.outputs[0],b.inputs['Roughness'])
    b.inputs['Specular IOR Level'].default_value=.25
    _mat=m; return m

def reset():
    import bpy
    global _mat; _mat=None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'
    s.view_settings.view_transform='Standard'; s.view_settings.look='None'; return s
def light(sun_dir,strength=3.6,color=(1,.93,.80),angle=4,sky=(.72,.83,1.0),sky_strength=.75):
    import bpy, mathutils
    l=bpy.data.lights.new('sun','SUN'); l.energy=strength; l.color=color; l.angle=math.radians(angle)
    o=bpy.data.objects.new('sun',l); o.rotation_euler=mathutils.Vector(sun_dir).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o)
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w
    try: w.use_nodes=True
    except Exception: pass
    bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(*sky,1); bg.inputs[1].default_value=sky_strength
def lamp(loc,energy,color=(1,.62,.25),r=2):
    import bpy
    l=bpy.data.lights.new('p','POINT'); l.energy=energy; l.color=color; l.shadow_soft_size=r; o=bpy.data.objects.new('p',l); o.location=loc; bpy.context.scene.collection.objects.link(o)
def camera(target,az_vec,elev,dist,fov,shift=(0,0)):
    """az_vec: horizontal direction the camera looks along"""
    import bpy, mathutils
    f=np.array([*az_vec,0.]); f/=np.linalg.norm(f); d=f*math.cos(elev)+np.array([0,0,-math.sin(elev)])
    c=bpy.data.cameras.new('cam'); c.angle=fov; c.clip_end=1e5; c.shift_x,c.shift_y=shift
    o=bpy.data.objects.new('cam',c); o.location=np.array(target)-d*dist; o.rotation_euler=mathutils.Vector(d).to_track_quat('-Z','Y').to_euler()
    bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera=o; return o
def render(path,w,h,samples=64,transparent=True):
    import bpy
    s=bpy.context.scene; s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100
    s.cycles.samples=samples; s.cycles.use_denoising=True; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.03; s.cycles.max_bounces=5
    s.render.film_transparent=transparent; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.filepath=path
    t=time.time(); bpy.ops.render.render(write_still=True); print(path,round(time.time()-t,1),'s',flush=True)
