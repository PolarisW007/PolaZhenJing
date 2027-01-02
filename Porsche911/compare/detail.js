(() => {
  'use strict'
  const root = document.getElementById('compare')
  const one = selector => root.querySelector(selector)
  const all = selector => Array.from(root.querySelectorAll(selector))
  const group = (key, value) => all('[data-' + key + ']').forEach(button =>
    button.setAttribute('aria-pressed', button.dataset[key] === value))
  const cards = all('[data-car]')
  const photo = one('#detail-photo'), viewer = one('#detail-viewer')
  let index = 0

  function showPhoto(i) {
    index = (i + cards.length) % cards.length
    const source = cards[index].querySelector('img')
    one('#detail-name').textContent = source.alt
    photo.querySelector('img').src = source.src
    if (!photo.open) photo.showModal()
  }
  cards.forEach((button, i) => button.onclick = () => showPhoto(i))
  one('[data-prev]').onclick = () => showPhoto(index - 1)
  one('[data-next]').onclick = () => showPhoto(index + 1)
  photo.onkeydown = event => {
    if (event.key === 'ArrowLeft') showPhoto(index - 1)
    if (event.key === 'ArrowRight') showPhoto(index + 1)
  }
  all('[data-close]').forEach(button => button.onclick = () => button.closest('dialog').close())
  all('[data-angle]').forEach(button => button.onclick = () => {
    const angle = button.dataset.angle
    group('angle', angle)
    for (const card of cards) card.querySelector('img').src = 'compare/' + card.dataset.car + '-' + angle + '.webp'
    all('[data-caption]').forEach(node => node.hidden = node.dataset.caption !== angle)
  })

  const range = one('input'), stage = one('.wheel-canvas')
  const data = globalThis.polaWheelData = Object.create(null)
  const scripts = new Map()
  let wheel, version = 0, name
  function load(file) {
    if (!scripts.has(file)) scripts.set(file, new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = file
      script.onload = resolve
      script.onerror = () => {scripts.delete(file); reject(new Error(file))}
      document.head.append(script)
    }))
    return scripts.get(file)
  }
  function runtime() {
    return location.protocol === 'file:'
      ? load('911-lab/dist/wheel.js').then(() => globalThis.polaWheel)
      : import('./wheel.js')
  }
  function select(piece) {
    group('piece', piece)
    all('[data-info]').forEach(node => node.hidden = node.dataset.info !== piece)
    range.disabled = piece !== 'all'
    one('output').textContent = range.disabled ? '—' : range.value + '%'
    wheel.focus(piece, Number(range.value))
  }
  async function openWheel(sample, reset = false) {
    const id = ++version
    name = sample
    if (!viewer.open) viewer.showModal()
    group('sample', sample)
    one('[data-failed]').hidden = stage.hidden = true
    one('[data-wait]').hidden = false
    all('[data-piece], [data-reset], [data-fit], input').forEach(b => b.disabled = true)
    try {
      const [lib] = await Promise.all([runtime(), load('compare/' + sample + '-wheel.js')])
      if (!lib || !data[sample]) throw new Error('Missing wheel')
      const mesh = await lib.unpack(data[sample])
      if (id !== version) return
      stage.hidden = false
      if (!wheel) wheel = lib.createViewer(stage)
      wheel.mount(mesh)
      all('[data-piece], [data-reset], [data-fit]').forEach(b => b.disabled = false)
      if (reset) range.value = '100'
      select(reset ? 'all' : one('[data-piece][aria-pressed=true]').dataset.piece)
    } catch {
      if (id !== version) return
      stage.hidden = true
      one('[data-failed] img').src = 'compare/' + sample + '-separate.webp'
      one('[data-failed]').hidden = false
    } finally {
      if (id === version) one('[data-wait]').hidden = true
    }
  }
  viewer.onclose = () => { ++version; wheel?.dispose(); wheel = null }
  all('[data-load]').forEach(button => button.onclick = () => openWheel(button.dataset.load, true))
  all('[data-sample]').forEach(button => button.onclick = () => openWheel(button.dataset.sample))
  all('[data-piece]').forEach(button => button.onclick = () => select(button.dataset.piece))
  one('[data-retry]').onclick = () => openWheel(name, true)
  range.oninput = () => {
    one('output').textContent = range.value + '%'
    wheel.spread(Number(range.value))
  }
  one('[data-fit]').onclick = () => { range.value = '0'; select('all') }
  one('[data-reset]').onclick = () => { range.value = '100'; select('all') }
})()
