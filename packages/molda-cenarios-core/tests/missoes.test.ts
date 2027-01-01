import { expect, test } from 'bun:test'
import {
  catalogoMissoes,
  criarMissoes,
  definirAtividade,
  definirMissao,
  type MarcadorDeCenario,
  type Missao,
  missaoDe,
  padraoAtividade,
  resolverMissao,
  vinculos,
} from '../src/v2'

const base: MarcadorDeCenario = {
  id: 'a',
  nome: 'Praça',
  grupo: null,
  bloqueado: false,
  oculto: false,
  posicao: { x: 0, y: 0, z: 0 },
  giro: 0,
  noChao: true,
  objeto: null,
}
const pontos = ['a', 'b', 'c', 'recuo', 'd'].map((id) =>
  definirAtividade({ ...base, id }, padraoAtividade),
)
const m: Missao = {
  nome: 'Sol',
  premio: 'Estrela',
  obrigatoria: false,
  etapas: [
    { texto: 'Comece', alvos: ['a', 'b'], todos: false },
    { texto: 'Complete', alvos: ['c', 'd'], todos: true },
  ],
  variantes: [],
}
const lista = (d = m) => [...pontos, definirMissao({ ...base, id: 'missao' }, d)]
test('alternativa, paralelo, evento inválido, retomada e prêmio único', () => {
  const t = criarMissoes('j', lista())
  t.registrar('c', 'usar')
  t.registrar('a', 'chegar')
  expect(t.estado()[0]?.passo).toBe(0)
  t.registrar('b', 'usar')
  t.registrar('c', 'usar')
  t.registrar('c', 'usar')
  const r = criarMissoes('j', lista(), { progresso: t.salvar() })
  expect(r.estado()[0]?.pendentes).toEqual(['d'])
  expect(r.registrar('d', 'usar')).toEqual([{ id: 'missao', premio: 'Estrela' }])
  expect(r.registrar('d', 'usar')).toEqual([])
  r.reiniciar()
  r.registrar('a', 'usar')
  r.registrar('c', 'usar')
  expect(r.registrar('d', 'usar')).toEqual([])
  expect(r.estado()[0]?.conquistada).toBe(true)
  expect(() => criarMissoes('outro', lista(), { progresso: t.salvar() })).toThrow()
})
test('sete faixas explícitas, recuo só nas três últimas, sem faixa presumida', () => {
  const variantes = [
    'Faísca',
    'Explorador',
    'Construtor',
    'Inventor',
    'Arquiteto',
    'Visionário',
    'Realizador',
  ].map((modo, i) => ({ modo, etapas: [i >= 4 ? { alvos: ['recuo'] } : null] }))
  const d = { ...m, variantes, obrigatoria: true }
  expect(vinculos(d, 'recuo').map((v) => v.modo)).toEqual(['Arquiteto', 'Visionário', 'Realizador'])
  expect(() => criarMissoes('j', lista(d))).toThrow()
  for (const { modo } of variantes) {
    const t = criarMissoes('j', lista(d), { modo })
    expect(t.estado()[0]?.modo).toBe(modo)
    t.registrar(t.estado()[0]!.pendentes[0]!, 'usar')
    expect(t.estado()[0]?.passo).toBe(1)
  }
  expect(resolverMissao(m, 'Livre').modo).toBe('')
})
test('detectar órfãos, repetições, conflitos e rejeitar progresso adulterado', () => {
  expect(() => catalogoMissoes(lista().slice(1))).toThrow()
  const v = { modo: 'Extra', etapas: [{ alvos: ['d'] }] }
  expect(() => catalogoMissoes(lista({ ...m, variantes: [v] }))).toThrow()
  expect(() => lista({ ...m, variantes: [v, v] })).toThrow()
  const salvo = JSON.parse(criarMissoes('j', lista()).salvar())
  expect(() =>
    criarMissoes('j', lista(), { progresso: JSON.stringify({ ...salvo, historico: ['d'] }) }),
  ).toThrow()
})
test('herança de instrução e substituição de referência não alteram o original', () => {
  const d = {
    ...m,
    variantes: Array.from({ length: 12 }, (_, i) => ({
      modo: `Modo${i}`,
      etapas: [{ texto: '🌼'.repeat(60) }],
    })),
  }
  const p = definirMissao(pontos[0]!, d)
  expect(missaoDe(JSON.parse(JSON.stringify(p)))).toEqual(d)
  expect(definirMissao(p, null)).toEqual(pontos[0]!)
  expect(resolverMissao(d, 'Modo2').etapas[0]?.alvos).toEqual(['a', 'b'])
})
test('alterar o recuo reinicia só a missão afetada e mantém a conquista ao trocar de modo', () => {
  const marcos = lista({ ...m, variantes: [{ modo: 'Curto', etapas: [{ alvos: ['recuo'] }] }] })
  const t = criarMissoes('j', marcos)
  for (const k of ['a', 'c', 'd']) t.registrar(k, 'usar')
  const r = criarMissoes('j', marcos, { modo: 'Curto', progresso: t.salvar() })
  expect(r.reiniciadas).toEqual(['Sol'])
  expect(r.estado()[0]?.conquistada).toBe(true)
  expect(r.visivel('a')).toBe(false)
  expect(r.aceita('c')).toBe(false)
  for (const k of ['recuo', 'c', 'd']) expect(r.registrar(k, 'usar')).toEqual([])
})
test('ramo curto omite uma etapa, exige ao menos uma e recalcula os vínculos', () => {
  const d = { ...m, variantes: [{ modo: 'Curto', etapas: [{ omitir: true }] }] }
  expect(vinculos(d, 'a')).toEqual([{ modo: '', passo: 1 }])
  expect(criarMissoes('j', lista(d), { modo: 'Curto' }).estado()[0]?.total).toBe(1)
  d.variantes[0]!.etapas.push({ omitir: true })
  expect(() => lista(d)).toThrow()
})
