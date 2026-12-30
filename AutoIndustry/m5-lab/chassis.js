import * as T from 'three'
import {book,define,pi,tau,V,clip,wheelName,wheel,sideName} from './mechanics.js'
define('chassis','bump','',`
frontFrame|前桥副车架|Front subframe|位于油底壳下方，连接动力总成支点、下部导向臂和转向机，把前轮载荷送入车身。
rearFrame|后桥副车架|Rear subframe|为五连杆和后差速器提供安装基准。M5 后桥副车架刚性连接车身，提高车轮定位精度。
frameMount|副车架连接座|Subframe mount|将前后桥的纵向力和横向力传给车身。图中可对照前后桥安装点的位置。
towerBrace|前舱加强撑杆|Front strut brace|把两侧减振塔附近的支点与前围相连，限制转弯时支点间的相对位移。|frontFrame
knuckle|轮架与转向节|Wheel carrier|轮毂轴承、制动钳和悬架球头在这里汇合。前转向节绕转向轴线摆动，轮毂可在内部独立旋转。
upperArm|前桥上叉臂|Upper wishbone|两端固定在车身上，外侧通过球头连接转向节上端。上、下导向件共同规定前轮跳动的轨迹。|frontFrame
lowerArm|前桥下横臂|Front lower control arm|从前副车架伸向下球头，承担较多横向载荷，并与另一根下部连杆构成下导向平面。|frontFrame
tensionStrut|前桥拉力杆|Tension strut|斜向连接轮架下部与副车架，承担制动产生的纵向力，配合下横臂定位前轮。|frontFrame
trailingArm|后桥纵向导臂|Trailing link|从后轮向车头方向伸出，约束轮心前后运动，接收加速和制动载荷。|rearFrame
rearUpper|后桥上横臂|Rear upper link|连接轮架上端与车内侧支点，影响轮跳时轮面的倾斜角。|rearFrame
rearLower|后桥下横臂|Rear lower link|后桥下方的主要横向支承，与上部杆件一起控制后轮外倾。|rearFrame
toeLink|后桥前束杆|Toe control link|决定轮胎前端相对车身的朝向，使悬架压缩时的前束变化可控。|rearFrame
camberLink|后桥导向连杆|Rear guide link|与其余四根连杆共同限定后轮的空间轨迹，兼顾外倾、纵向定位和侧向刚度。|rearFrame
ballJoint|悬架球头|Ball joint|球面连接允许摆臂与轮架之间改变角度，同时传递悬架作用力。|knuckle
armBush|悬架衬套|Suspension bushing|支点外层与摆臂连接，内层通过螺栓定位，中间的弹性材料吸收部分振动。
strut|电子可调减振器|Adaptive damper|活塞迫使油液流过受控阀口，消耗悬架振动能量。改变油流阻力就能改变阻尼。
spring|螺旋弹簧|Coil spring|压缩时储存弹性势能，伸展时释放。车轮越过凸起后，减振器让弹簧尽快稳定下来。|strut
strutRod|减振器活塞杆|Damper piston rod|一端连到塔顶，另一端带动筒内活塞。车轮上跳时，露出的杆段缩短。|strut
strutTop|减振器上支座|Top mount|上支座把弹簧和减振器的反力传入减振塔，同时隔离一部分高频振动。|strut
springSeat|弹簧托盘|Spring perch|支承弹簧末圈，把弹簧的轴向力传到减振器下部或悬架支承点。|strut
bumpStop|缓冲限位块|Bump stop|大压缩行程末段参与承载，减缓零件接近行程极限时的冲击。|strut
edc|减振器控制阀|EDC valve|根据车身和车轮的运动调节油液通道。舒适、运动和运动增强模式有不同的阻尼策略。|strut
antiRoll|横向稳定杆|Anti-roll bar|左右轮行程不同时杆身发生扭转，抵抗车身侧倾。两轮同步越过同一条减速带时，杆身扭转较小。
dropLink|稳定杆连杆|Drop link|连接稳定杆端部与车轮一侧的悬架，将垂直运动传给扭杆。|antiRoll
hub|轮毂法兰|Wheel hub|车轮螺栓把轮圈夹在法兰上，轴承允许法兰相对轮架旋转。|knuckle
hubBearing|轮毂轴承|Wheel bearing|承受车重和横向载荷，滚动体允许车轮相对固定的轴承座连续转动。|hub
wheelBolt|车轮螺栓|Wheel bolt|每轮五颗，四轮共二十颗。预紧力把轮圈、制动盘合头和轮毂法兰压紧。|rim
tpms|胎压传感器|Tyre pressure sensor|安装在轮圈内侧，随车轮一起旋转，把胎压和温度信息无线传回车辆。|tire
`)
define('control','brake','',`
rotor|M 复合制动盘|M compound disc|前盘 395 × 36 mm，后盘 380 × 28 mm。两侧摩擦环之间留有通风道，制动时夹紧摩擦面把动能转成热。
discHat|制动盘合头|Disc bell|连接摩擦环和轮毂法兰。复合式结构将承受高温的外环与中心连接部分分开。|rotor
ventFin|盘内通风筋|Ventilation vanes|连接两片摩擦环，随盘旋转时将空气从中心引向外缘，带走部分热量。|rotor
splashGuard|制动盘防护板|Splash shield|位于制动盘内侧，隔开部分飞溅物并减少附近球头受到的热辐射。|rotor
caliper|M 复合制动钳|M compound caliper|前轮为六活塞固定式，后轮为单活塞浮动式。钳体随轮架跳动，盘在钳口中旋转。
brakePiston|制动钳活塞|Brake piston|前钳两侧各三只活塞向内推压制动片。后钳只有内侧活塞，外片靠钳体滑移压紧。|caliper
pad|制动片|Brake pad|钢背板承接活塞压力，摩擦材料接触制动盘。演示把真实的微小间隙放大，便于观察。|caliper
padSensor|制动片磨损传感器|Brake wear sensor|磨损到一定程度后，传感器回路发生变化，车辆可据此提示检查制动片。|pad
parkingMotor|电子驻车执行器|Parking brake actuator|后轮上的电机和减速机构使驻车制动建立并保持夹紧力。|caliper
brakeLine|制动硬管|Brake pipe|把液压控制单元输出的压力传到各轮，沿车身固定布置。|master
brakeHose|制动软管|Brake hose|连接车身硬管与轮边制动钳，随车轮转向和悬架跳动弯曲。|caliper
master|制动主缸|Tandem master cylinder|把踏板和助力器的推力转换为两套液压回路的压力。控制单元再按车轮状态分配压力。
booster|制动助力器|Brake booster|放大驾驶员的踏板作用力，将推力送进主缸。|master
brakeReservoir|制动液储液罐|Brake fluid reservoir|补偿制动片逐渐磨损导致的液量变化，并给主缸补液。|master
abs|DSC 液压单元|DSC hydraulic modulator|电磁阀和回流泵分别调节各轮压力。ABS 抑制过度滑移，DSC 还可以单独制动某个车轮。||wet
returnPump|ABS 回流泵|ABS return pump|减压阶段流出的制动液经泵送回回路，给下一次调压创造条件。|abs|wet
speedSensor|轮速传感器|Wheel speed sensor|读取轮毂编码环的变化，向控制器提供四轮速度。某一轮突然减速可能意味着接近抱死。|abs|wet
encoder|轮速编码环|Wheel speed encoder|随轮毂旋转，让传感器获得一串脉冲。转得越快，单位时间内脉冲越多。|speedSensor|wet
imu|横摆率与加速度传感器|Yaw rate sensor|测量车身绕竖直轴转动的速度及加速度。DSC 将实测姿态与驾驶员要求的方向比较。|abs|wet
`)
define('control','steer','steerRack',`
steerRack|齿轮齿条式转向机|Steering rack|方向盘带动小齿轮旋转，齿条左右移动，通过两侧横拉杆改变前轮方向。|
rackBar|转向齿条|Rack bar|把小齿轮的旋转转换为横向位移。不同齿段和转向几何共同决定方向盘与车轮的转角关系。
pinion|转向小齿轮|Steering pinion|与齿条啮合，把转向柱转动转换为横向推力。
column|转向管柱|Steering column|连接方向盘与中间轴，穿过前围将驾驶员的输入传到转向机。
joint|转向中间轴与万向节|Steering intermediate shaft|用万向节补偿方向盘与转向机之间的角度差，绕开踏板和前围。|column
eps|电动助力电机|EPS motor|按车速、方向盘输入和驾驶模式提供辅助力。低速时较轻，高速时保留更多路感。
angleSensor|转向角传感器|Steering angle sensor|读取方向盘角度和转速，向助力转向与车身稳定控制器提供驾驶意图。|column
tieRod|转向横拉杆|Steering tie rod|将齿条的位移传给转向节。左右转向臂的几何关系使弯内前轮转角更大。
rackBoot|转向机防尘套|Rack gaiter|包住横拉杆内球头，随齿条伸缩，防止水和灰尘进入。
`)
define('chassis','bump','hub',`
bearingSeal|轮毂轴承密封圈|Bearing seal|挡住道路泥水，同时保留轴承中的润滑脂。内外密封唇沿滚道侧面贴合。|hubBearing
bearingBalls|滚珠与保持架|Ball cage|保持架让一圈滚珠彼此隔开并沿内外圈滚道运动，轮毂轴承可以同时承受径向和轴向力。|hubBearing
valveStem|轮胎气门嘴|Tyre valve|穿过轮圈接到胎压传感器附近，气门芯允许充气并保持轮胎内的压力。|rim
camberBolt|后桥定位偏心螺栓|Eccentric adjuster|偏心垫片转动时会小幅移动连接点，使车轮定位角可调。|rearLower
dustBoot|减振器防尘罩|Damper dust boot|波纹罩盖住活塞杆的一部分。它随悬架行程伸缩，隔开沙粒和水花。|strut
springPad|弹簧隔振垫|Spring isolator|位于螺旋弹簧与托盘接触处，避免金属直接摩擦，减小高频振动。|spring
damperEye|后减振器下吊耳|Lower damper eye|连接后悬架下方安装点，随车轮起伏改变支点角度。|strut
edcLead|减振器电控引线|Damper wiring|将控制器的电信号送到减振器阀体，弯曲余量用来适应轮跳。|edc
swayBush|稳定杆固定胶套|Anti-roll bar bush|支承扭杆中部，限制横向窜动，同时允许扭杆绕轴线转动。|antiRoll
`)
define('control','brake','caliper',`
padBack|制动片钢背板|Backing plate|活塞先压在背板上。背板把推力分布到摩擦材料，帮助定位制动片。|pad
guidePin|后制动钳导向销|Rear caliper guide pin|固定支架上的两根销限定浮动钳的滑动方向。内片接触制动盘后，钳体沿销移动，让外片也压到盘面上。
guideBoot|后钳导向销防尘套|Guide pin bellows|柔性护套随着钳体滑动而压缩或伸展，减少水和灰尘进入滑动面。|guidePin
padPin|前制动片定位销|Pad retaining pin|横穿固定钳的窗口，限制制动片脱位，同时允许制动片沿销轴向盘面移动。
padSpring|制动片防振弹片|Anti-rattle spring|给制动片施加轻微预紧，抑制松动时的敲击声。
pistonSeal|制动活塞密封圈|Caliper piston seal|环形密封限制制动液泄漏。释放油压后，密封圈的弹性变形帮助活塞回退少许。|brakePiston
pistonBoot|制动活塞防尘套|Caliper piston boot|覆盖活塞靠外的一段，阻止粉尘和水接触活塞表面。|brakePiston
bleedScrew|制动钳排气螺钉|Bleeder screw|位于液压腔较高处，提供排出管路中空气的通道。空气压缩性高，会影响液压响应。
rotorScrew|制动盘定位螺钉|Disc retaining screw|车轮取下后仍将制动盘定位在轮毂上。装车夹紧力主要由车轮螺栓提供。|discHat
masterPiston|主缸活塞与推杆|Master piston and pushrod|推杆把助力器输出送入主缸。活塞向前移动后，液压腔内的压力升高。|master
`)
define('control','steer','steerRack',`
epsControl|电动转向控制器|EPS control unit|结合转向扭矩和车速计算电机电流，控制转向助力大小。|eps
tieJoint|横拉杆外球头|Tie rod end|允许转向节和横拉杆在不同高度下保持连接，适应转向和轮跳同时发生。|tieRod
columnTorque|转向扭矩传感器|Steering torque sensor|测量驾驶员施加在转向轴上的扭矩，给电动助力提供需求信号。|column
clockSpring|方向盘游丝|Clock spring|柔性排线盘绕在转向轴外，让方向盘转动时安全气囊和按键仍保持连接。|column
rackBush|齿条导向套|Rack guide bush|支承齿条两端，允许其沿轴向滑动，限制径向松动。|rackBar
`)
export function runningGear(a){
 const ball=new T.SphereGeometry(.008,10,7)
 const {node:N,tick,B,C,L,R,ring,G,cog,join,spring,hose,weld,detail}=a
 const idName=id=>book[id].name
 const zero=[0,0,0]
 for(let f of [true,false]){
  const x=f?-1.491:1.491,xf=f?1:-1,pos=f?'前轴':'后轴'
  const frame=N(f?'frontFrame':'rearFrame',pos,[x,.206,0])
  for(let d of [-1,1]){
   const at=d*.38
   B(frame,[.034,0,at],[.806,.091,.091],'cast',.018)
   L(frame,[-.362,0,at],[.293,.008,at*.41],.027,'alloy')
   B(frame,[.33*d,0,0],[.099,.064,.786],'cast',.021)
   for(let t of [-1,1]){
    const mount=N('frameMount',pos+' · '+sideName(d)+(t>0?'后':'前'),[x+t*.324,.267,at],{front:f,side:d})
    C(mount,zero,.061,.089,f?'iron':'cast','y')
    C(mount,[0,.048,0],.022,.055,'alloy','y',6)
   }
   if(f){
    const brace=N('towerBrace',sideName(d)+'前悬架塔顶',[x,.832,d*.575],{side:d})
    L(brace,zero,[.547,.086,-.36*d],.021,'dark')
    for(let [p,q]of [[0,0],[.547,-.36*d]])C(brace,[p,p*.157,q],.028,.045,'alloy','y',8)
   }
  }
  const sway=N('antiRoll',pos,[x+xf*.238,.285,0],{front:f})
  hose(sway,[[-xf*.204,.057,-.601],[0,0,-.536],[0,0,-.36],[0,0,.36],[0,0,.536],[-xf*.204,.057,.601]],.016,'mBlue')
 }
 const bulk=N('master','发动机舱左后侧',[-.997,.734,.494])
 C(bulk,zero,.038,.233,'alloy')
 C(bulk,[-.113,0,0],.045,.03,'iron')
 C(N('booster','前围 · 驾驶席前方',[-.868,.72,.494]),zero,.127,.09,'dark')
 const res=N('brakeReservoir','制动主缸上方',[-.995,.798,.494])
 B(res,zero,[.125,.08,.091],'ceramic',.012)
 C(res,[0,.041,0],.035,.024,'black','y')
 const abs=N('abs','发动机舱侧面',[-1.196,.687,.559])
 B(abs,zero,[.126,.122,.102],'alloy',.009)
 B(abs,[0,0,.07],[.132,.134,.063],'plastic',.01)
 for(let i=0;i<6;i++)C(abs,[-.041+.041*(i%3),.067,(i<3?1:-1)*.026],.011,.029,'gold','y',6)
 weld(abs)
 C(N('returnPump','DSC 液压单元侧方',[-1.195,.688,.474]),zero,.058,.096,'iron','z')
 B(N('imu','中央通道内',[.118,.437,0]),zero,[.113,.044,.097],'plastic',.01)
 const rack=N('steerRack','前桥横梁前侧',[-1.647,.324,0],{shell:true})
 C(rack,zero,.043,.893,'cast','z')
 for(let d of [-1,1])R(rack,[0,0,d*.411],.044,.009,'alloy','z')
 const slide=N('rackBar','转向机内',[-1.647,.324,0])
 C(slide,zero,.018,1.023,'machined','z')
 for(let i=0;i<21;i++)B(slide,[.015,.004,.218+i*.01],[.01,.021,.005],'steel')
 weld(slide);tick(s=>slide.position.z+=s.steer*.144)
 const pin=N('pinion','转向机左端',[-1.609,.337,.319])
 cog(pin,zero,.026,.032,16,'gold',false,'y');tick(s=>pin.rotation.y=s.hand)
 const eps=N('eps','齿条旁',[-1.713,.324,.064])
 C(eps,zero,.057,.276,'dark','z')
 B(eps,[0,.039,0],[.127,.070,.132],'grey',.01)
 C(eps,[0,0,.12],.068,.056,'iron','z')
 const col=N('column','驾驶席仪表板下',[-.276,.895,.396])
 const axis=V(.963,.269,0).normalize()
 L(col,[-.388,-.108,0],zero,.027,'steel')
 C(col,[-.15,-.04,0],.057,.18,'plastic').rotation.z=-pi*.5+.272
 tick(s=>col.quaternion.setFromAxisAngle(axis,s.hand))
 const mp=N('masterPiston','主缸内部',[-.984,.733,.494])
 C(mp,zero,.017,.194,'machined')
 for(let v of [-1,1])C(mp,[v*.046,0,0],.029,.027,'bronze')
 tick(s=>mp.position.x-=s.brake*.031)
 B(N('epsControl','转向电机侧面',[-1.736,.339,.113]),zero,[.086,.088,.115],'plastic',.012)
 ring(N('columnTorque','转向柱下端',[-.621,.794,.396]),zero,.039,.028,.036,'steel')
 ring(N('clockSpring','方向盘后方',[-.367,.867,.396]),zero,.068,.033,.013,'dark')
 const mid=N('joint','驾驶席脚部前方')
 hose(mid,[[-.664,.787,.396],[-.917,.636,.398],[-1.367,.462,.438],[-1.609,.337,.319]],.019,'steel')
 for(let [x,y,z] of [[-.917,.636,.398],[-1.367,.462,.438]])C(mid,[x,y,z],.037,.067,'alloy','z')
 R(N('angleSensor','方向盘后方',[-.386,.869,.396]),zero,.063,.012,'navy')
 for(let f of [true,false])for(let d of [-1,1]){
  const [x,y,z]=wheel(f,d),name=wheelName(f,d)+'轮',side={front:f,side:d}
  const n=(id,suf='',p=[x,y,z],opt={})=>N(id,name+suf,p,{...side,...opt})
  const rearTravel=s=>.003*clip((Math.max(s.park,s.brake)-.42)/.58)
  const travelAt=(k,s)=>k*(f?.003*s.brake:k*d>0?rearTravel(s):.003*clip(Math.max(s.park,s.brake)/.42))
  function moving(id,spin=false,visible=false,suf=''){
   const g=n(id,suf,[x,y,z],{exposed:visible,motion:'wheel'})
   tick(s=>{g.position.y+=s.lift(f,d);g.rotation.set(0,f?s.angle(d):0,spin?s.spin(f,d):0)})
   if(!f&&['caliper','parkingMotor','pistonSeal','pistonBoot','bleedScrew','padSpring'].includes(id)){
    tick(s=>g.position.z-=d*rearTravel(s))
   }
   return g
  }
  const kn=moving('knuckle')
  C(kn,[0,0,-d*.091],.079,.073,'cast','z')
  for(let k of [-1,1]){
   L(kn,[0,.035*k,-d*.102],[0,k*(f?.184:.139),-d*.146],.033,'cast')
   C(kn,[0,k*(f?.184:.139),-d*.146],.041,.039,'alloy','y')
  }
  if(f)L(kn,[-.01,0,-d*.106],[-.144,-.032,-d*.126],.024,'cast')
  const hub=moving('hub',true)
  C(hub,zero,.082,.048,'iron','z')
  C(hub,[0,0,.047*d],.036,.068,'machined','z')
  ring(moving('hubBearing'),[0,0,-.049*d],.064,.032,.044,'steel','z')
  const tp=moving('tpms',true)
  B(tp,[.227,0,-d*.065],[.016,.059,.039],'plastic',.003)
  C(tp,[.217,0,.017*d],.005,.108,'rubber','z')
  for(let i=0;i<5;i++){
   const b=tau*i/5,xx=.056*Math.cos(b),yy=.056*Math.sin(b)
   const bolt=moving('wheelBolt',true,true,' · 第 '+(i+1)+' 颗')
   C(bolt,[xx,yy,.038*d],.007,.061,'steel','z',12)
   C(bolt,[xx,yy,.077*d],.011,.021,'machined','z',6)
  }
  const links=f?[
   ['upperArm',[-.176,.571,.461],[0,.536,.657],[.172,.571,.46]],
   ['lowerArm',[.138,.237,.346],[.027,.186,.679]],
   ['tensionStrut',[-.335,.197,.402],[-.029,.184,.663]]
  ]:[
   ['trailingArm',[-.419,.245,.566],[-.07,.251,.691]],
   ['rearUpper',[-.106,.457,.367],[-.036,.501,.662]],
   ['rearLower',[.119,.209,.318],[.026,.201,.669]],
   ['toeLink',[.251,.314,.365],[.108,.313,.674]],
   ['camberLink',[.197,.424,.384],[.049,.466,.674]]
  ]
  for(let [id,a1,b,a2] of links){
   const g=n(id,'',[x,0,0])
   const outer=n('ballJoint',' · '+idName(id),[x+b[0],b[1],b[2]*d])
   C(outer,zero,.027,.065,'machined','y')
   C(outer,zero,.036,.034,'dark','y')
   tick(s=>outer.position.y+=s.lift(f,d))
   for(let p of [a1,a2].filter(Boolean)){
    let [px,py,pz]=p,from=[px,py,d*pz],to=[b[0],b[1],d*b[2]]
    const arm=L(g,from,to,id==='rearLower'?.036:id==='lowerArm'?.031:.024,'alloy')
    const bush=n('armBush',' · '+idName(id)+(a2?(px>0?'后支点':'前支点'):''),[x+px,py,d*pz])
    C(bush,zero,.039,.071,'iron');C(bush,zero,.026,.073,'rubber');C(bush,zero,.013,.084,'machined')
    tick(s=>{to[1]=b[1]+s.lift(f,d);join(arm,from,to)})
   }
  }
  const st=f?.583:.552,top=f?.82:.904,bottom=.329
  const fixed=(id,h)=>n(id,'',[x,h,d*st])
  const tube=fixed('strut',bottom+.093),springLow=bottom+.17
  C(tube,zero,.038,.217,'dark','y')
  C(tube,[0,.105,0],.043,.023,'machined','y')
  C(tube,[0,-.104,0],.043,.068,'steel','x')
  const rod=fixed('strutRod',top-.168)
  C(rod,zero,.018,.327,'machined','y')
  const plate=fixed('strutTop',top)
  C(plate,zero,.094,.034,'iron','y')
  C(plate,[0,.033,0],.052,.049,'rubber','y')
  C(plate,[0,.063,0],.016,.019,'machined','y',6)
  const perch=fixed('springSeat',springLow)
  C(perch,zero,.096,.016,'steel','y')
  const coil=fixed('spring',0),len=top-springLow-.023
  spring(coil,zero,.068,len,.009,6,'blue')
  const stop=fixed('bumpStop',top-.055)
  for(let j=0;j<3;j++)C(stop,[0,-.023*j,0],.036-j*.003,.022,'foam','y')
  const valve=fixed('edc',bottom+.086)
  C(valve,[0,.018,-d*.051],.022,.079,'grey','y')
  B(valve,[0,.063,-d*.051],[.035,.032,.034],'navy',.004)
  tick(s=>{
   let h=s.lift(f,d)
   for(let o of [tube,perch,valve])o.position.y+=h
   coil.position.y=springLow+(len+h)*.5;coil.scale.y=1-h/len
  })
  const drop=n('dropLink','',[x,.342,d*.601]),link=L(drop,zero,[.075,.17,0],.012,'steel')
  tick(s=>join(link,zero,[.075,.17+s.lift(f,d),0]))
  if(f){
   const tie=n('tieRod','',[x,.324,0]),arm=L(tie,[-.156,0,.431*d],[-.144,-.003,.685*d],.015,'machined')
   tick(s=>{let b=s.angle(d);join(arm,[-.156,0,.431*d+s.steer*.144],[-.144*Math.cos(b)-.126*d*Math.sin(b),-.003+s.lift(f,d),z+.144*Math.sin(b)-.126*d*Math.cos(b)])})
   const boot=n('rackBoot','',[-1.647,.324,d*.418])
   for(let i=0;i<8;i++)C(boot,[0,0,d*i*.014],.04-i*.002,.013,'rubber','z',16,.031-i*.002)
   weld(boot);tick(s=>boot.scale.z=1+s.steer*d*.85)
  }

  const r=f?.1975:.19,z0=.002*d
  const rot=moving('rotor',true,true),fins=moving('ventFin',true,true)
  for(let side of [-1,1]){
   const t=z0+side*(f?.014:.01)
   ring(rot,[0,0,t],r,.105,.008,'steel','z',detail?88:48)
   for(let j=0;j<(detail?26:16);j++)for(let k=0;k<3;k++){
    const b=j*tau/(detail?26:16)+k*.054,h=r-.012-k*.023
    C(rot,[h*Math.cos(b),h*Math.sin(b),t+.004*side],.003,.00045,'dark','z',8)
   }
  }
  for(let j=0;j<36;j++){
   const b=j*tau/36
   B(fins,[.151*Math.cos(b),.151*Math.sin(b),z0],[.075,.004,f?.020:.012],'cast').rotation.z=b-.22
  }
  weld(rot);weld(fins)
  const hat=moving('discHat',true,true)
  ring(hat,[0,0,z0],.119,.087,.012,'zinc','z')
  C(hat,[0,0,z0],.09,.053,'dark','z')
  for(let i=0;i<12;i++)C(hat,[.099*Math.cos(i*pi/6),.099*Math.sin(i*pi/6),z0+.008*d],.006,.008,'dark','z',6)
  weld(hat)
  ring(moving('splashGuard'),[0,0,-d*.042],r-.004,.071,.003,'dark','z')
  const cal=moving('caliper',false,true),cx=f?.161:-.157,c=f?.192:.137
  for(let i of [-1,1]){
   B(cal,[cx,0,.051*i],[.077,c,.034],'mBlue',.014)
   B(cal,[cx+.013*(f?1:-1),0,.068*i],[.046,c*.76,.014],'blue',.006)
   B(cal,[(r+.009)*(f?1:-1),i*c*.285,0],[.022,.041,.132],'mBlue',.008)
  }
  if(!f)for(const sign of [-1,1]){
   const suffix=sign>0?' · 上销':' · 下销',row=c*.492*sign
   const guide=moving('guidePin',false,false,suffix)
   C(guide,[cx,row,-.047*d],.007,.099,'machined','z')
   C(guide,[cx,row,-.094*d],.012,.014,'steel','z',6)
   const boot=moving('guideBoot',false,false,suffix)
   for(let i=0;i<5;i++)C(boot,[cx,row,-(.055+i*.005)*d],.012,.004,'rubber','z',12,.009)
   tick(s=>boot.position.z-=d*rearTravel(s)*.5)
  }
  const race=moving('bearingBalls')
  for(let row of [-1,1]){
   const h=-.049*d+row*.011
   ring(race,[0,0,h],.047,.043,.007,'bronze','z')
   for(let i=0;i<14;i++){
    let t=tau*i/14+row*pi/28
    a.mesh(race,ball,[.046*Math.cos(t),.046*Math.sin(t),h],'machined')
   }
  }
  weld(race)
  tick(s=>race.rotation.z=s.spin(f,d)*.47)
  const seal=moving('bearingSeal')
  for(let row of [-1,1])ring(seal,[0,0,-.049*d+row*.022],.059,.038,.004,'rubber','z')
  C(moving('valveStem',true,true),[.217,0,.096*d],.0055,.053,'black','z')
  const bootSleeve=fixed('dustBoot',top-.107)
  for(let j=0;j<8;j++)C(bootSleeve,[0,-.011*j,0],.036,.012,'rubber','y',16,.031)
  weld(bootSleeve)
  tick(s=>bootSleeve.scale.y=1-1.47*s.lift(f,d))
  const iso=fixed('springPad',springLow+.012)
  ring(iso,zero,.087,.047,.008,'rubber','y')
  tick(s=>iso.position.y+=s.lift(f,d))
  const edcline=fixed('edcLead',bottom+.147)
  hose(edcline,[[0,0,-d*.054],[.046,.086,-.117*d],[.061,.178,-.082*d],[.108,.301,-.053*d]],.004,'black')
  tick(s=>{edcline.position.y+=s.lift(f,d);edcline.scale.y=1-s.lift(f,d)/.3})
  ring(n('swayBush','内侧',[x+(f?1:-1)*.238,.285,.367*d]),zero,.031,.016,.065,'rubber','z')
  if(!f){
   const eye=fixed('damperEye',bottom-.102)
   ring(eye,zero,.047,.021,.081,'iron')
   tick(s=>eye.position.y+=s.lift(f,d))
   const cam=n('camberBolt','内侧',[x+.119,.21,.318*d])
   C(cam,zero,.011,.106,'alloy','x',6)
   C(cam,[.044,.005,0],.028,.005,'steel')
  }
  if(f){
   const tieJoint=moving('tieJoint')
   C(tieJoint,[-.144,-.03,-d*.126],.023,.061,'machined','y')
   R(tieJoint,[-.144,-.03,-d*.126],.021,.009,'rubber','y')
   ring(n('rackBush','内侧',[-1.647,.324,d*.424]),zero,.031,.018,.035,'gold','z')
  }
  C(moving('rotorScrew',true),[-.049,.034,.031*d],.007,.017,'steel','z',8)
  const bleeder=moving('bleedScrew')
  C(bleeder,[cx,c*.524,-.046*d],.007,.029,'zinc','y',6)
  C(bleeder,[cx,c*.617,-.046*d],.007,.009,'black','y')
  const anti=moving('padSpring')
  for(let t of [-1,1])B(anti,[cx,.029*t,.012*d],[.016,.065,.005],'steel').rotation.x=.37*t
  if(f)for(let j of [-1,1])C(moving('padPin',false,true,' · '+(j>0?'上销':'下销')),[cx,.062*j,0],.004,.139,'machined','z')
  for(let k of [-1,1]){
   const pad=moving('pad',false,true,k*d>0?' · 外侧':' · 内侧')
   const padBacking=moving('padBack',false,true,k*d>0?' · 外侧':' · 内侧')
   const at=f?.028:.024
   B(pad,[cx,0,z0+at*k],[.058,c*.79,.014],'dark',.004)
   B(padBacking,[cx,0,z0+(at+.009)*k],[.063,c*.82,.005],'bronze',.002)
   tick(s=>{
    const travel=travelAt(k,s)
    pad.position.z-=travel;padBacking.position.z-=travel
   })
   if(f||d*k<0)for(let i=0;i<(f?3:1);i++){
    const p=moving('brakePiston',false,false,(k*d>0?' · 外':' · 内')+(i+1))
    C(p,[cx,f?(i-1)*.052:0,.053*k],f?.023:.035,.034,'machined','z')
    const suffix=(k*d>0?' · 外':' · 内')+(i+1)
    R(moving('pistonBoot',false,false,suffix),[cx,f?(i-1)*.052:0,.04*k],f?.022:.034,.003,'rubber','z')
    R(moving('pistonSeal',false,false,suffix),[cx,f?(i-1)*.052:0,.061*k],f?.023:.035,.0022,'dark','z')
    tick(s=>p.position.z-=travelAt(k,s))
   }
  }
  if(!f)C(moving('parkingMotor'),[cx,0,-d*.107],.047,.082,'dark','z')
  if(f===(d===1))B(moving('padSensor'),[cx,.042,-d*.039],[.026,.026,.012],'black')
  const pipe=n('brakeLine','',[0,0,0])
  hose(pipe,[[-1.195,.74,.56],[-.863,.614,.392*d],[-.754,.227,.464*d],[x+.073,.264,.472*d],[x+.076,.396,.497*d]],.005,'steel')
  const flex=n('brakeHose')
  hose(flex,[[.076,.396-y,.497*d-z],[.052,.133,-d*.208],[cx,.117,-d*.156],[cx,.047,-d*.072]],.008,'rubber')
  tick(s=>flex.position.y+=s.lift(f,d)*.6)
  const sens=moving('speedSensor')
  B(sens,[.068,-.017,-d*.076],[.032,.029,.064],'plastic',.005)
  const encoder=moving('encoder',true)
  ring(encoder,[0,0,-d*.07],.055,.039,.012,'iron','z')
  for(let i=0;i<32;i++)B(encoder,[.048*Math.cos(i*pi/16),.048*Math.sin(i*pi/16),-d*.078],[.008,.004,.004],'alloy').rotation.z=i*pi/16
  weld(encoder)
 }
}
