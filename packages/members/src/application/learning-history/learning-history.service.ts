import { DomainError } from '@sistemazero/core/errors'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  CaptureLessonHistorySchema,
  ClassifyLessonHistoryBatchSchema,
  HistoryIdentityInspectionRequestSchema,
  type LessonHistoryBatchResult,
  type LessonHistoryPreview,
} from '@sistemazero/core/learning-identity'
import {
  type StaffConversationRequest,
  StaffConversationRequestSchema,
} from '@sistemazero/core/staff'
import {
  captureHistoryIdentitySource,
  HistoryIdentitySourceUnavailableError,
} from '../../domain/conversations/history-identity-source'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../domain/conversations/staff-conversation-authorization'
import type {
  LessonHistoryClassificationRepository,
  LessonHistoryPlanRepository,
  LessonHistoryPreviewReader,
} from '../../domain/learning-history/lesson-history'
import type { HistoryIdentitySource } from '../../domain/ports/history-identity-source.port'
import type { StaffConversationAuthority } from '../../domain/ports/staff-conversation-authority.port'

type Actor = StaffConversationRequest['actor']

/**
 * Administrative classification of legacy lesson facts (P1-02, A1+A2 step 1). The actor comes from
 * the authenticated boundary; the browser sends reviewed commands, never authority or identity.
 * Every Auth call happens before any database lock.
 */
export class LearningHistoryService {
  constructor(
    private readonly authority: StaffConversationAuthority,
    private readonly identities: HistoryIdentitySource,
    private readonly plans: LessonHistoryPlanRepository,
    private readonly previews: LessonHistoryPreviewReader,
    private readonly classifier: LessonHistoryClassificationRepository,
    private readonly clock: () => Date,
    private readonly logger?: { error(event: string, fields: Record<string, unknown>): void },
  ) {}

  private async manage(actor: Actor) {
    const request = StaffConversationRequestSchema.parse({ actor, action: 'manage' }),
      proof = await this.authority.read(request)
    if (
      proof.request.actor.userId !== request.actor.userId ||
      proof.request.actor.sessionId !== request.actor.sessionId ||
      proof.request.action !== request.action
    )
      throw new StaffConversationAuthorityUnavailableError()
    if (proof.state !== 'resolved')
      throw new ForbiddenError('Esta classificação exige autorização administrativa atual.')
    return captureStaffConversationWindow(proof, 'manage', this.clock)
  }

  async capture(actor: Actor, input: unknown) {
    const command = CaptureLessonHistorySchema.parse(input),
      current = await this.manage(actor),
      result = await this.plans.capture(current.authorization, command)
    current.assertCurrent()
    return result
  }

  async read(actor: Actor, idInput: unknown) {
    const id = IdentityUuidSchema.parse(idInput),
      current = await this.manage(actor),
      plan = await this.plans.read(current.authorization, id)
    current.assertCurrent()
    return plan
  }

  async coverage(actor: Actor) {
    const current = await this.manage(actor),
      result = await this.plans.coverage(current.authorization)
    current.assertCurrent()
    return result
  }

  async preview(actor: Actor, idInput: unknown): Promise<LessonHistoryPreview> {
    const id = IdentityUuidSchema.parse(idInput),
      current = await this.manage(actor),
      plan = await this.plans.read(current.authorization, id)
    current.assertCurrent()
    if (!plan.items.length)
      return {
        planId: plan.id,
        planHash: plan.sourceHash,
        subjects: [],
        totals: {
          subjects: 0,
          lessons: 0,
          proposedAdult: 0,
          proposedLearner: 0,
          needsReview: 0,
          blockedLessons: 0,
          fills: { lessonEvidence: 0, studioSubmissions: 0 },
          familiesGated: 0,
        },
      }
    const request = HistoryIdentityInspectionRequestSchema.parse({
        actor,
        ids: plan.items.map((item) => item.subjectId),
      }),
      inspection = await this.identities.inspect(request),
      source = captureHistoryIdentitySource(inspection, request, this.clock),
      result = await this.previews.preview(source.inspection, plan.id)
    source.assertCurrent()
    return result
  }

  /**
   * One transaction per subject, in order, each with its own Auth inspection taken before any lock:
   * a batch never outlives a 2 s authority window. Results of committed items always come back;
   * an unexpected failure is reported on its item and stops the rest (not attempted).
   */
  async classify(actor: Actor, input: unknown): Promise<{ results: LessonHistoryBatchResult[] }> {
    const batch = ClassifyLessonHistoryBatchSchema.parse(input),
      results: LessonHistoryBatchResult[] = []
    let stopped = false
    for (const item of batch.items) {
      if (stopped) {
        results.push({ id: item.id, subjectId: item.subjectId, state: 'not_attempted' })
        continue
      }
      try {
        const request = HistoryIdentityInspectionRequestSchema.parse({
            actor,
            ids: [item.subjectId],
          }),
          inspection = await this.identities.inspect(request),
          source = captureHistoryIdentitySource(inspection, request, this.clock),
          outcome = await this.classifier.classify(source.inspection, item, source.assertCurrent)
        results.push({ id: item.id, subjectId: item.subjectId, ...outcome })
      } catch (cause) {
        const refused = (code: string, message: string) =>
          results.push({ id: item.id, subjectId: item.subjectId, state: 'refused', code, message })
        if (cause instanceof DomainError) {
          if (
            cause instanceof StaffConversationAuthorityUnavailableError ||
            cause instanceof HistoryIdentitySourceUnavailableError
          )
            stopped = true
          refused(cause.code, cause.message)
        } else if (cause instanceof ForbiddenError) refused('FORBIDDEN', cause.message)
        else {
          stopped = true
          this.logger?.error('learning_history.classify_item_failed', {
            subjectId: item.subjectId,
            error: cause instanceof Error ? cause.name : typeof cause,
          })
          refused(
            'HISTORY_ITEM_FAILED',
            'Não consegui registrar esta decisão. As seguintes não foram tentadas.',
          )
        }
      }
    }
    return { results }
  }
}
