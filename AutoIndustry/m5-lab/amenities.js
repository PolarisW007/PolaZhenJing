import * as T from 'three'
import {pi,tau,define,sideName,wheelName,gears} from './mechanics.js'

define('cabin','seat','seatBase',`
seatHeater|前排座椅加热垫|Seat heating mat|电阻元件嵌在座垫表层下面，通电后产生热量。温度传感器参与调节。
seatControl|座椅调节开关|Seat adjustment switches|位于前排座椅外侧，驾驶者按座垫或靠背形状的按键改变位置。
bolster|靠背侧翼|Backrest side bolster|靠背两侧凸起的支承在转弯时承托身体侧面，有助于保持稳定的驾驶姿态。|seatBack
buckle|安全带锁扣|Seat belt buckle|锁舌插入锁扣固定，开关把使用状态传给乘员保护系统。|belt
retractor|安全带卷收器|Belt retractor|带芯在弹簧作用下收卷多余织带，车辆急减速或织带被快速拉出时可锁止。|belt
isoFix|后排儿童座椅固定点|ISOFIX anchorage|后排两侧座位在坐垫和靠背交界处有成对的刚性连接点。|rearSeat
doorArmrest|车门扶手|Door armrest|包覆软质材料的扶手支承乘员手臂，升降开关靠近驾驶者的指尖。|doorCard
pocket|门板储物格|Door storage compartment|利用车门内饰下部的空间存放物品，外侧留出玻璃下降和升降器运动空间。|doorCard
consoleCup|中央杯架|Centre cup holder|前排中控通道上布置两个杯位，侧壁限制杯子随车辆加减速滑动。|centreConsole
parkSwitch|电子驻车开关|Parking brake switch|发出驻车请求，后轮执行机构负责建立驻车夹紧力。|centreConsole|brake
logicKey|Drivelogic 换挡程序键|Drivelogic switch|位于电子选挡杆上，用来选择不同的换挡响应。它不改变八个挡位的机械传动比。|shifter|shift
tach|转速表|Tachometer|根据发动机转速显示曲轴每分钟转数。变速箱换挡时，车速可以连续上升而发动机转速短时下降。|cluster|shift
speedDial|车速表|Speedometer|显示车辆行驶速度，单位为 km/h。试车时可与下方速度数字对照。|cluster
tachNeedle|转速指示|Tachometer pointer|演示以车速、轮胎半径、挡位速比和主减速比估算发动机转速。静止时保持怠速示意。|tach|shift
speedNeedle|车速指示|Speed pointer|试车时随车辆速度变化，显示的是行驶速度。|speedDial
`)
define('body','open','door',`
doorLatch|门锁锁体|Door latch|位于车门的自由端，关门时扣住车身锁扣。内外拉手驱动释放机构。
windowMotor|升窗电机|Window motor|带动升降器卷线轮，改变车窗玻璃高度。|regulator
glassSeal|车窗水切条|Window belt seal|位于车门腰线处。玻璃上下移动时，柔性唇边帮助刮去水滴并限制灰尘进入。
fuelFlap|加油口盖|Fuel filler flap|右后翼子板一侧的外盖遮住加注口，燃油经加油管流到后排下方的油箱。|quarter|start
fuelCap|油箱旋盖|Fuel filler cap|密封加注管入口，减少燃油蒸气外逸并隔绝外来杂质。|fuelFlap|start
bonnetLock|机盖锁扣|Bonnet latch|机盖关闭时由前端锁止机构固定，解锁后才可绕后缘抬起。|hood
wiper|前风挡雨刮|Windscreen wiper|刮片绕风挡下缘的支点扫过玻璃，将水推开。两支刮臂覆盖驾驶者前方的主要视野。|windscreen|wet
wiperMotor|雨刮电机与连杆|Wiper motor and linkage|电机和连杆机构把连续转动转换成两个雨刮支点的往复摆动。|wiper|wet
screenWash|风挡洗涤液壶|Washer reservoir|储存喷洗风挡所需的洗涤液。它与发动机冷却液、制动液的储液罐相互独立。|wiper|wet
`)
define('electric','lights','lightLens',`
dayLight|前灯日行灯导光件|Daytime running light guide|每侧前大灯中有多段导光件，形成成对的发光轮廓，帮助其他道路使用者识别车辆。
ledDriver|LED 驱动单元|LED driver|调节半导体光源所需的电流，为对应的照明功能提供稳定输出。
headlampSink|前灯散热器|Headlamp heat sink|铝制翅片增大与周围空气的接触面积，把 LED 器件的热量导走。|ledDriver
`)
// Two digital faces in the instrument binnacle. The dial geometry uses metre-scale faces.
function dial(a,tach){
 const {node:N,mesh,tick,B,C}=a
 const pos=[-.515,.917,tach?.326:.466],scale=tach?8:320
 const g=N(tach?'tach':'speedDial',tach?'仪表右侧':'仪表左侧',pos,{interior:true})
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512
 const ctx=canvas.getContext('2d')
 ctx.translate(256,256);ctx.beginPath();ctx.arc(0,0,254,0,tau);ctx.fillStyle='#08121c';ctx.fill()
 ctx.lineCap='round'
 const count=8
 function draw(t){return (130+280*t)*pi/180}
 for(let i=0;i<=count*5;i++){
  const b=draw(i/count/5),cos=Math.cos(b),sin=Math.sin(b),r=i%5===0?190:211
  ctx.beginPath();ctx.moveTo(228*cos,228*sin);ctx.lineTo(r*cos,r*sin)
  ctx.strokeStyle=tach&&i>=34?'#f34352':'#e6f2ff';ctx.lineWidth=i%5===0?7:3;ctx.stroke()
  if(i%5===0){
   ctx.font=tach?'600 42px Arial':'600 34px Arial'
   ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle='#f2f7ff';ctx.fillText(String(i*scale/40),152*cos,152*sin)
  }
 }
 ctx.fillStyle='#b7cce6';ctx.font='500 30px Arial';ctx.fillText(tach?'×1000':'km/h',0,102)
 const tx=new T.CanvasTexture(canvas);tx.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshBasicMaterial({map:tx,transparent:true,side:T.DoubleSide,toneMapped:false,alphaTest:.04})
 const disk=mesh(g,new T.CircleGeometry(.057,48),[0,0,0],mat)
 disk.rotation.y=pi/2
 const pointer=N(tach?'tachNeedle':'speedNeedle',tach?'转速表中心':'车速表中心',pos,{interior:true})
 const red=new T.MeshBasicMaterial({color:0xff332b,toneMapped:false})
 B(pointer,[.002,0,-.022],[.0018,.0016,.053],red)
 C(pointer,[.004,0,0],.006,.007,'steel')
 tick(s=>{
  const rpm=s.inDrive?Math.max(790,s.speed/3.6/.3553*60/tau*3.15*gears[s.gear]):s.scene==='shift'?3000:s.running?810:0
  const v=tach?rpm/1000:s.speed
  pointer.rotation.x=-draw(Math.min(1,v/scale))
 })
}
export function amenities(a){
 const {node:N,tick,B,C,L,R,ring,G,weld,colors,hose}=a,p0=[0,0,0]
 dial(a,true);dial(a,false)
 for(const d of [-1,1]){
  const tag=sideName(d),z=d*.415
  const side={side:d}
  const heat=N('seatHeater',tag+'前座垫下',[.037,.474,z],side)
  B(heat,p0,[.351,.011,.321],'foam',.004)
  for(let i=0;i<9;i++)L(heat,[-.13,.009,-.127+i*.032],[.136,.009,-.127+i*.032],.003,'copper')
  weld(heat)
  const adj=N('seatControl',tag+'前座椅外侧',[.184,.416,d*.661],side)
  B(adj,p0,[.147,.066,.022],'grey',.005)
  for(let i=0;i<3;i++)B(adj,[-.052+.044*i,0,.016*d],[.037,.019,.027],'alloy',.006).rotation.z=i===2?1.3:0
  for(let t of [-1,1]){
   const g=N('bolster',tag+'前座椅'+(t*d>0?'外侧':'内侧'),[.266,.78,z+t*.197],side)
   B(g,p0,[.127,.354,.082],'tan',.035).rotation.z=-.264
   const fix=N('isoFix',tag+'后座'+(t*d>0?'外侧':'内侧'),[1.048,.509,z+t*.14],side)
   hose(fix,[[0,0,-.022],[-.029,0,-.022],[-.029,0,.022],[0,0,.022]],.004,'steel')
  }
  for(const f of [true,false]){
   const loc=wheelName(f,d)
   const lock=N('buckle',loc+'座位',[f?.208:1.083,.53,d*.185],{front:f,side:d})
   B(lock,p0,[.052,.083,.042],'black',.008)
   B(lock,[0,.043,0],[.029,.012,.034],'red',.002)
   C(N('retractor',loc+'安全带',[f?.389:1.238,.486,.719*d],{side:d,front:f}),p0,.053,.077,'dark','z')
   const pivot=[f?-.768:.365,.74,d*(f?.872:.881)]
   const movable=(id,x,y,h)=>{
    const g=N(id,loc+'门',pivot,{side:d,front:f,motion:'door',doorInside:true})
    const child=G(g,[x,y-.74,h*d])
    tick(s=>g.rotation.y=-d*(f?s.door:s.rearDoor)*(f?1.1:1.036))
    return child
   }
   const latch=movable('doorLatch',f?1.073:.817,.744,-.016)
   B(latch,p0,[.051,.11,.048],'iron',.008);C(latch,[.021,0,0],.019,.061,'steel','z')
   C(movable('windowMotor',.45,.596,-.044),p0,.038,.103,'cast','x')
   const seal=movable('glassSeal',f?.662:.421,.959,-.094)
   B(seal,p0,[f?.726:.62,.014,.021],'rubber')
   const pocket=movable('pocket',.479,.497,-.102)
   B(pocket,p0,[f?.528:.413,.112,.071],'dark',.02)
   B(pocket,[0,.044,0],[f?.476:.368,.033,.058],'black',.012)
   B(movable('doorArmrest',.58,.719,-.125),p0,[.413,.057,.078],'tan',.018)
  }
  ring(N('consoleCup',tag+'杯位',[-.278,.608,.062*d]),p0,.043,.036,.076,'plastic','y')
  const latch=N('bonnetLock',tag+'机盖前端',[-2.044,.712,.345*d],{side:d,underHood:true})
  B(latch,p0,[.077,.033,.079],'dark',.007);R(latch,[0,.023,0],.021,.005,'steel')
  const o=N('wiper',tag+'雨刮臂',[-.83,.97,d*.395],{side:d})
  const end=[.066,.043,-.302]
  L(o,p0,end,.009,'dark')
  L(o,[.083,.049,-.572],[.044,.039,-.054],.009,'black')
  if(d===1){
   const motor=N('wiperMotor','风挡下方 · 两臂共用',[-.856,.893,.231])
   C(motor,p0,.042,.091,'dark','y')
   for(const sign of [-1,1])L(motor,p0,[.022,.018,.393*sign-.231],.009,'steel')
  }
  const driver=N('ledDriver',tag+'前大灯背面',[-2.078,.638,d*.548],side)
  B(driver,p0,[.061,.087,.121],'dark',.009)
  const fin=N('headlampSink',tag+'前灯背面',[-2.036,.633,d*.548],side)
  for(let i=0;i<11;i++)B(fin,[0,0,.01*(i-5)],[.029,.077,.006],'alloy')
  weld(fin)
  const light=N('dayLight',tag+'前大灯',[-2.196,.65,d*.573],{side:d,exposed:true})
  const mat=colors.em.clone()
  for(let i of [0,1]){
   const arc=G(light,[i*.071,-i*.004,i*d*.135])
   arc.rotation.y=d*.45
   hose(arc,[[0,.008,-.047],[0,-.026,-.031],[0,-.037,.023],[0,-.019,.047],[0,.009,.051]],.004,mat)
  }
  a.bulbs.push({id:'dayLight',mat,side:d})
 }
 const center=N('buckle','后排中央',[1.073,.532,-.155])
 B(center,p0,[.047,.067,.036],'dark',.004);B(center,[0,.035,0],[.03,.008,.032],'red')
 const ps=N('parkSwitch','选挡杆后方',[-.078,.656,.019])
 B(ps,p0,[.037,.014,.039],'black',.005);R(ps,[0,.008,0],.012,.002,'steel','y')
 const logic=N('logicKey','选挡杆顶部',[-.167,.745,.017])
 B(logic,p0,[.033,.012,.024],'grey',.003)
 for(let j=-1;j<=1;j++)B(logic,[0,.007,j*.006],[.019,.003,.002],'alloy')
 const flap=N('fuelFlap','右后翼子板',[1.716,.922,-.871],{side:-1})
 B(flap,p0,[.153,.13,.011],a.paints[0],.005)
 C(N('fuelCap','右后加油口',[1.717,.919,-.844],{side:-1}),p0,.042,.031,'plastic','z')
 B(N('screenWash','前轮罩内侧',[-1.821,.443,-.711]),p0,[.138,.25,.089],'foam',.022)
}
