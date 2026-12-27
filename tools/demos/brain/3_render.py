# Growing brain, step 3/3: stress and film.   python3 3_render.py [--still 50 still.png]
# Needs pyvista, matplotlib, Pillow, ffmpeg. Writes resources/images/projects/brain_growth.{mp4,jpg}. Explanations: ../README.md
import numpy as np,pyvista as pv,sys,os,math,subprocess
from PIL import Image,ImageDraw,ImageFont
pv.OFF_SCREEN=True
H,GM,MR=1.9,1.0,1.5                       # as given to ./growth
GROW=.30                               # growth of the whole brain shown on top of it: uniform, it creates no stress
d=np.load('prep.npz');X=d['X'].astype('f8');T=d['T'];F=d['F'];sn=d['sn']
raw=np.fromfile('in.bin','f4');nn,ne=len(X),len(T)
o=4+3*nn+4*ne;nt=raw[o:o+3*ne].reshape(ne,3).astype('f8');dn=raw[o+3*ne:o+4*ne]
gr=1/(1+np.exp(10*(dn/H-1)))
D=np.stack([X[T[:,k]]-X[T[:,0]] for k in(1,2,3)],2);V=np.linalg.det(D)/6;Di=np.linalg.inv(D)
m=-np.ones(nn,int);m[sn]=np.arange(len(sn));f=m[F]
surf=np.zeros(nn,bool);surf[sn]=1;te=np.where(surf[T].any(1))[0];Ts=T[te]   # elements touching the surface
nf=m[Ts];wN=np.zeros(len(sn))
for k in range(4):
    i=nf[:,k]>=0;np.add.at(wN,nf[i,k],V[te][i])
mm=np.memmap('out.bin','f4','r');K=len(mm)//(3*nn);x=mm[:K*3*nn].reshape(K,nn,3)
E=np.unique(np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1),axis=0)
def smooth(q,n=2):
    for _ in range(n):
        s=q.copy();c=np.ones(len(q));np.add.at(s,E[:,0],q[E[:,1]]);np.add.at(s,E[:,1],q[E[:,0]]);np.add.at(c,E[:,0],1);np.add.at(c,E[:,1],1);q=s/c
    return q
def stress(xk,tt):
    g=1+GM*tt*gr[te];n=nt[te];Fm=np.stack([xk[Ts[:,k]]-xk[Ts[:,0]] for k in(1,2,3)],2)@Di[te]
    i1=1/g;Gi=i1[:,None,None]*np.eye(3)+((1-i1)[:,None]*n)[:,:,None]*n[:,None,:];Fe=Fm@Gi;J=np.clip(np.linalg.det(Fe),.25,None)
    B=Fe@Fe.transpose(0,2,1);tr=np.trace(B,axis1=1,axis2=2)/3;S=(1+(MR-1)*gr[te])[:,None,None]*J[:,None,None]**(-5/3)*(B-tr[:,None,None]*np.eye(3))
    vm=np.sqrt(1.5*(S**2).sum((1,2)));q=np.zeros(len(sn))
    for k in range(4):
        i=nf[:,k]>=0;np.add.at(q,nf[i,k],(vm*V[te])[i])
    return smooth(q/wN)
W,HH=1200,780;PS=780/6.9/2;KF=50
from matplotlib.colors import LinearSegmentedColormap
cm=LinearSegmentedColormap.from_list('s',['#2b3f8c','#2f86c1','#7fd0c0','#f7e79a','#f39a4a','#c62f2f'])
VMAX=4.                                # end of the colour scale: von Mises stress / shear modulus of the inner tissue
FT='/usr/share/fonts/truetype/lato/Lato-Semibold.ttf';fo=lambda q:ImageFont.truetype(FT,q)
def label(im,tt):
    I=Image.fromarray(im);d=ImageDraw.Draw(I);c=(230,237,250);S=6.9
    d.text((W/2-45*S,34),'from above',font=fo(33),fill=c,anchor='mm');d.text((W/2+39*S,34),'from the side',font=fo(33),fill=c,anchor='mm')
    x0,w0,y0=430,400,HH-70
    for i in range(w0):d.line([x0+i,y0-13,x0+i,y0+13],fill=tuple(int(255*v) for v in cm(i/w0)[:3]))
    d.rectangle([x0,y0-13,x0+w0,y0+13],outline=c,width=2)
    d.text((x0-20,y0),'von Mises stress / µ',font=fo(33),fill=c,anchor='rm')
    for v in range(int(VMAX)+1):
        q=x0+w0*v/VMAX;d.line([q,y0+13,q,y0+20],fill=c,width=2);d.text((q,y0+40),str(v),font=fo(30),fill=c,anchor='mm')
    q=1160;d.rectangle([q-20*S,y0+10,q,y0+16],fill=c);d.text((q-10*S,y0-12),'20 mm',font=fo(31),fill=c,anchor='mm')
    d.text((W/2+39*S,HH-165),f'growth of the cortex: +{100*GM*tt:.0f}%',font=fo(33),fill=(255,226,138),anchor='mm')
    return np.asarray(I)
def frame(k,az=0):
    tt=k/70;i=min(int(k),K-2);xk=x[i]*(1-(k-i))+x[i+1].astype('f8')*(k-i);q=stress(xk,tt);p=(xk[sn])*(1+GROW*tt)
    P=pv.Plotter(off_screen=True,window_size=(W,HH),border=False,lighting='three lights');P.set_background('#0b2566')
    pd=p.copy()
    a=pd[:, :]*1.0;c=.5*(a.min(0)+a.max(0));a=a-c
    # top view (x right, y up) on the left, lateral view (y right, z up) on the right
    top=np.c_[a[:,0]-45,a[:,1],a[:,2]];lat=np.c_[a[:,1]+39,a[:,2],a[:,0]]
    for r in(top,lat):
        s=pv.PolyData(r,np.c_[np.full(len(f),3),f]);s['q']=q
        P.add_mesh(s,scalars='q',cmap=cm,clim=(0,VMAX),smooth_shading=True,specular=.25,specular_power=18,ambient=.18,show_scalar_bar=False,show_edges=False)
        P.add_mesh(s,style='wireframe',color='#0b2566',opacity=.16,line_width=.6)
    P.camera_position=[(0,-3.5,300),(0,-3.5,0),(0,1,0)];P.camera.parallel_projection=True;P.camera.parallel_scale=PS;P.enable_anti_aliasing('ssaa')
    im=P.screenshot(None,return_img=True);P.close();return label(im,tt),q
if len(sys.argv)>2 and sys.argv[1]=='--still':
    Image.fromarray(frame(float(sys.argv[2]))[0]).save(sys.argv[3]);sys.exit()
N=126;os.makedirs('frames',exist_ok=True)
for i in range(N):Image.fromarray(frame(KF*i/(N-1))[0]).save(f'frames/{i:03d}.png',compress_level=1)
# growth (5 s), pause, quick return, pause
seq=list(range(N))+[N-1]*38+[N-1-int(round((N-1)*(.5-.5*math.cos(math.pi*k/24)))) for k in range(1,25)]+[0]*12
open('list.txt','w').write(''.join(f"file 'frames/{i:03d}.png'\nduration 0.04\n" for i in seq))
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../resources/images/projects/brain_growth')
subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','list.txt','-vf','fps=25,format=yuv420p','-c:v','libx264','-crf','23','-movflags','+faststart','-an',O+'.mp4'],check=True)
Image.open(f'frames/{N-1:03d}.png').convert('RGB').save(O+'.jpg',quality=86)
