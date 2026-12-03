import {
  type HistoryIdentityInspectionRequest,
  HistoryIdentityInspectionRequestSchema,
} from '@sistemazero/core/learning-identity'
import { ClassifyConversationHistorySchema } from '../../domain/conversations/conversation-history-classification'
import { captureHistoryIdentitySource } from '../../domain/conversations/history-identity-source'
import type { ConversationHistoryClassificationRepository } from '../../domain/ports/conversation-history-classification-repository.port'
import type { HistoryIdentitySource } from '../../domain/ports/history-identity-source.port'

/** Actor comes from the authenticated boundary; browser sends a review command, never an authority proof. */
export class ClassifyConversationHistoryService {
  constructor(
    private readonly source: HistoryIdentitySource,
    private readonly repository: ConversationHistoryClassificationRepository,
    private readonly clock: () => Date,
  ) {}
  async execute(actor: HistoryIdentityInspectionRequest['actor'], input: unknown) {
    const command = ClassifyConversationHistorySchema.parse(input),
      request = HistoryIdentityInspectionRequestSchema.parse({ actor, ids: [command.subjectId] }),
      inspection = await this.source.inspect(request),
      current = captureHistoryIdentitySource(inspection, request, this.clock)
    const result = await this.repository.classify(current.inspection, command)
    current.assertCurrent()
    return result
  }
}
