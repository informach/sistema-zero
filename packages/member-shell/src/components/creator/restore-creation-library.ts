import { PINTA_MAX_READ_FORMAT_VERSION } from '@sistemazero/core/creations'
import { MOLDA_MAX_READ_VERSION } from '@sistemazero/molda/assets'
import {
  creationSourceFromServer,
  creationsCloudFor,
  type ServerCreationSource,
} from '../../lib/canonical-creations-cloud'
import { creatorStorageNamespace } from '../../lib/creator-storage-namespace'
import { createCloudMirroredMoldaPersistence } from '../../lib/molda-cloud-persistence'
import { createCloudMirroredPintaPersistence } from '../../lib/pinta-cloud-persistence'
import { PINTA_WORKSHOP_CAPABILITIES } from '../../lib/pinta-workshop-capabilities'

export interface LibraryScope {
  viewerId: string
  audience: 'kids' | 'adult'
  source: ServerCreationSource | undefined
  causal: boolean
}

/** Uma aba nova pode entrar direto no Estúdio. Use o mesmo espelho da oficina
 * sem trocar o namespace global nem montar o editor da outra ferramenta. */
export async function restoreLibrary(
  scope: LibraryScope,
  tool: 'pinta' | 'molda',
  namespace: string,
  signal: AbortSignal,
) {
  signal.throwIfAborted()
  const { viewerId, audience, source, causal } = scope
  if (!viewerId || namespace !== creatorStorageNamespace(viewerId, audience))
    throw new Error('A conta mudou. Abra o projeto de novo.')
  const cloud = creationsCloudFor(creationSourceFromServer(source), {
    viewerId,
    audience,
    tool,
    maxFormatVersion: tool === 'pinta' ? PINTA_MAX_READ_FORMAT_VERSION : MOLDA_MAX_READ_VERSION,
    ...(tool === 'pinta'
      ? { pintaCausalEnabled: causal, pintaCausalReader: PINTA_WORKSHOP_CAPABILITIES.reader }
      : {}),
  })
  let mirror: { restoreEmptyGallery?(): Promise<void>; dispose?(): void } | undefined
  const close = () => {
    mirror?.dispose?.()
    mirror = undefined
    cloud.dispose({ abort: true })
  }
  signal.addEventListener('abort', close, { once: true })
  try {
    if (!cloud.supported) return
    const common = { viewerId, localNamespace: namespace, cloud }
    if (tool === 'molda') {
      const m = await import('@sistemazero/molda/studio-library')
      signal.throwIfAborted()
      mirror = createCloudMirroredMoldaPersistence({
        ...common,
        local: m.createMoldaPersistence({ namespace }),
        sceneSource: m.studioSceneSource(namespace),
        isAssetOpen: m.isMoldaAssetOpen,
      })
    } else {
      const p = await import('@sistemazero/pinta/studio-library')
      signal.throwIfAborted()
      const regional = cloud.pintaCausal
        ? p.createWorkshopPintaPersistence({
            namespace,
            guardCausalWrites: true,
            nativeCeiling: PINTA_WORKSHOP_CAPABILITIES.nativeCeiling,
          })
        : null
      mirror = regional
        ? createCloudMirroredPintaPersistence({
            ...common,
            local: regional,
            isAssetOpen: p.isPintaAssetOpen,
            causal: {
              local: regional.causal,
              reader: PINTA_WORKSHOP_CAPABILITIES.reader,
              writer: PINTA_WORKSHOP_CAPABILITIES.writer,
              holdOpen: (id) => p.holdPintaEditorLock(namespace, id),
              withClosed: (ids, apply) => p.withClosedPintaEditors(namespace, ids, apply),
            },
          })
        : createCloudMirroredPintaPersistence({
            ...common,
            local: p.createPintaPersistence({ namespace }),
            isAssetOpen: p.isPintaAssetOpen,
          })
    }
    await mirror.restoreEmptyGallery?.()
  } finally {
    signal.removeEventListener('abort', close)
    if (!signal.aborted) close()
  }
}
