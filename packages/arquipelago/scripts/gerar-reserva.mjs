// Uso offline com uma pasta do pacote da plataforma (GLBs já autorizados).
// Mantém um único esqueleto, cores amostradas da malha e só os clipes usados na aventura.
// Não inclui o atlas nem outros objetos do catálogo no jogo.

import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import sharp from 'sharp'

const pasta = process.argv[2]
if (!pasta) throw Error('Indique a pasta de modelos')
function abrir(nome) {
  const arquivo = readFileSync(join(pasta, nome + '.glb'))
  assert.equal(arquivo.readUInt32LE(0), 0x46546c67)
  const fim = 20 + arquivo.readUInt32LE(12)
  const gltf = JSON.parse(arquivo.subarray(20, fim))
  const bloco = arquivo.subarray(fim + 8)
  const ler = (indice) => {
    const vista = gltf.bufferViews[indice]
    assert.ok(!vista.byteStride)
    return bloco.subarray(vista.byteOffset ?? 0, (vista.byteOffset ?? 0) + vista.byteLength)
  }
  const cache = new Map()
  const copiar = (i) => {
    if (!cache.has(i)) {
      const a = gltf.accessors[i]
      assert.ok(!a.sparse)
      const tam =
        a.count *
        { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType] *
        { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type]
      assert.ok(tam > 0)
      const offset = a.byteOffset ?? 0
      cache.set(
        i,
        incluir(ler(a.bufferView).subarray(offset, offset + tam), { ...a, byteOffset: 0 }),
      )
    }
    return cache.get(i)
  }
  return { gltf, ler, copiar }
}
const partes = [
  'corpo_pele_media_clara_pacote',
  'orelhas_corpo_pele_media_clara_pacote',
  'rosto_masc_02_normal_pacote',
  'calca_azul_clara_pacote',
  'calcado_tenis_vermelho_pacote',
  'roupa_cima_camiseta_amarela_gola_v_pacote',
  'cabelo_cacheado_curto_pacote',
  'costas_mochila_bolso',
]
const fonte = abrir(partes[0])
const { nodes, scenes, skins } = fonte.gltf
const base = nodes[scenes[0].nodes[0]]
const osso = nodes.findIndex((n) => n.mesh !== undefined)
assert.equal(osso, 44)
base.children = base.children.filter((i) => i !== osso)
nodes[osso] = { name: 'Reserva' }
const glb = {
  asset: { version: '2.0' },
  scene: 0,
  scenes,
  nodes,
  skins,
  materials: [
    { doubleSided: true, pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.82 } },
  ],
  meshes: [],
  animations: [],
  accessors: [],
  bufferViews: [],
  buffers: [],
}
const blocos = []
let tamanho = 0
function incluir(bytes, metadados) {
  const bufferView =
    glb.bufferViews.push({ buffer: 0, byteOffset: tamanho, byteLength: bytes.length }) - 1
  const alinhar = -bytes.length & 3
  blocos.push(bytes, Buffer.alloc(alinhar))
  tamanho += bytes.length + alinhar
  return glb.accessors.push({ ...metadados, bufferView }) - 1
}
skins[0].inverseBindMatrices = fonte.copiar(skins[0].inverseBindMatrices)
const atlas = fonte.ler(fonte.gltf.images[0].bufferView)
const { data, info } = await sharp(atlas).removeAlpha().raw().toBuffer({ resolveWithObject: true })
for (const nome of partes) {
  const { gltf, ler, copiar } = abrir(nome)
  assert.deepEqual(gltf.skins[0].joints, skins[0].joints)
  assert.deepEqual(ler(gltf.images[0].bufferView), atlas)
  for (const j of skins[0].joints) assert.equal(gltf.nodes[j].name, nodes[j].name)
  const primitivas = gltf.meshes[0].primitives.map((p) => {
    const atributos = {}
    for (const key of ['POSITION', 'NORMAL', 'JOINTS_0', 'WEIGHTS_0'])
      atributos[key] = copiar(p.attributes[key])
    const uv = gltf.accessors[p.attributes.TEXCOORD_0]
    assert.equal(uv.componentType, 5126)
    const valores = ler(uv.bufferView)
    const cor = Buffer.alloc(uv.count * 4, 255)
    for (let i = 0; i < uv.count; i++) {
      const amostra = (n, dim) => Math.max(0, Math.min(dim - 1, Math.floor(n * dim)))
      const x = amostra(valores.readFloatLE(i * 8), info.width)
      const y = amostra(valores.readFloatLE(i * 8 + 4), info.height)
      for (let k = 0; k < 3; k++)
        cor[4 * i + k] = Math.round(
          255 * (data[(y * info.width + x) * info.channels + k] / 255) ** 2.2,
        )
    }
    atributos.COLOR_0 = incluir(cor, {
      componentType: 5121,
      normalized: true,
      count: uv.count,
      type: 'VEC4',
    })
    return { attributes: atributos, material: 0, indices: copiar(p.indices) }
  })
  const mesh = glb.meshes.push({ primitives: primitivas }) - 1
  base.children.push(nodes.push({ mesh, skin: 0, name: nome }) - 1)
}
const { gltf, copiar } = abrir('animacoes-do-jogo')
const clipes = JSON.parse(
  readFileSync(new URL('../src/aventura/apresentacao/clipes.json', import.meta.url)),
)
for (const nome of clipes) {
  const a = gltf.animations.find((a) => a.name === nome)
  assert.ok(a, nome)
  const channels = [],
    samplers = []
  for (const { target, sampler } of a.channels) {
    const node = nodes.findIndex((n) => n.name === gltf.nodes[target.node].name)
    if (node < 0) continue
    const s = a.samplers[sampler]
    channels.push({ target: { node, path: target.path }, sampler: samplers.length })
    samplers.push({ ...s, input: copiar(s.input), output: copiar(s.output) })
  }
  assert.ok(channels.length > 0)
  glb.animations.push({ name: nome, channels, samplers })
}
glb.buffers.push({ byteLength: tamanho })
const json = Buffer.from(JSON.stringify(glb))
const texto = Buffer.concat([json, Buffer.alloc(-json.length & 3, 32)])
const numeros = (...valores) => {
  const b = Buffer.alloc(valores.length * 4)
  valores.forEach((n, i) => {
    b.writeUInt32LE(n, i * 4)
  })
  return b
}
const arquivo = Buffer.concat([
  numeros(0x46546c67, 2, texto.length + tamanho + 28, texto.length, 0x4e4f534a),
  texto,
  numeros(tamanho, 0x004e4942),
  ...blocos,
])
const compacto = gzipSync(arquivo, { level: 9 })
console.log('Reserva • bytes', compacto.length)
writeFileSync(new URL('../src/aventura/recursos/reserva.glb.gz', import.meta.url), compacto)
