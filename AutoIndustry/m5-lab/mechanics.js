// Metres. +X points to the boot, +Y up, +Z toward the left seat.
import * as T from 'three'
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js'
export const V=(...a)=>new T.Vector3(...a),pi=Math.PI,tau=2*pi
export const clip=(v,low=0,high=1)=>Math.max(low,Math.min(high,v))
export const lerp=(a,b,t)=>a+(b-a)*t
export const sideName=d=>d>0?'左':'右'
export const wheelName=(front,d)=>sideName(d)+(front?'前':'后')
export const wheel=(front,d)=>[front?-1.491:1.491,front?.3513:.3553,d*(front?.813:.7975)]
export const gears=[0,5,3.2,2.143,1.720,1.313,1,.823,.640]
export const firing=[1,5,4,8,6,3,7,2]
export const stations=[-1.596,-1.498,-1.4,-1.302]
export const crankY=.425, radius=.04415, rodLength=.144
export const cylinderX=i=>stations[(i-1)%4]+(i<=4?-.011:.011)
export const phaseRad=i=>firing.indexOf(i)*pi/2
export function slider(theta){
 const p=radius*Math.sin(theta)
 return radius*Math.cos(theta)+Math.sqrt(rodLength*rodLength-p*p)
}
export const pistonTravel=theta=>radius+rodLength-slider(theta)
export const book=Object.create(null)
// id | Chinese | English | function | optional parent | optional lesson
export function define(sys,lesson,parent,rows){
 for(const row of rows.trim().split('\n')){
  const [id,name,en,what,p=parent,l=lesson]=row.trim().split('|')
  if(!name||!en||!what||book[id])throw Error('部件表编号异常 '+id)
  book[id]={id,sys,name,en,what,parent:p||null,lesson:l}
 }
}
export function tools(detail){
 const palette={
  alloy:[0xc7cbd0,.7,.28], steel:[0x778592,.68,.33], machined:[0xdfe4ea,.85,.174], dark:[0x353f49,.55,.37],
  iron:[0x4d535c,.7,.44], cast:[0x8a949a,.55,.52], plastic:[0x202932,.09,.49],black:[0x10161c,.04,.51],
  rubber:[0x181d20,.025,.78],grey:[0x4f5a66,.21,.52],warm:[0xd6642f,.43,.36],red:[0xbb211d,.43,.31],
  gold:[0xc99543,.65,.25],brass:[0xbf8241,.69,.31],blue:[0x046ac2,.5,.27],cool:[0x278faf,.29,.36],
  mBlue:[0x103980,.52,.23],navy:[0x102847,.5,.33],tan:[0x8e5336,.03,.67],foam:[0xbbbbb4,.17,.61],
  zinc:[0xb3b0a9,.53,.33],copper:[0xbf6637,.75,.31],bronze:[0x836452,.68,.4],ceramic:[0xe3ded1,.18,.44],
  ice:[0x56bad8,.14,.24],yellow:[0xf4b72d,.21,.38],em:[0xe3f2ff,.15,.28],glass:[0x7594a7,.35,.19,.29]
 }
 const colors={},geo=new Map()
 for(const [k,[color,metalness,roughness,opacity=1]] of Object.entries(palette)){
  const m=colors[k]=new T.MeshStandardMaterial({color,metalness,roughness,opacity,side:T.DoubleSide,transparent:opacity<1,depthWrite:opacity===1})
  m.name=k
 }
 const geometry=(name,f)=>{if(!geo.has(name))geo.set(name,f());return geo.get(name)}
 const put=(p,o,a=[0,0,0])=>{o.position.set(...a);p.add(o);return o}
 const G=(p,a)=>put(p,new T.Group(),a)
 function mesh(p,g,a,m='steel'){
  const mat=typeof m==='string'?colors[m]:m
  if(!mat)throw Error('材质不存在 '+m)
  return put(p,new T.Mesh(g,mat),a)
 }
 function B(g,a,size,m='steel',r=0){
  if(r && detail && Math.min(...size)>.003){
   let b=Math.min(...size)*.49
   return mesh(g,geometry('b'+size+'/'+r,()=>new RoundedBoxGeometry(...size,1,Math.min(b,r))),a,m)
  }
  const o=mesh(g,geometry('box',()=>new T.BoxGeometry(1,1,1)),a,m);o.scale.set(...size);return o
 }
 function C(p,a,r,l,m='steel',dir='x',seg=detail?28:14,r2=r){
  const s=geometry('c'+seg+'/'+(r2/r),()=>new T.CylinderGeometry(1,r2/r,1,seg,1,false))
  const obj=mesh(p,s,a,m)
  obj.scale.set(r,l,r)
  if(dir==='x')obj.rotation.z=-pi/2
  if(dir==='z')obj.rotation.x=pi/2
  return obj
 }
 function R(p,a,r,t,m='steel',axis='x',seg=detail?36:18,th=detail?9:5){
  const o=mesh(p,geometry('r'+[r,t,seg,th],()=>new T.TorusGeometry(r,t,th,seg)),a,m)
  if(axis==='x')o.rotation.y=pi/2
  if(axis==='y')o.rotation.x=-pi/2
  return o
 }
 function ring(p,a,out,inside,width,m='steel',dir='x',seg=detail?40:22){
  const b=width/2
  const shape=[new T.Vector2(inside,-b),new T.Vector2(out,-b),new T.Vector2(out,b),new T.Vector2(inside,b),new T.Vector2(inside,-b)]
  const o=mesh(p,geometry('ann'+[out,inside,width,seg],()=>new T.LatheGeometry(shape,seg)),a,m)
  if(dir==='x')o.rotation.z=-pi/2
  if(dir==='z')o.rotation.x=pi/2
  return o
 }
 const up=V(0,1,0),v=V(),w=V()
 function join(o,a,b){
  v.set(...a);w.set(...b);o.position.copy(v).lerp(w,.5);w.sub(v)
  o.scale.y=Math.max(.00001,w.length())
  o.quaternion.setFromUnitVectors(up,w.normalize());return o
 }
 function L(p,a,b,r,m='steel',seg=detail?14:8){return join(C(p,[0,0,0],r,1,m,'y',seg),a,b)}
 function hose(p,points,r,m='rubber',smooth=.34){
  const path=new T.CatmullRomCurve3(points.map(a=>V(...a)),false,'catmullrom',smooth)
  const n=Math.max(8,(points.length-1)*(detail?6:3))
  return mesh(p,new T.TubeGeometry(path,n,r,detail?10:6,false),[0,0,0],m)
 }
 function loop(p,path,r,m='rubber',n=detail?60:32){
  const spline=new T.CatmullRomCurve3(path.map(a=>V(...a)),true)
  return mesh(p,new T.TubeGeometry(spline,n,r,detail?8:4,true),[0,0,0],m)
 }
 function spring(p,a,r,length,wire,turns,m='dark'){
  const points=[]
  for(let i=0;i<=turns*10;i++){
   let phi=i*tau/10
   points.push(V(r*Math.cos(phi),length*(i/turns/10-.5),r*Math.sin(phi)))
  }
  return mesh(p,geometry('spiral'+[r,length,wire,turns],()=>new T.TubeGeometry(new T.CatmullRomCurve3(points),turns*(detail?16:9),wire,detail?8:5)),a,m)
 }
 function cog(p,a,r,w,n,m='steel',inner=false,axis='x'){
  const o=G(p,a)
  if(axis==='z')o.rotation.y=pi*.5
  if(axis==='y')o.rotation.z=-pi*.5
  ring(o,[0,0,0],r,inner?r*.91:r*.4,w,m,'x',Math.max(20,n))
  const height=r*.07,step=tau/n
  for(let i=0;i<n;i++){
   let b=i*step,t=inner?r*.89:r*1.019
   B(o,[0,t*Math.cos(b),t*Math.sin(b)],[w*.992,height,r*step*.51],m).rotation.x=b
  }
  weld(o)
  return o
 }
 // Collapse repeated fixed details inside one selectable component. Keep independent motion on parent groups.
 function weld(g){
  const sets=new Map()
  for(const m of g.children){
   if(!m.isMesh||m.isInstancedMesh||m.userData.moving)continue
   let key=m.material.uuid+'/'+m.geometry.uuid
   if(!sets.has(key))sets.set(key,[])
   sets.get(key).push(m)
  }
  for(const a of sets.values()){
   if(a.length<5)continue
   const obj=new T.InstancedMesh(a[0].geometry,a[0].material,a.length)
   a.forEach((m,i)=>{m.updateMatrix();obj.setMatrixAt(i,m.matrix);g.remove(m)})
   obj.computeBoundingSphere();g.add(obj)
  }
 }
 return {G,B,C,L,R,ring,join,hose,loop,spring,cog,mesh,weld,colors}
}
