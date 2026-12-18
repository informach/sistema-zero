import type { EditableStudioProject } from '@sistemazero/studio'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import sharp from 'sharp'
import { heightMap, planScenes, rebuildScenes } from './studio-remix-3d'
import { remixRegional } from './studio-remix-regional'

type Asset = NonNullable<EditableStudioProject['assets']>[number]

// Um cubo GLB 2.0 autocontido. Os índices são orientados para fora em cada face.
function cube() {
  const positions = new Float32Array([
    -0.5, -0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, -0.5, -0.5, -0.5, 0.5, 0.5, -0.5,
    0.5, 0.5, 0.5, 0.5, -0.5, 0.5, 0.5,
  ])
  const indices = new Uint16Array([
    0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6, 1, 2, 6, 1, 6, 5, 3, 0,
    4, 3, 4, 7,
  ])
  const bin = Buffer.concat([Buffer.from(positions.buffer), Buffer.from(indices.buffer)])
  const json = JSON.stringify({
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: 'Cubo' }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }],
    buffers: [{ byteLength: bin.length }],
    bufferViews: [
      { buffer: 0, byteLength: positions.byteLength, target: 34962 },
      {
        buffer: 0,
        byteOffset: positions.byteLength,
        byteLength: indices.byteLength,
        target: 34963,
      },
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 8,
        type: 'VEC3',
        min: [-0.5, -0.5, -0.5],
        max: [0.5, 0.5, 0.5],
      },
      { bufferView: 1, componentType: 5123, count: indices.length, type: 'SCALAR' },
    ],
  })
  const doc = Buffer.from(json.padEnd(Math.ceil(json.length / 4) * 4))
  const header = Buffer.alloc(20),
    chunk = Buffer.alloc(8)
  header.write('glTF')
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(28 + doc.length + bin.length, 8)
  header.writeUInt32LE(doc.length, 12)
  header.write('JSON', 16)
  chunk.writeUInt32LE(bin.length)
  chunk.write('BIN', 4)
  return `data:model/gltf-binary;base64,${Buffer.concat([header, doc, chunk, bin]).toString('base64')}`
}
const neutralCube = cube()
// Cores distintas ajudam a reconhecer personagens e obstáculos de mesmo tamanho.
const colors = ['#5379ce', '#db7843', '#138676', '#a859be', '#d49b17', '#bd4468']
const neutralSky =
  'data:image/vnd.radiance;base64,' +
  Buffer.concat([
    Buffer.from('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 1 +X 2\n'),
    Buffer.from([160, 180, 214, 128, 160, 180, 214, 128]),
  ]).toString('base64')

export class RemixArtError extends Error {}

/** Só para cópias editáveis. A publicação e a biblioteca do autor ficam intocadas.
 * Não confiar em source, libId ou licença declarados pelo documento publicado. */
export async function remixProject(project: EditableStudioProject, own: boolean) {
  if (own) return { project, replaced: false }
  const substitutions = new Map<string, string>()
  const images = new Map<string, string>()
  let pixels = 0
  async function rectangle(url: string, dimensions?: { width?: number; height?: number }) {
    const known = substitutions.get(url)
    if (known) return known
    let { width, height } = dimensions ?? {}
    if (!width || !height) {
      const bytes = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')
      const meta = await sharp(bytes, { limitInputPixels: 16777216 }).metadata()
      width = meta.width
      height = meta.height
    }
    if (
      !width ||
      !height ||
      !Number.isSafeInteger(width) ||
      !Number.isSafeInteger(height) ||
      width < 1 ||
      height < 1 ||
      width * height > 16777216
    )
      throw new RemixArtError()
    const background = colors[substitutions.size % colors.length]!
    const webp = url.startsWith('data:image/webp;')
    const key = `${width}x${height}-${background}-${webp}`
    let image = images.get(key)
    if (!image) {
      pixels += width * height
      if (pixels > 33554432) throw new RemixArtError()
      const source = sharp({ create: { width, height, channels: 4, background } })
      const data = await (webp ? source.webp() : source.png()).toBuffer()
      image = `data:image/${webp ? 'webp' : 'png'};base64,${data.toString('base64')}`
      images.set(key, image)
    }
    substitutions.set(url, image)
    return image
  }
  const { scenes, heights, data } = planScenes(project.assets ?? [])
  const assets: Asset[] = []
  for (const asset of project.assets ?? []) {
    if (asset.kind === 'scene3d-data' && !data.has(asset.id)) throw new RemixArtError()
    if (asset.kind === 'audio' || asset.kind === 'font') {
      assets.push(asset)
      continue
    }
    const copy = structuredClone(asset)
    copy.source = 'upload'
    delete copy.libId
    delete copy.libRevision
    delete copy.libOrigin
    delete copy.license
    delete copy.pintaImage
    assets.push(copy)
    // O manifesto será refeito quando todos os recursos já estiverem disponíveis.
    if (copy.kind === 'scene3d' || copy.kind === 'scene3d-data') continue
    if (copy.regional) {
      const next = await remixRegional(asset.dataUrl, rectangle, substitutions)
      copy.dataUrl = next.dataUrl
      copy.regional = { ...copy.regional, sha256: next.sha256 }
    } else if (heights.has(copy.id)) {
      copy.dataUrl = await heightMap(asset.dataUrl)
      substitutions.set(asset.dataUrl, copy.dataUrl)
    } else if (copy.kind === 'image') {
      copy.dataUrl = await rectangle(asset.dataUrl, asset)
      for (const map of [copy.tilemap, copy.tilemapFront]) {
        if (map) map.tileset.dataUrl = await rectangle(map.tileset.dataUrl, map.tileset)
      }
      if (copy.scene) {
        for (const part of [...copy.scene.tilesets, ...(copy.scene.art ?? [])])
          part.image = await rectangle(part.image)
      }
    } else {
      copy.dataUrl = copy.kind === 'model3d' ? neutralCube : neutralSky
      substitutions.set(asset.dataUrl, copy.dataUrl)
    }
  }
  rebuildScenes(assets, scenes, substitutions)
  if (!substitutions.size) return { project, replaced: false }
  // O Pro pode ter também uma cópia da URL no arquivo gerado do projeto.
  const source = JSON.stringify({ ...project, assets })
  const replaced = source.replace(
    /data:(?:image|model|application)\/[\w.+-]+;base64,[a-zA-Z0-9+/]+=*/g,
    (url) => substitutions.get(url) ?? url,
  )
  const clean = await prepareEditableStudioProject(JSON.parse(replaced))
  if (!clean || clean.assets?.length !== assets.length) throw new RemixArtError()
  return { project: clean, replaced: true }
}
