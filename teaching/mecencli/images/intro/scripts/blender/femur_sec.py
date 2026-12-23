import numpy as np, pickle, cv2, trimesh, sys
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
from scipy.ndimage import distance_transform_edt, gaussian_filter
F=pickle.load(open('mesh/femurG.pkl','rb')); v,f,c=F['v'],F['f'],F['c']; zt=v[:,2].max()
# plan de coupe y = a x + b z + d : centre de la tête + axe de la diaphyse (deux niveaux)
q=np.array([c,F['P'][3],F['P'][0]]); a,b,d=np.linalg.solve(np.c_[q[:,0],q[:,2],np.ones(3)],q[:,1])
n=np.array([a,-1,b]); n/=np.linalg.norm(n)                      # normale vers l'avant (-y)
eu=np.array([1,0,0])-n[0]*n; eu/=np.linalg.norm(eu); ew=np.cross(eu,-n); ew*=np.sign(ew[2]); o=np.array([c[0],c[1],c[2]])
T=np.c_[(v-o)@eu,(v-o)@ew,(v-o)@n]                              # u droite, w haut, t vers l'observateur
m=trimesh.Trimesh(T,f,process=False); path=m.section([0,0,1],[0,0,0]); print('sections',[len(e) for e in path.discrete])
px=1e-4; u0,w0=-.034,-.125; W,H=1000,1560                         # 100 mm x 156 mm
mask=np.zeros((H,W),np.uint8)
for e in path.discrete: cv2.fillPoly(mask,[np.round(np.c_[(e[:,0]-u0)/px,(e[:,1]-w0)/px]*16).astype(np.int32)],1,shift=4)
zb=-.100; mask[:int((zb-w0)/px)]=0                                # diaphyse coupée
ys,xs=np.nonzero(mask); print('mask',xs.min(),xs.max(),ys.min(),ys.max(),'R',F['R'])
# ---- calcul 2D (déformation plane, éléments Q4 de 0,5 mm) ; épaisseur corticale -> module plus élevé au bord de la diaphyse
k=5; M=mask[:H//k*k,:W//k*k].reshape(H//k,k,W//k,k).mean((1,3))>.5; h=k*px; ny,nx=M.shape
dist=distance_transform_edt(M)*h
wm=(np.arange(ny)+.5)*h+w0; um=(np.arange(nx)+.5)*h+u0
UU,WW=np.meshgrid(um,wm)
# épaisseur corticale : 5,5 mm dans la diaphyse, 0,8 mm au sommet de la tête, corticale interne du col (calcar) épaisse
th=np.interp(WW,[-.10,-.06,-.035,-.01,.03],[.0062,.0055,.0030,.0013,.0009])
cort=np.clip((th-dist)/.0006+.5,0,1)*M
shaft=np.interp(WW,[-.085,-.045],[0.,1.])
E=np.where(M,.35*shaft+.002+17*cort,0.)
for it in range(6):
    el=np.argwhere(M); nid=-np.ones((ny+1,nx+1),int); nn=np.zeros_like(nid,bool)
    for dy,dx in((0,0),(0,1),(1,1),(1,0)): nn[el[:,0]+dy,el[:,1]+dx]=True
    nid[nn]=np.arange(nn.sum()); N=nn.sum()
    nu=.3; g=1/np.sqrt(3); Cm=1/((1+nu)*(1-2*nu))*np.array([[1-nu,nu,0],[nu,1-nu,0],[0,0,(1-2*nu)/2]]); Ke=np.zeros((8,8))
    def Bm(x,y):
        dN=np.array([[-(1-y),(1-y),(1+y),-(1+y)],[-(1-x),-(1+x),(1+x),(1-x)]])/4*2/h; B=np.zeros((3,8)); B[0,::2]=dN[0]; B[1,1::2]=dN[1]; B[2,::2]=dN[1]; B[2,1::2]=dN[0]; return B
    for x in(-g,g):
        for y in(-g,g): B=Bm(x,y); Ke+=B.T@Cm@B*h*h/4
    en=np.stack([nid[el[:,0],el[:,1]],nid[el[:,0],el[:,1]+1],nid[el[:,0]+1,el[:,1]+1],nid[el[:,0]+1,el[:,1]]],1); ed=np.stack([2*en,2*en+1],2).reshape(len(el),8)
    I=np.repeat(ed,8,1).ravel(); J=np.tile(ed,(1,8)).ravel(); V=(E[M][:,None,None]*Ke).ravel()
    K=coo_matrix((V,(I,J)),(2*N,2*N)).tocsc(); fv=np.zeros(2*N)
    # force articulaire (vers le bas et l'extérieur, 16°) répartie sur le haut de la tête ; abducteurs sur le grand trochanter
    ny_,nx_=np.nonzero(nn); un=nx_*h+u0; wn=ny_*h+w0; nd=nid[ny_,nx_]
    surf=np.zeros(N,bool); cnt=np.zeros(N); np.add.at(cnt,en.ravel(),1); surf=cnt<4
    r=np.hypot(un,wn); ph=np.degrees(np.arctan2(un,wn)); hd=surf[nd]&(abs(r-F['R'])<.0025)&(abs(ph+14)<34); wt=np.cos(np.radians((ph[hd]+14)*90/36)); wt/=wt.sum()
    a1=np.radians(16); fv[2*nd[hd]]+=wt*np.sin(a1)*2300; fv[2*nd[hd]+1]-=wt*np.cos(a1)*2300
    ut=un[surf[nd]&(wn>-.02)].max(); gt=surf[nd]&(un>ut-.016)&(wn>-.012); a2=np.radians(28); k2=gt.sum()
    fv[2*nd[gt]]-=np.sin(a2)*1250/k2; fv[2*nd[gt]+1]+=np.cos(a2)*1250/k2
    base=wn<zb+1.5*h; fix=np.r_[2*nd[base],2*nd[base]+1]; fr=np.setdiff1d(np.arange(2*N),fix); U=np.zeros(2*N); U[fr]=spsolve(K[fr][:,fr],fv[fr])
    eps=U[ed]@Bm(0,0).T; sig=E[M][:,None]*(eps@Cm); sed=.5*(sig*eps).sum(1)
    S=np.zeros((3,ny,nx)); S[:,M]=sig.T; W0=np.zeros((ny,nx)); W0[M]=sed
    # remodelage simplifié (loi de Wolff) : la densité suit l'énergie de déformation, dans le spongieux seulement
    if it<5:
        s=gaussian_filter(np.where(M,np.sqrt(W0*np.maximum(E,1e-3)),0),3)/np.maximum(gaussian_filter(M.astype(float),3),1e-3)
        ref=np.percentile(s[M&(cort<.1)&(WW>-.045)],70); rho=np.clip((s/ref)**.6,.18,1.25)
        E=np.where(M,np.clip(.5*rho**2,.012,.8)*np.maximum(shaft,.01)+17*cort,0)
    print(it,float(U.max())*1e3)
if len(gt): print('noeuds tête/troch',hd.sum(),k2)
sx=[gaussian_filter(np.where(M,S[i]/np.maximum(E,1e-3)**.0,0),2.2)/np.maximum(gaussian_filter(M.astype(float),2.2),1e-3) for i in range(3)]
np.savez('mesh/femur_sec.npz',mask=mask,S=np.array(sx),M=M,E=E,cort=cort,rho=rho,th=th,h=h,px=px,u0=u0,w0=w0,zb=zb,eu=eu,ew=ew,n=n,o=o,R=F['R'],shaft=shaft)
s1=(sx[0]+sx[1])/2; s2=np.hypot((sx[0]-sx[1])/2,sx[2]); t=.5*np.arctan2(2*sx[2],sx[0]-sx[1])
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
fig,ax=plt.subplots(1,3,figsize=(15,8)); ax[0].imshow(np.where(M,rho,np.nan),origin='lower'); ax[0].set_title('rho'); ax[1].imshow(np.where(M,s1+s2,np.nan),origin='lower',vmin=-20,vmax=20,cmap='RdBu'); 
Y,X=np.mgrid[0:ny:5,0:nx:5]; mm=M[Y,X]; ax[2].imshow(M,origin='lower',cmap='gray_r',alpha=.2)
ax[2].quiver(X[mm],Y[mm],np.cos(t)[Y,X][mm],np.sin(t)[Y,X][mm],color='r',headwidth=0,pivot='mid',scale=45); ax[2].quiver(X[mm],Y[mm],-np.sin(t)[Y,X][mm],np.cos(t)[Y,X][mm],color='b',headwidth=0,pivot='mid',scale=45); ax[2].set_aspect('equal'); plt.savefig('out/controle.png',dpi=70)
