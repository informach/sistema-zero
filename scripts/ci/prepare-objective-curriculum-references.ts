/** GitHub-only generation of private examples; never publishes or changes the public lesson. */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { projetoDeBlocosDoCurso } from '../../docs/aulas-interativas-tecnico/qa/corre-dino-etapas'
import type { Block } from '../../docs/aulas-interativas-tecnico/qa/corre-dino-projetos-qa'
import {
  aulasDino,
  gerarManifestoDino,
} from '../../docs/aulas-interativas-tecnico/qa/gerar-corre-dino'
import { courseProjects as publishedNavePrograms } from '../../docs/aulas-interativas-tecnico/qa/nave-contra-asteroides-projetos-qa'
import {
  isLearningManifest,
  readManifestStudioProjectExamples,
  studioProjectExampleEnvironmentIssues,
} from '../../packages/core/src/learning'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Generate only on GitHub')
const target = resolve('output/objective-curriculum-references')
await mkdir(target, { recursive: true })
const receipt = []
for (const [index, lesson] of aulasDino.entries()) {
  const generated = gerarManifestoDino(lesson, index)
  const name = `corre-dino-${lesson.slug}.manifesto.json`
  const path = resolve('docs/aulas-interativas/inventor/corre-dino', name)
  const previous = JSON.parse(await readFile(path, 'utf8'))
  assert(
    isLearningManifest(previous),
    'Current manifesto must be valid before changing private data',
  )
  const before = JSON.stringify(previous)
  const source = generated.blocks.find((block) => block.key === 'projeto')?.content
  const destination = previous.blocks.find((block) => block.key === 'projeto')?.content
  assert(source?.kind === 'studio' && destination?.kind === 'studio')
  const registry = readManifestStudioProjectExamples(source.projectExamples)
  assert(registry.kind === 'valid')
  assert.deepEqual(
    studioProjectExampleEnvironmentIssues(registry.value, destination.initialProject),
    [],
  )
  const originalPrivate = destination.projectExamples
  destination.projectExamples = source.projectExamples
  assert(isLearningManifest(previous))
  const prepared = `${JSON.stringify(previous, null, 2)}\n`
  await writeFile(resolve(target, name), prepared)
  if (originalPrivate === undefined) delete destination.projectExamples
  else destination.projectExamples = originalPrivate
  assert.equal(JSON.stringify(previous), before, 'Only private examples may change')
  receipt.push({
    path: `docs/aulas-interativas/inventor/corre-dino/${name}`,
    sha256: createHash('sha256').update(prepared).digest('hex'),
    privateOnly: true,
    sections: Object.keys(registry.value.sections).length,
    examples: Object.keys(registry.value.examples).length,
  })
}
await writeFile(
  resolve(target, 'receipt.json'),
  `${JSON.stringify({ version: 1, sourceSha: process.env.GITHUB_SHA, receipt }, null, 2)}\n`,
)
console.log(
  JSON.stringify({
    manifests: receipt.length,
    privateOnly: receipt.every((row) => row.privateOnly),
  }),
)

// The live catalogue still has the five-day edition. Its independent official
// programs supply private role references; this never republishes the reauthored
// nine-lesson edition over an existing child's course.
const publishedNave = Object.fromEntries(
  Object.entries(publishedNavePrograms()).map(([day, state]) => [
    `dia-${day}`,
    projetoDeBlocosDoCurso(state, {
      id: `objective-reference-nave-dia-${day}`,
      name: 'Referência privada da edição publicada — Nave',
      blockIdPrefix: `nave-published-${day}`,
    }),
  ]),
)
// The live introductory exercise explicitly asks to change the star speed to 6.
// It is a separate editorial checkpoint, not the end of day 1.
const training = structuredClone(publishedNavePrograms()[1])
assert(training)
let trainingChanges = 0
const trainingStep = (block: Block) => {
  if (block.type === 'sz_g2d_starfield') {
    const value = block.inputs?.SPEED?.block ?? block.inputs?.SPEED?.shadow
    assert(value?.type === 'sz_val_number' && value.fields)
    value.fields.NUM = 6
    trainingChanges++
  }
  for (const input of Object.values(block.inputs ?? {})) {
    if (input.block) trainingStep(input.block)
    if (input.shadow) trainingStep(input.shadow)
  }
  if (block.next) trainingStep(block.next.block)
}
for (const block of training.blocksState.blocks.blocks) trainingStep(block)
assert.equal(trainingChanges, 1)
publishedNave['onde-fica-cada-coisa'] = projetoDeBlocosDoCurso(training, {
  id: 'objective-reference-nave-treino',
  name: 'Referência privada da edição publicada — Treino Nave',
  blockIdPrefix: 'nave-published-training',
})
await writeFile(resolve(target, 'published-nave-projects.json'), JSON.stringify(publishedNave))
