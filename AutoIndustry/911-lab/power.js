import * as T from 'three'

// All dimensions below in mm. Coordinate origin at wheelbase midpoint, front −X.
// Bore/stroke, clutch diameters & overall gear ratios from 2020 Porsche US data.
// 9A2evo dimensional references: 'The Six-cylinder Boxer Engines in the Porsche 911', table 1.
// Non-published internal dimensions, timing, oil galleries and gear layouts are teaching schematics.
const {PI,sin,cos,sqrt,atan2}=Math,tau=PI*2,Z=[0,0,0],mm=a=>a.map(x=>x*.001)
const V=a=>new T.Vector3(...mm(a)),Y=new T.Vector3(0,1,0),norm=a=>(a%(2*tau)+2*tau)%(2*tau)
export function power({part,tick,detail=1}){
 const high=!!detail
 const seg=(n,f=.53,min=6)=>high?n:Math.min(n,Math.max(min,Math.round(n*f)))
 const roots=[]
 function make(sys,id,name,en,page,what,p,d,parent,place='',shell=false){
  const g=part(id,sys,name,what,page,mm(p),mm(d),{parent:parent||'',en,place,shell})
  roots.push(g);return g
 }
 const E=(...args)=>make('engine',...args),D=(...args)=>make('drive',...args),A=(...args)=>make('aux',...args),Q=(...args)=>make('electric',...args)
 const material=(color,metalness=.65,roughness=.32)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const alloy=material(0xaab4bd,.61,.39),steel=material(0x64717d,.73,.34),iron=material(0x414c59,.58,.42),silver=material(0xdce7ed,.73,.24),satin=material(0xbfc7ce,.61,.28),gold=material(0xe4ac54,.61,.32),copper=material(0xb86433,.54,.35),titanium=material(0x8b7a70,.6,.32)
 const carbon=material(0x202832,.13,.55),rubber=material(0x161b23,.05,.71),red=material(0xcd3531,.32,.27),blue=material(0x2089b2,.45,.27),teal=material(0x329488,.38,.33),ivory=material(0xe9e6d9,.08,.28),orange=material(0xf58331,.45,.33)
 const cast=material(0xb5babd,.59,.48),graphite=material(0x4f5357,.61,.57),nickel=material(0xc7bbab,.72,.345),weld=material(0x836249,.58,.49),braid=material(0x424344,.17,.61)
 // Object-space casting grain, independent of camera motion and crank angle.
 if(high)for(const m of [cast,graphite,nickel]){
  m.onBeforeCompile=s=>{
   const v='varying vec3 localBase;\n'
   s.vertexShader=v+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localBase=position;')
   s.fragmentShader=v+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    vec3 vq=localBase*1500.;
    float grainFade=1.-smoothstep(.5,2.5,length(fwidth(vq)));
    vec3 g=fract(floor(vq)*vec3(.1031,.103,.0973));
    g+=dot(g,g.yzx+33.33);
    float dust=grainFade*(fract((g.x+g.y)*g.z)-.5);
    roughnessFactor+=.14*dust;
    diffuseColor.rgb*=1.+.115*dust;`)
  }
 }
 const lowMat=new T.MeshStandardMaterial({color:0xffffff,metalness:.51,roughness:.379,vertexColors:true})
 function put(a,p,g){g.position.copy(V(p));a.add(g);return g}
 function G(a,p=Z){return put(a,p,new T.Group())}
 function M(a,p,b,m,axis){let obj=put(a,p,new T.Mesh(b,m));if(axis==='x')obj.rotation.z=-PI/2;if(axis==='z')obj.rotation.x=PI/2;return obj}
 const B=(a,p,[x,y,z],m,r)=>{let o=M(a,p,new T.BoxGeometry(x/1000,y/1000,z/1000),m);if(r)o.rotation.set(...r);return o}
 const C=(a,p,r,h,m,axis='x',n=24,b=r)=>M(a,p,new T.CylinderGeometry(r/1000,b/1000,h/1000,seg(n,r<10?.38:.55)),m,axis)
 function lathe(a,p,pts,m,axis='x',n=32){return M(a,p,new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x/1000,y/1000)),seg(n)),m,axis)}
 function R(a,p,i,o,w,m,axis='x',n=26){
  const k=w/2,r=Math.min((o-i)*.25,w*.14,1)
  if(!high)return lathe(a,p,[[i,-k],[o,-k],[o,k],[i,k],[i,-k]],m,axis,n)
  return lathe(a,p,[[i,-k],[o-r,-k],[o,-k+r],[o,k-r],[o-r,k],[i,k],[i,-k]],m,axis,n)
 }
 function tor(a,p,r,t,m,axis='x',n=28,k=6){
  const o=M(a,p,new T.TorusGeometry(r/1000,t/1000,seg(k,.66,4),seg(n)),m)
  if(axis==='x')o.rotation.y=PI/2
  if(axis==='y')o.rotation.x=PI/2
  return o
 }
 function bar(a,p,q,r,m,n=10,r2=r){
  const v=V(q).sub(V(p))
  const obj=C(a,p.map((x,j)=>(x+q[j])/2),r,v.length()*1000,m,'y',n,r2)
  obj.quaternion.setFromUnitVectors(Y,v.normalize());return obj
 }
 function pipe(a,ps,r,m,n=30,k=10,closed=false){
  const path=new T.CatmullRomCurve3(ps.map(V),closed,'centripetal')
  return M(a,Z,new T.TubeGeometry(path,seg(n,.59,ps.length),r/1000,seg(k,.62,4),closed),m)
 }
 function bolt(a,p,r,axis='x',m=steel){C(a,p,r,r*.95,m,axis,6)}
 function bolts(a,x,r,n,s=4,m=steel,t0=0){for(let j=0;j<n;j++){const th=tau*j/n+t0;bolt(a,[x,r*sin(th),r*cos(th)],s,'x',m)}}
 function prof(a,p,points,h,m,axis='x',b=.7,holes=[]){
  if(!high&&h<24)b=0
  const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x/1000,y/1000)))
  for(const [x,y,r] of holes){const v=new T.Path();v.absarc(x/1000,y/1000,r/1000,0,tau,true);path.holes.push(v)}
  const geo=new T.ExtrudeGeometry(path,{depth:(h-2*b)/1000,bevelEnabled:b>0,bevelSize:b/1000,bevelThickness:b/1000,bevelSegments:high&&b>=2?3:1,curveSegments:high?12:6}).translate(0,0,-h/2000)
  if(axis==='x')geo.rotateY(PI/2)
  if(axis==='y')geo.rotateX(-PI/2)
  return M(a,p,geo,m)
 }
 function gear(a,p,n,r,w,hole,m=steel,phase=0,axis='x',taper=1,helix=.21){
  // Six sections per tooth, tapered tips, axial twist. Teeth are illustrative.
  const out=[],tr=[],z=tau/n,d=r/n*1.9,mesh=new T.BufferGeometry()
  const shape=[[0,-1.23],[.15,-1.23],[.365,.96],[.635,.96],[.85,-1.23],[1,-1.23]]
  for(let i=0;i<n;i++){
   const base=i*24
   for(const [u,k] of shape){
    const r0=r+k*d,t=(i+u)*z+phase
    for(const [rr,dx] of [[hole,-1],[r0,-1],[r0*taper,1],[hole,1]]){
     const ang=t+dx*helix*w/(2*r)
     out.push(dx*w/2000,rr*sin(ang)/1000,rr*cos(ang)/1000)
    }
   }
   for(let j=0;j<5;j++)for(let k=0;k<4;k++){
    const a=base+4*j+k,b=base+4*j+(k+1)%4
    tr.push(a,b,a+4,a+4,b,b+4)
   }
  }
  mesh.setAttribute('position',new T.Float32BufferAttribute(out,3));mesh.setIndex(tr);mesh.computeVertexNormals()
  if(axis==='z')mesh.rotateY(-PI/2)
  if(axis==='y')mesh.rotateZ(PI/2)
  return M(a,p,mesh,m)
 }
 const left=s=>s>0?'左侧':'右侧'
 // Movable subgroups remain independent. Merge small static details sharing a material.
 function batch(g){
  const sets=new Map()
  for(const o of g.children)if(o.isMesh){
   const k=!high&&o.material.isMeshStandardMaterial&&o.material.side===T.FrontSide?lowMat:o.material
   if(!sets.has(k))sets.set(k,[])
   sets.get(k).push(o)
  }else if(o.isGroup)batch(o)
  for(const [m,arr] of sets){
   if(arr.length<2)continue
   const positions=[],normals=[],indices=[],colors=[]
   for(const o of arr){
    o.updateMatrix()
    const geo=o.geometry.applyMatrix4(o.matrix),pos=geo.getAttribute('position'),nm=geo.getAttribute('normal'),base=positions.length/3
    for(let n=0;n<pos.count*3;n++){positions.push(pos.array[n]);normals.push(nm.array[n])}
    if(m===lowMat){
     const {r,g,b}=o.material.color
     for(let n=0;n<pos.count;n++)colors.push(r,g,b)
    }
    if(geo.index){for(const i of geo.index.array)indices.push(i+base)}
    else for(let i=0;i<pos.count;i++)indices.push(i+base)
    g.remove(o);geo.dispose()
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
   if(colors.length)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   geo.setIndex(indices);M(g,Z,geo,m)
  }
 }
 const ex=1650,ey=373,O=[ex,ey,0],eng=[870,160,0],spin=(obj,k=1,phase=0)=>tick(s=>obj.rotation.x=s.crank*k+phase)
 let a=E('engine','水平对置六缸发动机','Flat-six crankcase',20,'从后轮向车尾找，左右各三个气缸，中间是共同的曲轴。铝制曲轴箱定位主轴承，承接每次燃烧传回的载荷。',O,eng,'','',true)
 for(let d of [-1,1]){
  const h=G(a,[0,d*87,0])
  B(h,Z,[372,18,161],alloy)
  for(let j=0;j<7;j++){
   const x=(j-3)*59
   for(let s of [-1,1]){
    B(h,[x,-d*30,s*79],[9,81,11],alloy)
    bolt(h,[x,d*13,s*63],6,'y')
    C(h,[x,-d*6,s*63],9,32,steel,'y',12)
   }
   B(h,[x,d*11,0],[5,5,112],satin)
  }
 }
 for(let x of [-180,180]){
  R(a,[x,0,0],35.6,96,9,alloy)
  for(let j=0;j<12;j++){
   const t=tau*j/12
   B(a,[x,65*sin(t),65*cos(t)],[11,5,62],satin,[-t,0,0])
  }
  bolts(a,x*1.042,84,12)
 }
 const crank=E('crank','曲轴','Crankshaft',28,'沿着曲轴找一排同心的主轴颈。旁边六段错开的曲柄销各接一根连杆，偏心距 38.2 毫米对应 76.4 毫米行程。',O,[870,272,0],'engine')
 spin(crank)
 const arm=38.2,len=139,step=59
 const angle=(j,d)=>[0,4*PI/3,8*PI/3][j]+(d===-1?tau:0)
 for(let i=0;i<7;i++){
  const x=(i-3)*step
  C(crank,[x,0,0],31.5,23,silver)
  const br=E('mainBearing','曲轴主轴瓦','Main bearing shells',29,'在曲轴箱里抱住主轴颈。机油挤进狭小间隙形成油膜，让高速转动的曲轴不用直接磨着壳体。',[ex+x,ey,0],[870+x*.5,165,0],'crank','支点 '+(i+1))
  R(br,Z,31.55,35,16,gold)
  R(br,[-6,0,0],34.7,35.4,1,copper)
  R(br,[6,0,0],34.7,35.4,1,copper)
 }
 C(crank,[-201,0,0],24,48,steel)
 C(crank,[183,0,0],23,18,steel)
 C(crank,[217,0,0],11.9,53,steel)
 for(const d of [-1,1]){
  const k=E('shaftSeal','曲轴油封','Crankshaft seal',21,'曲轴旋转，壳体静止。油封唇口沿轴端轻贴一圈，拦住想从缝隙流出的机油。',[ex+190*d,ey,0],[870+d*301,269,0],'engine',d>0?'皮带轮端':'飞轮端')
  R(k,Z,24,35,8,rubber);tor(k,[3*d,0,0],28,1.5,gold)
 }


 // Pair mates have separate pins 180° apart. Valve timing is idealized into quarters.
 for(let j=0;j<3;j++)for(let d of [1,-1]){
  const index=j*2+(d<0?1:0),x=(index-2.5)*step,X=ex+x,A0=angle(j,d),phase=A0+(d<0?PI:0)
  const place=left(d)+' · '+['靠飞轮','中间','靠皮带轮'][j]
  const off=(h,z,dx=0)=>[870+x*.56+dx,h,z*d]
  const pinZ=t=>arm*cos(t)+sqrt(len*len-(arm*sin(t))**2)
  const throwWeb=G(crank,[x,0,0]);throwWeb.rotation.x=phase
  C(throwWeb,[0,0,arm],26.5,25,silver)
  C(throwWeb,[0,26.35,arm],2.5,1,iron,'y',10)
  // asymmetric webs, counterweights and machined cheeks
  for(let i of [-1,1]){
   const web=G(throwWeb,[i*16.9,0,0]);web.rotation.y=-PI/2
   const pp=[[-56,-33],[-26,-36],[0,-28],[41,-29],[57,-23],[66,-8],[66,9],[57,23],[44,29],[1,27],[-25,36],[-56,33],[-65,15],[-67,-13]]
   prof(web,Z,pp,10,steel,'z',1.8)
   C(web,[38,0,i*5],26,1,alloy,'z')
   C(web,[-40,0,i*5],9,1,iron,'z',16)
  }
  const pos=[X,ey,pinZ(A0)*d]
  const piston=E('piston','活塞','Piston',31,'把活塞顶当成被燃气往里推的手掌。两侧活塞同时远离各自的缸盖，一边可能正在做功，另一边正在吸气。',pos,off(264,239),'engine',place)
  const pg=G(piston);pg.rotation.x=d>0?0:PI
  // crown recess, ring lands and relieved skirt casting
  lathe(pg,Z,[[39,5],[44.8,5],[44.8,6.4],[43.8,6.4],[43.8,9.6],[44.8,9.6],[44.8,12],[43.8,12],[43.8,14],[44.8,14],[44.8,17],[43.8,17],[43.8,19],[44.8,19],[44.8,21],[43,24],[35,24],[29,20],[0,19],[0,12],[37,12],[39,5]],satin,'z',46)
  for(let i of [-1,1]){
   R(pg,[i*25,0,0],11.2,19,19,cast);R(pg,[i*36,0,0],11.1,14,3.8,steel)
   for(const d0 of [-1,1])bar(pg,[i*29,d0*13,-6],[i*24,d0*33,-19],3,cast)
   // The skirt has two coated thrust faces. Leave the pin bosses open.
   const p=[]
   for(const r of [44,38])for(let j=0;j<=14;j++){
    const t=(j/14-.5)*1.65*(r===44?1:-1)
    p.push([r*sin(t),i*r*cos(t)])
   }
   prof(pg,[0,0,-9.7],p,30,cast,'z',.7)
   const surface=M(pg,[0,0,-10.5],new T.CylinderGeometry(.04489,.04489,.021,seg(18),1,true,-.68,1.36),graphite,'z')
   if(i===1)surface.rotateY(PI)
  }
  for(let i of [-1,1])for(let v of [-1,1])C(pg,[i*13,v*13,19.45],9,1,alloy,'z',18)
  const rings=E('rings','压缩环与油环','Piston rings',29,'活塞外缘的两道压缩环帮助密封，下面的油环负责刮走过量机油。它们随活塞来回滑动，缸壁上仍要留着薄油膜。',pos,off(267,350),'piston',place)
  for(let h of [8,13,18]){
   if(high&&h===8){
    for(let k of [-1,1])R(rings,[0,0,d*h+k*1.2],44,45.48,.56,steel,'z',50)
    const wire=Array.from({length:128},(_,i)=>{
     const t=i*tau/128
     return [44.85*cos(t),44.85*sin(t),d*h+.68*sin(t*32)]
    })
    pipe(rings,wire,.42,gold,192,4,true)
   }else R(rings,[0,0,d*h],44,45.48,h===8?3:1.6,h===8?gold:iron,'z',42)
  }
  const pin=E('pin','活塞销','Wrist pin',29,'银色空心销横穿活塞与连杆小头。连杆角度一直变化，活塞仍能沿一条直线移动。',pos,off(350,218,52),'piston',place)
  R(pin,Z,6.6,10.9,82,silver)
  const clips=E('pinClip','活塞销卡簧','Wrist pin retainers',29,'活塞销两端各有一道挡圈。沿销孔看，卡簧把销留在活塞内部，避免它窜出来划伤缸壁。',pos,off(400,214,52),'pin',place)
  for(let i of [-1,1])M(clips,[41.5*i,0,0],new T.TorusGeometry(.0107,.00085,5,21,5.55),iron).rotation.y=PI/2
  const center=[X,ey-d*arm*sin(A0),d*arm*cos(A0)]
  const rod=E('rod','连杆','Connecting rod',22,'小头围着活塞销摆动，大头跟着曲柄销绕圈。连杆把燃气对活塞的推力送到曲轴，偏心的曲柄把它变成扭矩。',center,off(264,93),'engine',place)
  R(rod,[0,0,len],11,16,18,gold)
  function bigEnd(root,side){
   const pts=[]
   for(let j=0;j<=22;j++){
    const t=PI*j/22-PI/2
    pts.push([side*34.5*cos(t),34.5*sin(t)])
   }
   for(let j=22;j>=0;j--){
    const t=PI*j/22-PI/2
    pts.push([side*29.55*cos(t),29.55*sin(t)])
   }
   prof(root,[0,0,-side*.51],pts,19,steel,'x',.48)
  }
  bigEnd(rod,-1)
  prof(rod,Z,[[-28,-14],[-38,-11],[-113,-7],[-126,-8],[-126,8],[-113,7],[-38,11],[-28,14]],7,alloy,'x',1.2)
  // Beam points to +Z. Add flanges to make the I-section visible.
  for(let t of [-1,1])bar(rod,[0,t*13,29],[0,t*8,129],3.5,silver,8,4.2)
  const cap=E('rodCap','连杆大头盖','Connecting rod cap',21,'大头盖扣住曲柄销另一侧，两颗螺栓夹紧接合面。留意它随大头转动，不能从销上甩脱。',center,off(182,67),'rod',place)
  for(let i of [-1,1]){
   B(cap,[0,i*33,-5],[18,10,20],steel)
   C(cap,[0,i*33,-3],3,33,silver,'z',10);bolt(cap,[0,i*33,-21],5,'z',gold)
  }
  bigEnd(cap,1)
  const br=E('rodBearing','连杆瓦','Connecting rod bearing',29,'两片薄瓦合成一圈，隔在连杆大头与曲柄销之间。里面的机油膜承受反复变化的压力。',center,off(351,74),'rod',place)
  R(br,Z,26.55,29,20,copper)
  function pose(t){
   const sn=sin(t),c=cos(t),Y=-d*arm*sn,q=d*arm*c
   for(const g of [rod,br,cap]){
    g.rotation.x=atan2(Y,d*sqrt(len*len-Y*Y))
    g.position.y+=(Y+ey-center[1])/1000;g.position.z+=(q-center[2])/1000
   }
   for(const g of [piston,rings,pin,clips])g.position.z+=(d*pinZ(t)-pos[2])*.001
  }
  // Base coordinates must match rest state for picking, size measurements and disassembly.
  for(const g of [rod,br,cap]){
   const t=A0,Y=-d*arm*sin(t)
   g.rotation.x=atan2(Y,d*sqrt(len*len-Y*Y))
  }
  tick(s=>pose(s.crank+A0))
  const sleeve=E('bore','气缸工作面','Cylinder bore',28,'内径 91 毫米的缸孔为活塞导向。深色内壁把热量传给周围的铝合金和冷却液，拆出的薄筒仅表示工作表面。',[X,ey,147*d],off(93,337),'engine',place,true)
  R(sleeve,Z,45.5,48.5,117,steel,'z',36)
  const block=E('barrel','气缸与水套','Cylinder water jacket',109,'缸孔外围留有冷却液通道。缸壁先从燃烧室吸热，水泵再把这部分热送往车头的散热器。',[X,ey,146*d],off(71,209),'engine',place,true)
  R(block,Z,48.55,55,117,alloy,'z',38)
  for(let k of [-1,1])for(let f of [-1,1]){
   C(block,[k*45,f*43,0],8,118,alloy,'z',12)
   C(block,[k*45,f*43,d*60],4.9,1.5,iron,'z',12)
  }
  for(const k of [-1,1])R(block,[0,0,k*54],54,57,6,cast,'z',36)
  for(const i of [-1,1]){
   B(block,[0,54*i,0],[91,8,114],cast)
   for(const t of [-1,1])bar(block,[t*41,i*50,-56],[t*7,i*58,52],3,cast)
   if(high)for(let n=-1;n<=1;n++)B(block,[n*31,i*58,0],[4,7,111],cast)
  }
  const gasket=E('headGasket','气缸垫','Cylinder head gasket',32,'薄垫片压在缸体与缸盖之间。最大的孔围住燃烧室，小孔为油、水和螺栓让路。',[X,ey,206*d],off(83,419),'head',place,true)
  R(gasket,Z,45.5,54.5,1.7,iron,'z',34)
  for(let k of [-1,1])for(let f of [-1,1])R(gasket,[k*40,f*35,0],4,8,1.5,iron,'z',12)
  for(let side of [1,-1]){
   const intake=side>0,vid=intake?'intakeValve':'exhaustValve',clr=intake?blue:copper
   for(let v of [-1,1]){
    const n=place+' · '+(intake?'进气':'排气')+(v>0?' B':' A'),g0=[X+18*v,ey+side*18,212*d],tilt=-side*d*.315
    const valve=E(vid,intake?'进气门':'排气门',intake?'Intake valve':'Exhaust valve',33,intake?'进气冲程时蓝色的气门向缸内推开，让空气进入。压缩时它重新压住阀座，防止充量倒流。':'做功冲程结束后，排气门打开。活塞向缸盖移动，烧过的气体经排气道冲向涡轮。',g0,off(272+side*103,381+(v+1)*11),'head',n)
    valve.rotation.x=tilt
    C(valve,Z,intake?15.2:13,3.2,clr,'z',18)
    C(valve,[0,0,d*4],d>0?5:13,6,silver,'z',18,d>0?13:5)
    C(valve,[0,0,d*41],3,77,silver,'z',12)
    C(valve,[0,0,d*76],12,4,clr,'z',18)
    C(valve,[0,0,d*81],13.4,6,steel,'z',16)
    const seat=E('valveGuide','阀座与气门导管','Valve seat and guide',32,'外侧细管限定阀杆移动方向，靠近燃烧室的一圈阀座负责与阀头密合。阀门关闭时，阀座也把热传给缸盖。',g0,off(279+side*102,470+(v+1)*11),'head',n,true)
    seat.rotation.x=tilt
    R(seat,[0,0,22*d],3.1,6.4,29,gold,'z',12)
    R(seat,[0,0,2*d],intake?13:11,intake?16.5:14,4,satin,'z',16)
    tor(seat,[0,0,36*d],5,1.7,rubber,'z',12)
    const sp=E('valveSpring','气门弹簧','Valve spring',35,'凸轮压开气门时，螺旋弹簧随之缩短。凸轮凸起转过去，弹簧回弹把气门推回阀座。',g0,off(286+side*106,527+(v+1)*11),'head',n)
    sp.rotation.x=tilt
    const spring=G(sp,[0,0,d*38])
    const path=[]
    for(let i=0;i<=45;i++){let u=i/45;path.push([10*sin(u*5*tau),10*cos(u*5*tau),u*36*d])}
    pipe(spring,path,1.65,iron,51,5)
    tick(s=>{
     const u=norm(s.crank+A0-(intake?0:3*PI))
     const lift=(u<PI?sin(u)**2:0)*(intake&&s.throttle<.35?(v<0?2:4.5):9)
     valve.position.y+=d*sin(tilt)*lift*.001
     valve.position.z-=d*cos(tilt)*lift*.001
     spring.scale.z=(36-lift)/36
    })
   }
  }
  const plug=A('plug','火花塞','Spark plug',95,'看陶瓷绝缘体末端的一小段间隙。线圈送来高压，火花在压缩末段点燃气缸里的混合气。',[X-6,ey,211*d],off(415,422,-32),'coil',place)
  C(plug,[0,0,d*11],6.5,22,silver,'z',12)
  for(let h=3;h<=18;h+=3)tor(plug,[0,0,d*h],6.5,.57,steel,'z',12,4)
  bolt(plug,[0,0,d*24],9,'z',silver)
  C(plug,[0,0,d*40],6,29,ivory,'z',14);C(plug,[0,0,d*54],3.5,16,steel,'z',12)
  for(let n=0;n<5;n++)tor(plug,[0,0,d*(38+n*3)],5.9,1,ivory,'z',12)
  C(plug,[0,0,-d*1],1.8,4,steel,'z',10)
  B(plug,[3,0,-d*3.7],[6,2,1.5],gold)
  B(plug,[5,0,-d*1.5],[1.8,2,6],gold)
  // The demonstration chamber follows the actual piston crown. This is an overlay,
  // not a seventh cylinder. Use tiny initial bounds so isolated plug views are unaffected.
  if(index===0){
   const gas=G(plug,[6,0,-2]),flash=G(plug,[0,0,-4])
   const tint=new T.MeshBasicMaterial({color:0x3dbbe8,transparent:true,opacity:.32,depthWrite:false})
   const coreMat=new T.MeshBasicMaterial({color:0xffef98,transparent:true,opacity:.85,depthWrite:false})
   const arcMat=new T.MeshBasicMaterial({color:0xff9b30,transparent:true,opacity:.68,depthWrite:false})
   C(gas,Z,44.9,1,tint,'z',44)
   M(flash,Z,new T.SphereGeometry(.006,16,10),coreMat)
   M(flash,Z,new T.SphereGeometry(.012,16,10),arcMat)
   for(let j=0;j<9;j++){
    const p=j*tau/9
    bar(flash,Z,[20*sin(p),20*cos(p),-.9],.27,coreMat,5,2.2)
   }
   gas.scale.setScalar(.00001);flash.scale.setScalar(.00001)
   gas.visible=flash.visible=false
   tick(s=>{
    const a=norm(s.crank+A0),gap=209-(pinZ(a)+24)
    gas.visible=s.scene==='boxer'&&s.spread<.001
    if(gas.visible){
     gas.position.z=-(2+gap/2)*.001
     gas.scale.set(1,1,gap)
     tint.color.setHex(a<PI?0x3bbcea:a<tau?0x207fc2:a<3*PI?0xff7a16:0xeb653a)
     tint.opacity=a<PI?.29:a<tau?.30+.23*(a-PI)/PI:a<3*PI?.62-.32*(a-tau)/PI:.23
    }else{gas.position.z=-.002;gas.scale.setScalar(.00001)}
    const u=(a-tau+.23)/.61
    flash.visible=gas.visible&&u>0&&u<1
    flash.scale.setScalar(flash.visible?sin(PI*u)*1.4:.00001)
   })
  }
  const coil=A('coil','点火线圈','Ignition coil',95,'初级绕组通电后储存磁场能量，断电时磁场迅速变化，在次级感应出高压。沿长绝缘套向里找到火花塞。',[X-6,ey,311*d],off(363,622),'',''+place)
  C(coil,[0,0,-d*20],10,67,rubber,'z')
  C(coil,[0,0,d*18],15,31,carbon,'z')
  B(coil,[0,0,d*43],[43,32,27],carbon)
  B(coil,[22,6,d*44],[13,12,14],steel)
  for(let i of [-1,1])bolt(coil,[16*i,0,d*58],3.1,'z',silver)
  const inj=A('injector','压电直喷喷油器','Piezo injector',95,'高压油轨把汽油送到喷油器。喷嘴按控制器给出的时刻快速开合，直接把油雾喷入燃烧室。',[X+5,ey,209*d],off(424,318,27),'fuelRail',place)
  inj.rotation.y=.26*d
  C(inj,[0,0,d*14],4,28,silver,'z')
  C(inj,[0,0,d*46],8,41,satin,'z')
  C(inj,[0,0,d*76],8.8,28,iron,'z')
  tor(inj,[0,0,d*91],7,2.1,red,'z')
  bar(inj,[0,0,d*89],[0,43,d*89],5.5,silver)
  B(inj,[0,-7,d*74],[13,22,11],carbon)
 }


 // Convex belt run in the YZ plane. Offset the common external tangents for each wheel.
 function beltTrack(a,path,w,t,m){
  const pairs=path.map(([y,z,r],i)=>{
   const [y1,z1,r1]=path[(i+1)%path.length]
   const yaw=atan2(z1-z,y1-y),ang=yaw-Math.acos((r-r1)/Math.hypot(y1-y,z1-z))
   return ang
  })
  let points=[]
  path.forEach(([y,z,r],i)=>{
   const from=pairs[(i+pairs.length-1)%pairs.length],to=pairs[i],span=(to-from+tau)%tau
   for(let j=0;j<=18;j++){
    const th=from+j*span/18
    points.push([y+r*cos(th),z+r*sin(th)])
   }
  })
  const v=[],ix=[]
  points.forEach(([y,z],i)=>{
   const last=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length]
   const th=atan2(next[1]-last[1],next[0]-last[0])-PI/2
   for(let [x,h] of [[-w/2,0],[w/2,0],[w/2,t],[-w/2,t]])v.push(.001*x,(y+h*cos(th))*.001,(z+h*sin(th))*.001)
   let j0=i*4,j1=(i+1)%points.length*4
   for(let j=0;j<4;j++){let k=(j+1)%4;ix.push(j0+j,j1+j,j1+k,j0+j,j1+k,j0+k)}
  })
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(ix);geo.computeVertexNormals()
  const mat=m.clone();mat.side=T.DoubleSide;M(a,Z,geo,mat)
  return points
 }
 for(let d of [1,-1]){
  const x=ex-29.5*d,side=left(d),p=[x,ey,244*d],of=(a,b,c)=>[870+a,b,d*c]
  const head=E('head','气缸盖','Cylinder head',35,'每侧缸盖封住三个气缸。上排进气，下排排气，中间的孔留给喷油和点火部件，内部还有油道和水道。',p,of(0,105,539),'engine',side,true)
  const outline=[[-172,-62],[-155,-75],[156,-75],[172,-58],[172,54],[158,72],[-149,72],[-172,51]]
  const openings=[]
  for(let j=-1;j<=1;j++){
   openings.push([j*118,0,10])
   for(const t of [-1,1])for(const s of [-1,1]){
    openings.push([j*118+18*t,18*s,13.8])
    if(high)openings.push([j*118+43*t,42*s,4.9])
   }
  }
  prof(head,Z,outline,71,cast,'z',1.45,openings)
  for(let h of [-1,1]){
   for(let j=0;j<3;j++){
    const k=(j-1)*118
    R(head,[k,h*69,0],20,26,23,cast,'y',22)
    R(head,[k,h*81,0],20,27,4,satin,'y',22)
    C(head,[k,h*74,0],20,1,graphite,'y',22)
    for(const s of [-1,1]){
     C(head,[k+s*35,h*56,8*d],8,62,cast,'z',12)
     bolt(head,[k+s*35,h*56,40*d],5,'z',iron)
    }
   }
   for(let j=0;j<=6;j++){
    B(head,[(j-3)*54,h*63,0],[8,39,70],alloy)
    bolt(head,[(j-3)*54,h*66,37*d],5,'z',iron)
   }
  }
  const lid=E('camCover','凸轮室盖','Cam cover',35,'缸盖最外侧的长盖板把飞溅的机油留在内部。移开它，就能找分管进气和排气的两根凸轮轴。',[x,ey,321*d],of(0,210,776),'head',side,true)
  for(let h of [-1,1]){
   const k=G(lid,[0,56*h,-9*d])
   C(k,Z,34,335,iron)
   B(k,[0,-h*11,6*d],[342,44,53],iron)
   for(let i=-3;i<=3;i++){
    C(k,[i*51,0,0],35.5,5.5,steel)
    B(k,[i*51,h*25,d*8],[12,20,23],steel)
    bolt(k,[i*51,h*26,d*23],5,'z',silver)
   }
  }
  B(lid,Z,[342,68,15],iron)
  const loom=Q('ignitionLoom','点火线束与插头','Coil wiring loom',95,'沿着缸盖外缘这束黑线能找到三只低压插头。它们把供电和控制信号送到独立点火线圈，高压由线圈在火花塞附近产生。',[x,ey,366*d],of(0,551,813),'coil',side)
  pipe(loom,[[-192,63,-118*d],[-183,46,-34*d],[-169,41,1*d],[-71,40,5*d],[95,41,1*d],[150,34,-2*d]],6.5,braid,22)
  for(const n of [-1,0,1]){
   const q=n*118
   pipe(loom,[[q+28,40,0],[q+42,36,0],[q+44,13,0],[q+32,4,0]],4,carbon,12)
   B(loom,[q+29,4,0],[21,17,18],carbon)
   B(loom,[q+27,13,0],[11,3,12],red)
   C(loom,[q,40,(1-n*n)*5*d],8,7,iron)
   if(high)for(let k=-5;k<=4;k++)C(loom,[q-10+4*k,40,(1-n*n)*5*d],7,1.5,rubber)
  }
  for(let j of [-1,0,1]){
   R(lid,[j*118-6,0,12*d],16,20,26,rubber,'z')
   for(let k of [-1,1])bolt(lid,[j*118+k*43,0,d*11],5,'z',silver)
  }
  const cx=ex+(d>0?196:214)
  for(let v of [1,-1]){
   const nm=v>0?'进气':'排气'
   const cam=E('cam','凸轮轴','Camshaft',34,'轴上的凸起会依次压下各个气门。曲轴转两圈它转一圈，所以同一气门每个四冲程循环只打开一次。',[x,ey+v*48,d*307],of(0,308+v*108,677),'head',side+' · '+nm)
   C(cam,[(cx-x-175)/2,0,0],9,cx-x+175,silver)
   for(let k=0;k<3;k++){
    const th=angle(k,d),a0=v===1?PI/2:7*PI/2
    for(let i of [-1,1]){
     const lobe=G(cam,[(k-1)*118+i*18,0,0])
     lobe.rotation.x=(d>0?PI:0)+(th-a0)/2-v*d*.315
     const oval=Array.from({length:30},(_,i)=>{
      const a=i*tau/30,r=12.6+9*Math.max(0,cos(a))**4
      return [-r*cos(a),r*sin(a)]
     })
     prof(lobe,Z,oval,15,steel,'x',.45)
    }
   }
   for(let i=0;i<4;i++)R(cam,[(i-1.5)*113,0,0],9,12,16,silver)
   spin(cam,.5)
   const phase=E('camPhaser','凸轮相位调节器','Camshaft adjuster',34,'相位调节器能让凸轮相对链轮提前或滞后。它改变气门开启的时刻，和改变开度的升程控制分工。',[cx,ey+v*48,d*307],of(278,311+v*98,677),'cam',side+' · '+nm)
   C(phase,[-17,0,0],35,25,steel)
   gear(phase,Z,32,39,11,33,iron,0,'x',1,0)
   C(phase,Z,33,13,alloy);R(phase,[8,0,0],13,29,5,silver)
   bolts(phase,12,21,5,3.5,iron)
   bolt(phase,[10,0,0],11,'x',gold)
   spin(phase,.5)
  }
  const t=E('timingChain','正时链条','Timing chain',36,'在发动机端面找链条绕过的两个大轮和一个小轮。曲轴小轮转两圈，大轮转一圈，气门才能跟上四个冲程。',[cx,ey,0],of(427,228,501),'engine',side)
  const chainPath=[[0,0,20],[48,307*d,40],[-48,307*d,40]]
  if(d<0)chainPath.reverse()
  const pts=beltTrack(t,chainPath,12,3,steel)
  const loop=new T.CurvePath()
  for(let j=0;j<pts.length;j++)loop.add(new T.LineCurve3(V([0,...pts[j]]),V([0,...pts[(j+1)%pts.length]])))
  const len=loop.getLength(),count=high?84:42
  // Pack the moving rollers into one dynamic buffer instead of a mesh per link.
  const roller=new T.CylinderGeometry(.00295,.00295,.015,high?9:6).rotateZ(-PI/2)
  const src=roller.attributes.position.array,geo=new T.BufferGeometry(),ix=[]
  const xyz=new Float32Array(src.length*count),nm=new Float32Array(src.length*count)
  for(let i=0;i<count;i++){
   nm.set(roller.attributes.normal.array,i*src.length)
   for(const k of roller.index.array)ix.push(k+i*src.length/3)
  }
  const attr=new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',attr);geo.setAttribute('normal',new T.BufferAttribute(nm,3));geo.setIndex(ix)
  M(G(t),Z,geo,nickel)
  function crawl(theta){
   for(let i=0;i<count;i++){
    const v=loop.getPoint((1+i/count+theta*.0195/len%1)%1)
    for(let j=0,b=i*src.length;j<src.length;j+=3){
     xyz[b+j]=src[j];xyz[b+j+1]=src[j+1]+v.y;xyz[b+j+2]=src[j+2]+v.z
    }
   }
   attr.needsUpdate=true
  }
  crawl(0);tick(s=>crawl(s.crank))
  const crankGear=E('timingSprocket','曲轴正时链轮','Crankshaft sprocket',32,'小链轮固定在曲轴端。齿顶拉动链条，把曲轴位置同步给两侧凸轮轴。',[cx,ey,0],of(438,262,133),'crank',side)
  gear(crankGear,Z,16,19.5,11,12,steel,0,'x',1,0);spin(crankGear)
  const guide=E('chainGuide','正时链导轨与张紧器','Timing chain guides',36,'长导轨控制链条行进的路线。张紧器压住松边，减小转速变化时的拍打和跳齿风险。',[cx,ey,0],of(514,213,421),'timingChain',side)
  for(let v of [-1,1]){
   B(guide,[0,v*64,d*155],[17,10,197],iron,[v*d*-.21,0,0])
   for(let k of [-1,1])bolt(guide,[11,v*(64+18*k),d*(155+84*k)],6,'x',silver)
  }
  C(guide,[0,-78,d*128],11,43,alloy,'y');C(guide,[0,-95,d*128],15,23,steel,'y')
  const rail=A('fuelRail','高压油轨','High-pressure fuel rail',94,'顺着缸盖找一条金属油管和三个接头。油轨向三个喷油器分配高压燃油，也帮助缓和供油脉动。',[x,ey+43,d*295],of(0,527,466),'fuelPumpHigh',side)
  C(rail,Z,11,345,satin);for(let i=-1;i<=1;i++){bolt(rail,[i*118+28,0,0],14,'x',gold);R(rail,[i*118+39,0,0],10,13,5,iron)}
  C(rail,[-178,0,0],12,22,iron);B(rail,[-196,0,0],[19,15,16],carbon)
  const hp=A('fuelPumpHigh','高压燃油泵','High-pressure fuel pump',94,'油箱里的泵先把汽油送到车尾。这里的高压泵再升压，给直接向气缸内喷射的喷油器供油。',[x-145,519,d*272],of(-160,620,448),'',side)
  C(hp,Z,24,60,alloy,'y');C(hp,[0,24,0],26,12,steel,'y')
  C(hp,[0,43,0],14,26,carbon,'y');bolt(hp,[-24,0,0],10,'x',gold)
  pipe(hp,[[0,0,d*21],[0,-15,d*43],[0,-91,d*43],[0,-103,d*23]],5,silver,16)
  const mount=E('mount','发动机支承','Engine mount',37,'银色托架承担重量，中间的弹性层吸收部分振动。留意两侧支点怎样把动力总成固定到车身。',[1741,501,419*d],of(114,517,917),'engine',side)
  C(mount,Z,44,67,iron,'y');C(mount,[0,0,0],46,32,rubber,'y')
  for(let v of [-1,1]){
   C(mount,[0,35*v,0],45,7,satin,'y')
   B(mount,[v*44,-34,0],[34,11,34],alloy);bolt(mount,[v*50,-24,0],8,'y')
  }
  C(mount,[0,51,0],9,35,silver,'y');bolt(mount,[0,60,0],14,'y')
  bar(mount,[0,-31,0],[34,-112,-d*78],20,alloy)
 }
 a=A('fuelBridge','高压泵供油支管','Feed manifold',92,'来自车头油箱的低压供油管在车尾分支。沿管子找到高压泵入口，注意这里的压力还没有升到直喷所需的水平。',[1450,532,-272],[510,714,0],'fuelPumpHigh')
 pipe(a,[[21,-13,0],[0,0,0],[-12,7,84],[-12,7,512],[23,2,544],[65,-13,544]],5.5,rubber,25)
 C(a,[0,0,0],10,19,steel)
 // rear flywheel / starter, belt drive and lubrication
 const fly=E('flywheel','双质量飞轮','Dual-mass flywheel',29,'沿曲轴向车头一侧找这块大圆盘。它吸收各缸间歇做功引起的扭振，再把转动交给 PDK 的双离合器。',[1433,ey,0],[532,269,0],'engine')
 spin(fly)
 C(fly,Z,129,21,iron,'x',58);R(fly,[-13,0,0],69,128,13,satin,'x',54)
 R(fly,[-10,0,0],20,42,18,steel);R(fly,[10,0,0],36,105,7,alloy)
 bolts(fly,-18,34,8,5,silver);bolts(fly,16,94,12,4.5,iron)
 const ring=E('ringGear','飞轮起动齿圈','Flywheel ring gear',23,'起动机的小齿轮只在发动机起动时伸出，啮合这个大齿圈。发动机自行运转后，齿圈继续随飞轮一起转。',[1437,ey,0],[619,265,0],'flywheel')
 gear(ring,Z,128,132,13,126,steel,0,'x',1,0);spin(ring)
 const starter=Q('starter','起动机','Starter motor',77,'发动机还没有自行做功时，蓄电池向这里供电。小齿轮伸出带动飞轮，发动机转起来后再退回。',[1363,500,-83],[330,611,-363])
 C(starter,Z,37,105,iron);for(let i of [-1,1]){C(starter,[i*47,0,0],39,16,satin);R(starter,[i*35,0,0],36,39,5,steel)}
 C(starter,[0,31,-35],18,77,steel)
 C(starter,[57,0,0],8,51,silver)
 const sp=G(starter,[56,0,0])
 gear(sp,Z,19,19.6,15,7,steel,0,'x',1,0)
 tick(s=>{const t=s.scene==='start'&&s.time>2.64&&s.time<5.56;sp.position.x=t ? .074 : .055;sp.rotation.x=t?-s.crank*128/19:0})
 const pulley=(a,x,r)=>{
  const b=G(a,[x,0,0]);C(b,Z,r-2,25,iron)
  R(b,[-13,0,0],r-11,r+1,3,steel);R(b,[13,0,0],r-11,r+1,3,steel)
  for(let i=-2;i<=2;i++)tor(b,[i*4,0,0],r-2,1.7,steel,'x',28,5)
  R(b,[13,0,0],4,r*.49,6,satin);bolt(b,[17,0,0],6,'x',steel);spin(b,65/r);return b
 }
 a=E('crankPulley','曲轴皮带轮','Crank pulley',37,'这是附件皮带的动力入口。主动轮随曲轴转，把转动分给不同大小的从动轮。',[1897,ey,0],[1413,323,0],'engine')
 bolts(pulley(a,0,65),14,40,6,4,silver)
 a=E('belt','多楔带','Accessory belt',37,'观察曲轴另一端这圈黑色皮带。它靠摩擦力带动发电机和空调压缩机等附件，带轮越小，同一带速下转得越快。',[1897,ey,0],[1576,308,0],'engine')
 const btrack=[[115,-230,33],[141,-35,32],[102,225,51],[0,0,65],[17,-150,34]]
 beltTrack(a,btrack,22,4,rubber)
 a=E('idler','附件带张紧轮','Belt tensioner',39,'弹簧推动小轮压住皮带，补偿松弛。张得不够容易打滑，皮带和带轮要一同观察。',[1897,514,-35],[1492,520,-105],'belt')
 bar(a,[-23,0,0],[-23,-72,15],10,steel);C(a,[-29,-72,15],27,23,iron)
 pulley(a,0,32)
 a=Q('alternator','发电机','Alternator',78,'发动机运转后，皮带拖动这里的转子。内部产生的电经过整流和调压，供给用电器并为蓄电池补电。',[1825,488,-230],[1446,607,-449])
 pulley(a,72,33);C(a,Z,48,100,iron)
 R(a,Z,43,49,58,copper)
 for(let j=0;j<14;j++){
  let t=j*tau/14
  B(a,[0,49*sin(t),49*cos(t)],[87,7,10],alloy,[-t,0,0])
 }
 for(let i of [-1,1]){C(a,[41*i,0,0],54,17,alloy);bolts(a,52*i,42,6)}
 B(a,[-50,24,0],[24,30,47],carbon);bolt(a,[-62,28,0],7,'x',gold)
 a=A('compressor','空调压缩机','Air conditioning compressor',113,'在发动机附件一侧找到带轮和两条制冷剂管。压缩机提高制冷剂蒸气的压力与温度，让它能在车头把热量传给空气。',[1815,475,225],[1455,690,477])
 pulley(a,82,51);C(a,Z,52,126,alloy)
 for(let t=0;t<6;t++)bar(a,[-60,51*cos(t*PI/3),51*sin(t*PI/3)],[66,51*cos(t*PI/3),51*sin(t*PI/3)],5,steel)
 for(let i of [-1,1]){C(a,[i*53,0,0],55,12,steel);C(a,[i*19,49,0],11,24,iron,'y')}
 a=A('waterPump','冷却液泵','Coolant pump',109,'旋转的叶轮让冷却液在发动机与散热器间流动。水泵负责让液体循环，散热器负责把热传给周围空气。',[1860,390,-150],[1389,35,-302])
 pulley(a,37,34);C(a,Z,42,44,alloy);bolts(a,23,35,7)
 C(a,[-13,0,-37],13,41,steel,'z')
 const sump=A('oilSump','集成干式油底壳储油区','Integrated dry sump',106,'机油由抽吸级收集，再供给发动机润滑。它要在加速、制动和转弯时尽量保持稳定供油。',[1650,220,0],[819,-590,0])
 prof(sump,Z,[[-160,-70],[-130,-102],[146,-102],[172,-66],[172,74],[154,99],[-140,99],[-160,79]],73,alloy,'y',5)
 for(let i=-7;i<=7;i++)B(sump,[i*19,-35,0],[6,13,171],steel)
 for(let d of [-1,1])for(let i=-3;i<=3;i++)bolt(sump,[i*47,-39,d*88],5,'y')
 a=A('oilPump','机油泵','Oil pump',106,'机油泵提供流量，让润滑油经过滤芯和油道送到轴瓦。油膜把旋转的轴与静止的支承面隔开。',[1701,262,0],[991,-385,14],'oilSump')
 C(a,Z,29,72,steel)
 for(const d of [-1,1]){const b=G(a,[41,0,d*13]);gear(b,Z,12,13,15,4,gold,0,'x',1,0);spin(b,.5*d)}
 a=A('oilFilter','机油滤清器','Engine oil filter',107,'折叠的滤材增大过滤面积，把颗粒拦在油道外面。干净机油有助于保护涡轮轴承和曲轴轴瓦。',[1480,264,112],[623,-318,256],'oilSump')
 C(a,Z,34,92,ivory,'y');for(let j=0;j<29;j++){const t=tau*j/29;B(a,[34*sin(t),0,34*cos(t)],[3,87,4],gold,[0,t,0])}
 for(const d of [-1,1])C(a,[0,d*46,0],36,6,steel,'y')
 a=A('oilGallery','主油道与支路','Main oil gallery',107,'沿曲轴下方的主油道看，每个支路把油送到一个主轴承位置。钻孔还会把油引向连杆轴瓦。',[1650,296,0],[852,-213,0],'oilPump')
 C(a,Z,6,360,gold)
 for(let i=-3;i<=3;i++)C(a,[59*i,25,0],3,50,gold,'y',8)
 for(let j=0;j<3;j++)for(let d of [1,-1]){
  const x=ex+(j-1)*118-29.5*d,place=left(d)+' · '+['靠飞轮','中间','靠皮带轮'][j]
  const jet=A('oilJet','活塞冷却喷嘴','Piston cooling jet',107,'从主油道伸出来的小弯管瞄准活塞底部。机油在这里吸收一部分热量，随后落回下方的集油区。',[x,296,0],[785+(x-ex)*.55,-233,194*d],'oilGallery',place)
  pipe(jet,[[0,0,0],[0,0,54*d],[0,8,67*d],[0,32,73*d],[0,44,82*d]],3.3,gold,14,8)
  bar(jet,[0,40,79*d],[0,48,85*d],4,silver)
  bar(jet,[0,48,85*d],[0,48.5,85.4*d],1.8,iron)
  bolt(jet,[0,0,27*d],6,'z',steel)
 }
 const pcv=A('pcv','曲轴箱通风与油气分离器','Crankcase breather and oil separator',106,'少量燃气会绕过活塞环进入曲轴箱。分离器拦下随气流带出的油滴，把油送回发动机，让剩余气体回到进气管。',[1630,523,0],[678,858,36],'oilSump')
 for(let d of [-1,1]){
  C(pcv,[0,0,d*34],29,72,carbon,'y')
  C(pcv,[0,-44,d*34],26,20,iron,'y',24,15)
  C(pcv,[0,36,d*34],33,9,iron,'y')
  R(pcv,[0,41,d*34],24,30,4,steel,'y')
  pipe(pcv,[[0,-54,d*34],[-14,-65,d*36],[-37,-66,d*58]],8,rubber,12)
  pipe(pcv,[[0,36,d*34],[0,58,d*34],[-41,71,d*45],[-69,76,d*124],[-90,76,d*348],[-82,31,d*461],[-75,-43,d*532]],9,carbon,30)
 }
 B(pcv,Z,[40,55,78],iron)
 const oilCooler=A('oilCooler','发动机机油换热器','Engine oil heat exchanger',112,'油道和水道在一层层金属片之间交错排列。机油和冷却液互不混合，热量能隔着薄壁从温度较高的一侧传到另一侧。',[1570,260,-139],[584,-447,-271],'oilSump')
 for(let i=-4;i<=4;i++)B(oilCooler,[0,i*5,0],[134,3.3,68],alloy)
 for(let i of [-1,1]){
  B(oilCooler,[0,i*25,0],[137,6,70],steel)
  for(let j of [-1,1])bolt(oilCooler,[i*59,30,j*28],5,'y',silver)
  C(oilCooler,[i*40,30,0],12,25,satin,'y')
  R(oilCooler,[i*40,42,0],9,13,4,iron,'y')
 }
 pipe(oilCooler,[[40,42,0],[40,58,0],[58,60,64],[63,39,140]],7,iron,14)
 pipe(oilCooler,[[-40,42,0],[-40,58,0],[-62,60,71],[-73,36,139]],7,iron,14)


 // Two nested clutch packs, concentric input shafts and eight selected gear paths.
 // Tooth counts below are illustrative pairs approximating the listed ratios.
 const pdk=D('pdk','八挡 PDK 双离合变速箱','8-speed Porsche Doppelkupplung',41,'发动机和座舱之间这段银色壳体里有两条传动路径。一条传递扭矩时，另一条能预选下一挡，换挡靠两套离合器交接。',[1045,ey,0],[31,-658,0],'','',true)
 const bell=[[-192,-42],[-167,-106],[-95,-142],[-22,-155],[93,-136],[154,-64],[154,58],[74,134],[5,148],[-112,132],[-152,77]]
 // Open bell with an input bore and radiating gussets, as seen from the engine.
 prof(pdk,[302,0,0],bell,146,cast,'x',3,[[0,0,128]])
 prof(pdk,[369,0,0],bell,13,satin,'x',1,[[0,0,127]])
 R(pdk,[363,0,0],123,131,17,alloy,'x',52)
 for(let t=0;t<14;t++){
  const a=t*tau/14,y=cos(a),z=sin(a)
  C(pdk,[359,139*y,139*z],10,37,cast,'x',14)
  bolt(pdk,[379,139*y,139*z],6,'x')
  bar(pdk,[354,138*y,138*z],[246,113*y,113*z],6,cast)
 }
 // The seven axes occupy an asymmetric housing. Build actual thin walls and
 // open end flanges. A continuous internal void reveals the shafts in a section.
 const tunnel=[[-230,-57],[-194,-153],[-133,-163],[104,-163],[181,-106],[184,-24],[136,46],[88,58],[26,103],[-56,108],[-123,68],[-167,42],[-219,23]]
 function sleeveCasting(where,width,perimeter,thick,m){
  const shape=new T.Shape(perimeter.map(([x,y])=>new T.Vector2(x*.001,y*.001)))
  shape.holes.push(new T.Path(perimeter.slice().reverse().map(([x,y])=>new T.Vector2((x-Math.sign(x)*thick)*.001,(y-Math.sign(y)*thick)*.001))))
  const geo=new T.ExtrudeGeometry(shape,{depth:(width-2)*.001,bevelEnabled:high,bevelSegments:1,bevelThickness:.001,bevelSize:.001}).translate(0,0,-width*.0005).rotateY(PI/2)
  M(pdk,[where,0,0],geo,m)
 }
 sleeveCasting(-74,510,tunnel,8,cast)
 const flange=[-326,-267,-92,102,169]
 for(const xx of flange){
  sleeveCasting(xx,10,tunnel.map(([x,y])=>[x*1.048,y*1.053]),15,alloy)
  for(let k=0;k<tunnel.length;k++){
   if(!high&&k%2)continue
   const [z,y]=tunnel[k]
   C(pdk,[xx,y,-z],9,19,cast,'x',10)
   bolt(pdk,[xx-12,y,-z],6,'x',steel)
   if(high)C(pdk,[xx-15,y,-z],3,1,iron,'x',6)
  }
 }
 // Ribbed webbing following the casting on both sides of each bolted flange.
 for(const [i,j] of [[1,2],[2,3]])for(const side of [-1,1]){
  const pa=flange[i],pb=flange[j]
  for(const t of [-1,1]){
   const z=side>0?219:-183
   bar(pdk,[pa,-38+t*36,z],[pb,-38-t*36,z],4.4,cast)
   bar(pdk,[pa,67+t*26,22],[pb,67-t*26,22],4.3,cast)
   B(pdk,[(pa+pb)/2,-41+t*30,z],[pb-pa,5,10],cast)
  }
 }
 prof(pdk,[-328,0,0],tunnel,15,cast,'x',1,[[0,0,20],[-90,-44,19],[90,-44,19],[0,-106,16]])
 for(const [y,z] of [[0,0],[-44,-90],[-44,90],[-106,0]]){
  C(pdk,[-337,y,z],29,11,alloy)
  C(pdk,[-343,y,z],18,4,steel)
  bolt(pdk,[-348,y,z],11,'x',silver)
 }
 const pdkMount=D('pdkMount','变速箱前支承','Gearbox mount',43,'沿着变速箱朝车头看，最前端有一圈金属包着的橡胶衬套。它让动力总成有稳定的支点，也能削弱传入车身的振动。',[645,328,0],[-276,-428,-29],'pdk')
 R(pdkMount,Z,36,49,93,cast,'z')
 R(pdkMount,Z,16,36,92,rubber,'z')
 R(pdkMount,Z,9,16,107,alloy,'z')
 for(const s of [-1,1]){
  prof(pdkMount,[0,0,s*34],[[7,43],[60,125],[78,103],[74,-74],[17,-42],[42,-14],[45,15]],9,cast,'z',1)
  bar(pdkMount,[11,40,32*s],[63,47,108*s],7,cast)
  bolt(pdkMount,[0,0,s*59],15,'z',silver)
 }
 const pumpkin=G(pdk,[180,-73,0])
 R(pumpkin,[0,0,37],88,105,361,cast,'z')
 for(const side of [-1,1]){
  const z=side>0?212:-139
  R(pumpkin,[0,0,z],47,104,19,alloy,'z')
  R(pumpkin,[0,0,z+side*11],38,66,14,steel,'z')
  for(let j=0;j<12;j++){
   const a=tau*j/12
   bar(pumpkin,[63*cos(a),63*sin(a),z+side*14],[98*cos(a),98*sin(a),z+side*8],4.5,cast)
   bolt(pumpkin,[91*cos(a),91*sin(a),z+side*11],5,'z',iron)
  }
 }

 const ratios=[4.89,3.17,2.15,1.56,1.18,.94,.76,.61],teeth=[[18,88],[23,73],[27,58],[32,50],[39,46],[49,46],[50,38],[59,36]]
 // Integral of the ratio transition. The shared input plate speed initially equals K1,
 // blends over the middle third of the shift demonstration, then matches K2.
 function drum(s){
  if(s.scene!=='shift')return s.crank
  const n=s.gear-1,[a,b]=teeth[n],[c,d]=teeth[Math.min(7,n+1)]
  const w=s.wheel,v=s.shift<1?17/6*s.shift**2:w-8.5
  return 3.39*.92*((w-v)*b/a+v*d/c)
 }
 const pathMix=(s,odd)=>{
  const from=(s.gear%2===1)===odd
  return (from?1-s.shift:s.shift)
 }
 const hub=D('clutchDrum','双离合器输入鼓','Dual clutch drum',41,'飞轮转动先带动外鼓，再由摩擦片决定哪根轴接手。停在挡位交接中间，看看两组压盘的距离怎样变化。',[1358,ey,0],[301,-614,0],'pdk','',true)
 R(hub,Z,112,119,91,iron)
 R(hub,[43,0,0],17,119,11,satin);R(hub,[51,0,0],20,41,14,steel)
 for(let i=0;i<22;i++){const t=tau*i/22;B(hub,[0,118*sin(t),118*cos(t)],[89,10,6],alloy,[-t,0,0])}
 bolts(hub,52,91,12);tick(s=>hub.rotation.x=drum(s))
 // Porsche 992 powertrain workshop, pages 15–17. Two parallel main shafts,
 // a summation stage and a separate pinion and reverse axis. No front output.
 const main=[],meshDistance=Math.hypot(44,90),shaftZ=n=>[0,1,4,5].includes(n)?90:-90
 const slots=[892,991,842,1039,792,1087,742,1135]
 for(const side of [1,-1]){
  const mainshaft=D('output','PDK 主轴','PDK main shafts',42,'两根主轴分别承接一、二、五、六挡和三、四、七、八挡。接合套锁住相应的齿轮，转动才能经中间传动送往后桥。',[942,329,side*90],[36,-763,side*344],'pdk',side>0?'第一主轴':'第二主轴')
  C(mainshaft,Z,14,449,silver)
  for(const j of [-1,1]){
   R(mainshaft,[j*215,0,0],14,27,15,steel)
   R(mainshaft,[j*215,0,0],25,30,11,satin)
  }
  const t=G(mainshaft,[5,0,0])
  gear(t,Z,25,46,24,24,steel,0,'x',1,.25)
  R(t,Z,14,29,22,satin)
  main.push(mainshaft)
 }
 const sum=D('sumShaft','汇流轴','Summation shaft',42,'从两根主轴中间向下看，这只齿轮同时与两侧主轴啮合。不同挡位的动力能借它汇入同一条后桥传动路径。',[947,267,0],[63,-917,213],'pdk')
 C(sum,Z,13,92,silver)
 gear(sum,Z,34,63,23,24,steel,0,'x',1,-.25)
 R(sum,Z,13,27,25,satin)
 const pshaft=D('pinionShaft','终传主动轴','Pinion shaft',47,'这根轴从变速箱中间一直伸到差速器齿圈旁。前端从主轴取力，后端的小锥齿轮把轴向转动交给后桥。',[1064,366,170],[196,-642,481],'pdk')
 C(pshaft,Z,13,264,silver)
 R(pshaft,[105,0,0],13,25,17,steel)
 gear(pshaft,[-117,0,0],23,42,24,19,steel,0,'x',1,-.25)
 R(pshaft,[-117,0,0],13,20,25,satin)
 const reverse=D('reverseShaft','倒挡轴与惰轮','Reverse gear shaft',43,'倒挡多经过一对外啮合齿轮，从而让输出方向反过来。前进挡演示中惰轮可以跟转，接合套没有锁住这条路径。',[944,284,177],[-158,-833,548],'pdk')
 C(reverse,Z,11,113,satin)
 gear(reverse,[3,0,0],22,40,20,17,steel,0,'x',1,.25)
 gear(reverse,[-21,0,0],25,45,18,17,steel,0,'x',1,-.25)
 R(reverse,Z,11,19,69,satin)
 const lock=D('parkGear','驻车锁止齿轮','Parking lock gear',43,'看这排宽而疏的齿，停车挂入 P 挡时锁爪会卡进齿间，限制传动轴转动。行驶演示里锁爪始终抬起。',[1020,366,170],[-185,-645,684],'pdk')
 const ringP=G(lock)
 gear(ringP,Z,14,32,13,12,iron,0,'x',1,0)
 bar(lock,[0,46,-15],[0,48,43],6.5,cast)
 C(lock,[0,48,43],11,24,steel)
 B(lock,[0,45,-11],[10,13,10],steel)
 tick(s=>{
  ringP.rotation.x=pshaft.rotation.x=s.wheel*3.39
  sum.rotation.x=s.wheel*3.39*.92*25/34
  reverse.rotation.x=-s.wheel*3.39*23/22
 })
 const pump=D('pdkPump','变速箱双联油泵','PDK tandem pump',44,'两组泵共用一条驱动轴。叶片泵为离合器和换挡机构提供液压，另一组转子负责齿轮组的润滑和冷却。',[874,259,-120],[-314,-827,-281],'pdk')
 R(pump,Z,26,38,49,cast)
 C(pump,Z,8,83,silver)
 const drumP=G(pump)
 for(const i of [-1,1]){
  R(pump,[21*i,0,0],22,41,9,satin)
  bolts(pump,29*i,34,6,4,steel)
 }
 C(drumP,[9,0,0],15,16,steel)
 for(let j=0;j<9;j++)B(drumP,[14,19*cos(j*tau/9),19*sin(j*tau/9)],[15,13,2.6],nickel,[j*tau/9,0,0])
 gear(drumP,[-15,0,0],8,17,15,7,steel,0,'x',1,0)
 spin(drumP,.76)

 const spins=[]
 for(let odd of [true,false]){
  const bank=odd?'Odd':'Even',key='clutch'+bank,input='input'+bank,gearId=odd?'oddGears':'evenGears'
  const clr=odd?gold:blue,sign=odd?-1:1
  const clutch=D(key,odd?'奇数挡离合器 K1':'偶数挡离合器 K2',odd?'Odd gear clutch':'Even gear clutch',41,odd?'金色摩擦片组负责一、三、五、七挡。压盘靠近时夹紧摩擦片，收回时把任务交给另一组。':'蓝色摩擦片组负责二、四、六、八挡。下一挡可以提前选好，等油压将摩擦片夹紧时才开始接手。',[1350,ey,0],[sign*97+313,-579,sign*169],'pdk')
  const r=odd?110.5:83.8
  let spokes=G(clutch)
  R(spokes,Z,r-23,r-18,62,steel)
  R(spokes,[sign*31,0,0],odd?10:15,r-19,6,clr)
  R(spokes,[sign*27,0,0],odd?10:15,26,22,satin)
  const stack=[]
  for(let i=0;i<10;i++){
   const plate=G(i%2?spokes:clutch,[(i-4.5)*4.6,0,0])
   R(plate,Z,r-18,r,2.94,i%2?clr:steel,'x',40)
   if(i%2)for(let j=0;j<12;j++){
    const t=tau*j/12
    B(plate,[0,(r-1)*sin(t),(r-1)*cos(t)],[3,9,5],clr,[-t,0,0])
   }
   stack.push(plate)
  }
  const press=D('clutchPiston','液压离合活塞','Clutch piston',41,'阀体送来的压力推动环形活塞，压紧叠在一起的钢片和摩擦片。卸压后回位机构让摩擦片松开，图中行程放大。',[1350-30*sign,ey,0],[320,-733,sign*221] ,'pdk',odd?'外圈 K1':'内圈 K2')
  R(press,Z,r-20,r+1,9,clr)
  tor(press,[-sign*4,0,0],r-8,2.1,rubber)
  tick(s=>{
   const f=pathMix(s,odd)
   press.position.x+=sign*f*.011
   stack.forEach((p,i)=>{
    p.position.x=((i-4.5)*(4.6-1.24*f)+sign*f*5)*.001
    if(!(i%2))p.rotation.x=drum(s)
   })
  })
  const shaft=D(input,odd?'奇数挡输入轴':'偶数挡空心输入轴',odd?'Inner input shaft':'Hollow input shaft',41,odd?'跟着金色路径找细长的内轴。它穿过另一根轴的空心部分，把奇数挡离合器的转动送到相应齿轮。':'蓝色路径的输入轴套在另一根输入轴外面。两轴同心也能分别转动，因此两个挡位可以在交接前就各就各位。',[odd?1050:1150,ey,0],[86,-509,sign*194],key)
  if(odd)C(shaft,Z,10.7,668,gold)
  else R(shaft,Z,11,16,402,blue)
  const paths=[]
  for(let j=0;j<4;j++){
   const n=(odd?0:1)+2*j,p=teeth[n],h=slots[n],sz=shaftZ(n)
   const first=meshDistance*p[0]/(p[0]+p[1]),second=meshDistance-first
   const label=(n+1)+' 挡 · '+ratios[n].toFixed(2)+'∶1'
   const pair=D(gearId,odd?'奇数挡齿轮副':'偶数挡齿轮副',odd?'Odd gear pairs':'Even gear pairs',42,odd?'每一对齿轮都有自己的传动比。以一挡为例，输入约转 4.89 圈，输出才转 1 圈。这里用近似齿数演示。':'观察八挡时的大小轮关系。八挡传动比为 0.61，比一挡更适合较低转速巡航。这里用近似齿数演示。',[h,ey,0],[38+(h-930)*.85,-621,sign*379],'pdk',label)
   const a0=G(pair),b0=G(pair,[0,-44,sz])
   function wheel(g,n,r,m,phi,hand){
    const bore=Math.max(g===a0?(odd?11.2:16.1):14.1,Math.min(r-6,17)),rim=Math.max(r-10,bore+2)
    phi+=atan2(-44,sz)
    gear(g,Z,n,r,17,rim,m,phi,'x',1,hand)
    R(g,Z,bore,rim+.2,10,steel)
    R(g,Z,g===a0?(odd?10.7:16):14,bore+1,23,satin)
    if(high&&r>40)for(let k=0;k<8;k++){
     const t=tau*k/8
     B(g,[0,.58*r*sin(t),.58*r*cos(t)],[14,7,r*.51],alloy,[-t,0,0])
    }
   }
   wheel(a0,p[0],first,clr,0,.235)
   wheel(b0,p[1],second,satin,PI-PI/p[1],-.235)
   paths.push({n,p,a0,b0})
   const sleeve=D('synchro','同步环与接合套','Synchronizer sleeve',42,'先让待接合的部件转速接近，再滑动接合套锁住目标齿轮。换挡演示里沿两根轴之间的间隙找这些窄环。',[h+17,329,sz],[56+(h-930)*.86,-745,sign*321],'pdk',label)
   R(sleeve,Z,14,29,10,clr);R(sleeve,[0,0,0],28,31,4,iron)
   tick(s=>{sleeve.position.x-=((s.gear===n+1||s.gear===n) ? .004 : 0);sleeve.rotation.x=-s.wheel*3.39*.92})
  }
  // The second path is pre-selected for the next ratio. Angular speed matches
  // the output exactly whenever the sleeve is engaged. Smooth ratios at handover.
  spins.push({odd,paths,shaft,spokes})
 }
 tick(s=>{
  const angle=-s.wheel*3.39*.92
  for(const q of main)q.rotation.x=angle
  for(const {odd,paths,shaft,spokes} of spins){
   const n=Math.min(7,Math.max(0,s.gear-1))
   const next=n===7?6:n+1,target=(n%2===0)===odd?n:next
   const v=teeth[target],p=-angle*v[1]/v[0]
   spokes.rotation.x=shaft.rotation.x=p
   for(const {p:[a,b],a0,b0} of paths){a0.rotation.x=p;b0.rotation.x=-p*a/b}
  }
 })
 for(let j=0;j<4;j++){
  const x=[759,909,1008,1152][j]
  const f=D('fork','换挡拨叉','Shift fork',42,'叉口围住接合套，拨叉沿导杆前后推移。它负责选中齿轮，真正把发动机接进来的是离合器。',[x,329,j===1||j===2?90:-90],[21+(x-930),-407,375],'pdk','拨叉 '+(j+1))
  R(f,Z,29,37,8,alloy)
  B(f,[0,54,0],[10,42,14],steel)
  R(f,[0,78,0],6,13,22,alloy)
  C(f,[0,78,0],6,107,silver)
  tick(s=>{f.position.x+=(((s.gear+j)%2)?-.007:.007)*(1-s.shift*2)})
 }
 const valve=D('pdkValve','PDK 液压阀体','PDK hydraulic valve body',44,'换挡控制器让电磁阀调节油压。阀体上的油路再把压力分别送到拨叉和离合活塞。',[975,227,43],[52,-966,60],'pdk')
 B(valve,Z,[286,34,176],alloy)
 for(let j=0;j<8;j++){
  const x=(j-3.5)*32
  C(valve,[x,0,85],14,62,iron,'z')
  C(valve,[x,0,113],15,12,satin,'z')
  B(valve,[x,5,125],[12,15,21],j%2?blue:gold)
  B(valve,[x,-18,-12],[8,6,134],steel)
 }
 const oilpan=D('pdkPan','PDK 油底壳','PDK oil pan',45,'从变速箱下侧看这块带加强筋的盖板。它封住箱体下方，齿轮油和离合器液的维护项目要分别看。',[965,197,53],[48,-1093,31],'pdk','',true)
 B(oilpan,Z,[330,22,248],iron)
 for(let j=-6;j<=6;j++)B(oilpan,[j*23,-12,0],[7,12,220],steel)
 for(let d of [-1,1])for(let j=-3;j<=3;j++)bolt(oilpan,[j*47,-15,d*116],5,'y')
 const filterPDK=D('pdkFilter','变速箱滤清元件','PDK fluid filter',45,'在油底壳内侧找扁平的滤清元件。油液被抽走前先穿过滤材，减少磨屑进入细小的液压通道。',[840,212,45],[-106,-1020,-196],'pdkPan')
 B(filterPDK,Z,[124,9,153],carbon)
 B(filterPDK,[0,3,0],[106,5,134],ivory)
 for(let j=-7;j<=7;j++)B(filterPDK,[j*7,6,0],[1.5,3,134],satin)
 for(let d of [-1,1])for(let j of [-1,1])bolt(filterPDK,[54*j,6,71*d],5,'y',alloy)
 R(filterPDK,[33,11,-36],13,18,15,iron,'y')
 tor(filterPDK,[33,16,-36],18,2,red,'y')
 const cooler=D('pdkCooler','变速箱油液换热器','PDK heat exchanger',45,'起步时离合器有滑差，油液会吸收热量。换热器让油和冷却液隔着金属板交换热量。',[906,399,266],[-202,-571,322],'pdk')
 for(let i=-4;i<=4;i++)B(cooler,[0,i*9,0],[124,6,70],alloy)
 for(let v of [-1,1]){
  C(cooler,[v*42,42,0],14,43,steel,'y')
  C(cooler,[v*42,0,-37],12,23,steel,'z')
 }
 const final=D('finalDrive','终传主齿轮与齿圈','Final drive bevel gears',46,'一小一大两只相交的齿轮，把纵向轴的转动送到横向后桥。最后这级减速不参与换挡。',[1225,300,192],[135,-728,518],'pdk')
 const pinion=G(final,[-32,66,-22]),crown=G(final)
 gear(crown,Z,61,73,15,56,alloy,0,'z',.89,0)
 R(crown,Z,32,57,11,steel,'z')
 R(crown,[0,0,-67],48,54,126,alloy,'z')
 for(let i=0;i<10;i++)bolt(crown,[48*sin(tau*i/10),48*cos(tau*i/10),8],4,'z',gold)
 gear(pinion,Z,18,22,25,10,steel,0,'x',.79,0)
 tick(s=>{pinion.rotation.x=3.39*s.wheel;crown.rotation.z=s.wheel})
 const diff=D('diff','后桥差速器','Rear differential',46,'过弯时外侧后轮走的路更长，因此要比内侧轮转得快。差速器壳按左右半轴的平均转速转动，内部锥齿轮允许两边有速度差。',[1225,300,0],[162,-654,0],'pdk','',true)
 R(diff,Z,48,57,116,iron,'z')
 for(let v of [-1,1])R(diff,[0,0,62*v],19,57,18,steel,'z')
 tick(s=>diff.rotation.z=s.wheel)
 const spider=D('diffPinion','差速器行星齿轮','Differential pinions',46,'小锥齿轮装在随壳体旋转的十字轴上。直行时主要随壳体公转，左右轮出现速度差时还会绕自身轴转动。',[1225,300,0],[171,-485,-88],'diff')
 C(spider,Z,6,102,silver,'y')
 const planets=[]
 for(let v of [-1,1]){
  const p=G(spider,[0,v*23,0])
  gear(p,Z,12,16,15,6,gold,0,'y',v===1?1.38:.62,0);planets.push(p)
 }
 tick(s=>{
  spider.rotation.z=s.wheel
  planets.forEach((p,i)=>p.rotation.y=(s.spin(false,1)-s.spin(false,-1))*.75*(i===0?-1:1))
 })
 for(const d of [1,-1]){
  const side=left(d),pt=[1225,300,d*145]
  const out=D('sideGear','半轴齿轮与输出法兰','Differential side gear',46,'半轴齿轮在左右各有一只。它们接住行星齿轮传来的扭矩，经法兰和花键把力送到等速节。',[1225,300,d*27],[159,-544,d*273],'diff',side)
  gear(out,Z,18,23,15,10,alloy,0,'z',d===1?1.31:.69,0)
  C(out,[0,0,d*55],17,110,steel,'z');R(out,[0,0,d*93],14,47,16,satin,'z')
  const sh=D('axle','后半轴','Rear half-shaft',46,'连接后桥差速器与轮毂的两根横轴负责驱动后轮。过弯时留意左右半轴的转速，经过起伏时则看它们的倾角。',pt,[145,-763,d*655],'diff',side)
  const cv=D('cvJoint','内外等速万向节','Constant velocity joints',48,'在半轴两头找鼓起来的关节。等速节允许轴线改变角度，内侧关节还能补偿悬架运动造成的距离变化。',pt,[72,-906,d*754],'axle',side)
  const boot=D('cvBoot','等速节防尘套','CV boots and clamps',48,'两端的波纹橡胶套会跟着关节改变形状。它把润滑脂留在里面，同时挡住轮胎甩来的泥沙。',pt,[0,-1045,d*763],'cvJoint',side)
  const race=D('cvCage','球笼保持架与钢球','CV cage and balls',48,'钢球卡在内外滚道之间传递扭矩。关节弯折时，保持架让钢球留在两轴夹角的平分面附近，输入和输出仍能等速转动。',pt,[-149,-954,d*752],'cvJoint',side)
  const span=529,shaft=G(sh),ends=G(cv),boots=G(boot),hub=G(cv,[0,58.2,d*span]),cages=[]
  C(shaft,[0,0,d*span/2],15.5,span,steel,'z')
  C(hub,[0,0,d*60],19.8,132,silver,'z')
  for(const v of [-1,1]){
   const h=v<0?0:span
   const r=v<0?28:23
   R(ends,[0,0,d*(h-v*7)],r+5,v<0?41:33,37,steel,'z')
   R(ends,[0,0,d*(h-v*10)],r+5,v<0?43:35,11,alloy,'z')
   R(ends,[0,0,d*h],15.5,r-5,28,steel,'z')
   const cage=G(race,[0,0,d*h])
   cages.push(cage)
   for(let a of [-1,1])R(cage,[0,0,a*8],r-1.9,r+1.9,5,gold,'z')
   for(let i=0;i<6;i++){
    const a=i*tau/6
    M(cage,[r*cos(a),r*sin(a),0],new T.SphereGeometry(.006,12,8),silver)
    B(cage,[r*cos(a+PI/6),r*sin(a+PI/6),0],[3,6,17],gold,[0,0,a+PI/6])
   }
   for(let j=0;j<6;j++)tor(boots,[0,0,d*(h-v*(29+j*10))],(v>0?30:38)-j*(v>0?2.3:3.7),6.3,rubber,'z',20,6)
   for(let j=0;j<2;j++)R(boots,[0,0,d*(h-v*(23+j*63))],j?15.4:26,j?19:v>0?32:41,6,silver,'z',22)
  }
  function move(lift,t){
   const dy=58.2+lift*1000
   hub.position.y=dy/1000;hub.rotation.z=out.rotation.z=t
   cages[1].position.y=dy/1000
   for(const o of cages){o.rotation.x=-.5*d*atan2(dy,span);o.rotation.z=t}
   for(let o of [shaft,ends,boots]){
    o.rotation.x=-d*atan2(dy,span)
    o.rotation.z=t;o.scale.z=Math.hypot(span,dy)/span
   }
  }
  move(0,0);tick(s=>move(s.lift(false,d),s.spin(false,d)))
 }


 // Twin turbos. Exhaust gas and fresh air never share a flow path; only the shaft is common.
 // Draw a tapered scroll around each rotor with an explicit changing section radius.
 function scroll(g,R,start,end,m,phase,dir){
  const v=[],ix=[],n=high?64:28,k=high?16:9
  for(let i=0;i<=n;i++){
   const u=i/n,ang=phase+dir*(1-u)*tau*.964,r=start+(end-start)*u
   for(let j=0;j<k;j++){
    const th=tau*j/k,dist=R+(r-start)*.79+r*cos(th)
    v.push(.001*r*sin(th),dist*cos(ang)/1000,dist*sin(ang)/1000)
   }
  }
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
   const a=i*k+j,b=i*k+(j+1)%k
   if(dir>0)ix.push(a,b,a+k,a+k,b,b+k)
   else ix.push(a,a+k,b,b,a+k,b+k)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(ix);geo.computeVertexNormals()
  M(g,Z,geo,m)
 }
 function turboAngle(s){
  if(s.scene!=='boost'||s.time<=0)return s.crank*3.2
  const t=Math.max(0,s.time-.65),w=tau/12
  return s.crank*(.85+1.225*(t-sin(w*t)/w)/s.time)
 }
 function radialWheel(g,v,d,r,m){
  const hub=G(g)
  if(v<0)hub.rotation.y=PI
  lathe(hub,Z,[[0,-14],[r,-14],[r,-11],[r*.74,-10],[r*.51,-7],[r*.37,-3],[r*.28,1],[r*.2,9],[4,15],[0,16]],m,'x',36)
  C(hub,[16,0,0],4.5,6,steel,'x',6)
  for(let j=0;j<12;j++){
   const xyz=[],ix=[]
   let u=tau*j/12
   const short=j%2===1
   for(let i=0;i<=10;i++){
    const f=i*.1,rad1=r*(.925-.767*f),rad2=r*(1-.378*f),phase=u+d*v*f*.68
    const len=short ? .51 : 1
    for(let k=0;k<=4;k++){
     const w=k*.25*len
     const rad=rad1+(rad2-rad1)*w,th=phase+d*v*w*(.08+f*.24)
     xyz.push((-13+26*f**1.75+(6-5*f)*w)*.001,rad*sin(th)/1000,rad*cos(th)/1000)
    }
   }
   for(let i=0;i<10;i++)for(let k=0;k<4;k++){const a=i*5+k;ix.push(a,a+1,a+5,a+1,a+6,a+5)}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setIndex(ix);geo.computeVertexNormals()
   M(hub,Z,geo,m)
  }
  tick(s=>g.rotation.x=d*turboAngle(s))
 }
 const bladeCold=material(0x36a4d1,.49,.26),bladeHot=material(0xe27a36,.54,.3)
 bladeCold.side=bladeHot.side=T.DoubleSide
 for(let d of [1,-1]){
  const name=left(d),dm=(x,y,z)=>[x,y,z*d]
  const twin=(id,cn,en,page,desc,p,off,parent='',shell=false)=>A(id,cn,en,page,desc,dm(...p),dm(...off),parent,name,shell)
  const path=(g,points,r,m,k=10)=>pipe(g,points.map(x=>dm(...x)),r,m,points.length*6,k)
  const tur=twin('turbo','废气涡轮增压器','Exhaust turbocharger',99,'左右各一套，每套服务三个气缸。对比深色的耐热涡轮壳和浅银色压气机壳，两边的气体分开流动，叶轮由同一根轴连接。',[1720,265,415],[1065,-108,868],'',true)
  R(tur,Z,7,25,105,iron)
  for(const side of [-1,1]){
   C(tur,[0,0,side*23],14,18,cast,'z')
   R(tur,[0,0,side*32],6,11,6,steel,'z')
   C(tur,[0,side*24,0],12,21,satin,'y')
   bolt(tur,[0,side*34,0],9,'y',steel)
  }
  B(tur,[-58,12,46*d],[32,21,4],steel)
  B(tur,[-58,12,49*d],[26,16,1],blue)
  for(let i=0;i<3;i++)B(tur,[-58,8+i*3,50*d],[19-3*i,1,1],ivory)
  for(let z of [-1,1]){
   const cold=z===-1,x=cold?-83:82,m=cold?cast:graphite
   const g=G(tur,[x,0,0])
   R(g,[-z*24,0,0],7,48,13,m)
   R(g,[0,0,0],34,44,36,m)
   R(g,[22*z,0,0],23,39,11,m)
   R(g,[36*z,0,0],23,28,25,m)
   R(g,[48*z,0,0],23,32,5,steel)
   bolts(g,31*z,33,9,3,iron)
   scroll(g,47,8,cold?21:23,m,cold?0:PI,d*(cold?1:-1))
   tor(g,[-z*22,0,0],40,3.5,steel)
   R(g,[-z*23,0,0],40,56,6,m)
   for(let j=0;j<7;j++){
    const a=j*tau/7,Y=54*sin(a),Z=54*cos(a)
    C(g,[-z*17,Y,Z],7,23,m,'x',12)
    bolt(g,[-z*31,Y,Z],4,'x',silver)
    if(high)bar(g,[-z*17,Y,Z],[-z*16,.69*Y,.69*Z],3,m)
   }
   if(!cold){
    R(g,[36,0,0],30,41,5,satin)
    tor(g,[41,0,0],39,2,steel)
    R(g,[44,0,0],27,37,4,nickel)
    R(g,[0,-61,-50*d],17,28,9,graphite,'z')
    for(const i of [-1,1])for(const j of [-1,1]){
     C(g,[20*i,-61+20*j,-50*d],6,11,graphite,'z',12)
     C(g,[20*i,-61+20*j,-61*d],3,21,silver,'z',8)
    }
   }
   C(tur,[28*z,0,0],31,11,steel);R(tur,[39*z,0,0],21,33,9,alloy)
  }
  const shaft=twin('turboShaft','增压器共用轴','Turbo shaft and bearings',97,'两只叶轮中间有一根细轴。废气端得到的动力由它传给进气端，高速旋转的支承位置要持续供油。',[1720,265,415],[1023,-312,816],'turbo')
  C(shaft,Z,5.5,187,silver)
  for(let i of [-1,1]){R(shaft,[i*36,0,0],5.6,11,19,gold);tor(shaft,[i*50,0,0],7,1,iron)}
  tick(s=>shaft.rotation.x=d*turboAngle(s))
  const turbine=twin('turbine','废气涡轮叶轮','Turbine wheel',97,'看橙色叶片。排气歧管把这侧三个气缸的废气汇到这里，废气在膨胀过程中推动叶轮和共用轴。',[1802,265,415],[1314,-301,859],'turbo')
  radialWheel(turbine,1,d,24,bladeHot)
  const comp=twin('impeller','压气机叶轮','Compressor wheel',97,'看蓝色叶片。空气从轴心附近进入，再往圆周甩出，在外壳通道里进一步升压，随后流向中冷器。',[1637,265,415],[763,-293,833],'turbo')
  radialWheel(comp,-1,d,27.5,bladeCold)
  const valve=twin('wastegate','电动废气旁通阀','Electric wastegate',98,'这条近路让部分废气绕开涡轮。旁通口越大，推动涡轮的废气通常越少，控制单元用它调节增压。',[1802,259,489],[1249,-92,1117],'turbo')
  const body=G(valve,[-126,8,10*d])
  C(body,Z,20,62,carbon)
  C(body,[-34,0,0],16,16,rubber,'x',16,11)
  for(const i of [-1,1])C(body,[i*23,0,0],22,4,steel)
  for(let j=0;j<9;j++)B(body,[0,20*sin(j*tau/9),20*cos(j*tau/9)],[36,4,4],rubber,[-j*tau/9,0,0])
  B(body,[-19,20,0],[23,30,17],carbon)
  B(body,[-19,35,0],[17,3,11],iron)
  prof(body,[29,0,0],[[-35,-30],[20,-30],[28,-20],[28,19],[19,30],[-35,30]],6,cast,'x',1,[[0,0,12]])
  for(const k of [-1,1]){
   bar(body,[28,25*k,0],[68,21*k,-44*d],6,cast)
   bolt(body,[34,22*k,16],4,'x')
  }
  C(body,[47,0,0],12,33,iron);R(body,[61,0,0],8,13,8,silver)
  const pivot=G(valve,[26,-11,0])
  C(pivot,[0,0,-19*d],7,51,satin,'z')
  B(pivot,[0,10,0],[13,23,8],alloy)
  C(pivot,[0,19,0],6,15,nickel,'z')
  C(pivot,[0,0,-39*d],14,5,copper,'z')
  const stem=G(valve,[26,8,0])
  C(stem,[-50,0,0],3.5,100,silver)
  C(stem,[-21,0,0],5,12,steel,'x',6)
  R(stem,Z,6,10,6,steel,'z')
  tick(s=>{
   const angle=(1-s.throttle)*.73
   pivot.rotation.z=angle
   stem.position.set(.026-.019*sin(angle),-.011+.019*cos(angle),0)
   stem.rotation.z=atan2(stem.position.y-.008,stem.position.x+.067)
  })
  const ret=twin('recirc','压气侧回流阀','Compressor recirculation valve',98,'突然收油时，节气门先关小，压气机还在高速旋转。回流阀让多余空气暂时返回压气机入口，缓和压力波动。',[1591,334,454],[722,-113,1114],'turbo')
  C(ret,Z,19,41,iron,'y');C(ret,[0,15,0],21,9,steel,'y')
  path(ret,[[0,-15,0],[-15,-35,0],[-23,-69,-23]],11,carbon)
  path(ret,[[0,-9,0],[35,-9,-8],[49,-9,-44]],10,carbon)
  const feed=twin('turboFeed','增压器润滑管','Turbo oil supply and drain',108,'沿着细金属管找增压器中间的轴承座。油路把机油送来润滑和带走热量，用过的机油再从下方回流。',[1720,265,415],[986,-253,493],'turbo')
  path(feed,[[0,23,0],[0,70,0],[18,77,-85],[26,32,-201],[0,30,-415]],4,satin)
  path(feed,[[0,-24,0],[0,-66,-26],[-20,-96,-137],[-28,-55,-315]],8,steel)
  const exhaust=twin('manifold','铸铁排气歧管','Cast iron exhaust manifold',105,'看同一块铸件上的三个椭圆形接口，它们各接一个气缸的排气道。废气在里面汇成一路，再从弯头送往涡轮。',[1650-29.5*d,292,245],[1048,-623,642])
  const bend=152+29.5*d
  path(exhaust,[[-108,-64,32],[0,-69,34],[99,-71,35],[bend-10,-79,52],[bend,-88,84],[bend,-89,121]],24,graphite,16)
  for(let i=-1;i<=1;i++){
   const x=i*118
   prof(exhaust,[x,-3,0],[[-35,-10],[-19,-23],[10,-25],[33,-11],[34,11],[16,24],[-15,24],[-34,12]],10,graphite,'y',1,[[0,0,16]])
   for(let k of [-1,1]){
    bolt(exhaust,[x+26*k,-12,0],5,'y',nickel)
    C(exhaust,[x+26*k,-16,0],3,9,steel,'y',8)
   }
   path(exhaust,[[x,-6,0],[x,-28,1],[x+1,-54,10],[x+12,-67,34]],21,graphite,16)
   R(exhaust,[x,-11,0],16,23,8,graphite,'y')
  }
  R(exhaust,[bend,-89,116*d],18,29,10,graphite,'z')
  for(const t of [-1,1])for(const j of [-1,1])bolt(exhaust,[bend+20*t,-89+20*j,110*d],5,'z',nickel)
  const filter=twin('airFilter','进气滤清器','Engine air filter',99,'后舱两侧各有一个进气滤清器。新鲜空气先穿过滤材，把灰尘拦在压气机和气缸外。',[1830,558,567],[1239,831,1096])
  const fh=G(filter)
  fh.rotation.z=-.17
  B(fh,Z,[210,128,77],carbon)
  B(fh,[0,1,35*d],[188,110,21],ivory)
  for(let i=-13;i<=13;i++)B(fh,[i*6.5,0,47*d],[1.7,109,9],satin)
  for(let k of [-1,1])for(let i of [-1,1])bolt(fh,[99*k,56*i,42*d],4,'z',alloy)
  const duct=twin('freshDuct','进气滤后管','Filtered intake duct',99,'从侧面滤芯顺着大直径管路走，可以找到压气机的入口。这里流的是已经滤清、还没有增压的新鲜空气。',[1637,265,415],[741,405,1151],'airFilter')
  path(duct,[[107,293,152],[-17,276,152],[-82,215,117],[-106,123,91],[-102,0,0],[-49,0,0]],28,carbon,16)
  for(let k=0;k<5;k++)tor(duct,[-51-k*9,0,0],28,2.2,iron)
  const charge=twin('chargePipe','增压空气管','Charge air pipe',100,'压气机把空气压热，这根管子把它引到后舱上方。弯管尽头连接的是中冷器端箱。',[1637,265,415],[971,327,1014],'turbo')
  path(charge,[[0,58,0],[0,89,50],[23,175,73],[33,313,70],[55,402,36],[83,423,-38]],23,iron,16)
  for(let i of [1,2,3,5])tor(charge,[25,179+i*12,73],23,2.7,i===5?silver:carbon,'y')
  R(charge,[83,423,-31*d],21,27,11,silver,'z')
  const ic=twin('intercooler','增压空气中冷器','Charge air cooler',100,'两块中冷器位于发动机上方的格栅下。外面的风掠过翅片，带走内部增压空气的热，同一压力下冷空气更密。',[1720,688,195],[984,974,638])
  const core=G(ic);core.rotation.z=-.114
  B(core,Z,[211,82,265],steel)
  for(let k of [-1,1]){
   B(core,[0,0,k*144],[218,94,35],iron)
   R(core,[0,0,k*167],21,29,32,alloy,'z')
   B(core,[k*104,0,0],[8,94,277],satin)
  }
  for(let j=-13;j<=13;j++)B(core,[j*7.4,0,0],[2,87,262],alloy)
  for(let j=-20;j<=20;j++)B(core,[0,43,j*6.4],[199,2,1],satin)
  for(let j=-3;j<=3;j++)B(core,[0,46,j*39],[206,8,4],steel)
  const airGuide=twin('airGuide','中冷器导风罩','Charge cooler air shroud',99,'在后舱盖开口下方找左右两只黑色导风罩。它们把外界空气引向中冷器表面，和两侧管道里通往发动机的增压空气分属两条路线。',[1720,688,195],[825,1154,685],'intercooler',true)
  const ductShell=G(airGuide)
  ductShell.rotation.z=-.114
  for(const k of [-1,1]){
   const wall=[[-112,48],[110,48],[86,89],[64,96],[-117,96]]
   prof(ductShell,[0,0,k*137],wall,5,carbon,'z',1)
   for(let t of [-1,1])bolt(ductShell,[k*96,53,144*t],4,'z',steel)
   B(ductShell,[k*100,72,0],[6,46,271],carbon,[0,0,k>0?.5:-.16])
   B(ductShell,[-14,95,k*138],[205,7,11],rubber)
   B(ductShell,[k*95-14,95,0],[11,7,273],rubber)
   B(core,[k*106,26,0],[6,14,273],carbon)
   for(let j=-9;j<=9;j++)B(core,[k*110,31,j*14],[6,23,3],carbon)
  }
  for(let i=-4;i<=4;i++)B(ductShell,[-13,92,i*28],[190,10,2.2],carbon)
  for(let i=-2;i<=2;i++)B(ductShell,[-12+i*36,93,0],[2.2,9,268],carbon)
  if(high)for(let n=-5;n<=5;n++){
   B(core,[111,n*5.3,0],[2,1.45,247],silver)
   for(let k of [-1,1])B(core,[113,n*5.3,118*k],[4,3,10],steel)
  }
  for(let k of [-1,1]){
   B(core,[112,0,91*k],[6,76,15],iron)
   bolt(core,[117,24,91*k],4,'x',silver)
   bolt(core,[117,-24,91*k],4,'x',silver)
  }
  const post=twin('coldPipe','中冷器出口管','Post-intercooler duct',99,'降温后的空气从内侧端箱流出，沿这根管子向节气门汇合。这里可以区分散热用的外界气流和进入发动机的气流。',[1720,688,195],[726,996,296],'intercooler')
  path(post,[[0,0,-177],[-60,-5,-176],[-98,-10,-165],[-157,-53,-154],[-202,-98,-186]],21,carbon,16)
  const runners=twin('intake','进气歧管','Intake manifold',96,'空气通过节气门后分到左右两列。每侧三条弯管通向三个气缸，进气门打开时空气才能继续进入。',[1650-29.5*d,525,168],[914,711,328])
  C(runners,Z,37,323,carbon)
  R(runners,[154,0,0],7,40,13,steel)
  C(runners,[158,0,0],36,7,iron)
  path(runners,[[-161,0,0],[-197,0,-5],[-203,11,-66],[-203,55,-149],[-184+29.5*d,65,-168]],27,carbon,15)
  for(let i=-1;i<=1;i++){
   path(runners,[[i*118,0,11],[i*118,0,64],[i*118,-11,80],[i*118,-44,77],[i*118,-71,77]],22,iron,14)
   R(runners,[i*118,-65,77*d],20,28,8,alloy,'y')
   R(runners,[i*118+34,0,0],35,40,5,steel)
  }
  const down=twin('downpipe','涡轮出口排气管','Turbine outlet',102,'废气做完推动涡轮的功，仍然携带热量。这段耐热弯管把它引向三元催化器。',[1850,265,415],[1311,-479,803],'turbo')
  path(down,[[0,0,0],[52,0,0],[101,0,-13],[120,1,-47]],26,titanium,16)
  R(down,[8,0,0],24,34,10,steel);R(down,[120,1,-45*d],24,31,8,silver,'z')
  const cat=twin('cat','三元催化器','Three-way catalytic converter',102,'车刚启动时，催化器还在升温。进入合适温度、空燃比也合适时，内部涂层促进反应，减少一氧化碳、碳氢化合物和氮氧化物。',[1970,266,283],[1420,-575,564],'',true)
  R(cat,Z,50,54,119,titanium,'z',40)
  const shield=twin('exhaustShield','排气隔热板','Exhaust heat shield',104,'薄金属隔热板与高温排气壳体之间留着一层空气。顺着板边的固定点看，它保护的是周围的电线、车身和附近部件。',[1970,266,283],[1588,-819,732],'cat',true)
  // Rolled edges and embossed, multi-layer heat shielding.
  const foil=material(0xb3ada2,.69,.38);foil.side=T.DoubleSide
  const panel=M(shield,Z,new T.CylinderGeometry(.064,.064,.114,seg(36),1,true,-.42,3.75),foil,'z')
  panel.rotateY(PI)
  for(const k of [-1,1]){
   const edge=[]
   for(let j=0;j<=24;j++){
    const t=-.42+3.75*j/24
    edge.push([-64*sin(t),64*cos(t),k*57])
   }
   pipe(shield,edge,2.5,satin,24,6)
   B(shield,[25,58,k*38],[41,4,24],nickel,[0,0,-.45])
   bolt(shield,[31,59,k*38],6,'y',steel)
   R(cat,[0,0,k*43],52,55,4,weld,'z')
  }
  if(high){
   for(let j=0;j<27;j++){
    const a=-.42+3.75*j/26
    const x=-64*sin(a),y=64*cos(a)
    for(let k=-5;k<=5;k++)bar(shield,[x*.989,y*.989,k*9+j%2*4],[x*1.02,y*1.02,k*9+j%2*4],2.4,alloy,6,1.7)
   }
  }
  for(let k of [-1,1]){
   const cone=[[53,0],[54,1*k],[29,26*k],[25,26*k],[50,0]]
   lathe(cat,[0,0,k*61],k>0?cone:cone.reverse(),titanium,'z')
   tor(cat,[0,0,k*58],53,3,alloy,'z')
  }
  const substrate=twin('honeycomb','催化蜂窝载体','Catalyst monolith',102,'密集的小孔让气体接触更多催化涂层。气流穿过时发生化学反应，蜂窝本身不会转动。',[1970,266,283],[1524,-388,358],'cat')
  R(substrate,Z,47,50,111,ivory,'z')
  const face=G(substrate)
  for(let u=-5;u<=5;u++)for(let v=-5;v<=5;v++){
   const x=u*8+(v%2)*4,y=v*6.93
   if(Math.hypot(x,y)>44.3)continue
   R(face,[x,y,0],3.92,4.61,108,gold,'z',6)
  }
  for(const k of [-1,1]){
   const sensor=twin(k>0?'oxygenFront':'oxygenRear',k>0?'前氧传感器':'后氧传感器',k>0?'Upstream oxygen sensor':'Downstream oxygen sensor',102,k>0?'排气进入催化器前，前氧传感器先测含氧状态。发动机控制器利用信号修正喷油量。':'后氧传感器位于催化器下游。控制器结合上下游信号和工况评估排气净化状态。',[1988,288,283+k*72],[1565,-337,552+k*111],'cat')
   sensor.rotation.z=-.43
   C(sensor,Z,7,46,satin,'y');bolt(sensor,[0,14,0],13,'y',steel)
   C(sensor,[0,28,0],8,21,ivory,'y')
   path(sensor,[[0,38,0],[0,59,0],[-6,94,k*22],[-35,113,k*55],[-83,122,k*47],[-124,117,k*26]],3,k>0?blue:carbon)
   for(let j=0;j<4;j++)R(sensor,[0,5*j-6,0],6.8,8,2,steel,'y',12)
   B(sensor,[-133,117,k*26*d],[28,17,14],carbon)
   B(sensor,[-139,126,k*26*d],[13,4,9],steel)
   C(sensor,[0,40,0],5,8,rubber,'y')
  }
  const out=twin('linkPipe','消声器连接管','Silencer connection pipes',104,'跟着催化器出口的管路进入横向消声器。再看另一根弯管，它把废气引向后保险杠处的排气出口。',[2047,326,0],[1542,-648,487],'muffler')
  path(out,[[-77,-60,198],[-77,-60,162],[-56,-39,163],[0,-30,189]],23,titanium,16)
  path(out,[[0,28,180],[0,28,258],[-16,45,326],[-128,54,382],[-198,54,432],[-203,54,476],[-185,54,494],[-170,54,494]],27,titanium,16)
  R(out,[-184,54,494*d],25,32,11,silver)
  const clamp=twin('exhaustClamp','排气管卡箍','Exhaust coupling clamp',104,'环形钢带抱住相邻的管口，螺栓收紧后把两侧接口压在一起。先找接缝，再找钢带开口旁的横向螺栓。',[2047,354,228],[1745,-853,509],'linkPipe')
  R(clamp,Z,27,30,39,satin,'z')
  for(let i of [-1,1]){
   tor(clamp,[0,0,i*15],30,1.8,steel,'z',32)
   for(let j of [-1,1])C(clamp,[31,i*8,j*11],5,11,satin,'z',12)
   C(clamp,[31,0,i*11],3,35,iron,'y')
   bolt(clamp,[31,16,i*11],5,'y',silver)
   tor(out,[0,28,d*(217+i*28)],27,1.4,weld,'z')
  }
  const flap=twin('exhaustFlap','排气阀与执行器','Exhaust flap',105,'小电机改变管内阀片角度，让部分废气选择不同的消声路径。排气音色因此也会变化，开度取决于工况。',[1919,380,382],[1666,-623,829],'linkPipe')
  B(flap,[0,43,0],[46,27,34],carbon)
  C(flap,[0,29,0],7,19,steel,'y')
  const leaf=G(flap);C(leaf,Z,23,2.6,gold,'z')
  tick(s=>leaf.rotation.y=d*(-.98+s.throttle*1.32))
 }
 const throat=A('throttle','电子节气门','Electronic throttle',98,'踩下加速踏板，控制器会协调节气门开度和增压压力。看这块圆形蝶板，转过角度后，留给空气的通道变大。',[1482,590,0],[503,798,0])
 R(throat,Z,36,43,68,alloy)
 for(let i of [-1,1])R(throat,[i*30,0,0],36,49,8,satin)
 B(throat,[0,-53,0],[56,35,59],carbon)
 const disc=G(throat)
 C(disc,Z,35.7,3,gold);C(disc,Z,4,87,steel,'y')
 tick(s=>disc.rotation.y=.08+s.throttle*1.41)
 const muffler=A('muffler','后消声器','Rear silencer',104,'车尾横放的金属罐主要改变排气声。内部有腔室和管道，声波在其中反射、叠加，部分频段的声音就会减弱。',[2047,326,0],[1741,-472,0],'','',true)
 // Pressed silencer halves have rounded rectangular sections with drawn ends.
 const circleN=high?54:26
 const section=(x,y)=>Array.from({length:circleN},(_,j)=>{
  const s=t=>Math.sign(t)*Math.abs(t)**.61,a=tau*j/circleN
  return [x*s(cos(a)),y*s(sin(a))]
 })
 const walls=[],index=[]
 const outline=[[-186,.69],[-184,.77],[-176,.91],[-164,.99],[-158,1],[-151,1],[-148,1.018],[-142,1.018],[-138,1],[138,1],[142,1.018],[148,1.018],[151,1],[158,1],[164,.99],[176,.91],[184,.77],[186,.69]]
 for(let i=0;i<outline.length;i++){
  const [z,k]=outline[i]
  for(const [x,y] of section(83*k,98*k))walls.push(.001*x,.001*y,.001*z)
  for(let j=0;i>0&&j<circleN;j++){
   const a=(i-1)*circleN+j,b=(i-1)*circleN+(j+1)%circleN
   index.push(a,b,a+circleN,b,b+circleN,a+circleN)
  }
 }
 const boxShell=new T.BufferGeometry()
 boxShell.setAttribute('position',new T.Float32BufferAttribute(walls,3))
 boxShell.setIndex(index);boxShell.computeVertexNormals()
 M(muffler,Z,boxShell,nickel)
 for(const i of [-1,1]){
  prof(muffler,[0,0,184*i],section(58,68),5,nickel,'z',1,[[0,28,23],[0,-28,21]])
  for(const k of [-1,1])tor(muffler,[0,k*28,186*i],k>0?27:23,2,weld,'z')
  for(let j=0;j<6;j++){
   const rib=[],z=(j-2.5)*39
   for(let k=0;k<=20;k++){
    const t=k/20*PI
    rib.push([83*Math.sign(cos(t))*Math.abs(cos(t))**.61,i*(29+69*sin(t)**.49),z])
   }
   pipe(muffler,rib,4,nickel,25,7)
  }
 }
 const chamber=A('baffle','消声隔板与通道','Silencer chambers',102,'打开外壳看隔板怎样分成几个腔室。废气通过管道向外流，声波还会进入周围腔体，二者的路径并不完全相同。',[2047,326,0],[1722,-777,0],'muffler')
 for(let i of [-1,1]){
  R(chamber,[0,29*i,0],21,25,372,steel,'z')
  prof(chamber,[0,0,79*i],section(80,95),4,alloy,'z',.5,[[0,-29,25],[0,29,25]])
  if(high)for(let n=0;n<12;n++)for(let j=0;j<9;j++){
   const t=n*tau/12
   bar(chamber,[24.8*cos(t),29*i+24.8*sin(t),16*(j-4)],[25.4*cos(t),29*i+25.4*sin(t),16*(j-4)],2.2,graphite,6)
  }
 }
 for(const root of roots)batch(root)
}
