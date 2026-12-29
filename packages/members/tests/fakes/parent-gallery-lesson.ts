import { randomUUID } from 'node:crypto'
import { creationStorageKey } from '@sistemazero/core/creations'
import { CREATION_LIMITS } from '../../src/domain/creations/creation'
import { grantLifetime, LEARNING_TEST_INTERNAL_TOKEN } from '../helpers'
import { currentOwnedLessonCompatibilityHttp } from '../support/current-owned-lesson-compatibility-http'
import { InMemoryCreationsRepository } from './creations-in-memory'
import { galleryLesson } from './gallery-lesson'

/** Real application/HTTP with explicit in-memory Auth/commercial/storage ports; no provider. */
export function parentGalleryLesson(
  tool: 'studio' | 'pinta' = 'pinta',
  options: Parameters<typeof galleryLesson>[1] = {},
) {
  const env = galleryLesson(tool, options)
  const course = env.courses.courses.find((item) => item.id === env.course.courseId)
  if (!course) throw new Error('Curso parental da fixture ausente.')
  course.learner = 'parents'
  const accountId = randomUUID(),
    sessionId = randomUUID()
  const owner = {
    userId: accountId,
    accountId,
    subjectKind: 'adult_account' as const,
    privileged: false,
  }
  const deliveryActor = {
    kind: 'adult_account' as const,
    accountId,
    sessionId,
    sessionExpiresAt: new Date(env.clockRef.now.getTime() + 60_000).toISOString(),
  }
  grantLifetime(env.entitlements, { userId: accountId, courseRef: course.slug })
  const creations = new InMemoryCreationsRepository('adult', env.creations.rows)
  const request = async (
    path: string,
    body?: unknown,
    extra: Record<string, string> = {},
    userId = accountId,
  ) => {
    const current = await currentOwnedLessonCompatibilityHttp(
      env,
      path,
      body === undefined ? 'GET' : 'POST',
      body,
      userId,
      extra,
    )
    if (current) return current
    const query = path.startsWith('/creations/')
      ? `${path.includes('?') ? '&' : '?'}audience=adult`
      : ''
    return env.app.handle(
      new Request(`http://localhost/members${path}${query}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          ...(path.startsWith('/internal')
            ? { 'x-internal-token': options.internalToken ?? LEARNING_TEST_INTERNAL_TOKEN }
            : {
                'x-auth-user-id': userId,
                'x-auth-account-id': accountId,
                ...(extra['x-auth-kids-context'] === 'student'
                  ? {}
                  : { 'x-auth-regular-session-id': sessionId }),
              }),
          'content-type': 'application/json',
          ...extra,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    )
  }
  async function seed(itemId: string, audience: 'adult' | 'kids' = 'adult') {
    const now = env.clockRef.now
    const target =
      audience === 'adult' ? creations : new InMemoryCreationsRepository('kids', creations.rows)
    // Fixture of an already stored adult drawing; lesson drafts use the real HTTP producer.
    const reserved = await target.reserveUpload({
      ...owner,
      tool: 'pinta',
      itemId,
      name: itemId,
      kind: 'pixel-sprite',
      bytes: 100,
      formatVersion: 1,
      itemUpdatedAt: now,
      thumb: null,
      now,
      limits: CREATION_LIMITS,
    })
    if (!reserved.ok) throw new Error(reserved.reason)
    const committed = await target.commit({
      userId: accountId,
      tool: 'pinta',
      itemId,
      revision: reserved.revision,
      storageRef: creationStorageKey(accountId, 'pinta', itemId, reserved.revision, audience),
      now,
      limits: CREATION_LIMITS,
    })
    if (!committed.ok) throw new Error('Desenho adulto da fixture não foi confirmado.')
    return { itemId, revision: reserved.revision }
  }
  return { ...env, owner, deliveryActor, creations, request, seed }
}
