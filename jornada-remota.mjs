const base = '/app/packages/members/src/infrastructure/persistence/drizzle/'
const { createDbConnection } = await import(base + 'db.ts')
const { DrizzleJourneyHistoryConversionRepository: Repo } = await import(
  base + 'journey-history-conversion.repository.ts'
)
const conn = createDbConnection(e.DATABASE_URL, { max: 1 })
const say = (fase, data) => console.log('SZJOURNEY' + JSON.stringify({ fase, ...data }))
let stage = 'contexto'
try {
  const q = conn.sql
  const repo = new Repo(conn.db)
  const [ctx] =
    await q`select current_database()=split_part(current_database(),' ',1) as valid, (select count(*)::int from members.journey_history_conversion_runs where state='applied') as aplicadas,(select max(version) from members.creator_journey_curriculum_revisions) as curriculo,(select version from members.adult_journey_policy where id='adult') as politica, (select count(*)::int from members.course_equivalences) as equivalencias, (select count(*)::int from members.courses where audience='adult' and metadata->'contentMirror'->>'sourceCourseId' is not null) as espelhos`
  say('origem', ctx)
  stage = 'cursos'
  const cursos =
    await q`select c.slug,c.title,c.origin,c.status, (select count(*)::int from members.lessons l where l.course_id=c.id and l.is_published) as aulas, (select position(c.id::text in curriculum::text)>0 from members.creator_journey_curriculum_revisions order by version desc limit 1) as na_jornada, (select position(c.id::text in policy::text)>0 from members.adult_journey_policy where id='adult') as na_adulta from members.courses c where c.slug in ('digitacao-realizador','empreendedorismo-realizador')`
  for (const c of cursos) say('curso', c)
  stage = 'trilhas'
  const tracks =
    await q`select t.area_slug,t.age_band,t.name,t.audience,t.status,array_agg(coalesce(c.slug,b.slug,i.kind) order by u.position,i.position) as etapas from members.editorial_tracks t join members.editorial_track_items i on i.track_id=t.id left join members.editorial_track_units u on u.id=i.unit_id left join members.courses c on c.id=i.course_id left join members.activity_libraries b on b.id=i.library_id where t.archived_at is null and (t.age_band='realizador' or t.audience='adult') and (t.area_slug in ('digitacao','empreendedorismo') or exists(select 1 from members.editorial_track_items a join members.courses ca on ca.id=a.course_id where a.track_id=t.id and ca.slug in ('digitacao-realizador','empreendedorismo-realizador'))) group by t.id`
  for (const t of tracks) say('trilha', t)
  stage = 'prévia'
  const res = await repo.preview()
  say('prévia', {
    curriculo: res.curriculum,
    equivalencias: res.equivalences.length,
    contagem: res.counts,
    pendentes: res.pending.length,
    bloqueios: res.blockingPending,
  })
  console.log('SZJOURNEY_OK')
} catch (err) {
  say('erro', { stage, code: /^[A-Z0-9_]{3,50}$/.test(err.code) ? err.code : '?' })
} finally {
  await conn.close()
}
