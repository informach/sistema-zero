import { and, asc, eq, inArray, or, sql } from 'drizzle-orm'
import type { Database } from './db'
import { refreshTokenFamilies, studyCodes, studyDevices, studyGrants } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Chamador mantém o lock profile:account. Emissores usam a mesma cerca antes do aparelho. */
export async function revokeGuardianStudyAccess(
  tx: Transaction,
  userId: string,
  profileId: string,
  now: Date,
  beforeSql: () => Promise<void> = async () => {},
): Promise<void> {
  const grantsForGuardian = and(
    eq(studyGrants.accountUserId, userId),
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
          tx.select({ id: studyGrants.deviceId }).from(studyGrants).where(grantsForGuardian),
        ),
      ),
    )
    .orderBy(asc(studyDevices.id))
    .for('update')
  const sessionForGuardian = and(
    eq(refreshTokenFamilies.userId, userId),
    sql`${refreshTokenFamilies.kidsContext}->>'kind' = 'student'`,
    inArray(
      sql<string>`${refreshTokenFamilies.kidsContext}->>'grantId'`,
      tx
        .select({ id: sql<string>`${studyGrants.id}::text` })
        .from(studyGrants)
        .where(grantsForGuardian),
    ),
  )
  await beforeSql()
  await tx
    .update(refreshTokenFamilies)
    .set({
      revokedAt: sql`coalesce(${refreshTokenFamilies.revokedAt}, ${now.toISOString()}::timestamptz)`,
      updatedAt: now,
    })
    .where(sessionForGuardian)
  await beforeSql()
  await tx
    .update(studyDevices)
    .set({ activeSessionId: null, activeGrantId: null })
    .where(
      and(
        or(
          inArray(
            studyDevices.activeGrantId,
            tx.select({ id: studyGrants.id }).from(studyGrants).where(grantsForGuardian),
          ),
          inArray(
            studyDevices.activeSessionId,
            tx
              .select({ id: refreshTokenFamilies.id })
              .from(refreshTokenFamilies)
              .where(sessionForGuardian),
          ),
        ),
      ),
    )
  await beforeSql()
  await tx
    .update(studyGrants)
    .set({ revokedAt: sql`coalesce(${studyGrants.revokedAt}, ${now.toISOString()}::timestamptz)` })
    .where(grantsForGuardian)
  // Código cancelado conserva seu hash como tombstone; não ganha um destinatário ou um grant fictício.
  await beforeSql()
  await tx
    .update(studyCodes)
    .set({ revokedAt: sql`coalesce(${studyCodes.revokedAt}, ${now.toISOString()}::timestamptz)` })
    .where(and(eq(studyCodes.accountUserId, userId), eq(studyCodes.profileId, profileId)))
}
