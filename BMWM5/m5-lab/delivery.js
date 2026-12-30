import {files} from './model-files.js'

const first='m5-start.bin', wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const urlFor=file=>new URL('./'+file+'?v='+files[file].version,location.href).href
const megabytes=n=>(n/1e6).toFixed(2)
function status(label,done,total){
 const el=document.getElementById('load')
 if(!el||el.hidden)return
 el.querySelector('span').textContent=label
 const bar=el.querySelector('progress')
 if(total){
  bar.value=100*done/total
  el.querySelector('small').textContent=Math.floor(bar.value)+'%　·　'+megabytes(done)+' / '+megabytes(total)+' MB'
 }else{
  bar.removeAttribute('value')
  el.querySelector('small').textContent='F90　/　4.4 L V8　/　M xDrive'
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
export async function download(file,report=()=>{}){
 const url=urlFor(file),total=files[file].bytes,bytes=new Uint8Array(total)
 let offset=0,stalls=0,interruptions=0
 const show=()=>report(file===first?'正在加载 BMW M5':'正在加载车身细节',offset,total)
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
  const c=await caches.open('pola-m5-shell')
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
  const c=await caches.open('pola-m5-shell')
  await c.put(urlFor(file),new Response(buf))
  for(const key of await c.keys()){
   if(key.url.split('?')[0]===urlFor(file).split('?')[0]&&key.url!==urlFor(file))await c.delete(key)
  }
 }catch{} // Private browsing or a full cache must not prevent rendering.
}
async function parse(loader,file,buffer,foreground=true){
 if(foreground)status('正在装配 BMW M5…')
 if(file===first){
  const stream=new Response(buffer).body.pipeThrough(new DecompressionStream('gzip'))
  buffer=await new Response(stream).arrayBuffer()
 }
 return loader.parseAsync(buffer,'')
}
export async function loadShell(loader,detail,automatic){
 const file=detail?'m5.glb':'m5-lite.glb'
 if(globalThis.m5Offline)return {scene:await parse(loader,file,globalThis.m5Offline.model(file))}
 const hit=await cached(file)
 if(hit)return {scene:await parse(loader,file,hit)}
 async function load(name,foreground){
  const data=await download(name,foreground?status:undefined)
  const result=await parse(loader,name,data,foreground)
  void remember(name,data)
  return result
 }
 if(automatic&&typeof DecompressionStream==='function'){
  try{
   const data=await cached(first)
   const scene=data?await parse(loader,first,data):await load(first,true)
   return {scene,upgrade:()=>load(file,false)}
  }catch{
   status('正在切换到完整模型…')
  }
 }
 return {scene:await load(file,true)}
}
