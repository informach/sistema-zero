import { describe, expect, test } from 'bun:test'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { X1_AULAS } from '../src/activity-games/explorador/x1-aulas'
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
  const item = X1_AULAS[aula]?.[m - 1]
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
const invalida = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()

describe('aulas do Explorador, grupo 1 (E01–E04)', () => {
  test('as quatro aulas têm os dois momentos das mecânicas e, na 4, o desafio', () => {
    expect(Object.keys(X1_AULAS).map(Number)).toEqual([1, 2, 3, 4])
    const mecanicas = ['aula_exp_casas', 'aula_exp_saltos', 'aula_exp_vistas', 'aula_exp_barras']
    for (const [aula, mechanic] of mecanicas.entries()) {
      const pair = X1_AULAS[aula + 1]
      expect(pair).toHaveLength(aula === 3 ? 3 : 2)
      expect(AULAS_EXPLORADOR[aula + 1]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).slice(0, 2).entries()) {
        expect(item.config.mechanic).toBe(mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        expect(isAulaFaiscaMechanic(item.config.mechanic)).toBe(false)
        expect('momento' in item.config ? Number(item.config.momento) : 0).toBe(index + 1)
      }
    }
  })

  test('cada momento é válido, sem erro editorial, e o começo não conta como resposta', () => {
    for (const pair of Object.values(X1_AULAS))
      for (const item of pair.slice(0, 2)) {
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
        // Nenhum protótipo do grupo tem botão: o jogo confere no toque que decide.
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
        expect(learner).not.toContain('whys')
        expect(learner).not.toContain('porques')
        expect(learner).not.toContain('proximo')
        expect(learner).not.toContain('explanation')
      }
  })

  test('erros editoriais: cartão, cartas fora do material, termo fora das cartas, extra torto', () => {
    const bad = [
      { mechanic: 'aula_exp_casas', momento: 1, cartas: [2, 5, 4], material: [5, 3, 2] },
      { mechanic: 'aula_exp_casas', momento: 2, cartas: [4, 0, 5], material: [5, 3, 2] },
      {
        mechanic: 'aula_exp_saltos',
        momento: 1,
        inicio: 5,
        salto: 3,
        termos: 4,
        ate: 20,
        cartas: [12, 13, 17],
      },
      {
        mechanic: 'aula_exp_saltos',
        momento: 2,
        bloco: ['estrela', 'circulo', 'quadrado'],
        mostra: 8,
        posicao: 30,
      },
      { mechanic: 'aula_exp_vistas', momento: 1, bloco: [5, 2, 2], camada: [7, 12], cartas: [20] },
      { mechanic: 'aula_exp_vistas', momento: 2, colunas: [4, 5, 6], cartas: [3, 6, 18] },
      { mechanic: 'aula_exp_barras', momento: 1, total: 8, parte: 5, pecas: [2, 4] },
      { mechanic: 'aula_exp_barras', momento: 2, total: 12, iguais: 2, extra: 3, cartas: [3, 4] },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const comCartao = { ...momento(1, 2).config, card: { options: [], toyPrompt: 'x' } }
    expect(FaiscaGameConfigSchema.safeParse(comCartao).success).toBe(false)
    const erros: [AulaFaiscaMomento, Record<string, unknown>][] = [
      [momento(1, 2), { numero: 504 }],
      [momento(2, 1), { termo: 17 }],
      [momento(2, 2), { figura: 'estrela' }],
      [momento(3, 1), { camada: 12 }],
      [momento(3, 2), { total: 18 }],
      [momento(4, 2), { resposta: 3 }],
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

describe('E01 · As casas do número', () => {
  const m1 = momento(1, 1)
  const m2 = momento(1, 2)
  // Cartões do momento 1: 2, 5, 3 (índices 0, 1, 2). Do momento 2: 4, 0, 5.

  test('M1: o 2 nas centenas volta, com o porquê das placas; a casa treme', () => {
    expect(check(m1, { casas: [0, null, null] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Na casa das centenas vai quantas há: conte as placas.',
      marks: ['casa-0', 'volta-0'],
    })
    expect(check(m1, { casas: [1, null, 2] })).toMatchObject({
      feedback: 'Na casa das unidades vai quantas há: conte os cubinhos.',
      marks: ['casa-2', 'volta-2'],
    })
  })

  test('M1: os certos vão aparecendo; 5 3 2 vence', () => {
    expect(check(m1, { casas: [1, 2, null] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso. E o próximo cartão?',
    })
    expect(check(m1, { casas: [1, 2, 0] })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Cinco centenas, três dezenas e duas unidades: 532.',
      summary: 'Casas 532.',
    })
  })

  test('M2: zero na frente não vale', () => {
    expect(check(m2, { casas: [1, null, null] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Zero na frente não vale: o número precisa de três algarismos.',
      marks: ['casa-0', 'volta-0'],
    })
  })

  test('M2: 450 explica as centenas (todos voltam); 504 explica a dezena (o 5 fica)', () => {
    expect(check(m2, { casas: [0, 2, 1] })).toMatchObject({
      result: 'not_yet',
      feedback: '450 não é o maior. A casa das centenas vale mais: ponha nela o maior cartão.',
      marks: ['treme', 'volta-0', 'volta-1', 'volta-2'],
    })
    expect(check(m2, { casas: [2, 1, 0] })).toMatchObject({
      result: 'not_yet',
      feedback: '504 não é o maior. A dezena vale mais que a unidade: qual cartão rende mais nela?',
      marks: ['treme', 'volta-1', 'volta-2'],
    })
    expect(check(m2, { casas: [2, 0, null] })).toMatchObject({
      result: 'not_yet',
      feedback: 'E os outros cartões?',
    })
    expect(check(m2, { casas: [2, 0, 1] })).toMatchObject({
      result: 'passed',
      feedback: '540 é o maior. A maior casa ficou com o maior cartão.',
    })
  })

  test('um cartão em duas casas não é jogada', () => {
    invalida(m1, { casas: [1, 1, null] })
  })

  test('decide: o cartão errado do material, o zero na frente e as casas cheias', () => {
    expect(decides(m1, {}, { casas: [1, null, null] })).toBe(false)
    expect(decides(m1, {}, { casas: [0, null, null] })).toBe(true)
    expect(decides(m1, { casas: [1, 2, null] }, { casas: [1, 2, 0] })).toBe(true)
    expect(decides(m2, {}, { casas: [2, null, null] })).toBe(false)
    expect(decides(m2, {}, { casas: [1, null, null] })).toBe(true)
    expect(decides(m2, {}, { casas: [null, null, 1] })).toBe(false)
    expect(decides(m2, { casas: [2, 0, null] }, { casas: [2, 0, 1] })).toBe(true)
    expect(decides(m2, { casas: [2, 0, 1] }, { casas: [2, 0, 1] })).toBe(false)
  })
})

describe('E02 · Os saltos da sequência', () => {
  const m1 = momento(2, 1)
  const m2 = momento(2, 2)

  test('M1: o pulo para o 7 é recusado com o porquê e a marca no 7', () => {
    expect(check(m1, { chegadas: [7] })).toMatchObject({
      result: 'not_yet',
      feedback: 'O salto é de 3 em 3. Conte de três em três a partir do 5.',
      marks: ['ruim-7'],
    })
    expect(check(m1, { chegadas: [8, 12] })).toMatchObject({
      feedback: 'O salto é de 3 em 3. Conte de três em três a partir do 8.',
      marks: ['ruim-12'],
    })
  })

  test('M1: os três pulos abrem a etapa 2; 14 vence', () => {
    expect(check(m1, { chegadas: [8, 11] })).toMatchObject({ marks: ['etapa-1'] })
    expect(check(m1, { chegadas: [8, 11, 14] })).toMatchObject({
      result: 'not_yet',
      feedback: 'O sapo chegou. Em que número ele está?',
      marks: ['etapa-2'],
    })
    expect(check(m1, { chegadas: [8, 11, 14], resposta: 14 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 5, 8, 11, 14. Três saltos de 3: o quarto termo é 14.',
    })
  })

  test('M1: 17 são 3 saltos, não 4; 12 conte os saltos (os arcos se numeram)', () => {
    const chegadas = [8, 11, 14]
    expect(check(m1, { chegadas, resposta: 17 })).toMatchObject({
      result: 'not_yet',
      feedback: '17 é um pulo a mais. Conte os arcos do 1º ao 4º número.',
      marks: ['etapa-2', 'saltos', 'carta-17'],
    })
    expect(check(m1, { chegadas, resposta: 12 })).toMatchObject({
      feedback: 'O sapo não pousou no 12. Olhe as casas onde ele pousou.',
      marks: ['etapa-2', 'saltos', 'carta-12'],
    })
  })

  test('M1: pular depois de um pulo errado, ou pulos demais, não é jogada', () => {
    invalida(m1, { chegadas: [7, 10] })
    invalida(m1, { chegadas: [8, 11, 14, 17] })
  })

  test('M2: tocar fora do bloco explica (a estrela voltou; outro bloco)', () => {
    expect(check(m2, { marcados: [3] })).toMatchObject({
      result: 'not_yet',
      feedback: 'A estrela voltou: aqui o bloco recomeça. Toque nos primeiros.',
      marks: ['fila-3'],
    })
    expect(check(m2, { marcados: [0, 5] })).toMatchObject({
      feedback: 'Esse é de outro bloco. Toque nos 3 primeiros.',
      marks: ['fila-5'],
    })
  })

  test('M2: o bloco marcado abre a etapa 2; quadrado vence; estrela e círculo explicam', () => {
    expect(check(m2, { marcados: [0, 1] })).toMatchObject({ marks: ['etapa-1'] })
    expect(check(m2, { marcados: [0, 1], figura: 'quadrado' })).toMatchObject({
      feedback: 'Primeiro toque no bloco que se repete.',
    })
    const marcados = [2, 0, 1]
    expect(check(m2, { marcados })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso, esse é o bloco. Qual figura fica no lugar 30?',
      marks: ['etapa-2'],
    })
    expect(check(m2, { marcados, figura: 'estrela' })).toMatchObject({
      result: 'not_yet',
      feedback: 'A estrela começa cada bloco: 1, 4, 7... O 30 não está nessa conta.',
      marks: ['etapa-2', 'figura-estrela'],
    })
    expect(check(m2, { marcados, figura: 'circulo' })).toMatchObject({
      feedback: 'O círculo fica no meio do bloco: 2, 5, 8... O 30 não está nessa conta.',
      marks: ['etapa-2', 'figura-circulo'],
    })
    expect(check(m2, { marcados, figura: 'quadrado' })).toMatchObject({
      result: 'passed',
      feedback: 'Quadrado! O 30 fecha um bloco, como o 3, o 6 e o 9.',
    })
  })

  test('decide: o pulo errado, o último pulo, a carta; o bloco completo, o de fora, a figura', () => {
    expect(decides(m1, {}, { chegadas: [8] })).toBe(false)
    expect(decides(m1, {}, { chegadas: [7] })).toBe(true)
    expect(decides(m1, { chegadas: [8, 11] }, { chegadas: [8, 11, 14] })).toBe(true)
    // Depois do pulo errado, o pulo certo que fecha os termos também confere.
    expect(decides(m1, { chegadas: [8, 11, 15] }, { chegadas: [8, 11, 14] })).toBe(true)
    expect(decides(m1, { chegadas: [7] }, { chegadas: [8] })).toBe(false)
    expect(decides(m1, { chegadas: [8, 11, 14] }, { chegadas: [8, 11, 14], resposta: 12 })).toBe(
      true,
    )
    expect(decides(m2, {}, { marcados: [0] })).toBe(false)
    expect(decides(m2, {}, { marcados: [4] })).toBe(true)
    expect(decides(m2, { marcados: [0, 1] }, { marcados: [0, 1, 2] })).toBe(true)
    expect(decides(m2, { marcados: [0, 1, 2] }, { marcados: [0, 1, 2], figura: 'circulo' })).toBe(
      true,
    )
  })
})

describe('E03 · As vistas do bloco', () => {
  const m1 = momento(3, 1)
  const m2 = momento(3, 2)

  test('M1: a camada errada (7 ou 12) mostra de cima e conta de 1 em 1', () => {
    for (const camada of [7, 12])
      expect(check(m1, { camada })).toMatchObject({
        result: 'not_yet',
        feedback: 'Veja de cima: essa é uma camada. Conte de 1 em 1.',
        marks: ['vista-cima', 'contar', `carta-${camada}`],
      })
  })

  test('M1: 10 abre a etapa 2; 14 e 10 explicam; 20 vence', () => {
    expect(check(m1, { camada: 10 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso! Uma camada tem 10. E o bloco todo?',
      marks: ['etapa-2'],
    })
    expect(check(m1, { camada: 10, resposta: 14 })).toMatchObject({
      feedback: 'Você contou só as faces que aparecem. Tem cubinho escondido atrás.',
      marks: ['etapa-2', 'vista-camadas', 'carta-14'],
    })
    expect(check(m1, { camada: 10, resposta: 10 })).toMatchObject({
      feedback: 'Essa é uma camada só. Olhe de frente: quantas camadas há?',
      marks: ['etapa-2', 'vista-frente2', 'carta-10'],
    })
    expect(check(m1, { camada: 10, resposta: 20 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Duas camadas de 10: o bloco tem 20 cubinhos.',
    })
  })

  test('M2: 6 é a mais alta; 18 nem todas têm 6; 3 só o topo; 15 vence', () => {
    expect(check(m2, { resposta: 6 })).toMatchObject({
      result: 'not_yet',
      feedback: '6 é só a coluna mais alta. E as outras?',
      marks: ['vista-frente', 'coluna-2', 'carta-6'],
    })
    expect(check(m2, { resposta: 18 })).toMatchObject({
      feedback: 'Nem todas têm 6. Conte cada coluna.',
      marks: ['vista-frente', 'fantasmas', 'carta-18'],
    })
    expect(check(m2, { resposta: 3 })).toMatchObject({
      feedback: 'De cima você só vê o topo. Olhe de frente.',
      marks: ['vista-cima', 'carta-3'],
    })
    expect(check(m2, { resposta: 15 })).toMatchObject({
      result: 'passed',
      feedback: '4 mais 5 mais 6: 15 cubinhos!',
    })
  })

  test('cartas desconhecidas e a camada no momento 2 não são jogada', () => {
    invalida(m1, { camada: 20 })
    invalida(m2, { camada: 10 })
  })

  test('decide: cada carta', () => {
    expect(decides(m1, {}, { camada: 7 })).toBe(true)
    expect(decides(m1, { camada: 10 }, { camada: 10, resposta: 20 })).toBe(true)
    expect(decides(m1, { camada: 10 }, { camada: 10 })).toBe(false)
    expect(decides(m2, {}, { resposta: 15 })).toBe(true)
  })
})

describe('E04 · A barra da história', () => {
  const m1 = momento(4, 1)
  const m2 = momento(4, 2)

  test('M1: a barra de 5 no trilho é o primeiro passo; depois, que barra completa', () => {
    expect(check(m1, {})).toMatchObject({ marks: ['etapa-1'] })
    expect(check(m1, { encaixou: true })).toMatchObject({
      result: 'not_yet',
      feedback: 'Que barra completa até o 8?',
      marks: ['etapa-2'],
    })
  })

  test('M1: a 4 passa do 8; a 2 deixa espaço vazio; a 3 vence', () => {
    expect(check(m1, { encaixou: true, escolha: 4 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Passou do fim do trilho.',
      marks: ['etapa-2', 'passou', 'peca-4'],
    })
    expect(check(m1, { encaixou: true, escolha: 2 })).toMatchObject({
      feedback: 'Ficou espaço vazio.',
      marks: ['etapa-2', 'buraco', 'peca-2'],
    })
    expect(check(m1, { encaixou: true, escolha: 3 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 5 mais 3 é igual a 8. O número escondido é 3.',
    })
  })

  test('M1: completar sem a parte no trilho não é jogada', () => {
    invalida(m1, { escolha: 3 })
  })

  test('M2: escolher antes de tirar pede para tirar as 4 unidades', () => {
    expect(check(m2, { escolha: 4 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Primeiro tire as 4 unidades.',
      marks: ['etapa-1', 'extra', 'carta-4'],
    })
    expect(check(m2, { encaixou: true })).toMatchObject({
      feedback: 'Agora reparta o que sobrou em duas peças iguais.',
      marks: ['etapa-2'],
    })
  })

  test('M2: duas de 5 passam; duas de 3 sobram; 4 vence', () => {
    expect(check(m2, { encaixou: true, escolha: 5 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Duas peças de 5 passam do fim do trilho.',
      marks: ['etapa-2', 'passou', 'carta-5'],
    })
    expect(check(m2, { encaixou: true, escolha: 3 })).toMatchObject({
      feedback: 'Duas peças de 3 deixam espaço vazio.',
      marks: ['etapa-2', 'buraco', 'carta-3'],
    })
    expect(check(m2, { encaixou: true, escolha: 4 })).toMatchObject({
      result: 'passed',
      feedback: 'Cada peça vale 4: 4 + 4 + 4 = 12.',
    })
  })

  test('decide: a escolha; encaixar e tirar, não', () => {
    expect(decides(m1, {}, { encaixou: true })).toBe(false)
    expect(decides(m1, { encaixou: true }, { encaixou: true, escolha: 2 })).toBe(true)
    expect(decides(m2, {}, { escolha: 4 })).toBe(true)
    expect(decides(m2, { escolha: 4 }, { encaixou: true, escolha: null })).toBe(false)
  })
})
