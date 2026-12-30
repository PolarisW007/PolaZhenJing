(() => {
  'use strict';

  // Shared by the book and the workshop. Each row also defines a return link.
  const lessons = {
    open: ['body', 'section29', '开启前舱', 'Front luggage compartment'],
    aero: ['body', 'aero2', '主动尾翼', 'Active rear spoiler'],
    boxer: ['engine', 'section4', '六缸做功', 'Flat-six engine'],
    shift: ['transmission', 'section12', 'PDK 换挡', 'PDK shifts'],
    bump: ['suspension', 'section18', '悬架过坎', 'Suspension travel'],
    steer: ['control', 'section19', '转向几何', 'Steering geometry'],
    brake: ['control', 'section20', '制动卡钳', 'Brake calipers'],
    wet: ['control', 'section21', '湿地模式', 'Wet mode'],
    start: ['electronics', 'section23', '发动机起动', 'Engine start'],
    lights: ['electronics', 'section-79', '灯光控制', 'Vehicle lights'],
    boost: ['thermal', 'section6', '涡轮增压', 'Turbocharging'],
    exhaust: ['thermal', 'section10', '排气净化', 'Exhaust treatment'],
    heat: ['thermal', 'section9', '冷却循环', 'Coolant circuit'],
    ac: ['thermal', 'section26', '空调制冷', 'Air conditioning'],
    seat: ['cabin', 'cabinTouch', '驾驶席', 'Driver’s seat']
  };
  const systems = {
    body: ['body', 'section28', '车身结构', 'Body structure'],
    engine: lessons.boxer, drive: lessons.shift,
    chassis: ['suspension', 'section17', '悬架与车轮', 'Suspension and wheels'],
    control: ['control', 'section19', '转向与制动', 'Steering and brakes'],
    electric: ['electronics', 'section23', '电气系统', 'Electrical system'],
    aux: ['thermal', 'section7', '发动机辅助系统', 'Auxiliary systems'],
    cabin: lessons.seat
  };
  // Group by reading destination. Use stable component IDs from the model, not translated
  // names or PDF page numbers. Instances of the same part share one explanation.
  const partTopics = new Map([
    [['body', 'section28', '白车身与载荷路径', 'Body shell and load paths'],
      'roof floor rockerRail pillarA pillarB cant frontRail tower rearRail crossRail sill pillar quarter bPillarTrim fender'],
    [['body', 'section29', '车门与舱盖', 'Doors and lids'],
      'hood crest fuelFlap windscreen rearGlass rearLetters modelBadge door quarterGlass doorHinge windscreenSeal doorGrip windowSeal doorLatch frunk'],
    [['body', 'section30', '碰撞吸能与乘员保护', 'Impact protection'],
      'frontBeam rearBeam rearBumper belt doorBeam beltSpool beltTape crashBox buckle wheelAirbag airbagUnit'],
    [['body', 'section31', '进风与车底导流', 'Airflow and underbody'],
      'cowl frontBumper underCover intakeMesh airInlet airSlat chin liner deckSlats valance'],
    [lessons.aero,
      'deck spoiler spoilerArm'],
    [lessons.boxer,
      'engine shaftSeal rodCap rod ringGear crank bore rings pin pinClip flywheel piston'],
    [['engine', 'section5', '四冲程与配气正时', 'Valve timing'],
      'headGasket valveGuide timingSprocket intakeValve exhaustValve cam camPhaser valveSpring head camCover timingChain chainGuide'],
    [['engine', 'section11', '发动机支承与附件驱动', 'Mounts and belt drive'],
      'mount crankPulley idler'],
    [lessons.shift,
      'pdk clutchDrum clutchOdd clutchPiston inputOdd clutchEven inputEven output sumShaft oddGears synchro evenGears fork pdkMount reverseShaft parkGear'],
    [['transmission', 'section15', 'PDK 润滑与冷却', 'PDK lubrication and cooling'],
      'pdkPump pdkValve pdkPan pdkFilter pdkCooler'],
    [['transmission', 'section13', '差速器与半轴', 'Differential and half-shafts'],
      'finalDrive diff diffPinion sideGear axle pinionShaft cvJoint cvBoot cvCage'],
    [['suspension', 'section16', '轮胎、轮圈与轮端', 'Tyres, wheels and hubs'],
      'tire rim valveStem hub bearing hubSeal ballRow wheelBolt wheelCap wheelCrest tpms tyreReceiver'],
    [['suspension', 'section17', '悬架定位', 'Suspension geometry'],
      'frontFrame frameMount upright lowerArm ballJoint bush camBolt toeLink tensionLink upperArm towerBrace rearFrame rearTowerBrace rearGuide rearDiagonal'],
    [['suspension', 'section18', '弹簧、减振器与防倾杆', 'Springs, dampers and anti-roll bars'],
      'damperEye strut damperRod damper spring springSeat springRubber bumpStop swayBar damperLead pasmValve topMount mountBearing dustBoot swayLink swayBush pasm'],
    [lessons.steer,
      'tieJoint tieRod steerRack rackBar pinion steerShaft steerSensor rackBoot rackBushing eps epsControl clockSpring shaftJoint'],
    [['control', 'section20', '液压制动与卡钳', 'Hydraulic brakes and calipers'],
      'pad pistonBoot pistonBrake pistonSeal pinBrake padClip bleed padWear master masterRod caliper caliperLine brakeLine booster brakeTank padBack hose epb parkingShoe returnSpring'],
    [['control', 'section22', '制动盘与散热', 'Brake discs and cooling'],
      'hat rotorScrew rotor rotorVanes splashGuard airDuct'],
    [['control', 'section21', 'ABS 与稳定控制', 'ABS and stability control'],
      'encoder abs outletValve inletValve psm wheelSpeed wetSensor absPump yawSensor'],
    [['electronics', 'section23', '起动与供电', 'Starting and power supply'],
      'battery mainWire starter alternator fuseBox'],
    [['electronics', 'section24', '控制器与车内网络', 'Controllers and networks'],
      'dme gasPedal gateway canBus'],
    [lessons.lights,
      'lampBezel reflector lampLens lampHousing dayLight frontSignal marker tailCasing stopLight tailBar stopCenter projectorCup projector dayLightCup'],
    [['electronics', 'section27', '车窗、雨刮与车身电机', 'Windows and wipers'],
      'lever rearWiper wiper mirror mirrorTrim mirrorStem mirrorGlass'],
    [['thermal', 'section7', '燃油直喷与点火', 'Injection and ignition'],
      'fuelBridge gasTank pumpLow feed fuelRail fuelPumpHigh plug coil injector ignitionLoom'],
    [lessons.boost,
      'intake wastegate recirc throttle turbo airFilter freshDuct airGuide coldPipe chargePipe intercooler'],
    [lessons.exhaust,
      'tailpipe downpipe cat honeycomb oxygenRear oxygenFront baffle exhaustShield linkPipe exhaustClamp muffler manifold exhaustFlap'],
    [['thermal', 'section8', '发动机润滑与通风', 'Lubrication and ventilation'],
      'oilSump pcv oilFilter'],
    [lessons.heat,
      'waterPump radiator fan tankCool oilCooler'],
    [lessons.ac,
      'duct compressor evap heater expansion acLines condenser climate blower'],
    [['cabin', 'cabinTouch', '驾驶席与座椅', 'Cockpit and seats'],
      'rearMirror seatTrack seatControl dash steeringWheel wheelHorn handCrest dashTrim switchKey console wheelSpoke driveMode seatBase seatBolster seatBack seatHead chrono paddle wheelKey parkSwitch pdkSelector brakePedal'],
    [['cabin', 'cabinDisplay', '仪表和中控', 'Instruments and PCM'],
      'cluster tach tachNeedle pcm dashSwitch'],
    [['cabin', 'cabinSound', '座舱音响', 'Cabin audio'],
      'doorSpeaker mediaKnob woofer'],
    [['cabin', 'cabinComfort', '座舱舒适性', 'Cabin comfort'],
      'seatHeater vent climatePanel'],
    [['cabin', 'cabinDaily', '座舱与储物', 'Seating and storage'],
      'rearCushion rearBack carpet rearShelf passengerBox passengerCup centralCup armrest'],
    [['cabin', 'cabinDetails', '车门内饰', 'Door trim'],
      'doorCard insideGrip doorPocket doorRest'],
    [['engine', 'bearing-film-cooling', '轴瓦油膜与活塞散热', 'Oil film and piston cooling'],
      'mainBearing rodBearing'],
    [['electronics', 'windowRegulator', '电动车窗', 'Power windows'],
      'window windowSwitch regulator windowMotor'],
    [['thermal', 'visual6', '涡轮增压器结构', 'Turbocharger components'],
      'turboShaft turbine impeller'],
    [['thermal', 'oil-circuit', '供油、回油与轴瓦油膜', 'Oil supply and return'],
      'oilPump oilGallery oilJet turboFeed'],
    [['thermal', 'coolant-circuit', '冷却液回路', 'Coolant circuit'],
      'barrel returnPipe supply thermostat']
  ].flatMap(([topic, ids]) => ids.split(' ').map(id => [id, topic])));
  const section = document.querySelector('#workshop');
  const mode = () => document.documentElement.dataset.aiMode || 'zh';
  const label = (zh, en) => mode() === 'en' ? en : mode() === 'bilingual' ? zh + ' / ' + en : zh;
  const translate = callback => {
    callback();
    document.addEventListener('autoindustry:languagechange', callback);
  };
  const svg = path => '<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="' + path + '"/></svg>';
  const cube = svg('m12 2 9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10');
  const icon = svg('M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5');
  const shrink = svg('M9 4v5H4 M20 9h-5V4 M15 20v-5h5 M4 15h5v5');
  const make = (tag, classes, parent) => {
    const element = document.createElement(tag);
    element.className = classes;
    if (tag === 'button') element.type = 'button';
    parent.append(element);
    return element;
  };

  if (!section) {
    const page = location.pathname.split('/').pop();
    for (const [id, [file, anchor, zh, en]] of Object.entries(lessons)) {
      if (page !== file + '.html') continue;
      const heading = document.getElementById(anchor);
      if (!heading) continue;
      const nav = document.createElement('nav');
      nav.className = 'lesson-return';
      heading.after(nav);
      const link = make('a', '', nav);
      link.innerHTML = cube + '<span></span> <span aria-hidden="true">↗</span>';
      translate(() => {
        link.href = 'index.html?lesson=' + id + '&lang=' + mode() + '#workshop';
        link.querySelector('span').textContent = label('三维演示 · ' + zh, '3D lesson · ' + en);
        nav.setAttribute('aria-label', link.querySelector('span').textContent);
      });
    }
    return;
  }

  const quick = section.querySelector('.workshop-lessons');
  const tools = section.querySelector('.workshop-tools');
  const open = section.querySelector('.workshop-open');
  const stage = section.querySelector('.workshop-stage');
  const foot = section.querySelector('.workshop-foot');
  const original = 'https://porsche-911-lab.mesird.chatgpt.site/';
  const entry = open.getAttribute('href');
  const source = make('a', 'workshop-source', foot);
  source.href = original;
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  const read = make('a', 'workshop-read', foot);
  const contents = make('a', 'workshop-contents', foot);
  contents.href = '#book-catalog';
  const enlarge = make('button', 'workshop-enlarge', tools);
  const frame = make('iframe', '', stage);
  frame.dataset.workshop = '';
  frame.allow = 'fullscreen; clipboard-write';
  const lesson = new URLSearchParams(location.search).get('lesson');
  let pending = Object.hasOwn(lessons, lesson) ? lesson : null;
  let state = { scene: pending, hash: pending ? 'scene=' + pending : '' };
  let ready = false;
  let large = false;
  const fileMode = location.protocol === 'file:';
  const fullUrl = (embedded = false) => entry + (embedded && fileMode ? '?book=1' : '') +
    (state.hash ? '#' + state.hash : '');
  const buttons = ['boxer', 'boost', 'shift'].map(id => {
    const button = make('button', '', quick);
    button.dataset.lesson = id;
    button.addEventListener('click', () => {
      if (ready) play(id);
      else {
        pending = id;
        start();
      }
    });
    return button;
  });

  function update() {
    frame.title = label('拆开 911 · 中文互动工坊', 'Explore the 911 in 3D (Chinese)');
    source.textContent = label('工坊原作', 'Original workshop') + ' ↗';
    contents.textContent = label('章节目录', 'Contents') + ' ↓';
    open.href = fullUrl();
    enlarge.innerHTML = (large ? shrink : icon) + '<span>' +
      (large ? label('还原', 'Exit') : label('全屏', 'Full screen')) + '</span>';
    enlarge.setAttribute('aria-label', large ? label('退出全屏', 'Exit full screen') : label('全屏操作', 'Full screen'));
    enlarge.setAttribute('aria-pressed', String(large));
    for (const button of buttons) {
      const id = button.dataset.lesson;
      button.textContent = label(...lessons[id].slice(2));
      button.setAttribute('aria-pressed', String(state.scene === id));
    }
    const topic = lessons[state.scene] || partTopics.get(state.part) || systems[state.system];
    const [page, anchor, zh, en] = topic || ['index', 'contents', '七大系统', 'Seven systems'];
    read.href = page === 'index' ? '#contents' : page + '.html?lang=' + mode() + '#' + anchor;
    read.textContent = label('阅读图解 · ' + zh, 'Read · ' + en) + (topic ? ' ↗' : ' ↓');
  }
  translate(update);
  function alignStage() {
    if (large) return;
    const rect = frame.getBoundingClientRect();
    const topBar = document.querySelector('.topbar')?.getBoundingClientRect().bottom || 0;
    if (rect.top < topBar || rect.bottom > innerHeight) {
      frame.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }
  // Switching to bilingual text changes the height of the book cover. Keep
  // the active workshop in view without pulling readers back from later chapters.
  document.addEventListener('autoindustry:languagechange', () => {
    const rect = section.getBoundingClientRect();
    if (location.hash === '#workshop' && rect.top < innerHeight / 2 && rect.bottom > innerHeight / 2) {
      requestAnimationFrame(() => section.scrollIntoView({ block: 'start', behavior: 'instant' }));
    }
  });
  frame.addEventListener('lab:dialog', alignStage);

  // Only file: frames have opaque origins. Never exchange progress, files or credentials.
  function send(type, detail) {
    if (fileMode) frame.contentWindow.postMessage({ type, detail }, '*');
    else frame.contentWindow.dispatchEvent(new CustomEvent(type, { detail }));
  }
  if (fileMode) window.addEventListener('message', event => {
    if (event.source !== frame.contentWindow || !['null', 'file://'].includes(event.origin)) return;
    const { type, detail } = event.data || {};
    if (!['lab:state', 'lab:error', 'lab:close', 'lab:dialog'].includes(type)) return;
    if (type === 'lab:state' && (typeof detail?.hash !== 'string' || detail.hash.length > 500)) return;
    frame.dispatchEvent(new CustomEvent(type, { detail }));
  });
  function viewChange() {
    if (ready) send('book:view', { large, offscreen: frame.hasAttribute('data-offscreen') });
  }
  function setLarge(value) {
    if (large === value) return;
    large = value;
    section.classList.toggle('is-large', value);
    document.documentElement.classList.toggle('workshop-focus', value);
    frame.toggleAttribute('data-large', value);
    for (const sibling of document.querySelectorAll('body > .topbar, .layout > :not(#workshop), .page-footer, .skip-link')) {
      sibling.inert = value;
    }
    viewChange();
    update();
    if (!value) {
      enlarge.focus({ preventScroll: true });
      section.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }
  async function leave() {
    if (document.fullscreenElement === section) await document.exitFullscreen();
    setLarge(false);
  }
  enlarge.addEventListener('click', async () => {
    if (large) return leave();
    start();
    setLarge(true);
    // The same frame remains live on phones without the Fullscreen API.
    try { await section.requestFullscreen?.(); } catch { /* use the viewport */ }
  });
  document.addEventListener('fullscreenchange', () => setLarge(document.fullscreenElement === section));
  document.addEventListener('keydown', e => { if (large && e.key === 'Escape') leave(); });
  frame.addEventListener('lab:close', leave);
  for (const link of [contents, read]) link.addEventListener('click', async event => {
    if (!large || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    await leave();
    location.assign(link.href);
  });

  function play(id) {
    alignStage();
    send('book:lesson', id);
  }
  function start() {
    if (frame.hasAttribute('src')) return;
    frame.src = fullUrl(true);
  }
  frame.addEventListener('lab:state', event => {
    ready = true;
    viewChange();
    state = event.detail;
    if (pending) {
      const desired = pending;
      pending = null;
      if (desired !== state.scene) return play(desired);
    }
    update();
  });
  frame.addEventListener('lab:error', () => {
    ready = false;
    for (const button of buttons) button.disabled = true;
    frame.addEventListener('lab:state', () => {
      for (const button of buttons) button.disabled = false;
    }, { once: true });
  });
  if ('IntersectionObserver' in window) {
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      start();
    }, { rootMargin: '260px' });
    near.observe(section);
    const visible = new IntersectionObserver(([entry]) => {
      frame.toggleAttribute('data-offscreen', !entry.isIntersecting);
      viewChange();
    });
    visible.observe(frame);
  } else start();
})();
