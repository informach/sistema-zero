import { expect, test } from 'bun:test'
import {
  createFaiscaGameState,
  type FaiscaGameConfig,
  faiscaGameHasCheckButton,
} from '@sistemazero/core/activity-games'
import { FAISCA_BASICO_ACTIVITIES } from '../../core/src/activity-games/catalog'
import { FAISCA_AVANCADO_ACTIVITIES } from '../../core/src/activity-games/catalog-avancado'
import { EXPLORADOR_BASICO_ACTIVITIES } from '../../core/src/activity-games/catalog-explorador'
import { EXPLORADOR_AVANCADO_ACTIVITIES } from '../../core/src/activity-games/catalog-explorador-avancado'
import { EXPLORADOR_INTERMEDIARIO_ACTIVITIES } from '../../core/src/activity-games/catalog-explorador-intermediario'
import { FAISCA_FINANCAS_BASICO_ACTIVITIES } from '../../core/src/activity-games/catalog-financas'
import { FAISCA_INTERMEDIARIO_ACTIVITIES } from '../../core/src/activity-games/catalog-intermediario'
import { SEM_PEDIDOS } from '../src/components/activity-library/games/explorador/pedido-da-vez'
import {
  dicasDaParte,
  faltaNoJogo,
  palavraSolta,
  pedidoDaVez,
} from '../src/components/activity-library/games/faisca-fala'

type Atividades = typeof FAISCA_BASICO_ACTIVITIES
const config = (lista: Atividades, jogo: number, rodada: number) => {
  const item = lista.find(({ number }) => number === jogo)?.rounds[rodada - 1]
  if (!item) throw new Error('Rodada')
  return item.config
}
const estado = (jogo: FaiscaGameConfig, muda: object = {}, play: object = {}) => {
  const base = createFaiscaGameState(jogo)
  return { ...base, ...muda, play: { ...base.play, ...play } } as typeof base
}

test('uma ordem por vez: a segunda entra quando a primeira fica pronta', () => {
  const colar = config(FAISCA_AVANCADO_ACTIVITIES, 4, 2)
  expect(pedidoDaVez(colar, estado(colar))).toBeNull()
  const pintado = { filled: ['azul', 'vermelho', 'azul'] }
  expect(pedidoDaVez(colar, estado(colar, {}, pintado))?.pergunta).toContain('bandeira')
  const guardado = estado(colar, { found: [estado(colar, {}, pintado).play] }, pintado)
  expect(pedidoDaVez(colar, guardado)?.pergunta).toContain('invente outro')

  const elevador = config(FAISCA_AVANCADO_ACTIVITIES, 2, 1)
  const primeiro = estado(elevador, {}, { deltas: [1, 2] }).play
  expect(pedidoDaVez(elevador, estado(elevador))).toBeNull()
  expect(pedidoDaVez(elevador, estado(elevador, { found: [primeiro] }))?.pergunta).toBe(
    'Agora faça ele chegar com cinco de outro jeito.',
  )

  const fitas = config(FAISCA_INTERMEDIARIO_ACTIVITIES, 8, 1)
  expect(pedidoDaVez(fitas, estado(fitas, {}, { filled: [6, 2] }))).toBeNull()
  expect(pedidoDaVez(fitas, estado(fitas, {}, { filled: [6, 3] }))).toEqual({
    feita: 'Cubra as duas fitas com blocos.',
    pergunta: 'Quantos blocos grandes couberam?',
  })

  const cobras = config(FAISCA_BASICO_ACTIVITIES, 8, 3)
  expect(pedidoDaVez(cobras, estado(cobras, {}, { bigger: 'laranja' }))).toBeNull()
  expect(
    pedidoDaVez(cobras, estado(cobras, {}, { bigger: 'laranja', offsets: [0, 0] }))?.pergunta,
  ).toBe('Quantos blocos a maior tem a mais?')

  const saquinho = config(FAISCA_BASICO_ACTIVITIES, 11, 1)
  expect(pedidoDaVez(saquinho, estado(saquinho))).toBeNull()
  expect(pedidoDaVez(saquinho, estado(saquinho, {}, { answers: ['certeza', null] }))).toEqual({
    feita: 'Vai sair estrela? Com certeza.',
    pergunta: 'E lua? Vai sair lua?',
  })
})

test('a placa do Zappy: a opinião fica escrita, e ele acerta em três das seis', () => {
  const placas = FAISCA_AVANCADO_ACTIVITIES.flatMap(({ rounds }) =>
    rounds.filter(({ config: jogo }) => 'claim' in jogo && jogo.claim),
  )
  expect(placas).toHaveLength(6)
  for (const { prompt, config: jogo } of placas) {
    expect(prompt).toEndWith('Está certo?')
    expect(pedidoDaVez(jogo, estado(jogo))).toBeNull()
    const depois = pedidoDaVez(jogo, estado(jogo, { verdict: 'errado' }))
    expect(depois?.feita).toEndWith('Você disse: não está certo.')
    expect(depois?.pergunta).toBeTruthy()
  }
  const acertou = placas.filter(({ solution }) => solution.explanation.includes('Eu acertei'))
  expect(acertou).toHaveLength(3)
})

test('o Conferir diz o que falta em todo jogo da Faísca, com frase inteira', () => {
  for (const { rounds } of [
    ...FAISCA_BASICO_ACTIVITIES,
    ...FAISCA_INTERMEDIARIO_ACTIVITIES,
    ...FAISCA_AVANCADO_ACTIVITIES,
    ...FAISCA_FINANCAS_BASICO_ACTIVITIES,
  ])
    for (const { config: jogo } of rounds)
      expect(faltaNoJogo(jogo, estado(jogo))).toMatch(/^[A-Z].{12,}\.$/)
  expect(['bola', '3', '10.'].every(palavraSolta)).toBe(true)
  expect(['Um par!', 'Cinco pessoas.'].some(palavraSolta)).toBe(false)
})

test('o Conferir do Explorador diz o nome do que falta em todas as rodadas', () => {
  const semNome: string[] = []
  for (const { number, rounds } of [
    ...EXPLORADOR_BASICO_ACTIVITIES,
    ...EXPLORADOR_INTERMEDIARIO_ACTIVITIES,
    ...EXPLORADOR_AVANCADO_ACTIVITIES,
  ])
    for (const { config: jogo } of rounds)
      if (!jogo.card && faiscaGameHasCheckButton(jogo)) {
        const falta = faltaNoJogo(jogo, estado(jogo))
        if (!/^Falta .{10,}[.?]$/.test(falta) || falta === 'Falta mexer no jogo.')
          semNome.push(`${jogo.mechanic} ${number}: ${falta}`)
      }
  expect(semNome).toEqual([])
})

test('a segunda pergunta do Explorador tem dica própria, e as aulas seguem com a lista inteira', () => {
  const nada = SEM_PEDIDOS
  const parte = { ...nada, parte: 'E agora?' }
  const porque = { ...parte, porque: 'Por quê?' }
  const placa = config(EXPLORADOR_AVANCADO_ACTIVITIES, 3, 1)
  // Duas dicas e um porquê no fim: a primeira serve até ele.
  expect(dicasDaParte(placa, ['a', 'b'], nada)).toEqual(['a'])
  expect(dicasDaParte(placa, ['a', 'b'], parte)).toEqual(['a'])
  expect(dicasDaParte(placa, ['a', 'b'], porque)).toEqual(['b'])
  expect(dicasDaParte(placa, ['a', 'b', 'c'], parte)).toEqual(['b'])
  const palitos = config(EXPLORADOR_BASICO_ACTIVITIES, 12, 2)
  expect(dicasDaParte(palitos, ['a', 'b'], nada)).toEqual(['a'])
  expect(dicasDaParte(palitos, ['a', 'b'], parte)).toEqual(['b'])
  expect(dicasDaParte(palitos, ['a'], parte)).toEqual(['a'])
  const ano = config(EXPLORADOR_BASICO_ACTIVITIES, 22, 2)
  expect(dicasDaParte(ano, ['a', 'b'], parte)).toEqual(['a', 'b'])
  // Todo porquê das rodadas de 1 a 18 tem a dica dele.
  for (const { number, rounds } of EXPLORADOR_AVANCADO_ACTIVITIES)
    for (const { config: jogo, hints } of rounds)
      if (number <= 18 && 'porque' in jogo && jogo.porque) {
        expect(hints.length).toBeGreaterThan(1)
        expect(new Set(hints).size).toBe(hints.length)
      }
})
