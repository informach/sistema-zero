import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import type { EditableStudioProject } from '../core/editableProject'
import { assertLegacyStudioProjectMaterials } from '../core/pintaRegionalReference'
import { snapshotProjectWithCurrentAuthority } from '../state/bridgeAuthority'
import { conditionalGeneration, commitConditionalWritePlans } from '../state/idbTransaction'
import { notifyProjectChanged } from '../state/projectPersistenceEvents'
import { prepareProjectRecoveryCommit, type RecoveryWrite } from '../state/projectStorageCoordinator'
import { projectBlocksKey, projectThumbKey } from '../state/projectStorageKeys'
import { projectStorageEntries } from '../state/projectStorageRecords'
import { installLocalRevision, localHead, ProjectWriteConflict, readLocalRevision } from '../state/projectStorageRevision'
import { getProjectStorageScope } from '../state/projectStorageRuntime'
import { readRetainedManifest, retainedProjectKey } from '../state/retainedProjectStore'
import { prepareEditableStudioProject } from '../state/editableProjectValidation'
import type { LocalProjectReplacementBaseline } from './local'

export interface LocalProjectReplacement {
  project: EditableStudioProject
  expected: LocalProjectReplacementBaseline
}
/** Both whole documents are admitted and committed together. No compensating rollback. */
export async function replaceLocalProjects(
  replacements: readonly LocalProjectReplacement[],
  options: { namespace: string; signal?: AbortSignal },
): Promise<void> {
  const scope = getProjectStorageScope(options.namespace)
  const generation = conditionalGeneration(scope.identity)
  const check = () => { options.signal?.throwIfAborted(); scope.signal?.throwIfAborted() }
  check()
  if (!replacements.length || replacements.length > 2 || new Set(replacements.map(row => row.project.id)).size !== replacements.length) throw new ProjectWriteConflict()
  const captured = replacements.map(({ project, expected }) => {
    const value = copyStudioProjectJson(snapshotProjectWithCurrentAuthority(project)) as EditableStudioProject
    if (expected.id !== value.id || expected.scope !== scope.identity || expected.exists !== (expected.token !== null) || (expected.token !== null && !expected.token)) throw new ProjectWriteConflict()
    assertLegacyStudioProjectMaterials(value)
    installLocalRevision(value, scope.identity, expected.token ? { version: 1, token: expected.token, writer: '', base: null, sequence: 0 } : undefined)
    const head = localHead(readLocalRevision(value)!)
    const noBlocks = value.blocksState == null
    const incoming: RecoveryWrite = {
      version: 1, projectId: value.id, head, applications: [], resetApplications: true,
      write: {
        puts: projectStorageEntries(value).filter(([key]) => !noBlocks || key !== projectBlocksKey(value.id)),
        deletes: [projectThumbKey(value.id), ...(noBlocks ? [projectBlocksKey(value.id)] : [])],
      },
    }
    return { value, incoming }
  })
  // Retained regional heads require their own native decision in this same transaction.
  // Until that is composed, refuse before any mutation instead of splitting the commit.
  for (const row of captured) {
    if (!await prepareEditableStudioProject(row.value)) throw new ProjectWriteConflict()
    check()
    if (scope.namespace && await readRetainedManifest(scope, row.value.id)) throw new ProjectWriteConflict()
  }
  const plans = await Promise.all(captured.map(row => prepareProjectRecoveryCommit(scope, row.incoming, generation)))
  check()
  await commitConditionalWritePlans(scope.store, scope.identity, generation, plans.map((plan, index) => ({ keys: [...plan.keys, retainedProjectKey(captured[index]!.value.id)], decide: values => { check(); if (values.at(-1) !== undefined) throw new ProjectWriteConflict(); return plan.decide(values.slice(0, -1)) } })))
  for (const row of captured) notifyProjectChanged(row.value.id)
}
