import {
  type HistoryIdentityInspectionRequest,
  HistoryIdentityInspectionRequestSchema,
} from '@sistemazero/core/learning-identity'
import { ConversationHistoryCaseQuerySchema } from '../../domain/conversations/conversation-history-case'
import { captureHistoryIdentitySource } from '../../domain/conversations/history-identity-source'
import type { ConversationHistoryCaseReader } from '../../domain/ports/conversation-history-case-reader.port'
import type { HistoryIdentitySource } from '../../domain/ports/history-identity-source.port'

/** Private administrative review, not the staff inbox or a learner access grant. */
export class GetConversationHistoryCaseService {
  constructor(
    private readonly source: HistoryIdentitySource,
    private readonly reader: ConversationHistoryCaseReader,
    private readonly clock: () => Date,
  ) {}
  async execute(actor: HistoryIdentityInspectionRequest['actor'], input: unknown) {
    const query = ConversationHistoryCaseQuerySchema.parse(input),
      request = HistoryIdentityInspectionRequestSchema.parse({ actor, ids: [query.subjectId] }),
      inspection = await this.source.inspect(request),
      current = captureHistoryIdentitySource(inspection, request, this.clock),
      result = await this.reader.read(current.inspection, query)
    current.assertCurrent()
    return result
  }
}
