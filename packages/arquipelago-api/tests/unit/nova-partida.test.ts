import { expect, test } from 'bun:test'
import { type AventuraDasIlhas, criarSalvamentoInicial } from '@sistemazero/arquipelago-contracts'
import { ServicoDoJogo } from '../../src/application/servico-do-jogo'
import { RepositorioEmMemoria } from '../fakes/memoria'

const inicio = new Date('2026-12-30T15:04:36Z')
const antes = new Date(inicio.getTime() - 1)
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
    'Nova partida das ilhas em staging mantém revisão, demais dados e progresso novo de ' + publico,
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
      const normal = new ServicoDoJogo(repo, politica, () => antes)
      const teste = new ServicoDoJogo(
        repo,
        politica,
        () => inicio,
        undefined,
        undefined,
        undefined,
        inicio,
      )
      const lote = { ...base, aventura }
      await normal.gravarSalvamento(jogador, { revisaoBase: 0, salvamento: lote })
      const limpa = await teste.lerSalvamento(jogador)
      expect(limpa.revisao).toBe(1)
      expect(limpa.salvamento).toEqual(base)
      expect((await normal.lerSalvamento(jogador)).salvamento).toEqual(lote)
      const conflito = await teste.gravarSalvamento(jogador, { revisaoBase: 0, salvamento: lote })
      expect(conflito).toEqual({ ok: false, atual: limpa })
      const nova = { ...lote, aventura: { ...aventura, phase: 1, rides: 0, pets: [] } }
      expect((await teste.gravarSalvamento(jogador, { revisaoBase: 1, salvamento: nova })).ok).toBe(
        true,
      )
      expect((await teste.lerSalvamento(jogador)).salvamento).toEqual(nova)
    },
  )
}
