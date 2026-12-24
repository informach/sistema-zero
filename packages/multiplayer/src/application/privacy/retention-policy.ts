import { CLOSED_ROOM_RETENTION_MS } from '../recovery/journal-retention.service'

const HOUR_MS = 60 * 60_000
const DAY_MS = 24 * HOUR_MS

/**
 * Os prazos de guarda do Multiplayer (MP-55, decididos em 24/12/2026 pela recomendação do plano).
 * Cada um tem o porquê em `docs/operacao/multiplayer/privacidade-retencao.md`; mudar um prazo é
 * mudar o documento junto.
 */
export const PRIVACY_RETENTION = {
  /** Checkpoints, lotes do diário e a cópia das regras da sala fechada (a retomada acabou). */
  closedRoomJournalMs: CLOSED_ROOM_RETENTION_MS,
  /** Convite vencido, revogado ou de sala fechada: o hash do código sai depois disto. */
  invalidInvitationMs: 24 * HOUR_MS,
  /** Registro técnico (eventos da sala, bilhetes usados, chaves de repetição, comandos de sala fechada). */
  technicalJournalMs: 7 * DAY_MS,
  /** Denúncia resolvida, decisão da equipe, registro da escola e a sala fechada com os lugares. */
  moderationAuditMs: 90 * DAY_MS,
  /**
   * Números sem identificação (contagens, horas de sala). Hoje o serviço não guarda agregado próprio:
   * o painel de uso lê as salas dos últimos dias. O agregado da MP-54 segue este teto.
   */
  anonymousAggregateMonths: 13,
} as const

/**
 * A segunda varredura da exclusão: depois do bilhete (30 s), da reserva e da volta (minutos), do
 * JWT da borda (15 min), da retomada (60 s) e do diário da sala fechada (24 h), com folga de 1 h.
 */
export const SECOND_SWEEP_AFTER_MS = PRIVACY_RETENTION.closedRoomJournalMs + HOUR_MS
