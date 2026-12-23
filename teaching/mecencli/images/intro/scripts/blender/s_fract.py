from bl import *; import pickle, sys, time, json
kind=sys.argv[1]; W=int(sys.argv[2]); spp=int(sys.argv[3])
F=pickle.load(open('mesh/fracture.pkl','rb')); xc,zb,zt=F['xc'],F['zb'],F['zt']; X0=F['X']
v,f=F['os' if kind=='os' else 'zoom']; v=v.copy()
xa,xb=X0[:,0].min()+.035,X0[:,0].max()-.045                                  # appuis
zc=(zb+zt)/2
def teinte(v):
    M=np.clip(np.minimum((v[:,0]-xa)/(xc-xa),(xb-v[:,0])/(xb-xc)),0,1); return M*np.clip((v[:,2]-zc)/((zt-zb)/2),-1,1)
t0=teinte(v)
# légère flexion autour du côté comprimé : la fissure s'ouvre vers le bas
def plie(v,a=np.radians(1.6)):
    s=v[:,0]-xc; k=np.tanh(s/.006); th=-a*k; dz=v[:,2]-zt; q=v.copy(); q[:,0]=xc+s*np.cos(th)-dz*np.sin(th)*-1*-1; q[:,2]=zt+dz*np.cos(th)-abs(s)*np.sin(a)*-1; return q
q=v.copy(); s_=v[:,0]-xc; a=np.radians(1.5); k=np.tanh(s_/.004)
q[:,0]=v[:,0]-k*np.sin(a)*(v[:,2]-zt)*1.0; q[:,2]=v[:,2]+np.sqrt(s_**2+.004**2)*np.sin(a)
v=q
def bas0(x,w=.006): q=v[abs(v[:,0]-x)<w]; return q[:,2].min()
al=0.
if kind=='os':
    for _ in range(3):
        d=np.arctan2(bas0(xb)-bas0(xa),xb-xa); al+=d; ca,sa=np.cos(d),np.sin(d); v=np.c_[ca*v[:,0]+sa*v[:,2],v[:,1],-sa*v[:,0]+ca*v[:,2]]
if kind=='zoom':
    d=-.0215; ca,sa=np.cos(d),np.sin(d); m_=np.array([xc,0,zc]); v=v-m_; v=np.c_[ca*v[:,0]+sa*v[:,2],v[:,1],-sa*v[:,0]+ca*v[:,2]]+m_
print('al',al); s=reset(); s.view_settings.look='AgX - Punchy'
m=M('os',Roughness=.5,Subsurface_Weight=.12); m.b.inputs['Subsurface Radius'].default_value=(.004,.0025,.0015); m.b.inputs['Subsurface Scale'].default_value=1
base=m.ramp(m.noise(60,8,.62),[(.3,'#c9a873'),(.65,'#e9d6b0')])
mp=m.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(40,700,700); m.l(m.objpos(),mp.inputs['Vector']); gr=m.noise(1,5,.6,mp.outputs[0])   # stries longitudinales
base=m.mix(m.ramp(gr,[(.52,(0,0,0,1)),(.72,(.16,.16,.16,1) if kind=='os' else (.35,.35,.35,1))]),base,'#a98a5e')
te=m.attr('t'); base=m.mix(m.math('MULTIPLY',m.math('MAXIMUM',te,0.),.85),base,'#1583cc'); base=m.mix(m.math('MULTIPLY',m.math('MAXIMUM',m.math('MULTIPLY',te,-1.),0.),.85),base,'#dd4a22')
base=m.mix(m.attr('dedans'),base,'#8e4a38'); m.color(base); m.bump(gr,.08 if kind=='os' else .25,.0006); m.bump(m.noise(300,6,.6),.18,.0009)
o=mesh('os',v,f,m.m,lap=5 if kind=='os' else 3); attr(o,'t',t0)
# profondeur sous la surface : surfaces de rupture et canal, plus rouges
from scipy.spatial import cKDTree
import trimesh
V0=F['os' if kind=='os' else 'zoom'][0]
if kind=='zoom':
    # distance au profil moyen de la diaphyse : rayon local par rapport à l'enveloppe
    cy=(V0[:,1].min()+V0[:,1].max())/2; th=np.arctan2(V0[:,2]-zc,V0[:,1]-cy); r=np.hypot(V0[:,2]-zc,V0[:,1]-cy); b=((th+np.pi)/(2*np.pi)*180).astype(int)%180; xb_=((V0[:,0]-V0[:,0].min())/.004).astype(int)
    R=np.zeros((xb_.max()+1,180)); np.maximum.at(R,(xb_,b),r); from scipy.ndimage import maximum_filter,uniform_filter; R=uniform_filter(maximum_filter(R,(3,3),mode='nearest'),(1,3)); dep=R[xb_,b]-r
    attr(o,'dedans',np.clip((dep-.0012)/.002,0,1)*.55+np.clip((dep-.0052)/.001,0,1)*.4)
else: attr(o,'dedans',np.zeros(len(V0)))
acier=M('acier',Metallic=.9,Roughness=.28); acier.color(acier.ramp(acier.noise(30,2),[(0,'#8a93a3'),(1,'#aab2c0')]))
def cyl(x,z,r,L=.05,y=0):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=L,location=(x,y,z),rotation=(math.pi/2,0,0),vertices=96); c=bpy.context.object; c.data.shade_smooth(); mo=c.modifiers.new('b','BEVEL'); mo.width=.0008; mo.segments=3; c.data.materials.append(acier.m)
def bas(x,w=.004): q=v[abs(v[:,0]-x)<w]; return q[:,2].min(),q[:,2].max(),(q[:,1].min()+q[:,1].max())/2
info={}
if kind=='zoom':
    mo=M('moelle',Roughness=.4,Subsurface_Weight=.3); mo.b.inputs['Subsurface Radius'].default_value=(.004,.001,.0006); mo.b.inputs['Subsurface Scale'].default_value=1
    mo.color(mo.ramp(mo.noise(900,4),[(.35,'#5a1a14'),(.7,'#96402c')])); q=v[abs(v[:,0]-xc)<.02]
    bpy.ops.mesh.primitive_cylinder_add(radius=.0068,depth=.054,location=(xc,(q[:,1].min()+q[:,1].max())/2,zc),rotation=(0,math.pi/2,0),vertices=64); bpy.context.object.data.materials.append(mo.m); bpy.context.object.data.shade_smooth()
if kind=='os':
    r=.0085
    for nme,x in(('a',xa),('b',xb)):
        zz,_,y=bas(x,.006); cyl(x,zz-r,r,.055,y); info[nme]=[x,zz-2*r]
        bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,zz-2*r-.004)); c=bpy.context.object; c.scale=(.034,.06,.008); mo=c.modifiers.new('b','BEVEL'); mo.width=.0012; mo.segments=3; c.data.materials.append(acier.m)
        info[nme]=[x,zz-2*r-.008]
    _,zz,y=bas(xc,.006); cyl(xc,zz+r*.8,r*.8,.05,y); info['f']=[xc,zz+2*r*.8]; info['bas']=[xc,bas(xc)[0]]
    c=((v[:,0].min()+v[:,0].max())/2,0,(v[:,2].min()+v[:,2].max())/2-.004); wd=.50; hgt=.36
    area((-.2,-.5,.7),c,.35,14,(1,.97,.92)); area((.5,-.8,.1),c,.7,6,(.92,.96,1)); area((0,.5,.5),c,.5,6)
    cam=camera((c[0]+.10,-2,c[2]+.22),c,ortho=wd)
else:
    c=(xc-.001,0,zc-.001); wd=.044; hgt=1.
    area((-.10,-.30,.22),c,.10,1.6,(1,.96,.9)); area((.2,-.3,-.08),c,.2,.9,(.95,.97,1)); area((0,.3,.2),c,.2,.6)
    cam=camera((c[0]+.10,-.6,c[2]-.10),c,ortho=wd)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.42
bpy.context.view_layer.update(); H=int(W*hgt); s.render.resolution_x=W; s.render.resolution_y=H
from bpy_extras.object_utils import world_to_camera_view as wv
json.dump({k:list(wv(s,cam,Vector((x,0,z))))[:2] for k,(x,z) in info.items()},open(f'out/fract_{kind}.json','w'))
t=time.time(); render(f'out/fract_{kind}.png',W,H,spp); print(time.time()-t)
