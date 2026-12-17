-- O chamador inicia a transação serializável e materializa o lote conferido em pg_temp.
-- Não altera o autor original, o conteúdo do jogo, a visibilidade ou os recibos da publicação.
do $repair$
declare
  expected_count constant integer := __COUNT__;
  expected_digest constant text := '__DIGEST__';
  changed integer;
begin
  if (select count(*) from pg_temp.mural_batch) <> expected_count
    or exists(select from pg_temp.mural_batch where digest is distinct from expected_digest) then
    raise exception 'MURAL_BATCH_CHANGED';
  end if;
  update hub.threads t set author_account_id=b.owner::text
    from pg_temp.mural_batch b
    where t.id=b.id and t.author_id=b.author_id and t.author_account_id is null
      and t.play_id=b.play_id and t.is_showcase and t.status='visible';
  get diagnostics changed = row_count;
  if changed <> expected_count then raise exception 'MURAL_WRITE_CONFLICT'; end if;

  -- Mesmo JSON canônico de HubSubjectSnapshot usado por recordPublicationGeneralSubject.
  insert into hub.general_content_subjects
    (target_kind,target_id,subject_kind,subject_id,creator_account_snapshot_id,
      subject_created_at,subject_hash,accepted_at)
  select 'thread', id, 'learner_profile', author_id, owner, birth,
    encode(sha256(convert_to(
      '{"creatorAccountSnapshotId":"' || owner::text ||
      '","subjectCreatedAt":"' || birth ||
      '","subjectId":"' || author_id::text ||
      '","subjectKind":"learner_profile"}','UTF8')),'hex'), transaction_timestamp()
  from pg_temp.mural_batch;
  get diagnostics changed = row_count;
  if changed <> expected_count then raise exception 'MURAL_WRITE_CONFLICT'; end if;
  if exists(select from pg_temp.mural_batch b
    left join hub.general_content_subjects g on g.target_kind='thread' and g.target_id=b.id
    left join hub.learning_publication_subjects l on l.target_kind='thread' and l.target_id=b.id
    join hub.threads t on t.id=b.id
    where g.subject_id is distinct from b.author_id or g.subject_created_at is distinct from b.birth
      or g.creator_account_snapshot_id is distinct from b.owner
      or t.author_account_id is distinct from b.owner::text or l.target_id is not null) then
    raise exception 'MURAL_POSTCONDITION';
  end if;
end $repair$;
select json_build_object('repaired',count(*)) from pg_temp.mural_batch;
