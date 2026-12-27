import { expect, test } from 'bun:test'
import { type FaiscaGameConfig, FaiscaGameConfigSchema } from '@sistemazero/core/activity-games'
import { FAISCA_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog'
import { FAISCA_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-avancado'
import { CONSTRUTOR_ANO_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-construtor-ano-avancado'
import { CONSTRUTOR_ANO_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-construtor-ano-basico'
import { CONSTRUTOR_ANO_INTERMEDIARIO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-construtor-ano-intermediario'
import { DECISOES_FINANCEIRAS } from '@sistemazero/core/activity-games/catalog-decisoes'
import { EXPLORADOR_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador'
import { EXPLORADOR_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-avancado'
import { EXPLORADOR_INTERMEDIARIO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-intermediario'
import { FAISCA_FINANCAS_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-financas'
import { FAISCA_INTERMEDIARIO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-intermediario'
import { PLANOS_FINANCEIROS } from '@sistemazero/core/activity-games/catalog-planejamento'
import { roteiroDaDemonstracao, roteiroNaRodada } from '../src/components/kids/jogos/demonstracoes'

type Jogo = Readonly<{ title: string; rounds: readonly Readonly<{ config: FaiscaGameConfig }>[] }>

const NIVEIS: Record<string, readonly Jogo[]> = {
  'Faísca, Matemática básico': FAISCA_BASICO_ACTIVITIES,
  'Faísca, Matemática intermediário': FAISCA_INTERMEDIARIO_ACTIVITIES,
  'Faísca, Matemática avançado': FAISCA_AVANCADO_ACTIVITIES,
  'Faísca, Finanças básico': FAISCA_FINANCAS_BASICO_ACTIVITIES,
  'Faísca, Finanças intermediário': PLANOS_FINANCEIROS,
  'Faísca, Finanças avançado': DECISOES_FINANCEIRAS,
  'Explorador básico': EXPLORADOR_BASICO_ACTIVITIES,
  'Explorador intermediário': EXPLORADOR_INTERMEDIARIO_ACTIVITIES,
  'Explorador avançado': EXPLORADOR_AVANCADO_ACTIVITIES,
  'Construtor básico': CONSTRUTOR_ANO_BASICO_ACTIVITIES,
  'Construtor intermediário': CONSTRUTOR_ANO_INTERMEDIARIO_ACTIVITIES,
  'Construtor avançado': CONSTRUTOR_ANO_AVANCADO_ACTIVITIES,
}
const DO_CONSTRUTOR = Object.entries(NIVEIS).filter(([nivel]) => nivel.startsWith('Construtor'))

/** O que muda o jogo, sem o cartão A–E da rodada. */
const jogada = (config: FaiscaGameConfig) => {
  const {
    card: _card,
    depois: _depois,
    cartas: _cartas,
    ...resto
  } = config as Record<string, unknown>
  return JSON.stringify(resto)
}

for (const [nivel, jogos] of Object.entries(NIVEIS))
  test(`${nivel}: toda abertura mostra uma jogada de um exemplo próprio`, () => {
    expect(jogos.length).toBeGreaterThan(0)
    for (const jogo of jogos) {
      const primeira = jogo.rounds[0]?.config
      if (!primeira) throw new Error(`${jogo.title}: sem rodada`)
      const roteiro = roteiroDaDemonstracao(primeira)
      if (!roteiro) throw new Error(`${jogo.title}: sem demonstração`)
      const lida = FaiscaGameConfigSchema.safeParse(roteiro.exemplo)
      if (!lida.success) throw new Error(`${jogo.title}: ${lida.error.message}`)
      // Uma jogada só: no máximo três toques, cada um com a sua fala curta.
      expect(roteiro.passos.length).toBeGreaterThan(0)
      expect(roteiro.passos.length, jogo.title).toBeLessThanOrEqual(3)
      for (const passo of roteiro.passos) expect(passo.fala.trim(), jogo.title).not.toBe('')
      // O exemplo nunca é uma rodada da criança: ele não dá a resposta.
      // (Nas decisões, a mãozinha só mostra a mesa: ela não decide pela criança.)
      if (primeira.mechanic !== 'decisoes')
        for (const { config } of jogo.rounds)
          expect(jogada(config) === jogada(roteiro.exemplo), jogo.title).toBe(false)
    }
  })

test('a balança tira um par por vez antes de repartir os cubos em quatro passos', () => {
  const jogo: FaiscaGameConfig = {
    mechanic: 'pesos',
    stage: 'objeto',
    hidden: 'saco',
    count: 2,
    leftCubes: 3,
    rightCubes: 11,
  }
  const roteiro = roteiroNaRodada(jogo)
  expect(roteiro?.passos).toHaveLength(4)
  expect(roteiro?.passos.slice(0, 3).map((p) => p.alvo)).toEqual(
    Array(3).fill('Tirar dos dois lados'),
  )
  expect(roteiro?.exemplo).toMatchObject({ leftCubes: 3, rightCubes: 7 })
  expect(jogo.rightCubes).toBe(11)
})

test('Construtor: o "Ver como" de cada rodada tem outro caso, que a jogada consegue fazer', () => {
  const quadros = new Set(
    DO_CONSTRUTOR.flatMap(([, jogos]) => jogos.flatMap((j) => j.rounds)).map(({ config }) =>
      material(config),
    ),
  )
  expect(quadros.size).toBe(126)
  for (const [nivel, jogos] of DO_CONSTRUTOR)
    for (const jogo of jogos)
      jogo.rounds.forEach(({ config }, i) => {
        const onde = `${nivel}, ${jogo.title}, rodada ${i + 1}`
        const roteiro = roteiroNaRodada(config)
        if (!roteiro?.passos.length) throw new Error(`${onde}: sem demonstração`)
        const lida = FaiscaGameConfigSchema.safeParse(roteiro.exemplo)
        if (!lida.success) throw new Error(`${onde}: ${lida.error.message}`)
        expect(roteiro.passos.length, onde).toBeLessThanOrEqual(3)
        expect({ onde, repete: quadros.has(material(roteiro.exemplo)) }).toEqual({
          onde,
          repete: false,
        })
      })
})
/** O material da rodada, sem os textos: é ele que não pode se repetir no exemplo. */
function material(config: FaiscaGameConfig) {
  if (config.mechanic === 'aula_con_ano') return JSON.stringify(config.quadro)
  const { plano: _plano, tema: _tema, ...resto } = config as Record<string, unknown>
  return JSON.stringify(resto)
}
