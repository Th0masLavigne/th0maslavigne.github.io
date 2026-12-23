from bl import *; from geo import *
import pickle, sys, time
kind=sys.argv[1]; W=int(sys.argv[2]); spp=int(sys.argv[3])
s=reset(); s.view_settings.look='AgX - Base Contrast'
def os_mat(c='#e9dcc3',d='#cdb896'):
    m=M('os',Roughness=.55,Subsurface_Weight=.12); m.b.inputs['Subsurface Radius'].default_value=(.004,.0025,.0015); m.b.inputs['Subsurface Scale'].default_value=1
    n=m.noise(60,8,.6); m.color(m.ramp(n,[(.3,d),(.6,c)])); m.bump(m.noise(260,6,.65),.25,.0015); return m.m
def disque():
    m=M('dis',Roughness=.45,Subsurface_Weight=.2); m.b.inputs['Subsurface Radius'].default_value=(.004,.003,.002); m.b.inputs['Subsurface Scale'].default_value=1
    m.color(m.ramp(m.noise(120,5),[(.3,'#b9b3a4'),(.7,'#ddd8c8')])); return m.m
def rein():
    m=M('rein',Roughness=.32,Subsurface_Weight=.25,Coat_Weight=.35,Coat_Roughness=.25); m.b.inputs['Subsurface Radius'].default_value=(.004,.0012,.0008); m.b.inputs['Subsurface Scale'].default_value=1
    m.color(m.ramp(m.noise(55,8,.6),[(.3,'#6d2a24'),(.7,'#9a4438')])); m.bump(m.noise(160,5,.6),.25,.0015); return m.m
def artere():
    m=M('art',Roughness=.36,Subsurface_Weight=.3,Coat_Weight=.5,Coat_Roughness=.22); m.b.inputs['Subsurface Radius'].default_value=(.004,.001,.0006); m.b.inputs['Subsurface Scale'].default_value=1
    base=m.ramp(m.noise(45,7,.6),[(.28,'#7d1512'),(.55,'#a8231d'),(.8,'#c04438')])
    # fines fibres circonférentielles et vasa vasorum
    p=m.objpos(); mp=m.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(60,60,900); m.l(p,mp.inputs['Vector']); fib=m.noise(1,4,.6,mp.outputs[0])
    wob=m.n('ShaderNodeVectorMath'); wob.operation='ADD'; nz=m.n('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=90; nz.inputs['Detail'].default_value=4
    m.l(p,nz.inputs['Vector']); sc=m.n('ShaderNodeVectorMath'); sc.operation='SCALE'; sc.inputs[3].default_value=.012; m.l(nz.outputs['Color'],sc.inputs[0]); m.l(p,wob.inputs[0]); m.l(sc.outputs[0],wob.inputs[1])
    vo=m.n('ShaderNodeTexVoronoi'); vo.feature='DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value=95; m.l(wob.outputs[0],vo.inputs['Vector'])
    vv=m.ramp(vo.outputs['Distance'],[(0,(1,1,1,1)),(.035,(0,0,0,1))]); mask=m.ramp(m.noise(38,3),[(.45,(0,0,0,1)),(.62,(1,1,1,1))])
    c=m.mix(m.math('MULTIPLY',m.math('MULTIPLY',vv,mask),.55),base,'#5e0f12')
    # reflets jaunâtres (graisse de l'adventice)
    c=m.mix(m.ramp(m.noise(70,6,.65),[(.6,(0,0,0,1)),(.8,(.45,.45,.45,1))]),c,'#d9a978'); m.color(c)
    m.bump(fib,.18,.0008); m.bump(m.noise(140,5,.6),.3,.0016); return m.m
O,D,R,AR=os_mat(),disque(),rein(),artere()
for i in ['FJ3157','FJ3159','FJ3162','FJ3165','FJ3168','FJ3393','FJ3152','FJ3288']+[p[0] for p in bp4.find('twelfth thoracic vert')+bp4.find('eleventh thoracic vert')]: mesh(i,*bp4.mesh(i),O,sub=2)
for p in bp4.find('intervertebral disk of'): 
    if 'lumbar' in p[1] or 'twelfth' in p[1] or 'eleventh' in p[1]: mesh(p[0],*bp4.mesh(p[0]),D,sub=1)
for i in ['FJ3145','FJ3147']: mesh(i,*bp4.mesh(i),R,sub=3,lap=70)
v,f,info=pickle.load(open(f'mesh/aorte_{kind}.pkl','rb')); mesh('aorte',v,f,AR,lap=6)
c=(.004,0,1.083)
area((.35,-.75,1.65),c,.35,9,(1,.97,.93)); area((-.75,-.6,1.15),c,.7,4,(.92,.96,1)); area((0,.3,1.7),c,.5,5)
camera((c[0]+.10,-2.2,c[2]+.12),(c[0],c[1],c[2]-.004),lens=300 if 0 else 340)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.5
t=time.time(); render(f'out/aorte_{kind}.png',W,int(W*1.2),spp); print(time.time()-t)
