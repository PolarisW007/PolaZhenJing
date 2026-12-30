import * as T from 'three'
import {define,pi,tau,sideName,wheelName} from './mechanics.js'
import {breathing} from './air.js'

define('aux','heat','',`
radiator|发动机主散热器|Main radiator|冷却液流经细管，把发动机热量传给迎面空气。核心换热区在车头，低速时由风扇补充气流。
auxRadiator|侧置辅助散热器|Auxiliary radiator|利用保险杠两侧的进风区扩大有效散热面积，在持续高负荷时分担热量。|radiator
fan|电动冷却风扇|Electric cooling fan|车辆静止或低速行驶时也能让空气穿过换热器，转速按冷却需求调整。|radiator
fanShroud|风扇导流罩|Fan shroud|封住风扇与散热器之间的旁路，减少空气从周围回流。|fan
waterPump|发动机冷却液泵|Coolant pump|推动冷却液沿缸体、缸盖和散热器循环，让金属热点附近不断得到较冷的液体。
waterJacket|气缸冷却水套|Water jacket|冷却液在气缸壁和燃烧室附近的通道流动，从金属吸热。模型用蓝色管路表示内部水道。|waterPump
thermostat|节温器|Thermostat|冷机时限制进入散热器的流量，升温后逐步打开大循环，帮助发动机保持合适工作温度。|waterPump
supply|散热器进水管|Hot-side hose|把从发动机吸热后的冷却液送入散热器，示意使用暖色。|radiator
returnPipe|散热器回水管|Return hose|将散热后的冷却液送回水泵入口，示意使用蓝色。|radiator
tank|冷却液膨胀罐|Expansion tank|给冷却液受热膨胀留出空间，集中储液和排气。|radiator
temperature|冷却液温度传感器|Coolant temperature sensor|把温度信号送给发动机控制器，用于热管理和风扇调速。|waterPump
lowTemp|低温回路散热器|Low-temperature radiator|专门把增压空气带来的热量交给车外空气。它和发动机主散热器服务于不同的冷却回路。
lowPump|低温回路电动水泵|Charge cooler pump|驱动低温冷却液在车头换热器和液冷式中冷器之间流动。|lowTemp
lowHose|中冷器冷却液管|Charge cooler coolant lines|一端通往增压空气冷却器，另一端通往前部低温散热器。管内流动的是冷却液。|lowTemp
oilCooler|发动机机油冷却器|Engine oil cooler|位于车头下方中央进气区，利用行驶气流带走机油吸收的热量。||oil
oilLines|机油冷却管|Oil cooler lines|让机油在发动机和前部机油冷却器之间循环，帮助维持适合形成油膜的黏度。|oilCooler|oil
atCooler|变速箱油冷却器|Transmission oil cooler|将自动变速箱油带来的热量散出去，维持液压控制和摩擦片工作所需的温度条件。
`)
define('aux','ac','',`
compressor|空调压缩机|A/C compressor|压缩蒸发器送来的低压制冷剂蒸气，使其压力和温度上升，便于流到车头向外放热。
condenser|空调冷凝器|Condenser|高压制冷剂向外界空气放热并凝结成液体，前风扇也会帮助它散热。
dryer|储液干燥器|Receiver-drier|吸收制冷剂回路中的少量水分，过滤杂质并储存一部分液态制冷剂。|condenser
acLines|空调高低压管|Refrigerant lines|细管把高压液体送往膨胀阀，较粗的回气管把低压气体送回压缩机。
expansion|膨胀阀|Expansion valve|调节进入蒸发器的制冷剂流量。制冷剂经过节流后压力下降，形成低温的气液混合物。
evaporator|蒸发器|Evaporator|低压制冷剂在仪表板内的换热器蒸发，吸走空气中的热量。水蒸气在冷表面凝结，空调也就能除湿。
blower|空调鼓风机|Cabin blower|把车外或车内循环空气送进空调箱。通过蒸发器和混风门后，空气从各出风口送到乘员身边。
pollen|座舱滤芯|Microfilter|截留部分花粉和悬浮颗粒。它过滤的是乘员呼吸的空气，发动机另有空气滤芯。|blower
heater|暖风水箱|Heater core|热冷却液流过小型换热器，空气从表面经过时被加热。|blower
blendDoor|冷热混风门|Blend flap|转动风门改变经过暖风水箱的空气比例，形成各温区所需的出风温度。|blower
airDuct|座舱空气通道|HVAC duct|把调温后的空气导向面部、脚部和风挡。图里展示从空调箱到左右出风口的分支。|blower
`)
define('aux','start','',`
fuelTank|燃油箱|Fuel tank|位于后排区域下方，首发版标称约 68 L。左右储油区域为中央传动通道留出空间。
tankPump|低压燃油泵|Electric fuel pump|在油箱内建立低压供油，先把燃油送往发动机上的高压泵。|fuelTank
fuelLine|供油管|Fuel feed line|沿车身把燃油送到发动机。高压泵再升压，直喷系统最高喷射压力为 350 bar。|fuelTank
filler|加油管|Filler neck|连接右后翼子板的加注口和油箱，导引燃油进入储油腔。|fuelTank
canister|活性炭罐|Carbon canister|吸附油箱内挥发的燃油蒸气，条件合适时由发动机吸入并参与燃烧。|fuelTank
`)
define('electric','start','',`
battery|12 V 锂离子蓄电池|12 V lithium-ion battery|位于行李厢地板下。起动前向用电设备供电，起动时向起动机输出大电流。
batterySensor|蓄电池监测传感器|Intelligent battery sensor|记录电流、电压和温度，帮助车辆估算剩余电量并管理用电。|battery
mainWire|主电源线|Main positive cable|从车尾向前输送大电流。车身金属结构和搭铁带形成回路。|battery
ground|发动机搭铁带|Engine ground strap|跨过具有绝缘性的发动机悬置，把动力总成接到车身电气回路。|battery
fuseBox|电源分配盒|Power distribution box|将总电源分成独立支路，保险元件在相应回路电流异常时断开供电。
starter|电动起动机|Starter motor|接通电源后驱动小齿轮，带动驱动盘和曲轴。发动机能自行运转后退出。
starterPinion|起动机小齿轮|Starter pinion|起动时移入驱动盘齿圈，电机通过齿数差放大起动扭矩。发动机着车后退出。|starter
alternator|发电机|Alternator|发动机通过附件皮带带动转子，发出的电能经整流和调压后供给车载设备并补充蓄电池。
dme|数字式发动机管理单元|Digital Motor Electronics|读取曲轴位置、进气量、温度和驾驶员请求，协调喷油、点火和增压，控制两列气缸。
harness|发动机线束|Engine wiring harness|把两列气缸上的传感器、喷油器和点火线圈连接到控制系统。|dme
network|车载通信网络|Vehicle data bus|发动机、变速箱和底盘控制器交换扭矩与运动状态。图中线条只表示连接关系。
bodyControl|车身域控制器|Body Domain Controller|处理车门、车窗、灯光和车辆访问等请求，协调车身电气功能。|network
startKey|红色起动按钮|Start / Stop button|发出起动或停机请求，实际起动顺序由车辆控制器协调。|bodyControl
`)
define('electric','lights','',`
stopLight|左右制动灯|Brake lights|踩下制动踏板时，车尾红色制动灯点亮，向后车显示减速意图。
stopCenter|高位制动灯|High-mounted brake light|设置在后窗中部较高位置，制动时与左右制动灯同时亮起。
rearSignal|后转向灯|Rear indicator|与前灯和后视镜转向灯同步闪烁。课程最后一段演示左侧转向信号。
lightSwitch|灯光控制面板|Lighting switch|位于驾驶人左侧，可选择车外照明的工作方式。灯光控制器再执行点亮请求。
`)
define('body','open','',`
floor|承载式地板|Body floor|座舱地板与门槛、横梁和中央通道相连，给座椅和底盘部件提供安装基础。
tunnel|中央通道|Transmission tunnel|地板中部向上拱起，为纵置传动系统留出空间，同时提升地板的弯扭刚度。|floor
crossmember|座椅横梁|Seat crossmember|横向连接门槛与中央通道，为前排座椅导轨和车身载荷提供支点。|floor
frontRail|前纵梁|Front side member|位于动力总成两侧，连接前部吸能结构与乘员舱前围。
rearRail|后纵梁|Rear side member|绕过后桥向车尾延伸，为后部结构和防撞横梁提供支承。
crashBeam|保险杠横梁|Bumper reinforcement|隐藏在保险杠蒙皮后方，连接左右吸能结构，将碰撞载荷分散到车身。
crashBox|吸能盒|Crash box|位于横梁和纵梁之间，通过材料变形吸收一部分冲击能量。|crashBeam
firewall|前围板|Bulkhead|分隔发动机舱和座舱，为转向柱、制动助力器和空调管路提供安装通道。
pillarA|A 柱|A-pillar|从前围向车顶延伸，支承前风挡两侧，形成前门洞口的前缘。|frame
pillarB|B 柱|B-pillar|处在前后车门之间，连接门槛和顶边梁，同时为前排安全带提供上支点。|frame
pillarC|C 柱|C-pillar|位于后门与后风挡之间，连接车顶与后部车身，围成后排乘员舱。|frame
doorBeam|车门防撞梁|Door impact beam|布置在每扇门的外板和内饰板之间，帮助将侧向冲击传向门框周边。|door
doorHinge|车门铰链|Door hinge|前后车门各由上下铰链支承，开关车门时围绕铰链轴转动。|door
regulator|玻璃升降器|Window regulator|电机带动升降机构，让玻璃在门框导槽中上升或下降。|door
strutTower|减振塔|Suspension turret|承接减振器上支座的载荷，将路面输入分散到纵梁和车身侧面。
hoodStrut|机盖气撑杆|Bonnet gas spring|机盖开启后提供支承力，伸出长度随开启角度变化。|hood
bootFloor|行李厢底板|Boot floor|覆盖行李厢下方的电气设备，形成放置行李的平面。F90 行李厢标称容积 530 L。
`)
define('body','aero','',`
brakeDuct|制动导风道|Brake cooling duct|从前保险杠两侧引入气流，导向前轮内侧，帮助高负荷工作的制动盘散热。
airGuide|前部散热器导风板|Radiator air guide|把中央开口与换热器连在一起，减少空气绕过散热器的机会。
wheelLiner|轮罩内衬|Wheel arch liner|沿轮胎上方包覆车轮空间，阻挡砂石和水花，配合周围饰板整理轮拱气流。
`)
define('cabin','seat','',`
seatRail|前排座椅导轨|Seat runner|一端固定在地板横梁，另一端连接座椅骨架，前后调节时两侧滑轨同时运动。|seatBase
seatMotor|座椅调节电机|Seat adjustment drive|电机通过减速机构改变座椅位置，调节驾驶者与方向盘和踏板之间的距离。|seatBase
belt|三点式安全带|Seat belt|腰带和肩带共同约束乘员。前排肩带从 B 柱附近引出，后排还有中间座位的安全带。
pretensioner|安全带预紧机构|Belt pretensioner|发生符合触发条件的碰撞时，预紧装置收紧松弛部分，使安全带更早开始约束乘员。|belt
airbag|前排正面气囊|Front airbag|驾驶位气囊位于方向盘中央，乘员侧气囊在仪表板内，配合安全带保护头胸部。
curtain|侧气帘|Head protection airbag|折叠在车顶侧边，触发后覆盖侧窗附近的区域，减轻乘员头部与侧面结构的接触。|airbag
mKeys|M1 与 M2 按键|M1 and M2 keys|方向盘上两枚红色按键可调用两套驾驶偏好，例如动力响应、换挡、转向和悬架设定。|steeringWheel
hud|抬头显示模块|Head-up display|将车速、挡位等信息投向风挡，让驾驶者减少向仪表板低头的次数。|cluster
audio|车门扬声器|Door speaker|振膜推动空气产生声音，安装位置在门内饰板和扬声器网罩后面。|speakerGrille
`)
export function equipment(a){
 breathing(a)
 const {node:N,B,C,L,R,ring,hose,mesh,tick,cog,weld,colors,join}=a,zero=[0,0,0]
 function exchanger(id,place,pos,h,w,depth=.043,color='steel',count=17){
  const g=N(id,place,pos)
  B(g,zero,[depth,h,w],color,.005)
  for(let v of [-1,1])B(g,[0,0,v*w*.5],[depth+.018,h+.019,.029],'plastic',.005)
  for(let j=0;j<count;j++)B(g,[0,(j/(count-1)-.5)*h,0],[depth+.009,.003,w],'alloy')
  weld(g);return g
 }
 exchanger('radiator','中央进气口后侧',[-2.028,.491,0],.412,.842,.048,'dark',29)
 exchanger('lowTemp','主水箱前侧',[-2.093,.517,0],.299,.747,.032,'mBlue')
 exchanger('condenser','散热器组前侧',[-2.143,.511,0],.345,.784,.025)
 const oil=exchanger('oilCooler','车头底部中央',[-2.089,.213,0],.282,.651,.047,'iron')
 oil.rotation.z=1.326
 exchanger('atCooler','主水箱下沿',[-1.987,.268,0],.089,.559,.032,'grey',7)
 const fan=N('fan','主水箱后方',[-1.952,.484,0])
 C(fan,zero,.048,.074,'iron')
 for(let i=0;i<9;i++){
  const d=i*tau/9
  const blade=B(fan,[0,.109*Math.cos(d),.109*Math.sin(d)],[.009,.148,.063],'plastic',.004)
  blade.rotation.set(d,.324,.08)
 }
 weld(fan)
 tick(s=>fan.rotation.x=s.running?s.time*(s.ac?7:3+s.heat*6):0)
 const guard=N('fanShroud','主风扇外侧',[-1.949,.484,0])
 ring(guard,zero,.211,.198,.076,'dark')
 for(let i=0;i<4;i++)L(guard,[.052,0,0],[.052,.197*Math.cos(i*pi/2),.197*Math.sin(i*pi/2)],.009,'dark')
 const water=N('waterPump','缸体前端',[-1.735,.637,.212])
 C(water,zero,.074,.088,'cast')
 const wp=cog(water,[-.056,0,0],.063,.021,22,'iron')
 tick(s=>wp.rotation.x=s.crank*1.1)
 const th=N('thermostat','发动机前水管座',[-1.735,.542,-.108])
 C(th,zero,.044,.086,'plastic')
 const gate=C(th,[0,0,0],.035,.012,'gold','y')
 tick(s=>gate.position.y=s.heat*.047)
 const tank=N('tank','前舱侧面',[-1.052,.697,-.603])
 B(tank,zero,[.154,.174,.194],'grey',.036)
 C(tank,[0,.091,0],.047,.041,'black','y',15)
 R(tank,[0,.111,0],.033,.004,'yellow','y')
 C(N('temperature','节温器附近',[-1.732,.587,-.093]),zero,.016,.054,'brass','y')
 C(N('lowPump','低温回路下方',[-1.93,.31,-.404]),zero,.044,.128,'dark')
 hose(N('supply','发动机到主散热器'),[[-1.312,.647,-.199],[-1.746,.581,-.116],[-1.881,.652,-.342],[-2.028,.624,-.403]],.021,'warm')
 hose(N('returnPipe','主散热器到水泵'),[[-2.028,.316,.392],[-1.879,.338,.385],[-1.815,.518,.338],[-1.735,.635,.213]],.022,'blue')
 for(let d of [-1,1]){
  const tag=sideName(d)+'侧'
  exchanger('auxRadiator',tag+'进气口内',[-2.048,.424,.591*d],.252,.218,.038,'iron',13).rotation.y=-.36*d
  hose(N('waterJacket',tag+'气缸周围'),[[-1.749,.633,.216],[-1.619,.499,d*.118],[-1.278,.513,d*.116],[-1.21,.598,.158*d],[-1.509,.612,.146*d],[-1.747,.546,-.109]],.012,'cool')
  hose(N('lowHose',tag+'中冷器水路'),[[-2.092,.406,d*.379],[-1.936,.379,d*.391],[-1.749,.611,d*.358],[-1.736,.672,.219*d],[-1.873,.604,.197*d],[-2.093,.598,.346*d]],.011,'ice')
  hose(N('oilLines',d>0?'机油供给':'机油回流'),[[-1.568,.314,d*.165],[-1.855,.284,d*.343],[-2.091,.216,d*.31]],.012,'bronze')
 }
 const ac=N('compressor','发动机右前侧',[-1.717,.483,-.269])
 C(ac,zero,.073,.144,'alloy');const belt=C(ac,[-.076,0,0],.059,.026,'iron')
 tick(s=>belt.rotation.x=s.crank*1.236)
 C(N('dryer','冷凝器旁',[-2.126,.517,.425]),zero,.031,.237,'steel','y')
 B(N('expansion','蒸发器入口',[-.768,.615,-.073]),zero,[.058,.071,.059],'brass',.004)
 exchanger('evaporator','仪表板内部',[-.663,.596,-.075],.182,.218,.065,'cool')
 exchanger('heater','蒸发器后侧',[-.552,.594,-.075],.128,.214,.037,'bronze',11)
 const blow=N('blower','前排乘客脚部上方',[-.694,.647,-.363])
 C(blow,zero,.104,.016,'iron','y')
 for(let i=0;i<24;i++){
  let b=tau/24*i
  B(blow,[.087*Math.cos(b),.044,.087*Math.sin(b)],[.027,.088,.005],'grey').rotation.y=-b+.43
 }
 weld(blow);tick(s=>blow.rotation.y=s.ac?s.time*8:0)
 const filter=N('pollen','前围进风口',[-.792,.807,-.376])
 B(filter,zero,[.159,.029,.313],'grey')
 for(let i=0;i<20;i++)B(filter,[0,.012,(i-9.5)*.014],[.14,.023,.008],'foam')
 weld(filter)
 const blend=N('blendDoor','空调箱内',[-.497,.598,-.079])
 B(blend,zero,[.009,.109,.194],'grey');tick(s=>blend.rotation.z=s.ac?.83:0)
 for(let d of [-1,1])hose(N('airDuct',sideName(d)+'侧送风口'),[[-.573,.59,-.071],[-.582,.763,d*.206],[-.534,.812,d*.618]],.041,'dark')
 for(let [where,points,c] of [
  ['压缩机到冷凝器',[[-1.716,.48,-.263],[-1.91,.425,-.414],[-2.143,.427,-.386]],'warm'],
  ['冷凝器到膨胀阀',[[-2.14,.516,.416],[-1.939,.454,.521],[-.994,.462,.363],[-.766,.616,-.072]],'brass'],
  ['蒸发器回气',[[-.658,.604,-.113],[-.965,.719,-.304],[-1.431,.37,-.519],[-1.72,.48,-.268]],'blue']
 ])hose(N('acLines',where),points,c==='blue'?.012:.008,c)

 const fuel=N('fuelTank','后排座椅下方',[.942,.293,0],{shell:true})
 B(fuel,[0,.092,0],[.409,.069,1.14],'grey',.023)
 for(let d of [-1,1])B(fuel,[0,0,d*.376],[.473,.185,.359],'plastic',.054)
 C(N('tankPump','后排座椅下方 · 右侧',[.966,.34,-.362]),zero,.092,.135,'foam','y')
 hose(N('fuelLine','车底右侧'),[[.972,.368,-.366],[.658,.209,-.527],[-.735,.212,-.527],[-1.073,.556,-.419],[-1.209,.721,-.292]],.009,'steel')
 hose(N('filler','右后翼子板内'),[[1.757,.92,-.819],[1.813,.613,-.532],[1.274,.389,-.473],[1.071,.371,-.441]],.024,'dark')
 B(N('canister','后桥右侧',[1.839,.413,-.554]),zero,[.211,.174,.169],'black',.021)
 const battery=N('battery','行李厢底板下方',[2.076,.447,-.115],{boot:true})
 B(battery,zero,[.327,.187,.481],'plastic',.023)
 B(battery,[0,.097,0],[.328,.024,.483],'dark',.006)
 for(let d of [-1,1]){C(battery,[-.083,.122,d*.164],.023,.037,'zinc','y');B(battery,[-.127,.134,d*.164],[.073,.039,.084],d===1?'red':'grey',.013)}
 B(N('batterySensor','蓄电池负极',[1.98,.577,-.322],{boot:true}),zero,[.069,.044,.057],'grey',.007)
 hose(N('mainWire','车身右侧'),[[1.97,.568,.052],[1.205,.418,-.469],[.469,.298,-.746],[-.671,.318,-.688],[-1.046,.42,-.392],[-1.166,.509,-.148]],.011,'red')
 L(N('ground','纵梁与动力总成之间'),[-1.431,.365,.241],[-1.335,.403,.443],.015,'copper')
 for(let [where,pos] of [['后部配电',[2.097,.569,.521]],['前部配电',[-.837,.532,-.592]]]){
  const box=N('fuseBox',where,pos)
  B(box,zero,[.176,.087,.224],'black',.012)
  for(let i=0;i<6;i++)for(let j=0;j<4;j++)B(box,[-.053+.033*j,.053,-.077+.031*i],[.018,.027,.017],['red','yellow','blue'][i%3])
  weld(box)
 }
 const starter=N('starter','发动机后端',[-1.236,.503,-.146])
 C(starter,zero,.059,.141,'iron')
 C(starter,[0,.066,0],.024,.123,'alloy')
 const small=N('starterPinion','驱动盘齿圈外侧',[-1.181,.502,-.146])
 cog(small,zero,.021,.024,10,'gold')
 tick(s=>{if(s.scene==='start'&&s.t>.128&&s.t<.38){small.rotation.x=-s.crank*7;small.position.x+=.018}else small.rotation.x=0})
 const gen=N('alternator','缸体左前侧',[-1.705,.428,.265])
 C(gen,zero,.082,.124,'cast');C(gen,[-.039,0,0],.085,.025,'copper')
 const rotor=C(gen,[-.078,0,0],.061,.028,'dark')
 for(let j=0;j<14;j++)B(gen,[0,.081*Math.cos(tau*j/14),.081*Math.sin(tau*j/14)],[.109,.013,.012],'steel').rotation.x=tau*j/14
 weld(gen)
 tick(s=>rotor.rotation.x=s.crank*1.6)
 for(let d of [-1,1]){
  const ecu=N('dme',sideName(d)+'列发动机管理',[-1.203,.63,.438*d],{side:d})
  B(ecu,zero,[.176,.043,.117],'alloy',.007)
  B(ecu,[0,.031,0],[.119,.025,.063],'plastic',.004)
  for(let j=0;j<10;j++)B(ecu,[-.077+.017*j,-.028,0],[.006,.019,.116],'steel')
  weld(ecu)
  hose(N('harness',sideName(d)+'列气缸',[0,0,0],{side:d}),[[-1.202,.666,.439*d],[-1.337,.729,d*.363],[-1.629,.713,d*.349]],.011,'plastic')
 }
 hose(N('network','座舱与动力总成之间'),[[1.982,.528,.526],[.695,.344,.743],[-.618,.368,.684],[-.782,.527,-.618],[-1.208,.604,-.441]],.007,'cool')
 B(N('bodyControl','副驾驶侧脚舱',[-.621,.58,-.677]),zero,[.096,.177,.137],'dark',.009)
 const key=N('startKey','方向盘右侧',[-.428,.836,.187],{interior:true})
 C(key,zero,.023,.017,'red');R(key,[.011,0,0],.022,.003,'machined')
 B(N('lightSwitch','驾驶位左前方',[-.472,.783,.636],{interior:true}),zero,[.031,.065,.109],'plastic',.008)
 for(let d of [-1,1])for(let id of ['stopLight','rearSignal']){
  const sig=id==='rearSignal',u=N(id,sideName(d)+'后灯',[2.442,sig?.843:.883,.638*d],{side:d,exposed:true})
  let m=colors[sig?'warm':'red'].clone()
  B(u,zero,[.013,sig?.012:.024,.151],m,.005).rotation.y=-d*.38
  a.bulbs.push({id,mat:m,side:d})
 }
 const mid=N('stopCenter','后风挡上沿',[1.503,1.299,0],{exposed:true})
 const red=colors.red.clone()
 B(mid,zero,[.027,.018,.309],red,.006);a.bulbs.push({id:'stopCenter',mat:red})

 const floor=N('floor','两排座椅下方',[.23,.247,0],{shell:true})
 B(floor,zero,[2.181,.023,1.55],'iron',.004)
 B(N('tunnel','前后排中间',[.265,.449,0]),zero,[2.174,.064,.389],'cast',.021)
 B(N('firewall','发动机舱与座舱之间',[-.843,.533,0],{shell:true}),zero,[.057,.622,1.345],'steel',.025).rotation.z=.114
 B(N('bootFloor','后桥上方',[1.974,.61,0],{lining:true}),zero,[.732,.036,1.073],'grey',.015)
 for(let f of [true,false]){
  const b=f?-1:1,x=f?-2.171:2.383
  B(N('crashBeam',f?'前保险杠内':'后保险杠内',[x,.48,0],{front:f}),zero,[.092,.105,1.472],'steel',.018)
  B(N('crossmember',f?'前排前支点':'前排后支点',[f?-.16:.382,.29,0]),zero,[.076,.049,1.489],'cast',.01)
  for(let d of [-1,1]){
   const w=wheelName(f,d),opt={front:f,side:d},z=d*.516,wx=f?-1.491:1.491
   B(N('crashBox',w+'侧',[x-.138*b,.48,z],opt),zero,[.203,.089,.111],'alloy',.006)
   const beam=N(f?'frontRail':'rearRail',w+'侧',[wx,.424,z],opt)
   B(beam,[.006,.011,0],[f?1.047:1.383,.113,.113],'steel',.02)
   const tower=N('strutTower',w+'侧',[wx,f?.754:.841,d*(f?.583:.552)],{...opt,shell:true})
   ring(tower,zero,.137,.099,.178,'cast','y')
   const lining=N('wheelLiner',w+'轮',[wx,.355,d*.795],{...opt,shell:true})
   let geo=new T.CylinderGeometry(.408,.408,.243,32,1,true,pi*.45,pi*1.1)
   mesh(lining,geo,zero,'rubber').rotation.set(pi/2,pi/2,0)
   const pivot=[f?-.768:.365,.74,d*(f?.872:.881)]
   for(let i of [-1,1])C(N('doorHinge',w+'门'+(i>0?'上侧':'下侧'),[pivot[0],.659+i*.173,pivot[2]],opt),zero,.025,.073,'steel','y')
   const add=(id)=>{
    const g=N(id,w+'门',pivot,{...opt,motion:'door',doorInside:true})
    tick(s=>g.rotation.y=-d*(f?s.door:s.rearDoor)*(f?1.10:1.036))
    return g
   }
   const beamDoor=add('doorBeam')
   L(beamDoor,[.064,-.042,0],[f?1.034:.84,-.213,0],.029,'steel')
   const reg=add('regulator')
   C(reg,[.416,-.149,-d*.014],.046,.037,'dark','z')
   for(let i of [-1,1])L(reg,[.398+i*.148,.128,0],[.356+i*.148,-.283,0],.013,'steel')
   const audio=add('audio')
   C(audio,[.223,-.262,-.038*d],.094,.043,'plastic','z')
  }
 }
 for(let d of [-1,1]){
  const z=d*.737,name=sideName(d)+'侧'
  const pillar=(id,points)=>hose(N(id,name,zero,{side:d}),points,.038,'steel')
  pillar('pillarA',[[-.77,.351,d*.826],[-.72,.926,z],[-.129,1.349,d*.565]])
  pillar('pillarB',[[.39,.341,.839*d],[.392,.911,d*.781],[.43,1.368,d*.607]])
  pillar('pillarC',[[1.473,.788,.738*d],[1.668,1.093,.641*d],[1.128,1.358,.556*d]])
  const strut=N('hoodStrut',name,[-.966,.771,.629*d],{underHood:true})
  const lower=C(strut,zero,.013,.197,'dark')
  const upper=C(strut,zero,.008,.14,'alloy')
  tick(s=>{
   const a=-1.01*s.hood,h=-.392,pt=[.099+h*Math.cos(a),.151+h*Math.sin(a),0],ct=pt.map(x=>x*.55)
   join(lower,zero,ct);join(upper,ct,pt)
  })
  hose(N('brakeDuct',name+'前制动器'),[[-2.124,.346,.668*d],[-2.038,.317,.692*d],[-1.828,.267,.658*d]],.048,'plastic')
  B(N('airGuide',name+'散热器边缘',[-2.156,.501,.446*d]),zero,[.203,.334,.019],'black').rotation.y=-d*.21
  for(let j of [-1,1])B(N('seatRail',name+'前席'+(d*j>0?'外轨':'内轨'),[.087,.305,d*.414+j*.169]),zero,[.563,.037,.039],'iron',.004)
  C(N('seatMotor',name+'前席',[.049,.351,d*.414]),zero,.039,.157,'steel','z')
  const air=N('airbag',d>0?'驾驶席':'副驾驶席',d>0?[-.265,.897,.395]:[-.486,.842,-.425],{side:d})
  B(air,zero,d>0?[.043,.111,.134]:[.113,.078,.316],'foam',.012)
  hose(N('curtain',name+'顶边梁',[0,0,0],{side:d}),[[-.237,1.294,.646*d],[.392,1.382,.599*d],[1.185,1.344,.596*d],[1.516,1.138,.619*d]],.029,'foam')
  for(let f of [true,false]){
   const name=wheelName(f,d)+'座位'
   const w=f?.383:1.213
   L(N('belt',name,[0,0,0],{side:d,front:f}),[w,.42,.714*d],[w+.017,f?1.231:1.038,.704*d],.016,'black')
   C(N('pretensioner',name,[w,.494,.706*d],{side:d,front:f}),zero,.031,.112,'steel','y')
  }
  const keys=N('mKeys',d>0?'M1 · 左侧':'M2 · 右侧',[-.272,.895,.396],{interior:true})
  B(keys,[.002,.065,.117*d],[.028,.021,.029],'red',.007).rotation.z=-.314
  const axis=new T.Vector3(.963,.269,0).normalize();tick(s=>keys.quaternion.setFromAxisAngle(axis,s.hand))
 }
 L(N('belt','后排中间座位'),[1.238,.604,-.112],[1.312,.973,-.111],.016,'black')
 B(N('hud','驾驶席仪表台上方',[-.686,.86,.401]),zero,[.181,.066,.191],'plastic',.021)
 const map=N('mapLight','内后视镜上方',[-.073,1.319,0],{interior:true})
 B(map,zero,[.119,.023,.186],'black',.004)
 for(let d of [-1,1])C(map,[0,-.014,.057*d],.021,.006,'foam','y')
}
