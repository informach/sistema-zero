import {
  type HistoryIdentityInspectionRequest,
  HistoryIdentityInspectionRequestSchema,
} from '@sistemazero/core/learning-identity'
import { BackupConversationHistorySchema } from '../../domain/conversations/conversation-history-backup'
import { captureHistoryIdentitySource } from '../../domain/conversations/history-identity-source'
import type { ConversationHistoryBackupRepository } from '../../domain/ports/conversation-history-backup-repository.port'
import type { HistoryIdentitySource } from '../../domain/ports/history-identity-source.port'

/** Prepared private migration purpose. This never returns the backed-up message payload. */
export class BackupConversationHistoryService {
  constructor(
    private readonly source: HistoryIdentitySource,
    private readonly repository: ConversationHistoryBackupRepository,
    private readonly clock: () => Date,
  ) {}
  async execute(actor: HistoryIdentityInspectionRequest['actor'], input: unknown) {
    const command = BackupConversationHistorySchema.parse(input),
      request = HistoryIdentityInspectionRequestSchema.parse({ actor, ids: [command.subjectId] }),
      proof = await this.source.inspect(request),
      current = captureHistoryIdentitySource(proof, request, this.clock),
      result = await this.repository.create(current.inspection, command)
    current.assertCurrent()
    return result
  }
}
