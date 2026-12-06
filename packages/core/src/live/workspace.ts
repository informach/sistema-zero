import type { StudioCodeAnchor } from '../studio/code-anchor'
import type { LiveSession, LiveStudioConfig, LiveWriteGuard } from './contracts'
import type { LiveHomeCopyProvenance } from './home-copy'

export function liveProjectOrigin(sessions: LiveSession[], session: LiveSession): LiveSession {
  let origin = session
  while (origin.plan.continueProjectFrom != null) {
    const previous = origin.plan.continueProjectFrom
    if (!Number.isInteger(previous) || previous < 0 || previous >= origin.order)
      throw new Error('A continuidade precisa apontar para um encontro anterior.')
    const parent = sessions.find(
      (item) => item.order === previous && item.cohortId === session.cohortId,
    )
    if (!parent) throw new Error('Encontro de origem não encontrado.')
    origin = parent
  }
  return origin
}

export const LIVE_ASSISTANCE_REQUEST_MS = 60_000
export function assistanceRequestExpired(
  assistance: LiveAssistanceView | null,
  now: Date,
): boolean {
  return (
    assistance?.status === 'requested' &&
    Date.parse(assistance.requestedAt) + LIVE_ASSISTANCE_REQUEST_MS <= now.getTime()
  )
}

export interface LiveAssistanceView {
  id: string
  teacherId: string
  teacherName: string
  status: 'requested' | 'active' | 'returning'
  requestedAt: string
  checkpointRevision: number | null
  /** Quando a criança aceitou (a autoria passou à professora). */
  acceptedAt?: string | null
  sessionId?: string
  cursor?: {
    x: number
    y: number
    target?: LiveCursorTarget
    revision?: number
    expiresAt: string
  } | null
}
/**
 * Registro durável de uma ajuda que chegou a acontecer (proposta Família, Etapa 4; decisão
 * preservada 13): quem operou, entre quais versões do projeto e como terminou. As versões
 * `(fromRevision, toRevision]` foram escritas pela professora: não viram autoria da criança, e
 * receber ajuda nunca é penalidade.
 */
export interface LiveAssistanceRecord {
  id: string
  teacherId: string
  teacherName: string
  sessionId: string | null
  requestedAt: string
  acceptedAt: string | null
  /** A versão em que a professora começou (o ponto de retorno). */
  fromRevision: number | null
  /** A última versão quando a ajuda terminou. */
  toRevision: number
  endedAt: string
  /** `returned` = devolveu; `revoked` = a criança retomou; `canceled` = a professora encerrou. */
  outcome: 'returned' | 'revoked' | 'canceled' | 'replaced'
}

/** Quantas ajudas ficam no projeto (as mais recentes). */
export const LIVE_ASSISTANCE_LOG_MAX = 50

/** O registro de uma ajuda que termina agora; `null` = só tinha sido pedida (nada mudou de mãos). */
export function liveAssistanceRecord(
  assistance: LiveAssistanceView | null,
  revision: number,
  outcome: LiveAssistanceRecord['outcome'],
  now: Date,
): LiveAssistanceRecord | null {
  if (!assistance || assistance.status === 'requested') return null
  return {
    id: assistance.id,
    teacherId: assistance.teacherId,
    teacherName: assistance.teacherName,
    sessionId: assistance.sessionId ?? null,
    requestedAt: assistance.requestedAt,
    acceptedAt: assistance.acceptedAt ?? null,
    fromRevision: assistance.checkpointRevision,
    toRevision: revision,
    endedAt: now.toISOString(),
    outcome,
  }
}

/** Acrescenta ao histórico, mantendo só as mais recentes. */
export function appendLiveAssistanceLog(
  log: readonly LiveAssistanceRecord[] | null | undefined,
  record: LiveAssistanceRecord | null,
): LiveAssistanceRecord[] {
  const current = [...(log ?? [])]
  if (!record || current.some((item) => item.id === record.id)) return current
  return [...current, record].slice(-LIVE_ASSISTANCE_LOG_MAX)
}

/** Esta versão do projeto foi escrita durante uma ajuda (pela professora, não pela criança). */
export function liveRevisionWrittenWithHelp(
  log: readonly LiveAssistanceRecord[] | null | undefined,
  revision: number,
): LiveAssistanceRecord | null {
  return (
    (log ?? []).find(
      (item) => revision > (item.fromRevision ?? 0) && revision <= item.toRevision,
    ) ?? null
  )
}

export type LiveCursorTarget =
  | StudioCodeAnchor
  | {
      kind: 'control' | 'block'
      id: string
    }
export interface LiveWorkspaceView {
  id: string
  sessionId: string
  contextSessionId?: string
  learnerId: string
  revision: number
  writerEpoch: number
  writerId: string
  writerDeviceId: string | null
  leaseExpiresAt: string | null
  project: Record<string, unknown>
  assistance: LiveAssistanceView | null
  /** As ajudas que já aconteceram neste projeto (quem, entre quais versões, como terminou). */
  assistanceLog?: LiveAssistanceRecord[]
  updatedAt: string
  /**
   * The lesson grant expired without a Studio continuation: the owner (and an assigned
   * teacher) can still view and export, but every write is refused.
   */
  readOnly?: boolean
  /**
   * Curadoria do bloco Estúdio da aula PUBLICADA (nível, bloquinhos, modos), para a sala
   * aplicar no editor. Vem só na abertura por bloco (`GET /members/live/workspaces?blockId=`).
   */
  studio?: LiveStudioConfig | null
  /**
   * O projeto partiu de uma construção de casa que a família trouxe (item 10): só o nome e quando
   * foi aceito. O que conta na oficina é o que a criança faz a partir daqui.
   */
  homeCopy?: LiveHomeCopyProvenance | null
}
export interface LiveWorkspaceCommitRequest extends LiveWriteGuard {
  deviceId: string
  project: Record<string, unknown>
}

/** Polling retains cursor/lease updates without resending unchanged project assets. */
export type LiveWorkspaceUpdate = Omit<LiveWorkspaceView, 'project'> & {
  project?: Record<string, unknown>
}
