/** Internal maintenance purpose, never a browser/StudySID action. */
export interface ConversationHistoryBackupRetention {
  expire(limit: number): Promise<{ purged: number }>
}
