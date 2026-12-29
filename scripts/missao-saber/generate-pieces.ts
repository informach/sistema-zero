import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { createActivityPiecesManifestFiles } from '../../packages/core/src/activity-pieces/manifests'
import { formatMissaoSaberJson, repositoryRoot } from './files'

const check = process.argv.includes('--check')
const root = resolve(
  repositoryRoot,
  'docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber/pecas',
)
const outputs = createActivityPiecesManifestFiles()
for (const output of outputs) {
  const path = resolve(root, output.path)
  const expected = formatMissaoSaberJson(output.manifest, path)
  if (check) {
    if ((await readFile(path, 'utf8')) !== expected)
      throw new Error(`Manifesto de peças desatualizado: ${output.path}`)
  } else {
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, expected)
  }
}
console.log(
  `${check ? 'Conferidos' : 'Gerados'} ${outputs.length} manifestos: uma biblioteca e 15 atividades de peças.`,
)
