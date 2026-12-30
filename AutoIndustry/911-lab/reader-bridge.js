// Only the same-origin book can access frameElement. The lab also works as a standalone page.
const host = window.frameElement?.matches('iframe[data-workshop]') ? window.frameElement : null
const fileBook = location.protocol === 'file:' && window.parent !== window &&
  new URLSearchParams(location.search).get('book') === '1'
const original = 'https://porsche-911-lab.mesird.chatgpt.site/'

function signal(type, detail) {
  if (fileBook) window.parent.postMessage({ type, detail }, '*')
  else host?.dispatchEvent(new CustomEvent(type, { detail }))
}

export function notifyReader(params, scene, system, part) {
  signal('lab:state', { hash: params.toString(), scene, system, part })
}

export function connectReader(openScene) {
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
    if (type === 'book:lesson' && typeof detail === 'string') openScene(detail)
  })
  window.addEventListener('book:view', event => syncView(event.detail))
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
        document.querySelector('dialog[open], body.drawer, body.expanded, #extra:not([hidden])')) return
    event.stopImmediatePropagation()
    signal('lab:close')
  }, true)
}

export function sourceNote(modal) {
  const note = document.createElement('p')
  const link = document.createElement('a')
  link.href = original
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.textContent = '《拆开 911 · 保时捷互动工坊》'
  note.append('工坊原作与交互设计见', link, '。此版接入 PolaZhenjing 图解，增加章节联动与内嵌阅读操作。')
  modal.querySelector('.guide')?.append(note)
}

export function showLoadFailure(load) {
  load.innerHTML = '<strong>三维模型暂时无法打开</strong>' +
    '<span class="load-error">请检查网络和浏览器的 WebGL 2 支持，或尝试轻量模型。</span>' +
    '<div class="load-actions"><button class="primary">重新加载</button><button>使用轻量模型</button></div>' +
    '<a class="loading-help" href="../index.html#book-catalog" target="_top">继续阅读图解</a>'
  const [retry, lite] = load.querySelectorAll('button')
  retry.onclick = () => location.reload()
  lite.onclick = () => {
    const params = new URLSearchParams(location.hash.slice(1))
    params.set('quality', 'lite')
    history.replaceState(null, '', '#' + params)
    location.reload()
  }
  signal('lab:error')
}
