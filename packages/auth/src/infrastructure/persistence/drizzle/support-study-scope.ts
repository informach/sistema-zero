import type { LearnerStorageScopeRequest } from '@sistemazero/core/learning-identity'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import { and, eq, gt, isNotNull, isNull } from 'drizzle-orm'
import type { Database } from './db'
import { readGuardianAuthority } from './family.repository'
import { profiles, refreshTokenFamilies } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** A régua da sessão `kids.support` (operador, guarda e autorização `support_access`). */
export interface SupportSessionValidator {
  validateSession(
    claim: KidsSessionClaim,
    accountUserId: string,
    profileId: string,
    actorUserId: string | undefined,
    now: Date,
  ): Promise<boolean>
}

/**
 * Suporte na área da criança (08/12/2026): o escopo da criança vista pela sessão de suporte (só
 * leitura), no mesmo formato da autorização de estudo (`readCurrentStudyAuthorization`), ou `null`.
 * É a ÚNICA leitura do suporte para os leitores que conhecem a sessão de estudo: o armazenamento,
 * a origem das aulas (V1 e V2) e quem mais precisar. A família do refresh é a da sessão (do
 * responsável, com o operador e sem escrita), a régua do suporte confere operador, guarda e
 * autorização, e a guarda com `read_progress` dá a versão e o prazo.
 */
export async function readSupportStudyScope(
  tx: Tx,
  support: SupportSessionValidator | undefined,
  actor: LearnerStorageScopeRequest,
  at: Date,
  beforeRead: (validUntil?: Date) => Promise<void>,
) {
  if (!support) return null
  await beforeRead()
  const [family] = await tx
    .select({
      kidsContext: refreshTokenFamilies.kidsContext,
      actorId: refreshTokenFamilies.impersonatorUserId,
      expiresAt: refreshTokenFamilies.expiresAt,
    })
    .from(refreshTokenFamilies)
    .where(
      and(
        eq(refreshTokenFamilies.id, actor.sessionId),
        eq(refreshTokenFamilies.userId, actor.userId),
        isNull(refreshTokenFamilies.revokedAt),
        isNull(refreshTokenFamilies.desktopContext),
        isNotNull(refreshTokenFamilies.impersonatorUserId),
        eq(refreshTokenFamilies.impersonationWritable, false),
        gt(refreshTokenFamilies.expiresAt, at),
      ),
    )
    .limit(1)
  if (family?.kidsContext?.kind !== 'support' || family.kidsContext.sessionId !== actor.sessionId)
    return null
  await beforeRead(family.expiresAt)
  if (
    !(await support.validateSession(
      family.kidsContext,
      actor.userId,
      actor.profileId,
      family.actorId ?? undefined,
      at,
    ))
  )
    return null
  await beforeRead()
  const [profile] = await tx.select().from(profiles).where(eq(profiles.id, actor.profileId))
  await beforeRead()
  const guardian = await readGuardianAuthority(
    tx,
    actor.userId,
    actor.profileId,
    'read_progress',
    at,
    true,
  )
  if (!profile?.accountUserId || !guardian) return null
  return {
    profile: { ...profile, accountUserId: profile.accountUserId },
    authorizationVersion: guardian.guardian.authorizationVersion,
    validUntil: new Date(
      Math.min(family.expiresAt.getTime(), guardian.validUntil?.getTime() ?? Infinity),
    ),
  }
}
