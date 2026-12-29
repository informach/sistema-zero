import { randomUUID } from 'node:crypto'
import {
  canonicalFamilyShowcaseRosterV2,
  type FamilyShowcaseRosterV2,
  FamilyShowcaseRosterV2RequestSchema,
  FamilyShowcaseRosterV2Schema,
} from '@sistemazero/core/family-membership'
import { sha256Hex } from '@sistemazero/core/security'
import { AccessDeniedError, AccessUnavailableError } from '../hub-errors'
import type { FamilyShowcaseRosterV2Source } from '../ports/family-showcase-roster-v2-source.port'

/** Escopo privado nominal: o prazo original nunca é renovado por RPC ou consulta. */
export class FamilyShowcaseReadContext {
  private constructor(
    readonly frame: FamilyShowcaseRosterV2,
    private readonly observe: () => number,
  ) {}
  get subjects() {
    if (this.frame.decision.state !== 'resolved') throw new AccessDeniedError()
    return this.frame.decision.subjects
  }
  get viewerId() {
    return this.frame.request.actor.userId
  }
  /** Stable navigation context only; the original Auth frame remains the authority. */
  get rosterHash() {
    this.assertCurrent()
    return sha256Hex(
      JSON.stringify(
        this.subjects
          .map((subject) =>
            JSON.stringify([
              subject.subjectKind,
              subject.subjectId,
              subject.creatorAccountSnapshotId,
              subject.subjectCreatedAt,
            ]),
          )
          .sort(),
      ),
    )
  }
  get validUntil() {
    return this.frame.validUntil
  }
  assertCurrent() {
    const at = this.observe()
    try {
      if (
        at >= Date.parse(this.validUntil) ||
        this.frame.snapshotHash !== sha256Hex(canonicalFamilyShowcaseRosterV2(this.frame))
      )
        throw new AccessUnavailableError()
    } catch {
      throw new AccessUnavailableError()
    }
    return at
  }
  static async capture(
    actor: { userId: string; sessionId: string; sessionExpiresAt: string },
    source: FamilyShowcaseRosterV2Source,
    clock: () => Date = () => new Date(),
  ): Promise<FamilyShowcaseReadContext> {
    const started = clock().getTime()
    if (
      !Number.isFinite(started) ||
      !Number.isFinite(Date.parse(actor.sessionExpiresAt)) ||
      Date.parse(actor.sessionExpiresAt) <= started
    )
      throw new AccessUnavailableError()
    let highwater = started
    const request = FamilyShowcaseRosterV2RequestSchema.parse({
      purpose: 'family_showcase_roster_v2',
      operationId: randomUUID(),
      actor: { userId: actor.userId, sessionId: actor.sessionId },
      window: {
        checkedAt: new Date(started).toISOString(),
        validUntil: new Date(
          Math.min(started + 2000, Date.parse(actor.sessionExpiresAt)),
        ).toISOString(),
        sessionExpiresAt: actor.sessionExpiresAt,
      },
    })
    const observe = () => {
      const at = clock().getTime()
      if (!Number.isFinite(at) || at < highwater || at >= Date.parse(request.window.validUntil))
        throw new AccessUnavailableError()
      highwater = at
      return at
    }
    try {
      observe()
      const frame = FamilyShowcaseRosterV2Schema.parse(
        await source.read(request, { assertCurrent: observe }),
      )
      observe()
      if (
        JSON.stringify(frame.request) !== JSON.stringify(request) ||
        Date.parse(frame.checkedAt) > highwater ||
        frame.snapshotHash !== sha256Hex(canonicalFamilyShowcaseRosterV2(frame))
      )
        throw new AccessUnavailableError()
      const context = new FamilyShowcaseReadContext(frame, observe)
      context.assertCurrent()
      if (frame.decision.state !== 'resolved')
        throw new AccessDeniedError('Sessão regular indisponível para esta leitura.')
      return context
    } catch (error) {
      if (error instanceof AccessDeniedError) throw error
      throw new AccessUnavailableError()
    }
  }
}
