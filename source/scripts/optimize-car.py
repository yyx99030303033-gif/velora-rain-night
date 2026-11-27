import json,struct,numpy as np,io
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]; b=(root/'assets/source/hi3d-original.glb').read_bytes(); n=struct.unpack_from('<I',b,12)[0]; j=json.loads(b[20:20+n]); data=b[28+n:]
def acc(i):
 a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; return np.frombuffer(data,dtype={5126:'<f4',5125:'<u4'}[a['componentType']],count=a['count']*{'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']],offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1)
p=acc(1); uv=acc(2); faces=acc(0).reshape(-1,3)
# Vertex clustering with UV buckets prevents welding across distant texture islands.
key=np.column_stack((np.round(p/0.0038),np.floor(uv*100)))
_,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True)
f=inv[faces]; f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
normal=np.zeros_like(p); fn=np.cross(p[faces[:,1]]-p[faces[:,0]],p[faces[:,2]]-p[faces[:,0]]);
for axis in range(3): np.add.at(normal,faces[:,axis],fn)
normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-12); nn=normal[first]; pp=p[first]; tt=uv[first]; used,remap=np.unique(f,return_inverse=True); pp=pp[used]; tt=tt[used]; nn=nn[used]; f=remap.reshape(-1,3).astype('<u4')
chunks=[]; views=[]
def add(x):
 raw=x if isinstance(x,bytes) else x.tobytes(); off=sum(len(s) for s in chunks); views.append({'buffer':0,'byteOffset':off,'byteLength':len(raw)}); chunks.append(raw+b'\0'*((-len(raw))%4)); return len(views)-1
iv=add(f); pv=add(pp.astype('<f4')); tv=add(tt.astype('<f4')); nv=add(nn.astype('<f4'))
images=[]
for im in j['images']:
 v=j['bufferViews'][im['bufferView']]; image=Image.open(io.BytesIO(data[v['byteOffset']:v['byteOffset']+v['byteLength']])); print('texture',image.size); image.thumbnail((2048,2048)); out=io.BytesIO(); image.save(out,format='JPEG',quality=91); images.append({'bufferView':add(out.getvalue()),'mimeType':'image/jpeg'})
j['bufferViews']=views; j['images']=images; j['accessors']=[{'bufferView':iv,'componentType':5125,'count':f.size,'type':'SCALAR'},{'bufferView':pv,'componentType':5126,'count':len(pp),'type':'VEC3','min':pp.min(0).tolist(),'max':pp.max(0).tolist()},{'bufferView':tv,'componentType':5126,'count':len(tt),'type':'VEC2'}]; j['buffers']=[{'byteLength':sum(len(s) for s in chunks)}]
j['accessors'].append({'bufferView':nv,'componentType':5126,'count':len(nn),'type':'VEC3'}); j['meshes'][0]['primitives'][0]['attributes']['NORMAL']=3
js=json.dumps(j,separators=(',',':')).encode(); js+=b' '*((-len(js))%4); raw=b''.join(chunks); output=struct.pack('<III',0x46546c67,2,12+8+len(js)+8+len(raw))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(raw),0x004e4942)+raw
(root/'public/models/pink-hypercar/road-v1.glb').write_bytes(output)
print('vertices',len(pp),'triangles',len(f),'bytes',len(output))
# Geometry diagnostic: front is identified by silhouette in side projection.
canvas=Image.new('RGB',(1200,500),'white'); a=np.asarray(canvas).copy(); xx=((pp[:,2]+.5)*1100+50).astype(int); yy=(450-(pp[:,1]+.141)*1400).astype(int); valid=(xx>=0)&(xx<1200)&(yy>=0)&(yy<500); a[yy[valid],xx[valid]]=[100,40,100]; Image.fromarray(a).save(root/'model-profile.png')

