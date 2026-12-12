/** Synthetic Auth/curriculum frames; real nominal capturers. No claim of Auth/license emission. */
import { randomUUID } from 'node:crypto'
import { CurrentOwnedLessonActorSchema } from '@sistemazero/core/creations/current-owned-lesson'
import { CurrentLearningActorDeniedError } from '@sistemazero/core/learning-identity/current-actor'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import {
  AuthorizedLessonCreationContext,
  LessonCreationAccessRequestSchema,
  type LessonCreationCurriculum,
} from '../../src/domain/creations/lesson-creation-context'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'

export function currentOwnedLessonFixture(
  options: {
    clock?: () => Date
    leaseMs?: number
    accountId?: string
    profile?: { id: string; creatorAccountId: string }
    curriculum?: LessonCreationCurriculum
  } = {},
) {
  let offset = 0,
    denied = false,
    calls = 0
  const baseClock = options.clock ?? (() => new Date()),
    clock = () => new Date(baseClock().getTime() + offset),
    source = freeToolActorFixture({
      clock,
      kind: options.profile ? 'owned_learner_profile' : 'adult_account',
      subjectId: options.profile?.id ?? options.accountId,
      authorizer: options.profile ? options.accountId : undefined,
      creator: options.profile?.creatorAccountId,
      leaseMs: options.leaseMs,
    }),
    actor = CurrentOwnedLessonActorSchema.parse(source.actor),
    blockId = options.curriculum?.blockId ?? randomUUID(),
    courseId = randomUUID(),
    curriculum: LessonCreationCurriculum = options.curriculum ?? {
      courseId,
      courseVersion: 1,
      lessonId: randomUUID(),
      blockId,
      blockRevision: 'v1',
      publication: {
        courseId,
        modality: 'recorded',
        structureRevision: null,
        blocks: [{ id: blockId, revision: 'v1', kind: 'molda', sortOrder: 0 }],
      },
    }
  const actors = {
      resolve: async () => {
        calls++
        if (denied) throw new CurrentLearningActorDeniedError()
        source.assertCurrent()
        return source
      },
    },
    access = {
      authorize: async (raw: unknown) => {
        const request = LessonCreationAccessRequestSchema.parse(raw)
        await actors.resolve()
        const creation = LearningCreationContext.capture(source, clock),
          needs =
            request.selection.operation === 'reserve' ||
            (request.selection.operation === 'confirm_accepted' &&
              request.selection.tool === 'lesson-pinta')
        return AuthorizedLessonCreationContext.capture({
          creation,
          request,
          clock,
          started: clock().getTime(),
          curriculum: needs ? { snapshot: curriculum, assertCurrent: source.assertCurrent } : null,
        })
      },
    }
  return {
    actor,
    source,
    actors,
    access,
    clock,
    blockId,
    command: <T>(input: T) => ({ requestId: randomUUID(), actor, input }),
    revoke: () => {
      denied = true
    },
    advance: (ms: number) => {
      offset += ms
    },
    calls: () => calls,
  }
}
