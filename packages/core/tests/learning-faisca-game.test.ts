import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { createFaiscaGameState } from '../src/activity-games'
import {
  evaluateLearning as evaluateLearningNoNavegador,
  type FaiscaGameActivity,
  faiscaGameAnswerKey,
  type InteractiveBlock,
  isInteractiveBlock,
  isLearningAnswers,
  isPublicInteractiveBlock,
  lessonCompletionRequirements,
  publicInteractiveBlock,
} from '../src/learning'
import {
  evaluateLearningNoServidor as evaluateLearning,
  isFaiscaGameActivityCompleta,
} from '../src/learning/faisca-game-server'

/** Duas rodadas do barquinho da biblioteca, como se fossem os dois momentos de uma aula. */
function rodada(start: number, count: number, options: number[], answer: number) {
  return {
    version: 1 as const,
    kind: 'faisca_game' as const,
    prompt: 'Quantos sapos vão ficar no barco?',
    hints: ['Conte os sapos do barco.'],
    config: {
      mechanic: 'barquinho' as const,
      start,
      moves: [{ dir: 'in' as const, count }],
      options,
    },
    solution: { mechanic: 'barquinho' as const, answer, explanation: 'Isso!' },
  }
}
const activity: FaiscaGameActivity = {
  type: 'faisca-game',
  momentos: [
    {
      key: 'como-no-video',
      title: 'Como no vídeo',
      rever: 'Chegaram dois.',
      interaction: rodada(3, 2, [4, 5, 6], 5),
    },
    { key: 'outro-caso', title: 'Agora outro caso', interaction: rodada(4, 2, [5, 6, 7], 6) },
  ],
}
const block: InteractiveBlock = {
  kind: 'interactive',
  title: 'Faça você',
  instructions: 'Faça como no vídeo.',
  hints: [],
  required: true,
  activity,
}
const estado = (index: number, answer: number | null) => {
  const momento = activity.momentos[index]
  if (!momento) throw new Error('momento')
  const inicial = createFaiscaGameState(momento.interaction.config)
  return JSON.stringify({ ...inicial, play: { ...inicial.play, answer } })
}

describe('jogo da Faísca dentro da aula', () => {
  test('o bloco completo é válido; com pergunta anexa, rodada ruim ou momento repetido, não', () => {
    expect(isInteractiveBlock(block)).toBe(true)
    expect(
      isInteractiveBlock({
        ...block,
        checkpoint: {
          prompt: 'p',
          choices: [
            { id: 'a', label: 'A' },
            { id: 'b', label: 'B' },
          ],
          correctChoiceId: 'a',
          explanation: 'e',
        },
      }),
    ).toBe(false)
    const semSolucao = {
      ...activity,
      momentos: activity.momentos.map(({ interaction, ...m }) => {
        const { solution: _s, ...resto } = interaction
        return { ...m, interaction: resto }
      }),
    }
    expect(isInteractiveBlock({ ...block, activity: semSolucao })).toBe(false)
    const repetido = { ...activity, momentos: [activity.momentos[0], activity.momentos[0]] }
    expect(isInteractiveBlock({ ...block, activity: repetido })).toBe(false)
    expect(isInteractiveBlock({ ...block, activity: { ...activity, momentos: [] } })).toBe(false)
  })

  test('a régua completa do motor (só no servidor) recusa a rodada que só tem a forma certa', () => {
    expect(isFaiscaGameActivityCompleta(activity)).toBe(true)
    const configRuim = {
      ...activity,
      momentos: activity.momentos.map((m) => ({
        ...m,
        interaction: { ...m.interaction, config: { mechanic: 'nao-existe' } },
      })),
    }
    expect(isInteractiveBlock({ ...block, activity: configRuim })).toBe(true)
    expect(isFaiscaGameActivityCompleta(configRuim)).toBe(false)
  })

  test('a projeção pública tira a solução de cada rodada e continua válida no player', () => {
    const publico = publicInteractiveBlock(block)
    const texto = JSON.stringify(publico)
    expect(texto).not.toContain('solution')
    expect(texto).not.toContain('Isso!')
    expect(texto).toContain('Chegaram dois.')
    expect(isPublicInteractiveBlock(publico)).toBe(true)
  })

  test('confere no servidor: passa só quando os dois momentos passam', () => {
    const certo1 = estado(0, 5)
    const answers1 = { momento: 0, [faiscaGameAnswerKey(0)]: certo1 }
    expect(isLearningAnswers(answers1)).toBe(true)
    const r1 = evaluateLearning(block, answers1)
    expect(r1.verifiedBy).toBe('server')
    expect(r1.passed).toBe(false)
    expect(r1.participated).toBe(true)
    expect(r1.momento).toMatchObject({ index: 0, result: 'passed', feedback: 'Isso!' })

    const errado2 = evaluateLearning(block, {
      momento: 1,
      [faiscaGameAnswerKey(0)]: certo1,
      [faiscaGameAnswerKey(1)]: estado(1, 7),
    })
    expect(errado2.passed).toBe(false)
    expect(errado2.momento?.result).toBe('not_yet')

    const tudo = evaluateLearning(block, {
      momento: 1,
      [faiscaGameAnswerKey(0)]: certo1,
      [faiscaGameAnswerKey(1)]: estado(1, 6),
    })
    expect(tudo.passed).toBe(true)
    expect(tudo.momento).toMatchObject({ index: 1, result: 'passed' })
  })

  test('mandar só o momento 2 não conclui; estado ilegível conta como não feito', () => {
    const so2 = evaluateLearning(block, { momento: 1, [faiscaGameAnswerKey(1)]: estado(1, 6) })
    expect(so2.passed).toBe(false)
    expect(so2.momento?.result).toBe('passed')
    const lixo = evaluateLearning(block, { momento: 0, [faiscaGameAnswerKey(0)]: '{nao é json' })
    expect(lixo.passed).toBe(false)
    expect(lixo.participated).toBe(false)
    const outroJogo = evaluateLearning(block, {
      momento: 0,
      [faiscaGameAnswerKey(0)]: JSON.stringify({
        kind: 'faisca_game',
        play: { mechanic: 'ninhos' },
      }),
    })
    expect(outroJogo.passed).toBe(false)
  })

  test('sem o avaliador do servidor, o navegador não confere (nem conclui) o jogo', () => {
    const r = evaluateLearningNoNavegador(block, {
      momento: 1,
      [faiscaGameAnswerKey(0)]: estado(0, 5),
      [faiscaGameAnswerKey(1)]: estado(1, 6),
    })
    expect(r.passed).toBe(false)
    expect(r.momento).toBeUndefined()
    // O módulo que vai para o navegador não importa o avaliador nem o catálogo das aulas.
    for (const arquivo of ['../src/learning/faisca-game-activity.ts', '../src/learning/index.ts']) {
      const fonte = readFileSync(new URL(arquivo, import.meta.url), 'utf8')
      expect(fonte).not.toContain('activity-interactions/evaluate')
      expect(fonte).not.toContain('aulas-faisca')
    }
    const jogos = readFileSync(new URL('../src/activity-games/index.ts', import.meta.url), 'utf8')
    expect(jogos).not.toContain('aulas-faisca')
  })

  test('a aula pede o jogo como requisito da seção', () => {
    const reqs = lessonCompletionRequirements({
      blocks: [{ id: 'b1', kind: 'interactive', blockRevision: 'r1', content: block }],
      completed: false,
    })
    expect(JSON.stringify(reqs)).toContain('Faça você no jogo')
  })
})
