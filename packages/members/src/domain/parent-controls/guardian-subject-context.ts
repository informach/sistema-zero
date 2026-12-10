import { canonicalJson } from '@sistemazero/core/creations'
import {
  canonicalGuardianSubjectContext,
  type GuardianSubjectContextFrame,
  GuardianSubjectContextRequestSchema,
  GuardianSubjectContextSchema,
} from '@sistemazero/core/guardian-subject-context'
import { LearnerStorageIdentitySchema } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { ContentNotFoundError } from '../course/course.errors'
import type { GuardianSubjectContextAuthority } from '../ports/guardian-subject-context-authority.port'
import { ParentAuthorityUnavailableError } from './errors'

/** Prova privada parental. Não pode ser convertida para Study ou delegar qualquer outro domínio. */
export class GuardianSubjectContext {
  #frame: GuardianSubjectContextFrame
  #clock: () => Date
  #last: number
  #deadline: number
  #closed = false
  private constructor(
    frame: GuardianSubjectContextFrame,
    clock: () => Date,
    started: number,
    deadline: number,
  ) {
    this.#frame = frame
    this.#clock = clock
    this.#last = started
    this.#deadline = deadline
    this.assertCurrent()
  }
  static async resolve(
    input: unknown,
    deps: {
      authority: GuardianSubjectContextAuthority
      clock: () => Date
    },
  ): Promise<GuardianSubjectContext> {
    let started: number,
      last: number,
      deadline: number,
      closed = false,
      provenDenied = false
    try {
      const request = GuardianSubjectContextRequestSchema.parse(input)
      started = deps.clock().getTime()
      last = started
      deadline = Math.min(
        Date.parse(request.validUntil),
        Date.parse(request.sessionExpiresAt),
        started + 2000,
      )
      const clock = () => {
        const at = deps.clock().getTime()
        if (
          closed ||
          !Number.isFinite(started) ||
          !Number.isFinite(at) ||
          at < last ||
          Date.parse(request.checkedAt) > started ||
          at >= deadline
        ) {
          closed = true
          throw new ParentAuthorityUnavailableError()
        }
        last = at
        return new Date(at)
      }
      clock()
      const frame = GuardianSubjectContextSchema.parse(
        await deps.authority.read(request, { deadline, clock }),
      )
      clock()
      const { snapshotHash, ...payload } = frame
      if (
        canonicalJson(frame.request) !== canonicalJson(request) ||
        snapshotHash !== sha256Hex(canonicalGuardianSubjectContext(payload)) ||
        Date.parse(frame.checkedAt) > clock().getTime()
      )
        throw new ParentAuthorityUnavailableError()
      deadline = Math.min(deadline, Date.parse(frame.validUntil))
      clock()
      if (frame.decision.state === 'denied') {
        provenDenied = true
        throw new ContentNotFoundError('Perfil não encontrado.')
      }
      return new GuardianSubjectContext(frame, clock, started, deadline)
    } catch (error) {
      closed = true
      if (provenDenied && error instanceof ContentNotFoundError) throw error
      throw new ParentAuthorityUnavailableError()
    }
  }
  assertCurrent() {
    const at = this.#clock().getTime()
    if (this.#closed || !Number.isFinite(at) || at < this.#last || at >= this.#deadline) {
      this.#closed = true
      throw new ParentAuthorityUnavailableError()
    }
    this.#last = at
    return at
  }
  assertAction(action: 'read_controls' | 'write_controls') {
    this.assertCurrent()
    if (this.#frame.request.action !== action) {
      this.#closed = true
      throw new ParentAuthorityUnavailableError()
    }
  }
  get identity() {
    this.assertCurrent()
    const decision = this.#frame.decision
    if (decision.state !== 'resolved') throw new ParentAuthorityUnavailableError()
    return LearnerStorageIdentitySchema.parse({
      ...(decision.profile.provenance ? { provenance: decision.profile.provenance } : {}),
      kind: 'learner_profile' as const,
      profileId: decision.profile.profileId,
      creatorAccountSnapshotId: decision.profile.creatorAccountSnapshotId,
    })
  }
  get authCreatedAtUTC6() {
    this.assertCurrent()
    if (this.#frame.decision.state !== 'resolved') throw new ParentAuthorityUnavailableError()
    return this.#frame.decision.profile.createdAt
  }
  get authorizerAccountId() {
    this.assertCurrent()
    return this.#frame.request.actor.userId
  }
  get sourceFrameSha256() {
    this.assertCurrent()
    return this.#frame.snapshotHash
  }
  get originSourceKind() {
    this.assertCurrent()
    return 'guardian_subject_context_v1' as const
  }
  get validUntil() {
    this.assertCurrent()
    return new Date(this.#deadline).toISOString()
  }
  get domain() {
    return 'parent_controls' as const
  }
  get request() {
    this.assertCurrent()
    return structuredClone(this.#frame.request)
  }
}
