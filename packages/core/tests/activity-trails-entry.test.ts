import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

test('reconhecer a trilha no navegador não importa o motor de aulas das outras faixas', async () => {
  const result = await Bun.build({
    entrypoints: [fileURLToPath(new URL('../src/activity-games/trilhas.ts', import.meta.url))],
    target: 'browser',
    minify: true,
  })
  expect(result.success).toBe(true)
  expect(result.outputs).toHaveLength(1)
  // Os nomes e as paradas ocupam cerca de 56 KB. O guia inclui as regras de centenas de aulas.
  expect(result.outputs[0]!.size).toBeLessThan(96 * 1024)
})
