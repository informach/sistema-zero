import type { LessonArtImage, LessonArtModel, LessonArtSlot } from './lesson-art-slots'
import { moldaSceneWireToGlb } from './molda-lesson-glb'
import type { ArtSlotsView } from './types'

/**
 * Busca os desenhos das vagas de arte do bloco de Estúdio e os converte em imagens do Estúdio
 * com o MESMO exportador que o Pinta usa para o Estúdio (`exportLoadedAssetForStudio`: pixel e
 * vetor saem em PNG, dentro dos tetos do Estúdio). Nada aqui derruba o bloco: leitura que falha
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

export type LessonArtConvert = (wire: unknown) => Promise<LessonArtImage | null>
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
  const { dataUrl, width, height, sprite } = result.asset
  return { dataUrl, width, height, ...(sprite ? { sprite } : {}) }
}

export async function loadLessonArt(
  read: () => Promise<ArtSlotsView>,
  convert: LessonArtConvert = convertPintaWire,
  convertModel: LessonArtModelConvert = convertMoldaScene,
): Promise<LessonArtLoad> {
  let view: ArtSlotsView
  try {
    view = await read()
  } catch {
    return { slots: [], failed: true }
  }
  let failed = false
  let failedModel: LessonArtLoad['failedModel']
  const slots = await Promise.all(
    (view?.slots ?? []).map(async (slot): Promise<LessonArtSlot> => {
      if (slot.asset == null) return { ...base(slot), image: null }
      if (slot.assetKind === 'model3d') {
        const model = await convertModel(slot.asset, slot.name).catch(() => null)
        if (model === 'unusable') failedModel = 'permanent'
        else if (!model && failedModel !== 'permanent') failedModel = 'temporary'
        return { ...base(slot), image: model === 'unusable' ? null : model }
      }
      const image = await convert(slot.asset).catch(() => null)
      if (!image) failed = true
      return { ...base(slot), image }
    }),
  )
  return { slots, failed, ...(failedModel ? { failedModel } : {}) }
}

const base = (slot: ArtSlotsView['slots'][number]) => ({
  name: slot.name,
  mode: slot.mode,
  replaces: slot.replaces,
})
