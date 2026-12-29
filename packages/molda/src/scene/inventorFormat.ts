/**
 * O formato 4 do documento da cena (Inventor, proposta "Pinta e Molda para o Inventor",
 * 17/12/2026): o 3 com o trabalho do Inventor no topo (`plan`, `testLog`, `credits` e `checks`, os
 * tipos e saneadores do núcleo em `@sistemazero/core/creations/inventor-work`) e a marca
 * `noContact` nas peças ("Contato só no corpo").
 *
 * - O documento em memória carrega o `formatVersion` que o conteúdo pede (`withSceneFormat`): 4 com
 *   algum campo do Inventor ou alguma marca (também nos retratos das versões), 3 com versões, 2 sem
 *   nada disso. O leitor estrito (`readSceneDocument`) só aceita esses campos no 4.
 * - O gravador (`sceneToJson`) só escreve 4 com `INVENTOR_FORMATO.grava` (passo B); no passo A tira
 *   tudo isto (`withoutInventorFormat`) e o arquivo sai como antes, byte a byte.
 *
 * Funções PURAS: recebem o documento e devolvem outro (o mesmo quando nada muda).
 */
import {
  INVENTOR_WORK_KEYS,
  type InventorWork,
  sanitizeInventorWork,
} from '@sistemazero/core/creations/inventor-work'
import type { ModelSceneNode, MoldaSceneDocument } from './document'

type Nodes = readonly Pick<ModelSceneNode, 'noContact'>[]

const marked = (nodes: Nodes) => nodes.some((node) => node.noContact === true)

/** O documento tem trabalho do Inventor (campos no topo ou a marca nas peças, inclusive nas versões)? */
export function sceneHasInventorFormat(doc: MoldaSceneDocument): boolean {
  return (
    INVENTOR_WORK_KEYS.some((key) => doc[key] !== undefined) ||
    marked(doc.nodes) ||
    (doc.versions ?? []).some((version) => marked(version.snapshot.nodes))
  )
}

/**
 * O `formatVersion` que o conteúdo pede: 6 (Visionário, `scene/visionarioFormat.ts`), 5 (Arquiteto,
 * `scene/arquitetoFormat.ts`), 4 (Inventor), 3 (versões) ou 2.
 */
export function sceneFormatVersionFor(doc: MoldaSceneDocument): 2 | 3 | 4 | 5 | 6 {
  if (doc.visionario !== undefined) return 6
  if (doc.arquiteto !== undefined) return 5
  if (sceneHasInventorFormat(doc)) return 4
  return doc.versions?.length ? 3 : 2
}

/** O documento com o `formatVersion` certo para o conteúdo (o mesmo objeto se já está certo). */
export function withSceneFormat(doc: MoldaSceneDocument): MoldaSceneDocument {
  const formatVersion = sceneFormatVersionFor(doc)
  return doc.formatVersion === formatVersion ? doc : { ...doc, formatVersion }
}

function unmark<T extends Pick<ModelSceneNode, 'noContact'>>(nodes: readonly T[]): T[] {
  return nodes.map((node) => {
    if (!node.noContact) return node
    const { noContact: _noContact, ...rest } = node
    return rest as T
  })
}

/** Sem o trabalho do Inventor (o passo A do gravador): sem os quatro campos e sem a marca. */
export function withoutInventorFormat(doc: MoldaSceneDocument): MoldaSceneDocument {
  if (!sceneHasInventorFormat(doc)) return doc
  const copy: MoldaSceneDocument = { ...doc, nodes: unmark(doc.nodes) }
  for (const key of INVENTOR_WORK_KEYS) delete copy[key]
  if (copy.versions)
    copy.versions = copy.versions.map((version) => ({
      ...version,
      snapshot: { ...version.snapshot, nodes: unmark(version.snapshot.nodes) },
    }))
  return withSceneFormat(copy)
}

/** As peças (malhas) que a escolha cobre: as próprias e as de dentro dos grupos escolhidos. */
function coveredMeshIds(doc: MoldaSceneDocument, ids: readonly string[]): Set<string> {
  const chosen = new Set(ids)
  const parent = new Map(doc.nodes.map((node) => [node.id, node.parentId]))
  const inside = (id: string) => {
    let current: string | null | undefined = id
    while (current) {
      if (chosen.has(current)) return true
      current = parent.get(current)
    }
    return false
  }
  return new Set(
    doc.nodes.filter((node) => node.kind === 'mesh' && inside(node.id)).map((n) => n.id),
  )
}

/**
 * Liga (`true`) ou desliga a marca "sem contato" nas peças escolhidas e nas de dentro dos grupos
 * escolhidos. Um comando só (um desfazer). Nada mudou = o mesmo documento.
 */
export function setSceneNodesNoContact(
  doc: MoldaSceneDocument,
  ids: readonly string[],
  value: boolean,
): MoldaSceneDocument {
  const covered = coveredMeshIds(doc, ids)
  let changed = false
  const nodes = doc.nodes.map((node) => {
    if (!covered.has(node.id) || (node.noContact === true) === value) return node
    changed = true
    if (value) return { ...node, noContact: true as const }
    const { noContact: _noContact, ...rest } = node
    return rest as ModelSceneNode
  })
  return changed ? withSceneFormat({ ...doc, nodes }) : doc
}

/** As peças marcadas "sem contato" (ids, na ordem do documento). */
export function sceneNoContactIds(doc: MoldaSceneDocument): string[] {
  return doc.nodes.filter((node) => node.noContact === true).map((node) => node.id)
}

/**
 * Troca os campos do Inventor que vierem no `patch` (os outros ficam). Passa tudo pelos
 * saneadores do núcleo: o que não serve sai, e lista vazia some do documento.
 */
export function patchSceneInventorWork(
  doc: MoldaSceneDocument,
  patch: Partial<InventorWork>,
): MoldaSceneDocument {
  const merged: Record<string, unknown> = {}
  for (const key of INVENTOR_WORK_KEYS) merged[key] = key in patch ? patch[key] : doc[key]
  const clean = sanitizeInventorWork(merged)
  const next: MoldaSceneDocument = { ...doc }
  let changed = false
  for (const key of INVENTOR_WORK_KEYS) {
    const before = JSON.stringify(doc[key])
    const after = JSON.stringify(clean[key])
    if (before === after) continue
    changed = true
    if (clean[key] === undefined) delete next[key]
    else Object.assign(next, { [key]: clean[key] })
  }
  return changed ? withSceneFormat(next) : doc
}
