import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { z } from 'zod'
import {
  isExecutionRule,
  isSectionCompletion,
  readManifestStudioProjectExamples,
  readStudioProjectExamples,
  type StudioProjectExamples,
  studioProjectExampleEnvironmentIssues,
  studioProjectExampleSectionIssues,
} from '../../packages/core/src/learning'
import { prepareStudioSectionObjectives } from '../../packages/studio/src/blockly/projectCheckAuthoring'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Prepare on GitHub only')
const directory = 'output/objective-reference-catalogue'
const snapshot = z
  .object({
    version: z.literal(1),
    readOnly: z.literal(true),
    published: z.array(
      z.object({
        id: z.uuid(),
        lesson_id: z.uuid(),
        content_revision: z.string(),
        private_revision: z.string().regex(/^\d+$/),
        content_hash: z.string().regex(/^[a-f0-9]{32}$/),
        content: z.record(z.string(), z.unknown()),
        lesson_slug: z.string(),
        course_slug: z.enum(['corre-dino', 'nave-contra-asteroides']),
        structure_revision: z.string(),
        sections: z.unknown(),
      }),
    ),
    drafts: z.array(
      z.object({
        lesson_id: z.uuid(),
        revision: z.uuid(),
        private_revision: z.string().regex(/^\d+$/),
        document_hash: z.string().regex(/^[a-f0-9]{32}$/),
        document: z.record(z.string(), z.unknown()),
        lesson_slug: z.string(),
        course_slug: z.enum(['corre-dino', 'nave-contra-asteroides']),
      }),
    ),
  })
  .parse(JSON.parse(await readFile(`${directory}/staging-backup.json`, 'utf8')))
const sectionsSchema = z.array(
  z.object({
    id: z.uuid(),
    workspaceBlockId: z.uuid().nullable(),
    completion: z.unknown().optional(),
  }),
)
const nave: unknown = JSON.parse(
  await readFile('output/objective-curriculum-references/published-nave-projects.json', 'utf8'),
)
const naveProjects = z.record(z.string(), z.unknown()).parse(nave)
const patches = []
let associations = 0
async function registryFor(
  course: string,
  lesson: string,
  content: Record<string, unknown>,
  rawSections: unknown,
  blockId: string,
) {
  assert.equal(content.kind, 'studio')
  const sections = sectionsSchema.parse(rawSections)
  const applicable = sections.filter((section) => {
    if (section.workspaceBlockId !== blockId || !section.completion) return false
    assert(isSectionCompletion(section.completion), 'Existing completion must remain valid')
    return Boolean(section.completion.projectChecks?.length)
  })
  if (!applicable.length) return undefined
  const current = readStudioProjectExamples(content.projectExamples)
  assert(current.kind !== 'invalid', 'Never overwrite an invalid existing registry')
  const registry: StudioProjectExamples =
    current.kind === 'valid' ? current.value : { version: 1, examples: {}, sections: {} }
  const missing = applicable.filter((section) => !registry.sections[section.id])
  if (!missing.length) return undefined
  let project: unknown
  if (course === 'corre-dino') {
    assert(/^aula-\d{2}$/.test(lesson))
    const manifesto = JSON.parse(
      await readFile(
        `output/objective-curriculum-references/corre-dino-${lesson}.manifesto.json`,
        'utf8',
      ),
    )
    const blocks = z.array(z.object({ content: z.unknown().optional() })).parse(manifesto.blocks)
    for (const block of blocks) {
      const studio = z
        .object({ kind: z.literal('studio'), projectExamples: z.unknown() })
        .safeParse(block.content)
      if (!studio.success) continue
      const read = readManifestStudioProjectExamples(studio.data.projectExamples)
      assert(read.kind === 'valid')
      project = Object.values(read.value.examples)[0]
    }
  } else {
    assert(/^dia-[1-5]$/.test(lesson) || lesson === 'onde-fica-cada-coisa')
    project = naveProjects[lesson === 'onde-fica-cada-coisa' ? 'dia-1' : lesson]
  }
  assert(project, 'A known official editorial program is required')
  const hash = createHash('sha256').update(`${course}/${lesson}/objective-private-v1`).digest('hex')
  const id = `${hash.slice(0, 8)}-${hash.slice(8, 12)}-5${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`
  const next = readStudioProjectExamples({
    ...registry,
    examples: { ...registry.examples, [id]: project },
    sections: {
      ...registry.sections,
      ...Object.fromEntries(missing.map((section) => [section.id, { solutionExampleId: id }])),
    },
  })
  assert(next.kind === 'valid')
  assert.deepEqual(studioProjectExampleEnvironmentIssues(next.value, content.initialProject), [])
  assert.deepEqual(studioProjectExampleSectionIssues(next.value, blockId, sections), [])
  for (const section of missing) {
    assert(isSectionCompletion(section.completion))
    const checks = (section.completion.projectChecks ?? []).filter(
      (check) => check.programmingLanguage !== 'python' && !isExecutionRule(check.rule),
    )
    const tested = prepareStudioSectionObjectives(checks, project, content.initialProject, [
      project,
    ]).finish()
    const failures = tested.results.filter((result) => !result.optional && !result.passed)
    assert.deepEqual(
      failures,
      [],
      `${course}/${lesson}/${section.id}: official reference must satisfy recorded structural criteria`,
    )
  }
  associations += missing.length
  return next.value
}
for (const row of snapshot.published) {
  const registry = await registryFor(
    row.course_slug,
    row.lesson_slug,
    row.content,
    row.sections,
    row.id,
  )
  if (registry)
    patches.push({
      kind: 'block',
      id: row.id,
      lessonId: row.lesson_id,
      expectedHash: row.content_hash,
      expectedRevision: row.content_revision,
      expectedXmin: row.private_revision,
      structureRevision: row.structure_revision,
      sections: row.sections,
      registry,
    })
}
for (const row of snapshot.drafts) {
  const document = structuredClone(row.document)
  const blocks = z
    .array(z.object({ id: z.uuid(), content: z.record(z.string(), z.unknown()) }).passthrough())
    .parse(document.blocks)
  let changed = false
  for (const block of blocks) {
    if (block.content.kind !== 'studio') continue
    const registry = await registryFor(
      row.course_slug,
      row.lesson_slug,
      block.content,
      document.sections,
      block.id,
    )
    if (!registry) continue
    block.content.projectExamples = registry
    changed = true
  }
  if (!changed) continue
  document.blocks = blocks
  const oldBlocks = z.array(z.record(z.string(), z.unknown())).parse(row.document.blocks)
  for (const [index, block] of blocks.entries()) {
    const before = oldBlocks[index]
    assert(before)
    const oldContent = z.record(z.string(), z.unknown()).parse(before.content)
    const restored = { ...block.content }
    if (Object.hasOwn(oldContent, 'projectExamples'))
      restored.projectExamples = oldContent.projectExamples
    else delete restored.projectExamples
    assert.deepEqual(restored, oldContent, 'Only private authoring references may change')
    assert.deepEqual({ ...block, content: oldContent }, before)
  }
  assert.deepEqual({ ...document, blocks: row.document.blocks }, row.document)
  patches.push({
    kind: 'draft',
    id: row.lesson_id,
    expectedHash: row.document_hash,
    expectedRevision: row.revision,
    expectedXmin: row.private_revision,
    document,
  })
}
await writeFile(
  `${directory}/staging-plan.json`,
  JSON.stringify({ version: 1, source: process.env.GITHUB_SHA, patches }),
)
await writeFile(
  `${directory}/receipt.json`,
  JSON.stringify(
    {
      version: 1,
      readOnly: true,
      source: process.env.GITHUB_SHA,
      backupSha256: createHash('sha256')
        .update(await readFile(`${directory}/staging-backup.json`))
        .digest('hex'),
      blocks: patches.filter((patch) => patch.kind === 'block').length,
      drafts: patches.filter((patch) => patch.kind === 'draft').length,
      associations,
      publicContentChanged: false,
      learnerDataRead: false,
    },
    null,
    2,
  ),
)
console.log(JSON.stringify({ preparedOnly: true, patches: patches.length, associations }))

// The payload is outside the dollar-quoted program. Authored source can contain
// quotes, backslashes and dollar tags without becoming SQL. No learner table is
// read or written; CAS guards and row locks reject any concurrent editorial work.
const payload = JSON.stringify({ version: 1, patches }).replaceAll("'", "''")
const transaction = `begin;
set local standard_conforming_strings=on;
set local lock_timeout='5s';
set local statement_timeout='30s';
create temporary table _sz_objective_private_patch(payload jsonb) on commit drop;
insert into _sz_objective_private_patch values ('${payload}'::jsonb);
do $objective_private_patch$
declare item jsonb; old_block members.lesson_blocks%rowtype;
  old_draft members.lesson_drafts%rowtype; old_structure members.lesson_structures%rowtype;
  before_public jsonb; after_public jsonb; next_doc jsonb;
begin
  for item in select value from jsonb_array_elements((select payload->'patches' from _sz_objective_private_patch)) order by value->>'kind',value->>'id'
  loop
    if item->>'kind'='block' then
      select * into old_block from members.lesson_blocks where id=(item->>'id')::uuid for update;
      if not found then raise exception 'objective-reference-block-missing'; end if;
      if old_block.kind<>'studio' or old_block.archived_at is not null
        or old_block.lesson_id<>(item->>'lessonId')::uuid
        or old_block.content_revision<>item->>'expectedRevision'
        or md5(old_block.content::text)<>item->>'expectedHash'
        or (select xmin::text from members.lesson_blocks where id=old_block.id)<>item->>'expectedXmin'
      then raise exception 'objective-reference-block-changed'; end if;
      select * into old_structure from members.lesson_structures where lesson_id=old_block.lesson_id for update;
      if not found then raise exception 'objective-reference-structure-missing'; end if;
      if old_structure.revision::text<>item->>'structureRevision' or old_structure.sections is distinct from item->'sections'
      then raise exception 'objective-reference-structure-changed'; end if;
      update members.lesson_blocks set content=jsonb_set(content,'{projectExamples}',item->'registry') where id=old_block.id;
      if (select content-'projectExamples' from members.lesson_blocks where id=old_block.id) is distinct from old_block.content-'projectExamples'
        or (select content_revision from members.lesson_blocks where id=old_block.id)<>old_block.content_revision
      then raise exception 'objective-reference-public-content-changed'; end if;
    elsif item->>'kind'='draft' then
      select * into old_draft from members.lesson_drafts where lesson_id=(item->>'id')::uuid for update;
      if not found then raise exception 'objective-reference-draft-missing'; end if;
      if old_draft.revision::text<>item->>'expectedRevision'
        or md5(old_draft.document::text)<>item->>'expectedHash'
        or (select xmin::text from members.lesson_drafts where lesson_id=old_draft.lesson_id)<>item->>'expectedXmin'
      then raise exception 'objective-reference-draft-changed'; end if;
      next_doc=item->'document';
      select jsonb_set(old_draft.document,'{blocks}',jsonb_agg(case when b->'content'->>'kind'='studio' then b#-'{content,projectExamples}' else b end order by n))
        into before_public from jsonb_array_elements(old_draft.document->'blocks') with ordinality as x(b,n);
      select jsonb_set(next_doc,'{blocks}',jsonb_agg(case when b->'content'->>'kind'='studio' then b#-'{content,projectExamples}' else b end order by n))
        into after_public from jsonb_array_elements(next_doc->'blocks') with ordinality as x(b,n);
      if before_public is distinct from after_public then raise exception 'objective-reference-public-draft-changed'; end if;
      update members.lesson_drafts set document=next_doc,revision=gen_random_uuid(),updated_at=now() where lesson_id=old_draft.lesson_id;
    else raise exception 'objective-reference-unknown-operation'; end if;
  end loop;
end $objective_private_patch$;
select json_build_object('verified',true,'blocks',${patches.filter((patch) => patch.kind === 'block').length},'drafts',${patches.filter((patch) => patch.kind === 'draft').length},'publicContentChanged',false,'learnerDataTouched',false);
`
await writeFile(`${directory}/staging-dry-run.sql`, `${transaction}rollback;\n`)
await writeFile(`${directory}/staging-apply.sql`, `${transaction}commit;\n`)
