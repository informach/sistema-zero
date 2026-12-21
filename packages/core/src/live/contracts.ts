import type { AgeBand } from '../age-bands'
import type { InteractiveBlock, PublicInteractiveBlock } from '../learning'
import type { WorkshopDeliveryMode } from '../learning-context'
import type { LiveContentPlanChoice, LiveSessionContentPlan } from './content-plan'
import type { LiveEducatorScope } from './educator-scope'
import type { LiveEnrollmentEvidence } from './evidence'
import type { LiveGroupBooking } from './group-booking'
import type { LiveHomeCopyRecord } from './home-copy'
import type {
  LiveRecordingConsent,
  LiveRecordingGate,
  LiveRecordingPolicy,
} from './recording-policy'
import type { LiveRecordingPurge } from './recording-purge'
import type { LiveSaveState } from './save-state'
import type { LiveCohortOwner } from './school-workshop'
import type { LiveSeatHold, LiveSeatPurchase } from './seat-hold'
import type { LiveCohortFormation, LiveFormationView } from './workshop-formation'
import type { LiveCohortSale } from './workshop-sale'

/** Public wire contracts. All dates are UTC ISO instants; identifiers are UUIDs. */
export type LiveOccurrenceState = 'scheduled' | 'lobby' | 'live' | 'ended' | 'cancelled'
export type LiveAccessStatus = 'scheduled' | 'available' | 'expired' | 'revoked'
export type LiveSpeakingMode = 'open' | 'turns' | 'listen'
export type LiveSupervisionStatus = 'present' | 'reconnecting' | 'unavailable'
export type LiveRecordingState =
  | 'not_started'
  | 'starting'
  | 'recording'
  | 'paused'
  | 'processing'
  | 'review'
  | 'ready'
  | 'failed'
  /** Terminal: the occurrence ended without any durable segment; there is nothing to review. */
  | 'empty'
  /** The private recorder stopped confirming its state; never shown as "recording". */
  | 'unavailable'
  /** Terminal: past the policy's retention the files were deleted (storage and Vimeo). */
  | 'purged'
export interface LiveMaterial {
  id: string
  title: string
  storageKey: string
  fileName: string
}
/**
 * Studio curation for a live lesson, the same knobs as the recorded lesson Studio block.
 * `allowBlocks` non-empty is RESTRICTIVE (only those blocks); empty/absent = curation by level.
 */
export interface LiveStudioConfig {
  pythonLevel?: 1 | 2 | 3
  level?: string
  allowBlocks?: string[]
  allowCategories?: string[]
  allowedModes?: ('blocks' | 'bridge' | 'code')[]
  allowLevelReveal?: boolean
}
export interface LiveLessonPlan {
  title: string
  instructions: string
  /** Immutable, server-validated Studio project reference. */
  starterProjectId: string | null
  /** Zero-based earlier lesson whose canonical project this lesson continues. */
  continueProjectFrom?: number | null
  materials: LiveMaterial[]
  steps?: LiveLearningStep[]
  /** Studio curation sent to the classroom editor. Absent/null = the Studio defaults. */
  studio?: LiveStudioConfig | null
}
export interface LiveLearningBlock {
  id: string
  revision: string
  content: InteractiveBlock
}
export interface LiveLearningStep {
  id: string
  title: string
  instructions: string
  blocks: LiveLearningBlock[]
}
export interface LiveLearningStepView extends Omit<LiveLearningStep, 'blocks'> {
  blocks: { id: string; revision: string; content: PublicInteractiveBlock }[]
}
export interface LiveLessonPlanView extends Omit<LiveLessonPlan, 'steps'> {
  steps?: LiveLearningStepView[]
}
export interface LiveProgram {
  id: string
  title: string
  description: string
  status: 'draft' | 'published' | 'archived'
  revision: number
  lessons: LiveLessonPlan[]
  createdAt: string
}
/**
 * Curso AO VIVO de que a turma é feita (modalidade `live`, ver `core/course/modality`). Desde
 * 14/10/2026 a oficina não tem roteiro próprio: cada aula PUBLICADA do curso é um encontro.
 */
export interface LiveCourseRef {
  id: string
  slug: string
  title: string
  audience: 'adult' | 'kids'
}
export interface LiveCourseSummary extends LiveCourseRef {
  description: string
  coverImageUrl: string | null
  /**
   * `recorded`: curso gravado marcado "pode ser usado em turma ao vivo" (a turma escolhe as aulas
   * dos encontros). Ausente = curso ao vivo (uma data por aula publicada).
   */
  cohortSource?: 'recorded'
  /** Aulas publicadas, na ordem do curso: uma por encontro. */
  lessons: { id: string; title: string }[]
  /** A faixa do curso (trilhas por faixa); `null` = sem faixa. Ausente nos leitores antigos. */
  ageBand?: AgeBand | null
  /** O curso vale para todas as idades: nenhuma criança fica de fora pela faixa. */
  allAges?: boolean
}
export interface LiveCohort {
  id: string
  /** @deprecated Roteiro antigo (`LiveProgram`). Turma nova usa `courseId`. */
  programId: string
  title: string
  timeZone: string
  capacity: number
  accessDays: number
  teacherIds: string[]
  /** Display name per assigned teacher id (e.g. "Ana"); only ids present in `teacherIds`. */
  teacherNames?: Record<string, string>
  /**
   * As ações de cada pessoa da equipe nesta turma (`educator-scope.ts`). Ausente para alguém da
   * turma = tudo (turma de antes do escopo).
   */
  educatorScopes?: Record<string, LiveEducatorScope>
  /** A venda avulsa da oficina oficial (`workshop-sale.ts`); ausente = não está à venda. */
  sale?: LiveCohortSale | null
  /** A turma comprada inteira por um grupo (`group-booking.ts`). */
  group?: LiveGroupBooking | null
  /**
   * A formação da turma vendida com mínimo (`workshop-formation.ts`). Ausente = o estado inicial
   * (formando com mínimo, confirmada sem).
   */
  formation?: LiveCohortFormation | null
  /**
   * Quem é dono da turma (`school-workshop.ts`). Ausente = a equipe do Sistema Zero; `institution` =
   * a oficina de uma escola, materializada da agenda dela. Nunca concede autoria do curso.
   */
  owner?: LiveCohortOwner | null
  status: 'draft' | 'open' | 'closed' | 'archived'
  createdAt: string
  /**
   * O curso da turma: ao vivo, ou gravado marcado "pode ser usado em turma ao vivo"
   * (`courseSource`). Ausente só em turma antiga do roteiro (`programId`).
   */
  courseId?: string | null
  /**
   * De onde a turma saiu (`core/course/modality` `cohortCourseSource`). Ausente = curso ao vivo
   * (toda turma de antes de 08/12/2026). `recorded`: os encontros usam um subconjunto das aulas de
   * um curso gravado, e a vaga abre só essas aulas, nunca o curso inteiro.
   */
  courseSource?: 'live' | 'recorded'
  /** Resumo do curso para listas e filtros (a plataforma vem do curso). */
  course?: LiveCourseRef | null
  /**
   * Online ao vivo ou presencial (`live/delivery.ts`). Ausente = turma de antes da modalidade,
   * que é online. Fixada na criação: trocar exigiria refazer vagas, mídia e gravação.
   */
  deliveryMode?: WorkshopDeliveryMode
  /**
   * Gravação dos encontros (`live/recording-policy.ts`). Ausente ou `null` = não grava (o padrão).
   * Só na turma online; com ela, cada família ainda precisa autorizar.
   */
  recordingPolicy?: LiveRecordingPolicy | null
}
export interface LiveSession {
  id: string
  cohortId: string
  order: number
  /** A aula do curso ao vivo que este encontro dá. Ausente só em turma antiga do roteiro. */
  lessonId?: string | null
  /** @deprecated Roteiro antigo. O conteúdo do encontro é a aula `lessonId`. */
  plan: LiveLessonPlan
  /**
   * O plano de conteúdo fixado (`content-plan.ts`): a revisão da aula e as partes, obrigatórias ou
   * de enriquecimento. Ausente só em turma criada antes do plano (a sala segue a aula publicada).
   */
  contentPlan?: LiveSessionContentPlan | null
  startsAt: string
  endsAt: string
  accessEndsAt: string
  occurrenceId: string
}
export interface LiveEnrollment {
  id: string
  cohortId: string
  accountId: string
  learnerId: string | null
  learnerName: string
  /**
   * `held` = reservada durante a compra (ocupa lugar até `hold.expiresAt`); `active` = confirmada;
   * `released` = reserva que venceu ou foi desfeita; `revoked` = retirada pela equipe.
   */
  status: 'active' | 'revoked' | 'held' | 'released'
  /**
   * `group` = convidada da turma exclusiva (aceitou o convite de um slot); `institution` = aluna da
   * turma da escola com a vaga da escola (a conta é a escola: `accountId` = id da escola).
   */
  source: 'manual' | 'purchase' | 'group' | 'institution'
  /** O slot da turma exclusiva desta vaga. */
  groupSlotId?: string | null
  createdAt: string
  /** A reserva da compra (`seat-hold.ts`). */
  hold?: LiveSeatHold | null
  /** A compra que confirmou a vaga e os prazos do ingresso. */
  purchase?: LiveSeatPurchase | null
  /** A decisão da família sobre a gravação. Ausente = ainda não decidiu (não grava). */
  recordingConsent?: LiveRecordingConsent | null
  /** Projetos de casa que a família trouxe para a oficina, um por projeto do bloco (`home-copy.ts`). */
  homeCopies?: LiveHomeCopyRecord[]
}
export interface LiveParticipation {
  learnerId: string
  displayName: string
  deviceId: string
  admission: 'waiting' | 'admitted' | 'removed'
  joinedAt: string
  seenAt: string
  handAt: string | null
  helpAt: string | null
  microphoneLocked: boolean
  /**
   * O responsável desligou a voz nas oficinas (chave `liveVoice`): o microfone fica trancado e a
   * professora não destranca nem dá a vez de falar.
   */
  parentVoiceOff?: boolean
  cameraLocked: boolean
  turnGranted: boolean
  /**
   * Oficinas da escola E-6, sala de aula online: até quando vale a vez de falar (uma pessoa por
   * vez, com prazo). Ausente = sem prazo (as outras turmas).
   */
  turnUntil?: string | null
  muteEpoch: number
  activity?: LiveActivityReport & { reportedAt: string }
}
export interface LiveActivityReport {
  /** @deprecated Etapas do roteiro antigo. Use `sectionId`. */
  stepId: string | null
  /** O estado único de salvamento (`save-state.ts`), independente da transmissão. */
  saveState: LiveSaveState
  /** Parte da aula em que a criança está. */
  sectionId?: string | null
  /** Partes que ela já concluiu (o progresso da aula), para os cartões da professora. Até 60. */
  completedSectionIds?: string[]
}
export interface LiveChatMessage {
  id: string
  /** Null in a learner's view for messages written by other children (no classmate UUIDs). */
  authorId: string | null
  authorName: string
  role: 'teacher' | 'learner'
  text: string
  createdAt: string
  removed: boolean
  pinned: boolean
  /**
   * A pergunta só para quem conduz (o Inventor, proposta visual de 11/12/2026, prancha P12): só a
   * equipe e a própria criança a veem. Ausente = mensagem para a turma.
   */
  toTeacher?: true
}
export interface LiveOccurrence {
  id: string
  sessionId: string
  startsAt: string
  endsAt: string
  hardEndsAt: string
  state: LiveOccurrenceState
  version: number
  speakingMode: LiveSpeakingMode
  chatEnabled: boolean
  teachers: Record<string, string>
  participants: LiveParticipation[]
  messages: LiveChatMessage[]
  guidance?: LiveGuidance | null
  suggestedStepId?: string | null
  /** Teacher who issued `start`; the recording follows this teacher. Null until started. */
  conductorId?: string | null
  /**
   * Partes da aula conduzidas pela professora (só enquanto `live`). O `start` abre a PRIMEIRA
   * parte; `open-section` abre e torna atual. A criança navega só entre as abertas; fora do
   * `live` (gravação, prazo) tudo fica livre.
   */
  sections?: LiveSectionControl | null
  /** Instante de cada abertura de parte, para os capítulos da gravação. */
  marks?: LiveSectionMark[]
  recording: {
    state: LiveRecordingState
    published: boolean
    version: number
    storageKey: string | null
    /** A gravação publicada no Vimeo (o Admin envia). Ausente até a publicação. */
    vimeo?: LiveRecordingVimeo | null
    /** Capítulos por parte, em segundos da gravação (as pausas já descontadas). */
    chapters?: LiveRecordingChapter[]
    /** Até quando o replay fica disponível (o prazo da política). Ausente = gravação de antes. */
    retainUntil?: string | null
    /** Frozen before the first capture command, never inferred from a delayed recorder ACK. */
    policySnapshot?: {
      purpose: 'cohort_replay'
      retentionDays: number
      termsVersion: string
      acceptedAt: string
      retainUntil: string
    }
    /** A remoção dos arquivos depois do prazo (`recording-purge.ts`). Ausente = ainda não venceu. */
    purge?: LiveRecordingPurge | null
  }
}
export interface LiveSectionControl {
  openedIds: string[]
  currentId: string | null
}
export interface LiveSectionMark {
  sectionId: string
  at: string
}
export interface LiveRecordingVimeo {
  videoId: string
  /** `https://player.vimeo.com/video/<id>?h=…` (o mesmo formato dos blocos de vídeo). */
  embedUrl: string
  status: 'processing' | 'ready' | 'failed'
}
export interface LiveRecordingChapter {
  sectionId: string
  seconds: number
}
/**
 * Onde está o MP4 revisado de um encontro (`GET …/occurrences/:id/recording/source`). O members
 * não guarda credencial de armazenamento: o Admin assina a URL temporária com as dele.
 */
export interface LiveRecordingSourceView {
  storageKey: string
  /** O bucket REAL onde o gravador grava o MP4 (o `R2_BUCKET` do gravador). */
  bucket: string
  /** Nome do vídeo no Vimeo: "<curso> · <aula> · <turma> · <data>". */
  title?: string
}
export interface LiveLessonAccessView {
  startsAt: string
  endsAt: string
  status: LiveAccessStatus
  canOpen: boolean
  canJoinMedia: boolean
  canWatchRecording: boolean
  /**
   * The child may join the reception now: from 15 minutes before the encounter, while the
   * teacher keeps the lobby open. Content (plan, chat, media) still opens only at `startsAt`.
   */
  canEnterLobby?: boolean
}
export type LiveProgramSummary = Omit<LiveProgram, 'lessons'> & { lessonCount: number }
export interface LiveCatalogView {
  nextCursor?: string | null
  /** Os cursos ao vivo das turmas listadas (no Admin, filtrados pela plataforma pedida). */
  courses?: LiveCourseSummary[]
  /** @deprecated Roteiro antigo. */
  programs: LiveProgramSummary[]
  cohorts: LiveCohort[]
  sessions: LiveSessionSummary[]
  enrollments: LiveEnrollment[]
  /** Só na vitrine da família: a evidência de cada vaga dela (`evidence.ts`). */
  evidence?: LiveEnrollmentEvidence[]
  /**
   * Só na vitrine da família: as turmas abertas À VENDA (ingresso avulso, Etapa 4), com os encontros
   * e o preço. Fica fora de `sessions`, que é a agenda de quem já tem vaga.
   */
  offers?: LiveCohortOffer[]
}
/** Uma turma à venda na vitrine da família. Comprar reserva a vaga na cotação do funil. */
export interface LiveCohortOffer {
  cohortId: string
  title: string
  courseTitle: string | null
  timeZone: string
  deliveryMode: string
  occurrencePriceCents: number
  /** A turma inteira à venda: o preço por encontro para o grupo; `null` = só por vaga. */
  groupOccurrencePriceCents: number | null
  /** Quantas crianças a turma recebe. */
  capacity: number
  /** Nenhum lugar tomado: a turma ainda pode ser comprada inteira. */
  empty: boolean
  occurrences: { startsAt: string; endsAt: string }[]
  /** Sem lugar agora (as reservas em andamento contam; podem liberar). */
  full: boolean
  /**
   * A faixa da oficina, a do curso (redesenho do Família, 12/12/2026): a família vê desligada a
   * criança de outra faixa, com o motivo. `null` ou ausente = para todas as idades. A cotação
   * continua sendo a trava.
   */
  ageBand?: AgeBand | null
  /**
   * A turma com mínimo de crianças pagas (`workshop-formation.ts`): o estado, o mínimo, o prazo de
   * decisão e quantas já pagaram. Ausente = a turma não depende de formação.
   */
  formation?: LiveFormationView | null
}
export type LiveSessionSummary = Omit<LiveSession, 'plan'> & {
  title: string
  /** Operational schedule; startsAt/accessEndsAt remain the original commercial window. */
  occurrenceStartsAt?: string
  occurrenceEndsAt?: string
  /** State of the current occurrence, for "Ao vivo agora" / "Acabou" without opening the room. */
  occurrenceState?: LiveOccurrenceState
  /** Some occurrence of this lesson has a published, ready recording. */
  recordingPublished?: boolean
  /**
   * "encontro N de M" (Mesa da família, lote 4): a posição do encontro na turma, a partir de 1, pela
   * ordem dos encontros. Ausente com o members anterior.
   */
  encounterNumber?: number
  /** Quantos encontros a turma tem (o M de "encontro N de M"). Ausente com o members anterior. */
  encounterCount?: number
  /**
   * "Você esteve" (Mesa da família, lote 4): só na agenda do ADULTO (`GET /members/live/catalog`,
   * a vaga dele numa turma adulta), se ele esteve neste encontro (`liveSessionAttendance`). `null` =
   * ainda não se sabe. Ausente na agenda da criança, na vitrine da família e no Admin.
   */
  attended?: boolean | null
}
export interface LiveRecordingSummary {
  occurrenceId: string
  startsAt: string
  recording: Omit<LiveOccurrence['recording'], 'storageKey'>
}
export interface LiveRoomView {
  session: LiveSessionSummary
  cohort: LiveCohort
  /**
   * A aula do encontro, aberta pelo player de aula de sempre (rotas `/members/lessons/:id`).
   * Null quando o acesso venceu (como o `plan`).
   */
  lesson?: { courseId: string; courseSlug: string; lessonId: string } | null
  /**
   * Só para a equipe: a aula foi publicada de novo depois do plano fixado deste encontro. A sala
   * segue o plano; trocar exige a revisão explícita do plano no Admin.
   */
  contentPlanStale?: boolean
  /** @deprecated Roteiro antigo: o conteúdo vem de `lesson`. */
  plan?: LiveLessonPlanView | null
  /** Present only when `plan` is non-null (or omitted because the client already has it). */
  planRevision?: string
  access: LiveLessonAccessView
  occurrence: LiveOccurrence | null
  recordings?: LiveRecordingSummary[]
  role: 'teacher' | 'learner'
  actorId: string
  supervision: LiveSupervisionStatus
  serverTime: string
  mediaReady: boolean
  /**
   * Só na sala da criança, com a sala aberta: quantos colegas estão nela agora. O número, nunca
   * quem (os outros participantes não chegam ao navegador da criança).
   */
  presentCount?: number
  /** Só na sala da equipe: se a gravação pode ligar e, se não, por quê. */
  recordingGate?: LiveRecordingGate
}
export type LiveControl =
  /** Professora, só com o encontro `live`: abre a parte e a torna atual (marca o capítulo). */
  | { kind: 'open-section'; sectionId: string }
  /** @deprecated Etapas do roteiro antigo. */
  | { kind: 'suggest-step'; stepId: string | null }
  | { kind: 'guide'; target: LiveGuidance['target']; learnerId: string | null }
  /** State transitions: the only commands whose `expectedVersion` is checked. */
  | { kind: 'start' | 'end' | 'open-lobby' | 'cancel' }
  | { kind: 'admit-all' }
  | { kind: 'speaking-mode'; mode: LiveSpeakingMode }
  | { kind: 'chat'; enabled: boolean }
  | { kind: 'admit' | 'remove' | 'grant-turn' | 'revoke-turn'; learnerId: string }
  /** `before` (ISO instant): only hands raised at or before it are lowered. */
  | { kind: 'lower-hands'; learnerId: string | null; before?: string }
  | {
      kind: 'mute' | 'lock-microphone' | 'unlock-microphone' | 'lock-camera' | 'unlock-camera'
      learnerId: string | null
    }
  | { kind: 'remove-message' | 'pin-message'; messageId: string }
export interface LiveCreateProgram {
  title: string
  description: string
  lessons: LiveLessonPlan[]
}
export interface LiveCreateCohort {
  /** O curso ao vivo (rota `POST /members/admin/live/courses/:courseId/cohorts`). */
  courseId?: string
  title: string
  timeZone: string
  /** Dentro do teto da modalidade (`LIVE_CAPACITY_LIMITS`). */
  capacity: number
  accessDays: number
  teacherIds: string[]
  teacherNames?: Record<string, string>
  /** Ausente = `online_live` (compatível com o Admin antigo). */
  deliveryMode?: WorkshopDeliveryMode
  /** Ausente ou `null` = não grava. Recusada na turma presencial. */
  recordingPolicy?: LiveRecordingPolicy | null
  /** Ausente ou `null` = a turma não é vendida às famílias (só a equipe inscreve). */
  sale?: LiveCohortSale | null
  /**
   * Curso ao vivo: um intervalo por AULA PUBLICADA, na ordem do curso (`lessonId` ausente ou
   * igual à aula daquela posição). Curso gravado marcado: cada intervalo diz a aula (`lessonId`),
   * um subconjunto das publicadas em ordem crescente do curso. `parts` = o recorte do encontro
   * (ausente = todas as partes, obrigatórias).
   */
  schedule: {
    startsAt: string
    endsAt: string
    lessonId?: string
    parts?: LiveContentPlanChoice[] | null
  }[]
}
/** Room control request. `expectedVersion` matters only for state transitions. */
export interface LiveControlRequest {
  expectedVersion?: number
  command: LiveControl
}
/** Admin-only cohort edit. */
export interface LiveUpdateCohort {
  status?: LiveCohort['status']
  teacherIds?: string[]
  teacherNames?: Record<string, string>
  /** `null` desliga a gravação; uma política nova pede nova autorização a cada família. */
  recordingPolicy?: LiveRecordingPolicy | null
  /** O preço por encontro da venda às famílias; `null` tira a turma da venda. */
  sale?: LiveCohortSale | null
  /** As ações de cada pessoa da equipe; `null` volta ao padrão (todas para quem está na turma). */
  educatorScopes?: Record<string, LiveEducatorScope> | null
}
export interface LiveJoinRequest {
  deviceId: string
  takeover: boolean
}
export interface LiveWriteGuard {
  expectedRevision: number
  writerEpoch: number
  mutationId: string
}
export interface LiveGuidance {
  id: string
  target:
    | 'studio-run'
    | 'studio-stop'
    | 'studio-blocks'
    | 'studio-code'
    | 'studio-save'
    | 'room-hand'
    | 'room-help'
  learnerId: string | null
  expiresAt: string
}
