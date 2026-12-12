import { learningDeliverySubject } from '@sistemazero/core/learning-identity'
import {
  ProtectedHubReportCommandSchema,
  ProtectedHubStoredEvidenceSchema,
} from '@sistemazero/helpdesk-contracts/protected-reports'
import type {
  ProtectedHubCaller,
  ProtectedHubReportRepository,
  ProtectedHubTargetSourcePort,
} from '../../domain/ports/protected-hub-report.port'
import { ProtectedHubReportUnavailableError } from '../../domain/protected-report-errors'
import { commandHash } from '../../domain/ticket/automation'
import {
  protectedReporterMatchesSubject,
  protectedRequesterMatchesActor,
} from '../../domain/ticket/protected-report-subject'
import { protectedTicketDraft } from './protected-ticket-draft'

/** O Helpdesk é o único dono do relato; o Hub recebe somente a referência do alvo. */
export class ProtectedHubReportService {
  constructor(
    private readonly reports: ProtectedHubReportRepository,
    private readonly targets: ProtectedHubTargetSourcePort,
    private readonly clock: () => Date,
    private readonly id: () => string,
  ) {}
  async create(caller: ProtectedHubCaller, input: unknown): Promise<{ received: true }> {
    const command = ProtectedHubReportCommandSchema.parse(input),
      r = caller.requester
    const reporter = learningDeliverySubject(caller.actor)
    if (!protectedRequesterMatchesActor(r, caller.actor))
      throw new ProtectedHubReportUnavailableError()
    const hash = commandHash([
      'protected-hub-report-v1',
      r.kind,
      r.id,
      command.target.kind,
      command.target.id,
      command.reason,
      ...(caller.actor.kind === 'owned_learner_profile'
        ? ['owned_learner_profile', caller.actor.profileId]
        : []),
    ])
    if (await this.reports.replay(r, command, hash, reporter)) return { received: true }
    const window = await this.targets.read({
      purpose: 'protected_hub_report_target_v1',
      operationId: command.operationId,
      actor: caller.actor,
      target: command.target,
      institutionClaims: caller.institutionClaims,
    })
    window.assertCurrent()
    if (!protectedReporterMatchesSubject(window.source.reporter, reporter))
      throw new ProtectedHubReportUnavailableError()
    const evidence = ProtectedHubStoredEvidenceSchema.parse({
      source: window.source.source,
      reporter: window.source.reporter,
      evidence: window.source.evidence,
      observedAt: window.source.checkedAt,
    })
    const t = evidence.evidence
    // A mensagem visível ao solicitante não revela identidade histórica/conta criadora do autor.
    const body = `${command.reason}\n\nContexto verificado do conteúdo:\n${t.target.kind}: ${t.target.id}\nTópico: ${t.threadId}\nEspaço: ${t.spaceId}\nCanal: ${t.channelId}\nRevisão: ${t.version}\nTrecho observado:\n${t.excerpt}`
    const draft = protectedTicketDraft({
      requester: r,
      ticketId: this.id(),
      messageId: this.id(),
      subject: 'Denúncia protegida de conteúdo',
      body,
      at: this.clock(),
    })
    await this.reports.create({
      requester: r,
      command,
      reporter,
      commandHash: hash,
      ...draft,
      evidence,
      window,
    })
    return { received: true }
  }
}
