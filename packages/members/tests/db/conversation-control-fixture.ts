import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { conversationSourceControls } from '../../src/infrastructure/persistence/drizzle/schema'

/** Only after a fixture's explicit whole-database TRUNCATE; never a runtime repair. */
export async function seedLegacyConversationControlFixture(connection: DbConnection) {
  await connection.db.insert(conversationSourceControls).values({
    source: 'teacher-conversations-v1',
    mode: 'legacy',
    version: 0,
    operationId: null,
  })
}
