import { describe, expect, test } from 'bun:test'
import { AULAS_INVENTOR_BASE } from '../src/activity-games/aulas-inventor'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import {
  invHistorico,
  magicoRecusa,
  maqConta,
  maqEstados,
} from '../src/activity-games/explorador/n3'
import { N3_AULAS } from '../src/activity-games/explorador/n3-aulas'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  type FaiscaGameConfig,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  isAulaExploradorMechanic,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'

const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = N3_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: aula ${aula}, momento ${m}`)
  return item
}
const stateOf = (
  item: Pick<AulaFaiscaMomento, 'config'>,
  patch: Record<string, unknown>,
): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
const check = (
  item: Pick<AulaFaiscaMomento, 'config' | 'solution'>,
  patch: Record<string, unknown>,
) => evaluateFaiscaGame(item.config, item.solution, stateOf(item, patch))
const decides = (
  item: AulaFaiscaMomento,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const invalida = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
const valida = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).not.toThrow()
const erro = (feedback: string, marks: readonly string[]) => ({
  result: 'not_yet',
  feedback,
  marks,
})

// As jogadas certas de cada momento (sem o kit), do começo à festa.
const CERTAS: Record<string, Record<string, unknown>> = {
  '18-1': { jogadas: [1, 1, -1, 1], registro: [1, 1] },
  '18-2': { jogadas: [1, 1, 1], registro: [12, 13] },
  '27-1': { casas: [null, 2, null, 3, null, 0, null, 1, null], registro: [45, 15] },
  '27-2': { casas: [null, 3, null, 4, null, 0, 2, 1, null], registro: [18] },
  '28-1': { desfeitos: [1, 0], registro: [12, 6, 17] },
  '28-2': { desfeitos: [1, 0], registro: [8] },
}
const MECANICAS: Record<number, string> = {
  18: 'aula_inv_invariante',
  27: 'aula_inv_magico',
  28: 'aula_inv_maquina',
}
const TEMAS: Record<number, string> = { 18: '#a51957', 27: '#8a5a00', 28: '#8a5a00' }
/** Os porquês de cada momento: o certo e as falas dos errados (as da SPEC). */
const PORQUES: Record<string, { certo: number; previsao: number; errados: [number, string][] }> = {
  '18-1': {
    certo: 1,
    previsao: 1,
    errados: [
      [0, 'Longe não é impossível: 13 está mais longe e dá para chegar.'],
      [2, 'Testes não bastam. Diga o que nunca muda.'],
    ],
  },
  '18-2': {
    certo: 0,
    previsao: 1,
    errados: [
      [1, 'Tentar não prova. A soma que nunca muda prova.'],
      [2, 'Par não decide aqui. O que não muda é a soma.'],
    ],
  },
  '27-1': {
    certo: 1,
    previsao: 0,
    errados: [
      [0, 'Uma linha é um caso. Por que todas? Os 45 repartidos em 3.'],
      [2, 'Cada linha tem 3 números, não 2.'],
    ],
  },
  '27-2': {
    certo: 0,
    previsao: 1,
    errados: [
      [1, 'São 3 números por linha, e cada um cresceu 1.'],
      [2, 'Uma linha é um caso. Some todos (54) e reparta em 3.'],
    ],
  },
  '28-1': {
    certo: 0,
    previsao: 1,
    errados: [
      [1, 'Não é questão de fácil: a ordem é do fim para o começo.'],
      [2, 'Mesmo com saída par, o + 5 continua sendo o último.'],
    ],
  },
  '28-2': {
    certo: 2,
    previsao: 0,
    errados: [
      [0, 'Essa ordem desfaz errado: (10 + 3) × 3 = 39.'],
      [1, '11 é o meio do caminho; falta desfazer o + 3.'],
    ],
  },
}

describe('aulas do Inventor, grupo 3 (I18, I27, I28)', () => {
  test('as três aulas têm os dois momentos, com o tema, o plano, a previsão e o porquê', () => {
    expect(Object.keys(N3_AULAS).map(Number)).toEqual([18, 27, 28])
    for (const [aula, mechanic] of Object.entries(MECANICAS)) {
      const pair = N3_AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_INVENTOR_BASE[Number(aula)]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).entries()) {
        const config = item.config as FaiscaGameConfig & {
          momento?: number
          tema?: string
          plano?: readonly string[]
          previsao?: unknown
          porque?: unknown
        }
        expect(config.mechanic).toBe(mechanic as never)
        expect(isAulaExploradorMechanic(config.mechanic)).toBe(true)
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe(TEMAS[Number(aula)])
        expect(config.plano?.length).toBeGreaterThanOrEqual(2)
        expect(config.previsao).toBeDefined()
        expect(config.porque).toBeDefined()
      }
    }
  })

  test('cada momento: schemas, sem erro editorial; previsão, brinquedo, porquê errado e certo', () => {
    for (const [aula, pair] of Object.entries(N3_AULAS))
      for (const [index, item] of pair.entries()) {
        const chave = `${aula}-${index + 1}`
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        const previsao = (config as { previsao?: { pergunta: string } }).previsao
        // A jogada inicial não passa: pede a previsão.
        expect(evaluateFaiscaGame(config, solution, start)).toMatchObject({
          result: 'not_yet',
          feedback: previsao?.pergunta,
          marks: ['previsao'],
        })
        const certa = CERTAS[chave] ?? {}
        const porques = PORQUES[chave]
        if (!porques) throw new Error(chave)
        // O brinquedo certo também pede a previsão, se ela falta.
        expect(check(item, certa).marks).toEqual(['previsao'])
        const explanation = (solution as { explanation: string }).explanation
        for (const prevista of [porques.previsao, 1 - porques.previsao]) {
          const comparacao = prevista === porques.previsao ? 'previsao-certa' : 'previsao-diferente'
          const semPorque = check(item, { ...certa, previsao: prevista })
          expect(semPorque.result).toBe('not_yet')
          expect(semPorque.marks).toEqual(['porque', comparacao])
          for (const [i, fala] of porques.errados)
            expect(check(item, { ...certa, previsao: prevista, porque: i })).toMatchObject(
              erro(fala, ['porque', `porque-${i}`, comparacao]),
            )
          expect(
            check(item, { ...certa, previsao: prevista, porque: porques.certo }),
          ).toMatchObject({ result: 'passed', feedback: explanation })
        }
        const final = stateOf(item, { ...certa, previsao: 0, porque: porques.certo })
        expect(() => parseFaiscaGameState(config, final)).not.toThrow()
        expect(
          decides(
            item,
            { ...certa, previsao: 0, porque: null },
            { ...certa, previsao: 0, porque: 1 },
          ),
        ).toBe(true)
        expect(item.hints).toHaveLength(1)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
        expect(faiscaGameHasCheckButton(config)).toBe(false)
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
        expect(learner).not.toContain('explanation')
        expect(learner).not.toContain('"erros"')
        expect(learner).not.toContain('"certo"')
        expect(learner).not.toContain('"falas"')
      }
  })

  test('erros editoriais: alvo alcançável, grade sem os números, máquina sem conta inteira', () => {
    const kit = { plano: ['Um', 'Dois'], tema: '#8a5a00' }
    const bad = [
      // O alvo tem a mesma paridade: daria para chegar.
      {
        mechanic: 'aula_inv_invariante',
        momento: 1,
        montes: [5],
        alvo: [11],
        jogadas: 4,
        lacunas: [1, 1],
      },
      // A soma do alvo é a mesma.
      {
        mechanic: 'aula_inv_invariante',
        momento: 2,
        montes: [3, 9],
        alvo: [5, 7],
        jogadas: 3,
        lacunas: [2, 2],
      },
      // As somas não cabem em 1 algarismo.
      {
        mechanic: 'aula_inv_invariante',
        momento: 2,
        montes: [3, 9],
        alvo: [5, 8],
        jogadas: 3,
        lacunas: [1, 2],
      },
      // Falta o 9 nas peças.
      {
        mechanic: 'aula_inv_magico',
        momento: 1,
        primeiro: 1,
        grade: [2, null, 6, null, 5, null, 4, null, 8],
        pecas: [1, 3, 7],
        lacunas: [2, 2],
      },
      // 17 − 4 = 13 não se divide por 2.
      {
        mechanic: 'aula_inv_maquina',
        momento: 1,
        passos: [
          { op: 'vezes', n: 2 },
          { op: 'mais', n: 4 },
        ],
        saida: 17,
        lacunas: [2, 1, 2],
      },
      // O meio 12 não cabe em 1 algarismo.
      {
        mechanic: 'aula_inv_maquina',
        momento: 1,
        passos: [
          { op: 'vezes', n: 2 },
          { op: 'mais', n: 5 },
        ],
        saida: 17,
        lacunas: [1, 1, 2],
      },
    ]
    for (const raw of bad)
      expect(FaiscaGameConfigSchema.safeParse({ ...raw, ...kit }).success).toBe(false)
    // As mesmas, com os dados da aula, passam (o erro é só o que mudou).
    expect(FaiscaGameConfigSchema.safeParse({ ...bad[0], alvo: [12], ...kit }).success).toBe(true)
    // A solução com o quadrado que não é mágico, ou o registro com outra conta.
    const m27 = momento(27, 1)
    const config27 = FaiscaGameConfigSchema.parse(m27.config)
    const naoMagico = FaiscaGameSolutionSchema.parse({
      ...m27.solution,
      grade: [2, 9, 6, 7, 5, 1, 4, 3, 8],
    })
    expect(faiscaGameSolutionIssue(config27, naoMagico)).not.toBeNull()
    const m28 = momento(28, 2)
    const config28 = FaiscaGameConfigSchema.parse(m28.config)
    const outraConta = FaiscaGameSolutionSchema.parse({
      ...m28.solution,
      registro: [{ certo: 10 }],
    })
    expect(faiscaGameSolutionIssue(config28, outraConta)).not.toBeNull()
    // O porquê sem previsão na solução (o kit).
    const semPrevisao = FaiscaGameSolutionSchema.parse({ ...m28.solution, previsao: undefined })
    expect(faiscaGameSolutionIssue(config28, semPrevisao)).not.toBeNull()
  })
})

describe('I18 · O que não muda', () => {
  const m1 = momento(18, 1)
  const m2 = momento(18, 2)
  const p = { previsao: 1 }

  test('o histórico e as jogadas possíveis', () => {
    expect(invHistorico([5], [1, 1, -1, 1])).toEqual([[5], [7], [9], [7], [9]])
    expect(invHistorico([3, 9], [1, 1, 1])).toEqual([
      [3, 9],
      [4, 8],
      [5, 7],
      [6, 6],
    ])
    valida(m1, { jogadas: [-1, -1] })
    invalida(m1, { jogadas: [-1, -1, -1] }) // 5 → 3 → 1 → não dá para tirar 2 de 1
    invalida(m1, { jogadas: [1, 1, 1, 1, 1] }) // depois de 4, é o registro
    invalida(m1, { jogadas: [1, 1], registro: [1, null] })
    invalida(m1, { jogadas: [1, 1, 1, 1], registro: [null, 1] })
    invalida(m1, { jogadas: [1, 1, 1, 1], registro: [12, null] })
    invalida(m2, { jogadas: [-1] })
    valida(m2, { jogadas: [1, 1, 1], registro: [27, null] })
  })

  test('M1: 4 jogadas pintam o histórico (etapa 2); a sobra 1, depois a sobra fica (etapa 3)', () => {
    expect(check(m1, { ...p, jogadas: [1, 1] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Cada jogada põe 2 ou tira 2. Jogue 4 vezes e olhe o histórico.',
    })
    expect(check(m1, { ...p, jogadas: [1, 1, -1, 1] })).toMatchObject({
      result: 'not_yet',
      feedback:
        'Olhe o histórico: todos são ímpares! E 12 é par. Registro: 5 em pares, sobra quanto?',
      marks: ['etapa-2'],
    })
    expect(check(m1, { ...p, jogadas: [1, 1, -1, 1], registro: [1, null] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso: sobra 1. E quando a jogada põe ou tira 2, essa sobra muda?',
      marks: ['etapa-3'],
    })
  })

  test('M1: os porquês das duas lacunas', () => {
    const j = { ...p, jogadas: [1, 1, -1, 1] }
    expect(check(m1, { ...j, registro: [2, null] })).toMatchObject(
      erro('2 são os pares. A sobra é a peça sem par.', ['lacuna', 'lacuna-0', 'etapa-2']),
    )
    expect(check(m1, { ...j, registro: [5, null] })).toMatchObject({
      feedback: '5 são todas as peças. Quantas ficam sem par?',
    })
    expect(check(m1, { ...j, registro: [0, null] })).toMatchObject({
      feedback: 'Olhe o desenho: uma peça ficou sem par.',
    })
    expect(check(m1, { ...j, registro: [4, null] })).toMatchObject({
      feedback: 'Se sobrassem 2, elas formariam mais um par.',
    })
    expect(check(m1, { ...j, registro: [1, 0] })).toMatchObject(
      erro('+2 ou −2 põe ou tira um par inteiro: a peça sem par não sai.', [
        'lacuna',
        'lacuna-1',
        'etapa-3',
      ]),
    )
    expect(check(m1, { ...j, registro: [1, 3] })).toMatchObject({
      feedback: 'Os 2 que entram formam um par novo: a sobra não muda.',
    })
    expect(check(m1, { ...j, registro: [1, 7] })).toMatchObject({
      feedback: 'A jogada mexe só em pares: a sobra continua a de antes.',
    })
  })

  test('M2: 3 passes; (5, 7) não é (5, 8); 12 e 13; os porquês', () => {
    const j = { ...p, jogadas: [1, 1, 1] }
    expect(check(m2, { ...p, jogadas: [1] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Passe 1 de b para a, 3 vezes, e olhe o histórico.',
    })
    expect(check(m2, j)).toMatchObject({
      result: 'not_yet',
      feedback: 'O a passou por 5, mas o b estava em 7, não em 8. Some a 1ª dupla: 3 + 9.',
      marks: ['etapa-2'],
    })
    expect(check(m2, { ...j, registro: [27, null] })).toMatchObject(
      erro('Aqui é somar, não multiplicar: 3 mais 9.', ['lacuna', 'lacuna-0', 'etapa-2']),
    )
    expect(check(m2, { ...j, registro: [13, null] })).toMatchObject({
      feedback: 'Some as duas quantidades da 1ª dupla: 3 e 9.',
    })
    expect(check(m2, { ...j, registro: [12, null] })).toMatchObject({
      feedback: 'Isso: 12. Veja o histórico: toda dupla soma 12. E o alvo, 5 + 8?',
      marks: ['etapa-3'],
    })
    expect(check(m2, { ...j, registro: [12, 12] })).toMatchObject({
      feedback: '5 + 8 não dá 12. Conte de novo: 5 mais 8.',
    })
    expect(check(m2, { ...j, registro: [12, 40] })).toMatchObject({
      feedback: 'Aqui é somar, não multiplicar: 5 mais 8.',
    })
    expect(check(m2, { ...j, registro: [12, 14] })).toMatchObject({
      feedback: 'Confira: some 5 e 8.',
    })
  })

  test('decide: a última jogada, cada número e o porquê; as do meio só guiam', () => {
    expect(decides(m1, { jogadas: [] }, { jogadas: [1] })).toBe(false)
    expect(decides(m1, { jogadas: [1, 1, -1] }, { jogadas: [1, 1, -1, 1] })).toBe(true)
    expect(
      decides(m1, { jogadas: [1, 1, -1, 1] }, { jogadas: [1, 1, -1, 1], registro: [2, null] }),
    ).toBe(true)
    expect(decides(m2, { jogadas: [1, 1] }, { jogadas: [1, 1, 1] })).toBe(true)
  })
})

describe('I27 · O quadrado mágico', () => {
  const m1 = momento(27, 1)
  const m2 = momento(27, 2)
  const p = { previsao: 0 }
  const reg1 = { ...p, registro: [45, 15] }
  /** As casas com a peça `peca` na casa `k` (índices das peças: 1, 3, 7, 9 → 0…3). */
  const com = (pares: [number, number][]) => {
    const casas: (number | null)[] = Array(9).fill(null)
    for (const [k, peca] of pares) casas[k] = peca
    return casas
  }

  test('as jogadas possíveis: peça na casa vazia, só depois do registro', () => {
    valida(m1, { registro: [45, 15], casas: com([[1, 2]]) })
    invalida(m1, { registro: [45, null], casas: com([[1, 2]]) })
    invalida(m1, { registro: [45, 15], casas: com([[0, 2]]) }) // casa que já vem com o 2
    invalida(m1, {
      registro: [45, 15],
      casas: com([
        [1, 2],
        [3, 2],
      ]),
    })
    invalida(m1, { registro: [45, 15], casas: com([[1, 4]]) })
  })

  test('M1: 45, depois 15 (etapas 1 e 2); a grade (etapa 3)', () => {
    expect(check(m1, p)).toMatchObject({
      result: 'not_yet',
      feedback: 'Qual é a soma de cada linha? Siga o plano: primeiro some todos, de 1 a 9.',
      marks: ['etapa-1'],
    })
    expect(check(m1, { ...p, registro: [36, null] })).toMatchObject(
      erro('Faltou o 9.', ['lacuna', 'lacuna-0', 'etapa-1']),
    )
    expect(check(m1, { ...p, registro: [9, null] })).toMatchObject({
      feedback: '9 é o último número. Some todos, de 1 a 9.',
    })
    expect(check(m1, { ...p, registro: [44, null] })).toMatchObject({
      feedback: 'Some de novo: 1 + 9, 2 + 8… dá para juntar de 10 em 10.',
    })
    expect(check(m1, { ...p, registro: [45, null] })).toMatchObject({
      feedback: 'Isso: 45. As 3 linhas usam todos os números. Quanto fica em cada uma?',
      marks: ['etapa-2'],
    })
    expect(check(m1, { ...p, registro: [45, 9] })).toMatchObject(
      erro('9 é o maior número, não a soma da linha.', ['lacuna', 'lacuna-1', 'etapa-2']),
    )
    expect(check(m1, { ...p, registro: [45, 45] })).toMatchObject({
      feedback: '45 é a soma de todos. Reparta em 3 linhas.',
    })
    expect(check(m1, { ...p, registro: [45, 42] })).toMatchObject({
      feedback: 'Repartir em 3 é dividir em 3 partes iguais.',
    })
    expect(check(m1, { ...p, registro: [45, 14] })).toMatchObject({
      feedback: 'Reparta 45 em 3 partes iguais.',
    })
    expect(check(m1, reg1)).toMatchObject({
      feedback: 'Isso: cada linha soma 15. Complete a grade: toque numa peça e depois numa casa.',
      marks: ['etapa-3'],
    })
    expect(check(m1, { ...reg1, casas: com([[1, 2]]) })).toMatchObject({
      feedback: 'Isso! Confira os totais. Qual é a próxima?',
      marks: ['etapa-3'],
    })
  })

  test('M1: a peça que estoura volta, com a soma marcada', () => {
    // O 9 em cima: a 1ª linha dá 17.
    expect(check(m1, { ...reg1, casas: com([[1, 3]]) })).toMatchObject(
      erro('Essa linha passou de 15.', ['volta-1', 'casa-1', 'linha-0', 'etapa-3']),
    )
    // O 1 em cima: a 1ª linha fecha com 9.
    expect(check(m1, { ...reg1, casas: com([[1, 0]]) })).toMatchObject(
      erro('Essa linha ficou com 9, menos que 15.', ['volta-1', 'casa-1', 'linha-0', 'etapa-3']),
    )
    // O 3 à direita: a 3ª coluna dá 17.
    expect(check(m1, { ...reg1, casas: com([[5, 1]]) })).toMatchObject({
      feedback: 'Essa coluna passou de 15.',
      marks: ['volta-5', 'casa-5', 'linha-5', 'etapa-3'],
    })
  })

  test('M2: só a soma da linha (etapa 1), os porquês; a grade (etapa 2)', () => {
    expect(check(m2, { previsao: 1 })).toMatchObject({
      feedback: 'Agora os números vão de 2 a 10. Quanto soma cada linha? Use o teclado.',
      marks: ['etapa-1'],
    })
    expect(check(m2, { previsao: 1, registro: [15] })).toMatchObject(
      erro('Os números agora vão de 2 a 10: a soma de todos é 54.', [
        'lacuna',
        'lacuna-0',
        'etapa-1',
      ]),
    )
    expect(check(m2, { previsao: 1, registro: [54] })).toMatchObject({
      feedback: '54 é a soma de todos. Reparta em 3 linhas.',
    })
    expect(check(m2, { previsao: 1, registro: [10] })).toMatchObject({
      feedback: '10 é o maior número, não a soma da linha.',
    })
    expect(check(m2, { previsao: 1, registro: [17] })).toMatchObject({
      feedback: 'Some de 2 até 10 e reparta em 3 partes iguais.',
    })
    const r = { previsao: 1, registro: [18] }
    expect(check(m2, r)).toMatchObject({
      feedback: 'Isso: 18. Complete a grade: comece por uma linha com uma casa só vazia.',
      marks: ['etapa-2'],
    })
    // As peças: 2, 4, 5, 8, 10 → 0…4. O 10 em cima passa de 18.
    expect(check(m2, { ...r, casas: com([[1, 4]]) })).toMatchObject(
      erro('Essa linha passou de 18.', ['volta-1', 'casa-1', 'linha-0', 'etapa-2']),
    )
    // O 4 na casa 3: nenhuma soma fecha nem estoura, mas não é a peça de lá.
    expect(check(m2, { ...r, casas: com([[3, 1]]) })).toMatchObject(
      erro('Ainda não dá para conferir. Comece por uma linha com uma casa só vazia.', [
        'volta-3',
        'casa-3',
        'etapa-2',
      ]),
    )
    expect(magicoRecusa([3, null, 7, 4, 6, null, null, null, 9], 3, 18).linha).toBeNull()
  })

  test('decide: cada peça posta, cada número e o porquê', () => {
    expect(decides(m1, reg1, { ...reg1, casas: com([[1, 2]]) })).toBe(true)
    expect(decides(m1, { registro: [45, null] }, { registro: [45, 15] })).toBe(true)
    expect(decides(m1, { casas: com([[1, 2]]) }, { casas: com([[1, 2]]) })).toBe(false)
  })
})

describe('I28 · A máquina', () => {
  const m1 = momento(28, 1)
  const m2 = momento(28, 2)

  test('os estados e a conta para a frente', () => {
    const c1 = m1.config as Parameters<typeof maqEstados>[0]
    const c2 = m2.config as Parameters<typeof maqEstados>[0]
    expect(maqEstados(c1)).toEqual({ entrada: 6, meio: 12, saida: 17 })
    expect(maqEstados(c2)).toEqual({ entrada: 8, meio: 11, saida: 33 })
    expect(maqConta(c1, 6)).toBe('6 × 2 + 5')
    expect(maqConta(c2, 8)).toBe('(8 + 3) × 3')
  })

  test('as jogadas possíveis: do fim para o começo, um registro de cada vez', () => {
    invalida(m1, { desfeitos: [0] })
    valida(m1, { desfeitos: [1] })
    valida(m1, { desfeitos: [1], registro: [22, null, null] })
    invalida(m1, { desfeitos: [], registro: [12, null, null] })
    invalida(m1, { desfeitos: [1, 0], registro: [null, null, null] })
    invalida(m1, { desfeitos: [1], registro: [12, 6, null] })
    invalida(m1, { desfeitos: [1, 1] })
    invalida(m2, { desfeitos: [1], registro: [8] })
    valida(m2, { desfeitos: [1, 0], registro: [10] })
  })

  test('M1: − 5, ÷ 2 e conferir (etapas 1, 2, 3), com os porquês', () => {
    const p = { previsao: 0 }
    expect(check(m1, p)).toMatchObject({
      feedback: 'Saiu 17. Qual era a entrada? Desfaça um passo.',
      marks: ['etapa-1'],
    })
    expect(check(m1, { ...p, desfeitos: [1] })).toMatchObject({
      feedback: 'Desfazer o + 5 é tirar 5. Quanto é 17 − 5?',
      marks: ['etapa-1'],
    })
    expect(check(m1, { ...p, desfeitos: [1], registro: [22, null, null] })).toMatchObject(
      erro('Desfazer o + 5 é tirar 5, não somar.', ['lacuna', 'lacuna-0', 'etapa-1']),
    )
    expect(check(m1, { ...p, desfeitos: [1], registro: [11, null, null] })).toMatchObject({
      feedback: 'Confira: 17 menos 5.',
    })
    expect(check(m1, { ...p, desfeitos: [1], registro: [12, null, null] })).toMatchObject({
      feedback: 'Isso: antes do + 5 era 12. Agora desfaça o × 2.',
      marks: ['etapa-2'],
    })
    const d = { ...p, desfeitos: [1, 0] }
    expect(check(m1, { ...d, registro: [12, null, null] })).toMatchObject({
      feedback: 'Desfazer o × 2 é dividir por 2. Quanto é 12 ÷ 2?',
      marks: ['etapa-2'],
    })
    expect(check(m1, { ...d, registro: [12, 9, null] })).toMatchObject(
      erro('Reparta 12 em 2 partes iguais.', ['lacuna', 'lacuna-1', 'etapa-2']),
    )
    expect(check(m1, { ...d, registro: [12, 6, null] })).toMatchObject({
      feedback: 'A entrada é 6? Confira: rode a máquina para a frente. 6 × 2 + 5 é quanto?',
      marks: ['etapa-3'],
    })
    expect(check(m1, { ...d, registro: [12, 6, 12] })).toMatchObject(
      erro('Falta o + 5: 6 × 2 dá 12, e depois soma 5.', ['lacuna', 'lacuna-2', 'etapa-3']),
    )
    expect(check(m1, { ...d, registro: [12, 6, 16] })).toMatchObject({
      feedback: 'Rode na ordem da máquina: primeiro × 2, depois + 5.',
    })
  })

  test('M2: desfazer os dois e digitar a entrada; 10, 11, 30 e 14 dizem o porquê', () => {
    const p = { previsao: 0 }
    expect(check(m2, { ...p, desfeitos: [1] })).toMatchObject({
      feedback: 'O × 3 foi desfeito. Guarde o resultado de cabeça e desfaça o + 3.',
      marks: ['etapa-2'],
    })
    const d = { ...p, desfeitos: [1, 0] }
    expect(check(m2, d)).toMatchObject({
      feedback: 'Os dois passos foram desfeitos. Qual era a entrada? Faça as contas e digite.',
      marks: ['etapa-3'],
    })
    expect(check(m2, { ...d, registro: [10] })).toMatchObject(
      erro('Confira: (10 + 3) × 3 = 39. O último passo foi × 3.', [
        'lacuna',
        'lacuna-0',
        'etapa-3',
      ]),
    )
    expect(check(m2, { ...d, registro: [11] })).toMatchObject({
      feedback: '11 é o meio do caminho: falta desfazer o + 3.',
    })
    expect(check(m2, { ...d, registro: [30] })).toMatchObject({
      feedback: '33 − 3 desfaz o + 3 primeiro. O último passo foi × 3.',
    })
    expect(check(m2, { ...d, registro: [14] })).toMatchObject({
      feedback: 'Desfazer o + 3 é tirar 3, não somar.',
    })
    expect(check(m2, { ...d, registro: [7] })).toMatchObject({
      feedback: 'Desfaça os dois passos: primeiro o × 3, depois o + 3.',
    })
  })

  test('decide: cada passo desfeito, cada número e o porquê', () => {
    expect(decides(m1, { desfeitos: [] }, { desfeitos: [1] })).toBe(true)
    expect(decides(m2, { desfeitos: [1] }, { desfeitos: [1, 0] })).toBe(true)
    expect(decides(m2, { desfeitos: [1, 0] }, { desfeitos: [1, 0], registro: [8] })).toBe(true)
    expect(decides(m2, { desfeitos: [1] }, { desfeitos: [1] })).toBe(false)
  })
})
