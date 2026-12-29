import {
  canonicalParentReportCommand,
  type ParentReportAcceptanceAuthority,
  type ParentReportAcceptanceAuthorityRequest,
  ParentReportAcceptanceAuthorityRequestSchema,
  ParentReportAcceptanceAuthoritySchema,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { sha256Hex } from '@sistemazero/core/security'
import { staffCanonical } from '@sistemazero/core/staff'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { CurrentParentReportDelivery } from '../../domain/guardians/parent-report-delivery-context'
import { ParentReportDeliveryUnavailableError } from '../../domain/parent-controls/parent-report-delivery.errors'
import type { ParentReportDeliveryAuthority } from '../../domain/ports/parent-report-delivery-authority.port'
import type { ParentReportFactsReader } from '../../domain/ports/parent-report-facts-reader.port'
import { buildParentReportCommand } from './parent-report-command'

/** Current Auth scope + opt-out + the same factual projection, at the original observation time. */
export class AuthorizeParentReportAcceptanceService {
  constructor(
    private readonly deps: {
      authority: ParentReportDeliveryAuthority
      facts: ParentReportFactsReader
      kidsUrl: string
      familiaUrl?: string
      clock: () => Date
    },
  ) {}

  async execute(
    input: ParentReportAcceptanceAuthorityRequest,
  ): Promise<ParentReportAcceptanceAuthority> {
    const parsed = ParentReportAcceptanceAuthorityRequestSchema.safeParse(input)
    if (!parsed.success) throw new ParentReportDeliveryUnavailableError()
    const request = parsed.data,
      command = request.command,
      checkedAt = Date.parse(request.window.checkedAt),
      originalDeadline = Date.parse(request.window.validUntil),
      expectedFingerprint = sha256Hex(canonicalParentReportCommand(command))
    let last = checkedAt,
      closed = false,
      deadline = originalDeadline
    const assertCurrent = () => {
      const now = this.deps.clock().getTime()
      if (closed || !Number.isFinite(now) || now < last || now >= deadline) {
        closed = true
        throw new ParentReportDeliveryUnavailableError()
      }
      last = now
      return now
    }
    const response = (result: ParentReportAcceptanceAuthority['result']) => {
      assertCurrent()
      return ParentReportAcceptanceAuthoritySchema.parse({
        source: 'members-weekly-parent-report-acceptance-v1',
        request,
        result,
        validUntil: new Date(deadline).toISOString(),
      })
    }
    try {
      assertCurrent()
      if (request.fingerprint !== expectedFingerprint) return response({ state: 'denied' })
      const authorizationRequest = {
        purpose: 'weekly_parent_report_v1' as const,
        operationId: request.operationId,
        guardianId: command.guardian.accountId,
        profileIds: command.children.map((child) => child.identity.profileId),
        window: request.window,
      }
      const frame = await this.deps.authority.authorize(authorizationRequest)
      assertCurrent()
      const scope = CurrentParentReportDelivery.capture({
        frame,
        request: authorizationRequest,
        started: checkedAt,
        clock: this.deps.clock,
      })
      deadline = Math.min(deadline, scope.deadline)
      assertCurrent()
      const recipient = scope.recipient
      if (recipient.generationCreatedAt !== command.guardian.generationCreatedAt)
        return response({ state: 'denied' })
      const snapshot = await this.deps.facts.read(scope, { observedAt: command.report.observedAt })
      assertCurrent()
      scope.assertCurrent()
      if (snapshot.sourceWindow) {
        snapshot.sourceWindow.assertCurrent()
        const narrowed = Date.parse(snapshot.sourceWindow.validUntil)
        if (!Number.isFinite(narrowed)) throw new ParentReportDeliveryUnavailableError()
        deadline = Math.min(deadline, narrowed)
        assertCurrent()
      }
      if (snapshot.disabled) return response({ state: 'denied' })
      const currentCommand = buildParentReportCommand({
        weekKey: command.weekKey,
        observedAt: command.report.observedAt,
        recipient: scope.recipient,
        children: scope.children,
        facts: snapshot.facts,
        games: snapshot.games,
        kidsUrl: this.deps.kidsUrl,
        familiaUrl: this.deps.familiaUrl,
      })
      if (canonicalParentReportCommand(currentCommand) !== canonicalParentReportCommand(command))
        return response({ state: 'denied' })
      snapshot.sourceWindow?.assertCurrent()
      return response({
        state: 'authorized',
        snapshotHash: sha256Hex(
          staffCanonical({
            source: scope.sourceSnapshotHash,
            fingerprint: expectedFingerprint,
            preference: 'enabled',
            games:
              snapshot.games?.state === 'available' ? snapshot.games.snapshotHash : 'unavailable',
          }),
        ),
      })
    } catch (error) {
      if (error instanceof AccessDeniedError) return response({ state: 'denied' })
      throw new ParentReportDeliveryUnavailableError()
    }
  }
}
