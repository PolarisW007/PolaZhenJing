const fs=require('node:fs')
const {MeshoptSimplifier:simplifier}=require('meshoptimizer')
async function simplify(path,first){
 await simplifier.ready
 const bin=fs.readFileSync(path), output=[]
 let i=0
 while(i<bin.byteLength){
  const v=bin.readUInt32LE(i), t=bin.readUInt32LE(i+4)
  i+=8
  const pos=new Float32Array(bin.buffer,bin.byteOffset+i,v*3);i+=12*v
  const tris=new Uint32Array(bin.buffer,bin.byteOffset+i,t);i+=4*t
  const [keep]=first
   ? (t<39?[tris]:simplifier.simplify(tris,pos,3,3*Math.max(8,Math.round(t*.24/3)),.028,['Permissive']))
   : (t<84?[tris]:simplifier.simplify(tris,pos,3,3*Math.max(16,Math.round(t*.46/3)),.009))
  const size=Buffer.alloc(4);size.writeUInt32LE(keep.length)
  output.push(size,Buffer.from(keep.buffer,keep.byteOffset,4*keep.length))
 }
 fs.writeFileSync(path,Buffer.concat(output))
}
simplify(process.argv[2],process.argv[3]==='--first').catch(e=>{console.error(e);process.exitCode=1})
