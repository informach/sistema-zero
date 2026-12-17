begin read only;
set local statement_timeout='15s';
with games as (
 select t.id, t.author_id, t.author_account_id, t.created_at, t.play_id, s.audience,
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
 select t.*,p.account_user_id, p.created_at as birth, u.id as adult,
   (select count(*) from hub.studio_publication_reservations r where r.thread_id=t.id) as reservations,
   (select count(*) from hub.studio_publication_reservations r where r.thread_id=t.id
     and r.play_id=t.play_id and r.author_id=t.author_id and r.audience=t.audience and r.phase='finalized'
     and r.account_id::text=t.author_account_id) as exact
 from games t
 left join auth.profiles p on p.id=t.author_id
 left join auth.users u on u.id=t.author_id
)
select json_build_object(
 'visible', count(*),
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
