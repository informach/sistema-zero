import { expect, test } from 'bun:test'
import { type AventuraDasIlhas, criarSalvamentoInicial } from '@sistemazero/arquipelago-contracts'
import { ServicoDoJogo } from '../../src/application/servico-do-jogo'
import { RepositorioEmMemoria } from '../fakes/memoria'

const antes = new Date('2025-01-01T00:00:00Z')
const depois = new Date('2027-01-01T00:00:00Z')
const politica = {
  modo: 'aberto' as const,
  publicos: new Set(['kids' as const, 'adulto' as const]),
  lista: new Set<string>(),
}
const casa = {
  obra: {
    paredes: [],
    aberturas: [],
    pisos: [],
    objetos: [],
    cercas: [],
    caminhos: [],
    canteiros: [],
    moveis: [],
  },
  decor: [],
  roof: 0,
}
const aventura: AventuraDasIlhas = {
  phase: 6,
  houses: [casa, casa],
  pos: null,
  found: [],
  pets: [1],
  farm: 0,
  fruit: 0,
  rides: 4,
  dirs: [0, 0],
  weather: false,
  mark: 0,
  mode: '',
  signal: false,
}
for (const publico of ['kids', 'adulto'] as const) {
  test(
    'As ilhas conservam a aventura antiga ao abrir e resolver um conflito de ' + publico,
    async () => {
      const repo = new RepositorioEmMemoria()
      const jogador = {
        publico,
        id: '11111111-1111-4111-8111-111111111111',
        contaId: publico === 'kids' ? '22222222-2222-4222-8222-222222222222' : null,
        equipe: false,
        somenteLeitura: false,
      }
      const base = criarSalvamentoInicial(antes)
      const antigo = new ServicoDoJogo(repo, politica, () => antes)
      const atual = new ServicoDoJogo(repo, politica, () => depois)
      const lote = { ...base, aventura }
      await antigo.gravarSalvamento(jogador, { revisaoBase: 0, salvamento: lote })

      const salvo = await atual.lerSalvamento(jogador)
      expect(salvo.revisao).toBe(1)
      expect(salvo.salvamento).toEqual(lote)
      const conflito = await atual.gravarSalvamento(jogador, { revisaoBase: 0, salvamento: base })
      expect(conflito).toEqual({ ok: false, atual: salvo })

      const nova = { ...lote, aventura: { ...aventura, rides: aventura.rides + 1 } }
      const resultado = await atual.gravarSalvamento(jogador, { revisaoBase: 1, salvamento: nova })
      expect(resultado.ok).toBe(true)
      const relido = await atual.lerSalvamento(jogador)
      expect(relido.revisao).toBe(2)
      expect(relido.salvamento).toEqual(nova)
    },
  )
}

test('as entregas permanecem no salvamento validado da API e respeitam a revisão', async () => {
  const repo = new RepositorioEmMemoria()
  const api = new ServicoDoJogo(repo, politica, () => depois)
  const perfil = {
    publico: 'kids' as const,
    id: '11111111-1111-4111-8111-111111111111',
    contaId: '22222222-2222-4222-8222-222222222222',
    equipe: false,
    somenteLeitura: false,
  }
  const inicial = { ...criarSalvamentoInicial(antes), aventura }
  await api.gravarSalvamento(perfil, { revisaoBase: 0, salvamento: inicial })
  const tentativa = {
    faixa: 'faisca' as const,
    placas: [
      [0, 1, 1],
      [1, 1, 1],
    ] as [[number, number, number], [number, number, number]],
  }
  const dados = {
    ...inicial,
    aventura: {
      ...aventura,
      correspondencia: {
        versao: 1 as const,
        vento: { primeira: tentativa, entrega: tentativa },
      },
    },
  }
  expect((await api.gravarSalvamento(perfil, { revisaoBase: 1, salvamento: dados })).ok).toBeTrue()
  expect(
    (await api.gravarSalvamento(perfil, { revisaoBase: 1, salvamento: inicial })).ok,
  ).toBeFalse()
  const guardado = await api.lerSalvamento(perfil)
  expect(guardado.salvamento?.aventura?.correspondencia).toEqual(dados.aventura.correspondencia)
  expect(guardado.revisao).toBe(2)
})
