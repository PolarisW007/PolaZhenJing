import * as T from 'three'
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js'
import {mergeGeometries} from './vendor/BufferGeometryUtils.js'
export function front({part,tick,detail=1}){
 const hi=detail!==0,signs=[-1,1]
 const tau=Math.PI*2,V=(...a)=>new T.Vector3(...a),P=(color,metalness=.35,roughness=.4)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
 const satin=P(0x85939c,.7),alloy=P(0xc2c8c9,.75,.32),steel=P(0x545e65,.73),carbon=P(0x343b3f,.25),rubber=P(0x22282c,.07,.73),red=P(0xbb3933),blue=P(0x2772a8),gold=P(0xd6a863,.65),copper=P(0xae6b41),green=P(0x33655d),glass=P(0xd1d5c4,.1,.62),orange=P(0xdd721a),cloth=P(0x34393c,0,.95)
 const make=(g,geo,m,p,rot)=>{let a=new T.Mesh(geo,m);a.position.set(...p);if(rot)a.rotation.set(...rot);g.add(a);return a}
 const box=(g,p,dim,m,b=.002,rot)=>make(g,b&&(hi||b>.005)?new RoundedBoxGeometry(...dim,b>.018&&hi?2:1,b):new T.BoxGeometry(...dim),m,p,rot)
 const cyl=(g,p,r,h,m,ax='y',n=24)=>make(g,new T.CylinderGeometry(r,r,h,hi?n:Math.max(6,Math.round(n*.57))),m,p,ax==='x'?[0,0,Math.PI/2]:ax==='z'?[Math.PI/2,0,0]:null)
 const tor=(g,p,r,t,m,ax='z')=>make(g,new T.TorusGeometry(r,t,hi?6:4,hi?36:20),m,p,ax==='x'?[0,Math.PI/2,0]:ax==='y'?[Math.PI/2,0,0]:null)
 const pipe=(g,pts,r,m)=>make(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),pts.length*(hi?5:3),r,hi?8:5,false),m,[0,0,0])
 const rod=(g,a,b,w,h,m)=>{let v=V(...b).sub(V(...a));let k=box(g,V(...a).addScaledVector(v,.5).toArray(),[v.length(),h,w],m,Math.min(.009,w/4));k.quaternion.setFromUnitVectors(V(1,0,0),v.normalize());return k}
 // Swept solids are generated in model units, including blade pitch and duct flanges.
 const {sin,cos,PI}=Math
 const grid=(g,n,m,fn,mat)=>{
  const vertices=[],uv=[],idx=[]
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   vertices.push(...fn(i/n,j/m));uv.push(i/n,j/m)
   if(i<n&&j<m){const a=j*(n+1)+i,b=a+n+1;idx.push(a,b,a+1,b,b+1,a+1)}
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx);geo.computeVertexNormals()
  return make(g,geo,mat,[0,0,0])
 }
 const poly=(g,p,points,h,m,bevel=.003,rot=[-PI/2,0,0],holes=[])=>{
  const contour=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  for(const [x,y,r] of holes){let path=new T.Path();path.absarc(x,y,r,0,tau,true);contour.holes.push(path)}
  const b=Math.min(bevel,h*.38)
  const geo=new T.ExtrudeGeometry(contour,{depth:h-b*2,bevelEnabled:!!b,bevelSize:b,bevelThickness:b,bevelSegments:hi?2:1,curveSegments:hi?10:6})
  geo.translate(0,0,b-h/2)
  return make(g,geo,m,p,rot)
 }
 const bolt=(g,x,y,z,r=.007,axis='y')=>{
  cyl(g,[x,y,z],r,.0027,satin,axis,12);cyl(g,[x,y,z],r*.71,.007,steel,axis,6)
 }
 const cuff=(g,p,r=.016,axis='x')=>{
  cyl(g,p,r,.011,alloy,axis,18)
  box(g,[p[0],p[1]+r*.88,p[2]],[.012,.007,.012],steel,0)
 }
 const frame=(g,p,w,h,d,m,r=.006,rot=[-PI/2,0,0])=>{
  const outline=(path,w,h)=>{let a=w/2,b=h/2;path.moveTo(-a+r,-b);path.lineTo(a-r,-b);path.quadraticCurveTo(a,-b,a,-b+r);path.lineTo(a,b-r);path.quadraticCurveTo(a,b,a-r,b);path.lineTo(-a+r,b);path.quadraticCurveTo(-a,b,-a,b-r);path.lineTo(-a,-b+r);path.quadraticCurveTo(-a,-b,-a+r,-b);return path}
  const sh=outline(new T.Shape(),w,h)
  sh.holes.push(outline(new T.Path(),w-.012,h-.012))
  const geo=new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:hi?4:2}).translate(0,0,-d/2)
  return make(g,geo,m,p,rot)
 }
 const list=[]
 function add(id,name,what,page,pos,offset,options={}){
  let a=part(id,id==='gasPedal'?'cabin':page<20?'body':page<91?'electric':page<116?'aux':'cabin',name,what,page,pos,offset,options);list.push(a);return a
 }
 const zero=[0,0,0],at=(x,y,z)=>[x,y,z]
 let g=add('floor','乘员舱地板','座椅下方的板件、压筋和横梁一起抵抗车身扭转。沿中间隆起的通道向后看，可以找到变速箱。',7,[0,.205,0],[0,-.6,0],{shell:true})
 for(let s of [-1,1]){
  box(g,[0,0,s*.419],[1.675,.015,.678],steel,.006)
  for(let k=0;k<6;k++)box(g,[0,.011,s*(.195+k*.095)],[1.427,.014,.028],satin,.006)
  box(g,[0,.065,s*.109],[1.63,.139,.022],steel,.005)
 }
 box(g,[0,.131,0],[1.63,.016,.23],steel)
 for(let s of [-1,1]){
  const side={place:s>0?'左侧':'右侧'},sideP=parent=>({...side,parent})
  g=add('rockerRail','门槛梁','打开车门，脚下那条长边内部有空心加强梁。它把前后柱接在一起，帮助车门开口保持形状。',7,[.015,.239,.768*s],[.04,-.4,s*.84],sideP('floor'))
  box(g,zero,[1.847,.126,.109],satin,.021)
  for(let v of [-1,1])box(g,[0,.062*v,.003],[1.765,.012,.127],alloy)
  for(let i=-5;i<6;i++)cyl(g,[i*.14,.071,0],.008,.007,steel)
  g=add('pillarA','前风挡立柱','挡风玻璃侧面斜着向上的梁叫 A 柱。它接住车顶前端，下面通向门槛和前围。',7,zero,[-.25,.55,s*.71],sideP('floor'))
  rod(g,[-.831,.213,s*.755],[-.796,.84,s*.699],.078,.068,satin);rod(g,[-.796,.84,s*.699],[-.18,1.217,s*.567],.046,.048,satin)
  g=add('pillarB','门后立柱','B 柱在前门后缘，支撑锁扣和安全带上部锚点。门关上后，沿门缝就能找到它。',7,zero,[.15,.84,s*.8],sideP('floor'))
  rod(g,[.468,.241,s*.779],[.453,.812,s*.725],.065,.088,satin);rod(g,[.453,.812,s*.725],[.388,1.214,s*.564],.05,.069,satin)
  g=add('cant','车顶边梁','从前风挡绕过门窗上方，边梁连到车尾两侧。它与立柱围成门洞，承接车顶的载荷。',7,zero,[.5,.89,s*.48],sideP('floor'))
  pipe(g,[[-.189,1.21,s*.558],[.113,1.247,s*.561],[.45,1.21,s*.565],[.84,1.089,s*.563],[1.12,.824,s*.62],[1.258,.6,s*.602]],.026,satin)
  g=add('beltSpool','安全带卷收器','缓慢拉动时织带能自由伸缩，急剧拉动时锁止机构限制继续放带。圆筒里卷着平时用不到的长度。',14,[.394,.41,.696*s],[.52,.33,1.26*s],side)
  cyl(g,zero,.049,.065,carbon,'z');for(let k of [-1,1])cyl(g,[0,0,k*.037],.052,.008,steel,'z')
  box(g,[.033,.012,0],[.027,.126,.1],alloy,.008)
  cyl(g,[0,0,.043*s],.032,.011,rubber,'z');bolt(g,0,0,.051*s,.013,'z')
  g=add('beltTape','安全带织带','织带把乘员的运动约束在座椅附近。看它如何穿过肩部导向环，再回到下锚点。',14,zero,[.36,.56,1.48*s],sideP('beltSpool'))
  const webbing=new T.CatmullRomCurve3([[.436,.406,.695*s],[.421,.757,.682*s],[.404,.905,.672*s],[.38,.918,.665*s],[.358,.893,.659*s],[.288,.669,.647*s],[.168,.296,.656*s],[.162,.254,.671*s]].map(a=>V(...a)),false)
  const weave=(u,v)=>{
   const q=webbing.getPoint(u),angle=.46*Math.sin(u*PI)
   return [q.x+.046*(v-.5)*sin(angle),q.y,q.z+.046*(v-.5)*cos(angle)]
  }
  grid(g,hi?50:32,2,weave,cloth)
  for(let j of [0,1])pipe(g,Array.from({length:20},(_,i)=>weave(i/19,j)),.0013,rubber)
  frame(g,[.383,.901,.667*s],.064,.041,.012,carbon,.009,[0,PI/2,0])
  box(g,[.163,.258,.671*s],[.033,.059,.011],steel,.003)
  bolt(g,.162,.247,s*.678,.013,'z')
  for(let f of [-1,1]){
   const F=f<0,place=(s>0?'左':'右')+(F?'前':'后'),z=s*(F?.491:.545)
   g=add(F?'frontRail':'rearRail',F?'前纵梁':'后纵梁',F?'车头里面的长梁把防撞梁传来的力向乘员舱两边分散。较薄的变形区帮助逐段吸收能量。':'在后轮与动力总成之间找这对大梁。它连接后部支承，把悬架和动力总成的反力送回车身。',7,[f*1.337,F?.31:.599,z],[f*.61,-.51,s*.335],{place,parent:'floor'})
   const web=[[ -.572,-.042],[-.413,-.043],[-.283,-.039],[.427,-.045],[.57,-.032],[.57,.042],[.279,.049],[.08,.044],[-.315,.05],[-.57,.037]]
   const holes=[-.428,-.26,.014,.296,.443].map((v,j)=>[v,j%2?.007:-.005,j%2?.012:.019])
   poly(g,zero,web,.08,satin,.004,[0,0,0],holes)
   for(let i of signs){
    box(g,[0,.046*i,0],[1.126,.009,.104],alloy,.004)
    for(let j=-4;j<=4;j++)cyl(g,[j*.124,.051*i,.043*s],.005,.002,steel,'y',9)
   }
   for(let i of [-.345,-.118,.157,.368]){
    box(g,[i,.001,.043*s],[.021,.079,.007],satin,.003,[0,0,.14])
    if(hi)bolt(g,i,.028,.046*s,.005,'z')
   }
   g=add('crashBox','溃缩吸能盒','防撞横梁后面的短盒有预制折痕。受到纵向撞击时，它能通过变形吸收一部分能量。',14,[f*1.98,F?.329:.585,z],[f*1.14,-.31,s*.33],{place,parent:F?'frontBeam':'rearBeam'})
   box(g,zero,[.153,.076,.076],satin,.009);for(let i=-2;i<=2;i++)box(g,[i*.022,0,0],[.009,.079,.079],steel)
   for(let k of [-1,1])box(g,[.077*k,0,0],[.007,.114,.099],alloy)
   g=add('tower','减振器塔座','顺着减振器往上找，顶端固定在这圈加强结构上。路面带来的冲击由此传入车身。',7,[f*1.225,F?.749:.764,s*(F?.581:.59)],[f*.4,.691,s*.588],{place,parent:'floor'})
   tor(g,zero,.078,.018,satin,'y');for(let j=0;j<3;j++)cyl(g,[.079*Math.sin(j*tau/3),.021,.079*Math.cos(j*tau/3)],.011,.018,alloy,'y',6)
   g=add('liner','轮拱内衬','这道弧形挡板接住车轮甩起的砂石和水。前轮罩还藏着能听见水花的声学探头。',16,[f*1.225,F?.33975:.3582,s*(F?.738:.735)],[f*.48,.56,s*1.09],{place,shell:true})
   let geo=new T.CylinderGeometry(F?.386:.405,F?.386:.405,F?.252:.274,hi?60:34,1,true,-.23,Math.PI+.46)
   geo.rotateX(-Math.PI/2);geo.rotateZ(Math.PI/2);make(g,geo,rubber,zero)
   for(let i=-2;i<=2;i++)make(g,new T.TorusGeometry(F?.387:.406,.003,hi?6:4,hi?42:23,Math.PI+.46),carbon,[0,0,i*.048],[0,0,-.23])
  }
 }
 for(let f of [-1,1]){
  g=add(f<0?'frontBeam':'rearBeam',f<0?'前防撞横梁':'后防撞横梁','保险杠外皮里面有一根横跨车宽的金属梁。它把局部受力分给两边的吸能盒。',9,[f*2.069,f<0?.332:.584,0],[f*1.495,-.115,0],{parent:'floor'})
  box(g,zero,[.062,.095,1.24],alloy,.013)
  for(let s of [-1,1])box(g,[-.043*f,0,s*.695],[.052,.095,.203],alloy,.012,[0,-.47*s*f,0])
 }
 for(let x of [-.65,-.1,.393]){
  g=add('crossRail','地板横梁','横梁藏在座椅和脚垫下方。把它和两边的门槛接起来，地板就不容易扭曲。',7,[x,.231,0],[x*.45,-.78,.01],{parent:'floor',place:x<-.2?'前排脚下':x>0?'后排前方':'座垫下'})
  box(g,zero,[.085,.055,1.46],satin,.01)
  for(let s of [-1,1])for(let j of [.194,.516])cyl(g,[0,.034,s*j],.013,.016,steel,'y',6)
 }
 g=add('frunk','前行李厢内胆','掀开前盖可以放行李。911 的发动机装在车尾，因此两只前轮之间能腾出一个下沉的储物空间。',122,[-1.433,.552,0],[-1.04,.94,0],{shell:true})
 // Formed felt tub. A smaller base flares up to the sloping front weatherstrip.
 const outline=(t,h)=>{
  let p=t*tau,spow=(n)=>Math.sign(n)*Math.abs(n)**.32
  const x=(.251+.059*h)*spow(cos(p)),z=(.355+.087*h)*spow(sin(p))*(1+.076*x)
  return [x,-.205+(.376+.106*x)*h,z]
 }
 grid(g,hi?80:40,7,outline,cloth)
 grid(g,hi?80:40,2,(u,v)=>{const [x,y,z]=outline(u,0);return [v*x,y,z*v]},cloth)
 for(let i=-2;i<=2;i++)box(g,[.082*i,-.198,0],[.027,.008,.595],rubber,.004)
 for(let h of [0,.956,1]){
  const pts=Array.from({length:41},(_,j)=>outline(j/40,h))
  const geo=new T.TubeGeometry(new T.CatmullRomCurve3(pts.slice(0,-1).map(p=>V(...p)),true),hi?100:56,h===1?.011:.006,hi?9:5,true)
  make(g,geo,h===1?rubber:carbon,zero)
 }
 for(let s of signs){
  for(const t of [-.16,.16]){
   box(g,[t,-.128,s*.37],[.061,.061,.017],rubber,.007)
   tor(g,[t,-.109,s*.353],.018,.0028,alloy)
   bolt(g,t,-.135,s*.36,.006,'z')
  }
  box(g,[.195,.091,.422*s],[.079,.047,.013],carbon,.006)
  box(g,[.195,.091,.414*s],[.058,.024,.007],glass,.003)
  for(let k=0;k<4;k++)bolt(g,-.18+.117*k,.108+.012*k,s*.434,.007,'z')
 }
 box(g,[-.305,.126,0],[.034,.055,.132],rubber,.006)
 frame(g,[-.314,.153,0],.04,.082,.005,steel)
 g=add('gasTank','燃油箱','油箱布置在车身前部。汽油需要沿底部管线送到后面，再由高压泵加压。',94,[-.938,.432,-.091],[-.7,-.5,.265],{shell:true})
 // Fig. 267. A recessed centre, offset service aperture and lobes formed around the tunnel.
 const tankPlan=[[-.12,-.312],[-.072,-.344],[.105,-.334],[.133,-.271],[.124,-.154],[.09,-.115],[.102,-.07],[.129,-.053],[.129,.154],[.092,.187],[.124,.219],[.124,.308],[.078,.33],[-.085,.333],[-.129,.28],[-.124,.169],[-.042,.141],[-.02,.108],[-.024,.035],[-.054,.016],[-.119,-.005],[-.134,-.135],[-.113,-.183]]
 poly(g,[0,-.006,0],tankPlan,.209,rubber,.022,undefined,[[.008,.096,.048]])
 poly(g,zero,tankPlan,.008,carbon,.002,undefined,[[.008,.096,.048]])
 box(g,[.031,.091,-.056],[.172,.058,.367],carbon,.024)
 for(const z of [-.246,.24]){
  box(g,[-.013,.073,z],[.232,.101,.142],rubber,.031)
  for(let n=-1;n<=1;n++)box(g,[z>0?-.085:-.008,.125,z+n*.035],[z>0?.043:.172,.017,.021],carbon,.007)
  const p=[[-.126,.11,z],[-.15,.079,z],[-.151,-.083,z],[-.109,-.123,z],[.094,-.124,z],[.15,-.059,z],[.15,.081,z],[.126,.11,z]]
  const path=new T.CatmullRomCurve3(p.map(v=>V(...v)))
  grid(g,hi?54:26,1,(u,v)=>{let a=path.getPoint(u);return [a.x,a.y,a.z+.029*(v-.5)]},satin)
  for(const j of signs)bolt(g,j*.121,.114,z,.011)
 }
 cyl(g,[.011,.129,.223],.059,.016,alloy)
 tor(g,[.011,.136,.223],.055,.005,steel,'y')
 cyl(g,[-.002,.12,-.098],.078,.047,carbon)
 tor(g,[-.002,.143,-.098],.07,.005,rubber,'y')
 pipe(g,[[.081,.113,-.265],[.134,.101,-.273],[.145,.126,-.123],[.105,.14,-.098]],.007,rubber)
 g=add('pumpLow','低压燃油泵','先从油箱取油，保持供油管里有足够燃油。发动机附近的高压泵再接手。',94,[-.94,.525,-.189],[-.85,.67,-.399],{parent:'gasTank'})
 cyl(g,[0,-.057,0],.054,.131,glass)
 cyl(g,[0,.031,0],.033,.083,steel)
 cyl(g,[0,.068,0],.075,.016,alloy)
 tor(g,[0,.077,0],.065,.007,steel,'y')
 for(let i=0;i<10;i++)bolt(g,.066*cos(i*tau/10),.083,.066*sin(i*tau/10),.0058)
 for(let j of signs){
  cyl(g,[j*.023,.095,0],.01,.034,glass)
  pipe(g,[[j*.023,.104,0],[j*.023,.105,-.037],[j*.051,.089,-.056]],.006,j===1?rubber:copper)
 }
 box(g,[.002,.089,.033],[.034,.018,.023],carbon,.004)
 pipe(g,[[0,-.057,.051],[.013,-.066,.098],[.013,-.094,.157]],.0025,satin)
 box(g,[.013,-.095,.165],[.046,.032,.043],rubber,.007)
 g=add('feed','燃油供给管','燃油走的是一条很长的细管。跟着管子从前部油箱一直追到发动机上的高压泵。',94,zero,[.2,-.949,-.36],{parent:'gasTank'})
 pipe(g,[[-.94,.628,-.19],[-1.073,.545,-.389],[-.846,.2,-.465],[-.61,.177,-.481],[.67,.177,-.481],[1.245,.253,-.461],[1.45,.532,-.272]],.0095,steel)

 for(let s of [-1,1]){
  let side={place:s>0?'左侧':'右侧'},pos=[-1.901,.398,.613*s]
  const shape=(g,y,z,m)=>{
   const finCount=hi?51:32
   box(g,zero,[.039,y,z],m,.004)
   for(let i=0;i<finCount;i++){
    let h=(i+.5)*y/finCount-y/2
    box(g,[-.021,h,0],[.005,.0016,z],m===alloy?steel:alloy,0)
    if(hi)box(g,[.02,h,0],[.004,.0016,z],satin,0)
   }
   for(let i of signs){
    box(g,[0,0,i*(z/2+.008)],[.048,y+.01,.022],carbon,.009)
    box(g,[0,y*.5*i,0],[.053,.007,z+.024],alloy,0)
    cyl(g,[.036,i*y*.379,i*z*.494],.015,.052,carbon,'x')
    cuff(g,[.048,i*y*.379,i*z*.494],.016)
    for(let j=-3;j<=3;j++)box(g,[-.024,y*j*.119,i*(z*.5+.005)],[.007,.009,.016],steel,0)
    for(const j of signs)bolt(g,-.027,j*y*.466,i*z*.494,.005,'x')
   }
   g.rotation.y=-.46*s
  }
  g=add('radiator','前散热器','发动机在车尾，冷却液却会穿过车底来到车头。散热片把热量交给迎面吹来的空气。',111,pos,[-.765,.41,.777*s],side)
  shape(g,.223,.342,steel)
  g=add('condenser','空调冷凝器','在散热器前方还叠着一层薄片。空调制冷剂在这里把热交给车外空气，并由气态冷凝成液态。',115,[-1.956,.398,.581*s],[-1.078,.23,.873*s],side)
  shape(g,.219,.338,alloy)
  const h=add('fan','散热风扇','堵车时迎面风减弱，风扇主动抽气穿过散热片。它也帮助空调冷凝器散热。',111,[-1.84,.398,.626*s],[-.475,.196,.792*s],{...side,parent:'radiator'})
  h.rotation.y=-.46*s
  // Fig. 323. The electric motor and its support stay put when the swept rotor spins.
  const a=new T.Group();h.add(a);list.push(a)
  const ring=(g,x,r,length,mat)=>make(g,new T.CylinderGeometry(r,r,length,hi?72:40,1,true),mat,[x,0,0],[0,0,PI/2])
  ring(h,.002,.116,.036,carbon)
  ring(a,0,.108,.019,rubber)
  for(const j of signs)tor(h,[j*.016,0,0],.116,.0026,rubber,'x')
  cyl(h,[.033,0,0],.031,.035,steel,'x')
  for(let n=0;n<3;n++){
   const k=n*tau/3
   rod(h,[.023,.023*cos(k),.023*sin(k)],[.023,.116*cos(k+.22),.116*sin(k+.22)],.009,.005,carbon)
  }
  pipe(h,[[.052,0,0],[.044,.032,.015],[.034,.1015,.021],[.029,.108,.054],[.021,.078,.13]],.0036,rubber)
  box(h,[.021,.076,.135],[.016,.014,.027],carbon,.003)
  cyl(a,zero,.038,.032,carbon,'x',40)
  cyl(a,[-.018,0,0],.009,.006,satin,'x')
  for(let i=0;i<9;i++){
   const offset=i*tau/9
   const point=(t,v)=>{
    const radius=.035+.073*t
    const theta=offset+.71*t*t-.145*t+(.59-.14*t)*(v-.5)
    const depth=(v-.5)*(.032-.014*t)+.004*sin(PI*v)+.003*sin(t*PI)
    return [depth,radius*cos(theta),radius*sin(theta)]
   }
   grid(a,hi?16:9,hi?5:3,point,rubber)
   if(hi)pipe(a,Array.from({length:6},(_,j)=>point(j/5,0)),.00062,carbon)
   if(i%3===0)bolt(a,-.016,.023*cos(offset),.023*sin(offset),.005,'x')
   cyl(a,[-.016,.029*cos(offset+.35),.029*sin(offset+.35)],.0036,.001,steel,'x',10)
  }
  tick(t=>a.rotation.x=t.ac||t.heat>.4?t.time*10:0)
  g=add(s>0?'supply':'returnPipe',s>0?'冷却液供水管':'冷却液回水管',s>0?'发动机水套把热传给冷却液。温度升高后，长管路把它送往车头。':'经过散热器的液体温度降低，顺着另一条长管回到水泵。两条管线一起形成回路。',110,zero,[.05,-.73,s*.737])
  pipe(g,[[1.86,.39,-.15],[1.63,.264,s*.44],[1.118,.195,s*.51],[.72,.155,s*.57],[-.71,.155,s*.57],[-1.39,.25,s*.432],[-1.779,.315,s*.501],[-1.907,.389,s*.476]],.016,s>0?copper:steel)
  for(let u=-1;u<=1;u++)cyl(g,[u*.65,.156,s*.57],.021,.034,alloy,'x')
 }
 g=add('thermostat','节温器','冷机时让冷却液主要在发动机附近循环。温度升高后，通往车头散热器的流路逐步开大。',110,[1.757,.289,.244],[.92,-.575,.55])
 cyl(g,zero,.042,.078,alloy);cyl(g,[0,-.021,0],.023,.142,steel,'z')
 for(let i=0;i<6;i++)tor(g,[0,.046+i*.007,0],.023,.003,alloy,'y')
 let valve=cyl(g,[0,.088,0],.031,.007,gold);tick(s=>valve.position.y=.088+.025*s.heat)
 g=add('tankCool','冷却液膨胀壶','液体受热会膨胀，这只壶为体积变化留出空间。壶盖还能参与调节回路压力。',111,[1.53,.63,.448],[.89,.69,.79])
 // Fig. 325. Moulded black expansion chamber and sealed filler neck.
 box(g,zero,[.194,.117,.125],rubber,.028)
 for(let k=-1;k<=1;k++)box(g,[k*.061,-.004,.019],[.069,.111,.113],carbon,.021)
 box(g,[0,.044,.002],[.205,.019,.152],rubber,.008)
 frame(g,[0,.037,.002],.207,.153,.007,steel,.019)
 box(g,[-.016,.058,-.003],[.153,.04,.095],carbon,.016)
 cyl(g,[-.039,.082,0],.032,.029,rubber)
 cyl(g,[-.039,.101,0],.035,.017,carbon)
 tor(g,[-.039,.094,0],.031,.0037,steel,'y')
 for(let k=0;k<16;k++){
  const a=k*tau/16
  box(g,[-.039+.035*cos(a),.103,.035*sin(a)],[.004,.014,.005],rubber,0,[0,-a,0])
 }
 box(g,[-.039,.11,0],[.044,.004,.012],steel,.001)
 for(let j of signs){
  pipe(g,[[j*.045,.061,.021],[j*.101,.05,.041],[j*.118,.009,.038],[j*.119,-.049,.059],[j*.142,-.06,.063]],.0105,rubber)
  cuff(g,[j*.132,-.059,.062],.012)
  cuff(g,[j*.118,-.003,.04],.012,'y')
  box(g,[j*.059,-.055,0],[.028,.039,.031],steel,.005)
  bolt(g,j*.059,-.074,0)
 }
 g=add('climate','空调箱','座舱前方的黑盒里有蒸发器、暖风芯体和分配风门。选除雾时，除湿后的气流可以吹向前风挡。',115,[-.742,.655,-.083],[-.56,.73,-.425],{shell:true})
 const casePlan=[[-.102,-.16],[-.075,-.193],[.079,-.194],[.108,-.156],[.097,.051],[.124,.096],[.118,.178],[.062,.214],[.03,.247],[-.074,.227],[-.103,.129]]
 poly(g,zero,casePlan,.21,rubber,.014)
 poly(g,[0,-.011,0],casePlan,.009,carbon,.002)
 frame(g,[0,.114,.016],.137,.341,.041,steel,.012)
 for(let j=-2;j<=2;j++)box(g,[0,.114,.016+j*.063],[.125,.029,.005],carbon,0)
 for(let k of signs){
  frame(g,[.119,.032,k*.099],.145,.089,.048,carbon,.017,[0,PI/2,0])
  frame(g,[.143,.032,k*.099],.151,.095,.007,steel,.016,[0,PI/2,0])
  box(g,[.105,.032,k*.099],[.018,.073,.127],rubber,.006)
  for(let i of signs)box(g,[.127,.032+i*.013,k*.099],[.031,.004,.126],satin,0,[0,0,-.22])
  box(g,[.107,-.054,.097*k],[.04,.068,.069],carbon,.008)
  cyl(g,[.129,-.053,.097*k],.021,.017,steel,'x')
  box(g,[.126,-.044,.068*k],[.027,.025,.02],blue,.002)
  for(const y of [-.071,-.028])bolt(g,.13,y,.117*k,.0048,'x')
 }
 for(let j=-4;j<=4;j++)box(g,[-.11,-.021,j*.035],[.019,.134,.004],carbon,0)
 pipe(g,[[0,-.083,-.063],[0,-.123,-.063],[.034,-.141,-.057]],.009,rubber)
 for(let [id,n,x,m,what] of [['evap','蒸发器',-.796,alloy,'低温制冷剂在这里吸热蒸发。空气经过后温度下降，部分水汽凝成水珠排走。'],['heater','暖风芯体',-.684,copper,'热冷却液流过小型换热器。让部分空气穿过它，就能把暖风送进座舱。']]){
  g=add(id,n,what,114,[x,.66,-.082],[x===-.796?-1.05:-.12,.732,-.393],{parent:'climate'})
  box(g,zero,[.034,.164,.335],m)
  for(let i=-11;i<=11;i++)box(g,[.019,.0069*i,0],[.006,.002,.335],steel,0)
  for(let z of [-1,1])cyl(g,[0,0,z*.166],.019,.188,alloy)
 }
 g=add('expansion','膨胀阀','制冷剂在进入蒸发器之前先节流降压。小小的阀口决定有多少制冷剂流过。',114,[-.837,.715,-.232],[-1.284,.746,-.21],{parent:'climate'})
 box(g,zero,[.045,.064,.045],alloy);for(let y of [-1,1])cyl(g,[.024,y*.018,0],.012,.037,gold,'x')
 let blower=add('blower','车厢鼓风机','按下风量键，会改变这只鼠笼形叶轮的转速。即使关闭制冷，鼓风机也能送风。',115,[-.749,.632,-.379],[-.372,.89,-.95],{parent:'climate'})
 cyl(blower,[0,-.047,0],.086,.01,carbon)
 cyl(blower,zero,.03,.107,steel)
 for(let j=0;j<34;j++){const k=j*tau/34;box(blower,[.079*Math.sin(k),0,.079*Math.cos(k)],[.003,.094,.014],carbon,0,[0,k+.39,0])}
 tor(blower,[0,.043,0],.08,.005,carbon,'y')
 tick(s=>blower.rotation.y=s.ac?s.time*7:0)
 g=add('acLines','制冷剂管路','低压气体从座舱回到压缩机，高压气体再流向车头冷凝器。它与发动机冷却液各走自己的管路。',114,zero,[0,-.46,-1.194])
 for(let j=0;j<2;j++)pipe(g,[[1.815,.475,.225],[1.69,.328,-.356],[.984,.233,-.602],[.56,.165,-.63+j*.05],[-.59,.165,-.63+j*.05],[-.887,.374,-.445],j?[-.856,.717,-.24]:[-1.967,.438,-.509]],j?.013:.009,alloy)
 pipe(g,[[-1.957,.386,-.496],[-1.49,.306,-.416],[-1.01,.292,-.402],[-.844,.694,-.233]],.007,alloy)
 g=add('duct','除雾风道','沿仪表台上缘延伸的扁风道，把干燥气流铺到前风挡内侧，加快水雾消散。',113,[-.75,.745,.013],[0,.945,-.493],{parent:'climate'})
 for(let s of [-1,1]){pipe(g,[[0,0,-.04],[0,.031,s*.233],[.018,.044,s*.52]],.026,carbon);box(g,[0,.062,.331*s],[.05,.026,.43],carbon,.012)}
 g=add('battery','12 V 蓄电池','发动机静止时，电池先给控制器和起动机供电。发动机转稳后，发电机会补充电能。',76,[-1.126,.681,.11],[-.579,.814,.299],{en:'12 V battery'})
 box(g,zero,[.165,.165,.302],rubber,.012);box(g,[0,.083,0],[.172,.025,.309],carbon)
 for(let j of [-1,1]){cyl(g,[.042,.106,j*.119],.014,.024,alloy);box(g,[.044,.099,j*.117],[.048,.022,.052],j>0?red:steel)}
 for(let j=-5;j<=5;j++)box(g,[.083,0,j*.024],[.008,.146,.006],steel,0)
 frame(g,[0,.067,0],.174,.313,.007,steel,.011)
 box(g,[0,.097,0],[.111,.003,.143],glass,0)
 for(const j of signs){
  box(g,[-.054,.106,j*.095],[.027,.034,.012],carbon,.003)
  bolt(g,.042,.112,j*.119,.012)
  box(g,[.007,.098,j*.128],[.005,.002,.016],alloy,0)
  if(j>0)box(g,[.007,.098,j*.128],[.016,.002,.005],alloy,0)
 }
 box(g,[-.054,.12,0],[.026,.009,.194],carbon,.004)
 g=add('mainWire','起动供电线束','起动机要在短时间内获得较大电流。粗电缆从前端蓄电池跨过座舱，连到车尾。',76,zero,[0,-.723,-.702],{parent:'battery'})
 pipe(g,[[-1.084,.785,.229],[-.949,.694,.33],[-.763,.38,.296],[-.51,.231,.115],[.775,.224,.115],[1.15,.342,.09],[1.363,.50,-.093],[1.825,.488,-.23]],.009,red)
 g=add('fuseBox','保险丝盒','电源到达用电器前先经过保护支路。电流异常增大时，熔断元件能切断相应回路。',79,[-.731,.519,.619],[-.61,.447,1.145],{parent:'battery'})
 box(g,zero,[.118,.043,.15],carbon,.009)
 for(let i=-2;i<=2;i++)for(let j=-3;j<=3;j++)box(g,[i*.019,.025,j*.018],[.015,.025,.007],[red,blue,orange][(i+j+6)%3],.001)
 for(const [id,n,p,d,page,what] of [
 ['dme','发动机控制单元',[.827,.613,-.427],[.414,.735,-1.1],83,'DME 接收油门、转速和温度等信号，协调喷油、点火与增压。它还会与变速箱交换扭矩信息。'],
 ['gateway','车载网络网关',[-.697,.556,-.55],[-.545,.265,-1.34],84,'发动机、底盘和车身控制单元需要交换信息。网关在不同网络之间传递必要的报文。'],
 ['airbagUnit','安全气囊控制器',[-.19,.321,0],[.04,.789,.44],15,'传感器把碰撞信息送来，控制器根据工况决定约束装置如何配合。模型只标示控制链路。']]){
  g=add(id,n,what,page,p,d)
  const engine=id==='dme',net=id==='gateway'
  if(net)g.scale.set(.8,.85,.71)
  if(id==='airbagUnit')g.scale.set(.76,.91,.62)
  const caseM=net?carbon:alloy
  const end=[[-.078,-.079],[-.041,-.085],[.071,-.082],[.083,-.069],[.083,.066],[.064,.082],[-.067,.082],[-.078,.066]]
  poly(g,zero,end,.041,caseM,.004)
  poly(g,[0,-.013,0],end,.004,steel,.001)
  poly(g,[0,.021,0],[[-.051,-.047],[-.042,-.067],[.038,-.066],[.066,-.045],[.066,.041],[.042,.066],[-.022,.066],[-.033,.028],[-.034,-.014]],.004,net?rubber:satin,.001)
  for(let k=-2;k<=2;k++){
   let x=engine?.025-Math.abs(k)*.006:.064
   box(g,[.003,.028,k*.009],[x*2,.013,.004],caseM,0)
  }
  for(let i of signs){
   for(let k of signs){
    bolt(g,i*.061,.023,k*.067,.006)
    cyl(g,[i*.059,0,k*.089],.013,.009,caseM)
    cyl(g,[i*.059,.001,k*.09],.0065,.009,rubber)
   }
   for(let n=0;n<4;n++)box(g,[i*.056,.023,-.057+n*.01],[.031,.009,.004],caseM,0)
  }
  if(engine)box(g,[-.051,.022,.019],[.033,.001,.053],glass,0)
  const sockets=engine?5:3
  for(let k=0;k<sockets;k++){
   const z=(k-(sockets-1)/2)*(engine?.03:.041),width=engine?.029:.037
   box(g,[-.087,-.002,z],[.032,.034,width],rubber,.002)
   frame(g,[-.105,-.002,z],width-.002,.031,.012,carbon,.003,[0,PI/2,0])
   box(g,[-.104,-.002,z],[.002,.019,width-.013],k%2?green:blue,0)
   box(g,[-.091,.016,z],[.019,.006,width*.54],steel,0)
   if(hi)for(let j of signs)for(let p=-1;p<=1;p++)cyl(g,[-.108,-.002+.005*j,z+p*.0045],.001,.007,gold,'x',7)
  }
 }
 g=add('canBus','车载通信线束','两根绞合的信号线在控制器之间传输数据。试着沿它找出发动机控制器和前面的网关。',84,zero,[.086,-.6,-.895])
 for(let j of [-1,1])pipe(g,[[-.697,.55,-.55],[-.637,.324,-.696],[0,.304+j*.006,-.705],[.639,.382,-.637],[.82,.612,-.427]],.005,j>0?blue:gold)
 for(let i of [-1,1]){
  let accel=i<0
  let pedal=add(accel?'gasPedal':'brakePedal',accel?'加速踏板':'制动踏板',accel?'踩下去，踏板传感器把驾驶者的加速意图发给 DME。控制器再协调进气和喷油。':'脚下的力送到助力机构和制动主缸，变成液压。沿管路追踪，就能找到四个车轮的卡钳。',accel?83:118,[-.773,.44,accel?.245:.37],[.195,-.654,.53+.22*i])
  cyl(pedal,zero,.018,.053,carbon,'z')
  for(let j of signs)bolt(pedal,0,0,.028*j,.011,'z')
  poly(pedal,zero,[[-.012,-.001],[.002,.011],[.045,-.045],[.048,-.065],[.088,-.109],[.068,-.122],[.029,-.081],[.022,-.057]],.019,steel,.002,[0,0,0])
  const foot=new T.Group();pedal.add(foot);list.push(foot)
  foot.position.set(.087,-.113,0);foot.rotation.z=accel?-.207:-.274
  const dx=accel?.03:.054,y=accel?.077:.037
  poly(foot,zero,[[-dx,-y+.006],[-dx+.007,-y],[dx-.009,-y],[dx,-y+.008],[dx,y-.01],[dx-.007,y],[-dx+.007,y],[-dx,y-.008]],.019,carbon,.003,[0,PI/2,0])
  box(foot,[.011,0,0],[.005,2*y-.005,2*dx-.004],alloy,.002)
  if(accel){
   for(let i=-1;i<=1;i++)box(foot,[.015,0,.015*i],[.005,.139,.008],rubber,.002)
   box(pedal,[.016,-.012,-.039],[.057,.049,.023],carbon,.007)
   box(pedal,[.033,-.024,-.052],[.024,.032,.012],steel,.002)
  }else{
   for(let j=-2;j<=2;j++)for(let k of signs)box(foot,[.015,.012*j,.023*k],[.005,.006,.039],rubber,.002)
  }
  tick(s=>pedal.rotation.z=-(accel?s.throttle:s.brake)*.275)
 }
 for(let s of [-1,1]){
  g=add('woofer','车门低音扬声器','扬声器把电信号转换成纸盆的往复振动，推动空气形成声音。车门下方通常容得下较大的低音单元。',120,[-.439,.445,.718*s],[.302,.354,1.839*s],{place:s>0?'左门':'右门'})
  cyl(g,[0,0,.03*s],.049,.039,steel,'z')
  for(let i=0;i<6;i++){
   const a=tau*i/6,x=cos(a),y=sin(a)
   rod(g,[.043*x,.043*y,.035*s],[.078*x,.078*y,-.017*s],.008,.017,carbon)
   bolt(g,.083*x,.083*y,-.019*s,.006,'z')
  }
  tor(g,[0,0,-.017*s],.08,.007,carbon)
  tor(g,[0,0,-.024*s],.067,.009,rubber)
  grid(g,hi?58:28,7,(u,v)=>{const r=.018+.046*v;return [r*cos(tau*u),r*sin(tau*u),s*(.005-.029*v)]},cloth)
  make(g,new T.SphereGeometry(.022,hi?24:12,hi?12:7),rubber,zero)
 }
 // Static fittings with the same finish are drawn as a single mesh per part.
 for(const node of list){
  let groups=new Map()
  for(const child of node.children){
   if(!child.isMesh||child===valve)continue
   if(!groups.has(child.material))groups.set(child.material,[])
   groups.get(child.material).push(child)
  }
  for(const [m,set] of groups){
   if(set.length<2)continue
   const geo=mergeGeometries(set.map(o=>{o.updateMatrix();return (o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrix)}))
   if(geo){node.remove(...set);make(node,geo,m,zero)}
  }
 }
}
