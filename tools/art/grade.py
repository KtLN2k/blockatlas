from PIL import Image, ImageEnhance
import numpy as np, sys
def grade(p,sat=1.06,con=1.10,warm=(1.035,1.0,.94),lift=0):
    im=Image.open(p).convert('RGBA'); a=np.asarray(im).astype(np.float32); c=a[...,:3]/255
    c=c*np.array(warm); g=c.mean(-1,keepdims=True); c=g+(c-g)*sat; c=np.clip(c,0,1); c=c+(con-1)*(c-.5)*4*c*(1-c); c=np.clip(c+lift,0,1)
    return Image.fromarray(np.dstack([c*255,a[...,3]]).round().astype(np.uint8),'RGBA')
if __name__=='__main__': grade(sys.argv[1]).save(sys.argv[2])
