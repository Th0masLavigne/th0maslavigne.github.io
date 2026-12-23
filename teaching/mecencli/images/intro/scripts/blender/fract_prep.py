from geo import *; import pickle, cv2, trimesh
from scipy.ndimage import distance_transform_edt, gaussian_filter, zoom
F=pickle.load(open('mesh/femurG.pkl','rb')); v=F['v']; f=F['f']
X=np.c_[v[:,2],v[:,1],-v[:,0]]; X-= (X.min(0)+X.max(0))/2         # X le long de l'os, Z vers le haut (côté médial)
m=trimesh.Trimesh(X,f,process=False); xc=-.012
def voxel(h,x0,x1):
    lo=np.array([x0,X[:,1].min()-.004,X[:,2].min()-.004]); hi=np.array([x1,X[:,1].max()+.004,X[:,2].max()+.004]); n=np.ceil((hi-lo)/h).astype(int)
    V=np.zeros(n,np.uint8)
    zs=lo[0]+h*np.arange(n[0]); L=m.section_multiplane([zs[0],0,0],[1,0,0],zs-zs[0]) if 0 else None
    for i,x in enumerate(zs):
        s=m.section([1,0,0],[x,0,0])
        if s is None: continue
        im=np.zeros((n[2],n[1]),np.uint8)
        for e in s.discrete: cv2.fillPoly(im,[np.round((e[:,1:]-lo[1:])/h*16).astype(np.int32)],1,shift=4)
        V[i]=im.T
    return V,lo,n
def sdf(V,h,s=.8): return gaussian_filter((distance_transform_edt(1-V)-distance_transform_edt(V)).astype('f4'),s)*h
def fissure(D,lo,h,ouv,cav=True,seed=3):
    """D<0 dans l'os ; évide le canal médullaire et ouvre une fissure qui part du bas (côté tendu)"""
    n=D.shape; rs=np.random.default_rng(seed); ax=[lo[i]+h*np.arange(n[i]) for i in range(3)]
    if cav:
        th=.0058; w=np.interp(abs(ax[0]-xc),[.10,.15],[1,0]); inner=D+th*1.0; cavd=np.where(w[:,None,None]>0.02,inner+(1-w[:,None,None])*.02,1.)
        rough=gaussian_filter(rs.normal(size=n).astype('f4'),4)*4**1.5*2.5*.0006; D=np.maximum(D,-(cavd+rough))
    i=np.argmin(abs(ax[0]-xc)); prof=D[i]<0; zz=np.nonzero(prof.any(0))[0]; zb,zt=ax[2][zz[0]],ax[2][zz[-1]]; H=zt-zb
    s=(ax[2]-zb)/H
    # tracé en dents de scie, plus une rugosité selon la profondeur
    k=np.linspace(-.05,1.05,16); zig=rs.normal(size=16)*.0011+np.interp(k,[0,.45,.75,1.],[0,.0006,.0035,.0062]); path=np.interp(s,k,zig)
    r2=zoom(gaussian_filter(rs.normal(size=(n[1]//6+3,n[2]//6+3)),.8),6,order=1)[:n[1],:n[2]]; r2=r2/r2.std()*.00055
    fine=gaussian_filter(rs.normal(size=(n[1],n[2])),1.0); fine=fine/fine.std()*.00016
    xf=xc+path[None,:]+r2+fine; w=ouv*np.clip(1-s/.80,0,1)**.8
    d=np.abs(ax[0][:,None,None]-xf[None])-w[None,None,:]/2; d=np.where(w[None,None,:]>h*.35,d,1.)
    # une branche fine près de la pointe
    p2=xc+np.interp(s,[.42,.62,.86],[.0004,-.0030,-.0085]); w2=.32*ouv*np.clip((s-.42)/.05,0,1)*np.clip((.86-s)/.44,0,1)**.7
    d2=np.abs(ax[0][:,None,None]-(p2[None,:]+r2*.8+fine)[None])-w2[None,None,:]/2; d2=np.where(w2[None,None,:]>h*.35,d2,1.)
    return np.maximum(D,-np.minimum(d,d2)),zb,zt
out={}
import gc; gc.collect(); h=.0006; V,lo,n=voxel(h,X[:,0].min()-.004,X[:,0].max()+.004); D,zb,zt=fissure(sdf(V,h,2.2),lo,h,.0030); out['os']=mc(D,lo,h); print(n,len(out['os'][0]),zb,zt)
h=.00026; V,lo,n=voxel(h,xc-.026,xc+.026); D,zb,zt=fissure(sdf(V,h,2.6),lo,h,.0030); out['zoom']=mc(D,lo,h); print(n,len(out['zoom'][0]))
out.update(xc=xc,zb=zb,zt=zt,X=X); pickle.dump(out,open('mesh/fracture.pkl','wb'))
