/** Contraprova no runner: o clamp anterior ainda perdia formas menores que a precisão. */
import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

if (process.env.GITHUB_ACTIONS !== 'true') throw Error('Executar no GitHub Actions.')
const path = 'packages/pinta/src/export/spriteHitbox.ts'
const previousRef = 'f17ff7cce31e1427755949d848423a37a471225d'
const current = readFileSync(path)
try {
  const previous = execFileSync('git', ['show', `${previousRef}:${path}`])
  writeFileSync(path, previous)
  const result = spawnSync(
    process.execPath,
    [
      '--no-env-file',
      'test',
      './packages/pinta/src/export/spriteHitbox.test.ts',
      '-t',
      'formas minúsculas',
    ],
    { encoding: 'utf8' },
  )
  const output = `${result.stdout}\n${result.stderr}`
  if (
    result.status !== 1 ||
    !output.includes('(fail)') ||
    !output.includes('formas minúsculas')
  )
    throw Error(`A contraprova não reproduziu a falha esperada: ${output}`)
  console.log('Contraprova confirmada: a fonte anterior perde a caixa da forma minúscula.')
} finally {
  writeFileSync(path, current)
}
