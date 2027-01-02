import * as T from 'three'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {loadShell} from './delivery.js'
import {front} from './front.js'
import {chassis} from './chassis.js'
import {power} from './power.js'
import {scenes} from './lessons.js'
export const V=(...x)=>new T.Vector3(...x), PI=Math.PI,clip=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const family={
 hood:'crest',door:'doorGrip window windowSeal mirror mirrorTrim mirrorStem mirrorGlass doorCard doorRest insideGrip doorPocket windowSwitch doorSpeaker doorHinge doorBeam doorLatch regulator windowMotor woofer',lampLens:'lampHousing projector projectorCup dayLightCup dayLight frontSignal lampBezel',tailBar:'stopLight tailCasing reflector stopCenter',frontBumper:'intakeMesh airInlet airSlat marker',deck:'deckSlats spoiler spoilerArm',rim:'wheelCap wheelBolt wheelCrest valveStem tire tpms',battery:'fuseBox mainWire',radiator:'fan supply returnPipe tankCool thermostat',compressor:'acLines condenser expansion climate blower evap heater duct',brakePedal:'booster master brakeLine abs',steeringWheel:'wheelAirbag wheelHorn handCrest wheelSpoke wheelKey paddle driveMode',dash:'dashTrim cluster pcm dashSwitch passengerBox passengerCup vent switchKey',cluster:'tach tachNeedle',console:'pdkSelector parkSwitch climatePanel mediaKnob centralCup armrest',caliper:'rotor pad padBack pistonBrake',steerRack:'eps tieRod steerShaft rackBar',turbo:'impeller turbine wastegate',seatBase:'seatBack seatHead seatBolster seatTrack seatHeater seatControl buckle belt'
}
// The shell stores vertices in car coordinates. Shade those rest positions so
// the same pattern stays on the part as it moves or swaps to its fine geometry.
const rubber=/* glsl */`
 bool frontTire=grainPoint.x<0.;
 vec2 axle=frontTire?vec2(-1.225,.33975):vec2(1.225,.3582);
 vec2 local=grainPoint.xy-axle;
 float radius=length(local), width=abs(grainPoint.z)-(frontTire?.7945:.7785);
 float crown=axle.y-radius;
 float radiusAtLabel=frontTire?.292:.307;
 float theta=atan(local.x*sign(grainPoint.z),local.y)/6.2831853;
 float lateral=abs(width)/(frontTire?.0925:.1225);
 float turn=theta*62.+.36*lateral+.18*step(0.,width);
 float grooves=abs(fract(turn)-.5);
 float clarity=1.-smoothstep(.002,.009,length(fwidth(grainPoint)));
 float edge=(1.-smoothstep(.03,.105,grooves))*smoothstep(.1,.3,lateral);
 float cuts=edge*(1.-smoothstep(.001,.009,crown))*clarity;
 float band=radius-radiusAtLabel;
 float side=step(.1,width)*(1.-smoothstep(.02,.027,abs(band)));
 float ridge=1.-smoothstep(.00035,.00165,abs(abs(band)-.019));
 float relief=side*ridge*.54;
 diffuseColor.rgb*=1.+relief-.74*cuts;
 roughnessFactor+=.12*cuts-.22*relief;
`
const upholstery=/* glsl */`
 vec2 panel=vec2(grainPoint.x+grainPoint.y,grainPoint.z)/.005;
 panel.y+=.5*mod(floor(panel.x),2.);
 float hole=1.-smoothstep(.125,.24,length(fract(panel)-.5));
 float fabric=1.-smoothstep(.001,.0038,length(fwidth(grainPoint)));
 diffuseColor.rgb*=1.-.81*hole*fabric;
 roughnessFactor+=.11*hole*fabric;
`
function grain(mat,kind){
 mat.customProgramCacheKey=()=>kind
 mat.onBeforeCompile=shader=>{
  const tire=kind==='tyre'
  shader.vertexShader='varying vec3 grainPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n grainPoint=position;')
  shader.fragmentShader='varying vec3 grainPoint;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   vec3 cells=fract(floor(grainPoint*741.)*.1031);
   cells+=dot(cells,cells.yxz+33.33);
   float fleck=fract((cells.x+cells.y)*cells.z)-.5;
   float sharp=1.-smoothstep(.00055,.0025,length(fwidth(grainPoint)));
   roughnessFactor+=fleck*.32*sharp;
   diffuseColor.rgb*=1.+fleck*.38*sharp;
  `+(tire?rubber:kind==='seatPanel'?upholstery:''))
 }
}
const aliases={}

for(let [k,v] of Object.entries(family))for(let id of v.split(' '))aliases[id]=k
export const airColors=[0xe97027,0x1c99d8]
export async function createCar(detail=1,automatic=true){
 const root=new T.Group(),units=[],by={},ticks=[],meshes=[],bulbs=[],paints=[],index=new Map()
 function part(id,sys,name,what,page,pos,delta,opt={}){
  if(!by[id])by[id]={id,sys,name,what,page,units:[],en:opt.en||'',parent:opt.parent||aliases[id]}
  const g=new T.Group(),u={id,sys,...opt,g,base:V(...pos),delta:V(...delta),no:units.length,slot:by[id].units.length}
  g.position.copy(u.base);root.add(g);by[id].units.push(u);units.push(u);index.set(g,u);return g
 }
 const tick=f=>ticks.push(f),api={part,tick,detail}
 const [{scene:glb,upgrade},info]=await Promise.all([
  loadShell(new GLTFLoader(),detail,automatic),
  globalThis.pola911Offline?.info || fetch('./911.json').then(r=>r.json())
 ])
 const shell=new Map()
 const groups={}
 glb.scene.updateMatrixWorld(true)
 glb.scene.traverse(m=>{
  if(!m.isMesh)return
  const d=info[m.name]
  if(!d)throw Error('未知车身网格 '+m.name)
  const {id,sys,place,side,front:F,pivot,motion}=d,k=id+'@'+place
  let group=groups[k]
  if(!group){
   group=groups[k]=part(id,sys,d.name,d.what,d.page,pivot||[0,0,0],[0,0,0],{place,side,front:F,motion,outer:true,en:d.en||''})
   const a=new T.Group();group.add(a)
   tick(s=>{
    if(motion==='wheel'){group.position.y+=s.lift(F,side);group.rotation.y=F?s.angle(side):0;a.rotation.z=s.spin(F,side)}
    if(motion==='door'){group.rotation.y=-side*s.door*1.02;if(id==='window')a.position.y=-s.door*.019-s.window*.293}
    if(motion==='hood')group.rotation.z=-s.hood*.981
    if(motion==='trunk')group.rotation.z=s.trunk*.782
    if(motion==='spoiler'){group.position.y+=s.spoiler*.096;group.position.x+=s.spoiler*.063;group.rotation.z=.144*s.spoiler}
    if(motion==='tach')group.rotation.x=s.running?-(.51+1.91*s.throttle):0; if(motion==='hand'){group.quaternion.setFromAxisAngle(V(.96639,.25708,0).normalize(),s.hand)}
   })
  }
  let mat=m.material,kind=mat.name
  if(id==='underCover')mat=new T.MeshStandardMaterial({color:0x16181a,metalness:.04,roughness:.89,side:T.DoubleSide})
  if(kind==='paint'){
   mat=new T.MeshPhysicalMaterial({color:0x114d40,metalness:.592,roughness:.206,clearcoat:1,clearcoatRoughness:.082,envMapIntensity:1,side:T.DoubleSide})
   mat.name='paint'
   paints.push(mat)
  }else if(kind==='smoke'||kind==='glass'){
   mat=mat.clone();mat.opacity=kind==='glass'?.19:.57;mat.transparent=true;mat.roughness=.106;mat.color.set(kind==='glass'?0xc7d8dc:0x304051);mat.depthWrite=false;mat.side=T.FrontSide
  }else if(kind==='tyre'){mat.roughness=.676;mat.color.set(0x202226)}
  else if(kind==='alloy'){mat.color.set(0xc2c7cc);mat.metalness=.73;mat.roughness=.245}
  if(kind==='tyre')mat.color.setHex(0x3b3e42)
  if(['leather','suede','tyre','seam','seatPanel','seatHide','hide'].includes(kind)){
   mat.roughness=kind==='tyre'?.76:kind==='suede'?.86:.61;mat.metalness=.042
   if(detail&&kind!=='seam')grain(mat,kind)
  }
  if(kind==='display'||kind==='dial'){mat.emissiveMap=mat.map;mat.emissive.set(0xc9d8f2);mat.emissiveIntensity=kind==='display'?.59:.28}
  if(/LED/.test(kind)||['tailBar','stopCenter','stopLight','projector','dayLight','frontSignal'].includes(id)){
   mat=mat.clone();bulbs.push({mat,kind,id,side})
  }
  const child=new T.Mesh(m.geometry,mat)
  if(upgrade)shell.set(m.name,child)
  child.applyMatrix4(m.matrixWorld);child.position.sub(group.position);group.children[0].add(child)
 })
 front(api);power(api);chassis(api)
 root.updateMatrixWorld(true)
 for(const p of Object.values(by)){
  if(!by[p.parent])p.parent=null
  p.kids=Object.keys(by).filter(k=>by[k].parent===p.id)
 }
 for(const u of units){
  const {id,g,side:d,front:f,slot}=u
  u.box=new T.Box3().setFromObject(g,true)
  u.c=u.box.getCenter(V());u.size=u.box.getSize(V())
  const side=d||Math.sign(u.c.z)||1,fore=f==null?Math.sign(u.c.x):f?-1:1
  u.parts=[]
  g.traverse(o=>{
   if(!o.isMesh)return
   o.userData={unit:u,mat:o.material}
   if(u.outer&&upgrade)o.userData.rest=o.matrixWorld.clone()
   meshes.push(o);u.parts.push(o)
  })
  if(id==='woofer'){
   const hinge=V(-.65384,.681134,.8078*side)
   tick(s=>{u.g.rotation.y=-side*s.door*1.02;u.g.position.sub(hinge).applyAxisAngle(V(0,1,0),u.g.rotation.y).add(hinge)})
  }
  if(u.outer){
   const dist={hood:[-.82,1.39,0],crest:[-1.1,1.81,0],roof:[0,1.906,0],windscreen:[-.52,1.16,0],rearGlass:[.73,1.12,0],door:[-.225,.492,1.434],window:[-.21,1.132,1.464],doorGrip:[-.095,.417,1.811],frontBumper:[-1.766,.112,0],rearBumper:[1.776,.204,0],spoiler:[1.425,1.428,0],deck:[1.423,.943,0],fender:[-.935,.614,1.091],quarter:[.78,.645,1.098],rim:[fore*.235,.042,1.386],tire:[fore*.097,-.184,1.91],lampLens:[-1.521,.988,.804],wheelCap:[fore*.578,.004,2.212],wheelCrest:[fore*.737,.046,2.54],tailBar:[1.784,.712,0],underCover:[0,-1.271,0]}[id]
   let j=Object.keys(by).indexOf(id),a=j*2.4
   if(dist)u.delta.set(dist[0],dist[1],side*dist[2])
   else if(u.motion==='wheel')u.delta.set(fore*.41+.072*Math.sin(a),.281*Math.cos(a),side*2.08)
   else if(u.sys==='cabin')u.delta.set(u.c.x*.484+.35*Math.sin(a),.632+.88*Math.cos(a),u.c.z*1.7)
   else if(u.sys==='electric')u.delta.set(fore*(1.143+.335*Math.cos(a)),.497+.36*Math.sin(a),side*(.395+.26*Math.cos(a)))
   else u.delta.set(u.c.x*.544+.28*Math.sin(a),.643+.375*Math.cos(a),u.c.z*1.52)
  }
 }
 function members(id,set=new Set()){
  if(!by[id]||set.has(id))return set
  set.add(id)
  for(const k of by[id].kids)members(k,set)
  return set
 }
 function animate(s){
  for(const u of units)u.g.position.copy(u.base).addScaledVector(u.shift||u.delta,s.spread)
  for(const f of ticks)f(s)
  for(const {mat,kind,id,side} of bulbs){
   const stop=['stopLight','stopCenter'].includes(id)||kind==='brakeLED',sig=kind==='amberLED'||id==='frontSignal'||id==='stopLight'&&s.signal&&side>0,tail=id==='tailBar'||stop
   const on=sig?s.signal&&side>0&&s.time%1<.52?3.6:0:stop&&s.brake>.06?s.brake*4:id==='stopCenter'?0:s.lights?(tail?.48:s.high?7.6:3.23):s.running&&(kind==='dayLED'||id==='dayLight')?1.54:0
   mat.emissive.setHex(sig?0xff6504:tail?0xf00203:0xe1f2ff);mat.emissiveIntensity=on
  }
 }
 // Preserve every live Object3D, its rest transform and its current selection.
 // Only geometry and texture resolution change when the original GLB arrives.
 const refine=upgrade&&async function(){
  const full=await upgrade(),source=new Map()
  full.scene.traverse(m=>{if(m.isMesh)source.set(m.name,m)})
  if(source.size!==shell.size||[...shell.keys()].some(name=>!source.has(name)))
   throw Error('车身细节与当前车型不匹配')
  const oldGeometry=new Set(),oldMaps=new Set(),updated=new Set()
  for(const [name,mesh] of shell){
   const fresh=source.get(name),mat=mesh.userData.mat
   oldGeometry.add(mesh.geometry)
   mesh.geometry=fresh.geometry
   if(mat.map&&fresh.material.map&&!updated.has(mat)){
    const previous=mat.map
    mat.map=fresh.material.map
    if(mat.emissiveMap===previous)mat.emissiveMap=mat.map
    mat.needsUpdate=true
    oldMaps.add(previous);updated.add(mat)
   }
  }
  for(const g of oldGeometry)g.dispose()
  for(const map of oldMaps)map.dispose()
  // A door, wheel or panel may be in motion during refinement.
  for(const u of units)if(u.outer){
   u.box.makeEmpty()
   for(const m of u.parts){
    if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
    u.box.union(m.geometry.boundingBox.clone().applyMatrix4(m.userData.rest))
    delete m.userData.rest
   }
   u.box.getCenter(u.c);u.box.getSize(u.size)
  }
  shell.clear()
 }
 return {root,units,by,meshes,members,animate,paints,bulbs,refine}
}
export function state(scene,t=0,u={}){
 const road=u.road,k=scene,sc=scenes[k],n=sc?.steps.length||3,step=Math.min(n-1,Math.floor(t*n)),time=t*(k==='boxer'?8:12),wave=Math.sin(t*PI),pulse=z=>Math.exp(-(((t-z)/.106)**2))
 const phase=u.phase??t
 let wheel=0,steer=0,brake=0,throttle=0
 if(k==='steer')steer=u.steer!=null?u.steer*.006:.438*Math.sin(t*PI*2)
 if(k==='wet')steer=.213*wave
 if(['steer','wet','boost','shift','bump','brake','exhaust'].includes(k))wheel=({brake:1,wet:1}[k]?Math.min(.68,t)-Math.max(0,Math.min(.34,t-.34))**2/.68:t)*(k==='bump'?9:17)
 if(k==='brake'||k==='wet')brake=clip((t-(k==='brake'?.33:.7))*6)*(k==='wet'?(.78+.2*Math.cos(time*15)):1)
 if(k==='lights')brake=step===1?1:0;else if(u.testBrake)brake=1
 if(k==='boost'||k==='shift')throttle=wave
 let gear=1,shift=clip((t-.3333)*3)
 if(k==='shift'&&u.gear!=null){gear=u.gear;shift=0}
 const lift=(f,s)=>k==='bump'?(f?1:.65)*(.078*pulse(f?.32:.63)-.024*pulse(f?.55:.85))*(s<0?.55:1):0
 if(road){wheel=road.w;steer=road.turn;brake=road.braking?1:0;gear=road.gear;shift=0;throttle=road.accel}
 const angle=s=>Math.atan2(Math.tan(steer),1-s*.7945*Math.tan(steer)/2.45)
 const spin=(f,s)=>road?(wheel-s*road.diff)*(f?.3582/.33975:1):wheel*(f?.3582/.33975:1)*(1-s*(f?.7945:.7785)*Math.tan(steer)/2.45)
 const crank=road?road.engine:k==='boxer'?phase*4*PI:k==='start'?Math.max(0,t-.26)*28*PI:time*6
 let running=!!road||!!sc&&(!['lights','aero','open','seat','start'].includes(k)||k==='start'&&t>.22)
 return {high:u.high,time:road?.time??time,crank,wheel,gear,shift,throttle,brake,steer,lift,spin,angle,running,signal:k==='lights'&&step===2,lights:u.lights||k==='lights',ac:k==='ac',heat:k==='heat'||k==='exhaust'?t:0,park:u.park?1:0,spread:0,scene:k||'',hand:steer*(15-Math.abs(steer)*4.35),door:u.door?1:k==='open'?clip((t-.285)*9):0,hood:u.hood?1:k==='open'?clip(t*5):0,window:u.window?1:0,spoiler:u.spoiler?1:k==='aero'?clip((t-.26)*2.8):0,trunk:u.trunk?1:0}
}
