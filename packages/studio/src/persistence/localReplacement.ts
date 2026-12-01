import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import type { EditableStudioProject } from '../core/editableProject'
import {
  assertLegacyStudioProjectMaterials,
  hasRegionalPintaReference,
} from '../core/pintaRegionalReference'
import { snapshotProjectWithCurrentAuthority } from '../state/bridgeAuthority'
import { prepareEditableStudioProject } from '../state/editableProjectValidation'
import type { PreparedConditionalWrite } from '../state/idbTransaction'
import { commitConditionalWritePlans, conditionalGeneration } from '../state/idbTransaction'
import { notifyProjectChanged } from '../state/projectPersistenceEvents'
import {
  prepareProjectRecoveryCommit,
  type RecoveryWrite,
} from '../state/projectStorageCoordinator'
import { projectBlocksKey, projectThumbKey } from '../state/projectStorageKeys'
import { projectStorageEntries } from '../state/projectStorageRecords'
import {
  installLocalRevision,
  localHead,
  ProjectWriteConflict,
  readLocalRevision,
} from '../state/projectStorageRevision'
import {
  captureProjectStorageScope,
  getProjectStorageScope,
  regionalProjectReadOptions,
} from '../state/projectStorageRuntime'
import { readRetainedManifest, retainedProjectKey } from '../state/retainedProjectStore'
import type { LocalProjectReplacementBaseline } from './local'
import { prepareRegionalLocalReplacement } from './regionalLocalReplacement'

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
  const signal = options.signal
  const generation = conditionalGeneration(scope.identity)
  const check = () => {
    signal?.throwIfAborted()
    scope.signal?.throwIfAborted()
  }
  check()
  if (
    !replacements.length ||
    replacements.length > 2 ||
    new Set(replacements.map((row) => row.project.id)).size !== replacements.length
  )
    throw new ProjectWriteConflict()
  const captured = replacements.map(({ project, expected }) => {
    const value = copyStudioProjectJson(
      snapshotProjectWithCurrentAuthority(project),
    ) as EditableStudioProject
    if (
      expected.id !== value.id ||
      expected.scope !== scope.identity ||
      expected.exists !== (expected.token !== null) ||
      (expected.token !== null && !expected.token)
    )
      throw new ProjectWriteConflict()
    if (!scope.namespace) assertLegacyStudioProjectMaterials(value)
    installLocalRevision(
      value,
      scope.identity,
      expected.token
        ? { version: 1, token: expected.token, writer: '', base: null, sequence: 0 }
        : undefined,
    )
    const head = localHead(readLocalRevision(value)!)
    const noBlocks = value.blocksState == null
    const incoming: RecoveryWrite = {
      version: 1,
      projectId: value.id,
      head,
      applications: [],
      resetApplications: true,
      write: {
        puts: projectStorageEntries(value).filter(
          ([key]) => !noBlocks || key !== projectBlocksKey(value.id),
        ),
        deletes: [projectThumbKey(value.id), ...(noBlocks ? [projectBlocksKey(value.id)] : [])],
      },
    }
    return { value, incoming, expected: { ...expected } }
  })
  const plans: PreparedConditionalWrite<void>[] = []
  for (const row of captured) {
    if (!(await prepareEditableStudioProject(row.value, regionalProjectReadOptions(scope))))
      throw new ProjectWriteConflict()
    check()
    const retained = scope.namespace ? await readRetainedManifest(scope, row.value.id) : undefined
    if (retained || row.value.assets?.some(hasRegionalPintaReference)) {
      plans.push(
        await prepareRegionalLocalReplacement(
          scope,
          row.value,
          row.expected,
          row.incoming.head,
          retained,
          check,
        ),
      )
    } else {
      const plan = await prepareProjectRecoveryCommit(scope, row.incoming, generation)
      plans.push({
        keys: [...plan.keys, retainedProjectKey(row.value.id)],
        decide: (current, observed) => {
          check()
          if (current.at(-1) !== undefined) throw new ProjectWriteConflict()
          return plan.decide(current.slice(0, -1), observed.slice(0, -1))
        },
      })
    }
  }
  check()
  await commitConditionalWritePlans(scope.store, scope.identity, generation, plans)
  if (scope.identity !== captureProjectStorageScope().identity) return
  for (const row of captured) notifyProjectChanged(row.value.id)
}
