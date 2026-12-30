"""Automotive reader catalogue. One model entry supplies both the portal and its topic."""
from dataclasses import dataclass


@dataclass(frozen=True)
class System:
    key: str
    file: str
    name: tuple
    brief: tuple
    principle: tuple
    path: tuple


SYSTEMS = (
    System('body', 'body', ('车身与承载结构', 'Body structure'),
        ('车身怎样支撑一辆车？', 'What carries the loads?'),
        ('车轮受到的力通过悬架传到车身。承载式车身用纵梁、横梁和门槛梁连接前后部，立柱和车顶边梁围出乘员舱。碰撞时，前后结构可以有序变形，乘员舱则尽量保留生存空间。',
         'Suspension mounts feed wheel loads into the body. Rails, crossmembers and sills join the ends of a unibody. Pillars and roof rails surround the cabin. Crumple zones deform to absorb energy while the passenger cell preserves space.'),
        ('悬架安装点 → 纵梁和横梁 → 乘员舱骨架', 'Suspension mounts → rails and crossmembers → cabin structure')),
    System('engine', 'engine', ('发动机本体', 'Engine internals'),
        ('活塞怎样转动曲轴？', 'How do pistons turn the crankshaft?'),
        ('汽油机进气后，活塞压缩气缸里的混合气。火花塞点火，燃烧产生的压力推动活塞。连杆推着偏离主轴线的曲柄销，让曲轴持续转动。四冲程发动机每完成一次进气、压缩、做功、排气，曲轴转两圈。',
         'A petrol engine draws in air, compresses the charge and ignites it with a spark. Gas pressure moves the piston. The rod acts on an offset crankpin to turn the shaft. Intake, compression, power and exhaust take two crank revolutions.'),
        ('燃烧压力 → 活塞 → 连杆 → 曲轴', 'Cylinder pressure → piston → rod → crankshaft')),
    System('drive', 'transmission', ('传动系统', 'Drivetrain'),
        ('低挡为什么更容易起步？', 'Why start in a low gear?'),
        ('低挡的传动比大，输入轴转很多圈，输出轴才转一圈。忽略损失，转速按比例下降，扭矩按比例增加。差速器让弯道外侧车轮比内侧转得快，半轴把扭矩送到车轮。',
         'A low gear trades output speed for more torque. Ignoring losses, the torque multiplication matches the speed reduction. The differential allows the outside wheel to turn faster in a bend. Half-shafts deliver torque to the wheels.'),
        ('变速机构 → 主减速器 → 差速器 → 半轴', 'Gearset → final drive → differential → half-shafts')),
    System('chassis', 'suspension', ('悬架、车轮与轮胎', 'Suspension and tires'),
        ('车轮过坎，车身为什么只晃几下？', 'Why does the body settle after a bump?'),
        ('轮胎先变形，悬架连杆引导车轮上移。弹簧受压储能，回弹时释放。减振器让油液通过受限通道，把一部分振动能量转为热，车身就不会反复起伏。',
         'The tire deflects first. Links guide the wheel upward and the spring stores energy. As it rebounds, the damper meters oil through restricted passages and dissipates vibration energy as heat.'),
        ('接地面 → 轮毂 → 悬架连杆、弹簧和减振器 → 车身', 'Contact patch → hub → links, spring and damper → body')),
    System('control', 'control', ('转向、制动与车辆运动控制', 'Steering, brakes and stability'),
        ('转弯和刹车为什么会互相影响？', 'Why do braking and cornering interact?'),
        ('转向改变前轮朝向，轮胎产生侧向力。刹车时，轮胎还要提供纵向力。两者共享有限的附着能力。控制器根据轮速、方向盘转角和车身旋转速度，必要时调节各轮制动力或驱动扭矩。',
         'Steering sets the front wheel angles so the tires build lateral force. Braking demands longitudinal force from the same finite grip. Wheel speeds, steering angle and yaw rate help the controller adjust brake forces or drive torque.'),
        ('驾驶输入 → 转向机与制动器 → 轮胎受力 → 车身响应', 'Driver input → steering and brakes → tire forces → vehicle motion')),
    System('electric', 'electronics', ('电气电子系统', 'Electrical and electronic systems'),
        ('一脚油门怎样变成扭矩？', 'How does pedal travel become torque?'),
        ('踏板位置传感器把脚的动作变成电信号。控制器结合挡位、转速和轮胎打滑情况确定可输出的扭矩，再指挥发动机或电机执行。低压电源为传感器、控制器和车灯供电。',
         'Pedal sensors report the driver’s input. Controllers combine it with gear, speed and wheel slip to request torque from the engine or motor. A low-voltage supply powers sensors, controllers and lights.'),
        ('传感器 → 控制器与车载网络 → 执行器 → 测量反馈', 'Sensors → controllers and network → actuators → feedback')),
    System('aux', 'thermal', ('发动机辅助系统与座舱暖通', 'Engine support and climate'),
        ('发动机和座舱怎样保持合适的温度？', 'How are the engine and cabin cooled?'),
        ('冷却液把发动机的热带到散热器，机油在润滑的同时带走局部热量。座舱制冷时，制冷剂在蒸发器吸热，到冷凝器向外放热。电动车还要管理电池、电机和功率电子的温度。',
         'Coolant carries heat to the radiator. Oil lubricates and cools local surfaces. Cabin refrigerant absorbs heat at the evaporator and rejects it at the condenser. Electric cars also manage battery, motor and power electronics temperatures.'),
        ('热源 → 工作介质 → 换热器 → 外界空气', 'Heat source → working fluid → heat exchanger → outside air')),
    System('cabin', 'cabin', ('座舱与用车体验', 'Cabin and everyday use'),
        ('驾驶者怎样知道车在做什么？', 'How does the car communicate with its driver?'),
        ('方向盘、踏板和换挡装置接收驾驶输入，仪表显示速度、挡位和警告。座椅支撑身体并决定视野，安全带和气囊配合车身结构，限制碰撞中乘员相对座舱的运动。',
         'The wheel, pedals and shifter take driver input. Instruments report speed, gear and warnings. Seats support the body and set sight lines. Belts and airbags work with the structure to manage occupant motion in a crash.'),
        ('驾驶者 → 操作件 → 车辆执行 → 仪表与触感反馈', 'Driver → controls → response → instrument and tactile feedback')),
)


@dataclass(frozen=True)
class Vehicle:
    folder: str
    label: str
    name: tuple
    code: str
    edition: tuple
    art: str
    lab: str
    engine: tuple
    gearbox: tuple
    driven: tuple
    wheelbase: str
    power: str
    torque: str
    layout: tuple
    chapters: tuple
    lessons: tuple


P = Vehicle('Porsche911', '911', ('保时捷 911', 'Porsche 911'), '992.1',
    ('2020 年款美规 Carrera S Coupé', '2020 US Carrera S Coupé'), 'p', '911-lab',
    ('3.0 L 水平对置六缸', '3.0 L flat-six'), ('八挡 PDK 双离合', '8-speed PDK'),
    ('后置后驱', 'Rear engine · RWD'), '2,450 mm', '443 hp', '390 lb·ft',
    ('打开前盖，看到的是行李舱。双涡轮水平对置六缸在后轴后方，PDK 向前伸入车身。动力从车尾送到两只后轮。',
     'The front lid opens over luggage space. The twin-turbo flat-six sits behind the rear axle and the PDK extends forward. Drive goes to the rear wheels.'),
    (
        ('钢、铝等材料构成承载式车身。前部容纳行李和换热器，后部承托动力总成，主动尾翼调节气流。', 'A mixed-material unibody carries luggage and heat exchangers up front and the powertrain at the rear. The active spoiler manages airflow.'),
        ('左右各三缸，活塞沿水平方向运动。看活塞、连杆和曲轴如何配合，再看凸轮轴怎样控制进排气。', 'Three cylinders on each side act through rods on the central crankshaft. Camshafts time intake and exhaust.'),
        ('八挡 PDK 的两套离合器交替传力。输出经主减速器、后差速器和半轴抵达后轮。', 'Two PDK clutches pass torque between gearsets. The final drive, rear differential and half-shafts feed the rear wheels.'),
        ('前麦弗逊支柱、后多连杆。前轮 20 英寸、后轮 21 英寸，前后胎宽也不同。', 'MacPherson struts lead and a multi-link axle follows. The 20-inch front and 21-inch rear wheels carry different tire widths.'),
        ('看转向齿条怎样推拉前轮，再看前六、后四活塞固定式卡钳和保时捷稳定管理系统如何协作。', 'Follow the rack to the front wheels, then see how six-piston front and four-piston rear fixed calipers work with Porsche Stability Management.'),
        ('从低压供电到起动机，沿线束找到传感器、发动机控制单元和照明模块。', 'Trace low-voltage power to the starter, then follow the harness to sensors, the engine controller and lighting modules.'),
        ('尾部两个涡轮各驱动一个压气机。找到发动机上方的中冷器，再沿冷却液管路追到车头散热器。', 'Each turbine drives a compressor at the rear. Find the intercoolers above the engine, then follow the coolant pipes to the front radiators.'),
        ('中央转速表、两侧屏幕和 PCM 各管哪些信息？从驾驶位看换挡拨片、座椅、后排与行李空间。', 'Explore the central tachometer, side displays and PCM, then inspect the paddles, seats, rear accommodation and luggage space.'),
    ),
    ('open','boxer','shift','bump','brake','lights','boost','seat'))

M = Vehicle('BMWM5', 'M5', ('宝马 M5','BMW M5'), 'F90',
    ('2017 年首发标准版 · 欧洲规格', '2017 launch model · European specification'), 'm', 'm5-lab',
    ('4.4 L 双涡轮 V8', '4.4 L twin-turbo V8'), ('八挡 M Steptronic', '8-speed M Steptronic'),
    ('前置纵置 · M xDrive', 'Front engine · M xDrive'), '2,982 mm', '441 kW', '750 N·m',
    ('V8 纵向安放在前舱。变速箱后方的分动箱调节前后轴扭矩，后桥的主动式 M 差速器再调节左右后轮之间的锁止程度。',
     'A longitudinal V8 sits up front. A transfer case after the transmission varies drive between axles. The Active M Differential controls locking between the rear wheels.'),
    (
        ('四扇车门围绕五座乘员舱。沿铝制机盖、碳纤维车顶和车底加强件，看轻量化与刚度如何兼顾。', 'Four doors frame a five-seat cabin. The aluminum hood, carbon roof and underbody bracing balance weight and rigidity.'),
        ('S63 的两列气缸之间装着两台涡轮增压器。看八个活塞如何驱动曲轴，气门升程与正时怎样调节。', 'Two turbos sit between the banks of the S63. Follow eight pistons to the crankshaft and explore valve lift and timing.'),
        ('液力变矩器、八挡行星齿轮机构、M xDrive 分动箱和主动式 M 差速器依次承担不同任务。', 'Trace the torque converter, eight-speed planetary transmission, M xDrive transfer case and Active M Differential.'),
        ('前双叉臂和后五连杆控制车轮轨迹。自适应 M 悬架根据路况调节减振器阻尼。', 'Front double wishbones and rear five-link geometry guide wheel travel. Adaptive M suspension changes damping as the road changes.'),
        ('随速助力影响转向手感。前六活塞固定钳、后单活塞浮动钳与 DSC 一起控制减速和方向。', 'Speed-sensitive assist shapes steering feel. Front six-piston fixed and rear single-piston floating calipers work with DSC.'),
        ('从行李厢内的 12 V 锂离子蓄电池出发，追踪起动电流、控制信号和灯光指令。', 'Start with the 12 V lithium-ion battery in the trunk and trace starting current, control signals and lighting commands.'),
        ('分别追踪跨缸列排气、间接式增压空气冷却、机油和空调制冷剂。看清车头各换热器服务的对象。', 'Trace cross-bank exhaust flow, indirect charge cooling, oil and refrigerant. Identify the different heat exchangers at the nose.'),
        ('从方向盘上的 M1、M2 到换挡杆上的 Drivelogic，分清整车设定、换挡程序和驾驶信息。', 'Distinguish the M1 and M2 presets from Drivelogic shift programs, then review the information presented to the driver.'),
    ),
    ('open','v8','drive','bump','brake','start','boost','seat'))

MODELS = (P, M)
