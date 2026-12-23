"""Fémur gauche BodyParts3D 4.0 : maillage lissé, section frontale, calcul 2D plan des contraintes, texture de travées."""
from bl import *; import bp4, pickle
def dense(pid,sub=3,lap=8):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    o=mesh('f',*bp4.mesh(pid),sub=sub,lap=lap); d=bpy.context.evaluated_depsgraph_get(); m=o.evaluated_get(d).to_mesh()
    v=np.zeros(len(m.vertices)*3,'f4'); m.vertices.foreach_get('co',v); m.calc_loop_triangles(); f=np.zeros(len(m.loop_triangles)*3,'i4'); m.loop_triangles.foreach_get('vertices',f)
    return v.reshape(-1,3).astype(float),f.reshape(-1,3)
if __name__=='__main__':
    v,f=dense('FJ3259'); print(len(v),v.min(0),v.max(0))
    zt=v[:,2].max()
    # tête : sphère ajustée sur la partie la plus médiale
    m=(v[:,2]>zt-.045)&(v[:,0]<np.percentile(v[v[:,2]>zt-.045][:,0],25)); q=v[m]
    A=np.c_[2*q,np.ones(len(q))]; s=np.linalg.lstsq(A,(q**2).sum(1),rcond=None)[0]; c=s[:3]; R=np.sqrt(s[3]+c@c); print('tete',c,R)
    # axe de la diaphyse
    P=[]
    for z in np.linspace(zt-.16,zt-.10,6):
        q=v[abs(v[:,2]-z)<.004]; P.append((q.min(0)+q.max(0))/2)
    P=np.array(P); print(P)
    d=P[-1]; ang=np.arctan2(c[1]-d[1],-(c[0]-d[0])); print('antéversion',np.degrees(ang))
    pickle.dump(dict(v=v,f=f,c=c,R=R,P=P,ang=ang),open('mesh/femurG.pkl','wb'))
