# Cornea: axisymmetric bulge test at finite strain (FEniCSx 0.9). Writes resources/demos/cornea/data.js
#   python3 cornea.py            (about 1 minute; needs dolfinx 0.9, numpy, scipy)
# Units: mm, kPa. The parameters are orders of magnitude, not measurements. Explanations: ../README.md
import os,numpy as np,ufl,basix.ufl,dolfinx,json,base64
from dolfinx import fem,mesh
from dolfinx.fem.petsc import NonlinearProblem
from dolfinx.nls.petsc import NewtonSolver
from mpi4py import MPI
from petsc4py import PETSc
NR,NZ=90,14
Ra,Rp,t0,a=7.8,6.7,.54,5.75
def smooth(x,c,w):return 1/(1+np.exp((x-c)/w))
def surf(case,s):                      # s in [0,1] along the section: front and back points
    r=a*s;zf=np.sqrt(Ra**2-r**2)-Ra;zb=np.sqrt(Rp**2-r**2)-Rp-t0
    if case=='laser':zf=zf-.11*np.clip(1-(r/3.3)**2,0,None)
    if case=='cone':zb=zb+.17*np.exp(-(r/1.7)**2)
    return r,zf,zb
out={}
for case in('intact','laser','cone'):
    m=mesh.create_rectangle(MPI.COMM_WORLD,[[0,0],[1,1]],[NR,NZ],mesh.CellType.quadrilateral)
    ref=m.geometry.x[:,:2].copy();s,h=ref[:,0],ref[:,1];r,zf,zb=surf(case,s)
    # through-thickness lines perpendicular to the mid-surface, approximately
    m.geometry.x[:,0]=r*(1+.055*(h-.5)*1.0);m.geometry.x[:,1]=zb+(zf-zb)*h
    V=fem.functionspace(m,basix.ufl.element('Q',m.basix_cell(),2,shape=(2,)));u=fem.Function(V);du=ufl.TrialFunction(V);v=ufl.TestFunction(V)
    x=ufl.SpatialCoordinate(m);Q=fem.functionspace(m,('CG',1));soft=fem.Function(Q);nm=fem.Function(fem.functionspace(m,('CG',1,(2,))))
    X=Q.tabulate_dof_coordinates();# material coordinates of the nodes: recover s,h
    from scipy.spatial import cKDTree
    ix=cKDTree(m.geometry.x[:,:2]).query(X[:,:2])[1];S,Hh=ref[ix,0],ref[ix,1];Rr=a*S;depth=(1-Hh)
    f=np.ones(len(X));
    if case=='laser':
        r_,zf_,zb_=surf(case,S);th=zf_-zb_;flap=(depth*th<.11)*smooth(Rr,4.2,.12);f=1-.93*flap
    if case=='cone':f=1-.62*np.exp(-(Rr/1.9)**2)
    soft.x.array[:]=f
    # direction of the lamellae in the section: tangent to a sphere between both faces
    Rm=Rp+(Ra-Rp)*Hh;ang=np.arcsin(np.clip(Rr/Rm,-1,1));nm.x.array[0::2]=np.cos(ang);nm.x.array[1::2]=-np.sin(ang)
    I=ufl.Identity(3);g=ufl.grad(u);F=I+ufl.as_tensor([[g[0,0],g[0,1],0],[g[1,0],g[1,1],0],[0,0,u[0]/x[0]]]);J=ufl.det(F);C=F.T*F
    t=ufl.as_vector([nm[0],nm[1],0]);e=ufl.as_vector([0,0,1]);I4m=ufl.dot(t,C*t);I4t=ufl.dot(e,C*e)
    mu,k1,k2,kap=30.,95.,60.,3000.
    fib=lambda i4:k1/(2*k2)*(ufl.exp(k2*ufl.max_value(i4-1,0)**2)-1)
    W=soft*(mu/2*(J**(-2/3)*ufl.tr(C)-3)+fib(I4m)+fib(I4t))+kap/2*(J-1)**2
    dx=ufl.Measure('dx',domain=m,metadata={'quadrature_degree':4})
    fd=1;back=mesh.locate_entities_boundary(m,fd,lambda q:np.zeros(q.shape[1],bool));m.topology.create_connectivity(1,2);m.topology.create_connectivity(1,0)
    ext=mesh.exterior_facet_indices(m.topology);gm=mesh.entities_to_geometry(m,1,ext);hh=ref[gm,1];ss=ref[gm,0];tag=np.zeros(len(ext),'i4');tag[(hh<1e-9).all(1)]=1;tag[(ss>1-1e-9).all(1)]=2;tag[(ss<1e-9).all(1)]=3
    o=np.argsort(ext);mt=mesh.meshtags(m,1,ext[o],tag[o]);ds=ufl.Measure('ds',domain=m,subdomain_data=mt);p=fem.Constant(m,PETSc.ScalarType(0.));n=ufl.FacetNormal(m);n3=ufl.as_vector([n[0],n[1],0])
    Res=ufl.derivative(W*x[0]*dx,u,v)+p*ufl.dot(J*ufl.inv(F).T*n3,ufl.as_vector([v[0],v[1],0]))*x[0]*ds(1)
    V0,_=V.sub(0).collapse();zero=PETSc.ScalarType(0);bcs=[fem.dirichletbc(np.zeros(2,PETSc.ScalarType),fem.locate_dofs_topological(V,1,mt.find(2)),V),fem.dirichletbc(zero,fem.locate_dofs_topological(V.sub(0),1,mt.find(3)),V.sub(0))]
    pb=NonlinearProblem(Res,u,bcs,ufl.derivative(Res,u,du));sv=NewtonSolver(MPI.COMM_WORLD,pb);sv.rtol=1e-8;sv.atol=1e-8;sv.max_it=30;ks=sv.krylov_solver;ks.setType('preonly');ks.getPC().setType('lu')
    val=100*(ufl.sqrt((I4m+I4t)/2)-1);P1=fem.functionspace(m,('CG',1,(2,)));U1=fem.Function(P1);Vq=fem.functionspace(m,('CG',1));w,z=ufl.TrialFunction(Vq),ufl.TestFunction(Vq)
    from dolfinx.fem.petsc import LinearProblem
    pr=LinearProblem(w*z*dx,val*z*dx,petsc_options={'ksp_type':'preonly','pc_type':'lu'})
    idx=np.lexsort((np.round(Hh,6),np.round(S,6)));XX=X[idx,:2]
    frames=[];mm=0.1333224
    for k in range(0,41):
        p.value=k*mm;it,ok=sv.solve(u);assert ok
        if k%4==0:
            U1.interpolate(u);q=pr.solve();ud=U1.x.array.reshape(-1,2)
            P=np.arange(len(X));frames.append(np.c_[ud[idx],q.x.array[idx]])
    fr=np.array(frames);apex=fr[:,NZ,1];print(case,'apex rise mm',np.round(apex,3),'stretch max %',np.round(fr[...,2].max(1),2),'centre',np.round(fr[:,NZ//2,2],2))
    out[case]=(XX.reshape(NR+1,NZ+1,2),fr.reshape(len(fr),NR+1,NZ+1,3))
# ---- encoding for the page: one point out of two, 16-bit integers in base64
o={}
for c in('intact','laser','cone'):
    X=out[c][0][::2,::2];F=out[c][1][:,::2,::2];nr,nz=X.shape[:2]
    e=lambda a:base64.b64encode(np.round(a).astype('<i2').tobytes()).decode()
    o[c]=dict(x=e(X*2000),f=e(F*np.array([20000,20000,2000])))
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../resources/demos/cornea/data.js'),'w').write("/* Bulge test of a cornea, half section (r, z), axisymmetric finite elements at finite strain (FEniCSx 0.9), computed for this page.\n   Geometry: radii 7.8 and 6.7 mm, thickness 0.54 mm at the centre, clamped at r = 5.75 mm. Material: neo-Hookean matrix, lamellae stiffening in\n   their plane. laser: 0.11 mm removed at the centre over a radius of 3.3 mm, under a flap of 0.11 mm that no longer carries load.\n   cone: centre thinned by 0.17 mm and softened by 62 %. Orders of magnitude, no measurement.\n   x: r, z (mm x 2000); f: ur, uz (mm x 20000) and mean stretch of the lamellae (% x 2000), for each pressure (0 to 40 mmHg, step 4). */\nwindow.CORNEA="+json.dumps(dict(nr=nr,nz=nz,np=F.shape[0],pmax=40,**o))+";\n")
