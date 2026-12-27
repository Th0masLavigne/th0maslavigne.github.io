# Growing brain, step 1/3: prepares the mesh.   python3 1_prepare.py <BrainGrowth>/data/brain_simp.mesh
# Mesh of a fetal brain (175 258 nodes, 931 732 tetrahedra, in mm) from github.com/rousseau/BrainGrowth.
# Writes in.bin (read by growth.c) and prep.npz (read by 3_render.py). Explanations: ../README.md
import sys,numpy as np
from scipy.spatial import cKDTree
L=open(sys.argv[1]).read().split('\n');n=int(L[0]);m=int(L[n+1]);k=int(L[n+m+2])
X=np.array([l.split() for l in L[1:n+1]],float);T=np.array([l.split()[1:] for l in L[n+2:n+m+2]],int)-1;F=np.array([l.split()[1:] for l in L[n+m+3:n+m+k+3]],int)-1
X=X-X.mean(0)
v=np.einsum('ij,ij->i',np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]),X[T[:,3]]-X[T[:,0]])/6
print('neg',(v<0).sum(),'vol',abs(v).sum());i=v<0;T[i]=T[i][:,[0,2,1,3]];v=abs(v)
# faces outward
fn=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]);vol=np.einsum('ij,ij->i',fn,X[F].mean(1)).sum()/6;print('surface volume',vol)
if vol<0:F=F[:,[0,2,1]];fn=-fn
sn=np.unique(F);m=-np.ones(len(X),int);m[sn]=np.arange(len(sn));N=np.zeros_like(X)
for k in range(3):np.add.at(N,F[:,k],fn)
N[sn]/=np.linalg.norm(N[sn],axis=1)[:,None]
c=X[T].mean(1);t=cKDTree(X[sn]);dist,ix=t.query(c,k=4,workers=2);w=1/(dist+1e-3);nt=(N[sn][ix]*w[...,None]).sum(1);nt/=np.linalg.norm(nt,axis=1)[:,None]
dn=t.query(c)[0];emin=np.min([np.linalg.norm(X[T[:,a]]-X[T[:,b]],axis=1) for a,b in((0,1),(0,2),(0,3),(1,2),(1,3),(2,3))],0)
ar=np.zeros(len(T))
for a,b,e in((0,1,2),(0,1,3),(0,2,3),(1,2,3)):ar=np.maximum(ar,np.linalg.norm(np.cross(X[T[:,b]]-X[T[:,a]],X[T[:,e]]-X[T[:,a]]),axis=1)/2)
hmin=3*v/ar;print('edges',np.percentile(emin,[0,1,50]),'height',np.percentile(hmin,[0,.1,1,50]),'surf nodes',len(sn),X.min(0),X.max(0))
# renumber for cache locality: sort tets by the smallest node after an RCM-like spatial sort
key=np.floor((X-X.min(0))/3).astype(int);o=np.lexsort((X[:,2],key[:,0],key[:,1],key[:,2]));inv=np.empty(len(X),int);inv[o]=np.arange(len(X))
X=X[o];N=N[o];T=inv[T];F=inv[F];sn=np.sort(inv[sn]);s=np.argsort(T.min(1),kind='stable');T=T[s];nt=nt[s];dn=dn[s];hmin=hmin[s]
with open('in.bin','wb') as f:
    f.write(np.array([len(X),len(T),len(sn),len(F)],'i4').tobytes());f.write(X.astype('f4').tobytes());f.write(T.astype('i4').tobytes());f.write(nt.astype('f4').tobytes());f.write(dn.astype('f4').tobytes());f.write(hmin.astype('f4').tobytes());f.write(sn.astype('i4').tobytes());f.write(F.astype('i4').tobytes())
np.savez('prep.npz',X=X,T=T,F=F,sn=sn)
