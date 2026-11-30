/** Public local persistence shares the editor's storage and CAS authorities. */
export { createLocalPersistenceAdapter } from '../state/projectStore'

import type { EditableStudioProject as Project } from '../core/editableProject'
import { persistProject } from '../state/persistence'
import { bindProjectToDurableHead } from '../state/projectStorageCoordinator'
import {
  installLocalRevision,
  ProjectWriteConflict,
  readLocalRevision,
} from '../state/projectStorageRevision'
import {
  captureProjectStorageScope,
  getProjectStorageScope,
  type ProjectStorageScope,
} from '../state/projectStorageRuntime'

export interface LocalProjectReplacementBaseline {
  readonly id: string
  readonly scope: string
  readonly token: string | null
  readonly exists: boolean
}
type LocalOptions = { namespace?: string; signal?: AbortSignal }
function storageScope(options?: LocalOptions) {
  return options?.namespace === undefined
    ? captureProjectStorageScope()
    : getProjectStorageScope(options.namespace)
}
function baseline(
  project: Project | null,
  id: string,
  scope: ProjectStorageScope,
): LocalProjectReplacementBaseline {
  const stamp = project && readLocalRevision(project)
  if (
    project &&
    (project.id !== id ||
      !stamp ||
      stamp.lineage.scope !== scope.identity ||
      !stamp.lineage.durableToken)
  )
    throw new ProjectWriteConflict()
  return Object.freeze({
    id,
    scope: scope.identity,
    token: stamp?.lineage.durableToken ?? null,
    exists: Boolean(project),
  })
}
/** The token is copied now; a later network response cannot adopt a newer disk head. */
export async function readLocalProjectForReplacement(
  id: string,
  options?: LocalOptions,
): Promise<{ project: Project | null; baseline: LocalProjectReplacementBaseline }> {
  const scope = storageScope(options)
  const check = () => {
    options?.signal?.throwIfAborted()
    scope.signal?.throwIfAborted()
  }
  check()
  const { loadProjectSnapshotForCloud } = await import('../projects/importSnapshot')
  let project = await loadProjectSnapshotForCloud(id, { namespace: scope.namespace })
  check()
  if (project && !readLocalRevision(project)?.lineage.durableToken) {
    // Known headless historical documents acquire their existing CAS control before the
    // second whole read. Never attach a new head to the earlier payload and return it.
    await bindProjectToDurableHead(project, scope)
    project = await loadProjectSnapshotForCloud(id, { namespace: scope.namespace })
  }
  check()
  return { project, baseline: baseline(project, id, scope) }
}

/** Replace all parts; an observed baseline is mandatory whenever the caller waited on a read. */
export async function replaceLocalProject(
  project: Project,
  options?: LocalOptions & { expected?: LocalProjectReplacementBaseline },
): Promise<LocalProjectReplacementBaseline> {
  const scope = storageScope(options)
  const expected = options?.expected && { ...options.expected }
  options?.signal?.throwIfAborted()
  if (options && 'expected' in options) {
    if (
      !expected ||
      expected.id !== project.id ||
      expected.scope !== scope.identity ||
      expected.exists !== (expected.token !== null) ||
      (expected.token !== null && !expected.token)
    )
      throw new ProjectWriteConflict()
    installLocalRevision(
      project,
      scope.identity,
      expected.token
        ? { version: 1, token: expected.token, writer: '', base: null, sequence: 0 }
        : undefined,
    )
  } else {
    await bindProjectToDurableHead(project, scope)
  }
  options?.signal?.throwIfAborted()
  await persistProject(project, { replace: true }, scope)
  return baseline(project, project.id, scope)
}
