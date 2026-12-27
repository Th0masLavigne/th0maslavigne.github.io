# Ordinary liquid: Stokes flow in the same channel (FEniCSx 0.9), scaled to the flow rate of the porous liquid.
# Reads fields.json (1_sample_article.py), writes resources/demos/porous-liquid/data.js
import os,json,base64,numpy as np,gmsh,ufl,basix.ufl
from mpi4py import MPI
from dolfinx import fem,mesh,geometry
from dolfinx.io import gmshio
from dolfinx.fem.petsc import LinearProblem
gmsh.initialize();gmsh.option.setNumber('General.Verbosity',1);g=gmsh.model.occ
a=g.addRectangle(0,0,0,100,20);b=g.addRectangle(45,20,0,10,50);g.fuse([(2,a)],[(2,b)]);g.synchronize()
gmsh.model.addPhysicalGroup(2,[t for _,t in gmsh.model.getEntities(2)],1);gmsh.option.setNumber('Mesh.MeshSizeMax',1.);gmsh.model.mesh.generate(2)
msh=gmshio.model_to_mesh(gmsh.model,MPI.COMM_WORLD,0,gdim=2)[0]
W=fem.functionspace(msh,basix.ufl.mixed_element([basix.ufl.element('P','triangle',2,shape=(2,)),basix.ufl.element('P','triangle',1)]))
V,_=W.sub(0).collapse();fd=1;msh.topology.create_connectivity(1,2)
noslip=mesh.locate_entities_boundary(msh,1,lambda x:~(np.isclose(x[0],0)|np.isclose(x[0],100)));ends=mesh.locate_entities_boundary(msh,1,lambda x:np.isclose(x[0],0)|np.isclose(x[0],100))
z=fem.Function(V);q=fem.Function(V);q.interpolate(lambda x:np.vstack([1.5*(1-((x[1]-10)/10)**2),0*x[0]]))
bc=[fem.dirichletbc(q,fem.locate_dofs_topological((W.sub(0),V),1,ends),W.sub(0)),fem.dirichletbc(z,fem.locate_dofs_topological((W.sub(0),V),1,noslip),W.sub(0))]
Q,_=W.sub(1).collapse();p0=fem.Function(Q);bc.append(fem.dirichletbc(p0,fem.locate_dofs_geometrical((W.sub(1),Q),lambda x:np.isclose(x[0],100)&np.isclose(x[1],0)),W.sub(1)))
u,p=ufl.TrialFunctions(W);v,r=ufl.TestFunctions(W);A=(ufl.inner(ufl.grad(u),ufl.grad(v))-p*ufl.div(v)-r*ufl.div(u))*ufl.dx;L=ufl.inner(fem.Constant(msh,(0.,0.)),v)*ufl.dx
s=LinearProblem(A,L,bcs=bc,petsc_options={'ksp_type':'preonly','pc_type':'lu','pc_factor_mat_solver_type':'mumps'}).solve();U=s.sub(0).collapse()
P=np.array([[x,y,0] for y in range(21) for x in range(101)]+[[x,y,0] for y in range(20,71) for x in range(45,56)],float)
Pe=P.copy();Pe[:,0]=np.clip(Pe[:,0],1e-6,100-1e-6)
t=geometry.bb_tree(msh,2,padding=1e-6);c=geometry.compute_colliding_cells(msh,geometry.compute_collisions_points(t,Pe),Pe)
val=np.array([U.eval(Pe[i],c.links(i)[:1]) for i in range(len(P))]);
# ---- flow rate of the porous liquid at each time, then encoding for the page
p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../resources/demos/porous-liquid/data.js');D=json.load(open('fields.json'))
N=101*21+11*51;K=len(D['t']);b=lambda k,t:np.frombuffer(base64.b64decode(D[k]),t)
por=.28+.085*b('por','u1').reshape(K,N)/255;dec=lambda k:(lambda q:30*q*abs(q))(b(k,'i1').reshape(K,N,2)/127);vl=dec('liq');vs=dec('sca')
w=np.ones(21);w[[0,-1]]=.5;ix=(np.arange(21)[:,None]*101+np.arange(25,90,10)[None]);Q=((por[:,ix,None]*vl[:,ix]+(1-por[:,ix,None])*vs[:,ix])[...,0]*w[None,:,None]).sum((1,2))/20/ix.shape[1]
u=val/1.5;e=np.round(127*np.sign(u)*np.sqrt(np.abs(u).clip(0,1))).astype('i1')
D['ord']=base64.b64encode(e.tobytes()).decode();D['q']=Q.round(2).tolist()
head='''/* Fields of the channel case of github.com/Th0masLavigne/mechanics_of_porous_liquids_with_strain-dependent_porosity
   (FEniCSx 0.9, dt = 0.01 s, elements of 1.2 mm), sampled on a 1 mm grid: channel 101 x 21 points, then branch 11 x 51.
   porosity = 0.28 + 0.085 v/255 ; velocities of the liquid (liq) and of the scaffold (sca) = 0.03 m/s . sign(v) (v/127)^2
   ord: ordinary (incompressible, viscous) liquid in the same channel, Stokes flow computed for this page (FEniCSx, elements of 1 mm),
        velocity = q . 1.5 sign(v) (v/127)^2, where q (mm/s, one value per time) is the mean velocity of the porous liquid in the channel. */
window.POROUS_LIQUID='''
open(p,'w').write(head+json.dumps(D)+';\n')
