"""Growing brain, step 4: version of the film for the dark mode.   python3 4_dark.py   (needs numpy, scipy, Pillow, ffmpeg)
Its plain navy background is replaced by the one of the figures of the dark page (B2 = --stm-figure in styles.css);
the brain, its colours and the scale do not change. Writes brain_growth-dark.{mp4,jpg}."""
import os
import subprocess

import numpy as np
from scipy import ndimage as nd
from PIL import Image
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../resources/images/projects/brain_growth'); W,H=1200,780; B2=np.array([24,32,54.])
r=subprocess.Popen(['ffmpeg','-v','error','-i',P+'.mp4','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
w=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','%dx%d'%(W,H),'-r','25','-i','-','-vf','format=yuv420p','-c:v','libx264','-crf','21','-movflags','+faststart','-an',P+'-dark.mp4'],stdin=subprocess.PIPE)
def conv(c):
    c=c.astype(float); bg=np.median(c[300:600,2:12].reshape(-1,3),0); d=np.abs(c-bg).max(2); a=np.zeros(d.shape); out=np.tile(B2,(H,W,1))
    # texts: one light colour on the ground
    for y0,y1,x0,x1,fg in ((0,56,0,W,(230,237,250)),(660,H,0,W,(230,237,250)),(590,644,600,W,(255,226,138))):
        fg=np.array(fg,float); v=fg-bg; t=(((c[y0:y1,x0:x1]-bg)@v)/(v@v)).clip(0,1); t=np.where(t<.06,0,t); out[y0:y1,x0:x1]=B2+t[...,None]*(fg-B2)
    bar=np.s_[698:722,431:831]; out[bar]=c[bar]
    z=np.zeros(d.shape,bool); z[56:660]=True; z[588:646,600:]=False; m=(d>26)&z; l,n=nd.label(nd.binary_opening(m,iterations=2)); s=np.bincount(l.ravel()); s[0]=0; m=nd.binary_fill_holes((s>4000)[l])
    al=nd.gaussian_filter(m.astype(float),.8)*nd.binary_dilation(m); inn=nd.binary_erosion(m,iterations=2); ix=nd.distance_transform_edt(~inn,return_indices=True)[1]; col=np.where(inn[...,None],c,c[ix[0],ix[1]])
    k=(al>0)&z; out[k]=(al[...,None]*col+(1-al[...,None])*B2)[k]; return out.clip(0,255).round().astype('uint8')
n=0
while True:
    b=r.stdout.read(W*H*3)
    if len(b)<W*H*3: break
    f=conv(np.frombuffer(b,'uint8').reshape(H,W,3)); w.stdin.write(f.tobytes()); n+=1
w.stdin.close(); w.wait(); print(n)
Image.fromarray(conv(np.asarray(Image.open(P+'.jpg').convert('RGB')))).save(P+'-dark.jpg',quality=88)
