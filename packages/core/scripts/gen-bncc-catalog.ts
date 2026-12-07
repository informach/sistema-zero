/**
 * Gera `src/bncc/catalog.generated.ts` a partir de `docs/referencias/bncc-habilidades.json` (a
 * referência curricular completa do Guia de perfis pedagógicos: BNCC 2018 e BNCC Computação 2022).
 *
 *   bun scripts/gen-bncc-catalog.ts          # grava
 *   bun scripts/gen-bncc-catalog.ts --check  # falha se o arquivo gerado estiver desatualizado
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

interface SourceSkill {
  code: string
  text: string
  page: number
  source: string
}

const root = join(import.meta.dir, '..')
const sourcePath = join(root, '..', '..', 'docs', 'referencias', 'bncc-habilidades.json')
const targetPath = join(root, 'src', 'bncc', 'catalog.generated.ts')
const CODE = /^(EI|EF|EM)\d{2}[A-Z]{2,3}\d{2,3}$/

const source = JSON.parse(readFileSync(sourcePath, 'utf8')) as { habilidades: SourceSkill[] }
const seen = new Set<string>()
const rows = source.habilidades
  .map((skill) => {
    if (!CODE.test(skill.code)) throw new Error(`Código fora do padrão: ${skill.code}`)
    if (seen.has(skill.code)) throw new Error(`Código repetido: ${skill.code}`)
    seen.add(skill.code)
    const text = skill.text.replace(/\s+/g, ' ').trim()
    if (text.length < 3) throw new Error(`Texto vazio: ${skill.code}`)
    return [
      skill.code,
      text,
      skill.page,
      skill.source.includes('Computação') ? 'computacao' : 'bncc',
    ]
  })
  .sort((a, b) => String(a[0]).localeCompare(String(b[0])))

const body = rows.map((row) => `  ${JSON.stringify(row)},`).join('\n')
const output = `// Gerado por scripts/gen-bncc-catalog.ts a partir de docs/referencias/bncc-habilidades.json.
// Não edite à mão: rode \`bun run --cwd packages/core gen:bncc\`.
// [código, texto, página da fonte oficial, documento]
export const BNCC_CATALOG_ROWS: readonly (readonly [string, string, number, 'bncc' | 'computacao'])[] = [
${body}
]
`

if (process.argv.includes('--check')) {
  const current = readFileSync(targetPath, 'utf8')
  if (current !== output) {
    console.error(
      'catalog.generated.ts desatualizado: rode `bun run --cwd packages/core gen:bncc`.',
    )
    process.exit(1)
  }
  console.log(`catálogo da BNCC em dia (${rows.length} habilidades)`)
} else {
  writeFileSync(targetPath, output)
  console.log(`catálogo da BNCC gravado (${rows.length} habilidades)`)
}
