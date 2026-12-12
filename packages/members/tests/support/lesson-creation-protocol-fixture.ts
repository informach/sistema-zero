/** Synthetic source frames; nominal Core/A contexts are real. No Auth, curriculum or SQL proof. */
import { randomUUID } from 'node:crypto'
import { CREATION_LIMITS } from '@sistemazero/core/creations'
import {
  type LessonCreationRequest,
  LessonCreationRequestSchema,
  type LessonCreationTool,
} from '@sistemazero/core/creations/lesson-creation-intent'
import { STUDIO_PROJECT_FORMAT_VERSION } from '@sistemazero/core/studio/project-format'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import {
  AuthorizedLessonCreationContext,
  LessonCreationAccessRequestSchema,
  type LessonCreationSelection,
} from '../../src/domain/creations/lesson-creation-context'
import { LessonCreationStoreOrigin } from '../../src/domain/creations/lesson-creation-protocol'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'

export function lessonCreationProtocolFixture(
  tool: LessonCreationTool = 'lesson-pinta',
  operation: LessonCreationSelection['operation'] = 'reserve',
  shared?: {
    id: string
    kind: 'adult_account' | 'learner_profile'
    /** O bloco de um rascunho que já existe (o padrão é um bloco novo). */
    blockId?: string
    /** O instante do pedido (o padrão é 2027-04-01T12:00:00Z). */
    start?: number
  },
) {
  const start = shared?.start ?? Date.parse('2027-04-01T12:00:00.000Z')
  let now = start
  const clock = () => new Date(now),
    source = freeToolActorFixture({ clock, kind: shared?.kind, subjectId: shared?.id }),
    blockId = shared?.blockId ?? randomUUID(),
    lessonId = randomUUID(),
    courseId = randomUUID(),
    request: LessonCreationRequest = LessonCreationRequestSchema.parse({
      operationId: randomUUID(),
      tool,
      blockId,
      baseRevision: 0,
      name: 'Meu projeto',
      kind: tool === 'lesson-pensa' ? 'board' : 'project',
      itemUpdatedAt: clock().toISOString(),
      bytes: 12,
      formatVersion:
        tool === 'lesson-pinta' ? 8 : tool === 'lesson-studio' ? STUDIO_PROJECT_FORMAT_VERSION : 1,
      maxReadFormatVersion: tool === 'lesson-pinta' ? 8 : null,
      thumb: null,
      contentFingerprint: `v1:${'a'.repeat(64)}`,
      gzipSha256: 'b'.repeat(64),
      encoding:
        tool === 'lesson-pinta'
          ? {
              kind: 'pinta_lesson_document',
              envelopeVersion: 1,
              nativeVersion: 8,
              rootId: 'drawing',
            }
          : tool === 'lesson-studio'
            ? {
                kind: 'studio_parts',
                requirements: {
                  envelopeVersion: 2,
                  projectFormat: STUDIO_PROJECT_FORMAT_VERSION,
                  materials: 'legacy',
                },
              }
            : tool === 'lesson-pensa'
              ? { kind: 'pensa_board_document' }
              : { kind: 'molda_document' },
      parts: [],
      limits: {
        maxItemBytes: CREATION_LIMITS.maxItemBytes,
        maxTotalBytes: CREATION_LIMITS.maxTotalBytes,
        maxItemsPerTool: CREATION_LIMITS.maxItemsPerTool,
      },
    }),
    accessRequest = LessonCreationAccessRequestSchema.parse({
      purpose: 'lesson_creation_access_v1',
      actor: source.actor,
      selection: { operation, tool, blockId, lessonId },
    }),
    creation = LearningCreationContext.capture(source, clock),
    needsCurriculum =
      operation === 'reserve' || (operation === 'confirm_accepted' && tool === 'lesson-pinta'),
    context = AuthorizedLessonCreationContext.capture({
      creation,
      request: accessRequest,
      clock,
      started: start,
      curriculum: needsCurriculum
        ? {
            snapshot: {
              courseId,
              courseVersion: 1,
              lessonId,
              blockId,
              blockRevision: 'block-v1',
              publication: {
                courseId,
                modality: 'recorded',
                structureRevision: null,
                blocks: [
                  {
                    id: blockId,
                    revision: 'block-v1',
                    kind: tool.slice('lesson-'.length),
                    sortOrder: 0,
                  },
                ],
              },
            },
            assertCurrent: () => source.assertCurrent(),
          }
        : null,
    })
  return {
    clock,
    source,
    context,
    request,
    accessRequest,
    start,
    time: (at: number) => {
      now = at
    },
    origin: () => new LessonCreationStoreOrigin(context, { request }),
  }
}
