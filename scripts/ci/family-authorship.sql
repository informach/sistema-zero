begin read only;
set local statement_timeout='15s';
with games as (
 select t.id, t.showcase_idempotency_key, t.author_id, t.author_account_id, t.created_at, t.play_id, s.audience,
   g.subject_id is not null or l.subject_id is not null as linked,
   coalesce(g.subject_id,l.subject_id) as bound_id,
   coalesce(g.creator_account_snapshot_id,l.creator_account_snapshot_id) as bound_account
 from hub.threads t
 join hub.channels c on c.id=t.channel_id
 join hub.spaces s on s.id=c.space_id and s.institution_id is null
 left join hub.general_content_subjects g on g.target_kind='thread' and g.target_id=t.id
 left join hub.learning_publication_subjects l on l.target_kind='thread' and l.target_id=t.id
 where t.is_showcase and t.status='visible' and t.play_id is not null
), evidence as (
 select t.*,p.account_user_id, p.created_at as birth, u.id as adult, p.status as state, m.created_at as generation,
   m.creator_account_snapshot_id as creator, m.deleted_at,
   r.id=t.id as synthetic, r.account_id as receipt_account,
   r.phase='finalized' and r.author_id=t.author_id and r.play_id=t.play_id and r.audience=t.audience
     and r.idempotency_key=t.showcase_idempotency_key as consistent,
   exists(select from auth.learner_removal_operations x where x.profile_id=t.author_id and x.cancelled_at is null) as removal,
   exists(select from members.learner_profile_erasure_fences f where f.profile_id=t.author_id) as erased,
   exists(select from hub.studio_publication_events e where e.thread_id=t.id) as event,
   exists(select from auth.profile_admissions x where x.profile_id=t.author_id and x.account_user_id=p.account_user_id) as admission,

   (select count(*) from hub.studio_publication_reservations r where r.thread_id=t.id) as reservations,
   (select count(*) from hub.studio_publication_reservations r where r.thread_id=t.id
     and r.play_id=t.play_id and r.author_id=t.author_id and r.audience=t.audience and r.phase='finalized'
     and r.account_id::text=t.author_account_id) as exact
 from games t
 left join auth.profiles p on p.id=t.author_id
 left join members.canonical_learner_profiles m on m.profile_id=t.author_id
 left join hub.studio_publication_reservations r on r.thread_id=t.id
 left join auth.users u on u.id=t.author_id
)
select json_build_object(
 'visible', count(*),
 'distinct_authors',count(distinct author_id) filter(where not linked),
 'missing_profile',count(*) filter(where not linked and birth is null),
 'too_recent',count(*) filter(where not linked and birth>created_at),
 'active',count(*) filter(where not linked and state='active'),
 'erased',count(*) filter(where not linked and (erased or removal or deleted_at is not null)),
 'event',count(*) filter(where not linked and event),
 'admission',count(*) filter(where not linked and admission),
 'canonical',count(*) filter(where not linked and generation is not null),
 'generation',count(*) filter(where not linked and generation=birth and creator=account_user_id),
 'consistent',count(*) filter(where not linked and consistent),
 'reference_only',count(*) filter(where not linked and synthetic),
 'account',count(*) filter(where not linked and receipt_account is not null),
 'receipt_matches',count(*) filter(where not linked and receipt_account=account_user_id),
 'eligible',count(*) filter(where not linked and birth<=created_at and generation=birth and creator=account_user_id
    and consistent and receipt_account=account_user_id and reservations=1 and not erased and not removal and deleted_at is null),
 'linked', count(*) filter(where linked),
 'mismatch', count(*) filter(where linked and (bound_id<>author_id or bound_account::text is distinct from author_account_id)),
 'missing', count(*) filter(where not linked),
 'kids', count(*) filter(where not linked and audience='kids'),
 'adult', count(*) filter(where not linked and audience='adult'),
 'no_account', count(*) filter(where not linked and author_account_id is null),
 'no_reservation', count(*) filter(where not linked and reservations=0),
 'one_exact', count(*) filter(where not linked and reservations=1 and exact=1),
 'profile', count(*) filter(where not linked and birth<=created_at),
 'profile_owner', count(*) filter(where not linked and birth<=created_at and account_user_id::text=author_account_id),
 'legacy_uuid',count(*) filter(where not linked and adult is not null and birth is not null),
 'user', count(*) filter(where not linked and adult is not null)
) from evidence;
rollback;
