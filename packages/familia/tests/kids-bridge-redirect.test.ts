import { describe, expect, test } from 'bun:test'
import { bridgeTarget } from '../src/lib/kids-bridge-redirect'

// A ponte antiga `/kids/pais/...` leva ao lugar novo no próprio Família (#32).
describe('links antigos da ponte para o Kids', () => {
  test('cada destino antigo tem o lugar no Família', () => {
    expect(bridgeTarget(['pais', 'cursos'])).toBe('/aprender')
    expect(bridgeTarget(['pais', 'cursos', 'vilao'])).toBe('/cursos/vilao')
    expect(bridgeTarget(['pais', 'cursos', 'vilao', 'aulas', 'a1'])).toBe('/cursos/vilao/aulas/a1')
    expect(bridgeTarget(['pais', 'conta'])).toBe('/conta')
    expect(bridgeTarget(['pais', 'conta', 'planos'])).toBe('/conta/compras')
    expect(bridgeTarget(['outra', 'coisa'])).toBe('/')
    expect(bridgeTarget(['pais', 'cursos', '../x'])).toBe('/aprender')
  })
})
