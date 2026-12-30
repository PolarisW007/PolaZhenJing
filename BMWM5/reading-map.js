// Generated from scripts/auto_atlas/m5.py by build_vehicle_atlas.py
(() => {
  const partTopics = new Map([
    [["body", "structure", "承载式车身怎样传力", "Load paths through the body"], "platform roofRail quarter frame sill floor tunnel firewall crossmember frontRail strutTower rearRail pillarA pillarB pillarC"],
    [["body", "panels", "铝制机盖和碳纤维车顶", "Aluminum hood and carbon roof"], "hood hoodInset roof hoodStrut bonnetLock hoodLiner fender fenderTrim bodyTrim frameTrim lowerTrim sideTrim mBadge nameplate bootBadge noseBadge deckTrim rearTrim gill"],
    [["body", "openings", "门、窗和行李厢各自怎样开合", "How the doors, windows and trunk move"], "door doorSeal doorGrip doorHinge regulator doorLatch windowMotor glassSeal trunkLiner deckLiner deck bootFloor mirrorBase mirrorCap mirrorGlass cowl windscreen window backlight fixedGlass rearGlassTrim wiper wiperMotor screenWash fuelFlap fuelCap"],
    [["body", "impact", "碰撞载荷和乘员保护", "Impact loads and occupant protection"], "bumperF bumperR doorBeam crashBeam crashBox"],
    [["body", "airflow", "从车头开口追踪气流", "Follow airflow through the nose"], "airGrid kidneyFrame kidney ductTrim bellyPan lip splitter diffuser sillSkirt wheelLiner brakeDuct airGuide"],
    [["engine", "layout", "S63 的两列气缸与涡轮", "Two banks, two turbos"], "powerTrim towerTrim engine engineMount head headGasket camCover engineCover headBolt vent"],
    [["engine", "crank", "从一个气缸看到整根曲轴", "From one cylinder to the crankshaft"], "crank mainJournal mainBearing bearingCap crankpin counterweight thrust rearSeal flexplate ringGear damper bore piston pistonCrown rings oilRing pin pinClip smallEnd rod rodCap rodBolt rodBearing"],
    [["engine", "timing", "气门什么时候开，开多大", "When and how far the valves open"], "valvetronic eccentric timingChain chainGuide chainTensioner timingSprocket cam camPhaser camSensor intakeValve retainer valveSpring valveGuide follower camLobe exhaustValve"],
    [["engine", "fuel", "供油、缸内直喷和点火", "Fuel supply, direct injection and ignition"], "hpfp fuelRail knock crankSensor sparkPlug coil injector fuelTank tankPump fuelLine filler canister"],
    [["engine", "lubrication", "轴瓦油膜怎样维持", "Maintaining the bearing oil film"], "oilPan oilPump oilPickup scavenge oilFilter oilGallery oilLevel oilCap oilJet oilLines turboFeed"],
    [["transmission", "converter", "停车挂挡，发动机为何还能运转", "How the engine can idle with a gear engaged"], "converter pumpWheel turbineWheel stator lockup lockDamper input"],
    [["transmission", "gears", "八个前进挡怎样切换", "Selecting eight forward ratios"], "transmission atPump sunGear annulus carrier planet shiftPack shiftBrake atFilter clutchPiston valveBody atPan solenoid egs output parkGear gearMount"],
    [["transmission", "xdrive", "M xDrive 负责前后轴", "M xDrive manages front-to-rear distribution"], "transfer transferClutch transferMotor dropGear transferChain transferUnit frontProp frontDiff frontCrown prop guibo propJoint centreBearing"],
    [["transmission", "differential", "主动式 M 差速器负责两个后轮", "The Active M Differential acts across the rear axle"], "diff diffPinion finalGear sideGear spider activeClutch diffMotor axle cvJoint cvBoot cvSpline"],
    [["suspension", "front", "前双叉臂如何定位前轮", "Locating the front wheel"], "frontFrame frameMount towerBrace knuckle upperArm ballJoint armBush lowerArm tensionStrut"],
    [["suspension", "rear", "后五连杆怎样控制后轮姿态", "Controlling the rear wheels with five links"], "rearFrame trailingArm rearUpper rearLower toeLink camberLink damperEye camberBolt"],
    [["suspension", "damping", "弹簧储能，减振器耗能", "Springs store energy and dampers dissipate it"], "antiRoll strut strutRod strutTop springSeat spring bumpStop edc dropLink dustBoot springPad edcLead swayBush"],
    [["suspension", "tires", "读懂轮胎侧面的三个数字", "Reading a tire size"], "wheelBadge tire wheelBarrel rimFlange rim wheelHubCap spokeTrim hub hubBearing tpms wheelBolt bearingBalls bearingSeal valveStem"],
    [["control", "steer", "方向盘如何带动两个前轮", "From the steering wheel to the front tires"], "steerRack rackBar pinion eps column epsControl columnTorque clockSpring joint angleSensor tieRod rackBoot tieJoint rackBush"],
    [["control", "hydraulics", "踏板力怎样变成夹紧力", "Converting pedal force to clamp force"], "master booster brakeReservoir masterPiston caliper bleedScrew padSpring padPin pad padBack brakePiston pistonBoot pistonSeal brakeLine brakeHose guidePin guideBoot parkingMotor"],
    [["control", "discs", "标准复合制动盘与选装碳陶瓷盘", "Standard compound versus optional carbon-ceramic discs"], "rotor ventFin discHat splashGuard rotorScrew padSensor"],
    [["control", "dsc", "ABS、DSC 与四驱如何分工", "ABS, DSC and all-wheel drive"], "abs returnPump imu speedSensor encoder"],
    [["electronics", "starting", "车尾的电怎样起动车头的 V8", "Cranking the V8 from the rear battery"], "startKey starter starterPinion mainWire ground battery"],
    [["electronics", "charging", "发电机和蓄电池如何分工", "Sharing the electrical load"], "batterySensor fuseBox alternator accessoryBelt idler"],
    [["electronics", "network", "从传感器到控制单元", "From sensors to controllers"], "antenna dme harness network bodyControl gasPedal"],
    [["electronics", "lighting", "车灯怎样把电能变成定向光束", "Directing light from the lamps"], "lampBezel tailHousing tailCluster tailClusterInner tailGuide tailGuideInner lightLens rearReflector mirrorIndicator plateLamp tailFace tailFaceInner turnLamp lampBody projector lightSwitch stopLight rearSignal stopCenter ledDriver headlampSink dayLight"],
    [["thermal", "turbos", "废气和新鲜空气怎样隔开", "Two gas paths, one shaft"], "compressorCase impeller turbineHousing turbine turbo turboShaft shaftBearing wastegate wasteMotor collector manifold"],
    [["thermal", "charge", "压缩后为什么还要中冷", "Why cool air after compression?"], "airBox airFilter snorkel intakePipe chargePipe intercooler chargeCore throttle boostSensor plenum runner lowTemp lowPump lowHose"],
    [["thermal", "coolant", "同一个车头，几种换热任务", "Several heat exchangers at the nose"], "radiator oilCooler atCooler fan fanShroud waterPump thermostat tank temperature supply returnPipe auxRadiator waterJacket"],
    [["thermal", "exhaust", "废气出涡轮以后去了哪里", "Where the exhaust goes next"], "exhaustTip tailTrim downpipe cat substrate oxygen exhaustPipe exhaustShield muffler exhaustFlap flapMotor exhaustMount resonator"],
    [["thermal", "hvac", "空调如何把座舱的热量送出去", "Removing heat from the cabin"], "condenser compressor dryer expansion evaporator heater blower pollen blendDoor airDuct acLines"],
    [["cabin", "position", "从驾驶位认识操作区域", "Orienting the driving position"], "doorCard dashInlay insideGrip glovebox hornKey carpet dash centreConsole shifter wheelSwitch windowKey idrive speakerGrille armrest cabinMirror headliner paddle steeringWheel columnStalk doorInlay footrest dashVent climatePanel startButtonTrim brakePedal consoleTrim audio mapLight pocket doorArmrest consoleCup parkSwitch"],
    [["cabin", "presets", "M1、M2 与 Drivelogic 的区别", "M presets and Drivelogic"], "mKeys logicKey"],
    [["cabin", "display", "仪表和中控屏如何分工", "Instruments and the center display"], "clusterTrim cluster dials screen screenFrame hud tach tachNeedle speedDial speedNeedle"],
    [["cabin", "seating", "前排支撑和后排约束", "Seat support and rear restraints"], "seatBack seatBase parcelShelf rearHeadrest rearSeat rearBack headrest seatShell seatRail seatMotor airbag curtain belt pretensioner seatHeater seatControl bolster isoFix buckle retractor"]
  ].flatMap(([target, ids]) => ids.split(' ').map(id => [id,target])));
  window.autoWorkshop = {
    model: 'BMW M5', quick: ['v8','boost','drive'], partTopics,
    systems: {"body": ["body", "structure", "车身与承载结构", "Body structure"], "engine": ["engine", "layout", "发动机本体", "Engine internals"], "drive": ["transmission", "converter", "传动系统", "Drivetrain"], "chassis": ["suspension", "front", "悬架、车轮与轮胎", "Suspension and tires"], "control": ["control", "steer", "转向、制动与车辆运动控制", "Steering, brakes and stability"], "electric": ["electronics", "starting", "电气电子系统", "Electrical and electronic systems"], "aux": ["thermal", "turbos", "发动机辅助系统与座舱暖通", "Engine support and climate"], "cabin": ["cabin", "position", "座舱与用车体验", "Cabin and everyday use"]},
    lessons: {"open": ["body", "panels", "开舱", "Open panels"], "aero": ["body", "airflow", "外部气流", "Airflow"], "v8": ["engine", "crank", "V8 做功", "V8 cycle"], "oil": ["engine", "lubrication", "机油循环", "Oil flow"], "shift": ["transmission", "gears", "八挡换挡", "Shifting"], "drive": ["transmission", "xdrive", "M xDrive", "M xDrive"], "diff": ["transmission", "differential", "后桥差速", "Rear differential"], "bump": ["suspension", "damping", "悬架行程", "Suspension travel"], "steer": ["control", "steer", "转向", "Steering"], "brake": ["control", "hydraulics", "液压制动", "Braking"], "wet": ["control", "dsc", "稳定控制", "Stability"], "start": ["electronics", "starting", "起动与供电", "Starting"], "lights": ["electronics", "lighting", "灯光", "Lights"], "boost": ["thermal", "turbos", "双涡轮", "Twin turbos"], "heat": ["thermal", "coolant", "冷却液", "Coolant"], "exhaust": ["thermal", "exhaust", "排气", "Exhaust"], "ac": ["thermal", "hvac", "空调制冷", "Cabin cooling"], "seat": ["cabin", "position", "驾驶位", "Cockpit"]},
    credit: ['原厂资料','BMW Group'], source: 'https://newsroom.bmwgroup.com/global/the-new-bmw-m5_20260722114152244'
  };
})();
