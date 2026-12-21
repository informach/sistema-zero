import { describe, expect, test } from 'bun:test'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  isAulaConstrutorMechanic,
  isAulaExploradorMechanic,
} from '../src/activity-games/explorador'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K1_AULAS } from '../src/activity-games/explorador/k1-aulas'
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
  const item = K1_AULAS[aula]?.[m - 1]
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
}

/** A jogada que vence cada momento. */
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
}

describe('aulas do Construtor, grupo 1 (C01–C05)', () => {
  const mecanicas = [
    'aula_con_casas',
    'aula_con_duracao',
    'aula_con_ciclo',
    'aula_con_fracoes',
    'aula_con_balanca',
  ]

  test('as cinco aulas têm os dois momentos, com o plano e o tema do grupo', () => {
    expect(Object.keys(K1_AULAS).map(Number)).toEqual([1, 2, 3, 4, 5])
    for (const [aula, mechanic] of mecanicas.entries()) {
      const pair = K1_AULAS[aula + 1]
      expect(pair).toHaveLength(2)
      expect(AULAS_CONSTRUTOR[aula + 1]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).entries()) {
        expect(item.config.mechanic).toBe(mechanic as never)
        expect(isAulaConstrutorMechanic(item.config.mechanic)).toBe(true)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        const config = item.config as Record<string, unknown>
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe('#1b5cf3')
        expect((config.plano as string[]).length).toBe(3)
      }
    }
  })

  test('cada momento é válido, sem erro editorial; o começo não passa e a jogada certa passa', () => {
    for (const [aula, pair] of Object.entries(K1_AULAS))
      for (const [index, item] of pair.entries()) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(evaluateFaiscaGame(config, solution, start).result).toBe('not_yet')
        expect(faiscaGameHasCheckButton(config)).toBe(false)
        expect(item.hints.length).toBeGreaterThanOrEqual(1)
        expect(item.hints.length).toBeLessThanOrEqual(2)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
        const vence = VENCE[`${aula}-${index + 1}`] ?? {}
        const result = check(item, vence)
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

  test('erros editoriais: a resposta, o registro e as lacunas batem com o brinquedo', () => {
    const cfg = (aula: number, m: 1 | 2): Record<string, unknown> => ({
      ...momento(aula, m).config,
    })
    const bad: unknown[] = [
      { ...cfg(1, 1), lacunas: [3, 1] },
      { ...cfg(2, 1), inicio: 25 },
      { ...cfg(2, 1), fim: 160 },
      { ...cfg(3, 1), mostra: 8 },
      { ...cfg(4, 1), pecas: 16 },
      { ...cfg(4, 1), lacunas: [1, 1] },
      { ...cfg(5, 1), soltas: 3 },
      { ...cfg(5, 1), card: { options: [], toyPrompt: 'x' } },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const erros: [AulaFaiscaMomento, Record<string, unknown>][] = [
      [momento(1, 2), { numero: 504 }],
      [momento(1, 1), { registro: [{ certo: 340 }] }],
      [momento(2, 1), { minutos: 120, registro: [{ certo: 120 }] }],
      [momento(2, 1), { realce: [{ lacuna: 0, marca: 'barra' }] }],
      [momento(3, 1), { figura: 'estrela' }],
      [momento(3, 1), { registro: [{ certo: 3 }] }],
      [momento(4, 1), { sobram: 6 }],
      [momento(4, 2), { registro: [{ certo: 8 }, { certo: 8 }] }],
      [momento(5, 1), { valor: 6, registro: [{ certo: 10 }, { certo: 6 }] }],
      [momento(5, 2), { registro: [{ certo: 44 }] }],
    ]
    for (const [item, patch] of erros)
      expect(
        faiscaGameSolutionIssue(
          FaiscaGameConfigSchema.parse(item.config),
          FaiscaGameSolutionSchema.parse({ ...item.solution, ...patch }),
        ),
      ).not.toBeNull()
  })

  test('o kit: com previsão e porquê, pede a previsão, depois o porquê, e passa com o certo', () => {
    const previsao = { pergunta: 'Vai dar certo?', opcoes: ['Sim', 'Não'] }
    const porque = {
      pergunta: 'Por que deu certo?',
      itens: ['Pela regra do vídeo.', 'Por sorte.', 'Porque testei.'],
    }
    const porqueSolucao = {
      certo: 0,
      falas: ['Isso! A regra vale.', 'Sorte não explica.', 'Testar não prova.'],
    }
    for (const [aula, pair] of Object.entries(K1_AULAS))
      for (const [index, item] of pair.entries()) {
        const kit: AulaFaiscaMomento = {
          ...item,
          config: FaiscaGameConfigSchema.parse({ ...item.config, previsao, porque }),
          solution: FaiscaGameSolutionSchema.parse({
            ...item.solution,
            previsao: 0,
            porque: porqueSolucao,
          }),
        }
        expect(faiscaGameSolutionIssue(kit.config, kit.solution)).toBeNull()
        const start = createFaiscaGameState(kit.config)
        expect(start.play).toMatchObject({ previsao: null, porque: null })
        const vence = VENCE[`${aula}-${index + 1}`] ?? {}
        expect(check(kit, vence).marks).toEqual(['previsao'])
        const semPorque = check(kit, { ...vence, previsao: 1 })
        expect(semPorque.result).toBe('not_yet')
        expect(semPorque.feedback).toBe(porque.pergunta)
        expect(semPorque.marks).toEqual(['porque', 'previsao-diferente'])
        expect(decides(kit, { ...vence, previsao: 1 }, { ...vence, previsao: 1, porque: 2 })).toBe(
          true,
        )
        const errado = check(kit, { ...vence, previsao: 1, porque: 2 })
        expect(errado.feedback).toBe('Testar não prova.')
        expect(errado.marks).toContain('porque-2')
        const certo = check(kit, { ...vence, previsao: 0, porque: 0 })
        expect(certo.result).toBe('passed')
        expect(certo.feedback).toBe('Isso! A regra vale.')
      }
  })
})

describe('C01 · As casas do número', () => {
  const m1 = momento(1, 1)
  const m2 = momento(1, 2)
  // Cartões do momento 1: 3, 0, 4 (índices 0, 1, 2). Do momento 2: 4, 0, 5.

  test('M1: cada cartão confere na casa; o errado volta com o porquê', () => {
    expect(decides(m1, { casas: [null, null, null] }, { casas: [0, null, null] })).toBe(true)
    erro(m1, { casas: [0, null, null] }, 'Para o maior número, a centena recebe o maior cartão.', [
      'casa-0',
      'volta-0',
    ])
    erro(
      m1,
      { casas: [1, null, null] },
      'Zero na frente não vale: o número precisa de três algarismos.',
      ['casa-0', 'volta-0'],
    )
    erro(
      m1,
      { casas: [2, 1, null] },
      'A dezena vale mais que a unidade: ela leva o maior que sobrou.',
      ['casa-1', 'volta-1'],
    )
    erro(m1, { casas: [2, null, null] }, 'Isso: o 4 na centena. Agora a dezena.', ['etapa-2'])
    erro(m1, { casas: [2, 0, null] }, 'Isso. E o último cartão?', ['etapa-3'])
  })

  test('M1: montado o 430, o registro pelo teclado; 7 e 403 têm o seu porquê', () => {
    erro(
      m1,
      { casas: [2, 0, 1] },
      'Agora complete o registro: 400 + 30 + 0 é igual a quanto? Use o teclado.',
      ['etapa-3'],
    )
    expect(decides(m1, { casas: [2, 0, 1] }, { casas: [2, 0, 1], registro: [7] })).toBe(true)
    erro(
      m1,
      { casas: [2, 0, 1], registro: [7] },
      '4 + 3 + 0 soma os algarismos. Cada um vale pela casa: 400, 30 e 0.',
      ['lacuna', 'lacuna-0'],
    )
    erro(
      m1,
      { casas: [2, 0, 1], registro: [403] },
      'Leia na ordem das casas: centena, dezena, unidade.',
    )
    erro(m1, { casas: [2, 0, 1], registro: [431] }, 'Confira: 400 mais 30 mais 0.')
    invalida(m1, { casas: [2, 0, null], registro: [430] })
    invalida(m1, { casas: [2, 0, 1], registro: [4300] })
  })

  test('M2: o zero na frente volta na hora; 450 e 504 explicam; o 5 certo fica', () => {
    expect(decides(m2, { casas: [null, null, null] }, { casas: [1, null, null] })).toBe(true)
    expect(decides(m2, { casas: [null, null, null] }, { casas: [0, null, null] })).toBe(false)
    erro(m2, { casas: [0, null, null] }, 'E os outros cartões?')
    erro(
      m2,
      { casas: [0, 2, 1] },
      '450 não é o maior. A casa das centenas vale mais: ponha nela o maior cartão.',
      ['treme', 'volta-0', 'volta-1', 'volta-2'],
    )
    const r504 = check(m2, { casas: [2, 1, 0] })
    expect(r504.feedback).toBe(
      '504 não é o maior. A dezena vale mais que a unidade: o 4 rende mais nas dezenas.',
    )
    expect(r504.marks).toEqual(['treme', 'volta-1', 'volta-2'])
    invalida(m2, { registro: [540] })
  })
})

describe('C02 · Quanto dura?', () => {
  const m1 = momento(2, 1)
  const m2 = momento(2, 2)

  test('M1: andar até a bandeira segue o plano; na bandeira, o registro', () => {
    erro(m1, {}, 'Ande pela linha até a bandeira: 10h10.', ['etapa-1'])
    erro(m1, { chegou: 60 }, 'Ande pela linha até a bandeira: 10h10.', ['etapa-2'])
    erro(m1, { chegou: 120 }, 'Ande pela linha até a bandeira: 10h10.', ['etapa-3'])
    expect(decides(m1, { chegou: 50 }, { chegou: 60 })).toBe(false)
    expect(decides(m1, { chegou: 120 }, { chegou: 130 })).toBe(true)
    erro(m1, { chegou: 130 }, 'Chegou às 10h10! Complete o registro: some os três trechos.', [
      'etapa-3',
    ])
    invalida(m1, { chegou: 140 })
    invalida(m1, { chegou: 125 })
    invalida(m1, { chegou: 120, registro: [110] })
  })

  test('M1: 190 conta a hora como 100 (acende o trecho da hora); 150 pede somar os trechos', () => {
    erro(
      m1,
      { chegou: 130, registro: [190] },
      'Isso conta a hora como 100 minutos. Uma hora tem 60.',
      ['lacuna', 'lacuna-0', 'etapa-3', 'hora'],
    )
    erro(m1, { chegou: 130, registro: [150] }, 'Some os três trechos da linha.', ['trechos'])
  })

  test('M2: sem os números dos trechos; 180, 110 e outro número têm o seu porquê', () => {
    erro(m2, { chegou: 130 }, 'Chegou às 10h10! Quantos minutos durou, ao todo?', ['etapa-3'])
    erro(
      m2,
      { chegou: 130, registro: [180] },
      'Isso conta a hora como 100 minutos. Uma hora tem 60.',
      ['hora'],
    )
    erro(m2, { chegou: 130, registro: [110] }, 'Esse era o outro caso. Agora começa às 8h30.', [
      'inicio',
    ])
    erro(m2, { chegou: 130, registro: [90] }, 'Some os três trechos da linha.', ['trechos'])
  })
})

describe('C03 · A posição no ciclo', () => {
  const m1 = momento(3, 1)
  const m2 = momento(3, 2)
  const parado = { marcados: [0, 1, 2], blocos: 7, parou: true }

  test('M1: o bloco; tocar fora dele volta; o bloco completo abre os pulos', () => {
    erro(m1, { marcados: [3] }, 'A estrela voltou: aqui o bloco recomeça. Toque nos primeiros.', [
      'fila-3',
    ])
    erro(m1, { marcados: [4] }, 'Esse é de outro bloco. Toque nos 3 primeiros.', ['fila-4'])
    erro(
      m1,
      { marcados: [0, 1] },
      'Estrela, círculo, quadrado... Qual fica na posição 23? Primeiro toque no bloco que se repete.',
      ['etapa-1'],
    )
    expect(decides(m1, { marcados: [0] }, { marcados: [0, 1] })).toBe(false)
    expect(decides(m1, { marcados: [0, 1] }, { marcados: [0, 1, 2] })).toBe(true)
    erro(
      m1,
      { marcados: [0, 1, 2] },
      'O bloco tem 3 símbolos. Agora pule de 3 em 3 na régua, sem passar do 23.',
      ['etapa-2'],
    )
    invalida(m1, { marcados: [0, 1], blocos: 1 })
    invalida(m1, { marcados: [0, 1, 2], blocos: 8 })
    invalida(m1, { marcados: [0, 1, 2], blocos: 6, parou: true })
  })

  test('M1: parar no 21 abre o registro; 3 e outro número têm o seu porquê; 2 abre a escolha', () => {
    expect(decides(m1, { ...parado, parou: false }, parado)).toBe(true)
    erro(m1, parado, '7 blocos chegam ao 21. Complete o registro: quanto sobra até o 23?', [
      'etapa-3',
      'registro',
    ])
    erro(m1, { ...parado, registro: [3] }, 'Com 3 fecha outro bloco: chegaria ao 24.', [
      'lacuna-0',
      'outro',
    ])
    erro(m1, { ...parado, registro: [5] }, 'De 21 até 23 faltam quantas?', ['sobra'])
    erro(m1, { ...parado, registro: [2] }, 'Sobram 2: o 22 e o 23. Qual símbolo fica no 23?', [
      'escolha',
    ])
    invalida(m1, { ...parado, figura: 'circulo' })
  })

  test('M1: estrela e quadrado explicam a sobra 2', () => {
    erro(m1, { ...parado, registro: [2], figura: 'estrela' }, 'Sobra 2: é o 2º do bloco.', [
      'figura-estrela',
      'sobra',
    ])
    erro(
      m1,
      { ...parado, registro: [2], figura: 'quadrado' },
      'O quadrado fecha o bloco. Sobra 2: é o 2º.',
      ['figura-quadrado'],
    )
  })

  test('M2: o bloco já vem marcado; pular até o 30; estrela e círculo explicam', () => {
    erro(m2, {}, 'O bloco tem 3 símbolos. Agora pule de 3 em 3 na régua, sem passar do 30.', [
      'etapa-2',
    ])
    invalida(m2, { marcados: [0] })
    erro(m2, { blocos: 10, parou: true }, '10 blocos chegam ao 30. Qual símbolo fica no 30?', [
      'escolha',
    ])
    erro(
      m2,
      { blocos: 10, parou: true, figura: 'estrela' },
      'Sobra zero: a posição 30 fecha o 10º bloco.',
      ['ultimo'],
    )
    erro(m2, { blocos: 10, parou: true, figura: 'circulo' }, 'Círculo fica no meio do bloco.', [
      'meio',
    ])
  })
})

describe('C04 · A barra que se reparte', () => {
  const m1 = momento(4, 1)
  const m2 = momento(4, 2)
  const usada = { corte: 6, metade: 'direita' }
  const terco = { ...usada, cortes: [2, 4], terco: 2 }

  test('M1: cortar, usar a metade e completar “metade de 12”', () => {
    erro(m1, {}, 'A barra tem 12 peças. Use a metade: corte a barra em 2 partes iguais.', [
      'etapa-1',
    ])
    erro(m1, { corte: 6 }, 'Duas metades iguais. Toque numa metade para usar.')
    invalida(m1, { corte: 4 })
    expect(decides(m1, { corte: 6 }, usada)).toBe(true)
    erro(m1, usada, 'Metade usada. Complete: metade de 12 é quanto?', ['etapa-1'])
    erro(m1, { ...usada, registro: [5] }, 'Conte as peças de uma metade.', ['lacuna-0', 'usada'])
    erro(
      m1,
      { ...usada, registro: [6] },
      'Isso! Restam 6: elas são o novo inteiro. Agora corte esse resto em 3.',
      ['etapa-2'],
    )
  })

  test('M1: o terço é do resto; 4 é o terço de 12; sobram 4', () => {
    expect(decides(m1, { ...usada, registro: [6] }, { ...usada, registro: [6], cortes: [2] })).toBe(
      false,
    )
    invalida(m1, { ...usada, registro: [6], cortes: [8] })
    invalida(m1, { ...usada, registro: [6], cortes: [2, 4], terco: 6 })
    erro(
      m1,
      { ...usada, registro: [6], cortes: [2, 4] },
      'Três partes iguais do resto. Toque numa para usar.',
    )
    erro(m1, { ...terco, registro: [6] }, 'Um terço usado. Complete: um terço de 6 é quanto?', [
      'etapa-2',
    ])
    erro(m1, { ...terco, registro: [6, 4] }, '4 é o terço de 12. O inteiro agora é o resto: 6.', [
      'lacuna-1',
      'resto',
    ])
    erro(m1, { ...terco, registro: [6, 3] }, 'Conte as peças da parte que você usou agora.', [
      'terco',
    ])
    erro(m1, { ...terco, registro: [6, 2] }, 'Isso! Agora conte: quantas peças sobram?', [
      'etapa-3',
    ])
    erro(
      m1,
      { ...terco, registro: [6, 2, 2] },
      'Esse é o terço que você usou. Conte as que ficaram.',
      ['lacuna-2', 'terco'],
    )
    erro(m1, { ...terco, registro: [6, 2, 6] }, 'Falta tirar o terço que você usou.')
    erro(m1, { ...terco, registro: [6, 2, 5] }, 'Conte as peças que não estão cinza.', ['sobra'])
  })

  test('M1: usando a metade da esquerda, o resto é da direita', () => {
    const esquerda = { corte: 6, metade: 'esquerda', cortes: [8, 10], terco: 10 }
    expect(check(m1, { ...esquerda, registro: [6, 2, 4] }).result).toBe('passed')
    invalida(m1, { corte: 6, metade: 'esquerda', cortes: [2, 4] })
  })

  test('M2: sem as lacunas do meio; 4 e 12 têm o seu porquê', () => {
    const feita = { corte: 12, metade: 'direita', cortes: [4, 8], terco: 4 }
    erro(
      m2,
      { corte: 12, metade: 'direita' },
      'Metade usada. O que restou é o novo inteiro. Agora um terço dele.',
      ['etapa-2'],
    )
    erro(m2, feita, 'Quantas peças sobram, das 24?', ['etapa-3'])
    erro(m2, { ...feita, registro: [4] }, 'O terço é do resto, 12 peças, não das 24.', ['resto'])
    erro(m2, { ...feita, registro: [12] }, 'Essa é a metade. Falta usar um terço do resto.', [
      'terco',
    ])
    erro(m2, { ...feita, registro: [9] }, 'Conte as peças que não estão cinza.', ['sobra'])
    invalida(m2, { corte: 12, metade: 'direita', registro: [8] })
  })
})

describe('C05 · A balança', () => {
  const m1 = momento(5, 1)
  const m2 = momento(5, 2)
  // Peças: 0–1 as caixas, depois as pequenas da esquerda, depois as 12 da direita.
  const igual = { fora: [2, 4, 3, 5] }

  test('M1: tirar só de um lado inclina; só as caixas contra 10 abre o registro', () => {
    erro(m1, {}, 'Tire o mesmo dos dois lados.', ['etapa-1'])
    erro(m1, { fora: [4] }, 'A balança inclinou. Tire o mesmo dos dois lados.', ['inclinada'])
    invalida(m1, { fora: [0] })
    invalida(m1, { fora: [4, 5] })
    expect(decides(m1, { fora: [2, 4, 3] }, igual)).toBe(true)
    expect(decides(m1, { fora: [2] }, { fora: [2, 4] })).toBe(false)
    erro(m1, igual, 'Igual! Ficaram só as caixas contra 10. Complete: 12 − 2 é quanto?', [
      'etapa-1',
    ])
    invalida(m1, { fora: [2, 4], registro: [10] })
  })

  test('M1: 14 e outro número na 1ª lacuna; 10 na 2ª é das duas caixas', () => {
    erro(m1, { ...igual, registro: [14] }, 'Tiramos 2: é menos, não mais.', ['lacuna-0', 'direita'])
    erro(m1, { ...igual, registro: [9] }, 'Conte as pequenas que ficaram à direita.')
    erro(
      m1,
      { ...igual, registro: [10] },
      'Isso: as duas caixas valem 10. Agora reparta: 10 ÷ 2.',
      ['etapa-2'],
    )
    erro(m1, { ...igual, registro: [10, 10] }, '10 é para as duas caixas juntas.', [
      'lacuna-1',
      'direita',
    ])
    erro(m1, { ...igual, registro: [10, 3] }, 'Reparta os 10 em 2 montes iguais.')
  })

  test('M2: o valor pode vir de cabeça; 8 e 6 têm o seu porquê', () => {
    erro(m2, { registro: [6] }, 'Primeiro tire as 4 unidades dos dois lados.', ['lacuna-0'])
    expect(check(m2, { registro: [4] }).result).toBe('passed')
    const pronto = { fora: [2, 6, 3, 7, 4, 8, 5, 9] }
    expect(decides(m2, { fora: [2, 6, 3, 7, 4, 8, 5] }, pronto)).toBe(true)
    erro(m2, pronto, 'Igual! 2 caixas contra 8. Quanto vale cada caixa?', ['etapa-2'])
    erro(m2, { ...pronto, registro: [8] }, '8 é para as duas caixas juntas.', ['direita'])
    erro(m2, { ...pronto, registro: [3] }, 'Confira: tire o mesmo dos dois lados e reparta.')
    invalida(m2, { registro: [44] })
  })
})
