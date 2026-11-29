/**
 * O banco do bloco de aula (`<MoldaLesson namespace>`) visto pelo HOST, sem React: ler o modelo que
 * está guardado e trocá-lo por outro (o rascunho da conta, a entrega, a "outra versão", ou o começo
 * do professor para RECOMEÇAR).
 *
 * Por que existe: no `<MoldaLesson>` o que o banco já tem VENCE o `initialDocument` (semeadura
 * condicional). Para abrir a versão da conta ou a entrega num aparelho que já tem um rascunho, o
 * host grava a versão escolhida no banco ANTES de montar a oficina. ⚠️ Nunca com a oficina montada
 * no mesmo banco: o salvamento dela compara a revisão e a gravação de fora vira conflito.
 */
import type { UseStore } from 'idb-keyval'
import { MoldaUnsupportedVersionError } from '../core/documentVersion'
import type { MoldaSceneDocument } from '../scene/document'
import { SceneValidationError } from '../scene/validation'
import { getMoldaGenerationStore } from '../state/persistence'
import { SceneBlobError } from '../state/sceneBlob'
import { createScenePersistence, type SceneStoredRead } from '../state/scenePersistence'

/**
 * O que o banco do bloco guarda para um id. `unreadable` = um registro que esta página não lê:
 * `unsupported` (gravado por uma versão MAIS NOVA do Molda; recarregar a página costuma resolver)
 * ou `invalid` (registro com defeito; só recomeçar resolve).
 */
export type LessonSceneDraftState =
  | { status: 'active'; document: MoldaSceneDocument }
  | { status: 'missing' | 'deleted' }
  | { status: 'unreadable'; reason: 'unsupported' | 'invalid' }

/** Erro de LEITURA do registro (não do banco): o que o leitor recusa por formato ou defeito. */
function unreadableReason(error: unknown): 'unsupported' | 'invalid' | null {
  if (error instanceof MoldaUnsupportedVersionError) return 'unsupported'
  if (error instanceof SceneValidationError || error instanceof SceneBlobError) return 'invalid'
  return null
}

/** Lê o registro `id` do banco; o que o leitor recusa vira `unreadable` (falha do banco lança). */
export async function readLessonStore(store: UseStore, id: string): Promise<LessonSceneDraftState> {
  let stored: SceneStoredRead
  try {
    stored = await createScenePersistence(store).read(id)
  } catch (error) {
    const reason = unreadableReason(error)
    if (!reason) throw error
    return { status: 'unreadable', reason }
  }
  if (stored.status === 'active') return { status: 'active', document: stored.document }
  if (stored.status === 'missing' || stored.status === 'deleted') return { status: stored.status }
  return { status: 'unreadable', reason: stored.status }
}

/**
 * Grava `document` no banco. Com `force`, um registro ILEGÍVEL é apagado antes: o banco INTEIRO é
 * limpo (todas as chaves), porque ele é só deste bloco + perfil e um registro com defeito pode prender pixels e
 * pontos de recuperação que nenhuma conferência certifica. Sem `force`, lança no ilegível.
 */
export async function replaceInLessonStore(
  store: UseStore,
  document: MoldaSceneDocument,
  force = false,
): Promise<void> {
  const persistence = createScenePersistence(store)
  // Duas voltas: outra aba pode gravar entre a leitura e a escrita (a revisão muda).
  for (let attempt = 0; attempt < 2; attempt++) {
    let stored = await readLessonStoreRevision(store, document.id)
    if (stored.status === 'unreadable') {
      if (!force) throw new Error('O banco do bloco guarda um modelo que esta página não lê.')
      await clearLessonStore(store)
      stored = { status: 'missing' }
    }
    const result =
      stored.status === 'active'
        ? await persistence.save(document, stored.revision)
        : stored.status === 'deleted'
          ? await persistence.restore(document, stored.revision)
          : await persistence.save(document, null)
    if (result.status !== 'conflict') return
  }
  throw new Error('Não foi possível guardar o modelo no banco do bloco.')
}

/** Apaga TODAS as chaves do banco do bloco numa transação (o mesmo caminho dos outros leitores). */
function clearLessonStore(store: UseStore): Promise<void> {
  return store(
    'readwrite',
    (objectStore) =>
      new Promise<void>((resolve, reject) => {
        const request = objectStore.getAllKeys()
        request.onsuccess = () => {
          for (const key of request.result) objectStore.delete(key)
        }
        objectStore.transaction.oncomplete = () => resolve()
        objectStore.transaction.onabort = objectStore.transaction.onerror = () =>
          reject(objectStore.transaction.error)
      }),
  )
}

async function readLessonStoreRevision(
  store: UseStore,
  id: string,
): Promise<
  | { status: 'active' | 'deleted'; revision: number }
  | { status: 'missing' }
  | { status: 'unreadable' }
> {
  let stored: SceneStoredRead
  try {
    stored = await createScenePersistence(store).read(id)
  } catch (error) {
    if (!unreadableReason(error)) throw error
    return { status: 'unreadable' }
  }
  if (stored.status === 'active') return { status: 'active', revision: stored.summary.revision }
  if (stored.status === 'deleted') return { status: 'deleted', revision: stored.tombstone.revision }
  if (stored.status === 'missing') return { status: 'missing' }
  return { status: 'unreadable' }
}

/** O modelo `id` guardado no banco do bloco; `null` quando não há (ausente, apagado ou ilegível). */
export async function readLessonSceneDraft(
  namespace: string,
  id: string,
): Promise<MoldaSceneDocument | null> {
  const stored = await readLessonStore(getMoldaGenerationStore(namespace), id)
  return stored.status === 'active' ? stored.document : null
}

/**
 * O estado do modelo `id` no banco do bloco, com o ILEGÍVEL separado do ausente: é como o host
 * decide oferecer "Recomeçar" (o `<MoldaLesson>` também avisa por `onUnreadableDraft`).
 */
export async function inspectLessonSceneDraft(
  namespace: string,
  id: string,
): Promise<LessonSceneDraftState> {
  return readLessonStore(getMoldaGenerationStore(namespace), id)
}

export interface ReplaceLessonSceneDraftOptions {
  /**
   * Recomeçar: um registro que esta página não lê (versão mais nova ou com defeito) é APAGADO, com
   * o banco do bloco inteiro, e `document` entra no lugar. Sem `force`, o ilegível faz lançar.
   * ⚠️ Destrói o que estava no banco: só depois de a criança escolher recomeçar.
   */
  force?: boolean
}

/**
 * O banco do bloco passa a guardar `document` (com o id dele). Lança quando o banco recusa ou,
 * sem `force`, guarda um registro que esta página não lê (não apaga por cima do que não entende).
 */
export async function replaceLessonSceneDraft(
  namespace: string,
  document: MoldaSceneDocument,
  options: ReplaceLessonSceneDraftOptions = {},
): Promise<void> {
  await replaceInLessonStore(getMoldaGenerationStore(namespace), document, options.force === true)
}
