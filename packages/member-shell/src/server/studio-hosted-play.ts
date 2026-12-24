import 'server-only'
import {
  HOSTED_PLAY_CONTRACT_VERSION,
  type HostedPlayDecision,
  HostedPlayDecisionSchema,
  type HostedPlaySurface,
  hostedPlayRuleMode,
} from '@sistemazero/core/multiplayer/hosted-play'
import type { MembersClient } from './clients'
import { StudioPublicationError } from './studio-publication'

/**
 * A frase do jogo guardado (MP-26). Vai no corpo da recusa do `/jogar` e na tela do player.
 * Sem proposta comercial: diz o que aconteceu, que nada se perdeu e como o jogo volta.
 */
export const HOSTED_PLAY_DORMANT_MESSAGE =
  'Este jogo está guardado. O jogo e o link continuam salvos e voltam a abrir quando o acesso de quem criou voltar.'
export const HOSTED_PLAY_DORMANT_CODE = 'STUDIO_PLAY_DORMANT'

export type HostedPlayGate =
  /** Pode entregar. `decision: null` = regra observada e o Members não respondeu (como antes). */
  | { kind: 'playable'; decision: HostedPlayDecision | null }
  /** Guardado pela regra: nada que execute sai. */
  | { kind: 'dormant'; decision: HostedPlayDecision }
  /** Fora do Mural para o Members: 404, como um link sem jogo. */
  | { kind: 'unavailable' }

/**
 * MP-26: `authorizeHostedPlay` — a mesma pergunta em TODO player hospedado (o `/jogar` clássico,
 * Python e Pro, o remix, o ambiente Python público e os arquivos Pro no Worker), ANTES de ler ou
 * entregar qualquer coisa que execute. O Members resolve revisão, visibilidade e dono uma vez.
 *
 * Onde a regra decide (staging), o Members fora do ar ou uma resposta fora do contrato recusa com
 * 503: nunca vira "pode jogar". Onde ela é observada (produção, MP-62 parada; o computador local),
 * a falha não muda o que o jogo fazia antes, e um adormecido só é registrado.
 */
export async function authorizeHostedPlay(input: {
  members: Pick<MembersClient, 'authorizeHostedPlay'>
  playId: string
  audience: 'kids' | 'adult'
  revision: string | null
  surface: HostedPlaySurface
  mode?: 'enforced' | 'observed'
}): Promise<HostedPlayGate> {
  const mode = input.mode ?? hostedPlayRuleMode(process.env)
  const request = {
    version: HOSTED_PLAY_CONTRACT_VERSION,
    playId: input.playId,
    audience: input.audience,
    revision: input.revision,
    surface: input.surface,
  }
  let decision: HostedPlayDecision | null = null
  try {
    const response = await input.members.authorizeHostedPlay(request)
    if (response.status === 200) {
      const parsed = HostedPlayDecisionSchema.safeParse(response.body)
      if (
        parsed.success &&
        (parsed.data.binding === null ||
          (parsed.data.binding.playId === input.playId &&
            parsed.data.binding.audience === input.audience &&
            parsed.data.binding.revision === input.revision)) &&
        (parsed.data.artifactAccess === null ||
          parsed.data.artifactAccess.revision === input.revision)
      )
        decision = parsed.data
    }
  } catch {
    decision = null
  }
  if (!decision) {
    if (mode === 'enforced')
      throw new StudioPublicationError(503, 'Não foi possível conferir este jogo agora.')
    console.warn('[hosted-play] members unavailable (observed rule)', {
      playId: input.playId,
      surface: input.surface,
    })
    return { kind: 'playable', decision: null }
  }
  if (decision.allowed) {
    if (decision.execution.state === 'dormant')
      console.info('[hosted-play] would sleep (observed rule)', {
        playId: input.playId,
        surface: input.surface,
        singlePlayerEnd: decision.execution.singlePlayerEnd,
      })
    return { kind: 'playable', decision }
  }
  return decision.displayState === 'dormant'
    ? { kind: 'dormant', decision }
    : { kind: 'unavailable' }
}

/** O corpo da recusa do jogo guardado: o estado e a frase, nada que execute. */
export function hostedPlayDormantBody(decision: HostedPlayDecision) {
  return {
    error: {
      code: HOSTED_PLAY_DORMANT_CODE,
      message: HOSTED_PLAY_DORMANT_MESSAGE,
      displayState: 'dormant' as const,
      singlePlayerEnd: decision.execution?.singlePlayerEnd ?? null,
    },
  }
}

/**
 * Até quando o player aberto pode rodar sem perguntar de novo (cabeçalho do `/jogar`): o fim da
 * cauda dos 12 meses, quando existe. Sem fim conhecido, nada (o player não agenda nada).
 */
export function hostedPlayDeadline(gate: HostedPlayGate, now = Date.now()): string | null {
  if (gate.kind !== 'playable' || !gate.decision?.allowed) return null
  const { rule, singlePlayerEnd } = gate.decision.execution
  // Observada, a regra nunca fecha o jogo: nada a agendar.
  if (rule !== 'enforced' || !singlePlayerEnd || Date.parse(singlePlayerEnd) <= now) return null
  return singlePlayerEnd
}
