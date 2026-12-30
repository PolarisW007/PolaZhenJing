import {separate,sameAssembly,majorOffset} from './assembly.js'
import {palette} from './shell.js'
import {assembled} from './batches.js'
import {world,ride,outdoor,isBumpy} from './world.js'
import * as T from 'three'
import {OrbitControls} from './vendor/OrbitControls.js'
import {createCar,V,clip,state,PI} from './car.js'
import {scenes,systems} from './lessons.js'
import {gears,firing} from './mechanics.js'

function room(r,scene){
 const env=new T.Scene()
 env.background=new T.Color(.096,.108,.128)
 function screen(x,y,z,w,h,level,col=[1,1,1],tilt=0){
  const pad=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(...col).multiplyScalar(level),side:T.DoubleSide}))
  pad.position.set(x,y,z);pad.lookAt(0,0,0);pad.rotateZ(tilt);env.add(pad)
 }
 screen(0,10,0,45,40,.665);screen(0,-6,0,44,40,.222)
 screen(-7,6,-2,11,3,4,[.98,.99,1],.22)
 screen(2,6,4,15,2.25,6,[1,.99,.965],.05)
 screen(1,2.1,-6,13,2.13,3.4,[.84,.92,1])
 screen(6,3,-1,5,4,5)
 screen(-2,1.2,7,11,1.8,1.33)
 screen(-1,1.62,6.8,10,.14,4)
 screen(-5,.4,-3,6,2.4,.024);screen(-5,2.45,1,2.7,1.64,1.6)
 screen(7,.2,2,5,2,.038);screen(2,.5,7,9,.64,.03)
 const gen=new T.PMREMGenerator(r);scene.environment=gen.fromScene(env,.023,.1,120).texture;gen.dispose()
 env.children.forEach(o=>{o.geometry.dispose();o.material.dispose()})
 scene.environmentIntensity=.86
 scene.add(new T.HemisphereLight(0xf4faff,0xc9d7e4,.634))
 function light(x,y,z,c,p){const dl=new T.DirectionalLight(c,p);dl.position.set(x,y,z);scene.add(dl)}
 light(-3,5,3,0xfffbf2,1.32);light(3,4,-3,0xd1ecff,1.64);light(-2,-1,-3,0xdbe8ff,.33)
}
function shadows(scene){
 const ground=new T.Group();scene.add(ground)
 function shadow(x,z,w,d,op,shape=2){
  const c=document.createElement('canvas');c.width=256;c.height=128
  const a=c.getContext('2d'),px=a.createImageData(256,128)
  for(let y=0;y<128;y++)for(let i=0;i<256;i++){
   let r=(Math.abs(i/128-1)**shape+Math.abs(y/64-1)**shape)**(1/shape)
   px.data[4*(256*y+i)+3]=255*Math.max(0,1-r*r)**2
  }
  a.putImageData(px,0,0)
  const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:0x0a1c1c,depthWrite:false,transparent:true,opacity:op})
  const o=new T.Mesh(new T.PlaneGeometry(w,d),m);o.rotation.x=-PI/2;o.position.set(x,-.002,z);ground.add(o)
 }
 shadow(.18,-.096,7.76,4.57,.28);shadow(.08,0,6.15,2.81,.55,3.5);shadow(.04,0,5.35,2.176,.66,4)
 for(let x of [-1,1])for(let s of [-1,1]){const z=s*(x<0?.813:.7975);shadow(x*1.491,z,.966,.78,.84,3);shadow(x*1.491,z,.48,.502,1,3)}
 return ground
}

const poses={front:[-.954,.334,1.388],rear:[1.04,.342,1.334],side:[0,.109,1.3],top:[0,1,.001],under:[0,-1,.001],seat:[-.68,-.191,-.22]}
const sceneAdd={
 v8:'pistonCrown rings oilRing pinClip rodCap rodBolt rodBearing smallEnd mainJournal counterweight mainBearing cam camLobe valveSpring retainer follower',
 shift:'transmission input planet carrier annulus stator lockDamper shiftBrake solenoid egs parkGear clutchPiston',
 boost:'turbo turbineHousing compressorCase shaftBearing collector runner chargeCore intakePipe throttle boostSensor',
 oil:'crank counterweight mainJournal rodBearing turboFeed oilLines',
 drive:'transferMotor dropGear transferChain propJoint centreBearing axle cvJoint finalGear activeClutch frontCrown',
 diff:'activeClutch diffMotor cvJoint cvBoot cvSpline',
 brake:'splashGuard hub brakeHose padSensor hubBearing padBack rotorScrew pistonSeal pistonBoot padPin padSpring bleedScrew parkingMotor guidePin guideBoot',
 steer:'eps joint rackBoot angleSensor hub rim tire tieJoint rackBush columnTorque',
 bump:'bumpStop strutTop springSeat knuckle tensionStrut dropLink ballJoint hub rotor hubBearing armBush caliper trailingArm rearUpper toeLink camberLink dustBoot springPad damperEye edcLead',
 exhaust:'collector turbineHousing substrate exhaustMount exhaustShield flapMotor',
 wet:'tire rim rotor brakeHose',
 start:'startKey fuseBox crank flexplate batterySensor harness',
 heat:'supply returnPipe tank lowHose auxRadiator fanShroud',
 ac:'heater blendDoor airDuct pollen'
}
const cutaway=['v8','shift','boost','bump','brake','steer','exhaust','drive','diff','oil','heat','ac']
const hideSmall=new Set('gasPedal brakePedal wheelBolt tpms doorHinge doorBeam regulator seatMotor pretensioner seatRail'.split(' '))

const warm=0xff6a25,blue=0x0095cf
export async function studio(container,ui,pick,frame){
 const small=ui.detail===0
 const r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:false})
 const cv=r.domElement;cv.setAttribute('aria-label','BMW M5 F90 三维模型，可拖动旋转、缩放和点选零件');container.prepend(cv)
 const maxDPR=Math.min(window.devicePixelRatio||1,small?1.62:2);r.setPixelRatio(maxDPR);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.08
 const sc=new T.Scene(),cam=new T.PerspectiveCamera(28,1,.01,100)
 const controls=new OrbitControls(cam,cv);controls.enableDamping=true;controls.dampingFactor=.115;controls.screenSpacePanning=true;controls.minDistance=.042;controls.maxDistance=36
 cam.position.set(-5,2,7);controls.target.set(0,.61,0)
 room(r,sc)
 const ground=shadows(sc),model=await createCar(ui.detail,ui.quality==='auto'),{root,units,meshes,by,members}=model;sc.add(root)
 const main=container.parentNode,pins=main.querySelector('.labels'),tip=main.querySelector('.hover')
 let width,height,target,dirty=4,last=performance.now(),gap=0,active=[],dots=[],lastPhase=-1,paused=false,pulse=null
 const env=world(r,sc,ui,model,cam,()=>dirty=5,small),batch=assembled(model,small)
 let pendingMerge=false
 let lowPerf=0,avg=16,interacting=false,animFrames=0,realFrames=0,statTime=performance.now(),statFPS=0,displayDPR=maxDPR,wasMoving=false
 const mist=new T.MeshBasicMaterial({color:0x82949c,transparent:true,opacity:.074,side:T.FrontSide,depthWrite:false})
 const pale=mist.clone();pale.opacity=.027;pale.color.set(0x97aba9)
 const caliperGlass=mist.clone();caliperGlass.color.setHex(0x084bb7);caliperGlass.opacity=.38
 const shade=mist.clone();shade.opacity=.21;shade.color.set(0x5c7979)
 const copper=new T.MeshStandardMaterial({color:warm,roughness:.34,metalness:.37,emissive:0xad3507,emissiveIntensity:.19,side:T.DoubleSide})
 const ice=copper.clone();ice.color.setHex(blue);ice.emissive.setHex(0x0b6588)
 const hotCore=copper.clone(),odd=copper.clone(),even=ice.clone();const plane=new T.Plane(V(0,0,-1),0)
 const guideLayer=new T.Group();sc.add(guideLayer)
 const flows=[]
 function path(kind,points,color,n,radius=.021){
  const line=new T.CatmullRomCurve3(points.map(p=>V(...p)))
  const tube=new T.Mesh(new T.TubeGeometry(line,60,radius*.37,8,false),new T.MeshBasicMaterial({color,depthTest:false,transparent:true,opacity:.42}));tube.renderOrder=90;guideLayer.add(tube)
  const beads=new T.InstancedMesh(new T.SphereGeometry(radius,10,8),new T.MeshBasicMaterial({color,depthTest:false,transparent:true}),n)
  beads.renderOrder=91;beads.frustumCulled=false;guideLayer.add(beads);flows.push({line,beads,n,kind,tube})
 }
 path('start',[[1.97,.568,.052],[1.205,.418,-.469],[.469,.298,-.746],[-.671,.318,-.688],[-1.046,.42,-.392],[-1.183,.509,-.148]],warm,11,.025)
 path('heat',[[-1.312,.647,-.199],[-1.746,.581,-.116],[-1.881,.652,-.342],[-2.028,.624,-.403]],warm,6,.014)
 path('heat',[[-2.028,.316,.392],[-1.879,.338,.385],[-1.815,.518,.338],[-1.735,.635,.213]],blue,6,.014)
 path('ac',[[-1.716,.48,-.263],[-1.91,.425,-.414],[-2.143,.427,-.386],[-2.143,.485,.379],[-1.939,.454,.521],[-.994,.462,.363],[-.766,.616,-.072]],warm,13,.013)
 path('ac',[[-.766,.616,-.072],[-.658,.604,-.113],[-.965,.719,-.304],[-1.431,.37,-.519],[-1.72,.48,-.268]],blue,8,.012)
 path('oil',[[-1.261,.211,.083],[-1.358,.256,0],[-1.669,.392,-.206],[-1.661,.389,-.057],[-1.209,.389,-.057]],0xe6a32b,11,.008)
 path('drive',[[-.396,.425,0],[-.153,.358,0],[.469,.358,0],[1.491,.355,0]],warm,9,.024)
 path('frontPath',[[-.306,.425,0],[-.285,.37,.254],[-.941,.379,.257],[-1.491,.351,.268]],blue,8,.022)
 path('diff',[[.948,.356,0],[1.357,.355,0],[1.491,.355,0]],warm,6,.014)
 for(let i of [-1,0,1])path('aero',[[-2.779,.663,i*.428],[-1.799,.928,i*.441],[-.887,1.069,i*.44],[-.095,1.47,i*.422],[.793,1.558,i*.447],[1.732,1.309,i*.452],[2.431,1.159,i*.439],[2.858,1.148,i*.424]],0x278ad0,17,.015)

 const mx=new T.Matrix4()
 const cur=()=>by[ui.id]?.units[ui.slot||0]||by[ui.id]?.units[0]
 function groupFor(u,all){
  if(!u)return []
  if(!all&&u.id==='crank')return [u,...by.mainJournal.units,...by.counterweight.units,...by.crankpin.units]
  if(!all)return [u]
  const ids=members(u.id)
  return units.filter(v=>ids.has(v.id)&&(u===v||u.id!==v.id)&&
   (!u.cyl||!v.cyl||u.cyl===v.cyl)&&(!u.side||!v.side||u.side===v.side)&&
   (u.front==null||v.front==null||u.front===v.front)&&(v===u||sameAssembly(u,v)))

 }
 function subset(){
  let {id,sys,scene,view,mode}=ui
  if(id)return groupFor(cur(),ui.kit||ui.solo&&ui.group)
  if(sys)return units.filter(u=>u.sys===sys)
  if(scene){
   const source=scenes[scene]
   let ids=new Set([...source.focus,...(sceneAdd[scene]||'').split(' ')])
   if(scene==='boost'&&ui.rotors)ids=new Set('turbine turboShaft shaftBearing impeller compressorCase turbineHousing'.split(' '))
   if(scene==='v8'&&ui.singleCyl){ids.add('bore');ids.add('injector')}
   return units.filter(u=>{
    if(!ids.has(u.id))return false
    if(scene==='brake'||scene==='bump')return u.place.startsWith(ui.rearWheel?'左后':'左前')
    if(scene==='steer')return u.front!==false
    if(scene==='diff')return u.front!==true&&(u.id!=='prop'||u.slot===1)
    if(scene==='v8'&&ui.singleCyl)return u.cyl===1||['crankpin','counterweight','mainJournal','mainBearing'].includes(u.id)&&!u.slot
    if(scene==='boost'&&ui.oneTurbo)return u.side!==1
    return true
   })
  }
  return units
 }
 function bounds(arr,d=0){let b=new T.Box3();for(const u of arr)b.union(u.box.clone().translate((u.shift||u.delta).clone().multiplyScalar(d)));return b}
 function framing(arr,dir,d=0,pad=1.23){
  const b=bounds(arr,d),at=b.getCenter(V()),s=b.getSize(V()),v=V(...dir).normalize(),rt=V(0,1,0).cross(v).normalize(),up=v.clone().cross(rt).normalize()
  let k=w=>Math.abs(w.x)*s.x+Math.abs(w.y)*s.y+Math.abs(w.z)*s.z
  return {at,span:Math.max(.04,k(rt)*pad,k(up)*cam.aspect*pad)+.21*k(v)}
 }
 function focus(jump=false){
  if(!width)return
  const {view,scene:k,sys,id,solo,kit,mode}=ui, ar=cam.aspect
  let dir=poses[view]||poses.front,span=Math.max(width<575?5.91:6.14,3.47*ar),at=V(.07,.673,0),fov=26,inside=false
  if(view==='side')span=Math.max(6.052,2.61*ar)
  if(!k&&!id&&!sys&&mode==='whole'&&ui.hood&&view==='front'){span=Math.max(7.029,4.88*ar);at.set(.094,.537,0);dir=[-1.606,1.024,1.24]}
  if(['top','under'].includes(view))span=Math.max(6.127,3.103*ar)
  if(k==='lights'&&view==='rear'){dir=[1.493,.261,.814];at=V(.321,.655,0);span=Math.max(5.98,3.35*ar)}
  if(k==='aero'){dir=[-.149,.238,1.355];span=Math.max(6.98,2.98*ar);at=V(.104,.738,0)}

  if(mode==='explode'&&!id&&!sys){
   dir=ui.view==='front'?[-.674,.61,1.43]:dir
   const f=framing(active,dir,ui.gap,1.01);at=f.at;span=f.span*.93;at.y-=Math.min(.24,.31*ui.gap)
  }
  if(sys&&!ui.locate){
   dir=({aux:[-.43,.57,1],body:[-.91,.46,1.24],drive:[-.462,.785,1.227],cabin:[.704,.562,.98],engine:[-.806,.696,1.18]})[sys]||[-.64,.67,1.14]
   let b=framing(active,dir,mode==='explode'?ui.gap:0,1.115);at=b.at;span=b.span*.958
  }
  if(id&&!ui.locate){
   const u=cur()
   dir= u.motion==='hand'||/dash|screen|idrive|dial/i.test(id)?[1,.32,.024]:u.motion==='wheel'||['rotor','caliper','hub','strut'].includes(id)?[-.442,.25,(u.c.z>=0?1:-1)]:u.c.x>1?[.7,.61,1.12]:[-.749,.54,Math.sign(u.c.z)||1]
   if(id==='turbo'&&kit)dir=[-.519,.509,(u.side||1)*1.41]
   if(id==='piston'&&kit)dir=[-.56,1.199,-.442*(u.side||1)]
   if(id==='rim'&&kit)dir=[-1.297,.533,.756*(u.side||1)]
   if(id==='caliper'&&kit)dir=[-1.082,.692,.715*(u.side||1)]
   if(id==='lightLens'&&kit)dir=[-.538,.49,1.24*(u.side||1)]
   if(['hood','noseBadge','floor','lip'].includes(id))dir=[-.82,1.692,.162]
   if(['tailGuide','bootBadge','nameplate','bumperR'].includes(id))dir=[1,.29,.29]

   const b=framing(active,dir,ui.kit?ui.gap:0,1.34)
   at=b.at;span=Math.max(b.span,solo?.047:.512)
  }
  if(k&&cutaway.includes(k)&&!ui.locate){
   dir=({v8:[-1.07,.681,1.184],shift:[-.344,.645,1.352],brake:[.595,.245,1.197],bump:[-.844,.44,.97],steer:[-.606,1.703,1.052],exhaust:[1.012,.754,1.193],boost:[-.824,.959,1.124],drive:[-.443,.992,1.54],diff:[-.94,.621,.518],oil:[-.62,.4,-1.13],heat:[-.576,.689,1.263],ac:[-.409,.83,1.355]})[k]
   const b=framing(active,dir,0,1.11);at=b.at;span=b.span*.932
   if(k==='steer')span=Math.max(3.53,ar*2.99)
   if(['drive','diff','ac','exhaust','oil','heat'].includes(k))span*=ar<1.3?1.126:1.058
   if(k==='v8'){span=Math.max(1.056,ar*.827);at.set(-1.449,.527,0)}
   if(k==='boost'){span=Math.max(1.382,ar*1.084);at.set(-1.511,.683,0)}
   if(k==='brake'){span=Math.max(.737,ar*.689);at.set(ui.rearWheel?1.477:-1.477,.36,.792);if(ui.rearWheel)dir=[-.611,.245,1.176]}
   if(k==='shift'){span=Math.max(1.29,ar*.819);at.set(-.77,.392,0)}
   if(k==='bump'){span=Math.max(1.291,ar*1.137);at.set(ui.rearWheel?1.49:-1.49,.542,.622);if(ui.rearWheel)dir=[-.852,.572,-1.233]}
   if(k==='v8'&&ui.singleCyl){span=Math.max(.606,ar*.607);at.set(-1.607,.534,-.097);dir=[-1.825,.358,-.791]}
   if(k==='boost'&&ui.oneTurbo){span=Math.max(1.159,ar*.889);at.set(-1.519,.655,-.184);dir=[-.635,.59,-1.144]}
   if(k==='boost'&&ui.rotors){
    span=ui.oneTurbo?Math.max(.482,ar*.424):Math.max(.683,ar*.56)
    dir=[-.59,.989,1.442];at.set(-1.45,.769,ui.oneTurbo?-.103:0)
   }
  }
  if(k&&['start','wet'].includes(k)&&!ui.locate){dir=[-.514,.851,1.452];span=Math.max(6.44,3.773*ar)}
  if(k==='open'){dir=[-.814,.576,1.483];at.set(.054,.909,0);span=Math.max(6.728,ar*4.29)}
  if(k==='seat'&&ui.door){dir=[.263,.58,1.56];span=Math.max(6.48,3.83*ar)}
  if(view==='seat'&&!id&&!sys&&!ui.locate){
   inside=true;fov=ar<1.02?83:ar<1.35?76:70
   at=V(-.59,.839,.239)
  }

  if(outdoor(ui)&&!inside&&!['top'].includes(view)){
   fov=31
   const a=ui.env
   const front=a==='night'?[-1.24,.208,1.57]:[-1.004,.189,1.56]
   dir=view==='rear'?[1.21,.203,1.51]:view==='side'?[0,.097,1.31]:front
   span=Math.max(width<580?6.064:6.287,3.774*ar)
   if(a==='night')span=Math.max(span,width<580?6.124:6.279,ar*3.743)
   if(a==='rough'&&view==='side')span=Math.max(width<580?5.95:6.24,3.186*ar)
   at=V(view==='rear'?.177:a==='night'?-.24:-.028,.679,0)
   if(k==='bump'){dir=[-.319,.18,1.55];span=Math.max(width<560?6.55:6.593,3.28*ar)}
   if(!k&&ui.env!=='coast'&&!ui.road&&ar>1.12)at.y=.54
  }
  if(ui.road&&!inside){
   const hMargin=width<800?92:96
   const boost=Math.min(.34,hMargin*span/(2*width))
   if(height>400)at.y-=boost
   if(ar>1.13)span=Math.max(span,ar*(view==='side'?2.6:3.94))
  }
  let v=V(...dir).normalize()
  const pos=inside?V(.027,1.131,.398):at.clone().addScaledVector(v,span/(2*ar*Math.tan(fov*PI/360)))
  target={pos,at,fov};controls.minDistance=inside?.22:.034;controls.maxDistance=inside?1.99:outdoor(ui)?18:40
  if(jump||ui.reduced||inside){controls.target.copy(at);cam.position.copy(pos);cam.fov=fov;cam.updateProjectionMatrix();target=null;controls.update()}
  dirty=4
 }
 function resize(){let w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;const first=!width;width=w;height=h;cam.aspect=w/h;cam.updateProjectionMatrix();displayDPR=Math.min(maxDPR,Math.max(.82,Math.sqrt((small?1100000:3300000)/(w*h))));r.setPixelRatio(displayDPR);r.setSize(w,h,false);focus(first)}
 controls.addEventListener('change',()=>dirty=3);controls.addEventListener('end',()=>{interacting=false;dirty=5})
 controls.addEventListener('start',()=>{interacting=true;target=null;ui.auto=false;document.querySelector('[data-act=auto]')?.classList.remove('selected')})
 const observer=new ResizeObserver(resize);observer.observe(container)
 function update(reset=true){
  const {id,sys,scene:k,mode,solo,kit}=ui
  active=subset()
  controls.maxPolarAngle=outdoor(ui)&&ui.view!=='seat'?Math.PI*.5+.019:Math.PI
  const set=new Set(active),inside=ui.view==='seat',ghost=mode==='xray'||k&&!['lights','seat','open','aero'].includes(k)
  const roadBump=k==='bump'&&ui.locate||!k&&isBumpy(ui)&&ui.skeleton
  const alone=(id&&solo||sys||k&&cutaway.includes(k))&&!ui.locate
  for(const u of units){
   const hit=set.has(u),hitOverride=roadBump&&(k?hit:u.sys==='chassis'||u.sys==='control'),non=u.outer||u.shell||['floor','fuelTank','lining'].includes(u.id)
   u.shift=!id&&!sys&&!k&&mode==='explode'&&!ui.loose?(u.major??=majorOffset(u)):null
   let mat=null
   u.g.visible=(!alone||hit)&&!ui.removed.has(u.no)
   if(ui.view==='under'&&!id&&!sys&&mode==='whole'&&u.id==='bellyPan')u.g.visible=false
   if(!id&&!sys&&mode==='whole'&&(!ghost||roadBump)&&!ui.cut&&ui.view!=='under'&&!ui.removed.size&&!u.outer&&!u.exposed&&!alone&&!hitOverride){
    const bonnet=(k==='open'||ui.hood)&&(u.underHood||u.sys==='engine'&&u.shell||
      u.c.x<-.89&&u.c.y>.27&&(['aux','electric'].includes(u.sys)||['strutTop','towerBrace','master','brakeReservoir','booster','firewall'].includes(u.id)))
    u.g.visible=!!(bonnet||u.interior||u.lining||u.boot&&(ui.trunk||k==='open'))
   }
   if(small&&!ui.removed.size&&!id&&!sys&&!ui.skeleton&&!ui.cut&&ui.view!=='under'&&ui.view!=='seat'&&mode==='whole'&&(!ghost||roadBump)&&!alone&&!ui.door&&!ui.rearDoor&&!ui.hood&&!ui.trunk&&!k&&hideSmall.has(u.id))u.g.visible=false

   if(small&&(id&&!solo||k&&ghost&&!roadBump)&&!u.outer&&!hit&&u.size.length()<.204)u.g.visible=false
   if(roadBump&&ui.skeleton&&!u.outer&&!['control','chassis'].includes(u.sys))u.g.visible=false
   if(roadBump&&ui.skeleton&&(u.outer&&u.motion==='wheel'&&u.front&&u.side>0||u.id==='tpms'&&u.place?.startsWith('左前')))u.g.visible=false
   if(k==='v8'&&ui.singleCyl&&ui.locate&&u.cyl&&u.cyl!==1)u.g.visible=false
   if(!u.g.visible)continue
   if(roadBump){if(ui.skeleton&&u.outer&&u.motion!=='wheel')mat=mist;if(ui.skeleton&&u.id==='spring')mat=copper}
   else if((id||sys||k&&ui.locate)&&!hit)mat=non?mist:pale
   else if(id&&hit&&!solo)mat=copper
   else if(!id&&!sys&&ghost&&(!k||!hit)){
    if(k&&ui.view!=='seat')mat=non?mist:pale
    else if(non)mat=u.outer&&u.motion!=='wheel'?mist:pale
   }
   if(sys==='engine'&&u.shell&&!ui.locate&&mode!=='explode')mat=shade
   if(sys==='drive'&&u.shell&&!ui.locate&&mode!=='explode')mat=shade
   if(k&&hit&&(!roadBump||ui.skeleton)){
    if(cutaway.includes(k)&&(u.shell||['caliper','strut','steerRack','transmission','turbo','cat'].includes(u.id)))mat=shade
    if(k==='brake'&&u.id==='caliper')mat=caliperGlass
    if(k==='v8'&&ui.singleCyl&&u.id==='bore')mat=mist
    if(k==='bump'&&ui.rearWheel&&['trailingArm','rearUpper','rearLower','toeLink','camberLink'].includes(u.id))mat=ice
    if(k==='boost'&&ui.rotors&&u.shell)mat=mist
    if(k==='v8'&&u.id==='piston'&&u.cyl===1||k==='bump'&&u.id==='spring'||k==='steer'&&u.id==='rackBar'||k==='brake'&&u.id==='pad'||k==='wet'&&u.id==='speedSensor'||k==='boost'&&u.id==='turbine'||k==='drive'&&u.id==='prop'||k==='oil'&&u.id==='oilGallery')mat=copper
    if(k==='start'&&u.id==='battery'||k==='boost'&&u.id==='impeller'||k==='brake'&&u.id==='brakePiston'||k==='ac'&&u.id==='evaporator'||k==='drive'&&u.id==='frontProp')mat=ice
    if(k==='shift'){if(['lockup','input','pumpWheel'].includes(u.id))mat=odd;if(['output','carrier','turbineWheel'].includes(u.id))mat=even}
    if(k==='drive'&&['transferClutch','frontProp','frontCrown','transferChain'].includes(u.id))mat=even
    if(k==='exhaust'&&u.id==='substrate')mat=hotCore
    if(k==='exhaust'&&u.id==='exhaustShield')mat=mist

   }
   for(const m of u.parts){
    m.material=mat||m.userData.mat
    m.userData.pick=![mist,pale,shade,caliperGlass].includes(mat)
    m.renderOrder=mat===mist||mat===pale?-4:0
   }
  }
  const merge=!id&&!sys&&mode==='whole'&&!ui.cut&&!ui.skeleton&&!ui.removed.size&&ui.view!=='under'&&(!ghost||roadBump)&&!alone
  pendingMerge=merge&&gap>0
  batch(merge&&!pendingMerge)
  if(id&&kit&&active.length>1){
   let avg=V();for(const u of active)avg.add(u.delta);avg.divideScalar(active.length)
   const range=bounds(active,0).getSize(V()).length()
   for(const u of active)u.shift=u.delta.clone().sub(avg).multiplyScalar(clip(range*1.55,.156,1.48))
   separate(id,active)
  }
  ground.visible=(!sys&&!id&&!alone&&!inside&&mode==='whole'&&!ghost&&ui.view!=='under')
  r.clippingPlanes=ui.cut?[plane]:[]
  if(reset)focus()
  links();dirty=5
 }

 for(let s of [-1,1]){
  path('boost',[[-1.841,.695,s*.479],[-1.811,.746,s*.249],[-1.684,.769,s*.103],[-1.544,.769,s*.103],[-1.579,.748,s*.211],[-1.742,.648,s*.303],[-1.69,.579,s*.381],[-1.411,.576,s*.389],[-1.401,.546,s*.242]],blue,12,.007)
  path('boost',[[-1.592,.641,s*.136],[-1.56,.675,s*.072],[-1.354,.673,s*.105],[-1.358,.768,s*.103],[-1.235,.752,s*.109]],warm,8,.007)
  path('exhaust',[[-1.576,.637,s*.136],[-1.392,.689,s*.088],[-1.36,.769,s*.103],[-1.135,.693,s*.207],[-1.025,.303,s*.218],[-.942,.189,s*.224],[-.641,.152,s*.18],[-.079,.162,s*.112],[.561,.164,s*.118],[1.161,.185,s*.202],[1.542,.211,s*.282],[1.937,.321,s*.428],[2.511,.33,s*.599]],warm,19,.015)
  path('drive',[[1.491,.355,0],[1.491,.355,s*.379],[1.491,.355,s*.791]],warm,5,.021)
  path('frontPath',[[-1.491,.351,.268],[-1.491,.351,s*.479],[-1.491,.351,s*.808]],blue,5,.019)
  path('diff',[[1.491,.355,0],[1.491,.355,s*.397],[1.491,.355,s*.789]],s<0?warm:blue,6,.012)

 }
 const labelText={hood:'发动机盖',lightLens:'LED 前大灯',rim:'轻合金轮圈',door:'前车门',deck:'行李厢盖',lip:'固定尾唇',backlight:'后风挡',tailGuide:'LED 尾灯',engine:'4.4 L V8',transmission:'八速自动变速箱',caliper:'M 制动钳',powerTrim:'V8 上饰盖',steerRack:'转向机',rotor:'制动盘',battery:'12 V 蓄电池',exhaustTip:'双边四出排气',turbo:'双涡管增压器',turbine:'废气涡轮',impeller:'压气机叶轮',diff:'主动式 M 差速器',transfer:'分动箱',transferClutch:'前桥离合器',strut:'可调减振器',screen:'中控屏',cylinder:'气缸'}
 const heroPins={front:['lightLens','hood','lip','rim'],side:['fender','door','roof','lip'],rear:['tailGuide','lip','exhaustTip','backlight'],top:['hood','roof','deck'],under:['transmission','floor','rotor','exhaustTip'],seat:['steeringWheel','screen','cluster']}

 function links(){
  dots=[];pins.replaceChildren();tip.hidden=true
  if(!ui.pins||ui.id&&!ui.kit||ui.road||outdoor(ui)&&ui.minimal)return
  const k=ui.scene
  let ids=k==='open'?ui.progress<1/3?['hood','powerTrim']:ui.progress<2/3?['door','seatBase','rearSeat']:['deck','bootFloor','door']:k==='lights'?ui.view==='rear'?['stopLight','stopCenter','tailGuide']:['lightLens','turnLamp']:k?scenes[k].focus:ui.id?[ui.id,...by[ui.id].kids]:ui.sys?systems[ui.sys][6].split(' '):ui.mode==='xray'?['engine','battery','transmission','caliper','radiator']:ui.mode==='explode'?['hood','engine','seatBase','transmission','rim','bumperF','roof','floor']:heroPins[ui.view]||heroPins.front
  if(k==='brake'&&ui.rearWheel)ids=['rotor','brakePiston','caliper','guidePin','parkingMotor','pad']
  if(k==='bump'&&ui.rearWheel)ids=['spring','rearUpper','rearLower','toeLink','trailingArm','strut']
  if(k==='boost'&&ui.rotors)ids=['impeller','turbine','turboShaft','shaftBearing']
  if(k==='v8'&&ui.singleCyl)ids=['piston','rod','crankpin','intakeValve','exhaustValve','sparkPlug']
  for(const id of ids){
   const group=by[id]?.units.filter(u=>u.g.visible&&(!ui.scene||!['brake','bump'].includes(k)||u.place.startsWith(ui.rearWheel?'左后':'左前')));if(!group?.length)continue
   const el=document.createElement('button');el.className='pin';el.innerHTML='<i></i><b></b><span></span>'
   el.querySelector('span').textContent=labelText[id]||by[id].name.split('与')[0]
   const dot={id,el,group};el.onclick=()=>pick(dot.u)
   pins.append(el);dots.push(dot)
  }
  for(const d of dots)d.w=d.el.querySelector('span').offsetWidth
 }
 const p=V(),pt=V(),center=V()
 function pinFrame(){
  const taken=[]
  const w=width,h=height,slim=w<570
  const hero=!ui.id&&!ui.sys&&!ui.scene&&ui.mode==='whole'&&ui.view==='front'
  for(const d of dots){
   const {id,el,group}=d,side=cam.position.z<0?-1:1
   const u=d.u=group.find(v=>v.c.z*side>.08&&v.c.x<-.32)||group.find(v=>v.c.z*side>.08)||group[0]
   p.copy(u.anchor).applyMatrix4(u.g.matrixWorld)
   if(id==='rim')p.z+=side*.109
   if(id==='lightLens')p.y+=.032
   if(id==='hood'){p.y+=.068;if(hero&&!ui.hood){p.x+=.212;p.y+=.043;p.z-=side*.097}}
   if(id==='lip')p.y+=.04
   if(id==='door')p.z+=side*.08
   if(id==='piston'||u.motion==='hand')new T.Box3().setFromObject(u.g).getCenter(p)
   p.project(cam)
   let x=(p.x+1)*w*.5,y=(1-p.y)*h*.5
   let off=d.w*.5,ySign=['rim','exhaustTip','caliper','crank','transmission','hub','bumperF','floor','exhaustValve','throttle','pad','rod','alternator','returnPipe','starter','supply','axle','turbine','impeller','door'].includes(id)?1:-1
   if(hero&&id==='lightLens')ySign=-1
   let dx=x>w*.5?1:-1
   if(hero&&id==='rim')dx=1
   let cx=clip(x+dx*(off+clip(w*.055,20,91)),off+8,w-off-(slim?12:65)),cy=clip(y+ySign*clip(h*(hero?(id==='hood'?.245:.178):.147),42,132),23,h-22)
   const mainView=!ui.id&&!ui.sys&&!ui.scene
   const edge=slim&&!mainView?50:slim?10:width>1090?93:72
   const maxY=h-(mainView?(slim?143:127):ui.scene?82:27)
   const minY=ui.mode==='explode'?(slim?118:152):slim?57:80
   if(hero){
    if(id==='hood'){cx=x+(slim?24:12);cy=y-clip(h*.276,71,192)}
    if(id==='lightLens'){cx=x-clip(w*.14,49,220);cy=y-clip(h*.161,46,123)}
    if(id==='rim'){cx=x+clip(w*.12,46,171);cy=y+clip(h*.124,40,92)}
    if(id==='lip'){cy=Math.max(y-clip(h*.146,46,120),slim?85:116);cx=x+.042*w}
   }
   cx=clip(cx,off+10,w-off-edge)
   cy=clip(cy,minY,maxY)
   if(mainView&&ui.mode==='whole'&&ui.view!=='under'&&!ui.cut){
    const phone=window.innerWidth<=580
    if(phone)cy=Math.max(cy,ui.view==='seat'?124:159)
    else if(cx+off>w-408)cy=Math.max(cy,Math.min(162,window.innerWidth*.026+117))
   }
   if(mainView&&ui.view!=='seat'&&cx-off<(slim?188:278)&&cy<(slim?110:161))cy=slim?111:162
   if(!mainView&&cx+off>w-edge-12&&y<h*.68&&y>h*.32)cx-=18
   let hide=taken.length>=(slim?(hero?4:ui.scene?2:3):ui.scene?3:ui.mode==='explode'?6:4)||cy>maxY+2||p.z< -1||p.z>1||x<9||x>w-9||y<12||y>h-12||!u.g.visible||Math.abs(cy-y)<28
   const bound=[cx-off-10,cy-19,cx+off+10,cy+19]
   if(cy<75&&cx<(slim?176:290)&&!ui.id&&!ui.sys&&!ui.scene)hide=true
   if(taken.some(b=>bound[0]<b[2]&&bound[2]>b[0]&&bound[1]<b[3]&&bound[3]>b[1]))hide=true
   el.hidden=hide;if(hide)continue
   taken.push(bound)
   el.style.transform='translate('+x+'px,'+y+'px)'
   el.style.setProperty('--xx',cx-x-off+'px');el.style.setProperty('--yy',cy-y+'px')
   el.style.setProperty('--len',Math.hypot(cx-x,cy-y)+'px');el.style.setProperty('--rot',Math.atan2(cy-y,cx-x)+'rad')
  }
 }
 let down,ht=0
 const ray=new T.Raycaster(),mouse=new T.Vector2()
 function get(e){
  const rect=cv.getBoundingClientRect();mouse.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2)
  ray.setFromCamera(mouse,cam)
  let hit=ray.intersectObjects(meshes.filter(o=>o.userData.unit.g.visible&&o.userData.pick),false).find(o=>!ui.cut||o.point.z<0)
  return hit?.object.userData.unit
 }
 cv.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];tip.hidden=true})
 cv.addEventListener('pointerup',e=>{
  if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||e.button!==0)return
  down=null;const u=get(e);if(u)pick(u)
 })
 cv.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||e.buttons||performance.now()-ht<91)return
  ht=performance.now();let u=get(e);tip.hidden=!u;cv.style.cursor=u?'pointer':'grab'
  if(u){tip.textContent=(u.place?u.place+' · ':'')+by[u.id].name;tip.style.left=clip(e.offsetX+14,5,width-tip.offsetWidth-8)+'px';tip.style.top=Math.max(4,e.offsetY-41)+'px'}
 });cv.addEventListener('pointerleave',()=>tip.hidden=true)
 function zoom(k){target=null;cam.position.sub(controls.target).multiplyScalar(k).add(controls.target);controls.update();dirty=3}
 const drips=new T.InstancedMesh(new T.SphereGeometry(.014,6,5),new T.MeshBasicMaterial({color:0x199be4,transparent:true,opacity:.8,depthTest:false}),96)
 drips.renderOrder=91;drips.frustumCulled=false;sc.add(drips)
 function testDrive(dt){
  const a=ui.road;a.time+=dt
  a.turn+=((a.direction||0)*.35-a.turn)*(1-Math.exp(-dt*5.5))
  const goal=ui.park||a.braking?0:a.goal
  a.speed+=clip(goal-a.speed,-dt*(a.braking?43:12),dt*18)
  a.gear=1+[14,27,39,52,65,82,101].filter(x=>a.speed>x).length
  a.accel=goal>a.speed?.72:a.speed>0?.21:0
  const w=a.speed/3.6/.3553*dt*.20
  a.w+=w;a.diff+=w*.7975*Math.tan(a.turn)/2.982
  a.engine+=Math.max(dt*7.2,w*3.15*gears[a.gear])

 }
 let open={door:0,rearDoor:0,hood:0,flap:0,trunk:0,window:0}
 function draw(t){
  requestAnimationFrame(draw)
  const raw=t-last
  if(small&&raw<28&&(ui.play&&ui.scene||ui.auto||ui.road||isBumpy(ui)&&ui.play)&&!interacting)return
  const dt=Math.min(.08,raw*.001);last=t
  if(paused||document.hidden||document.documentElement.hasAttribute('data-offscreen')||!width)return
  const k=ui.scene,animate=k&&ui.play
  const onRoad=!k&&isBumpy(ui)
  if(onRoad&&ui.play){ui.course=(ui.course+dt*ui.rate/5.5)%1;dirty=3}
  if(ui.road){testDrive(dt);dirty=3}
  if(animate){ui.progress=(ui.progress+dt*ui.rate/(k==='v8'?12:14))%1;dirty=3}
  const n=scenes[k]?.steps.length||3,phase=Math.min(n-1,Math.floor(ui.progress*n))

  if(phase!==lastPhase&&k==='open')update(false)
  lastPhase=phase
  const f=ui.reduced?1:1-Math.exp(-dt*9)
  if(target){
   const {at,pos,fov}=target
   controls.target.lerp(at,f);cam.position.lerp(pos,f);cam.fov+=(fov-cam.fov)*f;cam.updateProjectionMatrix()
   if(controls.target.distanceTo(at)+cam.position.distanceTo(pos)<.0002)target=null
   dirty=3
  }
  controls.autoRotate=!!ui.auto&&!target;controls.autoRotateSpeed=1.41
  if(controls.update(dt))dirty=3
  const to=ui.mode==='explode'?ui.gap:0
  if(Math.abs(gap-to)>.0007){gap+=(to-gap)*f;dirty=3}else gap=to
  const moving=!!(animate||onRoad&&ui.play||ui.road||ui.auto||target||interacting)
  if(!dirty&&!wasMoving&&!moving){statTime=t;realFrames=0;return}
  if(moving&&raw>5&&raw<200){
    avg=avg*.94+raw*.06
    if(++animFrames%48===0){if(avg>(small?44:28))lowPerf=Math.min(3,lowPerf+1);else if(avg<(small?36:19))lowPerf=Math.max(0,lowPerf-1)}
  }
  const ratio=moving?Math.max(.82,displayDPR*(small?.848:.955)*[1,.87,.77,.65][lowPerf]):displayDPR
  if(Math.abs(ratio-r.getPixelRatio())>.119){r.setPixelRatio(ratio);dirty=3}
  wasMoving=moving
  dirty=Math.max(0,dirty-1)
  const s=state(k,ui.progress,ui)
  for(const key in open){
   if(k)open[key]=s[key]
   else{if(Math.abs(open[key]-s[key])>.001){open[key]+=(s[key]-open[key])*f;dirty=3}else open[key]=s[key];s[key]=open[key]}
  }
  ride(s,ui)
  if(onRoad)s.time=ui.course*5.5
  if(pendingMerge&&!gap){batch(true);pendingMerge=false}
  s.spread=gap;model.animate(s)
  if(k==='v8'){
   const active=ui.singleCyl?1:firing[Math.floor(ui.progress*8)%8]
   for(const u of by.pistonCrown.units)for(const m of u.parts)m.material=u.cyl===active?copper:m.userData.mat
  }
  if(k==='drive'){
   even.color.copy(s.drive==='2WD'?shade.color:ice.color)
   even.emissiveIntensity=s.drive==='2WD'?0:.47
  }
  root.position.y=s.heave||0;root.rotation.z=s.pitch||0
  env.step(s)
  drips.visible=k==='wet'
  if(drips.visible){
   for(let i=0;i<96;i++){
    const f=(s.time*2+i*.113)%1,y=.045+(.26+.19*Math.cos(i))*(4*f*(1-f))
    drips.setMatrixAt(i,mx.makeTranslation(-1.321+.418*f,y,(i%2===0?1:-1)*(.813+.123*Math.sin(i*2.9))))
   }
   drips.instanceMatrix.needsUpdate=true
  }
  if(k==='exhaust'){const temp=clip((s.heat-.06)*1.42);hotCore.color.setHex(0x596771).lerp(copper.color,temp);hotCore.emissiveIntensity=temp*.76}
  if(k==='shift'){odd.emissiveIntensity=1.23*(1-s.shift);even.emissiveIntensity=1.23*s.shift;odd.color.copy(copper.color).multiplyScalar(1-.86*s.shift);even.color.copy(ice.color).multiplyScalar(.14+.86*s.shift)}
  for(let l of flows){
   const {beads,n,tube,line}=l
   const front=l.kind==='frontPath'&&k==='drive'&&s.drive!=='2WD'
   beads.visible=tube.visible=!!((k===l.kind||front)&&(!ui.locate||!cutaway.includes(k))&&!(k==='start'&&ui.progress>.65))
   if(k==='boost'&&(ui.rotors||ui.oneTurbo&&line.points[0].z>0))beads.visible=tube.visible=false
   if(front){tube.material.opacity=s.drive==='4WD Sport'?.186:.55;beads.scale.setScalar(1);beads.material.opacity=s.drive==='4WD Sport'?.45:1}
   if(beads.visible){
    for(let i=0;i<n;i++)beads.setMatrixAt(i,mx.makeTranslation(line.getPointAt((i/n+s.time*.249)%1)))
    beads.instanceMatrix.needsUpdate=true
   }
  }
  ground.visible=ground.visible&&ui.view!=='under'
  r.render(sc,cam);pinFrame()
  realFrames++
  if(t-statTime>=700){statFPS=Math.round(realFrames*1000/(t-statTime));statTime=t;realFrames=0}
  const meter=document.querySelector('#qualityMeter')
  if(meter)meter.textContent=(statFPS&&moving?statFPS+' fps · ':'')+Math.round(r.info.render.triangles/1000)+'k 面 · '+r.info.render.calls+' 次绘制'
  if(k||ui.road||onRoad)frame(s)
 }
 const miniScene=new T.Scene(),miniCam=new T.PerspectiveCamera(27,1,.0005,80)
 miniScene.environment=sc.environment;miniScene.environmentIntensity=.89
 for(const l of sc.children.filter(o=>o.isLight))miniScene.add(l.clone())
 const mini=new T.Group();miniScene.add(mini)
 const cache=new Map(),dim=182
 const photoTarget=new T.WebGLRenderTarget(dim,dim,{samples:small?0:4})
 photoTarget.texture.colorSpace=T.SRGBColorSpace
 const tile=document.createElement('canvas');tile.width=tile.height=dim
 const pen=tile.getContext('2d'),pixelBuffer=new Uint8Array(dim*dim*4),ink=pen.createImageData(dim,dim)
 function thumb(id){
  if(cache.has(id))return cache.get(id)
  const u=by[id]?.units[0];if(!u)return ''
  const arr=groupFor(u,true),b=bounds(arr),center=b.getCenter(V()),len=b.getSize(V()).length()
  mini.clear()
  for(const a of arr)for(const m of a.parts){
   const c=m.isInstancedMesh?new T.InstancedMesh(m.geometry,m.userData.mat,m.count):new T.Mesh(m.geometry,m.userData.mat)
   if(m.isInstancedMesh)c.instanceMatrix=m.instanceMatrix
   c.applyMatrix4(m.userData.rest);mini.add(c)
  }
  const v=V(-.73,.57,1.11)
  if(u.motion==='wheel')v.z=Math.sign(u.c.z)*1.42
  if(u.motion==='hand'||['screen','dials','cluster','dash','bootBadge','nameplate'].includes(id))v.set(1,.33,.05)
  if(id==='noseBadge'||id==='hood')v.set(-.44,1.34,.04)
  if(['wheelBadge','wheelHubCap'].includes(id))v.set(-.15,.1,Math.sign(u.c.z))

  miniCam.position.copy(center).addScaledVector(v.normalize(),Math.max(.014,len*2.13))
  miniCam.lookAt(center)
  const cp=r.clippingPlanes;r.clippingPlanes=[];r.setRenderTarget(photoTarget)
  r.render(miniScene,miniCam);r.readRenderTargetPixels(photoTarget,0,0,dim,dim,pixelBuffer)
  r.setRenderTarget(null);r.clippingPlanes=cp
  for(let y=0;y<dim;y++)ink.data.set(pixelBuffer.subarray(y*dim*4,(y+1)*dim*4),(dim-y-1)*dim*4)
  pen.putImageData(ink,0,0)
  const data=tile.toDataURL('image/webp',.9)
  cache.set(id,data);mini.clear();dirty=3;return data
 }
 function picture(){
  r.render(sc,cam)
  const out=document.createElement('canvas');out.width=cv.width;out.height=cv.height
  const ctx=out.getContext('2d');ctx.fillStyle='#f5f6f6';ctx.fillRect(0,0,out.width,out.height);ctx.drawImage(cv,0,0)
  const a=document.createElement('a');a.download='M5-F90-'+(ui.id||ui.sys||ui.scene||ui.view)+'.png';a.href=out.toDataURL('image/png');a.click()
 }
 function paint(i){for(let m of model.paints)m.color.set(palette[i]);dirty=3;cache.clear()}
 const quality=small?'lite':'fine'
 cv.dataset.model=model.refine?'start':quality
 async function refine(){
  if(!model.refine)return
  try{
   await model.refine()
   batch.rebuild()
   cache.clear();dirty=5
   cv.dataset.model=quality
  }catch{
   // The interactive shell remains usable even on a disrupted connection.
   cv.dataset.model='fallback'
  }
 }
 function qualityText(){
  const state=cv.dataset.model
  if(state==='fallback')return '当前使用快速模型，网络恢复后可重新选择画质'
  if(state==='start')return '正在后台加载'+(small?'轻量模型':'精细模型')
  return '当前使用'+(small?'轻量模型':'精细模型')
 }
 resize();update();focus(true);requestAnimationFrame(draw)
 return {measures:()=> (statFPS?'约 '+statFPS+' fps · ':'')+Math.round(r.info.render.triangles/1000)+'k 三角面 · '+r.info.render.calls+' 次绘制',focus,resize,update,by,cur,units,groupFor,zoom,thumb,picture,paint,palette,refine,qualityText,invalidate(){dirty=3},pause(x){paused=x;dirty=4}}
}
