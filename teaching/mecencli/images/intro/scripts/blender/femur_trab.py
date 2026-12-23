import numpy as np, cv2, pickle
from scipy.ndimage import gaussian_filter, distance_transform_edt
Z=np.load('mesh/femur_sec.npz'); mask=Z['mask'].astype(bool); S=Z['S']; H,W=mask.shape; px=float(Z['px'])
up=lambda a:cv2.resize(a.astype('f4'),(W//5*5,H//5*5),interpolation=cv2.INTER_CUBIC)
S=[up(s) for s in S]; rho=up(Z['rho']); 
s1=(S[0]+S[1])/2; s2=np.hypot((S[0]-S[1])/2,S[2]); t=.5*np.arctan2(2*S[2],S[0]-S[1]); smax=s1+s2; smin=s1-s2
YY,XX=np.mgrid[0:H,0:W].astype('f4'); rs=np.random.default_rng(7)
def remap(a,x,y): return cv2.remap(a.astype('f4'),x,y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def lic(th,noise,n=70,step=1.):
    vx,vy=np.cos(th).astype('f4'),np.sin(th).astype('f4'); acc=noise.copy(); 
    for sg in (1,-1):
        x,y=XX.copy(),YY.copy(); px_,py_=sg*vx,sg*vy
        for i in range(n):
            x+=step*px_; y+=step*py_
            a,b=remap(vx,x,y),remap(vy,x,y); s=np.sign(a*px_+b*py_); s[s==0]=1; nn=np.hypot(a,b)+1e-6; px_,py_=a*s/nn,b*s/nn
            acc+=remap(noise,x,y)*(.5+.5*np.cos(np.pi*i/n))
    return acc
def strut(th,seed,wl,n=70):
    """réseau de lignes le long de th : niveau zéro d'un bruit allongé ; renvoie la distance (px) à la ligne"""
    r=np.random.default_rng(seed); no=gaussian_filter(r.normal(size=(H,W)).astype('f4'),wl)
    th=th+.35*gaussian_filter(r.normal(size=(H,W)),22)*22*2*1.77*.32
    g=lic(th,no,n); g=gaussian_filter(g,.8); g/=np.sqrt(gaussian_filter(g*g,25))+1e-9
    gy,gx=np.gradient(g); return np.abs(g)/(np.hypot(gx,gy)+.02)
shaft=up(Z['shaft']); cort=up(Z['cort']); w0=float(Z['w0']); wm=(np.arange(H)*px+w0)[:,None]*np.ones((1,W))
ext=mask.copy(); r0=np.nonzero(mask.any(1))[0][0]; ext[:r0]=ext[r0+2]; di=distance_transform_edt(ext)*px
th=np.interp(wm,[-.10,-.06,-.035,-.01,.03],[.0052,.0048,.0024,.0011,.0008]); 
wob=gaussian_filter(rs.normal(size=(H,W)),11)*11*3.5; cortex=di<th*(1+.13*wob)
low=np.interp(wm,[-.080,-.050,-.030],[0.,.55,1.])                              # le canal médullaire se vide vers le bas
dens=np.clip(gaussian_filter(rho,6),.2,1.2); np.savez('/tmp/d.npz',dens=dens)
wc=np.clip(-smin/np.percentile(-smin[mask&~cortex],85),0,1.3)**.45; wt=np.clip(smax/np.percentile(np.maximum(smax,0)[mask&~cortex],93),0,1.3)**.45
layers=[]
h=np.full((H,W),-6.5e-3)
h=h-2.0e-3*(1-low)+3.2e-4*gaussian_filter(rs.normal(size=(H,W)),16)*16*3.5
for L,(z,f) in enumerate([(-4.6e-3,1.15),(-3.0e-3,1.05),(-1.5e-3,.95),(0.,1.)]):
    dc=strut(t+np.pi/2,10+L,3.0); dt=strut(t,30+L,3.0)
    hole=gaussian_filter(np.random.default_rng(50+L).normal(size=(H,W)),16)*16*3.54
    keep=np.clip((dens*1.9+hole*.55-.55)*low*2,0,1)
    rc=(1.0+1.75*wc*dens)*f*keep; rt=(.9+1.75*wt*dens)*f*keep
    for dd,rr in((dc,rc),(dt,rt)):
        prof=np.sqrt(np.maximum(rr**2-dd**2,0))*px*1.3
        a=z+prof if z<0 else np.minimum(z+prof-.6*rr*px,0)
        h=np.where((rr>.7)&(dd<rr),np.maximum(h,a),h)
# corticale : pleine, quelques canaux de Havers ; bord interne irrégulier
por=gaussian_filter(rs.normal(size=(H,W)),1.3); por/=por.std(); 
hc=np.where(por>3.0,-6e-4,0)-3e-5*np.abs(gaussian_filter(rs.normal(size=(H,W)),2)*7)
h=np.where(cortex,np.maximum(h,hc),h); h=gaussian_filter(h,.7); h[~mask]=0
np.savez('mesh/femur_h.npz',h=h,cortex=cortex)
im=np.clip((h+8e-3)/8e-3,0,1); cv2.imwrite('out/controle.png',(im*255*mask)[::-1].astype('u1'))
