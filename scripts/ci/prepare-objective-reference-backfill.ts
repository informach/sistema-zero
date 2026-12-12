import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { z } from 'zod'
import {
  isSectionCompletion,
  readManifestStudioProjectExamples,
  readStudioProjectExamples,
  type StudioProjectExamples,
  studioProjectExampleEnvironmentIssues,
  studioProjectExampleSectionIssues,
} from '../../packages/core/src/learning'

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
