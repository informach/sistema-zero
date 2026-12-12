import { readdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { isLearningManifest } from '../../../../packages/core/src/learning'

const common = resolve(import.meta.dir, '..'),
  root = resolve(common, '../../..')
const catalog = JSON.parse(await readFile(resolve(common, 'catalogo-cursos.json'), 'utf8'))
let lessons = 0,
  videos = 0
const errors = []
for (const c of catalog) {
  const dir = c.band === 'pais' ? resolve(root, c.pasta) : resolve(root, c.pasta, 'aulas')
  for (const f of await readdir(dir)) {
    if (!f.endsWith('.manifesto.json')) continue
    const m = JSON.parse(await readFile(resolve(dir, f), 'utf8'))
    if (!isLearningManifest(m))
      errors.push({ file: resolve(dir, f), error: 'Manifesto V5 inválido.' })
    lessons++
    videos += m.blocks.filter((b: Record<string, unknown>) => 'plannedVideo' in b).length
  }
}
await writeFile(
  resolve(common, 'pesquisa/validacao-cursos.json'),
  JSON.stringify({ lessons, videos, errors }, null, 2),
)
console.log(
  JSON.stringify({ lessons, videos, errors: errors.length, examples: errors.slice(0, 2) }),
)
if (errors.length) process.exit(1)
