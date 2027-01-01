import { expect, test } from 'bun:test'
import { reguaHud } from '../scripts/regua-patio'
import { alertas, aviso, lanche, nivelCuidado } from '../src/aventura/cuidados'
import { usaToque } from '../src/aventura/interface/aparelho'
import { focoCuidado } from '../src/aventura/interface/medidores'
import regua from '../src/aventura/interface/regua.json'

test('O HUD usa a régua Kids gerada nas sete faixas e em controles ampliados', async () => {
  expect(regua.css).toBe(await reguaHud())
  for (const faixa of [
    'faisca',
    'explorador',
    'construtor',
    'inventor',
    'arquiteto',
    'visionario',
    'realizador',
  ]) {
    expect(regua.css).toContain('[data-faixa="' + faixa + '"]')
  }
  expect(regua.css).toContain('data-sz-large-controls')
})
test('Notebook e desktop, inclusive com tela tátil, começam sem controles virtuais', () => {
  for (const agente of ['Windows NT 10.0', 'X11; Linux x86_64', 'CrOS', 'Macintosh']) {
    expect(usaToque('auto', agente, '', 10, true)).toBe(false)
  }
  expect(usaToque('auto', 'Macintosh', 'MacIntel', 0, false)).toBe(false)
  expect(usaToque('auto', '', '', 0, true)).toBe(false)
})
test('Celular e tablet, inclusive iPad em modo desktop ou tablet com mouse', () => {
  for (const agente of ['Android', 'iPad', 'iPhone']) {
    expect(usaToque('auto', agente, '', 5, false)).toBe(true)
  }
  expect(usaToque('auto', 'Macintosh', 'MacIntel', 5, false)).toBe(true)
  expect(usaToque('auto', '', '', 2, true)).toBe(true)
  expect(usaToque('pc', 'iPhone', '', 5, true)).toBe(false)
  expect(usaToque('toque', 'Windows NT', '', 0, false)).toBe(true)
})
test('O limiar real decide o alerta mesmo antes de arredondar', () => {
  expect([0, 20, 20.001, 20.49, 21, 100].map(nivelCuidado)).toEqual([0, 20, 21, 21, 21, 100])
  const ambos = alertas({ fome: 20, energia: 0, diversao: 20.01 })
  expect(ambos).toBe(3)
  expect(aviso(ambos)).toContain('fruta')
  expect(aviso(ambos & ~ambos)).toBe('')
  expect(aviso(ambos & ~1)).toContain('Sente')
  expect(aviso(4)).toContain('dançar')
})
test('Cada barra aponta para sua ação e a fruta respeita o teto dos três cuidados', () => {
  expect(['fome', 'energia', 'diversao', 'outro'].map(focoCuidado)).toEqual([
    'lanche',
    'descansoLivre',
    'dancaLivre',
    undefined,
  ])
  expect(lanche({ fome: 18, energia: 64, diversao: 92 })).toEqual({
    fome: 44,
    energia: 68,
    diversao: 93,
  })
  const cheio = { fome: 100, energia: 100, diversao: 100 }
  expect(lanche(cheio)).toEqual(cheio)
})
