"""Prepare the F90 body for the interactive workshop. A geometry tool, not an OEM parts catalogue.
Input: Res1n, 2018 BMW M5 F90 (CC BY 4.0), revision and asset URL in the accompanying README.
Units are metres. +X rearward, +Y upward, +Z left. Node order is tied to the checked source revision.
"""
import numpy as np, struct, json,sys,io
from pathlib import Path as P
import hashlib,math,os,subprocess,tempfile,collections
from PIL import Image
from factory_hood import restore
from startup import build as build_startup
if len(sys.argv)!=3: raise SystemExit('Usage: python3 prepare_shell.py SOURCE.glb OUTPUT_DIRECTORY')
dest=P(sys.argv[2]).resolve()
dest.mkdir(exist_ok=True,parents=True)
data=P(sys.argv[1]).read_bytes()
assert hashlib.sha256(data).hexdigest()=='70fdb8224e77a8c73f191b35a98e03b2bf7d518d095b68fd042c219c3961b809','Unexpected asset, recheck the node assignments first'
N=struct.unpack_from("<I",data,12)[0]; j=json.loads(data[20:20+N]); b=20+N+8
def read(k):
 a=j['accessors'][k]; v=j['bufferViews'][a['bufferView']]; dtype={5126:'f4',5125:'u4',5123:'u2',5121:'u1'}[a['componentType']]
 q={'VEC3':3,'VEC2':2,'VEC4':4,'SCALAR':1}[a['type']]
 return np.ndarray((a['count'],q),dtype,buffer=data,offset=b+v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',q*np.dtype(dtype).itemsize),np.dtype(dtype).itemsize)).copy()
objects={}
def walk(i,M=np.eye(4)):
 u=j['nodes'][i]; assert not any(k in u for k in ['scale','rotation','translation'])
 m=M@np.array(u.get('matrix',np.eye(4))).reshape(4,4).T
 if 'mesh'in u:
  for p in j['meshes'][u['mesh']]['primitives']:
   es=p['attributes']
   v=read(es['POSITION'])@m[:3,:3].T+m[:3,3]; n=read(es['NORMAL'])@np.linalg.inv(m[:3,:3]);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),.00001)
   faces=read(p['indices']).reshape(-1,3)
   uv=read(es['TEXCOORD_0'])if 'TEXCOORD_0'in es else None
   k=u['mesh'];objects[k]=[v,n,uv,faces,p['material']]

 for c in u.get('children',[]):walk(c,m)
for k in j['scenes'][0]['nodes']:walk(k)

from collections import defaultdict
def islands(v,faces,prec=5):
 # Weld split UV boundaries only for component assignment.
 q=np.rint(v*10**prec).astype(int)
 lookup={}
 ids=[]
 for a,p in enumerate(q):ids.append(lookup.setdefault(tuple(p),a))
 parents=np.array(ids,dtype=int)
 ii=np.array(ids,dtype=int)[faces]
 for _ in range(80):
  old=parents.copy()
  x=parents[ii]; mins=x.min(1)
  for k in range(3): np.minimum.at(parents,x[:,k],mins)
  parents=parents[parents]
  if np.array_equal(parents,old):break
 d=defaultdict(list)
 for idx,key in enumerate(parents[ii[:,0]]):d[int(key)].append(idx)
 return [np.asarray(fs) for fs in sorted(d.values(),key=len,reverse=True)]

# Objects sharing a mesh material can belong to different moving assemblies.
# Keep the welded islands intact where possible, then separate the joined door skins.
def corner(x,z):
 return ('L' if z>0 else 'R')+('F' if x<0 else 'R')
def item(code,side=''):
 return code+('_'+side if side else '')
def classify(k,i,c,lo,hi):
 x,y,z=c; z0=z; z=abs(z)
 W,H,D=hi-lo
 s='L' if z0>0 else 'R'
 d=s+('F' if x<.4 else 'R')
 if k in (39,41,42,43,48,49,50,51,95):return ''
 if k==40:
  if abs(x)>1.35 and abs(x)<1.7 and y<.47:return item('wheelBadge',corner(x,z0))
  if y<.50:return ''
  return item('mBadge',s)
 if k in (121,122,123,124,125,126,127):
  return item({121:'tire',122:'wheelBarrel',123:'rimFlange',124:'rim',125:'wheelHubCap',126:'spokeTrim',127:'rim'}[k],corner(x,z0))
 if k==22:return 'hoodLiner' if i==0 else ''
 if k==111:
  if i==0:return '*main'
  if i==1:return 'hood'
  if i in (2,3,5,6,7):return '*skin'
  if i in (9,10,11,12,19):return item('doorGrip',d)
  if i in (4,8,15,16,17,18,20,21):return 'bumperR' if y<.62 else 'deck'
  if i==13:return 'noseBadge'
  return 'bumperF'
 if k==23:return ['noseBadge','hornKey','bootBadge'][i]
 if k==16:
  if i==0:return 'backlight'
  if i==3:return 'windscreen'
  if i in(1,2):return item('lightLens',s)
  if i in (4,5):return item('rearReflector',s)
  if i in (6,7):return item('mirrorIndicator',s)
  if i in (14,15):return item('fixedGlass',s+'R')
  if i>=8 and i not in (10,11):return item('window',d)
  return 'plateLamp'
 if k in (12,13,14,17,24):return item(('tailFace' if k==17 else 'tailGuide' if k==14 else 'tailCluster')+('Inner' if z<.58 else ''),s)
 if k in (71,72):return 'nameplate'
 if k==18:return 'antenna'
 if k==6:return 'kidney'
 if k==21 and i<2:return 'hoodInset'
 if k in (0,21):return 'airGrid' if k==0 else 'ductTrim'
 if k in (4,1):return item('exhaustTip' if k==1 else 'tailTrim',s)
 if k==36:return ''
 if k==116:return 'lip'
 if k in (117,118,119,120):
  if x< -1.8:return 'splitter'
  if x>1.65:return 'diffuser'
  return item('sillSkirt',s)
 if k==32 and i==2:return 'roof'
 if k in (128,129):return item('projector' if W<.21 and y>.55 else 'lampBody',s)
 if k==46:return 'bellyPan'
 if k==29:return item('mirrorIndicator' if x> -1.45 else 'turnLamp',s)
 if k==33:return item('mirrorGlass',s) if z>.83 else 'cabinMirror'
 if k in (32,34):return item('mirrorCap' if k==32 else 'mirrorBase',s)
 if k==30:return item('gill',s)
 if k==7:
  if x< -2.04:return 'kidneyFrame' if z<.43 else item('lampBezel',s)
  if x< -.84 and z<.56 and y<.925:return ''
  if x< -1.12 and z<.64 and y>.92:return 'hoodInset'
 if k==3 and i==0:return 'hoodLiner'
 if k==3 and i in (1,2):return 'trunkLiner' if i==1 else 'deckLiner'
 if k==8 and i==3:return ''
 if k in (2,3,5,7,8,9,10,11,15,19,25,37,38,45,47,53,89):
  if x< -1.76:
   if z<.47 and y>.49:return 'kidneyFrame'
   if z>.45 and y>.50:return item('lampBezel',s)
   return 'lowerTrim'
  if x>1.9:
   if y>1.035:return 'deckTrim' if x<2.35 else 'lip'
   if y>.56 and z<.54:return 'deckTrim'
   if y>.735 and z>.52:return item('tailHousing',s)
   return 'rearTrim'
  if z>.905 and y>.94 and x<-.18:return item('mirrorBase',s)
  if z>.84 and -.81<x<1.43 and .785<y<.938 and W<.27:return item('doorGrip',d)
  if z>.80 and x< -1.0:return item('fenderTrim',s)
  if W>1.68 and z>.54 and y>.65:return '*line'
  if z>.54 and -.835<x<1.47 and .41<y<1.367 and W<1.38:
   return item('frameTrim' if y>.966 or H>.6 else 'doorSeal' if z>.77 else 'doorCard',d)
  if abs(x)<1.15 and y>1.16:return 'roofRail' if z>.40 else 'headliner'
  if x>1.2 and y>.92:return 'rearGlassTrim'
  if x<-.7 and y>.8:return 'cowl'
  if y<.38:return 'platform'
  if z>.8:return item('sideTrim',s)
  return 'bodyTrim'
 # Cabin, with the driver's seat at positive Z.
 if k in (63,64,65,66,67,75,76,96,112):return 'dials' if k in (65,75,76,96) else 'cluster'
 if k==70:return 'screen'
 if k in (81,82):return 'climatePanel'
 if k==78 or (k==100 and i==2):return 'footrest'
 if k==100:return 'gasPedal' if i==0 else 'brakePedal'
 if k==20 and x<-.81:return 'cowl'
 if k==98 and i==0:return 'startButtonTrim'
 if k==61 and i in (3,6):return item('columnStalk', 'L' if i==6 else 'R')
 if k==61 and i==15:return 'rearHeadrest'
 if k==55 and i in (2,3,15):return item('paddle','L' if z0>.395 else 'R')
 if -.228<x<-.092 and -.12<z0<-.032 and .63<y<.713 and W<.115:return 'idrive'
 if k==56 and i in (0,2,4) or k==103 and i in (14,15):return 'shifter'
 if k==102:return 'steeringWheel'
 if k in (113,114,115):return 'screenFrame'
 if k in (69,77):return 'parcelShelf'
 if k in (86,87,88,110):return item('insideGrip',d)
 if k==54:
  if i==5:return 'headliner'
  if i==6:return 'cabinMirror'
  if i==4:return 'cowl'
  return 'powerTrim'
 if k==55 and x<-.99:return item('towerTrim',s)
 if k==107 and i in (2,3):return '*seat'
 if k==107 and i in (11,12,13):return item('rearHeadrest',s) if i!=11 else 'rearHeadrest'
 if k==108:return item('seatShell',s)
 if .10<z0<.63 and -.38<x<-.11 and .726<y<1.133 and W<.29 and D<.46:
  return 'wheelSwitch' if W<.067 and D<.19 else 'steeringWheel'
 if abs(x)<1.50 and z>.63 and y>.34 and W<1.48 and D<.28 and -.84<x<1.33:
  return item('insideGrip' if k in (20,55) else 'speakerGrille' if k in (28,59) else 'windowKey' if k in (27,74) else 'doorInlay' if k in (68,73,103) else 'doorCard',d)
 if y>1.19:
  if abs(z)<.25 and x<-.12:return 'cabinMirror' if y<1.33 else 'mapLight'
  return 'headliner'
 if k==107 and i==0:return 'rearSeat'
 if k==107 and i==1:return 'consoleTrim'
 if (-.18<x<.66 and z>.165 and z<.695 and D<.60) or k==93:
  return item('headrest' if y>1.075 else 'seatBack' if y>.725 else 'seatBase',s)
 if x>.52:
  return 'parcelShelf' if y>1.04 and x>1.18 else item('rearHeadrest',s) if y>1.01 else 'rearSeat' if y<.68 else 'rearBack'
 if y<.49 and z>.20:return 'carpet'
 if x<-.37:
  if k==79:return item('dashVent',s)
  if z0<-.3 and y<.78:return 'glovebox'
  if z0>.20 and y>.82 and D<.49:return 'clusterTrim'
  return 'dashInlay' if k in (20,68,73,103,105,55) else 'dash'
 if abs(z)<.20:
  return 'shifter' if abs(z0)<.10 and -.31<x<-.05 and y>.73 else 'armrest' if x>.07 and y>.62 else 'centreConsole'
 return 'dash' if x<0 else 'carpet'
def split_panel(code,c):
 x,y,z=c;side='L' if z>0 else 'R';z=abs(z)
 if code=='*seat':return item('headrest' if y>(1.021 if side=='L' else .986) else 'seatBack',side)
 if code in ('*line','*skin'):
  return ('frameTrim' if code=='*line' else 'door')+'_'+side+('F' if x<.295+.138*min(1,max(0,(y-.25)/.81)) else 'R')
 if x<-1.89 and y<.799:return 'bumperF'
 if x>2.05 and y<.717:return 'bumperR'
 if x>2.08 and y>.708 and z<.638:return 'deck'
 if x<-.785 and z>.63:return 'fender_'+side
 if x<-.75:return 'bumperF' if y<.73 else 'cowl'
 if y<.32:return 'sill_'+side
 if y>1.22:return 'roofRail'
 return 'quarter_'+side if x>1.20 else 'frame_'+side

def weld(pos,nrm,uv,tri,material):
 # Preserve creases and texture seams. Imported split triangles make the lite
 # mesh impossible to simplify until equivalent edge vertices are reunited.
 ids=np.unique(pos.round(5),axis=0,return_inverse=True)[1].ravel()
 bins=np.zeros(len(ids),dtype=np.int32)
 limit=.665 if material in (87,16,31) else .827
 todo=np.arange(len(ids))
 for k in range(9):
  if not len(todo):break
  loc,first,inv=np.unique(ids[todo],return_index=True,return_inverse=True)
  keep=np.sum(nrm[todo]*nrm[todo[first[inv]]],axis=1)>=limit
  keep[first]=True
  bins[todo[keep]]=k
  todo=todo[~keep]
 pools=ids*10+bins
 merged=np.zeros((int(pools.max())+1,3),dtype=np.float64)
 np.add.at(merged,pools,nrm)
 merged/=np.maximum(1e-9,np.linalg.norm(merged,axis=1,keepdims=True))
 attrs=pools[:,None] if uv is None else np.column_stack((pools,uv.round(5)))
 _,ix,inv=np.unique(attrs,axis=0,return_index=True,return_inverse=True)
 return pos[ix].astype('<f4'),merged[pools[ix]].astype('<f4'),None if uv is None else uv[ix].astype('<f4'),inv.ravel()[tri].astype('<u4')
def prepare():
 rows=[]
 for k,(v,n,uv,faces,mat) in objects.items():
  if k==95:continue # orphan polygons far outside the shell
  small=collections.defaultdict(list)
  p=np.array([.10379-v[:,2],v[:,1]-.024,v[:,0]+.0312]).T
  p[:,0]*=2.982/2.96990
  p[:,1]+=p[:,2]*.00134
  norms=np.array([-n[:,2],n[:,1],n[:,0]]).T
  groups=islands(v,faces)
  for i,g in enumerate(groups):
   pts=p[faces[g].ravel()];lo=pts.min(0);hi=pts.max(0)
   id=classify(k,i,(lo+hi)/2,lo,hi)
   if not id: continue
   if id.startswith('*'):
    for r,a in zip(g,p[faces[g]].mean(1)):small[split_panel(id,a)].append(r)
   else:small[id].extend(g)
  for name,sel in small.items():
   ix,tri=np.unique(faces[sel].ravel(),return_inverse=True)
   pos=p[ix].copy()
   if name.split('_')[0] in ('rim','wheelBarrel','rimFlange','tire','spokeTrim','wheelBadge','wheelHubCap'):
    side=1 if name[-2]=='L' else -1;front=name[-1]=='F'
    x=-1.491 if front else 1.491;z=side*(.813 if front else .7975); R=.3513 if front else .3553
    # Align tread to published wheel centres, track and nominal diameter.
    oldY=(.37704886 if side==1 else .37962171) if front else (.36932441 if side==1 else .37036049)
    oldZ=(.77396824 if side==1 else -.83454301) if front else (.75532341 if side==1 else -.82119440)
    orig=v[ix];X=.10379-orig[:,2];Y=orig[:,1]-oldY
    scale=R/(.3464 if front else .3486)
    cx=-1.48497 if front else 1.48496
    pos[:,0]=x+(X-cx)*scale
    pos[:,1]=R+Y*scale
    pos[:,2]=z+(orig[:,0]-oldZ)*((.275/.30126) if front else (.285/.30954))
   rows.append((name,k,mat,*weld(pos,norms[ix],uv[ix] if uv is not None else None,tri.ravel(),mat)))
 return rows
def optimize(rows,temp):
 # Run the simplifier once. Retain original positions, normals and UVs of surviving vertices.
 raw=bytearray()
 for _,_,_,p,n,t,ix in rows:
  raw+=struct.pack('<II',len(p),len(ix))+p.tobytes()+ix.tobytes()
 path=P(temp)/'indices.b';path.write_bytes(raw)
 subprocess.run(['node',str(P(__file__).with_name('simplify.cjs')),str(path)],check=True)
 buff=path.read_bytes();a=0;out=[]
 for name,k,m,p,n,t,old in rows:
  count=struct.unpack_from('<I',buff,a)[0];a+=4
  tri=np.frombuffer(buff,'<u4',count,a);a+=4*count
  if not count:tri=old
  ix,new=np.unique(tri,return_inverse=True)
  out.append((name,k,m,p[ix],n[ix],t[ix] if t is not None else None,new))
 return out
def export(rows,filename,lite):
 payload=bytearray()
 mesh=[];nodes=[];mats=[];imgs=[];textures=[];access=[];views=[]
 out={'asset':{'version':'2.0','generator':'Polaris F90 teaching shell','extras':dict(j['asset']['extras'],changes='Split, aligned, recoloured, retextured, rescaled and prepared for interactive teaching.')},'scene':0,'scenes':[{'nodes':list(range(len(rows)))}],'nodes':nodes,'meshes':mesh,'materials':mats,'textures':textures,'images':imgs,'accessors':access,'bufferViews':views}
 matcache={};texcache={}
 def put(x):
  while len(payload)%4:payload.append(0)
  views.append({'buffer':0,'byteOffset':len(payload),'byteLength':len(x)})
  payload.extend(x);return len(views)-1
 def field(ar,typ,integer=False,position=False):
  ar=ar.astype('<u2' if integer and ar.max()<65536 else '<u4' if integer else '<f4')
  a={'bufferView':put(ar.tobytes()),'componentType':(5123 if ar.dtype.itemsize==2 else 5125) if integer else 5126,'count':len(ar),'type':typ}
  if position:a.update(min=ar.min(0).tolist(),max=ar.max(0).tolist())
  access.append(a);return len(access)-1
 def texture(k):
  imageid=j['textures'][k]['source']
  if imageid in texcache:return texcache[imageid]
  im=j['images'][imageid];bv=j['bufferViews'][im['bufferView']];start=b+bv.get('byteOffset',0)
  asset=Image.open(io.BytesIO(data[start:start+bv['byteLength']]))
  size=(384 if lite else 1024) if k in (21,32,45,46,47,48,49,54,55,60,69,71,72,25) else (192 if lite else 448)
  asset.thumbnail((size,size),Image.Resampling.LANCZOS)
  stream=io.BytesIO()
  alpha=('A'in asset.mode and asset.getchannel('A').getextrema()[0]<245)
  if alpha:asset.save(stream,'PNG',optimize=True)
  else:asset.convert('RGB').save(stream,'JPEG',quality=78 if lite else 91,optimize=True)
  texcache[imageid]=len(textures)
  textures.append({'source':len(imgs)})
  imgs.append({'bufferView':put(stream.getvalue()),'mimeType':'image/png' if alpha else 'image/jpeg'})
  return len(textures)-1
 def material(mid,UV):
  key=mid,UV
  if key in matcache:return matcache[key]
  src=j['materials'][mid]
  source=src.get('pbrMetallicRoughness',{})
  tx=source.get('baseColorTexture',{}).get('index')
  pbr={'metallicFactor':min(.78,source.get('metallicFactor',0.)),'roughnessFactor':max(.19,min(.87,source.get('roughnessFactor',.53)))}
  if 'baseColorFactor'in source:pbr['baseColorFactor']=source['baseColorFactor']
  if UV and tx!=None and mid not in (87,16,17,32,91,92,93):pbr['baseColorTexture']={'index':texture(tx)}
  typ={87:'paint',16:'glass',17:'tailLens',32:'mirror',31:'carbon',90:'tyre',91:'alloy',92:'alloy',93:'alloyDark',84:'leather',83:'suede',70:'leather',60:'display',55:'display',56:'display',57:'display'}.get(mid,'mat%02d'%mid)
  mt={'name':typ,'doubleSided':True,'pbrMetallicRoughness':pbr}
  if src.get('alphaMode')=='BLEND' and mid not in (16,17):mt.update(alphaMode='MASK',alphaCutoff=.17)
  if typ in ('alloy','alloyDark','mirror'):
   pbr.update(baseColorFactor=[.30,.34,.38,1] if typ=='alloy' else [.049,.051,.055,1] if typ=='alloyDark' else [.6,.67,.75,1],metallicFactor=.88,roughnessFactor=.225 if typ!='mirror' else .05)
  if typ=='paint':pbr.update(baseColorFactor=[.016,.139,.29,1],roughnessFactor=.21,metallicFactor=.65)
  if mid in (16,17):
   mt['alphaMode']='BLEND'
   pbr.update(baseColorFactor=[.11,.18,.238,.24] if mid==16 else [.61,.009,.021,.65],roughnessFactor=.07)
  matcache[key]=len(mats);mats.append(mt);return len(mats)-1
 count=0
 for index,(name,k,mid,pos,n,uv,tri) in enumerate(rows):
  attrs={'POSITION':field(pos,'VEC3',position=True),'NORMAL':field(n,'VEC3')}
  if uv is not None:attrs['TEXCOORD_0']=field(uv,'VEC2')
  prim={'attributes':attrs,'indices':field(tri,'SCALAR',True),'material':material(mid,uv is not None)}
  tag=name+'__'+str(k)
  nodes.append({'mesh':index,'name':tag});mesh.append({'primitives':[prim],'name':tag})
  count+=len(tri)//3
 while len(payload)%4:payload.append(0)
 out['buffers']=[{'byteLength':len(payload)}]
 desc=json.dumps(out,separators=(',',':')).encode()
 desc+=b' '*((-len(desc))%4)
 outpath=dest/filename
 outpath.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(desc)+len(payload),len(desc),b'JSON')+desc+struct.pack('<I4s',len(payload),b'BIN\0')+payload)
 print(filename,'bytes',outpath.stat().st_size,'triangles',count,'meshes',len(rows),'groups',len(set(x[0]for x in rows)),'materials',len(mats),flush=True)
rows=prepare()
export(rows,'m5.glb',False)
with tempfile.TemporaryDirectory() as tmp:export(optimize(rows,tmp),'m5-lite.glb',True)
restore(dest)
build_startup(dest)
