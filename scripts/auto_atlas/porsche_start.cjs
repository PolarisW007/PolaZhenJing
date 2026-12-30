// Rebuild with Node 22+, meshoptimizer 0.25.0 and sharp 0.35.5.
// node scripts/auto_atlas/porsche_start.cjs
// Only the temporary view is simplified. Keep all licensed source nodes and credits.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const { gzipSync } = require('node:zlib')
const { MeshoptSimplifier } = require('meshoptimizer')
const sharp = require('sharp')
const folder = path.resolve(__dirname, '../../Porsche911/911-lab')
const file = name => path.join(folder, name)
const pad = b => Buffer.concat([b, Buffer.alloc((-b.length) & 3)])
const bytes = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength)
function open(name) {
  const raw = fs.readFileSync(file(name))
  const n = raw.readUInt32LE(12)
  const doc = JSON.parse(raw.subarray(20, 20 + n))
  const blocks = doc.bufferViews.map(({byteOffset: i, byteLength: s}) =>
    raw.subarray(28 + n + i, 28 + n + i + s))
  return { doc, blocks }
}
function pack(doc, blocks) {
  let offset = 0
  const bin = Buffer.concat(blocks.map((block, i) => {
    Object.assign(doc.bufferViews[i], { byteOffset: offset, byteLength: block.length })
    const aligned = pad(block)
    offset += aligned.length
    return aligned
  }))
  doc.buffers[0].byteLength = bin.length
  const text = Buffer.from(JSON.stringify(doc))
  const json = Buffer.concat([text, Buffer.alloc((-text.length) & 3, 32)])
  const head = Buffer.alloc(20), chunk = Buffer.alloc(8)
  head.write('glTF')
  head.writeUInt32LE(2, 4)
  head.writeUInt32LE(28 + json.length + bin.length, 8)
  head.writeUInt32LE(json.length, 12)
  head.write('JSON', 16)
  chunk.writeUInt32LE(bin.length)
  chunk.write('BIN\0', 4)
  return gzipSync(Buffer.concat([head, json, chunk, bin]), {level: 9})
}

async function main() {
  await MeshoptSimplifier.ready
  const {doc, blocks} = open('911-lite.glb')
  const {doc: full} = open('911.glb')
  const info = JSON.parse(fs.readFileSync(file('911.json')))
  for (const key of ['meshes', 'nodes', 'materials', 'textures']) assert.deepEqual(doc[key], full[key])
  assert.equal(doc.meshes.length, 433)
  assert.equal(new Set(doc.accessors.map(a => a.bufferView)).size, doc.accessors.length)
  assert(doc.accessors.every(a => !a.byteOffset))
  for (const image of doc.images) {
    assert.equal(image.mimeType, 'image/jpeg')
    blocks[image.bufferView] = await sharp(blocks[image.bufferView])
      .resize({width:384, height:384, fit:'inside', withoutEnlargement:true})
      .jpeg({quality:76}).toBuffer()
  }
  const read = ({bufferView: i, componentType: type}) => {
    const b = blocks[i]
    assert([5123, 5126].includes(type))
    return type === 5123 ? new Uint16Array(b.buffer, b.byteOffset, b.length / 2)
                         : new Float32Array(b.buffer, b.byteOffset, b.length / 4)
  }
  let triangles = 0
  for (const mesh of doc.meshes) {
    assert(info[mesh.name] && mesh.primitives.length === 1)
    const p = mesh.primitives[0], acc = doc.accessors[p.indices]
    const pos = read(doc.accessors[p.attributes.POSITION])
    const indices = Uint32Array.from(read(acc))
    const material = doc.materials[p.material].name
    const part = info[mesh.name].id
    const keep = ['paint','glass','smoke'].includes(material) ||
      ['windowSeal','doorGrip','crest','lampLens','wheelCrest','spoiler'].includes(part)
    let next = indices
    if (!keep && indices.length > 48) {
      const boundary = ['tire','rim','tailBar','rearLetters'].includes(part)
      const target = 3 * Math.max(12, Math.ceil(indices.length / 3 * (boundary ? .46 : .25)))
      const [simplified] = MeshoptSimplifier.simplify(indices, pos, 3, target,
        boundary ? .004 : .018, ['Permissive'])
      if (simplified.length >= 12) next = simplified
    }
    const ids = Array.from(new Set(next)).sort((a, b) => a - b)
    const remap = new Map(ids.map((v, i) => [v, i]))
    assert(ids.length <= 65535 && next.length % 3 === 0)
    const faces = Uint16Array.from(next, v => remap.get(v))
    acc.count = faces.length
    blocks[acc.bufferView] = bytes(faces)
    triangles += faces.length / 3
    for (const [k, idx] of Object.entries(p.attributes)) {
      const attr = doc.accessors[idx], data = read(attr)
      const dim = attr.type === 'VEC3' ? 3 : 2
      const q = {POSITION:8192, NORMAL:256, TEXCOORD_0:4096}[k]
      assert(q && data.length === attr.count * dim && ids.at(-1) < attr.count)
      const out = new Float32Array(ids.length * dim)
      const min = Array(dim).fill(Infinity), max = Array(dim).fill(-Infinity)
      for (let i = 0; i < ids.length; i++) for (let j = 0; j < dim; j++) {
        const v = Math.round(data[ids[i] * dim + j] * q) / q
        min[j] = Math.min(min[j], v)
        max[j] = Math.max(max[j], v)
        out[i * dim + j] = v
      }
      if (k === 'POSITION') Object.assign(attr, {min, max})
      attr.count = ids.length
      blocks[attr.bufferView] = bytes(out)
    }
  }
  doc.asset.extras.variant = 'Temporary interactive view with reduced meshes and texture detail.'
  const first = pack(doc, blocks)
  fs.writeFileSync(file('911-start.bin'), first)
  const versions = {}
  for (const name of ['911-start.bin', '911.glb', '911-lite.glb']) {
    const data = fs.readFileSync(file(name))
    versions[name] = {bytes:data.length, version:createHash('sha256').update(data).digest('hex').slice(0,16)}
  }
  fs.writeFileSync(file('model-files.js'),
    '// Generated by scripts/auto_atlas/porsche_start.cjs\nexport const files = ' + JSON.stringify(versions, null, 2) + '\n')
  console.log(doc.meshes.length, 'nodes,', triangles, 'triangles,', first.length, 'bytes')
}
main().catch(e => { console.error(e); process.exitCode = 1 })
