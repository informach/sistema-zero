/**
 * O banco do bloco de aula (`<MoldaLesson namespace>`) visto pelo HOST, sem React: ler o modelo que
 * está guardado e trocá-lo por outro (o rascunho da conta, a entrega, a "outra versão").
 *
 * Por que existe: no `<MoldaLesson>` o que o banco já tem VENCE o `initialDocument` (semeadura
 * condicional). Para abrir a versão da conta ou a entrega num aparelho que já tem um rascunho, o
 * host grava a versão escolhida no banco ANTES de montar a oficina. ⚠️ Nunca com a oficina montada
 * no mesmo banco: o salvamento dela compara a revisão e a gravação de fora vira conflito.
 */
import type { MoldaSceneDocument } from '../scene/document'
import { getMoldaGenerationStore } from '../state/persistence'
import { createScenePersistence } from '../state/scenePersistence'

/** O modelo `id` guardado no banco do bloco; `null` quando não há (ausente, apagado ou ilegível). */
export async function readLessonSceneDraft(
  namespace: string,
  id: string,
): Promise<MoldaSceneDocument | null> {
  const stored = await createScenePersistence(getMoldaGenerationStore(namespace)).read(id)
  return stored.status === 'active' ? stored.document : null
}

/**
 * O banco do bloco passa a guardar `document` (com o id dele). Lança quando o banco recusa ou
 * guarda um registro que esta página não lê (não apaga por cima do que não entende).
 */
export async function replaceLessonSceneDraft(
  namespace: string,
  document: MoldaSceneDocument,
): Promise<void> {
  const persistence = createScenePersistence(getMoldaGenerationStore(namespace))
  // Duas voltas: outra aba pode gravar entre a leitura e a escrita (a revisão muda).
  for (let attempt = 0; attempt < 2; attempt++) {
    const stored = await persistence.read(document.id)
    const result =
      stored.status === 'active'
        ? await persistence.save(document, stored.summary.revision)
        : stored.status === 'deleted'
          ? await persistence.restore(document, stored.tombstone.revision)
          : stored.status === 'missing'
            ? await persistence.save(document, null)
            : null
    if (!result) throw new Error('O banco do bloco guarda um modelo que esta página não lê.')
    if (result.status !== 'conflict') return
  }
  throw new Error('Não foi possível guardar o modelo no banco do bloco.')
}
