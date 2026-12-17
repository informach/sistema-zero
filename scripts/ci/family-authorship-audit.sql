, absent as (
  select * from pending t where not exists (select from auth.profiles p where p.id=t.author_id)
)
 , verified as (
  select t.id, g.subject_id, t.play_id,
     g.subject_hash = encode(sha256(convert_to(
       replace(json_build_object('creatorAccountSnapshotId',p.account_user_id,
         'subjectCreatedAt',g.subject_created_at,'subjectId',p.id,'subjectKind','learner_profile')::text,' ',''),
       'UTF8')),'hex') as valid
  from hub.general_content_subjects g
    join hub.threads t on t.id=g.target_id and t.author_account_id=g.creator_account_snapshot_id::text and t.author_id=g.subject_id
    join auth.profiles p on p.id=g.subject_id and p.account_user_id=g.creator_account_snapshot_id
    where g.target_kind='thread' and g.subject_kind='learner_profile' and t.is_showcase and t.status='visible'
    and g.subject_created_at=to_char(p.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
)
select json_build_object(
  'pending',(select count(*) from pending),
  'eligible',total,'digest',digest,
  'missingProfiles',(select count(*) from absent),
  'adult',(select count(*) from absent t join auth.users u on u.id=t.author_id),
  'history',(select count(*) from absent t where
    exists(select from auth.family_identity_backfill_items i where i.profile_id=t.author_id)
    or exists(select from auth.profile_creation_intents i where i.profile_id=t.author_id)
    or exists(select from auth.profile_admissions i where i.profile_id=t.author_id)
    or exists(select from auth.profile_guardians i where i.profile_id=t.author_id)
    or exists(select from auth.profile_consent_decisions i where i.profile_id=t.author_id)
    or exists(select from members.creation_subject_generations i where i.subject_id=t.author_id)
    or exists(select from members.gamification_profiles i where i.user_id=t.author_id)
    or exists(select from members.studio_submissions i where i.user_id=t.author_id)
    or exists(select from auth.learner_removal_operations i where i.profile_id=t.author_id)
    or exists(select from hub.learner_removal_peer_receipts i where i.profile_id=t.author_id)),
  'classifiedKids',(select count(*) from verified),
  'verifiedHashes',(select count(*) from verified where valid),
  'distinctGames',(select count(distinct play_id) from verified where valid),
  'pendingWithAccountOrProfile',(select count(*) from pending t where
    exists(select from auth.users u where u.id=t.author_id)
    or exists(select from auth.profiles p where p.id=t.author_id))
) from batch;
