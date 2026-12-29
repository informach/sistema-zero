import {
  ParentReportAcceptanceAuthorityRequestSchema,
  ParentReportAcceptanceAuthoritySchema,
  type ParentReportAcceptanceCommand,
  type ParentReportAcceptanceReceipt,
  ParentReportAcceptanceReceiptSchema,
  type ParentReportAcceptanceStatus,
  ParentReportAcceptanceStatusSchema,
  type ParentReportAcceptRequest,
  ParentReportAcceptRequestSchema,
  type ParentReportIntentLocator,
  ParentReportIntentLocatorSchema,
  parentReportIntentKey,
  parentReportWeekBounds,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { staffCanonical } from '@sistemazero/core/staff'
import { IdempotencyConflictError } from '../../domain/message/message.errors'
import {
  ParentReportAcceptanceDeniedError,
  ParentReportAcceptanceUnavailableError,
} from '../../domain/parent-report/errors'
import type { Clock } from '../../domain/ports/clock.port'
import type { ParentReportAcceptanceAuthorityPort } from '../../domain/ports/parent-report-authority.port'
import type { ParentReportAcceptanceRepository } from '../../domain/ports/parent-report-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import type { SendMessageService } from '../send-message/send-message.service'
import { parentReportFingerprints, parentReportMessageInput } from './parent-report-command'
import { assertParentReportAdmission, captureParentReportWindow } from './parent-report-window'

export class AcceptParentReportService {
  constructor(
    private readonly deps: {
      authority: ParentReportAcceptanceAuthorityPort | undefined
      repository: ParentReportAcceptanceRepository
      preparation: Pick<SendMessageService, 'prepare'>
      clock: Clock
    },
  ) {}
  async execute(input: ParentReportAcceptRequest): Promise<ParentReportAcceptanceReceipt> {
    const parsed = ParentReportAcceptRequestSchema.safeParse(input)
    if (!parsed.success) throw new ValidationError('Intenção de relatório inválida.')
    const request = parsed.data,
      command = request.command
    assertParentReportAdmission(command.weekKey, this.deps.clock)
    const hashes = parentReportFingerprints(command)
    const existing = await this.deps.repository.findQualifiedWeekly({
      guardian: command.guardian,
      weekKey: command.weekKey,
    })
    if (existing) return this.replay(existing, command)
    const original = captureParentReportWindow(request, this.deps.clock)
    if (Date.parse(command.report.observedAt) > original.assertCurrent())
      throw new ValidationError('O resumo não pode vir do futuro.')
    if (!this.deps.authority) throw new ParentReportAcceptanceUnavailableError()
    const message = await this.deps.preparation.prepare(
      parentReportMessageInput(command, parentReportIntentKey(command)),
    )
    original.assertCurrent()
    const sourceRequest = ParentReportAcceptanceAuthorityRequestSchema.parse({
      ...request,
      purpose: 'weekly_parent_report_acceptance_authorization_v1',
      fingerprint: hashes.fingerprint,
    })
    const expectedSourceRequest = staffCanonical(sourceRequest)
    let answer: unknown
    try {
      answer = await this.deps.authority.authorize(sourceRequest)
    } catch {
      throw new ParentReportAcceptanceUnavailableError()
    }
    original.assertCurrent()
    const source = ParentReportAcceptanceAuthoritySchema.safeParse(answer)
    if (!source.success || staffCanonical(source.data.request) !== expectedSourceRequest)
      throw new ParentReportAcceptanceUnavailableError()
    if (source.data.result.state === 'denied') throw new ParentReportAcceptanceDeniedError()
    const narrowed = captureParentReportWindow(request, this.deps.clock, source.data.validUntil)
    const window = {
      deadline: narrowed.deadline,
      assertCurrent: () => {
        original.assertCurrent()
        return narrowed.assertCurrent()
      },
    }
    const receipt = await this.deps.repository.createQualifiedWeekly(message, {
      request,
      ...hashes,
      authorizationSnapshotHash: source.data.result.snapshotHash,
      authorityValidUntil: source.data.validUntil,
      window,
    })
    // Um COMMIT aceito pode responder tarde; sua janela não é renovada nem o fato desfeito.
    return this.replay(receipt, command)
  }
  async status(input: ParentReportIntentLocator): Promise<ParentReportAcceptanceStatus> {
    const parsed = ParentReportIntentLocatorSchema.safeParse(input)
    if (!parsed.success) throw new ValidationError('Intenção de relatório inválida.')
    const existing = await this.deps.repository.findQualifiedWeekly(parsed.data)
    if (existing) return ParentReportAcceptanceReceiptSchema.parse(existing)
    const admissionExpiresAt = parentReportWeekBounds(parsed.data.weekKey).to
    const at = this.deps.clock.now().getTime()
    if (!Number.isFinite(at)) throw new ParentReportAcceptanceUnavailableError()
    return ParentReportAcceptanceStatusSchema.parse({
      state: at >= Date.parse(admissionExpiresAt) ? 'history_unavailable' : 'not_found',
      admissionExpiresAt,
    })
  }
  private replay(input: ParentReportAcceptanceReceipt, command: ParentReportAcceptanceCommand) {
    const parsed = ParentReportAcceptanceReceiptSchema.safeParse(input),
      hashes = parentReportFingerprints(command)
    if (!parsed.success) throw new ParentReportAcceptanceUnavailableError()
    if (
      parsed.data.intentKey !== parentReportIntentKey(command) ||
      parsed.data.fingerprint !== hashes.fingerprint ||
      parsed.data.scopeFingerprint !== hashes.scopeFingerprint
    )
      throw new IdempotencyConflictError(
        'A intenção já foi aceita com outro conteúdo ou destinação.',
      )
    return parsed.data
  }
}
