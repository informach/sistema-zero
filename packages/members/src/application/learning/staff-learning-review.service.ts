import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type StaffConversationRequest,
  StaffConversationRequestSchema,
} from '@sistemazero/core/staff'
import { z } from 'zod'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../domain/conversations/staff-conversation-authorization'
import type { StaffConversationAuthority } from '../../domain/ports/staff-conversation-authority.port'
import type {
  StaffLearningReviewRepository,
  StaffLearningSubmission,
} from '../../domain/ports/staff-learning-review-repository.port'
import type { SystemTeamConversationTargetReader } from '../../domain/ports/system-team-conversation-target-reader.port'

const Revision = z.string().regex(/^[a-f0-9]{64}$/)
const project = (row: StaffLearningSubmission) => ({
  ...row,
  submittedAt: row.submittedAt.toISOString(),
  previousSubmittedAt: row.previousSubmittedAt?.toISOString() ?? null,
  reviewedAt: row.reviewedAt?.toISOString() ?? null,
  reviewed: row.reviewedAt !== null && row.reviewedAt >= row.submittedAt,
})

/** Revisão por conversa factual. A sessão da equipe não assume identidade de estudo ou conta pagadora. */
export class StaffLearningReviewService {
  constructor(
    private readonly deps: {
      authority: StaffConversationAuthority
      targets: SystemTeamConversationTargetReader
      repository: StaffLearningReviewRepository
      clock: () => Date
    },
  ) {}
  private async run<T>(
    actor: StaffConversationRequest['actor'],
    conversationInput: string,
    action: 'read' | 'reply',
    work: (
      repository: StaffLearningReviewRepository,
      proof: Parameters<StaffLearningReviewRepository['current']>[0],
      target: Parameters<StaffLearningReviewRepository['current']>[1],
      id: string,
    ) => Promise<T>,
  ) {
    const conversationId = IdentityUuidSchema.parse(conversationInput),
      request = StaffConversationRequestSchema.parse({ actor, action }),
      started = this.deps.clock().getTime()
    const assertInitialWindow = () => {
      const at = this.deps.clock().getTime()
      if (!Number.isFinite(started) || !Number.isFinite(at) || at < started || at >= started + 2000)
        throw new StaffConversationAuthorityUnavailableError()
    }
    assertInitialWindow()
    let proof: Awaited<ReturnType<StaffConversationAuthority['read']>>
    try {
      proof = await this.deps.authority.read(request)
    } catch {
      throw new StaffConversationAuthorityUnavailableError()
    }
    assertInitialWindow()
    if (
      proof.request.actor.userId !== request.actor.userId ||
      proof.request.actor.sessionId !== request.actor.sessionId ||
      proof.request.action !== action
    )
      throw new StaffConversationAuthorityUnavailableError()
    if (proof.state !== 'resolved')
      throw new ForbiddenError('A revisão exige uma sessão atual da equipe.')
    const current = captureStaffConversationWindow(
        {
          ...proof,
          validUntil: new Date(
            Math.min(Date.parse(proof.validUntil), started + 2000),
          ).toISOString(),
        },
        action,
        this.deps.clock,
      ),
      target = await this.deps.targets.byId(current.authorization, conversationId)
    current.assertCurrent()
    const result = await work(this.deps.repository, current.authorization, target, conversationId)
    current.assertCurrent()
    return result
  }
  current(actor: StaffConversationRequest['actor'], conversationId: string) {
    return this.run(actor, conversationId, 'read', async (repo, proof, target, id) =>
      project(await repo.current(proof, target, id)),
    )
  }
  previous(actor: StaffConversationRequest['actor'], conversationId: string) {
    return this.run(actor, conversationId, 'read', async (repo, proof, target, id) => {
      const row = await repo.previous(proof, target, id)
      return { ...row, submittedAt: row.submittedAt.toISOString() }
    })
  }
  restore(actor: StaffConversationRequest['actor'], conversationId: string, input: unknown) {
    const command = z.strictObject({ expectedRevision: Revision }).parse(input)
    return this.run(actor, conversationId, 'reply', async (repo, proof, target, id) =>
      project(await repo.restore(proof, target, id, command.expectedRevision)),
    )
  }
  markReviewed(actor: StaffConversationRequest['actor'], conversationId: string, input: unknown) {
    const command = z
      .strictObject({ expectedRevision: Revision, reviewed: z.boolean() })
      .parse(input)
    return this.run(actor, conversationId, 'reply', async (repo, proof, target, id) =>
      project(await repo.markReviewed(proof, target, id, command)),
    )
  }
  pinta(actor: StaffConversationRequest['actor'], conversationId: string, versionInput: unknown) {
    const version = z.enum(['current', 'previous']).parse(versionInput)
    return this.run(actor, conversationId, 'read', (repo, proof, target, id) =>
      repo.pinta(proof, target, id, version),
    )
  }
  gallery(actor: StaffConversationRequest['actor'], conversationId: string, input: unknown) {
    const command = z
      .strictObject({
        version: z.enum(['current', 'previous']),
        requestId: IdentityUuidSchema,
        itemId: z.string().min(1).max(200),
      })
      .parse(input)
    return this.run(actor, conversationId, 'read', (repo, proof, target, id) =>
      repo.gallery(proof, target, id, command),
    )
  }
}
