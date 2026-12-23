import numpy as np, json
Z=np.load('mesh/femur_sec.npz'); S=Z['S']; M=Z['M']; h=float(Z['h']); u0,w0=float(Z['u0']),float(Z['w0']); R=float(Z['R']); cort=Z['cort']
s2=.5*np.arctan2(2*S[2],S[0]-S[1]); J=json.load(open('out/femur_proj.json')); o,U,Wv=[np.array(J[k]) for k in('o','u','w')]
from scipy.ndimage import distance_transform_edt, gaussian_filter
di=distance_transform_edt(M)*h; c2,sn2=gaussian_filter(np.cos(2*s2)*M,3),gaussian_filter(np.sin(2*s2)*M,3); th=.5*np.arctan2(sn2,c2)
def ligne(u,w,comp,sens,stop=None,marge=.0013):
    d0=None; P=[(u,w)]
    for _ in range(1200):
        i,j=int((w-w0)/h),int((u-u0)/h)
        if not(0<=i<M.shape[0] and 0<=j<M.shape[1]) or not M[i,j] or (di[i,j]<marge and len(P)>25): break
        t=th[i,j]+(np.pi/2 if comp else 0); d=np.array([np.cos(t),np.sin(t)])
        if d0 is None: d0=np.array(sens,float)
        if d@d0<0: d=-d
        d=.75*d0+.25*d; d/=np.linalg.norm(d); d0=d; u+=d[0]*.0003; w+=d[1]*.0003; P.append((u,w))
        if stop and stop(u,w): break
    return np.array(P)
L=dict(compression=[],traction=[])
for a in(-30,-15,0,14):                                  # du sommet de la tête vers la corticale interne
    r=R-.0022; t=np.radians(90-a); L['compression'].append(ligne(r*np.cos(t),r*np.sin(t),True,(0,-1),lambda u,w:w<-.058))
for s in(.0075,.0025,-.0030,-.0090):                    # en travers du col, du bord supérieur vers le bas
    p=np.array([.0185,-.0165])+s*np.array([.64,.77]); A=ligne(*p,False,(-1,.35),lambda u,w:u<-.0135); B=ligne(*p,False,(1,-.5),lambda u,w:w<-.060); L['traction'].append(np.vstack([B[::-1],A[1:]]))
out={}
for k,l in L.items():
    q=[]
    for P in l:
        n=11 if k=='traction' else 13; s=P[np.linspace(0,len(P)-1,n).astype(int)]; q.append([list(o+u*U+w*Wv) for u,w in s]); print(k,len(P),P[0].round(3),P[-1].round(3))
    out[k]=q
out['tete']=list(o+0*U+R*Wv); json.dump(out,open('out/femur-lignes.json','w'))
