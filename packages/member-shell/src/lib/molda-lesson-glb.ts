import { MOLDA_LESSON_GLB_MAX_BYTES } from './molda-lesson'

/**
 * O modelo do bloco de Molda virando GLB para o Estúdio: o MESMO caminho do "Trazer do Molda"
 * (`exportLoadedSceneForStudio` de `@sistemazero/molda/studio-library`, worker cancelável, pintura
 * animada e os tetos do carregador de modelos do Estúdio), mais o teto da aula
 * (`MOLDA_LESSON_GLB_MAX_BYTES`). Carrega o Molda sob demanda: o bundle da aula não leva three.
 *
 * O relatório de perdas (`needs-review`, peça escondida que some do GLB etc.) é aceito aqui: quem
 * fez o modelo foi a própria criança, e ela já o confirmou ao enviar. É o mesmo aceite com o token
 * da resposta que a biblioteca da equipe usa.
 */
export type MoldaLessonGlb =
  | { ok: true; dataUrl: string; bytes: number }
  /**
   * Recusas DEFINITIVAS do modelo (repetir não muda nada): `'too-big'` passou de um teto (o do
   * Estúdio ou o da aula), `'failed'` o codificador não fez o GLB (modelo vazio, ou grande demais
   * para o worker). A falha passageira (o chunk do Molda não baixou, o worker caiu) LANÇA.
   */
  | { ok: false; reason: 'too-big' | 'failed' }

/** Cache de exportação do Molda por este namespace (não é a galeria de ninguém). */
const EXPORT_NAMESPACE = 'aula-modelos'

export async function exportMoldaLessonGlb(document: unknown): Promise<MoldaLessonGlb> {
  const { exportLoadedSceneForStudio } = await import('@sistemazero/molda/studio-library')
  const scene = document as Parameters<typeof exportLoadedSceneForStudio>[0]
  let result = await exportLoadedSceneForStudio(scene, { namespace: EXPORT_NAMESPACE })
  if (!result.ok && result.reason === 'needs-review')
    result = await exportLoadedSceneForStudio(scene, {
      namespace: EXPORT_NAMESPACE,
      acceptedReview: result.review.token,
    })
  if (!result.ok)
    return { ok: false, reason: result.reason === 'asset-too-big' ? 'too-big' : 'failed' }
  if (result.asset.bytes > MOLDA_LESSON_GLB_MAX_BYTES) return { ok: false, reason: 'too-big' }
  return { ok: true, dataUrl: result.asset.dataUrl, bytes: result.asset.bytes }
}

/**
 * A régua do envio (`prepareMoldaSubmission`): o tamanho; `'too-big'` ou `'failed'` quando o modelo
 * nunca vai abrir no Estúdio (definitivo); `null` quando não deu para medir agora (passageiro).
 */
export async function measureMoldaLessonGlb(
  document: unknown,
): Promise<number | 'too-big' | 'failed' | null> {
  const glb = await exportMoldaLessonGlb(document).catch(() => null)
  if (!glb) return null
  if (glb.ok) return glb.bytes
  return glb.reason
}

/**
 * A entrega guardada (o JSON de `sceneToJson`) → GLB. O documento que não abre (outra geração,
 * inválido) é recusa definitiva (`'failed'`), como o que não vira GLB dentro dos tetos; a falha
 * passageira lança.
 */
export async function moldaSceneWireToGlb(wire: unknown): Promise<MoldaLessonGlb> {
  const { readSceneDocument } = await import('@sistemazero/molda/scene-document')
  const read = readSceneDocument(wire)
  if (read.status !== 'valid') return { ok: false, reason: 'failed' }
  return exportMoldaLessonGlb(read.document)
}
