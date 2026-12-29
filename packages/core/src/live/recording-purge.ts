import type { LiveOccurrence } from './contracts'

/**
 * Apagar a gravação depois do prazo (proposta Família, Etapa 4, decisão preservada 14). O prazo
 * (`retainUntil`) já tira o replay da tela de todos; esta régua decide quando o ARQUIVO sai do
 * armazenamento e do Vimeo. Dado de criança não fica guardado além do prazo: a remoção nunca
 * desiste, só espaça as tentativas.
 */
export interface LiveRecordingPurge {
  /** Os arquivos do encontro no armazenamento privado (`live/recordings/<encontro>/`). */
  storage: 'pending' | 'done'
  /** O vídeo publicado no Vimeo: `none` = nunca houve; `pending` = falta apagar. */
  vimeo: 'none' | 'pending' | 'done'
  attempts: number
  /** Próxima tentativa depois de uma falha; `null` = pode tentar já. */
  nextAttemptAt: string | null
  /** A última falha, para a equipe ver. Nunca leva dado da criança. */
  lastError: string | null
  /** Quando os dois lados ficaram apagados. */
  purgedAt: string | null
}

type Recording = LiveOccurrence['recording']

/** Primeira espera depois de uma falha; dobra a cada falha até o teto. */
export const LIVE_RECORDING_PURGE_RETRY_BASE_MS = 60_000
export const LIVE_RECORDING_PURGE_RETRY_MAX_MS = 6 * 60 * 60_000
/** Texto da falha guardado no encontro (curto, sem pilha). */
export const LIVE_RECORDING_PURGE_ERROR_MAX = 300

/** O prefixo de TODOS os arquivos de gravação de um encontro (todos os jobs e gerações). */
export function liveRecordingStoragePrefix(occurrenceId: string): string {
  if (!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/.test(occurrenceId))
    throw new RangeError('Encontro inválido.')
  return `live/recordings/${occurrenceId}/`
}

/** O prazo da gravação já passou (gravação sem prazo é de antes da política e não vence). */
export function liveRecordingRetentionEnded(recording: Recording, now: number): boolean {
  return typeof recording.retainUntil === 'string' && Date.parse(recording.retainUntil) <= now
}

/** Já não há nada da gravação guardado. */
export function liveRecordingPurged(recording: Recording): boolean {
  return recording.state === 'purged'
}

/**
 * Esta gravação deve ser apagada agora: venceu, ainda não foi apagada e não está esperando a
 * próxima tentativa depois de uma falha.
 */
export function liveRecordingPurgeDue(recording: Recording, now: number): boolean {
  if (!liveRecordingRetentionEnded(recording, now) || liveRecordingPurged(recording)) return false
  const next = recording.purge?.nextAttemptAt
  return !next || Date.parse(next) <= now
}

/** Espera antes da próxima tentativa, depois de `attempts` falhas seguidas. */
export function liveRecordingPurgeBackoffMs(attempts: number): number {
  const exponent = Math.max(0, Math.min(attempts - 1, 20))
  return Math.min(
    LIVE_RECORDING_PURGE_RETRY_BASE_MS * 2 ** exponent,
    LIVE_RECORDING_PURGE_RETRY_MAX_MS,
  )
}

/** O estado inicial da remoção de uma gravação vencida. */
export function liveRecordingPurgeStart(recording: Recording): LiveRecordingPurge {
  return (
    recording.purge ?? {
      storage: 'pending',
      vimeo: recording.vimeo?.videoId ? 'pending' : 'none',
      attempts: 0,
      nextAttemptAt: null,
      lastError: null,
      purgedAt: null,
    }
  )
}

/** Os dois lados (armazenamento e Vimeo) estão apagados. */
export function liveRecordingPurgeComplete(purge: LiveRecordingPurge): boolean {
  return purge.storage === 'done' && purge.vimeo !== 'pending'
}

/** Registra uma falha: conta a tentativa e marca a próxima, sem desistir. */
export function liveRecordingPurgeFailure(
  purge: LiveRecordingPurge,
  error: string,
  now: number,
): LiveRecordingPurge {
  const attempts = purge.attempts + 1
  return {
    ...purge,
    attempts,
    nextAttemptAt: new Date(now + liveRecordingPurgeBackoffMs(attempts)).toISOString(),
    lastError:
      error.replace(/\s+/g, ' ').trim().slice(0, LIVE_RECORDING_PURGE_ERROR_MAX) || 'Falha',
  }
}
