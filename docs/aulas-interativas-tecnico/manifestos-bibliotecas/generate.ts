import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createMissaoSaberManifestFiles } from '../../../packages/core/src/activity-manifests/pilot'
import { destinoDaMissaoSaber, MATERIAL_COMUM } from '../../../scripts/missao-saber/destinos'

const check = process.argv.includes('--check')
const biome = fileURLToPath(
  new URL('../../../node_modules/@biomejs/biome/bin/biome', import.meta.url),
)
for (const file of createMissaoSaberManifestFiles()) {
  const target = destinoDaMissaoSaber(MATERIAL_COMUM, file.path)
  const formatted = Bun.spawnSync(
    [process.execPath, biome, 'format', '--stdin-file-path', target],
    {
      stdin: new TextEncoder().encode(`${JSON.stringify(file.manifest, null, 2)}\n`),
      stdout: 'pipe',
      stderr: 'pipe',
    },
  )
  if (formatted.exitCode !== 0)
    throw new Error(
      `Não foi possível formatar ${file.path}: ${new TextDecoder().decode(formatted.stderr)}`,
    )
  const text = new TextDecoder().decode(formatted.stdout)
  if (check) {
    const current = await readFile(target, 'utf8').catch(() => null)
    if (current !== text)
      throw new Error(`Manifesto desatualizado: ${file.path}. Rode gen:activity-manifests no Core.`)
  } else {
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, text)
  }
}
console.log(
  check
    ? 'Os 12 manifestos correspondem ao catálogo e aos schemas atuais.'
    : 'Gerados 3 manifestos de biblioteca e 9 manifestos de atividade.',
)
