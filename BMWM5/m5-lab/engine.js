import * as T from 'three'
import {V,define,pi,tau,clip,sideName,cylinderX,stations,crankY,radius,rodLength,slider,phaseRad,firing} from './mechanics.js'
define('engine','v8','',`
engine|S63B44T4 V8 缸体|S63 V8 cylinder block|前置纵向布置，左右两列气缸呈 90°。每列四缸，缸径 89.0 mm，行程 88.3 mm，总排量 4,395 cm³。
crank|十字曲轴|Cross-plane crankshaft|四个曲柄销沿周向错开，形成十字布置。活塞经连杆向曲柄销施力，使曲轴绕车辆纵轴旋转。|engine
head|气缸盖|Cylinder head|每列气缸有一只缸盖。进气侧朝外，排气侧通向两列气缸之间。每缸有两个进气门和两个排气门。|engine
bore|气缸工作面|Cylinder bore|圆柱形工作面约束活塞往复运动。活塞环在这层表面与活塞沟槽之间密封。|engine
piston|活塞|Piston|燃气压力作用在活塞顶，沿气缸轴线推动活塞。由上止点到下止点移动 88.3 mm。|engine
pistonCrown|活塞顶与环岸|Piston crown|燃烧室底部承受压力和热负荷。环岸支承环槽，槽里的活塞环贴合缸壁。|piston
rings|气环组|Compression rings|两道气环限制燃气向曲轴箱泄漏，并把部分热量传给缸壁。|piston
oilRing|刮油环|Oil control ring|在活塞下行时带走缸壁上多余的机油，同时留下必要的润滑膜。|piston|oil
pin|活塞销|Gudgeon pin|横穿活塞销座和连杆小头，使活塞能直线移动而连杆仍可改变倾角。|piston
pinClip|活塞销卡环|Wrist pin circlip|嵌在销孔端部的槽里，限制活塞销沿轴向滑出。|pin
rod|连杆|Connecting rod|大头套在曲柄销上，小头连接活塞销。连杆中心距不变，两个端点走不同轨迹。|crank
smallEnd|连杆小头衬套|Small-end bush|为活塞销提供承压面，承受做功冲击和周期性换向。|rod
rodCap|大头轴承盖|Big-end cap|与连杆本体合拢形成大头孔，把连杆保持在曲柄销上。|rod
rodBolt|连杆螺栓|Connecting rod bolt|把大头盖预紧在连杆上，承受转速变化产生的交变拉力。|rod
rodBearing|连杆轴瓦|Connecting rod bearing|在大头和曲柄销之间形成滑动表面，依靠油膜承载。|rod|oil
crankpin|曲柄销|Crankpin|中心偏离曲轴轴线 44.15 mm。同一曲柄销上并列安装两列气缸的两根连杆。|crank
counterweight|曲轴配重|Counterweight|布置在曲柄销相对的一侧，降低曲柄旋转产生的不平衡载荷。|crank
mainJournal|曲轴主轴颈|Main journal|五道同轴的支承面建立曲轴旋转中心，把载荷传给主轴承。|crank
mainBearing|主轴瓦|Main bearing shells|支承曲轴主轴颈，油膜将旋转轴颈与固定座隔开。|crank|oil
bearingCap|主轴承盖|Main bearing cap|从下方支承主轴瓦，和曲轴箱一起约束主轴颈。|engine
thrust|止推面|Thrust bearing|限制曲轴沿车辆纵向窜动，并允许必要的轴向工作间隙。|crank
rearSeal|曲轴后油封|Rear main seal|安装在曲轴输出端外侧，限制机油进入发动机和变速箱之间。|crank|oil
damper|曲轴减振带轮|Torsional vibration damper|曲轴前端的弹性连接吸收部分扭转振动，外圈通过多楔带驱动附件。|crank
flexplate|驱动盘|Flexplate|把曲轴扭矩送入液力变矩器壳体，外缘带有起动时啮合的齿圈。|crank|shift
ringGear|起动齿圈|Starter ring gear|起动小齿轮与大直径齿圈啮合，带动驱动盘和曲轴旋转。|flexplate|start
headGasket|气缸垫|Head gasket|夹在缸盖和缸体之间，分别密封燃气、机油和冷却液通道。|engine
headBolt|缸盖螺栓|Cylinder head bolt|把缸盖与缸体夹紧，使燃烧室周围保持足够的密封压力。|head
cam|双顶置凸轮轴|Overhead camshaft|每列气缸各有一根进气和一根排气凸轮轴，曲轴每转两周，凸轮轴转一周。|head
camLobe|凸轮桃尖|Cam lobe|凸轮轮廓经过滚子，把旋转变为配气机构的往复位移。|cam
follower|滚子摇臂|Roller finger follower|把凸轮的升程传给气门，滚动接触有助于减小摩擦。|cam
intakeValve|进气门|Intake valve|在进气阶段打开，让经中冷的空气进入气缸。每缸有两只，位于朝向车身外侧的气道一边。|head
exhaustValve|排气门|Exhaust valve|排气时从缸内放出高温气体，通往位于 V 形夹角内侧的排气通道。|head
valveSpring|气门弹簧|Valve spring|凸轮转过后让气门回到阀座。演示中气门打开时弹簧同步缩短。|head
retainer|气门弹簧座|Spring retainer|锁在气门杆上端，把弹簧恢复力传回气门。|head
valveGuide|气门导管|Valve guide|限制气门杆的侧向位移，引导气门沿轴向开启和关闭。|head
timingChain|配气正时链条|Timing chain|曲轴通过链轮和链条驱动两列气缸的配气机构，使气门动作对应活塞位置。|engine
timingSprocket|正时链轮|Timing sprocket|大、小链轮将曲轴与凸轮轴的转速关系固定为 2 比 1。|timingChain
camPhaser|双 VANOS 相位调节器|Double VANOS adjuster|改变凸轮轴相对曲轴的相位，调整进排气时机。课堂采用简化的固定相位。|cam
chainGuide|正时链导轨|Timing guide|引导链条绕过链轮，控制长链段横向振动。|timingChain
chainTensioner|正时链张紧器|Chain tensioner|通过张紧轨给链条施加预紧力，抑制松边跳动。|timingChain
eccentric|Valvetronic 偏心轴|Eccentric shaft|偏心轴转角改变中间摇臂的传动关系，调节进气门的有效升程。|cam|boost
valvetronic|气门升程伺服电机|Valvetronic servomotor|电机转动偏心轴，按负荷调节气缸吸入的空气量。|eccentric|boost
camCover|气缸盖罩|Cylinder head cover|覆盖每列配气机构并密封润滑油。点选单件可以查看凸轮轴和气门的位置关系。|head
engineCover|M 发动机装饰盖|M engine cover|双列上盖覆盖前舱的部分点火与供油附件。切换透视可看到下方缸体。|engine|open
engineMount|发动机支座|Engine mount|将动力总成支承在前副车架上，同时隔离一部分高频振动。|engine
`)
define('engine','start','engine',`
sparkPlug|火花塞|Spark plug|位于燃烧室顶部，在压缩末期点燃混合气。实际点火提前角随工况变化。
coil|点火线圈|Ignition coil|把低压电源变换为火花塞放电所需的高电压，八缸独立控制。|sparkPlug
injector|高压直喷喷油器|Direct injector|缸内直喷系统按时刻和脉宽计量燃油，喷射压力最高 350 bar。|head
fuelRail|高压油轨|High-pressure fuel rail|沿每列气缸储存和分配高压燃油，为喷油器提供相对稳定的供压。|injector
hpfp|高压燃油泵|High-pressure fuel pump|把油箱侧送来的低压汽油进一步加压后送入高压油轨。|fuelRail
crankSensor|曲轴位置传感器|Crankshaft position sensor|读取曲轴转速和参考位置，控制器据此安排喷油和点火。|crank
camSensor|凸轮轴位置传感器|Camshaft sensor|和曲轴信号配合识别四冲程周期以及当前配气相位。|cam
knock|爆震传感器|Knock sensor|接收缸体振动，让控制器识别异常燃烧并修正点火时刻。
`)
define('engine','oil','engine',`
oilPan|双区域油底壳|Engine oil sump|前部设较小的集油区，后部为主油池。回送机构在高纵向加速度下帮助稳定供油。
oilPump|机油泵|Oil pump|从油池吸油，经滤清和油道向主轴承、连杆轴承及缸盖供油。|oilPan
oilPickup|机油吸油管|Oil pickup|吸油端靠近油池底部，入口滤网拦截较大的杂物。|oilPump
scavenge|前油池回送管|Sump transfer pipe|把前部区域聚集的润滑油转移至主油池，帮助维持吸油条件。|oilPan
oilFilter|机油滤清器|Oil filter|滤芯拦截油中颗粒物，减少轴承、凸轮与增压器磨损。|oilPump
oilGallery|缸体主油道|Main oil gallery|加压机油在此分配给各道主轴承和缸体分支。|oilPump
oilJet|活塞冷却喷嘴|Piston cooling nozzle|从下方朝活塞内侧喷射机油，带走活塞顶部的部分热量。|oilGallery
oilLevel|机油液位传感器|Oil level sensor|安装在油底壳，向车辆显示和诊断系统提供油位信息。|oilPan
oilCap|机油加注盖|Oil filler cap|位于缸盖罩上部，密封加注口并隔开外界灰尘。|camCover
vent|曲轴箱通风管|Crankcase breather|将窜气经过分离后送回进气侧，维持曲轴箱内的压力状态。
accessoryBelt|附件多楔带|Accessory drive belt|由曲轴前端带轮驱动，向发电机、压缩机等机械附件传递功率。||start
idler|附件带张紧轮|Belt tensioner|保持多楔带的张力并补偿工作时的微小长度变化。|accessoryBelt|start
`)

// The four pairs share throws. Viewed along the longitudinal axis, cylinder 1 starts at firing TDC.
const aX=-1.449
export function engine(a){
 const {node:N,B,C,L,R,ring,spring,loop,cog,hose,G,mesh,weld,colors,detail,tick}=a
 const axis=(y,z,theta)=>[y*Math.cos(theta)-z*Math.sin(theta),y*Math.sin(theta)+z*Math.cos(theta)]
 const block=N('engine','前轴上方',[aX,crankY,0],{shell:true})
 B(block,[0,0,0],[.484,.155,.24],'cast',.02)
 for(const d of [-1,1]){
  const rail=G(block,[0,.088,.084*d]);rail.rotation.x=d*pi/4
  B(rail,[0,0,0],[.446,.147,.139],'alloy',.009)
  for(let j=0;j<11;j++)B(rail,[(j-5)*.041,0,d*.067],[.008,.153,.018],'cast')
  const mount=N('engineMount',sideName(d)+'支座',[aX,.351,d*.247])
  L(mount,[0,.067,-d*.137],[0,0,0],.033,'alloy')
  C(mount,[0,-.025,0],.054,.065,'rubber','y')
  B(mount,[0,-.067,0],[.162,.019,.104],'steel',.007)
 }
 const main=N('crank','V 形夹角下方',[aX,crankY,0])
 C(main,[-.261,0,0],.022,.105,'steel')
 C(main,[.249,0,0],.031,.08,'steel')
 C(main,[.274,0,0],.047,.012,'machined')
 tick(s=>main.rotation.x=s.crank)
 for(let j=0;j<5;j++){
  const x=stations[0]-.049+j*.098,loc='第 '+(j+1)+' 道主轴颈'
  const m=N('mainJournal',loc,[x,crankY,0]);C(m,[0,0,0],.032,.026,'machined');tick(s=>m.rotation.x=s.crank)
  ring(N('mainBearing',loc,[x,crankY,0]),[0,0,0],.035,.0321,.023,'brass')
  const cap=N('bearingCap',loc,[x,crankY-.042,0])
  B(cap,[0,0,0],[.031,.028,.136],'iron',.006)
  for(let d of [-1,1])C(cap,[0,-.007,d*.052],.009,.041,'alloy','y',6)
 }
 for(let j=0;j<4;j++){
  const x=stations[j],off=-pi/4-phaseRad(j+1),loc='第 '+(j+1)+' 对气缸'
  const cr=N('crankpin',loc,[x,crankY,0])
  C(cr,[0,radius,0],.024,.044,'machined')
  const cw=N('counterweight',loc,[x,crankY,0])
  for(let d of [-1,1]){
   const xx=.029*d
   B(cw,[xx,.014,0],[.013,.092,.061],'steel',.006)
   C(cw,[xx,radius,0],.031,.013,'iron')
   C(cw,[xx,-.036,0],.038,.014,'dark')
  }
  tick(s=>{cr.rotation.x=cw.rotation.x=s.crank+off})
 }
 ring(N('thrust','中间主轴承',[-1.449,crankY,0]),[0,0,0],.042,.029,.004,'gold')
 ring(N('rearSeal','曲轴输出端',[-1.194,crankY,0]),[0,0,0],.051,.031,.012,'rubber')
 const f=N('flexplate','发动机与变速箱之间',[-1.163,crankY,0])
 ring(f,[0,0,0],.143,.018,.012,'steel')
 for(let i=0;i<8;i++)C(f,[-.008,.057*Math.cos(i*pi/4),.057*Math.sin(i*pi/4)],.007,.008,'alloy','x',6)
 const gear=N('ringGear','驱动盘周缘',[-1.165,crankY,0])
 cog(gear,[0,0,0],.15,.009,detail?100:56,'dark')
 const dam=N('damper','曲轴前端',[-1.771,crankY,0])
 C(dam,[0,0,0],.073,.042,'dark')
 ring(dam,[-.023,0,0],.058,.036,.014,'steel')
 C(dam,[-.032,0,0],.017,.016,'machined','x',6)
 tick(s=>{dam.rotation.x=gear.rotation.x=f.rotation.x=s.crank})
 const oil=N('oilPan','缸体下方',[-1.427,.295,0],{shell:true})
 B(oil,[0,0,0],[.568,.078,.329],'cast',.016)
 B(oil,[.119,-.057,0],[.30,.087,.299],'alloy',.016)
 B(oil,[-.21,-.02,0],[.112,.062,.267],'iron',.008)
 for(let i=0;i<11;i++)B(oil,[.003+.023*i,-.098,0],[.008,.018,.241],'cast')
 const pump=N('oilPump','主油池内',[-1.358,.256,0]);C(pump,[0,0,0],.045,.102,'steel')
 cog(pump,[-.063,0,0],.039,.019,19,'gold')
 L(N('oilPickup','主油池入口'),[-1.298,.245,0],[-1.261,.209,.083],.017,'dark')
 hose(N('scavenge','油底壳前部'),[[-1.659,.249,.04],[-1.563,.259,.04],[-1.495,.273,.069],[-1.32,.23,.056]],.009,'brass')
 const filter=N('oilFilter','缸体外侧',[-1.669,.401,-.206]);C(filter,[0,0,0],.049,.139,'black','y');C(filter,[0,.07,0],.041,.02,'dark','y',12)
 const gallery=N('oilGallery','曲轴箱内')
 L(gallery,[-1.661,.389,-.057],[-1.209,.389,-.057],.008,'gold')
 for(let n=0;n<5;n++)L(gallery,[-1.645+.098*n,.389,-.057],[-1.645+.098*n,.423,-.028],.005,'gold')
 C(N('oilLevel','油底壳下方',[-1.281,.19,-.066]),[0,0,0],.027,.034,'plastic','y')
 B(N('crankSensor','驱动盘外周',[-1.176,.56,-.069]),[0,0,0],[.036,.024,.034],'plastic',.004)
 const belt=N('accessoryBelt','发动机前端')
 const track=[[.353,0],[.35,.127],[.362,.273],[.425,.337],[.49,.32],[.65,.30],[.709,.224],[.698,.17],[.581,.024],[.562,-.128],[.557,-.247],[.539,-.314],[.455,-.323],[.406,-.235],[.395,-.071]]
 for(let i=-2;i<=2;i++)loop(belt,track.map(([y,z])=>[-1.774+i*.005,y,z]),.0038,'rubber',detail?96:51)
 const idler=N('idler','前侧附件支架',[-1.772,.525,.032]);C(idler,[0,0,0],.047,.03,'grey');C(idler,[-.018,0,0],.014,.011,'steel','x',6)
 tick(s=>idler.rotation.x=-s.crank*1.54)
 for(const d of [-1,1]){
  const side=sideName(d)+'列',a0=d*pi/4
  const loc=(x,h,z=0)=>{let [y,zz]=axis(h,z,a0);return [x,crankY+y,zz]}
  function fixed(id,where,x,h,z=0,opt={}){const g=N(id,where,loc(x,h,z),{side:d,...opt});g.rotation.x=a0;return g}
  const head=fixed('head',side,aX,.269,0,{shell:true})
  B(head,[0,0,0],[.465,.108,.188],'alloy',.014)
  for(let j=0;j<4;j++)C(head,[(j-1.5)*.098,0,0],.044,.109,'cast','y')
  const gasket=fixed('headGasket',side,aX,.214)
  B(gasket,[0,0,0],[.464,.004,.158],'iron')
  const cover=fixed('camCover',side,aX,.36,0,{shell:true})
  B(cover,[0,0,0],[.491,.055,.188],'black',.017)
  const trim=N('engineCover',side+'上盖',[aX,.769,d*.301],{side:d,shell:true});trim.rotation.x=.415*d
  B(trim,[0,0,0],[.535,.042,.20],'plastic',.019)
  for(let q=0;q<6;q++)B(trim,[-.106+.023*q,.022,0],[.009,.004,.161],'steel')
  for(let j=0;j<3;j++)B(trim,[.112+.018*j,.023,0],[.015,.004,.118],['cool','mBlue','red'][j]).rotation.y=-.28
  const pump=fixed('hpfp',side+'后端',-1.209,.356,d*.059)
  C(pump,[0,0,0],.042,.095,'steel','x');C(pump,[0,.041,0],.021,.064,'alloy','y')
  C(fixed('fuelRail',side,aX,.323,.075*d),[0,0,0],.01,.419,'machined')
  const valv=fixed('valvetronic',side,-1.59,.382,.072*d)
  C(valv,[0,0,0],.027,.102,'grey')
  const ecc=fixed('eccentric',side,aX,.35,.085*d);C(ecc,[0,0,0],.011,.426,'gold')
  B(N('knock',side+'缸体外壁',[-1.49,.50,d*.178]),[0,0,0],[.056,.023,.021],'dark',.006)
  const vent=N('vent',side+'缸盖上部')
  hose(vent,[[-1.323,.76,d*.322],[-1.364,.81,d*.389],[-1.62,.812,d*.389],[-1.87,.694,d*.50]],.012,'rubber')
  for(let j=0;j<5;j++)for(let k of [-1,1]){
   const bolt=fixed('headBolt',side+'第 '+(j+1)+' 组'+(k*d>0?'外侧':'内侧'),-1.645+j*.098,.228,k*.065)
   C(bolt,[0,0,0],.006,.141,'steel','y');C(bolt,[0,.076,0],.010,.013,'machined','y',6)
  }
  const frontX=-1.703+d*.011
  const chain=N('timingChain',side+'前端',[0,0,0],{side:d})
  const pulley1=loc(frontX,.318,-.052),pulley2=loc(frontX,.318,.052)
  const chainP=[loc(frontX,.0,-.023),loc(frontX,.17,-.065),loc(frontX,.318,-.096),loc(frontX,.352,-.08),loc(frontX,.362,-.052),loc(frontX,.362,.052),loc(frontX,.352,.08),loc(frontX,.318,.096),loc(frontX,.15,.061),loc(frontX,.0,.023),loc(frontX,-.022,0)]
  loop(chain,chainP,.0072,'dark',72)
  const path=new T.CatmullRomCurve3(chainP.map(x=>V(...x)),true),count=detail?62:31
  const links=new T.InstancedMesh(new T.CylinderGeometry(.0046,.0046,.016,6),colors.alloy,count),o=new T.Object3D()
  links.frustumCulled=false;chain.add(links);o.rotation.z=pi/2
  function linksAt(turn){for(let i=0;i<count;i++){o.position.copy(path.getPointAt((i/count+turn)%1));o.updateMatrix();links.setMatrixAt(i,o.matrix)}links.instanceMatrix.needsUpdate=true}
  linksAt(0);links.computeBoundingSphere()
  tick(s=>{if(chain.visible)linksAt(s.crank*.022/path.getLength())})
  const guide=N('chainGuide',side+'前侧',[0,0,0],{side:d})
  L(guide,loc(frontX,.061,-.052),loc(frontX,.266,-.10),.011,'bronze')
  C(fixed('chainTensioner',side+'前侧',frontX,.185,.092),[0,0,0],.012,.044,'steel','z')
  const lower=fixed('timingSprocket',side+'曲轴端',frontX,0)
  cog(lower,[0,0,0],.021,.014,14,'steel')
  tick(s=>lower.rotation.x=a0+s.crank)
  for(const t of [-1,1]){
   const text=side+(t===d?'进气':'排气'),sideOff=t*.052
   const cam=fixed('cam',text,aX,.318,sideOff)
   C(cam,[0,0,0],.013,.468,'machined')
   const sprocket=fixed('timingSprocket',text+'凸轮端',frontX,.318,sideOff)
   cog(sprocket,[0,0,0],.042,.016,28,'steel')
   const phaser=fixed('camPhaser',text,frontX-.021,.318,sideOff)
   C(phaser,[0,0,0],.035,.023,'alloy')
   C(phaser,[-.015,0,0],.014,.016,'dark','x',8)
   const sens=fixed('camSensor',text,-1.201,.318,sideOff)
   B(sens,[0,0,0],[.036,.023,.029],'plastic',.004)
   tick(s=>cam.rotation.x=sprocket.rotation.x=phaser.rotation.x=a0+s.crank/2)
  }
 }
 C(N('oilCap','左侧气缸盖上方',[-1.623,.806,.288],{side:1}),[0,0,0],.035,.022,'black','y',14)

 for(let i=1;i<=8;i++){
  const d=i<=4?-1:1,A=d*pi/4,x=cylinderX(i),theta=phaseRad(i)
  const where=sideName(d)+'列 · '+i+' 号缸'
  function loc(h,z=0,x0=x){const [y,zz]=axis(h,z,A);return [x0,crankY+y,zz]}
  function part(id,h,z=0,sub='',opt={},dx=0){
   const g=N(id,where+sub,loc(h,z,x+dx),{cyl:i,side:d,...opt})
   g.rotation.x=A;return g
  }
  const bore=part('bore',.148,0,'',{shell:true})
  ring(bore,[0,0,0],.0473,.0445,.132,'alloy','y')
  const piston=part('piston',0)
  ring(piston,[0,-.001,0],.04425,.036,.047,'alloy','y')
  C(piston,[0,.017,0],.043,.012,'alloy','y')
  const top=part('pistonCrown',0)
  C(top,[0,.0225,0],.0442,.009,'machined','y')
  R(top,[0,.0268,0],.032,.001,'steel','y')
  const rings=part('rings',0)
  for(const h of [.013,.017])ring(rings,[0,h,0],.0445,.042,.0019,'dark','y')
  ring(rings,[0,.02,0],.0445,.043,.0008,'steel','y')
  const oil=part('oilRing',0)
  ring(oil,[0,.008,0],.0445,.042,.0037,'bronze','y')
  const pin=part('pin',0);ring(pin,[0,0,0],.0115,.0065,.082,'steel')
  const clips=part('pinClip',0)
  for(const s of [-1,1])R(clips,[s*.042,0,0],.0105,.0012,'dark')
  const eye=part('smallEnd',0);ring(eye,[0,0,0],.015,.0116,.017,'brass')
  const rod=part('rod',0)
  B(rod,[0,.076,0],[.011,.114,.017],'steel',.002)
  for(const z of [-.01,.01])B(rod,[0,.075,z],[.016,.122,.004],'machined',.001)
  ring(rod,[0,0,0],.032,.026,.018,'alloy')
  ring(rod,[0,rodLength,0],.019,.0145,.017,'machined')
  const cap=part('rodCap',0);B(cap,[0,-.023,0],[.019,.014,.062],'iron',.003)
  const bolts=part('rodBolt',0)
  for(const z of [-.026,.026])C(bolts,[0,-.014,z],.004,.044,'machined','y',6)
  const bearing=part('rodBearing',0)
  ring(bearing,[0,0,0],.026,.0242,.019,'copper')
  const nozzle=part('oilJet',.062,d*.038)
  L(nozzle,[0,-.012,d*.023],[0,.018,-d*.019],.0033,'gold')
  C(part('sparkPlug',.251),[0,0,0],.006,.071,'ceramic','y')
  const coil=part('coil',.311)
  C(coil,[0,0,0],.012,.091,'rubber','y')
  B(coil,[0,.043,0],[.033,.026,.036],'dark',.005)
  const inj=part('injector',.257,d*.009,'',{},.017)
  C(inj,[0,0,0],.0067,.085,'machined','y')
  B(inj,[0,.041,0],[.02,.02,.02],'black')
  L(inj,[0,.051,0],[0,.066,d*.066],.0034,'alloy')
  const axes=[]
  for(const side of [-1,1])for(const offset of [-1,1]){
   const intake=side===d,sub=(intake?'进气':'排气')+(offset===1?' 2':' 1'),z=side*.021,dx=offset*.022
   const valve=part(intake?'intakeValve':'exhaustValve',.218,z,sub,{},dx)
   C(valve,[0,.034,0],.0035,.073,'machined','y',10)
   C(valve,[0,0,0],intake?.015:.013,.004,intake?'alloy':'bronze','y',20,.012)
   const ret=part('retainer',.283,z,sub,{},dx)
   C(ret,[0,0,0],.0115,.004,'steel','y',16)
   const sp=part('valveSpring',.245,z,sub,{},dx)
   const springPart=spring(sp,[0,.019,0],.009,.038,.0016,5,'iron')
   C(part('valveGuide',.242,z,sub,{},dx),[0,0,0],.006,.024,'gold','y',12)
   const follow=part('follower',.292,side*.04,sub,{},dx)
   B(follow,[0,0,0],[.012,.009,.052],'alloy',.002)
   C(follow,[0,.003,side*.012],.006,.014,'steel','x',10)
   const lobe=part('camLobe',.318,side*.052,sub,{},dx)
   C(lobe,[0,-.004,0],.017,.013,'steel','x',16)
   axes.push({valve,ret,sp,springPart,follow,lobe,intake,z,side,dx})
  }
  // 0° is ignition TDC. All valves follow the same 720° teaching cycle.
  const movers=[piston,top,rings,oil,pin,clips,eye],lower=[rod,cap,bolts,bearing]
  tick(s=>{
   const angle=s.crank-theta,phi=(angle%(2*tau)+2*tau)%(2*tau),h=slider(angle)
   const big=loc(radius*Math.cos(angle),radius*Math.sin(angle))
   const small=loc(h),alpha=A-Math.asin(radius*Math.sin(angle)/rodLength)
   for(const g of movers)g.position.set(...small)
   for(const g of lower){g.position.set(...big);g.rotation.x=alpha}
   for(const {valve,ret,sp,springPart,follow,lobe,intake,z,side,dx} of axes){
    const timing=phi-(intake?tau:pi)
    const lift=timing>=0&&timing<pi?.0095*Math.sin(timing)**2:0
    valve.position.set(...loc(.218-lift,z,x+dx));ret.position.set(...loc(.283-lift,z,x+dx))
    follow.position.set(...loc(.292-lift,side*.04,x+dx))
    springPart.scale.y=1-lift/.038
    springPart.position.y=(.038-lift)/2
    lobe.rotation.x=A+(angle-(intake?2.5:1.5)*pi)/2
   }
  })
 }
}
