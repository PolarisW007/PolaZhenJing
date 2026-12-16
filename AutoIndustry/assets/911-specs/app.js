'use strict';
const $=id=>document.getElementById(id), all=(q,root=document)=>Array.from(root.querySelectorAll(q));
const {guide:D,speech:audioDB}=window.polaris911;
const {models,years,sections}=D, rows=sections.flatMap(g=>g.rows);
const e=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const byID=new Map(rows.map(r=>[r.id,r])), icon=(id,cl='')=>`<svg aria-hidden="true" class="i ${cl}"><use href="#${id}"></use></svg>`;
const nn=n=>String(n).padStart(2,'0'), codeURL=c=>D.links[c[0]]+(c.length>1?'#page='+c.slice(1):'');
const sourceNames={};D.refs.forEach(([key,,,links])=>links.forEach(l=>sourceNames[l[0]]=key+' · '+l.slice(1).trim()));
const storageKey='Polaris.992.1.reader.v1';let data={};let localOK=true;
try{data=JSON.parse(localStorage.getItem(storageKey)||'{}')||{}}catch{localOK=false}
let narrator=data.voice==='male'?'male':'female';
let selected=[0,1,2,3,4],current=1,query='',onlyDifferent=false,onlySaved=false,unit=data.unit==='si'?'si':'us',slide=3;
const savedRows=new Set((Array.isArray(data.rows)?data.rows:[]).filter(id=>byID.has(id)));
const savedWords=new Map((Array.isArray(data.words)?data.words:[]).filter(x=>
 Array.isArray(x)&&typeof x[0]==='string'&&Number.isInteger(audioDB.lookup[x[0]])&&
 x[1]&&['word','term','sentence'].includes(x[1].kind||'word')));
let noticeTimer;
function note(x){$('notice').textContent=x;$('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,2400)}
function savePrefs(){try{localStorage.setItem(storageKey,JSON.stringify({speed:$('rate').value,voice:narrator,unit,rows:[...savedRows],words:[...savedWords]}))}catch{if(localOK)note('此浏览器未允许本地存储，收藏仅在本次打开期间有效');localOK=false}}
function words(raw){
 const rx=/Porsche(?= Doppelkupplung)|L\/100 km|lb\/hp|cm³|ft³|m²|US gal(?=\b)|N·m|lb·ft|km\/h|hp\/L|N\/A|Coupé|[A-Za-z]+(?:[’'][a-z]+)?(?:[0-9]+[a-zA-Z]*)?|[0-9]+(?:st|nd|rd|th|S)\b|911\b/g;
 raw=String(raw);let pos=0,html='';
 for(const m of raw.matchAll(rx)){
  let key=m[0];html+=e(raw.slice(pos,m.index));pos=m.index+key.length;
  if(key==='in'&&/[\d]\s*$/.test(raw.slice(0,m.index)))key='in.';
  if(key==='J'&&/\d$/.test(raw.slice(0,m.index)))key='J';
  html+=`<button class="word" type="button" tabindex="-1" data-say="${e(key)}" aria-label="朗读 ${e(m[0])}" lang="en">${e(m[0])}</button>`
 }
 return html+e(raw.slice(pos))
}
const sayButton=(v,label='',kind='term',withText='')=>`<button type="button" class="speaker" data-say="${e(v)}" data-kind="${kind}" data-label="${e(label)}" title="朗读${kind==='sentence'?'释义':'完整术语'}" aria-label="朗读 ${e(v)}">${icon('sound')}${e(withText)}</button>`;
const rowTitle=r=>`<div class="rzh">${words(r.z)}</div><span class="ren" lang="en">${words(r.e)}</span><div class="termtools">${sayButton(r.e,r.z)}<button class="keep" aria-label="收藏${e(r.z)}" title="收藏术语" data-fav="${r.id}" aria-pressed="${savedRows.has(r.id)}">${icon('saved')}</button></div>`;
const getRows=()=>rows.filter(matches);
const fullText=new Map(rows.map(r=>[r.id,[r.z,r.e,...r.v,r.cz,r.ce].join(' ').replaceAll('\n',' ').toLowerCase()]));
const jumpTo=id=>{const el=$(id);if(el)el.scrollIntoView({block:'start',behavior:'instant'})};
function setPhoto(n){
 slide=n;
 const [file,model,z,en,cz,ce,src]=D.photos[n];
 if($('art').firstElementChild?.getAttribute('src')!==D.images[file]){
  const pic=new Image();pic.alt='保时捷 '+model+'　Porsche Newsroom';pic.src=D.images[file];$('art').replaceChildren(pic);
 }
 $('photo-title').innerHTML=`<small>${nn(n+1)} / 04</small>${words(model)}`;
 $('dots').innerHTML=D.photos.map((p,i)=>`<button data-slide="${i}" title="${e(p[1])}" aria-label="查看${e(p[1])}的图片与简介" aria-pressed="${i===n}"></button>`).join('');
 $('focuscard').innerHTML=`<div class="label"><strong>${words(model)}</strong><small>${z}</small><small lang="en">${words(en)}</small></div><div><p>${words(cz)}</p><p class="en" lang="en">${words(ce)} ${sayButton(ce,z,'sentence')}</p><button class="go" data-parts="${[4,3,6,14][n]}">查看相关参数 &nbsp;↗</button></div>`;
}
function renderQuick(){
 const si=unit==='si';
 all('[data-unit]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.unit===unit)));
 const labels=[['车型与年款','Model year'],['发动机','Engine'],['驱动与挡位','Drive / gears'],['功率','Power'],['扭矩','Torque'],['0–60 mph','Time'],['最高车速','Top speed'],['整备质量','Curb weight']];
 let html='<table aria-label="五款 PDK 车型主要参数"><thead><tr>'+labels.map(([z,en])=>`<th scope="col">${words(z)}<small>${words(en)}</small></th>`).join('')+'</tr></thead><tbody>';
 const val=(g,r,n,line=0)=>sections[g-1].rows[r-1].v[n].split('\n')[line];
 D.quick.forEach(([m,y,eng,dr,ge,pow,tq,acc,sp,wt],n)=>{
  if(si){pow=val(3,5,n);tq=val(3,6,n);sp=val(1,4,n,1);wt=val(11,1,n,1)}
  const vals=[pow,tq,acc,sp,wt];
  html+=`<tr><td>${words(m)}<small>${e(y)}</small></td><td>${words(eng)}<small>${words(n===3?'Naturally aspirated':'Twin-turbo')}</small></td><td>${words(dr)} &nbsp; ${ge} 挡 ${words('PDK')}</td>`;
  vals.forEach((v,i)=>{let a=v.replace('≈ ','').split(' ');html+=`<td data-k="${e(labels[i+3][0])}"><b class="num">${e(a[0])}</b> <span class="unit">${words(a.slice(1).join(' '))}</span></td>`});
  html+='</tr>';
 });
 $('quick').innerHTML=html+'</tbody></table>';
 $('qnote').innerHTML=`<b>加速口径</b>　${words('S 与 4S 采用选装 Sport Chrono 后的起步控制成绩，其余三款按原厂标配。60 mph 约等于 96.6 km/h。')}${si?'公制列为按美规数值换算的近似值，计时终点不变。':''}`;
}
function renderChoices(){
 $('choices').innerHTML=models.map((m,i)=>`<button type="button" data-model="${i}" aria-pressed="${selected.includes(i)}">${icon('check','sm')}${m}</button>`).join('');
 $('diff').checked=onlyDifferent;
 $('diff').disabled=selected.length===1;
 $('savedOnly').checked=onlySaved;
 $('coverage').textContent=selected.length+' 款车 · '+rows.length+' 项';
}
function matches(r){
 if(onlySaved&&!savedRows.has(r.id))return false;
 if(onlyDifferent&&new Set(selected.map(i=>r.v[i].replace(/[†‡¹]/g,'').trim())).size<2)return false;
 if(!query)return true;
 const wordsToFind=query.toLowerCase().split(/\s+/);
 return wordsToFind.every(w=>fullText.get(r.id).includes(w));
}
function showRow(r){
 let h=`<tr data-rid="${r.id}" id="item-${r.id}"><td>${rowTitle(r)}</td>`;
 selected.forEach((idx,j)=>{
  let v=r.v[idx].split('\n'),primary=v.shift();
  h+=`<td class="values${j===selected.length-1&&selected.length%2?' wide':''}" data-car="${e(models[idx])}"><strong class="${primary==='—'?'no':''}">${words(primary)}</strong>${v.map(s=>`<span class="value-extra">${words(s)}</span>`).join('')}</td>`;
 });
 return h+`<td class="def">${words(r.cz)}<p class="en" lang="en">${words(r.ce)}${sayButton(r.ce,r.z,'sentence')}</p></td></tr>`
}
function part(g,rs){
 const head=selected.map(i=>`<th scope="col">${words(models[i])}<small>${words('MY')} ${years[i]}</small></th>`).join('');
 const ref=g.refs.map(x=>`<a href="${e(codeURL(x))}" target="_blank" rel="noopener noreferrer" aria-label="${e(sourceNames[x[0]])} ${x.slice(1)}" title="${e(sourceNames[x[0]])}">${x[0]}${x.length>1?'·'+x.slice(1):''}</a>`).join('');
 return `<article class="specpart" id="part-${g.id}"><div class="part-head"><h3><b>${nn(g.id)}</b>${words(g.z)}<small lang="en">${words(g.e)} ${sayButton(g.e,g.z)}</small></h3><p>${words(g.tip)}</p><p class="en" lang="en">${words(g.eng)} ${sayButton(g.eng,g.z,'sentence')}</p></div>
 <table aria-label="${e(g.z)}"><thead><tr><th scope="col">规格项目<small>${words('Specification')}</small></th>${head}<th scope="col">术语释义<small>${words('What it means')}</small></th></tr></thead><tbody>${rs.map(showRow).join('')}</tbody></table>
 <div class="source-row"><span>资料与页码</span>${ref}<a href="#sources" title="查看完整资料名称">资料索引</a></div><div class="legend">${words(D.legend)}</div></article>`
}
function renderSpecs(){
 const allChapters=!!(query||onlySaved||current===0);
 const chunks=sections.map(g=>({g,items:g.rows.filter(matches)}));
 $('categories').innerHTML=chunks.map(({g,items})=>`<button data-parts="${g.id}" aria-current="${!allChapters&&g.id===current}"><span>${nn(g.id)}</span>${e(g.z)}<small>${items.length}</small></button>`).join('');
 $('jump').innerHTML='<option value="0">全部章节</option>'+chunks.map(({g,items})=>`<option value="${g.id}">${nn(g.id)} &nbsp;${e(g.z)}（${items.length}）</option>`).join('');
 $('jump').value=allChapters?'0':String(current);
 const shown=chunks.filter(({g,items})=>(allChapters||current===g.id)&&items.length);
 const count=shown.reduce((sum,r)=>sum+r.items.length,0);
 $('summary').textContent=(query?'全册搜索':onlySaved?'已收藏':allChapters?'全部章节':'第 '+nn(current)+' 节')+' · '+count+' 项';
 let view=shown.map(({g,items})=>part(g,items)).join('');
 if(!count)view=`<div class="empty"><strong>${onlySaved&&!savedRows.size?'还没有收藏参数':'没有符合条件的参数'}</strong><p>${onlySaved?'在参数旁点书签，就可以在这里复习。':'可以换个关键词，或清除筛选条件后再查。'}</p><button data-reset>查看全部参数</button></div>`;
 $('specs').innerHTML=view;
 const pager=(n,str)=>`<button data-parts="${n}">${e(str)}</button>`;
 $('pagenav').innerHTML=allChapters?'<div class="pager"><button data-reset>返回分章浏览</button><button data-up>回到参数搜索 ↑</button></div>':`<div class="pager">${current>1?pager(current-1,'←  '+sections[current-2].z):'<span></span>'}${current<sections.length?pager(current+1,sections[current].z+'  →'):'<a href="#sources">查看原厂资料 →</a>'}</div>`;
}
function changePart(n,scroll=true){
 current=n;query='';$('search').value='';onlySaved=false;$('savedOnly').checked=false;renderSpecs();if(scroll)jumpTo('guide');
}
function reset(n=1){selected=[0,1,2,3,4];onlyDifferent=onlySaved=false;renderChoices();changePart(n,false)}
function focusRow(id){
 if(!byID.has(id))return;
 onlyDifferent=false;renderChoices();changePart(Number(id.slice(0,2)),false);
 const tr=$('item-'+id);if(tr){tr.scrollIntoView({block:'center'});tr.animate?.([{background:'#f4d999'},{background:'#fff'}],{duration:1450})}
}
function renderRefs(){
 $('readme').innerHTML=D.explain.map(([z,en,a,b])=>`<div><strong>${z} <small>${words(en)}</small></strong><p>${words(a)}</p><p class="en">${words(b)}</p></div>`).join('');
 $('bibliography').innerHTML=D.refs.map(([k,z,en,ls])=>`<div><strong>${words(k)} <small>${z}　${words(en)}</small></strong><div class="ref-links">${ls.map(v=>`<a href="${e(D.links[v[0]])}" rel="noreferrer noopener" target="_blank">${e(v)} ${icon('external')}</a>`).join('')}</div></div>`).join('');
}
const starter=['01-02','02-07','05-01','06-02','09-04','14-04'];
function listVoice(){
 let a=[...savedRows].map(id=>({key:byID.get(id).e,label:byID.get(id).z,id,kind:'term'}));
 for(const [key,meta] of savedWords) a.push({key,label:meta.label||'',id:meta.id,kind:meta.kind||'word'});
 if(!a.length)a=starter.map(id=>({key:byID.get(id).e,label:byID.get(id).z,id,kind:'term'}));
 return a;
}
function renderVocab(){
 const cnt=savedWords.size+savedRows.size;
 $('navcount').textContent=cnt?String(cnt):'';
 $('vocabcount').textContent=cnt?'('+cnt+')':'';
 $('vocabhelp').textContent=(cnt?'点扬声器复习已收藏的单词、术语或例句。':'可以先听这六个常用术语。用参数旁的书签收藏整项，用播放条上的书签收藏单词。')+(localOK?' 收藏保存在当前浏览器。':' 收藏保留至本次页面关闭。');
 $('vocab').innerHTML=listVoice().map(({key,label,id,kind})=>{
  const r=byID.get(id),term=kind==='term'&&r&&r.e===key;
  return `<article class="vocab-card" data-origin="${e(id||'')}"><div class="voc-top"><div>${key==='in.'?'<button type="button" class="word" data-say="in." lang="en" aria-label="朗读英寸">in</button>':words(key)}</div>${sayButton(key,label,kind)}</div><p>${e(label||'英文单词')}${term?'　'+words(r.cz):''}</p>
  <div class="btnline">${r?`<button data-view="${r.id}">查看参数 ↗</button>`:'<span></span>'}${term?`<button class="keep" aria-pressed="${savedRows.has(id)}" data-fav="${id}">${icon('saved')}${savedRows.has(id)?'已收藏':'收藏'}</button>`:`<button class="del" data-drop="${e(key)}">移除</button>`}</div></article>`;
 }).join('');
 all('[data-fav]').forEach(el=>el.setAttribute('aria-pressed',String(savedRows.has(el.dataset.fav))));
 updateKeep();
}
function fav(id){
 if(!byID.has(id))return;
 if(savedRows.has(id))savedRows.delete(id);else savedRows.add(id);
 savePrefs();renderVocab();if(onlySaved)renderSpecs()
}
function updateKeep(){
 if(!playing)return;let on=playing.kind==='term'&&byID.get(playing.id)?.e===playing.key?savedRows.has(playing.id):savedWords.has(playing.key);
 $('keepword').setAttribute('aria-pressed',String(on));$('keepword').title=on?'取消收藏':'收藏所听内容';
}
function addListening(){
 if(!playing)return;
 const {key,label,id,kind}=playing;
 if(kind==='term'&&byID.get(id)?.e===key){fav(id);return}
 if(savedWords.has(key))savedWords.delete(key);else savedWords.set(key,{label,id,kind});
 savePrefs();renderVocab();
}

let playing=null,mark=null,seq=0,queue=[],groupN=0;
function getRecording(voice,idx){
 if(!audioDB.voices.includes(voice)||!Number.isInteger(idx)||idx<0||idx>=audioDB.count)return null;
 const file=audioDB.clips[voice][idx];
 return file?'assets/911-specs/'+voice+'/'+file+'.mp3':null;
}
function setNarrator(value,store=true){
 if(!audioDB.voices.includes(value))return;
 narrator=value;
 for(const n of all('[data-voice]'))n.setAttribute('aria-pressed',String(n.dataset.voice===value));
 if(store)savePrefs();
}
const player=new Audio();player.preload='none';player.playsInline=true;
function resetQueue(){queue=[];groupN=0;$('playgroup').textContent='依次朗读'}
function halt(hide=false){
 ++seq;resetQueue();player.pause();player.onended=player.onerror=null;player.removeAttribute('src');player.load();
 $('eq').classList.remove('playing');mark?.classList.remove('heard');$('pause').disabled=true;
 if(hide)$('player').hidden=true;else $('pron-state').textContent='已停止';
}
function playTrack(msg,target=null,isGroup=false){
 if(!isGroup)resetQueue();
 const serial=++seq;
 player.pause();player.onended=player.onerror=null;
 playing=msg;
 mark?.classList.remove('heard');mark=target;mark?.classList.add('heard');
 const key=msg.key;
 const label=msg.label||({word:'英文单词',term:'完整术语',sentence:'英文释义'}[msg.kind]||'英文点读');
 const text=key==='in.'?'in':key;
 $('player').hidden=false;$('spoken').textContent=text;$('spoken').title=text;
 const prefix=isGroup?'复习 '+(groupN-queue.length)+' / '+groupN+'　':'';
 $('pron-state').textContent=prefix+label;
 $('pause').disabled=false;updateKeep();
 const lookup=audioDB.lookup[key]??audioDB.lookup[key.toLowerCase()]??audioDB.lookup[key[0]?.toUpperCase()+key.slice(1)];
 const url=getRecording(narrator,lookup);let didFail=false;
 const failed=err=>{
  if(seq!==serial||didFail)return;didFail=true;
  resetQueue();$('eq').classList.remove('playing');$('pause').disabled=true;mark?.classList.remove('heard');
  const blocked=err?.name==='NotAllowedError';
  $('pron-state').textContent=blocked?'请允许播放后重试':'音频加载失败，可点重播';
  note(blocked?'请允许浏览器播放音频，再点重播':'请检查网络后点重播');
 };
 player.onended=()=>{
  if(seq!==serial)return;
  $('eq').classList.remove('playing');mark?.classList.remove('heard');
  if(queue.length){const next=queue.shift();playTrack(next,null,true);return}
  $('pause').disabled=true;$('pron-state').textContent=(isGroup?'复习完成　':'')+label;resetQueue()
 };
 if(!url){failed();return}
 player.src=url;
 player.onerror=failed;player.defaultPlaybackRate=Number($('rate').value);player.playbackRate=Number($('rate').value);player.preservesPitch=true;
 $('eq').classList.add('playing');
 const p=player.play();if(p&&p.catch)p.catch(failed);
}
function playClicked(b){
 const tr=b.closest('[data-rid]'),origin=b.closest('[data-origin]');
 const id=tr?.dataset.rid||origin?.dataset.origin||'',row=byID.get(id);
 const kind=b.dataset.kind||(b.classList.contains('word')?'word':'term');
 const key=b.dataset.say;const meaning=D.lexicon[key]||D.lexicon[key.toLowerCase()]||'';
 const label=b.dataset.label||(kind==='word'&&meaning ? (meaning+(row?'　/　'+row.z:'')) : (row?(kind==='word'?'所在条目 · ':'')+row.z:''));
 playTrack({key:b.dataset.say,id,kind,label},b)
}
function menu(on){$('filemenu').hidden=!on;$('getfiles').setAttribute('aria-expanded',String(on))}
function readRowButton(b){
 const a=b.dataset;
 if(a.audition){
  setNarrator(a.audition);playClicked(b);return;
 }
 if(a.voice){
  setNarrator(a.voice);
  if(playing){
   const item=mark?.dataset.audition?document.querySelector('[data-audition="'+narrator+'"]'):mark;
   playTrack(playing,item,groupN>0);
  }
  return;
 }
 if('say'in a)return playClicked(b);
 if('slide'in a)return setPhoto(+a.slide);
 if('unit'in a){unit=a.unit;renderQuick();savePrefs();return}
 if('model'in a){
  const n=Number(a.model);if(selected.length===1&&selected[0]===n){note('至少保留一款车型');return}
  selected=selected.includes(n)?selected.filter(v=>v!==n):[...selected,n].sort((x,y)=>x-y);
  if(selected.length<2)onlyDifferent=false;
  renderChoices();renderSpecs();return;
 }
 if('parts'in a){if(b.classList.contains('go')){selected=[0,1,2,3,4];onlyDifferent=false;renderChoices()}changePart(Number(a.parts));return}
 if('view'in a)return focusRow(a.view);
 if('fav'in a)return fav(a.fav);
 if('drop'in a){savedWords.delete(a.drop);savePrefs();renderVocab();return}
 if('reset'in a){reset(b.textContent.includes('全部')?0:1);jumpTo('guide');return}
 if('up'in a){jumpTo('guide');return}
 switch(b.id){
 case 'getfiles':menu($('filemenu').hidden);break;
 case 'keepword':addListening();break;
 case 'pause':halt();break;
 case 'close':halt(true);break;
 case 'repeat':if(playing)playTrack(playing,mark);break;
 case 'reset':reset();break;
 case 'playgroup':if(groupN){halt();break}queue=listVoice();groupN=queue.length;$('playgroup').textContent='停止朗读';playTrack(queue.shift(),null,true);break;
 }
}
document.addEventListener('click',ev=>{
 if(!ev.target.closest('.downloads')||ev.target.closest('[data-save]'))menu(false);
 const b=ev.target.closest('button');if(b&&!b.disabled)readRowButton(b);
});
$('rate').onchange=()=>{player.playbackRate=Number($('rate').value);savePrefs()};
$('jump').onchange=()=>changePart(Number($('jump').value),false);
$('diff').onchange=()=>{onlyDifferent=$('diff').checked;renderSpecs()};
$('savedOnly').onchange=()=>{onlySaved=$('savedOnly').checked;renderSpecs()};
let debounce=0;
function runSearch(){clearTimeout(debounce);query=$('search').value.trim();renderSpecs()}
$('search').addEventListener('input',ev=>{if(!ev.isComposing){clearTimeout(debounce);debounce=setTimeout(runSearch,120)}});
$('search').addEventListener('compositionend',runSearch);
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'){
  if(!$('filemenu').hidden){menu(false);return}
  if(document.activeElement===$('search')&&$('search').value){$('search').value='';runSearch();return}
  halt(true);return;
 }
 if(ev.ctrlKey||ev.metaKey||ev.altKey)return;
 if(ev.target.matches('input,select,textarea'))return;
 if(ev.key==='/'){ev.preventDefault();jumpTo('guide');$('search').focus();return}
 if((ev.key==='ArrowRight'||ev.key==='ArrowLeft')&&ev.target.closest('[data-rid]')){
  const area=ev.target.closest('[data-rid]'),dict=all('.word',area),n=dict.indexOf(ev.target),offset=ev.key==='ArrowRight'?1:-1;
  const dest=dict[(n<0?(offset===1?0:dict.length-1):(n+offset+dict.length)%dict.length)];if(dest){ev.preventDefault();dest.focus()}
 }
});
function navMark(){
 const ids=['home','guide','vocabulary','sources'];let active='home';
 for(const id of ids)if($(id).getBoundingClientRect().top<=130)active=id;
 if(innerHeight+scrollY>document.documentElement.scrollHeight-6)active='sources';
 all('nav a').forEach(el=>{el.classList.toggle('on',el.dataset.area===active);el.classList.contains('on')?el.setAttribute('aria-current','location'):el.removeAttribute('aria-current')});
}
let raf=false;window.addEventListener('scroll',()=>{if(!raf){raf=true;requestAnimationFrame(()=>{navMark();raf=false})}},{passive:true});
setNarrator(narrator,false);
const voiceExample=byID.get('01-03');
for(const demo of all('[data-audition]')){
 demo.dataset.say=voiceExample.ce;demo.dataset.kind='sentence';
 demo.dataset.label='GT3 的峰值功率转速';demo.dataset.origin=voiceExample.id;
}
$('sname').innerHTML=words('Carrera S');$('tname').innerHTML=words('Turbo S');$('pdkname').innerHTML=words('PDK');
if(['0.7','0.85','1','1.2'].includes(String(data.speed)))$('rate').value=String(data.speed);
setPhoto(slide);renderQuick();renderChoices();renderSpecs();renderRefs();renderVocab();navMark();
$('loading')?.remove();
$('getfiles').disabled=false;
if($('auditions'))$('auditions').hidden=false;
const deeplink=location.hash.slice(1);
if(deeplink.startsWith('item-')&&byID.has(deeplink.slice(5)))focusRow(deeplink.slice(5));
if(/^part-(?:[1-9]|1[0-5])$/.test(deeplink))changePart(+deeplink.slice(5));
