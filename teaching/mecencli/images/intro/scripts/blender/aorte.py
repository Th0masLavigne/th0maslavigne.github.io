from bl import *; from geo import *
import pickle
L=0.0006
def vaisseau(kind):
    ao=centre('FJ1932',2,14)[::-1]                        # du haut vers le bas
    il={s:centre(i,2,8)[::-1] for s,i in (('L','FJ3464'),('R','FJ3565'))}
    ex={s:centre(i,2,8)[::-1] for s,i in (('L','FJ3466'),('R','FJ3567'))}
    it={s:centre(i,2,6)[::-1] for s,i in (('L','FJ3468'),('R','FJ3569'))}
    rl=centre('FJ2046',0,6); rl=np.vstack([rl,rl[-1]+[.009,.002,-.002],rl[-1]+[.017,.004,-.005]]); re={'L':rl,'R':centre('FJ2038',0,6)[::-1]}
    A=spline(ao,60,s=1e-5); bif=A[-1].copy()
    z=A[:,2]; zt,zb=z[0],z[-1]; zr=(re['L'][0][2]+re['R'][0][2])/2
    r=np.interp(z,[zb,zt],[.0090,.0108])
    if kind=='anevrisme':
        zc=zr-.056; w=.0275
        g=np.exp(-np.abs((z-zc)/w)**2.7)
        r=r*(1-g)+(.0255+.0016*np.sin((z-zc)/.011))*g
        A=A+np.c_[.007*g,-.013*g,0*g]                      # la poche bombe vers l'avant et la gauche
    P=[(A,r)]
    for s in 'LR':
        c=spline(np.vstack([bif,il[s][1:]]),24,s=1e-5); P.append((c,np.linspace(.0062,.0052,24)))
        e=spline(np.vstack([c[-1],ex[s][1:]]),24,s=1e-5); P.append((e,np.linspace(.0050,.0042,24)))
        i=spline(np.vstack([c[-1],it[s][1:]]),16,s=1e-5); P.append((i,np.linspace(.0036,.0026,16)))
        j=np.argmin(abs(A[:,2]-re[s][0][2])); q=spline(np.vstack([A[j],re[s][1:]]),20,s=2e-6); P.append((q,np.linspace(.0034,.0028,20)))
    # tronc coeliaque, mésentériques supérieure et inférieure (tracé simplifié)
    def at(zz): j=np.argmin(abs(A[:,2]-zz)); return A[j],r[j]
    a,ra=at(zr+.030); P.append((spline([a,a+[0,-.016,.001],a+[.004,-.026,.004]],10),np.linspace(.0036,.0032,10)))
    a,ra=at(zr+.014); P.append((spline([a,a+[-.001,-.017,-.003],a+[-.003,-.026,-.012],a+[-.004,-.030,-.022]],16),np.linspace(.0038,.0033,16)))
    allp=np.vstack([p for p,_ in P]); lo=allp.min(0)-.03; hi=allp.max(0)+.03
    lo[2]=zb-.075; hi[2]=zt-.004
    n=np.ceil((hi-lo)/L).astype(int); print(kind,n,zr,zb)
    ax=[lo[i]+L*np.arange(n[i]) for i in range(3)]
    D=np.full(n,1.,'f4')
    for p,rr in P:
        m0=np.maximum(((p-rr[:,None]).min(0)-.012-lo)//L,0).astype(int); m1=np.minimum(((p+rr[:,None]).max(0)+.012-lo)//L+1,n).astype(int)
        s=tuple(slice(a,b) for a,b in zip(m0,m1)); G=np.stack(np.meshgrid(*[ax[i][s[i]] for i in range(3)],indexing='ij'),-1).astype('f4')
        D[s]=smin(D[s],seg_dist(G,p,rr),.0045)
    from scipy.ndimage import gaussian_filter, zoom
    rs=np.random.default_rng(4); c=rs.normal(size=tuple(int(np.ceil(k/22))+3 for k in n)).astype('f4'); N=zoom(gaussian_filter(c,.8),[ (k/22+3+1)/c.shape[i]*22 for i,k in enumerate(n)],order=1)[:n[0],:n[1],:n[2]]; N/=N.std()
    zz=ax[2]; amp=np.interp(zz,z[::-1],(.0009*g if kind=='anevrisme' else .0002+0*r)[::-1]).astype('f4'); D=D+N*amp[None,None,:]
    v,f=mc(D,lo,L); return v,f,dict(A=A,r=r,zr=zr,zb=zb)
if __name__=='__main__':
    for k in ('normale','anevrisme'):
        o=vaisseau(k); pickle.dump(o,open(f'mesh/aorte_{k}.pkl','wb')); print(k,len(o[0]))
