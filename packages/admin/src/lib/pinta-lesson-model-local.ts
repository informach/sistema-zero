import { canonicalJson } from '@sistemazero/core/creations'
import { awaitWithSignal } from '@sistemazero/core/http'
import {
  type PintaWorkshopAsset,
  pintaLessonDocumentFingerprint,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import type { PintaPersistence } from '@sistemazero/pinta/lesson'

type Store = PintaPersistence<PintaWorkshopAsset>
export interface PintaModelExpectation {
  root: { id: string; name: string; kind: PintaWorkshopAsset['kind'] }
  contentFingerprint: string
}
export interface PintaModelDocument {
  json: string
  root: PintaWorkshopAsset
  assets: readonly PintaWorkshopAsset[]
}
export interface PintaModelLocalReady {
  kind: 'ready'
  json: string
  store: Store
  hasRecovery: boolean
}
export type PintaModelLocalOpen =
  | PintaModelLocalReady
  | {
      kind: 'conflict'
      reason: 'different' | 'unavailable'
      localJSON: string
      continueLocal(): Promise<PintaModelLocalReady>
      selectModel(): Promise<PintaModelLocalReady>
    }

/** One existing IndexedDB root/CAS/recovery authority; a different local drawing is never silently replaced. */
export async function preparePintaModelLocal(options: {
  store: Store
  expected: PintaModelExpectation
  replaceIfUnchangedFrom?: string
  loadModel(): Promise<PintaModelDocument>
  signal: AbortSignal
  assertCurrent(): void
}): Promise<PintaModelLocalOpen> {
  const { store, expected, signal } = options,
    port = store.lessonDocument
  if (!port) throw Error('Atualize o Pinta para guardar o desenho completo neste navegador.')
  const current = () => {
    signal.throwIfAborted()
    options.assertCurrent()
  }
  const owned = async <T>(operation: () => Promise<T>) => {
    current()
    const value = await awaitWithSignal(operation, signal)
    current()
    return value
  }
  const local = await owned(() => port.capture())
  const recovery = await owned(() => port.captureRecovery())
  if (!local && (await owned(() => store.listAllAssets())).length)
    throw Error(
      'O desenho guardado precisa de uma versão mais recente do Pinta. Seus dados foram mantidos.',
    )
  const loadModel = async () => {
    const document = await owned(options.loadModel)
    const fingerprint = await owned(() => pintaLessonDocumentFingerprint(document))
    if (
      document.root.id !== expected.root.id ||
      document.root.name !== expected.root.name ||
      document.root.kind !== expected.root.kind ||
      fingerprint !== expected.contentFingerprint
    )
      throw Error('O modelo completo não corresponde à aula. Seus dados foram mantidos.')
    return document
  }
  const canonicalFile = async (document: Pick<PintaModelDocument, 'root' | 'assets'>) => {
    const file = await owned(() => writePintaLessonDocument(document.root, document.assets))
    if (!file.ok)
      throw Error(
        'Não consegui conferir o desenho e todas as suas peças. Seus dados foram mantidos.',
      )
    return {
      json: file.json,
      root: file.document.root,
      assets: file.document.assets,
      identity: canonicalJson(JSON.parse(file.json)),
    }
  }
  if (!local) {
    const document = await canonicalFile(await loadModel())
    const installed = await owned(() =>
      port.seed({ rootId: document.root.id, assets: document.assets }),
    )
    const confirmed = await canonicalFile(installed)
    if (confirmed.identity !== document.identity)
      throw Error(
        'Outro desenho foi guardado nesta janela. Abra de novo para escolher sem sobrescrever.',
      )
    return { kind: 'ready', json: confirmed.json, store, hasRecovery: !!recovery }
  }
  const file = await canonicalFile(local)
  const continueLocal = async (): Promise<PintaModelLocalReady> => {
    await owned(() => port.confirm(local.basis))
    return { kind: 'ready', json: file.json, store, hasRecovery: !!recovery }
  }
  let incoming: Awaited<ReturnType<typeof canonicalFile>> | null = null
  let reason: 'different' | 'unavailable' = 'different'
  try {
    incoming = await canonicalFile(await loadModel())
  } catch {
    current()
    reason = 'unavailable'
  }
  if (incoming?.identity === file.identity) return continueLocal()
  const selectModel = async (): Promise<PintaModelLocalReady> => {
    const document = incoming ?? (await canonicalFile(await loadModel()))
    const currentRecovery = await owned(() => port.captureRecovery())
    await owned(() =>
      port.replaceRemembering(document.json, local.basis, currentRecovery?.basis ?? null),
    )
    return { kind: 'ready', json: document.json, store, hasRecovery: true }
  }
  if (
    incoming &&
    options.replaceIfUnchangedFrom &&
    canonicalJson(JSON.parse(options.replaceIfUnchangedFrom)) === file.identity
  )
    return selectModel()
  return { kind: 'conflict', reason, localJSON: file.json, continueLocal, selectModel }
}
