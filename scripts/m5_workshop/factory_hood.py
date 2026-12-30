"""Restore the factory-style closed F90 bonnet on the pinned RES1N shell.
Both levels share the same welded painted skin. All units are metres.
"""
from collections import Counter
import json
from pathlib import Path
import struct
import sys
import numpy as np

PAINT = (0x91, 0x90, 0x8B)  # Approximation under the workshop's neutral studio lights.
CENTER = -.0018
def read(path):
    raw = Path(path).read_bytes()
    n = struct.unpack_from('<I', raw, 12)[0]
    doc = json.loads(raw[20:20+n])
    blocks = [raw[28+n+v['byteOffset']:28+n+v['byteOffset']+v['byteLength']]
              for v in doc['bufferViews']]
    return doc, blocks

def write(path, doc, blocks):
    payload = bytearray()
    for view, block in zip(doc['bufferViews'], blocks, strict=True):
        view.update(byteOffset=len(payload), byteLength=len(block))
        payload.extend(block)
        payload.extend(b'\0' * (-len(payload) % 4))
    doc['buffers'][0]['byteLength'] = len(payload)
    js = json.dumps(doc, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    Path(path).write_bytes(struct.pack('<4sIII4s', b'glTF', 2, 28+len(js)+len(payload),
                           len(js), b'JSON') + js + struct.pack('<I4s', len(payload), b'BIN\0') + payload)

def attributes(doc, blocks, mesh, replacement=None):
    p = mesh['primitives'][0]
    values = {}
    for key, i in dict(p['attributes'], indices=p['indices']).items():
        a = doc['accessors'][i]
        v = a['bufferView']
        dtype = {5126:'<f4', 5123:'<u2', 5125:'<u4'}[a['componentType']]
        if replacement is None:
            values[key] = np.frombuffer(blocks[v], dtype).reshape(-1, 3 if key == 'indices' else
                                      {'VEC3':3,'VEC2':2}[a['type']])
        else:
            field = np.asarray(replacement[key], dtype=dtype)
            a['count'] = field.size if key == 'indices' else len(field)
            if key == 'POSITION':
                a.update(min=field.min(0).tolist(), max=field.max(0).tolist())
            blocks[v] = field.tobytes()
    return values

def boundary(faces):
    edges = Counter(tuple(sorted((int(a), int(b)))) for face in faces for a,b in zip(face,face[[1,2,0]]))
    assert max(edges.values()) <= 2
    return {e for e,count in edges.items() if count == 1}

def bonnet(old):
    """Remove both recessed scoops including the rolls at their lips. Bridge the
    surviving perimeter with sections from nose to cowl, preserving panel gaps.
    Indices belong to the fixed, unsimplified source revision in prepare_shell.
    """
    v = old['POSITION'].astype(float)
    x,y,z = v.T
    center = (x > -2.087) & (x < -1.35) & (abs(z-CENTER) < .42+(x+1.75)*.14)
    f = old['indices'].astype(int)
    faces = f[~center[f].any(1)].tolist()
    points = v.tolist()
    first = [119,121,117,109,104,110,118,122,120]
    last = [579,593,589,587,585,591,558,554,562,566,568,570,569,567,563,555,559,592,586,588,590,594,580]
    assert len(points) == 785 and abs(v[104,0]+2.12477)<1e-4
    def triangle(a,b,c):
        aa,bb,cc = (np.asarray(points[i]) for i in (a,b,c))
        up = np.cross(bb-aa,cc-aa)[1]
        assert abs(up)>1e-10
        faces.append([a,b,c] if up>0 else [a,c,b])

    def connect(a,b):
        i=j=0
        while i+1<len(a) or j+1<len(b):
            if j+1==len(b) or i+1<len(a) and (
                abs(points[a[i+1]][2]-points[b[j]][2]) < abs(points[a[i]][2]-points[b[j+1]][2])):
                triangle(a[i],b[j],a[i+1])
                i+=1
            else:
                triangle(a[i],b[j],b[j+1])
                j+=1

    # Transverse crown and two shallow longitudinal folds. The two short
    # returns at the sides are closed separately to avoid overlapping faces.
    for tri in [(159,275,309),(160,310,276),(519,575,579),(520,580,576)]:
        triangle(*tri)
    rows = [(159,160,.8587),(309,310,.8817),(366,367,.8971),
            (413,414,.9138),(519,520,.9390)]
    samples = np.array([0,.043,.10,.22,.37,.52,.66,.76,.808,.841,.872,.90,.94])
    fractions = np.r_[-samples[:0:-1],samples]
    current = first
    grid = []
    for il,ir,peak in rows:
        row = [il]
        a,b = v[il],v[ir]
        cx = (a[0]+b[0])/2
        progress = np.clip((cx+2.125)/.782,0,1)
        for r in fractions:
            t = abs(r)
            edge = a if r<0 else b
            mid = peak+.0007*r
            slope = (peak-(a[1]+b[1])/2)
            step = np.clip((t-.838)/.162,0,1)
            drop = (.64*t**1.46 + .36*step**2*(3-2*step))
            lift = .0022*np.exp(-((t-.831)/.058)**2) + .00085*np.exp(-(t/.053)**2)
            yy = mid-slope*drop + lift*min(1,.4+progress)
            xx = cx - .011*(1-progress)**2*(1-t*t)
            row.append(len(points))
            points.append([xx,yy,CENTER+t*(edge[2]-CENTER)])
        row.append(ir)
        grid.extend(row[1:-1])
        connect(current,row)
        current=row
    connect(current,last)
    vnew = np.array(points)
    fnew = np.array(faces)
    # Only the original outer seam may be open. A second boundary would
    # indicate an unsealed cutout even if the viewer draws double-sided faces.
    outer = {e for e in boundary(f) if abs(z[e[0]])>.4 or x[e[0]] < -2.1 or x[e[0]] > -1.1}
    assert len(outer)==88 and boundary(fnew)==outer
    normal = np.zeros_like(vnew)
    normal[:len(v)] = old['NORMAL']
    a,b,c = vnew[fnew].transpose(1,0,2)
    direction = np.cross(b-a,c-a)
    direction /= np.maximum(1e-12,np.linalg.norm(direction,axis=1,keepdims=True))
    accum = np.zeros_like(vnew)
    for k in range(3):
        np.add.at(accum,fnew[:,k],direction)
    normal[grid] = accum[grid]/np.linalg.norm(accum[grid],axis=1,keepdims=True)
    assert np.min(normal[grid,1]) > .88
    tex = np.zeros((len(vnew),2))
    tex[:len(v)] = old['TEXCOORD_0']
    used, ids = np.unique(fnew, return_inverse=True)
    return dict(POSITION=vnew[used],NORMAL=normal[used],TEXCOORD_0=tex[used],indices=ids.reshape(-1,3))

def reinforcement():
    # A pressed transverse channel on the inner surface, ahead of the engine.
    verts=[]; faces=[]
    for i,z in enumerate(np.linspace(-.53,.53,25)):
        x=-2.002+.16*z*z
        y=.738+.024*z*z+.17*(x+2.002)
        for dx,dy in [(-.048,0),(-.029,-.003),(-.017,-.013),
                      (.017,-.013),(.029,-.003),(.048,0)]:
            verts.append([x+dx,y+.17*dx+dy,z+CENTER])
        if i==0:continue
        for k in range(5):
            a=6*(i-1)+k
            faces.extend([[a,a+1,a+6],[a+1,a+7,a+6]])
    v=np.array(verts);f=np.array(faces)
    a,b,c=v[f].transpose(1,0,2)
    n=np.zeros_like(v)
    for i in range(3):
        np.add.at(n,f[:,i],np.cross(b-a,c-a))
    n/=np.linalg.norm(n,axis=1,keepdims=True)
    return dict(POSITION=v,NORMAL=n,TEXCOORD_0=np.zeros((len(v),2)),indices=f)

def restore(folder):
    panel=None
    for file in ('m5.glb','m5-lite.glb'):
        path=Path(folder)/file
        doc,blocks=read(path)
        lookup={m['name']:i for i,m in enumerate(doc['meshes'])}
        if 'hoodInset__21' not in lookup:
            raise ValueError('Expected the original vented shell')
        hood=doc['meshes'][lookup['hood__111']]
        if panel is None:
            panel=bonnet(attributes(doc,blocks,hood))
        attributes(doc,blocks,hood,panel)
        for label,new in [('hoodInset__21','hoodInset__inner'),('hoodInset__7','powerTrim__detail')]:
            i=lookup[label]
            assert doc['nodes'][i]['mesh']==i
            doc['meshes'][i]['name']=doc['nodes'][i]['name']=new
        rib=doc['meshes'][lookup['hoodInset__21']]
        attributes(doc,blocks,rib,reinforcement())
        rib['primitives'][0]['material']=hood['primitives'][0]['material']
        for mat in doc['materials']:
            if mat['name']=='paint':
                mat['pbrMetallicRoughness']['baseColorFactor']=[
                    round(((c/255+.055)/1.055)**2.4,6) for c in PAINT]+[1]
        doc['asset']['extras']['changes']+=' Closed F90 bonnet, inner reinforcement and C28 paint approximation.'
        write(path,doc,blocks)
        print(file,path.stat().st_size,'bytes, closed bonnet',len(panel['indices']),'triangles')

if __name__=='__main__':
    restore(sys.argv[1])
