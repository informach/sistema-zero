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
  const subjects = [
    `session:${stableAccessId('trial-session', accountId, sessionId)}`,
    `adult:${accountId}`,
    ...(familyId ? [`family:${familyId}`] : []),
  ]
  if (action !== 'read') {
    for (const subject of subjects)
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`trial-contact:${subject}`},0))`,
      )
  }
  const rows = await tx.select().from(contacts).where(inArray(contacts.subject, subjects))
  const muted = rows.some((r) => r.muted)
  async function save(patch: Partial<Omit<typeof contacts.$inferInsert, 'subject'>>) {
    for (const subject of subjects.filter((s) => !s.startsWith('session:') || patch.invitedAt))
      await tx
        .insert(contacts)
        .values({ subject, ...patch })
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
    async claim(now: Date, kind: 'invite' | 'remind', previous?: Date) {
      if (muted || rows.some((r) => r.silenceUntil && r.silenceUntil > now)) return false
      if (kind === 'invite' && (previous || rows.some((r) => r.invitedAt))) return false
      if (
        kind === 'remind' &&
        (rows.some((r) => r.remindedAt || (r.subject.startsWith('session:') && r.invitedAt)) ||
          [previous, ...rows.map((r) => r.invitedAt)].some(
            (t) => t && now.getTime() - t.getTime() < 72 * HOUR,
          ))
      )
        return false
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
