import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { MORADA_CATALOG } from '@sistemazero/core/morada'

/**
 * O `center` do encaixe é a BASE (01/12/2026). Até então a peça descontava metade da altura do
 * encaixe e afundava no móvel: o abajur de 27 cm aparecia só 5 cm acima da escrivaninha.
 */
test('a peça monta o que está em cima na base do encaixe, sem descer meia altura', () => {
  const source = readFileSync(new URL('../src/morada/piece.tsx', import.meta.url), 'utf8')
  expect(source).not.toMatch(/slot\.size\[1\]\s*\/\s*2/)
})

test('no catálogo, a base do encaixe da gaveta fica acima do chão (o center é a base)', () => {
  const desk = MORADA_CATALOG.pieces['moveis/mesas/escrivaninha_gaveteiro_azul']
  const drawer = desk?.slots.find((s) => s.id === 'slot_gaveta_1')
  if (!drawer) throw new Error('gaveta')
  // Se o center fosse o meio do volume, a gaveta começaria abaixo do chão.
  expect(drawer.center[1] - drawer.size[1] / 2).toBeLessThan(0)
  expect(drawer.center[1]).toBeGreaterThan(0)
})
