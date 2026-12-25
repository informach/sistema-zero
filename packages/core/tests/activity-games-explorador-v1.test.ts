import { describe, expect, test } from 'bun:test'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { EXPLORADOR_V1_ACTIVITIES } from '../src/activity-games/catalog-explorador-v1'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  duasvezesChave,
  duasvezesHistoria,
  duasvezesResultado,
  exploradorMilhar,
  menoscubosEscondidos,
  menoscubosFrente,
  menoscubosLado,
  menoscubosMinimo,
  meucolarCertas,
  meucolarFaixaErro,
  naofaltaColunas,
  naofaltaQuadro,
  naofaltaTodos,
  naofaltaTrocas,
} from '../src/activity-games/explorador/v1'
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

const at = (number: number, index: number): FaiscaCatalogRound => {
  const item = EXPLORADOR_V1_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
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

/** O porquê da rodada: sem escolha pede, o errado devolve a fala dele e o certo passa. */
function expectPorque(
  item: FaiscaCatalogRound,
  acerto: Record<string, unknown>,
  certo: number,
  errado: number,
  falaErrada: string,
  festa: string,
) {
  const pergunta = 'porque' in item.config ? item.config.porque?.pergunta : undefined
  expect(pergunta).toBeDefined()
  expect(check(item, acerto)).toMatchObject({
    result: 'not_yet',
    feedback: pergunta,
    marks: ['porque'],
  })
  expect(check(item, { ...acerto, porque: errado })).toMatchObject({
    result: 'not_yet',
    feedback: falaErrada,
    marks: ['porque', `porque-${errado}`],
  })
  expect(check(item, { ...acerto, porque: certo })).toMatchObject({
    result: 'passed',
    feedback: festa,
  })
  expect(decides(item, acerto, { ...acerto, porque: errado })).toBe(true)
}

describe('catálogo do Explorador Avançado, acampamento 1', () => {
  test('jogos de três rodadas, iguais à trilha, com a terceira em cartão', () => {
    expect(EXPLORADOR_V1_ACTIVITIES.length).toBeGreaterThan(0)
    EXPLORADOR_V1_ACTIVITIES.forEach((activity, index) => {
      expect(activity.number).toBe(index + 1)
      const stop = EXPLORADOR_AVANCADO_STOPS.find((item) => item.number === activity.number)
      expect(activity.title).toBe(stop?.title ?? '')
      expect(activity.skill).toBe(stop?.skill ?? '')
      expect(activity.home).toBe(stop?.home ?? '')
      expect(activity.island as number).toBe(1)
      expect(activity.rounds.map((item) => item.config.mechanic)).toEqual(
        Array(3).fill(stop?.mechanic),
      )
      const stages = activity.rounds.map((item) =>
        'stage' in item.config ? item.config.stage : null,
      )
      expect(stages).toEqual(['objeto', 'desenho', 'brinquedo'])
      expect(activity.rounds[2].config.card).toBeDefined()
      expect(activity.rounds[0].config.card).toBeUndefined()
      expect(activity.rounds[1].config.card).toBeUndefined()
    })
  })

  test('cada rodada é válida, sem erro editorial, e o começo não conta como resposta', () => {
    for (const activity of EXPLORADOR_V1_ACTIVITIES)
      for (const item of activity.rounds) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(item.prompt.split(/\s+/).length).toBeLessThanOrEqual(24)
        expect([1, 2, 3]).toContain(item.hints.length)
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
        expect(learner).not.toContain('agree')
        expect(learner).not.toContain('explanation')
        expect(learner).not.toContain('falas')
        expect(learner).not.toContain('"certo"')
      }
  })

  test('ninguém tem botão Conferir fora dos jogos de montar', () => {
    const conferir: Record<number, readonly boolean[]> = {
      1: [false, false, false],
      2: [false, false, false],
      3: [true, true, false],
      4: [false, false, false],
    }
    for (const activity of EXPLORADOR_V1_ACTIVITIES)
      activity.rounds.forEach((item, index) => {
        expect(faiscaGameHasCheckButton(item.config)).toBe(
          conferir[activity.number]?.[index] ?? false,
        )
      })
  })

  test('o cartão: a certa passa e a errada devolve o porquê (e convida a testar)', () => {
    const cases: readonly (readonly [number, number, number, string])[] = [
      [1, 1, 0, 'Seis seria sem o zero. O zero não pode ir na frente.'],
      [2, 2, 0, 'O 23 vem logo depois: é círculo.'],
      [3, 2, 0, 'Cabem 4: as peças têm 8 cubinhos.'],
      [4, 1, 0, 'Somou 6 + 4: o Dedé entrou duas vezes.'],
    ]
    for (const [number, right, wrong, why] of cases) {
      const item = at(number, 2)
      const start = createFaiscaGameState(item.config)
      expect(
        evaluateFaiscaGame(item.config, item.solution, { ...start, choice: right }),
      ).toMatchObject({ result: 'passed', feedback: item.solution.explanation })
      expect(
        evaluateFaiscaGame(item.config, item.solution, { ...start, choice: wrong }),
      ).toMatchObject({ result: 'not_yet', feedback: `${why} Quer testar no brinquedo?` })
      const solution = item.solution as { card: { answer: number; reasons: readonly string[] } }
      expect(
        faiscaGameSolutionIssue(item.config, {
          ...item.solution,
          card: { ...solution.card, answer: wrong },
        } as typeof item.solution),
      ).toBe('A alternativa certa do cartão não corresponde ao brinquedo.')
    }
  })
})

// ── V01 · Nenhum número fica de fora ─────────────────────────────────────────────────────

describe('V01 Nenhum número fica de fora', () => {
  test('as contas públicas: a árvore, o quadro e as trocas em cascata', () => {
    expect(naofaltaTodos([0, 5, 6])).toEqual([506, 560, 605, 650])
    expect(naofaltaTodos([0, 3, 4])).toEqual([304, 340, 403, 430])
    expect(naofaltaTrocas(1099)).toBe(2)
    expect(naofaltaQuadro(1099, false, 0)).toEqual([1, 0, 9, 9])
    expect(naofaltaQuadro(1099, true, 0)).toEqual([1, 0, 9, 10])
    expect(naofaltaQuadro(1099, true, 1)).toEqual([1, 0, 10, 0])
    expect(naofaltaQuadro(1099, true, 2)).toEqual([1, 1, 0, 0])
    expect(naofaltaColunas(1090, 1100)).toEqual([1, 2])
    expect(naofaltaColunas(1000, 1100)).toEqual([1])
    expect(naofaltaColunas(10910, 1100)).toEqual([3])
    expect(exploradorMilhar(10910)).toBe('10 910')
  })

  test('R1 (prova): faltando dá o porquê; com os 4 pede o porquê; repetido e zero na frente recusados', () => {
    const r1 = at(1, 0)
    expect(check(r1, { achados: ['506', '650'] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Ainda falta: olhe o galho que tem lugar vazio.',
      marks: ['falta'],
    })
    invalid(r1, { achados: ['506', '506'] })
    invalid(r1, { achados: ['056'] })
    invalid(r1, { achados: ['555'] })
    const todos = { achados: ['506', '650', '605', '560'] }
    expect(decides(r1, { achados: ['506', '650', '605'] }, todos)).toBe(true)
    expect(decides(r1, { achados: ['506'] }, { achados: ['506', '650'] })).toBe(false)
    expectPorque(
      r1,
      todos,
      1,
      0,
      'Tentar muito não garante. A árvore garante: cada galho está cheio.',
      'Dois galhos, dois números em cada: 4. Não falta nenhum!',
    )
    expect(check(r1, { ...todos, porque: 2 })).toMatchObject({
      feedback: 'Com 1, 5 e 6 seriam 6 números. Com o zero, ele não vai na frente.',
    })
  })

  test('R2 (contraexemplo): “Vale sempre” devolve o engano; as cartas erradas acendem as colunas; 1 100 pede o porquê', () => {
    const r2 = at(1, 1)
    expect(decides(r2, {}, { veredito: 'certo' })).toBe(true)
    expect(decides(r2, {}, { veredito: 'errado' })).toBe(false)
    expect(check(r2, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Será? Ponha o ponto e faça as trocas.',
    })
    expect(check(r2, {})).toMatchObject({ feedback: 'Primeiro diga: vale sempre ou não vale?' })
    const pronto = { veredito: 'errado', ponto: true, trocas: 2 }
    invalid(r2, { veredito: 'errado', ponto: false, trocas: 1 })
    invalid(r2, { veredito: 'errado', ponto: true, trocas: 1, answer: 1100 })
    invalid(r2, { ...pronto, answer: 1200 })
    expect(check(r2, { ...pronto, answer: 1090 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Faltou trocar as dez barras por um quadrado.',
      marks: ['carta-1090', 'coluna-1', 'coluna-2'],
    })
    expect(check(r2, { ...pronto, answer: 10910 })).toMatchObject({
      feedback: 'Dez pontos viram uma barra, não um algarismo a mais.',
      marks: ['carta-10910', 'coluna-3'],
    })
    expect(check(r2, { ...pronto, answer: 1000 })).toMatchObject({
      feedback: 'O cubo de mil continua; os quadrados ficaram 1.',
    })
    // “Vale sempre” e depois a carta certa: a carta manda.
    const acerto = { ...pronto, veredito: 'certo', answer: 1100 }
    expect(decides(r2, pronto, { ...pronto, answer: 1100 })).toBe(true)
    expectPorque(
      r2,
      acerto,
      2,
      0,
      'De 1 100 para 1 101 só muda a unidade.',
      'Dez pontos viraram uma barra, dez barras um quadrado: 1 100. Mudaram três algarismos!',
    )
    expect(check(r2, { ...acerto, porque: 1 })).toMatchObject({
      feedback: 'De 1 090 para 1 091 só muda a unidade, e é grande.',
    })
    expect(
      faiscaGameSolutionIssue(r2.config, { ...r2.solution, answer: 1090 } as typeof r2.solution),
    ).not.toBeNull()
  })

  test('R3: o brinquedo da árvore não decide e não aceita o zero na frente', () => {
    const r3 = at(1, 2)
    expect(decides(r3, { frente: [] }, { frente: [3] })).toBe(false)
    expect(check(r3, { frente: [3, 4] })).toMatchObject({ result: 'not_yet' })
    invalid(r3, { frente: [0] })
    invalid(r3, { frente: [5] })
  })
})

// ── V02 · O colar que eu invento ─────────────────────────────────────────────────────────

describe('V02 O colar que eu invento', () => {
  test('R1 (inventar): qualquer bloco com duas cores; a 20ª, montar e o porquê', () => {
    const r1 = at(2, 0)
    expect(check(r1, { bloco: ['vermelha', 'vermelha', null] })).toMatchObject({
      feedback: 'Ponha 3 contas no bloco.',
    })
    expect(check(r1, { bloco: ['azul', 'azul', 'azul'] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Assim não dá para ver o padrão. Use pelo menos duas cores.',
      marks: ['iguais'],
    })
    invalid(r1, { bloco: ['azul', 'azul', 'azul'], answer: 1 })
    invalid(r1, { bloco: ['rosa', 'azul', 'azul'] })
    const verde = { bloco: ['verde', 'amarela', 'azul'] }
    expect(decides(r1, verde, { ...verde, answer: 0 })).toBe(true)
    expect(check(r1, { ...verde, answer: 0 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Conte de 3 em 3: 3, 6, 9… até perto de 20.',
      marks: ['carta-0', 'fins'],
    })
    invalid(r1, { ...verde, answer: 0, montou: true })
    expect(check(r1, { ...verde, answer: 1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Será? Toque em Conferir montando e veja o colar inteiro.',
      marks: ['montar'],
    })
    // Contas repetidas valem: com vermelha, vermelha, azul, a 1ª é igual à 2ª.
    const repetida = { bloco: ['vermelha', 'vermelha', 'azul'], answer: 0 }
    expect(check(r1, repetida)).toMatchObject({
      marks: ['montar'],
    })
    expect(decides(r1, { ...verde, answer: 1 }, { ...verde, answer: 1, montou: true })).toBe(true)
    expectPorque(
      r1,
      { ...verde, answer: 1, montou: true },
      1,
      0,
      'Com bloco de 4 ela seria a última. Depende do bloco.',
      'Seis blocos dão 18. A 20ª é a segunda do bloco. Vale para qualquer colar de 3!',
    )
    expect(check(r1, { ...verde, answer: 1, montou: true, porque: 2 })).toMatchObject({
      feedback: 'Não precisa: os blocos inteiros contam por você.',
    })
  })

  test('R2 (vale sempre): o Pronto confere na tela (público); a posição 60 passa no avaliador', () => {
    const r2 = at(2, 1)
    const config = r2.config as Parameters<typeof meucolarCertas>[0]
    expect(meucolarCertas(config)).toEqual([21, 24])
    expect(meucolarFaixaErro(config, [21, 22])).toMatchObject({
      texto: 'A 22 é estrela: o bloco recomeçou.',
      ruins: [22],
    })
    expect(meucolarFaixaErro(config, [21, 25])?.texto).toBe(
      'A 25 é estrela: o bloco recomeçou de novo.',
    )
    expect(meucolarFaixaErro(config, [23, 26])?.texto).toBe(
      'A 23 é círculo: vem depois da estrela.',
    )
    expect(meucolarFaixaErro(config, [21])?.texto).toBe('Falta uma: 21 mais 3.')
    expect(meucolarFaixaErro(config, [24])?.texto).toBe(
      'Falta a 21: o Zappy contou que ela é quadrado.',
    )
    expect(meucolarFaixaErro(config, [])?.texto).toBe(
      'Marque as casas que são quadrado. A 21 é uma delas.',
    )
    expect(meucolarFaixaErro(config, [21, 24])).toBeNull()
    invalid(r2, { marcadas: [21], achou: true })
    invalid(r2, { marcadas: [21, 24], achou: false, figura: 'quadrado' })
    invalid(r2, { marcadas: [21, 27] })
    expect(check(r2, { marcadas: [21] })).toMatchObject({
      feedback: 'Marque as casas que são quadrado e toque em Pronto.',
    })
    const etapa = { marcadas: [21, 24], achou: true }
    expect(decides(r2, etapa, { ...etapa, figura: 'estrela' })).toBe(true)
    expect(check(r2, { ...etapa, figura: 'estrela' })).toMatchObject({
      result: 'not_yet',
      feedback: '60 é 20 blocos inteiros: termina no último do bloco.',
      marks: ['figura-estrela'],
    })
    expect(check(r2, { ...etapa, figura: 'quadrado' })).toMatchObject({
      result: 'passed',
      feedback: 'De 3 em 3 o bloco volta ao mesmo lugar: 21, 24, 27… 60 também!',
    })
    expect(
      faiscaGameSolutionIssue(r2.config, { ...r2.solution, figura: 'bola' } as typeof r2.solution),
    ).not.toBeNull()
  })

  test('R3: o brinquedo abre casas da janela e não decide', () => {
    const r3 = at(2, 2)
    expect(decides(r3, { abertas: [] }, { abertas: [25] })).toBe(false)
    invalid(r3, { abertas: [30] })
  })
})

// ── V03 · Menos cubos, mesma vista ───────────────────────────────────────────────────────

describe('V03 Menos cubos, mesma vista', () => {
  test('as contas públicas: as vistas, o mínimo e os escondidos', () => {
    expect(menoscubosFrente([2, 0, 0, 2], 2)).toEqual([2, 2])
    expect(menoscubosLado([2, 0, 0, 2])).toEqual([2, 2])
    expect(menoscubosLado([0, 0, 1, 0])).toEqual([1, 0])
    expect(menoscubosMinimo(at(3, 0).config as Parameters<typeof menoscubosMinimo>[0])).toBe(4)
    expect(menoscubosMinimo(at(3, 1).config as Parameters<typeof menoscubosMinimo>[0])).toBe(6)
    expect(menoscubosEscondidos([0, 2, 0, 1, 3, 2], 3)).toEqual([1])
  })

  test('R1 (contraexemplo): “Vale sempre” devolve o engano; vista errada, 8, 5 e 4 com o porquê', () => {
    const r1 = at(3, 0)
    expect(decides(r1, {}, { veredito: 'certo' })).toBe(true)
    expect(decides(r1, {}, { veredito: 'errado' })).toBe(false)
    expect(check(r1, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Será? Tente montar com menos de 8.',
    })
    expect(check(r1, {})).toMatchObject({ feedback: 'Primeiro diga: está certo ou não está?' })
    invalid(r1, { heights: [1, 0, 0, 0] })
    invalid(r1, { veredito: 'errado', heights: [3, 0, 0, 0] })
    const v = { veredito: 'errado' }
    expect(check(r1, { ...v, heights: [0, 0, 1, 0] })).toMatchObject({
      result: 'not_yet',
      feedback: 'De frente, a coluna da esquerda mostra só 1. Precisa de 2.',
      marks: ['frente-0'],
    })
    expect(check(r1, { ...v, heights: [0, 0, 2, 2] })).toMatchObject({
      feedback: 'De lado, a coluna de trás mostra só 0. Precisa de 2.',
      marks: ['lado-1'],
    })
    expect(check(r1, { ...v, heights: [2, 2, 2, 2] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Assim dá certo, mas o Dedé disse que PRECISA de 8. Tente com menos.',
    })
    expect(check(r1, { ...v, heights: [2, 1, 0, 2] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Deu com 5! Dá com menos ainda?',
    })
    expectPorque(
      r1,
      { ...v, heights: [2, 0, 0, 2] },
      2,
      0,
      'Não é conta: é o que a vista esconde.',
      'Duas torres em cantos opostos: de frente e de lado parecem 2 e 2. Bastam 4!',
    )
    // O outro par de cantos também vale; e “Vale sempre” não impede de montar.
    expect(check(r1, { veredito: 'certo', heights: [0, 2, 2, 0] })).toMatchObject({
      marks: ['porque'],
    })
    expect(
      faiscaGameSolutionIssue(r1.config, { ...r1.solution, minimo: 8 } as typeof r1.solution),
    ).toBe('O menor número de cubos é 4.')
  })

  test('R2 (inventar): a coluna errada, os escondidos e qualquer construção com 6', () => {
    const r2 = at(3, 1)
    expect(check(r2, {})).toMatchObject({ feedback: 'Toque nas casas da planta para pôr cubos.' })
    expect(check(r2, { heights: [0, 0, 0, 1, 2, 2] })).toMatchObject({
      feedback: 'De frente, a coluna do meio fica com 2. Precisa de 3.',
      marks: ['frente-1'],
    })
    expect(check(r2, { heights: [0, 2, 0, 1, 3, 2] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Vista certa! Mas sobram cubos escondidos atrás. Tire os que não aparecem.',
      marks: ['casa-1'],
    })
    expectPorque(
      r2,
      { heights: [0, 0, 0, 1, 3, 2] },
      1,
      0,
      'Dá para deixar casas vazias. São as torres que contam.',
      '1 + 3 + 2 = 6. Qualquer construção com essa vista tem pelo menos 6!',
    )
    expect(check(r2, { heights: [1, 0, 2, 0, 3, 0], porque: 1 })).toMatchObject({
      result: 'passed',
    })
    expect(check(r2, { heights: [0, 0, 0, 1, 3, 2], porque: 2 })).toMatchObject({
      feedback: 'Não tem a ver com par. Conte as torres que aparecem.',
    })
  })

  test('R3: o brinquedo das camadas recusa peça partida ou em duas camadas', () => {
    const r3 = at(3, 2)
    expect(decides(r3, {}, { caixa: [1, 1, 3, -1, -1, -1, -1, -1] })).toBe(false)
    expect(() =>
      parseFaiscaGameState(r3.config, stateOf(r3, { caixa: [0, 0, 0, 3, 1, 1, 2, 2] })),
    ).not.toThrow()
    invalid(r3, { caixa: [1, -1, -1, -1, 1, -1, -1, -1] })
    invalid(r3, { caixa: [0, 0, -1, -1, -1, -1, -1, -1] })
    invalid(r3, { caixa: [4, -1, -1, -1, -1, -1, -1, -1] })
  })
})

// ── V04 · Contado duas vezes ─────────────────────────────────────────────────────────────

describe('V04 Contado duas vezes', () => {
  test('R1 (contraexemplo): “Vale sempre” devolve o engano; as cartas só com a fila certa; 11 e o porquê', () => {
    const r1 = at(4, 0)
    expect(decides(r1, {}, { veredito: 'certo' })).toBe(true)
    expect(decides(r1, {}, { veredito: 'errado' })).toBe(false)
    expect(check(r1, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso! Agora mostre: monte a fila e conte.',
    })
    expect(check(r1, { veredito: 'errado' })).toMatchObject({
      feedback: 'Use mais e menos até a Debinha ser a 7ª da direita.',
    })
    invalid(r1, { n: 10 })
    invalid(r1, { veredito: 'errado', n: 4 })
    invalid(r1, { veredito: 'errado', n: 10, answer: 11 })
    const certa = { veredito: 'errado', n: 11 }
    expect(decides(r1, certa, { ...certa, answer: 12 })).toBe(true)
    expect(check(r1, { ...certa, answer: 12 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Somou 5 e 7 e contou a Debinha duas vezes.',
      marks: ['carta-12', 'marcada'],
    })
    expect(check(r1, { ...certa, answer: 13 })).toMatchObject({
      feedback: 'Contou uma criança a mais.',
    })
    expect(check(r1, { ...certa, answer: 10 })).toMatchObject({
      feedback: 'Tirou a Debinha: ela está na fila.',
    })
    expectPorque(
      r1,
      { ...certa, answer: 11 },
      2,
      0,
      'Numa fila curta também acontece: conte a Debinha.',
      'Ela está nas duas contagens: 5 + 7 − 1 = 11.',
    )
    expect(check(r1, { ...certa, answer: 11, porque: 1 })).toMatchObject({
      feedback: 'As duas contagens valem. Mas a Debinha entrou nas duas.',
    })
    expect(
      faiscaGameSolutionIssue(r1.config, { ...r1.solution, answer: 12 } as typeof r1.solution),
    ).toBe('A resposta certa é 11.')
  })

  test('R2 (inventar): dois problemas diferentes que dão 8; repetido nos números recusado', () => {
    const r2 = at(4, 1)
    expect(duasvezesHistoria('pratos', 5, 'chegam', 3, 8)).toBe(
      'Na mesa há 5 pratos. Chegam 3. Ficam 8 pratos.',
    )
    expect(duasvezesHistoria('pessoas', 6, 'saem', 1)).toBe(
      'No carro há 6 pessoas. Sai 1. Quantos ficam?',
    )
    expect(duasvezesResultado(2, 'saem', 3)).toBeNull()
    expect(duasvezesResultado(6, 'chegam', 5)).toBe(11)
    const um = duasvezesChave('pratos', 5, 'chegam', 3)
    const dois = duasvezesChave('pessoas', 10, 'saem', 2)
    expect(um).toBe('pratos:5+3')
    expect(check(r2, { achados: [um] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Agora invente outro jeito, diferente.',
    })
    invalid(r2, { achados: [duasvezesChave('pratos', 6, 'chegam', 5)] })
    // Trocar só a coisa conta como repetido.
    invalid(r2, { achados: [um, duasvezesChave('pessoas', 5, 'chegam', 3)] })
    expect(decides(r2, { achados: [um] }, { achados: [um, dois] })).toBe(true)
    expect(decides(r2, { achados: [] }, { achados: [um] })).toBe(false)
    expect(check(r2, { achados: [um, dois] })).toMatchObject({
      result: 'passed',
      feedback:
        'No carro há 10 pessoas. Saem 2. Ficam 8 pessoas. Dois problemas, a mesma resposta: 8.',
    })
  })

  test('R3: a fila do Téo não decide e não tira o Téo', () => {
    const r3 = at(4, 2)
    expect(decides(r3, { n: 7 }, { n: 9 })).toBe(false)
    invalid(r3, { n: 5 })
  })
})
