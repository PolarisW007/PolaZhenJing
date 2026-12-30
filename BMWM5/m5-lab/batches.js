import * as T from 'three'
import {mergeGeometries} from './vendor/BufferGeometryUtils.js'

// The original meshes remain the pick targets. Combine only rigid surfaces sharing
// a material and transform while the car is assembled. A split view restores them.
export function assembled(model,small){
 const groups=new Map(),batches=[],root=model.root
 root.updateMatrixWorld(true)
 const animated=new Set(model.bulbs.map(b=>b.mat))
 for(const u of model.units){
  if(!u.outer||u.motion==='tach'||u.id==='window')continue
  const groupKey=u.motion?u.motion+[u.front,u.side,...u.base.toArray()].join('/'):'static'
  const parent=u.motion?u.g.children[0]:root
  for(const m of u.parts){
   const mat=m.userData.mat,g=m.geometry
   if(animated.has(mat)||mat.transparent||!g.index)continue
   const tag=[groupKey,mat.name==='paint'?'paint':mat.uuid,m.castShadow,...Object.keys(g.attributes)].join('|')
   if(!groups.has(tag))groups.set(tag,{parent,mat,items:[]})
   groups.get(tag).items.push(m)
  }
 }
 for(let {parent,mat,items} of groups.values()){
  if(items.length<3)continue
  const inv=parent.matrixWorld.clone().invert()
  // Retain the assembly transforms, even if refinement finishes mid-explosion.
  const rest=items.map(m=>inv.clone().multiply(m.matrixWorld))
  function merge(){
   const temp=items.map((m,i)=>m.geometry.clone().applyMatrix4(rest[i]))
   const g=mergeGeometries(temp,false);temp.forEach(f=>f.dispose())
   return g
  }
  const g=merge()
  if(!g)continue
  const combined=new T.Mesh(g,mat);combined.receiveShadow=true;combined.castShadow=items[0].castShadow
  combined.visible=false
  parent.add(combined);batches.push({combined,items,merge})
 }
 const toggle=enabled=>{
  for(const {items,combined} of batches){
   const show=enabled&&items.every(m=>m.userData.unit.g.visible&&m.material===m.userData.mat)
   combined.visible=show;for(const m of items)m.visible=!show
  }
 }
 toggle.rebuild=()=>{
  for(const {combined,merge} of batches){
   const g=merge()
   if(g){combined.geometry.dispose();combined.geometry=g}
  }
 }
 return toggle
}
