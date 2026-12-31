import { inArray, sql } from 'drizzle-orm'
import type { TrialAction } from '../../../domain/access-rights/family-trial'
import { stableAccessId } from '../../../domain/access-rights/stable-id'
import type { Database } from './db'
import { familyTrialContacts as contacts } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
const HOUR = 3600000

// A conta pode receber um convite antes de preparar o vínculo. Depois dele,
// respeitar os limites tanto da conta quanto da família, inclusive em outro aparelho.
export async function trialContacts(
  tx: Tx,
  accountId: string,
  sessionId: string,
  familyId: string | null,
  action: TrialAction,
) {
  const owners = [`adult:${accountId}`, ...(familyId ? [`family:${familyId}`] : [])]
  const subjects = [`session:${stableAccessId('trial-session', accountId, sessionId)}`, ...owners]
  // O chamador já serializa por família. O bloqueio da conta também cobre
  // a sessão, cuja chave inclui a conta, inclusive antes de existir vínculo.
  if (action !== 'read')
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`trial-contact:adult:${accountId}`},0))`,
    )
  const rows = await tx.select().from(contacts).where(inArray(contacts.subject, subjects))
  const muted = action === 'mute' || (action !== 'resume' && rows.some((r) => r.muted))
  const silenced = (now: Date) =>
    muted || action === 'dismiss' || rows.some((r) => r.silenceUntil && r.silenceUntil > now)
  async function save(patch: Partial<Omit<typeof contacts.$inferInsert, 'subject'>>) {
    const targets = patch.invitedAt ? subjects : owners
    await tx
      .insert(contacts)
      .values(targets.map((subject) => ({ subject, ...patch })))
      .onConflictDoUpdate({ target: contacts.subject, set: patch })
  }
  return {
    muted,
    used: rows.some((r) => r.activatedAt),
    async preference(now: Date) {
      if (action === 'dismiss') await save({ silenceUntil: new Date(now.getTime() + 720 * HOUR) })
      if (action === 'mute' || action === 'resume') await save({ muted: action === 'mute' })
    },
    async activate(now: Date) {
      await save({ activatedAt: now })
    },
    async claim(
      now: Date,
      kind: 'invite' | 'remind',
      previous?: Date,
      eligible?: () => Promise<boolean>,
    ) {
      if (silenced(now)) return false
      if (kind === 'invite' && (previous || rows.some((r) => r.invitedAt))) return false
      if (
        kind === 'remind' &&
        (rows.some((r) => r.remindedAt || (r.subject.startsWith('session:') && r.invitedAt)) ||
          [previous, ...rows.map((r) => r.invitedAt)].some(
            (t) => t && now.getTime() - t.getTime() < 72 * HOUR,
          ))
      )
        return false
      if (eligible && !(await eligible())) return false
      if (action === 'show' && kind === 'invite') await save({ invitedAt: now })
      if (action === 'remind' && kind === 'remind') await save({ remindedAt: now })
      return true
    },
  }
}

// Só fatos do próprio adulto. Sem atividade infantil, título, texto ou conteúdo da criação.
export async function usedTrialBenefit(tx: Tx, id: string, start: Date, end: Date) {
  const since = start.toISOString(),
    until = end.toISOString()
  const [row] = await tx.execute<{ used: boolean }>(sql`select (
   exists(select 1 from members.learning_creations c where c.subject_kind='adult_account'
     and c.subject_id=${id} and c.audience='adult' and c.storage_ref is not null
     and c.deleted_at is null and c.synced_at>=${since} and c.synced_at<${until}
     and c.tool in ('pinta','molda','studio'))
   or exists(select 1 from members.pensa_boards p where p.subject_kind='adult_account'
     and p.subject_id=${id} and p.deleted_at is null and p.updated_at>=${since} and p.updated_at<${until})
   or exists(select 1 from members.lesson_progress p join members.courses c on c.id=p.course_id
     where p.subject_kind='adult_account' and p.user_id=${id} and p.position_seconds>0
     and p.updated_at>=${since} and p.updated_at<${until}
     and c.slug in ('transformando-o-vilao-em-aliado','como-ajudar-seu-filho-autista-nas-frustracoes')
     and not exists(select 1 from members.entitlements e where e.user_id=p.user_id
       and e.course_ref=c.slug and e.access_type='course' and e.granted_at<=p.updated_at
       and (e.expires_at is null or e.expires_at>p.updated_at)))
 ) as used`)
  return row?.used === true
}

// Só conta perfis da autorização atual. Não reservar uma vaga paga em nome da família.
export async function needsPaidSeat(
  tx: Tx,
  familyId: string,
  profiles: readonly string[],
  sourceId: string,
  now: Date,
) {
  if (!profiles.length) return false
  const at = now.toISOString()
  const [row] = await tx.execute<{ pending: boolean }>(sql`select exists(
  select 1 from members.profile_allocations a
  where a.beneficiary_kind='family' and a.beneficiary_id=${familyId} and a.source_kind='manual'
   and a.source_id=${sourceId} and a.state='active' and a.starts_at<=${at}
   and (a.ends_at is null or a.ends_at>${at})
   and a.profile_id in (${sql.join(
     profiles.map((id) => sql`${id}::uuid`),
     sql`,`,
   )})
   and not exists(
     select 1 from members.profile_allocations p
     join members.access_grant_sources s on s.id=p.source_id and s.kind=p.source_kind and s.state='confirmed'
     join members.access_grants g on g.source_id=s.id and g.source_kind=s.kind and g.source_version=s.version
     where p.profile_id=a.profile_id and p.beneficiary_id=a.beneficiary_id and p.beneficiary_kind='family'
       and p.source_kind='purchase' and p.state='active' and p.starts_at<=${at} and (p.ends_at is null or p.ends_at>${at})
       and g.status='active' and g.revoked_at is null and g.starts_at<=${at} and g.ends_at>${at}
       and g.resource='{"kind":"digital_catalog","audience":"family"}'::jsonb
   )
 ) as pending`)
  return row?.pending === true
}
