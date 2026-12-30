// Usage: node scripts/convert-sudok-step.mjs input.stp output.glb [occt-import-js path]
// Conversion is local. Install occt-import-js in a temporary directory if needed.
// This model uses STEP X for depth, Y for width and Z for height.
import fs from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const [input, output, importer = 'occt-import-js'] = process.argv.slice(2)
if (!input || !output) throw new Error('Expected input STEP and output GLB paths')
const occt = await require(importer)()
const result = occt.ReadStepFile(fs.readFileSync(input), {
  linearUnit: 'millimeter',
  linearDeflectionType: 'absolute_value',
  linearDeflection: 0.08,
  angularDeflection: 0.3,
})
if (!result.success || result.meshes.length !== 22) {
  throw new Error('Expected the 22-body Верхний Судок model; check the assembly mapping')
}
const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }
for (const mesh of result.meshes) {
  mesh.attributes.position.array.forEach((v, i) => {
    bounds.min[i % 3] = Math.min(bounds.min[i % 3], v)
    bounds.max[i % 3] = Math.max(bounds.max[i % 3], v)
  })
}
const scale = 1.2 / (bounds.max[2] - bounds.min[2])
const center = (bounds.min[1] + bounds.max[1]) / 2
const gltf = {
  asset: { version: '2.0', generator: 'Atrial STEP converter' },
  scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [],
  buffers: [], bufferViews: [], accessors: [],
}
const chunks = []
let offset = 0
function attribute(array, componentType, type, target, min, max) {
  const data = Buffer.from(array.buffer, array.byteOffset, array.byteLength)
  const view = gltf.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: data.length, target }) - 1
  chunks.push(data)
  offset += data.length
  const padding = (4 - offset % 4) % 4
  if (padding) { chunks.push(Buffer.alloc(padding)); offset += padding }
  return gltf.accessors.push({ bufferView: view, componentType, count: array.length / (type === 'VEC3' ? 3 : 1), type, ...(min ? { min, max } : {}) }) - 1
}
for (const [i, mesh] of result.meshes.entries()) {
  const source = mesh.attributes.position.array
  const positions = new Float32Array(source.length)
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
  for (let j = 0; j < source.length; j += 3) {
    positions[j] = (source[j + 1] - center) * scale
    positions[j + 1] = (source[j + 2] - bounds.min[2]) * scale
    positions[j + 2] = source[j] * scale
  }
  positions.forEach((v, j) => { min[j % 3] = Math.min(min[j % 3], v); max[j % 3] = Math.max(max[j % 3], v) })
  const POSITION = attribute(positions, 5126, 'VEC3', 34962, min, max)
  const indices = attribute(new Uint32Array(mesh.index.array), 5125, 'SCALAR', 34963)
  const name = `b${String(i).padStart(2, '0')}`
  gltf.meshes.push({ name, primitives: [{ attributes: { POSITION }, indices }] })
  gltf.nodes.push({ name, mesh: i })
  gltf.scenes[0].nodes.push(i)
}
gltf.buffers.push({ byteLength: offset })
let json = Buffer.from(JSON.stringify(gltf))
json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 0x20)])
const bin = Buffer.concat(chunks)
const header = Buffer.alloc(12)
header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(28 + json.length + bin.length, 8)
function chunkHeader(length, type) { const b = Buffer.alloc(8); b.writeUInt32LE(length, 0); b.writeUInt32LE(type, 4); return b }
fs.writeFileSync(output, Buffer.concat([header, chunkHeader(json.length, 0x4e4f534a), json, chunkHeader(bin.length, 0x004e4942), bin]))
console.log(JSON.stringify({ output, bodies: result.meshes.length, bytes: fs.statSync(output).size, sourceBoundsMm: bounds }, null, 2))
