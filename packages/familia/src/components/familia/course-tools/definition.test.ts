import { expect, test } from 'bun:test'
import { adapt, questions } from './definition'
import { games } from './material'

test('Os textos de todas as perguntas e devolutivas acompanham a criança selecionada', () => {
  const all = JSON.stringify([games, questions])
  const feminine = adapt(all, 'Lara', true, 6)
  const masculine = adapt(all, 'Davi', false, 6)
  expect(feminine).not.toMatch(
    /\b(Theo|Ele|ele|dele|filho|sozinho|bravo)\b|\bo Lara|do sua|do Lara/,
  )
  expect(masculine).not.toContain('Theo')
  expect(adapt('do seu filho', 'Lara', true, 6)).toBe('da sua filha')
  expect(adapt('Passar pro meu filho', 'Lara', true, 6)).toBe('Passar pra minha filha')
  expect(adapt('Como o Theo fez?', 'Lara', true, 6)).toBe('Como a Lara fez?')
})
