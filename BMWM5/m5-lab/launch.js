(() => {
 const file=location.protocol==='file:',script=document.createElement('script')
 script.src=file?'./dist/workshop.js':'./app.js'
 script.type=file?'text/javascript':'module'
 script.onerror=()=>{
  document.getElementById('load').innerHTML='<strong>资源未加载完整</strong><p>'+(file?'请打开随附的 M5 单文件离线版，或通过本地网站访问。':'请刷新页面后重试。')+'</p>'
 }
 document.body.append(script)
})()
