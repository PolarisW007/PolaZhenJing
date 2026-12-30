// Only the same-origin book can access frameElement. The lab also works as a standalone page.
const host = window.frameElement?.matches('iframe[data-workshop]') ? window.frameElement : null
const fileBook = location.protocol === 'file:' && window.parent !== window &&
  new URLSearchParams(location.search).get('book') === '1'


export function signal(type, detail) {
  if (fileBook) window.parent.postMessage({ type, detail }, '*')
  else host?.dispatchEvent(new CustomEvent(type, { detail }))
}

export function notifyReader(params, scene, system, part) {
  signal('lab:state', { hash: params.toString(), scene, system, part })
}

export function connectReader(openScene, openSystem) {
  if (!host && !fileBook) return
  const root = document.documentElement
  function syncView({ large, offscreen }) {
    root.classList.toggle('inline-book', !large)
    root.toggleAttribute('data-offscreen', !!offscreen)
  }
  syncView({ large: host?.hasAttribute('data-large'), offscreen: host?.hasAttribute('data-offscreen') })
  if (fileBook) window.addEventListener('message', event => {
    if (event.source !== window.parent || !['null', 'file://'].includes(event.origin)) return
    const { type, detail } = event.data || {}
    if (type === 'book:view' && typeof detail?.large === 'boolean') syncView(detail)
    if (type === 'book:system' && typeof detail === 'string') openSystem(detail)
    if (type === 'book:lesson' && typeof detail === 'string') openScene(detail)
  })
  window.addEventListener('book:view', event => syncView(event.detail))
  window.addEventListener('book:system', event => openSystem(event.detail))
  window.addEventListener('book:lesson', event => openScene(event.detail))
  const modal = document.querySelector('#modal')
  new MutationObserver(() => {
    if (modal.open) signal('lab:dialog')
  }).observe(modal, { attributes: true, attributeFilter: ['open'] })
  // OrbitControls normally consumes every wheel event, including a reader scrolling past.
  document.querySelector('#webgl canvas').addEventListener('wheel', event => {
    if (root.classList.contains('inline-book') && !event.ctrlKey && !event.metaKey) {
      event.stopImmediatePropagation()
    }
  }, { capture: true, passive: true })
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || root.classList.contains('inline-book') ||
        document.querySelector('dialog[open], body.drawer, body.expanded, #extra:not([hidden]), #paintPanel:not([hidden])')) return
    event.stopImmediatePropagation()
    signal('lab:close')
  }, true)
}
