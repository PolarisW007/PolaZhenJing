import {connectReader, notifyReader, signal} from '../../AutoIndustry/assets/workshop-frame.js'
import {comparison,videos,origin,launch,specs,press,museum,brakes,gearbox} from './reference.js'
import {firing,gears,pistonTravel} from './mechanics.js'
import {finishes,defaultPaint,finishFor} from './shell.js'
import {studio} from './studio.js'
import {systems,scenes,views,rearLessons} from './lessons.js'
import {ic,logo} from './icons.js'
function showLoadFailure(el){
 signal('lab:error')
 el.hidden=false
 el.innerHTML='<strong>三维模型未能载入</strong><p>请检查网络连接，并确认浏览器支持 WebGL 2。</p><button type="button" class="retry">换轻量模型重试</button>'
 el.querySelector('button').addEventListener('click',()=>{const h=new URLSearchParams(location.hash.slice(1));h.set('quality','lite');location.hash=h.toString();location.reload()})
}

const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const head=$('#head'),rail=$('#rail'),panel=$('#panel'),modal=$('#modal'),space=$('#space'),extra=$('#extra'),load=$('#load'),dock=$('#dock')
const ids=Object.keys(scenes),entries=Object.entries,els=Object.values
const worlds={studio:'展厅',coast:'海岸日落',night:'城市夜景',rough:'颠簸路'}
const autoSmall=matchMedia('(pointer:coarse), (max-width:850px)').matches||(navigator.deviceMemory||8)<=4
const initial=new URLSearchParams(location.hash.slice(1))
const chosenQuality=['lite','fine'].includes(initial.get('quality'))?initial.get('quality'):'auto'
const base={env:'studio',testBrake:false,bumpHeight:.08,high:false,course:.082,minimal:false,skeleton:false,id:null,sys:null,slot:0,scene:null,road:null,mode:'whole',view:'front',kit:false,group:false,solo:false,locate:false,auto:false,cut:false,gap:.68,loose:false,progress:0,rate:1,play:true,steer:null,gear:null,door:false,trunk:false,hood:false,flap:false,rearDoor:false,drive:null,singleCyl:false,oneTurbo:false,rearWheel:false,inputRpm:3000,rotors:false,window:false,lights:false,park:false}
const ui={...base,quality:chosenQuality,detail:chosenQuality==='lite'||chosenQuality==='auto'&&autoSmall?0:1,pins:true,removed:new Set(),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}
let stage,by={},parts=[],menu='',color=defaultPaint,historyStack=[],prevStep=-1,busy=false,timer,library='',saved=[],learned=[],question='',result=-1,mode=''
try{({saved=[],learned=[]}=JSON.parse(localStorage.getItem('bmw-m5-f90-v1')||'{}'))}catch{}
function save(){
 try{localStorage.setItem('bmw-m5-f90-v1',JSON.stringify({saved,learned}))}catch{}
 header()
}
const textOf=(v='')=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function btn(act,ico,label='',cl='',title='',size=19){
 return '<button class="'+cl+'" data-act="'+act+'"'+(title?' title="'+title+'" aria-label="'+title+'"':'')+'>'+(ico?ic(ico,size):'')+(label?'<span>'+label+'</span>':'')+'</button>'
}
const tool=(act,ico,title,cl='')=>btn(act,ico,'','icon '+cl,title)
const close=tool('close','x','关闭')
const on=b=>b?' selected':''
const num=n=>String(n).padStart(2,'0')
const stageKey=()=>ui.id||ui.sys||ui.scene
const names={whole:'整车',xray:'透视',explode:'拆解'}
const trigger={
 hood:['panel-top-open','机盖'],door:['door-open','前门'],rearDoor:['door-open','后门'],window:['panel-bottom-open','车窗'],trunk:['package-open','行李厢'],flap:['wind','排气阀'],lights:['lightbulb','车灯'],park:['circle-parking','驻车']
}
const navs={home:['box','整车探索'],lessons:['clapperboard','情景课堂'],library:['layout-grid','零件图鉴'],quiz:['trophy','随堂挑战']}
const cc={body:'车身结构',engine:'发动机',drive:'传动系统',chassis:'悬架与车轮',control:'转向与制动',electric:'电气与控制',aux:'进排气与温控',cabin:'座舱与内饰'}
function say(t){let toast=$('#toast');toast.textContent=t;toast.hidden=false;clearTimeout(timer);timer=setTimeout(()=>toast.hidden=true,2200)}
function header(){
 let active=modal.open?mode:ui.scene?'lessons':'home'
 head.innerHTML=tool('rail','menu','系统目录','railToggle')+'<button class="brand" data-act="home" aria-label="拆开 M5，返回整车">'+logo+'<b>拆开 <em>M5</em></b></button><nav>'+entries(navs).map(([k,[ico,txt]])=>btn(k,ico,txt,on(active===k))).join('')+'</nav><div class="headEnd"><button class="progress" data-act="lessons" aria-label="学习进度" title="已答对 '+learned.length+' 课"><i style="--progress:'+learned.length/ids.length*100+'%"></i><span>已学 <b>'+learned.length+'</b> / '+ids.length+'</span></button>'+tool('saved','bookmark','我的收藏')+tool('info','circle-help','使用帮助与资料来源')+'</div>'
}
function sidebar(){
 rail.innerHTML='<div class="railHead"><b>系统目录</b>'+tool('rail','x','收起目录')+'</div><button data-act="search" class="search">'+ic('search',18)+'<span>搜索零件</span><kbd>/</kbd></button><div class="sideTitle">系统目录<span>'+parts.length+' 类零件</span></div><div class="sysNav">'+entries(systems).map(([k,v])=>'<button data-act="system:'+k+'" class="sys'+on(k===(ui.sys||by[ui.id]?.sys))+'">'+ic(v[1],21)+'<span>'+cc[k]+'</span>'+ic('chevron-right',15)+'</button>').join('')+'</div><button class="first" data-act="scene:open"><small>'+ic('circle-play',17)+' 新手第一课</small><strong>打开机盖看 V8</strong><img alt="" src="./cutaway.webp"></button><button class="source" data-act="info">'+ic('book-open',16)+'资料与模型说明</button>'
}
function surroundings(home){
 const k=ui.env,night=k==='night',jolt=k==='rough',live=k!=='studio'&&ui.mode==='whole'&&ui.view!=='under'&&!ui.cut
 const controls=$('#context'),selector=$('#weather')
 selector.hidden=!home||ui.mode!=='whole'||ui.view==='under'||ui.cut
 selector.innerHTML=entries(worlds).map(([id,name])=>btn('world:'+id,({studio:'studio',coast:'sunset',night:'moon',rough:'suspension'})[id],name,on(id===k),'',16)).join('')
 controls.innerHTML=''
 if(live&&!ui.road&&home&&night)controls.innerHTML='<div class="eventOpts">'+btn('beam:0',null,'关灯',on(!ui.lights))+btn('beam:1',null,'近光',on(ui.lights&&!ui.high))+btn('beam:2',null,'远光',on(ui.lights&&ui.high))+btn('testBrake',null,'刹车灯',on(ui.testBrake))+'</div>'
 if(live&&!ui.road&&home&&jolt)controls.innerHTML='<div class="eventOpts">'+tool('course',ui.play?'pause':'play',ui.play?'暂停过坎':'播放过坎')+btn('slower',null,ui.rate+'×','pace','过坎速度')+btn('height',null,Math.round(ui.bumpHeight*100)+' cm','','减速带高度')+btn('skeleton','scan-eye',ui.skeleton?'还原车身':'看悬架',on(ui.skeleton),'',16)+btn('scene:bump',null,'分步看')+'</div>'
 controls.hidden=!controls.innerHTML;space.classList.toggle('real',live)
}
function navigation(){
 const p=by[ui.id],s=scenes[ui.scene],key=stageKey(),home=!key
 const title=home?'<div class="eyebrow">BMW M <i></i> F90</div><h1>BMW M5</h1><div class="meta">2018 款 <b>·</b> 4.4 L V8 <b>·</b> M xDrive</div>':'<button class="trail" data-act="back">'+ic('chevron-left',17)+(historyStack.length?'返回上一步':'返回整车')+'</button>'
 $('#banner').innerHTML=title;surroundings(home)
 const modes=(home||ui.sys)?'<div class="segments">'+entries(names).filter(([k])=>!ui.sys||k!=='xray').map(([id,n],i)=>btn('mode:'+id,({whole:'box',xray:'scan-eye',explode:'explode'})[id],ui.sys&&id==='whole'?'组合':n,on(ui.mode===id),'',17)).join('')+'</div>':p?'<div class="segments">'+btn('focus','locate','定位',on(ui.locate)) +btn('single','box','单件',on(ui.solo&&!ui.kit))+((p.kids.length||p.parent)?btn('kit','boxes','分解',on(ui.kit)):'')+'</div>':'<div class="segments">'+btn('locate',ui.locate?'focus':'scan-eye',s.id==='bump'?(ui.locate?'悬架特写':'整车过坎'):s.id==='lights'?(ui.locate?'夜间灯光':'日夜对照'):ui.locate?'返回特写':'整车位置',on(ui.locate))+'</div>'
 const level=home?'<div class="splitMode">'+btn('layers:group',null,'按总成',on(!ui.loose))+btn('layers:parts',null,'逐件',on(ui.loose))+'</div>':''
 $('#modes').innerHTML=modes+(ui.mode==='explode'?'<div class="splitBar">'+level+'<label class="spread">间距<input type="range" id="gap" min="0" max="120" value="'+Math.round(ui.gap*100)+'"><output>'+Math.round(ui.gap*100)+'%</output></label></div>':'')
 $('#tools').innerHTML='<div>'+tool('in','plus','放大')+tool('out','minus','缩小')+tool('fit','focus','复位视角')+'</div><div>'+tool('pins',ui.pins&&!ui.minimal?'tags':'tag','零件标注',on(ui.pins&&!ui.minimal))+tool('auto','rotate-3d','自动旋转',on(ui.auto))+tool('cut','cut','纵向剖切',on(ui.cut))+'</div><div>'+tool('quality','settings-2','画质与性能')+tool('photo','camera','保存当前画面')+tool('expand',document.body.classList.contains('expanded')?'minimize-2':'maximize','沉浸模式')+'</div>'
 const camera=home?'<div class="cameras">'+entries(views).map(([key,name])=>btn('view:'+key,null,name,on(ui.view===key))).join('')+'</div>':''
 const toggles=home?'<div class="practical">'+tool('colors','palette','车漆颜色',on(menu==='colors'))+btn('parts','sliders-horizontal','操控',on(menu==='parts'),'车身操控',17)+'</div>':''
 const drive=home&&!ui.road?btn('road','gauge','试车','testBtn','整车联动试车',18):''
 const rm=ui.removed.size?btn('undo','undo-2','已移除 '+ui.removed.size,'restore','恢复最近一次移除'):''
 space.classList.toggle('driving',!!ui.road)
 $('#bottom').innerHTML=ui.road?drivePanel():rm+toggles+drive+camera+(home?'<div class="hint">'+ic('mouse',15)+'拖动旋转 <i></i> <span class="zoom-tip"></span> <i></i> 点击识件</div>':s?'<div id="readout"></div>':'')
 const shortcuts=['start','v8','boost','shift','drive','steer','bump','brake']
 dock.innerHTML='<div class="dockTitle">'+ic('circle-play',19)+'动态演示</div><div class="actions">'+shortcuts.map(i=>btn('scene:'+i,scenes[i].icon,scenes[i].short,(i==='start'?'start':'')+on(i===ui.scene),'',21)).join('')+btn('lessons','ellipsis','更多','','全部 '+ids.length+' 个情景',21)+'</div>'
 if(!home||ui.road)hideExtra()
 space.classList.toggle('detail',!home)
 space.classList.toggle('inside',ui.view==='seat')
}
const paintPanel=$('#paintPanel')
function paintState(){
 for(const el of paintPanel.querySelectorAll('[data-paint]')){
  el.setAttribute('aria-pressed',String(el.dataset.paint===color.code))
 }
 const current=paintPanel.querySelector('output')
 if(current)current.textContent=color.name+' · '+color.code
}
function hideExtra(){
 menu='';extra.hidden=true;paintPanel.hidden=true
 const button=$('[data-act="colors"]')
 if(button){button.setAttribute('aria-expanded','false');button.classList.remove('selected')}
}
function extraMenu(k){
 if(menu===k)return hideExtra()
 hideExtra();menu=k
 if(k==='colors'){
  const swatches=finishes.map(f=>{
   const label=f.name+' · '+f.code
   return '<button type="button" data-act="color:'+f.code+'" data-paint="'+f.code+'" aria-label="'+label+'" title="'+label+' · '+f.en+'">'+
    '<i class="swatch" style="--paint:'+f.hex+'">'+ic('check',15)+'</i><span>'+f.name+'</span><b>'+f.code+'</b></button>'
  })
  paintPanel.innerHTML='<div class="paintHeader"><strong>车漆颜色</strong><output aria-live="polite"></output>'+tool('collapse','x','收起车漆')+'</div><div class="paintGrid" role="group" aria-label="选择车漆">'+swatches.join('')+'</div>'
  paintState();paintPanel.hidden=false
  const button=$('[data-act="colors"]')
  button.setAttribute('aria-expanded','true');button.classList.add('selected')
  const selected=paintPanel.querySelector('[aria-pressed="true"]')
  if(selected){selected.focus({preventScroll:true});selected.scrollIntoView({block:'nearest'})}
  return
 }
 extra.hidden=false
 extra.innerHTML='<div class="smallTitle">车身操控'+tool('collapse','x','收起')+'</div><div class="switches">'+entries(trigger).map(([j,[ico,txt]])=>btn('toggle:'+j,ico,txt,on(ui[j]))).join('')+btn('reset','rotate-ccw','全复位')+'</div>'
}
function chips(arr){
 return '<div class="chips">'+[...new Set(arr)].filter(id=>by[id]).map(id=>btn('part:'+id,null,by[id].name,on(id===ui.id))).join('')+'</div>'
}
function sceneFor(id){
 return by[id]?.lesson||'open'

}
function lessonLink(id){
 const s=scenes[id]
 return '<button class="watch" data-act="scene:'+id+'">'+ic('circle-play',24)+'<span><small>看它怎么工作</small><b>'+s.title+'</b></span></button>'
}
function title(text,ico,num){
 return '<div class="cap">'+ic(ico,18)+text+'<span>'+num+'</span><div class="push"></div>'+tool('share','link','复制当前链接')+tool('home','x','关闭详情')+'</div>'
}
function comparePart(p){
 const r=comparison(p.id),links=r.links

 return '<section class="refPart"><div>'+ic('book-open',17)+'实车对照 <span>'+textOf(r.title)+'</span></div><p>'+textOf(r.note)+'</p>'+links.map(([label,url])=>'<a href="'+textOf(url)+'" target="_blank" rel="noopener noreferrer">'+ic(label.includes('视频')||label.includes('演示')?'video':'link',14)+textOf(label)+'</a>').join('')+'</section>'
}
function partView(p){
 const u=stage.cur(),s=systems[p.sys],ids=[...p.kids]
 if(p.parent)ids.unshift(p.parent)
 const same=by[p.parent]?.kids.filter(id=>id!==ui.id)||[]
 const siblings=[...new Set([...ids,...same.slice(0,9)])]

 const slots=p.units.length>1?'<div class="choose"><label for="slots">安装位置</label><select id="slots">'+p.units.map((v,i)=>'<option value="'+i+'" '+(u===v?'selected':'')+'>'+(v.place||p.name)+' · '+(i+1)+' / '+p.units.length+'</option>').join('')+'</select></div>':''
 const star=saved.includes(p.id)
 return title(cc[p.sys],s[1],p.page)+'<div class="reading"><div class="partTitle"><h2>'+p.name+'</h2>'+tool('star',star?'bookmark-check':'bookmark',star?'取消收藏':'收藏零件',on(star))+'</div>'+(p.en?'<div class="eng">'+p.en+'</div>':'')+slots+'<p>'+p.what+'</p><div class="twins">'+btn('near','scan-eye','原位特写',on(!ui.locate&&!ui.solo))+btn('remove','eye-off','移除此件')+'</div>'+lessonLink(sceneFor(ui.id))+comparePart(p)+(siblings.length?'<h3>'+(p.kids.length?'继续拆开':'同组零件')+'</h3>'+chips(siblings):'')+'<div class="bottomline">'+btn('system:'+p.sys,'list','浏览'+cc[p.sys])+'</div></div>'
}
function sysView(k){
 const s=systems[k],pp=parts.filter(p=>p.sys===k),arr=s[6].split(' ')
 const sorted=[...new Set([...arr,...pp.map(p=>p.id)])].filter(i=>by[i]?.sys===k)
 return title('系统 '+num(Object.keys(systems).indexOf(k)+1),s[1],s[3])+'<div class="reading sysRead"><h2>'+s[2]+'</h2><p>'+s[4]+'</p>'+lessonLink(s[5])+'<h3>系统零件 <span>'+pp.length+'</span></h3><div class="itemList">'+sorted.map(id=>'<button data-act="part:'+id+'">'+ic(by[id].kids.length?'boxes':'box',17)+'<span>'+by[id].name+'</span><small>× '+by[id].units.length+'</small>'+ic('chevron-right',15)+'</button>').join('')+'</div></div>'
}
function currentLesson(){
 const lesson=scenes[ui.scene]
 return ui.rearWheel&&rearLessons[ui.scene]?{...lesson,...rearLessons[ui.scene]}:lesson
}
function sceneView(s){
 const step=Math.min(s.steps.length-1,Math.floor(ui.progress*s.steps.length)),video=videos[s.src]
 let ctrl=ui.scene==='bump'?'<div class="twins">'+btn('locate','suspension',ui.locate?'悬架特写':'整车过坎')+btn('height',null,'减速带 '+Math.round(ui.bumpHeight*100)+' cm')+'</div>':ui.scene==='steer'?'<div class="steer"><label>左</label><input type="range" aria-label="转向角度" id="steer" min="-73" max="73" value="0"><label>右</label>'+tool('steer','rotate-ccw','自动转向')+'</div>':ui.scene==='seat'?btn('seatview','door-open',ui.view==='seat'?'开门看侧面':'回到驾驶席','block'):ui.scene==='lights'?btn('lightsview','car-front',ui.view==='rear'?'转到车头':'转到车尾','block'):''
 if(ui.scene==='v8')ctrl='<section class="labCtrl"><div class="twins">'+btn('cylinders','engine',ui.singleCyl?'查看八缸':'只看 1 号缸',on(ui.singleCyl))+btn('spark',null,'下一次点火')+'</div><div class="smallTitle">点火顺序 · 点击定位</div><div class="fireSeq">'+firing.map((n,i)=>btn('fire:'+i,null,n,'','第 '+n+' 缸做功')).join('')+'</div><p id="pistonGauge" class="gaugeNote"></p></section>'
 if(ui.scene==='boost')ctrl='<section class="labCtrl">'+btn('unitTurbo','gauge',ui.oneTurbo?'查看两台增压器':'单看一台增压器','block'+on(ui.oneTurbo))+'<div class="keys"><i></i> 新鲜空气 <i></i> 废气</div></section>'
 if(ui.scene==='shift')ctrl='<section class="labCtrl"><label class="dialstrip">输入转速<input id="rev" type="range" min="1000" max="7000" value="'+ui.inputRpm+'" step="100"><output>'+ui.inputRpm+' rpm</output></label><div class="fireSeq">'+gears.slice(1).map((g,i)=>btn('gear:'+ (i+1),null,i+1,'','速比 '+g.toFixed(3))).join('')+'</div><p id="ratioGauge" class="gaugeNote"></p>'+btn('gear:auto','rotate-ccw','自动升挡','block'+on(!ui.gear))+'</section>'
 if(ui.scene==='brake'||ui.scene==='bump'){
  const brake=ui.scene==='brake'
  ctrl+='<div class="actionPair">'+btn('wheelAxis:F',null,brake?'前轮 · 六活塞':'前桥 · 双叉臂',on(!ui.rearWheel))+btn('wheelAxis:R',null,brake?'后轮 · 单活塞':'后桥 · 五连杆',on(ui.rearWheel))+'</div>'
  if(ui.rearWheel)ctrl+='<p class="dynCaption">'+(brake?'内侧活塞先压紧内片，钳体沿导向件滑动，带动外片靠向制动盘。':'纵臂、上横臂、下横臂、前束杆和导向连杆一起约束左后轮。')+'</p>'
 }
 if(ui.scene==='boost')ctrl+='<div class="actionPair">'+btn('rotors','scan-eye',ui.rotors?'查看完整气路':'放大同轴叶轮',on(ui.rotors))+'</div>'
 if(ui.scene==='drive')ctrl='<section class="labCtrl"><div class="powerModes">'+['4WD','4WD Sport','2WD'].map((k,i)=>btn('power:'+i,null,k,on(ui.drive===k))).join('')+'</div><div class="keys"><i></i> 前桥分支 <i></i> 后桥主路</div>'+btn('power:auto','rotate-ccw','自动对比','block'+on(!ui.drive))+'</section>'
 if(ui.scene==='open')ctrl='<div class="twins">'+btn('part:engine','engine','拆解 V8')+btn('scene:seat','armchair','坐进车内')+'</div>'
 if(ui.scene==='exhaust')ctrl='<div class="twins">'+btn('part:cat','box','催化器')+btn('part:exhaustFlap','wind','声浪阀')+'</div>'
 return title('情景 '+num(ids.indexOf(s.id)+1),s.icon,s.page)+'<div class="reading sceneRead"><h2>'+s.title+'</h2><div class="playrow">'+tool('play',ui.play?'pause':'play',ui.play?'暂停':'播放','play')+'<input aria-label="演示进度" id="scrub" type="range" min="0" max="1000" value="'+ui.progress*1000+'">'+btn('rate',null,ui.rate+'×','rate','播放速度')+tool('replay','rotate-ccw','从头开始')+'</div><div class="phases">'+s.steps.map(([x,y],i)=>btn('step:'+i,null,i+1,on(i===step),x)).join('')+'</div><div class="explain"><strong>'+s.steps[step][0]+'</strong><p>'+s.steps[step][1]+'</p></div>'+ctrl+'<div class="twins">'+btn('test:'+s.id,learned.includes(s.id)?'circle-check':'trophy',learned.includes(s.id)?'再测一次':'测一测','primary')+btn('scene:'+ids[(ids.indexOf(s.id)+1)%ids.length],'circle-play','下一课')+'</div><h3>关键零件</h3>'+chips(s.focus)+(video?'<a class="video" href="'+video[1]+'" target="_blank" rel="noopener noreferrer">'+ic('video',17)+'宝马视频 · '+video[0]+'</a>':'')+'</div>'
}
function inspector(){
 panel.hidden=!stageKey()
 panel.innerHTML=ui.id?partView(by[ui.id]):ui.sys?sysView(ui.sys):ui.scene?sceneView(currentLesson()):''
 prevStep=-1
}
function drivePanel(){
 const a=ui.road,actions=[['gas','gauge','加速',a.goal>0],['stop','disc-3','制停',a.braking],['left','steering','左转',a.direction===1],['right','steering','右转',a.direction===-1],['light','lightbulb','车灯',ui.lights],['park','circle-parking','驻车',ui.park]]
 return '<div class="driveline"><div class="meter"><b id="speed">'+Math.round(a.speed)+'</b> km/h　<strong id="gear">D'+a.gear+'</strong><small>联动示意</small>'+tool('road','x','结束试车')+'</div><div class="roadActions">'+actions.map(([k,ico,text,b])=>btn('run:'+k,ico,text,on(b),'',18)).join('')+'</div><div class="camRow">'+['front','side','rear','seat'].map(k=>btn('view:'+k,null,views[k],on(ui.view===k))).join('')+'</div></div>'
}
function beginDrive(){
 if(ui.road)return home()
 ui.removed.clear()
 change({env:ui.env==='rough'?'coast':ui.env,lights:ui.lights,view:'side',road:{goal:0,speed:0,time:0,turn:0,direction:0,braking:false,w:0,diff:0,gear:1,accel:0,engine:0}},false)
 say('点击加速，切换透视看传动')
}
function roadInput(x){
 const a=ui.road
 if(x==='light')ui.lights=!ui.lights
 if(x==='gas'){
  if(ui.park){say('先解除驻车，再加速');return}
  a.braking=false;a.goal=Math.min(125,a.goal+25)
 }
 if(x==='stop'){a.braking=!a.braking;a.goal=0}
 if(x==='park'){
  if(a.speed>.05){say('车轮还在转动，请先制停');return}
  ui.park=!ui.park;a.goal=0;a.braking=false
 }
 if(x==='left'||x==='right'){const d=x==='left'?1:-1;a.direction=a.direction===d?0:d}
 navigation();stage.invalidate()
}
function frame(s){
 if(ui.road){
  const a=ui.road,speed=$('#speed'),gear=$('#gear')
  if(speed)speed.textContent=Math.round(a.speed)
  if(gear)gear.textContent=ui.park?'P':a.braking?'制动':'D'+a.gear
  return
 }
 if(!ui.scene||!$('#scrub'))return
 const lesson=currentLesson(),idx=Math.min(lesson.steps.length-1,Math.floor(ui.progress*lesson.steps.length))
 $('#scrub').value=Math.round(ui.progress*1000)
 if(prevStep!==idx){
  prevStep=idx
  all('.phases button').forEach((b,i)=>b.classList.toggle('selected',idx===i))
  $('.explain strong').textContent=lesson.steps[idx][0];$('.explain p').textContent=lesson.steps[idx][1]
 }
 const deg=x=>Math.abs(x*180/Math.PI).toFixed(1)+'°'
 if(ui.scene==='steer'&&ui.steer===null)$('#steer').value=-s.steer/.006
 const fireIndex=Math.floor(ui.progress*8)%8
 if(s.scene==='v8'){
  all('.fireSeq button').forEach((b,i)=>b.classList.toggle('selected',fireIndex===i))
  $('#pistonGauge').textContent='1 号活塞距上止点 '+(pistonTravel(s.crank)*1000).toFixed(1)+' mm  ·  冲程 88.3 mm'
 }
 if(s.scene==='shift'){
  all('.fireSeq button').forEach((b,i)=>b.classList.toggle('selected',s.gear===i+1))
  $('#ratioGauge').textContent=ui.inputRpm.toLocaleString('en-US')+' ÷ '+s.ratio.toFixed(3)+' ≈ '+Math.round(ui.inputRpm/s.ratio).toLocaleString('en-US')+' rpm · 输出轴'
 }
 if(s.scene==='drive')all('.powerModes button').forEach(b=>b.classList.toggle('selected',s.drive===b.textContent))
 const note={
  open:['前置纵置 V8','四门 · 五座','后行李厢 · 530 L'][idx],
  shift:'D'+s.gear+'  ·  速比 '+s.ratio.toFixed(3)+'∶1',
  drive:s.drive+'  ·  '+(s.drive==='2WD'?'前桥无驱动扭矩':s.drive==='4WD Sport'?'更偏向后轴':'按需接入前桥'),
  diff:'后轮转速比  ·  左 '+(1-.7975*Math.tan(s.steer)/2.982).toFixed(2)+'  右 '+(1+.7975*Math.tan(s.steer)/2.982).toFixed(2),
  steer:'左轮 '+deg(s.angle(1))+'  ·  右轮 '+deg(s.angle(-1)),brake:s.brake>.05?'两侧夹紧制动盘':'制动盘随轮转动',
  v8:'曲轴 '+Math.floor(720*ui.progress)+'°  ·  '+(ui.singleCyl?'1 号缸'+['做功','排气','进气','压缩'][idx]:firing[fireIndex]+' 号缸做功中'),
  aero:'车身表面气流示意',boost:'蓝色进气 · 橙色排气',oil:'金色 · 压力机油路径',wet:['转向与轮速','制动压力调节','车身姿态修正'][idx],
  exhaust:s.flap>.52?'声浪阀开启':'橙色 · 废气流向',heat:'橙色热流 · 蓝色回流',ac:'橙色高压侧 · 蓝色低压侧',
  lights:['示宽灯','制动灯','左转向灯'][idx],start:s.time<7.8?'橙色 · 起动供电路径':'发动机运转',
  bump:'轮跳示意　前 '+Math.round(s.lift(true,1)*1000)+' · 后 '+Math.round(s.lift(false,1)*1000)+' mm'
 }[s.scene]
 const r=$('#readout');if(r){r.hidden=!note;if(note)r.textContent=note}
}

let observer
function openDialog(k,heading,subtitle,html){
 mode=k;hideExtra();drawer(false)
 modal.className=k
 modal.innerHTML='<div class="modalTop"><div><h2>'+heading+'</h2><div class="sub">'+subtitle+'</div></div>'+close+'</div><div class="scroll">'+html+'</div>'
 if(!modal.open)modal.showModal()
 header();stage?.pause(true)
}
function closeDialog(){if(modal.open)modal.close();observer?.disconnect();mode='';stage?.pause(false);header()}
function lessons(){
 openDialog('lessons','情景课堂','从掀开前盖开始，按顺序学，也可以直接选感兴趣的问题。','<div class="courses">'+els(scenes).map((s,i)=>'<button data-act="scene:'+s.id+'"><div class="courseTop">'+ic(s.icon,25)+'<span>'+num(i+1)+' · '+s.short+'</span>'+(learned.includes(s.id)?ic('circle-check',19):ic('play',16))+'</div><strong>'+s.title+'</strong></button>').join('')+'</div>')
}
function catalog(cat='',focus=false){
 library=cat
 openDialog('library','零件图鉴',parts.length+' 类零件 · '+stage.units.length+' 处可选位置','<div class="catalogControls"><label class="search">'+ic('search',18)+'<input id="kw" type="search" placeholder="搜索名称、用途或缩写" autocomplete="off"></label><div class="filter">'+entries({'':'全部',saved:'已收藏',...cc}).map(([k,label])=>btn('filter:'+k,k==='saved'?'bookmark':null,label,on(k===library),'',16)).join('')+'</div></div><div id="results"></div>')
 results()
 if(focus)$('#kw').focus()
}
let qToken=0
function results(){
 const q=$('#kw').value.trim().toLowerCase(),picks=parts.filter(p=>(library==='saved'?saved.includes(p.id):!library||p.sys===library)&&(!q||[p.name,p.en,p.what,p.id].join(' ').toLowerCase().includes(q)))
 if(!q&&!library){
  const featured='piston crank rod turbo impeller cam converter transmission transfer diff caliper rotor spring rim tire steeringWheel door hood powerTrim radiator seatBase battery kidney lightLens'.split(' ')
  const rank=new Map(featured.map((id,i)=>[id,i]))
  picks.sort((a,b)=>(rank.get(a.id)??100)-(rank.get(b.id)??100))
 }
 if(q)picks.sort((a,b)=>Number(b.name.toLowerCase().includes(q))-Number(a.name.toLowerCase().includes(q)))
 $('#results').innerHTML='<div class="found">找到 '+picks.length+' 类零件</div><div class="cards">'+picks.map(p=>'<button data-act="part:'+p.id+'"><div class="thumb" data-thumb="'+p.id+'"></div><b>'+p.name+'</b><small>'+cc[p.sys]+' · '+p.units.length+' 处</small></button>').join('')+'</div>'+(picks.length?'':'<p>'+(library==='saved'&&!q?'点零件详情里的书签，即可收藏。':'换个关键词，或切换到全部系统。')+'</p>')
 $('.scroll').scrollTop=0
 const wait=[],token=++qToken
 observer?.disconnect()
 let running=false
 function next(){
  if(token!==qToken||!modal.open)return
  let turn=wait.shift()
  if(!turn){running=false;return}
  if(turn.isConnected&&turn.getBoundingClientRect().bottom>0&&turn.getBoundingClientRect().top<innerHeight+80)turn.innerHTML='<img alt="" src="'+stage.thumb(turn.dataset.thumb)+'">'
  else if(turn.isConnected)observer.observe(turn)
  requestAnimationFrame(next)
 }
 observer=new IntersectionObserver(entries=>{
  for(let e of entries)if(e.isIntersecting){wait.push(e.target);observer.unobserve(e.target)}
  if(wait.length&&!running){running=true;requestAnimationFrame(next)}
 },{root:$('.scroll'),rootMargin:'12px'})
 all('.thumb').forEach(t=>observer.observe(t))
}
function quiz(k){
 question=k||ids.find(t=>!learned.includes(t))||ids[Math.floor(Math.random()*ids.length)]
 result=-1
 const s=scenes[question]
 openDialog('quiz','随堂挑战','已掌握 '+learned.length+' / '+ids.length+' 课','<div class="query"><div>'+ic(s.icon,21)+s.short+' · 第 '+(ids.indexOf(question)+1)+' 课</div><h2>'+s.q+'</h2></div><div class="answers">'+s.a.map((txt,i)=>'<button data-act="answer:'+i+'"><b>'+String.fromCharCode(65+i)+'</b>'+txt+'</button>').join('')+'</div><div id="feedback"></div><div class="twins">'+btn('scene:'+question,'circle-play','回看演示')+btn('nextQ','shuffle','换一题')+'</div>')
}
function answer(i){
 if(result!==-1)return
 result=i;const s=scenes[question],ok=i===s.right
 if(ok&&!learned.includes(question)){learned.push(question);save()}
 $('.sub').textContent='已掌握 '+learned.length+' / '+ids.length+' 课'
 all('.answers button').forEach((b,j)=>{b.disabled=true;if(j===s.right)b.className='correct';else if(j===i)b.className='incorrect'})
 $('#feedback').innerHTML='<strong>'+(ok?(learned.length===ids.length?'全部答对，'+ids.length+' 课已掌握！':'答对了！'):'再看一遍这个动作')+'</strong><p>'+s.why+'</p>'
}
function qualityMenu(){
 openDialog('info','画质与性能',stage.qualityText(),'<div class="guide"><div id="qualityMeter">'+stage.measures()+'</div><p>选择画质后会重新加载当前视图。手机优先选轻量，停下转动后会恢复清晰度。场景全景图只在切换时加载。</p><div class="twins">'+entries({auto:'自动',lite:'轻量',fine:'精细'}).map(([id,t])=>btn('resolution:'+id,null,t,on(id===ui.quality))).join('')+'</div></div>')
}
function info(){
 const link=(href,title)=>'<a target="_blank" rel="noopener noreferrer" href="'+href+'">'+title+' ↗</a>'
 const specsList=[['车型','2018 BMW M5 Sedan · F90'],['发动机','4,395 cm³ · 90° V8 双涡轮'],['缸径 × 冲程','89.0 × 88.3 mm'],['最大功率','441 kW（600 PS）'],['峰值扭矩','750 N·m'],['变速箱','8 速 M Steptronic'],['驱动系统','M xDrive · 主动式 M 后桥差速器'],['0–100 km/h','3.4 秒'],['尺寸','4,965 × 1,903 × 1,473 mm'],['轴距','2,982 mm'],['标准轮胎','前 275/40 ZR19 · 后 285/40 ZR19']]
 openDialog('info','拆开 M5','BMW M5 · F90 首发标准版 · 熾駒 Polaris','<div class="guide"><h3>从整车到零件</h3><p>拖动旋转，滚轮或双指缩放。点击车身或标注选取零件，切到「定位」「单件」「分解」查看。整车拆解时可选择「按总成」或「逐件」，拖动间距滑块就能比较装回前后的位置。拆下零件后，可以继续选择下层零件，或撤销移除。</p><p>按 / 搜索中英文名称。空格暂停或继续演示，Esc 返回。收藏和答题进度保存在当前浏览器。</p><h3>试一试</h3><p>试车时切换透视，观察传动轴和车轮。夜景可以对比远近光，颠簸路可以改变减速带高度。在做功课单看 1 号缸，或按点火顺序逐缸定位。在增压课放大同轴叶轮，在换挡课调节输入转速，在制动与悬架课切换前后轮。</p><div class="twins">'+btn('scene:v8','engine','看八缸做功')+btn('scene:drive','gears','看四驱分流')+'</div><h3>原厂参数</h3><dl class="specList">'+specsList.map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')+'</dl><h3>模型与范围</h3><p>本工坊按八个系统组织 '+parts.length+' 类部件、'+(stage?.units.length||0)+' 个可选位置。一个位置可以代表一个总成或一组同类零件。数量只统计当前三维模型。</p><p>外形和座舱使用 Res1n 的 BMW M5 F90 模型，拆分了车身、车门、座舱、灯具和车轮，校准轴距和轮距，重建材质并生成轻量版。机盖按 F90 的封闭式外形重建。默认车漆模拟宝石青金属漆（475），调色盘提供十种 F90 车漆。漆色随环境光变化，轮辐和部分饰件保留车模造型。</p><p>机件按 F90 架构重新建模。用原厂规格计算冲程、排量和传动比。内部尺寸、齿轮组约束、气门时序、管线和驾驶响应为原理示意。演示放慢了运动并放大局部间隙，不能用作维修装配图或零件订购清单。</p><h3>宝马技术资料与实车视频</h3><div class="refList">'+[link(launch,'BMW Group · F90 首发资料'),link(specs,'M5 原厂规格表'),link(press,'整车技术说明'),link(brakes,'BMW USA · 制动器尺寸'),link(gearbox,'ZF · 八速自动变速箱'),link(museum,'BMW M · M5 F90'),link('https://www.press.bmwgroup.com/canada/article/attachment/T0276857EN/399021#page=4','BMW · 原厂漆色与色号'),link(videos[11][1],'M xDrive 英文动画'),link(videos[5][1],'座舱实拍'),link(videos[6][1],'车身外观实拍')].join('')+'</div><h3>制作与署名</h3><p>'+link(origin,'Res1n · BMW M5 F90')+'　'+link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+'<br>车身与座舱模型经分组、缩放、简化和材质调整。三维交互沿用 PolaZhenJing 汽车工坊框架。</p><p>'+link('https://threejs.org/','Three.js')+'　'+link('https://lucide.dev/license','Lucide')+'　'+link('https://polyhaven.com/','Poly Haven')+'<br>环境与路面使用 Shanghai Bund、Victoria Sunset、Sunny Country Road、Asphalt 02（CC0）。</p></div>')

}
function snapshot(){return Object.fromEntries(Object.keys(base).map(k=>[k,ui[k]]))}
function push(){if(ui.scene||ui.id||ui.sys||ui.road||ui.mode!=='whole'||ui.view!=='front'){historyStack.push(snapshot());if(historyStack.length>32)historyStack.shift()}}
function drawer(b){document.body.classList.toggle('drawer',b);$('#dim').hidden=!b}
function url(){
 let h=new URLSearchParams()
 if(ui.id){h.set('part',ui.id);if(ui.slot)h.set('slot',ui.slot);if(ui.kit)h.set('detail','kit');else if(ui.solo)h.set('detail','solo');else if(ui.locate)h.set('detail','locate')}
  else if(ui.scene){
   h.set('scene',ui.scene)
   if(ui.gear)h.set('gear',ui.gear)
   if(ui.drive)h.set('axles',ui.drive)
   if(ui.singleCyl)h.set('cyl','1')
   if(ui.oneTurbo)h.set('turbo','1')
   if(ui.rotors)h.set('rotors','1')
   if(ui.rearWheel)h.set('wheel','rear')
   if(ui.inputRpm!==3000)h.set('rpm',ui.inputRpm)
   if(!ui.play)h.set('at',Math.round(ui.progress*10000))
  }
 else {if(ui.sys)h.set('system',ui.sys);if(ui.mode!=='whole')h.set('mode',ui.mode);if(ui.view!=='front')h.set('view',ui.view)}
 if(ui.mode==='explode'){
  if(!ui.id&&!ui.sys&&ui.loose)h.set('pieces','1')
  if(ui.gap!==.68)h.set('gap',Math.round(ui.gap*100))
 }
 if(!ui.scene&&!ui.id&&!ui.sys){
  const parts=Object.keys(trigger).filter(k=>ui[k])
  if(parts.length)h.set('open',parts.join(','))
  if(ui.high)h.set('high','1')
  if(ui.cut)h.set('cut','1')
 }
 if(ui.quality!=='auto')h.set('quality',ui.quality)
 if(!ui.scene&&ui.env!=='studio')h.set('env',ui.env)
 if(ui.road)h.set('drive','1');if(color!==defaultPaint)h.set('paint',color.code)
 try{history.replaceState(null,'',location.pathname+location.search+(h.size?'#'+h:''))}catch{}
 notifyReader(h,ui.scene,ui.sys||by[ui.id]?.sys,ui.id)
}
function apply(reset=true){
 if(modal.open)closeDialog()
 drawer(false);hideExtra();header();sidebar();inspector();navigation();url()
 if(stage){stage.resize();stage.update(reset)}
}
function change(opts={},add=true){
 if(add)push()
 Object.assign(ui,base,opts);apply()
}
function goPart(id,slot=0,detail=''){
 const p=by[id];if(!p)return
 const u=p.units[slot]||p.units[0];ui.removed.delete(u.no)
 const kit=detail==='kit'&&!!p.kids.length
 change({id,slot:u.slot,solo:detail==='solo'||kit,kit,locate:detail==='locate',mode:kit?'explode':'whole'})
}
function pick(u){if(u&&!modal.open){if(ui.id===u.id&&ui.slot===u.slot&&!ui.kit){setDetail(ui.solo?'near':'single');return}goPart(u.id,u.slot)}}
function goScene(k){if(!scenes[k])return;ui.removed.clear();change({scene:k,env:k==='lights'?'night':k==='bump'?'rough':'studio',locate:k==='bump',minimal:['bump','lights'].includes(k),view:{seat:'seat',rear:'rear'}[scenes[k].view]||'front'})}
function goSystem(k){ui.removed.clear();change({sys:k,mode:ui.mode==='explode'&&!ui.id?'explode':'whole'})}
function home(){ui.removed.clear();historyStack=[];change({},false)}
function back(){const prior=historyStack.pop();if(prior){if(prior.id)ui.removed.delete(by[prior.id].units[prior.slot].no);change(prior,false)}else home()}
function route(){
 const h=new URLSearchParams(location.hash.slice(1)),env=Object.hasOwn(worlds,h.get('env'))?h.get('env'):'studio',id=h.get('part'),k=h.get('scene'),sys=h.get('system')
 color=finishFor(h.get('paint'));stage.paint(color)
 if(h.get('drive')==='1'&&!ui.road){beginDrive();ui.env=env;ui.mode=h.get('mode')==='xray'?'xray':'whole';ui.view=Object.hasOwn(views,h.get('view'))?h.get('view'):'side';apply()}
 else if(Object.hasOwn(by,id))goPart(id,+h.get('slot')||0,h.get('detail'))
  else if(Object.hasOwn(scenes,k)){
   goScene(k)
   if(k==='shift'&&Number.isInteger(+h.get('gear'))&&gears[+h.get('gear')])ui.gear=+h.get('gear')
   if(k==='drive'&&['4WD','4WD Sport','2WD'].includes(h.get('axles')))ui.drive=h.get('axles')
   ui.singleCyl=k==='v8'&&h.get('cyl')==='1'
   ui.oneTurbo=k==='boost'&&h.get('turbo')==='1'
   ui.rotors=k==='boost'&&h.get('rotors')==='1'
   if((k==='bump'||k==='brake')&&h.get('wheel')==='rear'){ui.rearWheel=true;ui.locate=false}
   if(k==='shift'&&+h.get('rpm')>=1000&&+h.get('rpm')<=7000)ui.inputRpm=Math.round(+h.get('rpm')/100)*100
   if(h.has('at')&&Number.isFinite(+h.get('at'))){ui.progress=Math.max(0,Math.min(.99999,+h.get('at')/10000));ui.play=false}
   apply()
  }
 else change({env,lights:env==='night',minimal:env!=='studio',sys:Object.hasOwn(systems,sys)?sys:null,mode:Object.hasOwn(names,h.get('mode'))?h.get('mode'):'whole',view:Object.hasOwn(views,h.get('view'))?h.get('view'):'front'},false)
 if(ui.mode==='explode'){
  ui.loose=h.get('pieces')==='1'
  if(h.has('gap')&&Number.isFinite(+h.get('gap')))ui.gap=Math.max(0,Math.min(1.2,+h.get('gap')/100))
  apply()
 }
 if(!ui.scene&&!ui.id&&!ui.sys&&!ui.road){
  if(h.has('open')){
   const parts=h.get('open').split(',')
   for(const k of Object.keys(trigger))ui[k]=parts.includes(k)
  }
  ui.high=h.get('high')==='1';ui.cut=h.get('cut')==='1'
  if(h.has('open')||ui.cut||ui.high)apply()
 }
 historyStack=[];stage.focus(true)
}
function nearestSlot(group,u){
 if(!group||!u||group.units.length===1)return 0
 if(group.id===by[u.id]?.parent){
  const parent=group.units.find(v=>stage.groupFor(v,true).includes(u))
  if(parent)return parent.slot
 }
 let chosen=0,high=-Infinity
 for(const v of group.units){
  const match=by[v.id].parent===u.id&&stage.groupFor(u,true).includes(v)
  const score=(match?100:0)+(v.place===u.place?50:v.place.startsWith(u.place)||u.place.startsWith(v.place)?18:0)
   +(u.cyl&&v.cyl?u.cyl===v.cyl?35:-35:0)+(v.side&&u.side?v.side===u.side?12:-12:0)
   +(v.front!=null&&u.front!=null?v.front===u.front?10:-10:0)-u.c.distanceTo(v.c)
  if(score>high){high=score;chosen=v.slot}
 }
 return chosen
}
function setDetail(a){
 if(a==='kit'&&!by[ui.id].kids.length){
  const group=by[by[ui.id].parent],u=stage.cur()
  goPart(group.id,nearestSlot(group,u),'kit');return
 }
 ui.kit=a==='kit';ui.solo=a==='single'||ui.kit;ui.locate=a==='focus';ui.mode=ui.kit?'explode':'whole';ui.cut=false
 apply()
}
function setPlay(b){
  ui.play=b;$('.play').outerHTML=tool('play',b?'pause':'play',b?'暂停':'播放','play');stage.invalidate();url()
}
function seek(x){ui.progress=Math.max(0,Math.min(.99999,x));setPlay(false);stage.update(false)}
 function share(){url();if(!navigator.clipboard?.writeText){say('复制浏览器地址即可分享此视角');return}navigator.clipboard.writeText(location.href).then(()=>say(location.protocol==='file:'?'已复制本机视角地址':'已复制当前链接')).catch(()=>say('请复制浏览器地址'))}
function action(cmd,elem){
 const [a,x]=cmd.split(':')
 if(a==='close')return closeDialog()
 if(a==='info')return info()
 if(!stage)return
 if(a==='home')return home()
 if(a==='world'){
  if(x==='rough'&&ui.road)ui.road=null
  Object.assign(ui,{env:x,high:false,lights:x==='night',testBrake:false,auto:false,minimal:x!=='studio',play:!ui.reduced,course:.179,rate:1,skeleton:false})
  if(x==='rough')ui.view='side'
  else if(ui.view!=='seat'&&ui.view!=='rear')ui.view='front'
  apply();return
 }
 if(a==='beam'){ui.lights=+x>0;ui.high=+x===2;navigation();stage.invalidate();url();return}
 if(a==='testBrake'){ui.testBrake=!ui.testBrake;if(ui.testBrake)ui.view='rear';apply();return}
 if(a==='course'||a==='slower'||a==='height'||a==='skeleton'){
  if(a==='course')ui.play=!ui.play
  if(a==='slower')ui.rate=ui.rate===1?.5:ui.rate===.5?.25:1
  if(a==='height')ui.bumpHeight=ui.bumpHeight===.08?.04:ui.bumpHeight===.04?.11:.08
  if(a==='skeleton')ui.skeleton=!ui.skeleton
  navigation();if(ui.scene)inspector();stage.update(false);return
 }
 if(a==='quality')return qualityMenu()
 if(a==='resolution'){if(ui.quality===x)return closeDialog();ui.quality=x;url();location.reload();return}
 if(a==='road')return beginDrive()
 if(a==='run')return roadInput(x)
 if(a==='lessons')return lessons()
 if(a==='library'||a==='saved'||a==='search')return catalog(a==='saved'?'saved':'',a==='search')
 if(a==='quiz'||a==='test')return quiz(x)
 if(a==='answer')return answer(+x)
 if(a==='nextQ')return quiz(ids.slice(ids.indexOf(question)+1).concat(ids).find(k=>k!==question&&!learned.includes(k))||ids[(ids.indexOf(question)+1)%ids.length])
 if(a==='filter'){library=x;all('.filter button').forEach(b=>b.classList.toggle('selected',b===elem));results();return}
 if(a==='rail')return drawer(!document.body.classList.contains('drawer'))
 if(a==='part'){
  const prior=stage.cur()
  if(!modal.open&&(ui.scene==='brake'||ui.scene==='bump')){
   const location=by[x]?.units.find(v=>v.side===1&&v.front===!ui.rearWheel)
   if(location)return goPart(x,location.slot)
  }
  if(!modal.open&&ui.scene==='v8'&&ui.singleCyl){
   const location=by[x]?.units.find(v=>v.cyl===1)
   if(location)return goPart(x,location.slot)
  }
  const linked=ui.id&&!modal.open&&prior&&(by[ui.id].parent===x||by[x]?.parent===ui.id||by[ui.id].parent&&by[ui.id].parent===by[x]?.parent)
  return goPart(x,linked?nearestSlot(by[x],prior):0)
 }
 if(a==='scene')return goScene(x)
 if(a==='system')return goSystem(x)
 if(a==='back')return back()
 if(a==='share')return share()
 if(a==='star'){if(saved.includes(ui.id))saved.splice(saved.indexOf(ui.id),1);else saved.push(ui.id);save();inspector();say(saved.includes(ui.id)?'已加入收藏':'已取消收藏');return}
 if(a==='remove'){
  const u=stage.cur();ui.removed.add(u.no);say('已移除'+by[u.id].name)
  if(historyStack.length&&!historyStack[historyStack.length-1].scene)back();else change({},false)
  return
 }
 if(a==='undo'){ui.removed.delete([...ui.removed].pop());stage.update(false);navigation();return}
 if(['near','single','focus','kit'].includes(a))return setDetail(a)
 if(a==='view'){ui.view=x;ui.auto=false;if(x==='seat'){ui.mode='whole';ui.cut=false};navigation();stage.update();url();return}
 if(a==='layers'){ui.loose=x==='parts';navigation();stage.update();url();return}
 if(a==='mode'){if(x==='explode'&&ui.road){ui.road=null;ui.park=false}ui.mode=x;if(x==='explode'&&ui.gap<.05)ui.gap=.68;ui.cut=false;ui.auto=false;if(ui.view==='seat')ui.view='front';if(x==='whole')ui.removed.clear();if(ui.sys){ui.locate=false}navigation();stage.update();url();return}
 if(a==='in'||a==='out')return stage.zoom(a==='in'?.80:1.25)
 if(a==='fit'){ui.auto=false;stage.focus();navigation();return}
 if(a==='photo')return stage.picture()
 if(a==='expand'){document.body.classList.toggle('expanded');navigation();return}
 if(a==='pins'&&ui.road){say('试车中暂时隐藏零件标注');return}
 if(a==='pins'&&ui.minimal){ui.pins=true;ui.minimal=false;navigation();stage.update(false);return}
 if(a==='locate'&&ui.scene==='lights'){ui.env=ui.locate?'night':'studio'}
 if(a==='locate'&&ui.scene==='bump'){ui.minimal=!ui.locate}
 if(['cut','pins','auto','locate'].includes(a)){
  ui[a]=!ui[a];navigation();if(a==='locate'&&ui.scene==='bump')inspector();stage.update(a==='locate'||a==='cut')
  if(a==='cut')url()
  if(a==='cut'&&ui.cut)say('已移开左半边，可拖动查看切面')
  return
 }
 if(a==='parts'||a==='colors')return extraMenu(a)
 if(a==='collapse'){const active=menu;hideExtra();$('[data-act="'+active+'"]')?.focus({preventScroll:true});return}
 if(a==='color'){color=finishFor(x);stage.paint(color);paintState();url();return}
 if(a==='toggle'||a==='reset'){
  if(a==='reset'){Object.keys(trigger).forEach(k=>ui[k]=false);ui.view='front'}
  else ui[x]=!ui[x]
  ui.cut=false;ui.mode='whole'
  if(x==='flap'||x==='trunk')ui.view='rear'
  if(x==='door'||x==='window'||x==='rearDoor')ui.view='side'
  if(x==='hood'||x==='lights')ui.view='front'
  if(x==='flap'&&ui.flap)say('排气声浪阀已打开，可在排气课查看内部动作')
  if(x==='park')say(ui.park?'驻车制动已夹紧后轮':'驻车制动已松开')
  menu='';extraMenu('parts');stage.update();navigation();url();return
 }
 if(a==='wheelAxis'){
  ui.rearWheel=x==='R';ui.locate=false;ui.minimal=false
  if(ui.scene==='bump'&&!ui.play)ui.progress=ui.rearWheel?.686:.314
  apply();return
 }
 if(a==='rotors'){ui.rotors=!ui.rotors;ui.locate=false;apply();return}
 if(a==='gear'||a==='power'||a==='cylinders'||a==='unitTurbo'){
  if(a==='gear')ui.gear=x==='auto'?null:+x
  if(a==='power'){
   ui.drive=x==='auto'?null:['4WD','4WD Sport','2WD'][+x]
   ui.progress=ui.drive?(+x+.36)/3:0;ui.play=!ui.drive
  }
  if(a==='cylinders'){ui.singleCyl=!ui.singleCyl;ui.locate=false;navigation()}
  if(a==='unitTurbo'){ui.oneTurbo=!ui.oneTurbo;ui.locate=false;navigation()}
  inspector();stage.update(a==='unitTurbo'||a==='cylinders');url();return
 }
 if(a==='spark'||a==='fire'){
  if(ui.singleCyl){ui.singleCyl=false;inspector();stage.update()}
  return seek((a==='spark'?(Math.floor(ui.progress*8)+1)%8:+x)/8)
 }
 if(a==='play'){
  if(ui.drive){ui.drive=null;inspector()}
  return setPlay(!ui.play)
 }
 if(a==='rate'){ui.rate=ui.rate===1?.5:ui.rate===.5?.25:1;elem.textContent=ui.rate+'×';return}
 if(a==='replay'){ui.progress=0;ui.steer=null;ui.drive=null;ui.gear=null;inspector();setPlay(true);stage.update(false);return}
 if(a==='step'){
  if(ui.drive){ui.drive=null;inspector()}
  return seek(ui.scene==='bump'?[.314,.404,.686][+x]:(+x+.51)/scenes[ui.scene].steps.length)
 }

 if(a==='steer'){ui.steer=null;setPlay(true);return}
 if(a==='seatview'){ui.door=!ui.door;ui.rearDoor=ui.door;ui.view=ui.door?'side':'seat';ui.locate=false;apply();return}
 if(a==='lightsview'){ui.view=ui.view==='rear'?'front':'rear';apply();return}
}
document.addEventListener('input',e=>{
 const t=e.target
 if(t.id==='slots'){ui.slot=+t.value;ui.removed.delete(stage.cur().no);apply()}
 if(t.id==='steer'){ui.steer=-Number(t.value);stage.invalidate()}
 if(t.id==='scrub'){if(ui.drive)ui.drive=null;seek(+t.value/1000)}
 if(t.id==='gap'){ui.gap=+t.value/100;t.nextElementSibling.textContent=t.value+'%';stage.focus();stage.invalidate();url()}
 if(t.id==='rev'){ui.inputRpm=Number(t.value);t.nextElementSibling.textContent=ui.inputRpm+' rpm';stage.invalidate();url()}
 if(t.id==='kw')results()
})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(e.target===$('#dim'))drawer(false)
 if(!extra.contains(e.target)&&!paintPanel.contains(e.target)&&!b?.matches('[data-act="parts"],[data-act="colors"]'))hideExtra()
 if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog()}
 if(b)action(b.dataset.act,b)
})
modal.addEventListener('cancel',e=>{e.preventDefault();closeDialog()})
document.addEventListener('keydown',e=>{
 if(busy||modal.open||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,select'))return
 if(e.key==='/'){e.preventDefault();catalog('',true)}
 if(e.key==='Escape'){
  if(menu)hideExtra()
  else if(document.body.classList.contains('drawer'))drawer(false)
  else if(document.body.classList.contains('expanded')){document.body.classList.remove('expanded');navigation()}
  else back()
 }
 if(e.code==='Space'&&ui.scene&&!e.target.closest('button')){e.preventDefault();setPlay(!ui.play)}
})
window.addEventListener('hashchange',()=>{if(stage)route()})
try{
 busy=true;header();stage=await studio($('#webgl'),ui,pick,frame);by=stage.by;parts=els(by)
 saved=saved.filter(id=>by[id]);learned=learned.filter(k=>scenes[k])
 connectReader(id=>{if(Object.hasOwn(scenes,id))goScene(id)},id=>{if(Object.hasOwn(systems,id))goSystem(id)})
 route();busy=false;requestAnimationFrame(()=>requestAnimationFrame(()=>{load.hidden=true;void stage.refine()}))
}catch(e){
 console.error(e)
 showLoadFailure(load)
}
