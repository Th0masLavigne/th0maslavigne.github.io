# Porous liquid: samples the fields of the article's simulation for the page.
#   python3 1_sample_article.py <...>/Channel/outputs_croix/Output.h5      then      python3 2_ordinary_liquid.py
# Output.h5 comes from Croix_porous_liquid.py (run here with elements of 1.2 mm, dt = 0.01 s, 500 steps) in the repository
# github.com/Th0masLavigne/mechanics_of_porous_liquids_with_strain-dependent_porosity
# Writes fields.json (read by the second script). Explanations: ../README.md
import sys,h5py,numpy as np,base64,json
from matplotlib.tri import Triangulation,LinearTriInterpolator
f=h5py.File(sys.argv[1])
m=f['Mesh'][list(f['Mesh'])[0]];X=m['geometry'][:];T=m['topology'][:];F=f['Function']
tr=Triangulation(X[:,0],X[:,1],T);h=1e-3
A=np.array([(i*h,j*h) for j in range(21) for i in range(101)]);B=np.array([(.045+i*h,.02+j*h) for j in range(51) for i in range(11)])
P=np.vstack([A,B]);eps=2e-5;P=P.copy();P[:,0]=np.clip(P[:,0],eps,.1-eps);P[:,1]=np.clip(P[:,1],eps,.07-eps)
Q=P.copy();b=Q[:,1]>.02;Q[b,0]=np.clip(Q[b,0],.045+eps,.055-eps)
ks=sorted(F['Porosity'],key=lambda k:float(k.replace('_','.')));tt=[float(k.replace('_','.')) for k in ks]
ti=np.unique(np.r_[0,1,np.round(500*np.linspace(.07,1,25)**2)].astype(int));K=1e-9/.35**2/1e-3
por=[];vel=[];sol=[]
for i in ti:
    n=F['Porosity'][ks[i]][:,0];p=F['Fluid Pressure'][ks[i]][:,0];v=F['Cell Velocity'][ks[i]][:]
    I=LinearTriInterpolator(tr,n);n_=I(Q[:,0],Q[:,1]);gx,gy=LinearTriInterpolator(tr,p).gradient(Q[:,0],Q[:,1])
    vx=LinearTriInterpolator(tr,v[:,0])(Q[:,0],Q[:,1])-K*n_*gx;vy=LinearTriInterpolator(tr,v[:,1])(Q[:,0],Q[:,1])-K*n_*gy   # liquid velocity = scaffold + Darcy flux / porosity
    sol.append(np.stack([np.ma.filled(LinearTriInterpolator(tr,v[:,q])(Q[:,0],Q[:,1]),0) for q in (0,1)],1));por.append(np.ma.filled(n_,np.nan));vel.append(np.stack([np.ma.filled(vx,np.nan),np.ma.filled(vy,np.nan)],1))
por=np.array(por);vel=np.array(vel);print(len(ti),np.isnan(por).sum(),np.isnan(vel).sum(),por.min(),por.max(),abs(vel).max(axis=(1,2))[:8],abs(vel).max(axis=(1,2))[-3:])
por=np.nan_to_num(por,nan=.35);vel=np.nan_to_num(vel);M=.03
pb=np.round(np.clip((por-.28)/(.365-.28),0,1)*255).astype('u1');sol=np.array(sol);sb=np.round(np.sign(sol)*np.sqrt(np.clip(abs(sol)/M,0,1))*127).astype('i1');vb=np.round(np.sign(vel)*np.sqrt(np.clip(abs(vel)/M,0,1))*127).astype('i1')
e=lambda a:base64.b64encode(a.tobytes()).decode()
json.dump(dict(t=[round(tt[i],2) for i in ti],por=e(pb),liq=e(vb),sca=e(sb)),open('fields.json','w'))
