import {
  type CurrentConsentState,
  type ParentSupportViews,
  ParentSupportViewsSchema,
} from '@sistemazero/core/consents'
import type { VerifiedActor } from '@sistemazero/core/family-identity'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import { and, desc, eq, gt, isNull } from 'drizzle-orm'
import type { SupportChildViewEntry } from '../../../application/support-child-view/support-child-view.service'
import { canImpersonate } from '../../../domain/impersonation/impersonation.policy'
import { ProfileNotFoundError } from '../../../domain/profile/profile.errors'
import type { UserRole } from '../../../domain/user/user.role'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database, DbTransaction } from './db'
import { readGuardianAuthority } from './family.repository'
import { readForCurrentParent } from './parent-session-state'
import {
  profileGuardians,
  profiles,
  refreshTokenFamilies,
  supportChildViews,
  users,
} from './schema'

/** Cada entrada do suporte na área da criança dura no máximo 30 minutos (texto aprovado). */
export const SUPPORT_CHILD_VIEW_MAX_MS = 30 * 60_000

export type SupportChildViewRefusal = 'profile_unavailable' | 'not_guardian' | 'consent_missing'

/**
 * Suporte na área da criança (08/12/2026). A conta que o suporte impersona precisa ser responsável
 * atual da criança convertida (`read_progress`), e a autorização `support_access` (contexto
 * `platform`) precisa estar vigente: negativa de qualquer responsável vence, e sem texto publicado
 * não há autorização. Tudo é conferido de novo a cada pedido (`validateSession`).
 */
export class DrizzleSupportChildViewRepository {
  constructor(
    private readonly db: Database,
    private readonly consents: {
      current(
        input: {
          profileId: string
          purpose: 'support_access'
          context: { kind: 'platform' }
        },
        tx?: DbTransaction,
      ): Promise<CurrentConsentState>
    },
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /** A conta pode abrir a área desta criança para o suporte agora? */
  async allowed(
    input: {
      accountUserId: string
      profileId: string
      now: Date
    },
    tx?: DbTransaction,
  ): Promise<{ ok: true } | { ok: false; reason: SupportChildViewRefusal }> {
    const db = tx ?? this.db
    const [profile] = await db
      .select({ custodyKind: profiles.custodyKind, status: profiles.status })
      .from(profiles)
      .where(eq(profiles.id, input.profileId))
      .limit(1)
    if (profile?.status !== 'active' || profile.custodyKind !== 'family_account')
      return { ok: false, reason: 'profile_unavailable' }
    const guardian = await readGuardianAuthority(
      db,
      input.accountUserId,
      input.profileId,
      'read_progress',
      input.now,
      true,
    )
    if (!guardian) return { ok: false, reason: 'not_guardian' }
    const consent = await this.consents.current(
      {
        profileId: input.profileId,
        purpose: 'support_access',
        context: { kind: 'platform' },
      },
      tx,
    )
    return consent.state === 'allowed' ? { ok: true } : { ok: false, reason: 'consent_missing' }
  }

  /** As crianças convertidas de que a conta é responsável atual (com `read_progress`). */
  async guardedChildren(accountUserId: string, now: Date): Promise<{ id: string; name: string }[]> {
    const rows = await this.db
      .selectDistinct({ id: profiles.id, name: profiles.name })
      .from(profileGuardians)
      .innerJoin(profiles, eq(profiles.id, profileGuardians.profileId))
      .where(
        and(
          eq(profileGuardians.userId, accountUserId),
          eq(profileGuardians.state, 'active'),
          eq(profiles.custodyKind, 'family_account'),
          eq(profiles.status, 'active'),
        ),
      )
      .orderBy(profiles.name)
    const current: { id: string; name: string }[] = []
    for (const row of rows)
      if (await readGuardianAuthority(this.db, accountUserId, row.id, 'read_progress', now, true))
        current.push(row)
    return current
  }

  /**
   * A sessão de suporte da criança continua valendo? Família viva, do mesmo operador, em leitura,
   * com o contexto `support`; operador ainda autorizado a entrar como a conta; guarda e autorização
   * vigentes.
   */
  async validateSession(
    claim: KidsSessionClaim,
    accountUserId: string,
    profileId: string,
    actorUserId: string | undefined,
    now: Date,
    tx?: DbTransaction,
  ): Promise<boolean> {
    if (claim.kind !== 'support' || !actorUserId) return false
    // A origem das aulas e o armazenamento já ocupam uma conexão. Usar o mesmo
    // snapshot até o consentimento evita que leituras simultâneas esgotem o pool.
    const db = tx ?? this.db
    const [family] = await db
      .select({
        kidsContext: refreshTokenFamilies.kidsContext,
        writable: refreshTokenFamilies.impersonationWritable,
        accountRole: users.role,
      })
      .from(refreshTokenFamilies)
      .innerJoin(users, eq(users.id, refreshTokenFamilies.userId))
      .where(
        and(
          eq(refreshTokenFamilies.id, claim.sessionId),
          eq(refreshTokenFamilies.userId, accountUserId),
          eq(refreshTokenFamilies.impersonatorUserId, actorUserId),
          isNull(refreshTokenFamilies.revokedAt),
          isNull(refreshTokenFamilies.desktopContext),
          gt(refreshTokenFamilies.expiresAt, now),
          activeAccountPredicate(),
        ),
      )
      .limit(1)
    if (!family || family.writable || family.kidsContext?.kind !== 'support') return false
    const [actor] = await db
      .select({ role: users.role, status: users.status })
      .from(users)
      .where(eq(users.id, actorUserId))
      .limit(1)
    if (
      actor?.status !== 'active' ||
      !canImpersonate(actor.role as UserRole, family.accountRole as UserRole)
    )
      return false
    return (await this.allowed({ accountUserId, profileId, now }, tx)).ok
  }

  /**
   * Grava a entrada da equipe na área da criança (Mesa da família, lote 6). O serviço chama antes
   * de emitir a sessão: se a gravação falhar, a equipe não entra.
   */
  async record(entry: SupportChildViewEntry): Promise<void> {
    await this.db.insert(supportChildViews).values({
      id: entry.id,
      profileId: entry.profileId,
      accountUserId: entry.accountUserId,
      staffUserId: entry.staffUserId,
      staffName: entry.staffName,
      enteredAt: entry.enteredAt,
      expiresAt: entry.expiresAt,
    })
  }

  /**
   * As últimas entradas da equipe na área da criança, para a família (Mesa da família, lote 6).
   * Mesma porta das autorizações: a sessão própria do responsável (relida na transação) e a guarda
   * atual com `manage_consents` numa criança ativa da família; senão `PROFILE_NOT_FOUND`. Só
   * quando, até quando e o primeiro nome de quem entrou.
   */
  recentForParent(
    actor: VerifiedActor,
    profileInput: string,
    limit: number,
  ): Promise<ParentSupportViews> {
    const profileId = IdentityUuidSchema.parse(profileInput)
    const now = this.clock()
    return readForCurrentParent(this.db, this.clock, actor, now, async (tx, userId) => {
      const authority = await readGuardianAuthority(
        tx,
        userId,
        profileId,
        'manage_consents',
        now,
        false,
      )
      if (!authority) throw new ProfileNotFoundError()
      const [profile] = await tx
        .select({ status: profiles.status, custodyKind: profiles.custodyKind })
        .from(profiles)
        .where(eq(profiles.id, profileId))
        .limit(1)
      if (
        profile?.status !== 'active' ||
        !['family_account', 'recovery_pending'].includes(profile.custodyKind ?? '')
      )
        throw new ProfileNotFoundError()
      const rows = await tx
        .select({
          enteredAt: supportChildViews.enteredAt,
          expiresAt: supportChildViews.expiresAt,
          staffName: supportChildViews.staffName,
        })
        .from(supportChildViews)
        .where(eq(supportChildViews.profileId, profileId))
        .orderBy(desc(supportChildViews.enteredAt), desc(supportChildViews.id))
        .limit(limit)
      return {
        value: ParentSupportViewsSchema.parse({
          profileId,
          views: rows.map((row) => ({
            at: row.enteredAt.toISOString(),
            until: row.expiresAt.toISOString(),
            staffName: row.staffName,
          })),
        }),
        validUntil: authority.validUntil?.getTime() ?? Infinity,
      }
    })
  }
}
