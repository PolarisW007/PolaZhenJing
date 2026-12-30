import * as T from 'three'
import {define,pi,tau,sideName,wheel,wheelName} from './mechanics.js'

define('drive','shift','transmission',`
transmission|八速 M Steptronic 变速箱|8-speed M Steptronic|纵置在发动机后面。液力变矩器负责起步，行星齿轮和换挡元件组合出八个前进挡。Drivelogic 可改变换挡响应。|
converter|液力变矩器|Torque converter|起步时泵轮加速油液，涡轮接收动量。两轮存在转速差，挂挡停车时发动机仍能怠速。
pumpWheel|变矩器泵轮|Impeller|连接曲轴驱动的外壳。旋转的叶片把油液推向外缘，油再流向涡轮。|converter
turbineWheel|变矩器涡轮|Turbine runner|迎着泵轮送来的油流转动，经花键把扭矩送到输入轴。它靠油液驱动，增压器的涡轮靠废气驱动。|converter
stator|导轮与单向离合器|Stator and one-way clutch|起步时导轮改变回流方向，帮助增大涡轮侧扭矩。两轮转速接近后导轮可以自由转动。|converter
lockup|锁止离合器|Lock-up clutch|压紧后形成机械连接，缩小泵轮和涡轮的转速差，减少油液发热。|converter
lockDamper|锁止减振弹簧|Torsional damper|吸收锁止路径中的扭矩脉动，降低向传动轴传递的振动。|lockup
input|变速箱输入轴|Input shaft|通过花键接收变矩器涡轮的扭矩，向齿轮机构传递转动。
sunGear|太阳轮|Sun gear|位于齿轮组中心，对外啮合多个行星轮。改变三个构件中任意一个的转速约束，就能改变输出速比。
planet|行星轮|Planet gear|一边绕自身销轴转动，一边随行星架绕中心公转，同时与太阳轮和内齿圈啮合。|sunGear
carrier|行星架|Planet carrier|承载行星轮销轴。齿圈固定时，太阳轮驱动行星架可获得同向减速。|sunGear
annulus|内齿圈|Annulus|把内齿朝向行星轮。它可以作为输入、输出或反力构件，具体取决于换挡元件的结合状态。|sunGear
shiftPack|湿式多片离合器|Multi-disc clutch|油压推动活塞，摩擦片与钢片贴合，连接两个旋转构件。图中分组展示工作原理。
shiftBrake|变速箱制动器|Transmission brake|让齿轮机构中特定构件相对壳体保持静止，为其余构件提供反力。
atPump|变速箱油泵|Transmission oil pump|给离合器和阀体提供压力，同时给轴承、齿轮和液力变矩器供油。
valveBody|液压阀体|Hydraulic valve body|控制油流进入或离开不同压紧腔，使旧挡释放与新挡接合相衔接。
solenoid|换挡电磁阀|Shift solenoid|接收控制电流，调节相应油路的压力与流量，影响换挡快慢。|valveBody
egs|变速箱控制单元|EGS controller|根据输入转速、输出转速、驾驶指令和发动机扭矩，选择挡位并协调换挡。|valveBody
atFilter|变速箱滤油器|ATF filter|油底壳内的滤材截留摩擦碎屑，保护油泵、阀体和换挡电磁阀。|atPan
clutchPiston|换挡离合器压盘活塞|Clutch apply piston|阀体送来的油压在环形活塞上产生推力，夹紧钢片与摩擦片。|shiftPack
atPan|变速箱油底壳|Transmission oil pan|收集回流的自动变速箱油。它有独立的油路，与发动机曲轴箱的机油分开。
output|变速箱输出轴|Output shaft|在锁止、忽略滑差时，输出轴转速等于曲轴转速除以挡位速比。六挡速比 1.000，七、八挡为超速挡。
parkGear|驻车齿轮与棘爪|Parking lock|P 挡时棘爪机械锁住输出端。车轮旁的驻车制动另有执行机构。|output
gearMount|变速箱悬置|Transmission mount|在尾端承受变速箱载荷，通过橡胶隔振并与车身横梁连接。
`)
define('drive','drive','transfer',`
transfer|M xDrive 分动箱|Transfer case|后轴有直接传动路径。电控多片离合器改变前轴分支可传递的扭矩，前后分配随工况变化。|
transferClutch|分动箱多片离合器|Transfer clutch|压紧摩擦片可向前桥输送驱动力。2WD 时松开，前轮随车滚动，发动机扭矩只传到后轴。
transferMotor|分动箱执行电机|Transfer case actuator|将控制器的指令转换为压紧机构的位移，改变离合器传递扭矩的能力。
dropGear|分动箱链轮|Transfer sprockets|ATC13 分动箱通过链传动将扭矩从变速箱的轴线移到侧方的前传动轴。两个链轮的旋转方向相同。
transferChain|分动箱传动链|Transfer chain|围绕两个链轮运动，连接分动箱离合器输出端与前桥分支。断开驱动力后，前轮仍能经前传动轴带动链条随转。|dropGear
transferUnit|分动箱控制单元|M VTG control unit|根据车身稳定系统和驱动模式的请求调节前桥分支的压紧力。|transferMotor
frontProp|前传动轴|Front propeller shaft|从分动箱沿变速箱一侧向车头延伸，将前桥分支的扭矩送回前差速器。
frontDiff|前桥差速器|Front differential|将纵向输入转为横向输出，同时允许两个转向轮以不同速度滚动。|frontProp
frontCrown|前桥从动齿轮|Front crown wheel|接受前桥主动小齿轮的输入，带动前差速器壳旋转。|frontDiff
prop|后传动轴|Rear propeller shaft|沿中央通道向后传递扭矩。即便切换至 2WD，后传动轴仍然工作。
guibo|柔性联轴器|Flex disc|以交错螺栓连接两侧法兰，通过弹性变形降低冲击。|prop
propJoint|传动轴万向节|Propeller shaft joint|允许前后两段轴线存在小角度差，同时持续传递转矩。|prop
centreBearing|中间支承轴承|Centre support bearing|橡胶支架把轴承支在车身下方，限制长传动轴的摆动。|prop
`)
define('drive','diff','diff',`
diff|主动式 M 后桥差速器|Active M Differential|后桥主减速器带动差速机构。电控多片离合器调节锁止程度，以改变左右轮之间可传递的扭矩。|
diffPinion|后桥主动锥齿轮|Drive pinion|以较高转速输入主减速器，小齿轮带动横向大齿轮，完成减速和传动转向。
finalGear|后桥主减速齿圈|Crown wheel|与差速器壳相连。后桥主减速比为 3.15，理想输出扭矩相应放大。
sideGear|半轴齿轮|Side gear|分别连接左右后半轴。车辆转弯时，外侧齿轮转得更快，内侧转得更慢。
spider|差速行星锥齿轮|Differential pinion|直行时主要随壳体公转。两轮出现转速差时，齿轮还会绕自己的轴自转。
activeClutch|后桥锁止片组|Differential clutch pack|压紧后限制两侧车轮的相对转动。它调节后桥左右分配，分动箱调节前后轴分配。
diffMotor|后桥锁止电机|Differential actuator|按控制器要求驱动压紧机构，改变锁止片组能够传递的扭矩。
axle|驱动半轴|Half-shaft|四根半轴连接前后差速器与四个轮毂。两端的关节适应悬架跳动与转向。|
cvJoint|等速万向节|Constant velocity joint|在半轴与轮毂形成夹角时仍平稳传递转速。内端还能补偿轮跳带来的长度变化。|axle
cvBoot|半轴防尘套|CV boot|波纹橡胶随关节弯曲，把润滑脂留在关节内，将水和砂粒隔在外面。|cvJoint
cvSpline|外端花键轴|Stub axle|通过花键将等速节的转矩传入轮毂，紧固件保持轴向位置。|axle
`)
export function driveline(a){
 const {node:N,tick,B,C,L,R,ring,cog,G,weld,join,spring,detail}=a
 const at=(id,x,place='纵置变速箱',y=.425,z=0,opt)=>N(id,place,[x,y,z],opt)
 const spin=(g,rate,axis='x')=>tick(s=>g.rotation[axis]=rate(s))
 const angleIn=s=>s.scene==='shift'?s.crank-Math.min(.19,s.t)*2:s.crank
 const out=s=>s.scene==='shift'?s.transOut:s.wheel*3.15
 // The alloy casing is hidden in the cutaway lessons.
 const box=at('transmission',-.76,'发动机后方',.425,0,{shell:true})
 C(box,[0,0,0],.124,.431,'cast','x',30,.148)
 C(box,[-.285,0,0],.135,.198,'cast','x',30,.186)
 C(box,[.262,0,0],.092,.129,'cast','x',30,.126)
 for(let i=0;i<15;i++){
  const x=-.349+i*.045
  ring(box,[x,0,0],.142-x*.098,.112-x*.098,.009,'alloy')
 }
 for(let i=0;i<10;i++)B(box,[0,.136*Math.cos(i*.628),.136*Math.sin(i*.628)],[.48,.019,.012],'zinc').rotation.x=i*.628
 weld(box)
 const cv=at('converter',-1.061,'曲轴输出端',.425,0,{shell:true})
 C(cv,[0,0,0],.153,.126,'iron')
 for(let d of [-1,1])R(cv,[.059*d,0,0],.123,.029,'steel')
 spin(cv,s=>s.crank)
 for(let [id,x,r,num,color,sign] of [['pumpWheel',-1.016,.128,27,'warm',1],['turbineWheel',-1.087,.128,26,'cool',-1],['stator',-1.052,.069,15,'gold',1]]){
  let g=at(id,x,'液力变矩器内部'),inner=r*.52
  ring(g,[sign*.018,0,0],r,inner,.004,color)
  R(g,[sign*.015,0,0],r-.002,.004,color)
  ring(g,[0,0,0],inner+.003,inner-.004,.038,'steel')
  for(let i=0;i<num;i++){
   const b=i*tau/num,v=B(g,[0,r*.744*Math.cos(b),r*.744*Math.sin(b)],[.035,r*.47,.003],color)
   v.rotation.order='XYZ';v.rotation.set(b,.41*sign,.05)
  }
  weld(g)
  spin(g,s=>id==='pumpWheel'?s.crank:id==='turbineWheel'?angleIn(s):s.scene==='shift'?Math.max(0,s.t-.25)*23:0)
 }
 const lk=at('lockup',-1.129,'变矩器前端')
 ring(lk,[0,0,0],.139,.056,.009,'gold')
 ring(lk,[0,0,0],.053,.021,.016,'alloy')
 tick(s=>{lk.position.x-=.009*(s.scene==='shift'?s.shift:.4);lk.rotation.x=angleIn(s)})
 for(let i=0;i<6;i++){
  let b=i*pi/3
  const g=at('lockDamper',-1.117,'锁止盘 · 第 '+(i+1)+' 组',.425+.086*Math.cos(b),.086*Math.sin(b))
  const coil=spring(g,[0,0,0],.007,.053,.002,5,'dark')
  coil.rotation.x=b+pi/2
 }
 const input=at('input',-.933)
 C(input,[0,0,0],.019,.342,'machined')
 cog(input,[.06,0,0],.029,.016,18,'gold')
 spin(input,angleIn)
 const pump=at('atPump',-.955)
 ring(pump,[0,0,0],.078,.022,.037,'iron')
 cog(pump,[.017,0,0],.051,.014,21,'steel')
 for(let j=0;j<4;j++){
  const x=-.869+.104*j,place='第 '+(j+1)+' 组行星排'
  const sun=at('sunGear',x,place),ann=at('annulus',x,place),car=at('carrier',x,place)
  // Teaching set. The sun and planet pitch radii are in ratio 18:12. Nring = Nsun + 2 Nplanet.
  cog(sun,[0,0,0],.039,.037,18,'gold')
  cog(ann,[0,0,0],.104,.04,42,'steel',true)
  ring(car,[.024,0,0],.079,.054,.008,'alloy')
  ring(car,[.023,0,0],.028,.021,.009,'gold')
  let worlds=[]
  for(let i=0;i<3;i++){
   const b=tau*i/3, y=.067*Math.cos(b),z=.067*Math.sin(b)
   C(car,[0,y,z],.01,.058,'machined')
   L(car,[.023,0,0],[.023,y,z],.006,'alloy')
   const carrier=at('planet',x,place+' · 齿轮 '+(i+1)),body=cog(carrier,[0,y,z],.026,.035,12,'cool')
   worlds.push({carrier,body})
  }
  tick(s=>{
   const ai=angleIn(s),ao=out(s)
   const w1=ai+(ao-ai)*j/4, wc=ai+(ao-ai)*(j+1)/4
   sun.rotation.x=w1; ann.rotation.x=wc-(w1-wc)*18/42;car.rotation.x=wc
   for(let {carrier,body} of worlds){carrier.rotation.x=wc;body.rotation.x=pi/12-(w1-wc)*18/12}
  })
 }
 for(let j=0;j<5;j++){
  const brake=j>2,id=brake?'shiftBrake':'shiftPack'
  const g=at(id,-.918+j*.104,(brake?'壳体制动器 ':'换挡离合器 ')+(brake?j-2:j+1)),plates=[]
  for(let k=0;k<6;k++)plates.push(ring(g,[0,0,0],k%2?.095:.091,k%2?.057:.051,.004,k%2?'alloy':'bronze'))
  tick(s=>{
   const clamp=s.scene==='shift'?.5+.5*Math.cos(s.shift*pi+j*1.8):.55
   for(let i=0;i<6;i++)plates[i].position.x=(i-2.5)*(.0085-.004*clamp)
   g.rotation.x=brake?0:out(s)
  })
 }
 const af=at('atFilter',-.801,'油底壳内侧',.239)
 B(af,[0,0,0],[.267,.014,.189],'foam',.007)
 C(af,[-.078,.009,0],.036,.019,'dark','y')
 for(let i=0;i<3;i++){
  const p=at('clutchPiston',-.944+i*.104,'多片离合器 '+(i+1))
  ring(p,[0,0,0],.097,.048,.006,'bronze')
  tick(s=>p.position.x+=.009*(.5+.5*Math.cos(s.shift*pi+i*1.8)))
 }
 const valve=at('valveBody',-.721,'变速箱底面',.268),pan=at('atPan',-.746,'阀体下方',.225,0,{shell:true})
 B(valve,[0,0,0],[.423,.039,.249],'cast',.014)
 for(let i=0;i<11;i++)B(valve,[-.171+i*.031,-.021,-.039],[.014,.009,.144],'alloy')
 weld(valve)
 for(let i=0;i<8;i++){
  const g=at('solenoid',-.887+i*.038,'阀体 · 第 '+(i+1)+' 位',.259,.122)
  C(g,[0,0,0],.014,.063,i%2?'blue':'gold','z')
  C(g,[0,0,.031],.016,.011,'black','z')
 }
 B(at('egs',-.531,'液压单元尾部',.264,.015),[0,0,0],[.069,.051,.206],'plastic',.009)
 B(pan,[0,0,0],[.526,.044,.336],'dark',.014)
 for(let i=0;i<16;i++)B(pan,[-.231+.031*i,-.022,0],[.008,.013,.264],'iron')
 weld(pan)
 const output=at('output',-.463)
 C(output,[0,0,0],.026,.287,'steel')
 spin(output,out)
 const park=at('parkGear',-.46,'尾轴外缘'),pk=cog(park,[0,0,0],.068,.021,16,'alloy')
 B(park,[0,.057,.062],[.03,.029,.08],'gold',.005).rotation.x=-.62
 tick(s=>pk.rotation.x=out(s))
 B(at('gearMount',-.405,'变速箱尾段',.206),[0,0,0],[.091,.035,.687],'steel',.01)

 const tc=at('transfer',-.313,'变速箱后端',.4,.117,{shell:true})
 B(tc,[0,0,0],[.211,.222,.446],'cast',.039)
 for(let d of [-1,1])C(tc,[0,.016*d,.127*d],.109,.237,'alloy')
 const pack=at('transferClutch',-.326,'中央传动轴线')
 const set=[]
 for(let i=0;i<11;i++)set.push(ring(pack,[0,0,0],i%2?.084:.079,.039,.006,i%2?'brass':'machined'))
 tick(s=>{
  for(let i=0;i<11;i++)set[i].position.x=(i-5)*(s.drive==='2WD'?.012:s.drive==='4WD Sport'?.009:.0063)
  pack.rotation.x=out(s)
 })
 const motor=at('transferMotor',-.337,'分动箱外侧',.423,-.131)
 C(motor,[0,0,0],.051,.15,'dark')
 B(motor,[0,-.046,0],[.057,.038,.053],'plastic')
 const drop=at('dropGear',-.264,'分动箱内 · 前桥取力',.425)
 const sprockets=[0,1].map(i=>cog(drop,[0,-.038*i,.245*i],.061,.035,26,'steel'))
 const chain=at('transferChain',-.264,'分动箱输出链轮之间',.425)
 const points=[]
 for(const [center,b] of [[[0,0],0],[[-.038,.245],pi]])for(let i=0;i<=12;i++){
  const t=b+i*pi/12+.153
  points.push([0,center[0]-.064*Math.cos(t),center[1]-.064*Math.sin(t)])
 }
 // The straight runs connect tangent points on both sprockets.
 const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),true)
 const rollers=new T.InstancedMesh(new T.CylinderGeometry(.005,.005,.041,7),a.colors.gold,58)
 const mat=new T.Matrix4(),pt=new T.Vector3()
 chain.add(rollers);rollers.frustumCulled=false
 a.loop(chain,points,.005,'iron',90)
 function moveChain(w){
  for(let i=0;i<58;i++){
   path.getPointAt(((i/58+w*.064/path.getLength())%1+1)%1,pt)
   rollers.setMatrixAt(i,mat.makeRotationZ(pi/2).setPosition(pt))
  }
  rollers.instanceMatrix.needsUpdate=true
 }
 moveChain(0);rollers.computeBoundingSphere()
 tick(s=>{
  const w=s.wheel*3.15
  for(const m of sprockets)m.rotation.x=w
  if(chain.visible)moveChain(w)
 })
 B(at('transferUnit',-.287,'分动箱执行电机旁',.347,-.125),[0,0,0],[.093,.05,.091],'plastic',.007)
 const front=at('frontProp',-.841,'变速箱左侧',.373,.253)
 front.rotation.z=.034
 const rod=G(front)
 C(rod,[0,0,0],.024,1.125,'steel')
 for(let d of [-1,1]){
  C(rod,[d*.49,0,0],.039,.077,'iron')
  B(rod,[d*.49,.039,0],[.038,.008,.022],'zinc')
 }
 spin(rod,s=>s.wheel*3.15)
 const fd=at('frontDiff',-1.491,'前轴 · 油底壳旁',.3513,.267,{shell:true})
 C(fd,[0,0,0],.113,.177,'cast','z')
 C(fd,[.089,0,0],.063,.136,'iron')
 const fcr=at('frontCrown',-1.491,'前桥主减速器',.3513,.268)
 cog(fcr,[0,0,0],.094,.021,37,'gold',false,'z')
 spin(fcr,s=>s.wheel*.3553/.3513,'z')
 for(let [x,l,label] of [[.147,.677,'前段'],[.863,.715,'后段']]){
  const shaft=at('prop',x,label+' · 中央通道',.358)
  C(shaft,[0,0,0],.039,l,'iron')
  for(let d of [-1,1])C(shaft,[l*.467*d,0,0],.044,.033,'machined')
  B(shaft,[.11,.038,0],[.096,.002,.018],'alloy')
  spin(shaft,out)
 }
 const disk=at('guibo',-.172,'后传动轴前端',.358)
 ring(disk,[0,0,0],.073,.036,.036,'rubber')
 for(let j=0;j<6;j++)C(disk,[0,.057*Math.cos(j*pi/3),.057*Math.sin(j*pi/3)],.009,.05,'alloy','x',6)
 weld(disk);spin(disk,out)
 const j=at('propJoint',.494,'传动轴中段',.358)
 for(let axis of ['y','z'])C(j,[0,0,0],.019,.118,'alloy',axis)
 R(j,[0,0,0],.056,.009,'steel')
 spin(j,out)
 const st=at('centreBearing',.416,'中央通道横梁',.358)
 ring(st,[0,0,0],.071,.044,.044,'rubber')
 B(st,[0,.057,0],[.04,.018,.234],'iron')
 const df=at('diff',1.478,'后轴中间',.3553,0,{shell:true})
 C(df,[0,0,0],.144,.302,'iron','z')
 C(df,[-.171,0,0],.077,.162,'cast','x',24,.052)
 for(let i=0;i<9;i++)B(df,[.136,0,(i-4)*.029],[.024,.191,.011],'alloy')
 weld(df)
 const pinion=at('diffPinion',1.308,'后桥输入端',.3553)
 C(pinion,[0,0,0],.033,.174,'steel')
 cog(pinion,[.078,0,0],.042,.046,13,'gold')
 spin(pinion,out)
 const crown=at('finalGear',1.491,'后轴中心',.3553,.057)
 cog(crown,[0,0,0],.122,.031,41,'alloy',false,'z')
 spin(crown,s=>s.wheel,'z')
 for(let d of [-1,1]){
  const g=at('sideGear',1.491,sideName(d)+'侧半轴端',.3553,d*.051)
  cog(g,[0,0,0],.044,.014,18,'gold',false,'z')
  spin(g,s=>s.spin(false,d),'z')
  const p=at('spider',1.491,d>0?'差速器上侧':'差速器下侧',.3553)
  const geo=cog(p,[0,d*.045,0],.034,.023,14,'cool',false,'y')
  C(p,[0,0,0],.006,.122,'steel','y')
  tick(s=>{p.rotation.z=s.wheel;geo.rotation.x=d*(s.spin(false,1)-s.wheel)*18/14})
 }
 const active=at('activeClutch',1.491,'右侧半轴出口',.3553,-.115)
 const faces=Array.from({length:9},(_,i)=>ring(active,[0,0,0],i%2?.086:.091,.038,.005,i%2?'gold':'machined','z'))
 tick(s=>{
  active.rotation.z=s.spin(false,-1)
  const v=s.scene==='diff'?s.t:.22
  for(let i=0;i<9;i++)faces[i].position.z=(i-4)*(.009-.0038*v)
 })
 C(at('diffMotor',1.556,'后桥差速器后方',.463,-.153),[0,0,0],.038,.128,'dark')
 for(let f of [true,false])for(let d of [-1,1]){
  const name=wheelName(f,d)+'轮',pos=wheel(f,d),[x,y,z]=pos,zi=f?(d>0?.36:.175):d*.169
  const zo=z-d*.112,del={side:d,front:f},h=y-.003
  const n=(id,sub='',p=[x,y,0])=>N(id,name+sub,p,del)
  const g=n('axle'),shaft=L(g,[0,0,zi],[0,0,zo],.017,'steel')
  const joint=[0,1].map((outer)=>{
   const p=outer?'外端':'内端',j=n('cvJoint',p,[x,h,outer?zo:zi]),boot=n('cvBoot',p,[x,h,outer?zo:zi])
   C(j,[0,0,0],.052,.071,'iron','z')
   R(j,[0,0,0],.049,.006,'alloy','z')
   let sign=outer?-d:d
   for(let i=0;i<6;i++)C(boot,[0,0,(.039+i*.011)*sign],.051-.005*i,.013,'rubber','z',detail?20:12,.041-.005*i)
   weld(boot)
   return {j,boot,outer}
  })
  const stub=n('cvSpline','外端',[x,y,z])
  C(stub,[0,0,-.052*d],.023,.137,'machined','z')
  tick(s=>{
   const lift=s.lift(f,d),angle=f?s.angle(d):0,spin=s.spin(f,d),end=[-.112*d*Math.sin(angle),lift,z-.112*d*Math.cos(angle)]
   join(shaft,[0,-.003,zi],end)
   stub.position.y+=lift;stub.rotation.set(0,angle,spin)
   for(let {j,boot,outer} of joint){
    if(outer)j.position.set(x+end[0],y+lift,end[2])
    j.rotation.set(0,outer?angle:0,spin)
    boot.position.copy(j.position)
    boot.rotation.set(-Math.atan((lift+.003)/(zo-zi)),outer?angle*.43:0,spin)
   }
  })
 }
}
