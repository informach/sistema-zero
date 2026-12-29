import {
  type HistoryIdentityInspectionRequest,
  HistoryIdentityInspectionRequestSchema,
} from '@sistemazero/core/learning-identity'
import { ImportConversationHistorySchema } from '../../domain/conversations/conversation-history-import'
import { captureHistoryIdentitySource } from '../../domain/conversations/history-identity-source'
import type { ConversationHistoryImportRepository } from '../../domain/ports/conversation-history-import-repository.port'
import type { HistoryIdentitySource } from '../../domain/ports/history-identity-source.port'

/** Prepared migration purpose. No current guardian/payer substitution, learner grant or browser authority. */
export class ImportConversationHistoryService {
  constructor(
    private readonly source: HistoryIdentitySource,
    private readonly repository: ConversationHistoryImportRepository,
    private readonly clock: () => Date,
  ) {}
  async execute(actor: HistoryIdentityInspectionRequest['actor'], input: unknown) {
    const command = ImportConversationHistorySchema.parse(input),
      request = HistoryIdentityInspectionRequestSchema.parse({ actor, ids: [command.subjectId] }),
      proof = await this.source.inspect(request),
      current = captureHistoryIdentitySource(proof, request, this.clock),
      result = await this.repository.import(current.inspection, command)
    current.assertCurrent()
    return result
  }
}
