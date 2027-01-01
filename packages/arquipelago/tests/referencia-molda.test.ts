import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

test('a referência administrativa corresponde à montagem e aos objetivos do jogo', async () => {
  const exec = Bun.spawn([process.execPath, 'scripts/referencia-molda.ts', '--check'], {
    cwd: new URL('..', import.meta.url).pathname,
    stdout: 'inherit',
    stderr: 'inherit',
  })
  expect(await exec.exited).toBe(0)
}, 30000)
test('a leitura da malha é a mesma na oficina e no worker isolado', () => {
  const fonte = (caminho: string) =>
    readFileSync(new URL(caminho, import.meta.url), 'utf8')
      .split('export async function preparar(')[0]!
      .trim()
  expect(fonte('../src/aventura/recursos/decodificar.ts')).toBe(
    fonte('../../molda-cenarios-motor/src/malha-compacta.ts'),
  )
})
