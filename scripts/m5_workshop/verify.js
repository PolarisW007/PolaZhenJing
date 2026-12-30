// Evaluated by check.py in a local browser, with test-only access to the loaded scene.
async () => {
  const {stage,ui,scenes,by,parts,systems,action,goPart,home,model,cam,sceneAdd} = window.labTest
  const {book,crankY,phaseRad,firing,rodLength,radius,V,gears,slider} = await import('./mechanics.js')
  const {rearLessons} = await import('./lessons.js')
  const {state} = await import('./car.js')
  const {ride} = await import('./world.js')
  const {comparison} = await import('./reference.js')
  const checks = [], result = {}
  const check = (yes,msg) => { if (!yes) throw new Error(msg) }
  const near = (a,b,msg,tol=1e-7) => check(Math.abs(a-b)<tol,msg+' '+a+' vs '+b)
  const {units,root,meshes} = model
  const cls = Object.keys(by)
  const count = k=>by[k].units.length
  const group = (id,n=0)=>by[id].units[n].g
  const cpart = (id,i)=>by[id].units.find(u=>u.cyl===i).g
  const set = (lesson,t,opts={})=>{
    const s=state(lesson,t,opts)
    if(lesson==='bump')ride(s,{scene:'bump',progress:t,bumpHeight:opts.bumpHeight})
    model.animate(s)
    return s
  }
  home()
  stage.pause(true)
  check(!document.querySelector('iframe'),'inline frame')
  check(cls.length===Object.keys(book).length,'unregistered entries')
  check(new Set(units.map(u=>u.no)).size===units.length,'duplicate positions')
  check(Object.keys(scenes).length===18&&Object.keys(systems).length===8,'navigation')
  for (const [id,s] of Object.entries(scenes)) {
    for (const part of [...s.focus,...(sceneAdd[id]||'').split(' ').filter(Boolean),...(rearLessons[id]?.focus||[])])
      check(by[part],id+' missing '+part)
    check(s.a[s.right] && s.q && s.why && s.steps.every(v=>v[0]&&v[1]),'lesson content '+id)
  }
  for (const [id,s] of Object.entries(systems)) {
    check(scenes[s[5]],'system link '+id)
    for (const key of s[6].split(' ')) check(by[key],'unknown shortcut '+key)
  }
  const totals = {}
  for(const p of parts) {
    check(p.id && p.name && p.en && p.what && p.units.length && scenes[p.lesson] && systems[p.sys],p.id)
    check(comparison(p.id).links.every(([name,url])=>name&&url.startsWith('https://')),'references '+p.id)
    const visited=new Set()
    for(let q=p;q;q=by[q.parent]){
      check(!visited.has(q.id),'recursive parent '+p.id);visited.add(q.id)
    }
    const item=totals[p.sys]??={name:systems[p.sys][0],kinds:0,positions:0}
    item.kinds++;item.positions+=p.units.length
  }
  for (const u of units) {
    check(u.place && u.c.toArray().every(Number.isFinite) && u.size.length()>.0001 && u.parts.length, 'geometry '+u.id+' '+u.slot)
    check(u.parts.every(m=>m.geometry.attributes.position.count>0 && m.userData.unit===u && m.userData.rest.elements.every(Number.isFinite)), 'mesh '+u.id)
    check(by[u.id].units[u.slot]===u,'slot '+u.id)
    const family=stage.groupFor(u,true)
    check(family.includes(u),'kit root '+u.id)
    for(const v of family) {
      if(u.cyl&&v.cyl)check(u.cyl===v.cyl,'cylinder overlap '+u.id)
      if(u.side&&v.side)check(u.side===v.side,'side overlap '+u.id)
      if(u.front!=null&&v.front!=null)check(u.front===v.front,'axle overlap '+u.id)
    }
  }
  result.inventory={kinds:cls.length,positions:units.length,meshes:meshes.length,totals}
  // The painted panel has one perimeter and no interior holes. Check the
  // topology and the actual triangles in both former inlet regions.
  const hood=by.hood.units[0].parts.find(m=>m.name.startsWith('hood__'))
  check(hood&&hood.userData.mat.color.getHexString()==='91908b','C28 finish')
  const geo=hood.geometry,idx=geo.index.array,pos=geo.attributes.position
  const edges=new Map(),border=new Map()
  for(let i=0;i<idx.length;i+=3){
    for(let j=0;j<3;j++){
      const a=idx[i+j],b=idx[i+(j+1)%3],key=Math.min(a,b)*pos.count+Math.max(a,b)
      edges.set(key,(edges.get(key)||0)+1)
    }
  }
  for(const [key,n] of edges){
    if(n===2)continue
    check(n===1,'nonmanifold bonnet')
    const a=Math.floor(key/pos.count),b=key%pos.count
    for(const [i,j] of [[a,b],[b,a]]){
      if(!border.has(i))border.set(i,[])
      border.get(i).push(j)
    }
  }
  const seen=new Set(),todo=[border.keys().next().value]
  while(todo.length){
    const k=todo.pop()
    if(seen.has(k))continue
    seen.add(k)
    check(border.get(k)?.length===2,'bonnet boundary')
    todo.push(...border.get(k))
  }
  check(seen.size===border.size,'interior bonnet opening')
  const {Raycaster}=await import('three')
  const ray=new Raycaster()
  let samples=0
  for(let i=0;i<15;i++)for(let j=-12;j<=12;j++){
    const x=-1.97+i*.025,z=j*.026
    ray.set(V(x,1.5,z),V(0,-1,0))
    const hits=ray.intersectObject(hood,false)
    check(hits.length&&hits[0].point.y>.816,'missing bonnet at '+x+','+z)
    samples++
  }
  result.bonnet={boundaries:1,samples,paint:'C28'}
  const fixedCounts={bore:8,piston:8,rod:8,pin:8,cam:4,camLobe:32,crankpin:4,intakeValve:16,exhaustValve:16,
    sparkPlug:8,injector:8,turbo:2,turbine:2,impeller:2,intercooler:2,door:4,rim:4,tire:4,
    rotor:4,caliper:4,brakePiston:14,pad:8,guidePin:4,parkingMotor:2,transfer:1,transferChain:1,axle:4}
  for(const [id,n] of Object.entries(fixedCounts))near(count(id),n,id)
  near(Math.abs(by.tire.units.find(u=>u.front).c.x-by.tire.units.find(u=>!u.front).c.x),2.982,'axle spacing',.017)
  for(const f of [true,false]) {
    const rot=by.rotor.units.find(u=>u.front===f)
    near(rot.size.x,f?.395:.38,'disc diameter',.001)
    near(rot.size.z,f?.036:.028,'disc thickness',.001)
    check(by.brakePiston.units.filter(u=>u.front===f).length===(f?12:2),'pistons per axle')
    const [l,r]=by.hub.units.filter(u=>u.front===f)
    near(Math.abs(l.base.z-r.base.z),f?1.626:1.595,'track')
  }
  for(const [parent,child,n] of [
    ['sunGear','planet',3],['sunGear','carrier',1],['sunGear','annulus',1],
    ['cam','camLobe',8],['cam','follower',8],['cam','camPhaser',1],
    ['shiftPack','clutchPiston',1],['brakePiston','pistonSeal',1],
    ['brakePiston','pistonBoot',1],['pad','padBack',1],['guidePin','guideBoot',1],
    ['cvJoint','cvBoot',1],['rim','tire',1],['rim','wheelBolt',5],['belt','buckle',1],
    ['timingChain','timingSprocket',3],['timingChain','chainGuide',1],['manifold','collector',1],
    ['crashBeam','crashBox',2],['dme','harness',1]
  ]) for(const u of by[parent].units) {
    const children=stage.groupFor(u,true).filter(v=>v.id===child)
    near(children.length,n,'instance '+parent+' '+u.slot+' -> '+child)
  }
  for(const u of by.door.units)near(stage.groupFor(u,true).filter(v=>v.id==='mirrorBase').length,u.front?1:0,'mirror on front door')
  checks.push('inventory','ids','hierarchy','dimensions','specific child instances')
  const stroke=Array.from({length:8},()=>[Infinity,-Infinity])
  let maxJoin=0,maxJournal=0
  set('v8',0)
  const angle0=group('cam').rotation.x
  for(let deg=0;deg<=720;deg+=5){
    const a=set('v8',deg/720).crank
    near(group('cam').rotation.x-angle0,a/2,'cam 2:1')
    if(deg%90===0&&deg!==720)near(phaseRad(firing[deg/90]),a,'firing interval')
    for(let i=1;i<=8;i++){
      const rod=cpart('rod',i),pin=cpart('pin',i).position
      const rodEnd=rod.localToWorld(V(0,rodLength,0))
      const journal=group('crankpin',(i-1)%4).localToWorld(V(0,radius,0))
      maxJoin=Math.max(maxJoin,rodEnd.distanceTo(pin))
      maxJournal=Math.max(maxJournal,Math.hypot(rod.position.y-journal.y,rod.position.z-journal.z))
      near(Math.abs(rod.position.x-journal.x),.011,'bank stagger')
      const length=Math.hypot(pin.y-crankY,pin.z)
      near(length,slider(a-phaseRad(i)),'piston path')
      const st=stroke[i-1];st[0]=Math.min(st[0],length);st[1]=Math.max(st[1],length)
      const phi=((deg-firing.indexOf(i)*90)%720+720)%720
      for(const [key,start] of [['intakeValve',360],['exhaustValve',180]]){
        const valves=by[key].units.filter(u=>u.cyl===i)
        const lift=phi>=start&&phi<start+180?.0095*Math.sin((phi-start)*Math.PI/180)**2:0
        for(const v of valves)near(v.g.position.distanceTo(v.base),lift,'valve '+key+' '+i+' '+deg)
      }
    }
  }
  check(maxJoin<1e-9&&maxJournal<1e-9,'crank pin link')
  for(const [min,max] of stroke)near((max-min)*1000,88.3,'stroke')
  result.engine={samples:145,cylinders:8,stroke_mm:88.3,order:firing,joinError_mm:maxJoin*1000,crankError_mm:maxJournal*1000}
  for(let i=0;i<=10;i++){
    set('boost',i/10)
    for(let j=0;j<2;j++){
      const turbine=group('turbine',j)
      for(const id of ['turboShaft','impeller']){
        const g=group(id,j)
        near(turbine.rotation.x,g.rotation.x,'turbo common shaft')
        near(turbine.position.y,g.position.y,'turbo height')
        near(turbine.position.z,g.position.z,'turbo axis')
      }
    }
  }
  result.gears=[]
  for(let gear=1;gear<=8;gear++){
    const a=set('shift',.46,{gear,inputRpm:3000})
    const b=set('shift',.461,{gear,inputRpm:3000})
    const ratio=(b.crank-a.crank)/(b.transOut-a.transOut)
    near(ratio,gears[gear],'actual ratio')
    near(b.transOut/b.wheel,3.15,'final drive')
    result.gears.push([gear,+ratio.toFixed(3),Math.round(3000/gears[gear])])
  }
  const clearances=['4WD','4WD Sport','2WD'].map(drive=>{
    const s=set('drive',.68,{drive})
    check(s.spin(true,1)>0&&s.spin(false,1)>0,'coasting wheels')
    return Math.abs(group('transferClutch').children[0].position.x)
  })
  check(clearances[0]<clearances[1]&&clearances[1]<clearances[2],'transfer clutch')
  const left=set('steer',.25),right=set('steer',.75)
  check(left.angle(1)>left.angle(-1)&&right.angle(-1)<right.angle(1),'Ackermann')
  check(left.spin(false,1)<left.spin(false,-1),'differential speed')
  const A=set('bump',.314,{bumpHeight:.04}), B=set('bump',.686,{bumpHeight:.08}), C=set('bump',.314,{bumpHeight:.11})
  check(A.lift(true)>A.lift(false)&&B.lift(false)>B.lift(true)&&C.lift(true)>A.lift(true),'ride')
  set('brake',.69)
  for(const u of by.caliper.units)near(u.g.position.z-u.base.z,u.front?0:-.003*u.side,'floating caliper')
  for(const u of by.pad.units)near(Math.abs(u.g.position.z-u.base.z),.003,'pad closure')
  set(null,0,{park:true})
  for(const u of by.pad.units)near(Math.abs(u.g.position.z-u.base.z),u.front?0:.003,'parking brake')
  checks.push('engine','valve lift','turbo','eight gears','transfer clutch','steering','differential','suspension','brakes')
  let frames=0
  for(const id of Object.keys(scenes))for(const t of [0,.23,.5,.72,.999]){
    set(id,t);root.updateMatrixWorld(true)
    for(const m of meshes)check(m.matrixWorld.elements.every(Number.isFinite),'matrix '+id+' '+m.userData.unit.id)
    frames++
  }
  result.lessonFrames=frames
  set(null,0);root.updateMatrixWorld(true)
  for(const p of parts){
    goPart(p.id,p.units.length-1,'solo')
    check(stage.cur()===p.units.at(-1)&&stage.cur().g.visible,'part selection '+p.id)
    check(document.querySelector('.partTitle h2')?.textContent===p.name,'inspector '+p.id)
    check(cam.position.toArray().every(Number.isFinite),'camera '+p.id)
    if (p.kids.length) {
      action('kit')
      check(ui.kit&&stage.cur().g.visible,'exploded view '+p.id)
    }
  }
  result.partViews=parts.length
  result.assemblyViews=parts.filter(p=>p.kids.length).length
  for(const item of Object.keys(systems)){
    action('system:'+item)
    check(ui.sys===item&&units.some(u=>u.g.visible&&u.sys===item),'select system '+item)
    action('mode:explode')
    check(ui.mode==='explode'&&cam.position.toArray().every(Number.isFinite),'explode '+item)
  }
  checks.push('matrices','parts','assemblies','all systems')
  home();stage.pause(false)
  return {...result,checks}
}
