import json,struct,numpy as np,io
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]; b=(root/'assets/source/hi3d-original.glb').read_bytes(); n=struct.unpack_from('<I',b,12)[0]; j=json.loads(b[20:20+n]); data=b[28+n:]
def acc(i):
 a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; return np.frombuffer(data,dtype={5126:'<f4',5125:'<u4'}[a['componentType']],count=a['count']*{'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']],offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1)
p=acc(1); uv=acc(2); faces=acc(0).reshape(-1,3)
import sys
sys.path.insert(0,str(root/'.tools/python'))
import fast_simplification as fs
pp,f,collapses=fs.simplify(p,faces.astype(np.int32),target_count=220000,agg=5,return_collapses=True,preserve_border=True)
_,_,mapping=fs.replay_simplification(p.copy(),faces.astype(np.int32),collapses)
tt=np.zeros((len(pp),2),dtype=np.float32); count=np.zeros(len(pp),dtype=np.float32)
np.add.at(tt,mapping,uv);np.add.at(count,mapping,1);tt/=np.maximum(count[:,None],1)
nn=np.zeros_like(pp);fn=np.cross(pp[f[:,1]]-pp[f[:,0]],pp[f[:,2]]-pp[f[:,0]])
for axis in range(3):np.add.at(nn,f[:,axis],fn)
nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-12);f=f.astype('<u4')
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
(root/'public/models/pink-hypercar/road-v2.glb').write_bytes(output)
print('vertices',len(pp),'triangles',len(f),'bytes',len(output))
# Geometry diagnostic: front is identified by silhouette in side projection.
canvas=Image.new('RGB',(1200,500),'white'); a=np.asarray(canvas).copy(); xx=((pp[:,2]+.5)*1100+50).astype(int); yy=(450-(pp[:,1]+.141)*1400).astype(int); valid=(xx>=0)&(xx<1200)&(yy>=0)&(yy<500); a[yy[valid],xx[valid]]=[100,40,100]; Image.fromarray(a).save(root/'model-profile.png')

