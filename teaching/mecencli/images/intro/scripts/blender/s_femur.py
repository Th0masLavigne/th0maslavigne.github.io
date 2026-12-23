from bl import *; import pickle, trimesh, sys, time, json
W=int(sys.argv[1]); spp=int(sys.argv[2])
Z=np.load('mesh/femur_sec.npz'); F=pickle.load(open('mesh/femurG.pkl','rb')); hh=np.load('mesh/femur_h.npz'); h=hh['h']; cx=hh['cortex'].astype(float)
eu,ew,n,o=Z['eu'],Z['ew'],Z['n'],Z['o']; u0,w0,px,zb=[float(Z[k]) for k in('u0','w0','px','zb')]; mask=Z['mask'].astype(bool)
T=np.c_[(F['v']-o)@eu,(F['v']-o)@ew,(F['v']-o)@n]
m=trimesh.Trimesh(T,F['f'],process=False)
m=trimesh.intersections.slice_mesh_plane(m,[0,0,-1],[0,0,0]); m=trimesh.intersections.slice_mesh_plane(m,[0,1,0],[0,zb,0])
to=lambda q:np.c_[q[:,0],-q[:,2],q[:,1]]                        # repère Blender : x droite, z haut, observateur en -y
s=reset(); s.view_settings.look='AgX - Medium High Contrast'
ext=M('ext',Roughness=.5,Subsurface_Weight=.12); ext.b.inputs['Subsurface Radius'].default_value=(.004,.0025,.0015); ext.b.inputs['Subsurface Scale'].default_value=1
ext.color(ext.ramp(ext.noise(70,8,.6),[(.3,'#cfb890'),(.65,'#ecdfc4')])); ext.bump(ext.noise(320,6,.65),.25,.0012)
sec=M('sec',Roughness=.6,Subsurface_Weight=.1); sec.b.inputs['Subsurface Radius'].default_value=(.0015,.001,.0006); sec.b.inputs['Subsurface Scale'].default_value=1
sec.color(sec.mix(sec.ramp(sec.noise(90,6,.6),[(.35,(0,0,0,1)),(.75,(.35,.35,.35,1))]),sec.ramp(sec.attr('prof'),[(0,'#6e4636'),(.32,'#a27a56'),(.75,'#e2cfab'),(1,'#f0e4ca')]),'#c9a878'))
mesh('ext',to(m.vertices),m.faces,ext.m)
# coupe : grille à relief
st=1; ys,xs=np.nonzero(mask); idx=-np.ones(mask.shape,int); idx[ys,xs]=np.arange(len(ys))
P=np.c_[xs*px+u0,ys*px+w0,h[ys,xs]]; a=idx[:-1,:-1]; b=idx[:-1,1:]; c=idx[1:,1:]; d=idx[1:,:-1]; ok=(a>=0)&(b>=0)&(c>=0)&(d>=0)
ob=mesh('sec',to(P),np.c_[a[ok],b[ok],c[ok],d[ok]],sec.m); attr(ob,'prof',np.clip(1+P[:,2]/7e-3,0,1))
c=(.0150,0,-.0305)
area((-.28,-.30,.30),c,.10,2.6,(1,.96,.9)); area((.35,-.45,.05),c,.4,1.0,(.92,.96,1)); area((-.05,-.6,-.2),c,.5,.7)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.35
cam=camera((c[0]-.10,-.6,c[2]+.075),c,ortho=.142); bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as wv
H=int(W*1.36); s.render.resolution_x=W; s.render.resolution_y=H
pr=lambda u,w,t:list(wv(s,cam,Vector((u,-t,w))))[:2]
A0=pr(0,0,0); A1=pr(.01,0,0); A2=pr(0,.01,0); json.dump(dict(o=A0,u=[(A1[i]-A0[i])/.01 for i in(0,1)],w=[(A2[i]-A0[i])/.01 for i in(0,1)]),open('out/femur_proj.json','w'))
t=time.time(); render('out/femur.png',W,H,spp); print(time.time()-t)
