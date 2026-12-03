import { resolveAdminLearningInspection } from './resolve-admin-learning-inspection'
import {
  type AdminLearningInspectionRequest,
} from '../../domain/learning/admin-learning-inspection'
import {
  AdminLearningHistoryFilterSchema,
  type AdminLearningHistoryReader,
} from '../../domain/ports/admin-learning-history-reader.port'
import type { LearningEventDeliveryLifecycleSource } from '../../domain/ports/learning-event-delivery-lifecycle.port'
import type { OwnRegularSessionAuthority } from '../../domain/ports/own-regular-session-authority.port'
import { toMemberCertificateView, toMemberRatingView } from '../mappers/admin-views'

/** Inspeção administrativa explícita; a identidade do operador nunca vira identidade do aluno. */
export class AdminLearningHistoryService {
  constructor(
    private readonly deps: {
      regular: OwnRegularSessionAuthority
      lifecycle: LearningEventDeliveryLifecycleSource
      reader: AdminLearningHistoryReader
      clock: () => Date
    },
  ) {}
  private inspect(input: AdminLearningInspectionRequest) {
    return resolveAdminLearningInspection(this.deps, input)
  }
  async ratings(request: AdminLearningInspectionRequest, input: unknown) {
    const filter = AdminLearningHistoryFilterSchema.parse(input),
      scope = await this.inspect(request),
      result = await this.deps.reader.ratings(scope.frame, filter)
    scope.assertCurrent()
    return {
      subject: scope.frame.request.subject,
      ratings: result.items.map(toMemberRatingView),
      nextCursor: result.nextCursor,
      legacyState: result.legacyState,
    }
  }
  async certificates(request: AdminLearningInspectionRequest, input: unknown) {
    const filter = AdminLearningHistoryFilterSchema.parse(input),
      scope = await this.inspect(request),
      result = await this.deps.reader.certificates(scope.frame, filter)
    scope.assertCurrent()
    return {
      subject: scope.frame.request.subject,
      certificates: result.items.map(toMemberCertificateView),
      nextCursor: result.nextCursor,
      legacyState: result.legacyState,
    }
  }
}
