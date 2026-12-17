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
   exists(select from members.subject_domain_origins x where x.subject_id=t.author_id and x.subject_kind='learner_profile'
     and x.creator_account_snapshot_id=p.account_user_id and x.auth_created_at=p.created_at) as proof,
   exists(select from members.subject_domain_origins x where x.subject_id=t.author_id and x.subject_kind='learner_profile') as domain_known,
   exists(select from hub.showcase_deliveries d where d.thread_id=t.id) as delivery,
   exists(select from hub.showcase_deliveries d where d.thread_id=t.id and d.user_id=t.author_id and d.account_id=p.account_user_id and d.audience=t.audience) as delivered,
   exists(select from hub.studio_publication_events e where e.thread_id=t.id and e.event#>>'{payload,userId}'=t.author_id::text and e.event#>>'{payload,accountId}'=p.account_user_id::text) as event_matches,
   exists(select from auth.family_identity_backfill_items x where x.profile_id=t.author_id and x.expected_account_user_id=p.account_user_id and x.state in ('preserved','already_canonical')) as backfilled,
   exists(select from hub.profile_merge_receipts q where t.author_id in(q.source_profile_id,q.target_profile_id)) as merged,
   exists(select from auth.users owner where owner.id=p.account_user_id) as owner_exists,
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
 'delivery',count(*) filter(where delivery),
 'matching_delivery',count(*) filter(where delivered),
 'event_matches',count(*) filter(where event_matches),
 'known_creator',count(*) filter(where creator=account_user_id),
 'owner_exists',count(*) filter(where owner_exists),
 'generation_proven',count(*) filter(where proof),
 'backfilled',count(*) filter(where backfilled),
 'merged',count(*) filter(where merged),
 'confirmed',count(*) filter(where consistent and creator=account_user_id and birth<=created_at and (event_matches or delivered or receipt_account=account_user_id)),
 'orphan_receipt',count(*) filter(where birth is null and receipt_account is not null),
 'orphan_domain',count(*) filter(where birth is null and domain_known),
 'orphan_event',count(*) filter(where birth is null and event),
 'orphan_delivery',count(*) filter(where birth is null and delivery),
 'orphan_profiles',count(distinct author_id) filter(where birth is null),
 'orphan_reference_only', count(*) filter(where birth is null and synthetic)
) from evidence where not linked;
rollback;
