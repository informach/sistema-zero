import { lessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import { triggerDownload } from '../export/download'
import {
  lessonStudioStorageNamespace,
  migrateLessonStudioStorage,
} from '../project-migrations/lessonScopedStorage'
import { exportPreservedProjectRecords } from '../project-migrations/localBackups'
import { getProjectStorageScope } from '../state/projectStorageRuntime'

export interface LessonStudioStorageIdentity {
  ownerId: string
  blockId: string
  signal?: AbortSignal
}
function binding({ ownerId, blockId }: LessonStudioStorageIdentity) {
  const namespace = lessonStudioStorageNamespace(ownerId)
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(blockId))
    throw Error('A atividade precisa ser conferida antes de abrir o projeto.')
  const projectId = lessonStudioProjectId(blockId, ownerId)
  if ((projectId + '-outra').length > 128)
    throw Error('A atividade precisa ser conferida antes de abrir o projeto.')
  return { namespace, projectId }
}

/** Resolves the existing owned lesson work before a host changes its persistence namespace. */
export { LessonStudioStorageConflict } from '../project-migrations/lessonScopedStorage'

export async function prepareLessonStudioStorage(
  identity: LessonStudioStorageIdentity,
  options: { resolveInactiveSource?: 'preserve-current' } = {},
) {
  const { namespace } = binding(identity)
  identity.signal?.throwIfAborted()
  return migrateLessonStudioStorage({
    ...identity,
    resolveInactiveSource: options.resolveInactiveSource,
    source: getProjectStorageScope(''),
    target: getProjectStorageScope(namespace),
  })
}

/** Same preserved-project format as the Studio's recovery screen; no account requests. */
export async function readLessonStudioStorageRecovery(
  identity: LessonStudioStorageIdentity,
  options: { version: 'previous' | 'current'; other?: boolean },
): Promise<{ text: string; filename: string }> {
  const { namespace, projectId } = binding(identity)
  const id = options.other ? projectId + '-outra' : projectId
  const scope = getProjectStorageScope(options.version === 'previous' ? '' : namespace)
  identity.signal?.throwIfAborted()
  const text = await exportPreservedProjectRecords(id, scope)
  identity.signal?.throwIfAborted()
  return {
    text,
    filename:
      'aula-' +
      identity.blockId +
      '-' +
      options.version +
      (options.other ? '-outra' : '') +
      '.sz-preserved-project.json',
  }
}

/** Explicit single-file action so browsers never need to allow several automatic downloads. */
export async function downloadLessonStudioStorageRecovery(
  identity: LessonStudioStorageIdentity,
  options: { version: 'previous' | 'current'; other?: boolean },
): Promise<void> {
  const { text, filename } = await readLessonStudioStorageRecovery(identity, options)
  identity.signal?.throwIfAborted()
  triggerDownload(new Blob([text], { type: 'application/json' }), filename)
}
