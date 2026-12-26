import { describe, expect, test } from 'bun:test'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { EXPLORADOR_V3_ACTIVITIES } from '../src/activity-games/catalog-explorador-v3'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  exploradorMetadeArea,
  exploradorPracaAlbum,
  exploradorPracaNumeros,
  exploradorPracaValores,
  exploradorToquesTempo,
  exploradorTriploPotes,
} from '../src/activity-games/explorador/v3'
import { EXPLORADOR_AVANCADO_STOPS } from '../src/activity-games/explorador-avancado'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import {
  mecanicasDaParada,
  passosDasRodadas,
  rodadaAntiga,
} from './fixtures/explorador-rodadas-antigas'

const at = (number: number, index: number): FaiscaCatalogRound => {
  const item = EXPLORADOR_V3_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}
const stateOf = (
  item: FaiscaCatalogRound,
  patch: Record<string, unknown>,
  extra: Partial<ActivityFaiscaGameState> = {},
): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay, ...extra }
}
const check = (item: FaiscaCatalogRound, patch: Record<string, unknown>) =>
  evaluateFaiscaGame(item.config, item.solution, stateOf(item, patch))
const decides = (
  item: FaiscaCatalogRound,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const invalid = (item: FaiscaCatalogRound, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
const explanation = (item: FaiscaCatalogRound) =>
  (item.solution as Readonly<{ explanation: string }>).explanation

/** O cartão: a certa passa; uma errada devolve o porquê (e convida a testar). */
function expectCard(item: FaiscaCatalogRound, right: number, wrong: number, reason: string) {
  const start = createFaiscaGameState(item.config)
  expect(evaluateFaiscaGame(item.config, item.solution, { ...start, choice: right })).toMatchObject(
    { result: 'passed', feedback: explanation(item) },
  )
  expect(evaluateFaiscaGame(item.config, item.solution, { ...start, choice: wrong })).toMatchObject(
    {
      result: 'not_yet',
      feedback: `${reason} Quer testar no brinquedo?`,
      marks: [`opcao-${wrong}`],
    },
  )
  expect(
    evaluateFaiscaGame(item.config, item.solution, { ...start, choice: wrong, tested: true }),
  ).toMatchObject({ result: 'not_yet', feedback: reason })
  expect(faiscaGameHasCheckButton(item.config)).toBe(false)
}

describe('catálogo do Explorador Avançado, acampamento 3', () => {
  test('V09–V12, três rodadas, com a parada da trilha e o cartão na terceira', () => {
    expect(EXPLORADOR_V3_ACTIVITIES.map((item) => item.number)).toEqual([9, 10, 11, 12])
    expect(new Set(EXPLORADOR_V3_ACTIVITIES.map((item) => item.slug)).size).toBe(
      EXPLORADOR_V3_ACTIVITIES.length,
    )
    for (const activity of EXPLORADOR_V3_ACTIVITIES) {
      const stop = EXPLORADOR_AVANCADO_STOPS.find((item) => item.number === activity.number)
      expect(activity.title).toBe(stop?.title ?? '')
      expect(activity.island).toBe(3)
      expect(activity.skill).toBe(stop?.skill ?? '')
      expect(activity.home).toBe(stop?.home ?? '')
      expect(mecanicasDaParada(activity.rounds, stop?.mechanic)).toBe(true)
      expect(passosDasRodadas(activity.rounds)).toEqual(['objeto', 'desenho', 'brinquedo'])
      expect(activity.rounds[2].config.card).toBeDefined()
      expect(activity.rounds[0].config.card).toBeUndefined()
      expect(activity.rounds[1].config.card).toBeUndefined()
      for (const item of activity.rounds) {
        expect(item.prompt.length).toBeGreaterThan(0)
        expect(item.prompt.length).toBeLessThanOrEqual(110)
        expect([1, 2, 3]).toContain(item.hints.length)
      }
    }
  })

  test('cada rodada é válida, sem erro editorial, e o começo não conta como resposta', () => {
    for (const activity of EXPLORADOR_V3_ACTIVITIES)
      for (const item of activity.rounds) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        const learner = JSON.stringify(
          toLearnerActivityInteraction(
            ActivityInteractionDefinitionSchema.parse({
              version: ACTIVITY_INTERACTION_VERSION,
              kind: 'faisca_game',
              prompt: item.prompt,
              hints: item.hints,
              config: item.config,
              solution: item.solution,
            }),
          ),
        )
        expect(learner).not.toContain('"solution"')
        expect(learner).not.toContain('explanation')
        expect(learner).not.toContain('whys')
        expect(learner).not.toContain('agree')
        expect(learner).not.toContain('falas')
      }
  })

  test('o cartão que não bate com o brinquedo é recusado', () => {
    for (const activity of EXPLORADOR_V3_ACTIVITIES) {
      const card = activity.rounds[2]
      if (card.config.mechanic === 'aula_exp_ano') continue
      const solution = card.solution as unknown as { card: { answer: number; reasons: string[] } }
      expect(solution.card.reasons).toHaveLength(5)
      const wrong = {
        ...card.solution,
        card: { answer: (solution.card.answer + 1) % 5, reasons: ['a', 'b', 'c', 'd', 'e'] },
      }
      expect(faiscaGameSolutionIssue(card.config, wrong as never)).toBe(
        'A alternativa certa do cartão não corresponde ao brinquedo.',
      )
    }
  })
})

describe('V09 O triplo e a troca', () => {
  test('a conta dos potes: só fica igual quando a Debinha tem o que passa', () => {
    expect(exploradorTriploPotes(4, 5)).toEqual({ antes: [4, 12], depois: [9, 7], iguais: false })
    expect(exploradorTriploPotes(5, 5).iguais).toBe(true)
    expect(exploradorTriploPotes(1, 5).depois).toBeNull()
  })

  test('R1 contraexemplo: “Vale sempre” devolve o engano; o caso que não dá e depois o 5', () => {
    const item = at(9, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    expect(JSON.stringify(item.config)).toContain('passar 5 sempre deixa iguais.')
    // A placa primeiro.
    expect(check(item, {})).toMatchObject({
      result: 'not_yet',
      feedback: 'Primeiro diga: vale sempre ou não vale?',
    })
    expect(decides(item, {}, { veredito: 'certo' })).toBe(true)
    expect(decides(item, {}, { veredito: 'errado' })).toBe(false)
    expect(check(item, { veredito: 'certo', n: 4 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Será? Ponha 4 no pote da Debinha e passe 5.',
    })
    expect(check(item, { veredito: 'errado' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Primeiro ache um caso em que não fica igual.',
    })
    // 4 e 12: passando 5, 9 e 7 (a diferença pisca); vai para os achados e decide.
    const caso4 = { veredito: 'certo', n: 4, passou: true, achados: ['4'] }
    expect(decides(item, { veredito: 'certo', n: 4 }, caso4)).toBe(true)
    expect(check(item, caso4)).toMatchObject({
      result: 'not_yet',
      feedback: '4 e 12: passando 5, ficam 9 e 7. Não ficaram iguais! Com quantas fica igual?',
      marks: ['diferenca'],
    })
    // Repetido não entra nos achados e não decide (a tela fala); outro caso conta.
    expect(
      decides(item, { ...caso4, passou: false }, { ...caso4, passou: true, achados: ['4'] }),
    ).toBe(false)
    const caso3 = { veredito: 'certo', n: 3, passou: true, achados: ['4', '3'] }
    expect(check(item, caso3)).toMatchObject({
      result: 'not_yet',
      feedback: '3 e 9: passando 5, ficam 8 e 4. Não ficaram iguais! Outro caso que não dá.',
    })
    expect(check(item, { ...caso3, passou: false })).toMatchObject({
      result: 'not_yet',
      feedback: 'Agora procure: com quantas no pote da Debinha passar 5 deixa iguais?',
    })
    // O 5 com um caso que não dá: festa. Sem o caso: pede o contraexemplo.
    const cinco = { veredito: 'errado', n: 5, passou: true, achados: ['4'] }
    expect(decides(item, { ...cinco, passou: false }, cinco)).toBe(true)
    expect(check(item, cinco)).toMatchObject({ result: 'passed', feedback: explanation(item) })
    expect(check(item, { ...cinco, achados: [] })).toMatchObject({
      result: 'not_yet',
      feedback: '5 e 15: ficam 10 e 10. Iguais! Mas ela disse sempre: ache um caso que não dá.',
    })
    // Achados repetidos, o caso que dá certo nos achados e passar com 1 (o Dedé só tem 3) não existem.
    invalid(item, { achados: ['4', '4'] })
    invalid(item, { achados: ['5'] })
    invalid(item, { n: 1, passou: true })
    invalid(item, { n: 9 })
  })

  test('R2 vale sempre: passar uma barra; a Debinha (1ª etapa, na tela) e o Dedé', () => {
    const item = at(9, 1)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(check(item, {})).toMatchObject({ feedback: 'Toque numa barra do Dedé para passar.' })
    expect(check(item, { barra: 2 })).toMatchObject({
      feedback: 'Se passar 6 deixa iguais, quantas a Debinha tinha?',
    })
    // A 1ª etapa certa (6 = o que passa, público) a tela confere: não decide.
    expect(decides(item, { barra: 2 }, { barra: 2, debinha: 6 })).toBe(false)
    expect(decides(item, { barra: 2 }, { barra: 2, debinha: 12 })).toBe(true)
    expect(check(item, { barra: 2, debinha: 12 })).toMatchObject({
      result: 'not_yet',
      feedback: '12 é o que cada um fica no fim.',
      marks: ['carta-12', 'fim'],
    })
    expect(check(item, { barra: 2, debinha: 18 })).toMatchObject({
      feedback: '18 é o Dedé.',
      marks: ['carta-18', 'dede'],
    })
    expect(check(item, { barra: 2, debinha: 3 })).toMatchObject({
      feedback: 'Passar 6 é passar uma barra inteira: a barra vale 6.',
      marks: ['carta-3', 'passou'],
    })
    expect(check(item, { barra: 2, debinha: 6 })).toMatchObject({
      result: 'not_yet',
      feedback: 'A barra vale 6! E o Dedé, quantas tinha?',
    })
    expect(decides(item, { barra: 2, debinha: 6 }, { barra: 2, debinha: 6, dede: 12 })).toBe(true)
    expect(check(item, { barra: 2, debinha: 6, dede: 12 })).toMatchObject({
      feedback: '12 é o fim. O Dedé tinha 3 barras.',
      marks: ['carta-12', 'dede'],
    })
    expect(check(item, { barra: 2, debinha: 6, dede: 9 })).toMatchObject({
      feedback: 'O Dedé tem 3 barras de 6.',
    })
    expect(check(item, { barra: 2, debinha: 6, dede: 6 })).toMatchObject({
      feedback: '6 é a Debinha. O Dedé tinha 3 barras de 6.',
    })
    expect(check(item, { barra: 2, debinha: 6, dede: 18 })).toMatchObject({
      result: 'passed',
      feedback: explanation(item),
    })
    // O Dedé antes da Debinha, carta que não existe ou carta sem passar a barra não existem.
    invalid(item, { barra: 2, debinha: 12, dede: 18 })
    invalid(item, { barra: 2, debinha: 7 })
    invalid(item, { debinha: 6 })
  })

  test('R3: o cartão (6) e o brinquedo dos potes com Passar 2', () => {
    const item = at(9, 2)
    expectCard(item, 2, 0, '2 é o menor: a barra vale 2.')
    expect(check(item, { n: 2, passou: true })).toMatchObject({ result: 'not_yet' })
    invalid(item, { veredito: 'certo' })
    invalid(item, { achados: ['1'] })
  })
})

/** O porquê: sem escolha pede (marca `porque`), o errado devolve a fala, o certo passa. */
function expectPorque(
  item: FaiscaCatalogRound,
  certo: Record<string, unknown>,
  right: number,
  wrong: number,
) {
  const config = item.config as Readonly<{ porque?: { pergunta: string } }>
  const solution = item.solution as Readonly<{ porque?: { falas: readonly string[] } }>
  expect(check(item, certo)).toMatchObject({
    result: 'not_yet',
    feedback: config.porque?.pergunta,
    marks: ['porque'],
  })
  expect(decides(item, certo, { ...certo, porque: wrong })).toBe(true)
  expect(check(item, { ...certo, porque: wrong })).toMatchObject({
    result: 'not_yet',
    feedback: solution.porque?.falas[wrong],
    marks: ['porque', `porque-${wrong}`],
  })
  expect(check(item, { ...certo, porque: right })).toMatchObject({
    result: 'passed',
    feedback: solution.porque?.falas[right],
  })
}

describe('V10 Caminhos que passam pela praça', () => {
  test('as contas: chegar vezes sair; os que evitam são o resto', () => {
    expect(exploradorPracaNumeros({ cols: 4, rows: 2, praca: [3, 1] })).toEqual({
      chegar: 4,
      sair: 2,
      passam: 8,
      todos: 15,
      evitam: 7,
    })
    expect(exploradorPracaAlbum({ cols: 2, rows: 2, praca: [1, 1] })).toEqual({
      chegar: ['CD', 'DC'],
      sair: ['DC', 'CD'],
      todos: ['CDDC', 'CDCD', 'DCDC', 'DCCD'],
    })
    // Só pela praça: as esquinas da borda que ficam são as dos caminhos que passam por ela.
    const so = exploradorPracaValores(
      { cols: 3, rows: 2, praca: [2, 1] },
      { valores: [], filtro: true },
    )
    expect([...so.keys()].sort()).toEqual(['0,0', '0,1', '1,0', '2,0'])
  })

  test('R1 prova: os 4 caminhos pela praça no álbum e o porquê', () => {
    const item = at(10, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(check(item, { achados: ['CDDC'], acheiTodos: 1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'O álbum ainda tem lugar vazio.',
      marks: ['album'],
    })
    expect(decides(item, {}, { acheiTodos: 1 })).toBe(true)
    // O 4º caminho decide (o porquê sobe); antes disso, guardar não decide.
    expect(decides(item, { achados: ['CDDC'] }, { achados: ['CDDC', 'CDCD'] })).toBe(false)
    const tres = ['DCCD', 'CDCD', 'DCDC']
    expect(decides(item, { achados: tres }, { achados: [...tres, 'CDDC'] })).toBe(true)
    // Achados em outra ordem também passam.
    expectPorque(item, { achados: ['DCCD', 'CDCD', 'DCDC', 'CDDC'] }, 1, 0)
    expectPorque(item, { achados: ['CDDC', 'CDCD', 'DCDC', 'DCCD'] }, 1, 2)
    // Repetido, caminho que não passa pela praça ou porquê antes do álbum cheio não existem.
    invalid(item, { achados: ['CDDC', 'CDDC'] })
    invalid(item, { achados: ['CCDD'] })
    invalid(item, { achados: ['CDDC'], porque: 1 })
    invalid(item, { rota: 'CCC' })
  })

  test('R2 vale sempre: as esquinas até o 15 e os que evitam a praça', () => {
    const item = at(10, 1)
    const valores = [
      [1, 1, 2],
      [2, 1, 3],
      [3, 1, 4],
      [1, 2, 3],
      [2, 2, 6],
      [3, 2, 10],
      [4, 1, 5],
      [4, 2, 15],
    ]
    expect(check(item, { valores: valores.slice(0, 3) })).toMatchObject({
      result: 'not_yet',
      feedback: 'Cada esquina soma a de baixo com a da esquerda.',
    })
    expect(check(item, { valores })).toMatchObject({
      result: 'not_yet',
      feedback:
        'Na escola, 15! Até a praça chegam 4; da praça à escola, 2. Quantos evitam a praça?',
    })
    expect(decides(item, { valores }, { valores, escolha: 8 })).toBe(true)
    expect(check(item, { valores, escolha: 8 })).toMatchObject({
      result: 'not_yet',
      feedback: '8 são os que passam pela praça. A pergunta é os que evitam.',
      marks: ['carta-8', 'passa'],
    })
    expect(check(item, { valores, escolha: 15 })).toMatchObject({
      feedback: '15 são todos os caminhos.',
      marks: ['carta-15', 'escola'],
    })
    expect(check(item, { valores, escolha: 6 })).toMatchObject({
      feedback: 'Passam 8: os 4 jeitos de chegar combinam com os 2 de sair.',
    })
    expect(check(item, { valores, escolha: 7 })).toMatchObject({
      result: 'passed',
      feedback: explanation(item),
    })
    // Esquina antes das vizinhas, soma errada, carta sem a escola e o filtro no desenho não existem.
    invalid(item, { valores: [[2, 1, 3]] })
    invalid(item, { valores: [[1, 1, 3]] })
    invalid(item, { valores: valores.slice(0, 3), escolha: 7 })
    invalid(item, { filtro: true })
  })

  test('R3: o cartão (6) e o brinquedo com “Só pela praça”', () => {
    const item = at(10, 2)
    expectCard(item, 0, 1, '10 são todos os caminhos.')
    // Só pela praça, a escola soma 6 (a esquina 3,0 e a 0,2 somem).
    const so = [
      [1, 1, 2],
      [2, 1, 3],
      [2, 2, 3],
      [3, 1, 3],
      [3, 2, 6],
    ]
    expect(() =>
      parseFaiscaGameState(item.config, stateOf(item, { filtro: true, valores: so })),
    ).not.toThrow()
    invalid(item, { filtro: true, valores: [[3, 0, 1]] })
    invalid(item, { escolha: 6 })
  })
})

describe('V11 Metade do retângulo', () => {
  test('a área do triângulo é a metade do retângulo', () => {
    expect(exploradorMetadeArea({ base: 4, altura: 3 })).toBe(6)
    expect(exploradorMetadeArea({ base: 5, altura: 4 })).toBe(10)
  })

  test('R1 prova: cortar, virar, a carta 6 e o porquê', () => {
    const item = at(11, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(check(item, { contados: 12 })).toMatchObject({
      feedback: 'Corte o retângulo na diagonal.',
    })
    expect(check(item, { cortou: true })).toMatchObject({
      feedback: 'Ponha um triângulo em cima do outro.',
    })
    const virado = { contados: 12, cortou: true, virou: [true, false] }
    expect(check(item, virado)).toMatchObject({
      feedback: 'Quantos quadradinhos de área tem um triângulo?',
    })
    expect(decides(item, virado, { ...virado, escolha: 12 })).toBe(true)
    expect(check(item, { ...virado, escolha: 12 })).toMatchObject({
      result: 'not_yet',
      feedback: '12 é o retângulo inteiro.',
      marks: ['carta-12', 'tudo'],
    })
    expect(check(item, { ...virado, escolha: 7 })).toMatchObject({
      feedback: 'Os pedaços cortados juntam: dá 6.',
      marks: ['carta-7', 'cortados'],
    })
    expect(check(item, { ...virado, escolha: 3 })).toMatchObject({
      feedback: '3 é a altura.',
      marks: ['carta-3', 'altura'],
    })
    expectPorque(item, { ...virado, escolha: 6 }, 2, 0)
    expectPorque(item, { ...virado, escolha: 6 }, 2, 1)
    // Virar sem cortar, carta sem encaixar e porquê com a carta errada não existem.
    invalid(item, { virou: [true, false] })
    invalid(item, { cortou: true, escolha: 6 })
    invalid(item, { ...virado, escolha: 12, porque: 2 })
    invalid(item, { contados: 13 })
  })

  test('R2: uma metade em cima da outra; sobra 1 quadradinho de cada uma', () => {
    const item = at(11, 1)
    expect(check(item, { valores: [5, 1], resposta: 2 })).toMatchObject({ result: 'passed' })
    expect(check(item, { valores: [4, 1] })).toMatchObject({ result: 'not_yet' })
    expect(check(item, { valores: [5, 1], resposta: 0 }).feedback).toContain('amarelo')
    // A figura não sai da malha.
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { valores: [6, 1] }))).toThrow()
  })

  test('R3: só um dos pedaços tem metade dos 12 quadradinhos', () => {
    const item = at(11, 2)
    const casas = item.config.card?.options.map((o) => (o.kind === 'figura' ? o.cells.length : 0))
    expect(casas).toEqual([5, 7, 6, 8, 4])
    expectCard(item, 2, 0, 'A cruz tem 5 quadradinhos. Falta 1 para a metade.')
  })

  test('o triângulo torto: “Vale sempre” devolve o engano; cortar, virar os dois e a carta 6', () => {
    const item = rodadaAntiga('a11.2')
    expect(JSON.stringify(item.config)).toContain(
      'mesmo torto, este triângulo é a metade do retângulo.',
    )
    expect(check(item, {})).toMatchObject({ feedback: 'Primeiro diga: está certo ou não está?' })
    expect(decides(item, {}, { veredito: 'certo' })).toBe(true)
    expect(decides(item, {}, { veredito: 'errado' })).toBe(false)
    expect(check(item, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso! Agora mostre: corte o retângulo na linha da ponta.',
    })
    expect(check(item, { veredito: 'errado' })).toMatchObject({
      feedback: 'Corte o retângulo na linha da ponta.',
    })
    expect(check(item, { veredito: 'errado', cortou: true, virou: [true, false] })).toMatchObject({
      feedback: 'Toque nos dois pedaços para virar.',
    })
    const virados = { veredito: 'certo', cortou: true, virou: [true, true] }
    expect(check(item, virados)).toMatchObject({ feedback: 'Qual é a área do triângulo torto?' })
    expect(check(item, { ...virados, escolha: 12 })).toMatchObject({
      result: 'not_yet',
      feedback: '12 é o retângulo todo.',
      marks: ['carta-12', 'tudo'],
    })
    expect(check(item, { ...virados, escolha: 4 })).toMatchObject({
      feedback: 'Some as duas metades: 1 e meio mais 4 e meio.',
      marks: ['carta-4', 'dentro'],
    })
    expect(check(item, { ...virados, escolha: 9 })).toMatchObject({
      feedback: '9 é só o retângulo da direita.',
      marks: ['carta-9', 'direita'],
    })
    expect(check(item, { ...virados, escolha: 6 })).toMatchObject({
      result: 'passed',
      feedback: explanation(item),
    })
    invalid(item, { cortou: true })
    invalid(item, { veredito: 'errado', cortou: true, virou: [true, false], escolha: 6 })
    invalid(item, { veredito: 'errado', porque: 1 })
  })

  test('o cartão do triângulo (10) e o brinquedo do 5 × 4', () => {
    const item = rodadaAntiga('a11.3')
    expectCard(item, 2, 0, 'Esse é o retângulo inteiro.')
    expect(() =>
      parseFaiscaGameState(item.config, stateOf(item, { cortou: true, virou: [true, true] })),
    ).not.toThrow()
    invalid(item, { escolha: 10 })
  })
})

describe('V12 Toques e intervalos', () => {
  test('entre N toques há N − 1 intervalos', () => {
    expect(exploradorToquesTempo({ toques: 7, segundos: 3 })).toBe(18)
    expect(exploradorToquesTempo({ toques: 5, segundos: 6 })).toBe(24)
  })

  test('R1 contraexemplo: “Vale sempre” devolve o engano; 7 toques, a carta 18 e o porquê', () => {
    const item = at(12, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(JSON.stringify(item.config)).toContain('é só fazer 7 vezes 3.')
    expect(check(item, {})).toMatchObject({ feedback: 'Primeiro diga: está certo ou não está?' })
    expect(decides(item, {}, { veredito: 'certo' })).toBe(true)
    expect(decides(item, {}, { veredito: 'errado' })).toBe(false)
    expect(check(item, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Será? Toque o sino 7 vezes.',
    })
    expect(check(item, { veredito: 'errado', n: 3 })).toMatchObject({
      feedback: 'Toque o sino até 7 toques.',
    })
    const sete = { veredito: 'errado', n: 7 }
    expect(check(item, sete)).toMatchObject({
      feedback: 'Quanto tempo do primeiro ao último toque?',
    })
    expect(decides(item, sete, { ...sete, escolha: 21 })).toBe(true)
    expect(check(item, { ...sete, escolha: 21 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Esse é o do Dedé: ele contou um intervalo a mais.',
      marks: ['carta-21', 'intervalos'],
    })
    expect(check(item, { ...sete, escolha: 24 })).toMatchObject({
      feedback: 'Contou 8 intervalos: entre 7 toques há 6.',
    })
    expect(check(item, { ...sete, escolha: 15 })).toMatchObject({
      feedback: 'Faltou um intervalo: são 6.',
    })
    expectPorque(item, { ...sete, escolha: 18 }, 0, 1)
    expectPorque(item, { ...sete, escolha: 18 }, 0, 2)
    // Mais de 7 toques, cartas antes do 7º, porquê com a carta errada e tocar sem a placa não existem.
    invalid(item, { veredito: 'errado', n: 8 })
    invalid(item, { veredito: 'errado', n: 6, escolha: 18 })
    invalid(item, { ...sete, escolha: 21, porque: 0 })
    invalid(item, { n: 2 })
  })

  test('R2 vale sempre: a tabela, os 100 toques (1ª etapa, na tela) e 8 toques de 4 em 4', () => {
    const item = at(12, 1)
    expect(check(item, { vistas: [0, 1] })).toMatchObject({
      feedback: 'Toque em cada linha da tabela.',
    })
    const tabela = { vistas: [2, 0, 3, 1] }
    expect(check(item, tabela)).toMatchObject({
      feedback: 'E com 100 toques, quantos intervalos?',
    })
    expect(decides(item, tabela, { ...tabela, longe: 99 })).toBe(false)
    expect(decides(item, tabela, { ...tabela, longe: 100 })).toBe(true)
    expect(check(item, { ...tabela, longe: 100 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Olhe a tabela: os intervalos são sempre um a menos.',
      marks: ['carta-100', 'coluna'],
    })
    expect(check(item, { ...tabela, longe: 101 })).toMatchObject({
      feedback: 'Um a mais não: um a menos.',
    })
    expect(check(item, { ...tabela, longe: 50 })).toMatchObject({
      feedback: 'Não é a metade: é um a menos.',
    })
    const longe = { ...tabela, longe: 99 }
    expect(check(item, longe)).toMatchObject({
      feedback: 'Sempre um a menos: 99! Um sinal toca 8 vezes, de 4 em 4 segundos. Quanto tempo?',
    })
    expect(decides(item, longe, { ...longe, escolha: 32 })).toBe(true)
    expect(check(item, { ...longe, escolha: 32 })).toMatchObject({
      feedback: '8 × 4 conta um intervalo a mais.',
      marks: ['carta-32', 'intervalos'],
    })
    expect(check(item, { ...longe, escolha: 36 })).toMatchObject({
      feedback: 'Contou 9 intervalos.',
    })
    expect(check(item, { ...longe, escolha: 12 })).toMatchObject({ feedback: 'Somou 8 e 4.' })
    expect(check(item, { ...longe, escolha: 28 })).toMatchObject({
      result: 'passed',
      feedback: explanation(item),
    })
    invalid(item, { vistas: [0, 0] })
    invalid(item, { vistas: [0, 1], longe: 99 })
    invalid(item, { ...tabela, longe: 100, escolha: 28 })
    invalid(item, { n: 3 })
  })

  test('R3: o cartão (24) e o brinquedo do sino', () => {
    const item = at(12, 2)
    expectCard(item, 1, 0, '5 × 6 conta um intervalo a mais: entre 5 toques há 4.')
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { n: 5 }))).not.toThrow()
    invalid(item, { n: 6 })
    invalid(item, { veredito: 'certo' })
  })
})
