import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  ACTIVITY_LAB_CATALOG,
  ACTIVITY_LAB_SOURCE_COMMIT,
} from '../../packages/core/src/activity-labs/catalog'
import provenance from '../../packages/core/src/activity-labs/provenance.json'
import { formatMissaoSaberJson, readMissaoSaberSnapshot, repositoryRoot } from './files'

const sourceArgument = process.argv.find((argument) => argument.startsWith('--source='))
if (!sourceArgument)
  throw new Error('Informe --source=<checkout informach-apps na revisão fixada>.')
const source = resolve(sourceArgument.slice('--source='.length))
const check = process.argv.includes('--check')
const revision = Bun.spawnSync(['git', '-C', source, 'rev-parse', 'HEAD'])
if (revision.exitCode || revision.stdout.toString().trim() !== ACTIVITY_LAB_SOURCE_COMMIT)
  throw new Error('O checkout de origem precisa estar na revisão fixada do Missão Saber.')
const runtime = 'apps/missao-saber/src/features/labs/runtime'
const snapshot = await readMissaoSaberSnapshot()
const sourceLessons = new Map(
  [...snapshot.lessons, ...snapshot.recoveryLessons].map((lesson) => [lesson.id, lesson]),
)
const pureLinks = [
  ['elementary/concept-links.ts', 'elementaryConceptLinks'],
  ['algebra/concept-links.ts', 'algebraConceptLinks'],
  ['reasoning/concept-links.ts', 'reasoningConceptLinks'],
] as const
const links = new Map<string, string[]>()
for (const [file, exported] of pureLinks) {
  const module = await import(pathToFileURL(resolve(source, runtime, file)).href)
  for (const [family, references] of Object.entries(module[exported] as Record<string, string[]>))
    links.set(family, [...new Set([...(links.get(family) ?? []), ...references])])
}
type CurriculumRow = {
  lessonId: string
  skillId: string
  modes: string[]
  items: { id: string; familyId: string; modes: string[] }[]
}
const curriculum = JSON.parse(
  await readFile(resolve(source, runtime, 'curriculum.json'), 'utf8'),
) as {
  lessons: CurriculumRow[]
}
const rows = curriculum.lessons.map((row) => {
  const items = row.items.map((item) => ({
    ...item,
    modes: links.get(item.familyId) ?? item.modes,
  }))
  return {
    ...row,
    items,
    modes: [...new Set([...row.modes, ...items.flatMap((item) => item.modes)])],
  }
})
const unique = <T>(values: readonly T[]) => [...new Set(values)]
const modes = ACTIVITY_LAB_CATALOG.flatMap((family) =>
  family.modes.map((mode) => {
    const reference = `${family.family}.${mode.id}`
    const matching = rows.filter((row) => row.modes.includes(reference))
    if (!matching.length) throw new Error(`Modo sem referência editorial na fonte: ${reference}`)
    const skills = unique(matching.map((row) => row.skillId)).map((id) => {
      const skill = snapshot.skills.find((entry) => entry.id === id)
      if (!skill) throw new Error(`Habilidade desconhecida: ${id}`)
      return {
        id,
        label: skill.name,
        grades: skill.grades,
        homeSupport: skill.homeSupport,
        trackIds: skill.trackIds,
      }
    })
    const grades = unique(
      matching.flatMap((row) => {
        const lesson = sourceLessons.get(row.lessonId)
        if (!lesson || lesson.skillId !== row.skillId)
          throw new Error(`Vínculo de laboratório inválido: ${row.lessonId}`)
        return snapshot.courses
          .filter((course) =>
            lesson.kind === 'recovery'
              ? course.skills.includes(lesson.skillId)
              : course.path.includes(lesson.id),
          )
          .flatMap((course) => course.grades)
      }),
    )
      .filter((grade) => mode.grades.includes(grade))
      .sort((a, b) => a - b)
    if (!grades.length) throw new Error(`Modo sem ano compatível com o currículo: ${reference}`)
    const items = matching.flatMap((row) =>
      row.items.filter((item) => item.modes.includes(reference)),
    )
    return {
      family: family.family,
      mode: mode.id,
      grades,
      skills,
      lessons: unique(matching.map((row) => row.lessonId)),
      items: unique(items.map((item) => item.id)),
      problemFamilies: unique(items.map((item) => item.familyId)),
    }
  }),
)
// The private mathematical engine must remain the same program as the pinned source.
// Transpilation removes only TypeScript, comments and formatting; a changed formula fails.
const transpiler = new Bun.Transpiler({ loader: 'ts', minifyWhitespace: true })
for (const entry of provenance.files) {
  const original = await readFile(resolve(source, entry.path), 'utf8')
  if (createHash('sha256').update(original).digest('hex') !== entry.sha256)
    throw new Error(`Origem modificada: ${entry.path}`)
  const relative = entry.path.slice(`${runtime}/`.length)
  const adapted = await readFile(
    resolve(repositoryRoot, 'packages/core/src/activity-labs/engine', relative),
    'utf8',
  )
  if (transpiler.transformSync(original) !== transpiler.transformSync(adapted))
    throw new Error(`O motor divergiu matematicamente da fonte: ${relative}`)
}
const files = await Promise.all(
  ['curriculum.json', ...pureLinks.map(([file]) => file)].map(async (file) => ({
    path: `${runtime}/${file}`,
    sha256: createHash('sha256')
      .update(await readFile(resolve(source, runtime, file)))
      .digest('hex'),
  })),
)
const output = {
  schemaVersion: 1,
  source: {
    repository: 'informach/informach-apps',
    commit: ACTIVITY_LAB_SOURCE_COMMIT,
    path: runtime,
  },
  files,
  modes,
}
const target = resolve(repositoryRoot, 'packages/core/src/activity-labs/source-contexts.json')
const text = formatMissaoSaberJson(output, target)
if (check) {
  if ((await readFile(target, 'utf8')) !== text)
    throw new Error('Referências dos laboratórios desatualizadas.')
} else await writeFile(target, text)
console.log(
  `${check ? 'Conferidos' : 'Capturados'} ${modes.length} modos, seus vínculos editoriais e a paridade dos 48 módulos matemáticos.`,
)
