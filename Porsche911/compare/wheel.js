import * as T from 'three'
import {OrbitControls} from '../911-lab/vendor/OrbitControls.js'

const colors = {
  rim_white:0xe1e5ed, rim_black_glossy:0x383d47, rims:0xbcc6cf, brakes1:0x848991,
  brake_disc:0x9ea2a2, yellow_brakes:0xe3a020, red:0xd92e12, chrome_medium:0xc9cfd9,
  silver:0xdfdfe3, silver_d:0xa1a9b4, black_medium_matte:0x494c54
}
const offsets = {caliper:-1.02, disc:-.50, rim:.11, tire:1.06}

export async function unpack(encoded) {
  const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0))
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const buffer = await new Response(stream).arrayBuffer()
  const headerSize = new DataView(buffer).getUint32(0, true)
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, headerSize)))
  let pos = 4 + headerSize
  return header.map(([group, material, count, indices]) => {
    const raw = new Int16Array(buffer.slice(pos, pos += count * 12))
    const index = new Uint16Array(buffer.slice(pos, pos += indices * 2))
    const values = Float32Array.from(raw, (x, i) => x / (i % 6 < 3 ? 50000 : 32767))
    return {group, material, values, index}
  })
}

export function createViewer(stage) {
  const renderer = new T.WebGLRenderer({alpha:true, antialias:true, powerPreference:'low-power'})
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  stage.replaceChildren(renderer.domElement)
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-1,1,1,-1,.02,20)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enablePan = false
  controls.minZoom = .55
  controls.maxZoom = 5
  scene.add(new T.HemisphereLight(0xf1f6ff,0x8c8682,1.65))
  for (const [x,y,z,color,intensity] of [[4,6,5,0xfff6df,2.25],[1,3,-3,0xbad9ff,3.4],[-4,1,1,0xecf2ff,1.22],[4,-2,-1,0xffefd6,.65]]) {
    const light = new T.DirectionalLight(color, intensity)
    light.position.set(x,y,z)
    scene.add(light)
  }
  const groups = {}
  for (const name of Object.keys(offsets)) {
    groups[name] = new T.Group()
    scene.add(groups[name])
  }
  let piece = 'all', amount = 100
  const render = () => renderer.render(scene, camera)
  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight
    if (!w || !h) return
    const ratio = w / h
    const half = piece === 'all' ? Math.max(.51, (.58 + .85 * amount/100) / ratio) : Math.max(.51,.54/ratio)
    camera.left = -half * ratio
    camera.right = half * ratio
    camera.top = half
    camera.bottom = -half
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    render()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(stage)
  controls.addEventListener('change', render)
  const keyboard = event => {
    const dir = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[event.key]
    if (dir) {
      const view = new T.Spherical().setFromVector3(camera.position)
      if (['ArrowLeft','ArrowRight'].includes(event.key)) view.theta += dir * .14
      else view.phi += dir * .14
      camera.position.setFromSpherical(view.makeSafe())
    } else if (['+','=','-'].includes(event.key)) {
      camera.zoom = T.MathUtils.clamp(camera.zoom * (event.key === '-' ? .85 : 1/.85), controls.minZoom, controls.maxZoom)
      camera.updateProjectionMatrix()
    } else return
    event.preventDefault()
    controls.update()
    render()
  }
  stage.addEventListener('keydown', keyboard)
  function clear() {
    for (const parent of Object.values(groups)) {
      for (const child of parent.children) {
        child.geometry.dispose()
        child.material.dispose()
      }
      parent.clear()
    }
  }
  function mount(data) {
    clear()
    for (const {group,material,values,index} of data) {
      const geo = new T.BufferGeometry(), v = new T.InterleavedBuffer(values,6)
      geo.setAttribute('position', new T.InterleavedBufferAttribute(v,3,0))
      geo.setAttribute('normal', new T.InterleavedBufferAttribute(v,3,3))
      geo.setIndex(new T.BufferAttribute(index,1))
      const rubber = group === 'tire'
      const mat = new T.MeshStandardMaterial({
        color:rubber ? 0x33363b : colors[material] || 0x34373d,
        metalness:rubber ? .02 : .43, roughness:rubber ? .68 : .34, side:T.DoubleSide
      })
      groups[group].add(new T.Mesh(geo,mat))
    }
  }
  function spread(value) {
    amount = value
    for (const [name,node] of Object.entries(groups)) node.position.x = offsets[name] * amount / 100
    resize()
  }
  function focus(key, value) {
    piece = key
    for (const [name, node] of Object.entries(groups)) {
      node.visible = piece === 'all' || name === piece
      node.position.set(0,0,0)
      node.scale.setScalar(1)
      if (name === piece) {
        const bounds = new T.Box3().setFromObject(node, true)
        const scale = .76 / Math.max(...bounds.getSize(new T.Vector3()).toArray())
        node.scale.setScalar(scale)
        bounds.getCenter(node.position).multiplyScalar(-scale)
      }
    }
    if (piece === 'all' && value > 0) camera.position.set(2.35,1.14,4.45)
    else camera.position.set(4.5,1.23,2.1)
    camera.zoom = 1
    controls.update()
    if (piece === 'all') spread(value)
    else resize()
  }
  function dispose() {
    observer.disconnect()
    stage.removeEventListener('keydown', keyboard)
    controls.dispose()
    clear()
    renderer.dispose()
    renderer.forceContextLoss()
    renderer.domElement.remove()
  }
  return {mount, focus, spread, dispose}
}
