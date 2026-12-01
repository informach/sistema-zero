import { canonicalJson } from '@sistemazero/core/creations'
import type { ArtSlotImportMode } from '@sistemazero/core/learning'
import type { PintaImageTargetLimits } from '@sistemazero/core/studio/pinta-image'
import { pintaImageTargetLimits } from '../asset-library/pintaImageTarget'
import { type EditableStudioProject, isPythonProject } from './editableProject'
import { placePythonPintaMaterial, preparePintaProjectForTarget } from './pintaMaterialTarget'
import { MAX_ASSETS_COUNT, MAX_ASSETS_TOTAL_CHARS } from './projectAssetBudget'
import {
  type ProjectAsset,
  projectAssetBudgetChars,
  sanitizeSceneMeta,
  sanitizeSpriteMeta,
  sanitizeTilemapMeta,
  sanitizeTilesetMeta,
} from './projectAssets'

/**
 * O desenho da vaga de arte entrando no jogo do bloco de Estúdio (etapa 5 de
 * `docs/plans/2026-10-29-desenho-da-crianca-no-jogo-design.md`). Puro: recebe as imagens já
 * convertidas pelo exportador do Pinta e devolve o projeto com os materiais certos.
 */

/** A imagem pronta para o Estúdio (o payload do `exportLoadedAssetForStudio` do Pinta). */
export interface LessonArtImage {
  kind?: 'image'
  dataUrl: string
  width: number
  height: number
  id?: string
  name?: string
  sprite?: unknown
  tileset?: ProjectAsset['tileset']
  tilemap?: ProjectAsset['tilemap']
  tilemapFront?: ProjectAsset['tilemapFront']
  scene?: unknown
  regional?: ProjectAsset['regional']
  maps?: readonly unknown[]
}

/** GLB produzido pelo exportador canônico do Molda para a vaga da aula. */
export interface LessonArtModel {
  kind: 'model3d'
  dataUrl: string
  originalFileName: string
}

export interface LessonArtSlot {
  name: string
  mode: ArtSlotImportMode
  replaces: string | null
  /** `null`: a vaga está vazia (sem entrega, ou o desenho não pôde ser convertido). */
  image: LessonArtImage | LessonArtModel | null
}

type Asset = ProjectAsset

/**
 * O teto da soma das imagens de um projeto do Estúdio (`MAX_ASSETS_TOTAL_CHARS` em
 * `packages/studio/src/core/projectAssets.ts`, interno ao pacote). Acima dele, o saneamento do
 * Estúdio PULA as imagens seguintes em silêncio, então o desenho que estouraria fica de fora aqui,
 * e a criança lê o recado de que o desenho não veio (review de 29/10/2026).
 */
export const STUDIO_ASSETS_TOTAL_CHARS = MAX_ASSETS_TOTAL_CHARS
/** O teto de quantidade de materiais (`MAX_ASSETS_COUNT` do Estúdio), pelo mesmo motivo. */
export const STUDIO_ASSETS_MAX_COUNT = MAX_ASSETS_COUNT

function drawing(
  base: Pick<Asset, 'id' | 'name' | 'proPath'>,
  image: LessonArtImage | LessonArtModel,
): Asset {
  if (image.kind === 'model3d')
    return {
      id: base.id,
      name: base.name,
      kind: 'model3d',
      dataUrl: image.dataUrl,
      originalFileName: image.originalFileName,
      source: 'lesson-art',
      ...(base.proPath ? { proPath: base.proPath } : {}),
    }
  if (image.maps?.length)
    throw Error('Os mapas vinculados precisam ser admitidos juntos antes de trocar o material.')
  const sprite = sanitizeSpriteMeta(image.sprite),
    tileset = sanitizeTilesetMeta(image.tileset),
    tilemap = sanitizeTilemapMeta(image.tilemap),
    tilemapFront = sanitizeTilemapMeta(image.tilemapFront),
    scene = sanitizeSceneMeta(image.scene)
  if (
    (image.sprite !== undefined && !sprite) ||
    (image.tileset !== undefined && !tileset) ||
    (image.tilemap !== undefined && !tilemap) ||
    (image.tilemapFront !== undefined && !tilemapFront) ||
    (image.scene !== undefined && !scene)
  )
    throw Error('Os detalhes do desenho não são compatíveis com este jogo.')
  return {
    id: base.id,
    name: base.name,
    kind: 'image',
    dataUrl: image.dataUrl,
    width: image.width,
    height: image.height,
    source: 'lesson-art',
    ...(base.proPath ? { proPath: base.proPath } : {}),
    ...(sprite ? { sprite } : {}),
    ...(tileset ? { tileset } : {}),
    ...(tilemap ? { tilemap } : {}),
    ...(tilemapFront ? { tilemapFront } : {}),
    ...(scene ? { scene } : {}),
    ...(image.regional ? { regional: image.regional } : {}),
  }
}
const same = (a: Asset, b: Asset) => {
  if (a.dataUrl !== b.dataUrl) return false
  const { dataUrl: _left, ...left } = a,
    { dataUrl: _right, ...right } = b
  return canonicalJson(left) === canonicalJson(right)
}

type SlotTarget = Pick<LessonArtSlot, 'name' | 'mode' | 'replaces'>
function targetIndex(assets: readonly Asset[], slot: SlotTarget): number {
  const target = slot.mode === 'add' ? slot.name : slot.replaces
  if (!target) return -1
  const owned =
    slot.mode === 'add'
      ? assets.findIndex(
          (asset) => asset.id === `lesson-art-${slot.name}` && asset.source === 'lesson-art',
        )
      : -1
  return owned >= 0 ? owned : assets.findIndex((asset) => asset.name === target)
}
/** Uses the selected saved project and the same candidate builder for earlier slots. */
export function lessonArtImageTargetLimits(
  project: EditableStudioProject,
  slot: SlotTarget,
  prepared: readonly LessonArtSlot[],
): PintaImageTargetLimits {
  const candidate = applyLessonArt(project, prepared),
    assets = candidate.assets ?? [],
    current = assets[targetIndex(assets, slot)]
  const replacing =
    current && (slot.mode === 'replace' || current.source === 'lesson-art') ? current.id : undefined
  return pintaImageTargetLimits(assets, replacing)
}

/**
 * Põe cada desenho no lugar da vaga:
 * - `add`: a imagem com o nome da vaga entra (ou é atualizada) nos materiais. Uma imagem da
 *   CRIANÇA com o mesmo nome (enviada por ela) nunca é trocada.
 * - `replace`: a imagem `replaces` passa a mostrar o desenho, com o mesmo id e nome; os blocos
 *   que já a usavam mostram o desenho sem nenhuma troca.
 * Vaga vazia não tira nada: o desenho que já entrou numa abertura anterior fica (os blocos podem
 * estar usando), e no `replace` a imagem original segue. Sem mudança, o MESMO objeto volta (o
 * projeto não vira "alterado" só por abrir). O host admite o projeto de destino antes de persistir este candidato.
 */
export function applyLessonArt<Project extends EditableStudioProject>(
  project: Project,
  slots: readonly LessonArtSlot[],
  options: { maxAssetsTotalChars?: number; onTooBig?: (slot: string) => void } = {},
): Project {
  const assets = [...(project.assets ?? [])]
  const limit = options.maxAssetsTotalChars ?? STUDIO_ASSETS_TOTAL_CHARS
  let total = assets.reduce((sum, asset) => sum + projectAssetBudgetChars(asset), 0)
  let changed = false
  for (const slot of slots) {
    if (!slot.image) continue
    const target = slot.mode === 'add' ? slot.name : slot.replaces
    if (!target) continue
    const index = targetIndex(assets, slot)
    const current = index === -1 ? undefined : assets[index]
    if (slot.mode === 'add' && current && current.source !== 'lesson-art') continue
    if (current && current.kind !== (slot.image.kind ?? 'image')) continue
    const next = drawing(current ?? { id: `lesson-art-${slot.name}`, name: slot.name }, slot.image)
    if (current && same(current, next)) continue
    const grows = projectAssetBudgetChars(next) - (current ? projectAssetBudgetChars(current) : 0)
    if (total + grows > limit || (!current && assets.length >= STUDIO_ASSETS_MAX_COUNT)) {
      options.onTooBig?.(slot.name)
      continue
    }
    if (current) assets[index] = next
    else if (slot.mode === 'add') assets.push(next)
    else continue
    total += grows
    changed = true
  }
  return changed ? { ...project, assets } : project
}

/** One candidate and one destination admission; no storage or source-file writes occur here. */
export async function prepareLessonArt(
  project: EditableStudioProject,
  slots: readonly LessonArtSlot[],
  options: {
    maxAssetsTotalChars?: number
    onTooBig?: (slot: string) => void
    signal?: AbortSignal
    /** Captured lesson storage identity, required for regional execution preparation. */
    namespace?: string
  } = {},
): Promise<{ project: EditableStudioProject; failed: boolean }> {
  const namespace = options.namespace?.trim() ?? ''
  try {
    options.signal?.throwIfAborted()
    let candidate: EditableStudioProject = applyLessonArt(project, slots, options)
    if (candidate === project) return { project, failed: false }
    if (isPythonProject(candidate)) {
      const before = new Map((project.assets ?? []).map((asset) => [asset.id, asset])),
        assets = [...(candidate.assets ?? [])]
      for (const [index, asset] of assets.entries()) {
        if (asset.source !== 'lesson-art' || before.get(asset.id) === asset) continue
        assets[index] = placePythonPintaMaterial({ ...candidate, assets }, asset)
      }
      candidate = { ...candidate, assets }
    }
    const admitted = await preparePintaProjectForTarget(candidate, {
      namespace,
      signal: options.signal,
    })
    return { project: admitted, failed: false }
  } catch {
    if (options.signal?.aborted) throw options.signal.reason
    return { project, failed: true }
  }
}
