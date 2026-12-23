"""Lecture des maillages BodyParts3D 4.0 (CC BY 4.0), en mètres, Y vers le haut -> Z vers le haut."""
import json, numpy as np
import os; R=os.path.join(os.environ.get('BP3D','human-atlas'),'public/models/')   # git clone https://github.com/ashemag/human-atlas
A=json.load(open(R+'atlas.json')); P={p['id']:p for p in A['parts']}; _c={}
def chunk(i):
    if i not in _c: _c[i]=open(R+f'body-{i}.bin','rb').read()
    return _c[i]
def mesh(pid):
    p=P[pid]; b=chunk(p['chunk']); n=p['vertexCount']
    v=np.frombuffer(b,'<f4',n*3,p['positions']).reshape(-1,3).astype(float)

    ni=p['indexCount']; 
    f=np.frombuffer(b,"<u4",ni,p['indices']).reshape(-1,3).astype(int)
    v=np.c_[v[:,0],-v[:,2],v[:,1]]
    return v,f
def find(*k): return [(p['id'],p['name'],p['system'],p['vertexCount']) for p in A['parts'] if all(s in p['name'].lower() for s in k)]
