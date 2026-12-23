import cv2, numpy as np
O='out/'; a=cv2.imread(O+'corps_int.png',-1).astype('f4')/255; p=cv2.imread(O+'corps_peau.png',-1).astype('f4')/255
al=a[...,3:]; c=a[...,:3]*al+(1-al); fac=p[...,2]; op=p[...,1]; k=p[...,3]
print(np.percentile(fac[k>.9],[1,25,50,75,99]))
e=np.clip((fac-.33)/.55,0,1)**1.3; alpha=(.16+.60*e*op)*k; alpha=cv2.GaussianBlur(alpha,(0,0),.6); 
sk=np.array([.62,.72,.93],'f4')*(1-.25*np.clip((fac-.3)/.7,0,1)*op)[...,None]; out=c*(1-alpha[...,None])+alpha[...,None]*sk
A=np.maximum(al[...,0],k); cv2.imwrite(O+'corps.png',(np.clip(np.dstack([out,np.ones_like(A)]),0,1)*255).astype('u1'))
