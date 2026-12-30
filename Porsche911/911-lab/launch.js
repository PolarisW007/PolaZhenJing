// A normal HTTP visit only loads the requested model. Local files use an optional
// classic script because browsers cannot fetch ES modules or GLBs from file: URLs.
(() => {
  const file = location.protocol === 'file:'
  const script = document.createElement('script')
  script.src = file ? './dist/workshop.js' : './app.js'
  script.type = file ? 'text/javascript' : 'module'
  script.onerror = () => {
    const explanation = file ? '本地离线包尚未准备好。' : '工坊资源未能载入。'
    document.getElementById('load').innerHTML = '<strong>' + explanation + '</strong>' +
      '<a class="loading-help" href="https://porsche-911-lab.mesird.chatgpt.site/" target="_blank" rel="noopener noreferrer">打开工坊原站 ↗</a>' +
      '<a class="loading-help" href="../index.html#book-catalog" target="_top">先看章节目录</a>'
  }
  document.body.append(script)
})()
