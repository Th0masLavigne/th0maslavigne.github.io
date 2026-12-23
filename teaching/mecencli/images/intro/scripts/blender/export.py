"""PNG de rendu -> JPEG sources (fond blanc, étalonnage léger) + fichiers de repérage."""
import numpy as np, cv2, os, shutil, sys
O='out/'; D='../rendus/'; os.makedirs(D,exist_ok=True)
def go(src,dst,w,q=88,sat=1.,gain=(1,1,1),gam=1.,grain=0.,crop=None):
    if not os.path.exists(O+src): print('absent',src); return
    a=cv2.imread(O+src,-1).astype('f4')/255; al=a[...,3:] if a.ndim==3 and a.shape[2]==4 else None; c=a[...,:3] if a.ndim==3 else np.repeat(a[...,None],3,2)
    c=np.clip(c,0,1)**gam; g=c@np.array([.114,.587,.299],'f4'); c=np.clip(g[...,None]+(c-g[...,None])*sat,0,1)*np.array(gain[::-1],'f4')
    if grain: r=np.random.default_rng(1).normal(size=c.shape[:2]).astype('f4'); r=cv2.GaussianBlur(r,(0,0),.7); c=c+(r/r.std()*grain)[...,None]
    c=np.clip(c,0,1)
    if al is not None: c=c*al+(1-al)
    if crop: y0,y1,x0,x1=[int(round(v)) for v in(crop[0]*c.shape[0],crop[1]*c.shape[0],crop[2]*c.shape[1],crop[3]*c.shape[1])]; c=c[y0:y1,x0:x1]
    h=round(c.shape[0]*w/c.shape[1]); c=cv2.resize(c,(w,h),interpolation=cv2.INTER_AREA if w<c.shape[1] else cv2.INTER_CUBIC); cv2.imwrite(D+dst+'.jpeg',(np.clip(c,0,1)*255+.5).astype('u1'),[cv2.IMWRITE_JPEG_QUALITY,q,cv2.IMWRITE_JPEG_PROGRESSIVE,1,cv2.IMWRITE_JPEG_OPTIMIZE,1]); print(dst,w,h,os.path.getsize(D+dst+'.jpeg')//1024,'Ko')
go('aorte_normale.png','aorte-normale',900,86,1.08,(1.02,1,.97)); go('aorte_anevrisme.png','aorte-anevrisme',900,86,1.08,(1.02,1,.97))
go('fract_os.png','fracture-os',1500,88,1.3,(1.02,1,.95),.92); go('fract_zoom.png','fracture-zoom',620,88,1.15,(1.02,1,.95),.92)
go('femur.png','femur',960,86,1.15,(1.03,1,.93),.92); go('simu.png','simulation',1280,88)
go('corps.png','corps',640,88,1.05,(1,1,1),.92)
go('coll_repos.png','collagene-repos',1000,82,0.,(1,1,1),1.,.022); go('coll_faisceaux.png','collagene-faisceaux',1000,82,0.,(1,1,1),1.,.022)
go('cell_repos.png','remodelage-repos',800,84,1.08,(1.03,1,.96),.9); go('cell_charge.png','remodelage-charge',800,84,1.08,(1.03,1,.96),.9); go('cell_bio.png','ingenierie',1000,86,1.08,(1.02,1,.97),.95)
go('os2d.png','os-pores',1500,80); go('poumon.png','poumon',1300,86,1.05,(1.02,1,.98),.88)
go('histo_t.png','coeur-faisceaux',1500,80); go('histo_l.png','coeur-cardiomyocytes',1120,80)
for a,b in(('fract_os.json','fracture-os.json'),('simu.json','simulation.json'),('femur-lignes.json','femur-lignes.json'),('corps.json','corps.json'),('coeur-faisceaux.json','coeur-faisceaux.json')):
    if os.path.exists(O+a): shutil.copy(O+a,D+b)
