# Micromodel: filling of the pores by oil. Writes resources/demos/micromodel/data.js
#   g++ -O3 -march=native percolation.cpp -o percolation && python3 micromodel.py        (a few seconds)
# grains.png: grains of the chip, from Fig. 10 of Sciume, Pi, Omari, Lavigne (2026), doi 10.1002/fld.70030, CC BY-NC 4.0. Explanations: ../README.md
import os,io,base64,json,numpy as np,subprocess
from scipy import ndimage as nd
from PIL import Image
G=(np.asarray(Image.open('grains.png'))>127).astype(float);G=nd.gaussian_filter(G,1.6)>.5
pad=16;G=np.pad(G,((pad,pad),(0,0)));H,W=G.shape
D=nd.distance_transform_edt(~G).astype('f4');D[G]=0
D=np.minimum(D,30)
open('in.bin','wb').write(np.array([H,W],'i4').tobytes()+D.tobytes());subprocess.run(['./percolation','0'],check=True)
r=np.fromfile('out.bin','i4');N=H*W;o=r[:N].reshape(H,W);c=r[N:2*N].reshape(H,W);E=np.fromfile('out.bin','f4',count=N,offset=8*N).reshape(H,W);n=r[3*N];P=np.fromfile('out.bin','i4',offset=12*N+4)
vol=P[0::2];rad=np.fromfile('out.bin','f4',offset=12*N+4)[1::2]
# ---- encoding for the page: three numbers per pixel, stored in the colours of a PNG
vmax=vol[-1];NB=240
A=np.zeros((H,W),'u1');oil=(o>=0)&~G
A[oil]=1+np.minimum(NB-1,(o[oil]*NB/vmax).astype(int))      # 1..240: moment of the invasion
A[~G&(o<0)&(c==1)]=250;A[~G&(o<0)&(c==0)]=251;A[G]=255
# lonely pixels at the walls take the class of their surroundings
p=np.where(E>0,1/np.maximum(E,.5),2.);lo,hi=1/14.,1/2.6
B=np.clip(np.round((p-lo)/(hi-lo)*254),0,255).astype('u1');B[(E<=0)]=255;B[G]=255
# trapped pockets: when they are cut off (time bin), for the display
lab,n=nd.label(A==251);cut=np.zeros((H,W),'u1');ring=nd.maximum_filter(np.where((A>=1)&(A<=NB),A,0),5)
mx=nd.maximum(ring,lab,range(1,n+1))
C=np.zeros((H,W),'u1');sz=nd.sum(np.ones_like(lab),lab,range(1,n+1))
for k in range(1,n+1):C[lab==k]=mx[k-1]
im=Image.fromarray(np.dstack([A,B,C]));f=io.BytesIO();im.save(f,'PNG',compress_level=9)
# pressure at the inlet: throat being crossed (sawtooth: rises before a throat, drops in the pore behind)
v,r=vol,rad;pr=np.zeros(NB)
for k in range(NB):
    s=(v>=k*vmax/NB)&(v<(k+1)*vmax/NB+1);pr[k]=(1/r[s]).max() if s.any() else np.nan
pr=np.where(np.isnan(pr),np.interp(np.arange(NB),np.where(~np.isnan(pr))[0],pr[~np.isnan(pr)]),pr)
q=np.round((pr-pr.min())/(pr.max()-pr.min()),3)
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../resources/demos/micromodel/data.js'),'w').write("/* Pore space of the micromodel (region of 5 mm x 5 mm, plus a strip of 0.12 mm at the inlet and at the outlet), taken from Fig. 10 of\n   G. Sciume, H. Pi, A. Omari, T. Lavigne, Int. J. Numer. Methods Fluids 98 (2026) 306-320, doi 10.1002/fld.70030, CC BY-NC 4.0.\n   The filling was computed for this page: quasi-static invasion percolation with trapping of the water (drainage controlled by capillarity).\n   Picture: red = moment of the invasion by oil (1-240), 250 water still connected to the outlet, 251 trapped water, 255 grain;\n   green = pressure needed to reach the point from the inlet (0-254, 255: never); blue = moment at which the trapped water is cut off. */\nwindow.MICROMODEL="+json.dumps(dict(w=W,h=H,bins=NB,pressure=q.tolist(),png=base64.b64encode(f.getvalue()).decode()))+";\n")
