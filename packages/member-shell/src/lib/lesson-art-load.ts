import type { PintaImageTargetLimits } from '@sistemazero/core/studio/pinta-image'
import type { FetchLike } from './creations-cloud'
import type { LessonArtImage, LessonArtSlot } from './lesson-art-slots'
import { decodePintaLessonSeed, loadPintaLessonDelivery } from './pinta-lesson-document'
import type { ArtSlotsView } from './types'

/**
 * Busca os desenhos das vagas de arte do bloco de Estúdio e os converte em imagens do Estúdio
 * com o mesmo codec e exportador que o Pinta usa para o Estúdio, preservando a representação
 * estruturada do documento e os limites do destino. Nada aqui derruba o bloco: leitura que falha
 * ou desenho que não converte deixam a vaga vazia e marcam `failed`, para o bloco dar um recado
 * curto e abrir o jogo com as imagens dele.
 */
export interface LessonArtLoad {
  slots: LessonArtSlot[]
  failed: boolean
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
  const slots: LessonArtSlot[] = []
  // One complete file at a time keeps the transient native decode/raster budget bounded.
  for (const slot of view.slots) {
    options.signal?.throwIfAborted()
    if (slot.asset == null) {
      slots.push({ ...base(slot), image: null })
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
  return { slots, failed }
}

const base = (slot: ArtSlotsView['slots'][number]) => ({
  name: slot.name,
  mode: slot.mode,
  replaces: slot.replaces,
})
