(() => {
 const file=location.protocol==='file:',script=document.createElement('script')
 script.src=file?'./dist/workshop.js':'./app.js'
 script.type=file?'text/javascript':'module'
 script.onerror=()=>{
  document.getElementById('load').innerHTML='<strong>资源未加载完整</strong><p>'+(file?'请打开随附的 M5 单文件离线版，或通过本地网站访问。':'请刷新页面后重试。')+'</p>'
 }
  if (!file) {
    // Fetch the renderer and the selected shell concurrently.
    for (const name of ['three.core.min.js','three.module.min.js','GLTFLoader.js']) {
      const link = document.createElement('link')
      link.rel = 'modulepreload'
      link.href = './vendor/' + name
      document.head.append(link)
    }
    import('./delivery.js').then(module => module.prime()).catch(() => {})
  }
 document.body.append(script)
})()
