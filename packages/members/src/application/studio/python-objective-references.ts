import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { awaitWithSignal } from '@sistemazero/core/http'
import { readStudioProjectExamples, resolveStudioSectionExamples } from '@sistemazero/core/learning'
import {
  type StudioProjectDocument,
  StudioProjectDocumentSchema,
} from '@sistemazero/core/studio/project-document'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { z } from 'zod'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import type { LessonObjectiveReferenceReader } from '../../domain/ports/lesson-objective-reference-reader.port'
import { pythonCheckOwnerSha256 } from '../../domain/studio/python-check-owner'
import { StudioPythonProjectCheckUnavailableError } from '../../domain/studio/python-project-check.errors'

const identitySchema = z.strictObject({
  version: z.literal(1),
  kind: z.enum(['lesson-section', 'authoring', 'mission', 'library']),
  id: z.string().min(1).max(512),
  revision: z.string().regex(/^[a-f0-9]{64}$/),
})
export type PythonObjectiveReferenceIdentity = z.infer<typeof identitySchema>
type PythonProject = Extract<StudioProjectDocument, { programmingLanguage: 'python' }>
export interface PythonObjectiveReferenceLease {
  readonly identity: PythonObjectiveReferenceIdentity
  readonly ownerSha256: string
  /** Server-private programs, never a learner HTTP payload or a grading verdict. */
  read(signal: AbortSignal): Promise<{ initial?: PythonProject; solution?: PythonProject }>
  assertCurrent(signal: AbortSignal): Promise<void>
}
function privateProject(raw: unknown): PythonProject {
  try {
    const project = StudioProjectDocumentSchema.parse(copyStudioProjectJson(raw))
    if (project.programmingLanguage !== 'python') throw new Error('Wrong authoring language')
    return project
  } catch {
    throw new StudioPythonProjectCheckUnavailableError()
  }
}

/** Detach both selected programs before the destination awaits another fence. */
export function readPythonObjectiveSectionReferences(input: {
  registry: unknown
  sectionId: string
  initialProject?: unknown
}) {
  const parsed = readStudioProjectExamples(input.registry)
  if (parsed.kind === 'invalid') throw new StudioPythonProjectCheckUnavailableError()
  const resolved = resolveStudioSectionExamples(
    parsed.kind === 'valid' ? parsed.value : undefined,
    input.sectionId,
  )
  if (resolved.kind === 'invalid') throw new StudioPythonProjectCheckUnavailableError()
  const initial =
    resolved.kind === 'resolved' ? (resolved.entry ?? input.initialProject) : input.initialProject
  const solution = resolved.kind === 'resolved' ? resolved.solution : undefined
  return {
    ...(initial === undefined ? {} : { initial: privateProject(initial) }),
    ...(solution === undefined ? {} : { solution: privateProject(solution) }),
  }
}
/** Host-only lease. Its callbacks and identity must come from the authorized destination,
 * never request fields. Captures private projects synchronously before any await.
 */
export function capturePythonObjectiveReferences(input: {
  userId: string
  accountId: string | null
  identity: PythonObjectiveReferenceIdentity
  initial?: unknown
  solution?: unknown
  assertCurrent(signal: AbortSignal): Promise<void>
}): PythonObjectiveReferenceLease {
  const identity = Object.freeze(identitySchema.parse(input.identity))
  const ownerSha256 = pythonCheckOwnerSha256({ userId: input.userId, accountId: input.accountId })
  const projects = {
    ...(input.initial !== undefined ? { initial: privateProject(input.initial) } : {}),
    ...(input.solution !== undefined ? { solution: privateProject(input.solution) } : {}),
  }
  const authorize = input.assertCurrent
  const assertCurrent = async (signal: AbortSignal) => {
    signal.throwIfAborted()
    await awaitWithSignal(() => authorize(signal), signal)
    signal.throwIfAborted()
  }
  return Object.freeze({
    identity,
    ownerSha256,
    assertCurrent,
    async read(signal: AbortSignal) {
      await assertCurrent(signal)
      return structuredClone(projects)
    },
  })
}
export type LessonPythonObjectiveContext = Parameters<LessonObjectiveReferenceReader['read']>[0] & {
  structureRevision: string
}
/** Reads only this section's private examples after current lesson authorization.
 * Absence may use the pinned initial project; invalid authoring can never fall back.
 */
export async function captureLessonPythonObjectiveReferences(input: {
  userId: string
  accountId: string | null
  reader: LessonObjectiveReferenceReader
  lessonId: string
  blockId: string
  sectionId: string
  contentRevision: string
  structureRevision: string
  initialProject?: unknown
  signal: AbortSignal
  /** Must revalidate this full structure/workspace/criteria revision and current
   * access. A lesson access check alone is insufficient. */
  assertContext(
    signal: AbortSignal,
    expected: Readonly<LessonPythonObjectiveContext>,
  ): Promise<void>
}): Promise<PythonObjectiveReferenceLease> {
  const { reader, assertContext, signal, userId, accountId } = input
  // Refuse an incomplete host identity before reading private lesson examples.
  pythonCheckOwnerSha256({ userId, accountId })
  const scope = Object.freeze({
    lessonId: input.lessonId,
    blockId: input.blockId,
    sectionId: input.sectionId,
    contentRevision: input.contentRevision,
  })
  const structureRevision = input.structureRevision
  const expected = Object.freeze({ ...scope, structureRevision })
  const initial =
    input.initialProject === undefined ? undefined : copyStudioProjectJson(input.initialProject)
  signal.throwIfAborted()
  await awaitWithSignal(() => assertContext(signal, expected), signal)
  signal.throwIfAborted()
  const selected = await awaitWithSignal(() => reader.read(scope), signal)
  if (!selected) throw new LearningConflictError()
  const projects = readPythonObjectiveSectionReferences({
    registry: selected.registry,
    sectionId: scope.sectionId,
    initialProject: initial,
  })
  const referenceRevision = z.string().min(1).max(128).parse(selected.referenceRevision)
  const privateScope = Object.freeze({ ...scope, referenceRevision })
  const assertCurrent = async (signal: AbortSignal) => {
    signal.throwIfAborted()
    await awaitWithSignal(() => assertContext(signal, expected), signal)
    signal.throwIfAborted()
    if (!(await awaitWithSignal(() => reader.isCurrent(privateScope), signal)))
      throw new LearningConflictError()
    signal.throwIfAborted()
  }
  const identity: PythonObjectiveReferenceIdentity = {
    version: 1,
    kind: 'lesson-section',
    id: `${scope.lessonId}/${scope.blockId}/${scope.sectionId}`,
    revision: await sha256Hex(
      canonicalJson({ version: 1, ...scope, structureRevision, referenceRevision }),
    ),
  }
  await assertCurrent(signal)
  return capturePythonObjectiveReferences({
    userId,
    accountId,
    identity,
    ...projects,
    assertCurrent,
  })
}
