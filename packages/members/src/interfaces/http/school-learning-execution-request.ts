import { canonicalJson } from '@sistemazero/core/creations'
import { SchoolLearningScopeRequestSchema } from '@sistemazero/core/learning-identity'
import type { SchoolLearningExecutionRequest } from '../../application/learning/learning-execution-request'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { SchoolLearningContext } from '../../domain/learning/school-learning-context'
import type { SchoolLearningScopeAuthority } from '../../domain/ports/school-learning-scope-authority.port'
import { assertInternalCaller } from './auth'
import { resolveSchoolStudent } from './school-student'

/** Private gateway headers select the principal; every effect obtains its current Auth source. */
export function createSchoolLearningExecutionRequest(options: {
  headers: Record<string, string | undefined>
  internalToken?: string
  authority: SchoolLearningScopeAuthority
  clock: () => Date
}): SchoolLearningExecutionRequest {
  const { headers, authority, clock } = options
  assertInternalCaller(headers['x-internal-token'], options.internalToken)
  const student = resolveSchoolStudent(headers)
  return schoolLearningExecutionRequest({
    school: {
      purpose: 'school_learning_scope_v1',
      ...student,
      sessionId: headers['x-auth-kids-session-id'],
    },
    authority,
    clock,
  })
}

/**
 * C1: the same request built from the badge claims that the trusted lesson BFF forwarded on a
 * private transport. The claims only select the principal; each effect still resolves the
 * current Auth source (session, tablet, badge, registration and profile) and closes on drift.
 */
export function schoolLearningExecutionRequest(options: {
  school: unknown
  authority: SchoolLearningScopeAuthority
  clock: () => Date
}): SchoolLearningExecutionRequest {
  const { authority, clock } = options,
    school = SchoolLearningScopeRequestSchema.parse(options.school)
  let cached: SchoolLearningContext | null = null,
    cachedUntil = -Infinity,
    pending: Promise<SchoolLearningContext> | null = null,
    key: string | null = null,
    failure: unknown,
    failed = false,
    last = -Infinity
  const time = () => {
    const now = clock().getTime()
    if (!Number.isFinite(now) || now < last) throw new LearningIdentityUnavailableError()
    last = now
    return now
  }
  const resolve = async () => {
    if (failed) throw failure
    try {
      const now = time()
      if (cached && now < cachedUntil) return cached.storage
      pending ??= SchoolLearningContext.resolve(authority, school, clock)
      const source = await pending
      pending = null
      source.assertCurrent()
      time()
      const actual = canonicalJson([
        source.identity,
        source.generationCreatedAt,
        source.school,
        source.storage.scope.authorizationVersion,
      ])
      if (key !== null && actual !== key) throw new LearningIdentityUnavailableError()
      key = actual
      cached = source
      cachedUntil = Date.parse(source.validUntil)
      return source.storage
    } catch (error) {
      failed = true
      failure = error
      throw error
    }
  }
  return {
    actor: {
      kind: 'school_student',
      userId: school.profileId,
      accountId: null,
      privileged: false,
      school,
    },
    storage: { resolve },
    source: {
      resolve: async () => {
        await resolve()
        if (!cached) throw new LearningIdentityUnavailableError()
        cached.assertCurrent()
        return cached
      },
    },
  }
}
