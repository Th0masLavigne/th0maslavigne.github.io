"""Corticale fémorale, adulte jeune / âgé : image de type micro-scanner, procédurale (d'après la description de Zebaze et al. 2010)."""
import numpy as np, cv2
from histo import nz, st, G
from scipy.spatial import cKDTree
W,H=1750,1400; rs=np.random.default_rng(21); yy,xx=np.mgrid[0:H,0:W].astype('f4'); mm=25.*1.0      # 10 unités/mm x 2,5 px
def coupe(cx,cy,age,seed):
    rs=np.random.default_rng(seed); x=(xx-cx)/mm; y=(yy-cy)/mm; a=np.arctan2(y,x); r=np.hypot(x,y)
    # contour externe : presque circulaire, ligne âpre en arrière (vers le bas)
    d=((a-np.pi/2+np.pi)%(2*np.pi))-np.pi; Re=(13.2 if not age else 13.7)*(1+.035*np.cos(2*a+.5)+.018*np.cos(3*a+1.)+.060*np.exp(-(d/.13)**2)+.03*np.exp(-(d/.45)**2))
    nap=nz(rs,1,2048,60)[0]; na2=nz(rs,1,2048,18)[0]; ia=((a+np.pi)/(2*np.pi)*2047).astype(int); w=np.minimum((a+np.pi),(np.pi-a)).clip(0,.3)/.3
    ep=(6.6 if not age else 4.9)*(1+.10*np.cos(a-.4)+.05*nap[ia]*w)+.9*np.exp(-(d/.35)**2); Ri=Re-ep*(1+(.015 if not age else .05)*na2[ia]*w)
    ext=st(-.05,.05,Re-r+.03*nz(rs,H,W,10)); prof=(Re-r)/(Re-Ri)                                   # 0 au périoste, 1 à l'endoste
    os_=ext*st(-.05,.05,r-Ri)
    # ostéons : mosaïque de niveaux de gris, canaux de Havers
    n=5200; P=np.c_[rs.uniform(-16,16,n),rs.uniform(-16,16,n)]; q=np.c_[(x+.05*nz(rs,H,W,5)).ravel(),(y+.05*nz(rs,H,W,5)).ravel()]; sel=(np.abs(q)<16).all(1)
    D=np.full(H*W,9.,'f4'); I=np.zeros(H*W,int); dd,ii=cKDTree(P).query(q[sel],k=2,workers=2); D[sel]=dd[:,0]; I[sel]=ii[:,0]; D=D.reshape(H,W); I=I.reshape(H,W); D2=np.full(H*W,9.,'f4'); D2[sel]=dd[:,1]; D2=D2.reshape(H,W)
    ton=rs.normal(size=n)*.045; lam=.012*np.cos(2*np.pi*D/.055)*np.exp(-D/.2)
    v=.78+ton[I]+lam-.03*np.exp(-((D2-D)/.035)**2)+.02*nz(rs,H,W,40)
    rp=np.hypot(P[:,0],P[:,1]); ap=np.arctan2(P[:,1],P[:,0]); pr=prof[np.clip((P[:,1]*mm+cy).astype(int),0,H-1),np.clip((P[:,0]*mm+cx).astype(int),0,W-1)]
    base=rs.lognormal(np.log(.034 if not age else .05),.35,n)
    if age: base*=1+2.6*np.clip(pr,0,1.1)**2.2*rs.lognormal(-.12,.55,n)
    else: base*=1+.35*np.clip(pr,0,1)
    el=1+.10*np.sin(5*a+ton[I]*90); pore=1-st(-.035,.035,D-base[I]*el)
    if age:                                                          # pores confluents : résorption de la face interne (« trabécularisation »)
        g1=nz(rs,H,W,.42*mm,.30*mm); g2=nz(rs,H,W,.75*mm); seuil=np.interp(prof,[0,.35,.6,.85,1.05],[4.2,3.1,2.0,.85,.05]); pore=np.maximum(pore,st(-.10,.16,g1*.75+g2*.55-seuil))
    else:
        g1=nz(rs,H,W,.30*mm); seuil=np.interp(prof,[0,.7,.92,1.05],[4.5,3.9,2.7,1.5]); pore=np.maximum(pore,st(-.1,.16,g1-seuil))
    os_=os_*(1-pore)
    # quelques travées fines dans la cavité médullaire
    g=nz(rs,H,W,.8*mm); gg=nz(rs,H,W,.9*mm); tr=np.exp(-(g/.075)**2)*st(.2,.9,gg)*st(1.35 if not age else 1.62,1.0,prof)*st(.99,1.02,prof)*(.55 if not age else .8); os_=np.maximum(os_,tr*.75)
    return os_*np.clip(v,0,1),ext
A,ea=coupe(425,700,False,3); B,eb=coupe(1325,700,True,8); im=np.maximum(A,B)
im=G(im,.9); moelle=np.maximum(ea,eb)*.085*(1+.25*nz(rs,H,W,30)); im=np.maximum(im,moelle); im=im+.028+.012*rs.normal(size=im.shape)*1.3+.010*nz(rs,H,W,1.6)
for cx in(425,1325): im+=.0035*np.sin(np.hypot(xx-cx,yy-700)/4.2)                                   # légers anneaux du scanner
im=np.clip(im,0,1)**.92; cv2.imwrite('out/os2d.png',(im*255).astype('u1'))
