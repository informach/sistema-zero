-- Somente a autoria no Hub. Não emite autorização de aula, matrícula nem comprovante de entrega.
with pending as (
  select t.id, t.author_id, t.author_account_id, t.play_id, t.created_at,
    t.showcase_idempotency_key, s.audience
  from hub.threads t
  join hub.channels c on c.id=t.channel_id
  join hub.spaces s on s.id=c.space_id and s.institution_id is null
  where t.is_showcase and t.status='visible' and t.play_id is not null
    and not exists (select from hub.general_content_subjects x where x.target_kind='thread' and x.target_id=t.id)
    and not exists (select from hub.learning_publication_subjects x where x.target_kind='thread' and x.target_id=t.id)
), candidates as (
  select t.id, t.author_id, t.play_id, r.id as reservation_id, p.account_user_id as owner,
    to_char(p.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as birth
  from pending t
  join auth.profiles p on p.id=t.author_id and p.status='active' and p.created_at<=t.created_at
  join auth.users u on u.id=p.account_user_id and u.status='active'
  join members.canonical_learner_profiles m on m.profile_id=p.id
    and m.creator_account_snapshot_id=u.id and m.deleted_at is null
  join hub.studio_publication_reservations r on r.thread_id=t.id and r.phase='finalized'
    and r.play_id=t.play_id and r.author_id=p.id and r.audience='kids'
    and r.idempotency_key=t.showcase_idempotency_key
    -- A migração 0020 só preserva a referência. A prova vem do perfil e da geração.
    and (r.account_id=u.id or (r.account_id is null and r.id=t.id))
  where t.author_account_id is null and t.audience='kids'
    and not exists(select from auth.users x where x.id=p.id)
    and not exists(select from hub.studio_publication_reservations x where x.thread_id=t.id and x.id<>r.id)
    and exists(select from auth.family_identity_backfill_items x where x.profile_id=p.id
      and x.expected_account_user_id=u.id and x.state in ('preserved','already_canonical'))
    and not exists(select from auth.family_identity_backfill_items x where x.profile_id=p.id
      and (x.expected_account_user_id<>u.id or x.state='needs_review'))
    -- A criação em Members é a materialização. A geração é o instante de Auth com seis casas decimais.
    and exists(select from members.subject_domain_origins o where o.subject_kind='learner_profile'
      and o.subject_id=p.id and o.creator_account_snapshot_id=u.id and o.auth_created_at=p.created_at)
    and not exists(select from members.subject_domain_origins o where o.subject_id=p.id
      and (o.subject_kind<>'learner_profile' or o.creator_account_snapshot_id is distinct from u.id
        or o.auth_created_at is distinct from p.created_at))
    and not exists(select from hub.showcase_deliveries d where d.thread_id=t.id
      and (d.user_id<>p.id or d.account_id is distinct from u.id or d.audience<>'kids'))
    and not exists(select from hub.studio_publication_events e where e.thread_id=t.id
      and ((e.event#>>'{payload,userId}') is distinct from p.id::text
        or (e.event#>>'{payload,accountId}') is distinct from u.id::text))
    and not exists(select from auth.learner_removal_operations x where x.profile_id=p.id and x.cancelled_at is null)
    and not exists(select from members.learner_profile_erasure_fences f where f.profile_id=p.id)
    and not exists(select from hub.learner_removal_peer_receipts x where x.profile_id=p.id)
    and not exists(select from hub.account_deletion_fences f where f.account_id=u.id)
    and not exists(select from hub.profile_merge_receipts q where p.id in(q.source_profile_id,q.target_profile_id))
), batch as (
  select count(*) as total, encode(sha256(convert_to(string_agg(
    json_build_array(id,author_id,owner,birth,play_id,reservation_id)::text, ',' order by id), 'UTF8')),'hex') as digest
  from candidates
)
