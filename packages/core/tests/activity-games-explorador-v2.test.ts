import { describe, expect, test } from 'bun:test'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { EXPLORADOR_V2_ACTIVITIES } from '../src/activity-games/catalog-explorador-v2'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { exploradorGirosBota, exploradorGirosCantos } from '../src/activity-games/explorador/v2'
import { EXPLORADOR_AVANCADO_STOPS } from '../src/activity-games/explorador-avancado'
import {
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
  const item = EXPLORADOR_V2_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}
const stateOf = (item: FaiscaCatalogRound, patch: Record<string, unknown>) => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
const check = (item: FaiscaCatalogRound, patch: Record<string, unknown>) =>
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )
const decides = (
  item: FaiscaCatalogRound,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const valid = (item: FaiscaCatalogRound, patch: Record<string, unknown>) => {
  try {
    parseFaiscaGameState(item.config, stateOf(item, patch))
    return true
  } catch {
    return false
  }
}
/** O porquê: sem escolha pede, a errada devolve a fala dela, a certa passa. */
function expectPorque(
  item: FaiscaCatalogRound,
  certo: Record<string, unknown>,
  right: number,
  wrong: number,
  fala: string,
  festa: string,
) {
  const config = item.config as unknown as { porque?: { pergunta: string } }
  expect(check(item, { ...certo, porque: null })).toMatchObject({
    result: 'not_yet',
    feedback: config.porque?.pergunta ?? '',
    marks: ['porque'],
  })
  expect(check(item, { ...certo, porque: wrong })).toMatchObject({
    result: 'not_yet',
    feedback: fala,
    marks: ['porque', `porque-${wrong}`],
  })
  expect(check(item, { ...certo, porque: right })).toMatchObject({
    result: 'passed',
    feedback: festa,
  })
  expect(decides(item, { ...certo, porque: null }, { ...certo, porque: wrong })).toBe(true)
}

describe('catálogo do Explorador Avançado, acampamento 2', () => {
  test('os jogos do acampamento, iguais à trilha, com a terceira rodada em cartão', () => {
    expect(EXPLORADOR_V2_ACTIVITIES.length).toBeGreaterThan(0)
    for (const activity of EXPLORADOR_V2_ACTIVITIES) {
      const stop = EXPLORADOR_AVANCADO_STOPS.find((item) => item.number === activity.number)
      expect(activity.title).toBe(stop?.title ?? '')
      expect(activity.skill).toBe(stop?.skill ?? '')
      expect(activity.home).toBe(stop?.home ?? '')
      expect(activity.island as number).toBe(2)
      expect(mecanicasDaParada(activity.rounds, stop?.mechanic)).toBe(true)
      expect(passosDasRodadas(activity.rounds)).toEqual(['objeto', 'desenho', 'brinquedo'])
      expect(activity.rounds[2].config.card).toBeDefined()
      expect(activity.rounds[0].config.card).toBeUndefined()
      expect(activity.rounds[1].config.card).toBeUndefined()
    }
  })

  test('cada rodada é válida, sem erro editorial, sem a solução na tela, e o começo não é resposta', () => {
    for (const activity of EXPLORADOR_V2_ACTIVITIES)
      for (const item of activity.rounds) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        // Só o objeto do V08 (“ainda tem torre mais alta”) e os quadros do ano têm Conferir.
        expect(faiscaGameHasCheckButton(config)).toBe(
          (config.mechanic === 'aula_exp_ano' && !config.card) ||
            (config.mechanic === 'nivelar' && 'stage' in config && config.stage === 'objeto'),
        )
        expect([1, 2, 3]).toContain(item.hints.length)
        expect(item.prompt.length).toBeLessThanOrEqual(130)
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
        expect(learner).not.toContain('whys')
        expect(learner).not.toContain('"agree"')
        expect(learner).not.toContain('"falas"')
        expect(learner).not.toContain(item.solution.explanation)
      }
  })

  test('a alternativa certa do cartão é a que o brinquedo garante', () => {
    for (const activity of EXPLORADOR_V2_ACTIVITIES) {
      const item = activity.rounds[2]
      if (item.config.mechanic === 'aula_exp_ano') continue
      const card = item.solution.card
      if (!card) throw new Error('sem cartão')
      const broken = { ...item.solution, card: { ...card, answer: (card.answer + 1) % 5 } }
      expect(faiscaGameSolutionIssue(item.config, broken)).toBe(
        'A alternativa certa do cartão não corresponde ao brinquedo.',
      )
    }
  })
})

/** O cartão: a certa passa e a errada devolve o porquê (e convida a testar). */
function expectCard(item: FaiscaCatalogRound, right: number, wrong: number, why: string) {
  const start = createFaiscaGameState(item.config)
  expect(evaluateFaiscaGame(item.config, item.solution, { ...start, choice: right })).toMatchObject(
    { result: 'passed', feedback: item.solution.explanation },
  )
  expect(evaluateFaiscaGame(item.config, item.solution, { ...start, choice: wrong })).toMatchObject(
    { result: 'not_yet', feedback: `${why} Quer testar no brinquedo?` },
  )
  expect(
    evaluateFaiscaGame(item.config, item.solution, { ...start, choice: wrong, tested: true }),
  ).toMatchObject({ feedback: why })
}

describe('V05 Medidas que não brigam', () => {
  test('R1 contraexemplo: “Vale sempre” devolve o engano; “Não vale” só libera', () => {
    const item = at(5, 0)
    expect(decides(item, {}, { veredito: 'certo' })).toBe(true)
    expect(check(item, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Será? Meça com as duas peças.',
      marks: ['trilhas'],
    })
    expect(decides(item, {}, { veredito: 'errado' })).toBe(false)
    expect(check(item, {})).toMatchObject({
      result: 'not_yet',
      feedback: 'Primeiro diga: está certo ou não está?',
    })
  })

  test('R1: passar da mesa decide e mostra a sobra; as duas trilhas cheias pedem o porquê', () => {
    const item = at(5, 0)
    // A 9ª azul passa da mesa (135 cm).
    expect(
      decides(
        item,
        { veredito: 'errado', trilhas: [0, 8] },
        { veredito: 'errado', trilhas: [0, 9] },
      ),
    ).toBe(true)
    expect(check(item, { veredito: 'errado', trilhas: [0, 9] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Passou da mesa: tire a última.',
      marks: ['passou', 'trilha-1'],
    })
    // Não dá para pôr a 10ª: passou, tire a última.
    expect(valid(item, { veredito: 'errado', trilhas: [0, 10] })).toBe(false)
    expect(valid(item, { veredito: 'errado', trilhas: [13, 9] })).toBe(true)
    // Uma trilha cheia não decide; a segunda cheia decide.
    expect(
      decides(
        item,
        { veredito: 'errado', trilhas: [11, 0] },
        { veredito: 'errado', trilhas: [12, 0] },
      ),
    ).toBe(false)
    expect(
      decides(
        item,
        { veredito: 'errado', trilhas: [12, 7] },
        { veredito: 'errado', trilhas: [12, 8] },
      ),
    ).toBe(true)
    expect(check(item, { veredito: 'errado', trilhas: [12, 7] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Encha as duas trilhas até o fim da mesa, sem sobrar.',
    })
    expectPorque(
      item,
      { veredito: 'errado', trilhas: [12, 8] },
      1,
      0,
      'Conte as azuis: são 8 e chegam ao fim.',
      'Doze de 10 e oito de 15: as duas chegam ao fim da mesa. Ninguém errou!',
    )
    expect(check(item, { veredito: 'errado', trilhas: [12, 8], porque: 2 })).toMatchObject({
      feedback: 'Ímpar ou par não importa: importa o tamanho da peça.',
    })
    // Quem disse “Vale sempre” e mediu também chega ao porquê.
    expect(check(item, { veredito: 'certo', trilhas: [12, 8], porque: 1 })).toMatchObject({
      result: 'passed',
    })
  })

  test('R2 inventar: a peça que não fecha mostra o porquê; duas peças diferentes que fecham passam', () => {
    const item = at(5, 1)
    expect(decides(item, {}, { escolha: 25 })).toBe(true)
    expect(check(item, { escolha: 25 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Com 25, quatro peças dão 100 e a quinta passa da mesa.',
      marks: ['passa', 'carta-25'],
    })
    expect(check(item, { escolha: 35 })).toMatchObject({
      feedback: 'Com 35, três dão 105 e a quarta passa.',
    })
    // A primeira que fecha vai para os achados e não decide.
    expect(decides(item, {}, { escolha: 30, achados: ['30'] })).toBe(false)
    expect(check(item, { escolha: 30, achados: ['30'] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Peça de 30: 4 peças. Ache outra peça que também dê certo.',
    })
    // Repetida é recusada; a que não fecha não é achado.
    expect(valid(item, { escolha: 30, achados: ['30', '30'] })).toBe(false)
    expect(valid(item, { escolha: 25, achados: ['25'] })).toBe(false)
    expect(
      decides(item, { escolha: 30, achados: ['30'] }, { escolha: 20, achados: ['30', '20'] }),
    ).toBe(true)
    expect(check(item, { escolha: 20, achados: ['30', '20'] })).toMatchObject({
      result: 'passed',
      feedback: 'Peça de 20 cabe 6 vezes; de 30, 4 vezes. Peça maior, número menor!',
    })
    expect(check(item, { escolha: 20, achados: ['40', '20'] })).toMatchObject({
      result: 'passed',
      feedback: 'Peça de 20 cabe 6 vezes; de 40, 3 vezes. Peça maior, número menor!',
    })
  })

  test('R3: o cartão da porta e o brinquedo dos palmos', () => {
    const item = at(5, 2)
    expectCard(item, 2, 0, 'Palmo maior, número menor: são menos palmos.')
    expect(valid(item, { pai: 4 })).toBe(true)
    expect(valid(item, { pai: 13 })).toBe(false)
  })
})

describe('V06 A ordem dos giros', () => {
  test('a bota: girar e espelhar em ordens diferentes dão botas diferentes', () => {
    expect(exploradorGirosBota('direita', ['girar', 'espelhar'])).toEqual({
      aponta: 'baixo',
      espelhada: true,
    })
    expect(exploradorGirosBota('direita', ['espelhar', 'girar'])).toEqual({
      aponta: 'cima',
      espelhada: true,
    })
    expect(exploradorGirosBota('direita', ['espelhar'])).toEqual({
      aponta: 'esquerda',
      espelhada: true,
    })
  })

  test('R1 contraexemplo: “Vale sempre” devolve o engano; os dois caminhos feitos pedem o porquê', () => {
    const item = at(6, 0)
    expect(decides(item, {}, { veredito: 'certo' })).toBe(true)
    expect(check(item, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Será? Faça os dois caminhos e compare.',
      marks: ['caminhos'],
    })
    expect(decides(item, {}, { veredito: 'errado' })).toBe(false)
    expect(check(item, {})).toMatchObject({
      feedback: 'Primeiro diga: está certo ou não está?',
    })
    expect(check(item, { veredito: 'errado', feitos: [1, 0] })).toMatchObject({
      feedback: 'Termine o caminho A.',
    })
    expect(check(item, { veredito: 'errado', feitos: [2, 1] })).toMatchObject({
      feedback: 'Agora termine o caminho B e compare.',
    })
    expect(valid(item, { veredito: 'errado', feitos: [3, 0] })).toBe(false)
    expect(
      decides(item, { veredito: 'errado', feitos: [2, 0] }, { veredito: 'errado', feitos: [2, 1] }),
    ).toBe(false)
    expect(
      decides(item, { veredito: 'errado', feitos: [2, 1] }, { veredito: 'errado', feitos: [2, 2] }),
    ).toBe(true)
    expectPorque(
      item,
      { veredito: 'errado', feitos: [2, 2] },
      2,
      0,
      'Não precisa: um caso diferente já mostra que não é igual.',
      'Girar e espelhar: bico para baixo. Espelhar e girar: bico para cima. Não é igual!',
    )
    expect(check(item, { veredito: 'errado', feitos: [2, 2], porque: 1 })).toMatchObject({
      feedback: 'Com um círculo daria igual. A bota mostra para onde virou.',
    })
  })

  test('R1: caminhos que dão a mesma bota não derrubam a frase (erro editorial)', () => {
    const item = at(6, 0)
    const config = { ...item.config, caminhos: [['girar'], ['girar']] }
    expect(() => FaiscaGameConfigSchema.parse(config)).toThrow()
  })

  test('R2 vale sempre: as cartas vêm com o quadrado fechado; 100 volta ao começo', () => {
    const item = at(6, 1)
    expect(valid(item, { reps: 3, canto: 0 })).toBe(false)
    expect(valid(item, { reps: 5 })).toBe(false)
    expect(check(item, { reps: 2 })).toMatchObject({
      feedback: 'Toque em Uma repetição até o robô voltar ao começo.',
    })
    expect(decides(item, { reps: 3 }, { reps: 4 })).toBe(false)
    expect(decides(item, { reps: 4 }, { reps: 4, canto: 2 })).toBe(true)
    expect(check(item, { reps: 4, canto: 2 })).toMatchObject({
      result: 'not_yet',
      feedback: '4 repetições voltam ao começo. 100 dá para repartir em quadrados inteiros?',
      marks: ['comeco', 'carta-2'],
    })
    expect(check(item, { reps: 4, canto: 1 })).toMatchObject({ result: 'not_yet' })
    expect(check(item, { reps: 4, canto: 0 })).toMatchObject({
      result: 'passed',
      feedback: '4 repetições fecham o quadrado. 100 é 25 quadrados: volta ao começo!',
    })
    expect(exploradorGirosCantos({ at: [0, 4], facing: 'cima' }, 2)).toEqual([
      [0, 4],
      [0, 2],
      [2, 2],
      [2, 4],
    ])
  })

  test('R3: o cartão da bota (girar e depois espelhar) e o brinquedo dos dois botões', () => {
    const item = at(6, 2)
    expectCard(item, 2, 0, 'Essa é espelhar primeiro e girar depois: a ordem trocou.')
    expect(valid(item, { passos: 2 })).toBe(true)
    expect(valid(item, { passos: 3 })).toBe(false)
  })
})

describe('V07 Códigos sem repetir', () => {
  const doze = ['AB', 'AC', 'AD', 'BA', 'BC', 'BD', 'CA', 'CB', 'CD', 'DA', 'DB', 'DC']

  test('R1 prova: “Achei todos” antes da tabela cheia mostra as casas vazias', () => {
    const item = at(7, 0)
    expect(decides(item, { tabela: ['AB'] }, { tabela: ['AB'], achei: 1 })).toBe(true)
    expect(check(item, { tabela: ['AB'], achei: 1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Ainda tem casa vazia na tabela.',
      marks: ['vazias'],
    })
    // Repetido e letra repetida são recusados.
    expect(valid(item, { tabela: ['AB', 'AB'] })).toBe(false)
    expect(valid(item, { tabela: ['AA'] })).toBe(false)
    expect(valid(item, { tabela: ['AE'] })).toBe(false)
    // Guardar não decide até a tabela encher.
    expect(decides(item, { tabela: ['AB'] }, { tabela: ['AB', 'AC'] })).toBe(false)
    expect(decides(item, { tabela: doze.slice(0, 11) }, { tabela: doze })).toBe(true)
  })

  test('R1: a tabela cheia pede o porquê', () => {
    const item = at(7, 0)
    expectPorque(
      item,
      { tabela: doze },
      0,
      1,
      'A tabela é que prova: está cheia.',
      'Quatro linhas com 3 códigos cada: 12. A tabela mostra que não falta nenhum.',
    )
    expect(check(item, { tabela: doze, porque: 2 })).toMatchObject({
      feedback: 'Assim valeria AA. As letras são diferentes.',
    })
  })

  test('R2 vale sempre: as duplas ligadas e as cartas da etapa 2', () => {
    const item = at(7, 1)
    const seis = ['AB', 'AC', 'AD', 'BC', 'BD', 'CD']
    expect(valid(item, { pares: ['BA'] })).toBe(false)
    expect(valid(item, { pares: ['AB', 'AB'] })).toBe(false)
    expect(valid(item, { pares: ['AB'], answer: 10 })).toBe(false)
    expect(check(item, { pares: ['AB'] })).toMatchObject({
      feedback: 'Ligue cada código com o seu par: AB com BA.',
    })
    expect(decides(item, { pares: seis }, { pares: seis, answer: 20 })).toBe(true)
    expect(check(item, { pares: seis, answer: 20 })).toMatchObject({
      result: 'not_yet',
      feedback: '20 são os códigos com ordem. Sem ordem, AB e BA são uma dupla só.',
      marks: ['carta-20'],
    })
    expect(check(item, { pares: seis, answer: 5 })).toMatchObject({ feedback: '5 são as letras.' })
    expect(check(item, { pares: seis, answer: 10 })).toMatchObject({
      result: 'passed',
      feedback:
        'Cada dupla aparece duas vezes: 20 é o dobro de 10. Vale para qualquer número de letras!',
    })
  })

  test('R3: o cartão dos 20 códigos e o brinquedo das linhas', () => {
    const item = at(7, 2)
    expectCard(item, 0, 1, 'Esse é sem ordem. Aqui AB e BA são diferentes.')
    expect(valid(item, { linhas: [0, 1, 2, 3, 4] })).toBe(true)
    expect(valid(item, { linhas: [0, 0] })).toBe(false)
  })
})

describe('V08 Nivelar ou pegar a do meio', () => {
  test('R2: o termômetro no 22, bem no meio de 18 e 26; a temperatura subiu 8', () => {
    const item = at(8, 1)
    expect(check(item, { valores: [22], resposta: 1 })).toMatchObject({ result: 'passed' })
    expect(check(item, { valores: [26] })).toMatchObject({ result: 'not_yet' })
    expect(check(item, { valores: [22], resposta: 2 }).feedback).toContain('Somou os dois')
  })

  test('R3: 9, 2 e 7 reais juntos e repartidos igual dão 6 para cada um', () => {
    expect((9 + 2 + 7) / 3).toBe(6)
    expectCard(at(8, 2), 1, 2, 'Sete é o que o Zappy tinha. Junte tudo antes de repartir.')
  })

  test('R1 etapa 1: Conferir com torres desiguais mostra a mais alta; os cubos só passam', () => {
    const item = at(8, 0)
    expect(check(item, { alturas: [7, 11, 6] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Ainda tem torre mais alta. Passe um cubo dela para a mais baixa.',
      marks: ['alta', 'torre-1'],
    })
    expect(valid(item, { alturas: [7, 12, 6] })).toBe(false)
    expect(valid(item, { alturas: [7, 11, 6], segunda: true })).toBe(false)
    expect(valid(item, { alturas: [8, 8, 8], segunda: true })).toBe(true)
    // A placa e os botões só na etapa 2.
    expect(valid(item, { veredito: 'errado' })).toBe(false)
  })

  test('R1 etapa 2 contraexemplo: “Vale sempre” devolve o engano; os dois botões pedem o porquê', () => {
    const item = at(8, 0)
    const e2 = { alturas: [8, 8, 8], segunda: true }
    expect(decides(item, e2, { ...e2, veredito: 'certo' })).toBe(true)
    expect(check(item, { ...e2, veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Será? Nivele de novo e olhe a do meio.',
    })
    expect(check(item, e2)).toMatchObject({
      feedback: 'Primeiro diga: vale sempre ou não vale?',
    })
    const solto = { ...e2, veredito: 'errado' }
    expect(decides(item, e2, solto)).toBe(false)
    expect(decides(item, solto, { ...solto, nivelou: true })).toBe(false)
    expect(
      decides(item, { ...solto, nivelou: true }, { ...solto, nivelou: true, ordem: true }),
    ).toBe(true)
    expectPorque(
      item,
      { ...solto, nivelou: true, ordem: true },
      1,
      0,
      'Ela é grande, e mesmo assim o meio não muda.',
      'A nivelada pulou de 8 para 16. A do meio ficou 7!',
    )
    expect(check(item, { ...solto, nivelou: true, ordem: true, porque: 2 })).toMatchObject({
      feedback: 'Não é conta: a do meio depende da ordem da fila.',
    })
  })

  test('R2 vale sempre: as cartas depois dos toques; cada erro acende o que é', () => {
    const item = rodadaAntiga('a8.2')
    expect(valid(item, { toques: 1, answer: 9 })).toBe(false)
    expect(valid(item, { toques: 3 })).toBe(false)
    expect(decides(item, { toques: 2 }, { toques: 2, answer: 29 })).toBe(true)
    expect(check(item, { toques: 2, answer: 29 })).toMatchObject({
      result: 'not_yet',
      feedback: '29 seria a nivelada. A pergunta é a do meio.',
      marks: ['nivelada', 'carta-29'],
    })
    expect(check(item, { toques: 2, answer: 115 })).toMatchObject({
      feedback: 'Essa é a maior: fica no fim da fila.',
      marks: ['coluna-4', 'carta-115'],
    })
    expect(check(item, { toques: 2, answer: 11 })).toMatchObject({
      marks: ['coluna-3', 'carta-11'],
    })
    expect(check(item, { toques: 2, answer: 9 })).toMatchObject({
      result: 'passed',
      feedback: 'Por maior que seja a última, a do meio continua 9.',
    })
  })

  test('R3: o cartão das notas e o brinquedo da fila', () => {
    const item = rodadaAntiga('a8.3')
    expectCard(item, 2, 0, '15 é a nivelada, não a do meio.')
    expect(valid(item, { lugar: [2, 4, 3, 0, 1], meio: true })).toBe(true)
    expect(valid(item, { lugar: [2, 2, null, null, null] })).toBe(false)
  })
})
