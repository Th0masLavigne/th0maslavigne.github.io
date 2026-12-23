from bl import *; from tubes import *; import sys, time
kind=sys.argv[1]; W=int(sys.argv[2]); spp=int(sys.argv[3]); rs=np.random.default_rng(3 if kind=='repos' else 8)
s=reset(); s.view_settings.view_transform='Standard'; pk=Pack()
def onde(L,n,amp,lam,rs,ph=None):
    x=np.linspace(-L/2,L/2,n); y=np.zeros(n); z=np.zeros(n); p=rs.uniform(0,6.28) if ph is None else ph
    phi=2*np.pi*x/lam+p+smooth1(rs.normal(size=(n,1)),n/9)[:,0]*np.sqrt(n/9)*1.1; return x,amp*np.sin(phi),.45*amp*np.cos(phi*.5+1)
if kind=='repos':
    for i in range(46):
        z=-3.4+3.5*(i/45)**.85; a=rs.uniform(0,np.pi); L=24; n=210; R=rs.uniform(.26,.50); x,y,w=onde(L,n,rs.uniform(.16,.34),rs.uniform(2.3,3.6),rs)
        c=rs.uniform(-5.2,5.2,2); d=smooth1(rs.normal(size=(n,2)),n/5)*np.sqrt(n/5)*.75
        C=np.c_[c[0]+x*np.cos(a)-(y+d[:,0])*np.sin(a),c[1]+x*np.sin(a)+(y+d[:,0])*np.cos(a),z+w+.35*d[:,1]]; faisceau(pk,C,R,int(rs.uniform(12,22)),.058,rs,7,torsion=rs.uniform(.5,1.6))
    for i in range(110):
        z=rs.uniform(-3,.2); a=rs.uniform(0,np.pi); n=130; x,y,w=onde(rs.uniform(12,20),n,rs.uniform(.12,.4),rs.uniform(1.4,3),rs); c=rs.uniform(-5.5,5.5,2); d=smooth1(rs.normal(size=(n,2)),n/6)*np.sqrt(n/6)*.8
        pk.add(np.c_[c[0]+x*np.cos(a)-(y+d[:,0])*np.sin(a),c[1]+x*np.sin(a)+(y+d[:,0])*np.cos(a),z+w+.4*d[:,1]],.05,7)
else:
    def bande(c,a,larg,ep,nf,z0,lam,amp,p):
        n=420; L=16; x=np.linspace(-L/2,L/2,n); k=0
        env=smooth1(rs.normal(size=(n,1)),n/7)[:,0]*np.sqrt(n/7)*.35
        for i in range(nf):
            u=(rs.uniform(-1,1)); v=rs.uniform(-1,1)*np.sqrt(1-u*u); off=u*larg/2; dz=v*ep/2; ph=p+off*.55+rs.normal()*.12
            phi=2*np.pi*x/lam+ph; y=amp*np.sin(phi+.25*np.sin(2*phi))*(1+.06*rs.normal()); e=smooth1(rs.normal(size=(n,2)),n/14)*np.sqrt(n/14)*.05
            Y=off+y+env+e[:,0]*1.6; Z=z0+dz+.30*amp*np.cos(phi+.7)+e[:,1]
            pk.add(np.c_[c[0]+x*np.cos(a)-Y*np.sin(a),c[1]+x*np.sin(a)+Y*np.cos(a),Z],.066*rs.uniform(.85,1.12),7)
    bande((-3.4,-3.6),np.radians(-24),3.0,1.1,190,-2.6,1.75,.24,.4); bande((3.2,3.5),np.radians(-58),2.6,1.1,160,-2.4,1.7,.23,2.)
    bande((-.2,.2),np.radians(27),4.6,1.5,430,-.6,1.95,.27,0.)
    for i in range(46):
        z=rs.uniform(-3.6,.35); a=rs.uniform(0,np.pi); n=130; x,y,w=onde(rs.uniform(12,20),n,rs.uniform(.12,.35),rs.uniform(1.5,3),rs); c=rs.uniform(-5.5,5.5,2); d=smooth1(rs.normal(size=(n,2)),n/6)*np.sqrt(n/6)*.8
        pk.add(np.c_[c[0]+x*np.cos(a)-(y+d[:,0])*np.sin(a),c[1]+x*np.sin(a)+(y+d[:,0])*np.cos(a),z+w+.4*d[:,1]],.05,7)
v,f,S,I=pk.get(); print(len(v))
m=M('sem',Roughness=.75); 
# contraste de MEB : bords clairs, creux sombres, striation périodique des fibrilles
lw=m.n('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value=.42
g=m.ramp(lw.outputs['Facing'],[(0,(.10,.10,.10,1)),(.45,(.19,.19,.19,1)),(1,(.95,.95,.95,1))])
band=m.math('SINE',m.math('MULTIPLY',m.attr('s'),2*np.pi/.135)); g=m.mix(m.math('MULTIPLY_ADD',band,.11,.11),g,(.03,.03,.03,1))
z=m.n('ShaderNodeSeparateXYZ'); m.l(m.pos(),z.inputs[0]); dz=m.ramp(m.math('MULTIPLY_ADD',z.outputs['Z'],1/4.0,.95),[(0,(.10,.10,.10,1)),(.55,(.5,.5,.5,1)),(1,(1,1,1,1))]); 
ao=m.n('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value=.9; ao.samples=8
c=m.mix(1.,g,dz,'MULTIPLY'); c=m.mix(1.,c,m.ramp(ao.outputs['AO'],[(.15,(.12,.12,.12,1)),(.85,(1,1,1,1))]),'MULTIPLY')
em=m.n('ShaderNodeEmission'); em.inputs[1].default_value=2.1; m.l(c,em.inputs[0]); m.l(em.outputs[0],m.out.inputs['Surface'])
o=mesh('f',v,f,m.m); attr(o,'s',S)
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.004,.004,.005,1)
camera((.8,-3.4,16),(0,0,-1),ortho=10.2); t=time.time(); render(f'out/coll_{kind}.png',W,W,spp,transparent=False); print(time.time()-t)
