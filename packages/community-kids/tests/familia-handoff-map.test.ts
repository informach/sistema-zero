import { describe, expect, test } from 'bun:test'
import { familiaPathFor } from '../src/lib/familia-handoff'

// Os endereços antigos da área dos pais do Kids e o lugar deles no Família (proposta Família #32).
const UUID = 'A0000000-0000-4000-8000-000000000001'
describe('o mapa dos endereços antigos da área dos pais', () => {
  test('cada função que saiu do Kids tem o lugar no Família', () => {
    expect(familiaPathFor([])).toBe('/minha-familia')
    expect(familiaPathFor(['cursos'])).toBe('/aprender')
    expect(familiaPathFor(['cursos', 'vilao-em-aliado'])).toBe('/cursos/vilao-em-aliado')
    expect(familiaPathFor(['cursos', 'vilao-em-aliado', 'aulas', UUID])).toBe(
      `/cursos/vilao-em-aliado/aulas/${UUID.toLowerCase()}`,
    )
    expect(familiaPathFor(['certificados'])).toBe('/aprender/certificados')
    expect(familiaPathFor(['conta'])).toBe('/conta')
    expect(familiaPathFor(['conta', 'planos'])).toBe('/conta/compras')
    expect(familiaPathFor(['ajuda'])).toBe('/ajuda')
    expect(familiaPathFor(['ajuda', 'duvidas', UUID])).toBe(`/recados/${UUID.toLowerCase()}`)
    expect(familiaPathFor(['responsaveis', 'convite'])).toBe('/minha-familia/responsaveis/convite')
    expect(familiaPathFor(['recados'])).toBe('/minha-familia/recados')
    // Mesa da família, lote 3: duplas e oficinas moram em Fazer junto, e o cadastro no canônico.
    expect(familiaPathFor(['nova-crianca'])).toBe('/minha-familia/criancas/nova')
    expect(familiaPathFor(['duplas'])).toBe('/minha-familia/fazer-junto')
    expect(familiaPathFor(['oficinas'])).toBe('/minha-familia/fazer-junto')
  })

  test('o que não está na lista não vira destino', () => {
    for (const segments of [
      ['cursos', '../conta'],
      ['cursos', 'x', 'aulas', 'nao-e-uuid'],
      ['ajuda', 'duvidas', 'x'],
      ['conta', 'planos', 'troca'],
      ['qualquer'],
    ])
      expect(familiaPathFor(segments)).toBeNull()
  })
})
