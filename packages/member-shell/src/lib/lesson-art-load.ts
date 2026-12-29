import type { PintaImageTargetLimits } from '@sistemazero/core/studio/pinta-image'
import type { FetchLike } from './creations-cloud'
import type { LessonArtImage, LessonArtModel, LessonArtSlot } from './lesson-art-slots'
import { moldaSceneWireToGlb } from './molda-lesson-glb'
import { decodePintaLessonSeed, loadPintaLessonDelivery } from './pinta-lesson-document'

import type { ArtSlotsView } from './types'

/**
 * Busca os desenhos das vagas de arte do bloco de Estúdio e os converte em imagens do Estúdio
 * com o mesmo codec e exportador que o Pinta usa para o Estúdio, preservando a representação
 * estruturada do documento e os limites do destino. Nada aqui derruba o bloco: leitura que falha
 * ou desenho que não converte deixam a vaga vazia e marcam `failed`, para o bloco dar um recado
 * curto e abrir o jogo com as imagens dele.
 *
 * Vaga preenchida por um bloco de Molda (`assetKind: 'model3d'`, 29/11/2026): a entrega é o
 * documento do modelo e o GLB nasce aqui, no navegador, pelo caminho do "Trazer do Molda"
 * (`moldaSceneWireToGlb`). `failedModel` liga o recado do modelo: `'temporary'` (a leitura ou o
 * worker falhou: `copy.estudio.modeloNaoVeio`, abrir de novo resolve) ou `'permanent'` (o modelo
 * enviado nunca vira GLB nos tetos: `copy.estudio.modeloNaoServe`, só um envio novo no Molda
 * resolve).
 */
export interface LessonArtLoad {
  slots: LessonArtSlot[]
  failed: boolean
  /** Algum modelo 3D não chegou (o recado é outro: o jogo abriu sem ele). Definitivo vence. */
  failedModel?: 'temporary' | 'permanent'
}

/**
 * `'unusable'` = o modelo nunca vai virar GLB (documento que não abre, teto, codificador recusou);
 * `null` ou exceção = falha passageira.
 */

export type LessonArtModelConvert = (
  scene: unknown,
  slotName: string,
) => Promise<LessonArtModel | 'unusable' | null>

/** A conversão de verdade (navegador): a entrega do Molda → GLB nos tetos do Estúdio e da aula. */
export const convertMoldaScene: LessonArtModelConvert = async (scene, slotName) => {
  const glb = await moldaSceneWireToGlb(scene)
  if (!glb.ok) return 'unusable'
  return { kind: 'model3d', dataUrl: glb.dataUrl, originalFileName: `${slotName}.glb` }
}

interface LessonArtConvertOptions {
  signal?: AbortSignal
  raster?: 'png'
  limits?: PintaImageTargetLimits
}
export type LessonArtConvert = (
  wire: unknown,
  options?: LessonArtConvertOptions,
) => Promise<LessonArtImage | null>

/** Historical single assets enter the same complete-document codec and exporter. */
export const convertPintaWire: LessonArtConvert = async (wire, options = {}) => {
  const document = await decodePintaLessonSeed(wire)
  options.signal?.throwIfAborted()
  const { exportLessonDocumentForStudio } = await import('@sistemazero/pinta/studio-library')
  const result = await exportLessonDocumentForStudio(document.json, options)
  return result.ok ? result.asset : null
}

interface LessonArtLoadOptions extends LessonArtConvertOptions {
  imageLimits?(
    slot: Pick<LessonArtSlot, 'name' | 'mode' | 'replaces'>,
    prepared: readonly LessonArtSlot[],
  ): PintaImageTargetLimits
  viewerId?: string
  signal?: AbortSignal
  request?: FetchLike
}

async function convertCompleteSlot(
  slot: ArtSlotsView['slots'][number],
  options: LessonArtLoadOptions,
): Promise<LessonArtImage | null> {
  if (!options.viewerId) throw Error('O perfil precisa ser conferido antes de abrir o desenho.')
  const document = await loadPintaLessonDelivery(slot, { userId: options.viewerId }, options)
  const { exportLessonDocumentForStudio } = await import('@sistemazero/pinta/studio-library')
  const result = await exportLessonDocumentForStudio(document.json, {
    signal: options.signal,
    raster: options.raster,
    limits: options.limits,
  })
  return result.ok ? result.asset : null
}

export async function loadLessonArt(
  read: () => Promise<ArtSlotsView>,
  convert: LessonArtConvert = convertPintaWire,
  options: LessonArtLoadOptions = {},
  convertModel: LessonArtModelConvert = convertMoldaScene,
): Promise<LessonArtLoad> {
  let view: ArtSlotsView
  try {
    options.signal?.throwIfAborted()
    view = await read()
    options.signal?.throwIfAborted()
  } catch {
    if (options.signal?.aborted) throw options.signal.reason
    return { slots: [], failed: true }
  }
  if (!Array.isArray(view?.slots)) return { slots: [], failed: true }
  let failed = false
  let failedModel: LessonArtLoad['failedModel']
  const slots: LessonArtSlot[] = []
  // One complete file at a time keeps the transient native decode/raster budget bounded.
  for (const slot of view.slots) {
    options.signal?.throwIfAborted()
    if (slot.asset == null) {
      // Revisão do C2b: a cópia entregue que o BFF do tablet não conseguiu abrir deixa só esta
      // vaga vazia, com o aviso; as outras vagas abrem.
      if (slot.unavailable === true) failed = true
      slots.push({ ...base(slot), image: null })
      continue
    }
    if (slot.assetKind === 'model3d') {
      const model = await convertModel(slot.asset, slot.name).catch(() => null)
      options.signal?.throwIfAborted()
      if (model === 'unusable') failedModel = 'permanent'
      else if (!model && failedModel !== 'permanent') failedModel = 'temporary'
      slots.push({ ...base(slot), image: model === 'unusable' ? null : model })
      continue
    }
    const asset = slot.asset
    const native =
      typeof asset === 'object' && 'kind' in asset && asset.kind === 'pinta-lesson-delivery'
    const image = await (async () => {
      const conversion = {
        ...options,
        limits: options.imageLimits?.(base(slot), slots) ?? options.limits,
      }
      return native ? convertCompleteSlot(slot, conversion) : convert(asset, conversion)
    })().catch(() => {
      if (options.signal?.aborted) throw options.signal.reason
      return null
    })
    options.signal?.throwIfAborted()
    if (!image) failed = true
    slots.push({ ...base(slot), image })
  }
  return { slots, failed, ...(failedModel ? { failedModel } : {}) }
}

const base = (slot: ArtSlotsView['slots'][number]) => ({
  name: slot.name,
  mode: slot.mode,
  replaces: slot.replaces,
})
