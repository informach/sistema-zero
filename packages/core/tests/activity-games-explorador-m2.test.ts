import { describe, expect, test } from 'bun:test'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { EXPLORADOR_M2_ACTIVITIES } from '../src/activity-games/catalog-explorador-m2'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { exploradorRoboAnda, exploradorRoboGira } from '../src/activity-games/explorador/m2'
import { EXPLORADOR_BASICO_STOPS } from '../src/activity-games/explorador-basico'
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
  const item = EXPLORADOR_M2_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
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
const check = (
  item: FaiscaCatalogRound,
  patch: Record<string, unknown>,
  extra: Partial<ActivityFaiscaGameState> = {},
) => evaluateFaiscaGame(item.config, item.solution, stateOf(item, patch, extra))
const decides = (
  item: FaiscaCatalogRound,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const issue = (item: FaiscaCatalogRound, config: Record<string, unknown>, solution = {}) =>
  faiscaGameSolutionIssue(
    FaiscaGameConfigSchema.parse({ ...item.config, ...config }),
    FaiscaGameSolutionSchema.parse({ ...item.solution, ...solution }),
  )
const invalid = (item: FaiscaCatalogRound, config: Record<string, unknown>) =>
  FaiscaGameConfigSchema.safeParse({ ...item.config, ...config }).success

describe('catálogo do Explorador, acampamento 2', () => {
  test('E05–E08, três rodadas, com a parada da trilha e o cartão na terceira', () => {
    expect(EXPLORADOR_M2_ACTIVITIES.map((item) => item.number)).toEqual([5, 6, 7, 8])
    for (const activity of EXPLORADOR_M2_ACTIVITIES) {
      const stop = EXPLORADOR_BASICO_STOPS.find((item) => item.number === activity.number)
      expect(activity.title).toBe(stop?.title ?? '')
      expect(activity.island).toBe(2)
      expect(activity.skill).toBe(stop?.skill ?? '')
      expect(activity.home).toBe(stop?.home ?? '')
      expect(activity.rounds.map((item) => item.config.mechanic)).toEqual(
        Array(3).fill(stop?.mechanic),
      )
      expect(
        activity.rounds.map((item) => ('stage' in item.config ? item.config.stage : '')),
      ).toEqual(['objeto', 'desenho', 'brinquedo'])
      expect(activity.rounds[2].config.card).toBeDefined()
      expect(activity.rounds[0].config.card).toBeUndefined()
      expect(activity.rounds[1].config.card).toBeUndefined()
      for (const item of activity.rounds) expect([1, 2, 3]).toContain(item.hints.length)
    }
  })

  test('cada rodada é válida, sem erro editorial, e o começo não conta como resposta', () => {
    for (const activity of EXPLORADOR_M2_ACTIVITIES)
      for (const item of activity.rounds) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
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
        expect(learner).not.toContain('"answer"')
        expect(learner).not.toContain('"spot"')
      }
  })

  test('o cartão: a certa passa e a errada devolve o porquê', () => {
    const expected = new Map([
      [5, [1, 0, 'Leu só a ponta.']],
      [6, [0, 1, 'Essa é com um quarto de volta.']],
      [7, [1, 0, 'Somou. Cada bicho usa cada chapéu!']],
      [8, [2, 3, 'Somou a turma toda.']],
    ] as const)
    for (const [number, [right, wrong, why]] of expected) {
      const item = at(number, 2)
      expect(check(item, {}, { choice: right }).result).toBe('passed')
      const errou = check(item, {}, { choice: wrong })
      expect(errou.result).toBe('not_yet')
      expect(errou.feedback).toContain(why)
      expect(errou.marks).toEqual([`opcao-${wrong}`])
      expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    }
  })
})

describe('E05 A fita e a régua', () => {
  test('R1: a azul é a mais comprida; a rosa só estava mais para a frente', () => {
    const item = at(5, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(decides(item, {}, { pick: 1 })).toBe(true)
    expect(decides(item, {}, { at: [0, 0] })).toBe(false)
    expect(check(item, { pick: 1 }).result).toBe('passed')
    const rosa = check(item, { pick: 0 })
    expect(rosa.result).toBe('not_yet')
    expect(rosa.feedback).toBe('A rosa só estava mais para a frente. Na parede, a azul passa!')
    expect(rosa.marks).toEqual(['parede', 'fita-0'])
    // Já na parede, a fala compara os clipes.
    expect(check(item, { pick: 0, at: [0, 0], clips: true }).feedback).toContain(
      '9 clipes contra 7',
    )
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { at: [6, 0] }))).toThrow()
  })

  test('R2: do 3 ao 8 são 5; o 8 é onde termina', () => {
    const item = at(5, 1)
    expect(decides(item, {}, { answer: 8 })).toBe(true)
    expect(decides(item, {}, { at: [0] })).toBe(false)
    expect(check(item, { answer: 5 }).result).toBe('passed')
    expect(check(item, { answer: 5, at: [0] }).result).toBe('passed')
    const oito = check(item, { answer: 8 })
    expect(oito.result).toBe('not_yet')
    expect(oito.feedback).toBe('Oito é onde ela termina. Conte os espaços a partir do 3.')
    expect(oito.marks).toEqual(['vaos', 'carta-8'])
    // Levou a fita para o zero e ainda leu a ponta: a fala volta para os espaços.
    expect(check(item, { answer: 8, at: [0] }).feedback).toBe(
      'Conte os espaços embaixo da fita. Eles mostram a medida.',
    )
    expect(check(item, { answer: 11, at: [0] }).feedback).toBe('Somou 3 e 8. Conte os espaços.')
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { at: [8] }))).toThrow()
  })

  test('R3: o brinquedo do lápis não confere; a alternativa certa vem da régua', () => {
    const item = at(5, 2)
    expect(
      issue(item, { ruler: { size: 12, object: 'lapis', from: 2, to: 8 }, options: [6, 9, 8] }),
    ).toBe('A alternativa certa do cartão não corresponde ao brinquedo.')
  })

  test('erros editoriais', () => {
    const r1 = at(5, 0)
    expect(
      invalid(r1, {
        ribbons: [
          { color: 'rosa', length: 9, start: 0 },
          { color: 'azul', length: 9, start: 1 },
        ],
      }),
    ).toBe(false)
    expect(issue(r1, {}, { answer: 0 })).toBe('A certa é a fita mais comprida.')
    expect(invalid(at(5, 1), { options: [8, 11, 3] })).toBe(false)
    expect(invalid(at(5, 1), { card: at(5, 2).config.card })).toBe(false)
  })
})

describe('E06 Para onde o robô vai?', () => {
  const caminho = ['frente', 'frente', 'frente', 'direita', 'frente', 'frente', 'frente']

  test('a simulação: girar e andar na malha, batendo na borda', () => {
    expect(exploradorRoboGira('cima', 3)).toBe('esquerda')
    expect(exploradorRoboGira('baixo', 1)).toBe('esquerda')
    expect(exploradorRoboGira('cima', -1)).toBe('esquerda')
    const passos = exploradorRoboAnda({ columns: 5, rows: 4 }, { at: [0, 3], facing: 'cima' }, [
      'frente',
      'esquerda',
      'frente',
    ])
    expect(passos.at(-1)).toEqual({ x: 0, y: 2, facing: 'esquerda', bump: true })
  })

  test('R1: dois programas diferentes chegam; a direita trocada mostra a mão verde', () => {
    const item = at(6, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    // Montar o programa não confere: quem decide é o Andar.
    expect(decides(item, {}, { program: ['frente'] })).toBe(false)
    expect(check(item, { program: caminho }).result).toBe('passed')
    expect(
      check(item, {
        program: [
          'direita',
          'frente',
          'frente',
          'frente',
          'esquerda',
          'frente',
          'frente',
          'frente',
        ],
      }).result,
    ).toBe('passed')
    const trocado = check(item, { program: caminho.map((c) => (c === 'direita' ? 'esquerda' : c)) })
    expect(trocado.result).toBe('not_yet')
    expect(trocado.feedback).toBe('Direita de quem? A direita do robô! Olhe a mão verde dele.')
    expect(trocado.marks).toEqual(['maos'])
    const bateu = check(item, { program: ['frente', 'frente', 'frente', 'frente'] })
    expect(bateu.feedback).toContain('Bateu na borda no comando 4')
    expect(bateu.marks).toEqual(['comando-3'])
    expect(
      check(item, {
        program: ['frente', 'frente', 'frente', 'direita', 'frente', 'frente', 'frente', 'frente'],
      }).feedback,
    ).toBe('Passou pela padaria, mas não parou nela.')
    expect(check(item, { program: ['frente'] }).feedback).toBe(
      'Parou longe da padaria. Veja onde ele virou.',
    )
    expect(isFaiscaGameAnswered(item.config, stateOf(item, { program: ['frente'] }))).toBe(true)
  })

  test('R2: de frente para nós, a direita do robô é a nossa esquerda', () => {
    const item = at(6, 1)
    expect(decides(item, {}, { spot: 2 })).toBe(true)
    expect(check(item, { spot: 0 }).result).toBe('passed')
    const c = check(item, { spot: 2 })
    expect(c.result).toBe('not_yet')
    expect(c.feedback).toBe('Ele está de frente para você: a direita dele é a sua esquerda!')
    expect(c.marks).toEqual(['maos', 'casa-2'])
    expect(check(item, { spot: 1 }).feedback).toBe(
      'Ele vira antes de andar de novo. Siga os três comandos.',
    )
    expect(issue(item, {}, { spot: 2 })).toBe('A casa certa é onde o programa para o robô.')
  })

  test('R3: o cartão da seta usa a alternativa seta', () => {
    const item = at(6, 2)
    expect(item.config.card?.options.every((option) => option.kind === 'seta')).toBe(true)
    expect(issue(item, { arrow: { from: 'cima', turns: 1 } })).toBe(
      'A alternativa certa do cartão não corresponde ao brinquedo.',
    )
    expect(
      invalid(item, {
        card: {
          ...item.config.card,
          options: [1, 2, 3, 4, 5].map((value) => ({ kind: 'numero', value })),
        },
      }),
    ).toBe(false)
  })
})

describe('E07 Sem esquecer, sem repetir', () => {
  test('R1: as seis fotos em qualquer ordem; o álbum confere ao fechar', () => {
    const item = at(7, 0)
    const porLinha = [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 0],
      [1, 1],
      [1, 2],
    ]
    const porColuna = [
      [1, 2],
      [0, 2],
      [1, 1],
      [0, 1],
      [1, 0],
      [0, 0],
    ]
    expect(check(item, { photos: porLinha }).result).toBe('passed')
    expect(check(item, { photos: porColuna }).result).toBe('passed')
    expect(decides(item, { photos: porLinha.slice(0, 5) }, { photos: porLinha })).toBe(true)
    expect(decides(item, { photos: porLinha.slice(0, 3) }, { photos: porLinha.slice(0, 4) })).toBe(
      false,
    )
    const faltam = check(item, { photos: porLinha.slice(0, 4) })
    expect(faltam.result).toBe('not_yet')
    expect(faltam.feedback).toBe('Duas fotos faltam. Organize o álbum para ver quais.')
    expect(faltam.marks).toEqual(['falta-1-1', 'falta-1-2'])
    // Foto repetida não entra no álbum.
    expect(() =>
      parseFaiscaGameState(
        item.config,
        stateOf(item, {
          photos: [
            [0, 0],
            [0, 0],
          ],
        }),
      ),
    ).toThrow()
  })

  test('R2: seis casas menos a proibida; o 6 acende a casa proibida', () => {
    const item = at(7, 1)
    expect(check(item, { answer: 5 }).result).toBe('passed')
    const seis = check(item, { answer: 6 })
    expect(seis.result).toBe('not_yet')
    expect(seis.feedback).toBe('Olhe a placa: morango na casquinha de chocolate não pode!')
    expect(seis.marks).toEqual(['carta-6', 'proibida-0-1'])
    expect(check(item, { answer: 3 }).feedback).toContain('Três são os sabores')
    expect(decides(item, { ticks: [1, 0, 0, 0, 0, 0] }, { ticks: [1, 2, 0, 0, 0, 0] })).toBe(false)
    expect(decides(item, {}, { answer: 6 })).toBe(true)
    expect(
      issue(item, {
        forbidden: [
          [0, 1],
          [2, 0],
        ],
        options: [4, 6, 3, 2],
      }),
    ).toBe('O total é cada linha com cada coluna.')
  })

  test('R3: quatro bichos e três chapéus', () => {
    expect(issue(at(7, 2), { hats: ['vermelho', 'azul'], options: [7, 8, 12] })).toBe(
      'A alternativa certa do cartão não corresponde ao brinquedo.',
    )
  })
})

describe('E08 A tabela da turma', () => {
  const certo = [0, 1, 2, 0, 3, 1, 0, 2, 1, 0]

  test('R1: todos os votos nas colunas; a maçã ganha da banana por 1', () => {
    const item = at(8, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(check(item, { placed: certo, answer: 1 }).result).toBe('passed')
    const quatro = check(item, { placed: certo, answer: 4 })
    expect(quatro.result).toBe('not_yet')
    expect(quatro.feedback).toBe('Quatro são os votos da maçã. Compare as duas colunas.')
    expect(quatro.marks).toEqual(['diferenca', 'carta-4'])
    const torto = [...certo]
    torto[2] = 0
    expect(check(item, { placed: torto, answer: 1 }).marks).toEqual(['voto-2'])
    expect(check(item, { placed: certo.map(() => null) }).feedback).toBe(
      'Faltam dez votos para levar.',
    )
    expect(decides(item, { placed: certo }, { placed: certo, answer: 3 })).toBe(true)
  })

  test('R2: cada figurinha vale duas crianças; oito figurinhas é o erro da legenda', () => {
    const item = at(8, 1)
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    expect(decides(item, {}, { stickers: 4 })).toBe(false)
    expect(check(item, { stickers: 4 }).result).toBe('passed')
    const oito = check(item, { stickers: 8 })
    expect(oito.result).toBe('not_yet')
    expect(oito.feedback).toBe(
      'Oito figurinhas são 16 crianças! Cada figurinha vale DUAS crianças. Olhe a legenda!',
    )
    expect(oito.marks).toEqual(['legenda', 'vale'])
    expect(check(item, { stickers: 2 }).feedback).toBe(
      'Duas figurinhas valem 4 crianças. Ainda faltam.',
    )
    expect(
      issue(item, {
        pictogram: {
          scale: 2,
          rows: [
            { fruit: 'maca', stickers: 3 },
            { fruit: 'banana', stickers: 0 },
          ],
          fill: 1,
          children: 10,
          bank: 9,
        },
      }),
    ).toBe('A resposta não corresponde ao gráfico.')
  })

  test('R3: bola é a soma da coluna', () => {
    const item = at(8, 2)
    expect(
      issue(item, {
        table: { columns: ['bola', 'pipa', 'jogo'], girls: [5, 3, 4], boys: [6, 2, 3], ask: 1 },
        options: [5, 6, 11],
      }),
    ).not.toBeNull()
  })
})
