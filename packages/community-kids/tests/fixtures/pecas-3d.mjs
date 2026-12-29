/**
 * As peças 3D do personagem e do quarto são privadas: nas provas de navegador cada modelo é um cubo
 * e cada miniatura é um desenho simples.
 */

/** Um cubo de 40 cm em GLB (24 vértices não fazem falta aqui: 8 bastam). */
function cubo() {
  const p = new Float32Array(
    [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [
      i & 1 ? 0.2 : -0.2,
      i & 2 ? 0.4 : 0,
      i & 4 ? 0.2 : -0.2,
    ]),
  )
  const f = new Uint16Array([
    0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3,
    5, 3, 7, 5,
  ])
  const bin = Buffer.concat([Buffer.from(p.buffer), Buffer.from(f.buffer)])
  let json = JSON.stringify({
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [0.86, 0.6, 0.35, 1] } }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
    buffers: [{ byteLength: bin.length }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 96 },
      { buffer: 0, byteOffset: 96, byteLength: 72 },
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 8,
        type: 'VEC3',
        min: [-0.2, 0, -0.2],
        max: [0.2, 0.4, 0.2],
      },
      { bufferView: 1, componentType: 5123, count: 36, type: 'SCALAR' },
    ],
  })
  while (json.length % 4) json += ' '
  const cab = Buffer.alloc(20)
  cab.write('glTF', 0)
  cab.writeUInt32LE(2, 4)
  cab.writeUInt32LE(28 + json.length + bin.length, 8)
  cab.writeUInt32LE(json.length, 12)
  cab.write('JSON', 16)
  const meio = Buffer.alloc(8)
  meio.writeUInt32LE(bin.length, 0)
  meio.write('BIN\0', 4, 'latin1')
  return Buffer.concat([cab, Buffer.from(json), meio, bin])
}
const CUBO = cubo()
const MINIATURA =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect x="14" y="26" width="52" height="40" rx="8" fill="#c98a4b"/><rect x="22" y="14" width="36" height="22" rx="8" fill="#e0a868"/></svg>'

// O servidor da prova já atende /api/. Usar page.route aqui desliga o cache HTTP
// de toda a página, inclusive dos módulos do Estúdio, a cada troca de tela.
export function pecas3dDeMentira(_req, { pathname }, send) {
  if (!/^\/api\/(?:morada3d|avatar3d|.+\/pack)\//.test(pathname))
    return send({ error: { code: 'NOT_USED' } }, 404)
  if (pathname.endsWith('.glb')) return send(CUBO, 200, { 'content-type': 'model/gltf-binary' })
  return send(Buffer.from(MINIATURA), 200, { 'content-type': 'image/svg+xml' })
}
