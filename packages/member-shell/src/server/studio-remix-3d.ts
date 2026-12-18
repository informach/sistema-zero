import { createHash } from 'node:crypto'
import {
  calcularPertencaDasRegioes,
  compactarColisoesDaCena,
} from '@sistemazero/molda-cenarios-core/compilar'
import {
  type CenaParaStudio,
  lerCenaParaStudio,
  MIME_DA_CENA_PARA_STUDIO,
} from '@sistemazero/molda-cenarios-core/studio'
import { codificarPngDeAlturas, lerPngDeAlturas } from '@sistemazero/molda-cenarios-core/v2'
import type { EditableStudioProject } from '@sistemazero/studio'

type Asset = NonNullable<EditableStudioProject['assets']>[number]
type Scene = CenaParaStudio['cena']
type Volume = Scene['nos'][number]['volume']
const bytes = (url: string) => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')

// Os volumes compilados já estão no espaço do mundo. Um cubo unitário precisa
// ocupar essa caixa, inclusive nos pisos planos e nos lotes de vários objetos.
function matrix({ min, max }: Volume) {
  const extent = (a: number, b: number) => Math.max(b - a, 0.001)
  return [
    extent(min.x, max.x),
    0,
    0,
    0,
    0,
    extent(min.y, max.y),
    0,
    0,
    0,
    0,
    extent(min.z, max.z),
    0,
    (max.x + min.x) / 2,
    (max.y + min.y) / 2,
    (max.z + min.z) / 2,
    1,
  ]
}

function replaceMeshes(scene: Scene) {
  const entities = new Map(scene.entidades.map((e) => [e.id, e]))
  const ids = new Set(scene.nos.map((n) => n.id))
  let serial = 0
  const fresh = () => {
    let key: string
    do {
      key = `remix-${serial++}`
    } while (ids.has(key))
    ids.add(key)
    return key
  }
  scene.nos = scene.nos.flatMap(({ faixas, ...node }) => {
    if (!faixas) return [{ ...node, matriz: matrix(node.volume) }]
    // As faixas guardam índices de triângulos do modelo original. Um nó por entidade
    // mantém o picking, as propriedades e a pertença às regiões sem levar a malha.
    return [...new Set(faixas.map((f) => f.entidade))].map((entidade, i) => {
      const volume = (entidade && entities.get(entidade)?.volume) || node.volume
      return { ...node, id: i === 0 ? node.id : fresh(), entidade, volume, matriz: matrix(volume) }
    })
  })
  for (const c of scene.colisoes) c.matriz = matrix(c.volume)
  if (scene.regioes) scene.regioes = calcularPertencaDasRegioes(scene.regioes, scene)
}

export function planScenes(assets: readonly Asset[]) {
  const scenes = new Map<string, CenaParaStudio>()
  const heights = new Set<string>()
  const data = new Set<string>()
  for (const a of assets) {
    if (a.kind !== 'scene3d') continue
    const envelope = lerCenaParaStudio(bytes(a.dataUrl).toString('utf8'))
    scenes.set(a.id, envelope)
    const refs = new Map(envelope.recursos.map((r) => [r.caminho, r.asset]))
    for (const f of envelope.cena.arquivos) {
      const id = refs.get(f.caminho)
      if (!id) throw Error('Recurso 3D ausente.')
      if (f.mime === 'application/octet-stream') data.add(id)
      if (f.papel === 'alturas' && f.mime === 'image/png') heights.add(id)
    }
  }
  return { scenes, heights, data }
}

// Uma imagem de alturas é um dado físico em cinza de 16 bits. Recodificar
// apenas as amostras numéricas, sem blocos auxiliares nem metadados da imagem.
export async function heightMap(url: string) {
  const png = await codificarPngDeAlturas(await lerPngDeAlturas(bytes(url)))
  return `data:image/png;base64,${Buffer.from(png).toString('base64')}`
}

export function rebuildScenes(
  assets: Asset[],
  scenes: Map<string, CenaParaStudio>,
  substitutions: Map<string, string>,
) {
  const byId = new Map(assets.map((a) => [a.id, a]))
  const inventory = new Map<string, { digest: string; bytes: number }>()
  for (const [id, envelope] of scenes) {
    const scene = envelope.cena
    const refs = new Map(envelope.recursos.map((r) => [r.caminho, r.asset]))
    for (const f of scene.arquivos) {
      const resource = byId.get(refs.get(f.caminho)!)
      if (!resource) throw Error('O cenário perdeu um recurso.')
      let entry = inventory.get(resource.id)
      if (!entry) {
        const content = bytes(resource.dataUrl)
        entry = {
          digest: createHash('sha256').update(content).digest('hex'),
          bytes: content.length,
        }
        inventory.set(resource.id, entry)
      }
      Object.assign(f, entry)
      if (f.mime === 'model/gltf-binary')
        Object.assign(f, { malhas: 1, triangulos: 12, verticesMaximos: 8 })
    }
    replaceMeshes(scene)
    const json = JSON.stringify({ ...envelope, cena: compactarColisoesDaCena(scene) })
    const copy = byId.get(id)!
    const next = `data:${MIME_DA_CENA_PARA_STUDIO};base64,${Buffer.from(json).toString('base64')}`
    substitutions.set(copy.dataUrl, next)
    copy.dataUrl = next
  }
}
