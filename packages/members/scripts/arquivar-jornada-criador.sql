-- Depois de instalar o leitor de matrículas. Preserva itens, cursos, direitos e fatos.
begin isolation level serializable;
set local lock_timeout = '3s';
set local statement_timeout = '15s';
create temp table jornada_alvo on commit drop as
select id,audience from members.editorial_tracks
where name='Cursos da Jornada do Criador' and area_slug='criacao-de-jogos'
and created_by_user_id='00000000-0000-0000-0000-000000000000' and age_band is null
and status='published' and archived_at is null;
create temp table cursos_alvo on commit drop as
select t.id as track_id,c.id,c.slug,c.audience from jornada_alvo t
join members.editorial_track_items i on i.track_id=t.id and i.kind='course'
join members.courses k on k.id=i.course_id and k.audience='kids' and k.origin='shared_journey'
join members.courses c on (t.audience='kids' and c.id=k.id)
 or (t.audience='adult' and c.slug=k.slug||'-adulto' and c.audience='adult'
 and c.destination='familia' and c.origin='app_specific'
 and c.metadata->'contentMirror'->>'sourceCourseId'=k.id::text)
where k.slug in ('cade-todo-mundo','desafio-primeiro-jogo','jornada-faisca-poder-1','jornada-faisca-missao',
'o-jogo-do-meu-jeito','corre-dino','nave-contra-asteroides','jornada-faisca-base-3d')
and c.status='published' and c.learner='child' and c.modality='recorded'
and (c.metadata->>'archivedJourneyTrackId') is null;
do $$
declare n int;
begin
  if (select count(*) from jornada_alvo)<>2 or (select count(distinct audience) from jornada_alvo)<>2
    or exists(select from jornada_alvo t where (select count(*) from members.editorial_track_items i where i.track_id=t.id)<>8)
    or (select count(distinct id) from cursos_alvo where audience='kids')<>8
    or (select count(distinct id) from cursos_alvo where audience='adult')<>5
    or (select count(*) from cursos_alvo)<>13
    or exists(select from members.editorial_track_items i join members.editorial_tracks t on t.id=i.track_id
      join cursos_alvo c on c.id=i.course_id where t.archived_at is null and t.id not in (select id from jornada_alvo))
    then raise exception 'A Jornada mudou. Conferir os cursos e as outras trilhas antes de arquivar.'; end if;
  update members.courses c set status='archived',version=c.version+1, updated_at=now(),
    metadata=coalesce(c.metadata,'{}'::jsonb)||jsonb_build_object('archivedJourneyTrackId',a.track_id)
    from cursos_alvo a where c.id=a.id and c.status='published';
  get diagnostics n = row_count;
  if n<>13 then raise exception 'Cursos divergentes'; end if;
  update members.editorial_tracks t set archived_at=now(),updated_at=now(),version=t.version+1
    from jornada_alvo a where t.id=a.id and t.archived_at is null;
  get diagnostics n = row_count;
  if n<>2 then raise exception 'Trilhas divergentes'; end if;
end $$;
select c.audience,c.slug,c.status,c.version from members.courses c join cursos_alvo a on c.id=a.id order by 1,2;
-- O ensaio padrão desfaz a simulação. Aplicar só depois de instalar o leitor e conferir os 13 cursos.
rollback;
