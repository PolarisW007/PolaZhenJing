import * as T from 'three'
// Dimensions in metres. Kinematics illustrate relationships rather than alignment specifications.
// PCNA, 2020 911 Carrera S technical data, standard wheels and brakes.
// Parking brake topology: https://www.design911.com/diagrams/d/50735/0
const specs = `frontFrame|前副车架|Front subframe|56||前悬架和转向机的共同底座。从两端的控制臂支点往内看，路面的冲击最终要通过它交给车身。
rearFrame|后副车架|Rear axle carrier|59||后轮的多根连杆各有支点。两侧支架和横梁把这些力汇入车身，中间留出传动总成的位置。
frameMount|副车架安装衬套|Subframe mount|56||金属套管负责定位，周围的橡胶减少振动传进座舱。观察紧固螺栓怎样穿过套管中心。
towerBrace|前顶座横向支撑|Strut brace|59|frontFrame|连接左右支柱上端附近的车身。横向受力时，它帮助两边维持相对位置。
rearTowerBrace|后顶座横向支撑|Rear strut brace|59|rearFrame|沿着两根后减振器往上找，顶座之间有一道横向连接。它加强两边塔座之间的车身结构。
upright|轮架与转向节|Wheel carrier|56||轮毂轴承坐在中央大孔里，外沿的耳座接连杆和制动钳。打方向时，前轮架会和轮子一起偏转。
hub|轮毂法兰|Wheel hub|54||轮圈贴合在轮毂外端，制动盘的盘帽夹在两者之间。转动车轮时，三者绕同一条轴线旋转。
bearing|双列轮毂轴承|Wheel bearing|54|hub|轮架托住外圈，内圈随轮毂转动。两排滚珠让轮子承受重量和转弯侧向力时仍能顺畅旋转。
hubSeal|轴承密封圈|Bearing seal|54|bearing|薄薄的圆环封住轴承两端，把水和沙尘挡在滚道外。它还要把润滑脂留在里面。
ballRow|滚珠与保持架|Ball cage|54|bearing|保持架隔开各颗滚珠，减少相互摩擦。注意整圈滚珠绕中心移动的速度与轮毂不同。
tpms|胎压发射器|Tyre pressure sensor|55||轮胎内的小盒子贴着气门嘴，随轮圈一起转。它测量胎内气压，通过无线信号把读数传出去。
tyreReceiver|胎压接收模块|Tyre pressure receiver|55|tpms|接收各个轮内传感器的无线信号。它留在车身上，仪表能据此提醒哪一侧的胎压异常。
lowerArm|下控制臂|Lower control arm|56||这根横向伸出的骨架约束轮架下端。车轮遇到凸起时，它可以绕内侧支点上下摆动。
tensionLink|前纵向定位臂|Front diagonal arm|58|lowerArm|一头拉住下控制臂，另一头接车身侧支点。制动时，它与控制臂共同限制车轮前后窜动。
upperArm|后上控制臂|Rear upper arm|58||上部短臂限制轮架上端的横向位置。跟下方长臂一起看，就能理解为何轮子升降会改变倾斜角。
rearGuide|后上导向连杆|Rear guide link|59|upperArm|从另一个方向拉住后轮架上端。它和相邻控制臂共同限定上端能往哪儿移动。
rearDiagonal|后下斜拉臂|Rear diagonal link|59|lowerArm|斜向连接车身侧和后轮架下部。加速或制动时，这个方向也能分担沿车长传来的力。
toeLink|后束角连杆|Rear toe link|56||这根连杆接在偏离轮心的位置，可以约束后轮指向。后轮升降时，连杆的几何关系会影响轮子朝向。
bush|控制臂橡胶衬套|Arm bushing|56|lowerArm|内套固定在车身侧，外套连接控制臂，中间的橡胶可小幅扭转。路面细碎振动经过这里会减弱。
camBolt|定位偏心螺栓|Eccentric bolt|56|lowerArm|观察垫片和螺杆中心的偏移。转动偏心件可以微调适用连接点的初始位置。
ballJoint|下球头|Ball joint|56|lowerArm|球销在座内能朝多个方向摆动。前轮转向时还要上下跳动，球铰让这两种动作同时发生。
strut|减振支柱与筒体|PASM damper|60||前麦弗逊支柱也参与定位车轮，后轮则由多根连杆定位。活塞在筒里来回运动，迫使油液通过阀口来消耗振动能量。
spring|螺旋弹簧|Coil spring|60|strut|车轮上跳时，钢簧缩短并储存能量，过坎后再伸长。只有弹簧，车身还会多晃几下。
damperRod|减振器活塞杆|Piston rod|60|strut|亮色杆的上端随车身，下端连接活塞。过坎时观察杆露在筒外的长度变化。
damper|阻尼活塞与阀片|Damper piston|60|strut|活塞把油液推过狭窄通道，阀片控制阻力。压缩与回弹时，油液通过的阀路可以不同。
springSeat|上下弹簧座|Spring seat|60|spring|钢簧的两端分别落在两个弹簧座里。支座把弹力交给车身和轮端，也让弹簧不易横向滑动。
topMount|支柱上座|Top mount|62|strut|支柱顶部与车身塔座的接口。中央橡胶隔离振动，外圈的螺栓把载荷交给车身。
bumpStop|缓冲块|Jounce bumper|60|strut|套在活塞杆上的弹性块。接近压缩行程末端时，缓冲块逐渐接手，减轻硬碰撞。
dustBoot|减振器防尘罩|Damper bellows|62|strut|波纹折叠让它能随支柱伸缩。挡住砂粒可以保护活塞杆表面和筒口密封。
mountBearing|前支柱平面轴承|Strut thrust bearing|62|topMount|上端顶住车身，下端跟随前支柱。打方向时，轴承允许支柱和弹簧座相对于车身转动。
springRubber|弹簧隔振垫|Spring insulator|60|spring|弹簧末圈坐在这圈橡胶上。它让钢簧和金属弹簧座之间少一些硬碰硬的敲击。
damperEye|后减振器下吊耳|Rear shock eye|59|strut|后减振器下端通过这只带胶套的耳环连接在下臂附近。它会随下臂上升，行程比轮心短。
damperLead|减振器电控引线|PASM damper lead|61|pasm|从支柱顶端找出这条细电线。控制器通过电线给内部调节阀下指令。
pasmValve|PASM 调节阀|Damper valve|61|strut|减振器内部的电控阀改变油液通过时的阻力。注意压缩和回弹的流道，图中阀芯动作做了放大。
pasm|PASM 悬架控制器|PASM controller|62||根据车身动作和驾驶状态给各轮减振器发指令。它调的是阻尼，不会直接把车轮抬起来。
swayBar|横向稳定杆|Anti-roll bar|61||一边车轮上跳、另一边不动时，这根横杆会被扭转。两边同步起伏时，杆的相对扭转小得多。
swayLink|稳定杆连杆|Drop link|62|swayBar|把轮端动作传到稳定杆弯臂。两端的小球铰允许角度变化。
swayBush|稳定杆固定胶套|Stabiliser bushing|62|swayBar|胶套和压板把杆的中段支在车身侧。杆能在支点处转动，同时减少振动传递。
rotor|通风制动盘|Ventilated disc|67||踏板踩下去，两面的摩擦片夹紧随轮转动的圆盘。标准前后盘直径都是 350 毫米，前盘厚 34 毫米，后盘厚 28 毫米。
hat|制动盘盘帽|Disc bell|66|rotor|圆盘中间凸起的部分，把外圈的阻力矩传到轮毂。沿着五个螺栓孔就能认出安装面。
rotorScrew|制动盘定位螺钉|Disc retaining screw|66|hat|盘帽表面的小沉头螺钉帮助制动盘在轮圈拆下时留在原位。别把它与五颗大轮螺栓混在一起。
rotorVanes|盘内通风肋|Cooling vanes|71|rotor|从盘缘看，两层摩擦面之间有一圈叶片。转动时空气穿过肋间通道带走热量，通道与盘面小孔是两种结构。
splashGuard|制动盘防护板|Splash shield|71|rotor|这块薄板固定在制动盘背面附近，遮挡飞石和泥水。盘转起来时它保持不动。
airDuct|制动导风件|Brake air guide|71|rotor|沿底盘伸出的导风片把来流引向制动区域。空气流过热盘，有助于下一次制动前降温。
caliper|红色固定卡钳|Fixed brake caliper|67||卡钳跨过制动盘外缘，前轮每只六个活塞，后轮每只四个。踩下制动，活塞从两侧向盘面靠拢，钳体固定在轮架上。
pistonBrake|对置制动活塞|Opposed pistons|66|caliper|液压把两侧的小圆柱同时推出，将背板和摩擦片推向盘面。观察动画时，片盘间隙经过放大。
pistonBoot|制动活塞防尘套|Caliper dust boot|66|caliper|注意活塞开口外面的小波纹圈。它把磨屑挡在外面，保持液压的工作则由里面的密封圈完成。
caliperLine|卡钳过桥油管|Caliper crossover pipe|68|caliper|红色卡钳的两侧各有活塞。弯管连通两侧的液压通道，让压力也能传到靠轮辐的一侧。
pistonSeal|活塞密封圈|Square-cut seal|66|caliper|密封圈把压力留在缸孔内。释放制动后，它的弹性恢复也帮助活塞小幅退回。
pad|制动摩擦片|Brake pad|66|caliper|深色摩擦材料直接压在盘上，把行驶动能转成热。夹紧时两片相向移动，松开后留下很小的间隙。
padBack|摩擦片钢背板|Backing plate|69|pad|活塞先压到金属背板，背板再把力分散到摩擦材料。它位于远离盘面的那一侧。
pinBrake|摩擦片定位销|Pad retaining pin|66|caliper|跨过卡钳开口，给摩擦片定位。摩擦片仍可沿盘轴方向微移。
padClip|防振弹片|Anti-rattle spring|66|caliper|弯曲的金属片持续压住定位件，减少松旷引起的异响。它不承担主要制动力。
bleed|卡钳排气螺钉|Bleeder screw|66|caliper|在钳体上方找带小帽的接头。液压系统里的空气容易被压缩，会影响压力传递。
padWear|制动片磨耗提示线|Pad wear circuit|66|pad|感测端靠近摩擦材料的磨损界限。材料变薄到一定程度时，电路变化可以触发提示。
epb|电子驻车执行器|Parking actuator|69||停车时电机通过传动机构给后轮驻车蹄施力。它和行驶中用脚踩下的液压制动分工不同。
parkingShoe|驻车制动蹄|Parking brake shoe|69|epb|停车时，两块弧形蹄片向外撑住后盘帽内壁。行车摩擦片则从两侧向内夹住盘面。
returnSpring|驻车蹄回位弹簧|Return spring|69|epb|驻车机构释放时，拉簧把两片制动蹄拉回，恢复与鼓面的间隙。
epsControl|助力电机控制模块|EPS control unit|65|eps|转向柱传来扭矩需求，模块据此给助力电机配电。它紧靠转向机，可以缩短到电机的连接。
rackBushing|齿条导向套|Steering rack bush|65|steerRack|转向机壳体两端的衬套托住齿条。齿条可以沿着套筒左右滑动，横向的松旷则被限制住。
steerRack|电动助力转向机|Steering gear|64||方向盘带动小齿轮转动，齿条随之横移，拉杆推拉前轮。横着的长壳体是齿条的导向和支承。
rackBar|转向齿条|Steering rack|64|steerRack|这根带齿的长杆左右平移。它一端推、另一端拉，两根拉杆共同改变前轮指向。
pinion|转向小齿轮|Pinion|64|steerRack|转向柱把旋转送到小齿轮，再由齿面把旋转变成齿条的横移。转向传动比随转角变化。
tieRod|转向拉杆|Tie rod|64|steerRack|内端连齿条，外端连转向节上的小臂。观察两侧拉杆如何把横移动作变成轮架转动。
tieJoint|拉杆外球头|Tie rod end|64|tieRod|螺纹端接拉杆，球销接转向节臂。球面关节让转向动作不妨碍悬架升降。
rackBoot|转向机防尘套|Steering bellows|65|steerRack|波纹罩一侧伸长时，另一侧缩短。它把污物挡在齿条和内球节外面。
eps|电动助力电机|EPS motor|65|steerRack|电机通过减速机构给齿条补一把力。驾驶者手上的扭矩信号帮助控制器决定补多少。
steerShaft|可溃缩转向柱|Steering column|64||把方向盘的转动交给前方的中间轴。内外轴套保留轴向伸缩结构，碰撞时能在特定条件下缩短。
shaftJoint|转向中间轴与万向节|Intermediate shaft|65|steerShaft|转向盘轴线与转向机输入端不在一条直线上。万向节让两根轴带着夹角传递转动。
steerSensor|转向角与扭矩检测|Steering sensors|64|steerShaft|转角表示驾驶者想往哪儿走，扭矩表示正在用多大力。助力和稳定控制分别需要这些信息。
clockSpring|方向盘游丝|Clock spring|65|steerShaft|盘绕的柔性排线留出转动余量，让方向盘旋转时按键和喇叭仍能通电。
booster|电动制动助力器|Brake booster|68||脚踩踏板提出制动需求，电机帮忙推动主缸。这个版本的 911 使用电动助力。
master|串列制动主缸|Tandem master cylinder|66|booster|主缸接收推杆的力，活塞推进后在制动液中建立压力。两个工作腔给两路回路供压。
masterRod|助力推杆与主缸活塞|Master pistons|66|master|制动时推杆沿车长方向前进，在主缸内推动活塞。松开踏板后组件复位。
brakeTank|制动液储液罐|Brake reservoir|68|master|安装在主缸上方，给液压系统补充制动液。认准罐体下方通往主缸的接口。
brakeLine|制动硬管|Rigid brake lines|68|master|硬管沿车身经过固定支点，把压力送往调压单元和各个车轮。到会活动的轮端附近再接软管。
hose|轮端制动软管|Flexible brake hose|69|caliper|轮架会转向和上下运动，最后这一段管路需要跟着弯曲。它把制动液压力送进卡钳。
abs|ABS 液压调节单元|ABS modulator|72||当某轮快要抱死时，控制器指挥阀和回油泵反复调压。轮胎保持一定滚动，驾驶者才有机会改变方向。
inletValve|ABS 进液阀|Inlet valve|72|abs|进液阀打开时压力源可以连通轮端。它与出液阀同时关闭时，轮端压力可以暂时保持。
outletValve|ABS 出液阀|Outlet valve|72|abs|出液阀打开能让部分制动液流向低压侧，使轮端压力降低。车轮恢复转动后，系统再按需建立压力。
absPump|ABS 回油泵与电机|ABS pump|74|abs|把减压释放的液体送回合适的回路，给下一轮调压做准备。阀体旁的圆筒是泵电机。
wheelSpeed|轮速传感器|Wheel speed sensor|73||探头固定在轮架上，读取旋转编码环经过的节奏。控制器用四轮转速变化判断是否有车轮接近抱死。
encoder|轮速编码环|Encoder ring|72|wheelSpeed|带周期标记的环随轮毂转动，固定的探头依次读取信号。交替色块示意磁极变化。
wetSensor|湿路声学传感器|Wet mode acoustic sensor|74||前轮罩里的探头听轮胎溅起的水声。系统据此提示驾驶者选择湿地模式，它不负责测量轮速。
psm|PSM 稳定控制器|PSM controller|72||控制器把驾驶者想走的方向与车身实际运动作比较。必要时可请求改变发动机出力，并给单个车轮施加制动。
yawSensor|横摆与加速度传感器|Yaw sensor|74|psm|横摆角速度表示车头转得多快，横向加速度反映侧向运动。这两类信息帮助控制器识别车身是否偏离预期。`


// Component geometry is generated in a local frame. Only attached children move during animation.
const {sin,cos,PI,atan2,sqrt,hypot,abs}=Math,τ=2*PI,zero=[0,0,0],signs=[-1,1]
const V=p=>new T.Vector3(...p),add=(p,q)=>p.map((a,i)=>a+q[i]),sub=(p,q)=>p.map((a,i)=>a-q[i]),mul=(p,v)=>p.map(a=>a*v),lerp=(p,q,t)=>p.map((a,i)=>a+(q[i]-a)*t)
const X=V([1,0,0]),Y=V([0,1,0]),Z=V([0,0,1]),axes={x:X,y:Y,z:Z}
export function chassis({part,tick,detail=1}){
 const hi=detail!==0
 // Geometry tiers use identical attachment points and pick targets on both devices.
 const seg=(n,min=6)=>hi?n:Math.max(min,Math.round(.58*n))
function group(a,p=zero){
 const g=new T.Group();g.position.fromArray(p);a.add(g);return g
}
function mesh(a,G,m,p=zero){
 const g=new T.Mesh(G,m);g.position.fromArray(p);a.add(g);return g
}
function box(a,p,d,m,rot=null){
 const g=mesh(a,new T.BoxGeometry(...d),m,p)
 if(rot)g.rotation.set(...rot)
 return g
}
function cyl(a,p,r,h,m,axis='y',n=24,r2=r){
 const g=mesh(a,new T.CylinderGeometry(r,r2,h,n===6?n:seg(n)),m,p)
 if(axis!=='y')g.quaternion.setFromUnitVectors(Y,axes[axis]);return g
}
function tor(a,p,r,w,m,axis='z',n=28,c=5){
 const g=mesh(a,new T.TorusGeometry(r,w,seg(c,4),seg(n,8)),m,p)
 if(axis!=='z')g.quaternion.setFromUnitVectors(Z,axes[axis]);return g
}
function ball(a,p,r,m,n=12,t=8){
 return mesh(a,new T.SphereGeometry(r,seg(n),seg(t,4)),m,p)
}
function bar(a,p,q,r,m,n=12,r2=r){
 const axis=V(sub(q,p)),g=cyl(a,lerp(p,q,.5),r,axis.length(),m,'y',n,r2)
 g.quaternion.setFromUnitVectors(Y,axis.normalize());return g
}
function pipe(a,pts,r,m,steps=26,n=8){
 return mesh(a,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V)),seg(steps),r,seg(n,5)),m)
}
function shape(a,p,sh,h,m,bevel=0,curves=8,axis='z'){
 const geo=new T.ExtrudeGeometry(sh,{bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:hi?2:1,curveSegments:seg(curves,2),depth:h-2*bevel}).translate(0,0,-h*.5+bevel)
 const g=mesh(a,geo,m,p)
 if(axis!=='z')g.quaternion.setFromUnitVectors(Z,axes[axis]);return g
}
function profile(pts){return new T.Shape(pts.map(([u,v])=>new T.Vector2(u,v)))}
function drill(sh,x,y,r){const loop=new T.Path();loop.absarc(x,y,r,0,τ,true);sh.holes.push(loop)}
function arc(inner,outer,start=0,end=τ){
 const sh=new T.Shape()
 sh.absarc(0,0,outer,start,end,false)
 if(abs(end-start-τ)<.00001)drill(sh,0,0,inner)
 else{sh.absarc(0,0,inner,end,start,true);sh.closePath()}
 return sh
}
function ring(a,p,inner,outer,h,m,axis='z',n=15){
 return shape(a,p,arc(inner,outer),h,m,0,n,axis)
}
function plate(a,p,dx,dy,h,m,corner=.004,bevel=.001,axis='z'){
 const w=dx/2,b=dy/2,r=Math.min(w,b,corner),k=new T.Shape()
 k.moveTo(-w+r,-b);k.lineTo(w-r,-b);k.quadraticCurveTo(w,-b,w,-b+r)
 k.lineTo(w,b-r);k.quadraticCurveTo(w,b,w-r,b)
 k.lineTo(-w+r,b);k.quadraticCurveTo(-w,b,-w,b-r)
 k.lineTo(-w,-b+r);k.quadraticCurveTo(-w,-b,-w+r,-b)
 return shape(a,p,k,h,m,bevel,3,axis)
}
function nameplate(a,p,m,dir=.5*PI){
 // Light inlay on the outer face of the monobloc casting.
 const g=group(a,p);g.rotation.z=dir
 const letters=[
  [[0,0,0,8,8,8,8,4,0,4]],
  [[0,0,0,8,8,8,8,0,0,0]],
  [[0,0,0,8,8,8,8,4,0,4],[4,4,8,0]],
  [[0,0,8,0,8,4,0,4,0,8,8,8]],
  [[8,0,0,0,0,8,8,8]],
  [[0,0,0,8],[0,4,8,4],[8,0,8,8]],
  [[8,0,0,0,0,8,8,8],[0,4,7,4]]]
 letters.forEach((letter,j)=>letter.forEach(path=>{
  for(let k=2;k<path.length;k+=2){
   const ax=path[k-2],ay=path[k-1],dx=path[k]-ax,dy=path[k+1]-ay
   box(g,[.00116*((j-3)*11+ax+dx/2-4),.00104*(ay+dy/2-4),0],[.00116*hypot(dx,dy)+.001,.00153,.00033],m,[0,0,atan2(dy*.00104,dx*.00116)])
  }
 }))
}
// Batch repeated details while preserving the pickable parent and each moving pivot.
// Per-pivot draw batching keeps motion and selection intact. A tiny linear roughness /
 // metalness palette lets cast aluminium, plated bolts and rubber share one draw call.
 const palette=new Uint8Array(32*4),slots=new Map()
 const sheet=new T.DataTexture(palette,32,1,T.RGBAFormat)
 sheet.minFilter=sheet.magFilter=T.NearestFilter;sheet.needsUpdate=true
 const combined=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,metalness:1,roughness:1,metalnessMap:sheet,roughnessMap:sheet})
 function sample(m){
  if(!slots.has(m)){
   const i=slots.size
   palette.set([0,Math.round(255*m.roughness),Math.round(255*m.metalness),255],4*i)
   slots.set(m,(i+.5)/32)
  }
  return slots.get(m)
 }
 function compact(g){
  const b=[]
  for(const o of g.children){
   if(!o.isMesh){if(o.isGroup)compact(o);continue}
   b.push(o)
  }
  if(b.length<2)return
  const isRotor=b[0].material===plateau
  let v=0,n=0
  for(const o of b){const s=o.geometry;v+=s.attributes.position.count;n+=s.index?.count||s.attributes.position.count}
  const pos=new Float32Array(3*v),nor=new Float32Array(3*v),uv=new Float32Array(2*v),rgb=isRotor?null:new Uint8Array(3*v),idx=v>65535?new Uint32Array(n):new Uint16Array(n)
  let base=0,wi=0
  for(const o of b){
   o.updateMatrix()
   const s=o.geometry.applyMatrix4(o.matrix),nr=s.attributes.position.count
   pos.set(s.attributes.position.array,3*base);nor.set(s.attributes.normal.array,3*base)
   if(isRotor){
    for(let i=base;i<base+nr;i++){uv[i*2]=.5+pos[i*3]/.35;uv[i*2+1]=.5+pos[i*3+1]/.35}
   }else{
    const c=o.material.color,u=sample(o.material)
    for(let i=base;i<base+nr;i++){
     rgb[i*3]=Math.round(c.r*255);rgb[i*3+1]=Math.round(c.g*255);rgb[i*3+2]=Math.round(c.b*255)
     uv[i*2]=u;uv[i*2+1]=.5
    }
   }
   if(s.index){for(const k of s.index.array)idx[wi++]=k+base}
   else for(let k=0;k<nr;k++)idx[wi++]=base+k
   base+=nr;g.remove(o);s.dispose()
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(nor,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  if(rgb)geo.setAttribute('color',new T.BufferAttribute(rgb,3,true))
  geo.setIndex(new T.BufferAttribute(idx,1));mesh(g,geo,isRotor?plateau:combined)
 }
const source=Object.fromEntries(specs.split('\n').map(row=>{const[id,name,en,p,parent,what]=row.split('|');return[id,{name,en,p:+p,parent,what}]}))
 const mat=(color,metalness=.6,roughness=.34)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const alu=mat(0xb7bdc2,.65,.39),iron=mat(0x93989b,.65,.42),steel=mat(0x656e78,.64,.37),mach=mat(0xdfe6eb,.78,.22),dark=mat(0x343c45,.6,.36),black=mat(0x171e26,.32,.41)
 const rubber=mat(0x232529,.04,.65),blue=mat(0x1a4052,.49,.32),brass=mat(0xbb9668,.69,.38),red=mat(0xc91821,.34,.26),ruby=mat(0xa51218,.46,.33),white=mat(0xfafafa,.2,.28),yellow=mat(0xf1b43d,.32,.33)
 const friction=mat(0x494348,.32,.8),ceramic=mat(0xe5dcc3,.08,.49),plateau=mat(0xc5c8cd,.72,.33)
 // Machining rings and pad sweep on the rotor faces. Same radial mapping on each sector.
 const texN=hi?768:256,texels=new Uint8Array(texN*texN*4)
 for(let y=0;y<texN;y++)for(let x=0;x<texN;x++){
  const i=(y*texN+x)*4,r=hypot(x+.5-texN*.5,y+.5-texN*.5)*.35/texN
  const sweep=(r>.1105&&r<.1715)
  const grain=sin(r*3121)+.65*cos(r*5451)+.42*sin(r*629)+.55*cos(r*1671)
  const luminance=sweep?203+13*grain:140+7*grain
  texels[i]=texels[i+1]=texels[i+2]=luminance;texels[i+3]=255
 }
 plateau.map=plateau.roughnessMap=new T.DataTexture(texels,texN,texN,T.RGBAFormat)
 plateau.map.magFilter=T.LinearFilter;plateau.map.minFilter=T.LinearMipmapLinearFilter
 plateau.map.generateMipmaps=true;plateau.map.needsUpdate=true
 plateau.roughness=.39;plateau.color.setHex(0xd7dbdd)
 const roots=[],shells=new Set(['strut','caliper','abs','steerRack','master','epb','dustBoot','rackBoot','upright','bearing','splashGuard'])
 function put(id,p,d,place=''){
  const {name,en,p:page,parent,what}=source[id]
  const g=part(id,page<63?'chassis':'control',name,what,page,p,d,{en,place,shell:shells.has(id),...(parent?{parent}:{})})
  roots.push(g);return g
 }
 function bolt(a,p,r,axis='y',m=mach){
  cyl(a,p,.72*r,r*.88,m,axis,6)
  cyl(a,p,r,r*.26,steel,axis,14)
 }
 function link(a,p,q,w,depth=.021,bend=0,tone=alu){
  // Cast, waisted arm with lightening recess and raised edge.
  const D=V(sub(q,p)),L=D.length()
  const seat=group(a,p);seat.quaternion.setFromUnitVectors(Y,D.normalize())
  const path=(w1,h0,h1)=>profile([[-w1,h0],[-w1*.72+bend,L*.21],[-w1*.6+bend,L*.60],[-w1*.9,h1],[w1*.9,h1],[w1*.6+bend,L*.60],[w1*.72+bend,L*.21],[w1,h0]])
  shape(seat,zero,path(w,.011,L-.012),depth,tone,.002,3)
  for(const v of signs)shape(seat,[0,0,depth*.50*v],path(w*.56,.033,L-.034),.0012,iron,.0004,3)
  for(const y of [0,L]){
   ring(seat,[0,y,0],w*.68,w*1.02,depth*1.28,tone,'z',9)
   cyl(seat,[0,y,0],w*.67,depth*1.35,rubber,'z',18)
   cyl(seat,[0,y,0],w*.32,depth*1.41,mach,'z',16)
   for(const v of signs)bolt(seat,[0,y,v*depth*.745],w*.48,'z')
  }
 }
 function addWheel(F,s){
  const x=F?-1.225:1.225,H=F?.33975:.3582,Z0=F?.7945:.7785
  const P=[x,H,s*Z0],name=(s>0?'左':'右')+(F?'前':'后'),t=F?1:-1,et=F?.053:.067
  const center=F?-.009:-.008,thickness=F?.034:.028
  const tireAngle=k=>F?k.angle(s):0,lift=k=>k.lift(F,s)
  // Outboard values below are measured from wheel center, positive outwards on either side.
  const out=(r,u,v)=>[t*r,u,v*s]
  function W(id,d,rolling=false,place=''){
   const root=put(id,P,d,name+place)
   const carrier=group(root),spin=group(carrier)
   tick(k=>{
    root.position.y+=lift(k)
    carrier.rotation.y=tireAngle(k)
    if(rolling)spin.rotation.z=k.spin(F,s)
   })
   return spin
  }
  const bore=(R,r)=>{const a=arc(r,R)
   for(let i=0;i<5;i++){const f=i*τ/5;drill(a,.065*sin(f),.065*cos(f),.0079)}
   return a
  }
  // Bearing, upright and pressure transmitter. Front wheels are not driven.
  let a=W('hub',[-.05*t,-.012,.31*s],true)
  shape(a,[0,0,(et-.016)*s],bore(.081,.0321),.016,alu,0,16)
  ring(a,[0,0,(et-.001)*s],.023,.035,.026,mach)
  ring(a,[0,0,s*((et-.024-.069)/2)],.022,.032,et-.024+.069,steel)
  if(F)cyl(a,[0,0,(et+.009)*s],.023,.005,steel,'z',32)
  else{cyl(a,[0,0,(et+.002)*s],.022,.015,mach,'z',12);cyl(a,[0,0,(et+.009)*s],.014,.006,iron,'z',12)}
  a=W('bearing',[.041*t,-.054,.132*s])
  ring(a,[0,0,-.047*s],.047,.053,.052,iron)
  for(const y of [-.071,-.023])ring(a,[0,0,y*s],.032,.049,.003,steel)
  a=W('hubSeal',[.061*t,-.145,.172*s])
  for(const y of [-.075,-.019])ring(a,[0,0,y*s],.032,.051,.004,rubber)
  a=W('ballRow',[-.03*t,-.057,.227*s])
  for(const y of [-.058,-.036]){
   tor(a,[0,0,y*s],.0395,.0016,brass,'z',36)
   for(let k=0;k<15;k++)ball(a,[.0395*cos(k*τ/15),.0395*sin(k*τ/15),y*s],.0073,mach,8,5)
  }
  const aBalls=a;tick(k=>aBalls.rotation.z=.41*k.spin(F,s))
  a=W('encoder',[.114*t,-.176,.05*s],true)
  ring(a,[0,0,-.08*s],.028,.05,.005,black)
  for(let n=0;n<42;n++){
   const u=n*τ/42
   box(a,[.042*sin(u),.042*cos(u),-.0835*s],[.003,.011,.0021],n%2===0?steel:iron,[0,0,-u])
  }
  a=W('wheelSpeed',[.16*t,-.225,-.05*s])
  cyl(a,[0,.043,-.098*s],.0075,.024,black,'z',14)
  plate(a,[.012,.043,-.105*s],.042,.02,.011,rubber)
  bolt(a,[.023,.043,-.113*s],.007,'z')
  pipe(a,[[0,.043,-.107*s],[0,.069,-.116*s],[.03,.084,-.155*s],[.05,.093,-.191*s]],.003,rubber)
  a=W('tpms',[-.28*t,.245,1.13*s],true)
  const z=(F?.072:.097)*s,y=F?.268:.281
  plate(a,[0,y,z],.056,.021,.018,rubber,.006,.0014)
  box(a,[0,y+.011,z],[.038,.002,.014],steel)
  bar(a,[0,y,z],[0,F?.238:.25,(F?.104:.13)*s],.0038,mach)
  for(const j of signs)bolt(a,[.019*j,y+.011,z],.004)
  // Knuckle, steering arm, joint carriers and brake mounting ears.
  a=W('upright',[-.235*t,.091,.078*s])
  ring(a,[0,0,-.049*s],.053,.066,.055,alu,'z',26)
  for(let j of signs){
   const p=out(.049,j*.034,-.062),q=out(.119,j*.069,-.065)
   bar(a,p,q,.019,alu,12,.024);cyl(a,q,.02,.046,alu,'z',18);bolt(a,add(q,[0,0,-s*.024]),.011,'z')
  }
  const lower=[0,-.119,-.143*s],up=F?[.009,.093,-.184*s]:[.01,.116,-.159*s]
  for(const j of signs){
   bar(a,[.038*j,-.032,-s*.061],lower,.016,alu,10,.022)
   bar(a,[.042*j,.026,-.064*s],up,.018,alu,10,.022)
  }
  // Through-opening cast web between bearing boss and upper mount.
  const rib=profile([[-.047,.034],[-.031,.019],[.034,.021],[.051,.044],[.039,.094],[.017,.11],[-.01,.111],[-.022,.089]])
  drill(rib,.009,.064,.016)
  const fillet=shape(a,[0,-.003,-.109*s],rib,.035,alu,.002,hi?12:8)
  fillet.rotation.x=-s*.73
  for(const j of signs)bar(a,[.024*j,.028,-.073*s],[.011*j,.093,-.168*s],.0054,iron,9)
  if(!F){
   const web=profile([[-.031,-.11],[-.005,-.135],[.065,-.114],[.082,-.048],[.086,.048],[.055,.107],[-.026,.102],[-.03,.072],[.03,.03],[.035,-.038],[-.02,-.079]])
   drill(web,.03,-.095,.012)
   drill(web,.061,-.054,.012)
   drill(web,.06,.004,.014)
   drill(web,.048,.066,.013)
   shape(a,[0,0,-s*.141],web,.024,alu,.0017,hi?10:6)
  }
  ring(a,lower,.012,.023,.025,alu,'y',10)
  const trackEnd=[-.147,-.044,-.153*s]
  if(F){
   ring(a,up,.027,.035,.054,alu,'y')
   bar(a,[-.04,0,-.067*s],trackEnd,.018,alu,10,.022)
   ring(a,trackEnd,.011,.02,.025,alu,'y')
  }else{
   for(const v of [[-.056,.105,-.14*s],[.064,.097,-.141*s],[-.077,-.094,-.141*s],[.104,.004,-.14*s]]){
    bar(a,mul(v,.47),v,.021,alu,10,.019);cyl(a,v,.018,.031,alu,'x',12)
   }
  }

  // Perforated two-wall rotor. The through-holes and the internal passages are distinct.

  const local=(id,d,rolling=false,suffix='')=>{
   const g=W(id,d,rolling,suffix)
   g.position.z=s*center
   if(t<0&&!rolling)g.rotation.z=PI
   return g
  }
  const inner=.108,outer=.175,face=F?.009:.008
  const disc=local('rotor',[0,-.011,.608*s],true)
  const fan=τ/24

  const zone=arc(inner,outer,0,fan)
  for(let j=0;j<4;j++){
   const r=.118+j*.0158,u=fan*(.19+j*.192)
   drill(zone,r*cos(u),r*sin(u),.0027)
  }
  const blade=new T.ExtrudeGeometry(zone,{depth:face,bevelEnabled:false,curveSegments:hi?6:3})
  for(const v of signs)for(let i=0;i<24;i++){
   const f=mesh(disc,blade.clone(),plateau,[0,0,v<0?-thickness/2:thickness/2-face])
   f.rotation.z=i*fan
  }
  blade.dispose()
  const vanes=local('rotorVanes',[0,-.021,.529*s],true)
  for(let i=0;i<48;i++){
   const f=τ*i/48
   box(vanes,[.141*cos(f),.141*sin(f),0],[.062,.0042,thickness-2*face],iron,[0,0,f+.12*s])
  }
  const hat=local('hat',[-t*.034,.084,.41*s],true)
  const outerWall=F?.092:.100,dh=et-center
  const sh=bore(outerWall,.0356)
  const screwAt=[.048*cos(.314),.048*sin(.314)]
  drill(sh,...screwAt,.0036)
  const screw=local('rotorScrew',[.105*t,.207,.473*s],true)
  cyl(screw,[...screwAt,(dh-.008)*s],.003,.015,steel,'z',10)
  cyl(screw,[...screwAt,(dh-.0012)*s],.0067,.0025,mach,'z',18)
  cyl(screw,[...screwAt,(dh+.00015)*s],.0031,.0004,dark,'z',6)
  if(hi){
   tor(hat,[0,0,(dh-.0003)*s],outerWall-.002,.0006,mach,'z',64,4)
   for(let n=0;n<5;n++){
    const a=n*τ/5
    tor(hat,[.065*sin(a),.065*cos(a),(dh-.0002)*s],.0089,.0006,steel,'z',22,4)
   }
  }
  for(let i=0;i<5;i++){
   const f=(i+.5)*τ/5
   drill(sh,.065*sin(f),.065*cos(f),.011)
  }
  shape(hat,[0,0,(dh-.004)*s],sh,.008,alu,0,18)
  const st=F?.002:-.012
  ring(hat,[0,0,(st+dh-.008)*.5*s],outerWall-.005,outerWall,dh-.008-st,iron,'z',36)
  ring(hat,[0,0,(thickness*.5-face*.5)*s],outerWall-.004,.1082,face,steel,'z',34)
  for(let i=0;i<12;i++){
   const a=i*τ/12
   cyl(hat,[.103*cos(a),.103*sin(a),thickness*.5*s],.0038,.0038,iron,'z',10)
  }
  // Inside shielding, leaving the caliper aperture open.
  const guard=local('splashGuard',[-t*.189,.02,-.112*s])
  shape(guard,[0,0,-s*.036],arc(.09,.18,.79,τ-.79),.002,steel,0,36)
  for(const r of [.102,.163,.177])shape(guard,[0,0,-s*.039],arc(r-.002,r,.81,τ-.81),.005,steel,0,25)
  for(let j=0;j<=6;j++){
   const f=.98+j*.71
   bar(guard,[.091*cos(f),.091*sin(f),-.041*s],[.166*cos(f),.166*sin(f),-.041*s],.0032,steel,8)
  }
  const duct=W('airDuct',[-.2,-.314,-.146*s])
  shape(duct,[0,-.125,-.186*s],profile([[-.138,.018],[-.093,.035],[.039,.035],[.065,.008],[.052,-.024],[-.09,-.038]]),.008,black,.002)
  for(const j of signs)bar(duct,[-.125,j*.026-.125,-.188*s],[.047,j*.025-.125,-.185*s],.006,black)
  box(duct,[-.055,-.153,-.142*s],[.164,.006,.084],rubber,[.036,0,.08])
  // Opposed pistons push the pads from both sides. Clearance exaggerated to teach contact.
  const num=F?3:2,half=F?.091:.074
  const cal=local('caliper',[.375*t,.076,.794*s])
  const jaw=new T.Shape()
  jaw.moveTo(.119,-half*.66)
  jaw.lineTo(.116,.62*half)
  jaw.quadraticCurveTo(.117,.88*half,.133,half)
  jaw.lineTo(.159,half+.003)
  jaw.quadraticCurveTo(.186,.063,.19,.024)
  jaw.lineTo(.19,-.026)
  jaw.quadraticCurveTo(.183,-.068,.16,-half-.004)
  jaw.lineTo(.135,-half)
  jaw.quadraticCurveTo(.12,-half*.84,.119,-half*.66)
  const outerFace=thickness*.5+.051

  const padRadius=F?.628:.512
  for(const v of signs){
   const direction=v*s,sideName=v>0?'外侧':'内侧'
   const jawBase=thickness*.5+.0374
   shape(cal,[0,0,direction*jawBase],jaw,.0218,red,.003)
   const fwd=group(cal,[.15,0,direction*(outerFace-.004)])
   for(let k=0;k<num;k++){
    const a=(k-(num-1)/2)*.051
    cyl(fwd,[-.003,a,0],F?.024:.027,.007,red,'z',26)
   }
   for(const j of signs){
    const r=.121,h=half*.805
    cyl(cal,[r,h*j,direction*(jawBase+.002)],.014,.021,ruby,'z',20)
    bolt(cal,[r,h*j,direction*(jawBase+.015)],.0094,'z')
   }
   if(v>0){
    plate(cal,[.148,0,direction*(outerFace-.001)],.022,.112,.008,red,.007,.0018)
    nameplate(cal,[.148,0,direction*(outerFace+.0034)],white,direction*t>0?.5*PI:-.5*PI)
    if(direction<0)cal.children.at(-1).scale.y=-1
   }
   const padAngle=padRadius-.052
   const pad=local('pad',[.242*t,.111,.688*s+direction*.123],false,sideName)
   const back=local('padBack',[.266*t,-.099,.69*s+direction*.175],false,sideName)
   const stack=thickness/2
   shape(pad,[0,0,direction*(stack+.0058)],arc(.113,.171,-padAngle,padAngle),.0116,friction,.00037,18)
   for(const q of [-.25,0,.25])bar(pad,[.116*cos(q),.116*sin(q),direction*(stack-.0001)],[.17*cos(q),.17*sin(q),direction*(stack-.0001)],.0007,black,6)
   shape(back,[0,0,direction*(stack+.014)],arc(.11,.173,-padRadius,padRadius),.0048,steel,.0005,14)
   for(const j of signs)plate(back,[.153,.5*half*j,direction*(stack+.014)],.042,.018,.0045,iron)
   const startGap=.005
   const follow=(g,k)=>g.position.z=s*center+direction*startGap*(1-Math.max(0,Math.min(1,k.brake)))
   tick(k=>{follow(pad,k);follow(back,k)})
   follow(pad,{brake:0});follow(back,{brake:0})
   const boots=local('pistonBoot',[.262*t,.058,.638*s+direction*.208],false,sideName)
   for(let i=0;i<num;i++){
    const h=(i-(num-1)/2)*.049,r=F?.018+.001*i:.022
    const p=[.141-.007*abs(h)/.05,h,direction*(stack+.0254)]
    const suffix=sideName+'第'+(t>0?i+1:num-i)+'缸'
    const piston=local('pistonBrake',[.178*t,h*2.06-.046,.66*s+direction*.263],false,suffix)
    ring(piston,p,r-.003,r,.018,brass,'z',14)
    cyl(piston,add(p,[0,0,direction*.0078]),r-.002,.002,mach,'z',23)
    tor(piston,add(p,[0,0,-direction*.0067]),r-.0004,.00109,steel)
    const seal=local('pistonSeal',[.166*t,h*2+.028,.66*s+direction*.309],false,suffix)
    ring(seal,add(p,[0,0,direction*.0042]),r-.00005,r+.0028,.0045,rubber,'z',10)
    const lip=add(p,[0,0,direction*.0005])
    tor(boots,lip,r+.001,.0012,rubber,'z',hi?22:14,4)
    if(hi)tor(boots,add(lip,[0,0,-direction*.002]),r-.0007,.0011,black,'z',24,4)
    tick(k=>follow(piston,k));follow(piston,{brake:0})
   }
  }
  for(const j of signs){
   // The bridge spans OVER the circumference. Even the inside edge clears the disc.
   const gy=half*.77,rPin=sqrt(.187**2-gy**2),incline=atan2(gy,rPin)
   plate(cal,[rPin,j*gy,0],.02,.029,2*outerFace-.010,red,.005,.002).rotation.z=j*incline
   for(const v of signs)cyl(cal,[rPin,j*gy,v*(outerFace-.004)],.012,.012,red,'z',18)
   const pin=local('pinBrake',[.371*t,j*.134,.989*s],false,j*t>0?'上':'下')
   cyl(pin,[rPin,j*gy,0],.0051,2*(outerFace+.006),mach,'z',15)
   cyl(pin,[rPin,j*gy,s*(outerFace+.006)],.008,.0049,steel,'z',16)
   bolt(cal,[.185,j*.035,(outerFace-.015)*s],.0056,'z')
  }
  const clip=local('padClip',[.467*t,.065,.871*s])
  for(const j of signs)pipe(clip,[[.167,-half*.65,j*.023],[.18,-.033,j*.014],[.186,0,j*.017],[.18,.033,j*.014],[.167,half*.65,j*.023]],.0028,iron,20,6)
  box(clip,[.185,0,0],[.005,.023,.049],steel)
  const bleed=local('bleed',[.432*t,.234,.93*s])
  for(const j of signs){
   cyl(bleed,[.144,t*(half+.005),j*.054],.0075,.016,mach,'y',6)
   cyl(bleed,[.144,t*(half+.015),j*.054],.005,.013,black)
  }
  const cross=local('caliperLine',[.379*t,-.192,.94*s])
  const pipeH=half+.013
  pipe(cross,[[.137,-t*(half-.004),-.053],[.137,-t*pipeH,-.048],[.15,-t*pipeH,0],[.137,-t*pipeH,.048],[.137,-t*(half-.004),.053]],.0034,black)
  for(const j of signs){
   cyl(cross,[.137,-t*(half+.002),j*.053],.0065,.011,iron,'y',6)
   cyl(cross,[.137,-t*(half+.008),j*.053],.0048,.004,mach,'y',12)
  }
  const wear=local('padWear',[.229*t,.312,.947*s])
  pipe(wear,[[.172,.01*t,-.038*s],[.19,.018*t,-.049*s],[.2,.071*t,-.092*s],[.16,.092*t,-.123*s]],.0026,rubber)
  box(wear,[.172,.01*t,-.038*s],[.011,.013,.012],yellow)
  if(!F){
   // The parking shoes expand inside the rear disc bell.
   const park=local('epb',[-.071,-.334,.27*s])
   plate(park,[0,-.072,-.029*s],.063,.019,.039,alu)
   cyl(park,[.023,-.072,-.07*s],.016,.069,black,'z')
   for(let j=0;j<6;j++)tor(park,[.023,-.072,-(.049+.005*j)*s],.016,.0016,steel)
   const spreader=group(park,[0,-.074,.011*s])
   cyl(spreader,zero,.0072,.042,mach,'z',12)
   plate(spreader,[0,0,.007*s],.048,.014,.008,steel,.005,.001)
   tick(k=>spreader.rotation.z=.29*(k.park||0))
   for(const j of signs){
    const shoe=local('parkingShoe',[j*.148,-.228,.45*s],false,j>0?'后蹄':'前蹄')
    shoe.rotation.z=(j===1?0:PI)
    shape(shoe,[0,0,s*.0135],arc(.079,.087,-1.27,1.27),.004,brass,0,22)
    shape(shoe,[0,0,s*.0135],arc(.086,.091,-1.27,1.27),.028,steel,0,22)
    shape(shoe,[0,0,s*.0135],arc(.091,.093,-1.223,1.223),.027,friction,0,22)
    tick(k=>shoe.position.x=j*(k.park||0)*.002)
   }
   const reset=local('returnSpring',[.04,-.256,.332*s])
   tick(k=>reset.scale.x=1+(k.park||0)/18)
   for(const j of signs){
    const points=[]
    for(let k=0;k<=94;k++)points.push([-.036+k*.072/94,.075*j+.004*sin(k),.004*cos(k)+s*.013])
    pipe(reset,points,.00115,iron,88,5)
    bar(park,[-.025,.077*j,s*.014],[.025,.077*j,s*.014],.0051,mach)
   }
  }

  // Suspension hard points. The body end stays fixed while the other end follows the wheel carrier.
  const target=(v,k)=>{
   const f=k?tireAngle(k):0
   return [x+v[0]*cos(f)+v[2]*sin(f),H+v[1]+(k?lift(k):0),s*Z0-v[0]*sin(f)+v[2]*cos(f)]
  }
  const dynamic=(id,start,finish,d,label='',axis=Y)=>{
   const at=start(null),to=finish(null),L=V(sub(to,at)).length()
   const root=put(id,at,d,name+label),g=group(root),v=new T.Vector3()
   const move=k=>{
    const p=start(k),q=finish(k)
    g.position.fromArray(sub(p,at));v.fromArray(sub(q,p))
    const len=v.length();g.quaternion.setFromUnitVectors(axis,v.normalize())
    g.scale[axis===Y?'y':'z']=len/L
   }
   move(null);tick(move)
   return [g,L]
  }
  function arm(id,A,B,width,offset,curve=0,twist=0){
   const [g,L]=dynamic(id,()=>A,k=>target(B,k),offset)
   // The local arm spans positive Y. Rotate so the broad stamped face follows the axle.
   const cross=group(g);cross.rotation.y=twist
   link(cross,zero,[0,L,0],width,.026,curve)
   return [g,L]
  }
  const innerLow=[x+(F?.029:.004),H-.11,s*(F?.286:.276)]
  const [armPivot,armL]=arm('lowerArm',innerLow,lower,.036,[-.072*t,-.384,.228*s],F?.003:.032,1.53)
  const joint=W('ballJoint',[-.054*t,-.235,.132*s])
  ball(joint,lower,.019,mach)
  cyl(joint,add(lower,[0,.014,0]),.01,.043,steel)
  for(let i=0;i<3;i++)tor(joint,add(lower,[0,-.006+i*.007,0]),.018-i*.0019,.004,rubber,'y')
  const sleeve=put('bush',innerLow,[-.154*t,-.39,-.09*s],name)
  ring(sleeve,zero,.009,.028,.06,rubber,'x')
  ring(sleeve,zero,.028,.0305,.055,alu,'x')
  ring(sleeve,zero,.006,.009,.067,mach,'x')
  const ecc=put('camBolt',innerLow,[-.245*t,-.43,-.106*s],name)
  cyl(ecc,zero,.006,.096,mach,'x',14)
  for(const j of signs){
   cyl(ecc,[j*.039,.003,.004*s],.017,.004,brass,'x')
   cyl(ecc,[j*.045,0,0],.011,.008,steel,'x',6)
  }
  if(F){
   // The diagonal link ends on the lower arm, not on an imaginary front halfshaft.
   const [armGroup,L]=dynamic('tensionLink',()=>[x+.323,.226,.373*s],k=>lerp(innerLow,target(lower,k),.68),[.232,-.393,.202*s])
   link(armGroup,zero,[0,L,0],.028,.021,-.014)
   const grab=group(armPivot,[0,.68*armL,0])
   ring(grab,zero,.009,.025,.046,steel,'z')
   cyl(grab,zero,.009,.056,mach,'z',12)
  }else{
   arm('upperArm',[x+.157,.487,.382*s],[.064,.097,-.141*s],.023,[.27,.388,.228*s],-.003,1.2)
   arm('rearGuide',[x-.204,.463,.37*s],[-.056,.105,-.14*s],.022,[-.296,.293,.237*s],.009,-.7)
   arm('rearDiagonal',[x-.289,.231,.371*s],[-.077,-.094,-.141*s],.023,[-.351,-.32,.216*s],-.005,.42)
   arm('toeLink',[x+.212,.324,.331*s],[.104,.004,-.14*s],.021,[.394,-.237,.224*s],.01,-.66)
  }
  // The rear damper clevis rides on the lower link. Its stroke is shorter than wheel travel.
  const rearSeat=k=>add(lerp(innerLow,target(lower,k),.69),[.076,.014,-.002*s])
  const lowerEnd=F?k=>target(up,k):rearSeat
  const tower=[x,F?.749:.764,s*(F?.581:.59)],base=lowerEnd(null)
  if(!F){
   const pivot=put('damperEye',base,[.161,-.191,.166*s],name)
   const eye=group(pivot)
   ring(eye,zero,.019,.027,.046,alu,'x',15)
   ring(eye,zero,.009,.019,.05,rubber,'x',13)
   cyl(eye,zero,.0087,.092,mach,'x',14)
   for(const j of signs){
    const ear=[.032*j,-.003,0]
    ring(eye,ear,.009,.024,.009,iron,'x',11)
    bolt(eye,[.042*j,0,0],.014,'x')
    bar(eye,ear,[-.074,-.018-.002*j,.027*j],.013,alu,10,.021)
   }
   tick(k=>eye.position.fromArray(sub(rearSeat(k),base)))
  }
  const L0=V(sub(tower,base)).length()
  const leaves=[]
  const shaft=(id,d,mode='base',label='')=>{
   const root=put(id,base,d,name+label)
   const g=group(root),pivot=group(g)
   leaves.push({g,pivot,mode,id})
   return pivot
  }
  const strut=shaft('strut',[-.116*t,.221,.083*s])
  const start=F?-.023:.017,tubeLength=F?.167:.274,end=start+tubeLength
  ring(strut,[0,tubeLength*.5+start,0],.022,.026,tubeLength,F?iron:alu,'y',hi?24:16)
  cyl(strut,[0,start,0],.026,.012,iron)
  ring(strut,[0,end,0],.012,.026,.013,steel,'y')
  tor(strut,[0,end+.008,0],.017,.004,rubber,'y')
  ring(strut,[0,end-.021,0],.026,.0275,.009,brass,'y')
  tor(strut,[0,end-.034,0],.026,.002,iron,'y')
  if(hi)for(const n of [0,1,2,3])tor(strut,[0,end-.007-n*.002,0],.026,.00079,steel,'y',40)
  if(F)for(const i of signs)bolt(strut,[.027*i,.014,0],.009,'x')
  // A bump shortens the open spring and boot. The barrel and rod remain rigid bodies.
  const seat0=F?.091:.290,seat1=L0-.047
  const rod=shaft('damperRod',[-.235*t,.355,.135*s],'top')
  const drop=F?.211:.31
  cyl(rod,[0,L0-(drop-.014)*.5,0],.0105,drop+.014,mach,'y',32)
  cyl(rod,[0,L0+.014,0],.0072,.023,steel)
  bolt(rod,[0,L0+.026,0],.013)
  const damper=shaft('damper',[-.34*t,.223,.122*s],'top')
  const pistonHeight=L0-drop
  cyl(damper,[0,pistonHeight,0],.0216,.019,iron)
  for(const v of signs){
   tor(damper,[0,pistonHeight+.005*v,0],.0212,.001,rubber,'y')
   for(let i=0;i<3;i++)cyl(damper,[0,pistonHeight+v*(.0106+i*.0015),0],.019-.002*i,.001,i%2?mach:brass)
  }
  for(let i=0;i<8;i++){
   const th=i*τ/8
   cyl(damper,[.015*sin(th),pistonHeight+.014,.015*cos(th)],.0016,.0025,black,'y',9)
  }
  const coil=shaft('spring',[.033*t,.385,.293*s],'spring')
  const helix=[]
  for(let i=0;i<=161;i++){
   const t=i/161,u=t*τ*(F?4.45:4.15)
   const neck=(F?.052:.055)-.009*(Math.max(0,abs(t-.5)-.325)/.175)**2
   const h=.007+(seat1-seat0-.014)*(.66*t+.34*t*t*(3-2*t))
   helix.push([neck*cos(u),h,neck*sin(u)])
  }
  const turns=pipe(coil,helix,.0067,black,hi?172:160,hi?12:10)
  // Preserve the round wire diameter as the spring compresses. Only the pitch changes.
  const section=turns.geometry.parameters.radialSegments+1
  const wire=turns.geometry.attributes.position,wireY=new Float32Array(wire.count),wireDy=new Float32Array(wire.count)
  for(let k=0;k<wire.count;k+=section){
   let center=0
   for(let i=k;i<k+section-1;i++)center+=wire.getY(i)
   center/=section-1
   for(let i=k;i<k+section;i++){wireY[i]=wire.getY(i);wireDy[i]=wireY[i]-center}
  }
  let prevPitch=1
  function adjustPitch(scale){
   if(Math.abs(prevPitch-scale)<.00001)return
   const attr=coil.children[0].geometry.attributes.position
   const correction=1/scale-1
   for(let j=0;j<wireY.length;j++)attr.setY(j,wireY[j]+correction*wireDy[j])
   attr.needsUpdate=true;prevPitch=scale
  }
  for(let j=0;j<3;j++){
   const k=helix[79+j]
   bar(coil,k,helix[80+j],.00692,j===1?blue:yellow,12)
  }
  for(const v of signs){
   const y=v<0?seat0:seat1
   const deck=shaft('springSeat',[.122*t,v<0?.14:.554,.178*s],v<0?'base':'top',v<0?'下座':'上座')
   ring(deck,[0,y+v*.006,0],v<0?.025:.013,.065,.01,steel,'y',22)
   const liner=shaft('springRubber',[.172*t,v<0?.203:.481,.281*s],v<0?'base':'top',v<0?'下垫':'上垫')
   ring(liner,[0,y,0],.036,.061,.004,rubber,'y',24)
   tor(liner,[0,y-v*.001,0],.044,.003,rubber,'y',36)
   tor(deck,[0,y+v*.004,0],.063,.0037,black,'y',34)
  }
  const mount=shaft('topMount',[.076*t,.759,.077*s],'top')
  ring(mount,[0,L0-.025,0],.012,.045,.036,rubber,'y')
  // Raised circular top cap and protruding stud bolts.
  const flange=arc(.021,.071)
  for(let n=0;n<3;n++){
   const f=n*τ/3,a=.058*cos(f),b=-.058*sin(f)
   drill(flange,a,-b,.0055)
   cyl(mount,[a,L0+.011,b],.0051,.037,mach,'y',12)
   bolt(mount,[a,L0+.012,b],.010)
   if(hi)for(let j=0;j<4;j++)tor(mount,[a,L0+.021+j*.002,b],.0051,.0005,iron,'y',12,4)
  }
  shape(mount,[0,L0-.004,0],flange,.012,alu,.0012,hi?22:16,'y')
  ring(mount,[0,L0+.001,0],.009,.024,.014,steel,'y')
  tor(mount,[0,L0+.002,0],.042,.0029,mach,'y',40)
  const lead=put('damperLead',tower,[-.131*t,.827,.201*s],name)
  pipe(lead,[[0,.024,0],[-.005,.044,-.008*s],[-.018,.063,-.053*s],[-.02,.068,-.102*s]],.0028,black,17)
  cyl(lead,[-.02,.068,-.11*s],.006,.023,black,'z',14)
  cyl(lead,[-.02,.068,-.122*s],.0048,.004,yellow,'z',12)
  if(F){
    const cap=shaft('mountBearing',[.145,.688,.286*s],'top')
    ring(cap,[0,L0-.026,0],.044,.055,.012,dark,'y',25)
    for(const j of signs)ring(cap,[0,L0-.026+j*.0065,0],.038,.055,.0024,mach,'y',25)
    for(let m=0;m<18;m++){
     const a=m*τ/18
     ball(cap,[.043*cos(a),L0-.026,.043*sin(a)],.0043,mach,8,5)
    }
  }
  const stop=shaft('bumpStop',[.201*t,.49,.024*s],'top')
  const cushion=group(stop,[0,L0-.07,0])
  for(let i=0;i<4;i++)cyl(cushion,[0,-.007-.013*i,0],.019,.0135,ceramic,'y',20,.021)
  const boot=shaft('dustBoot',[-.075*t,.457,.023*s],'boot')
  const h0=end-.003,h1=seat1-.007
  ring(boot,[0,(h1-h0)/2,0],.0255,.027,h1-h0,rubber,'y')
  for(let i=0;i<11;i++)tor(boot,[0,(h1-h0)*(i+.5)/11,0],.0285,.0035,rubber,'y',18,5)
  // Internal pilot valve. Animation deliberately magnifies the small spool travel.
  const valve=shaft('pasmValve',[-.337*t,.133,.062*s],'top')
  const at=pistonHeight+.033
  ring(valve,[0,at,0],.0105,.016,.031,brass,'y',16)
  for(let i=0;i<3;i++)ring(valve,[0,at+.003+i*.004,0],.016,.018,.003,steel,'y')
  for(let i=0;i<8;i++){
   const u=i*τ/8
   bar(valve,[.015*cos(u),at-.007,.015*sin(u)],[.0165*cos(u),at-.007,.0165*sin(u)],.002,rubber,9)
  }
  const spool=group(valve,[0,at-.006,0])
  ring(spool,zero,.0165,.02,.008,blue,'y',16)
  tick(k=>spool.position.y=at-.007-.005*Math.min(1,Math.abs(lift(k))/.045))
  const q=new T.Quaternion(),vec=new T.Vector3()
  function updateStrut(k){
   const p=lowerEnd(k);vec.fromArray(sub(tower,p))
   const change=vec.length()-L0
   const pitch=1+change/(seat1-seat0)
   adjustPitch(pitch)
   cushion.scale.y=Math.max(.25,Math.min(1,(L0-.07+change-end-.006)/.053))
   q.setFromUnitVectors(Y,vec.normalize())
   for(const leaf of leaves){
    leaf.g.position.fromArray(sub(p,base));leaf.g.quaternion.copy(q)
    if(leaf.mode==='top')leaf.pivot.position.y=change
    if(leaf.id==='spring'||leaf.id==='strut'||leaf.id==='springSeat'||leaf.id==='springRubber')leaf.pivot.rotation.y=k?tireAngle(k):0
    if(leaf.mode==='spring'){leaf.pivot.position.y=seat0;leaf.pivot.scale.y=pitch}
    if(leaf.mode==='boot'){leaf.pivot.position.y=h0;leaf.pivot.scale.y=1+change/(h1-h0)}
   }
  }
  updateStrut(null);tick(updateStrut)
  // Lateral torsion bar and spherical links. One-sided jounce visibly twists the two arms.
  const foot=[x-.255*t,.224,.444*s],tip=[x-.086*t,.245,.537*s]
  const moveTip=k=>{
   const dy=k?lift(k):0
   const r=.169,h=.021+dy*.88
   return [foot[0]+t*sqrt(Math.max(.001,r*r+.021**2-h*h)),foot[1]+h,tip[2]]
  }
  const armEnd=F?[.008,.132,-.187*s]:[.012,.11,-.17*s]
  const [coupler,d]=dynamic('swayLink',moveTip,k=>target(armEnd,k),[-.238*t,-.116,.212*s])
  bar(coupler,zero,[0,d,0],.007,iron)
  for(const y of [0,d]){
   ball(coupler,[0,y,0],.015,black,12,7)
   cyl(coupler,[0,y,0],.007,.046,mach,'z',12)
   bolt(coupler,[0,y,.023*s],.011,'z')
  }
  const brace=put('swayBush',[foot[0],foot[1],s*.392],[-.391*t,-.196,.153*s],name)
  ring(brace,zero,.013,.025,.042,rubber)
  shape(brace,zero,arc(.0255,.029,0,PI),.029,alu,0,14)
  for(const v of signs){
   box(brace,[v*.034,.001,0],[.019,.007,.032],alu)
   bolt(brace,[v*.034,.006,0],.009)
  }
  const [linkB,lb]=dynamic('swayBar',()=>foot,moveTip,[-.281*t,-.197,0],'弯臂')
  pipe(linkB,[[0,0,0],[-t*.025,lb*.16,s*.026],[-t*.018,lb*.59,s*.017],[0,lb,0]],.013,black)
  // Brake pipe junction, fixed pipe and moving hose.
  const port=[x+.087*t,H+.122,.44*s],portEnd=out(.145,.058,center-.075)
  const [flex,flen]=dynamic('hose',()=>port,k=>target(portEnd,k),[.217*t,.166,.195*s])
  pipe(flex,[[0,0,0],[.021,flen*.11,-.017],[.065,flen*.45,-.055*s],[.03,flen*.87,-.033*s],[0,flen,0]],.005,rubber,24)
  for(const j of [0,flen]){cyl(flex,[0,j,0],.0086,.024,iron);bolt(flex,[0,j,0],.012)}
  const pipeline=put('brakeLine',zero,[.09*t,-.11,.39*s],name)
  const kk=(F?0:2)+(s>0?0:1)
  const portStart=[-1.044+.022*(kk-1.5),.548,.507]
  const feedPath=F?[[x+.12,.512,.492],[x+.09,.503,.35*s]]:[[-.841,.51,.498],[-.762,.273,.444*s],[-.442,.186,.307*s],[.135,.179,.295*s],[.66,.19,.305*s],[.855,.377,.44*s],[.902,.453,.405*s]]
  pipe(pipeline,[portStart,add(portStart,[0,.044,.015]),...feedPath,port],.0031,steel,F?22:52,7)
  cyl(pipeline,port,.008,.022,steel,'z',6)
  if(F){
   const wet=put('wetSensor',[x+.344,.51,s*.735],[.381,.39,.532*s],name)
   plate(wet,zero,.037,.03,.011,blue,.008,.0012,'x')
   box(wet,[.013,.005,0],[.021,.012,.028],ceramic)
   cyl(wet,[-.006,0,0],.009,.004,rubber,'x')
   pipe(wet,[[.021,.005,0],[.04,.021,-.033*s],[.051,.059,-.064*s]],.0031,black)
   const joint=W('tieJoint',[-.387,-.124,.167*s])
   ball(joint,trackEnd,.017,mach)
   cyl(joint,trackEnd,.007,.056,iron)
   bolt(joint,add(trackEnd,[0,.028,0]),.012)
   const connect=k=>[-1.372,.264,.377*s+travel(k)]
   const [rod,L]=dynamic('tieRod',connect,k=>target(trackEnd,k),[-.437,-.145,.087*s])
   cyl(rod,[0,L*.5,0],.009,L,mach,'y',16)
   cyl(rod,[0,L*.723,0],.014,L*.229,steel,'y',11)
   cyl(rod,[0,L*.59,0],.015,.017,brass,'y',6)
   for(let i=0;i<8;i++)tor(rod,[0,L*.55-i*.0026,0],.009,.0008,iron,'y',16,4)
   ball(rod,zero,.0154,steel)
   const [bell,h]=dynamic('rackBoot',()=>[-1.372,.264,.282*s],k=>lerp(connect(k),target(trackEnd,k),.129),[-.462,-.092,.19*s])
   ring(bell,[0,h/2,0],.012,.019,h,rubber,'y',12)
   for(let i=0;i<=11;i++)tor(bell,[0,h*(i+.5)/12,0],.023-i*.00065,.0044,rubber,'y',20,5)
  }
 }

 function travel(k){return .147*sin(k?.steer||0)}
 function frames(){
  for(const front of [true,false]){
   const f=front?-1:1,x=1.225*f,label=front?'前':'后'
   const beam=put(front?'frontFrame':'rearFrame',[x,0,0],[.276*f,-.58,0])

   for(const s of signs){
    const points=front?[[-.265,.223,.392],[-.208,.211,.366],[.03,.208,.259],[.218,.218,.319],[.35,.223,.392]]:[[-.31,.221,.372],[-.15,.233,.327],[0,.222,.255],[.148,.251,.336],[.252,.313,.372]]
    const pp=points.map(([u,y,z])=>[u,y,z*s])
    pipe(beam,pp,.035,alu,34,10)
    for(const j of signs)pipe(beam,pp.map(([u,y,z])=>[u,y+.027*j,z+.012*s]),.0095,iron,29,6)
    for(const i of [0,2,4]){
     const p=pp[i],out=[p[0],p[1]+.042,p[2]+.047*s]
     bar(beam,p,out,.024,alu,12)
     const mid=add(p,[0,.013,0])
     ring(beam,mid,.021,.035,.056,alu,'y',11)
     if(i!==2){
      const mount=put('frameMount',add([x,0,0],mid),[f*.33+(i===0?-.1:.1),-.735,s*.071],(s>0?'左':'右')+label+(i===0?'前支点':'后支点'))
      ring(mount,zero,.009,.021,.068,rubber,'y')
      cyl(mount,zero,.0086,.116,steel)
      for(const j of signs){cyl(mount,[0,.04*j,0],.026,.005,iron);bolt(mount,[0,.047*j,0],.018)}
     }
    }
    if(front){
     const P=[.029,.22975,.286*s]
     box(beam,[.028,.204,.282*s],[.113,.031,.081],alu)
     for(const j of signs){
      const u=add(P,[.037*j,0,0])
      ring(beam,u,.008,.025,.008,alu,'x')
     }
     for(const [i,contact] of [[0,[-.208,.263,.489*s]],[4,[.284,.263,.481*s]]]){
      bar(beam,pp[i],contact,.028,alu)
      plate(beam,contact,.094,.069,.014,alu,.014,.002,'y')
      for(const u of signs)bolt(beam,add(contact,[.028*u,-.012,0]),.012)
     }
     bar(beam,[-.145,.213,.278*s],[-.152,.257,.254*s],.024,alu)
     bolt(beam,[-.145,.246,.247*s],.015)
    }else{
     const upper=[[-.204,.463,.37*s],[-.023,.515,.357*s],[.157,.487,.382*s]]
     const panel=profile([[-.31,.221],[-.239,.455],[-.17,.489],[-.028,.532],[.164,.515],[.197,.464],[.25,.303],[.198,.262],[.155,.318],[.113,.429],[.03,.465],[-.114,.438],[-.19,.289],[-.263,.218]])
     drill(panel,-.216,.389,.031)
     drill(panel,-.165,.439,.014)
     drill(panel,.158,.434,.023)
     drill(panel,.088,.484,.017)
     shape(beam,[0,0,.368*s],panel,.041,alu,.004,hi?9:6)
     for(const n of [-1,1]){
      const v=[n<0?-.221:.155,n<0?.399:.437,s*.394]
      bar(beam,add(v,[-.05,-.042,0]),add(v,[.032,.048,0]),.005,iron,9)
      if(hi&&n===1)for(let i=-2;i<=2;i++)bar(beam,[-.084+.037*i,.479,s*.392],[-.079+.039*i,.507,s*.392],.004,alu,8)
     }
     for(let i=0;i<3;i++){
      const p=upper[i]
      bar(beam,pp[i*2],p,.03,alu,10,.034)
      bar(beam,p,pp[2],.017,iron)
      const contact=[p[0]-.01,.554,.525*s]
      bar(beam,p,contact,.027,alu,12,.032)
      plate(beam,contact,.087,.065,.014,alu,.016,.002,'y')
      for(const u of signs)bolt(beam,add(contact,[.026*u,-.012,0]),.012)
      cyl(beam,p,.037,.042,alu,'x',18)
      for(const j of signs)bolt(beam,add(p,[.025*j,0,0]),.014,'x')
     }
     pipe(beam,upper,.028,alu,19,12)
    }
   }
   if(front){
    for(const u of [-.211,.172]){
     const p=[u,.192,0];plate(beam,p,.076,.69,.043,iron,.024,.004,'y')
     for(const j of signs)box(beam,[u+.031*j,.197,0],[.013,.053,.618],alu)
     for(let k=-4;k<=4;k++)box(beam,[u,.216,.065*k],[.062,.01,.012],alu)
    }
    const sh=profile([[-.215,-.307],[-.196,-.346],[-.104,-.337],[.18,-.307],[.21,-.25],[.21,.25],[.18,.307],[-.104,.337],[-.196,.346],[-.215,.307]])
    for(const s of signs){
     const w=new T.Path();w.moveTo(-.138,s*.238);w.lineTo(.115,s*.215);w.lineTo(.004,s*.105);w.closePath();sh.holes.push(w)
    }
    drill(sh,.001,0,.046)
    shape(beam,[0,.163,0],sh,.011,alu,.002,10,'y')
    for(const s of signs)bar(beam,[-.187,.157,-.292*s],[.183,.157,.279*s],.009,iron)
   }else{
    for(const u of [-.244,.204]){
     const y=u<0?.197:.196
     pipe(beam,[[u,.235,-.354],[u,y,-.245],[u,y,.245],[u,.235,.354]],.025,alu)
     for(const s of signs)bolt(beam,[u,y-.022,.213*s],.013)
    }
   }
   const sway=put('swayBar',[x+f*.255,.224,0],[.281*f,-.197,0],label+'轴横杆')
   cyl(sway,zero,.013,.888,black,'z')
   for(const s of signs)tor(sway,[0,0,s*.348],.014,.0023,steel)
   if(front){
    const tower=put('towerBrace',[-1.225,.759,0],[-.218,.704,0])
    // The bridge clears the luggage liner and the 12 V battery.
    const arch=profile([[-.552,.013],[-.493,.048],[-.444,.059],[.444,.059],[.493,.048],[.552,.013],[.54,-.002],[.49,.026],[.443,.036],[-.443,.036],[-.49,.026],[-.54,-.002]])
    shape(tower,zero,arch,.039,black,.0025,4,'x')
    for(const s of signs){
     plate(tower,[0,.005,.543*s],.106,.066,.012,dark,.014,.002,'y')
     for(const u of signs)bolt(tower,[.037*u,.014,.539*s],.011)
    }
    for(let i=-3;i<=3;i++)bolt(tower,[0,.061,.127*i],.0065,'y',iron)
   }else{
    const rear=put('rearTowerBrace',[x,.766,0],[.297,.739,0])
    cyl(rear,zero,.014,.938,black,'z',18)
    for(const s of signs){
     bar(rear,[0,0,.468*s],[0,.009,.546*s],.006,black,16,.014)
     plate(rear,[0,.01,.547*s],.084,.058,.009,iron,.007,.001,'y')
     for(const j of signs)bolt(rear,[.031*j,.015,.546*s],.008)
    }
   }
  }
 }
 function steering(){
  const P=[-1.372,.264,0],shaft=[-.443,.814,.384],axis=[cos(.26),sin(.26),0]
  const rack=put('steerRack',P,[-.415,.061,0])
  ring(rack,zero,.017,.026,.572,alu)
  for(const j of signs){
   ring(rack,[0,0,.275*j],.018,.03,.025,steel)
   plate(rack,[0,-.027,.242*j],.065,.035,.055,alu)
   for(const n of signs)bolt(rack,[.028*n,-.028,.242*j],.012)
  }
  for(let i=-2;i<=2;i++)ring(rack,[0,0,.046*i],.019,.029,.008,iron)
  for(const s of signs){
   const collar=put('rackBushing',add(P,[0,0,s*.263]),[-.533,.053,.138*s],s>0?'左':'右')
   ring(collar,zero,.0109,.017,.036,brass)
   for(const j of signs)tor(collar,[0,0,j*.014],.0158,.0017,rubber)
  }
  const barRoot=put('rackBar',P,[-.56,-.04,0])
  const rail=group(barRoot)
  cyl(rail,zero,.0106,.754,mach,'z',18)
  for(let i=0;i<26;i++){
   const tooth=box(rail,[0,-.0115,.112+i*.0075],[.014,.005,.004],steel)
   tooth.rotation.y=.15
  }
  tick(k=>rail.position.z=travel(k))
  const motor=put('eps',[-1.368,.206,-.034],[-.395,-.18,-.089])
  cyl(motor,zero,.044,.208,alu,'z',30)
  cyl(motor,[0,0,.107],.042,.03,black,'z')
  for(const j of signs)tor(motor,[0,0,.092*j],.044,.003,steel)
  for(let i=0;i<11;i++){
   const f=τ*i/11
   box(motor,[.044*cos(f),.044*sin(f),0],[.004,.005,.171],iron,[0,0,f])
  }
  const module=put('epsControl',[-1.368,.206,-.034],[-.331,-.27,.112])
  plate(module,[.044,.013,.094],.041,.053,.079,black,.006,.002)
  for(const j of signs){
   const u=.044+.013*j
   box(module,[u,.013,.144],[.018,.033,.023],dark)
   for(const i of signs)cyl(module,[u,.013+i*.008,.153],.003,.011,brass,'z',10)
   pipe(module,[[u,.013,.153],[u+.012,.017,.181],[.081+.008*j,.051,.216],[.081+.008*j,.082,.252]],.0043,j===1?black:ruby,16)
  }
  ring(motor,[0,0,-.075],.0439,.047,.007,alu)
  ring(motor,[0,0,.07],.0439,.047,.007,alu)
  if(hi)for(const side of signs)for(let i=0;i<4;i++){
   const a=τ*i/4+.785
   bolt(motor,[.037*sin(a),.037*cos(a),.106*side],.0054,'z')
  }
  plate(motor,[0,.029,-.136],.108,.147,.028,steel,.035,.003)
  for(const j of signs)for(const v of signs)bolt(motor,[j*.034,.029+v*.044,-.151],.007,'z')
  const nose=add(P,[0,-.025,.211])
  const boss=[.031,-.025,.211]
  ring(rack,boss,.01,.027,.035,iron,'x')
  ring(rack,[.052,-.025,.211],.009,.023,.01,dark,'x')
  for(const j of signs)bar(rack,[0,0,.211+j*.044],[.034,-.018,.211+j*.019],.009,alu,9)
  const gear=put('pinion',nose,[-.498,.093,.154])
  const cog=group(gear)
  cyl(cog,zero,.009,.027,brass,'x',24)
  for(let i=0;i<11;i++){
   const f=τ*i/11
   box(cog,[0,.011*cos(f),.011*sin(f)],[.026,.005,.0038],brass,[f,0,0])
  }
  cyl(cog,[.026,0,0],.0058,.041,mach,'x')
  tick(k=>cog.rotation.x=k.hand||0)
  const column=put('steerShaft',shaft,[-.214,.2,.194])
  const row=group(column);row.rotation.z=.26
  const columnArm=group(row)
  cyl(columnArm,[-.176,0,0],.014,.262,mach,'x')
  cyl(columnArm,[-.173,0,0],.019,.119,iron,'x',24)
  for(let i=0;i<12;i++){
   const u=τ*i/12
   box(columnArm,[-.254,.014*cos(u),.014*sin(u)],[.055,.003,.002],steel,[u,0,0])
  }
  for(const j of signs)ring(row,[-.162+j*.059,0,0],.019,.034,.034,dark,'x')
  plate(row,[-.16,.032,0],.095,.132,.011,alu,.013,.001,'y')
  for(const s of signs)bolt(row,[-.16,.039,s*.051],.012)
  const sensor=put('steerSensor',add(shaft,mul(axis,-.094)),[-.327,.239,.329])
  const detection=group(sensor);detection.rotation.z=.26
  ring(detection,zero,.015,.034,.027,dark,'x')
  box(detection,[0,-.028,.019],[.028,.021,.04],black)
  for(let i=0;i<3;i++)box(detection,[-.009+.009*i,-.028,.043],[.004,.009,.013],brass)
  const clock=put('clockSpring',add(shaft,mul(axis,-.061)),[-.055,.28,.311])
  const disk=group(clock);disk.rotation.z=.26
  ring(disk,zero,.02,.047,.015,black,'x')
  const winder=group(disk)
  for(let i=0;i<4;i++)ring(winder,[.008,0,0],.021+i*.005,.023+i*.005,.002,brass,'x',22)
  box(winder,[.009,.021,.018],[.006,.011,.021],yellow)
  tick(k=>{winder.rotation.x=columnArm.rotation.x=k.hand||0})
  const a=add(shaft,mul(axis,-.303)),b=[-.906,.595,.433],c=[-1.11,.265,.445],d=[-1.335,.239,.211]
  const intermediate=put('shaftJoint',zero,[-.286,.102,.223])
  for(const [start,end] of [[a,b],[b,c],[c,d]]){
   const g=group(intermediate,start),v=V(sub(end,start)),L=v.length()
   g.quaternion.setFromUnitVectors(X,v.normalize())
   const tube=group(g)
   cyl(tube,[.5*L,0,0],.009,L-.016,mach,'x',18)
   cyl(tube,[.45*L,0,0],.012,L*.4,steel,'x',18)
   for(const n of [0,L]){
    const endSign=n>0?-1:1
    ball(tube,[n,0,0],.013,steel)
    cyl(tube,[n,0,0],.0065,.049,mach,'z',14)
    for(const j of signs)plate(tube,[n+endSign*.012,0,.016*j],.044,.021,.009,iron,.008,.0018)
   }
   tick(k=>tube.rotation.x=-(k.hand||0))
  }
 }
 function hydraulic(){
  const p=[-.817,.448,.371],master=[-.937,.448,.371]
  const booster=put('booster',p,[-.108,.276,.425])
  ring(booster,[-.018,0,0],.013,.083,.078,dark,'x',29)
  ring(booster,[.02,0,0],.014,.082,.009,alu,'x',26)
  for(let j=0;j<5;j++){
   const f=j*τ/5
   bolt(booster,[.026,.067*sin(f),.067*cos(f)],.009,'x')
  }
  cyl(booster,[-.027,-.045,.077],.033,.093,iron,'x',28)
  cyl(booster,[-.064,-.045,.077],.034,.016,rubber,'x')
  for(let i=0;i<4;i++)tor(booster,[.025+i*.005,0,0],.016,.0035,rubber,'x')
  const body=put('master',master,[-.32,.209,.455])
  ring(body,zero,.015,.022,.139,alu,'x')
  ring(body,[.066,0,0],.015,.038,.013,iron,'x')
  for(const j of signs){
   cyl(body,[.044*j,.022,0],.012,.027,dark)
   bolt(body,[.037*j,0,.024],.009,'z')
  }
  const core=put('masterRod',[-.773,.44,.37],[-.391,.115,.449])
  const push=group(core)
  bar(push,zero,[-.208,.008,.001],.007,mach)
  for(const i of [0,1]){
   const x=-.144-.052*i
   cyl(push,[x,.007,.001],.0148,.026,brass,'x')
   for(const j of signs)tor(push,[x+.009*j,.007,.001],.0145,.001,rubber,'x')
  }
  tick(k=>push.position.x=-.014*k.brake)
  const tank=put('brakeTank',add(master,[0,.059,0]),[-.298,.417,.456])
  plate(tank,zero,.126,.048,.068,ceramic,.012,.005)
  cyl(tank,[-.029,.026,0],.027,.014,black)
  cyl(tank,[-.029,.034,0],.015,.0026,yellow)
  for(let i=0;i<16;i++)box(tank,[-.029+.027*cos(i*τ/16),.026,.027*sin(i*τ/16)],[.003,.014,.003],rubber)
  for(const j of signs){
   const pipeGroup=put('brakeLine',master,[-.419,.147,j*.063+.434],j>0?'主缸第一路':'主缸第二路')
   const pts=[[.037*j,0,.023],[.033*j,.009,.067],[.011*j,.038,.083],[-.102+.011*j,.068,.081],[-.167,.071,.112+.01*j],[-.163,.042,.113+.01*j]]
   pipe(pipeGroup,pts,.0037,steel)
   for(const p of [pts[0],pts[5]])bolt(pipeGroup,p,.009,'z')
  }
  const node=[-1.044,.505,.507]
  const block=put('abs',node,[-.418,.367,.559])
  plate(block,zero,.113,.086,.054,alu,.011,.003)
  for(let j=0;j<4;j++){
   const u=(j-1.5)*.022
   cyl(block,[u,.043,0],.009,.007,steel,'y',6)
   cyl(block,[u,.048,0],.004,.004,black)
  }
  for(const j of signs){
   bolt(block,[.057*j,.021,.013],.009,'x')
   bolt(block,[.057*j,-.021,.013],.009,'x')
  }
  for(const side of signs){
   const inlet=side>0,role=inlet?'inletValve':'outletValve'
   const bank=put(role,node,[-.318,.371+side*.102,.678])
   const needle=group(bank)
   for(let j=0;j<4;j++){
    const u=(j-1.5)*.023,y=side*.016
    cyl(bank,[u,y,.032],.0098,.023,brass,'z',16)
    tor(bank,[u,y,.043],.009,.0017,rubber,'z',14)
    cyl(needle,[u,y,.046],.004,.018,mach,'z',14)
    cyl(needle,[u,y,.055],.0071,.004,dark,'z',14)
   }
   tick(k=>{
    const adjust=k.scene==='wet'&&k.brake>.13
    const pulse=adjust?(k.time*2.1)%1:0
    needle.position.z=(inlet?pulse>.29:pulse>.63)?.006:0
   })
  }
  const pump=put('absPump',node,[-.51,.335,.366])
  cyl(pump,[0,0,-.063],.036,.071,dark,'z',28)
  cyl(pump,[0,0,-.064],.0363,.048,iron,'z',25)
  tor(pump,[0,0,-.099],.023,.003,black)
  const rotor=group(pump,[0,0,-.099])
  for(let i=0;i<5;i++)box(rotor,[.016*cos(i*τ/5),.016*sin(i*τ/5),-.001],[.012,.005,.003],steel,[0,0,i*τ/5])
  tick(k=>{if(k.scene==='wet'&&k.brake>.13)rotor.rotation.z=k.time*4.73})
  const controller=put('psm',add(node,[0,0,.079]),[-.225,.391,.772])
  plate(controller,zero,.129,.091,.044,black,.005,.003)
  box(controller,[0,.046,0],[.095,.039,.046],steel)
  for(let j=-6;j<=6;j++)box(controller,[.0063*j,.068,0],[.002,.016,.024],rubber)
  for(let j=0;j<8;j++)box(controller,[-.036+.011*j,0,.023],[.005,.08,.009],dark)
  const movement=put('yawSensor',[.006,.348,.066],[.08,-.302,.527])
  plate(movement,zero,.071,.063,.021,steel,.006,.002,'y')
  plate(movement,[.009,.009,0],.045,.042,.015,rubber,.009,.003,'y')
  box(movement,[-.029,.009,0],[.027,.014,.031],ceramic)
  for(const j of signs)bolt(movement,[.025,.011,.025*j],.007)
  const pasm=put('pasm',[.863,.468,-.568],[.346,-.052,-.515])
  plate(pasm,zero,.149,.114,.034,dark,.007,.004)
  for(let k=0;k<12;k++)box(pasm,[-.064+.011*k,.006,.019],[.006,.082,.007],black)
  for(const n of signs)plate(pasm,[.032*n,.055,0],.054,.038,.032,black)
  const pressure=put('tyreReceiver',[.825,.55,.593],[.264,.073,.565])
  plate(pressure,zero,.079,.049,.022,black,.007,.001)
  for(const j of signs)bolt(pressure,[.03*j,0,.011],.0066,'z')
  box(pressure,[.008,.029,0],[.031,.021,.014],blue)
 }
 frames()
 for(const f of [true,false])for(const side of [1,-1])addWheel(f,side)
 steering();hydraulic()
 plateau.emissive.set(0xe95214)
 plateau.emissiveIntensity=0
 tick(k=>plateau.emissiveIntensity=(k.scene==='brake'||k.scene==='wet')?Math.min(1,k.heat||k.brake||0)*.46:0)
 for(const g of roots)compact(g)
}
