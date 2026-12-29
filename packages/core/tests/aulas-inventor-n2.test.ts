import { describe, expect, test } from 'bun:test'
import { AULAS_INVENTOR_BASE } from '../src/activity-games/aulas-inventor'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { isAulaExploradorMechanic } from '../src/activity-games/explorador'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { invMalhaQuadErro } from '../src/activity-games/explorador/n2'
import { N2_AULAS } from '../src/activity-games/explorador/n2-aulas'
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

const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = N2_AULAS[aula]?.[m - 1]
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
const check = (item: AulaFaiscaMomento, patch: Record<string, unknown>) => {
  const state = stateOf(item, patch)
  // Toda jogada conferida é uma jogada possível.
  expect(() => parseFaiscaGameState(item.config, state)).not.toThrow()
  return evaluateFaiscaGame(item.config, item.solution, state)
}
const decides = (
  item: AulaFaiscaMomento,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const invalida = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
/** O erro devolve o seu porquê, exato, e as marcas pedidas (entre outras). */
const erro = (
  item: AulaFaiscaMomento,
  patch: Record<string, unknown>,
  feedback: string,
  marks: readonly string[] = [],
) => {
  const result = check(item, patch)
  expect(result.result).toBe('not_yet')
  expect(result.feedback).toBe(feedback)
  for (const mark of marks) expect(result.marks ?? []).toContain(mark)
  return result
}
const porqueDe = (item: AulaFaiscaMomento) =>
  (item.solution as { porque: { certo: number; falas: readonly string[] } }).porque
const previsaoDe = (item: AulaFaiscaMomento) => (item.solution as { previsao: number }).previsao
const explanation = (item: AulaFaiscaMomento) =>
  (item.solution as { explanation: string }).explanation

/** O brinquedo certo de cada momento (sem a previsão nem o porquê). */
const BRINQUEDO: Record<string, Record<string, unknown>> = {
  '10-1': { caminho: 'xxxyyyy', registro: [400, 20] },
  '10-2': { caminho: 'xxxyyyy', registro: [40] },
  '13-1': { camadas: 2, despejos: 3, registro: [60, 20] },
  '13-2': { camadas: 2, despejos: 3, registro: [32] },
  '16-1': {
    tirada: 1,
    fracoes: [
      [2, 7],
      [1, 6],
      [2, 42],
    ],
  },
  '16-2': {
    tirada: 0,
    fracoes: [
      [null, null],
      [3, 7],
      [12, 56],
    ],
  },
}
const MECANICAS: Record<number, string> = {
  10: 'aula_inv_malha',
  13: 'aula_inv_piramide',
  16: 'aula_inv_urna',
}
const TEMAS: Record<number, string> = { 10: '#0b7a54', 13: '#b5470a', 16: '#b5470a' }

/** Com a previsão certa e o porquê `i`. */
const comPorque = (item: AulaFaiscaMomento, chave: string, porque: number | null) => ({
  ...BRINQUEDO[chave],
  previsao: previsaoDe(item),
  porque,
})

describe('aulas do Inventor, grupo 2 (I10, I13, I16)', () => {
  test('as três aulas têm os dois momentos, no catálogo, com o plano e o tema do módulo', () => {
    expect(Object.keys(N2_AULAS).map(Number)).toEqual([10, 13, 16])
    for (const [aula, pair] of Object.entries(N2_AULAS)) {
      expect(pair).toHaveLength(2)
      expect(AULAS_INVENTOR_BASE[Number(aula)]).toBe(pair)
      for (const [index, item] of pair.entries()) {
        expect(item.config.mechanic).toBe(MECANICAS[Number(aula)] as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        const config = item.config as Record<string, unknown>
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe(TEMAS[Number(aula)])
        expect((config.plano as string[]).length).toBeGreaterThanOrEqual(2)
        expect(config.previsao).toBeDefined()
        expect(config.porque).toBeDefined()
      }
    }
  })

  test('cada momento é válido, sem erro editorial; o começo pede a previsão; o certo passa', () => {
    for (const [aula, pair] of Object.entries(N2_AULAS))
      for (const [index, item] of pair.entries()) {
        const chave = `${aula}-${index + 1}`
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(start.play).toMatchObject({ previsao: null, porque: null })
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(faiscaGameHasCheckButton(config)).toBe(false)
        // A jogada inicial não passa: pede a previsão (a pergunta da config).
        const inicial = evaluateFaiscaGame(config, solution, start)
        expect(inicial.result).toBe('not_yet')
        expect(inicial.feedback).toBe(
          (item.config as { previsao: { pergunta: string } }).previsao.pergunta,
        )
        expect(inicial.marks).toEqual(['previsao'])
        // Mesmo com o brinquedo certo, sem previsão não passa.
        expect(check(item, BRINQUEDO[chave] ?? {}).marks).toEqual(['previsao'])
        expect(item.hints).toHaveLength(1)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
        // Com a previsão e o brinquedo certo, pede o porquê (e compara com a previsão).
        const porque = porqueDe(item)
        const pergunta = (item.config as { porque: { pergunta: string } }).porque.pergunta
        const semPorque = check(item, comPorque(item, chave, null))
        expect(semPorque.result).toBe('not_yet')
        expect(semPorque.feedback).toBe(pergunta)
        expect(semPorque.marks).toEqual(['porque', 'previsao-certa'])
        const outra = (previsaoDe(item) + 1) % 2
        expect(check(item, { ...BRINQUEDO[chave], previsao: outra }).marks).toEqual([
          'porque',
          'previsao-diferente',
        ])
        // Os dois porquês errados devolvem a fala exata; o certo passa com a festa.
        for (const i of [0, 1, 2]) {
          const antes = comPorque(item, chave, null)
          expect(decides(item, antes, comPorque(item, chave, i))).toBe(true)
          const result = check(item, comPorque(item, chave, i))
          expect(result.feedback).toBe(porque.falas[i] as string)
          if (i === porque.certo) expect(result.result).toBe('passed')
          else {
            expect(result.result).toBe('not_yet')
            expect(result.marks).toEqual(['porque', `porque-${i}`, 'previsao-certa'])
          }
        }
        expect(porque.falas[porque.certo]).toBe(explanation(item))
        // A solução não vai para a criança.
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
        for (const privado of ['explanation', 'falas', 'realce', 'erros', 'certo', 'outro'])
          expect(learner).not.toContain(`"${privado}"`)
      }
  })

  test('o certo do porquê muda de lugar entre os momentos', () => {
    for (const pair of Object.values(N2_AULAS))
      expect(porqueDe(pair[0]).certo).not.toBe(porqueDe(pair[1]).certo)
  })

  test('erros editoriais: a config e a solução batem com o brinquedo', () => {
    const cfg = (aula: number, m: 1 | 2): Record<string, unknown> => ({
      ...momento(aula, m).config,
    })
    const bad: unknown[] = [
      { ...cfg(10, 1), alvo: [4, 4] },
      { ...cfg(10, 1), alvo: [2, 4] },
      { ...cfg(10, 1), lacunas: [{ caixas: 1, max: 1 }] },
      {
        ...cfg(10, 1),
        lacunas: [
          { caixas: 2, max: 2 },
          { caixas: 2, max: 2 },
        ],
      },
      { ...cfg(10, 2), lacunas: [{ caixas: 3, max: 2 }] },
      { ...cfg(13, 1), largura: 5, profundidade: 5, altura: 1 },
      { ...cfg(13, 1), lacunas: [{ caixas: 1, max: 1 }] },
      { ...cfg(16, 1), urna: 'BBBABB' },
      { ...cfg(16, 1), urna: 'AAA' },
      { ...cfg(16, 1), urna: 'ABC' },
      { ...cfg(16, 1), card: { options: [], toyPrompt: 'x' } },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const erros: [AulaFaiscaMomento, Record<string, unknown>][] = [
      [momento(10, 1), { registro: [{ certo: 400 }, { certo: 28 }] }],
      [momento(10, 1), { registro: [{ certo: 400 }] }],
      [momento(10, 1), { realce: [{ lacuna: 0, marca: 'eixo' }] }],
      [momento(10, 2), { registro: [{ certo: 40, erros: [{ valor: 16000, fala: 'x' }] }] }],
      [momento(13, 1), { registro: [{ certo: 60 }, { certo: 30 }] }],
      [momento(13, 2), { registro: [{ certo: 96 }] }],
      [momento(16, 1), { fracoes: [{ certo: [2, 5] }, { certo: [1, 6] }, { certo: [2, 42] }] }],
      [momento(16, 1), { fracoes: [{ certo: [2, 7] }, { certo: [2, 7] }, { certo: [2, 42] }] }],
      [momento(16, 2), { fracoes: [{ certo: [4, 8] }, { certo: [3, 7] }, { certo: [1, 4] }] }],
      [
        momento(16, 1),
        {
          fracoes: [
            { certo: [2, 7], erros: [{ fracao: [4, 14], fala: 'x' }] },
            { certo: [1, 6] },
            { certo: [1, 21] },
          ],
        },
      ],
      [momento(16, 1), { previsao: 2 }],
      [momento(16, 1), { porque: undefined }],
    ]
    for (const [item, patch] of erros)
      expect(
        faiscaGameSolutionIssue(
          FaiscaGameConfigSchema.parse(item.config),
          FaiscaGameSolutionSchema.parse({ ...item.solution, ...patch }),
        ),
      ).not.toBeNull()
  })
})

describe('I10 · A malha e a distância', () => {
  const m1 = momento(10, 1)
  const m2 = momento(10, 2)
  const p = { previsao: 0 }

  test('M1: andar dentro do caminho a tela guia; passar de B e o par trocado têm o porquê', () => {
    erro(
      m1,
      { ...p, caminho: 'x' },
      'Leve o ponto até B = (12, 16). Primeiro x, para a direita; depois y, para cima.',
      ['etapa-1'],
    )
    expect(decides(m1, { ...p, caminho: '' }, { ...p, caminho: 'x' })).toBe(false)
    expect(decides(m1, { ...p, caminho: 'xxx' }, { ...p, caminho: 'xxxx' })).toBe(true)
    erro(m1, { ...p, caminho: 'xxxx' }, 'Passou: x de B é 12. Use desfazer.', ['etapa-1'])
    erro(m1, { ...p, caminho: 'yyyyy' }, 'Passou: y de B é 16. Use desfazer.', ['etapa-1'])
    erro(
      m1,
      { ...p, caminho: 'xxxxyyy' },
      'O par é (x, y): primeiro 12 para a direita, depois 16 para cima.',
      ['trocou'],
    )
    erro(
      m1,
      { ...p, caminho: 'yyyxxxx' },
      'O par é (x, y): primeiro 12 para a direita, depois 16 para cima.',
      ['trocou'],
    )
    // Desfazer não decide (a tela diz “Voltou para …”).
    expect(decides(m1, { ...p, caminho: 'xxxx' }, { ...p, caminho: 'xxx' })).toBe(false)
    invalida(m1, { caminho: 'xxxxxx' })
    invalida(m1, { caminho: 'xxa' })
    invalida(m1, { caminho: 'xx', registro: [400] })
  })

  test('M1: em B, a soma dos quadrados (28 acende a malha; 144 é um quadrado só) e AB', () => {
    expect(decides(m1, { ...p, caminho: 'xxxyyy' }, { ...p, caminho: 'xxxyyyy' })).toBe(true)
    erro(
      m1,
      { ...p, caminho: 'xxxyyyy' },
      'Chegou em B! Os lados medem 12 e 16. Some os quadrados: 144 + 256.',
      ['etapa-2'],
    )
    erro(
      m1,
      { ...p, caminho: 'yyyyxxx', registro: [28] },
      '12 + 16 soma os lados. Aqui some os quadrados: 144 + 256.',
      ['lacuna', 'lacuna-0', 'malha', 'etapa-2'],
    )
    erro(
      m1,
      { ...p, caminho: 'xxxyyyy', registro: [144] },
      'Esse é um quadrado só. Some os dois.',
      ['lacuna-0', 'quad'],
    )
    erro(
      m1,
      { ...p, caminho: 'xxxyyyy', registro: [300] },
      'Some os números dos dois quadrados: 144 e 256.',
      ['lacuna-0', 'quad'],
    )
    erro(
      m1,
      { ...p, caminho: 'xxxyyyy', registro: [400] },
      'Isso: AB × AB = 400. Que número vezes ele mesmo dá 400?',
      ['etapa-3'],
    )
    erro(
      m1,
      { ...p, caminho: 'xxxyyyy', registro: [400, 28] },
      'Pela malha são 28. AB é a reta, mais curta.',
      ['lacuna-1', 'malha', 'etapa-3'],
    )
    erro(m1, { ...p, caminho: 'xxxyyyy', registro: [400, 400] }, '400 é AB vezes AB.', [
      'lacuna-1',
      'quad',
    ])
    erro(
      m1,
      { ...p, caminho: 'xxxyyyy', registro: [400, 19] },
      '19 × 19 = 361. Ainda falta para 400.',
      ['lacuna-1'],
    )
    expect(
      decides(
        m1,
        { ...p, caminho: 'xxxyyyy', registro: [400] },
        { ...p, caminho: 'xxxyyyy', registro: [400, 20] },
      ),
    ).toBe(true)
    invalida(m1, { caminho: 'xxxyyyy', registro: [null, 20] })
    invalida(m1, { caminho: 'xxxyyyy', registro: [4000] })
  })

  test('M2: cada quadrado vale 8; sem o registro do meio; 56, 1600 e 80', () => {
    erro(
      m2,
      { ...p, caminho: 'xxxxyyy' },
      'O par é (x, y): primeiro 24 para a direita, depois 32 para cima.',
      ['trocou'],
    )
    erro(
      m2,
      { ...p, caminho: 'xxxyyyy' },
      'Chegou em B! Os lados medem 24 e 32. Quanto mede a reta AB?',
      ['etapa-2'],
    )
    erro(m2, { ...p, caminho: 'xxxyyyy', registro: [56] }, 'Pela malha são 56. AB é a reta.', [
      'lacuna-0',
      'malha',
    ])
    erro(m2, { ...p, caminho: 'xxxyyyy', registro: [1600] }, '1600 é AB vezes AB.', ['quad'])
    erro(m2, { ...p, caminho: 'xxxyyyy', registro: [80] }, '80 × 80 = 6400. Passou de 1600.')
    expect(invMalhaQuadErro(200, 400)).toBe('Procure o número que, vezes ele mesmo, dá 400.')
    invalida(m2, { caminho: 'xxxyyyy', registro: [16000] })
  })
})

describe('I13 · A pirâmide no prisma', () => {
  const m1 = momento(13, 1)
  const m2 = momento(13, 2)
  const p = { previsao: 1 }

  test('M1: monta o prisma por camadas; 30 × 2 = 60 (32 somou, 30 é uma camada)', () => {
    erro(m1, { ...p, camadas: 1 }, 'Monte o prisma de base 30 e altura 2, uma camada por vez.', [
      'etapa-1',
    ])
    expect(decides(m1, { ...p, camadas: 0 }, { ...p, camadas: 1 })).toBe(false)
    expect(decides(m1, { ...p, camadas: 1 }, { ...p, camadas: 2 })).toBe(true)
    erro(m1, { ...p, camadas: 2 }, 'Duas camadas de 30. Complete o registro: 30 × 2 = ?', [
      'etapa-1',
    ])
    erro(m1, { ...p, camadas: 2, registro: [32] }, '30 + 2 soma. São 2 camadas de 30: 30 × 2.', [
      'lacuna',
      'lacuna-0',
      'prisma',
    ])
    erro(m1, { ...p, camadas: 2, registro: [30] }, '30 é uma camada só. O prisma tem 2 camadas.', [
      'prisma',
    ])
    erro(m1, { ...p, camadas: 2, registro: [50] }, 'Conte: são 2 camadas de 30 cubinhos.', [
      'prisma',
    ])
    invalida(m1, { camadas: 3 })
    invalida(m1, { camadas: 1, registro: [60] })
    invalida(m1, { camadas: 2, despejos: 1 })
  })

  test('M1: despejar 3 vezes enche; 60 ÷ 3 = 20 (30 é a base, 60 o prisma, 57 tirou 3)', () => {
    const cheio = { ...p, camadas: 2, registro: [60] }
    erro(m1, cheio, 'Isso: 60 cubinhos. Agora o prisma é uma caixa vazia. Despeje a pirâmide.', [
      'etapa-2',
    ])
    expect(decides(m1, { ...cheio, despejos: 1 }, { ...cheio, despejos: 2 })).toBe(false)
    expect(decides(m1, { ...cheio, despejos: 2 }, { ...cheio, despejos: 3 })).toBe(true)
    erro(
      m1,
      { ...cheio, despejos: 2 },
      'Isso: 60 cubinhos. Agora o prisma é uma caixa vazia. Despeje a pirâmide.',
    )
    const tres = { ...cheio, despejos: 3 }
    erro(m1, tres, 'Três pirâmides encheram o prisma! Complete: 60 ÷ 3 = ?', ['etapa-3'])
    erro(m1, { ...tres, registro: [60, 30] }, '30 é a área da base.', ['lacuna-1', 'base'])
    erro(m1, { ...tres, registro: [60, 60] }, '60 é o prisma todo. A pirâmide enche um terço.', [
      'prisma',
    ])
    erro(
      m1,
      { ...tres, registro: [60, 57] },
      '60 − 3 tira 3. A pirâmide é um terço: divida 60 em 3.',
    )
    erro(
      m1,
      { ...tres, registro: [60, 15] },
      'Três pirâmides fazem 60. Divida 60 em 3 partes iguais.',
    )
    invalida(m1, { ...cheio, despejos: 2, registro: [60, 20] })
    invalida(m1, { ...tres, registro: [60, 200] })
  })

  test('M2: base 48; sem o registro do prisma; 96, 48 e 16', () => {
    expect(decides(m2, { ...p, camadas: 1 }, { ...p, camadas: 2 })).toBe(true)
    erro(
      m2,
      { ...p, camadas: 2 },
      'Duas camadas de 48: o prisma está pronto. Agora o prisma é uma caixa vazia. Despeje a pirâmide cheia de areia.',
      ['etapa-2'],
    )
    const tres = { ...p, camadas: 2, despejos: 3 }
    erro(m2, tres, 'Três pirâmides encheram o prisma. Qual é o volume da pirâmide?', ['etapa-3'])
    erro(m2, { ...tres, registro: [96] }, '96 é o prisma inteiro.', ['prisma'])
    erro(m2, { ...tres, registro: [48] }, '48 é a área da base.', ['base'])
    erro(m2, { ...tres, registro: [16] }, 'Um terço de 96, e não de 48.', ['base'])
    erro(
      m2,
      { ...tres, registro: [24] },
      'O prisma tem 2 camadas de 48. A pirâmide enche um terço dele.',
      ['prisma'],
    )
  })
})

describe('I16 · A urna', () => {
  const m1 = momento(16, 1)
  const m2 = momento(16, 2)
  const p = { previsao: 1 }
  const f = (...pares: (readonly (number | null)[])[]) => {
    const out = [...pares]
    while (out.length < 3) out.push([null, null])
    return out
  }

  test('M1: a 1ª fração (2/5, 1/2 e iguais, 5/7) e só depois tirar uma A', () => {
    erro(
      m1,
      { ...p },
      'Na urna há peças A e B. Qual é a chance de a 1ª ser A? Complete a fração.',
      ['etapa-1'],
    )
    // Só em cima não decide (o teclado vai para baixo).
    expect(decides(m1, { ...p }, { ...p, fracoes: f([2, null]) })).toBe(false)
    expect(decides(m1, { ...p, fracoes: f([2, null]) }, { ...p, fracoes: f([2, 5]) })).toBe(true)
    erro(m1, { ...p, fracoes: f([2, 5]) }, 'O total são 7 peças, A e B juntas.', [
      'fracao',
      'fracao-0',
      'etapa-1',
    ])
    erro(m1, { ...p, fracoes: f([1, 2]) }, 'A e B não têm a mesma chance: são 2 A e 5 B.', [
      'fracao-0',
    ])
    erro(m1, { ...p, fracoes: f([3, 6]) }, 'A e B não têm a mesma chance: são 2 A e 5 B.')
    erro(m1, { ...p, fracoes: f([5, 7]) }, '5 em 7 são as B. Em cima vão as A.')
    erro(m1, { ...p, fracoes: f([3, 7]) }, 'Em cima, quantas A. Embaixo, quantas peças ao todo.')
    erro(m1, { ...p, fracoes: f([2, 7]) }, 'Isso: 2 A em 7 peças. Agora tire uma A da urna.', [
      'etapa-2',
    ])
    invalida(m1, { tirada: 1 })
    invalida(m1, { fracoes: f([2, 7]), tirada: 0 })
    invalida(m1, { fracoes: f([2, 0]) })
    invalida(m1, { fracoes: f([2, 7], [1, 6]) })
  })

  test('M1: tirar uma A decide; a 2ª (2/7, 1/7, 2/6) e as duas (somar, 4/49, só em cima)', () => {
    const uma = { ...p, fracoes: f([2, 7]) }
    expect(decides(m1, uma, { ...uma, tirada: 5 })).toBe(true)
    erro(m1, { ...uma, tirada: 5 }, 'A A saiu e não volta. Qual é a chance de a 2ª ser A?', [
      'etapa-2',
    ])
    const tirou = { ...p, tirada: 1 }
    erro(m1, { ...tirou, fracoes: f([2, 7], [2, 7]) }, 'A A que saiu não voltou: sobram 6 peças.', [
      'fracao-1',
      'etapa-2',
    ])
    erro(m1, { ...tirou, fracoes: f([2, 7], [1, 7]) }, 'A peça saiu: agora há menos peças na urna.')
    erro(m1, { ...tirou, fracoes: f([2, 7], [2, 6]) }, 'Uma A saiu: conte as A que sobraram.')
    erro(
      m1,
      { ...tirou, fracoes: f([2, 7], [5, 6]) },
      'Conte só o que ficou na urna: as A em cima, todas embaixo.',
    )
    erro(
      m1,
      { ...tirou, fracoes: f([2, 7], [1, 6]) },
      'E as duas seguidas? Multiplique as duas frações.',
      ['etapa-3'],
    )
    const duas = (n: number, d: number) => ({ ...tirou, fracoes: f([2, 7], [1, 6], [n, d]) })
    erro(m1, duas(3, 13), 'Não se somam frações aqui: multiplique. Em cima 2 × 1, embaixo 7 × 6.', [
      'fracao-2',
      'etapa-3',
    ])
    erro(m1, duas(4, 49), 'A 2ª chance não é 2/7: a urna mudou.')
    erro(m1, duas(2, 13), 'Em cima está certo. Embaixo também multiplica: 7 × 6.')
    erro(m1, duas(1, 42), 'Embaixo está certo. Em cima também multiplica: 2 × 1.')
    erro(m1, duas(5, 9), 'Multiplique: em cima 2 × 1, embaixo 7 × 6.')
    // 1/21 e 2/42 valem (abrem o porquê).
    for (const [n, d] of [
      [1, 21],
      [2, 42],
    ] as const)
      expect(check(m1, duas(n, d)).marks).toEqual(['porque', 'previsao-certa'])
    invalida(m1, { fracoes: f([2, 7]), tirada: 0 })
    invalida(m1, { fracoes: f([2, 7], [1, null], [2, 42]), tirada: 1 })
  })

  test('M2: a 1ª já vem pronta (4/8); tirar uma A; 4/8, 4/7; 1/4 e 16/64; 12/56, 3/14 e 6/28', () => {
    erro(m2, { ...p }, 'Agora 4 A e 4 B. A 1ª ser A: 4/8. Tire uma A da urna.', ['etapa-1'])
    expect(decides(m2, { ...p }, { ...p, tirada: 3 })).toBe(true)
    invalida(m2, { fracoes: f([4, 8]) })
    invalida(m2, { tirada: 1 })
    const tirou = { ...p, tirada: 0 }
    erro(m2, { ...tirou }, 'A A saiu e não volta. Qual é a chance de a 2ª ser A?', ['etapa-2'])
    erro(
      m2,
      { ...tirou, fracoes: f([null, null], [4, 8]) },
      'A A que saiu não voltou: não é mais metade.',
      ['fracao-1'],
    )
    erro(m2, { ...tirou, fracoes: f([null, null], [4, 7]) }, 'Uma A saiu: conte as A que sobraram.')
    const duas = (n: number, d: number) => ({
      ...tirou,
      fracoes: f([null, null], [3, 7], [n, d]),
    })
    erro(m2, duas(1, 4), 'Na 2ª retirada não é mais metade: são 3 A em 7.', ['fracao-2'])
    erro(m2, duas(16, 64), 'Na 2ª retirada não é mais metade: são 3 A em 7.')
    erro(m2, duas(7, 15), 'Não se somam frações aqui: multiplique. Em cima 4 × 3, embaixo 8 × 7.')
    for (const [n, d] of [
      [12, 56],
      [3, 14],
      [6, 28],
    ] as const)
      expect(check(m2, duas(n, d)).marks).toEqual(['porque', 'previsao-certa'])
    expect(check(m2, { ...duas(3, 14), previsao: 0 }).marks).toEqual([
      'porque',
      'previsao-diferente',
    ])
    invalida(m2, { ...duas(123, 56) })
  })
})
