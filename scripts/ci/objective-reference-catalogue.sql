begin read only;
set local statement_timeout='15s';
select json_build_object(
  'version',1,'readOnly',true,'capturedAt',clock_timestamp(),
  'published',(select coalesce(json_agg(x),'[]') from (
    select b.id,b.lesson_id,b.content_revision,b.xmin::text private_revision,
      md5(b.content::text) content_hash,b.content,l.slug lesson_slug,c.slug course_slug,
      s.revision structure_revision,s.sections
    from members.lesson_blocks b
    join members.lessons l on l.id=b.lesson_id
    join members.courses c on c.id=l.course_id
    join members.lesson_structures s on s.lesson_id=l.id
    where b.kind='studio' and b.archived_at is null
      and c.slug in ('corre-dino','nave-contra-asteroides')
    order by b.id
  )x),
  'drafts',(select coalesce(json_agg(x),'[]') from (
    select d.lesson_id,d.revision,d.xmin::text private_revision,
      md5(d.document::text) document_hash,d.document,
      l.slug lesson_slug,c.slug course_slug
    from members.lesson_drafts d join members.lessons l on l.id=d.lesson_id
    join members.courses c on c.id=l.course_id
    where c.slug in ('corre-dino','nave-contra-asteroides')
    order by d.lesson_id
  )x)
);
commit;
