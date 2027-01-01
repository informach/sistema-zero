import { type BufferGeometry, Mesh, type Scene } from 'three'
import { furniture } from '../construcao/catalogo'
import type { Instancia } from '../contratos'

// A região de publicação não garante exclusividade de uso. Um ator pode
// mudar de ilha e o editor pode criar um móvel depois desta fotografia.
export function dependenciasDaCena(
  scene: Scene,
  files: Record<string, { frames: BufferGeometry[] }>,
  batch: Record<string, { items: Instancia[] }>,
) {
  const malhas = new Map<BufferGeometry, string>()
  const usos = new Map<string, Set<string>>()
  for (const [id, { frames }] of Object.entries(files)) {
    const destinos = new Set<string>()
    usos.set(id, destinos)
    for (const g of frames) malhas.set(g, id)
    if (frames.length > 1) destinos.add('animacao')
    if (Object.hasOwn(furniture, id)) destinos.add('editor')
    if (id === 'baloes') destinos.add('parque')
    for (const item of batch[id]?.items ?? []) {
      destinos.add(item.z < -323 ? 'bosque' : 'faisca')
      if (item.collider || item.funcao !== 'decoração') destinos.add('colisao')
    }
  }
  scene.traverse((o) => {
    if (!(o instanceof Mesh) || 'isInstancedMesh' in o) return
    const id = malhas.get(o.geometry)
    if (id) usos.get(id)?.add('fora-do-lote')
  })
  return Object.fromEntries(
    [...usos].map(([id, destinos]) => {
      const [unico] = destinos
      const residencia =
        destinos.size === 1 && (unico === 'faisca' || unico === 'bosque') ? unico : 'compartilhado'
      return [id, { residencia, usos: [...destinos] }]
    }),
  )
}
