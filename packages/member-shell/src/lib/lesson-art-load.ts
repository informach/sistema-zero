import type { FetchLike } from './creations-cloud'
import type { LessonArtImage, LessonArtSlot } from './lesson-art-slots'
import { loadPintaLessonDelivery } from './pinta-lesson-document'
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

export type LessonArtConvert = (wire: unknown) => Promise<LessonArtImage | null>

/** A conversão de verdade (navegador): o desenho guardado → `PintaAsset` → imagem do Estúdio. */
export const convertPintaWire: LessonArtConvert = async (wire) => {
  const [{ pintaAssetFromWire }, { exportLoadedAssetForStudio }] = await Promise.all([
    import('@sistemazero/pinta/assets'),
    import('@sistemazero/pinta/studio-library'),
  ])
  const asset = pintaAssetFromWire(wire)
  if (!asset) return null
  const result = await exportLoadedAssetForStudio(asset)
  if (!result.ok) return null
  return result.asset
}

interface LessonArtLoadOptions {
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
  const result = await exportLessonDocumentForStudio(document.json, { signal: options.signal })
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
    const image = await (native ? convertCompleteSlot(slot, options) : convert(asset)).catch(() => {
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
