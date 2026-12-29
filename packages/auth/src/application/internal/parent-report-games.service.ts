import {
  canonicalParentReportAuthorization,
  ParentReportAuthorizationSchema,
} from '@sistemazero/core/parent-report-delivery'
import {
  canonicalParentReportGamesAuthorization,
  type ParentReportGamesAuthorityRequest,
  ParentReportGamesAuthorityRequestSchema,
  type ParentReportGamesAuthorization,
  ParentReportGamesAuthorizationSchema,
} from '@sistemazero/core/parent-report-delivery/games'
import { sha256Hex } from '@sistemazero/core/security'
import { staffCanonical } from '@sistemazero/core/staff'
import type { ParentReportDeliveryRepository } from '../../domain/ports/parent-report-delivery.port'
import { ParentReportDeliveryUnavailableError } from '../../domain/profile/parent-report-delivery.errors'

/** Façade da fonte atual: nenhuma nova régua SQL, sessão artificial ou dado de contato no resultado. */
export class ParentReportGamesService {
  constructor(
    private readonly repository: Pick<ParentReportDeliveryRepository, 'authorize'>,
    private readonly clock: () => Date,
  ) {}
  async authorize(
    input: ParentReportGamesAuthorityRequest,
  ): Promise<ParentReportGamesAuthorization> {
    const request = ParentReportGamesAuthorityRequestSchema.parse(input),
      sourceRequest = {
        purpose: 'weekly_parent_report_v1' as const,
        operationId: request.operationId,
        guardianId: request.scope.guardian.accountId,
        profileIds: request.scope.children.map((child) => child.identity.profileId),
        window: request.window,
      },
      start = this.clock().getTime()
    let last = start,
      closed = false,
      deadline = Math.min(start + 2000, Date.parse(request.window.validUntil))
    const current = () => {
      const at = this.clock().getTime()
      if (
        closed ||
        !Number.isFinite(start) ||
        !Number.isFinite(at) ||
        at < last ||
        at >= deadline ||
        Date.parse(request.window.checkedAt) > start
      ) {
        closed = true
        throw new ParentReportDeliveryUnavailableError()
      }
      last = at
    }
    try {
      current()
      const source = ParentReportAuthorizationSchema.parse(
        await this.repository.authorize(sourceRequest),
      )
      current()
      if (
        staffCanonical(source.request) !== staffCanonical(sourceRequest) ||
        source.snapshotHash !== sha256Hex(canonicalParentReportAuthorization(source))
      )
        throw new ParentReportDeliveryUnavailableError()
      deadline = Math.min(deadline, Date.parse(source.validUntil))
      current()
      let result: ParentReportGamesAuthorization['result'] = { state: 'denied' }
      if (source.result.state === 'authorized') {
        const actual = {
          guardian: {
            accountId: source.result.recipient.accountId,
            generationCreatedAt: source.result.recipient.generationCreatedAt,
          },
          children: source.result.children.map(({ name: _name, ...child }) => child),
        }
        if (
          staffCanonical(actual) ===
          staffCanonical({ guardian: request.scope.guardian, children: request.scope.children })
        )
          result = { state: 'authorized', scope: actual }
      }
      const response = ParentReportGamesAuthorizationSchema.parse({
        source: 'auth-weekly-parent-report-games-v1',
        request,
        result,
        validUntil: new Date(deadline).toISOString(),
        snapshotHash: sha256Hex(canonicalParentReportGamesAuthorization({ request, result })),
      })
      current()
      return response
    } catch {
      closed = true
      throw new ParentReportDeliveryUnavailableError()
    }
  }
}
