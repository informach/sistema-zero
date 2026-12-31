/**
 * Pausa planejada de um serviço (virada das criações, lote V1): o serviço responde 503 com
 * este marcador e, quando houver previsão, `retry-after`. O gateway não conta a resposta como falha do upstream (o
 * disjuntor e a saúde passiva), nem tenta de novo na hora. Só os valores desta lista valem: um 503
 * sem o marcador, ou com outro valor, continua sendo falha. O gateway remove o marcador da entrada
 * do cliente.
 */
export const PLANNED_PAUSE_HEADER = 'x-sz-planned-pause'

/** A fonte antiga das criações pausada para a virada (`CREATION_SOURCE_MIGRATING`). */
export const CREATION_SOURCE_PLANNED_PAUSE = 'creation-source'

/** A fila histórica de denúncias aguarda destinação protegida; as outras filas do Hub continuam. */
export const HUB_REPORT_HISTORY_PLANNED_PAUSE = 'hub-report-history'

/**
 * MP-54: o serviço de salas recusou uma sala NOVA porque a capacidade ativa está ocupada
 * (`CAPACITY_REACHED`). É uma recusa de propósito: as salas abertas seguem, e contar a resposta
 * como falha abriria o disjuntor da borda para quem já joga (sair, voltar, a equipe encerrar).
 */
export const MULTIPLAYER_CAPACITY_PLANNED_PAUSE = 'multiplayer-capacity'

// A janela para confirmar os participantes do placar acabou. Repetir o mesmo
// pedido na hora acumula novas consultas e pode bloquear todo o Members.
export const CURRENT_COHORT_PLANNED_PAUSE = 'current-cohort'

export const PLANNED_PAUSES: readonly string[] = [
  CREATION_SOURCE_PLANNED_PAUSE,
  HUB_REPORT_HISTORY_PLANNED_PAUSE,
  CURRENT_COHORT_PLANNED_PAUSE,
  MULTIPLAYER_CAPACITY_PLANNED_PAUSE,
]

/** A resposta é uma pausa planejada conhecida: 503 com o marcador e um valor da lista. */
export function isPlannedPauseResponse(response: {
  status: number
  headers: { get(name: string): string | null }
}): boolean {
  if (response.status !== 503) return false
  const value = response.headers.get(PLANNED_PAUSE_HEADER)
  return value !== null && PLANNED_PAUSES.includes(value)
}
