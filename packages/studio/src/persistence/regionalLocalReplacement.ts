import { sha256Hex } from '@sistemazero/core/creations'
import type { EditableStudioProject } from '../core/editableProject'
import {
  assembleValidatedLegacyProject,
  readLegacyRegionalSource,
} from '../project-migrations/localRegionalAuthority'
import { prepareEditableStudioProject } from '../state/editableProjectValidation'
import { type PreparedConditionalWrite, readValue } from '../state/idbTransaction'
import { applicationBudgetKey, projectRecoveryKey } from '../state/projectStorageKeys'
import { projectStorageEntries } from '../state/projectStorageRecords'
import { isLocalHead, type LocalHead, ProjectWriteConflict } from '../state/projectStorageRevision'
import {
  type ProjectStorageScope,
  regionalProjectReadOptions,
} from '../state/projectStorageRuntime'
import { retainedApplications } from '../state/retainedProjectApplications'
import { retainedEditorHead } from '../state/retainedProjectEditor'
import { legacyProjectKeys } from '../state/retainedProjectKeys'
import { prepareRetainedParts, type RetainedPart } from '../state/retainedProjectParts'
import {
  prepareRetainedProjectCommit,
  type RetainedManifest,
  readRetainedParts,
} from '../state/retainedProjectStore'
import { hasSynchronousExitJournal } from '../state/synchronousExitJournalProbe'
import type { LocalProjectReplacementBaseline } from './local'

/** Prepare retention with the same content-addressed parts, origin and recovery guards as native promotion. */
export async function prepareRegionalLocalReplacement(
  scope: ProjectStorageScope,
  project: EditableStudioProject,
  expected: LocalProjectReplacementBaseline,
  head: LocalHead,
  manifest: RetainedManifest | undefined,
  check: () => void,
): Promise<PreparedConditionalWrite<void>> {
  check()
  const id = project.id
  const source = manifest ? undefined : await readLegacyRegionalSource(scope, id)
  const values = manifest ? await readRetainedParts(scope, manifest) : { ...source!.values }
  let origin: string
  const legacyExists = source ? Object.keys(source.values).length > 0 : false
  if (manifest) {
    if (manifest.deleted || retainedEditorHead(manifest, values.head).token !== expected.token)
      throw new ProjectWriteConflict()
    origin = manifest.origin
  } else {
    if (legacyExists) {
      const original = assembleValidatedLegacyProject(id, values)
      if (
        !expected.exists ||
        !isLocalHead(values.head) ||
        values.head.token !== expected.token ||
        !(await prepareEditableStudioProject(original, regionalProjectReadOptions(scope)))
      )
        throw new ProjectWriteConflict()
    } else if (expected.exists || expected.token !== null) throw new ProjectWriteConflict()
    const initial = await prepareRetainedParts(values)
    const { head: _oldHead, ...authored } = initial.parts
    origin = await sha256Hex(JSON.stringify(authored))
  }
  const keys = legacyProjectKeys(id)
  const partsByKey = new Map(Object.entries(keys).map(([part, key]) => [key, part as RetainedPart]))
  for (const [key, value] of projectStorageEntries(project)) {
    const part = partsByKey.get(key)
    if (!part) throw new ProjectWriteConflict()
    values[part] = value
  }
  if (project.blocksState == null) delete values.blocks
  delete values.thumb
  delete values.applications
  values.head = { physicalVersion: 5, head }
  if (!manifest && source?.values.head && isLocalHead(source.values.head))
    values.source = { version: 1, legacyToken: source.values.head.token }
  const candidate = await prepareRetainedParts(values)
  if (!manifest && !legacyExists) {
    const { head: _newHead, ...authored } = candidate.parts
    origin = await sha256Hex(JSON.stringify(authored))
  }
  const oldBudget = source ? source.oldBudget : await readValue(scope.store, applicationBudgetKey())
  const budget = retainedApplications(id, undefined, oldBudget, [], true).budget
  const prefix = projectRecoveryKey(id, '')
  const plan = await prepareRetainedProjectCommit(scope, {
    id,
    expectedToken: manifest?.token ?? null,
    origin,
    candidate,
    source: source?.guards,
    applicationBudget: budget,
    absent: [IDBKeyRange.bound(prefix, prefix + '\uffff')],
    ready: () => {
      check()
      return !hasSynchronousExitJournal(scope.exitJournalStorage, scope.identity, id)
    },
  })
  return {
    ...plan,
    decide: (current, observed) => {
      check()
      const result = plan.decide(current, observed)
      return { write: result.write, result: undefined }
    },
  }
}
