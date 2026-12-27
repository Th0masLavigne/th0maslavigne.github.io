# Home background: the whole picture in the centre, extended on both sides.   python3 extend.py      (numpy, scipy, opencv, Pillow)
# Reads background_skin.JPG, writes background_skin_wide_{1200,640}.webp and background_skin_phone.webp in resources/images/backgrounds/.
# The sides are mirrored or shifted pieces of the same picture. Each piece is warped so that the surface of the skin is continuous,
# then cut along an irregular line where both sides agree best (a plain mirror shows symmetric shapes that look like faces).
import os,cv2,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d as g1
DIR=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../resources/images/backgrounds/')
H=1200                                    # height of the result: twice the largest height of the banner (560 px), for Retina screens
TOP=.062                                  # strip of plain white above the skin, left out
o=cv2.imread(DIR+'background_skin.JPG');n=o.shape[0];I=o[int(TOP*n):]
def patch(a,cx,cy,rx,ry):                 # replaces a very recognisable detail (centre cx, cy) by the tissue whose border fits best around it
    k=n/2048;cx,cy,rx,ry=[int(v*k) for v in(cx,cy,rx,ry)];p=int(14*k);m=np.zeros((2*(ry+p),2*(rx+p)),'u1');cv2.ellipse(m,(rx+p,ry+p),(rx,ry),0,0,360,255,-1)
    e=cv2.dilate(m,np.ones((9,9)))-cv2.erode(m,np.ones((9,9)));d=a[cy-ry-p:cy+ry+p,cx-rx-p:cx+rx+p];best=(1e18,)
    for f in(0,1):
        b=a[:,::-1] if f else a;c=cv2.matchTemplate(b,d,cv2.TM_SQDIFF,mask=cv2.merge([e]*3));H0,W0=c.shape;c[:int(620*k)]=1e18;c[int(1500*k):]=1e18
        x=(n-cx if f else cx)-rx-p;c[max(0,cy-ry-p-2*ry):cy-ry-p+2*ry,max(0,x-2*rx):x+2*rx]=1e18
        v,_,(px,py),_=cv2.minMaxLoc(c)
        if v<best[0]:best=(v,b[py:py+2*(ry+p),px:px+2*(rx+p)].copy(),f,px,py)
    return cv2.seamlessClone(best[1],a,m,(cx,cy),cv2.NORMAL_CLONE)
q=patch(o,1140,1010,100,112);J=q[int(TOP*n):]          # source of the extensions; the centre keeps the original
def surface(a):                           # row of the skin surface in every column
    s=a.astype('f4');sat=s.max(2)-s.min(2);sat=cv2.GaussianBlur(sat,(0,0),2);m=sat>38
    y=np.where(m.any(0),m.argmax(0),0).astype('f4');return g1(y,12,mode='nearest')
def tile(flip,scale,x0,x1):
    a=I if (flip,scale,x0,x1)==(0,1,0,1) else J;a=a[:,::-1] if flip else a;w=a.shape[1];a=a[:,int(x0*w):int(x1*w)];h=H/a.shape[0]*scale
    return cv2.resize(a,None,fx=h,fy=h,interpolation=cv2.INTER_AREA)[:H]
def warp(t,dy):                           # moves the surface by dy (per column); nothing moves at the bottom
    h,w=t.shape[:2];y=np.arange(h,dtype='f4')[:,None];s=surface(t)[None]
    f=np.clip(1-(y-s)/(.75*h),0,1);f=f*f*(3-2*f);my=y-dy[None]*f
    return cv2.remap(t,np.repeat(np.arange(w,dtype='f4')[None],h,0),my.astype('f4'),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def blend(a,b,m,L=4):                     # Laplacian pyramids
    ga,gb,gm=[a.astype('f4')],[b.astype('f4')],[m.astype('f4')]
    for _ in range(L):ga.append(cv2.pyrDown(ga[-1]));gb.append(cv2.pyrDown(gb[-1]));gm.append(cv2.pyrDown(gm[-1]))
    r=None
    for k in range(L,-1,-1):
        z=gm[k][...,None]
        if k==L:r=ga[k]*(1-z)+gb[k]*z
        else:
            sz=(ga[k].shape[1],ga[k].shape[0]);la=ga[k]-cv2.pyrUp(ga[k+1],dstsize=sz);lb=gb[k]-cv2.pyrUp(gb[k+1],dstsize=sz);r=cv2.pyrUp(r,dstsize=sz)+la*(1-z)+lb*z
    return r.clip(0,255).astype('u1')
def join(P,t,w):                          # t to the right of P, over w columns; irregular cut where both agree best
    sp,st=surface(P),surface(t);d=np.zeros(t.shape[1],'f4');d[:w]=sp[-w:]-st[:w]
    e=np.arange(t.shape[1]-w);k=np.clip(1-e/(1.0*H),0,1);d[w:]=(sp[-1]-st[w-1])*k*k*(3-2*k);d=g1(d,15,mode='nearest');t=warp(t,d)
    A,B=P[:,-w:].astype('f4'),t[:,:w].astype('f4');c=cv2.GaussianBlur(((A-B)**2).sum(2),(0,0),3)
    gx=lambda q:cv2.Sobel(cv2.GaussianBlur(q,(0,0),1.5),cv2.CV_32F,1,0)+cv2.Sobel(cv2.GaussianBlur(q,(0,0),1.5),cv2.CV_32F,0,1);c+=.3*((gx(A)-gx(B))**2).sum(2);c=np.sqrt(c)+2
    b=int(.06*w);c[:,:b]=c[:,-b:]=1e5
    D=c.copy()
    for y in range(1,H):
        q=D[y-1];l=np.r_[1e9,q[:-1]];r=np.r_[q[1:],1e9];l2=np.r_[1e9,1e9,q[:-2]];r2=np.r_[q[2:],1e9,1e9];D[y]+=np.minimum.reduce([q,l+1,r+1,l2+3,r2+3])
    x=int(D[-1].argmin());path=[x]
    for y in range(H-1,0,-1):
        q=D[y-1];lo=max(0,x-2);hi=min(w,x+3);x=lo+int((q[lo:hi]+np.array([3,1,0,1,3])[lo-x+2:hi-x+2]).argmin());path.append(x)
    path=np.array(path[::-1]);m=(np.arange(w)[None]>=path[:,None]).astype('f4')
    W=P.shape[1]+t.shape[1]-w;a=np.zeros((H,W,3),'u1');bb=a.copy();a[:,:P.shape[1]]=P;a[:,P.shape[1]:]=P[:,-1:];bb[:,P.shape[1]-w:]=t;bb[:,:P.shape[1]-w]=t[:,:1]
    M=np.zeros((H,W),'f4');M[:,P.shape[1]:]=1;M[:,P.shape[1]-w:P.shape[1]]=m
    x0=max(0,P.shape[1]-w-320);x1=min(W,P.shape[1]+320);R=np.where(M[...,None]>.5,bb,a);R[:,x0:x1]=blend(a[:,x0:x1],bb[:,x0:x1],M[:,x0:x1],6);return R
# pieces, from the centre outwards: (mirrored, scale, first column, last column), columns as a fraction of the width
S=dict(right=[(1,1.22,.20,.72),(0,1.12,.45,1),(1,1.32,.02,.5),(0,1.2,.3,.9)],left=[(1,1.16,0,.66),(0,1.28,.40,.98),(1,1.1,.12,.6),(0,1.3,.3,.9)],w=.24)      # w: overlap
w=int(S['w']*H);c=tile(0,1,0,1);P=c;W0=P.shape[1]
for s in S['right']:P=join(P,tile(*s),w)
r=P.shape[1]-W0
Q=P[:,::-1]                               # the left side is built in the mirror
for f,z,x0,x1 in S['left']:Q=join(Q,tile(1-f,z,1-x1,1-x0),w)
l=Q.shape[1]-P.shape[1];P=Q[:,::-1];h=min(l,r);P=P[:,l-h:l+W0+h];print(P.shape)
def save(a,h,name,q):
    a=cv2.resize(a,(round(a.shape[1]*h/a.shape[0]),h),interpolation=cv2.INTER_AREA) if h!=a.shape[0] else a
    a=cv2.addWeighted(a,1.25,cv2.GaussianBlur(a,(0,0),1),-.25,0);Image.fromarray(a[:,:,::-1]).save(DIR+name,quality=q,method=6);print(name,a.shape[1],'x',h)
save(P,1200,'background_skin_wide_1200.webp',84);save(P,640,'background_skin_wide_640.webp',88)
m=P.shape[1]//2;save(P[:,m-int(1.05*H):m+int(1.05*H)],900,'background_skin_phone.webp',84)      # the picture and a little of each side
