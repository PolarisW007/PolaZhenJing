'use strict';
const $=id=>document.getElementById(id), all=(q,root=document)=>Array.from(root.querySelectorAll(q));
const {guide:D,speech:audioDB}=window.polaris911;
const specAssets=new URL('.',document.currentScript.src);
const photoSrc=file=>new URL(D.images[file].split('/').pop(),specAssets).href;
const {models,years,sections}=D, rows=sections.flatMap(g=>g.rows);
const e=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const byID=new Map(rows.map(r=>[r.id,r])), icon=(id,cl='')=>`<svg aria-hidden="true" class="i ${cl}"><use href="#${id}"></use></svg>`;
const nn=n=>String(n).padStart(2,'0'), codeURL=c=>D.links[c[0]]+(c.length>1?'#page='+c.slice(1):'');
const modes=['zh','en','bilingual'], sharedLanguage=window.AutoIndustryLanguage;
let languageMode=modes.includes(sharedLanguage?.mode)?sharedLanguage.mode:sharedLanguage?'zh':'bilingual';
if(!sharedLanguage)document.documentElement.dataset.aiMode=languageMode;
const languageText=([zh,en])=>languageMode==='en'?en:languageMode==='bilingual'&&zh!==en?`${zh} / ${en}`:zh;
const tagged=(lang,html,tag='span',cls='')=>`<${tag}${cls?` class="${cls}"`:''} data-ai-lang="${lang}" lang="${lang==='zh'?'zh-CN':'en'}">${html}</${tag}>`;
const pair=(zh,en,format=e,tag='span')=>zh===en?format(zh):`${tagged('zh',format(zh),tag)} ${tagged('en',format(en),tag)}`;
// CSS switches the language spans; native attributes and <option> labels need in-place updates.
const nativeAttrs=(attrs)=>Object.entries(attrs).map(([name,copy])=>`${name}="${e(languageText(copy))}"`).join(' ')+` data-reader-attrs="${e(JSON.stringify(attrs))}"`;
const chapterOption=(id,copy)=>`<option value="${e(id)}" data-reader-option="${e(JSON.stringify(copy))}">${e(languageText(copy))}</option>`;
const han=/\p{Script=Han}/u;
const refEnglish={
 A:'Initial PDK specifications',B:'PDK and manual specifications',O:'US press release',W:'Technical press kit',
 F:'US press release',I:'US PDK specifications',U:'US manual specifications',C:'German PDK specifications',K:'German manual specifications',
 G:'US press release',J:'Technical press kit',M:'US PDK specifications',D:'EU PDK specifications',X:'EU manual specifications',Y:'Final-drive ratio',
 E:'US specifications',H:'US press release',L:'Technical press kit',N:'NIST unit conversions',V:'GTS EU technical press kit (boost and brakes)'
};
const refGroup=k=>k==='参考资料'?[k,'Additional references']:[k,k];
const refLabel=(code,zh)=>[zh,refEnglish[code]||zh];
const sourceNames={};
for(const [k,,,links] of D.refs)for(const link of links){
 const [code]=link, [z,en]=refLabel(code,link.slice(1).trim());
 const [kz,ke]=refGroup(k);
 sourceNames[code]=[`${kz} · ${z}`,`${ke} · ${en}`];
}
const storageKey='Polaris.992.1.reader.v1';let data={};let localOK=true;
try{data=JSON.parse(localStorage.getItem(storageKey)||'{}')||{}}catch{localOK=false}
let narrator=data.voice==='male'?'male':'female';
let selected=[0,1,2,3,4],current=1,query='',onlyDifferent=false,onlySaved=false,unit=data.unit==='si'?'si':'us',slide=3;
const savedRows=new Set((Array.isArray(data.rows)?data.rows:[]).filter(id=>byID.has(id)));
const savedWords=new Map((Array.isArray(data.words)?data.words:[]).filter(x=>
 Array.isArray(x)&&typeof x[0]==='string'&&Number.isInteger(audioDB.lookup[x[0]])&&
 x[1]&&['word','term','sentence'].includes(x[1].kind||'word')));
const notices={
 storage:['此浏览器未允许本地存储，收藏仅在本次打开期间有效','Local storage is unavailable. Favorites will last until this page is closed.'],
 model:['至少保留一款车型','Keep at least one model selected.'],
 blocked:['请允许浏览器播放音频，再点重播','Allow audio playback in your browser, then select Replay.'],
 failed:['请检查网络后点重播','Check your connection, then select Replay.']
};
let noticeTimer;
function note(key){
 $('notice').innerHTML=pair(...notices[key]);$('notice').hidden=false;
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,2400);
}
function savePrefs(){
 try{localStorage.setItem(storageKey,JSON.stringify({speed:$('rate').value,voice:narrator,unit,rows:[...savedRows],words:[...savedWords]}))}
 catch{if(localOK){localOK=false;note('storage');renderVocabHelp()}}
}
const recordingIndex=key=>audioDB.lookup[key]??audioDB.lookup[key.toLowerCase()]??audioDB.lookup[key[0]?.toUpperCase()+key.slice(1)];
const listenLabel=word=>[`朗读 ${word}`,`Listen: ${word}`];
const wordLabel=(key,display)=>key==='in.'?['朗读英寸','Listen: in (inches)']:listenLabel(display);
function words(raw,recordedOnly=false){
 const rx=/Porsche(?= Doppelkupplung)|L\/100 km|lb\/hp|cm³|ft³|m²|US gal(?=\b)|N·m|lb·ft|km\/h|hp\/L|N\/A|Coupé|[A-Za-z]+(?:[’'][a-z]+)?(?:[0-9]+[a-zA-Z]*)?|[0-9]+(?:st|nd|rd|th|S)\b|911\b/g;
 raw=String(raw);let pos=0,html='';
 for(const m of raw.matchAll(rx)){
  let key=m[0];html+=e(raw.slice(pos,m.index));pos=m.index+key.length;
  if(key==='in'&&/[\d]\s*$/.test(raw.slice(0,m.index)))key='in.';
  if(key==='J'&&/\d$/.test(raw.slice(0,m.index)))key='J';
  html+=recordedOnly&&!Number.isInteger(recordingIndex(key))?e(m[0]):`<button class="word" type="button" tabindex="-1" data-say="${e(key)}" aria-label="${e(languageText(wordLabel(key,m[0])))}" lang="en">${e(m[0])}</button>`;
 }
 return html+e(raw.slice(pos))
}
const recordedWords=raw=>words(raw,true);
const sayButton=(key,kind='term')=>`<button type="button" class="speaker" data-say="${e(key)}" data-kind="${kind}" ${nativeAttrs({title:kind==='sentence'?['朗读英文释义','Listen to the English explanation']:kind==='word'?['朗读英文单词','Listen to the English word']:['朗读完整术语','Listen to the full term'],'aria-label':listenLabel(key)})}>${icon('sound')}</button>`;
const favoriteLabel=(r,on)=>on?[`取消收藏：${r.z}`,`Remove ${r.e} from favorites`]:[`收藏：${r.z}`,`Save ${r.e} to favorites`];
function favoriteButton(r,withText=false){
 const on=savedRows.has(r.id), label=e(languageText(favoriteLabel(r,on)));
 const text=withText?(on?pair('已收藏','Saved'):pair('收藏','Save')):'';
 return `<button type="button" class="keep" data-fav="${e(r.id)}" aria-pressed="${on}" aria-label="${label}" title="${label}">${icon('saved')}${text}</button>`;
}
const rowTitle=r=>`${tagged('zh',words(r.z),'div','rzh')}${tagged('en',words(r.e),'span','ren')}<div class="termtools">${sayButton(r.e)}${favoriteButton(r)}</div>`;
const fullText=new Map(rows.map(r=>[r.id,[r.z,r.e,...r.v,r.cz,r.ce].join(' ').replaceAll('\n',' ').toLowerCase()]));
const jumpTo=id=>{const el=$(id);if(el)el.scrollIntoView({block:'start',behavior:'instant'})};
const photoAlt=model=>[`保时捷 ${model} · Porsche Newsroom`,`Porsche ${model} · Porsche Newsroom`];
function labelPhoto(){const pic=$('art').firstElementChild;if(pic)pic.alt=languageText(photoAlt(D.photos[slide][1]))}
function setPhoto(n){
 slide=n;
 const [file,model,z,en,cz,ce]=D.photos[n];
 if($('art').firstElementChild?.src!==photoSrc(file)){
  const pic=new Image();pic.src=photoSrc(file);$('art').replaceChildren(pic);
 }
 labelPhoto();
 $('photo-title').innerHTML=`<small>${nn(n+1)} / ${nn(D.photos.length)}</small>${words(model)}`;
 $('dots').innerHTML=D.photos.map((p,i)=>`<button data-slide="${i}" title="${e(p[1])}" ${nativeAttrs({'aria-label':[`查看 ${p[1]} 的图片与简介`,`View ${p[1]} photo and overview`]})} aria-pressed="${i===n}"></button>`).join('');
 $('focuscard').innerHTML=`<div class="label"><strong>${words(model)}</strong>${tagged('zh',e(z),'small')}${tagged('en',words(en),'small')}</div><div>${tagged('zh',words(cz),'p')}<p class="en">${tagged('en',words(ce))} ${sayButton(ce,'sentence')}</p><button class="go" data-parts="${[4,3,6,14][n]}">${pair('查看相关参数','View related specifications')} &nbsp;↗</button></div>`;
}
function renderQuick(){
 const si=unit==='si';
 all('[data-unit]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.unit===unit)));
 const labels=[['车型与年款','Model / year'],['发动机','Engine'],['驱动与挡位','Drive / gears'],['功率','Power'],['扭矩','Torque'],['0–60 mph','0–60 mph'],['最高车速','Top speed'],['整备质量','Curb weight']];
 let html=`<table ${nativeAttrs({'aria-label':['五款 PDK 车型主要参数','Key specifications of the five PDK models']})}><thead><tr>`+labels.map(([z,en])=>`<th scope="col">${z===en?words(z)+tagged('en',words('Time'),'small'):tagged('zh',words(z))+tagged('en',recordedWords(en),'small')}</th>`).join('')+'</tr></thead><tbody>';
 const val=(g,r,n,line=0)=>sections[g-1].rows[r-1].v[n].split('\n')[line];
 D.quick.forEach(([m,y,eng,dr,ge,pow,tq,acc,sp,wt],n)=>{
  if(si){pow=val(3,5,n);tq=val(3,6,n);sp=val(1,4,n,1);wt=val(11,1,n,1)}
  const vals=[pow,tq,acc,sp,wt], split=eng.lastIndexOf(' ');
  const aspiration=eng.slice(split+1), aspirationEn=aspiration==='自然吸气'?'Naturally aspirated':'Twin-turbo';
  html+=`<tr><td>${words(m)}<small>${e(y)}</small></td><td>${words(eng.slice(0,split))}${tagged('zh',e(aspiration),'small')}${tagged('en',words(aspirationEn),'small')}</td><td>${words(dr)} &nbsp; ${pair(`${ge} 挡`,`${ge}-speed`)} ${words('PDK')}</td>`;
  vals.forEach((v,i)=>{const a=v.replace('≈ ','').split(' ');html+=`<td ${nativeAttrs({'data-k':labels[i+3]})}><b class="num">${e(a[0])}</b> <span class="unit">${words(a.slice(1).join(' '))}</span></td>`});
  html+='</tr>';
 });
 $('quick').innerHTML=html+'</tbody></table>';
 const z='S 与 4S 采用选装 Sport Chrono 后的起步控制成绩，其余三款按原厂标配。60 mph 约等于 96.6 km/h。'+(si?'公制列为按美规数值换算的近似值，计时终点不变。':'');
 const en='The S and 4S use Launch Control with the optional Sport Chrono package. The other three use standard equipment. 60 mph is about 96.6 km/h.'+(si?' Metric figures are approximate conversions of the US figures; the acceleration endpoint is unchanged.':'');
 $('qnote').innerHTML=`<b>${pair('加速口径','Acceleration figures')}</b> ${pair(z,en,recordedWords)}`;
}
function renderChoices(){
 $('choices').innerHTML=models.map((m,i)=>`<button type="button" data-model="${i}" aria-pressed="${selected.includes(i)}">${icon('check','sm')}${e(m)}</button>`).join('');
 $('diff').checked=onlyDifferent;
 $('diff').disabled=selected.length===1;
 $('savedOnly').checked=onlySaved;
 const n=selected.length;
 $('coverage').innerHTML=pair(`${n} 款车 · ${rows.length} 项`,`${n} ${n===1?'model':'models'} · ${rows.length} items`);
}
function matches(r){
 if(onlySaved&&!savedRows.has(r.id))return false;
 if(onlyDifferent&&new Set(selected.map(i=>r.v[i].replace(/[†‡¹]/g,'').trim())).size<2)return false;
 if(!query)return true;
 const wordsToFind=query.toLowerCase().split(/\s+/);
 return wordsToFind.every(w=>fullText.get(r.id).includes(w));
}
// Of 585 values, 427 are shared across languages (99 have multiple lines),
// 151 have adjacent glosses, and 7 have a bilingual qualifier on the same line.
const inlineValuePairs={
 '选装 Optional':['选装','Optional'], '标配 Standard':['标配','Standard'],
 '中位 Center':['中位','Center'], '无七挡 No 7th':['无七挡','No 7th gear']
};
// Some of the original short glosses omit a qualifier in one language. Keep
// these additions in the display layer, not in the source data or search index.
const valueQualifiers={
 '双涡轮增压\nTwin-turbo VTG':['双可变截面涡轮增压（VTG）','Twin-turbo VTG'],
 '独立机油箱\nDry sump with separate tank':['干式油底壳，配独立机油箱','Dry sump with separate tank'],
 'GT 专用\nGT PDK':['GT 专用 PDK','GT PDK'],
 'Turbo 专用\nTurbo PDK':['Turbo 专用 PDK','Turbo PDK'],
 '标配，见上行\nStandard':['标配，见上行','Standard; see row above'],
 '灰铸铁复合盘†\nGray cast iron':['灰铸铁复合盘†','Gray cast iron composite disc'],
 '铝制整体式\nFixed monobloc':['铝制整体式','Fixed aluminum monobloc caliper'],
 '黄色，可选黑色\nYellow or black':['黄色，可选黑色','Yellow or optional black'],
 '高标号汽油\nPremium':['高标号汽油','Premium gasoline'],
 '临近美国上市时公布\nPending US launch':['临近美国上市时公布','Pending; to be announced near US launch'],
 '另查 EPA\nEPA listing':['另查 EPA','See EPA listing'],
 '临近上市公布\nPending':['临近上市公布','Pending; to be announced near launch'],
 '发动机上方†\nTwo intercoolers above engine':['两个中冷器位于发动机上方†','Two intercoolers above engine']
};
function valueLines(value){
 const out=[], lines=value.split('\n');
 for(let i=0;i<lines.length;i++){
  const line=lines[i], inline=inlineValuePairs[line], next=lines[i+1];
  if(inline){out.push({copy:inline,inline:true});continue}
  // Only a Han-led gloss followed by English prose (or a gear label) is a
  // translation pair. Other lines, including both unit readings, stand alone.
  if(!han.test(line)||!next||han.test(next)||!/^(?:[A-Za-z]|\d+-speed$)/.test(next)){out.push(line);continue}
  let english=lines[++i];
  if(english==='Two intercoolers'&&lines[i+1]==='above engine')english+=' '+lines[++i];
  const copy=valueQualifiers[line+'\n'+english]||[line,english];
  const markers=[...new Set((line+english).match(/[†‡¹*]/g)||[])];
  out.push({copy:copy.map(label=>label+markers.filter(m=>!label.includes(m)).join(''))});
 }
 return out;
}
function specValue(value){
 return valueLines(value).map((line,i)=>{
  const tag=i?'span':'strong', cls=i?'value-extra':line==='—'?'no':'';
  const wrap=html=>`<${tag}${cls?` class="${cls}"`:''}>${html}</${tag}>`;
  if(typeof line==='string')return wrap(words(line));
  const [zh,en]=line.copy;
  if(line.inline)return wrap(pair(zh,en,recordedWords));
  return tagged('zh',recordedWords(zh),tag,cls)+tagged('en',recordedWords(en),tag,cls);
 }).join('');
}
function showRow(r){
 let h=`<tr data-rid="${e(r.id)}" id="item-${e(r.id)}"><td>${rowTitle(r)}</td>`;
 selected.forEach((idx,j)=>{
  h+=`<td class="values${j===selected.length-1&&selected.length%2?' wide':''}" data-car="${e(models[idx])}">${specValue(r.v[idx])}</td>`;
 });
 return h+`<td class="def">${tagged('zh',words(r.cz))}<p class="en">${tagged('en',words(r.ce))}${sayButton(r.ce,'sentence')}</p></td></tr>`
}
function part(g,rs){
 const head=selected.map(i=>`<th scope="col">${words(models[i])}<small>${pair('年款','MY',recordedWords)} ${e(years[i])}</small></th>`).join('');
 const ref=g.refs.map(x=>{
  const code=x[0], page=x.slice(1), [z,en]=sourceNames[code];
  const copy=page?[`${z} · 第 ${page} 页`,`${en} · p. ${page}`]:[z,en];
  return `<a href="${e(codeURL(x))}" target="_blank" rel="noopener noreferrer" ${nativeAttrs({'aria-label':copy,title:copy})}>${e(code)}${page?'·'+e(page):''}</a>`;
 }).join('');
 const heading=(z,en)=>tagged('zh',e(z))+tagged('en',words(en),'small');
 return `<article class="specpart" id="part-${g.id}"><div class="part-head"><h3><b>${nn(g.id)}</b>${tagged('zh',words(g.z))}${tagged('en',words(g.e),'small')} ${sayButton(g.e)}</h3>${tagged('zh',words(g.tip),'p')}<p class="en">${tagged('en',words(g.eng))} ${sayButton(g.eng,'sentence')}</p></div>
 <table ${nativeAttrs({'aria-label':[g.z,g.e]})}><thead><tr><th scope="col">${heading('规格项目','Specification')}</th>${head}<th scope="col">${heading('术语释义','What it means')}</th></tr></thead><tbody>${rs.map(showRow).join('')}</tbody></table>
 <div class="source-row">${pair('资料与页码','Sources and pages')}${ref}<a href="#sources" ${nativeAttrs({title:['查看完整资料名称','See the full source names']})}>${pair('资料索引','Source index')}</a></div><div class="legend">${pair(D.legend,'† Supplementary EU data   ≈ approximate   — unlisted   N/A not applicable',recordedWords)}</div></article>`
}
function renderSpecs(){
 const allChapters=!!(query||onlySaved||current===0);
 const chunks=sections.map(g=>({g,items:g.rows.filter(matches)}));
 $('categories').innerHTML=chunks.map(({g,items})=>`<button data-parts="${g.id}" aria-current="${!allChapters&&g.id===current}"><span>${nn(g.id)}</span>${pair(g.z,g.e,e,'bdi')}<small>${items.length}</small></button>`).join('');
 $('jump').innerHTML=chapterOption(0,['全部章节','All chapters'])+chunks.map(({g,items})=>chapterOption(g.id,[`${nn(g.id)} ${g.z}（${items.length}）`,`${nn(g.id)} ${g.e} (${items.length})`])).join('');
 $('jump').value=allChapters?'0':String(current);
 const shown=chunks.filter(({g,items})=>(allChapters||current===g.id)&&items.length);
 const count=shown.reduce((sum,r)=>sum+r.items.length,0);
 const [z,en]=query?['全册搜索','Search results']:onlySaved?['已收藏','Favorites']:allChapters?['全部章节','All chapters']:[`第 ${nn(current)} 节`,`Section ${nn(current)}`];
 $('summary').innerHTML=pair(`${z} · ${count} 项`,`${en} · ${count} ${count===1?'item':'items'}`,e,'bdi');
 let view=shown.map(({g,items})=>part(g,items)).join('');
 if(!count){
  const title=onlySaved&&!savedRows.size?pair('还没有收藏参数','No saved specifications yet'):pair('没有符合条件的参数','No matching specifications');
  const help=onlySaved?pair('在参数旁点书签，就可以在这里复习。','Bookmark a specification to review it here.'):pair('可以换个关键词，或清除筛选条件后再查。','Try a different search term or clear your filters.');
  view=`<div class="empty"><strong>${title}</strong><p>${help}</p><button data-reset="0">${pair('查看全部参数','Show all specifications')}</button></div>`;
 }
 $('specs').innerHTML=view;
 const pager=(g,prev)=>`<button data-parts="${g.id}">${prev?'← ':''}${pair(g.z,g.e)}${prev?'':' →'}</button>`;
 $('pagenav').innerHTML=allChapters?`<div class="pager"><button data-reset="1">${pair('返回分章浏览','Return to chapter view')}</button><button data-up>${pair('回到参数搜索','Back to specification search')} ↑</button></div>`:`<div class="pager">${current>1?pager(sections[current-2],true):'<span></span>'}${current<sections.length?pager(sections[current]):`<a href="#sources">${pair('查看原厂资料','See original sources')} →</a>`}</div>`;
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
 $('readme').innerHTML=D.explain.map(([z,en,a,b])=>`<div><strong>${tagged('zh',e(z))} ${tagged('en',words(en),'small')}</strong>${tagged('zh',words(a),'p')}${tagged('en',words(b),'p','en')}</div>`).join('');
 $('bibliography').innerHTML=D.refs.map(([k,z,en,ls])=>{
  const links=ls.map(v=>{
   const code=v[0];
   return `<a href="${e(D.links[code])}" rel="noreferrer noopener" target="_blank">${e(code)} &nbsp;${pair(...refLabel(code,v.slice(1).trim()))} ${icon('external')}</a>`;
  }).join('');
  const [kz,ke]=refGroup(k);
  return `<div><strong>${kz===ke?words(kz):pair(kz,ke,recordedWords)} ${tagged('zh',e(z),'small')} ${tagged('en',words(en),'small')}</strong><div class="ref-links">${links}</div></div>`;
 }).join('');
}
const starter=['01-02','02-07','05-01','06-02','09-04','14-04'];
const voiceExample=byID.get('01-03'), auditionLabel=['GT3 的峰值功率转速','GT3 engine speed at peak power'];
const trackLabels=new Map();
for(const r of rows){const copy=[r.z,r.e];trackLabels.set(r.e,copy);trackLabels.set(r.ce,copy)}
for(const g of sections){const copy=[g.z,g.e];trackLabels.set(g.e,copy);trackLabels.set(g.eng,copy)}
for(const [,,z,en,,ce] of D.photos)trackLabels.set(ce,[z,en]);
const trackKinds={word:['英文单词','English word'],term:['完整术语','Full term'],sentence:['英文释义','English explanation']};
// The English lookup key is already the gloss for most words; expand units,
// acronyms, and technical meanings that the Chinese lexicon spells out.
const englishGloss={
 valve:'engine valve / valve',gear:'gear position / gear',gears:'gear positions / gears',ratio:'ratio / gear ratio',
 timing:'engine timing / elapsed time',sump:'oil collection chamber / oil pan',speed:'speed / rotational speed',
 bore:'cylinder bore',stroke:'piston stroke',camber:'wheel camber',boxer:'flat-opposed engine',
 track:'track width / racetrack',weight:'weight / mass',standard:'standard equipment / standard',
 pdk:'Porsche dual-clutch transmission',pccb:'Porsche Ceramic Composite Brake',pasm:'Porsche Active Suspension Management',
 dfi:'direct fuel injection',vtg:'variable turbine geometry',awd:'all-wheel drive',rwd:'rear-wheel drive',
 rpm:'revolutions per minute',hp:'mechanical horsepower','hp/l':'horsepower per liter',kw:'kilowatts',
 lb:'pounds','lb·ft':'pound-feet','n·m':'newton meters',mph:'miles per hour',mpg:'miles per US gallon',
 'km/h':'kilometers per hour',ft:'feet','in.':'inches',mm:'millimeters',kg:'kilograms',l:'liters',s:'seconds',gal:'gallons',
 tbd:'to be determined','n/a':'not applicable',epa:'US Environmental Protection Agency',cd:'drag coefficient',
 doppelkupplung:'dual clutch (German)',et:'wheel offset','4s':'all-wheel-drive S variant',
 gvw:'gross vehicle weight','m²':'square meters','cm³':'cubic centimeters','ft³':'cubic feet',
 'l/100 km':'fuel consumption in liters per 100 kilometers','lb/hp':'weight per horsepower in pounds per horsepower',
 'us gal':'US gallons',psi:'pounds-force per square inch',bar:'bar (unit of pressure)',my:'model year',
 j:'rim flange profile code',r:'radial tire construction',zr:'high-speed radial tire designation',
 nist:'US National Institute of Standards and Technology',us:'United States',eu:'European Union',
 gt3:'GT3 model',gts:'GTS model',turbo:'turbocharging / Turbo model'
};
function trackLabel({key,id,kind,context}){
 if(context==='audition')return auditionLabel;
 if(kind!=='word')return trackLabels.get(key)||trackKinds[kind];
 const lower=key.toLowerCase(), zh=D.lexicon[key]||D.lexicon[lower], r=byID.get(id);
 const en=key==='S'?'S variant':englishGloss[lower]||key;
 if(zh)return r?[`${zh} / ${r.z}`,`${en} / ${r.e}`]:[zh,en];
 return r?[`所在条目 · ${r.z}`,`From: ${r.e}`]:trackKinds.word;
}
function listVoice(){
 const terms=ids=>[...ids].map(id=>({key:byID.get(id).e,id,kind:'term'}));
 const entries=terms(savedRows);
 for(const [key,meta] of savedWords){
  // Old v1 records have a Chinese label. Only use it to identify the special
  // audition context; the current labels come from the key, kind and row ID.
  const context=key===voiceExample.ce&&(meta.context==='audition'||meta.label===auditionLabel[0])?'audition':undefined;
  entries.push({key,id:meta.id,kind:meta.kind||'word',context});
 }
 return entries.length?entries:terms(starter);
}
function renderVocabHelp(){
 const [z,en]=savedWords.size+savedRows.size?['点扬声器复习已收藏的单词、术语或例句。','Select a speaker to review a saved word, term or example sentence.']:['可以先听这六个常用术语。用参数旁的书签收藏整项，用播放条上的书签收藏单词。','Start with these six common terms. Bookmark a specification to save the whole item, or use the player bookmark to save a word.'];
 $('vocabhelp').innerHTML=pair(z+(localOK?' 收藏保存在当前浏览器。':' 收藏保留至本次页面关闭。'),en+(localOK?' Favorites are saved in this browser.':' Favorites are kept only until you close this page.'));
}
function renderVocab(){
 const cnt=savedWords.size+savedRows.size;
 $('navcount').textContent=cnt?String(cnt):'';
 $('vocabcount').textContent=cnt?'('+cnt+')':'';
 renderVocabHelp();
 $('vocab').innerHTML=listVoice().map(item=>{
  const {key,id,kind,context}=item, r=byID.get(id), term=kind==='term'&&r&&r.e===key;
  const [z,en]=trackLabel(item);
  const word=key==='in.'?`<button type="button" class="word" data-say="in." lang="en" aria-label="${e(languageText(wordLabel(key,'in')))}">in</button>`:words(key);
  const remove=pair('移除','Remove');
  return `<article class="vocab-card" data-origin="${e(id||'')}"${context==='audition'?' data-track-context="audition"':''}><div class="voc-top"><div lang="en">${word}</div>${sayButton(key,kind)}</div><p>${tagged('zh',e(z)+(term?'　'+words(r.cz):''))} ${tagged('en',e(en)+(term?' '+words(r.ce):''))}</p>
  <div class="btnline">${r?`<button data-view="${e(r.id)}">${pair('查看参数','View specification')} ↗</button>`:'<span></span>'}${term?favoriteButton(r,true):`<button class="del" data-drop="${e(key)}">${remove}</button>`}</div></article>`;
 }).join('');
 updateFavorites();updateKeep();
}
function updateFavorites(){
 for(const el of all('[data-fav]')){
  const r=byID.get(el.dataset.fav);if(!r)continue;
  const on=savedRows.has(r.id), label=languageText(favoriteLabel(r,on));
  el.setAttribute('aria-pressed',String(on));el.setAttribute('aria-label',label);el.title=label;
 }
}
function fav(id){
 if(!byID.has(id))return;
 if(savedRows.has(id))savedRows.delete(id);else savedRows.add(id);
 savePrefs();renderVocab();if(onlySaved)renderSpecs()
}
function updateKeep(){
 const on=playing&&(playing.kind==='term'&&byID.get(playing.id)?.e===playing.key?savedRows.has(playing.id):savedWords.has(playing.key));
 const label=languageText(on?['取消收藏','Remove from favorites']:['收藏所听内容','Save this audio to favorites']);
 $('keepword').setAttribute('aria-pressed',String(!!on));$('keepword').setAttribute('aria-label',label);$('keepword').title=label;
}
function addListening(){
 if(!playing)return;
 const {key,id,kind,context}=playing;
 if(kind==='term'&&byID.get(id)?.e===key){fav(id);return}
 if(savedWords.has(key))savedWords.delete(key);else savedWords.set(key,{id,kind,context});
 savePrefs();renderVocab();
}

let playing=null,mark=null,seq=0,queue=[],groupN=0,pronState=null;
const playerMessages={
 stopped:['已停止','Stopped'],
 blocked:['请允许播放后重试','Allow audio playback, then try again.'],
 failed:['音频加载失败，可点重播','Audio could not load. Select Replay to try again.']
};
function pronunciationCopy(){
 const {phase,position,total}=pronState;
 if(playerMessages[phase])return playerMessages[phase];
 const [z,en]=trackLabel(playing);
 if(phase==='review')return [`复习 ${position} / ${total}　${z}`,`Review ${position} / ${total} · ${en}`];
 if(phase==='complete')return [`复习完成　${z}`,`Review complete · ${en}`];
 return [z,en];
}
function setPlayerState(phase,position,total){
 pronState={phase,position,total};
 const copy=pronunciationCopy();
 $('pron-state').innerHTML=pair(...copy);$('pron-state').title=languageText(copy);
}
function getRecording(voice,idx){
 if(!audioDB.voices.includes(voice)||!Number.isInteger(idx)||idx<0||idx>=audioDB.count)return null;
 const file=audioDB.clips[voice][idx];
 return file?new URL(voice+'/'+file+'.mp3',specAssets).href:null;
}
function setNarrator(value,store=true){
 if(!audioDB.voices.includes(value))return;
 narrator=value;
 for(const n of all('[data-voice]'))n.setAttribute('aria-pressed',String(n.dataset.voice===value));
 if(store)savePrefs();
}
const player=new Audio();player.preload='none';player.playsInline=true;
function renderGroupButton(){$('playgroup').innerHTML=groupN?pair('停止朗读','Stop review'):pair('依次朗读','Play in order')}
function resetQueue(){queue=[];groupN=0;renderGroupButton()}
function halt(hide=false){
 ++seq;resetQueue();player.pause();player.onended=player.onerror=null;player.removeAttribute('src');player.load();
 $('eq').classList.remove('playing');mark?.classList.remove('heard');$('pause').disabled=true;
 if(hide)$('player').hidden=true;else setPlayerState('stopped');
}
function playTrack(msg,target=null,isGroup=false){
 if(!isGroup)resetQueue();
 const serial=++seq;
 player.pause();player.onended=player.onerror=null;
 playing=msg;
 mark?.classList.remove('heard');mark=target;mark?.classList.add('heard');
 const key=msg.key, text=key==='in.'?'in':key;
 $('player').hidden=false;$('spoken').textContent=text;$('spoken').title=text;
 if(isGroup)setPlayerState('review',groupN-queue.length,groupN);else setPlayerState('playing');
 $('pause').disabled=false;updateKeep();
 const url=getRecording(narrator,recordingIndex(key));let didFail=false;
 const failed=err=>{
  if(seq!==serial||didFail)return;didFail=true;
  resetQueue();$('eq').classList.remove('playing');$('pause').disabled=true;mark?.classList.remove('heard');
  const phase=err?.name==='NotAllowedError'?'blocked':'failed';
  setPlayerState(phase);note(phase);
 };
 player.onended=()=>{
  if(seq!==serial)return;
  $('eq').classList.remove('playing');mark?.classList.remove('heard');
  if(queue.length){const next=queue.shift();playTrack(next,null,true);return}
  $('pause').disabled=true;setPlayerState(isGroup?'complete':'finished');resetQueue();
 };
 if(!url){failed();return}
 player.src=url;
 player.onerror=failed;player.defaultPlaybackRate=Number($('rate').value);player.playbackRate=Number($('rate').value);player.preservesPitch=true;
 $('eq').classList.add('playing');
 const p=player.play();if(p&&p.catch)p.catch(failed);
}
function playClicked(b){
 const tr=b.closest('[data-rid]'),origin=b.closest('[data-origin]');
 const id=tr?.dataset.rid||origin?.dataset.origin||'';
 const kind=b.dataset.kind||(b.classList.contains('word')?'word':'term'), key=b.dataset.say;
 const context=kind==='sentence'&&key===voiceExample.ce&&(b.dataset.audition||origin?.dataset.trackContext==='audition')?'audition':undefined;
 playTrack({key,id,kind,context},b)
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
  const n=Number(a.model);if(selected.length===1&&selected[0]===n){note('model');return}
  selected=selected.includes(n)?selected.filter(v=>v!==n):[...selected,n].sort((x,y)=>x-y);
  if(selected.length<2)onlyDifferent=false;
  renderChoices();renderSpecs();return;
 }
 if('parts'in a){if(b.classList.contains('go')){selected=[0,1,2,3,4];onlyDifferent=false;renderChoices()}changePart(Number(a.parts));return}
 if('view'in a)return focusRow(a.view);
 if('fav'in a)return fav(a.fav);
 if('drop'in a){savedWords.delete(a.drop);savePrefs();renderVocab();return}
 if('reset'in a){reset(a.reset==='0'?0:1);jumpTo('guide');return}
 if('up'in a){jumpTo('guide');return}
 switch(b.id){
 case 'getfiles':menu($('filemenu').hidden);break;
 case 'keepword':addListening();break;
 case 'pause':halt();break;
 case 'close':halt(true);break;
 case 'repeat':if(playing)playTrack(playing,mark);break;
 case 'reset':reset();break;
 case 'playgroup':if(groupN){halt();break}queue=listVoice();groupN=queue.length;renderGroupButton();playTrack(queue.shift(),null,true);break;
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
  const area=ev.target.closest('[data-rid]'), dict=all('.word',area).filter(word=>{
   const lang=word.closest('[data-ai-lang]')?.dataset.aiLang;
   return !lang||languageMode==='bilingual'||lang===languageMode;
  });
  const n=dict.indexOf(ev.target),offset=ev.key==='ArrowRight'?1:-1;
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
document.addEventListener('autoindustry:languagechange',({detail})=>{
 if(!modes.includes(detail?.mode)||detail.mode===languageMode)return;
 languageMode=detail.mode;
 // Keep the rendered controls and their focus, current photo, and active audio intact.
 for(const el of all('[data-reader-attrs]')){
  for(const [name,copy] of Object.entries(JSON.parse(el.dataset.readerAttrs)))el.setAttribute(name,languageText(copy));
 }
 for(const el of all('option[data-reader-option]'))el.textContent=languageText(JSON.parse(el.dataset.readerOption));
 for(const el of all('.word[data-say]'))el.setAttribute('aria-label',languageText(wordLabel(el.dataset.say,el.textContent)));
 labelPhoto();updateFavorites();updateKeep();
 if(pronState)$('pron-state').title=languageText(pronunciationCopy());
});
setNarrator(narrator,false);
for(const demo of all('[data-audition]')){
 demo.dataset.say=voiceExample.ce;demo.dataset.kind='sentence';demo.dataset.origin=voiceExample.id;
}
for(const el of all('[data-intro-term], #pdkname'))el.innerHTML=words(el.textContent);
$('spoken').lang='en';renderGroupButton();
if(['0.7','0.85','1','1.2'].includes(String(data.speed)))$('rate').value=String(data.speed);
setPhoto(slide);renderQuick();renderChoices();renderSpecs();renderRefs();renderVocab();navMark();
$('loading')?.remove();
$('getfiles').disabled=false;
if($('auditions'))$('auditions').hidden=false;
const deeplink=location.hash.slice(1);
if(deeplink.startsWith('item-')&&byID.has(deeplink.slice(5)))focusRow(deeplink.slice(5));
if(/^part-(?:[1-9]|1[0-5])$/.test(deeplink))changePart(+deeplink.slice(5));
