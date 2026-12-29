import { describe, expect, test } from 'bun:test'
import { AULAS_CONSTRUTOR_BASE } from '../src/activity-games/aulas-construtor'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { isAulaConstrutorMechanic } from '../src/activity-games/explorador/index'
import { aulaConPistasPorque, k3PassoAtual } from '../src/activity-games/explorador/k3'
import { K3_AULAS } from '../src/activity-games/explorador/k3-aulas'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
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

const TEMA = '#6637ca'
const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = K3_AULAS[aula]?.[m - 1]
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
/** Confere a jogada (que precisa ser válida: o servidor só confere jogadas válidas). */
const check = (item: AulaFaiscaMomento, patch: Record<string, unknown>) => {
  const state = parseFaiscaGameState(item.config, stateOf(item, patch))
  return evaluateFaiscaGame(item.config, item.solution, state)
}
const decides = (
  item: AulaFaiscaMomento,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const invalida = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
const etapa = (item: AulaFaiscaMomento, patch: Record<string, unknown>, n: number, fala: string) =>
  expect(check(item, patch)).toEqual({
    result: 'not_yet',
    feedback: fala,
    summary: expect.any(String),
    marks: [`etapa-${n}`],
  })
const erro = (item: AulaFaiscaMomento, patch: Record<string, unknown>, fala: string) => {
  const result = check(item, patch)
  expect(result.result).toBe('not_yet')
  expect(result.feedback).toBe(fala)
  return result.marks ?? []
}
const passa = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  expect(check(item, patch)).toMatchObject({
    result: 'passed',
    feedback: (item.solution as { explanation: string }).explanation,
  })

describe('aulas do Construtor, grupo 3 (C11–C15)', () => {
  test('as cinco aulas têm os dois momentos, com as mecânicas, o plano e o tema', () => {
    expect(Object.keys(K3_AULAS).map(Number)).toEqual([11, 12, 13, 14, 15])
    const mecanicas = [
      'aula_con_mediana',
      'aula_con_pistas',
      'aula_con_porcento',
      'aula_con_escala',
      'aula_con_caixas',
    ]
    for (const [i, mechanic] of mecanicas.entries()) {
      const aula = i + 11
      const pair = K3_AULAS[aula]
      expect(pair).toHaveLength(2)
      expect(AULAS_CONSTRUTOR_BASE[aula]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).entries()) {
        expect(item.config.mechanic).toBe(mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        expect(isAulaConstrutorMechanic(item.config.mechanic)).toBe(true)
        const config = item.config as { momento: number; tema?: string; plano?: string[] }
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe(TEMA)
        expect(config.plano?.length).toBeGreaterThanOrEqual(2)
      }
    }
  })

  test('cada momento é válido, sem erro editorial, e o começo não passa', () => {
    for (const pair of Object.values(K3_AULAS))
      for (const item of pair) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        const inicio = evaluateFaiscaGame(config, solution, start)
        expect(inicio.result).toBe('not_yet')
        // A primeira fala do passo é a do Zappy no começo do momento.
        expect(inicio.feedback).toBe(item.prompt)
        expect(item.hints.length).toBeGreaterThanOrEqual(1)
        expect(item.hints.length).toBeLessThanOrEqual(2)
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
        // Os números certos e os porquês ficam só na solução (privada).
        const learner = JSON.stringify(toLearnerActivityInteraction(definition))
        expect(learner).not.toContain('"solution"')
        expect(learner).not.toContain('explanation')
        expect(learner).not.toContain('certo')
        expect(learner).not.toContain('falas')
      }
  })

  test('erros editoriais: cartão, números que não fecham, falas a menos', () => {
    // A config como objeto solto: espalhar a união inteira estoura o TypeScript.
    const cfg = (aula: number, m: 1 | 2): Record<string, unknown> => ({
      ...momento(aula, m).config,
    })
    const bad: Record<string, unknown>[] = [
      { ...cfg(11, 1), medidas: [2, 4, 9] },
      { ...cfg(11, 1), lacunas: ['mediana', 'ordem'] },
      { ...cfg(12, 1), cartao: undefined },
      { ...cfg(12, 2), cartao: 'triangulo' },
      { ...cfg(13, 1), lacunas: [2, 3] },
      { ...cfg(13, 1), base: 205 },
      { ...cfg(14, 1), cartas: [2, 4, 5] },
      { ...cfg(14, 2), lacunas: [2] },
      { ...cfg(15, 2), pecas: 12 },
      { ...cfg(15, 1), card: { options: [], toyPrompt: 'x' } },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const erros: [AulaFaiscaMomento, Record<string, unknown>][] = [
      [momento(11, 1), { falas: ['a', 'b'] }],
      [momento(11, 1), { maior: undefined }],
      [momento(11, 2), { registro: [{ certo: 7 }] }],
      [momento(12, 1), { conclusao: { certa: 'liso', erros: [] } }],
      [momento(12, 2), { resposta: { certa: 'sim', erros: [] } }],
      [
        momento(13, 1),
        { registro: [{ certo: 40 }, { certo: 240 }, { certo: 50 }, { certo: 180 }] },
      ],
      [momento(14, 1), { medida: { certo: 4 } }],
      [momento(14, 2), { registro: [{ certo: 12000 }] }],
      [momento(15, 1), { registro: [{ certo: 6 }, { certo: 8 }] }],
      [momento(15, 2), { falas: ['a'] }],
      [momento(15, 2), { porque: { certo: 0, falas: ['a', 'b', 'c'] } }],
    ]
    for (const [item, patch] of erros)
      expect(
        faiscaGameSolutionIssue(
          FaiscaGameConfigSchema.parse(item.config),
          FaiscaGameSolutionSchema.parse({ ...item.solution, ...patch }),
        ),
      ).not.toBeNull()
  })

  test('o kit do Inventor: com previsão e porquê, pede a previsão, depois o porquê, e passa', () => {
    const certas: [AulaFaiscaMomento, Record<string, unknown>][] = [
      [momento(11, 1), { lugar: [1, 2, 0], registro: [4, 4] }],
      [momento(12, 2), { cartoes: [{ forma: 'quadrado', pintura: 'listrado' }], resposta: 'nao' }],
      [momento(13, 2), { novas: 2, nova: true, tirado: 0, registro: [360] }],
      [momento(14, 2), { regua: true, medida: 3, tocados: [0, 1, 2], registro: [120] }],
      [
        momento(15, 1),
        { postas: [0, 1, 0, 1, 0, 1, 0].map((caixa, peca) => ({ peca, caixa })), registro: [6, 7] },
      ],
    ]
    for (const [base, certa] of certas) {
      const item: AulaFaiscaMomento = {
        ...base,
        config: {
          ...base.config,
          previsao: { pergunta: 'O que vai acontecer?', opcoes: ['Isto', 'Aquilo'] },
          porque: { pergunta: 'Por quê?', itens: ['Razão A', 'Razão B', 'Razão C'] },
        } as AulaFaiscaMomento['config'],
        solution: {
          ...base.solution,
          previsao: 0,
          porque: { certo: 1, falas: ['Não é A.', 'Isso! É B.', 'Não é C.'] },
        } as AulaFaiscaMomento['solution'],
      }
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      expect(createFaiscaGameState(config).play).toMatchObject({ previsao: null, porque: null })
      expect(check(item, certa)).toMatchObject({ marks: ['previsao'] })
      expect(check(item, { ...certa, previsao: 1 })).toMatchObject({
        result: 'not_yet',
        feedback: 'Por quê?',
        marks: ['porque', 'previsao-diferente'],
      })
      expect(check(item, { ...certa, previsao: 1, porque: 2 })).toMatchObject({
        feedback: 'Não é C.',
        marks: ['porque', 'porque-2', 'previsao-diferente'],
      })
      expect(check(item, { ...certa, previsao: 0, porque: 1 })).toMatchObject({
        result: 'passed',
        feedback: 'Isso! É B.',
      })
      expect(decides(item, { ...certa, porque: null }, { ...certa, porque: 1 })).toBe(true)
    }
    // Sem previsão na config, a jogada não pode ter.
    invalida(momento(11, 1), { previsao: 0 })
  })

  test('k3PassoAtual: o primeiro passo que falta', () => {
    const passos = [
      { tipo: 'acao', feito: true },
      { tipo: 'lacuna', indice: 0 },
      { tipo: 'acao', feito: false },
    ] as const
    expect(k3PassoAtual(passos, [null])).toBe(1)
    expect(k3PassoAtual(passos, [6])).toBe(2)
    expect(k3PassoAtual([{ tipo: 'acao', feito: true }], [])).toBe(1)
  })
})

describe('C11 · A medida do meio', () => {
  const m1 = momento(11, 1)
  const m2 = momento(11, 2)
  // m1: barras 0 = 9, 1 = 2, 2 = 4. Em ordem: [1, 2, 0].

  test('M1: barra no lugar errado volta com o porquê (maior / menor que a do lado)', () => {
    expect(
      erro(
        m1,
        { recusada: { barra: 0, lugar: 1 } },
        'Essa é maior que a do lado. Ela vai mais para a direita.',
      ),
    ).toEqual(['barra-0', 'lugar-1'])
    expect(
      erro(
        m1,
        { recusada: { barra: 1, lugar: 2 } },
        'Essa é menor que a do lado. Ela vai mais para a esquerda.',
      ),
    ).toEqual(['barra-1', 'lugar-2'])
    expect(decides(m1, {}, { recusada: { barra: 0, lugar: 1 } })).toBe(true)
    // O lugar certo não é recusa; troca certa que não termina não decide.
    invalida(m1, { recusada: { barra: 0, lugar: 2 } })
    expect(decides(m1, {}, { lugar: [2, 1, 0] })).toBe(false)
  })

  test('M1: em ordem abre o registro; cada lacuna com o seu porquê; 4 e 4 passam', () => {
    etapa(m1, { lugar: [1, 2, 0] }, 2, 'Em ordem! Complete o registro: 2, quanto, 9?')
    expect(decides(m1, { lugar: [2, 1, 0] }, { lugar: [1, 2, 0] })).toBe(true)
    expect(
      erro(
        m1,
        { lugar: [1, 2, 0], registro: [9, null] },
        'Olhe as barras em ordem: qual fica entre o 2 e o 9?',
      ),
    ).toEqual(['lacuna', 'lacuna-0', 'etapa-2'])
    etapa(m1, { lugar: [1, 2, 0], registro: [4, null] }, 3, 'Isso: 2, 4, 9. E qual é a do meio?')
    const meio = (valor: number) => ({ lugar: [1, 2, 0], registro: [4, valor] })
    expect(
      erro(m1, meio(5), '5 é a média, a conta dividida. A mediana é a do meio, em ordem.'),
    ).toEqual(['lacuna', 'lacuna-1', 'etapa-3'])
    erro(m1, meio(9), 'Essa é uma ponta. A mediana fica no meio.')
    erro(m1, meio(2), 'Essa é uma ponta. A mediana fica no meio.')
    erro(m1, meio(3), 'A mediana é uma das medidas: a do meio, com a fila em ordem.')
    passa(m1, meio(4))
    expect(decides(m1, { lugar: [1, 2, 0], registro: [4, null] }, meio(4))).toBe(true)
    // O registro só depois de pôr em ordem.
    invalida(m1, { registro: [4, null] })
  })

  test('M2: troca livre; o meio da fila fora de ordem, a média e as pontas; 6 passa', () => {
    // m2: barras 0 = 11, 1 = 4, 2 = 6. Em ordem: [1, 2, 0].
    invalida(m2, { recusada: { barra: 0, lugar: 2 } })
    expect(
      erro(m2, { registro: [4] }, '4 está no meio da fila de antes. Primeiro ponha em ordem.'),
    ).toEqual(['lacuna', 'lacuna-0', 'desordem'])
    erro(m2, { registro: [7] }, '7 é a média, a conta dividida. A mediana é a do meio, em ordem.')
    etapa(m2, { lugar: [1, 2, 0] }, 2, 'Em ordem! Qual é a mediana? Use o teclado.')
    erro(m2, { lugar: [1, 2, 0], registro: [4] }, 'Essa é uma ponta. A mediana fica no meio.')
    erro(m2, { lugar: [1, 2, 0], registro: [11] }, 'Essa é uma ponta. A mediana fica no meio.')
    erro(
      m2,
      { lugar: [1, 2, 0], registro: [5] },
      'A mediana é uma das medidas: a do meio, com a fila em ordem.',
    )
    passa(m2, { lugar: [1, 2, 0], registro: [6] })
    expect(decides(m2, { lugar: [0, 1, 2] }, { lugar: [0, 1, 2], registro: [6] })).toBe(true)
  })
})

describe('C12 · Pistas e contraexemplo', () => {
  const m1 = momento(12, 1)
  const m2 = momento(12, 2)

  test('M1: ler, olhar, concluir (os porquês) e o registro com o desenho', () => {
    etapa(m1, { leu: true }, 2, 'A regra: todo triângulo é listrado. Agora toque no cartão.')
    etapa(m1, { leu: true, olhou: true }, 3, 'O cartão é um triângulo. Como ele é por dentro?')
    expect(decides(m1, {}, { leu: true })).toBe(true)
    const visto = { leu: true, olhou: true }
    expect(
      erro(m1, { ...visto, conclusao: 'liso' }, 'Liso não pode: a regra vale para todo triângulo.'),
    ).toEqual(['etapa-3', 'conclusao-liso'])
    erro(
      m1,
      { ...visto, conclusao: 'nao' },
      'Dá para saber, sim. A regra garante: todo triângulo é listrado.',
    )
    etapa(
      m1,
      { ...visto, conclusao: 'listrado' },
      4,
      'Isso! Agora complete o registro: leve o desenho certo para a lacuna.',
    )
    expect(
      erro(
        m1,
        { ...visto, conclusao: 'listrado', desenho: 'liso' },
        'Liso não pode: o cartão é triângulo, e todo triângulo é listrado.',
      ),
    ).toEqual(['etapa-4', 'lacuna', 'desenho-liso'])
    passa(m1, { ...visto, conclusao: 'listrado', desenho: 'listrado' })
    invalida(m1, { conclusao: 'listrado' })
    invalida(m1, { cartoes: [{ forma: 'quadrado', pintura: 'liso' }] })
  })

  test('M2: a tabela de tentativas com o porquê; o contraexemplo; Sim explica, Não passa', () => {
    const c = (forma: string, pintura: string) => ({ forma, pintura })
    const regra = { forma: 'triangulo', pintura: 'listrado' } as const
    expect(aulaConPistasPorque(regra, c('triangulo', 'liso') as never)).toBe(
      'Quebra a regra: todo triângulo é listrado.',
    )
    expect(aulaConPistasPorque(regra, c('circulo', 'liso') as never)).toBe(
      'Respeita a regra: ela só fala de triângulos.',
    )
    expect(
      erro(m2, { cartoes: [c('triangulo', 'liso')] }, 'Quebra a regra: todo triângulo é listrado.'),
    ).toEqual(['etapa-2', 'cartao-0'])
    erro(
      m2,
      { cartoes: [c('triangulo', 'liso'), c('triangulo', 'listrado')] },
      'Respeita a regra: é triângulo e listrado.',
    )
    const tres = [c('triangulo', 'liso'), c('triangulo', 'listrado'), c('circulo', 'liso')]
    erro(
      m2,
      { cartoes: tres },
      'Respeita a regra: ela só fala de triângulos. Teste outras formas listradas.',
    )
    const contra = [...tres, c('quadrado', 'listrado')]
    expect(
      erro(
        m2,
        { cartoes: contra },
        'Respeita a regra, é listrado e não é triângulo. Precisa ser triângulo?',
      ),
    ).toEqual(['etapa-3', 'cartao-3'])
    erro(
      m2,
      { cartoes: [c('circulo', 'listrado')] },
      'Respeita a regra, é listrado e não é triângulo. Precisa ser triângulo?',
    )
    erro(
      m2,
      { cartoes: [...contra, c('circulo', 'listrado')] },
      'Respeita a regra, é listrado e não é triângulo.',
    )
    expect(decides(m2, { cartoes: tres }, { cartoes: contra })).toBe(true)
    expect(
      erro(
        m2,
        { cartoes: contra, resposta: 'sim' },
        'Olhe a tabela: tem um listrado que não é triângulo.',
      ),
    ).toEqual(['etapa-3', 'resposta-sim', 'contraexemplo'])
    passa(m2, { cartoes: contra, resposta: 'nao' })
    invalida(m2, { cartoes: tres, resposta: 'nao' })
    invalida(m2, { cartoes: [c('circulo', 'liso'), c('circulo', 'liso')] })
    invalida(m2, { leu: true })
  })
})

describe('C13 · Por cento de quê?', () => {
  const m1 = momento(13, 1)
  const m2 = momento(13, 2)

  test('M1: 2 colunas abrem “20% de 200”; os porquês; a nova barra; o quarto; 180', () => {
    etapa(m1, { novas: 1 }, 1, 'A barra toda é 100% = 200. Aumente 20%: toque nas colunas novas.')
    expect(decides(m1, { novas: 1 }, { novas: 2 })).toBe(true)
    expect(decides(m1, {}, { novas: 1 })).toBe(false)
    etapa(m1, { novas: 2 }, 2, 'Duas colunas novas: 20%. Quanto é 20% de 200? Use o teclado.')
    const r = (...registro: (number | null)[]) => [...registro, null, null, null, null].slice(0, 4)
    expect(
      erro(m1, { novas: 2, registro: r(20) }, '20 é 10%, uma coluna só. 20% são duas colunas.'),
    ).toEqual(['lacuna', 'lacuna-0', 'etapa-2'])
    erro(m1, { novas: 2, registro: r(50) }, 'Cada coluna é 10% de 200. Quanto valem duas?')
    etapa(m1, { novas: 2, registro: r(40) }, 3, 'Isso: 20% de 200 é 40. Agora 200 + 40.')
    erro(m1, { novas: 2, registro: r(40, 220) }, 'Confira: 200 mais os 40 do aumento.')
    etapa(
      m1,
      { novas: 2, registro: r(40, 240) },
      4,
      '200 aumentou para 240. A base mudou: toque em Nova barra.',
    )
    const nova = { novas: 2, nova: true }
    etapa(
      m1,
      { ...nova, registro: r(40, 240) },
      5,
      'Agora 100% são 240. Tire 25%, um quarto: toque num quarto da barra.',
    )
    expect(decides(m1, nova, { ...nova, tirado: 2 })).toBe(true)
    const tirou = { ...nova, tirado: 2 }
    etapa(m1, { ...tirou, registro: r(40, 240) }, 6, 'Você tirou um quarto. Quanto é 25% de 240?')
    erro(m1, { ...tirou, registro: r(40, 240, 50) }, 'Os 25% são do novo valor, 240.')
    erro(
      m1,
      { ...tirou, registro: r(40, 240, 61) },
      '25% é um quarto: reparta 240 em 4 partes iguais.',
    )
    etapa(
      m1,
      { ...tirou, registro: r(40, 240, 60) },
      7,
      'Isso: um quarto de 240 é 60. Agora 240 − 60.',
    )
    erro(m1, { ...tirou, registro: r(40, 240, 60, 190) }, 'Confira: 240 menos os 60 que saíram.')
    passa(m1, { ...tirou, registro: [40, 240, 60, 180] })
    // A nova barra só depois das contas do aumento; colunas a mais não cabem.
    invalida(m1, { novas: 2, nova: true, registro: r(40) })
    invalida(m1, { novas: 3 })
    invalida(m1, { novas: 2, registro: r(400) })
  })

  test('M2: sem as lacunas do meio; 380, 400, 480 e outro número; 360 passa', () => {
    etapa(m2, { novas: 2 }, 2, 'Duas colunas: 20% a mais. Agora a base mudou: toque em Nova barra.')
    etapa(
      m2,
      { novas: 2, nova: true },
      3,
      'A barra nova é o novo valor. Tire 25%, um quarto: toque num quarto.',
    )
    const pronto = { novas: 2, nova: true, tirado: 0 }
    etapa(m2, pronto, 4, 'Agora digite o resultado: quanto ficou?')
    expect(
      erro(m2, { ...pronto, registro: [380] }, 'Os 25% são do novo valor, 480, não de 400.'),
    ).toEqual(['lacuna', 'lacuna-0', 'etapa-4'])
    erro(m2, { ...pronto, registro: [400] }, 'Aumentar 20% e tirar 25% não se anulam.')
    erro(m2, { ...pronto, registro: [480] }, 'Esse é depois do aumento. Falta tirar 25%.')
    erro(
      m2,
      { ...pronto, registro: [350] },
      'Confira: 20% de 400 a mais, depois tire um quarto do novo valor.',
    )
    passa(m2, { ...pronto, registro: [360] })
    invalida(m2, { novas: 2, tirado: 0 })
  })
})

describe('C14 · A escala do mapa', () => {
  const m1 = momento(14, 1)
  const m2 = momento(14, 2)

  test('M1: régua, cartas (os porquês), cada cm vale 2000, 6000 cm e 60 m', () => {
    etapa(m1, { regua: true }, 2, 'O 0 está no começo. Quanto mede o segmento no mapa?')
    expect(decides(m1, {}, { regua: true })).toBe(true)
    expect(
      erro(
        m1,
        { regua: true, medida: 2 },
        'O segmento passa do 2. Olhe na régua onde ele termina.',
      ),
    ).toEqual(['etapa-2', 'carta', 'carta-2'])
    erro(m1, { regua: true, medida: 4 }, 'O segmento termina antes do 4. Olhe na régua.')
    const medido = { regua: true, medida: 3 }
    etapa(
      m1,
      { ...medido, tocados: [1] },
      3,
      'Isso: 3 cm. Cada cm do mapa vale 2000 cm de verdade. Toque em cada cm.',
    )
    expect(decides(m1, { ...medido, tocados: [1] }, { ...medido, tocados: [1, 0] })).toBe(false)
    expect(decides(m1, { ...medido, tocados: [1, 0] }, { ...medido, tocados: [1, 0, 2] })).toBe(
      true,
    )
    const tocou = { ...medido, tocados: [1, 0, 2] }
    etapa(m1, tocou, 4, 'Três cm: complete o registro. 3 × 2000 é igual a quanto?')
    erro(m1, { ...tocou, registro: [600, null] }, 'Olhe o contador: três cm de 2000 cm cada.')
    etapa(
      m1,
      { ...tocou, registro: [6000, null] },
      5,
      'Isso: 6000 cm. Agora passe para metros: 100 cm = 1 m.',
    )
    const m = (valor: number) => ({ ...tocou, registro: [6000, valor] })
    expect(erro(m1, m(600), '1 m tem 100 cm, não 10.')).toEqual(['lacuna', 'lacuna-1', 'etapa-5'])
    erro(m1, m(6), '1 m tem 100 cm, não 1000.')
    erro(m1, m(6000), 'Isso está em centímetros. A pergunta pede metros.')
    erro(m1, m(30), 'Cada 100 cm é 1 m. Quantos 100 cabem em 6000?')
    passa(m1, m(60))
    invalida(m1, { medida: 5 })
    invalida(m1, { regua: true, tocados: [0] })
    invalida(m1, { ...tocou, registro: [60000, null] })
  })

  test('M2: 1 : 4000, sem a lacuna dos cm: 12000, 1200, 12; 120 passa', () => {
    const tocou = { regua: true, medida: 3, tocados: [0, 1, 2] }
    etapa(m2, tocou, 4, 'Agora passe para metros: 100 cm = 1 m. Quantos metros?')
    erro(m2, { ...tocou, registro: [12000] }, 'Isso está em centímetros. A pergunta pede metros.')
    erro(m2, { ...tocou, registro: [1200] }, '1 m tem 100 cm, não 10.')
    erro(m2, { ...tocou, registro: [12] }, '1 m tem 100 cm, não 1000.')
    erro(m2, { ...tocou, registro: [100] }, 'Cada 100 cm é 1 m. Quantos 100 cabem em 12000?')
    passa(m2, { ...tocou, registro: [120] })
  })
})

describe('C15 · O pior caso', () => {
  const m1 = momento(15, 1)
  const m2 = momento(15, 2)
  const em = (...caixas: number[]) => caixas.map((caixa, peca) => ({ peca, caixa }))

  test('M1: a 4ª cedo é recusada; 3 + 3 = 6; a 7ª garante; 6 + 1 = 7', () => {
    expect(erro(m1, { postas: em(0, 0, 0, 0) }, 'Com 4 numa caixa ficou fácil. Espalhe.')).toEqual([
      'caixa-0',
      'espalhar',
    ])
    expect(decides(m1, { postas: em(0, 0, 0) }, { postas: em(0, 0, 0, 0) })).toBe(true)
    expect(decides(m1, { postas: em(0) }, { postas: em(0, 1) })).toBe(false)
    etapa(
      m1,
      { postas: em(0, 0, 1) },
      1,
      'Quantas peças garantem 4 numa caixa? Monte o pior caso: 3 em cada.',
    )
    const seis = em(0, 1, 0, 1, 0, 1)
    expect(decides(m1, { postas: seis.slice(0, 5) }, { postas: seis })).toBe(true)
    etapa(m1, { postas: seis }, 2, '3 em cada: é o pior caso. Complete o registro: 3 + 3 é quanto?')
    erro(m1, { postas: seis, registro: [5, null] }, 'Conte as peças nas duas caixas: 3 e 3.')
    etapa(
      m1,
      { postas: seis, registro: [6, null] },
      3,
      '6 peças e ainda nenhuma caixa com 4. Ponha mais uma.',
    )
    const sete = em(0, 1, 0, 1, 0, 1, 1)
    etapa(
      m1,
      { postas: sete, registro: [6, null] },
      4,
      'Mais uma fez 4 numa caixa! Complete: 6 + 1 é quanto?',
    )
    erro(m1, { postas: sete, registro: [6, 6] }, 'Com 6 dá para não ter 4. Conte a peça a mais.')
    erro(m1, { postas: sete, registro: [6, 8] }, 'Some a peça que fez 4: 6 mais 1.')
    passa(m1, { postas: sete, registro: [6, 7] })
    // A peça que garante só depois do registro do pior caso.
    invalida(m1, { postas: sete })
    invalida(m1, { postas: em(0, 0, 0, 0, 1) })
  })

  test('M2: 4 caixas, sem o registro do meio: 12, 16, 4 e outro número; 13 passa', () => {
    erro(m2, { postas: em(0, 0, 0, 0) }, 'Com 4 numa caixa ficou fácil. Espalhe.')
    const doze = em(0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3)
    etapa(m2, { postas: doze }, 2, 'Todas com 3: é o pior caso. E a próxima peça?')
    const treze = [...doze, { peca: 12, caixa: 2 }]
    expect(decides(m2, { postas: doze }, { postas: treze })).toBe(true)
    etapa(
      m2,
      { postas: treze },
      3,
      'Com mais uma, uma caixa ficou com 4! Quantas peças garantem 4?',
    )
    expect(erro(m2, { postas: treze, registro: [12] }, 'Com 12 todas ficam com 3.')).toEqual([
      'lacuna',
      'lacuna-0',
      'etapa-3',
    ])
    erro(m2, { postas: treze, registro: [16] }, '16 é 4 em todas. Basta uma caixa com 4.')
    erro(
      m2,
      { postas: treze, registro: [4] },
      '4 é numa caixa só, se tiver sorte. Garantir é no pior caso.',
    )
    erro(m2, { postas: treze, registro: [14] }, 'Conte as peças postas: o pior caso e mais uma.')
    passa(m2, { postas: treze, registro: [13] })
    expect(decides(m2, { postas: treze }, { postas: treze, registro: [13] })).toBe(true)
    invalida(m2, { postas: [...treze, { peca: 13, caixa: 0 }] })
  })
})
