import { createHash } from 'node:crypto'
import type { PintaImageWorld } from '@sistemazero/core/studio/pinta-image'
import { readPintaRegionImageWorld } from '@sistemazero/core/studio/pinta-region-image-world'
import { readPintaPngText } from '@sistemazero/core/studio/pinta-region-png-text'
import { pngWithPintaData } from '@sistemazero/pinta/png-text'

/** O PNG de capa também contém os mapas ligados. Recodificar primeiro as folhas,
 * depois o mapa inicial. Manter a malha serializada, a escala e os objetos do jogo. */
export async function remixRegional(
  url: string,
  rectangle: (url: string, dimensions: { width: number; height: number }) => Promise<string>,
  substitutions: Map<string, string>,
) {
  const decode = (s: string) => Buffer.from(s.slice(s.indexOf(',') + 1), 'base64')
  const encode = (bytes: Uint8Array) =>
    `data:image/png;base64,${Buffer.from(bytes).toString('base64')}`
  const world = readPintaRegionImageWorld(decode(url))
  for (const [image, size] of world.images) await rectangle(image, size)
  const rebuilt = new Map<string, string>()
  for (const [id, cover] of Array.from(world.maps).reverse()) {
    // O leitor acima já validou as versões e todos os PNGs alcançáveis.
    const data = JSON.parse(readPintaPngText(cover.png).text) as {
      scene: { tilesets: { image: string }[]; art?: { image: string }[] }
      world?: PintaImageWorld
    }
    for (const part of [...data.scene.tilesets, ...(data.scene.art ?? [])]) {
      const replacement = substitutions.get(part.image)
      if (!replacement) throw Error('Imagem ausente no cenário.')
      part.image = replacement
    }
    for (const map of data.world?.maps ?? []) {
      const child = rebuilt.get(map.id)
      if (!child) throw Error('Mapa ligado ausente.')
      map.png = child
    }
    const old = encode(cover.png)
    const neutral = await rectangle(old, cover)
    const png = await pngWithPintaData(decode(neutral), data)
    const value = encode(png)
    substitutions.set(old, value)
    rebuilt.set(id, value)
    if (id === world.rootId)
      return { dataUrl: value, sha256: createHash('sha256').update(png).digest('hex') }
  }
  throw Error('Mapa inicial ausente.')
}
