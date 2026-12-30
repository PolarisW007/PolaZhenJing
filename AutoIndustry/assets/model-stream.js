// Start geometry delivery in parallel with Three.js. A warm target model
// bypasses the temporary one. Offline bundles never contact the network.
export function shellDelivery({files, prefix, label, subtitle, offline}){
 const cacheName='pola-'+prefix+'-shell', first=prefix+'-start.bin'
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 const urlFor=file=>new URL('./'+file+'?v='+files[file].version,location.href).href
 const megabytes=n=>(n/1e6).toFixed(2)
 function status(label,done,total){
  const el=document.getElementById('load')
  if(!el||el.hidden||!el.querySelector('progress'))return
  el.querySelector('span').textContent=label
  const bar=el.querySelector('progress')
  if(total){
   bar.value=100*done/total
   el.querySelector('small').textContent=Math.floor(bar.value)+'%　·　'+megabytes(done)+' / '+megabytes(total)+' MB'
  }else{
   bar.removeAttribute('value')
   el.querySelector('small').textContent=subtitle
  }
 }

 async function valid(file,buffer){
  if(buffer.byteLength!==files[file].bytes)return false
  if(!globalThis.crypto?.subtle)return true
  const hash=await crypto.subtle.digest('SHA-256',buffer)
  return Array.from(new Uint8Array(hash,0,8),b=>b.toString(16).padStart(2,'0')).join('')===files[file].version
 }

 // Keep the prefix when the connection breaks. A host that ignores Range may
 // return a fresh 200. In that case overwrite from byte zero, never concatenate.
 async function download(file,report=()=>{}){
  const url=urlFor(file),total=files[file].bytes,bytes=new Uint8Array(total)
  let offset=0,stalls=0,interruptions=0
  const show=()=>report(file===first?'正在加载 '+label:'正在加载车身细节',offset,total)
  show()
  while(offset<total){
   const previous=offset,control=new AbortController()
   let timer
   const heartbeat=()=>{clearTimeout(timer);timer=setTimeout(()=>control.abort(),18000)}
   try{
    heartbeat()
    const response=await fetch(url,{
     signal:control.signal,headers:offset?{Range:'bytes='+offset+'-'}:{},
     cache:interruptions?'no-store':'default'
    })
    if(response.status===206){
     const range=/^bytes (\d+)-(\d+)\/(\d+)$/.exec(response.headers.get('Content-Range')||'')
     if(!range||+range[1]!==offset||+range[3]!==total||+range[2]>=total){
      offset=0
      throw Error('模型分段版本不一致')
     }
    }else if(response.status===200)offset=0
    else throw Error('模型请求失败 '+response.status)
    const reader=response.body.getReader()
    while(true){
     const {done,value}=await reader.read()
     if(done)break
     heartbeat()
     if(offset+value.length>total){offset=0;throw Error('车身文件大小异常')}
     bytes.set(value,offset);offset+=value.length;show()
    }
    if(offset<total&&response.status!==206)throw Error('模型传输中断')
    if(offset===previous)throw Error('未收到模型数据')
    if(offset===total&&!await valid(file,bytes.buffer)){
     offset=0;throw Error('模型版本不匹配')
    }
   }catch(error){
    control.abort()
    if(offset===total)offset=0
    stalls=offset>previous?0:stalls+1
    if(++interruptions>12||stalls>=4)throw error
    report('连接中断，正在续传',offset,total)
    await wait(280*2**Math.min(stalls,3))
   }finally{clearTimeout(timer)}
  }
  return bytes.buffer
 }

 async function cached(file){
  try{
   const c=await caches.open(cacheName)
   const res=await c.match(urlFor(file))
   if(!res)return null
   const buf=await res.arrayBuffer()
   if(await valid(file,buf))return buf
   await c.delete(urlFor(file))
  }catch{}
  return null
 }
 async function remember(file,buf){
  try{
   const c=await caches.open(cacheName)
   await c.put(urlFor(file),new Response(buf))
   for(const key of await c.keys()){
    if(key.url.split('?')[0]===urlFor(file).split('?')[0]&&key.url!==urlFor(file))await c.delete(key)
   }
  }catch{} // Private browsing or a full cache must not prevent rendering.
 }
 async function parse(loader,file,buffer,foreground=true){
  if(foreground)status('正在装配 '+label+'…')
  if(file===first){
   const stream=new Response(buffer).body.pipeThrough(new DecompressionStream('gzip'))
   buffer=await new Response(stream).arrayBuffer()
  }
  return loader.parseAsync(buffer,'')
 }

 async function acquire(target,automatic){
  const hit=await cached(target)
  if(hit)return {file:target,buffer:hit}
  const file=automatic&&typeof DecompressionStream==='function'?first:target
  const buffer=file===first?await cached(first):null
  if(buffer)return {file,buffer}
  const data=await download(file,status)
  void remember(file,data)
  return {file,buffer:data}
 }

 const targetName=detail=>prefix+(detail?'.glb':'-lite.glb')
 let pending
 function prime(){
  if(offline||pending)return
  const quality=new URLSearchParams(location.hash.slice(1)).get('quality')
  const manual=quality==='fine'||quality==='lite'
  const small=matchMedia('(pointer:coarse), (max-width:850px)').matches||(navigator.deviceMemory||8)<=4
  const target=targetName(manual?quality==='fine':!small)
  const promise=acquire(target,!manual)
  // Loading the renderer can take longer than a failed request.
  promise.catch(()=>{})
  pending={target,automatic:!manual,promise}
 }
 async function loadShell(loader,detail,automatic){
  const target=targetName(detail)
  if(offline)return {scene:await parse(loader,target,offline.model(target))}
  const task=pending&&pending.target===target&&pending.automatic===automatic
   ?pending.promise:acquire(target,automatic)
  pending=null
  async function full(foreground){
   const buffer=await download(target,foreground?status:undefined)
   const gltf=await parse(loader,target,buffer,foreground)
   void remember(target,buffer)
   return gltf
  }
  try{
   const {file,buffer}=await task
   const scene=await parse(loader,file,buffer)
   return {scene,upgrade:file===first?()=>full(false):undefined}
  }catch(error){
   if(!automatic||typeof DecompressionStream!=='function')throw error
   status('正在切换到完整模型…')
   return {scene:await full(true)}
  }
 }
 return {prime,loadShell,download}
}
