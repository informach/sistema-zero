/**
 * Estado único de salvamento do projeto na sala (proposta Família, Etapa 4; decisão preservada
 * 12). Independe da transmissão: vídeo caído não muda o estado do projeto, e o projeto salvo não
 * depende de mídia. Pendente, sem conexão e conflito são estados distintos, nunca "salvo".
 */
export const LIVE_SAVE_STATES = [
  'not-open',
  'saving',
  'saved',
  /** Há rascunho neste aparelho que ainda não chegou à conta (a sala tenta de novo). */
  'pending',
  /** Sem conexão: o rascunho está guardado neste aparelho. */
  'offline',
  /** A autoria mudou (ajuda da professora, outro aparelho): o rascunho foi preservado à parte. */
  'conflict',
] as const
export type LiveSaveState = (typeof LIVE_SAVE_STATES)[number]

/** O que o editor está fazendo agora (sem `not-open`, que é a sala ainda abrindo). */
export type LiveWorkspaceSaveStatus = Exclude<LiveSaveState, 'not-open'>

/** A frase que a criança vê. */
export const LIVE_SAVE_STATUS_TEXT: Readonly<Record<LiveWorkspaceSaveStatus, string>> =
  Object.freeze({
    saved: 'Projeto guardado na sua conta',
    saving: 'Guardando o projeto…',
    pending: 'Este rascunho ainda precisa ser guardado',
    offline: 'Sem internet agora: guardado neste aparelho',
    conflict: 'Seu rascunho ficou guardado à parte neste aparelho',
  })

/** O que a professora vê no cartão de cada criança. */
export const LIVE_SAVE_STATE_TEACHER_LABELS: Readonly<Record<LiveSaveState, string>> =
  Object.freeze({
    'not-open': 'Estúdio ainda não abriu',
    saving: 'Guardando o projeto…',
    saved: 'Projeto guardado',
    pending: 'Rascunho ainda não guardado na conta',
    offline: 'Sem conexão: rascunho no aparelho',
    conflict: 'Rascunho guardado à parte (autoria mudou)',
  })

export function isLiveSaveState(value: unknown): value is LiveSaveState {
  return typeof value === 'string' && (LIVE_SAVE_STATES as readonly string[]).includes(value)
}

/**
 * O estado relatado à sala, a partir do editor: aberto ou não, a recuperação em curso (por
 * conexão ou por troca de autoria), um erro e o estado do salvamento.
 */
export function liveReportedSaveState(input: {
  ready: boolean
  recovery: 'connection' | 'authorship' | null
  error: boolean
  status: LiveWorkspaceSaveStatus
}): LiveSaveState {
  if (input.recovery === 'authorship') return 'conflict'
  if (input.recovery === 'connection') return 'offline'
  if (!input.ready) return 'not-open'
  if (input.error && input.status === 'saved') return 'pending'
  return input.status
}
