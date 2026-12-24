/**
 * Publica os personagens prontos da mesa 3D (`arte/cena-viva-mesa/glb/<id>.glb`, feitos pelo
 * Blender) na biblioteca de modelos e escreve `cena-viva/readyModels.generated.ts`.
 *
 *   bun packages/studio/scripts/gen-cena-ready-models.ts
 *
 * O modelo antigo do mesmo personagem sai da biblioteca: nenhum projeto guarda a referência dele
 * (o projeto só tem o `pronta:<id>`).
 */
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { readGlbSummary } from '../src/core/glbSummary'
import { COURSE_MODELS_DIR, publishCourseModel, writeCourseModelRegistry } from './course-models'

const GLB = resolve(import.meta.dirname, '../arte/cena-viva-mesa/glb')
const OUT = resolve(
  import.meta.dirname,
  '../src/official-extensions/cena-viva/readyModels.generated.ts',
)

let before: string[] = []
try {
  before = [...readFileSync(OUT, 'utf8').matchAll(/[a-f0-9]{64}/g)].map((m) => m[0])
} catch {
  // Primeira vez.
}
const lines: string[] = []
const now: string[] = []
for (const file of readdirSync(GLB)
  .filter((f) => f.endsWith('.glb'))
  .sort()) {
  const bytes = readFileSync(resolve(GLB, file))
  const sha = publishCourseModel(bytes)
  const clips = readGlbSummary(`data:model/gltf-binary;base64,${bytes.toString('base64')}`)?.clips
  if (!clips?.includes('parado')) throw new Error(`${file}: sem o movimento "parado"`)
  now.push(sha)
  lines.push(
    `  'pronta:${file.slice(0, -4)}': {`,
    `    sha: '${sha}',`,
    `    clips: [${clips.map((c) => `'${c}'`).join(', ')}],`,
    '  },',
  )
}
for (const sha of before)
  if (!now.includes(sha))
    rmSync(resolve(COURSE_MODELS_DIR, `m-${sha}.generated.ts`), { force: true })
writeFileSync(
  OUT,
  [
    '// Gerado por scripts/gen-cena-ready-models.ts. Não edite.',
    'export const CENA_READY_MODELS: Readonly<',
    '  Record<string, { sha: string; clips: readonly string[] }>',
    '> = {',
    ...lines,
    '}',
    '',
  ].join('\n'),
)
writeCourseModelRegistry()
console.log(`${now.length} personagens na mesa 3D`)
