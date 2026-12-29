import { describe, expect, test } from 'bun:test'
import { AULAS_CONSTRUTOR, AULAS_CONSTRUTOR_BASE } from '../src/activity-games/aulas-construtor'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { REVISAO_DO_CONSTRUTOR } from '../src/activity-games/explorador/construtor-revisao'
import { K1_AULAS } from '../src/activity-games/explorador/k1-aulas'
import { K2_AULAS } from '../src/activity-games/explorador/k2-aulas'
import { K3_AULAS } from '../src/activity-games/explorador/k3-aulas'
import { K4_AULAS } from '../src/activity-games/explorador/k4-aulas'
import { aulaDivisaoEtapas } from '../src/activity-games/explorador/k5'
import { K5_AULAS } from '../src/activity-games/explorador/k5-aulas'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'

/**
 * A revisão do "Faça você" do Construtor (22/12/2026): o curso é a base com a revisão por cima; a
 * base, que o Inventor e o Arquiteto leem, não muda.
 */
const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = AULAS_CONSTRUTOR[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: aula ${aula}, momento ${m}`)
  return item
}
const stateOf = (
  item: AulaFaiscaMomento,
  patch: Record<string, unknown>,
): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
const check = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )
const fala = (aula: number, m: 1 | 2, patch: Record<string, unknown>, esperada: string) => {
  const result = check(momento(aula, m), patch)
  expect(result.result).toBe('not_yet')
  expect(result.feedback).toBe(esperada)
}

const em = (...caixas: number[]) => caixas.map((caixa, peca) => ({ peca, caixa }))
const c = (forma: string, pintura: string) => ({ forma, pintura })
const deitados = Array.from({ length: 12 }, (_, k) => ({
  r: Math.floor(k / 3),
  c: (k % 3) * 2,
  o: 'h',
}))
const cheia1 = [0, 1, 2, 3, 4, 5, 6, 8, 9]
const cheia2 = Array.from({ length: 16 }, (_, k) => k).filter((k) => k !== 9)
const contra = [c('triangulo', 'liso'), c('triangulo', 'listrado'), c('circulo', 'liso')].concat(
  c('quadrado', 'listrado'),
)
const T1 = aulaDivisaoEtapas(1125, 7)
const T2 = aulaDivisaoEtapas(950, 6)

/** A jogada que vence cada momento (as mesmas dos testes da base, `aulas-construtor-k1..k5`). */
const VENCE: Record<string, Record<string, unknown>> = {
  '1-1': { casas: [2, 0, 1], registro: [430] },
  '1-2': { casas: [2, 0, 1] },
  '2-1': { chegou: 130, registro: [110] },
  '2-2': { chegou: 130, registro: [100] },
  '3-1': { marcados: [0, 1, 2], blocos: 7, parou: true, registro: [2], figura: 'circulo' },
  '3-2': { blocos: 10, parou: true, figura: 'quadrado' },
  '4-1': { corte: 6, metade: 'direita', cortes: [2, 4], terco: 2, registro: [6, 2, 4] },
  '4-2': { corte: 12, metade: 'direita', cortes: [4, 8], terco: 4, registro: [8] },
  '5-1': { fora: [2, 4, 3, 5], registro: [10, 5] },
  '5-2': { fora: [2, 6, 3, 7, 4, 8, 5, 9], registro: [4] },
  '6-1': { registro: [12, 24] },
  '6-2': { pecas: deitados, registro: [12] },
  '7-1': { passos: 12, registro: [3, 0], direcao: 0 },
  '7-2': { passos: 14, registro: [2] },
  '8-1': { tirou: true, registro: [35, 29] },
  '8-2': { tirou: true, registro: [36] },
  '9-1': { casas: cheia1, registro: [10, 9] },
  '9-2': { casas: cheia2, registro: [15] },
  '10-1': { caminho: 'RRRUU', registro: [4, 6, 10] },
  '10-2': { tocados: [0, 1, 2, 3], registro: [3, 6, 10, 15] },
  '11-1': { lugar: [1, 2, 0], registro: [4, 4] },
  '11-2': { lugar: [1, 2, 0], registro: [6] },
  '12-1': { leu: true, olhou: true, conclusao: 'listrado', desenho: 'listrado' },
  '12-2': { cartoes: contra, resposta: 'nao' },
  '13-1': { novas: 2, nova: true, tirado: 2, registro: [40, 240, 60, 180] },
  '13-2': { novas: 2, nova: true, tirado: 0, registro: [360] },
  '14-1': { regua: true, medida: 3, tocados: [1, 0, 2], registro: [6000, 60] },
  '14-2': { regua: true, medida: 3, tocados: [0, 1, 2], registro: [120] },
  '15-1': { postas: em(0, 1, 0, 1, 0, 1, 1), registro: [6, 7] },
  '15-2': { postas: em(0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 2), registro: [13] },
  '16-1': { regiao: 1, registro: [10, 8, 21] },
  '16-2': { regiao: 1, registro: [22] },
  '17-1': { tirados: [6, 6], registro: [10, 5, 16] },
  '17-2': { registro: [8, 5, 18] },
  '18-1': { caixas: [5, 5, 5, 5, 5, 5, 1, 0], registro: [1, 7] },
  '18-2': { caixas: [6, 6, 6, 6, 6, 6, 6, 5, 0], registro: [8] },
  '19-1': { trocas: [1, 1, 0, 0], registro: [0, 5, 2, 2, 4006] },
  '19-2': { trocas: [1, 1, 1, 0], registro: [1757, 3005] },
  '20-1': { corteLargura: 1, corteAltura: 2, registro: [null, 60, 100, null, 390] },
  '20-2': { corteLargura: 1, corteAltura: 0, registro: [300, 40, 60, 8, 408] },
  '21-1': { tiradas: T1, registro: [160, 5] },
  '21-2': { tiradas: T2, registro: [2] },
  '22-1': { registro: [6000, 350], pesos: [100, 100, 100, 50] },
  '22-2': { registro: [3000, 525], pesos: [100, 100, 100, 100, 100, 25] },
  '23-1': { andou: 6, registro: [15, 75] },
  '23-2': { andou: 10, registro: [90] },
  '24-1': {
    lista: [
      [2, 6],
      [3, 4],
    ],
    registro: [16, 14],
    escolha: 2,
  },
  '24-2': {
    lista: [
      [1, 24],
      [2, 12],
      [3, 8],
      [4, 6],
    ],
    registro: [50, 28, 22, 20],
    escolha: 3,
  },
  '25-1': { diagonais: [2, 3, 4, 5, 6, 7], registro: [7, 1260] },
  '25-2': { diagonais: [2, 3, 4, 5], registro: [900] },
}

describe('a revisão do Faça você do Construtor', () => {
  test('a base continua sendo os momentos de k1 a k5, que o Inventor e o Arquiteto leem', () => {
    const base = { ...K1_AULAS, ...K2_AULAS, ...K3_AULAS, ...K4_AULAS, ...K5_AULAS }
    expect(Object.keys(AULAS_CONSTRUTOR_BASE).map(Number)).toEqual(
      Array.from({ length: 25 }, (_, k) => k + 1),
    )
    for (const [aula, par] of Object.entries(base))
      expect(AULAS_CONSTRUTOR_BASE[Number(aula)]).toBe(par)
    // A revisão só mexe no curso: a base segue com o pedido antigo.
    expect(K1_AULAS[1]?.[0].prompt).toBe(
      'Forme o maior número com 0, 3 e 4. Siga o plano: comece pela centena.',
    )
    expect(momento(1, 1).prompt).toBe(
      'Monte o maior número com estes cartões. Comece pela centena.',
    )
  })

  test('a revisão só cobre aulas que existem e nunca troca a mecânica nem o momento', () => {
    for (const [aula, par] of Object.entries(REVISAO_DO_CONSTRUTOR)) {
      expect(AULAS_CONSTRUTOR_BASE[Number(aula)]).toBeDefined()
      for (const revisao of par) {
        expect(revisao?.config && 'mechanic' in revisao.config).toBeFalsy()
        expect(revisao?.config && 'momento' in revisao.config).toBeFalsy()
      }
    }
    for (const [aula, par] of Object.entries(AULAS_CONSTRUTOR))
      for (const [i, item] of par.entries()) {
        const antes = AULAS_CONSTRUTOR_BASE[Number(aula)]?.[i]
        expect(item.config.mechanic).toBe(antes?.config.mechanic as never)
        expect((item.config as { momento: number }).momento).toBe(i + 1)
      }
  })

  test('cada momento é válido, sem a solução para a criança, e a jogada certa da base passa', () => {
    for (const [aula, pair] of Object.entries(AULAS_CONSTRUTOR))
      for (const [index, item] of pair.entries()) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(evaluateFaiscaGame(config, solution, start).result).toBe('not_yet')
        expect(item.hints.length).toBeGreaterThanOrEqual(1)
        expect(item.hints.length).toBeLessThanOrEqual(2)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
        // O balão cabe em duas linhas num tablet de 1024 px.
        expect(item.prompt.length).toBeLessThanOrEqual(90)
        const vence = VENCE[`${aula}-${index + 1}`]
        expect(vence).toBeDefined()
        const result = check(item, vence ?? {})
        expect(result.result).toBe('passed')
        expect(result.feedback).toBe((item.solution as { explanation: string }).explanation)
        const definition = ActivityInteractionDefinitionSchema.parse({
          version: ACTIVITY_INTERACTION_VERSION,
          kind: 'faisca_game',
          prompt: item.prompt,
          hints: item.hints,
          config: item.config,
          solution: item.solution,
        })
        const learner = JSON.stringify(toLearnerActivityInteraction(definition))
        expect(learner).not.toContain('"solution"')
        for (const privado of ['explanation', 'porques', 'realce', 'erros', 'certo', 'outro'])
          expect(learner).not.toContain(`"${privado}"`)
      }
  })

  test('com falas por passo, a primeira é o pedido', () => {
    for (const par of Object.values(AULAS_CONSTRUTOR))
      for (const item of par) {
        const falas = (item.solution as { falas?: readonly string[] }).falas
        if (falas) expect(falas[0]).toBe(item.prompt)
      }
  })

  test('os retornos novos dizem o que olhar, sem a conta pronta nem o número que responde', () => {
    fala(
      1,
      1,
      { casas: [2, 0, 1], registro: [7] },
      'Somar os algarismos não forma o número. Cada cartão vale pela casa em que está.',
    )
    fala(
      1,
      1,
      { casas: [2, 0, 1], registro: [400] },
      'Confira: quanto vale cada cartão na casa em que ficou?',
    )
    fala(
      2,
      2,
      { chegou: 130, registro: [110] },
      'Esse era o outro caso. Olhe onde a sessão começa agora.',
    )
    fala(
      3,
      1,
      { marcados: [0, 1, 2], blocos: 7, parou: true, registro: [2], figura: 'estrela' },
      'A estrela abre o bloco. Conte a sobra a partir do começo do bloco.',
    )
    fala(
      3,
      2,
      { blocos: 10, parou: true, figura: 'estrela' },
      'A estrela abre um bloco novo. Sobra zero: o 30 ainda é do bloco de antes.',
    )
    fala(
      4,
      2,
      { corte: 12, metade: 'direita', cortes: [4, 8], terco: 4, registro: [4] },
      'Esse é um terço da barra toda. O terço é do que restou depois da metade.',
    )
    fala(6, 1, { registro: [12, 12] }, 'Essa é uma camada só. Olhe de frente e conte as camadas.')
    fala(6, 1, { registro: [12, 30] }, 'Veja de frente quantas camadas há e junte todas.')
    fala(
      8,
      1,
      { tirou: true, registro: [35, 28] },
      'Confira: a área toda menos os quadradinhos do pedaço.',
    )
    fala(9, 1, { casas: cheia1, registro: [10] }, 'Isso, 10 pares ao todo. Agora tire o proibido.')
    fala(
      12,
      1,
      { leu: true, olhou: true, conclusao: 'nao' },
      'Dá para saber, sim. A regra fala de todo triângulo.',
    )
    fala(
      12,
      2,
      { cartoes: contra, resposta: 'sim' },
      'Monte um listrado de outra forma e olhe a tabela: ele quebra a regra?',
    )
    fala(
      13,
      1,
      { novas: 2, registro: [40] },
      'Isso: 20% de 200 é 40. Quanto ficou depois do aumento?',
    )
    fala(
      13,
      2,
      { novas: 2, nova: true, tirado: 0, registro: [380] },
      'Os 25% são do novo valor, depois do aumento, não de 400.',
    )
    fala(
      14,
      2,
      { regua: true, medida: 3, tocados: [0, 1, 2], registro: [5] },
      'Primeiro os centímetros de verdade; depois, cada 100 cm é 1 m.',
    )
    fala(
      15,
      1,
      { postas: em(0, 1, 0, 1, 0, 1, 1), registro: [6, 8] },
      'Some a peça a mais às que já estavam.',
    )
    fala(16, 1, { regiao: 1, registro: [10, 8, 20] }, 'Some as três regiões: só A, o meio e só B.')
    fala(
      17,
      1,
      { tirados: [6, 6], registro: [10, 5, 15] },
      'Confira: as duas peças e mais os cubinhos soltos.',
    )
    fala(
      19,
      2,
      { trocas: [1, 1, 1, 0], registro: [1757, 509] },
      'Para conferir, some o resultado com o que foi tirado.',
    )
    fala(
      20,
      2,
      { corteLargura: 1, corteAltura: 0, registro: [300, 40, 60, 8, 308] },
      'Faltaram dois retângulos. Some as quatro áreas.',
    )
    fala(
      21,
      1,
      { tiradas: T1, registro: [16] },
      'Cada toque do meio são 10 grupos. Some os grupos das etapas.',
    )
    fala(
      24,
      1,
      {
        lista: [
          [2, 6],
          [3, 4],
        ],
        registro: [12],
      },
      '12 são os quadradinhos de dentro. O contorno é a volta: some os 4 lados.',
    )
    fala(
      25,
      1,
      { diagonais: [2, 3, 4, 5, 6, 7], registro: [7, 1620] },
      '1620 usa os 9 lados. Use os triângulos pintados: cada um tem 180°.',
    )
  })

  test('semAntecipar: as falas fixas deixam de dizer o número de uma lacuna vazia', () => {
    // As casas, momento 2: o número que não é o maior não diz qual cartão vai na dezena.
    fala(
      1,
      2,
      { casas: [2, 1, 0] },
      '504 não é o maior. A dezena vale mais que a unidade: compare os dois cartões que sobraram.',
    )
    // Guardar: as caixas cheias não dizem a conta que dá a sobra.
    fala(
      18,
      1,
      { caixas: [5, 5, 5, 5, 5, 5, 0, 0] },
      'Não cabe mais nenhuma caixa cheia. Quantas peças sobraram? Escreva no registro.',
    )
    // Produtos, momento 1: o corte errado não diz o corte certo.
    fala(
      20,
      1,
      { corteLargura: 0 },
      'Corte em dezenas e unidades: quantas dezenas inteiras cabem no 26?',
    )
    // Divisão: acabou de tirar, o registro pede os grupos sem dizer a sobra.
    fala(
      21,
      1,
      { tiradas: T1 },
      'Não cabe mais nenhum grupo de 7. Agora o registro: some os grupos de cada etapa.',
    )
  })

  test('a balança: só as caixas não diz quanto ficou do outro lado nem a conta de repartir', () => {
    fala(5, 1, { fora: [2, 4, 3, 5] }, 'Igual! Ficaram só as caixas. Complete: 12 − 2 é quanto?')
    fala(
      5,
      1,
      { fora: [2, 4, 3, 5], registro: [10] },
      'Isso: as duas caixas valem 10. Agora reparta entre as duas.',
    )
    fala(
      5,
      2,
      { fora: [2, 6, 3, 7, 4, 8, 5, 9] },
      'Igual! Só as caixas de um lado. Quanto vale cada caixa?',
    )
  })
})
