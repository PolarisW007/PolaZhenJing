export const systems={
 body:['车身结构','body','车身与承载结构','6–19','顺着门框找一圈。门槛、立柱和顶边梁围在一起，接住来自车轮和路面的力。','open','hood door floor frontRail spoiler'],
 engine:['发动机','engine','发动机本体','20–39','车尾两排气缸向左右伸展。看活塞如何推连杆，再看连杆怎样把曲轴转起来。','boxer','engine piston crank cam flywheel'],
 drive:['传动系统','gears','传动系统','40–52','动力从车尾向前进入 PDK，在后轴附近转向两侧，沿两根半轴送到后轮。','shift','pdk clutchOdd diff axle'],
 chassis:['悬架与车轮','suspension','悬架、车轮与轮胎','53–62','用前后轮做个比较。前轮用麦弗逊支柱定位，后轮有多根连杆一起约束运动。','bump','spring strut frontFrame lowerArm rearFrame'],
 control:['转向与制动','steering','转向、制动与车辆运动控制','63–74','一边看转向机怎么推前轮，一边看制动钳怎么夹住盘。轮速信号还会送到 ABS。','brake','caliper rotor steerRack abs master'],
 electric:['电气与控制','zap','电气电子系统','75–90','先从前舱里的 12 V 蓄电池出发。追到车尾的起动机，再找到接替供电的发电机。','start','battery dme starter alternator fuseBox'],
 aux:['发动机辅助与空调','fan','发动机辅助系统与座舱暖通','91–115','看清三种不同的流体。空气经过增压进入气缸，冷却液把热带去车头，制冷剂给车内降温。','heat','radiator turbo cat intercooler compressor'],
 cabin:['座舱体验','armchair','座舱与用车体验','116–123','从驾驶席辨认方向盘、五圆表和中控屏，再转到副驾看前后两排座位。','seat','steeringWheel dash seatBase pcm gasPedal']
}
export const scenes={}
function lesson(id,short,icon,title,page,view,focus,steps,q,a,right,why,src){
 scenes[id]={id,short,icon,title,page,view,focus:focus.split(' '),steps:steps.split('|').map(x=>x.split('~')),q,a:a.split('/'),right,why,src}
}
lesson('open','开舱','car-front','掀开前盖，发动机呢？',5,'front','hood frunk engine battery pdk','车头装行李~先看盾徽后面的盖板。盖板上扬后，下方是下沉的行李厢。|座舱在中段~前排之后还有两个小座位。门槛和立柱一起围住乘员。|发动机在后轴后面~切到透视，沿后轮向车尾找。发动机靠后，变速箱朝座舱延伸。','哪一处能找到六缸发动机？','前盖正下方/两个前座之间/后轴后方',2,'从侧面看后轮中心，发动机主体还要再靠后一段。这就是后置布局。',5)
lesson('start','启动','power','起动机只忙第一下吗？',124,'path','battery mainWire starter flywheel dme alternator crank','前舱送电~电池通过长电缆给起动机供电，控制单元也开始工作。|车尾点火~起动机带飞轮，曲轴跟着转。发动机控制单元根据位置和转速安排喷油点火。|发电机接力~燃烧持续推动活塞之后，起动机退出，发动机通过皮带带动发电机。','发动机转稳后，谁接手供电？','发电机/起动机/火花塞',0,'起动机把电变成转动，发电机把转动变回电。',77)
lesson('boxer','做功','engine','六个活塞怎样一起做功？',33,'boxer','piston rod crank pin intakeValve exhaustValve plug flywheel rings','进气~跟着橙色活塞。它向中间的曲轴退，气缸外端的空间变大，新鲜空气进入。|压缩~活塞向外侧缸盖靠近。进排气门关闭，混合气被压紧。|做功~临近压缩终点，火花塞点火。燃气膨胀把活塞推回中间，经连杆带动曲轴。|排气~排气门打开。活塞再向外走，把高温废气推出去，送往涡轮。','一个气缸完成四个冲程，曲轴转了几圈？','半圈/一圈/两圈',2,'一次往返对应一圈。进气、压缩完成一次往返，做功、排气再往返一次。',33)
lesson('boost','加速','gauge','踩油门后，谁把空气压进去？',99,'boost','turbo turbine impeller wastegate intercooler intake throttle manifold airFilter','废气推叶轮~沿排气歧管走到涡轮。燃烧后的废气仍有能量，可以推动叶轮高速旋转。|同轴压气~另一端的压气轮同时转起来，把新鲜空气压向进气管。两边的气体各走各的。|进气先降温~压缩会让气体升温。增压空气经过车尾的中冷器降温，再经节气门进入发动机。','涡轮和压气轮之间传递什么？','废气/转轴的扭矩/冷却液',1,'两只叶轮用轴连接，热废气和新鲜空气分开流动。',97)
lesson('shift','换挡','gears','下一挡怎么提前准备？',41,'shift','clutchOdd clutchEven inputOdd inputEven oddGears evenGears fork finalDrive diff axle','一挡传力~第一组离合器接合，奇数挡轴把动力传出去。另一条路径可以预选二挡。|两条路交接~观察颜色变化。一组离合器逐渐松开，另一组接手，缩短换挡时的动力中断。|二挡接力~偶数挡路径开始出力。动力继续经过终传和差速器，分到左右后轮。','预选二挡时，为什么车还在一挡？','二挡这一路离合器还没接手/因为后轮没有转/因为涡轮没启动',0,'齿轮准备好和离合器传递扭矩是两件事。',42)
lesson('bump','过坎','suspension','压过一道坎，谁让车不再晃？',61,'bump','spring damper damperRod strut lowerArm hub topMount bumpStop springSeat upright','车轮上跳~轮架向上，控制臂绕内侧支点转动。看弹簧的圈距缩短。|弹簧回弹~弹簧放出储存的能量，试图把车轮和车身推回原来的距离。|减振器收尾~活塞让油液流过阀口，消耗振动能量。车身不会一直上下弹。','哪个部件主要负责抑制反复弹跳？','弹簧/减振器/轮圈',1,'弹簧储能再放能，减振器用阻尼把一部分运动能量转化为热。',61)
lesson('steer','转向','steering','转弯时，哪只前轮转得更大？',64,'steer','steerRack rackBar steerShaft tieRod eps upright tire rim','方向盘带动转向柱~旋转先传到小齿轮。电动助力会根据需要帮助驾驶者转动。|齿条横向移动~小齿轮推动齿条，转向横拉杆一推一拉，让左右前轮一起偏转。|内轮角度更大~内侧车轮走的圆更小。用滑块向两边试试，比较左右前轮的角度。','左转时，哪只前轮通常偏转更多？','右前轮/两轮相同/左前轮',2,'左前轮在弯道内侧，它需要绕更小的圆行驶。',67)
lesson('brake','急刹','disc-3','红色卡钳跟着车轮转吗？',70,'brake','rotor hat rotorVanes caliper pistonBrake pad padBack pinBrake hub','先看旋转~制动盘和轮毂一起转，红色固定式卡钳留在轮架上。注意盘上的孔。|两侧夹紧~液压推动两边的活塞，摩擦片靠近制动盘。模型放大了片盘间隙。|动能变热~摩擦力让车轮减速，制动盘吸收热量。通风道会帮助热量散出去。','减速时，谁直接摩擦制动盘？','轮胎/摩擦片/制动液',1,'活塞推摩擦片，摩擦片再与盘接触。红色钳体提供支撑。',67)
lesson('wet','湿地','cloud-rain','911 怎么听见路面积水？',73,'wet','wetSensor wheelSpeed abs psm rotor','水花撞上轮罩~前轮甩起水花，轮罩内的声学传感器采集声音。它和轮速传感器是两种不同的东西。|仪表给出提示~系统识别明显湿路后会提示驾驶者。驾驶者可以结合路况选择 Wet 模式。|制动时看轮速~轮速信号帮助 ABS 识别抱死趋势。需要时，液压单元会对相应车轮调节压力。','Wet 湿路识别首先听什么？','水花打在轮罩上的声音/发动机转速/刹车盘的声音',0,'轮罩声学探头听水声，轮速传感器看转速，两者各有分工。',73)
lesson('heat','散热','thermometer','发动机在后，为什么车头有风扇？',109,'path','radiator supply returnPipe fan waterPump tankCool thermostat engine','后部吸热~发动机水套中的冷却液带走热，水泵推动它循环。暖机时，部分液体先在小回路里流动。|沿底盘向前~温度升高后，节温机构逐渐放开散热支路。看暖色流线从车尾通向车头。|车头放热~空气穿过散热片带走热量。温度降低的液体再沿蓝色回路返回车尾。','后部中冷器主要给谁降温？','制动液/发动机冷却液/增压空气',2,'前部散热器冷却发动机冷却液，后部中冷器冷却增压进气。',110)
lesson('ac','空调','snowflake','打开空调，车厢里的热去了哪？',114,'path','compressor acLines condenser expansion evap blower duct heater','车内吸热~鼓风机让空气经过蒸发器。制冷剂在里面吸收热量，出风变凉，部分水汽也会凝结。|压缩再散热~制冷剂回到车尾的压缩机，随后流向车头冷凝器，把热量排给室外空气。|降压再循环~液态制冷剂经过膨胀阀节流降压，再次进入蒸发器吸热。','乘员舱的空气在哪里变凉？','蒸发器/冷凝器/排气管',0,'蒸发器吸走车内空气的热，冷凝器在车外放热。',114)
lesson('exhaust','排气','wind','三元催化器什么时候开始工作？',102,'exhaust','manifold turbine downpipe cat honeycomb muffler linkPipe tailpipe','冷起动就有气流~排气刚从气缸出来就经过歧管、涡轮和后处理装置。此时催化材料还冷。|温度升高~蜂窝载体保持不动。它提供很大的接触面积，温度合适时表面反应更有效。|净化与降噪~催化反应减少一氧化碳、未燃烃和氮氧化物。下游的消声器则用腔室削弱声音。','催化器里的蜂窝为什么看起来没动？','它只在停车时动/主要发生的是表面化学反应/它靠旋转发电',1,'气体流过大量细孔，在合适的温度和空燃比下发生催化反应。颜色仅示意升温。',104)
lesson('aero','尾翼','waves','尾部那块面板为什么会升起来？',19,'rear','spoiler spoilerArm deck','收起~观察后窗下方，扰流板收起时与车身轮廓贴合。|展开~执行机构把板面向后上方推出，气流离开车尾的位置和方向改变。|留意尾部气流~车尾升力随气流变化，稳定性和空气阻力需要权衡。演示只表示趋势。','后扰流板展开主要改变什么？','车轮直径/变速箱齿比/车尾气流',2,'扰流板调整车尾的压力分布，改变气动力。',19)
lesson('lights','车灯','lightbulb','尾灯和刹车灯有什么区别？',87,'rear','tailBar stopLight stopCenter lampLens frontSignal','示宽~车尾灯带亮起，让后方看到车尾的位置和轮廓。|制动~踩下刹车，更强的红光和高位制动灯发出减速信号。|转向~松开踏板，左侧转向灯周期性闪烁。转到车头还可以看到前灯。','踩刹车时，后车主要看哪个信号？','倒车灯/制动灯/前照灯',1,'尾灯勾勒车尾，制动灯通过更明显的亮度变化传达减速。',87)
lesson('seat','座舱','armchair','坐进驾驶席，先看哪里？',118,'seat','steeringWheel cluster pcm seatBase rearCushion','看正前方~五圆表中央是实体指针转速表，两边由数字屏构成。转速和车速代表不同的事。|看右手边~10.9 英寸 PCM 屏用于导航、媒体和车辆设置。屏幕下方保留一排实体操控件。|看身后~前排后面还有两个较小的座位。切到侧面，打开车门，看清 2+2 座舱布局。','五圆表最中间显示什么？','发动机转速/剩余油量/车厢气温',0,'发动机转速表在正中间，数字屏在两侧。',117)
export const byPage=p=>p<16?'open':p<20?'aero':p<40?'boxer':p<53?'shift':p<63?'bump':p<66?'steer':p<72?'brake':p<75?'wet':p<85?'start':p<88?'lights':p<91?'open':p<96?'start':p<102?'boost':p<106?'exhaust':p<113?'heat':p<116?'ac':'seat'
export const views={front:'前侧',side:'正侧',rear:'车尾',top:'俯视',under:'底盘',seat:'驾驶席'}
