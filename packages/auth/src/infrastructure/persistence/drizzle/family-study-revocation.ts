import { and, asc, eq, inArray, or, sql } from 'drizzle-orm'
import type { Database } from './db'
import { refreshTokenFamilies, studyCodes, studyDevices, studyGrants } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** O caminho individual compartilha a mesma seleção e a mesma ordem de travas do lote. */
export async function revokeGuardianStudyAccess(
  tx: Transaction,
  userId: string,
  profileId: string,
  now: Date,
  beforeSql: () => Promise<void> = async () => {},
): Promise<void> {
  return revokeGuardiansStudyAccess(tx, [userId], profileId, now, beforeSql)
}

/** Chamador mantém as cercas ordenadas das contas e do perfil. Cinco SQL para todo o lote. */
export async function revokeGuardiansStudyAccess(
  tx: Transaction,
  userIds: readonly string[],
  profileId: string,
  now: Date,
  beforeSql: () => Promise<void> = async () => {},
): Promise<void> {
  const accounts = [...new Set(userIds)].sort()
  if (accounts.length === 0) return
  const grantsForGuardians = and(
    inArray(studyGrants.accountUserId, accounts),
    eq(studyGrants.profileId, profileId),
  )
  // Mantém a ordem existente aparelho → autorização; nenhuma sessão de outro perfil é encerrada.
  await beforeSql()
  await tx
    .select({ id: studyDevices.id })
    .from(studyDevices)
    .where(
      and(
        inArray(
          studyDevices.id,
          tx.select({ id: studyGrants.deviceId }).from(studyGrants).where(grantsForGuardians),
        ),
      ),
    )
    .orderBy(asc(studyDevices.id))
    .for('update')
  const sessionsForGuardians = and(
    inArray(refreshTokenFamilies.userId, accounts),
    sql`${refreshTokenFamilies.kidsContext}->>'kind' = 'student'`,
    inArray(
      sql<string>`${refreshTokenFamilies.kidsContext}->>'grantId'`,
      tx
        .select({ id: sql<string>`${studyGrants.id}::text` })
        .from(studyGrants)
        .where(grantsForGuardians),
    ),
  )
  await beforeSql()
  await tx
    .update(refreshTokenFamilies)
    .set({
      revokedAt: sql`coalesce(${refreshTokenFamilies.revokedAt}, ${now.toISOString()}::timestamptz)`,
      updatedAt: now,
    })
    .where(sessionsForGuardians)
  await beforeSql()
  await tx
    .update(studyDevices)
    .set({ activeSessionId: null, activeGrantId: null })
    .where(
      and(
        or(
          inArray(
            studyDevices.activeGrantId,
            tx.select({ id: studyGrants.id }).from(studyGrants).where(grantsForGuardians),
          ),
          inArray(
            studyDevices.activeSessionId,
            tx
              .select({ id: refreshTokenFamilies.id })
              .from(refreshTokenFamilies)
              .where(sessionsForGuardians),
          ),
        ),
      ),
    )
  await beforeSql()
  await tx
    .update(studyGrants)
    .set({ revokedAt: sql`coalesce(${studyGrants.revokedAt}, ${now.toISOString()}::timestamptz)` })
    .where(grantsForGuardians)
  // Código cancelado conserva seu hash como tombstone; não ganha um destinatário ou um grant fictício.
  await beforeSql()
  await tx
    .update(studyCodes)
    .set({ revokedAt: sql`coalesce(${studyCodes.revokedAt}, ${now.toISOString()}::timestamptz)` })
    .where(and(inArray(studyCodes.accountUserId, accounts), eq(studyCodes.profileId, profileId)))
}
