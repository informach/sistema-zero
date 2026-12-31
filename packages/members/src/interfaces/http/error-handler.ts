import * as Sentry from '@sentry/bun'
import { ACTIVITY_ATTEMPT_ERROR_STATUS } from '@sistemazero/core/activity-attempts'
import type { ActivityPublicationIssue } from '@sistemazero/core/activity-library'
import type { PintaPaletteHead } from '@sistemazero/core/creations/pinta-palette-writer'
import { EDITORIAL_ERROR_STATUS } from '@sistemazero/core/editorial'
import { DomainError } from '@sistemazero/core/errors'
import type { HelpValidationIssue } from '@sistemazero/core/help'
import {
  CREATION_SOURCE_PLANNED_PAUSE,
  CURRENT_COHORT_PLANNED_PAUSE,
  type ErrorEnvelope,
  envelope,
  ForbiddenError,
  PayloadTooLargeError,
  PLANNED_PAUSE_HEADER,
  TooManyRequestsError,
  UnauthorizedError,
} from '@sistemazero/core/http'
import { LESSON_QUESTION_ERROR_STATUS } from '@sistemazero/core/lesson-questions'
import { type Logger, serializeError } from '@sistemazero/core/logging'
import { SCHOLARSHIP_ERROR_STATUS } from '@sistemazero/core/scholarships'
import { HELP_ERROR_STATUS } from '@sistemazero/core/support-routing'
import {
  ACTIVITY_LIBRARY_ERROR_STATUS,
  ActivityManifestError,
  ActivityPublicationRefusedError,
} from '../../domain/activity-library/errors'
import { BAND_AUTHORING_ERROR_STATUS } from '../../domain/band-authoring/band-authoring'
import { BAND_TRACK_ERROR_STATUS } from '../../domain/band-tracks/band-tracks'
import {
  CenarioArquivoAusenteError,
  CenarioArquivoSaindoError,
  CenarioDesatualizadoError,
  CenarioFerramentaTrancadaError,
  CenarioInvalidoError,
  CenarioRegioesDesligadasError,
} from '../../domain/cenarios/cenarios.errors'
import { CourseMovedError, QuizCooldownError } from '../../domain/course/course.errors'
import {
  CreationClientOutdatedError,
  CreationPartMissingError,
  CreationPartsNeedBytesError,
  CreationReopenRequiredError,
  type CreationSourceHint,
  CreationSourceMigratingError,
  CreationStaleBaseError,
  SchoolOriginCreationsClosedError,
} from '../../domain/creations/creation.errors'
import { PintaCausalError } from '../../domain/creations/pinta-causal-graph'
import { PintaPaletteWriteError } from '../../domain/creations/pinta-palette-write'
import { StudioSealedWriteError } from '../../domain/creations/studio-sealed-write'
import { CurrentCohortUnavailableError } from '../../domain/gamification/current-cohort'
import { HelpTutorialConflictError, HelpTutorialInvalidError } from '../../domain/help/help.errors'
import { LiveMediaError } from '../../infrastructure/live/media-registry'
import { databaseErrorForTelemetry } from '../../infrastructure/observability/database-error'

export type { ErrorEnvelope }

/** Mapeia o `code` de domínio para o status HTTP apropriado. */
const DOMAIN_STATUS: Record<string, number> = {
  ACTIVITY_DEMO_PRIVATE_CONFLICT: 409,
  ACTIVITY_ATTEMPT_OBJECT_CONFLICT: 409,
  ACTIVITY_ATTEMPT_OBJECT_PENDING: 503,
  ACTIVITY_DEMO_PRIVATE_PENDING: 503,
  PARENT_REPORT_DELIVERY_UNAVAILABLE: 503,
  OWN_GAMIFICATION_UNAVAILABLE: 503,
  HUB_MODERATION_DELIVERY_CONFLICT: 409,
  HUB_MODERATION_DELIVERY_UNAVAILABLE: 503,
  // MP-26: o Hub ou o registro não responderam; o jogo hospedado nunca abre por isso.
  HOSTED_PLAY_UNAVAILABLE: 503,
  // MP-55: o Multiplayer não confirmou a exclusão; quem pediu repete (tudo é idempotente).
  MULTIPLAYER_PURGE_UNAVAILABLE: 503,
  CANONICAL_RETIREMENT_CONFLICT: 409,
  CANONICAL_RETIREMENT_UNAVAILABLE: 503,
  CREATION_SUBJECT_ERASURE_CONFLICT: 409,
  // Virada, lote V1: a fonte antiga pausada (503 com Retry-After, abaixo), já virada (409) e o
  // perfil removido (410).
  CREATION_SOURCE_MIGRATING: 503,
  // Virada das criações, lote V7b-admin (a página do Admin).
  CREATION_CUT_STEP_REFUSED: 409,
  CREATION_CUT_RECENT_LOGIN_REQUIRED: 403,
  CREATION_CUT_ADMIN_ENVIRONMENT: 403,
  CREATION_REOPEN_REQUIRED: 409,
  LEARNER_PROFILE_REMOVED: 410,
  ...SCHOLARSHIP_ERROR_STATUS,
  ...HELP_ERROR_STATUS,
  ...ACTIVITY_ATTEMPT_ERROR_STATUS,
  ...ACTIVITY_LIBRARY_ERROR_STATUS,
  ...EDITORIAL_ERROR_STATUS,
  ...BAND_AUTHORING_ERROR_STATUS,
  ...BAND_TRACK_ERROR_STATUS,
  ...LESSON_QUESTION_ERROR_STATUS,
  MORADA_INVALID: 400,
  CENARIOS_FECHADOS: 403,
  CENARIOS_INDISPONIVEIS: 424,
  CENARIO_NAO_ENCONTRADO: 404,
  CENARIOS_SEM_ESPACO: 409,
  PUBLICACAO_CENARIO_CONFLITANTE: 409,
  PUBLICACAO_CENARIO_SEM_ARQUIVOS: 409,
  BIBLIOTECA_RESTRITA: 403,
  MORADA_CLIENT_OUTDATED: 409,
  COURSE_PUBLICATION_CONFLICT: 409,
  COURSE_PUBLICATION_PEER_UNAVAILABLE: 424,
  COURSE_PUBLICATION_LEASE_LOST: 409,
  PROFILE_ADMISSION_INSTITUTIONAL_ORIGIN: 409,
  KIDS_JOURNEY_CATALOG_BUSY: 409,
  KIDS_JOURNEY_UNAVAILABLE: 503,
  LEARNING_IDENTITY_UNAVAILABLE: 503,
  LESSON_LEARNER_NOTES_UNAVAILABLE: 503,
  LESSON_INVESTIGATION_TAKEN: 409,
  PEDIDO_MURAL_NAO_ENCONTRADO: 404,
  PEDIDOS_MURAL_DEMAIS: 409,
  PEDIDO_MURAL_SO_DA_CRIANCA: 403,
  PEDIDOS_MURAL_INDISPONIVEIS: 503,
  EXPORTACAO_SO_DA_CRIANCA: 403,
  EXPORTACOES_INDISPONIVEIS: 503,
  // Criações na área do responsável (16/12/2026).
  GUARDIAN_CREATION_NOT_FOUND: 404,
  GUARDIAN_CREATION_UNSUPPORTED: 409,
  GUARDIAN_CREATION_DROP_NOT_FOUND: 404,
  GUARDIAN_CREATION_DROPS_FULL: 409,
  GUARDIAN_CREATION_DROP_INVALID: 400,
  CREATION_DROP_SO_DA_CRIANCA: 403,
  GUARDIAN_CREATIONS_UNAVAILABLE: 503,
  // Os jogos do Estúdio na área do responsável (tirado e nome novo, 18/12/2026).
  STUDIO_GAME_MARK_NOT_FOUND: 404,
  STUDIO_GAME_REMOVED_FULL: 409,
  STUDIO_GAME_NAME_INVALID: 400,
  // A nota do responsável no item c da 2ª fase da OBMEP (18/12/2026).
  ACTIVITY_ASSESSMENT_GRADE_NOT_FOUND: 404,
  ACTIVITY_ASSESSMENT_GRADE_NOT_GRADABLE: 409,
  ACTIVITY_ASSESSMENT_PLAN_CLOSED: 409,
  // O Simulado do Realizador: o resumo, o link e a sondagem (19/12/2026).
  SHARE_LINKS_LIMIT: 409,
  ASSESSMENT_SUMMARY_NOT_FOUND: 404,
  ASSESSMENT_SHARE_NOT_FOUND: 404,
  REALIZADOR_PLACEMENT_NOT_FOUND: 404,
  CURRENT_LEARNING_ACTOR_DENIED: 403,
  CURRENT_LEARNING_ACTOR_UNAVAILABLE: 503,
  LEARNING_STORAGE_UNAVAILABLE: 503,
  LEARNING_EVENT_DELIVERY_LIFECYCLE_UNAVAILABLE: 503,
  LEARNING_SUBJECT_CLASSIFICATION_REQUIRED: 409,
  CREATION_SUBJECT_GENERATION_CONFLICT: 409,
  CREATION_OBJECT_NOT_PROMOTABLE: 409,
  FREE_TOOL_ACCESS_UNAVAILABLE: 503,
  ZAPPY_CONTEXT_CONFLICT: 409,
  STUDIO_AI_UNAVAILABLE: 503,
  STUDIO_PYTHON_PROJECT_CHECK_UNAVAILABLE: 503,
  GALLERY_SOURCE_UNAVAILABLE: 503,
  GALLERY_PINTA_CAUSAL_UNSUPPORTED: 409,
  GALLERY_PINTA_DRAWING_CHANGED: 409,
  GALLERY_PINTA_DRAWING_UNCERTIFIED: 409,
  STUDIO_AI_CONFLICT: 409,
  STUDIO_BUILDER_CONFLICT: 409,
  LIVE_NOT_FOUND: 404,
  LIVE_ACCESS_DENIED: 403,
  LIVE_CONFLICT: 409,
  LIVE_UNAVAILABLE: 503,
  PARENT_AUTHORITY_UNAVAILABLE: 503,
  EARLY_EXIT_INTENT_UNAVAILABLE: 503,
  STAFF_AUTHORITY_UNAVAILABLE: 503,
  LEARNING_HISTORY_SOURCE_UNAVAILABLE: 503,
  CONVERSATION_DELIVERY_LIFECYCLE_UNAVAILABLE: 503,
  ADULT_REMOVAL_PURPOSE_UNAVAILABLE: 503,
  ADULT_REMOVAL_PEER_CONFLICT: 409,
  LEARNER_REMOVAL_NOT_CONFIRMED: 409,
  LEARNER_REMOVAL_PEER_CONFLICT: 409,
  LEARNER_REMOVAL_PURPOSE_UNAVAILABLE: 503,
  // Lote M do Sistema Zero Escola: a junção do perfil da escola no da família.
  PROFILE_MERGE_CREATION_SOURCE_REQUIRED: 409,
  PROFILE_MERGE_TARGET_NOT_READY: 409,
  PROFILE_MERGE_STORAGE_UNAVAILABLE: 503,
  PROFILE_MERGE_QUOTA_EXCEEDED: 409,
  PROFILE_MERGE_TOO_MANY_ITEMS: 409,
  PROFILE_MERGE_CHANGED: 409,
  PROFILE_MERGE_PURPOSE_MISMATCH: 409,
  PROFILE_MERGE_PURPOSE_UNAVAILABLE: 503,
  PROFILE_MERGE_PREVIEW_TIMEOUT: 503,
  LEARNER_REMOVAL_CREATIONS_PENDING: 503,
  ADULT_REMOVAL_PEER_NOT_CONFIRMED: 409,
  HISTORY_CLASSIFICATION_REVIEW_REQUIRED: 409,
  HISTORY_CLASSIFICATION_CONFLICT: 409,
  HISTORY_LEARNER_GATE_REQUIRED: 409,
  CONVERSATION_SOURCE_CONFLICT: 409,
  CONVERSATION_SOURCE_UNAVAILABLE: 503,
  CONVERSATION_HISTORY_BACKUP_CONFLICT: 409,
  CONVERSATION_HISTORY_BACKUP_UNAVAILABLE: 503,
  CONVERSATION_HISTORY_IMPORT_CONFLICT: 409,
  SYSTEM_TEAM_BROADCAST_CONFLICT: 409,
  PROFILE_CAPACITY_UNAVAILABLE: 503,
  PROFILE_CAPACITY_FULL: 409,
  PROFILE_SOURCE_UNAVAILABLE: 409,
  PROFILE_RESERVATION_CONFLICT: 409,
  LEARNER_PROFILE_CONFLICT: 409,
  ACCOUNT_REMOVAL_REQUIRED: 409,
  VALIDATION_ERROR: 400,
  PURCHASE_ACCESS_POLICY_INVALID: 422,
  ACCESS_DENIED: 403,
  RANKING_NOT_IN_PLAN: 403,
  RANKING_HIDDEN_BY_PARENT: 403,
  CURRENT_COHORT_UNAVAILABLE: 503,
  RANKING_COHORT_CHANGED: 409,
  COURSE_NOT_FOUND: 404,
  LESSON_NOT_FOUND: 404,
  // A ideia para casa que não existe (Mesa da família, lote 4).
  COURSE_IDEA_NOT_FOUND: 404,
  // Conjuntos de aulas e evidências (Famílias e Escolas, lote 18).
  LESSON_SET_INVALID: 400,
  LESSON_SET_NOT_FOUND: 404,
  LESSON_SET_STATE: 409,
  LESSON_EVIDENCE_INVALID: 400,
  // Sistema Zero Escola, lote E4: o conteúdo da atividade da escola.
  SCHOOL_CONTENT_NOT_FOUND: 404,
  SCHOOL_CONTENT_INVALID: 400,
  // Revisão do E4: a aula de curso sem as evidências da aula (não é Kids, das crianças, gravado).
  SCHOOL_CONTENT_UNAVAILABLE: 409,
  // Sistema Zero Escola, lote E6: as vagas, as licenças e o aluno no tablet da escola.
  SCHOOL_ACCESS_INVALID: 400,
  SCHOOL_SEAT_REQUIRED: 403,
  SCHOOL_ACCESS_UNAVAILABLE: 503,
  // C2b: o que segue fechado ao crachá (publicação e entrega pela galeria).
  SCHOOL_PUBLICATION_CLOSED: 403,
  SCHOOL_GALLERY_DELIVERY_CLOSED: 403,
  // Revisão do C3b: em casa, o perfil assumido da escola também não entrega pela galeria.
  SCHOOL_ORIGIN_GALLERY_DELIVERY_CLOSED: 403,
  // C4: o jogo do mural da escola mudou depois do envio (ou não está mais guardado).
  SCHOOL_WALL_SOURCE_CHANGED: 409,
  // D2: o jogo do mural que usa uma extensão ainda em construção (o Multiplayer escondido).
  SCHOOL_WALL_UNRELEASED_EXTENSION: 409,
  // Proteção do menor (07/12/2026): o jogo do mural com a voz gravada da criança.
  SCHOOL_WALL_RECORDED_VOICE: 409,
  // Lote K: a atividade da biblioteca no tablet da escola.
  SCHOOL_ACTIVITY_NOT_FOUND: 404,
  SCHOOL_ACTIVITY_UNAVAILABLE: 409,
  LESSON_CURRICULUM_REFS_INVALID: 400,
  LESSON_LOCKED: 423,
  ATTACHMENT_NOT_FOUND: 404,
  CONTENT_NOT_FOUND: 404,
  ENTITLEMENT_NOT_FOUND: 404,
  OFFER_NOT_FOUND: 404,
  QUIZ_BLOCK_NOT_FOUND: 404,
  LEARNING_CONFLICT: 409,
  STUDIO_PROJECT_SYNCING: 409,
  // 424 e não 503: o defeito é do executor (dependência), não do members. Um 5xx aqui entraria
  // na conta do disjuntor do gateway e uma queda do executor fecharia TODAS as rotas do members.
  PROJECT_CHECK_UNAVAILABLE: 424,
  PROJECT_CHECK_ANALYSIS_LIMIT: 424,
  PROJECT_CHECK_SYMBOL_UNRESOLVED: 424,
  PROJECT_CHECK_BUSY: 429,
  SECTION_LOCKED: 423,
  SECTION_GATE_INCOMPLETE: 409,
  LESSON_DRAFT_CONFLICT: 409,
  LEARNING_GATE_INCOMPLETE: 409,
  EBOOK_BLOCK_NOT_FOUND: 404,
  STUDIO_BLOCK_NOT_FOUND: 404,
  PINTA_BLOCK_NOT_FOUND: 404,
  MOLDA_BLOCK_NOT_FOUND: 404,
  PENSA_BLOCK_NOT_FOUND: 404,
  CERTIFICATE_BLOCK_NOT_FOUND: 404,
  CERTIFICATE_NOT_ELIGIBLE: 409,
  PROFILE_IDENTITY_REQUIRED: 409,
  PROFILE_IDENTITY_UNAVAILABLE: 503,
  CERTIFICATE_GATE_NOT_ISSUED: 409,
  CERTIFICATE_REVOKED: 410,
  INVALID_STATE_TRANSITION: 409,
  ENTITLEMENT_CONFLICT: 409,
  DUPLICATE_SLUG: 409,
  CLONE_SAME_AUDIENCE: 409,
  // Cursos ao vivo (14/10/2026).
  COURSE_MODALITY_LOCKED: 409,
  COURSE_COHORT_SOURCE_LOCKED: 409,
  LIVE_LESSON_CLOSED: 403,
  CONCURRENCY_CONFLICT: 409,
  COURSE_EQUIVALENCE_IN_USE: 409,
  NO_PUBLISHED_LESSON: 409,
  PINTA_CHAIN_TYPE_MISMATCH: 409,
  ART_SLOT_CONFLICT: 409,
  QUIZ_GATE_NOT_PASSED: 409,
  STUDIO_GATE_NOT_SUBMITTED: 409,
  PINTA_GATE_NOT_SUBMITTED: 409,
  MOLDA_GATE_NOT_SUBMITTED: 409,
  PENSA_GATE_NOT_SUBMITTED: 409,
  LESSON_COMING_SOON: 409,
  QUIZ_COOLDOWN: 429,
  // Avatar / carteira Zappy.
  AVATAR_INVALID: 400,
  AVATAR_PART_FREE: 400,
  AVATAR_PART_IN_SET: 400,
  AVATAR_PART_FESTA: 409,
  AVATAR_PART_NOT_OWNED: 403,
  AVATAR_PART_NOT_FOUND: 404,
  INSUFFICIENT_COINS: 402,
  // Quarto virtual.
  ROOM_ITEM_FREE: 400,
  ROOM_ITEM_NOT_PURCHASABLE: 400,
  ROOM_ITEM_NOT_FOUND: 404,
  // Missões + proteção de sequência.
  MISSION_NOT_FOUND: 404,
  MISSION_NOT_COMPLETED: 409,
  UNIT_NOT_COMPLETED: 409,
  STREAK_FREEZE_RETIRED: 410,
  VACATION_INVALID: 400,
  // Desafio do mês (tema gerenciável pelo admin).
  CHALLENGE_MONTH_INVALID: 400,
  CHALLENGE_MONTH_PAST: 400,
  CHALLENGE_THEME_NOT_FOUND: 404,
  CHALLENGE_THEME_ARCHIVED: 409,
  // Pensa (planejamento guiado). NOT_FOUND cobre também ownership mismatch
  // (nunca vazar existência); os demais são conflitos de estado/cota.
  PROJECT_GONE: 404,
  REVISION_CONFLICT: 409,
  DRAFT_CHANGED: 409,
  MISSION_UNAVAILABLE: 409,
  DEPENDENCY_PENDING: 409,
  RESOURCES_CHANGED: 409,
  RESOURCES_UNAVAILABLE: 503,
  CREATION_NOT_SAVED: 409,
  CREATION_CHANGED: 409,
  EXTENSION_CONFLICT: 409,
  NOT_YOUR_MISSION: 403,
  QUOTA_EXCEEDED: 409,
  OPERATION_FAILED: 409,
  CREATION_NOT_FOUND: 404,
  CREATION_QUOTA_EXCEEDED: 409,
  CREATION_PROFILE_SCHOOL_ORIGIN: 409,
  // C3b: o transporte canônico de casa só serve o perfil assumido da escola, já admitido.
  CREATION_PROFILE_NOT_SCHOOL_ORIGIN: 409,
  CREATION_PROFILE_NOT_ADMITTED: 409,
  CREATION_REVISION_MISMATCH: 409,
  CREATION_STALE_BASE: 409,
  CREATION_PARTS_NEED_BYTES: 409,
  CREATION_PART_MISSING: 409,
  STUDIO_STORAGE_PROTOCOL_REQUIRED: 409,
  // "Como fazer" (biblioteca de ajuda do Kids).
  HELP_TUTORIAL_NOT_FOUND: 404,
  HELP_COLLECTION_NOT_FOUND: 404,
  HELP_TUTORIAL_CONFLICT: 409,
  HELP_TUTORIAL_INVALID: 400,
  HELP_DUPLICATE_SLUG: 409,
  HELP_COLLECTION_IN_USE: 409,
  HELP_TUTORIAL_ARCHIVED: 409,
  HELP_SLUG_LOCKED: 409,
}

/** Traduz qualquer erro num par status + corpo padronizado. */
export function buildErrorResponse(input: {
  code: string | number
  error: unknown
  logger: Logger
}): {
  status: number
  body: ErrorEnvelope & {
    moved?: { courseSlug: string; lessonId?: string }
    reason?: string
    itemId?: string
    retryAvailableAt?: string
    details?:
      | { gate: string; missing: string[] }
      | { hashes: string[] }
      | { currentRevision: number; paletteHead?: PintaPaletteHead }
      | { requiredVersion: number }
      | { issues: HelpValidationIssue[] }
      | { revisaoAtual: number }
      | { problemas: string[] }
      | { digests: string[] }
      | { familias: string[] }
      | { issues: readonly ActivityPublicationIssue[] }
      | { issues: readonly Readonly<{ path: readonly (string | number)[]; message: string }>[] }
      | { creationSource: CreationSourceHint }
  }
  /** Cabeçalhos da resposta de erro (hoje só o `retry-after` da fonte das criações pausada). */
  headers?: Record<string, string>
} {
  const { error, code } = input
  // O tratador global pode receber a falha antes do tratador local da sala.
  if (error instanceof LiveMediaError) {
    return { status: error.status, body: envelope(error.code, error.message) }
  }

  // A conferência do placar recusou uma resposta incompleta. Manter o 503
  // para a tela, sem repetir toda a conferência nem parar aulas e ferramentas.
  if (error instanceof CurrentCohortUnavailableError) {
    return {
      status: 503,
      body: envelope(error.code, error.message),
      headers: { [PLANNED_PAUSE_HEADER]: CURRENT_COHORT_PLANNED_PAUSE },
    }
  }

  // Virada, lote V1: a fonte antiga pausada. O cliente guarda na fila e espera o `retry-after`; o
  // marcador da pausa planejada tira este 503 da conta do disjuntor do gateway (só este 503).
  if (error instanceof CreationSourceMigratingError) {
    return {
      status: 503,
      body: envelope(error.code, error.message),
      headers: {
        'retry-after': String(error.retryAfterSeconds),
        [PLANNED_PAUSE_HEADER]: CREATION_SOURCE_PLANNED_PAUSE,
      },
    }
  }

  // Virada, lote V6: a recusa de reabrir diz de onde veio (o gravador V1 em `canonical` ou o
  // transporte canônico em `legacy`); o cliente troca de transporte em vez de parar. Sem o campo, a
  // resposta de sempre.
  if (error instanceof CreationReopenRequiredError && error.creationSource) {
    return {
      status: 409,
      body: {
        ...envelope(error.code, error.message),
        details: { creationSource: error.creationSource },
      },
    }
  }

  if (error instanceof CourseMovedError) {
    return {
      status: 409,
      body: {
        ...envelope(error.code, error.message),
        moved: {
          courseSlug: error.courseSlug,
          ...(error.lessonId ? { lessonId: error.lessonId } : {}),
        },
      },
    }
  }

  // Cooldown do quiz: além do code/message, expõe `retryAvailableAt` ESTRUTURADO
  // (o cliente inicia o countdown sem reler a aula — útil no 429 de corrida).
  if (error instanceof QuizCooldownError) {
    return {
      status: 429,
      body: {
        ...envelope(error.code, error.message),
        retryAvailableAt: error.retryAvailableAt.toISOString(),
      },
    }
  }

  // Gate do advance do Pensa: expõe `details.gate` + `details.missing`
  // ESTRUTURADOS (contrato) — a UI mostra exatamente o que falta na etapa.
  // "Como fazer": o PATCH com `expectedRevision` velho devolve a revisão ATUAL (a outra aba
  // salvou); o publish de rascunho incompleto devolve os BLOQUEIOS campo a campo (o diálogo
  // "Revisar e publicar" do admin aponta cada um).
  if (error instanceof HelpTutorialConflictError) {
    return {
      status: 409,
      body: {
        ...envelope(error.code, error.message),
        details: { currentRevision: error.currentRevision },
      },
    }
  }
  // Recusa da autoria de atividades: o Admin aponta cada falta pelo caminho no conteúdo.
  if (error instanceof ActivityPublicationRefusedError || error instanceof ActivityManifestError) {
    return {
      status: DOMAIN_STATUS[error.code] ?? 422,
      body: {
        ...envelope(error.code, error.message),
        ...(error.issues.length > 0 ? { details: { issues: error.issues.slice(0, 200) } } : {}),
      },
    }
  }
  if (error instanceof HelpTutorialInvalidError) {
    return {
      status: 400,
      body: { ...envelope(error.code, error.message), details: { issues: error.issues } },
    }
  }

  // Base vencida das criações: expõe `details.currentRevision` ESTRUTURADO: no DELETE, o
  // cliente decide entre reenviar com a revisão autoritativa (exclusão dele, base velha) e
  // restaurar a versão da nuvem (alguém editou depois) SEM precisar baixar o item para
  // descobrir a revisão (06/09/2026).
  if (error instanceof PintaPaletteWriteError) {
    const code =
      error.reason === 'protocol-required'
        ? 'PINTA_PALETTE_WRITE_REQUIRED'
        : error.reason === 'head-changed'
          ? 'CREATION_STALE_BASE'
          : error.reason === 'account-deleting'
            ? 'ACCESS_DENIED'
            : 'CREATION_REVISION_MISMATCH'
    return {
      status: error.reason === 'account-deleting' ? 403 : 409,
      body: {
        ...envelope(code, 'A biblioteca de paletas precisa ser conferida antes de guardar.'),
        ...(error.head
          ? { details: { currentRevision: error.head.revision, paletteHead: error.head } }
          : {}),
      },
    }
  }
  // Revisão do C3: o grafo causal do Pinta lê só `reason`; o índice das criações lê o código.
  if (error instanceof SchoolOriginCreationsClosedError)
    return {
      status: 409,
      body: { ...envelope(error.code, error.message), reason: 'school-profile' },
    }
  if (error instanceof PintaCausalError) {
    return {
      status: error.reason === 'not-found' ? 404 : 409,
      body: {
        ...envelope('PINTA_CAUSAL_CONFLICT', error.reason),
        reason: error.reason,
        ...(error.itemId ? { itemId: error.itemId } : {}),
      },
    }
  }
  if (error instanceof StudioSealedWriteError) {
    return {
      status: 409,
      body: {
        ...envelope(error.code, error.message),
        reason: error.reason,
        ...(error.head ? { studioHead: error.head } : {}),
      },
    }
  }
  if (error instanceof CreationClientOutdatedError) {
    return {
      status: 409,
      body: {
        ...envelope(error.code, error.message),
        details: { requiredVersion: error.requiredVersion },
      },
    }
  }
  if (error instanceof CreationStaleBaseError) {
    return {
      status: 409,
      body: {
        ...envelope(error.code, error.message),
        details: { currentRevision: error.currentRevision },
      },
    }
  }

  // Partes das criações: expõe `details.hashes` ESTRUTURADO (o cliente comprime só essas
  // e reserva de novo / reenvia).
  if (error instanceof CreationPartsNeedBytesError || error instanceof CreationPartMissingError) {
    return {
      status: 409,
      body: { ...envelope(error.code, error.message), details: { hashes: [...error.hashes] } },
    }
  }

  // Molda Cenários: o cliente precisa do dado para reagir (abrir a versão nova, mostrar o
  // problema do lote, reenviar só os arquivos que faltaram).
  if (error instanceof CenarioDesatualizadoError) {
    return {
      status: 409,
      body: {
        ...envelope(error.code, error.message),
        details: { revisaoAtual: error.revisaoAtual },
      },
    }
  }
  if (error instanceof CenarioInvalidoError) {
    return {
      status: 422,
      body: {
        ...envelope(error.code, error.message),
        details: { problemas: [...error.problemas].slice(0, 20) },
      },
    }
  }
  if (error instanceof CenarioRegioesDesligadasError) {
    return { status: 403, body: envelope(error.code, error.message) }
  }
  if (error instanceof CenarioFerramentaTrancadaError) {
    return {
      status: 403,
      body: {
        ...envelope(error.code, error.message),
        details: { familias: error.familias.map((f) => f.id) },
      },
    }
  }
  if (error instanceof CenarioArquivoSaindoError)
    return { status: 409, body: envelope(error.code, error.message) }
  if (error instanceof CenarioArquivoAusenteError) {
    return {
      status: 409,
      body: { ...envelope(error.code, error.message), details: { digests: [...error.digests] } },
    }
  }

  if (error instanceof UnauthorizedError)
    return { status: 401, body: envelope('UNAUTHORIZED', error.message) }
  if (error instanceof ForbiddenError)
    return { status: 403, body: envelope('FORBIDDEN', error.message) }
  if (error instanceof TooManyRequestsError)
    return { status: 429, body: envelope('TOO_MANY_REQUESTS', error.message) }
  if (error instanceof PayloadTooLargeError)
    return { status: 413, body: envelope('PAYLOAD_TOO_LARGE', error.message) }

  if (error instanceof DomainError) {
    return { status: DOMAIN_STATUS[error.code] ?? 400, body: envelope(error.code, error.message) }
  }

  if (code === 'VALIDATION') {
    return {
      status: 400,
      body: envelope(
        'VALIDATION_ERROR',
        error instanceof Error ? error.message : 'Requisição inválida',
      ),
    }
  }
  if (code === 'PARSE')
    return { status: 400, body: envelope('PARSE_ERROR', 'Corpo da requisição inválido') }
  if (code === 'NOT_FOUND')
    return { status: 404, body: envelope('NOT_FOUND', 'Recurso não encontrado') }

  // Erro inesperado: loga com stack (serializeError, aninhado em `error:` — nunca
  // espalhado, colidiria com `message` do evento), espelhando o gateway/auth.
  // Exceção inesperada (500) → Sentry com stack (o espelho pula 'unhandled.error').
  const safeError = databaseErrorForTelemetry(error)
  Sentry.captureException(safeError)
  input.logger.error('unhandled.error', { error: serializeError(safeError) })
  return { status: 500, body: envelope('INTERNAL_ERROR', 'Erro interno') }
}
