from bl import *; import sys, time, json
W=int(sys.argv[1]); spp=int(sys.argv[2]); s=reset(); s.view_settings.view_transform='Standard'
# anévrisme fusiforme en éléments finis : quart avant retiré ; sigma_theta_theta = p a / h (Laplace), h diminue quand la paroi s'étire
R0,L,h0=1.,9.6,.20; ne_z,ne_t,ne_h,sub=66,48,3,5
g=lambda x:np.exp(-np.abs(x/1.62)**2.3); rad=lambda x:R0*(1+1.28*g(x)); ep=lambda x:h0*(R0/rad(x))**.55; cy=lambda x:.22*g(x)
t0,t1=np.radians(78),np.radians(318)                               # angles gardés (0 : vers la droite de la coupe, 90 : haut/arrière)
def pt(x,th,e):
    a=rad(x)+e*ep(x); return np.stack([x,a*-np.cos(th)*1.0,a*np.sin(th)],-1)
cm=[(0,'#2b6cb0'),(.25,'#7fb8dc'),(.5,'#f4efc4'),(.75,'#f19a55'),(1,'#c5221f')]
sg=lambda x:rad(x)/ep(x); smin_,smax_=sg(9.),sg(0.)
def nappe(U,V,Pf,u,v,x):
    n1,n2=U.shape; P=Pf.reshape(-1,3); i=np.arange(n1*n2).reshape(n1,n2); F=np.c_[i[:-1,:-1].ravel(),i[1:,:-1].ravel(),i[1:,1:].ravel(),i[:-1,1:].ravel()]
    m_=mat; o=mesh('n',P,F,m_); attr(o,'u',u.ravel()); attr(o,'v',v.ravel()); attr(o,'sig',np.clip((sg(x)-smin_)/(smax_-smin_),0,1).ravel())
m=M('ef',Roughness=.6); 
def trait(a,w):
    f=m.math('FRACT',m.attr(a)); d=m.math('MINIMUM',f,m.math('SUBTRACT',1.,f)); return m.math('LESS_THAN',d,w)
c=m.ramp(m.attr('sig'),cm); c=m.mix(m.math('MULTIPLY',m.math('MAXIMUM',trait('u',.045),trait('v',.045)),.72),c,'#1b2a4a'); m.color(c); mat=m.m
th_=lambda n:np.linspace(0,1,n*sub+1); X=np.linspace(-L/2,L/2,ne_z*sub+1); TH=np.linspace(t0,t1,ne_t*sub+1)
for e in(0.,1.):
    x,th=np.meshgrid(X,TH,indexing='ij'); u,v=np.meshgrid(np.arange(len(X))/sub,np.arange(len(TH))/sub,indexing='ij'); nappe(x,th,pt(x,th,e),u,v,x)
E=np.linspace(0,1,ne_h*sub+1)
for th in(t0,t1):
    x,e=np.meshgrid(X,E,indexing='ij'); u,v=np.meshgrid(np.arange(len(X))/sub,np.arange(len(E))/sub,indexing='ij'); nappe(x,e,pt(x,np.full_like(x,th),e),u,v,x)
for xx in(-L/2,L/2):
    th,e=np.meshgrid(TH,E,indexing='ij'); u,v=np.meshgrid(np.arange(len(TH))/sub,np.arange(len(E))/sub,indexing='ij'); nappe(th,e,pt(np.full_like(th,xx),th,e),u,v,np.full_like(th,xx))
# repère : axe du vaisseau horizontal, ouverture vers l'observateur (−y)
c=(0,0,0); area((-6,-9,10),c,5,1000,(1,.98,.95)); area((8,-9,3),c,6,420); area((0,-4,-8),c,5,220)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.95
cam=camera((1.2,-20,9.),(0,0,0),ortho=10.6); H=int(W*.60); s.render.resolution_x=W; s.render.resolution_y=H; bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as wv
A=lambda *q:list(wv(s,cam,Vector(q)))[:2]
out=[]
for x in(-3.6,-1.9,0.,1.9,3.6):
    r=float(rad(x)); a=np.radians(90); out.append([A(x,0,0),A(x,0,r*.93),A(x,r*.0,-0.)])
json.dump(dict(fl=out),open('out/simu.json','w')); t=time.time(); render('out/simu.png',W,H,spp); print(time.time()-t)
