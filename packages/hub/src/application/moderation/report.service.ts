import {
  type ProtectedHubTargetRequest,
  ProtectedHubTargetSourceSchema,
} from '@sistemazero/helpdesk-contracts/protected-reports'
import { AccessDeniedError, ThreadNotFoundError } from '../../domain/hub-errors'
import { hubSubjectSnapshot } from '../../domain/identity/hub-general-context'
import type { ProtectedReportTargetReader } from '../../domain/ports/protected-report-target.port'
import { ProtectedReportUnavailableError } from '../../domain/protected-report-errors'
import type { AccessResolutionService, Actor } from '../access/access-resolution.service'
import { requireHubGeneralActor } from '../access/general-actor'

/** Só fornece evidência privada do alvo. O relato e seu caso pertencem ao Helpdesk. */
export class ReportService {
  constructor(
    private readonly access: AccessResolutionService,
    private readonly targets: ProtectedReportTargetReader,
  ) {}

  async source(actor: Actor, request: ProtectedHubTargetRequest) {
    const context = requireHubGeneralActor(actor)
    if (JSON.stringify(actor.learningActor) !== JSON.stringify(request.actor))
      throw new ProtectedReportUnavailableError()
    const target = await this.targets.read(context, request.target)
    if (!(await this.access.canAccessChannel(actor, target.space, target.channel)))
      throw new AccessDeniedError()
    if (!(await this.access.threadInAudience(actor, target.space, target.parentPublication ?? {})))
      throw new ThreadNotFoundError()
    for (const author of target.visibleAuthors)
      if (!(await this.access.isAuthorVisible(actor, target.space, author)))
        throw new ThreadNotFoundError()
    context.assertCurrent()
    const answer = ProtectedHubTargetSourceSchema.parse({
      source: 'hub-protected-report-target-v1',
      request,
      reporter: hubSubjectSnapshot(context),
      evidence: target.evidence,
      checkedAt: context.checkedAt,
      validUntil: context.validUntil,
    })
    context.assertCurrent()
    return answer
  }
}
