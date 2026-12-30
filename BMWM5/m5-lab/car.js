import * as T from 'three'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {book,V,pi,clip,tools,gears,phaseRad,firing} from './mechanics.js'
import {exterior,refineShell} from './shell.js'
import {loadShell} from './delivery.js'
import {engine} from './engine.js'
import {driveline} from './drive.js'
import {runningGear} from './chassis.js'
import {equipment} from './systems.js'
import {amenities} from './amenities.js'
import {scenes} from './lessons.js'
export {V,clip,pi as PI}
const dim={hood:[-1.059,1.47,0],hoodLiner:[-.94,1.09,0],noseBadge:[-1.42,1.923,0],roof:[0,1.8,0],windscreen:[-.52,1.16,0],backlight:[.7,1.36,0],door:[-.17,.42,1.48],window:[-.10,1.18,1.52],doorGrip:[-.246,.35,1.81],bumperF:[-1.85,.12,0],bumperR:[1.78,.19,0],lip:[1.47,1.61,0],deck:[1.19,1.16,0],fender:[-.98,.68,1.13],quarter:[.89,.68,1.17],lightLens:[-1.62,1,.79],tailFace:[1.76,.84,.39],bellyPan:[0,-1.35,0],engine:[-.24,.66,0],floor:[0,-1,0]}
function offset(u){
 const {id,c,sys,side,front,slot}=u
 const s=side||Math.sign(c.z)||1,f=front==null?Math.sign(c.x):front?-1:1
 if(dim[id]){const [x,y,z]=dim[id];return V(x+(id==='door'&&front===false?.53:0),y,z*s)}
 const n=[...id].reduce((a,b)=>((a*31+b.charCodeAt(0))%809),0),a=(n+slot*.27)*2.39996
 if(id==='rim')return V(f*.26,.06,s*1.41)
 if(id==='tire')return V(f*.09,-.31,s*1.91)
 if(u.motion==='wheel')return V(f*.414+.18*Math.sin(a),.45*Math.cos(a),s*(1.8+.41*Math.sin(a)))
 if(u.motion==='door')return V(front===false?.32:-.32,.46+.48*Math.sin(a),s*(1.31+.295*Math.cos(a)))
 if(sys==='engine')return V(-.16+.39*Math.cos(a)+(c.x+1.45)*.92,.67+(c.y-.54)*2.71+.22*Math.sin(a),c.z*2.06+.22*s)
 if(sys==='cabin')return V(c.x*.487+.315*Math.sin(a),.724+.803*Math.cos(a),c.z*1.4)
 if(sys==='chassis'||sys==='control')return V(.46*f+.16*Math.cos(a),-.34+.45*Math.cos(a),s*(.74+.38*Math.sin(a)))
 if(sys==='drive')return V(c.x*.35+.16*Math.sin(a),-.55+.28*Math.cos(a),c.z*1.12+.49*Math.sin(a))
 return V(c.x*.574+.312*Math.sin(a),(c.y-.3)*.93+.38*Math.cos(a),c.z*1.36+.19*Math.sin(a))
}
export async function createCar(detail=1,automatic=false){
 const root=new T.Group(),by=Object.create(null),units=[],ticks=[],meshes=[],paints=[],bulbs=[]
 const tick=f=>ticks.push(f)
 function node(id,place,base=[0,0,0],opt={}){
  const data=book[id]
  if(!data)throw Error('未登记的零件 '+id)
  const p=by[id]??=( {...data,units:[],kids:[],page:scenes[data.lesson]?.short||'结构'} )
  const g=new T.Group(),u={...opt,id,sys:data.sys,place,base:V(...base),g,no:units.length,slot:p.units.length}
  g.position.copy(u.base);g.name=id+'@'+place;root.add(g);units.push(u);p.units.push(u)
  return g
 }
 const api={node,tick,detail,paints,bulbs,...tools(detail)}
 const {scene,upgrade}=await loadShell(new GLTFLoader(),detail,automatic)
 const shell=exterior(api,scene)
 engine(api);driveline(api);runningGear(api);equipment(api);amenities(api)
 for(const p of Object.values(by)){
  if(p.parent&&!by[p.parent])throw Error('上级零件缺失 '+p.id+' / '+p.parent)
  if(p.parent)by[p.parent].kids.push(p.id)
 }
 // The rest pose is calculated before measuring bounds, including moving mechanisms.
 for(const cb of ticks)cb(state(null,0,{}))
 root.updateMatrixWorld(true)
 for(const u of units){
  const {g}=u
  u.box=new T.Box3().setFromObject(g,true);u.c=u.box.getCenter(V());u.size=u.box.getSize(V())
  u.anchor=g.worldToLocal(u.c.clone())
  if(u.id==='lip')u.anchor=g.worldToLocal(V(2.512,1.068,.478))
  u.delta=u.delta?V(...u.delta):offset(u)
  u.parts=[]
  g.traverse(m=>{if(!m.isMesh)return;m.userData={unit:u,mat:m.material,rest:m.matrixWorld.clone()};meshes.push(m);u.parts.push(m)})
  if(!u.parts.length||u.box.isEmpty()||!Number.isFinite(u.size.length()))throw Error('零件几何异常 '+u.id)
 }
 function members(id,set=new Set()){
  if(!by[id]||set.has(id))return set
  set.add(id)
  for(const sub of by[id].kids)members(sub,set)
  return set
 }
 function animate(s){
  for(const u of units)u.g.position.copy(u.base)
  for(const f of ticks)f(s)
  if(s.spread)for(const u of units)u.g.position.addScaledVector(u.shift||u.delta,s.spread)
  for(const {mat,id,side} of bulbs){
   const brake=id==='stopLight'||id==='stopCenter',tail=id.startsWith('tail')
   const signal=id==='turnLamp'||id==='mirrorIndicator'||id==='rearSignal'
   const on=signal?s.signal&&side>0&&s.time%1<.55?3.8:0:brake?s.brake>.06?3.4:0:tail?s.lights?.91:0:s.lights?id==='projector'?s.high?9:4.8:1.6:0
   mat.emissive.setHex(brake||tail?0xff0e05:signal?0xff7406:0xd1eaff)
   mat.emissiveIntensity=on
  }
 }
 const refine=upgrade&&async function(){
  const full=await upgrade()
  refineShell(shell,full)
  // Use rest-space dimensions even if the driver is currently moving a part.
  for(const u of new Set(shell.map(m=>m.userData.unit))){
   u.box.makeEmpty()
   for(const m of u.parts){
    if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
    u.box.union(m.geometry.boundingBox.clone().applyMatrix4(m.userData.rest))
   }
   u.box.getCenter(u.c);u.box.getSize(u.size)
   if(u.id!=='lip')u.anchor.copy(u.c).sub(u.base)
   u.delta=offset(u)
  }
 }
 return {root,units,by,meshes,members,animate,paints,bulbs,refine}
}
export function state(scene,t=0,u={}){
 const road=u.road,k=scene,n=scenes[k]?.steps.length||3,step=Math.min(n-1,Math.floor(n*t))
 const time=t*(k==='v8'?12:14),wave=Math.sin(t*pi),pulse=a=>Math.exp(-Math.pow((t-a)/.104,2))
 let w=0,steer=0,brake=u.testBrake?1:0,pedal=0,gear=1,shift=clip((t-.33)*3),drive=u.drive||'4WD'
 if(k==='steer')steer=u.steer==null?.438*Math.sin(t*2*pi):u.steer*.006
 if(k==='wet'||k==='diff')steer=.287*wave
 if(['drive','diff','steer','wet','boost','shift','bump','brake','exhaust','aero'].includes(k))w=17*(k==='brake'||k==='wet'?Math.min(.63,t)-Math.max(0,Math.min(.29,t-.31))**2/.64:t)
 if(k==='brake'||k==='wet')brake=clip((t-.325)*5.7)*(k==='wet'?.79+.15*Math.cos(time*16):1)
 if(k==='lights')brake=step===1?1:0
 if(['shift','boost','drive','exhaust','diff'].includes(k))pedal=wave
 if(k==='shift'){
  gear=u.gear||Math.min(3,1+Math.floor(t*3))
  if(u.gear!=null)shift=u.gear>1?1:0
 }
 if(k==='drive'&&!u.drive)drive=['4WD','4WD Sport','2WD'][step]||'4WD'
 let lift=(f,d)=>k==='bump'?(f?1:.72)*(.079*pulse(f?.31:.645)-.018*pulse(f?.55:.87)):0
 if(road){w=road.w;steer=road.turn;brake=road.braking?1:0;gear=road.gear;pedal=road.accel}
 const angle=d=>Math.atan2(Math.tan(steer),1-d*.813*Math.tan(steer)/2.982)
 const spin=(f,d)=>road?(w-d*road.diff)*(f?.3553/.3513:1):w*(f?.3553/.3513:1)*(1-d*(f?.813:.7975)*Math.tan(steer)/2.982)
 const crank=road?road.engine:k==='v8'?(u.phase??t)*4*pi:k==='start'?Math.max(0,t-.235)*28*pi:k==='shift'?t*32*(u.inputRpm||3000)/3000:time*5
 const running=!!road||!!k&&!['lights','seat','open','aero'].includes(k)&&(k!=='start'||t>.225)
 const transIn=dt=>dt*32*(u.inputRpm||3000)/3000-Math.min(.19,dt)*2
 const transOut=k!=='shift'?w*3.15:u.gear?transIn(t)/gears[gear]:
  [1,2,3].reduce((a,g)=>a+(transIn(Math.min(t,g/3))-transIn(Math.min(t,(g-1)/3)))/gears[g],0)
 if(k==='shift')w=transOut/3.15
 const stage=k==='open'
 return {time:road?.time??time,t,speed:road?.speed??0,inDrive:!!road,drive,crank,inputRpm:u.inputRpm||3000,gear,transOut,ratio:gears[gear],shift,throttle:pedal,brake,steer,lift,spin,angle,wheel:w,running,
  lights:u.lights||k==='lights',signal:k==='lights'&&step===2,high:u.high,ac:k==='ac',heat:k==='heat'||k==='exhaust'?t:0,
  spread:0,park:u.park?1:0,scene:k||'',hand:steer*(14.3-3.5*Math.abs(steer)),
  door:u.door?1:stage?clip((t-.301)*9):0,rearDoor:u.rearDoor?1:stage?clip((t-.356)*9):0,
  hood:u.hood?1:stage?clip(t*6):0,window:u.window?1:0,trunk:u.trunk?1:stage?clip((t-.535)*9):0,
  flap:u.flap?1:k==='exhaust'?clip((t-.48)*3.9):0}
}
