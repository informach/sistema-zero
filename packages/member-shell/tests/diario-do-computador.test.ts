import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { temDiario } from '../src/components/simulador/diario'

const PAINEL = { tipo: 'momentos', itens: [] } as unknown as Parameters<
  typeof temDiario
>[0]['panel']

test('o Diário aparece do Inventor em diante e, no Realizador, só onde há o que testar', () => {
  expect(AGE_BANDS.filter((band) => temDiario({ band }))).toEqual([
    'inventor',
    'arquiteto',
    'visionario',
  ])
  expect(AGE_BANDS.filter((band) => temDiario({ band, panel: PAINEL }))).toEqual([
    'inventor',
    'arquiteto',
    'visionario',
    'realizador',
  ])
})

// O DOM vive só no processo filho, para o resto da suíte ficar com o fetch do Bun.
test('escrever, fechar e abrir de novo passa em um DOM isolado', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      resolve(import.meta.dirname, 'fixtures/diario-do-computador-dom.fixture.tsx'),
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 30_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    const output = `${out}${err}`.slice(-8_000)
    expect(code, output).toBe(0)
    expect(output).toMatch(/\b4 pass\b/)
  } finally {
    clearTimeout(timer)
  }
}, 35_000)
