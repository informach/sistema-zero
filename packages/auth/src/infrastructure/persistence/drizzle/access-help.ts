import type {
  AccessTopic,
  FamilyAccessMessage,
  HelpStatus,
} from '@sistemazero/core/family-identity/access-help'
import { ForbiddenError } from '@sistemazero/core/http'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, gt, isNull, lte, or, sql } from 'drizzle-orm'
import type { AccessTokenClaims } from '../../../domain/ports/token-issuer.port'
import type { Database } from './db'
import { currentGuardianAuthorityPredicate } from './guardian-authority-state'
import { readGuardianSession } from './parent-session-state'
import {
  familyAccounts,
  familyMembers,
  guardianAuthorities,
  profileGuardians,
  profiles,
  kidsAccessRequests as requests,
  users,
} from './schema'
import { readCurrentStudentSession, readCurrentStudyAuthorization } from './study-session-state'

const week = 7 * 86400000
type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
function denied(): never {
  throw new ForbiddenError('Entre de novo para conferir esse pedido.')
}

// A mesma autorização do perfil e da família é exigida em cada leitura e decisão.
// Não repassar uma conversa anterior para um novo responsável.
async function recipients(tx: Tx, now: Date, filter: { profileId: string } | { userId: string }) {
  const day = sql`(now() at time zone 'America/Sao_Paulo')::date`
  return tx
    .select({
      recipient: users.id,
      firstName: users.firstName,
      name: profiles.name,
      profileId: profiles.id,
      familyId: familyMembers.familyId,
      proof: profileGuardians.authorityDecisionRef,
      version: profileGuardians.authorizationVersion,
      memberVersion: familyMembers.version,
      endsAt: profileGuardians.endsAt,
      memberEnds: familyMembers.endsAt,
      proofEnds: guardianAuthorities.expiresAt,
    })
    .from(profiles)
    .innerJoin(profileGuardians, eq(profileGuardians.profileId, profiles.id))
    .innerJoin(users, eq(users.id, profileGuardians.userId))
    .innerJoin(
      guardianAuthorities,
      eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
    )
    .innerJoin(familyAccounts, eq(familyAccounts.id, profiles.familyId))
    .innerJoin(
      familyMembers,
      and(eq(familyMembers.familyId, familyAccounts.id), eq(familyMembers.userId, users.id)),
    )
    .where(
      and(
        'userId' in filter ? eq(users.id, filter.userId) : eq(profiles.id, filter.profileId),
        currentGuardianAuthorityPredicate(users.id, profiles.id, now),
        eq(profiles.status, 'active'),
        eq(profiles.admissionState, 'ready'),
        eq(profiles.custodyKind, 'family_account'),
        eq(familyAccounts.state, 'active'),
        sql`${profiles.birthDate} + interval '5 years' <= ${day} and ${profiles.birthDate} + interval '18 years' > ${day}`,
        lte(familyMembers.startsAt, now),
        or(isNull(familyMembers.endsAt), gt(familyMembers.endsAt, now)),
        sql`'manage_family'=any(${familyMembers.permissions}) and 'organize_activities'=any(${profileGuardians.permissions})`,
      ),
    )
    .orderBy(sql`case when ${profileGuardians.role}='principal' then 0 else 1 end`, asc(users.id))
}
type Recipient = Awaited<ReturnType<typeof recipients>>[number]
function binding(r: Recipient) {
  return sha256Hex(
    JSON.stringify([r.profileId, r.familyId, r.recipient, r.proof, r.version, r.memberVersion]),
  )
}
function check(now: Date, until: Date, r?: Recipient) {
  if (
    Date.now() >=
    Math.min(
      now.getTime() + 3000,
      until.getTime(),
      ...[r?.endsAt, r?.memberEnds, r?.proofEnds].map((d) => d?.getTime() ?? Infinity),
    )
  )
    denied()
}
export class AccessHelp {
  constructor(private db: Database) {}
  async student(
    c: AccessTokenClaims,
    send?: { topic: AccessTopic; binding: string },
  ): Promise<HelpStatus> {
    const kids = c.kids,
      parent = c.pfl
    if (kids?.kind !== 'student' || !parent || c.act || c.desktop || c.status !== 'active')
      return denied()
    return this.db.transaction(async (tx) => {
      if (send)
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${'kids-help:' + c.sub},0))`,
        )
      const now = new Date()
      const session = await readCurrentStudentSession(tx, parent.accountId, kids.sessionId, now)
      if (!session) return denied()
      const scope = await readCurrentStudyAuthorization(tx, parent.accountId, c.sub, session, now)
      if (!scope) return denied()
      const [r] = await recipients(tx, now, { profileId: c.sub })
      if (!r) return { state: 'unavailable' as const }
      const key = binding(r)
      const [row] = await tx.select().from(requests).where(eq(requests.profileId, c.sub))
      check(now, scope.validUntil, r)
      if (send && send.binding !== key) return denied()
      const target = {
        recipient: r.firstName.trim().split(/\s+/)[0] || 'seu responsável',
        binding: key,
      }
      if (row && row.binding === key && row.expiresAt > now)
        return { ...target, state: row.state as HelpStatus['state'] }
      if (!send) return { ...target, state: 'ready' as const }
      const value = {
        recipient: r.recipient,
        binding: key,
        requestId: crypto.randomUUID(),
        resource: send.topic,
        state: 'pending',
        createdAt: now,
        expiresAt: new Date(now.getTime() + week),
      }
      await tx
        .insert(requests)
        .values({ ...value, profileId: c.sub })
        .onConflictDoUpdate({ target: requests.profileId, set: value })
      check(now, scope.validUntil, r)
      return { ...target, state: 'pending' as const }
    })
  }
  async parent(c: AccessTokenClaims, reply?: { id: string; decision: 'checked' | 'later' }) {
    const sid = c.sid
    if (!sid || c.kids || c.pfl || c.act || c.desktop || c.status !== 'active') return denied()
    return this.db.transaction(async (tx) => {
      const now = new Date()
      const session = await readGuardianSession(tx, c.sub, sid, now)
      if (!session) return denied()
      const pending = await tx
        .select()
        .from(requests)
        .where(
          and(
            eq(requests.recipient, c.sub),
            eq(requests.state, 'pending'),
            gt(requests.expiresAt, now),
          ),
        )
        .orderBy(asc(requests.createdAt))
      const items: FamilyAccessMessage[] = []
      if (reply && !pending.some((row) => row.requestId === reply.id)) return denied()
      if (!pending.length) return { items }
      const allowed = new Map(
        (await recipients(tx, now, { userId: c.sub })).map((r) => [r.profileId, r]),
      )
      let answered = false
      for (const row of pending) {
        const r = allowed.get(row.profileId)
        if (!r || binding(r) !== row.binding) continue
        check(now, session.expiresAt, r)
        if (reply?.id === row.requestId) {
          // Uma segunda aba pode ter respondido depois da leitura. Só a que gravou
          // de fato pode confirmar a decisão, sem uma consulta adicional.
          const [saved] = await tx
            .update(requests)
            .set({
              state: reply.decision,
              expiresAt: new Date(now.getTime() + (reply.decision === 'later' ? week : 60000)),
            })
            .where(
              and(
                eq(requests.profileId, row.profileId),
                eq(requests.requestId, row.requestId),
                eq(requests.binding, row.binding),
                eq(requests.state, 'pending'),
                eq(requests.recipient, c.sub),
              ),
            )
            .returning({ id: requests.requestId })
          if (!saved) return denied()
          answered = true
          check(now, session.expiresAt, r)
        } else
          items.push({
            id: row.requestId,
            profileId: r.profileId,
            name: r.name,
            familyId: r.familyId,
            topic: row.resource as AccessTopic,
            createdAt: row.createdAt.toISOString(),
          })
      }
      if (reply && !answered) return denied()
      return { items }
    })
  }
}
