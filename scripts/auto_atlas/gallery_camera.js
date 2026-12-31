async vehicle => {
  const [T, {createCar, state, V}, {room}] = await Promise.all([
    import('three'), import('./car.js'), import('./studio.js')
  ])
  const renderer = new T.WebGLRenderer({alpha:true, antialias:true, preserveDrawingBuffer:true})
  renderer.toneMapping = T.ACESFilmicToneMapping
  const scene = new T.Scene()
  room(renderer, scene)
  const model = await createCar(1, false)
  scene.add(model.root)
  const edge = new T.DirectionalLight(vehicle==='p' ? 0xbdeedc : 0xc4d7ff, 1.2)
  edge.position.set(2, 1.2, -3)
  scene.add(edge)
  const ghost = new T.MeshStandardMaterial({
    metalness:.34, roughness:.38, color:0x80aeaa, transparent:true, opacity:.115, depthWrite:false
  })
  const liner = new T.MeshBasicMaterial({color:0x80c2be, transparent:true, opacity:.042, depthWrite:false})
  const onWheel = new Set('rotor hat rotorVanes pad padBack padClip caliper pinBrake wheelSpeed pistonBrake hub upright splashGuard epb parkingShoe returnSpring'.split(' '))

  // Move complete subassemblies. A tyre and its wheel, a door with glass, and
  // the headlights and trim associated with each wing keep their relative positions.
  function delta(u) {
    const side = u.side || Math.sign(u.c.z) || 1
    const id = u.id
    if (u.motion === 'wheel') return [u.front ? -.18 : .23, -.18, side*1.1]
    if (u.motion === 'door') return [-.04, .28, side*.79]
    if (u.motion === 'hood' || id==='crest') return [-.46, .8, 0]
    if (['roof','pillar','bPillarTrim','quarterGlass'].includes(id)) return [.02, .9, 0]
    if (['windscreen','windscreenSeal','wiper','rearMirror'].includes(id)) return [-.16, .66, 0]
    if (['rearGlass','rearWiper'].includes(id)) return [.16, .73, 0]
    if (['frontBumper','airInlet','airSlat','intakeMesh','chin','frontSignal','marker'].includes(id))
      return [-.84, .02, 0]
    if (['rearBumper','tailCasing','tailBar','stopLight','modelBadge','valance','rearLetters','reflector'].includes(id))
      return [.78, .12, 0]
    if (['deck','deckSlats','stopCenter','spoiler','spoilerArm'].includes(id)) return [.52, .72, 0]
    if (['quarter','fuelFlap'].includes(id)) return [.28, .44, side*.41]
    if (['fender','lampLens','lampHousing','lampBezel','projector','projectorCup','dayLight','dayLightCup'].includes(id))
      return [-.27, .47, side*.34]
    if (id==='sill') return [0,-.09,side*.34]
    if (id==='underCover') return [0,-.42,0]
    if (u.sys==='engine') return [.2,.12,0]
    if (u.sys==='cabin') return [0,.12,0]
    return [0,0,0]
  }

  window.plate = ({mode, direction, width, height, spread=1, exposure=1.1, fov=23, padding=.046}) => {
    const exploded = mode === 'expanded'
    const show = mode === 'show'
    renderer.setSize(width,height)
    renderer.toneMappingExposure = exposure
    model.animate(state(null, 0, {lights:show}))
    for (const u of model.units) {
      if (exploded) u.g.position.addScaledVector(V(...delta(u)),spread)
      const cover = u.outer || u.shell || ['frunk','liner','floor','gasTank'].includes(u.id)
      u.g.visible = !show || u.outer || (vehicle==='p' ? onWheel.has(u.id) : u.exposed || u.interior || u.lining || false)
      for (const m of u.parts) {
        m.material = mode==='cut' && cover ? (u.outer && u.motion!=='wheel' ? ghost : liner) : m.userData.mat
      }
    }
    scene.updateMatrixWorld(true)
    const camera = new T.PerspectiveCamera(fov, width/height, .03, 120)
    const dir = V(...direction).normalize()
    const center = V(0, exploded? .79 : .64, 0)
    let distance = 10
    // Fit projected model vertices, rather than the loose corners of an AABB.
    const points = [], tmp = V()
    model.root.traverseVisible(o=>{
      if (!o.isMesh) return
      const position = o.geometry.attributes.position
      for (let i=0; i<position.count; i+=Math.max(1,Math.floor(position.count/1200)))
        points.push(tmp.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld).clone())
    })
    for (let pass=0;pass<4;pass++) {
      camera.position.copy(center).addScaledVector(dir,distance)
      camera.lookAt(center)
      camera.updateMatrixWorld()
      const box = new T.Box3()
      for (const v of points) box.expandByPoint(tmp.copy(v).project(camera))
      const mid = box.getCenter(V())
      const factor = Math.tan(fov*Math.PI/360)*distance
      center.add(V(mid.x*camera.aspect*factor, mid.y*factor,0).applyQuaternion(camera.quaternion))
      const {x,y} = box.getSize(V())
      distance *= Math.max(x,y)/2/(1-padding)
    }
    renderer.render(scene,camera)
    // A few unreferenced vertices sit outside the F90 body. Use the visible
    // silhouette to align both cars to the same baseline and framing.
    if (show) {
      const gl=renderer.getContext()
      const pixels=new Uint8Array(width*height*4)
      gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      let left=width,right=0,bottom=height,top=0
      for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
        if (pixels[(y*width+x)*4+3]<72) continue
        left=Math.min(x,left); right=Math.max(x,right)
        bottom=Math.min(y,bottom); top=Math.max(y,top)
      }
      if (left>=right || bottom>=top) throw new Error('Empty showroom view')
      const scale=Math.max((right-left)/(width*.96),(top-bottom)/(height*.94))
      const w=width*scale, h=height*scale
      camera.setViewOffset(width,height,(left+right-w)*.5,height-bottom-h*.97,w,h)
      renderer.render(scene,camera)
    }
    return renderer.domElement.toDataURL('image/webp',mode==='cut'?.88:.93)
  }
}
