import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { awaitWithSignal } from '@sistemazero/core/http'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { z } from 'zod'
import { LessonDraftConflictError } from '../../domain/learning/lesson-draft.errors'
import type {
  LessonDraftRepository,
  StudioDraftObjectiveReferenceScope,
} from '../../domain/ports/lesson-draft-repository.port'
import { pythonCheckOwnerSha256 } from '../../domain/studio/python-check-owner'
import { StudioPythonProjectCheckUnavailableError } from '../../domain/studio/python-project-check.errors'
import {
  capturePythonObjectiveReferences,
  readPythonObjectiveSectionReferences,
} from './python-objective-references'

const scopeSchema = z.strictObject({
  lessonId: z.uuid(),
  blockId: z.uuid(),
  sectionId: z.uuid(),
  draftRevision: z.uuid(),
})

/** Staff context and persisted draft association only. Proposed learner/model
 * bytes cannot select references; missing revisions never use another draft. */
export async function captureAuthoringPythonObjectiveReferences(input: {
  userId: string
  accountId: string
  reader: Pick<
    LessonDraftRepository,
    'readStudioObjectiveReferences' | 'isStudioObjectiveReferencesCurrent'
  >
  scope: StudioDraftObjectiveReferenceScope
  signal: AbortSignal
  assertContext(
    signal: AbortSignal,
    scope: Readonly<StudioDraftObjectiveReferenceScope>,
  ): Promise<void>
}) {
  const { reader, signal, assertContext, userId, accountId } = input
  pythonCheckOwnerSha256({ userId, accountId })
  const scope = Object.freeze(scopeSchema.parse(copyStudioProjectJson(input.scope)))
  const assertCurrent = async (signal: AbortSignal) => {
    signal.throwIfAborted()
    await awaitWithSignal(() => assertContext(signal, scope), signal)
    if (!(await awaitWithSignal(() => reader.isStudioObjectiveReferencesCurrent(scope), signal)))
      throw new LessonDraftConflictError()
    signal.throwIfAborted()
  }
  signal.throwIfAborted()
  await awaitWithSignal(() => assertContext(signal, scope), signal)
  const selected = await awaitWithSignal(() => reader.readStudioObjectiveReferences(scope), signal)
  if (!selected) throw new LessonDraftConflictError()
  if (selected.initialProject === undefined) throw new StudioPythonProjectCheckUnavailableError()
  const projects = readPythonObjectiveSectionReferences({
    registry: selected.registry,
    sectionId: scope.sectionId,
    initialProject: selected.initialProject,
  })
  const revision = await sha256Hex(canonicalJson({ version: 1, kind: 'authoring', ...scope }))
  await assertCurrent(signal)
  return capturePythonObjectiveReferences({
    userId,
    accountId,
    identity: {
      version: 1,
      kind: 'authoring',
      id: `${scope.lessonId}/${scope.blockId}/${scope.sectionId}`,
      revision,
    },
    ...projects,
    assertCurrent,
  })
}
