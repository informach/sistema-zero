import { expect, test } from 'bun:test'
import {
  atividadeDe,
  CHAVE_ATIVIDADE,
  conferirAtividades,
  definirAtividade,
  dentroDaArea,
  type MarcadorDeCenario,
  padraoAtividade,
  pontoAtivo,
} from '../src/v2'

const m: MarcadorDeCenario = {
  id: 'p1',
  nome: 'Praça',
  grupo: null,
  bloqueado: false,
  oculto: false,
  posicao: { x: 10, y: 0, z: 3 },
  giro: Math.PI / 2,
  noChao: true,
  objeto: null,
  propriedades: { cor: 'azul' },
}
test('documento preserva IDs, propriedades e objetivos v1 ao reabrir e remover', () => {
  const novo = definirAtividade(m, { ...padraoAtividade, tipo: 'sequencia', ordem: 3 })
  expect(atividadeDe(JSON.parse(JSON.stringify(novo)))?.ordem).toBe(3)
  expect(definirAtividade(novo, null)).toEqual(m)
  expect(atividadeDe(novo)?.tipo).toBe('sequencia')
  expect(atividadeDe({ ...m, propriedades: { 'molda.regra.v1': 'chegar' } })?.tipo).toBe('chegar')
  expect(() => atividadeDe({ ...m, propriedades: { [CHAVE_ATIVIDADE]: '{}' } })).toThrow()
})
test('área desenhada acompanha giro, deslocamento e concavidade', () => {
  const marco = definirAtividade(m, { ...padraoAtividade, tipo: 'area' })
  const p = pontoAtivo({
    ...marco,
    configuracao: {
      tipo: 'zona',
      forma: {
        tipo: 'poligono',
        altura: 2,
        pontos: [
          { x: 0, z: 0 },
          { x: 4, z: 0 },
          { x: 1, z: 1 },
          { x: 0, z: 4 },
        ],
      },
    },
  })!
  expect(dentroDaArea(p, { x: 10.2, z: 1 })).toBe(true)
  expect(dentroDaArea(p, { x: 12, z: 1 })).toBe(false)
})
test('diagnósticos de vínculos incompletos e alvo fora da grade', () => {
  const p = pontoAtivo(definirAtividade(m, padraoAtividade))!
  expect(
    conferirAtividades(
      [
        { ...p, tipo: 'portal' },
        { ...p, tipo: 'sequencia' },
        { ...p, tipo: 'placa', x: 10.5 },
        { ...p, tipo: 'bloco' },
      ],
      0.29,
    ),
  ).toHaveLength(3)
})
