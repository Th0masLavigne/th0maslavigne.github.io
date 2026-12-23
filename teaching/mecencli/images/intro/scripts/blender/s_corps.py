from bl import *; from geo import *; import sys, time, json
W=int(sys.argv[1]); spp=int(sys.argv[2]); s=reset(); s.view_settings.look='AgX - Punchy'
def mat(nm,a,b,sc=40,ss=.15,rough=.42,coat=.15,bump=.15):
    m=M(nm,Roughness=rough,Subsurface_Weight=ss,Coat_Weight=coat); m.b.inputs['Subsurface Radius'].default_value=(.004,.002,.0015); m.b.inputs['Subsurface Scale'].default_value=1
    m.color(m.ramp(m.noise(sc,6,.6),[(.3,a),(.7,b)])); m.bump(m.noise(sc*4,5,.6),bump,.002); return m
os_=mat('os','#6db9ea','#cfeafa',30); dent=mat('dent','#dbeefa','#ffffff',30,rough=.2); disc=mat('disc','#7db4d3','#a5cde3')
cerv=mat('cerv','#cf6a66','#f0a39b',60); foie=mat('foie','#6f1f1a','#96352b',30,coat=.5,rough=.3); coeur=mat('coeur','#a3201d','#cf463c',50,coat=.5,rough=.3); art=mat('art','#a8130f','#cf2a22',40,coat=.4,rough=.3)
tend=mat('tend','#e6e2da','#fbf8f2',90,rough=.35)
def muscle():
    m=M('mus',Roughness=.4,Subsurface_Weight=.2,Coat_Weight=.3,Coat_Roughness=.35); m.b.inputs['Subsurface Radius'].default_value=(.004,.0012,.001); m.b.inputs['Subsurface Scale'].default_value=1
    mp=m.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(330,330,14); m.l(m.objpos(),mp.inputs['Vector']); g=m.noise(1,5,.6,mp.outputs[0]); m.color(m.ramp(g,[(.32,'#8c2620'),(.55,'#bb4438'),(.72,'#dc8172')])); m.bump(g,.35,.002); return m
mus=muscle()
def crane():
    m=mat('crane','#7cc0ea','#d6edfa',30); t=m.t; tr=m.n('ShaderNodeBsdfTransparent'); mx=m.n('ShaderNodeMixShader'); lw=m.n('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value=.35
    m.l(m.ramp(lw.outputs['Facing'],[(0,(.03,.03,.03,1)),(.6,(.10,.10,.10,1)),(1,(.80,.80,.80,1))]),mx.inputs[0]); m.l(tr.outputs[0],mx.inputs[1]); m.l(m.b.outputs[0],mx.inputs[2]); m.l(mx.outputs[0],m.out.inputs['Surface']); return m
cra=crane()
exclu=('tibialis','fibularis','tract','levator','subscapularis','gingiva','alar cart','arytenoid','corniculate','cuneiform cart','cricoid','thyroid','hyoid','muscle')
calv=('frontal bone','parietal bone','occipital bone','temporal bone','sphenoid')
def part(p,m,sub=1,lap=0): sub=0; mesh(p['id'],*bp4.mesh(p['id']),m.m,sub=sub,lap=lap)
for p in bp4.A['parts']:
    n=p['name'].lower(); y=p['system']; z0,z1=p['bounds'][0][1],p['bounds'][1][1]
    if y=='skeletal':
        if any(e in n for e in exclu): continue
        if any(e in n for e in calv): part(p,cra)
        elif 'tooth' in n: part(p,dent)
        elif 'disk' in n or 'costal cart' in n: part(p,disc,0)
        else: part(p,os_)
    elif y=='nervous' and ('gyrus' in n or 'lobule' in n or 'occipital lobe' in n or 'cerebellum' in n): part(p,cerv,0)
    elif y=='cardiac' and n in('wall of ventricle','wall of left atrium','wall of right atrium'): part(p,coeur)
    elif y=='arterial':
        big=('aorta','iliac','femoral artery','popliteal','subclavian','axillary','brachial artery','radial artery','ulnar artery','carotid','tibial artery','renal artery','brachiocephalic','fibular artery','dorsalis pedis','pulmonary trunk')
        if any(b in n for b in big) and not any(e in n for e in('branch','recurrent','segmental','division','muscular')): part(p,art,0)
    elif y=='muscular' and 'right' in n and (z1<1.0 and z0>.02 and z1-z0>.10): part(p,mus)
    elif n.startswith('right') and any(e in n for e in('tibialis','fibularis longus','tract')): part(p,mus)
# foie : forme propre (absent du modèle), union lissée d'ellipsoïdes
h=.002; lo=np.array([-.17,-.13,1.10]); n=np.array([140,100,110]); G=np.stack(np.meshgrid(*[lo[i]+h*np.arange(n[i]) for i in range(3)],indexing='ij'),-1)
el=lambda c,r:(np.linalg.norm((G-np.array(c))/np.array(r),axis=-1)-1)*min(r)
D=smin(el((-.066,-.020,1.212),(.070,.075,.064)),el((-.005,-.050,1.232),(.085,.040,.036)),.03); v,f=mc(D.astype('f4'),lo,h); mesh('foie',v,f,foie.m,lap=12)
# tendon rotulien et quadricipital (bande aplatie)
va,_=bp4.mesh('FJ3381'); vt,_=bp4.mesh(bp4.find('right tibia')[0][0] if bp4.find('right tibia')[0][1]=='Right tibia' else [p for p in bp4.find('right tibia') if p[1]=='Right tibia'][0][0])
c=(va.min(0)+va.max(0))/2; zt=vt[:,2].max(); q=vt[abs(vt[:,2]-(zt-.050))<.012]; tt=q[np.argmin(q[:,1])]
P=spline([c+[0,-.012,-.012],c+[0,-.013,-.030],tt+[0,-.004,.004],tt+[0,-.002,-.014]],24); lo=P.min(0)-.03; n=np.ceil((P.max(0)+.03-lo)/.001).astype(int); G=np.stack(np.meshgrid(*[lo[i]+.001*np.arange(n[i]) for i in range(3)],indexing='ij'),-1)
Gs=G.copy(); Gs[...,0]=c[0]+(G[...,0]-np.interp(G[...,2],P[::-1,2],P[::-1,0]))*np.interp(G[...,2],[P[-1,2],P[0,2]],[.62,.40]); Ps=P.copy(); Ps[:,0]=c[0]; D=seg_dist(Gs,Ps,np.full(24,.0045)); v,f=mc(D,lo,.001); mesh('tr',v,f,tend.m,lap=3)
# peau : deuxième passe (contours seulement), composée ensuite, sans bruit de transparence
v,f=bp4.mesh('FJ2810'); d=np.hypot((v[:,0])/.075,(v[:,2]-.855)/.075); m=M('peau'); lw=m.n('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value=.5; em=m.n('ShaderNodeEmission'); cb=m.n('ShaderNodeCombineColor')
m.l(lw.outputs['Facing'],cb.inputs[0]); m.l(m.attr('op'),cb.inputs[1]); m.l(cb.outputs[0],em.inputs[0]); m.l(em.outputs[0],m.out.inputs['Surface'])
peau=mesh('peau',v,f,m.m,lap=4); attr(peau,'op',np.where(v[:,1]<0,np.clip((d-.85)/.5,0,1),1.)); peau.hide_render=True
c=(0,0,.862); area((-1.6,-2.6,2.6),c,1.2,120,(1,.97,.93)); area((2.2,-2.4,1.0),c,1.6,60,(.92,.96,1)); area((0,2,2.2),c,1.5,60)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.55
cam=camera((0,-6,1.0),c,ortho=1.80); s.cycles.transparent_max_bounces=32
H=int(W*1.0/.42); s.render.resolution_x=W; s.render.resolution_y=H; bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as wv
pts=dict(cerveau=(-.045,-.05,1.665),dents=(-.012,-.09,1.548),os1=None,foie=(-.075,-.08,1.20),muscle=None,tendon=tuple(P[12]),vaisseaux=None,peau=None,os2=None)
def cen(i): v,_=bp4.mesh(i); return tuple((v.min(0)+v.max(0))/2)
idn=lambda nm:[p['id'] for p in bp4.A['parts'] if p['name']==nm][0]
pts['os1']=cen('FJ3368'); pts['muscle']=cen('FJ1442'); pts['os2']=cen(idn('Left tibia')); 
va=[p for p in bp4.A['parts'] if p['name']=='Left brachial artery']; pts['vaisseaux']=cen(va[0]['id']) if va else cen('FJ3466')
rep={k:list(wv(s,cam,Vector(q)))[:2] for k,q in pts.items() if q}; rep['peau']=[.705,.62]
json.dump(rep,open('out/corps.json','w'))
t=time.time(); render('out/corps_int.png',W,H,spp,exposure=.35); print(time.time()-t)
for o in bpy.data.objects:
    if o.type=='MESH': o.hide_render=(o!=peau)
s.view_settings.view_transform='Raw'; s.view_settings.look='None'; render('out/corps_peau.png',W,H,32); print(time.time()-t)
