import type { ActivityFaiscaGameState } from '../activity-games'
// Só tipos: o schema do motor (e o catálogo dos jogos que ele puxa) não entra no núcleo das aulas,
// que vai para todo cliente. A conferência completa de cada rodada fica em `./faisca-game-server`.
import type {
  ActivityInteractionDefinition,
  LearnerActivityInteraction,
} from '../activity-interactions/schemas'

/**
 * O jogo da Faísca DENTRO da aula (curso de matemática, seção "Faça você", canvas de 17/12/2026).
 *
 * Cada momento é uma rodada do motor `faisca_game` das bibliotecas, com a mesma conferência no
 * servidor: 1 · como no vídeo (o exemplo do vídeo) e 2 · agora outro caso (a verificação do
 * roteiro). A aula só muda de conteúdo: o player, a navegação e a conclusão continuam os mesmos.
 *
 * A rodada guarda a solução (o gabarito). Ela fica no servidor: o player recebe o momento sem a
 * solução (`publicFaiscaGameActivity`) e manda o estado da jogada para o servidor conferir.
 */
export interface FaiscaGameMomento {
  /** Chave estável do momento (`como-no-video`, `outro-caso`). */
  key: string
  /** O nome curto na barra da seção ("Como no vídeo", "Agora outro caso"). */
  title: string
  /** A frase-chave do vídeo que o Zappy repete no botão Rever. */
  rever?: string
  /** Pergunta opcional de transferência. As anotações não determinam a nota. */
  desafio?: string
  percursoRealizador?: string
  /** A rodada completa, com a solução (só no servidor). */
  interaction: Extract<ActivityInteractionDefinition, { kind: 'faisca_game' }>
}
export interface FaiscaGameActivity {
  type: 'faisca-game'
  momentos: FaiscaGameMomento[]
}
export interface PublicFaiscaGameMomento extends Omit<FaiscaGameMomento, 'interaction'> {
  interaction: Extract<LearnerActivityInteraction, { kind: 'faisca_game' }>
}
export interface PublicFaiscaGameActivity {
  type: 'faisca-game'
  momentos: PublicFaiscaGameMomento[]
}

export const FAISCA_GAME_MOMENTOS_MAX = 4
const KEY = /^[a-z][a-z0-9-]{0,39}$/

/** A resposta da aula: o momento conferido agora e o estado (JSON) de cada momento. */
export const FAISCA_GAME_ANSWER_MOMENTO = 'momento'
export const faiscaGameAnswerKey = (index: number) => `estado${index}`

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function momentosBase(value: unknown): value is Record<string, unknown>[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > FAISCA_GAME_MOMENTOS_MAX)
    return false
  if (!value.every(record)) return false
  const keys = value.map((momento) => momento.key)
  return (
    value.every(
      (momento) =>
        typeof momento.key === 'string' &&
        KEY.test(momento.key) &&
        typeof momento.title === 'string' &&
        momento.title.trim().length > 0 &&
        momento.title.length <= 60 &&
        (momento.percursoRealizador === undefined ||
          (typeof momento.percursoRealizador === 'string' &&
            /^(?:1-(?:[1-9]|1[0-5])|2-(?:[1-9]|1[0-4])|3-(?:[1-9]|[1-5][0-9]|6[0-8]))$/.test(
              momento.percursoRealizador,
            ))) &&
        (momento.desafio === undefined ||
          (typeof momento.desafio === 'string' &&
            momento.desafio.trim().length > 0 &&
            momento.desafio.length <= 360)) &&
        (momento.rever === undefined ||
          (typeof momento.rever === 'string' &&
            momento.rever.trim().length > 0 &&
            momento.rever.length <= 600)) &&
        Object.keys(momento).every((campo) =>
          ['key', 'title', 'rever', 'interaction', 'desafio', 'percursoRealizador'].includes(campo),
        ),
    ) && new Set(keys).size === keys.length
  )
}

const PROMPT_MAX = 1_600
const HINT_MAX = 500
const HINTS_MAX = 4
const LEARNER_FIELDS = [
  'version',
  'kind',
  'prompt',
  'hints',
  'config',
  'figure',
  'representationTools',
]

/**
 * A forma da rodada, sem o schema do motor: a régua completa (config e solução de cada mecânica)
 * roda no servidor ao publicar (`isFaiscaGameActivityCompleta`) e de novo a cada conferência.
 */
function rodadaBase(value: unknown, comSolucao: boolean): value is Record<string, unknown> {
  if (!record(value)) return false
  const campos = comSolucao ? [...LEARNER_FIELDS, 'solution', 'provenance'] : LEARNER_FIELDS
  if (Object.keys(value).some((campo) => !campos.includes(campo))) return false
  const { prompt, hints } = value
  return (
    value.kind === 'faisca_game' &&
    value.version === 1 &&
    typeof prompt === 'string' &&
    prompt.trim().length > 0 &&
    prompt.length <= PROMPT_MAX &&
    Array.isArray(hints) &&
    hints.length <= HINTS_MAX &&
    hints.every(
      (hint) => typeof hint === 'string' && hint.trim().length > 0 && hint.length <= HINT_MAX,
    ) &&
    record(value.config) &&
    (comSolucao ? record(value.solution) : value.solution === undefined)
  )
}

/** A atividade completa (autoria e servidor): cada momento com a sua rodada, com solução. */
export function isFaiscaGameActivity(value: unknown): value is FaiscaGameActivity {
  if (!record(value) || value.type !== 'faisca-game') return false
  if (Object.keys(value).some((campo) => campo !== 'type' && campo !== 'momentos')) return false
  if (!momentosBase(value.momentos)) return false
  return value.momentos.every((momento) => rodadaBase(momento.interaction, true))
}

/** A atividade como chega ao navegador: as rodadas sem a solução. */
export function isPublicFaiscaGameActivity(value: unknown): value is PublicFaiscaGameActivity {
  if (!record(value) || value.type !== 'faisca-game') return false
  if (Object.keys(value).some((campo) => campo !== 'type' && campo !== 'momentos')) return false
  if (!momentosBase(value.momentos)) return false
  return value.momentos.every((momento) => rodadaBase(momento.interaction, false))
}

/**
 * Lista de permitidos: a solução e a proveniência de cada rodada não saem do servidor. Roda sobre
 * o conteúdo cru do banco; uma rodada inválida derruba a atividade (o guard do player avisa).
 */
export function publicFaiscaGameActivity(activity: FaiscaGameActivity): PublicFaiscaGameActivity {
  if (!isFaiscaGameActivity(activity)) throw new Error('Jogo da Faísca inválido.')
  return {
    type: 'faisca-game',
    momentos: activity.momentos.map((momento) => {
      const rodada = momento.interaction as unknown as Record<string, unknown>
      const publica = Object.fromEntries(
        LEARNER_FIELDS.filter((campo) => rodada[campo] !== undefined).map((campo) => [
          campo,
          rodada[campo],
        ]),
      )
      return {
        key: momento.key,
        title: momento.title,
        ...(momento.percursoRealizador ? { percursoRealizador: momento.percursoRealizador } : {}),
        ...(momento.desafio ? { desafio: momento.desafio } : {}),
        ...(momento.rever ? { rever: momento.rever } : {}),
        interaction: publica as unknown as PublicFaiscaGameMomento['interaction'],
      }
    }),
  }
}

/** A conferência de um momento, para a tela: o mesmo formato da biblioteca (`marks` destacam). */
export interface FaiscaGameMomentoResult {
  index: number
  result: 'passed' | 'not_yet'
  feedback: string
  marks?: string[]
}

function readState(raw: unknown): ActivityFaiscaGameState | null {
  if (typeof raw !== 'string' || raw.length === 0) return null
  try {
    return JSON.parse(raw) as ActivityFaiscaGameState
  } catch {
    return null
  }
}

/**
 * Quem confere uma rodada. O avaliador do motor sabe as respostas, então NÃO é importado aqui
 * (este módulo vai para o navegador): o servidor o injeta (`./faisca-game-server`).
 */
export type FaiscaRodadaEvaluator = (
  interaction: FaiscaGameMomento['interaction'],
  state: ActivityFaiscaGameState,
) => Readonly<{ result: string; feedback: string; marks?: readonly string[] }>

function evaluateMomento(
  momento: FaiscaGameMomento,
  raw: unknown,
  conferirRodada: FaiscaRodadaEvaluator,
): Readonly<{ result: 'passed' | 'not_yet'; feedback: string; marks?: string[] }> | null {
  const state = readState(raw)
  if (!state) return null
  try {
    const evaluation = conferirRodada(momento.interaction, state)
    return {
      result: evaluation.result === 'passed' ? 'passed' : 'not_yet',
      feedback: evaluation.feedback,
      ...(evaluation.marks?.length ? { marks: [...evaluation.marks] } : {}),
    }
  } catch {
    return null
  }
}

/**
 * Confere no servidor. O momento pedido (`answers.momento`) dá a fala; a atividade passa quando
 * TODOS os momentos passam, cada um conferido de novo sobre o seu estado guardado (a criança não
 * pula o momento 1 mandando só o 2). Estado ilegível conta como ainda não feito.
 */
export function evaluateFaiscaGameActivity(
  activity: FaiscaGameActivity,
  answers: Readonly<Record<string, unknown>>,
  conferirRodada: FaiscaRodadaEvaluator,
): Readonly<{
  participated: boolean
  passed: boolean
  feedback: string
  momento: FaiscaGameMomentoResult
}> {
  const total = activity.momentos.length
  const pedido = answers[FAISCA_GAME_ANSWER_MOMENTO]
  const index =
    typeof pedido === 'number' && Number.isInteger(pedido) && pedido >= 0 && pedido < total
      ? pedido
      : 0
  const resultados = activity.momentos.map((momento, i) =>
    evaluateMomento(momento, answers[faiscaGameAnswerKey(i)], conferirRodada),
  )
  const atual = resultados[index]
  const passed = resultados.every((resultado) => resultado?.result === 'passed')
  const participated = resultados.some((resultado) => resultado !== null)
  const feedback = atual?.feedback ?? 'Mexa no jogo e tente de novo.'
  return {
    participated,
    passed,
    feedback,
    momento: {
      index,
      result: atual?.result ?? 'not_yet',
      feedback,
      ...(atual?.marks ? { marks: atual.marks } : {}),
    },
  }
}
