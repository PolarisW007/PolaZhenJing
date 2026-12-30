import * as T from 'three'
const clip=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const profiles={
 coast:['victoria_sunset',.806,1.13,0xffe6c0,2.28,[-3.5,3,-4.2],.64],
 night:['shanghai_bund',.725,.73,0xb9d9ff,1.16,[-3,3.5,4.8],.43],
 rough:['sunny_country_road',.703,.93,0xfff4db,2.27,[3,5,-2],.81]
}
export function outdoor(ui){
 return !ui.id&&!ui.sys&&ui.view!=='under'&&ui.mode==='whole'&&!ui.cut&&ui.env!=='studio'&&(!ui.scene||ui.scene==='lights'||ui.scene==='seat'||ui.scene==='bump'&&ui.locate)
}
export function isBumpy(ui){return ui.scene==='bump'||ui.env==='rough'&&!ui.road&&!ui.scene&&!ui.sys&&!ui.id&&ui.mode!=='explode'&&ui.view!=='under'}
export function ride(s,ui){
 if(!isBumpy(ui))return
 // Wheel travel relative to the sprung body. A half-cosine bump travels by each axle.
 const c=(ui.scene==='bump'?ui.progress:ui.course)*8-4,A=ui.bumpHeight||.08
 const h=x=>Math.abs(x)<.47?A*(1+Math.cos(x*Math.PI/.47))*.5:0
 const body=x=>A*(.4*Math.exp(-(((x-.23)/.52)**2))-.117*Math.exp(-(((x-.928)/.395)**2))+.025*Math.exp(-(((x-1.541)/.48)**2)))
 const front=body(c+1.225),rear=body(c-1.225)
 s.heave=(front+rear)*.5;s.pitch=Math.atan((rear-front)/2.45)
 s.lift=(f,d)=>f?h(c+1.225)-front:h(c-1.225)-rear
 s.bump=c;s.wheel=(c+4)/.3582;s.spin=f=>(c+4)/(f?.33975:.3582);s.running=true
}
const uniforms={sky:null,asphalt:null,rotation:0,night:0,sun:0,light:0,stop:0,turn:0,shift:0,rough:0}
const coord=`
 uniform sampler2D sky;
 uniform float rotation,night,sun;
 const float PI=3.14159265359;
 vec2 uvSky(vec3 d){
  d=normalize(d);
  return vec2(atan(d.z,d.x)/(2.*PI)+rotation,asin(clamp(d.y,-1.,1.))/PI+.5);
 }
 vec3 sceneColor(vec3 dir){
  vec2 point=uvSky(dir);
  point.y+=night*.009;
  vec3 col=texture2D(sky,point,night*.78).rgb;
  col*=mix(vec3(1.0,.986,.96),vec3(1.13,1.04,.99),sun);
  return col*mix(vec3(.88,.89,.93),vec3(.42,.56,.85),night);
 }`
const vertex=`
 varying vec3 wp;
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  wp=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`
const skyFs=coord+`
 varying vec3 wp;
 void main(){
  vec3 d=wp-cameraPosition;
  vec3 color=sceneColor(d);
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
 }`
const roadFs=coord+`
 varying vec3 wp;
 uniform sampler2D asphalt;
 uniform float light,stop,turn,shift,rough;
 float sq(float x){return x*x;}
 float pool(float x,float z,float strength){
  float len=max(.02,-x-1.86);
  float w=.39+len*(.25+.09*strength);
  return exp(-sq(z/w))*smoothstep(.10,.87,len)*(1.-smoothstep(3.6+strength*3.,11.+strength*7.,len))/(1.+len*.157);
 }
 void main(){
  vec3 d=normalize(wp-cameraPosition);
  float x=wp.x,z=wp.z;
  float m=texture2D(asphalt,vec2(x-shift,z)/3.).g;
  float n=texture2D(asphalt,vec2(z,x-shift)*.1722).r;
  float grit=clamp(m*3.5+.27,.25,1.47);
  vec3 base=mix(vec3(.180,.176,.173),vec3(.214,.187,.156),sun);
  base=mix(base,vec3(.022,.034,.063),night);
  vec3 ray=vec3(d.x,-d.y,d.z);
  vec2 tc=uvSky(ray);
  tc.y=.5+(tc.y-.5)*.57+(m-.15)*.045;
  tc.x+=(n-.13)*.015;
  vec3 glint=texture2D(sky,tc,2.75).rgb;
  float fres=pow(clamp(1.+d.y,0.,1.),3.);
  float rain=clamp(.28+1.9*(n-.1)+.11*sin((x-shift)*2.+z),.16,.83);
  float edge=1.-smoothstep(.031,.046,abs(abs(z)-2.48));
  float dash=(1.-smoothstep(.053,.065,abs(z+2.25)))*step(.58,fract((x-shift)/4.));
  vec3 paint=mix(vec3(.83,.77,.62),vec3(.10,.12,.157),night);
  vec3 color=mix(base,paint,.59*max(edge,dash))*grit;
  color+=glint*(.025+fres*.085+night*(.17+fres*.62)*rain);
  float lightScale=(.21+.79*night)*min(1.,light);
  float wash=pool(x,z-.659,light-1.)+pool(x,z+.659,light-1.);
  color+=lightScale*wash*grit*vec3(.675,.853,1.)*(1.+step(1.5,light)*.72);
  float r=smoothstep(1.88,2.49,x)*exp(-max(0.,x-2.36)*.85);
  float red=r*(.36*exp(-sq(z/1.14))+exp(-sq((abs(z)-.667)/.416)));
  color+=red*vec3(1.,.009,.005)*grit*(.14*lightScale+stop*(.16+.84*night));
  color+=r*turn*night*vec3(.91,.24,.022)*exp(-sq((z-.7)/.41));
  float radius=length(vec2(x*.72,z));
  float rim=1.-smoothstep(mix(4.1,14.2,night),mix(7.9,23.,night),radius);
  color=mix(sceneColor(d),color,rim);
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
 }`
function soft(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [x,v] of [[0,1],[.08,.88],[.22,.38],[.52,.10],[1,0]])grad.addColorStop(x,'rgba(255,255,255,'+v+')')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(canvas)
}
function makeBump(){
 const pts=[],colors=[],indices=[]
 for(let i=0;i<=32;i++){
  let x=(i/32-.5)*.94,y=.5+.5*Math.cos(Math.PI*x/.47)
  for(let j=0;j<18;j++){
   let a=(j-9)*.244,c=new T.Color(j%2?0xf9b62d:0x292d32)
   const v=pts.length/3
   pts.push(x,y,a,x,y,a+.244);colors.push(...c.toArray(),...c.toArray())
   if(i<32)indices.push(v,v+1,v+36,v+36,v+1,v+37)
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals()
 const b=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.83,side:T.DoubleSide}));b.receiveShadow=true;return b
}
function panorama(texture,r,pm,small){
 // Use one reduced radiance map for materials. Full resolution is reserved for the backdrop.
 const w=small?512:1024,h=w/2,canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d');ctx.translate(0,h);ctx.scale(1,-1);ctx.drawImage(texture.image,0,0,w,h)
 const px=ctx.getImageData(0,0,w,h).data,buf=new Uint16Array(w*h*4),lut=[]
 for(let j=0;j<256;j++){const v=Math.pow(j/255,2.2);lut.push(T.DataUtils.toHalfFloat(v*(1+4*v**10)))}
 for(let i=0;i<buf.length;i+=4){buf[i]=lut[px[i]];buf[i+1]=lut[px[i+1]];buf[i+2]=lut[px[i+2]];buf[i+3]=15360}
 const t=new T.DataTexture(buf,w,h,T.RGBAFormat,T.HalfFloatType);t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true
 const target=pm.fromEquirectangular(t);t.dispose();return target
}
export function world(r,sc,ui,model,cam,mark,small){
 const studioMap=sc.environment,lamps=sc.children.filter(o=>o.isLight)
 const old=lamps.map(l=>({pos:l.position.clone(),pow:l.intensity,color:l.color.clone()}))
 const key=lamps[1],shadow=key.shadow
 shadow.mapSize.setScalar(small?512:1024)
 Object.assign(shadow.camera,{left:-3.45,right:3.45,top:3.45,bottom:-3.45,near:.05,far:16});shadow.camera.updateProjectionMatrix()
 shadow.bias=-.00028;shadow.normalBias=.008;shadow.radius=2.35
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.shadowMap.autoUpdate=false;key.castShadow=true
 const casts=new Set('hood roof chin frontBumper rearBumper underCover deck spoiler door fender quarter sill mirror tire rim frontRail rockerRail pillar fuelFlap rearFrame dash seatBase'.split(' '))
 for(const u of model.units)for(const m of u.parts){
  m.castShadow=casts.has(u.id)
  m.receiveShadow=u.outer&&u.id!=='lampLens'&&!m.material.transparent
 }
 const shadows=new T.Mesh(new T.PlaneGeometry(18,14),new T.ShadowMaterial({opacity:.19,depthWrite:false}))
 shadows.rotation.x=-Math.PI/2;shadows.position.y=-.002;shadows.receiveShadow=true;shadows.renderOrder=-1;sc.add(shadows)
 const U=Object.fromEntries(Object.entries(uniforms).map(([key,value])=>[key,{value}]))
 const layer=new T.Group();sc.add(layer);layer.visible=false
 const sky=new T.Mesh(new T.SphereGeometry(62,48,32),new T.ShaderMaterial({uniforms:U,vertexShader:vertex,fragmentShader:skyFs,side:T.BackSide,depthWrite:false,toneMapped:false}))
 sky.renderOrder=-20;layer.add(sky)
 const road=new T.Mesh(new T.PlaneGeometry(90,90),new T.ShaderMaterial({uniforms:U,vertexShader:vertex,fragmentShader:roadFs,toneMapped:false}))
 road.rotation.x=-Math.PI/2;road.position.y=-.005;road.renderOrder=-10;layer.add(road)
 const bump=makeBump();layer.add(bump)
 const halo=soft(),flares=[],up=new T.Vector3(0,0,1)
 for(const id of ['projector','stopLight','stopCenter','frontSignal']){
  for(const u of model.by[id]?.units||[]){
   const front=id==='projector'||id==='frontSignal',side=u.side||Math.sign(u.c.z)
   const origin=u.c.clone();origin.x+=front?-.063:.045;origin.y+=front?.026:0
   if(id==='stopLight')origin.z=side*.669
   if(id==='stopCenter')origin.x+=.049
   const mat=new T.SpriteMaterial({map:halo,color:front?id==='projector'?0xd8efff:0xff9527:0xff1513,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
   const sprite=new T.Sprite(mat);sprite.position.copy(origin);sprite.renderOrder=60;sc.add(sprite)
   flares.push({sprite,mat,u,front,side,id,origin})
  }
 }
 const pm=new T.PMREMGenerator(r),loader=new T.TextureLoader()
 const maps=new Map(),pending=new Set()
 const suffix=small?'-sm.jpg':'.jpg'
 const texture=name=>loader.loadAsync(globalThis.pola911Offline?.maps[name+suffix] || './maps/'+name+suffix)
 let active='',last='',stamp='',lastshadow=0,asphalt=null
 function load(k){
  if(pending.has(k))return;pending.add(k)
  if(!asphalt)asphalt=texture('asphalt').then(t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=small?2:4;return t})
  Promise.all([texture(profiles[k][0]),asphalt]).then(([t,a])=>{
   t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping
   const cube=panorama(t,r,pm,small)
   maps.set(k,{sky:t,cube,asphalt:a})
   for(const key of maps.keys())if(maps.size>(small?1:2)&&key!==k&&key!==last&&key!==active){
    let item=maps.get(key);item.sky.dispose();item.cube.dispose();maps.delete(key);pending.delete(key)
   }
   mark()
  }).catch(e=>{console.warn('全景资源加载失败',e);document.querySelector('#space').classList.remove('panowait');pending.delete(k);if(k===last)ui.env='studio';mark()})
 }
 function apply(k){
  active=k
  const plan=profiles[k],night=k==='night'
  for(let j=0;j<lamps.length;j++){
   const m=lamps[j];m.position.copy(old[j].pos);m.color.copy(old[j].color);m.intensity=old[j].pow
  }
  sc.environmentRotation.set(0,0,0)
  sc.environment=studioMap;sc.environmentIntensity=.86
  shadows.material.opacity=.155
  r.toneMappingExposure=1.04
  if(plan){
   const [tex,angle,env,color,pow,xyz,skyLevel]=plan,a=maps.get(k)
   key.position.set(...xyz);key.color.set(color);key.intensity=pow
   lamps[0].intensity=skyLevel;lamps[2].intensity=night?1.02:.83;lamps[3].intensity=night?.09:.15
   if(night){lamps[2].position.set(2,3,-3);lamps[2].color.set(0xffc490)}
   sc.environment=a.cube.texture;sc.environmentRotation.y=-(angle-.5)*Math.PI*2;sc.environmentIntensity=env
   shadows.material.opacity=night?.37:k==='coast'?.38:.52
   r.toneMappingExposure=night?1.105:1.06
   for(let [name,v] of Object.entries({sky:a.sky,asphalt:a.asphalt,rotation:angle,sun:+(k==='coast'),night:+night,rough:+(k==='rough')}))U[name].value=v
  }
  layer.visible=!!plan;stamp=''
 }
 function step(s){
  const k=outdoor(ui)?ui.env:'studio'
  if(k!==last){last=k;if(k!=='studio'&&!maps.has(k))load(k)}
  if(small&&maps.size>1&&maps.has(k)){
   for(const [name,obj] of maps)if(name!==k&&name!==active){obj.sky.dispose();obj.cube.dispose();maps.delete(name);pending.delete(name)}
  }
  const ready=k==='studio'||maps.has(k)
  if(active!==(ready?k:'studio'))apply(ready?k:'studio')
  const space=document.getElementById('space')
  space.classList.toggle('panowait',!ready);space.classList.toggle('panoready',layer.visible)
  const ext=layer.visible,night=active==='night',rough=s.bump!=null
  const whole=!ui.sys&&!ui.id&&ui.mode==='whole'&&!ui.cut&&ui.view!=='under'&&(!ui.scene||['open','aero','lights','seat'].includes(ui.scene)||ui.scene==='bump'&&ui.locate)
  shadows.visible=whole&&!ui.skeleton&&ui.view!=='seat'&&!(ui.scene==='open'&&ui.progress>=2/3)
  const newStamp=[whole,!!s.spread,ui.skeleton,ui.view,ui.mode,ui.id,ui.sys,ui.scene,ui.removed.size,!!s.door,!!s.hood,!!s.trunk,!!s.spoiler].join()
  if(stamp!==newStamp||(rough||s.door>0&&s.door<1||s.hood>0&&s.hood<1)&&s.time!==lastshadow){
   stamp=newStamp;lastshadow=s.time;r.shadowMap.needsUpdate=true
  }
  if(ext){
   U.light.value=s.lights?(ui.high?2:1):0;U.stop.value=s.brake;U.turn.value=+(s.signal&&s.time%1<.52)
   U.shift.value=rough?s.bump:ui.road?ui.road.w*.3582:0
   bump.visible=rough;bump.scale.y=ui.bumpHeight||.08;bump.position.x=s.bump||0
   sky.position.copy(cam.position)
  }
  for(const {sprite,mat,u,id,front,side,origin} of flares){
   const stop=id==='stopLight'||id==='stopCenter'
   const on=stop?(s.brake>.05?1:id==='stopCenter'?0:s.lights?.47:0):id==='frontSignal'?+(s.signal&&side>0&&s.time%1<.52):+s.lights
   sprite.visible=whole&&!!on&&u.g.visible&&ui.view!=='seat'&&(!s.trunk||id!=='stopCenter')
   if(!sprite.visible)continue
   const v=cam.position.clone().sub(origin).normalize()
   const facing=clip((front?-v.x:v.x)*1.6+.08)
   const visibleLens=front?clip((.525+side*v.z)/.31):1
   mat.opacity=on*facing*visibleLens*(night?1.32:.51)
   const scale=(front&&id==='projector'?(ui.high?.94:.74):id==='stopCenter'?.26:.44)*(night?1:.61)
   sprite.scale.set(scale,scale*(front?1:.54),1)
   sprite.position.copy(origin).applyAxisAngle(up,s.pitch||0).addScaledVector(v,.056)
   sprite.position.y+=s.heave||0
  }
 }
 return {step}
}
