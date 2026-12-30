import {signal} from '../../AutoIndustry/assets/workshop-frame.js'
const original = 'https://porsche-911-lab.mesird.chatgpt.site/'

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
