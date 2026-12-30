// A kit separates along its installation axes. Distances are didactic, in metres.
import {V} from './mechanics.js'

export function separate(id,active){
 const selected=active.find(u=>u.id===id),side=selected?.side||1
 for(const u of active){
  const k=u.id
  if(id==='piston'){
   const axial={piston:-.016,pistonCrown:.072,oilRing:.153,rings:.214}[k]
   if(axial!=null)u.shift=V(0,axial,side*axial).normalize().multiplyScalar(Math.abs(axial))
   else if(k==='pin'||k==='pinClip')u.shift=V(k==='pin'?-.159:-.317,-.018,0)
  }else if(id==='rod'){
   const axial={rod:0,rodCap:-.107,rodBolt:-.211,smallEnd:.077}[k]
   if(axial!=null)u.shift=V(0,axial*.707,axial*.707*side)
   else if(k==='rodBearing')u.shift=V(-.112,0,0)
  }else if(id==='turbo'){
   const vec={
    turbo:[0,-.22,0],compressorCase:[-.385,0,0],impeller:[-.15,0,0],
    turboShaft:[0,0,0],shaftBearing:[0,.152,0],turbine:[.15,0,0],turbineHousing:[.385,0,0],
    turboFeed:[-.135,-.211,.124*side],wastegate:[.326,-.17,0],wasteMotor:[.347,-.349,0]
   }[k]
   if(vec)u.shift=V(...vec)
  }else if(id==='rim'){
   const offset={tire:-.823,wheelBarrel:-.336,rim:0,rimFlange:.177,spokeTrim:.275,
    wheelBolt:.501,wheelHubCap:.613,wheelBadge:.802,valveStem:.423}[k]
   if(offset!=null)u.shift=V(.098*offset,.045*offset,side*offset)
  }else if(id==='caliper'){
   const z=Math.sign(u.c.z-u.base.z)||side
   const shift={
    caliper:[0,.13,0],brakePiston:[0,0,z*.333],pistonSeal:[0,0,z*.433],pistonBoot:[0,0,z*.25],
    pad:[0,0,z*.101],padBack:[0,0,z*.172],guidePin:[.114,.086,-side*.121],guideBoot:[.114,.086,-side*.224],
    padPin:[.14,.119,.227*side],padSpring:[-.153,.115,0],bleedScrew:[0,.245,0],parkingMotor:[0,-.172,-side*.163],
    brakeHose:[.059,-.189,0],padSensor:[-.178,-.074,0]
   }[k]
   if(shift)u.shift=V(...shift)
  }else if(id==='converter'){
   const axial={converter:.43,pumpWheel:.21,turbineWheel:-.063,stator:.078,lockup:-.244,lockDamper:-.441}[k]
   if(axial!=null)u.shift=V(axial,0,0)
  }else if(id==='crank'){
   if(k==='crank'||k==='mainJournal'||k==='counterweight'||k==='crankpin')u.shift=V()
   else if(k==='damper'||k==='flexplate'||k==='ringGear')u.shift=V(k==='damper'?-.245:k==='flexplate'?.227:.412,0,0)
   else if(u.cyl){
    const extra={rod:0,rodCap:-.06,rodBolt:-.145,rodBearing:-.01,smallEnd:.057}[k]||0
    u.shift=V(k==='rodBearing'?-.055:0,.308+extra,(u.side||1)*(.302+extra))
   }else if(k==='mainBearing')u.shift=V(0,-.168,0)
  }else if(id==='lightLens'){
   const x={lampBody:.73,lampBezel:.36,projector:.11,turnLamp:-.218,lightLens:-.58}[k]||0
   u.shift=V(x,-x*.48,-x*side*.22)
  }
 }
}
// Some repeated subassemblies share side, axle and cylinder attributes.
export function sameAssembly(u,v){
 switch(u.id){
  case 'sunGear':return v.id==='planet'?Math.floor(v.slot/3)===u.slot:u.slot===v.slot
  case 'shiftPack':
  case 'brakePiston':
  case 'guidePin':
  case 'cvJoint':return u.slot===v.slot
  case 'belt':return u.slot===v.slot
  case 'pad':return v.id==='padSensor'?u.place.endsWith('内侧'):u.slot===v.slot
  case 'manifold':return u.pair===v.slot
  case 'cam':return ['eccentric','valvetronic'].includes(v.id)?u.place.endsWith('进气'):v.place.includes(u.place.slice(-2))
  case 'prop':return v.id!=='guibo'||u.slot===0
 }
 return true
}
const section=(ids)=>new Set(ids.split(' '))
const bonnet=section('hood hoodLiner hoodInset noseBadge')
const lid=section('lip deck deckLiner deckTrim bootBadge nameplate tailClusterInner tailGuideInner tailFaceInner plateLamp')
const nose=section('bumperF splitter kidney kidneyFrame airGrid ductTrim brakeDuct airGuide lowerTrim')
const frontLamp=section('lightLens lampBody lampBezel turnLamp projector ledDriver dayLight headlampSink')
const backLamp=section('tailCluster tailGuide tailFace tailHousing stopLight rearSignal')
const rubber=section('rim tire wheelBarrel rimFlange wheelHubCap wheelBadge wheelBolt spokeTrim valveStem tpms')
const hotSide=section('turbo turbine turbineHousing impeller compressorCase shaftBearing turboShaft turboFeed wastegate wasteMotor manifold collector')
const frontSeats=section('seatBase seatBack seatRail seatShell headrest seatMotor bolster seatControl seatHeater')
const closures=section('doorLatch doorBeam doorHinge regulator pocket windowMotor doorArmrest glassSeal audio')
const rear=section('rearSeat rearHeadrest rearBack armrest isoFix parcelShelf')
const tail=section('bumperR rearTrim diffuser tailTrim')

// Move recognizable assemblies first. A second pass can separate individual components.
export function majorOffset(u){
 const k=u.id,s=u.side||Math.sign(u.c.z)||1,f=u.front==null?Math.sign(u.c.x):u.front?-1:1
 if(bonnet.has(k))return V(-1.32,1.44,0)
 if(lid.has(k))return V(1.53,1.055,0)
 if(k==='roof'||k==='headliner')return V(.05,1.924,0)
 if(k==='windscreen'||k==='cowl')return V(-.682,1.151,0)
 if(k==='backlight'||k==='rearGlassTrim')return V(.841,1.31,0)
 if(nose.has(k))return V(-1.941,.139,0)
 if(frontLamp.has(k))return V(-1.232,.469,s*.612)
 if(tail.has(k))return V(1.79,.053,0)
 if(backLamp.has(k))return V(1.36,.423,s*.729)
 if(rubber.has(k))return V(f*.441,-.371,s*2.146)
 if(k==='fender'||k==='gill'||k==='fenderTrim'||k==='mBadge')return V(-.84,.822,1.248*s)
 if(k==='quarter'||k==='fuelFlap')return V(.783,.819,1.121*s)
 if(u.motion==='door'||closures.has(k))return V(u.front===false?.414:-.461,.678,s*1.734)
 if(k==='sillSkirt'||k==='sill')return V(0,-.159,s*1.371)
 if(k==='bellyPan'||k==='floor'||k==='carpet')return V(.05,k==='bellyPan'?-1.291:-.837,0)
 if(k==='engineCover'||k==='powerTrim'||k==='towerTrim')return V(-.526,1.181,0)
 if(hotSide.has(k))return V(-.445,.831,s*.086)
 if(u.sys==='engine'||u.underHood)return V(-.422,.463,0)
 if(u.sys==='drive')return V(u.c.x*.212,-.59,0)
 if(u.sys==='chassis'||u.sys==='control'){
  if(u.motion==='hand'||k==='column')return V(-.095,.846,.128)
  return V(f*.233,-.35,u.side?s*.717:0)
 }
 if(frontSeats.has(k))return V(.03,.881,s*.388)
 if(rear.has(k))return V(.497,.766,0)
 if(u.sys==='cabin')return V(u.c.x*.286,.507,.022)
 if(u.sys==='aux')return u.c.x<-1.94?V(-1.043,.021,0):V(.212*u.c.x,-.375,s*.173)
 if(u.sys==='electric')return V(u.c.x*.32,.422,s*.129)
 return V(u.c.x*.19,.035,s*.132)
}
