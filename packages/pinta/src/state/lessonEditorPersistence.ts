import type { PintaWorkshopAsset } from '../core/assetMemory'
import { PintaLocalStorageError } from '../core/localStorageErrors'
import { collectAssetBundle } from '../export/assetJson'
import type { PintaLessonLocalSnapshot } from './lessonDocumentPersistence'
import type { PintaPersistence } from './persistence'

/** Editor autosave uses the same full-root CAS as import/recovery, including dependencies. */
export function createPintaLessonEditorPersistence(base: PintaPersistence<PintaWorkshopAsset>) {
  const port = base.lessonDocument
  if (!port) throw new PintaLocalStorageError('O armazenamento da aula precisa ser atualizado.')
  let confirmed: PintaLessonLocalSnapshot<PintaWorkshopAsset> | null = null
  let tail = Promise.resolve()
  const persist = (incoming: readonly PintaWorkshopAsset[]) => {
    const operation = tail.then(async () => {
      if (!confirmed) throw new PintaLocalStorageError('O desenho da aula ainda está abrindo.')
      const catalog = new Map(confirmed.assets.map((asset) => [asset.id, asset]))
      for (const asset of incoming) catalog.set(asset.id, asset)
      const root = catalog.get(confirmed.rootId)
      const assets = root && collectAssetBundle(root, catalog, new Map())
      if (
        !root ||
        !assets ||
        incoming.some((asset) => !assets.some((member) => member.id === asset.id))
      )
        throw new PintaLocalStorageError('Não consegui conferir o desenho e todas as suas peças.')
      confirmed = await port.replace({ rootId: confirmed.rootId, assets }, confirmed.basis)
    })
    tail = operation.then(
      () => {},
      () => {},
    )
    return operation
  }
  const persistence: PintaPersistence<PintaWorkshopAsset> = {
    ...base,
    persistAsset: (asset) => persist([asset]),
    persistAssets: persist,
    // This block owns the whole closed document; it cannot use a single-asset regional write.
    persistRevision: (_previous, asset) => persist([asset]),
  }
  return {
    persistence,
    bind(snapshot: PintaLessonLocalSnapshot<PintaWorkshopAsset>) {
      confirmed = snapshot
    },
  }
}
