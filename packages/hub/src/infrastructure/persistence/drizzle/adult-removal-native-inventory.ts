import { sql } from 'drizzle-orm'
import type { Database } from './db'

/** A classificação vem do vínculo persistido; audiência atual não prova namespace. */
export function unclassifiedHubTarget(
  kind: 'thread' | 'comment' | 'appeal',
  target: ReturnType<typeof sql>,
  accountId: string,
) {
  return sql`not exists(select 1 from hub.general_content_subjects g where g.target_kind=${kind}
    and g.target_id=${target} and g.subject_id=${accountId}::uuid)
    and not exists(select 1 from hub.learning_publication_subjects p where ${kind}='thread'
    and p.target_kind='thread' and p.target_id=${target} and p.subject_id=${accountId}::uuid)`
}

/** Inventário sem apagar conteúdo, auditoria ou efeitos pendentes da destinação R2. */
export async function readAdultHubNativeInventory(
  tx: Pick<Database, 'execute'>,
  accountId: string,
): Promise<Record<string, number>> {
  const rows = await tx.execute<{ key: string; n: number }>(sql`
    with bindings as (
      select target_kind,target_id,subject_kind,subject_id,creator_account_snapshot_id,subject_created_at from hub.general_content_subjects where subject_kind in ('adult_account','learner_profile') and subject_id=${accountId}::uuid
      union all select target_kind,target_id,subject_kind,subject_id,creator_account_snapshot_id,learner_profile_created_at from hub.learning_publication_subjects where subject_kind in ('adult_account','learner_profile') and subject_id=${accountId}::uuid
    ), content as (
      select 'thread' as kind,id from hub.threads where id in (select target_id from bindings where target_kind='thread')
      union all select 'comment',id from hub.comments where id in (select target_id from bindings where target_kind='comment')
      union all select 'attachment',id from hub.attachments where id in (select target_id from bindings where target_kind='attachment')
      union all select 'report',id from hub.reports where id in (select target_id from bindings where target_kind='report')
      union all select 'appeal',id from hub.appeals where id in (select target_id from bindings where target_kind='appeal')
      union all select 'reservation',id from hub.studio_publication_reservations where id in (select target_id from bindings where target_kind='reservation')
    ), categories(key,kind) as (values ('native_threads','thread'),('native_comments','comment'),
      ('native_attachments','attachment'),('native_reports','report'),('native_appeals','appeal'),('native_publication_reservations','reservation'))
    select key,(select count(*)::int from content c where c.kind=categories.kind and exists(
      select 1 from bindings b where b.target_kind=c.kind and b.target_id=c.id
      and b.subject_kind='adult_account' and b.subject_id=${accountId}::uuid)) as n from categories
    union all select 'learning_publication_bindings',count(*)::int from hub.learning_publication_subjects where subject_kind='adult_account' and subject_id=${accountId}::uuid
    union all select 'general_content_bindings',count(*)::int from hub.general_content_subjects where subject_kind='adult_account' and subject_id=${accountId}::uuid
    union all select 'general_moderation_decisions',count(*)::int from hub.general_moderation_decisions
      where subject->>'subjectKind'='adult_account' and subject->>'subjectId'=${accountId}
    union all select 'general_moderation_outbox',count(*)::int from hub.general_moderation_outbox
      where subject->>'subjectKind'='adult_account' and subject->>'subjectId'=${accountId}
    union all select 'general_moderation_legacy_decisions',count(*)::int from hub.general_moderation_decisions d where
      (d.subject is null and ((d.target_type='subject' and d.target_id=${accountId}::uuid)
        or exists(select 1 from bindings b where b.target_kind=d.target_type and b.target_id=d.target_id and b.subject_kind='adult_account' and b.subject_id=${accountId}::uuid)
        or exists(select 1 from hub.threads t where d.target_type='thread' and t.id=d.target_id and t.author_id=${accountId}::uuid and not exists(select 1 from bindings b where b.target_kind='thread' and b.target_id=t.id and b.subject_id=${accountId}::uuid))
        or exists(select 1 from hub.comments c where d.target_type='comment' and c.id=d.target_id and c.author_id=${accountId}::uuid and not exists(select 1 from bindings b where b.target_kind='comment' and b.target_id=c.id and b.subject_id=${accountId}::uuid))
        or exists(select 1 from hub.reports r where d.target_type='report' and r.id=d.target_id and r.reporter_id=${accountId}::uuid and not exists(select 1 from bindings b where b.target_kind='report' and b.target_id=r.id and b.subject_id=${accountId}::uuid))))
      or (d.subject->>'subjectId'=${accountId} and coalesce(d.subject->>'subjectKind','') not in ('adult_account','learner_profile'))
    union all select 'hub_subject_binding_conflicts',count(*)::int from hub.general_content_subjects g join hub.learning_publication_subjects p
      on g.target_kind='thread' and p.target_kind='thread' and g.target_id=p.target_id
      where (g.subject_id=${accountId}::uuid or p.subject_id=${accountId}::uuid)
      and (g.subject_kind,g.subject_id,g.creator_account_snapshot_id,g.subject_created_at) is distinct from (p.subject_kind,p.subject_id,p.creator_account_snapshot_id,p.learner_profile_created_at)
    union all select 'hub_child_operational_records',(
      (select count(*) from bindings where subject_kind='learner_profile' and subject_id=${accountId}::uuid)
      +(select count(*) from content c where exists(select 1 from bindings b where b.target_kind=c.kind and b.target_id=c.id and b.subject_kind='learner_profile' and b.subject_id=${accountId}::uuid))
      +(select count(*) from hub.general_moderation_decisions where subject->>'subjectKind'='learner_profile' and subject->>'subjectId'=${accountId})
      +(select count(*) from hub.general_moderation_outbox where subject->>'subjectKind'='learner_profile' and subject->>'subjectId'=${accountId})
      +(select count(*) from hub.general_moderation_seen where subject_kind='learner_profile' and subject_id=${accountId}::uuid)
      +(select count(*) from hub.reactions where subject_kind='learner_profile' and user_id=${accountId}::uuid)
      +(select count(*) from hub.read_state where subject_kind='learner_profile' and user_id=${accountId}::uuid)
      +(select count(*) from hub.mutes_bans where subject_kind='learner_profile' and user_id=${accountId}::uuid)
    )::int
  `)
  return Object.fromEntries(rows.map((row) => [row.key, Number(row.n)]))
}
