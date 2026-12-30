import * as T from 'three'
import {define,pi,tau,cylinderX,sideName} from './mechanics.js'
define('aux','boost','',`
snorkel|进气导管|Fresh air duct|从前部进气区域引入环境空气。空气先经过滤芯，然后才流到压气机入口。
airBox|空气滤清器壳体|Air cleaner housing|两侧各有进气和过滤通道，密封的壳体迫使空气经过滤芯，避免灰尘直接打到高速叶片。|snorkel
airFilter|空气滤芯|Air filter element|折叠滤材扩大有效过滤面积，截留砂尘，保护压气机及气缸。|airBox
intakePipe|压气机入口管|Compressor inlet pipe|把过滤后的新鲜空气引到夹角内的两台压气机。入口侧的压力通常低于增压出口。|snorkel
turbo|M TwinPower Turbo 增压器|Twin-scroll turbocharger|两台双涡管增压器位于 V 形夹角内。每台增压器的废气涡轮和进气压气机由一根轴连接，两股气体各走自己的通道。
turbine|排气涡轮|Turbine wheel|高温高压废气在涡轮中膨胀，推动叶片。转子所做的轴功驱动另一端的压气机。|turbo
turbineHousing|双涡管涡轮壳|Twin-scroll turbine housing|两条通道把不同气缸组的排气脉冲分开送到涡轮前，减小相邻排气脉冲的相互干扰。|turbo
turboShaft|增压器转轴|Turbocharger shaft|一端连涡轮，一端连压气机叶轮。转速由涡轮功、压缩功和摩擦共同决定，与曲轴没有固定转速比。|turbo
shaftBearing|增压器轴承|Turbo bearing system|机油在轴和轴承之间形成油膜，同时带走部分热量。回油路把润滑油送回发动机。|turbo
impeller|压气机叶轮|Compressor wheel|把转轴的机械功传给新鲜空气。空气从轴向进入叶轮，从外缘高速流出。|turbo
compressorCase|压气机蜗壳|Compressor housing|扩压区域让高速气流减速、静压升高。蜗壳收集外缘气流并引向中冷器。|turbo
wastegate|废气旁通阀|Wastegate|开启时部分排气绕过涡轮，减少涡轮获得的能量，帮助限制增压压力。|turbo
wasteMotor|旁通阀执行器|Wastegate actuator|把发动机控制器的请求变成阀杆位移，通过旁通量调节增压器的输入功率。|wastegate
turboFeed|增压器机油管|Turbo oil supply|将过滤后的压力机油送往高速转轴的轴承，机油回到曲轴箱后再次循环。|turbo|oil
chargePipe|增压空气管|Charge pipe|空气被压缩时升温。这段密封管道将有压力的空气送到液冷式中冷器。
intercooler|间接式增压空气冷却器|Liquid-cooled intercooler|空气把热传给独立低温回路中的冷却液。相同绝对压力下，气温越低，单位体积的空气质量越大。|chargePipe
chargeCore|中冷器芯体|Charge-air cooler core|薄壁将高温进气与冷却液隔开，翅片增加两者之间的换热面积。|intercooler
throttle|电子节气门|Electronic throttle|电机转动蝶板，改变进气通道截面。V8 还会通过 Valvetronic 调节进气门升程。|chargePipe
boostSensor|增压压力传感器|Boost pressure sensor|反馈实际压力，控制器与目标值比较后协调旁通阀、节气门和气门升程。|chargePipe
plenum|进气歧管稳压腔|Intake plenum|位于两列气缸的外侧，把冷却后的空气分给各进气道。S63 把排气侧朝向 V 形内侧。
runner|独立进气道|Intake runner|从稳压腔通往每个气缸的进气门。进气门开启后，空气进入气缸，燃油直接喷入燃烧室。|plenum
manifold|跨缸列排气歧管|Cross-bank manifold|八根支管跨两列气缸配对。以一号缸为起点，同一涡管接收相隔 360° 曲轴转角的两个气缸的排气脉冲。
collector|分流集气管|Pulse collector|每台增压器由两组配对支管供气。双涡管保留排气脉冲，不让各缸废气一出缸就全部混在一起。|manifold
`)
define('aux','exhaust','',`
downpipe|涡轮出口管|Downpipe|做完膨胀功的废气离开涡轮，沿发动机后部向下进入净化装置。旁通的废气也在下游汇合。
cat|三元催化转化器|Three-way catalyst|催化材料在合适温度和空燃比下促进一氧化碳、未燃烃和氮氧化物的转化。|downpipe
substrate|蜂窝载体|Catalyst substrate|分隔成许多细小气道，以较大的表面积承载催化材料，废气从气道中穿过。|cat
oxygen|氧传感器|Lambda probe|催化器前的探头帮助发动机控制混合气。后方探头可用于监控净化效果。|cat
exhaustPipe|双路排气管|Dual exhaust pipes|两条管路从发动机后方沿中央通道通往车尾。排气和驱动轴走不同的路径。|downpipe
exhaustShield|隔热板|Exhaust heat shield|在高温管路与地板之间留出隔热间隙，减少对座舱和附近零件的热影响。|exhaustPipe
resonator|亥姆霍兹共振器|Helmholtz resonator|利用管口和腔体中气体的共振作用，有针对性地削弱某一频带的排气噪声。|exhaustPipe
muffler|后消声器|Rear silencer|通过腔体和内部管路削弱排气压力波。车尾左右各有一组出口，合为四根尾管。
exhaustFlap|排气声浪阀|Exhaust flap|改变后消声器内外的有效流路，影响声音。控制增压的是发动机旁的废气旁通阀。|muffler
flapMotor|声浪阀执行电机|Exhaust flap actuator|根据驾驶模式和工况调节后段蝶阀角度，带动尾管内的阀片。|exhaustFlap
exhaustMount|排气吊耳|Exhaust hanger|用弹性体承载排气管，吸收动力总成摆动、管路热伸长和振动。|muffler
`)
// Swept impeller vanes and expanding spiral volutes share a true shaft axis.
function vanes(hot,n){
 const verts=[],faces=[],nx=hot?-1:1
 for(let j=0;j<n;j++){
  let start=verts.length/3
  for(let i=0;i<=12;i++)for(let k=0;k<=4;k++){
   const f=i/12,w=k/4,r=.010+f*.034
   let angle=tau*j/n+nx*(.65*f*f+.33*w*(1-f*.65))
   const x=nx*(.014-.025*(1-f)**2-.018*w*(1.45-.92*f))
   verts.push(x,r*Math.cos(angle),r*Math.sin(angle))
   if(i&&k){let a=start+i*5+k;faces.push(a-6,a-5,a,a-6,a,a-1)}
  }
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(faces);g.computeVertexNormals();return g
}
function volute(mirror){
 const points=[],idx=[]
 for(let j=0;j<=56;j++){
  const t=j/56,b=mirror*(t*tau-.33),r=.049+.009*t,thick=.007+.015*t
  for(let i=0;i<=14;i++){
   const f=tau*i/14,h=r+thick*Math.cos(f)
   points.push(thick*Math.sin(f),h*Math.sin(b),h*Math.cos(b))
   if(j&&i){const a=j*15+i;idx.push(a-16,a-15,a,a-16,a,a-1)}
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(idx);g.computeVertexNormals();return g
}
export const pulsePairs=[[1,6],[4,7],[5,3],[8,2]]
export function breathing(a){
 const {node:N,B,C,L,R,ring,hose,tick,weld,mesh}=a
 const hot=vanes(true,11),cold=vanes(false,12),zero=[0,0,0]
 const xC=-1.544,xT=-1.357,y=.769
 for(let d of [-1,1]){
  let z=.103*d,name=sideName(d)+'侧',tag=name+'增压器'
  const n=(id,xyz,p=name,shell=false)=>N(id,p,xyz,{side:d,shell,exposed:id==='exhaustFlap'})
  const box=n('airBox',[-1.821,.633,.505*d],name+'进气口',true)
  B(box,zero,[.264,.202,.237],'plastic',.042)
  for(let j=0;j<7;j++)B(box,[.025*j-.077,.102,0],[.009,.013,.178],'grey')
  weld(box)
  const filter=n('airFilter',[-1.822,.672,.505*d])
  B(filter,zero,[.237,.032,.182],'warm',.008)
  for(let j=0;j<18;j++)B(filter,[j*.012-.106,.015,0],[.008,.028,.164],'ceramic').rotation.z=.42
  weld(filter)
  hose(n('snorkel',zero),[[-2.272,.614,d*.338],[-2.1,.652,d*.402],[-1.904,.628,d*.526]],.059,'plastic')
  hose(n('intakePipe',zero),[[-1.838,.684,d*.49],[-1.849,.745,.386*d],[-1.793,.754,.115*d],[-1.665,y,z],[xC-.036,y,z]],.045,'dark')
  for(let i=0;i<2;i++){
   const inlet=n(i?'turbineHousing':'compressorCase',[i?xT:xC,y,z],tag,true)
   mesh(inlet,volute(d),zero,i?'bronze':'alloy')
   ring(inlet,zero,.053,.039,.045,i?'bronze':'cast')
   ring(inlet,[i?.037:-.037,0,0],.044,.038,.038,i?'steel':'alloy')
   const rotor=n(i?'turbine':'impeller',[i?xT:xC,y,z],tag)
   mesh(rotor,i?hot:cold,zero,i?'warm':'cool')
   C(rotor,zero,i?.008:.015,.049,i?'gold':'machined','x',20,i?.016:.007)
   C(rotor,[i?.024:-.024,0,0],.008,.009,'machined','x',6)
   tick(s=>rotor.rotation.x=s.crank*3.7+s.throttle*5)
  }
  const mid=n('turbo',[-1.45,y,z],tag,true)
  C(mid,zero,.045,.116,'cast')
  for(let w of [-1,1]){R(mid,[w*.053,0,0],.044,.006,'iron');C(mid,[w*.069,0,0],.048,.021,'iron')}
  const shaft=n('turboShaft',[-1.45,y,z],tag)
  C(shaft,zero,.009,.198,'machined')
  B(shaft,[0,.008,0],[.062,.004,.006],'gold')
  tick(s=>shaft.rotation.x=s.crank*3.7+s.throttle*5)
  const bearing=n('shaftBearing',[-1.45,y,z],tag)
  for(let x of [-.037,.037])ring(bearing,[x,0,0],.018,.009,.029,'gold')
  hose(n('turboFeed',zero,tag),[[-1.29,.536,.102*d],[-1.26,.707,.034*d],[-1.45,.731,z]],.007,'brass')
  const wg=n('wastegate',[-1.314,y+.021,z+.041*d],tag)
  C(wg,zero,.022,.006,'warm')
  L(wg,[0,.019,0],[0,.046,.019*d],.004,'alloy')
  tick(s=>wg.rotation.z=(1-s.throttle)*1.29)
  const wm=n('wasteMotor',[-1.412,y+.054,z+.071*d],tag)
  C(wm,zero,.028,.078,'iron')
  L(wm,[0,0,0],[.097,.01,-.021*d],.004,'machined')
  hose(n('chargePipe',zero),[[xC,y,z+.05*d],[xC-.034,.737,.233*d],[-1.716,.694,.282*d]],.032,'cool')
  const cooler=n('intercooler',[-1.735,.628,.308*d],name+'进气歧管前端',true)
  B(cooler,zero,[.125,.203,.207],'alloy',.022)
  for(let b of [-1,1])B(cooler,[0,b*.092,0],[.133,.052,.211],'dark',.012)
  const core=n('chargeCore',[-1.735,.628,.308*d])
  for(let j=0;j<16;j++)B(core,[0,(j-7.5)*.009,0],[.131,.005,.173],j%2?'alloy':'cool')
  weld(core)
  const thr=n('throttle',[-1.645,.585,.389*d])
  ring(thr,zero,.046,.039,.079,'steel')
  const blade=C(thr,zero,.039,.004,'brass')
  tick(s=>blade.rotation.z=-pi*.46+s.throttle*1.32)
  const sens=n('boostSensor',[-1.607,.635,.395*d])
  B(sens,zero,[.045,.033,.036],'plastic',.005)
  const plenum=n('plenum',[-1.447,.575,.391*d])
  B(plenum,zero,[.389,.115,.117],'dark',.039)
  for(let i=1;i<=4;i++){
   const cyl=d>0?i+4:i,x=cylinderX(cyl)
   const p=N('runner',cyl+' 号缸 · 进气侧',zero,{side:d,cyl})
   hose(p,[[x,.577,.384*d],[x,.526,.323*d],[x,.561,.24*d]],.029,'steel')
   R(p,[x,.534,.295*d],.03,.005,'dark','z')
  }
  const down=n('downpipe',zero)
  hose(down,[[xT+.026,y,z],[-1.208,.762,.12*d],[-1.118,.694,.209*d],[-1.074,.524,.216*d]],.047,'bronze')
  const cat=n('cat',[-1.057,.447,.221*d],name+'发动机后侧',true)
  C(cat,zero,.078,.221,'zinc','y');cat.rotation.z=.279
  for(let i of [-1,1])C(cat,[0,.126*i,0],i<0?.077:.047,.05,'steel','y',22,i<0?.047:.077)
  const cells=n('substrate',[-1.057,.447,.221*d])
  C(cells,zero,.069,.174,'ceramic','y')
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
   if(i*i+j*j>17)continue
   C(cells,[i*.015,.085,j*.015],.006,.008,'bronze','y',6)
  }
  cells.rotation.z=.279;weld(cells)
  for(let b of [-1,1]){
   const o=n('oxygen',[-1.056-b*.042,.448+.152*b,.277*d],name+(b>0?'催化器前':'催化器后'))
   C(o,zero,.013,.048,'ceramic','z')
   C(o,[0,0,-d*.012],.017,.019,'steel','z',6)
  }
  const pipe=n('exhaustPipe',zero)
  hose(pipe,[[-1.025,.303,.218*d],[-.942,.189,.224*d],[-.641,.152,.18*d],[-.079,.162,.112*d],[.561,.164,.118*d],[1.161,.185,.202*d],[1.542,.211,.282*d],[1.937,.321,.428*d]],.036,'steel')
  for(let x of [.14,.31,.99])R(pipe,[x,.164,(x>.4?.178:.113)*d],.038,.006,'bronze')
  const heat=n('exhaustShield',[.388,.219,.172*d],name+'地板下',true)
  B(heat,zero,[1.773,.007,.172],'alloy')
  const back=n('muffler',[2.126,.332,.453*d])
  B(back,zero,[.461,.189,.404],'steel',.067)
  for(let b of [-1,1]){
   B(back,[.143*b,0,0],[.018,.201,.411],'zinc',.009)
   let zm=(.539+.058*b)*d
   hose(back,[[.149,0,.066*d],[.262,0,zm-.453*d],[.373,0,zm-.453*d]],.043,'iron')
  }
  const flap=n('exhaustFlap',[2.501,.33,.597*d],name+'外侧尾管')
  C(flap,zero,.037,.006,'iron');C(flap,zero,.004,.083,'steel','z')
  tick(s=>flap.rotation.z=pi*.482*s.flap)
  C(n('flapMotor',[2.501,.33,.665*d]),zero,.035,.056,'iron','z')
  for(let j of [-1,1]){
   R(n('exhaustMount',[2.137+j*.134,.47,d*.573],name+'消声器'+(j>0?'后部':'前部')),zero,.024,.011,'rubber')
  }
 }
 const res=N('resonator','两路排气之间',[1.972,.309,0])
 C(res,zero,.091,.548,'zinc','z')
 for(let d of [-1,1])C(res,[0,0,d*.319],.036,.131,'steel','z')
 for(let i=0;i<4;i++){
  const d=i<2?-1:1,z=.103*d,k=i%2?1:-1,x=-1.357+k*.037
  const label=sideName(d)+'侧 · '+pulsePairs[i].join('、')+' 号缸'
  const collector=N('collector',label,[x,.685,z],{side:d})
  hose(collector,[[0,-.039,0],[0,.016,0],[-.021*k,.062,-.046*d]],.026,'bronze')
  for(let cyl of pulsePairs[i]){
   const a=cyl<5?-1:1
   const pipe=N('manifold',cyl+' 号缸 → '+sideName(d)+'侧涡轮',[0,0,0],{side:d,bank:a,cyl,pair:i})
   const start=cylinderX(cyl),t=(start+x)/2
   hose(pipe,[[start,.643,.136*a],[start,.674,.071*a],[t,.692-i*.014,.036*a],[x,.647,.103*d]],.018,'bronze')
   R(pipe,[start,.643,.136*a],.023,.005,'zinc','z')
  }
 }
}
