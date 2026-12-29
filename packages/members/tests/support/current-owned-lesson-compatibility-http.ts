/** Compatibility fixture only: real façade/controller + legacy curriculum rule, synthetic Auth and memory store.
 * Keeps the older rule/codec regressions without reopening the removed adult JWT endpoints. */
import { randomUUID } from 'node:crypto'
import {
  type CurrentOwnedLessonOperation,
  currentOwnedLessonPath,
} from '@sistemazero/core/creations/current-owned-lesson'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { CurrentOwnedLessonService } from '../../src/application/creations/current-owned-lesson.service'
import { LessonDraftAccessService } from '../../src/application/creations/lesson-draft-access.service'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import {
  AuthorizedLessonCreationContext,
  LessonCreationAccessRequestSchema,
} from '../../src/domain/creations/lesson-creation-context'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { currentOwnedLessonRoutes } from '../../src/interfaces/http/routes/current-owned-lesson.routes'
import { InMemoryCreationsRepository } from '../fakes/creations-in-memory'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import type { buildApp } from '../helpers'

export async function currentOwnedLessonCompatibilityHttp(
  env: ReturnType<typeof buildApp>,
  path: string,
  method: string,
  body: unknown,
  userId: string,
  headers: Record<string, string>,
): Promise<Response | undefined> {
  const url = new URL(path, 'http://members'),
    match =
      /^\/(?:internal\/)?creations\/(lesson-studio|lesson-pinta|lesson-molda)(?:\/([^/]+)(?:\/([^/]+))?)?$/.exec(
        url.pathname,
      )
  if (
    !match ||
    headers['x-auth-kids-context'] ||
    (url.searchParams.has('audience') && url.searchParams.get('audience') !== 'adult')
  )
    return
  const tool = match[1],
    itemId = match[2],
    suffix = match[3],
    clock = () => env.clockRef.now,
    source = freeToolActorFixture({ clock, kind: 'adult_account', subjectId: userId }),
    store = new InMemoryCreationsRepository('adult', env.creations.rows),
    access = new LessonDraftAccessService(
      env.courses,
      env.checkAccess,
      env.progress,
      env.sectionProgression,
      () => clock().getTime(),
    ),
    service = new CurrentOwnedLessonService({
      clock,
      store: () => store,
      actors: { resolve: async () => source },
      access: {
        authorize: async (raw) => {
          const request = LessonCreationAccessRequestSchema.parse(raw),
            selection = request.selection,
            creation = LearningCreationContext.capture(source, clock),
            needs =
              selection.operation === 'reserve' ||
              (selection.operation === 'confirm_accepted' && selection.tool === 'lesson-pinta')
          let curriculum = null
          if (needs) {
            await access.assert({
              audience: 'adult',
              userId,
              accountId: userId,
              privileged: false,
              tool: selection.tool,
              blockId: selection.blockId,
              fresh: true,
            })
            const lessonId = await env.courses.findBlockLessonId(selection.blockId),
              lesson = lessonId ? await env.courses.findLessonWithContent(lessonId) : null,
              course = env.courses.courses.find((item) => item.id === lesson?.courseId),
              block = lesson?.blocks.find((item) => item.id === selection.blockId)
            if (!lesson || !course || !block?.contentRevision)
              throw new Error('Compatibility curriculum missing.')
            curriculum = {
              snapshot: {
                courseId: course.id,
                courseVersion: course.version,
                lessonId: lesson.id,
                blockId: block.id,
                blockRevision: block.contentRevision,
                publication: {
                  courseId: course.id,
                  modality: course.modality,
                  structureRevision: null,
                  blocks: [
                    {
                      id: block.id,
                      revision: block.contentRevision,
                      kind: block.kind,
                      sortOrder: block.sortOrder,
                    },
                  ],
                },
              },
              assertCurrent: source.assertCurrent,
            }
          }
          return AuthorizedLessonCreationContext.capture({
            creation,
            request,
            clock,
            started: clock().getTime(),
            curriculum,
          })
        },
      },
    }),
    app = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const errorView = buildErrorResponse({
          code,
          error,
          logger: createLogger({ level: 'error' }),
        })
        set.status = errorView.status
        return errorView.body
      })
      .use(currentOwnedLessonRoutes({ internalToken: 'synthetic-compatibility-fam115', service }))
  let operation: CurrentOwnedLessonOperation, input: unknown
  const metadata = typeof body === 'object' && body !== null ? body : {}
  if (!itemId) {
    operation = 'list'
    input = {
      tool,
      ...(url.searchParams.has('limit') ? { limit: Number(url.searchParams.get('limit')) } : {}),
      ...(url.searchParams.get('cursor') ? { cursor: url.searchParams.get('cursor') } : {}),
    }
  } else if (suffix === 'upload') {
    operation = 'reserve'
    input = { ...metadata, tool, itemId }
  } else if (suffix === 'commit') {
    operation = 'confirm'
    input = { ...metadata, tool, itemId }
  } else if (suffix === 'download') {
    operation = 'download'
    input = { tool, itemId }
  } else if (suffix === 'lesson-seal-prepare') {
    operation = 'pinta-seal-prepare'
    input = { ...metadata, tool, itemId }
  } else if (suffix === 'lesson-seal-commit') {
    operation = 'pinta-seal-confirm'
    input = { tool, itemId, proof: 'proof' in metadata ? metadata.proof : null }
  } else if (method === 'DELETE') {
    operation = 'remove'
    input = { ...metadata, tool, itemId }
  } else return
  const response = await app.handle(
    new Request(`http://members${currentOwnedLessonPath(operation)}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': 'synthetic-compatibility-fam115',
        'x-consumer-id': 'member-shell',
      },
      body: JSON.stringify({ requestId: randomUUID(), actor: source.actor, input }),
    }),
  )
  if (response.status !== 200) return response
  const reply: unknown = await response.json()
  if (!reply || typeof reply !== 'object' || !('result' in reply))
    throw new Error('Private result missing.')
  return Response.json(reply.result)
}
