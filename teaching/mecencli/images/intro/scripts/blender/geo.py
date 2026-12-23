import numpy as np, sys
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); import bp4
from scipy.interpolate import splprep, splev
def seg_dist(G,P,R):
    """distance signée aux capsules (rayon variable) le long de la polyligne P ; G: grille (...,3)"""
    D=np.full(G.shape[:-1],1e3,'f4')
    for a,b,ra,rb in zip(P[:-1],P[1:],R[:-1],R[1:]):
        lo=np.minimum(a,b)-max(ra,rb)-.02; hi=np.maximum(a,b)+max(ra,rb)+.02
        ab=b-a; t=np.clip(((G-a)@ab)/(ab@ab),0,1); d=np.linalg.norm(G-(a+t[...,None]*ab),axis=-1)-(ra+t*(rb-ra))
        D=np.minimum(D,d.astype('f4'))
    return D
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def spline(P,n,s=0):
    P=np.asarray(P,float); tck,u=splprep(P.T,s=s,k=min(3,len(P)-1)); return np.array(splev(np.linspace(0,1,n),tck)).T
def centre(pid,axis,n=10):
    v,f=bp4.mesh(pid); lo,hi=np.percentile(v[:,axis],[2,98]); e=np.linspace(lo,hi,n+1); out=[]
    for a,b in zip(e[:-1],e[1:]):
        m=(v[:,axis]>=a-1e-9)&(v[:,axis]<=b)
        if m.sum()>3: q=v[m]; out.append((q.min(0)+q.max(0))/2)
    return np.array(out)
def mc(D,lo,h,level=0.):
    from skimage.measure import marching_cubes
    v,f,_,_=marching_cubes(D,level); return v*h+lo,f[:,::-1]
