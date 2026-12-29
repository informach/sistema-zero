import { randomUUID } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, resolve } from 'node:path'
import { deriveCompletionPolicy } from '../../../../packages/core/src/activity-attempts'
import { ActivityInteractionFigureSchema } from '../../../../packages/core/src/activity-interactions/figures'
import { ActivityPublicationContentSchema } from '../../../../packages/core/src/activity-library/content'
import { toLearnerActivityContent } from '../../../../packages/core/src/activity-library/learner'
import { materializeActivityManifestContent } from '../../../../packages/core/src/activity-manifests/conversion'
import { ACTIVITY_MANIFEST_MAX_BYTES } from '../../../../packages/core/src/activity-manifests/limits'
import { ActivityManifestSchema } from '../../../../packages/core/src/activity-manifests/schemas'
import { isActivityPiecesSolved } from '../../../../packages/core/src/activity-pieces/evaluate'
import { createActivityPiecesState } from '../../../../packages/core/src/activity-pieces/schemas'

const base = resolve(import.meta.dir, '../../../aulas-interativas')
const bands = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
const errors: unknown[] = []
let files = 0,
  entries = 0,
  pieces = 0,
  maxFileBytes = 0,
  assessmentSteps = 0
// O diretório de importação também preserva versões anteriores, inclusive as provas
// adaptadas que já não pertencem à trilha do Realizador. A trilha define o que validar.
const catalog = JSON.parse(
  await readFile(resolve(import.meta.dir, 'catalogo-staging.json'), 'utf8'),
) as {
  libraries: { slug: string; files: string[]; items: number; profile: string; kind: string }[]
  tracks: { ageBand: string | null; items: { kind: string; slug: string }[] }[]
}
const root = resolve(base, '../../../aulas-interativas')
const libraries = new Map(catalog.libraries.map((library) => [library.slug, library]))
const sources = new Map<string, string | null>()
const totals = new Map<string, number>()
if (libraries.size !== catalog.libraries.length) throw Error('Slug de biblioteca repetido')
for (const band of bands) {
  const tracks = catalog.tracks.filter((track) => track.ageBand === band)
  if (tracks.length !== 1) throw Error(`Esperada uma trilha para ${band}`)
  const selected = tracks[0]!.items
    .filter((item) => item.kind === 'library')
    .map((item) => libraries.get(item.slug))
  if (selected.filter((lib) => lib?.kind === 'bibliotecas').length !== 3)
    throw Error(`Esperadas três bibliotecas de prática em ${band}`)
}
for (const track of catalog.tracks) {
  for (const item of track.items) {
    if (item.kind !== 'library') continue
    const library = libraries.get(item.slug)
    if (!library?.files.length || library.profile !== track.ageBand)
      throw Error(`Biblioteca ausente ou de outra faixa: ${item.slug}`)
    if (totals.has(item.slug)) throw Error(`Biblioteca repetida na trilha: ${item.slug}`)
    for (const file of library.files) {
      const path = resolve(root, file)
      if (sources.has(path)) throw Error(`Arquivo de importação repetido: ${file}`)
      sources.set(path, item.slug)
    }
    totals.set(item.slug, 0)
  }
}
for (const band of bands) {
  const dir = resolve(base, band, 'matematica-olimpica/experiencias/nativas')
  for (const level of ['basic', 'intermediate', 'advanced'])
    sources.set(resolve(dir, `oficina-${level}.json`), null)
}
for (const [source, slug] of sources) {
  const file = basename(source)
  const dir = dirname(source)
  const text = await readFile(resolve(dir, file), 'utf8')
  const bytes = Buffer.byteLength(text, 'utf8')
  maxFileBytes = Math.max(maxFileBytes, bytes)
  if (bytes > ACTIVITY_MANIFEST_MAX_BYTES) {
    errors.push({ file, error: 'Arquivo excede o limite real de importação de 2 MiB.', bytes })
    continue
  }
  const value = JSON.parse(text)
  const parsed = ActivityManifestSchema.safeParse(value)
  if (!parsed.success) {
    errors.push({ file: resolve(dir, file), issues: parsed.error.issues.slice(0, 5) })
    continue
  }
  files++
  const acts = parsed.data.kind === 'library' ? parsed.data.activities : [parsed.data]
  if (slug) {
    if (parsed.data.kind !== 'library' || parsed.data.library.slug !== slug)
      errors.push({ file, error: 'Biblioteca diferente da trilha', slug })
    totals.set(slug, (totals.get(slug) ?? 0) + acts.length)
  }
  if (dir.endsWith('simulados/importacao') || dir.endsWith('simulados\\importacao')) {
    const exam = JSON.parse(
      await readFile(resolve(dir, '..', file.replace('.json', '.privado.json')), 'utf8'),
    )
    // A questão discursiva conta uma vez no caderno e tem uma etapa por item.
    const steps = exam.items.reduce(
      (n: number, question: { itens?: unknown[] }) => n + (question.itens?.length ?? 1),
      0,
    )
    if (
      exam.items.length !== exam.questoes ||
      acts.length !== 1 ||
      acts[0]?.content.variants[0]?.steps.length !== steps
    )
      errors.push({
        file,
        error: 'O simulado inteiro precisa pertencer a uma única tentativa.',
      })
    for (const act of acts) {
      const content = ActivityPublicationContentSchema.parse(
        materializeActivityManifestContent(act.content, () => randomUUID()),
      )
      const variant = content.variants[0]!
      const policy = deriveCompletionPolicy(content, variant.id)
      const learner = toLearnerActivityContent(content, variant.id)
      if (policy?.interactionMode !== 'assessment' || !learner)
        errors.push({ file, error: 'Política de avaliação inválida.' })
      for (const step of learner?.steps ?? []) {
        assessmentSteps++
        if (step.workspace.kind !== 'interactive') continue
        const interaction = step.workspace.interaction
        if (
          interaction.hints.length ||
          'solution' in interaction ||
          interaction.representationTools
        )
          errors.push({ file, error: 'A projeção da prova revelou apoio ou solução.' })
        if (
          interaction.kind === 'choice' &&
          !interaction.config.choices.some((choice) => choice.id === 'blank')
        )
          errors.push({
            file,
            error: 'A prova objetiva precisa permitir deixar a questão em branco.',
          })
      }
    }
  }
  entries += acts.length
  for (const act of acts) {
    try {
      ActivityPublicationContentSchema.parse(
        materializeActivityManifestContent(act.content, () => randomUUID()),
      )
    } catch (error) {
      errors.push({ file, activity: act.key, error: String(error).slice(0, 600) })
    }
    for (const variant of act.content.variants) {
      for (const step of variant.steps) {
        if (step.workspace.kind !== 'interactive' || step.workspace.interaction.kind !== 'pieces')
          continue
        const q = step.workspace.interaction
        createActivityPiecesState(q.config)
        if (!isActivityPiecesSolved(q.config, q.solution.referenceArrangement))
          errors.push({
            file,
            activity: act.key,
            error: 'A referência de peças não fecha o alvo.',
          })
        if (isActivityPiecesSolved(q.config, q.config.initialArrangement))
          errors.push({
            file,
            activity: act.key,
            error: 'A montagem inicial já está resolvida.',
          })
        pieces++
      }
    }
  }
}
for (const [slug, count] of totals) {
  if (count !== libraries.get(slug)?.items)
    errors.push({ slug, count, error: 'Total diferente do catálogo' })
}
for (const band of [...bands, 'pais', 'professores']) {
  const dir =
    band === 'pais'
      ? resolve(base, 'pais/apoiar-a-preparacao-matematica/materiais/ilustracoes')
      : band === 'professores'
        ? resolve(base, 'professores/ensinar-matematica-olimpica/materiais/ilustracoes')
        : resolve(base, band, 'matematica-olimpica/materiais/ilustracoes')
  for (const file of await readdir(dir)) {
    if (!file.endsWith('.json')) continue
    const fig = ActivityInteractionFigureSchema.safeParse(
      JSON.parse(await readFile(resolve(dir, file), 'utf8')),
    )
    if (!fig.success)
      errors.push({ file: resolve(dir, file), issues: fig.error.issues.slice(0, 3) })
  }
}
const result = { files, entries, pieces, maxFileBytes, assessmentSteps, errors }
await writeFile(
  resolve(import.meta.dir, '../pesquisa/validacao-nativa.json'),
  `${JSON.stringify(result, null, 2)}\n`,
)
console.log(JSON.stringify({ files, entries, pieces, errors: errors.length }))
if (errors.length) {
  console.log(JSON.stringify(errors.slice(0, 4), null, 2))
  process.exit(1)
}
