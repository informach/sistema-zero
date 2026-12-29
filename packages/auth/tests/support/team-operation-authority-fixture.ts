import { randomUUID } from 'node:crypto'
import path from 'node:path'
import type { UserRole } from '@sistemazero/core/identity'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import {
  refreshTokenFamilies,
  refreshTokens,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'

/** Operações Auth do probe real: nenhum SQL/coluna/migrador de outro pacote cruza esta fronteira. */
export function teamOperationAuthorityAuthFixture(connection: DbConnection) {
  const db = connection.db
  return {
    async migrate() {
      await migrate(db, {
        migrationsFolder: path.join(
          import.meta.dir,
          '../../src/infrastructure/persistence/drizzle/migrations',
        ),
        migrationsSchema: 'drizzle',
        migrationsTable: 'auth_migrations',
      })
    },
    async account(role: UserRole = 'admin') {
      const userId = randomUUID(),
        sessionId = randomUUID(),
        at = new Date(),
        end = new Date(at.getTime() + 3600000)
      await db.insert(users).values({
        id: userId,
        email: `${userId}@example.invalid`,
        passwordHash: 'synthetic-test-only',
        passwordSetAt: at,
        firstName: 'Pessoa',
        lastName: 'Sintética',
        role,
        status: 'active',
        createdAt: at,
        updatedAt: at,
      })
      await db.insert(refreshTokenFamilies).values({ id: sessionId, userId, expiresAt: end })
      await db.insert(refreshTokens).values({
        id: randomUUID(),
        userId,
        familyId: sessionId,
        tokenHash: randomUUID(),
        expiresAt: end,
      })
      return { userId, sessionId, createdAt: at.toISOString(), expiresAt: end.toISOString() }
    },
    async setRole(userId: string, role: UserRole) {
      await db.update(users).set({ role }).where(eq(users.id, userId))
    },
    async revokeSession(sessionId: string) {
      await db
        .update(refreshTokenFamilies)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokenFamilies.id, sessionId))
    },
    async removeAccount(userId: string) {
      await db.delete(users).where(eq(users.id, userId))
    },
  }
}
