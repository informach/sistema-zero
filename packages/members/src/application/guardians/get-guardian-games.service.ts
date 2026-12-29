import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import { type ParentGames, ParentGamesSchema } from '@sistemazero/core/family-identity/parent-games'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  HubShowcaseCursorSchema,
  HubSubjectReportRequestSchema,
} from '@sistemazero/core/hub-subject-report'
import { z } from 'zod'
import { ContentNotFoundError } from '../../domain/course/course.errors'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import { weekBoundsUtc, weeklyPeriodKey } from '../../domain/gamification/missions'
import { captureGuardianActionWindow } from '../../domain/guardians/guardian-action-authorization'
import { captureLearningEventLifecycle } from '../../domain/learning/learning-event-lifecycle'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { HubSubjectReportGateway } from '../../domain/ports/hub-subject-report.port'
import type { LearningEventDeliveryLifecycleSource } from '../../domain/ports/learning-event-delivery-lifecycle.port'
import { authorizeGuardianAction } from './authorize-guardian-action'

const querySchema = z.strictObject({ after: HubShowcaseCursorSchema.nullable().default(null) })
/** Historical games under current read_progress. A parent never becomes the learner or financial owner. */
export class GetGuardianGamesService {
  constructor(
    private readonly deps: {
      authority: GuardianAuthorizationAuthority | undefined
      lifecycle: LearningEventDeliveryLifecycleSource
      reports: HubSubjectReportGateway
      clock: () => Date
    },
  ) {}
  async execute(
    actor: ParentProfileActor,
    profileId: string,
    input: unknown = {},
  ): Promise<ParentGames> {
    const query = querySchema.parse(input),
      start = this.deps.clock().getTime(),
      operationId = randomUUID()
    let deadline = start + 2000,
      last = start,
      closed = false
    const checks: Array<() => number> = []
    const assertCurrent = () => {
      const at = this.deps.clock().getTime()
      if (closed || !Number.isFinite(at) || at < last || at >= deadline) {
        closed = true
        throw new ParentAuthorityUnavailableError()
      }
      try {
        for (const check of checks) check()
      } catch {
        closed = true
        throw new ParentAuthorityUnavailableError()
      }
      last = at
      return at
    }
    const authorization = await authorizeGuardianAction(this.deps.authority, this.deps.clock, {
      actor,
      profileId,
      permission: 'read_progress',
    })
    assertCurrent()
    deadline = Math.min(deadline, Date.parse(authorization.validUntil))
    checks.push(
      captureGuardianActionWindow(authorization, 'read_progress', this.deps.clock).assertCurrent,
    )
    const lifecycleRequest = {
      purpose: 'learning_event_delivery_lifecycle' as const,
      operationId,
      subjects: [{ kind: 'learner_profile' as const, profileId: authorization.profileId }],
    }
    const lifecycle = captureLearningEventLifecycle(
      await this.deps.lifecycle.read(lifecycleRequest),
      lifecycleRequest,
      this.deps.clock,
    )
    assertCurrent()
    deadline = Math.min(deadline, Date.parse(lifecycle.facts.validUntil))
    checks.push(lifecycle.assertCurrent)
    const record = lifecycle.facts.records[0]
    if (record?.kind !== 'learner_profile' || !record.profile || record.profile.status !== 'active')
      throw new ContentNotFoundError('Perfil não encontrado.')
    const { from } = weekBoundsUtc(weeklyPeriodKey(localDateSaoPaulo(new Date(start))))
    if (from.getTime() === start) {
      if (query.after) throw new ValidationError('Cursor fora da semana atual.')
      assertCurrent()
      return ParentGamesSchema.parse({ profileId, state: 'available', games: [], nextCursor: null })
    }
    const request = HubSubjectReportRequestSchema.parse({
      purpose: 'guardian_read_progress',
      operationId,
      subject: {
        subjectKind: 'learner_profile',
        subjectId: profileId,
        creatorAccountSnapshotId: record.profile.creatorAccountSnapshotId,
        subjectCreatedAt: record.profile.createdAt,
      },
      window: {
        checkedAt: new Date(start).toISOString(),
        validUntil: new Date(deadline).toISOString(),
      },
      guardian: { ...authorization, allowed: true },
      query: {
        kind: 'showcase',
        from: from.toISOString(),
        to: new Date(start).toISOString(),
        after: query.after,
        limit: 20,
      },
    })
    try {
      const remote = await this.deps.reports.read(request, assertCurrent)
      remote.assertCurrent()
      const receipt = remote.response
      assertCurrent()
      if (receipt.result.kind !== 'showcase') throw new ParentAuthorityUnavailableError()
      const result = {
        profileId,
        state:
          receipt.result.legacyState === 'known'
            ? ('available' as const)
            : ('classification_pending' as const),
        games: receipt.result.items.map((item) => ({
          id: item.id,
          title: item.title,
          playId: item.playId,
          publishedAt: item.createdAt,
        })),
        nextCursor: receipt.result.nextCursor,
      }
      assertCurrent()
      remote.assertCurrent()
      return ParentGamesSchema.parse(result)
    } catch (error) {
      if (error instanceof ForbiddenError) throw new ContentNotFoundError('Perfil não encontrado.')
      assertCurrent()
      return { profileId, state: 'unavailable' as const, games: null, nextCursor: null }
    }
  }
}
