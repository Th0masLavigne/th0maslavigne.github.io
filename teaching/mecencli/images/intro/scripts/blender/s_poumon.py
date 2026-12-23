from bl import *; from histo import nz, st, G as flou; from geo import spline; import sys, time, cv2
from scipy.spatial import cKDTree
W=int(sys.argv[1]); spp=int(sys.argv[2]); rs=np.random.default_rng(17)
k=20.; WW,HH=1300,960; yy,xx=np.mgrid[0:HH,0:WW].astype('f4'); X=xx/k; Y=yy/k            # mm, 20 px/mm : 65 x 48 mm
# contour du lobe (mm), scissure en bas à droite
P=np.array([[4.5,24],[7,14],[14,7.5],[24,4.6],[35,4.8],[45,7],[54,12],[60,19.5],[61,27],[57.5,33],[50.5,35.5],[44.5,37],[38,41],[29,43.4],[19,42],[10.5,37],[5.6,31.5]]); C=spline(np.vstack([P,P[:3]]),900,s=.4); C=C[60:-60]
m=np.zeros((HH,WW),np.uint8); cv2.fillPoly(m,[np.round(spline(np.vstack([P,P[0]]),700,s=.3)*k*16).astype(np.int32)],1,shift=4); d=cv2.distanceTransform(m,cv2.DIST_L2,5)/k; d+=.05*nz(rs,HH,WW,20)*(d>0)
# alvéoles et canaux alvéolaires : mousse à deux échelles
def mousse(dens,seed,j=.9):
    r=np.random.default_rng(seed); n=int(65*48*dens); Q=np.c_[r.uniform(0,65,n),r.uniform(0,48,n)]; q=np.c_[(X+.05*nz(r,HH,WW,5)).ravel(),(Y+.05*nz(r,HH,WW,5)).ravel()]; dd,ii=cKDTree(Q).query(q,k=2,workers=2)
    e=(dd[:,1]-dd[:,0]).reshape(HH,WW); return e,ii[:,0].reshape(HH,WW),n
e1,i1,n1=mousse(11.,1); e2,i2,n2=mousse(2.6,2); a1=rs.uniform(.25,1.,n1)[i1]; a2=(rs.uniform(0,1,n2)<.10)[i2]*rs.uniform(.6,1,n2)[i2]
h=-.30*a1*st(.02,.17,e1)-.55*a2*st(.08,.34,e2)+.10*nz(rs,HH,WW,60)
col=np.array([.80,.40,.36])*(1+.0*h[...,None]); ton=nz(rs,HH,WW,110); ton2=nz(rs,HH,WW,35)
col=np.dstack([.86+.03*ton+.02*ton2,.60+.05*ton+.03*ton2,.56+.045*ton+.03*ton2])
prof=np.clip(-h/.9,0,1)[...,None]; col=col*(1-prof)+np.array([.60,.24,.22])*prof
# cloisons interlobulaires
Q=np.c_[rs.uniform(-5,70,60),rs.uniform(-5,53,60)]; dd,_=cKDTree(Q).query(np.c_[(X+.9*nz(rs,HH,WW,60)).ravel(),(Y+.9*nz(rs,HH,WW,60)).ravel()],k=2,workers=2); s_=(dd[:,1]-dd[:,0]).reshape(HH,WW); sp=np.exp(-(s_/.22)**2)*st(-.4,.6,nz(rs,HH,WW,70)); h=h*(1-.8*sp)+.05*sp; col=col*(1-.45*sp[...,None])+.45*sp[...,None]*np.array([.90,.66,.62])
# anthracose : fines taches grises
an=st(1.9,2.6,nz(rs,HH,WW,7))*st(.2,1.2,nz(rs,HH,WW,60)); col=col*(1-.55*an[...,None])+.55*an[...,None]*np.array([.16,.14,.17])
def tube_(D,R,ep,paroi,lum,fond,cart=0,seed=0):
    """D : distance au centre ; R rayon de la lumière ; ep épaisseur de paroi"""
    global h,col
    r=np.random.default_rng(seed+90); w=D/R; mur=st(-.06,.06,D-R)*(1-st(-.10,.10,D-R-ep)); trou=1-st(-.10,.05,D-R)
    if cart: bl=st(.0,.9,nz(r,HH,WW,1.0*k*min(1,R/2)))*np.exp(-((D-R-ep*.62)/(ep*.30))**2); 
    hm=.42*np.exp(-((D-R-ep*.45)/(ep*.75))**2); h=np.where(mur>.5,hm+.02*nz(r,HH,WW,3),h); h=h*(1-trou)+trou*(-fond*np.sqrt(np.clip(1-w*w,0,1))-.2)
    c=np.array(paroi)*(1+.05*nz(r,HH,WW,8)[...,None]); 
    if cart: c=c*(1-.8*bl[...,None])+.8*bl[...,None]*np.array([.90,.93,.95])
    col=col*(1-mur[...,None])+mur[...,None]*c; q=np.clip(1-w*w,0,1)[...,None]**.5; col=col*(1-trou[...,None])+trou[...,None]*(np.array(lum)*(1-.62*q)+np.array(lum)*.05*q)
    halo=np.exp(-np.clip(D-R-ep,0,9)/.35)*(D>R+ep); h[:]=h*(1-.7*halo)+.10*halo
def ell(x,y,a=1.,t=0.,s=0):
    r=np.random.default_rng(s); u=(X-x)*np.cos(t)+(Y-y)*np.sin(t); v=-(X-x)*np.sin(t)+(Y-y)*np.cos(t); an=np.arctan2(v,u); return np.hypot(u/np.sqrt(a),v*np.sqrt(a))*(1+.03*np.sin(2*an+r.uniform(0,6))+.025*np.sin(3*an+r.uniform(0,6))+.015*np.sin(5*an+r.uniform(0,6)))
br=dict(paroi=(.95,.84,.78),lum=(.62,.27,.25),fond=5.,cart=1); ar=dict(paroi=(.90,.66,.60),lum=(.42,.03,.05),fond=3.2)
BR=[(26.6,18.2,2.35,.75,1.12,.3),(15.6,29.2,1.15,.42,1.25,1.),(42.6,28.6,1.25,.45,1.2,2.2),(35.8,35.6,.80,.30,1.15,.4),(16.4,14.6,.85,.32,1.3,2.6),(48.6,17.0,.95,.34,1.2,.9),(9.8,24.6,.55,.22,1.2,0.),(53.6,26.4,.60,.23,1.3,1.4),(26.4,37.6,.58,.22,1.2,.4),(37.2,10.6,.62,.24,1.3,1.)]
AR=[(33.6,19.0,2.05,.40,1.10,1.0),(18.9,30.9,.95,.24,1.2,.4),(45.9,27.2,1.0,.25,1.15,.2),(38.0,34.2,.66,.18,1.2,1.),(18.5,13.0,.70,.19,1.2,.2),(50.8,18.6,.78,.2,1.2,.3),(11.2,23.6,.45,.13,1.2,0.),(55.2,25.4,.5,.14,1.2,0.),(27.8,36.6,.48,.14,1.2,0.),(38.7,9.9,.5,.14,1.2,0.),(28.6,28.4,.95,.18,1.25,.7),(8.6,31.6,.4,.12,1.,0.),(41.2,20.6,.55,.15,1.3,.5),(22.2,22.6,.42,.13,1.3,.5),(31.4,8.4,.38,.12,1.2,.5),(21.8,38.6,.36,.12,1.2,.5),(57.0,20.6,.4,.12,1.2,.5),(13.6,20.4,.38,.12,1.2,.5),(34.4,27.6,.42,.13,1.2,.5),(46.4,11.6,.4,.12,1.2,.4)]
for i,(x,y,R,ep,a,t) in enumerate(BR): tube_(ell(x,y,a,t,i),R,ep,seed=i,**br)
for i,(x,y,R,ep,a,t) in enumerate(AR): tube_(ell(x,y,a,t,40+i),R,ep,seed=40+i,**ar)
# plèvre : liseré lisse, bord arrondi, tranche
pl=1-st(.12,.40,d); h=h*(1-pl)+0*pl; col=col*(1-.7*pl[...,None])+.7*pl[...,None]*np.array([.80,.50,.47]); h=np.maximum(h,-4.6)
hb=np.where(d<1.3,-1.3+np.sqrt(np.clip(1.3**2-(1.3-d)**2,0,None)),0); h=h+hb*1.0
ok=(m>0); ds=1; ys,xs=np.nonzero(ok); idx=-np.ones(ok.shape,int); idx[ys,xs]=np.arange(len(ys)); V=np.c_[X[ys,xs]-32.5,24-Y[ys,xs],h[ys,xs]]
a,b,c_,d_=idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]; q=(a>=0)&(b>=0)&(c_>=0)&(d_>=0); F=np.c_[a[q],d_[q],c_[q],b[q]]
lin=lambda c:np.where(c<=.04045,c/12.92,((np.clip(c,0,1)+.055)/1.055)**2.4)
s=reset(); s.view_settings.look='AgX - Punchy'; mt=M('p',Roughness=.38,Subsurface_Weight=.35,Coat_Weight=.55,Coat_Roughness=.22); mt.b.inputs['Subsurface Radius'].default_value=(.8,.25,.2); mt.b.inputs['Subsurface Scale'].default_value=1
mt.color(mt.attr('col',True)); o=mesh('p',V,F,mt.m); attr(o,'col',lin(col[ys,xs]))
cn=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0][0][:,0]; B=np.c_[cn[:,0]/k-32.5,24-cn[:,1]/k]; nb=len(B); V2=np.vstack([np.c_[B,np.full(nb,-1.25)],np.c_[B*.985,np.full(nb,-6.)]]); i=np.arange(nb); j=(i+1)%nb
bo=M('bord',Roughness=.35,Subsurface_Weight=.3,Coat_Weight=.5); bo.b.inputs['Subsurface Radius'].default_value=(.8,.25,.2); bo.b.inputs['Subsurface Scale'].default_value=1; bo.color(bo.ramp(bo.noise(.3,5),[(.3,'#b9665e'),(.7,'#dc988d')])); mesh('b',V2,np.c_[i,j,j+nb,i+nb],bo.m)
area((-45,45,60),(0,0,0),18,60000,(1,.97,.93)); area((60,-20,45),(0,0,0),40,26000,(.92,.96,1)); area((0,-60,40),(0,0,0),30,12000)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.5
camera((0,-22,90),(0,0,-1),ortho=64); t=time.time(); render('out/poumon.png',W,int(W*47/64),spp); print(time.time()-t)
