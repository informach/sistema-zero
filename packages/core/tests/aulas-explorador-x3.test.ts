import { describe, expect, test } from 'bun:test'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { aulaExpCaminhosTotal } from '../src/activity-games/explorador/x3'
import { X3_AULAS } from '../src/activity-games/explorador/x3-aulas'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  isAulaExploradorMechanic,
  isAulaFaiscaMechanic,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'

const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = X3_AULAS[aula]?.[m - 1]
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
  evaluateFaiscaGame(item.config, item.solution, stateOf(item, patch))
const decides = (
  item: AulaFaiscaMomento,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const invalid = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()

describe('aulas do Explorador, grupo 3 (E10–E13)', () => {
  test('as quatro aulas têm os dois momentos da aula e, em 10 e 12, mais um', () => {
    expect(Object.keys(X3_AULAS).map(Number)).toEqual([10, 11, 12, 13])
    const mecanicas = ['aula_exp_caminhos', 'aula_exp_area', 'aula_exp_crescer', 'aula_exp_caixas']
    for (const [i, mechanic] of mecanicas.entries()) {
      const aula = i + 10
      const pair = X3_AULAS[aula]
      // O terceiro momento (criar ou o desafio) usa o quadro do conteúdo do ano.
      const criar = [10, 12].includes(aula)
      expect(pair).toHaveLength(criar ? 3 : 2)
      expect(pair?.[2]?.config.mechanic === 'aula_exp_ano').toBe(criar)
      expect(AULAS_EXPLORADOR[aula]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).slice(0, 2).entries()) {
        expect(item.config.mechanic).toBe(mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        expect(isAulaFaiscaMechanic(item.config.mechanic)).toBe(false)
        expect('momento' in item.config ? Number(item.config.momento) : 0).toBe(index + 1)
      }
    }
  })

  test('cada momento é válido, sem erro editorial, e o começo não conta como resposta', () => {
    for (const pair of Object.values(X3_AULAS))
      for (const item of pair) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(evaluateFaiscaGame(config, solution, start).result).toBe('not_yet')
        expect(item.hints.length).toBeGreaterThanOrEqual(2)
        expect(item.hints.length).toBeLessThanOrEqual(3)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
        // Nenhum protótipo tinha botão: o toque que decide já confere. O de criar tem.
        expect(faiscaGameHasCheckButton(config)).toBe(config.mechanic === 'aula_exp_ano')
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
        expect(learner).not.toContain('proximo')
        expect(learner).not.toContain('explanation')
        expect(learner).not.toContain('espalhar')
      }
  })

  test('erros editoriais: cartão, cartas sem a resposta, peças que não cobrem, pedaço no meio', () => {
    const bad = [
      { mechanic: 'aula_exp_caminhos', momento: 1, direita: 2, cima: 2, meta: 2, cartas: [3, 5] },
      { mechanic: 'aula_exp_caminhos', momento: 2, direita: 2, cima: 2, meta: 7 },
      {
        mechanic: 'aula_exp_area',
        momento: 1,
        colunas: 3,
        linhas: 4,
        pecas: [
          { w: 3, h: 1, cor: 'azul' },
          { w: 3, h: 2, cor: 'amarela' },
        ],
        cartas: [7, 12, 14],
      },
      {
        mechanic: 'aula_exp_area',
        momento: 2,
        colunas: 7,
        linhas: 6,
        pedaco: { x: 2, y: 2, w: 3, h: 2 },
        cartas: [13, 42, 48],
        cartasSobra: [36, 42, 48],
      },
      {
        mechanic: 'aula_exp_crescer',
        momento: 2,
        inicio: 4,
        passo: 3,
        alvo: 10,
        cartasSaltos: [8, 10],
        cartas: [30, 31, 34],
      },
      { mechanic: 'aula_exp_caixas', momento: 2, caixas: 4, limite: 3, pecas: 12 },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const item = momento(13, 2)
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(item.config),
        FaiscaGameSolutionSchema.parse({ ...item.solution, resposta: 12 }),
      ),
    ).not.toBeNull()
    expect(aulaExpCaminhosTotal(2, 2)).toBe(6)
    expect(aulaExpCaminhosTotal(4, 2)).toBe(15)
  })
})

describe('E10 · Os caminhos da malha', () => {
  const m1 = momento(10, 1)
  const m2 = momento(10, 2)

  test('M1: o primeiro caminho abre a pergunta (etapa-2); 3 e 5 piscam os números', () => {
    expect(check(m1, { atual: 'RU' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Leve o lápis até a estrela. Só vale para a direita ou para cima.',
    })
    expect(check(m1, { feitos: ['RURU'] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Chegou na estrela! Quantos passos tem o caminho?',
      marks: ['etapa-2'],
    })
    expect(check(m1, { feitos: ['RURU'], resposta: 5 })).toMatchObject({
      result: 'not_yet',
      feedback: '5 são os pontos. Conte os riscos entre eles: cada risco é um passo.',
      marks: ['etapa-2', 'carta-5', 'numeros'],
    })
    expect(check(m1, { feitos: ['RURU'], resposta: 3 })).toMatchObject({
      feedback: 'Faltou um. Cada risco é um passo: conte os números do caminho.',
      marks: ['etapa-2', 'carta-3', 'numeros'],
    })
  })

  test('M1: o 4 pede outro caminho (etapa-3); o mesmo é recusado; outro com curvas vence', () => {
    expect(check(m1, { feitos: ['RURU'], resposta: 4 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso, 4 passos! Agora mude a ordem dos passos e faça outro caminho.',
      marks: ['etapa-3'],
    })
    expect(check(m1, { feitos: ['RURU'], resposta: 4, atual: 'U' })).toMatchObject({
      marks: ['etapa-3'],
    })
    expect(check(m1, { feitos: ['RURU', 'RURU'], resposta: 4 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Esse caminho já está guardado. Experimente subir em outro momento.',
      marks: ['etapa-3', 'repetido', 'feito-0'],
    })
    expect(check(m1, { feitos: ['RURU', 'RRUU'], resposta: 4 })).toMatchObject({
      result: 'passed',
      feedback: 'Nos dois caminhos são 4 passos. Dois para a direita e dois para cima.',
    })
  })

  test('M1: jogadas impossíveis (caminho que não chega, sem a pergunta, passo a mais)', () => {
    invalid(m1, { feitos: ['RRU'] })
    invalid(m1, { feitos: ['RURU', 'RRUU'] })
    invalid(m1, { atual: 'RRR' })
    invalid(m1, { feitos: ['RURU', 'RURU', 'RRUU'], resposta: 4 })
  })

  test('M2: cada caminho vai para a galeria; o repetido é recusado; os 6 vencem', () => {
    expect(check(m2, { feitos: ['UURR'] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Guardado! Agora um caminho diferente.',
      marks: ['guardou'],
    })
    expect(check(m2, { feitos: ['UURR', 'URUR'] })).toMatchObject({
      feedback: 'Mais um guardado! Tem outro diferente?',
    })
    expect(check(m2, { feitos: ['UURR', 'URUR', 'UURR'] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Esse caminho já está guardado. Faça um diferente.',
      marks: ['repetido', 'feito-0'],
    })
    expect(check(m2, { feitos: ['UURR', 'URUR', 'URRU', 'RUUR', 'RURU', 'RRUU'] })).toMatchObject({
      result: 'passed',
      feedback: 'Seis caminhos diferentes, todos com 4 passos.',
    })
  })

  test('decide: chegar à estrela e a carta; cada passo, não', () => {
    expect(decides(m1, { atual: 'RU' }, { atual: 'RUR' })).toBe(false)
    expect(decides(m1, { atual: 'RUR' }, { feitos: ['RURU'] })).toBe(true)
    expect(decides(m1, { feitos: ['RURU'] }, { feitos: ['RURU'], resposta: 4 })).toBe(true)
    expect(decides(m2, { feitos: ['RURU', 'RURU'] }, { feitos: ['RURU'], atual: 'U' })).toBe(false)
  })
})

describe('E11 · Cobrir e contar a área', () => {
  const m1 = momento(11, 1)
  const m2 = momento(11, 2)
  const nada = { casa: null, girada: false }
  const azul = { casa: [0, 0], girada: false }
  const laranjaDeitada = { casa: [0, 3], girada: true }
  const amarela = { casa: [0, 1], girada: false }

  test('M1: passou da borda e em cima da outra devolvem o porquê com as casas', () => {
    expect(check(m1, { pecas: [azul, { casa: [2, 2], girada: false }, nada] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Passou da borda. A peça precisa ficar dentro do retângulo.',
      marks: ['fora', 'casa-2-4'],
    })
    expect(check(m1, { pecas: [azul, { casa: [1, 0], girada: false }, nada] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Uma ficou em cima da outra. Cada quadradinho recebe uma peça só.',
      marks: ['dupla', 'casa-1-0'],
    })
    expect(check(m1, { pecas: [azul, nada, nada] })).toMatchObject({
      feedback: 'Cubra o retângulo com as peças: sem buraco e sem passar da borda.',
    })
  })

  test('M1: coberto abre a área (etapa-2); 14 é o contorno, 7 uma linha e uma coluna; 12 vence', () => {
    const pecas = [azul, laranjaDeitada, amarela]
    expect(check(m1, { pecas })).toMatchObject({
      result: 'not_yet',
      feedback: 'Coberto, sem buraco! Qual é a área do retângulo?',
      marks: ['etapa-2'],
    })
    expect(check(m1, { pecas, area: 14 })).toMatchObject({
      feedback: '14 é o contorno. A área conta os quadradinhos de dentro.',
      marks: ['etapa-2', 'carta-14', 'contorno'],
    })
    expect(check(m1, { pecas, area: 7 })).toMatchObject({
      feedback: 'Some todos os quadradinhos, não só uma linha e uma coluna.',
      marks: ['etapa-2', 'carta-7', 'linha'],
    })
    expect(check(m1, { pecas, area: 12 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 4 linhas de 3: 12 quadradinhos. A área é 12.',
    })
    invalid(m1, { pecas: [azul, nada, amarela], area: 12 })
  })

  test('M2: o todo (13 e 48 mostram as linhas), tirar o pedaço (etapa-2/3) e o que sobra', () => {
    expect(check(m2, { area: 13 })).toMatchObject({
      result: 'not_yet',
      feedback: '7 mais 6 não conta os quadradinhos. Conte as linhas de 7.',
      marks: ['carta-13', 'linhas'],
    })
    expect(check(m2, { area: 48 })).toMatchObject({
      feedback: '48 passou. Cada linha tem 7 quadradinhos: conte as linhas.',
      marks: ['carta-48', 'linhas'],
    })
    expect(check(m2, { area: 42 })).toMatchObject({
      feedback: 'Isso, 42! Agora toque no pedaço laranja para tirar.',
      marks: ['etapa-2'],
    })
    expect(check(m2, { area: 42, tirou: true })).toMatchObject({
      feedback: 'Tirou o pedaço! Quantos quadradinhos sobram?',
      marks: ['etapa-3'],
    })
    expect(check(m2, { area: 42, tirou: true, sobra: 42 })).toMatchObject({
      feedback: '42 era antes de tirar.',
      marks: ['etapa-3', 'carta-42', 'buraco'],
    })
    expect(check(m2, { area: 42, tirou: true, sobra: 48 })).toMatchObject({
      feedback: 'Tirar diminui. O pedaço saiu do retângulo.',
      marks: ['etapa-3', 'carta-48', 'buraco'],
    })
    expect(check(m2, { area: 42, tirou: true, sobra: 36 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 42 menos 6: sobram 36 quadradinhos.',
    })
    invalid(m2, { tirou: true })
    invalid(m2, { area: 42, sobra: 36 })
  })

  test('decide: a peça que erra ou fecha, as cartas e o pedaço que sai', () => {
    expect(decides(m1, { pecas: [nada, nada, nada] }, { pecas: [azul, nada, nada] })).toBe(false)
    expect(
      decides(
        m1,
        { pecas: [azul, nada, nada] },
        { pecas: [azul, { casa: [2, 2], girada: false }, nada] },
      ),
    ).toBe(true)
    expect(
      decides(
        m1,
        { pecas: [azul, laranjaDeitada, nada] },
        { pecas: [azul, laranjaDeitada, amarela] },
      ),
    ).toBe(true)
    expect(decides(m2, {}, { area: 42 })).toBe(true)
    expect(decides(m2, { area: 42 }, { area: 42, tirou: true })).toBe(true)
  })
})

describe('E12 · A figura que cresce', () => {
  const m1 = momento(12, 1)
  const m2 = momento(12, 2)

  test('as figuras da tabela continuam a mesma sequência da montagem', () => {
    const a = m1.config,
      b = m2.config
    if (a.mechanic !== 'aula_exp_crescer' || b.mechanic !== 'aula_exp_crescer')
      throw new Error('Mecânica inesperada')
    expect(b.inicio).toBe(a.base?.length)
    expect(b.passo).toBe(a.chega?.length)
  })

  test('M1: na parte antiga e fora das tracejadas devolvem o porquê; as 3 novas vencem', () => {
    expect(check(m1, { postas: [[6, 0]] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Essa parte já estava na figura 3. Ponha só o que chega.',
      marks: ['casa-6-0', 'velha'],
    })
    expect(
      check(m1, {
        postas: [
          [7, 0],
          [9, 0],
        ],
      }),
    ).toMatchObject({
      result: 'not_yet',
      feedback: 'Chegam 3 de cada vez. Olhe as casas tracejadas.',
      marks: ['casa-9-0'],
    })
    expect(check(m1, { postas: [[7, 0]] })).toMatchObject({
      feedback: 'Monte a figura 4. Leve as peças que chegam para as casas tracejadas.',
    })
    expect(
      check(m1, {
        postas: [
          [7, 0],
          [8, 1],
          [8, 0],
        ],
      }),
    ).toMatchObject({
      result: 'passed',
      feedback: 'Isso! A figura 3 tinha 11. Chegaram 3: a figura 4 tem 14 peças.',
    })
    invalid(m1, { postas: [[10, 0]] })
  })

  test('M2: 10 saltos mostra os saltos; 9 abre o +3 (etapa-2); a figura 10 (etapa-3): 32', () => {
    expect(check(m2, { quantosSaltos: 10 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Da 1 até a 4 são 3 saltos, não 4. Conte os saltos, não as figuras.',
      marks: ['carta-10', 'saltos'],
    })
    expect(check(m2, { quantosSaltos: 9, saltos: 4 })).toMatchObject({
      feedback: 'Isso, 9 saltos! Toque em +3 para dar cada salto.',
      marks: ['etapa-2'],
    })
    expect(check(m2, { quantosSaltos: 9, saltos: 9 })).toMatchObject({
      feedback: 'Chegou na figura 10! Quantas peças ela tem?',
      marks: ['etapa-3'],
    })
    expect(check(m2, { quantosSaltos: 9, saltos: 9, resposta: 35 })).toMatchObject({
      feedback: 'Você deu um salto a mais. Olhe a figura 9 e dê só mais um.',
      marks: ['etapa-3', 'carta-35'],
    })
    expect(check(m2, { quantosSaltos: 9, saltos: 9, resposta: 30 })).toMatchObject({
      feedback: 'Você somou só 1. Olhe a figura 9 e junte mais 3.',
    })
    expect(check(m2, { quantosSaltos: 9, saltos: 9, resposta: 32 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 9 saltos de 3 a partir do 5: a figura 10 tem 32 peças.',
    })
    invalid(m2, { saltos: 2 })
    invalid(m2, { quantosSaltos: 9, saltos: 5, resposta: 32 })
  })

  test('decide: a peça errada e a que completa; as cartas e o último salto', () => {
    expect(decides(m1, {}, { postas: [[7, 0]] })).toBe(false)
    expect(decides(m1, {}, { postas: [[9, 0]] })).toBe(true)
    expect(
      decides(
        m1,
        {
          postas: [
            [7, 0],
            [8, 0],
          ],
        },
        {
          postas: [
            [7, 0],
            [8, 0],
            [8, 1],
          ],
        },
      ),
    ).toBe(true)
    expect(decides(m2, {}, { quantosSaltos: 9 })).toBe(true)
    expect(decides(m2, { quantosSaltos: 9, saltos: 3 }, { quantosSaltos: 9, saltos: 4 })).toBe(
      false,
    )
    expect(decides(m2, { quantosSaltos: 9, saltos: 8 }, { quantosSaltos: 9, saltos: 9 })).toBe(true)
  })
})

describe('E13 · O pior caso nas caixas', () => {
  const m1 = momento(13, 1)
  const m2 = momento(13, 2)
  const em = (...caixas: number[]) => caixas.map((caixa, peca) => ({ peca, caixa }))

  test('M1: repetir cedo é recusado (a caixa treme, as vazias acendem); a 6ª garante 2', () => {
    expect(check(m1, { postas: em(0, 0) })).toMatchObject({
      result: 'not_yet',
      feedback: 'Ainda há caixas vazias. Toque em uma delas para mover a última peça.',
      marks: ['caixa-0', 'espalhar'],
    })
    expect(check(m1, { postas: em(0, 1, 2, 3, 4) })).toMatchObject({
      result: 'not_yet',
      feedback: 'Uma em cada caixa. E esta?',
      marks: ['proxima'],
    })
    expect(check(m1, { postas: em(0, 1, 2, 3, 4, 3) })).toMatchObject({
      result: 'passed',
      feedback: 'Não tem como fugir: alguma caixa fica com 2.',
    })
    invalid(m1, { postas: em(0, 0, 1) })
  })

  test('M2: a 3ª numa caixa cedo é recusada; com 8 todas têm 2; a 9ª abre a pergunta', () => {
    expect(check(m2, { postas: em(0, 0, 0) })).toMatchObject({
      feedback: 'Essa já tem 3. Toque em outra que tenha menos de 2 para mover a última peça.',
      marks: ['caixa-0', 'espalhar'],
    })
    const oito = em(0, 0, 1, 1, 2, 2, 3, 3)
    expect(check(m2, { postas: oito })).toMatchObject({
      feedback: 'Todas com 2. E a próxima peça?',
      marks: ['proxima'],
    })
    const nove = [...oito, { peca: 8, caixa: 2 }]
    expect(check(m2, { postas: nove })).toMatchObject({
      result: 'not_yet',
      feedback: 'Quantas peças, no mínimo, garantem 3 numa mesma caixa?',
      marks: ['etapa-2'],
    })
    expect(check(m2, { postas: nove, resposta: 8 })).toMatchObject({
      feedback: 'Com 8 você deixou todas com 2.',
      marks: ['etapa-2', 'carta-8'],
    })
    expect(check(m2, { postas: nove, resposta: 12 })).toMatchObject({
      feedback: 'Com 12 também dá certo. Será que dá para garantir 3 numa caixa com menos peças?',
    })
    expect(check(m2, { postas: nove, resposta: 9 })).toMatchObject({
      result: 'passed',
      feedback:
        'Isso! Com 8 dá para deixar 2 em cada caixa. A 9ª peça precisa entrar em uma delas.',
    })
    invalid(m2, { postas: oito, resposta: 9 })
    invalid(m2, { postas: [...nove, { peca: 9, caixa: 1 }] })
  })

  test('decide: a peça que passa cedo e a que garante; pôr no limite, não', () => {
    expect(decides(m1, { postas: em(0) }, { postas: em(0, 1) })).toBe(false)
    expect(decides(m1, { postas: em(0) }, { postas: em(0, 0) })).toBe(true)
    expect(decides(m1, { postas: em(0, 1, 2, 3, 4) }, { postas: em(0, 1, 2, 3, 4, 0) })).toBe(true)
    const oito = em(0, 0, 1, 1, 2, 2, 3, 3)
    const nove = [...oito, { peca: 8, caixa: 0 }]
    expect(decides(m2, { postas: oito }, { postas: nove })).toBe(true)
    expect(decides(m2, { postas: nove }, { postas: nove, resposta: 9 })).toBe(true)
  })
})
