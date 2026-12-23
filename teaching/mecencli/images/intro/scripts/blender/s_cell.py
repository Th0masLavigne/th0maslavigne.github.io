"""Remodelage (repos / charge) et tissu en bioréacteur : fibres de collagène et fibroblastes en 3D."""
from bl import *; from tubes import *; from geo import seg_dist, smin, mc; import sys, time
kind=sys.argv[1]; W=int(sys.argv[2]); spp=int(sys.argv[3]); rs=np.random.default_rng({'repos':5,'charge':9,'bio':12}[kind])
s=reset(); s.view_settings.look='AgX - Punchy'
def mat_fibre():
    m=M('fib',Roughness=.42,Subsurface_Weight=.35,Coat_Weight=.2); m.b.inputs['Subsurface Radius'].default_value=(.10,.07,.05); m.b.inputs['Subsurface Scale'].default_value=1
    base=m.ramp(m.noise(1.1,5,.6),[(.3,'#dcc39a'),(.7,'#f7ebd2')]); st_=m.math('SINE',m.math('MULTIPLY',m.attr('s'),2*np.pi/.11)); m.color(m.mix(m.math('MULTIPLY_ADD',st_,.06,.06),base,'#8d6a45')); return m.m
def mat_cell():
    m=M('cel',Roughness=.38,Subsurface_Weight=.55,Coat_Weight=.35,Coat_Roughness=.3); m.b.inputs['Subsurface Radius'].default_value=(.22,.06,.05); m.b.inputs['Subsurface Scale'].default_value=1
    base=m.ramp(m.noise(4,6,.6),[(.3,'#c8514d'),(.7,'#ec938a')]); base=m.mix(m.attr('noyau'),base,m.ramp(m.noise(9,5,.6),[(.35,'#3b2a73'),(.7,'#6a56b0')])); m.color(base); m.bump(m.noise(6,6,.6),.35,.05); return m.m
def cellule(c,ang,forme,rs,h=.035):
    """forme 'etoile' ou 'fuseau' ; maillage par union lissée de capsules"""
    P=[]
    if forme=='etoile':
        nb=rs.integers(4,7); a0=rs.uniform(0,6.28); P.append((np.array([[-.28,0,0],[.28,.05,0]]),np.array([.40,.36])))
        for i in range(nb):
            a=a0+2*np.pi*i/nb+rs.normal()*.25; L=rs.uniform(1.25,2.5); q=np.linspace(0,1,11); b=rs.normal()*.35
            P.append((np.c_[q*L*np.cos(a+b*q),q*L*np.sin(a+b*q),rs.normal()*.22*q**2-.06*q],np.interp(q,[0,.22,.6,1],[.32,.17,.075,.03])))
        nz=.40
    else:
        q=np.linspace(-1,1,25); L=rs.uniform(2.1,2.7); b=rs.normal()*.10
        P.append((np.c_[q*L,.10*np.sin(q*2.2+rs.uniform(0,6))+b*q*q,.05*np.sin(q*3)],np.maximum(.33*np.exp(-(q/.36)**2)+.10*(1-abs(q))+.022,.02)))
        if rs.random()<.6: q2=np.linspace(0,1,8); g=rs.choice([-1,1]); P.append((np.c_[g*(.5+q2*1.1),.05+.30*q2*rs.choice([-1,1]),0*q2],np.interp(q2,[0,1],[.11,.025])))
        nz=.33
    al=np.vstack([p for p,_ in P]); lo=al.min(0)-.5; hi=al.max(0)+.5; lo[2]=min(lo[2],-.6); hi[2]=max(hi[2],.75); n=np.ceil((hi-lo)/h).astype(int)
    G=np.stack(np.meshgrid(*[lo[i]+h*np.arange(n[i]) for i in range(3)],indexing='ij'),-1).astype('f4'); D=np.full(n,1.,'f4')
    for p,r in P: D=smin(D,seg_dist(G,p,r),.16 if forme=='etoile' else .08)
    e=np.array([1.15,.80,.62] if forme=='etoile' else [1.75,.72,.66]); zn=.13 if forme=='etoile' else .25; q=G-np.array([0,0,zn]); dn=(np.linalg.norm(q/e,axis=-1)-nz)*.75; D=smin(D,dn-.05,.10)
    v,f=mc(D,lo,h); ny=np.clip((.135-(np.linalg.norm((v-[0,0,zn])/e,axis=1)-nz)*.75)/.05,0,1)*np.clip((v[:,2]-.10)/.10,0,1)
    ca,sa=np.cos(ang),np.sin(ang); v=np.c_[ca*v[:,0]-sa*v[:,1],sa*v[:,0]+ca*v[:,1],v[:,2]*.85]+np.asarray(c)
    return v,f,ny
def lig(L,n,amp,lam,rs): 
    x=np.linspace(-L/2,L/2,n); ph=2*np.pi*x/lam+rs.uniform(0,6.28)+smooth1(rs.normal(size=(n,1)),n/9)[:,0]*np.sqrt(n/9)*1.0; return x,amp*np.sin(ph),.5*amp*np.cos(ph*.7)
pk=Pack(); cel=[]
if kind in('repos','charge'):
    HX,HY=6.6,5.4
    if kind=='repos':
        for i in range(185):
            z=-4.0+3.75*(i/184)**.9; a=rs.uniform(0,np.pi); n=150; x,y,w=lig(20,n,rs.uniform(.10,.34),rs.uniform(1.8,3.8),rs); d=smooth1(rs.normal(size=(n,2)),n/5)*np.sqrt(n/5)*.8; c=rs.uniform(-1,1,2)*[HX,HY]
            faisceau(pk,np.c_[c[0]+x*np.cos(a)-(y+d[:,0])*np.sin(a),c[1]+x*np.sin(a)+(y+d[:,0])*np.cos(a),z+w+.35*d[:,1]],rs.choice([.05,.08,.13],p=[.4,.4,.2]),int(rs.integers(4,8)),.032,rs,6,torsion=2.)
        for c,a in [((-3.7,1.9,.12),.4),((.9,2.6,.18),2.),((3.9,.3,.15),1.),((-1.1,-1.2,.2),0.2),((-4.3,-2.9,.1),2.6),((2.5,-3.0,.15),1.4)]: cel.append((c,a,'etoile'))
    else:
        for i in range(300):
            z=-3.0+2.9*(i/299); a=rs.normal()*.045; n=130; x,y,w=lig(20,n,rs.uniform(.02,.07),rs.uniform(3,5),rs); d=smooth1(rs.normal(size=(n,2)),n/4)*np.sqrt(n/4)*.14; c=(rs.uniform(-2,2),rs.uniform(-1,1)*(HY+.4))
            faisceau(pk,np.c_[c[0]+x*np.cos(a)-(y+d[:,0])*np.sin(a),c[1]+x*np.sin(a)+(y+d[:,0])*np.cos(a),z+w+.5*d[:,1]],rs.choice([.06,.10,.17],p=[.35,.4,.25]),int(rs.integers(5,10)),.035,rs,6,torsion=1.)
        for c,a in [((-3.3,3.1,.16),.03),((2.6,2.3,.2),-.04),((-.6,.5,.2),.05),((4.2,-.9,.16),.0),((-3.9,-1.5,.18),-.03),((1.0,-2.7,.2),.04)]: cel.append((c,a,'fuseau'))
    tgt=(0,0,-.4); cam=((1.2,-7.5,15),tgt); ow=11.6; hgt=.82
else:
    HX,HY=5.0,2.6
    for i in range(170):
        z=-.55+.62*(i/169); n=150; x,y,w=lig(2*HX+1.6,n,rs.uniform(.03,.09),rs.uniform(1.6,3.2),rs); d=smooth1(rs.normal(size=(n,2)),n/4)*np.sqrt(n/4)*.20; yc=rs.uniform(-1,1)*HY*(1-.0); env=1-.16*np.cos(np.clip(x/HX,-1,1)*np.pi/2)
        faisceau(pk,np.c_[x,(yc+y+d[:,0])*env,z*env+w+.3*d[:,1]],rs.uniform(.06,.12),int(rs.integers(3,6)),.045,rs,7,torsion=1.)
    for i in range(13):
        x=-3.9+7.8*(i%7)/6+rs.normal()*.25 if i<7 else -3.2+6.6*((i-7)%6)/5+rs.normal()*.3; y=(rs.uniform(-1,1)*2.0) if 0 else ([1.5,-.6,.7,-1.5,1.7,-.2,1.0,-1.7,.2,-1.0,1.2,-1.6,.1][i]); cel.append(((x,y,.22),rs.normal()*.05,'fuseau'))
    tgt=(0,0,-.2); cam=((0,-10.5,12),tgt); ow=16.4; hgt=.58
v,f,S,I=pk.get(); print(len(v)); o=mesh('fib',v,f,mat_fibre()); attr(o,'s',S)
mc_=mat_cell()
for i,(c,a,fo) in enumerate(cel):
    k=.62 if kind=='bio' else 1.; v,f,ny=cellule((0,0,0),a,fo,rs); q=mesh(f'c{i}',v*k+np.asarray(c),f,mc_); attr(q,'noyau',ny)
if kind=='bio':
    al=M('mors',Metallic=.85,Roughness=.33); al.color(al.ramp(al.noise(1.2,3),[(0,'#7f8aa3'),(1,'#a7b0c4')])); vis=M('vis',Metallic=.95,Roughness=.25); vis.color(vis.ramp(vis.noise(2),[(0,'#4b546b'),(1,'#6d7690')]))
    def boite(c,d,mt,b=.12):
        bpy.ops.mesh.primitive_cube_add(size=1,location=c); q=bpy.context.object; q.scale=d; bpy.ops.object.transform_apply(scale=True); mo=q.modifiers.new('b','BEVEL'); mo.width=b; mo.segments=4; q.data.materials.append(mt); q.data.shade_smooth(); return q
    for g in(-1,1):
        boite((g*(HX+1.0),0,.52),(2.1,6.4,.9),al.m); boite((g*(HX+1.0),0,-1.02),(2.1,6.4,.9),al.m)
        for y in(-2.1,2.1):
            bpy.ops.mesh.primitive_cylinder_add(radius=.42,depth=.35,location=(g*(HX+1.05),y,1.1),vertices=6); q=bpy.context.object; mo=q.modifiers.new('b','BEVEL'); mo.width=.05; mo.segments=3; q.data.materials.append(vis.m)
else:
    # fond du tissu : matrice sombre et chaude
    fo=M('fond',Roughness=.9); fo.color(fo.ramp(fo.noise(.8,4),[(.3,'#5b3a2c'),(.7,'#8c6145')])); bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,-4.6)); bpy.context.object.data.materials.append(fo.m)
area((-7,-5,12),(0,0,0),3.,1500,(1,.96,.9)); area((9,-7,6),(0,0,0),6,600,(.9,.95,1)); area((0,9,7),(0,0,0),4,500)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.45
camera(*cam,ortho=ow); t=time.time(); render(f'out/cell_{kind}.png',W,int(W*hgt),spp,transparent=(kind=='bio'),exposure=.45); print(time.time()-t)
