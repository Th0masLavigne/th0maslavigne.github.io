"""Myocarde : coupes transversale et longitudinale, coloration H&E simulée (loi de Beer-Lambert). Entièrement procédural."""
import numpy as np, cv2, sys
from scipy.spatial import cKDTree
G=lambda a,s:cv2.GaussianBlur(a.astype('f4'),(0,0),s)
def nz(rs,H,W,s,sy=None):
    """bruit gaussien lissé (s : échelle en px), écart type 1 ; grande échelle calculée sur grille réduite"""
    k=max(1,int(min(s,sy or s)//3)); h,w=H//k+8,W//k+8; a=cv2.GaussianBlur(rs.normal(size=(h,w)).astype('f4'),(0,0),s/k,sigmaY=(sy or s)/k); a=cv2.resize(a,(w*k,h*k),interpolation=cv2.INTER_CUBIC)[:H,:W]; return (a-a.mean())/a.std()
st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
HE=np.array([[.62,.72,.31],[.08,.84,.40]])            # densités optiques (R,V,B) : hématoxyline, éosine
def image(Hm,E,rs,extra=None,flou=.8):
    od=Hm[...,None]*HE[0]+E[...,None]*HE[1]
    if extra is not None: od=od+extra
    H,W=Hm.shape; rgb=np.exp(-od)*np.array([.985,.975,.965]); yy,xx=np.mgrid[0:H,0:W]
    rgb=rgb*(1.02-.06*(((xx/W-.5)**2+(yy/H-.5)**2)/.5))[...,None]
    rgb=np.dstack([G(rgb[...,i],flou*(1+.12*(i-1))) for i in range(3)]); rgb=rgb+rs.normal(size=rgb.shape)*.006
    return (np.clip(rgb,0,1)**.95*255).astype('u1')
def noyau(Hm,E,x,y,a,b,t,rs,f=1.):
    R=int(max(a,b)*1.6)+3; H,W=Hm.shape; x0,x1,y0,y1=max(0,int(x)-R),min(W,int(x)+R),max(0,int(y)-R),min(H,int(y)+R)
    if x1-x0<3 or y1-y0<3: return
    yy,xx=np.mgrid[y0:y1,x0:x1]; u=(xx-x)*np.cos(t)+(yy-y)*np.sin(t); v=-(xx-x)*np.sin(t)+(yy-y)*np.cos(t); an=np.arctan2(v/b,u/a)
    p=rs.uniform(0,6.28,3); r=np.hypot(u/a,v/b)/(1+.07*np.sin(2*an+p[0])+.05*np.sin(3*an+p[1])+.03*np.sin(5*an+p[2])); d=(1-r)*min(a,b)
    m=st(-.6,1.0,d); tex=nz(rs,y1-y0,x1-x0,max(1.2,min(a,b)*.16)); ch=.95+.22*tex+.35*np.exp(-((d-1.3)/1.1)**2)     # chromatine, membrane nucléaire
    for _ in range(rs.integers(1,3)):
        q=rs.uniform(-.45,.45,2); ch=ch+.5*np.exp(-(((u/a-q[0])*a)**2+((v/b-q[1])*b)**2)/(2*(min(a,b)*.13)**2))
    Hm[y0:y1,x0:x1]=Hm[y0:y1,x0:x1]*(1-m)+m*np.clip(ch,.3,2)*f; E[y0:y1,x0:x1]=E[y0:y1,x0:x1]*(1-m)+m*.28
def transversale(W=1750,H=762,seed=5):
    rs=np.random.default_rng(seed); um=W/760; yy,xx=np.mgrid[0:H,0:W].astype('f4'); sp=17*um
    # germes des cellules : grille hexagonale perturbée
    P=[]; j=0
    for y in np.arange(-2*sp,H+2*sp,sp*.88):
        for x in np.arange(-2*sp+(j%2)*sp/2,W+2*sp,sp): P.append((x+rs.normal()*sp*.21,y+rs.normal()*sp*.21))
        j+=1
    P=np.array(P); wx,wy=xx+3.2*nz(rs,H,W,9),yy+3.2*nz(rs,H,W,9)
    d,i=cKDTree(P).query(np.c_[wx.ravel(),wy.ravel()],k=3,workers=2); d=d.reshape(H,W,3); i=i.reshape(H,W,3)
    # faisceaux d'environ 200 µm
    B=[]; sb=205*um; j=0
    for y in np.arange(-sb,H+sb,sb*.80):
        for x in np.arange(-sb+(j%2)*sb/2,W+sb,sb): B.append((x+rs.normal()*sb*.13,y+rs.normal()*sb*.13))
        j+=1
    B=np.array(B); Q=P+np.c_[np.sin(P[:,1]/sb*5)*sb*.06,np.cos(P[:,0]/sb*4)*sb*.06]; bun=cKDTree(B).query(Q)[1]
    edge=(d[...,1]**2-d[...,0]**2)/(2*np.linalg.norm(P[i[...,1]]-P[i[...,0]],axis=-1)+1e-6)                       # distance au bord de la cellule
    same=bun[i[...,0]]==bun[i[...,1]]; fr=(~same).astype(np.uint8)
    # distance aux frontières de faisceaux
    lab=bun[i[...,0]]; bd=(cv2.morphologyEx(lab.astype('i2').astype('u2'),cv2.MORPH_GRADIENT,np.ones((3,3),np.uint8))>0).astype(np.uint8); dp=cv2.distanceTransform(1-bd,cv2.DIST_L2,5)
    wpm=(5.2+1.8*nz(rs,H,W,60)).clip(2.2,11)*um*.95; peri=1-st(wpm-2.5,wpm+1.5,dp)
    shr=(1.0+.35*nz(rs,H,W,14)+.8*np.maximum(nz(rs,H,W,45)-.9,0)).clip(.55,3.2)*um*.8
    cell=st(0,1.6,edge-shr)*(1-peri)
    n=len(P); ton=rs.normal(size=n)*.10+.78; ton=ton[i[...,0]]
    gran=.12*nz(rs,H,W,1.35)+.07*nz(rs,H,W,2.6); bord=.10*np.exp(-np.maximum(edge-shr,0)/(2.2*um))
    E=cell*(ton+gran+bord); Hm=cell*(.055+.02*nz(rs,H,W,30))
    # endomysium pâle ; périmysium : collagène ondulé
    E+=(1-cell)*(1-peri)*(.10+.05*nz(rs,H,W,2))
    gx=cv2.Sobel(G(dp,4),cv2.CV_32F,1,0,ksize=3); gy=cv2.Sobel(G(dp,4),cv2.CV_32F,0,1,ksize=3); no=np.hypot(gx,gy)+1e-6
    fib=np.sin(dp*1.35+2.2*nz(rs,H,W,16)); trou=st(.6,1.5,nz(rs,H,W,11))
    E+=peri*np.clip(.36+.16*fib+.10*nz(rs,H,W,2),0,1)*(1-.85*trou)
    # noyaux des cardiomyocytes, au centre, dans la moitié des sections
    halo=np.ones((H,W),'f4')
    for k in range(n):
        x,y=P[k]
        if not(-10<x<W+10 and -10<y<H+10): continue
        if rs.random()<.48:
            a=rs.uniform(3.0,4.3)*um; b=a*rs.uniform(.72,.98); q=rs.normal(size=2)*1.1*um; cx,cy=x+q[0],y+q[1]
            xi,yi=int(np.clip(cx,0,W-1)),int(np.clip(cy,0,H-1))
            if cell[yi,xi]<.9 or edge[yi,xi]<a*.95+1: continue
            R=int(3*a); s=np.s_[max(0,yi-R):yi+R,max(0,xi-R):xi+R]; g=np.exp(-(((xx[s]-cx)**2+(yy[s]-cy)**2)/(2*(1.35*a)**2))); E[s]*=1-.42*g
            noyau(Hm,E,cx,cy,a,b,rs.uniform(0,3.1),rs,1.05)
    # capillaires aux jonctions de trois cellules, avec globules rouges
    j3=(d[...,2]-d[...,0]); yj,xj=np.nonzero((j3==cv2.erode(j3.astype('f4'),np.ones((int(sp*.8),)*2)).astype(j3.dtype))&(j3<3)); rouge=np.zeros((H,W),'f4')
    for x,y in zip(xj,yj):
        if rs.random()<.62:
            a=rs.uniform(1.9,3.0)*um; b=a*rs.uniform(.7,1); t=rs.uniform(0,3.1); R=int(2.4*a)+2; s=np.s_[max(0,y-R):y+R,max(0,x-R):x+R]
            u=(xx[s]-x)*np.cos(t)+(yy[s]-y)*np.sin(t); v=-(xx[s]-x)*np.sin(t)+(yy[s]-y)*np.cos(t); r=np.hypot(u/a,v/b); m=1-st(.85,1.1,r); E[s]*=1-m; Hm[s]*=1-m
            E[s]+=.42*np.exp(-((r-1.08)/.17)**2)
            if rs.random()<.62: rouge[s]=np.maximum(rouge[s],1-st(.55,.78,r))
            if rs.random()<.42: w=rs.uniform(0,6.28); noyau(Hm,E,x+np.cos(w)*a*1.15,y+np.sin(w)*b*1.15,1.9*um,.85*um,w+np.pi/2,rs,1.15)
    # noyaux de fibroblastes et un petit vaisseau dans le périmysium
    yp,xp=np.nonzero((dp<wpm*.6)); 
    for k in rs.choice(len(yp),110): 
        x,y=xp[k],yp[k]; noyau(Hm,E,x,y,rs.uniform(2.6,4.4)*um,rs.uniform(.8,1.3)*um,np.arctan2(gx[y,x],-gy[y,x])+rs.normal()*.2,rs,1.1)
    ex=rouge[...,None]*np.array([.12,.85,.80])
    return image(Hm,E,rs,ex,.75),dict(P=P,bun=bun,lab=lab,um=um)
def longitudinale(W=1400,H=1550,seed=11):
    rs=np.random.default_rng(seed); um=W/222; yy,xx=np.mgrid[0:H,0:W].astype('f4')
    # fibres légèrement inclinées et ondulées : n en travers, s le long
    wav=26*nz(rs,H,W,330)+.055*(xx-W/2)+9*nz(rs,H,W,120); n=yy+wav; s=xx-.06*(yy-H/2)
    hr=15.5*um; K=int(H/hr)+6; edges=[]; E=np.zeros((H,W),'f4'); Hm=np.zeros((H,W),'f4'); ex=np.zeros((H,W,3),'f4')
    lin=lambda k,sc,amp:(lambda a:amp*(a-a.mean())/a.std())(cv2.GaussianBlur(np.random.default_rng(1000*seed+k).normal(size=(1,W+400)).astype('f4'),(0,0),sc))[0]
    n1=n.astype('f4'); idx=np.clip((s+100).astype(int),0,W+399)
    cent=[-2*hr+k*hr*1.0+rs.normal()*hr*.05 for k in range(K+2)]
    haut=[]; bas=[]; fus=[]
    for k in range(K+2):
        b=cent[k]+lin(k,150,hr*.10); g=np.clip(lin(k+500,85,1.0)+.15,-1.3,2.4); w=np.where(g>0,.8+g*2.7,.40)*um*.95; fus.append(np.clip((g+.62)/.3,0,1))     # interstice, parfois nul : les cellules se touchent ou bifurquent
        haut.append(b+w/2); bas.append(b-w/2)
    stri=2.0*um; info={}
    fibr=nz(rs,H,W,46,1.5); fibr2=nz(rs,H,W,20,1.0); fin=nz(rs,H,W,1.2); mott=nz(rs,H,W,60,14)
    phase=2.3*nz(rs,H,W,70,9)+.9*nz(rs,H,W,26,3.2); ampl=np.clip(.62+.42*nz(rs,H,W,75,16),.08,1.15)
    band=np.cos(2*np.pi*s/stri+phase); band=np.sign(band)*np.abs(band)**.75
    for k in range(K+1):
        top=haut[k][idx]; bot=bas[k+1][idx]; d1,d2=n1-top,bot-n1; d=np.minimum(d1,d2); lh,lb=fus[k][idx],fus[k+1][idx]; m=np.where((d1>-1.6*um*(1-lh))&(d2>-1.6*um*(1-lb)),1-(1-st(-.6,1.8,np.minimum(d1+3*(1-lh),d2+3*(1-lb)))),0); 
        if m.max()<=0: continue
        L=rs.uniform(85,112)*um; x=-rs.uniform(.1,.95)*L; xs=[]
        while x<W+L: xs.append(x); x+=L*rs.uniform(.82,1.15)
        ton=.80+rs.normal()*.05
        # disques intercalaires en marches d'escalier
        disc=np.zeros((H,W),'f4'); hcell=np.maximum(bot-top,1); fr=(n1-top)/hcell; cid=np.zeros((H,W),int)
        for q,xd in enumerate(xs):
            ns=rs.integers(3,6); lev=np.cumsum(rs.choice([-1,1],ns)*rs.uniform(.9,2.3,ns))*um; e=np.sort(rs.uniform(.1,.9,ns-1)); step=np.digitize(fr,e); xc=xd+(lev-lev.mean())[step]+.5*um*np.sin(fr*37+q)
            disc=np.maximum(disc,np.exp(-((s-xc)/(.62*um))**2)); 
            for a,b in zip(range(ns-1),range(1,ns)):                       # segments longitudinaux des marches
                xa,xb=sorted((xd+(lev-lev.mean())[a],xd+(lev-lev.mean())[b])); disc=np.maximum(disc,.75*np.exp(-((fr-e[a])*hcell/(.40*um))**2)*st(xa-.5*um,xa,s)*(1-st(xb,xb+.5*um,s)))
            cid+=(s>xc)
        tc=.80+np.random.default_rng(k*77+seed).normal(size=len(xs)+1)*.075; ton=tc[np.clip(cid,0,len(xs))]
        e=ton*(1+.10*fibr+.07*fibr2+.05*fin+.05*mott)+.17*band*ampl+.10*np.exp(-np.maximum(d,0)/(1.0*um)); 
        E=E*(1-m)+m*(e+.62*disc); Hm=Hm*(1-m)+m*(.05+.22*disc)
        if k in(5,): info['disc']=[(xd,cent[k]+hr/2) for xd in xs]
        # noyaux centraux ovales, halo clair et lipofuscine aux pôles
        for q in range(len(xs)-1):
            c0=(xs[q]+xs[q+1])/2+rs.normal()*7*um; sols=[c0] if rs.random()<.72 else [c0-9*um,c0+9*um]
            for sc_ in sols:
                j=np.argmin(np.abs(s[0]-sc_)) if 0 else int(np.clip(sc_,-60,W+60)); 
                xi=int(np.clip(j,0,W-1)); col=np.abs((n1[:,xi]-(haut[k][idx[0,xi]]+bas[k+1][idx[0,xi]])/2)); yi=int(np.argmin(col))
                if col[yi]>3 or yi<2 or yi>H-3: continue
                xi2=j+.06*(yi-H/2); th=-np.arctan(.055+cv2.Sobel(G(wav,6)[max(0,yi-3):yi+4],cv2.CV_32F,1,0,ksize=3)[min(3,yi),int(np.clip(xi2,0,W-1))]/8*.6)
                a,b=rs.uniform(4.9,6.9)*um,rs.uniform(2.1,2.9)*um; R=int(3.6*a); x0,y0=int(xi2),yi; sl=np.s_[max(0,y0-R):y0+R,max(0,x0-R):max(1,x0+R)]
                if x0+R<2 or x0-R>W-2: continue
                u=(xx[sl]-xi2)*np.cos(th)+(yy[sl]-yi)*np.sin(th); v=-(xx[sl]-xi2)*np.sin(th)+(yy[sl]-yi)*np.cos(th); g=np.exp(-((u/(1.75*a))**2+(v/(1.15*b))**2)**1.4); E[sl]*=1-.50*g
                lp=np.exp(-(((np.abs(u)-1.45*a)/(.42*a))**2+(v/(.45*b))**2)); tx=st(.3,1.3,nz(rs,*u.shape,1.6)); ex[sl]+=(lp*tx)[...,None]*np.array([.22,.42,.75])*.8
                noyau(Hm,E,xi2,yi,a,b,th,rs,.95)
        # noyaux d'endothélium et de fibroblastes, globules rouges dans l'interstice
        gap=(bas[k]-haut[k]) if 0 else None
    g=np.ones((H,W),bool)
    for k in range(1,K+1):
        w=(haut[k]-bas[k])[100:100+W]; xs=np.nonzero(w>3.0*um)[0]
        if len(xs)<10: continue
        # capillaires : suite irrégulière de globules rouges, puis noyaux aplatis, sans superposition
        pris=[]
        def libre(x,l): return all(abs(x-q)>l+m_ for q,m_ in pris)
        cen=lambda x:int(np.argmin(abs(n1[:,int(np.clip(x,0,W-1))]-(haut[k][100+int(np.clip(x,0,W-1))]+bas[k][100+int(np.clip(x,0,W-1))])/2)))
        for _ in range(2):
            x=float(rs.choice(xs)); 
            for q in range(rs.integers(1,4)):
                x+=rs.uniform(4.6,9.5)*um; xi=int(x)
                if not(0<=xi<W) or w[xi]<2.9*um or not libre(x,3*um): continue
                pris.append((x,2.6*um)); yc=cen(x)+rs.normal()*.35*um; a_=rs.uniform(2.0,2.9)*um; b_=min(rs.uniform(1.3,2.1)*um,w[xi]*.36); th=-.055+rs.normal()*.25
                u=(xx-x)*np.cos(th)+(yy-yc)*np.sin(th); v=-(xx-x)*np.sin(th)+(yy-yc)*np.cos(th); rr=np.hypot(u/a_,v/b_); mm=1-st(.8,1.08,rr); ex+=mm[...,None]*np.array([.07,.62,.62])*(.78+.22*np.clip(rr,0,1))[...,None]; E*=1-mm
        for _ in range(3):
            x=float(rs.choice(xs)); a_=rs.uniform(4.2,6.0)*um; xi=int(x)
            if not libre(x,a_): continue
            pris.append((x,a_)); yc=cen(x); bord=rs.choice([-1,1])*max(0,w[xi]/2-1.2*um); noyau(Hm,E,x,yc+bord,a_,rs.uniform(.8,1.15)*um,-np.arctan(np.gradient(np.array([cen(np.clip(x+o,0,W-1)) for o in (-20,0,20)]))[1]/20*-1),rs,1.1)
    E+=(E<.05)*(.05+.03*fibr2.clip(-1,1))
    info['um']=um; return image(Hm,E,rs,ex,.95),info
if __name__=='__main__':
    import pickle
    w=sys.argv[1]
    im,info=(transversale if w=='t' else longitudinale)(); cv2.imwrite(f'out/histo_{w}.png',im[...,::-1]); pickle.dump(info,open(f'out/histo_{w}.pkl','wb'))
    if w=='t':                                                     # contour d'un faisceau entier, pour l'étiquette
        import json; lab=info['lab']; H,W=lab.shape; best=(None,0)
        for b in np.unique(lab):
            ys,xs=np.nonzero(lab==b)
            if xs.min()>30 and xs.max()<W-30 and ys.min()>30 and ys.max()<H-30 and len(xs)>best[1]: best=(b,len(xs))
        m=(cv2.GaussianBlur((lab==best[0]).astype('f4'),(0,0),9)>.5).astype('u1'); c=max(cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0].astype(float); c=c[np.linspace(0,len(c)-1,60).astype(int)[:-1]]
        json.dump(dict(faisceau=[[x/W,y/H] for x,y in c],centre=[c[:,0].mean()/W,c[:,1].mean()/H]),open('out/coeur-faisceaux.json','w'))
