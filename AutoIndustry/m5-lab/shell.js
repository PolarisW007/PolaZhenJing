import * as T from 'three'
import {define,pi,V,wheel,sideName,wheelName,clip} from './mechanics.js'
// The F90 workshop presents the ten requested finishes in the supplied order.
// Base colours are sRGB approximations for this studio, not measured paint values.
export const finishes=[
 {code:'475',name:'宝石青',en:'Black Sapphire Metallic',hex:'#15191f'},
 {code:'C1K',name:'滨海湾蓝',en:'Marina Bay Blue Metallic',hex:'#0e5899'},
 {code:'C28',name:'多宁顿灰',en:'Donington Grey Metallic',hex:'#91908b'},
 {code:'300',name:'雪山白',en:'Alpine White',hex:'#edeeed',solid:true},
 {code:'B41',name:'新加坡灰',en:'Singapore Grey Metallic',hex:'#44484d'},
 {code:'C17',name:'布兰兹哈奇赛道灰',en:'Brands Hatch Grey Metallic',hex:'#636d76'},
 {code:'C2Y',name:'石青色',en:'Bluestone Metallic',hex:'#869bad'},
 {code:'C3Z',name:'丹泉石蓝',en:'Tanzanite Blue II Metallic',hex:'#153766'},
 {code:'C47',name:'蓝晶黑',en:'Azurite Black Metallic',hex:'#101e37'},
 {code:'P80',name:'磨砂深绿色',en:'Frozen Deep Green Metallic',hex:'#174437',frozen:true}
]
export const defaultPaint=finishes[0]
// Retain old numeric URLs, including the retired burgundy finish.
const oldCodes=['C1K','300','2','B41','C2Y','P80','475','C28']
const wine={code:'2',name:'酒红',hex:'#9e1127'}
export function finishFor(value){
 const token=(value??'').toString().trim().toUpperCase()
 const code=/^[0-7]$/.test(token)?oldCodes[Number(token)]:token
 return code==='2'?wine:finishes.find(f=>f.code===code)||defaultPaint
}
export function coat(material,finish){
 material.color.set(finish.hex)
 material.metalness=finish.solid?.12:finish.frozen?.49:.61
 material.roughness=finish.frozen?.52:.22
 material.clearcoat=finish.frozen?.24:1
 material.clearcoatRoughness=finish.frozen?.51:.105
}
define('engine','open','engine',`
powerTrim|发动机上部饰罩|Engine top trim|覆盖夹角内高温区域的一部分。移除饰罩就能看到两台增压器和跨缸列歧管。
towerTrim|发动机舱侧盖|Engine bay side cover|盖住前轮拱内侧的附件和支点，隔开线束与机舱上方的活动件。
`)
define('body','open','',`
hood|发动机盖|Engine bonnet|F90 的铝制机盖表面封闭，两侧折线向风挡延伸。抬起前缘，可见纵置 V8 和两侧的冷却与进气附件。
hoodLiner|机盖内衬|Bonnet insulation|位于盖板背面，遮蔽加强肋，并衰减发动机的高频噪声。|hood
hoodInset|机盖加强筋|Bonnet reinforcement|机盖内侧的冲压筋能提高薄板的抗弯刚度。打开机盖，从下方可以看到这段横向加强结构。|hood
noseBadge|车头圆徽|Bonnet roundel|装在机盖前缘，可用它确认机盖的运动方向。|hood
fender|前翼子板|Front wing|围在前轮上方，给转向和悬架跳动留出轮罩空间。
fenderTrim|翼子板饰边|Wing trim|沿轮拱与侧面装饰件布置，遮住板件交界。|fender
gill|M 侧鳃饰件|M side gill|前轮之后的 M 标识区域，位于翼子板上，打开车门时留在原处。|fender
mBadge|M 字标|M badge|车身外饰识别标记，在车侧区分 M 车型的局部造型。|gill
quarter|后侧围外板|Rear quarter|连接后轮拱、后门框和尾部。与后门分开，开门时保持不动。
roof|碳纤维车顶|CFRP roof|F90 采用碳纤维增强塑料车顶，减轻车身高处的质量，有利于降低重心。
roofRail|车顶边框|Roof side rail|沿车顶两边连接各根立柱，帮助车身维持乘员舱形状。|roof
sill|门槛梁外板|Side sill|沿两扇车门下方布置，与地板、立柱相连，参与侧向受力。
sillSkirt|侧裙|Side skirt|门槛外侧的覆盖件，连接前后轮拱下缘并引导侧面气流。|sill|aero
frame|侧围门框|Door aperture|车门关闭时提供密封和锁止的配合面，开门后由立柱和门槛围成开口。
sideTrim|侧围护条|Side moulding|围在侧面板件交界，保护外露边缘。|frame
windscreen|前风挡玻璃|Windscreen|位于前围与车顶之间。倾角影响视线、反光和车头气流。
backlight|后风挡玻璃|Rear windscreen|固定在后车窗框，打开独立尾厢盖时玻璃仍留在车体。
rearGlassTrim|后风挡饰边|Rear glazing trim|收住玻璃与后侧围的接缝。|backlight
cowl|前风挡下围|Cowl|在风挡下缘汇集雨水，靠近新风入口和发动机舱后缘。
bumperF|前保险杠外罩|Front bumper cover|包围双肾格栅和下方进气区，内部另有吸能材料及承载横梁。
bumperR|后保险杠外罩|Rear bumper cover|围住尾部下半部，排气口与下方扩散部件有各自的安装空间。
rearTrim|后围饰件|Rear valance|连接保险杠下方与四个尾管周围的外饰。|bumperR
deck|行李厢盖|Boot lid|向后上方开启。F90 的行李舱与座舱分隔，标准容积为 530 L。
deckTrim|尾厢盖饰条|Boot trim|连接尾厢盖上的标识、灯具或饰面，随盖一起转动。|deck
deckLiner|尾厢盖内板|Boot inner panel|位于后盖内侧，为铰链、锁扣和内饰提供连接面。|deck
bootBadge|车尾圆徽|Boot roundel|安装在尾厢盖中部，开启时与盖板同步运动。|deck
nameplate|尾部车型标记|Model lettering|标识尾部的车型名称，位置随尾厢盖开启而改变。|deck
trunkLiner|行李舱内衬|Boot lining|隔开行李与后轮罩、线束和地板下电气附件。
door|车门总成|Door|F90 有四扇带窗框的侧门。两排车门各有自己的前置铰链，开启半径不同。
doorSeal|门框密封件|Door seal|关门时受压，减弱风噪并限制雨水进入。|door
doorGrip|外门把手|Exterior handle|抬起把手后，开门机构释放门锁，门体绕铰链转动。|door
frameTrim|门窗外饰框|Window surround|围在车门玻璃周围，随门开启，玻璃可以在框内升降。|door
window|升降侧窗|Side window|电机和升降器带动玻璃沿导槽上下移动，玻璃下滑时门框留在原位。|door
fixedGlass|后门固定角窗|Fixed quarter glass|后门后端的小块固定玻璃随门转动，降窗时不会下沉。|door
mirrorBase|外后视镜座|Mirror mounting|装在前门上缘，承受镜壳和调节机构的载荷。|door
mirrorCap|M 外后视镜壳|M mirror housing|包覆镜片调节机构，外形绕开侧窗并减少镜后气流扰动。|mirrorBase
mirrorGlass|外后视镜片|Mirror glass|反射后方道路，左右镜分别由各自的调节机构定位。|mirrorBase
bodyTrim|车体衔接饰件|Body finishers|遮挡前后围与座舱外缘的局部接合面。
platform|车身下部覆盖件|Lower body trim|在地板和外板边缘形成连续保护面。
`)
define('body','aero','',`
kidney|双肾进气格栅|Kidney grille|两侧竖条后的空气通道给前部换热器导风。
kidneyFrame|双肾格栅边框|Grille surround|定位格栅并连接前保险杠覆盖件。|kidney
airGrid|中央下进气网|Lower intake mesh|前保险杠下方的大开口让空气通过，同时对大块异物形成屏障。|bumperF
lowerTrim|前围下饰件|Front lower trim|围住侧部进气口和下进气口，限定迎风开口的外形。|bumperF
ductTrim|前部导流罩|Intake shroud|引导进入前围的来流，减少空气绕过换热区域。|bumperF
splitter|前下扰流唇|Front lip|布置在前杠底缘，影响流入车底的空气量。这辆教学车保留了模型的部分碳纤维外饰。|bumperF
diffuser|后下扩散区|Rear diffuser|引导车底气流离开后保险杠下缘，并避开两侧的尾管。|bumperR
bellyPan|底部护板|Underbody shield|遮挡部分机械部件，让车底的气流路径更连续。切到底盘视角可查看其下方。
lip|固定式后扰流唇|Fixed rear spoiler|固定在尾厢盖后缘，改变气流离开尾部的位置。它随尾厢盖运动。|deck
`)
define('electric','lights','',`
lightLens|LED 前灯透明罩|Headlamp lens|隔开雨水与灯内光学元件，灯内不同模块分别形成近光、远光和日行灯轮廓。
lampBody|前灯壳体|Headlight housing|把前照灯与调节机构固定在前围两角。|lightLens
lampBezel|灯腔装饰框|Headlight bezel|隔开两组照明单元和周围的内饰面。|lightLens
projector|双光学投射单元|Projector modules|通过光学面控制光束方向和分布。夜景中可比较近光与远光。|lightLens
turnLamp|前方向指示灯|Front indicator|按闪烁节奏提示车辆转向，和示宽功能分开。|lightLens
mirrorIndicator|后视镜转向灯|Mirror indicator|侧方车辆能通过镜壳上的闪烁灯带看到转向提示。|mirrorBase
tailCluster|车身侧尾灯|Outer rear lamp|固定在后翼子板处，尾厢盖开启时仍留在车身上。
tailClusterInner|厢盖侧尾灯|Inner rear lamp|位于尾厢盖上的灯段。打开尾厢时和外侧灯组分离。|deck
tailFace|外尾灯面罩|Outer rear lens|为车体固定灯段提供红色外罩和密封面。|tailCluster
tailFaceInner|内尾灯面罩|Inner rear lens|包覆随行李厢盖运动的灯段。|tailClusterInner
tailGuide|外侧导光条|Outer light guide|把发光单元的光线分布到尾灯轮廓上。|tailCluster
tailGuideInner|内侧导光条|Inner light guide|在盖板关闭时与外侧灯段组成完整尾灯造型。|tailClusterInner
tailHousing|尾灯支座|Rear lamp carrier|在侧围内定位尾灯并提供接线空间。|tailCluster
rearReflector|后反射器|Rear reflector|利用其他车辆照来的光提示车尾轮廓，自身无需通电。|bumperR
plateLamp|牌照照明|Number plate lamp|在开灯时照亮后牌照安装区。|deck
antenna|车顶天线罩|Roof antenna|车顶后缘的壳体包覆无线通信与定位天线。|roof|start
`)
define('chassis','bump','',`
rim|轻合金轮圈|Light alloy wheel|通过轮毂与轮栓传递扭矩。首发标准规格为前 9.5J、后 10.5J，直径均为 19 英寸。轮辐外形保留车模样式。
wheelBarrel|轮辋内筒|Wheel barrel|在轮圈内侧包围制动器并支承胎圈，随轮毂转动。|rim
rimFlange|轮缘|Rim flange|轮辋边缘限制胎圈侧向移动，与轮胎共同维持装配位置。|rim
spokeTrim|轮辐外缘|Spoke face|从中心安装区向外延伸，轮辐之间的开口也为制动器留出散热通道。|rim
wheelHubCap|轮心盖座|Wheel centre insert|固定轮圈中心的装饰盖，和承受载荷的轴承分开。|rim
wheelBadge|轮心圆徽|Centre cap|位于轮圈中央，跟随车轮自转。|rim
tire|高性能轮胎|Performance tyre|标准前胎 275/40 ZR19，后胎 285/40 ZR19。胎面承受纵向及侧向力，胎壁在路面冲击下变形。|rim
`)
define('aux','exhaust','',`
exhaustTip|双边四出尾管|Quad exhaust tips|每侧一对尾管，排气经后消声器与阀门后排向车外。|muffler
tailTrim|尾管护罩|Tailpipe surrounds|围住左右排气出口，给尾管和外饰件之间留出间隙。|exhaustTip
`)
define('cabin','seat','',`
cabinMirror|车内后视镜|Interior mirror|透过后风挡观察车辆后方，镜座安装在前风挡上部。
carpet|地毯和隔音层|Cabin carpet|覆盖地板冲压件，隔开鞋底与金属表面并衰减滚动噪声。
dash|仪表台|Dashboard|承载显示、通风、储物与约束系统，横贯前排座舱。
dashInlay|仪表台饰板|Dashboard inlay|横向饰板围住出风口和中控区域。|dash
dashVent|仪表台出风口|Dashboard vent|风门和叶片把空调处理后的空气导向驾驶员与乘客。|dash|ac
glovebox|手套箱|Glove compartment|位于副驾驶前方的储物空间，开启时避开乘员膝部。|dash
cluster|M 组合仪表|Instrument cluster|在方向盘前方显示车速、转速、挡位与驾驶状态。|dash
footrest|驾驶员左脚踏板|Dead pedal|固定在驾驶席左前方，供左脚支撑。右侧两块活动踏板控制制动和动力。||brake
startButtonTrim|起动按钮饰件|Start switch trim|中控区域的小型开关饰件，标记起动控制所在的位置。|startKey|start
columnStalk|转向柱组合拨杆|Column control stalk|左右两根拨杆固定在管柱侧面，分别控制转向信号和雨刮等功能。方向盘旋转时，拨杆保持原位。|column|steer
dials|车速与转速显示|Speed and tachometer display|车速和曲轴转速受当前挡位联系，换挡时两者可以有不同的变化。|cluster
clusterTrim|仪表遮光罩|Instrument binnacle|减少风挡方向的反射光，帮助驾驶员辨识仪表画面。|cluster
screen|中央显示屏|Control display|显示导航、多媒体与车辆设置。前排乘客也能看到这块屏幕。|dash
screenFrame|中央屏幕框架|Display housing|在仪表台上部定位中央显示模块并遮挡接线。|screen
climatePanel|空调控制面板|Climate control panel|设定左右温度和送风需求，实际换热由暖风与制冷系统完成。|dash|ac
centreConsole|中央通道控制台|Centre console|覆盖纵向传动通道，容纳换挡、驾驶设置和储物区域。
consoleTrim|中控台侧饰板|Console side trim|形成前排座椅之间的边界并覆盖内部支架。|centreConsole
shifter|M 挡杆|M gear selector|向变速箱控制器发送驾驶员的选择。旁边的 Drivelogic 可改变换挡特性。|centreConsole|shift
idrive|iDrive 旋钮|iDrive controller|转动、按压和拨动旋钮可操作中央显示屏上的菜单。|centreConsole
armrest|前中央扶手|Centre armrest|位于换挡与多媒体控制区后方，支撑前排乘员手臂。|centreConsole
steeringWheel|M 方向盘|M steering wheel|左舵驾驶位的方向盘通过转向柱连接齿条机构，轮缘上还有多功能开关。||steer
paddle|换挡拨片|Shift paddles|左右拨片向八速变速箱发送降挡或升挡请求。|steeringWheel|shift
wheelSwitch|方向盘按键|Multifunction buttons|双手留在轮缘时也能选择驾驶与信息功能。|steeringWheel
hornKey|方向盘中央盖|Steering centre cover|中央盖板遮住驾驶员气囊模块，圆徽和方向盘一同转动。|steeringWheel
brakePedal|制动踏板|Brake pedal|踏板经助力器推动主缸，建立传向四个车轮的液压力。||brake
gasPedal|电子加速踏板|Accelerator pedal|传感器把踏板位置发送给发动机控制器，后者协调进气、增压与喷油。||boost
doorCard|车门内饰板|Door card|包覆车门内侧，与车门一同开启。内部留有玻璃升降和线束空间。|door
doorInlay|车门装饰条|Door inlay|装在门内饰板上，衔接扶手、扬声器与开关。|doorCard
insideGrip|内开门把手|Interior handle|通过门锁执行机构释放锁止，随内饰板一起移动。|doorCard
speakerGrille|门板扬声器罩|Speaker grille|保护门内单元，同时让声波透过面罩。|doorCard
windowKey|车窗控制开关|Power window switch|向车窗控制电路发送升降请求。|doorCard
headliner|车顶内衬|Headlining|在车顶内侧形成饰面，覆盖加强件与顶部线束。|roof
parcelShelf|后窗置物台|Parcel shelf|在后排靠背与后风挡之间分隔座舱和行李厢。
seatBase|前排 M 座椅|M front seat|运动座椅的坐垫和侧翼承托乘员，通过滑轨连接地板。
seatBack|前座靠背|Front seat back|在转弯时为上身提供侧向支撑，随调角机构改变倾角。|seatBase
seatShell|靠背后壳|Seat back shell|封闭座椅背面，保护内部骨架和调节机构。|seatBase
headrest|前排头枕|Front head restraint|在头部后方提供支承，与靠背一起限制头颈相对位移。|seatBase
rearSeat|后排三人坐垫|Rear bench|横向布置的三座后排坐垫，配合两个前座构成五座布局。
rearBack|后排靠背|Rear backrest|位于行李舱前方，支撑后排乘客上身。|rearSeat
rearHeadrest|后排头枕|Rear head restraint|安装在后排靠背上沿，为后排乘员提供头部支承。|rearSeat
mapLight|顶灯与阅读灯|Reading lights|位于车顶前端，为前排提供局部照明。|headliner|lights
`)
const wheelParts=new Set('rim wheelBarrel rimFlange spokeTrim wheelHubCap tire wheelBadge'.split(' '))
const doorParts=new Set('door doorCard insideGrip doorInlay doorGrip doorSeal frameTrim window fixedGlass windowKey mirrorIndicator mirrorCap mirrorGlass mirrorBase speakerGrille'.split(' '))
const trunkParts=new Set('deck deckTrim deckLiner bootBadge tailClusterInner tailFaceInner tailGuideInner plateLamp nameplate lip'.split(' '))
const handParts=new Set(['steeringWheel','paddle','wheelSwitch','hornKey'])
export function exterior(api,glb){
 const {node,tick,paints,bulbs}=api,groups=new Map(),matCache=new Map()
 const paint=new T.MeshPhysicalMaterial({name:'paint',side:T.DoubleSide})
 coat(paint,defaultPaint)
 paints.push(paint)
 const handAxis=V(.963,.269,0).normalize()
 function group(id,code){
  const s=code.startsWith('L')?1:code.startsWith('R')?-1:0,f=code.length===2?code[1]==='F':undefined
  let place=f==null?s?sideName(s)+'侧':'车体中央':wheelName(f,s),pivot=[0,0,0],motion=''
  if(doorParts.has(id)){motion='door';pivot=[f===false?.365:-.768,.74,s*(f===false?.881:.872)];place=wheelName(f!==false,s)+'门'}
  if(wheelParts.has(id)){motion='wheel';pivot=wheel(f,s);place+='轮'}
  if(id==='hood'||id==='hoodLiner'||id==='hoodInset'||id==='noseBadge'){pivot=[-.867,.964,0];motion='hood';place='发动机舱上方'}
  if(trunkParts.has(id)){pivot=[2.072,1.054,0];motion='trunk';place=s?sideName(s)+'后 · 厢盖':'后行李厢盖'}
  if(handParts.has(id)){motion='hand';pivot=[-.272,.895,.396];place='左前驾驶席'}
  if(id==='paddle')place=s>0?'左侧 · 降挡':'右侧 · 升挡'
  if(id==='gasPedal'){motion='gas';pivot=[-.746,.28,.272];place='驾驶席右踏板'}
  if(id==='brakePedal'){motion='braking';pivot=[-.782,.624,.394];place='驾驶席中间踏板'}
  if(id==='seatBase'||id==='seatBack'||id==='seatShell'||id==='headrest')place=s>0?'左前驾驶席':'右前乘客席'
  const trim=id==='powerTrim'||id==='towerTrim'
  const g=node(id,place,pivot,{outer:!trim,side:s,front:motion==='door'?f!==false:f,motion,shell:trim,underHood:trim})
  const inner=new T.Group();g.add(inner);inner.position.set(...pivot.map(v=>-v))
  if(motion==='wheel'){
   const anchor=new T.Group();inner.removeFromParent();anchor.add(inner);g.add(anchor)
   tick(st=>{g.position.y+=st.lift(f,s);g.rotation.y=f?st.angle(s):0;anchor.rotation.z=st.spin(f,s)})
  }
  if(motion==='gas')tick(st=>g.rotation.z=st.throttle*.213)
  if(motion==='braking')tick(st=>g.rotation.z=-st.brake*.155)
  if(motion==='hand')tick(st=>g.quaternion.setFromAxisAngle(handAxis,st.hand))
  if(motion==='door')tick(st=>{
   g.rotation.y=-s*(f===false?st.rearDoor:st.door)*(f===false?1.036:1.10)
   if(id==='window'){
    inner.position.y=-pivot[1]-.313*st.window
    inner.position.z=-pivot[2]+s*.066*st.window
   }
  })
  if(motion==='hood')tick(st=>g.rotation.z=-st.hood*1.01)
  if(motion==='trunk')tick(st=>g.rotation.z=st.trunk*1.145)
  return {inner,s}
 }
 const elems=[]
 glb.scene.traverse(o=>{if(o.isMesh)elems.push(o)})
 for(const m of elems){
  const key=m.name.split('__')[0], [id,code='']=key.split('_')
  if(!groups.has(key))groups.set(key,group(id,code))
  const {inner,s}=groups.get(key)
  let mat=m.material,kind=mat.name
  if(kind==='paint')mat=paint
  if(kind==='glass'||kind==='tailLens'){
   const key2=kind+'-'+id
   if(!matCache.has(key2)){
    const n=mat.clone()
    n.depthWrite=false;n.side=T.FrontSide;n.transparent=true
    n.opacity=kind==='tailLens'?.50:id==='lightLens'?.105:id==='windscreen'?.22:.32
    n.roughness=.095;n.color.setHex(kind==='tailLens'?0xce1023:0x618397)
    matCache.set(key2,n)
   }
   mat=matCache.get(key2)
  }
  if(kind==='tyre'){mat.color.setHex(0x808386);mat.metalness=.05;mat.roughness=.77}
  if(kind==='alloy'){mat.color.setHex(0x929ba6);mat.metalness=.8;mat.roughness=.276}
  if(kind==='leather'||kind==='suede'){mat.roughness=.70;mat.metalness=.06}
  if(kind==='display'&&mat.map){mat.emissiveMap=mat.map;mat.emissive.set(0xefefef);mat.emissiveIntensity=.45}
  if(['projector','tailGuide','tailGuideInner','tailCluster','tailClusterInner','turnLamp','mirrorIndicator','plateLamp'].includes(id)){
    mat=mat.clone();bulbs.push({mat,id,side:s})
  }
  m.material=mat
  inner.add(m)
 }
 return elems
}

// The fast shell and both final models are exported with identical names and
// pivots. Retain all interactive nodes, lamp states and the user's paint.
export function refineShell(elems,glb){
 const parts=new Map(),retired=new Set()
 glb.scene.traverse(m=>{if(m.isMesh)parts.set(m.name,m)})
 if(parts.size!==elems.length||elems.some(m=>!parts.has(m.name)))throw Error('车身版本不一致')
 for(const m of elems){
  const next=parts.get(m.name),mat=m.userData.mat
  m.geometry.dispose()
  m.geometry=next.geometry
  if(mat.map&&next.material.map&&mat.map!==next.material.map){
   const old=mat.map
   if(mat.emissiveMap===old)mat.emissiveMap=next.material.map
   mat.map=next.material.map
   retired.add(old)
  }
 }
 for(const texture of retired)texture.dispose()
}
