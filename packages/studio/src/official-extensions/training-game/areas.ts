import type { FixedExtensionAreaSet } from '../../blockly/extensionAreaSet'
import { TRAINING_BLOCK_PREFIX, TRAINING_EXTENSION_ID, type TrainingArea } from './catalog'
import type { TrainingGame } from './ir'

/**
 * As três áreas próprias do Jogo de Treino (decisão da dona, 04/12/2026): no alto do projeto,
 * como as áreas de sempre, só que da extensão. Projeto salvo sem a extensão nunca tem essas
 * molduras, por isso nada antigo muda.
 */
export const TRAINING_AREA_FRAMES: Readonly<Record<TrainingArea, string>> = {
  look: 'sz_frame_jt_look',
  rule: 'sz_frame_jt_rule',
  rounds: 'sz_frame_jt_rounds',
}

/** O encaixe de cada área: só entram os blocos da extensão feitos para ela. */
export const TRAINING_AREA_CHECKS: Readonly<Record<TrainingArea, string>> = {
  look: 'JTLook',
  rule: 'JTRule',
  rounds: 'JTRounds',
}

export const TRAINING_AREA_LABELS: Readonly<Record<TrainingArea, string>> = {
  look: '🎨 Aparência do jogo',
  rule: '🧩 A regra do desafio',
  rounds: '🏁 Rodadas',
}

export const TRAINING_AREA_HINTS: Readonly<Record<TrainingArea, string>> = {
  look: '· roda uma vez',
  rule: '· a cada rodada',
  rounds: '· como o jogo anda',
}

export const TRAINING_AREA_TOOLTIPS: Readonly<Record<TrainingArea, string>> = {
  look: 'Como o jogo parece: o cenário, quem faz as perguntas, o nome. Roda uma vez, quando o jogo abre.',
  rule: 'A regra do desafio. Roda de novo em cada rodada: sorteia os números, faz a pergunta e diz qual é a resposta certa.',
  rounds:
    'Como o jogo anda: o jeito de responder, quantas rodadas, o que acontece ao acertar e ao errar.',
}

/** A cor das molduras: o anil mais escuro da extensão, para os blocos de dentro aparecerem. */
export const TRAINING_AREA_COLOUR = '#164e63'

/**
 * A área do jogo cujos blocos estão sendo montados agora (IR → blocos). Um comando só vira bloco
 * dentro da área dele; fora (na Ponte, `SZTreino.dizer` solto ou dentro da regra), o codec o deixa
 * como código avançado, em vez de um bloco que não encaixa em lugar nenhum e se perde.
 */
let activeArea: TrainingArea | null = null

export function currentTrainingArea(): TrainingArea | null {
  return activeArea
}

const ORDER: readonly TrainingArea[] = ['look', 'rule', 'rounds']

export const TRAINING_AREA_SET: FixedExtensionAreaSet = {
  kind: 'areas',
  extensionId: TRAINING_EXTENSION_ID,
  blockPrefix: TRAINING_BLOCK_PREFIX,
  frames: ORDER.map((area) => TRAINING_AREA_FRAMES[area]),
  labels: ORDER.map((area) => TRAINING_AREA_LABELS[area]),
  toStatement(children) {
    const game: TrainingGame = {
      type: 'jt:game',
      jtLook: [...(children[0] ?? [])],
      jtRule: [...(children[1] ?? [])],
      jtRounds: [...(children[2] ?? [])],
    }
    return game
  },
  fromStatement(statement) {
    if (statement.type !== 'jt:game') return null
    const game = statement as TrainingGame
    return [game.jtLook, game.jtRule, game.jtRounds]
  },
  inFrame(frame, run) {
    const previous = activeArea
    activeArea = ORDER.find((area) => TRAINING_AREA_FRAMES[area] === frame) ?? null
    try {
      return run()
    } finally {
      activeArea = previous
    }
  },
}
