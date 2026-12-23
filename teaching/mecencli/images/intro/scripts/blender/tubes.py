import numpy as np
def smooth1(a,s):
    k=np.arange(-int(3*s),int(3*s)+1); w=np.exp(-k**2/(2*s*s)); w/=w.sum(); return np.apply_along_axis(lambda x:np.convolve(np.pad(x,len(k)//2,mode='edge'),w,'valid'),0,a)
def tube(P,r,sides=8):
    """P (n,3), r scalaire ou (n,) -> sommets, faces quad, abscisse curviligne"""
    P=np.asarray(P,float); n=len(P); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-12
    up=np.array([0,0,1.]) if abs(T[:,2]).mean()<.8 else np.array([0,1.,0]); N=np.cross(T,up); N/=np.linalg.norm(N,axis=1)[:,None]+1e-12; B=np.cross(T,N)
    a=np.linspace(0,2*np.pi,sides,endpoint=False); r=np.broadcast_to(np.asarray(r,float),(n,))
    V=P[:,None]+r[:,None,None]*(np.cos(a)[None,:,None]*N[:,None]+np.sin(a)[None,:,None]*B[:,None])
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; i=np.arange(n-1)[:,None]*sides; j=np.arange(sides)[None]; j2=(j+1)%sides
    F=np.stack([i+j,i+j2,i+sides+j2,i+sides+j],-1).reshape(-1,4); return V.reshape(-1,3),F,np.repeat(s,sides)
class Pack:
    def __init__(s): s.V=[];s.F=[];s.S=[];s.I=[];s.n=0;s.k=0
    def add(s,P,r,sides=8,tag=None):
        v,f,a=tube(P,r,sides); s.V.append(v); s.F.append(f+s.n); s.S.append(a); s.I.append(np.full(len(v),s.k if tag is None else tag,float)); s.n+=len(v); s.k+=1
    def get(s): return np.vstack(s.V),np.vstack(s.F),np.concatenate(s.S),np.concatenate(s.I)
def faisceau(pack,C,R,nf,r,rs,sides=7,torsion=.6,jeu=.12,tag=None):
    """faisceau de nf fibrilles autour de la ligne moyenne C"""
    n=len(C); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.cross(T,[0,0,1.]); N/=np.linalg.norm(N,axis=1)[:,None]; B=np.cross(T,N); s=np.linspace(0,1,n)
    k=np.arange(nf); rad=np.sqrt((k+.5)/nf)*R; ph=k*2.39996
    for q in range(nf):
        a=ph[q]+torsion*s*np.pi+rs.normal()*.1; e=smooth1(rs.normal(size=(n,2)),n/16)*np.sqrt(n/16)*jeu*R*1.9
        pack.add(C+(rad[q]*np.cos(a)+e[:,0])[:,None]*N+(rad[q]*.75*np.sin(a)+e[:,1])[:,None]*B,r*rs.uniform(.85,1.15),sides,tag)
