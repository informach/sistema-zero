import { createHash } from 'node:crypto'
import { type AgeBandsCatalog, AgeBandsCatalogSchema } from '@sistemazero/core/band-authoring'
import {
  type LearnerTracksView,
  LearnerTracksViewSchema,
  type LearnerTrackView,
  LearnerTrackViewSchema,
} from '@sistemazero/core/band-tracks'
import type { ExitReason } from '@sistemazero/core/business-metrics'
import { type CommerceCatalogOffer, CommerceCatalogOfferSchema } from '@sistemazero/core/commerce'
import type {
  CommunityAgreementCommand,
  CommunityAgreementState,
} from '@sistemazero/core/community-agreements'
import type { ToolCommand, ToolState } from '@sistemazero/core/course-tools'
import type { PlanCommand, PlanView } from '@sistemazero/core/course-tools/plan-commands'
import { creatorCommunityAccessRef } from '@sistemazero/core/creations'
import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import type { FamilyShowcaseQuery, FamilyShowcaseView } from '@sistemazero/core/family-membership'
import type { InstitutionGrade, MyWallsView } from '@sistemazero/core/institutions'
import type { CourseHelpReceipt, CourseHelpRequest } from '@sistemazero/core/learning/course-help'
import type { LessonTranscripts } from '@sistemazero/core/learning/lesson-transcripts'
import type {
  CourseNextStepResponse,
  CourseNextStepsResponse,
  LearningCourseDeliveryActor,
  MarkCourseIdeaDoneBody,
  PutCourseNextStepBody,
  SaveCourseResponse,
  SavedCourseView,
  UnsaveCourseResponse,
} from '@sistemazero/core/learning-identity'
import type { HostedPlayRequest } from '@sistemazero/core/multiplayer/hosted-play'
import type { AdultProfilePreferences } from '@sistemazero/core/profiles'
import 'server-only'
import type { StudioAiAccountView, StudioAiPolicyInput } from '@sistemazero/core/ai-credits'
import type { OrigemDoPost } from '@sistemazero/core/mural/origem'
import type { StudioPublicProjectMetadata } from '@sistemazero/core/studio/public-metadata'
import type { StudioPythonAnalysisAuthorization } from '@sistemazero/core/studio/python-language-authorization'
import type {
  StudioFreeRuntimeRequest,
  StudioLessonRuntimeRequest,
  StudioLivePublicationRuntimeRequest,
  StudioMultiplayerRoomRuntimeRequest,
  StudioPublicRuntimeRequest,
} from '@sistemazero/core/studio/runtime-authorization'
import { cache } from 'react'
import { getEnv } from '../lib/env'
import type {
  AiCreditsView,
  AiUsageConsumeView,
  AmbassadorEnrollmentView,
  ArtSlotsView,
  AttachmentDownloadView,
  AvatarConfigInput,
  AvatarEquipResult,
  AvatarPurchaseResult,
  AvatarStateView,
  AvatarsBatchView,
  CatalogCourseView,
  CertificateExportView,
  CertificateIssueView,
  CertificateStateView,
  CertificateValidationView,
  ChallengeMeView,
  CourseFeedbackAnswers,
  CourseProgressView,
  CourseRatingStateView,
  CourseRatingView,
  CreationCommitResultView,
  CreationDeleteResultView,
  CreationDownloadTicketView,
  CreationIndexView,
  CreationToolView,
  CreationUploadTicketView,
  EbookDownloadView,
  FamilyPaymentListItem,
  FamilySubscriptionsView,
  GamificationDelta,
  GamificationMeView,
  HelpCollectionView,
  HelpTutorialEntry,
  HelpTutorialView,
  HubAttachmentKind,
  HubChannelView,
  HubCommentView,
  HubMyModerationView,
  HubMyThreadView,
  HubPage,
  HubResolvedAttachment,
  HubSpaceView,
  HubThreadPage,
  HubThreadSort,
  HubThreadView,
  LeagueMeView,
  LessonCompleteResult,
  LessonDetailView,
  MissionClaimResult,
  MissionsMeView,
  MoldaSubmissionResultView,
  MyClassView,
  MySubscriptionView,
  NativeCourseCollectionView,
  NativeCourseDetailView,
  OwnCertificateListView,
  OwnMoldaSubmissionView,
  OwnPintaSubmissionView,
  Paginated,
  ParentReportPrefsView,
  PaymentKind,
  PaymentView,
  PintaSubmissionResultView,
  ProductAccessView,
  ProfileView,
  PublicProfileGameView,
  PublicProfileIdentity,
  QuizAttemptResultView,
  RankingLeaderboardView,
  RoomBuyResult,
  RoomEditorView,
  RoomStateView,
  ShowcasePayloadView,
  StudioSubmissionResultView,
  StudioUnlocksView,
  SubscriptionCardConfigView,
  SubscriptionCardIntentView,
  SubscriptionPauseReminderDays,
  SubscriptionRetryContextView,
  SubscriptionRetryIntentView,
  TeacherThreadSummaryView,
  TeacherThreadView,
  UserView,
  VacationResult,
  ZappyHistoryPageView,
  ZappyKnowledgeHitView,
  ZappyStoredResponseView,
} from '../lib/types'
import { clientForwardHeaders, type GatewayModule, type GatewayResponse } from './gateway'
import { pageSellableStatus } from './page-sellable'
import { createPensaClient } from './pensa-client'
import { createPensaReadonlyClient } from './pensa-readonly'
import type { AuthTokens } from './session'

const enc = encodeURIComponent

/** Leitura do curso e da aula: `parents` = curso para pais do catálogo Kids (ver `getMyCourse`). */
export interface CourseReadOptions {
  parents?: boolean
}

// Rotas públicas de auth são rápidas por contrato — gateway pendurado não pode
// segurar a request do aluno.
const AUTH_TIMEOUT_MS = 15_000

/** Audiência da vitrine no members: `adult` (community) | `kids` (community-kids). */
export type MembersAudience = 'adult' | 'kids'

export type StudioPublicationPreparation =
  | { state: 'reserved'; reservationId: string; playId: string; snapshotHash: string }
  | { state: 'finalized'; thread: HubThreadView; deduped: true }
  | { state: 'retired'; playId: string; thread: HubThreadView | null }
  /**
   * O projeto já tem post no Mural: a publicação ATUALIZA este (sem reserva). `wall` = o mural do
   * post de agora (lote 17; ausente com o hub de antes, que só conhecia o Mural dos Criadores).
   */
  | { state: 'existing'; playId: string; thread: HubThreadView; wall?: { slug: string } }

/** Resultado de atualizar o post do projeto (`previousCoverUrl` = capa substituída). */
export type StudioPublicationUpdate = {
  thread: HubThreadView
  previousCoverUrl: string | null
  updated: true
}

/** A troca de mural (lote 17, `POST /hub/internal/showcase-move`): o post do próprio autor. */
export type StudioShowcaseMove = {
  moved: boolean
  thread: HubThreadView
  wall: { slug: string }
}

/** Qual projeto o botão Compartilhar consulta (o hub devolve só post do próprio ator). */
export type StudioShowcaseSourceQuery =
  | { kind: 'lesson'; lessonId: string; blockId: string }
  | { kind: 'free'; spaceSlug: string; projectId: string; adoptPlayId?: string | null }
  | { kind: 'live'; workspaceId: string }

type StudioPublicationPublisher = {
  authorId: string
  accountId: string
  audience: MembersAudience
}

type StudioLessonPublicationPreparation = {
  publisher: StudioPublicationPublisher
  spaceSlug: string
  lessonId: string
  blockId: string
  description: string
  clientIdempotencyKey: string
  snapshotHash: string
  studioMeta?: StudioPublicProjectMetadata | null
  /** "De onde veio" (Construtor): `[]` = tudo feito no Estúdio; ausente = sem origem. */
  origem?: OrigemDoPost | null
}

type StudioStandalonePublicationPreparation = {
  publisher: StudioPublicationPublisher
  spaceSlug: string
  title: string
  description: string
  clientIdempotencyKey: string
  snapshotHash: string
  studioMeta?: StudioPublicProjectMetadata | null
  /** "De onde veio" (Construtor): `[]` = tudo feito no Estúdio; ausente = sem origem. */
  origem?: OrigemDoPost | null
  challengeKey?: string | null
  liveWorkspace?: { id: string; revision: number; playId: string; publicationToken: string }
  /** Id do projeto no Estúdio livre: republicar o mesmo projeto atualiza o post. */
  sourceProjectId?: string | null
  /** Link local de publicação antiga (Pro/Python) para adotar o post de antes. */
  adoptPlayId?: string | null
  /** "Publicar como jogo novo". */
  asNewPost?: boolean
}

/**
 * Ref do produto vendável "Estúdio Completo" (= slug do produto/curso no catálogo).
 * Quem possui acessa o editor standalone e pode publicar do estúdio. ⚠️ Tem que casar
 * com o `STUDIO_STANDALONE_ACCESS_REF` do hub e com o slug do produto no catálogo.
 */
export const STUDIO_ACCESS_REF = 'estudio-completo'

/**
 * Ref do produto vendável "Pensa" (planejamento guiado — metodologia ZERO). Quem
 * possui cria projetos no Pensa; o members aplica o gate no CREATE do projeto.
 * ⚠️ Tem que casar com o `PENSA_ACCESS_REF` do members e o slug do produto no catálogo.
 */
export const PENSA_ACCESS_REF = 'pensa'

/**
 * Ref do produto vendável "Pinta" (editor de assets de jogos — pixel art/animações/
 * tiles/vetorial). O gate é SÓ na página (dados são locais ao navegador, padrão
 * Estúdio Completo). ⚠️ Tem que casar com o slug do produto no catálogo.
 */
export const PINTA_ACCESS_REF = 'pinta'

/**
 * Ref do produto vendável "Molda" (oficina 3D: modelos low poly, texturas e céus
 * HDR para os jogos 3D do Estúdio). O gate é SÓ na página (dados locais ao
 * navegador, padrão Pinta). ⚠️ Tem que casar com o slug do produto no catálogo.
 */
export const MOLDA_ACCESS_REF = 'molda'

/**
 * Ref do produto "Clube dos Criadores" — junto do Estúdio, é a POSSE do DESAFIO
 * do mês (game jam). ⚠️ Tem que casar com o `CHALLENGE_CLUB_REF` do hub e o slug
 * do produto/servidor no catálogo.
 */
export const CLUB_ACCESS_REF = 'clube-dos-criadores'

export type AuthClient = ReturnType<typeof createAuthClient>
export type MembersClient = ReturnType<typeof createMembersClient>
export type PaymentsClient = ReturnType<typeof createPaymentsClient>
export type HubClient = ReturnType<typeof createHubClient>
export type ProfilesClient = ReturnType<typeof createProfilesClient>

/** Corpo da criação/edição de perfil (espelha os DTOs do auth). */
export interface ProfileWriteInput {
  name?: string
  publicNickname?: string
  avatarUrl?: string | null
  whatsapp?: string | null
  /**
   * Data de nascimento (`YYYY-MM-DD`): obrigatória ao criar e impossível de apagar (23/10/2026);
   * o auth recusa edição em sessão de perfil.
   */
  birthDate?: string
  /** Perfil público entre crianças — o auth recusa edição em sessão de perfil. */
  publicProfileEnabled?: boolean
  /** Falar em vez de escrever para a equipe — só os pais; ligar pede login recente no auth. */
  voiceInputEnabled?: boolean
}

/** Identidade estável do pedido: novas tentativas não criam outra criança. */
export interface ProfileCreateInput extends ProfileWriteInput {
  requestId: string
  name: string
}

/**
 * Client dos perfis (estilo Netflix) no auth. Gestão (list/create/update/archive)
 * exige sessão da CONTA — o auth recusa (403) sessão de perfil; `select`/`exit`
 * EMITEM tokens novos (o handler troca os cookies). `select` aceita conta OU outro
 * perfil (trocar de irmão); `exit` é gateado pela senha do responsável no auth.
 */
export function createProfilesClient(gw: GatewayModule) {
  return {
    list(): Promise<GatewayResponse<{ profiles: ProfileView[] }>> {
      return gw.gatewayFetch('/auth/profiles')
    },
    listReadonly(): Promise<GatewayResponse<{ profiles: ProfileView[] }>> {
      return gw.gatewayFetchReadonly('/auth/profiles')
    },
    /**
     * Os irmãos da criança na sessão de PERFIL (Arquipélago, fase3-12): só id e nome dos outros
     * perfis ativos da conta. O auth recusa (403) fora da sessão de perfil.
     */
    siblings(): Promise<GatewayResponse<{ siblings: { id: string; name: string }[] }>> {
      return gw.gatewayFetch('/auth/profile-session/siblings')
    },
    create(body: ProfileCreateInput): Promise<GatewayResponse<{ profile: ProfileView }>> {
      return gw.gatewayFetch('/auth/profiles', { method: 'POST', body })
    },
    update(
      id: string,
      body: ProfileWriteInput,
    ): Promise<GatewayResponse<{ profile: ProfileView }>> {
      return gw.gatewayFetch(`/auth/profiles/${enc(id)}`, { method: 'PATCH', body })
    },
    archive(id: string): Promise<GatewayResponse<{ archived: boolean }>> {
      return gw.gatewayFetch(`/auth/profiles/${enc(id)}`, { method: 'DELETE' })
    },
    select(
      id: string,
      refreshToken: string | null,
    ): Promise<GatewayResponse<{ profile?: ProfileView; tokens?: AuthTokens }>> {
      return gw.gatewayFetchWithRefreshProof(`/auth/profiles/${enc(id)}/select`, refreshToken, {})
    },
    exit(
      password: string,
      refreshToken: string | null,
    ): Promise<GatewayResponse<{ tokens?: AuthTokens }>> {
      return gw.gatewayFetchWithRefreshProof('/auth/profile-session/exit', refreshToken, {
        password,
      })
    },
  }
}

/**
 * Rotas PÚBLICAS (sem Bearer) — chamadas diretas ao gateway. Propaga a prova de
 * origem (`x-forwarded-for`/`x-request-id`): o rate limit dessas rotas é POR IP
 * (OTP 5/min!) — sem isso, todos os alunos dividiriam o balde do host do BFF.
 */
async function publicPost(path: string, body: unknown): Promise<GatewayResponse> {
  const env = getEnv()
  try {
    const res = await fetch(new URL(path, env.GATEWAY_URL), {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(await clientForwardHeaders()) },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
    })
    return { status: res.status, body: await res.json().catch(() => null) }
  } catch {
    return {
      status: 503,
      body: { error: { code: 'SERVICE_UNAVAILABLE', message: 'Serviço indisponível.' } },
    }
  }
}

/**
 * GET a uma rota PÚBLICA do gateway (sem Bearer) — a validação do certificado
 * (`/validar/:id`) não tem sessão. O gateway injeta o `x-internal-token`; propaga a
 * prova de origem (rate limit por IP da rota).
 */
async function publicGet<T>(path: string): Promise<GatewayResponse<T>> {
  const env = getEnv()
  try {
    const res = await fetch(new URL(path, env.GATEWAY_URL), {
      headers: { ...(await clientForwardHeaders()) },
      cache: 'no-store',
      signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
    })
    return { status: res.status, body: await res.json().catch(() => null) }
  } catch {
    return {
      status: 503,
      body: { error: { code: 'SERVICE_UNAVAILABLE', message: 'Serviço indisponível.' } } as T,
    }
  }
}

/** Client das rotas de AUTH consumidas pelos apps de aluno (self-service + públicas). */
export function createAuthClient(gw: GatewayModule) {
  // Dedup por request (React cache): layout + página chamam getMeReadonly no MESMO
  // render → 1 só ida ao gateway (a aula re-buscava /auth/me que o layout já buscou).
  // Request-scoped — não cruza requests/usuários (seguro p/ dado de sessão).
  const getMeReadonly = cache(
    (): Promise<GatewayResponse<{ user: UserView }>> => gw.gatewayFetchReadonly('/auth/me'),
  )
  return {
    /** Usuário fresco do banco (traz `phone`, que pode não estar nas claims). */
    getMe(): Promise<GatewayResponse<{ user: UserView }>> {
      return gw.gatewayFetch('/auth/me')
    },

    /**
     * Usuário fresco SEM refresh/escrita de cookie — único seguro em Server
     * Components (layout/page). Access expirado → 401 (caller usa fallback).
     * Memoizado por request (React cache) — ver const acima.
     */
    getMeReadonly,

    /**
     * O PRÓPRIO perfil numa sessão de perfil (aluno do Kids ou suporte dentro de um perfil):
     * nela o `/auth/me` devolve `{ profile }` no lugar da ficha da conta (`user` ausente). É a
     * leitura que a criança pode fazer: a política do aluno recusa `GET /auth/profiles` (a
     * lista da família é da área dos pais). Mesma ida ao gateway do `getMeReadonly`
     * (cache por request). Fora de sessão de perfil → `profile: null`.
     */
    async getMyProfileReadonly(): Promise<GatewayResponse<{ profile: ProfileView | null }>> {
      const res = (await getMeReadonly()) as GatewayResponse<{ profile?: ProfileView } | null>
      return {
        status: res.status,
        body: { profile: res.status === 200 ? (res.body?.profile ?? null) : null },
      }
    },

    /**
     * O mesmo `getMyProfileReadonly`, COM renovação do token: para Route Handlers que precisam da
     * preferência FRESCA do perfil (a fala da criança relê a escolha dos pais a cada pedido).
     */
    async getMyProfile(): Promise<GatewayResponse<{ profile: ProfileView | null }>> {
      const res = (await gw.gatewayFetch('/auth/me')) as GatewayResponse<{
        profile?: ProfileView
      } | null>
      return {
        status: res.status,
        body: { profile: res.status === 200 ? (res.body?.profile ?? null) : null },
      }
    },

    updateMe(body: {
      firstName?: string
      lastName?: string
      phone?: string | null
      avatarUrl?: string | null
    }): Promise<GatewayResponse<{ user: UserView }>> {
      return gw.gatewayFetch('/auth/me', { method: 'PATCH', body })
    },

    changeMyPassword(body: {
      currentPassword: string
      newPassword: string
    }): Promise<GatewayResponse<{ ok: boolean }>> {
      return gw.gatewayFetch('/auth/me/password', { method: 'POST', body })
    },

    forgotPassword(email: string): Promise<GatewayResponse> {
      return publicPost('/auth/forgot-password', { email })
    },

    resetPassword(token: string, newPassword: string): Promise<GatewayResponse> {
      return publicPost('/auth/reset-password', { token, newPassword })
    },

    /** Pede um código OTP (login passwordless ou recuperação). Sempre 200 (anti-enum). */
    requestOtp(
      email: string,
      purpose: 'sign_in' | 'password_reset',
      platform: 'main' | 'kids' = 'main',
    ): Promise<GatewayResponse> {
      return publicPost('/auth/otp/request', { email, purpose, platform })
    },

    /**
     * Identidade PÚBLICA de OUTRO perfil (S2S via gateway) p/ o perfil público kids:
     * só nome + flag de visibilidade (nunca e-mail/telefone/nascimento/conta). O BFF
     * gateia pela flag. SEM refresh de cookie (Server Component).
     */
    getPublicProfileIdentity(profileId: string): Promise<GatewayResponse<PublicProfileIdentity>> {
      return gw.gatewayFetchReadonly(`/auth/internal/profiles/${enc(profileId)}/public`)
    },

    /** Redefine a senha consumindo um código OTP de recuperação. */
    resetPasswordWithOtp(
      email: string,
      code: string,
      newPassword: string,
    ): Promise<GatewayResponse> {
      return publicPost('/auth/password/reset-otp', { email, code, newPassword })
    },
  }
}

/**
 * Client das rotas do MEMBERS. `audience` é a VITRINE do app (`adult` no
 * community, `kids` no community-kids). Curso, criações, progressão e serviços
 * avançados validam também a identidade e o público no backend.
 */
export function createMembersClient(
  gw: Pick<GatewayModule, 'gatewayFetch' | 'gatewayFetchReadonly' | 'gatewayFetchHmac'>,
  opts: { audience: MembersAudience },
) {
  const aiProject = (id: string) =>
    audience === 'adult' ? `adult-${createHash('sha256').update(id).digest('hex')}` : id

  const { audience } = opts
  // Leituras auxiliares do Início não podem reter a navegação por 60 segundos.
  const homeReadOptions = audience === 'kids' ? { timeoutMs: 1500 } : {}
  /** A vitrine do curso: a do app, ou a do curso para pais (sem `?audience=`, o Members decide). */
  const courseAudienceQuery = (options?: CourseReadOptions) =>
    audience === 'adult' && !options?.parents ? { query: { audience } } : undefined
  async function adultAiReply<T>(
    request: Promise<GatewayResponse<T>>,
  ): Promise<GatewayResponse<T>> {
    const result = await request
    if (
      audience === 'adult' &&
      result.status === 200 &&
      (!result.body ||
        typeof result.body !== 'object' ||
        !('audience' in result.body) ||
        result.body.audience !== 'adult')
    )
      return { status: 503, body: result.body }
    return result
  }

  // Dedup por request (React cache) — chave é o BOOLEANO `withRanking` (um objeto
  // literal teria referência diferente por chamada → não deduparia). layout + home/
  // perfil pedem no mesmo render. Request-scoped (não cruza requests/usuários).
  const gamificationReadonlyCached = cache(
    (withRanking: boolean, purpose?: 'required'): Promise<GatewayResponse<GamificationMeView>> =>
      gw.gatewayFetchReadonly('/members/gamification/me', {
        ...(purpose === 'required' && audience === 'kids' ? { timeoutMs: 5000 } : homeReadOptions),
        query: { audience, ...(withRanking ? { ranking: 'true' } : {}) },
      }),
  )
  // Tempo de uso de hoje (o layout do Kids pergunta se o limite dos pais chegou). Request-scoped.
  const usageTodayReadonlyCached = cache(
    (): Promise<GatewayResponse<import('@sistemazero/core/usage-time').UsageStatus>> =>
      gw.gatewayFetchReadonly('/members/usage/today'),
  )
  // Trilhas por faixa (U1): a página e o Início pedem no mesmo render. Request-scoped.
  // O Início pode dispensar o resumo. Aprender e Desafios não têm o que
  // mostrar sem as trilhas. Aguardar a mesma leitura, sem disparar outra ao vencer.
  const bandTracksReadonlyCached = cache(
    (purpose?: 'required'): Promise<GatewayResponse<unknown>> =>
      gw.gatewayFetchReadonly(
        '/members/band-tracks',
        purpose === 'required' && audience === 'kids' ? { timeoutMs: 5000 } : homeReadOptions,
      ),
  )
  const ageBandsReadonlyCached = cache(
    (): Promise<GatewayResponse<unknown>> => gw.gatewayFetchReadonly('/members/age-bands'),
  )
  const missionsReadonlyCached = cache(
    (): Promise<GatewayResponse<MissionsMeView>> =>
      gw.gatewayFetchReadonly('/members/gamification/missions/me', { query: { audience } }),
  )
  // Saldo de IA da CONTA. O `cache` é o que mata o custo do medidor "sempre
  // visível": layout + página + painel pedem no mesmo render e vai UMA ida.
  // ⚠️ SEM `?audience`: a quota é da conta e cruza as duas vitrines.
  const aiCreditsReadonlyCached = cache(
    (): Promise<GatewayResponse<AiCreditsView>> =>
      gw.gatewayFetchReadonly('/members/ai-usage/me', { query: { audience } }),
  )
  // Paleta do Estúdio livre montada pelo CURRÍCULO (bônus Kids: conclusão; demais:
  // conclusão + Mural). Rota à parte do `/gamification/me` de propósito: a lista pode ter
  // centenas de ids e o `me` é buscado em TODA página — aqui só o /estudio paga.
  const studioUnlocksReadonlyCached = cache(
    (source?: 'course'): Promise<GatewayResponse<StudioUnlocksView>> =>
      gw.gatewayFetchReadonly('/members/studio/unlocks', {
        ...homeReadOptions,
        query: { audience, ...(source ? { source } : {}) },
      }),
  )
  const studioAccessReadonlyCached = cache(
    (): Promise<GatewayResponse<ProductAccessView>> =>
      gw.gatewayFetchReadonly('/members/access', {
        query: { refs: STUDIO_ACCESS_REF, audience },
      }),
  )
  // O MENU do kids (em toda página, para não oferecer ferramenta travada) e a página de
  // cada ferramenta perguntam a mesma coisa no mesmo render: uma ida só. Sem o cache eram
  // DUAS idas a `/members/access` por render do /estudio.
  const creativeToolsAccessReadonlyCached = cache(
    (): Promise<GatewayResponse<ProductAccessView>> =>
      gw.gatewayFetchReadonly('/members/access', {
        ...homeReadOptions,
        query: {
          refs: `${STUDIO_ACCESS_REF},${PINTA_ACCESS_REF},${MOLDA_ACCESS_REF},${PENSA_ACCESS_REF}`,
          audience,
        },
      }),
  )
  // Quem pergunta pelo Molda e pelo Estúdio no mesmo render (a página /molda e o menu) faz uma
  // ida só.
  const moldaAccessReadonlyCached = cache(
    (): Promise<GatewayResponse<ProductAccessView>> =>
      gw.gatewayFetchReadonly('/members/access', {
        query: { refs: `${MOLDA_ACCESS_REF},${STUDIO_ACCESS_REF}`, audience },
      }),
  )
  const challengeReadonlyCached = cache(
    (): Promise<GatewayResponse<ChallengeMeView>> =>
      gw.gatewayFetchReadonly('/members/gamification/challenge', { query: { audience } }),
  )
  const leagueReadonlyCached = cache(
    (): Promise<GatewayResponse<LeagueMeView>> =>
      gw.gatewayFetchReadonly('/members/gamification/league/me', { query: { audience } }),
  )
  const rankingReadonlyCached = cache(
    (limit: number): Promise<GatewayResponse<RankingLeaderboardView>> =>
      gw.gatewayFetchReadonly('/members/gamification/ranking', {
        query: { audience, limit },
      }),
  )
  // Avatar do perfil ativo — dedup por request (layout busca o chrome; a página de
  // perfil também). Sem argumento → uma chave estável.
  const avatarReadonlyCached = cache(
    (): Promise<GatewayResponse<AvatarStateView>> =>
      gw.gatewayFetchReadonly('/members/avatar', { query: { audience } }),
  )
  const roomReadonlyCached = cache(
    (): Promise<GatewayResponse<RoomEditorView>> =>
      gw.gatewayFetchReadonly('/members/room', { query: { audience } }),
  )
  // Recados (conversas com o professor) — caixa de entrada + contador do sino.
  const teacherThreadsReadonlyCached = cache(
    (): Promise<
      GatewayResponse<{ threads: TeacherThreadSummaryView[]; nextCursor: string | null }>
    > => gw.gatewayFetchReadonly('/members/teacher-threads', { query: { audience } }),
  )
  const teacherThreadsUnreadReadonlyCached = cache(
    (): Promise<GatewayResponse<{ count: number }>> =>
      gw.gatewayFetchReadonly('/members/teacher-threads/unread-count', { query: { audience } }),
  )
  return {
    /** Coleção nativa: estudo do sujeito atual ou metadados explícitos de prévia da equipe. */
    listMyCourses(): Promise<GatewayResponse<NativeCourseCollectionView>> {
      return gw.gatewayFetch('/members/courses', { query: { audience } })
    },

    /** Catálogo "Todos os cursos" (published da vitrine + flag hasAccess do aluno). */
    listCatalog(): Promise<GatewayResponse<{ courses: CatalogCourseView[] }>> {
      return gw.gatewayFetch('/members/catalog', { query: { audience } })
    },

    /**
     * Trilhas por faixa (U1): as trilhas de quem está na sessão (oficiais, desafio, livres, para
     * todas as idades e para relembrar). A resposta passa pelo contrato do Core; falha = `null`.
     */
    async bandTracksReadonly(purpose?: 'required'): Promise<LearnerTracksView | null> {
      const result = await bandTracksReadonlyCached(purpose)
      if (result.status !== 200) return null
      const parsed = LearnerTracksViewSchema.safeParse(result.body)
      return parsed.success ? parsed.data : null
    },

    /** Uma trilha que aparece para quem está na sessão; `'not-found'` quando não aparece. */
    async bandTrackReadonly(id: string): Promise<LearnerTrackView | 'not-found' | null> {
      const result = await gw.gatewayFetchReadonly(`/members/band-tracks/${encodeURIComponent(id)}`)
      if (result.status === 404) return 'not-found'
      if (result.status !== 200) return null
      const parsed = LearnerTrackViewSchema.safeParse(result.body)
      return parsed.success ? parsed.data : null
    },

    /** As faixas como as telas mostram (nome e cor editáveis) e as áreas em uso. */
    async ageBandsReadonly(): Promise<AgeBandsCatalog | null> {
      const result = await ageBandsReadonlyCached()
      if (result.status !== 200) return null
      const parsed = AgeBandsCatalogSchema.safeParse(result.body)
      return parsed.success ? parsed.data : null
    },

    /**
     * Coleção para pais na sessão própria do responsável; Members qualifica identidade e acesso.
     * A prévia de equipe é discriminada e não contém progresso ou matrícula.
     */
    listParentCourses(): Promise<GatewayResponse<NativeCourseCollectionView>> {
      // Curso para pais é sempre do catálogo Kids (`learner: parents`), também lido pelo Família.
      return gw.gatewayFetch('/members/courses', {
        query: { audience: 'kids', learner: 'parents' },
      })
    },

    /** Todos os cursos para pais publicados, com `hasAccess` da conta (os fechados também). */
    listParentCatalog(): Promise<GatewayResponse<{ courses: CatalogCourseView[] }>> {
      return gw.gatewayFetch('/members/catalog', {
        query: { audience: 'kids', learner: 'parents' },
      })
    },

    /**
     * A oferta de venda de um curso (`salesOfferRef`, 25/11/2026), lida do catálogo para o preço,
     * o prazo e a garantia do cartão. `null` quando não existe, não está à venda ou é de outro
     * público: o cartão fica sem compra, nunca com preço inventado. Server Component.
     */
    async getSaleOfferReadonly(
      ref: string,
      /** O público do PRODUTO; o Família lê a oferta do curso para pais, que é do Kids (#32). */
      productAudience: 'kids' | 'adult' = audience,
    ): Promise<CommerceCatalogOffer | null> {
      if (!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,139}$/.test(ref)) return null
      const found = await gw
        .gatewayFetchReadonly(`/catalog/offers/${encodeURIComponent(ref)}`)
        .catch(() => null)
      const parsed = CommerceCatalogOfferSchema.safeParse(found?.body)
      if (
        found?.status !== 200 ||
        !parsed.success ||
        !parsed.data.isAvailable ||
        parsed.data.product.audience !== productAudience
      )
        return null
      // A MESMA régua do mini checkout (origem `offer`): o cartão só mostra preço e compra quando
      // a compra vai abrir. Catálogo fora ao conferir: sem compra (nunca preço que não vende).
      const sellable = await pageSellableStatus(parsed.data, (sku) =>
        gw.gatewayFetchReadonly(`/catalog/products/by-sku/${encodeURIComponent(sku)}`),
      )
      return sellable === 'sellable' ? parsed.data : null
    },

    /**
     * "Esta conta tem acesso ao Estúdio Completo?" — Server Component (sem refresh de
     * cookie), p/ gatear a página /estudio antes de carregar o editor pesado.
     */
    checkStudioAccessReadonly(): Promise<GatewayResponse<ProductAccessView>> {
      return studioAccessReadonlyCached()
    },
    checkStudioAccess(): Promise<GatewayResponse<ProductAccessView>> {
      return gw.gatewayFetch('/members/access', {
        query: { refs: STUDIO_ACCESS_REF, audience },
      })
    },
    /**
     * Posse do DESAFIO do mês (Clube dos Criadores + Estúdio Completo) NUMA ida —
     * Server Component. O card/checkbox do desafio só liga com as DUAS refs true
     * (o gate real do publish com a tag é o do hub).
     */
    checkChallengeAccessReadonly(): Promise<GatewayResponse<ProductAccessView>> {
      return gw.gatewayFetchReadonly('/members/access', {
        query: {
          refs: `${creatorCommunityAccessRef(CLUB_ACCESS_REF, audience)},${STUDIO_ACCESS_REF}`,
          audience,
        },
      })
    },
    /**
     * Teto de perfis (kids) da CONTA — a área dos pais usa p/ travar o "Adicionar" e
     * mostrar "X de Y". Server Component (sem refresh de cookie).
     */
    getProfileAllowanceReadonly(): Promise<GatewayResponse<{ maxProfiles: number }>> {
      return gw.gatewayFetchReadonly('/members/profile-allowance')
    },

    /**
     * Detalhe do curso (módulos + aulas + progresso). `parents: true` lê um curso para pais do
     * catálogo Kids na sessão adulta própria (o Família): vai sem `?audience=adult`, e o Members
     * só abre ali curso `learner: parents` (o resto da vitrine Kids continua recusado).
     */
    getMyCourse(
      slug: string,
      options?: CourseReadOptions,
    ): Promise<GatewayResponse<NativeCourseDetailView>> {
      return gw.gatewayFetch(`/members/courses/${enc(slug)}`, courseAudienceQuery(options))
    },
    getMyCourseReadonly(
      slug: string,
      options?: CourseReadOptions,
    ): Promise<GatewayResponse<NativeCourseDetailView>> {
      return gw.gatewayFetchReadonly(`/members/courses/${enc(slug)}`, courseAudienceQuery(options))
    },

    /** Conteúdo da aula (blocos + anexos). Busca por ID da aula (não slug). */
    getLesson(
      slug: string,
      lessonId: string,
      options?: CourseReadOptions,
    ): Promise<GatewayResponse<LessonDetailView>> {
      return gw.gatewayFetch(
        `/members/courses/${enc(slug)}/lessons/${enc(lessonId)}`,
        courseAudienceQuery(options),
      )
    },

    // ── "Como fazer" (biblioteca de ajuda): SÓ o publicado, qualquer conta ativa, sem progresso ──
    /** Coleções ativas com a contagem de tutoriais publicados (Server Component). */
    listHelpCollectionsReadonly(): Promise<GatewayResponse<{ collections: HelpCollectionView[] }>> {
      return gw.gatewayFetchReadonly(
        `/members/${audience === 'adult' ? 'adult/' : ''}help/collections`,
      )
    },
    /** A lista publicada, com o texto achatado para a busca no navegador (Server Component). */
    listHelpTutorialsReadonly(): Promise<GatewayResponse<{ tutorials: HelpTutorialEntry[] }>> {
      return gw.gatewayFetchReadonly(
        `/members/${audience === 'adult' ? 'adult/' : ''}help/tutorials`,
      )
    },
    /** Um tutorial publicado pelo slug (Server Component). 404 = não existe ou não está publicado. */
    getHelpTutorialReadonly(slug: string): Promise<GatewayResponse<HelpTutorialView>> {
      return gw.gatewayFetchReadonly(
        `/members/${audience === 'adult' ? 'adult/' : ''}help/tutorials/${enc(slug)}`,
      )
    },

    /**
     * Resolve a localização REAL de um anexo (matrícula garantida pelo members).
     * SÓ para a rota de download — a `storageRef` nunca deve chegar ao browser.
     */
    resolveAttachment(
      slug: string,
      lessonId: string,
      attachmentId: string,
    ): Promise<GatewayResponse<AttachmentDownloadView>> {
      return gw.gatewayFetch(
        `/members/courses/${enc(slug)}/lessons/${enc(lessonId)}/attachments/${enc(attachmentId)}/resolve`,
      )
    },

    /**
     * Evidência S2S: somente após a rota preparar uma entrega válida do arquivo. Revisão da A4: a
     * `session` (o app e os vínculos do token verificado) deixa o Members decidir onde o curso vale.
     */
    recordMaterialDownload(input: {
      actor: LearningCourseDeliveryActor
      readReceipt: import('@sistemazero/core/learning-identity').LearningOwnReadReceipt
      courseSlug: string
      lessonId: string
      attachmentId: string
      blockId: string
      itemId: string
      expectedRevision: string
      expectedStorageRefHash: string
      session?: import('./learning-course-delivery-session').LearningCourseDeliveryContext
    }): Promise<GatewayResponse<{ required: boolean }>> {
      return gw.gatewayFetchHmac('/members/internal/material-downloads', {
        method: 'POST',
        body: {
          ...input,
          requesterAccountId:
            input.actor.kind === 'learner_profile'
              ? input.actor.actor.userId
              : input.actor.accountId,
        },
      })
    },

    /**
     * Resolve a localização REAL do PDF do bloco e-book (matrícula garantida pelo
     * members). SÓ para a rota do livro 3D — a `storageRef` nunca chega ao browser.
     */
    resolveEbook(
      slug: string,
      lessonId: string,
      blockId: string,
    ): Promise<GatewayResponse<EbookDownloadView>> {
      return gw.gatewayFetch(
        `/members/courses/${enc(slug)}/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/ebook/resolve`,
      )
    },

    /**
     * Marca a aula como concluída (idempotente no members). A resposta traz o
     * progresso + `gamification` (delta de XP/streak/badges — a UI celebra sem
     * round-trip).
     */
    markLessonComplete(lessonId: string): Promise<GatewayResponse<LessonCompleteResult>> {
      return gw.gatewayFetch(`/members/lessons/${enc(lessonId)}/complete`, { method: 'POST' })
    },

    /**
     * Perfil de gamificação do aluno NA VITRINE deste app (XP/streak/badges e
     * ranking são SEGREGADOS por audiência — kids e adult não se misturam) —
     * Route Handlers. `withRanking` inclui a colocação no ranking de XP
     * (cálculo extra — só a página de perfil pede).
     */
    getGamification(opts?: {
      withRanking?: boolean
    }): Promise<GatewayResponse<GamificationMeView>> {
      return gw.gatewayFetch('/members/gamification/me', {
        query: { audience, ...(opts?.withRanking ? { ranking: 'true' } : {}) },
      })
    },

    /**
     * Perfil de gamificação SEM refresh/escrita de cookie — o seguro em Server
     * Components (layout/home/perfil). 401 → caller esconde o widget (best-effort,
     * mesmo padrão do `getMeReadonly`).
     */
    getGamificationReadonly(opts?: {
      withRanking?: boolean
      /** O Meu Computador precisa da faixa para abrir e sincronizar o disco. */
      purpose?: 'required'
    }): Promise<GatewayResponse<GamificationMeView>> {
      return gamificationReadonlyCached(opts?.withRanking ?? false, opts?.purpose)
    },

    /**
     * União de blocos de curso/faixa para o Estúdio livre — Server Component.
     * A leitura `source: 'course'` é exclusiva da celebração dos ganhos de curso;
     * a paleta e a lista de instalação continuam usando a união completa.
     */
    getStudioUnlocksReadonly(options?: {
      source: 'course'
    }): Promise<GatewayResponse<StudioUnlocksView>> {
      return studioUnlocksReadonlyCached(options?.source)
    },

    /**
     * Os mesmos blocos conquistados, para Route Handlers: renova a sessão como as outras
     * leituras da rota, e por isso pode correr EM PARALELO com elas (o refresh é single-flight).
     */
    getStudioUnlocks(): Promise<GatewayResponse<StudioUnlocksView>> {
      return gw.gatewayFetch('/members/studio/unlocks', { query: { audience } })
    },

    /** Desafio do MÊS (game jam): tema global + `entered` — Server Component. */
    getChallengeReadonly(): Promise<GatewayResponse<ChallengeMeView>> {
      return challengeReadonlyCached()
    },

    // ── Missões + proteção de sequência ──────────────────────────────────────
    /** Missões do aluno (diárias/semanais) — Server Component (sem refresh). */
    getMissionsReadonly(): Promise<GatewayResponse<MissionsMeView>> {
      return missionsReadonlyCached()
    },
    /** Missões — Route Handler (com refresh). */
    getMissions(): Promise<GatewayResponse<MissionsMeView>> {
      return gw.gatewayFetch('/members/gamification/missions/me', { query: { audience } })
    },
    /** Liga semanal do aluno (board + tier) — Server Component (sem refresh). */
    getLeagueReadonly(): Promise<GatewayResponse<LeagueMeView>> {
      return leagueReadonlyCached()
    },
    /** O resumo da última rodada dos casos de teste de um projeto (Arquiteto). */
    saveStudentTestRun(
      body: import('@sistemazero/core/studio/student-test-runs').StudentTestRunInput,
    ): Promise<GatewayResponse<{ saved: boolean }>> {
      return gw.gatewayFetch('/members/studio/student-test-runs', { method: 'PUT', body })
    },
    /** O último resultado dos testes de um projeto (o resumo no envio). */
    getStudentTestRun(projectId: string): Promise<
      GatewayResponse<{
        run: import('@sistemazero/core/studio/student-test-runs').StudentTestRunView | null
      }>
    > {
      return gw.gatewayFetch(
        `/members/studio/student-test-runs/projects/${encodeURIComponent(projectId)}`,
      )
    },
    /** Os projetos com teste falhando nos últimos dias ("Para retomar"), sem refresh. */
    getFailingStudentTestRunsReadonly(): Promise<
      GatewayResponse<import('@sistemazero/core/studio/student-test-runs').StudentTestRunView[]>
    > {
      return gw.gatewayFetchReadonly('/members/studio/student-test-runs/failing', {
        timeoutMs: 1500,
      })
    },
    /** "Nossa turma": a turma da oficina ao vivo e os colegas (Route Handler, com refresh). */
    getMyClass(): Promise<GatewayResponse<MyClassView>> {
      return gw.gatewayFetch('/members/live/my-class')
    },
    /** "Nossa turma" para Server Components (sem refresh). */
    getMyClassReadonly(): Promise<GatewayResponse<MyClassView>> {
      return gw.gatewayFetchReadonly('/members/live/my-class', { timeoutMs: 1500 })
    },
    /** Liga semanal — Route Handler (com refresh): a posição na festa do fim da aula. */
    getLeague(): Promise<GatewayResponse<LeagueMeView>> {
      return gw.gatewayFetch('/members/gamification/league/me', { query: { audience } })
    },
    /** Primeira página do ranking geral — segura em Server Components. */
    getRankingReadonly(opts: { limit: number }): Promise<GatewayResponse<RankingLeaderboardView>> {
      return rankingReadonlyCached(opts.limit)
    },
    /** Página do ranking geral para o Route Handler de paginação. */
    getRanking(opts: {
      limit: number
      cursor?: string
    }): Promise<GatewayResponse<RankingLeaderboardView>> {
      return gw.gatewayFetch('/members/gamification/ranking', {
        query: { audience, limit: opts.limit, cursor: opts.cursor },
      })
    },
    /** Resgata o prêmio de uma missão concluída (idempotente). */
    claimMission(slug: string): Promise<GatewayResponse<MissionClaimResult>> {
      return gw.gatewayFetch(`/members/gamification/missions/${enc(slug)}/claim`, {
        method: 'POST',
        query: { audience },
      })
    },
    /**
     * Abre o BAÚ de fim de unidade e paga o prêmio. O members revalida que TODAS as
     * aulas publicadas da unidade estão concluídas; o ledger dedupa o clique repetido.
     */
    claimUnitChest(
      courseSlug: string,
      moduleId: string,
    ): Promise<GatewayResponse<GamificationDelta | null>> {
      return gw.gatewayFetch(
        `/members/courses/${enc(courseSlug)}/units/${enc(moduleId)}/chest/claim`,
        { method: 'POST' },
      )
    },
    /**
     * Marco B (B5): o baú no fim de uma unidade da trilha (o members confere a unidade feita, abre
     * os baús dos módulos dos cursos dela e o ledger dedupa). Na "Unidade 1" implícita, `unitId`
     * é o id da trilha.
     */
    claimTrackUnitChest(
      trackId: string,
      unitId: string,
    ): Promise<GatewayResponse<GamificationDelta | null>> {
      return gw.gatewayFetch(
        `/members/band-tracks/${enc(trackId)}/units/${enc(unitId)}/chest/claim`,
        { method: 'POST' },
      )
    },
    /**
     * Registra o REMIX de um jogo do Mural ("Fazer a minha versão") — marco da missão
     * gated por estudio-completo. O members valida posse + playId no hub + não-self.
     */
    recordStudioRemix(playId: string): Promise<GatewayResponse<{ recorded: boolean }>> {
      return gw.gatewayFetch('/members/gamification/remix', {
        method: 'POST',
        query: { audience },
        body: { playId },
      })
    },
    /**
     * Registra o XP DIÁRIO de CRIAR no Estúdio ("criou hoje" → segura o foguinho de quem
     * já terminou os cursos). Sem corpo: o members exige só posse do Estúdio + deduplica
     * 1×/dia. Best-effort do cliente (dispara no autosave do editor).
     */
    recordStudioActivityDay(): Promise<GatewayResponse<{ recorded: boolean }>> {
      return gw.gatewayFetch('/members/gamification/activity', {
        method: 'POST',
        query: { audience },
      })
    },
    /** Agenda/limpa as férias (pausa a sequência sem culpa). */
    setVacation(from: string | null, to: string | null): Promise<GatewayResponse<VacationResult>> {
      return gw.gatewayFetch('/members/gamification/vacation', {
        method: 'PUT',
        query: { audience },
        body: { from, to },
      })
    },

    /** Estado do avatar do perfil (equipado + catálogo + saldo) — Route Handler. */
    getAvatar(): Promise<GatewayResponse<AvatarStateView>> {
      return gw.gatewayFetch('/members/avatar', { query: { audience } })
    },

    /** Avatar SEM refresh de cookie — Server Components (loadChrome/perfil). */
    getAvatarReadonly(): Promise<GatewayResponse<AvatarStateView>> {
      return avatarReadonlyCached()
    },

    /** Compra uma peça paga do avatar com moedas (idempotente; sem saldo → 402). */
    buyAvatarPart(partId: string): Promise<GatewayResponse<AvatarPurchaseResult>> {
      return gw.gatewayFetch(`/members/avatar/parts/${enc(partId)}/buy`, {
        method: 'POST',
        query: { audience },
      })
    },

    /** Salva a config equipada do avatar (estrito no members: peça grátis OU possuída). */
    equipAvatar(config: AvatarConfigInput): Promise<GatewayResponse<AvatarEquipResult>> {
      return gw.gatewayFetch('/members/avatar', {
        method: 'PUT',
        query: { audience },
        body: config,
      })
    },

    /** Salva a URL do snapshot (foto) do avatar 3D (`PUT /members/avatar/photo`). */
    setAvatarPhoto(photoUrl: string): Promise<GatewayResponse<{ photoUrl: string }>> {
      return gw.gatewayFetch('/members/avatar/photo', {
        method: 'PUT',
        query: { audience },
        body: { photoUrl },
      })
    },

    /**
     * Dado de jogo do perfil PÚBLICO de OUTRA criança (xp/ranking/conquistas/avatar/
     * quarto). Peer-viewable; o BFF junta com a identidade do auth. SEM refresh (SC).
     */
    getAdultProfileReadonly(): Promise<GatewayResponse<AdultProfilePreferences>> {
      return gw.gatewayFetchReadonly('/members/adult/profile')
    },
    getAdultPublicIdentities(ids: string[]): Promise<
      GatewayResponse<{
        identities: {
          userId: string
          nickname: string | null
          photoUrl?: string
        }[]
      }>
    > {
      return gw.gatewayFetch('/members/adult/profiles/public-identities', {
        query: { ids: ids.join(',') },
      })
    },
    getPublicProfile(profileId: string): Promise<GatewayResponse<PublicProfileGameView>> {
      return gw.gatewayFetchReadonly(`/members/profiles/${enc(profileId)}/public`, {
        query: { audience },
      })
    },

    /**
     * Avatar (foto) + NÍVEL (aura) de VÁRIOS perfis numa ida — o BFF do Clube/Mural
     * pinta rosto+aura de cada autor de tópico/comentário sem N+1. Peer-viewable (como
     * o perfil público); só dado de jogo, nunca PII. Lista vazia → não chama.
     */
    listAvatarsByProfileIds(ids: string[]): Promise<GatewayResponse<AvatarsBatchView>> {
      return gw.gatewayFetch('/members/avatars', { query: { ids: ids.join(','), audience } })
    },
    /**
     * Variante SEM refresh/escrita de cookie — Server Components (a grade `/perfis`
     * do kids pinta os rostinhos com o SNAPSHOT do avatar 3D, decisão 24/07: a cara
     * da criança vem exclusivamente do avatar, nunca de foto enviada).
     */
    listAvatarsByProfileIdsReadonly(ids: string[]): Promise<GatewayResponse<AvatarsBatchView>> {
      return gw.gatewayFetchReadonly('/members/avatars', {
        query: { ids: ids.join(','), audience },
      })
    },

    /**
     * A foto do avatar de cada CRIANÇA da família, sempre na vitrine Kids: a área dos pais do
     * Família (vitrine adulta) mostra os perfis dos filhos, e na vitrine adulta o members só
     * devolve a foto da própria conta.
     */
    listChildAvatarsReadonly(ids: string[]): Promise<GatewayResponse<AvatarsBatchView>> {
      return gw.gatewayFetchReadonly('/members/avatars', {
        query: { ids: ids.join(','), audience: 'kids' },
      })
    },

    // ── Quarto virtual ──────────────────────────────────────────────────────
    /** Estado do quarto (montado + catálogo + saldo) — editor/lojinha client-side. */
    getRoom(): Promise<GatewayResponse<RoomEditorView>> {
      return gw.gatewayFetch('/members/room', { query: { audience } })
    },
    /** Quarto SEM refresh de cookie — Server Components (página do quarto). */
    getRoomReadonly(): Promise<GatewayResponse<RoomEditorView>> {
      return roomReadonlyCached()
    },
    /** Salva o quarto montado (o members canonicaliza contra o inventário). */
    saveRoom(state: RoomStateView): Promise<GatewayResponse<RoomStateView>> {
      return gw.gatewayFetch('/members/room', { method: 'PUT', query: { audience }, body: state })
    },
    /** Compra um item/tema pago do quarto com moedas (idempotente; sem saldo → 402). */
    buyRoomItem(itemId: string): Promise<GatewayResponse<RoomBuyResult>> {
      return gw.gatewayFetch(`/members/room/items/${enc(itemId)}/buy`, {
        method: 'POST',
        query: { audience },
      })
    },

    // ── Pensa (planejamento guiado — metodologia ZERO) ──────────────────────
    /**
     * "Esta conta tem acesso ao Pensa?" — Server Component (sem refresh de cookie),
     * p/ gatear a página /pensa antes de carregar o app (espelha o Estúdio Completo).
     */
    checkPensaAccessReadonly(): Promise<GatewayResponse<ProductAccessView>> {
      return gw.gatewayFetchReadonly('/members/access', {
        query: { refs: PENSA_ACCESS_REF, audience },
      })
    },

    // ── Pinta (editor de assets de jogos) ───────────────────────────────────
    /**
     * "Esta conta tem acesso ao Pinta?" — Server Component (sem refresh de
     * cookie), p/ gatear a página /pinta. Pede DUAS refs numa ida: a segunda
     * (`estudio-completo`) alimenta o `studioOwned` do adapter (só muda a copy
     * do sucesso da ponte "Usar no Estúdio").
     */
    checkPintaAccessReadonly(): Promise<GatewayResponse<ProductAccessView>> {
      return gw.gatewayFetchReadonly('/members/access', {
        query: { refs: `${PINTA_ACCESS_REF},${STUDIO_ACCESS_REF}`, audience },
      })
    },

    // ── Molda (oficina 3D: modelos, texturas e céus) ────────────────────────
    /**
     * "Esta conta tem acesso ao Molda?" — Server Component (sem refresh de
     * cookie), p/ gatear a página /molda. Mesmo molde do Pinta: a segunda ref
     * (`estudio-completo`) alimenta o `studioOwned` do adapter (atalho e dica do
     * "Trazer do Molda" na galeria). Deduplicada por request.
     */
    checkMoldaAccessReadonly(): Promise<GatewayResponse<ProductAccessView>> {
      return moldaAccessReadonlyCached()
    },
    /**
     * Molda Cenários (a oficina de cenários 3D): está aberta para esta pessoa? Quem decide é o
     * members (`CENARIOS_MODO`: desligado, só a equipe, uma lista de contas ou todos). RSC-safe.
     */
    checkCenariosAccessReadonly(): Promise<GatewayResponse<{ aberto: boolean }>> {
      return gw.gatewayFetchReadonly('/members/cenarios/acesso')
    },
    /**
     * As TRÊS ferramentas de criação numa ida só, para a página /estudio decidir de
     * uma vez o gate (`estudio-completo`) e as bibliotecas "Trazer do Pinta" /
     * "Trazer do Molda" (produtos vendidos à parte: só com a posse de cada um).
     */
    checkCreativeToolsAccessReadonly(): Promise<GatewayResponse<ProductAccessView>> {
      return creativeToolsAccessReadonlyCached()
    },
    ...createPensaClient(gw, audience),
    ...createPensaReadonlyClient(gw, audience),
    /**
     * Consome 1 crédito de IA da CONTA (quota diária + mensal, keyada no members
     * pelos headers confiáveis — irmãos da mesma conta kids dividem o teto).
     * Chamado ANTES de cada ida ao serviço de IA (Pensa chat/sínteses, describe do
     * Mural). Recusa é DOMÍNIO (200 + `allowed:false`), não erro de transporte.
     */
    aiUsageConsume(feature: string): Promise<GatewayResponse<AiUsageConsumeView>> {
      return gw.gatewayFetch('/members/ai-usage/consume', {
        method: 'POST',
        query: { audience },
        body: { feature },
      })
    },
    /**
     * Quanto AINDA resta da ajuda de IA da conta — NÃO consome crédito. Alimenta
     * o medidor da criança e o painel do mês na área dos pais.
     */
    getAiCredits(): Promise<GatewayResponse<AiCreditsView>> {
      return gw.gatewayFetch('/members/ai-usage/me', { query: { audience } })
    },
    /** Idem, sem refresh/escrita de cookie — o seguro em Server Component. */
    getAiCreditsReadonly(): Promise<GatewayResponse<AiCreditsView>> {
      return aiCreditsReadonlyCached()
    },
    zappyHistory(
      projectId: string,
      before?: string,
    ): Promise<GatewayResponse<ZappyHistoryPageView>> {
      return gw.gatewayFetch('/members/zappy/history', {
        query: { projectId: aiProject(projectId), before, audience },
      })
    },
    studioAiAccount(
      actor: { accountId: string; userId: string; parent: true },
      action:
        | { operation: 'view' | 'disconnect' }
        | { operation: 'start'; binding: string; callbackUrl: string }
        | { operation: 'complete'; binding: string; state: string; code: string }
        | { operation: 'policy'; policy: StudioAiPolicyInput },
    ): Promise<GatewayResponse<{ account?: StudioAiAccountView; url?: string }>> {
      return gw.gatewayFetchHmac('/members/internal/studio-ai/account', {
        method: 'POST',
        body: { actor, action },
      })
    },
    async studioAiUsage(
      actor: import('@sistemazero/core/ai-credits').StudioAiActor,
      action: import('@sistemazero/core/ai-credits').StudioAiUsageAction | { operation: 'costs' },
    ): Promise<
      GatewayResponse<{
        reservation?: import('@sistemazero/core/ai-credits').StudioAiReservation
        dispatch?: { source: 'platform' | 'openrouter'; apiKey: string | null }
        costs?: import('@sistemazero/core/ai-credits').StudioAiCostView
        ok?: boolean
      }>
    > {
      const signedActor = actor.audience
        ? actor
        : audience === 'adult'
          ? { ...actor, audience: 'adult' as const }
          : actor
      if (
        signedActor.audience === 'adult' &&
        (action.operation === 'reserve' || action.operation === 'dispatch')
      ) {
        const protocol = await adultAiReply(
          gw.gatewayFetchHmac('/members/internal/studio-ai/usage', {
            method: 'POST',
            body: { actor: signedActor, action: { operation: 'costs' } },
          }),
        )
        if (protocol.status !== 200) return { status: protocol.status, body: {} }
      }
      const read = gw.gatewayFetchHmac<{
        audience?: 'adult'
        reservation?: import('@sistemazero/core/ai-credits').StudioAiReservation
        dispatch?: { source: 'platform' | 'openrouter'; apiKey: string | null }
        costs?: import('@sistemazero/core/ai-credits').StudioAiCostView
        ok?: boolean
      }>('/members/internal/studio-ai/usage', {
        method: 'POST',
        body: {
          actor: actor.audience
            ? actor
            : audience === 'adult'
              ? { ...actor, audience: 'adult' }
              : actor,
          action,
        },
      })
      return (actor.audience ?? audience) === 'adult' &&
        (action.operation === 'reserve' ||
          action.operation === 'dispatch' ||
          action.operation === 'costs')
        ? adultAiReply(read)
        : read
    },
    async studioBuilder(
      actor: import('@sistemazero/core/ai-credits').StudioAiActor,
      command: import('@sistemazero/core/studio').StudioProBuilderCommand,
      signal?: AbortSignal,
    ): Promise<
      GatewayResponse<{ state: import('@sistemazero/core/studio').StudioProBuilderClaim | null }>
    > {
      if (audience === 'adult' && command.operation !== 'get') {
        const protocol = await adultAiReply(
          gw.gatewayFetchHmac('/members/internal/studio-ai/builder/availability?audience=adult', {
            method: 'POST',
            body: {},
            signal,
          }),
        )
        if (protocol.status !== 200) return { status: protocol.status, body: { state: null } }
      }
      return adultAiReply(
        gw.gatewayFetchHmac('/members/internal/studio-ai/builder', {
          method: 'POST',
          body: { actor: audience === 'adult' ? { ...actor, audience: 'adult' } : actor, command },
          signal,
        }),
      )
    },
    studioBuilderCleanup(): Promise<GatewayResponse<{ deleted: number }>> {
      return gw.gatewayFetchHmac('/members/internal/studio-ai/builder/cleanup', {
        method: 'POST',
        body: {},
      })
    },
    studioBuilderAvailability(): Promise<GatewayResponse<{ available: boolean }>> {
      return adultAiReply(
        gw.gatewayFetchHmac(
          `/members/internal/studio-ai/builder/availability${audience === 'adult' ? '?audience=adult' : ''}`,
          { method: 'POST', body: {} },
        ),
      )
    },
    studioBuilderHistory(
      actor: import('@sistemazero/core/ai-credits').StudioAiActor,
      query: { projectId: string; before?: string },
    ): Promise<GatewayResponse<{ page: import('@sistemazero/core/studio').StudioProBuilderPage }>> {
      return adultAiReply(
        gw.gatewayFetchHmac('/members/internal/studio-ai/builder/history', {
          method: 'POST',
          body: { actor: audience === 'adult' ? { ...actor, audience: 'adult' } : actor, query },
        }),
      )
    },
    studioAiReconcile(
      action:
        | { operation: 'claim' }
        | { operation: 'release'; runId: string; attempt: number; claimId: string },
    ): Promise<
      GatewayResponse<{
        jobs?: Array<{
          actor: import('@sistemazero/core/ai-credits').StudioAiActor
          runId: string
          attempt: number
          claimId: string
          generationId: string
          source: 'platform' | 'openrouter'
          apiKey: string | null
        }>
        ok?: boolean
      }>
    > {
      return gw.gatewayFetchHmac('/members/internal/studio-ai/reconcile', {
        method: 'POST',
        body: action,
      })
    },
    zappyDeleteHistory(projectId: string): Promise<GatewayResponse<{ ok: boolean }>> {
      return gw.gatewayFetch('/members/zappy/history', {
        method: 'DELETE',
        query: { projectId: aiProject(projectId), audience },
      })
    },
    zappyReserveQuestion(body: {
      programmingLanguage?: 'javascript' | 'python'
      actor: { userId: string; accountId: string; privileged: boolean }
      projectId: string
      clientMessageId: string
      question: string
    }): Promise<
      GatewayResponse<{
        created: boolean
        questionId?: string
        response?: ZappyStoredResponseView
        rateLimited?: boolean
        /** Últimos turnos da conversa (≤6, cronológico) — memória do tutor. */
        recentMessages?: Array<{
          programmingLanguage?: 'javascript' | 'python'
          role: 'user' | 'assistant'
          text: string
          kind?: 'classic' | 'pro'
        }>
      }>
    > {
      return gw.gatewayFetchHmac('/members/internal/zappy/questions', {
        method: 'POST',
        body:
          audience === 'adult'
            ? {
                ...body,
                actor: { ...body.actor, audience: 'adult' },
                projectId: aiProject(body.projectId),
              }
            : body,
      })
    },
    zappyCompleteQuestion(
      questionId: string,
      body: {
        actor: { userId: string; accountId: string; privileged: boolean }
        projectId: string
        latencyMs: number
        response: ZappyStoredResponseView
        outcome?: 'normal' | 'refusal' | 'needs-context' | 'quota' | 'error' | 'rejected'
        /** Motivo da reprova da validação (auditoria; nunca volta à criança). */
        rejection?: string
      },
    ): Promise<GatewayResponse<ZappyStoredResponseView>> {
      return gw.gatewayFetchHmac(`/members/internal/zappy/questions/${enc(questionId)}/response`, {
        method: 'PUT',
        body:
          audience === 'adult'
            ? {
                ...body,
                actor: { ...body.actor, audience: 'adult' },
                projectId: aiProject(body.projectId),
              }
            : body,
      })
    },
    zappyFeedback(body: {
      projectId: string
      responseId: string
      useful: boolean
    }): Promise<GatewayResponse<{ ok: boolean }>> {
      return gw.gatewayFetch('/members/zappy/feedback', {
        method: 'POST',
        query: { audience },
        body: { ...body, projectId: aiProject(body.projectId) },
      })
    },
    zappyKnowledgeSearch(
      query: string,
      limit = 5,
    ): Promise<GatewayResponse<{ hits: ZappyKnowledgeHitView[] }>> {
      return gw.gatewayFetch('/members/zappy/knowledge/search', {
        method: 'POST',
        query: { audience },
        body: { query, limit },
      })
    },

    /** Relatório por perfil sob read_progress atual; sessão parental própria, sem posse financeira. */
    getChildrenStats(
      profileIds: string[],
    ): Promise<GatewayResponse<{ children: ParentDashboard[]; pendingProfileIds?: string[] }>> {
      return gw.gatewayFetch('/members/parents/children-stats', {
        // A experiência dos pais é adulta; os dados acompanhados são sempre das crianças.
        query: { audience: 'kids', profileIds: profileIds.join(',') },
      })
    },

    /**
     * Mesa da família (15/12/2026): só a faixa de cada criança, para a moldura do Família. Leitura
     * de Server Component (sem refresh nem cookie); a mesma régua `read_progress` do resumo.
     */
    getChildBandsReadonly(profileIds: string[]): Promise<GatewayResponse<unknown>> {
      return gw.gatewayFetchReadonly('/members/parents/children-bands', {
        query: { profileIds: profileIds.join(',') },
        signal: AbortSignal.timeout(2500),
      })
    },

    /** Preferência do report SEMANAL dos pais (opt-out) — atrás do portão de senha. */
    getParentReportPrefs(): Promise<GatewayResponse<ParentReportPrefsView>> {
      return gw.gatewayFetch('/members/parents/report-prefs')
    },

    /**
     * Embaixador do presente (auto-cadastro). No Kids, atrás do portão dos pais; no adulto, só a
     * sessão da própria conta (`familia/src/server/own-account.ts`).
     */
    getAmbassadorEnrollment(): Promise<GatewayResponse<AmbassadorEnrollmentView>> {
      return gw.gatewayFetch('/referrals/me/ambassador')
    },
    /** Leitura para Server Component (Meu perfil do adulto): sem refresh nem escrita de cookie. */
    getAmbassadorEnrollmentReadonly(): Promise<GatewayResponse<AmbassadorEnrollmentView>> {
      return gw.gatewayFetchReadonly('/referrals/me/ambassador')
    },
    enrollAmbassador(): Promise<GatewayResponse<AmbassadorEnrollmentView>> {
      return gw.gatewayFetch('/referrals/me/ambassador', { method: 'POST', body: {} })
    },
    /** Tempo de uso de um filho para os pais (aba Limites): hoje e os últimos 7 dias. */
    getChildUsage(
      profileId: string,
    ): Promise<GatewayResponse<{ usage: import('@sistemazero/core/usage-time').ChildUsageView }>> {
      return gw.gatewayFetch(`/members/parents/children/${encodeURIComponent(profileId)}/usage`)
    },
    /**
     * Batimento do tempo de uso da área da criança (lote 4 de Famílias e Escolas). Devolve se o
     * limite dos pais chegou.
     */
    usageHeartbeat(
      action: import('@sistemazero/core/usage-time').UsageBeatAction,
      tabId: string,
    ): Promise<GatewayResponse<import('@sistemazero/core/usage-time').UsageStatus>> {
      return gw.gatewayFetch('/members/usage/heartbeat', {
        method: 'POST',
        body: { action, tabId },
      })
    },
    /** O tempo de hoje e o limite, sem contar (Server Component: o layout da área da criança). */
    getUsageTodayReadonly(): Promise<
      GatewayResponse<import('@sistemazero/core/usage-time').UsageStatus>
    > {
      return usageTodayReadonlyCached()
    },
    /** Chaves dos pais de UM filho (aba Limites) — atrás do portão dos pais. */
    getChildControls(
      profileId: string,
    ): Promise<
      GatewayResponse<{ controls: import('@sistemazero/core/parent-controls').ParentControls }>
    > {
      return gw.gatewayFetch(`/members/parents/children/${encodeURIComponent(profileId)}/controls`)
    },
    setChildControls(
      profileId: string,
      patch: import('@sistemazero/core/parent-controls').ParentControlsPatch,
    ): Promise<
      GatewayResponse<{ controls: import('@sistemazero/core/parent-controls').ParentControls }>
    > {
      return gw.gatewayFetch(
        `/members/parents/children/${encodeURIComponent(profileId)}/controls`,
        {
          method: 'PUT',
          body: patch,
        },
      )
    },
    setParentReportPrefs(disabled: boolean): Promise<GatewayResponse<ParentReportPrefsView>> {
      return gw.gatewayFetch('/members/parents/report-prefs', {
        method: 'PUT',
        body: { disabled },
      })
    },

    /** Salva a posição de reprodução do vídeo (throttled no client). */
    saveVideoPosition(
      slug: string,
      lessonId: string,
      positionSeconds: number,
    ): Promise<GatewayResponse<unknown>> {
      return gw.gatewayFetch(`/members/courses/${enc(slug)}/lessons/${enc(lessonId)}/position`, {
        method: 'PUT',
        body: { positionSeconds },
      })
    },

    getCourseProgress(slug: string): Promise<GatewayResponse<CourseProgressView>> {
      return gw.gatewayFetch(`/members/courses/${enc(slug)}/progress`)
    },
    getCourseRating(slug: string): Promise<GatewayResponse<CourseRatingStateView>> {
      return gw.gatewayFetch(`/members/courses/${enc(slug)}/rating`)
    },

    /**
     * Salva a classificação do curso (upsert; 1 por aluno+curso). Cada passo do
     * fluxo de modais manda o estado ACUMULADO (a nota está sempre presente).
     */
    saveCourseRating(
      slug: string,
      body: {
        rating: number
        comment?: string | null
        feedbackAnswers?: CourseFeedbackAnswers | null
      },
    ): Promise<GatewayResponse<CourseRatingView>> {
      return gw.gatewayFetch(`/members/courses/${enc(slug)}/rating`, { method: 'PUT', body })
    },

    /**
     * Minha lista (proposta Família 1.8): marcador privado do aluno. Guardar não
     * matricula nem libera conteúdo; o members recusa suporte e prévia da equipe.
     * `...Readonly` é para Server Components (sem refresh de cookie).
     */
    listSavedCoursesReadonly(): Promise<GatewayResponse<{ courses: SavedCourseView[] }>> {
      return gw.gatewayFetchReadonly('/members/courses/saved')
    },
    listSavedCourses(): Promise<GatewayResponse<{ courses: SavedCourseView[] }>> {
      return gw.gatewayFetch('/members/courses/saved')
    },
    /** Idempotente: repetir devolve o primeiro `savedAt`. */
    saveCourse(slug: string): Promise<GatewayResponse<SaveCourseResponse>> {
      return gw.gatewayFetch(`/members/courses/${enc(slug)}/saved`, { method: 'PUT' })
    },
    /** Idempotente: tirar o que não estava guardado também responde `{saved:false}`. */
    unsaveCourse(slug: string): Promise<GatewayResponse<UnsaveCourseResponse>> {
      return gw.gatewayFetch(`/members/courses/${enc(slug)}/saved`, { method: 'DELETE' })
    },
    /**
     * O próximo passo do adulto num curso (redesenho do Família pelo perfil Realizador,
     * 12/12/2026): a frase de retomada. Só a conta adulta; texto vazio apaga.
     */
    getCourseNextStepReadonly(slug: string): Promise<GatewayResponse<CourseNextStepResponse>> {
      return gw.gatewayFetchReadonly(`/members/courses/${enc(slug)}/next-step`)
    },
    getCourseNextStep(slug: string): Promise<GatewayResponse<CourseNextStepResponse>> {
      return gw.gatewayFetch(`/members/courses/${enc(slug)}/next-step`)
    },
    getCourseTools(slug: string): Promise<GatewayResponse<ToolState>> {
      return gw.gatewayFetch(`/members/courses/${enc(slug)}/tools`)
    },
    putCourseTools(
      slug: string,
      body: ToolCommand | PlanCommand,
    ): Promise<GatewayResponse<ToolState | PlanView>> {
      return gw.gatewayFetch(`/members/courses/${enc(slug)}/tools`, { method: 'PUT', body })
    },
    putCourseNextStep(
      slug: string,
      body: PutCourseNextStepBody,
    ): Promise<GatewayResponse<CourseNextStepResponse>> {
      // A primeira validação converte texto vazio em null. No HTTP, o Members espera a
      // string vazia e valida novamente antes de remover a anotação.
      return gw.gatewayFetch(`/members/courses/${enc(slug)}/next-step`, {
        method: 'PUT',
        body: { ...body, text: body.text ?? '' },
      })
    },
    /**
     * Onde parei e ideia para casa (Mesa da família, lote 4): as anotações da conta adulta em todos
     * os cursos (o "Onde parei" do Seu percurso), as mais recentes primeiro.
     */
    listCourseNextStepsReadonly(): Promise<GatewayResponse<CourseNextStepsResponse>> {
      return gw.gatewayFetchReadonly('/members/courses/next-steps')
    },
    listCourseNextSteps(): Promise<GatewayResponse<CourseNextStepsResponse>> {
      return gw.gatewayFetch('/members/courses/next-steps')
    },
    /** "Marcar como feita" (`done: true`) e desfazer (`false`) da ideia para casa do curso. */
    markCourseIdeaDone(
      slug: string,
      body: MarkCourseIdeaDoneBody,
    ): Promise<GatewayResponse<CourseNextStepResponse>> {
      return gw.gatewayFetch(`/members/courses/${enc(slug)}/next-step/idea`, {
        method: 'PATCH',
        body,
      })
    },
    /**
     * A transcrição dos vídeos da aula (Mesa da família, lote 4): texto limpo em parágrafos, lido
     * sob demanda (não pesa na leitura da aula). Lista vazia = a aula não tem transcrição.
     */
    getLessonTranscripts(
      slug: string,
      lessonId: string,
      options?: CourseReadOptions,
    ): Promise<GatewayResponse<LessonTranscripts>> {
      return gw.gatewayFetch(
        `/members/courses/${enc(slug)}/lessons/${enc(lessonId)}/transcripts`,
        courseAudienceQuery(options),
      )
    },
    /** A dúvida sobre o curso inteiro (sem parte): vira conversa nos Recados, com o curso. */
    askCourseHelp(
      slug: string,
      body: CourseHelpRequest,
    ): Promise<GatewayResponse<CourseHelpReceipt>> {
      return gw.gatewayFetch(`/members/courses/${enc(slug)}/course-help`, { method: 'POST', body })
    },

    /** Submete o quiz (score no servidor; correções/gabarito só na resposta). */
    submitQuizAttempt(
      lessonId: string,
      blockId: string,
      answers: Record<string, string[]>,
      operationId: string,
      revision: string,
      questionId?: string,
    ): Promise<GatewayResponse<QuizAttemptResultView>> {
      return gw.gatewayFetch(
        `/members/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/quiz-attempts`,
        {
          method: 'POST',
          body: { operationId, revision, answers, ...(questionId ? { questionId } : {}) },
        },
      )
    },

    /** Entrega o projeto do Estúdio + resultados reportados pelo cliente (correção híbrida). */
    submitStudioProject(
      lessonId: string,
      blockId: string,
      project: unknown,
      results?: unknown,
      message?: string,
      fingerprint?: string,
      /** O recado veio da fala transcrita (o Admin mostra o chip "falado"). */
      messageSpoken?: boolean,
      signal?: AbortSignal,
    ): Promise<GatewayResponse<StudioSubmissionResultView>> {
      return gw.gatewayFetch(
        `/members/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/studio-submission`,
        {
          signal,
          method: 'POST',
          body: {
            project,
            ...(results === undefined ? {} : { results }),
            ...(message ? { message } : {}),
            ...(message && messageSpoken ? { messageSpoken: true } : {}),
            ...(fingerprint ? { fingerprint } : {}),
          },
        },
      )
    },

    /**
     * Projeto da aula contínua anterior (mesma cadeia) p/ semear o editor. `null`
     * quando é a 1ª da cadeia, o aluno não enviou ainda, ou o bloco é independente.
     */
    getStudioCarryover(
      lessonId: string,
      blockId: string,
    ): Promise<GatewayResponse<{ project: unknown | null }>> {
      return gw.gatewayFetch(
        `/members/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/studio-carryover`,
        { method: 'GET' },
      )
    },

    openLessonStudio(
      lessonId: string,
      blockId: string,
      input?: {
        confirm?: { baselineId: string; environment: unknown }
      },
    ): Promise<GatewayResponse<unknown>> {
      return gw.gatewayFetch(
        `/members/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/studio-context?audience=${audience}`,
        { method: 'POST', ...(input ? { body: input } : {}) },
      )
    },

    authorizeLessonRuntime(
      lessonId: string,
      blockId: string,
      input: StudioLessonRuntimeRequest,
    ): Promise<GatewayResponse<unknown>> {
      return gw.gatewayFetch(
        `/members/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/studio-runtime?audience=${audience}`,
        { method: 'POST', body: input },
      )
    },

    studioFreeOptions(options?: { signal?: AbortSignal }): Promise<GatewayResponse<unknown>> {
      return gw.gatewayFetch(`/members/studio/free-options?audience=${audience}`, {
        method: 'GET',
        signal: options?.signal,
      })
    },
    studioFreeOptionsReadonly(): Promise<GatewayResponse<unknown>> {
      return gw.gatewayFetchReadonly(`/members/studio/free-options?audience=${audience}`, {
        method: 'GET',
      })
    },
    authorizeFreeRuntime(
      input: StudioFreeRuntimeRequest,
      options?: { signal?: AbortSignal },
    ): Promise<GatewayResponse<unknown>> {
      return gw.gatewayFetch(`/members/studio/free-runtime?audience=${audience}`, {
        method: 'POST',
        body: input,
        signal: options?.signal,
      })
    },
    /**
     * "Meus testes" no Pro: os testes da criança no executor do "Verificar projeto" (um lote por
     * pedido, até 8 testes). O prazo é o do Verificar projeto (o members compila e abre o jogo).
     */
    studioStudentTests(
      input: { project: unknown; tests: unknown[] },
      options?: { signal?: AbortSignal },
    ): Promise<GatewayResponse<unknown>> {
      return gw.gatewayFetch(`/members/studio/student-tests?audience=${audience}`, {
        method: 'POST',
        body: input,
        signal: options?.signal,
        timeoutMs: 165_000,
      })
    },
    authorizePythonAnalysis(
      input: StudioPythonAnalysisAuthorization,
      options?: { signal?: AbortSignal },
    ): Promise<GatewayResponse<unknown>> {
      return gw.gatewayFetch(`/members/studio/python-analysis?audience=${audience}`, {
        method: 'POST',
        body: input,
        signal: options?.signal,
      })
    },
    authorizePublicRuntime(input: StudioPublicRuntimeRequest): Promise<GatewayResponse<unknown>> {
      return gw.gatewayFetchHmac('/members/internal/studio/public-runtime', {
        method: 'POST',
        body: input,
      })
    },
    /** MP-26: a regra comum de todo player hospedado do Mural (antes de entregar o que executa). */
    authorizeHostedPlay(input: HostedPlayRequest): Promise<GatewayResponse<unknown>> {
      return gw.gatewayFetchHmac('/members/internal/studio/hosted-play', {
        method: 'POST',
        body: input,
      })
    },
    /** MP-45: o ambiente Python do jogo da sala de quem entra (o BFF atesta o jogo da sala). */
    authorizeMultiplayerRoomRuntime(
      input: StudioMultiplayerRoomRuntimeRequest,
    ): Promise<GatewayResponse<unknown>> {
      return gw.gatewayFetchHmac('/members/internal/studio/multiplayer-room-runtime', {
        method: 'POST',
        body: input,
      })
    },

    /** Projeto que o aluno ENVIOU NESTE bloco (save na nuvem). `null` se nunca enviou. */
    getOwnStudioSubmission(
      lessonId: string,
      blockId: string,
    ): Promise<GatewayResponse<{ project: unknown | null }>> {
      return gw.gatewayFetch(
        `/members/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/studio-submission`,
        { method: 'GET' },
      )
    },

    /** Entrega o DESENHO do bloco de Pinta (com recado opcional ao professor). */
    submitPintaAsset(
      lessonId: string,
      blockId: string,
      asset: unknown,
      message?: string,
      fingerprint?: string,
      /** O recado veio da fala transcrita (o Admin mostra o chip "falado"). */
      messageSpoken?: boolean,
    ): Promise<GatewayResponse<PintaSubmissionResultView>> {
      return gw.gatewayFetch(
        `/members/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/pinta-submission`,
        {
          method: 'POST',
          body: {
            asset,
            ...(message ? { message } : {}),
            ...(message && messageSpoken ? { messageSpoken: true } : {}),
            ...(fingerprint ? { fingerprint } : {}),
          },
        },
      )
    },

    /** Desenho que a criança ENVIOU neste bloco. `null` se nunca enviou. */
    getOwnPintaSubmission(
      lessonId: string,
      blockId: string,
    ): Promise<GatewayResponse<OwnPintaSubmissionView>> {
      return gw.gatewayFetch(
        `/members/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/pinta-submission`,
        { method: 'GET' },
      )
    },

    /**
     * Desenho da aula contínua ANTERIOR (mesma cadeia) p/ semear o editor. `null` quando é a 1ª
     * da cadeia, a criança não enviou nada lá, ou o bloco é independente.
     */
    getPintaCarryover(
      lessonId: string,
      blockId: string,
    ): Promise<GatewayResponse<OwnPintaSubmissionView>> {
      return gw.gatewayFetch(
        `/members/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/pinta-carryover`,
        { method: 'GET' },
      )
    },

    getPintaModel(
      lessonId: string,
      blockId: string,
      signal?: AbortSignal,
    ): Promise<GatewayResponse<{ model: unknown }>> {
      return gw.gatewayFetch(
        `/members/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/pinta-model`,
        { method: 'GET', signal },
      )
    },

    /** Entrega o MODELO 3D do bloco de Molda (`sceneToJson`, com recado opcional). */
    submitMoldaModel(
      lessonId: string,
      blockId: string,
      scene: unknown,
      message?: string,
      fingerprint?: string,
      /** O recado veio da fala transcrita (o Admin mostra o chip "falado"). */
      messageSpoken?: boolean,
    ): Promise<GatewayResponse<MoldaSubmissionResultView>> {
      return gw.gatewayFetch(
        `/members/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/molda-submission`,
        {
          method: 'POST',
          body: {
            scene,
            ...(message ? { message } : {}),
            ...(message && messageSpoken ? { messageSpoken: true } : {}),
            ...(fingerprint ? { fingerprint } : {}),
          },
        },
      )
    },

    /** Modelo que a criança ENVIOU neste bloco de Molda. `null` se nunca enviou. */
    getOwnMoldaSubmission(
      lessonId: string,
      blockId: string,
    ): Promise<GatewayResponse<OwnMoldaSubmissionView>> {
      return gw.gatewayFetch(
        `/members/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/molda-submission`,
        { method: 'GET' },
      )
    },

    /** Os desenhos das vagas de arte que um bloco de Estúdio importa (a entrega do perfil). */
    getArtSlots(lessonId: string, blockId: string): Promise<GatewayResponse<ArtSlotsView>> {
      return gw.gatewayFetch(`/members/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/art-slots`, {
        method: 'GET',
      })
    },

    // ── "Guardado na sua conta": criações do Estúdio Completo/Pinta (índice; blob no R2) ──
    /** Índice do perfil: itens vivos confirmados e lápides para convergir exclusões. */
    listCreations(
      tool: CreationToolView,
      options: { cursor?: string; limit?: number } = {},
    ): Promise<
      GatewayResponse<{
        audience?: 'adult'
        items: CreationIndexView[]
        nextCursor?: string | null
      }>
    > {
      const query = new URLSearchParams()
      if (audience === 'adult') query.set('audience', audience)
      if (options.cursor) query.set('cursor', options.cursor)
      if (options.limit !== undefined) query.set('limit', String(options.limit))
      const suffix = query.size > 0 ? `?${query}` : ''
      return gw.gatewayFetch(`/members/creations/${enc(tool)}${suffix}`, { method: 'GET' })
    },
    listCreationsReadonly(tool: CreationToolView): Promise<
      GatewayResponse<{
        audience?: 'adult'
        items: CreationIndexView[]
        nextCursor?: string | null
      }>
    > {
      return gw.gatewayFetchReadonly(`/members/creations/${enc(tool)}`, {
        query: { limit: 24, ...(audience === 'adult' ? { audience } : {}) },
      })
    },
    /** Reserva a próxima revisão (gate de posse + quota no members) — o BFF assina o PUT. */
    reserveCreationUpload(
      tool: CreationToolView,
      itemId: string,
      body: {
        name: string
        kind: string
        itemUpdatedAt: string
        bytes: number
        thumb?: string | null
        baseRevision?: number
        formatVersion?: number
        maxReadFormatVersion?: number
        parts?: Array<{ hash: string; bytes?: number }>
        fingerprint?: string
      },
    ): Promise<GatewayResponse<CreationUploadTicketView>> {
      return gw.gatewayFetch(`/members/creations/${enc(tool)}/${enc(itemId)}/upload`, {
        method: 'POST',
        ...(audience === 'adult' ? { query: { audience } } : {}),
        body,
      })
    },
    /** Confirma a revisão reservada depois do PUT no R2 (bytes/meta são os da reserva). */
    commitCreationUpload(
      tool: CreationToolView,
      itemId: string,
      body: {
        revision: number
        uploadedParts?: string[]
        verifiedPartHashes?: string[]
        verifiedFormatVersion?: number
      },
    ): Promise<GatewayResponse<CreationCommitResultView>> {
      return gw.gatewayFetch(`/members/creations/${enc(tool)}/${enc(itemId)}/commit`, {
        method: 'POST',
        ...(audience === 'adult' ? { query: { audience } } : {}),
        body,
      })
    },
    /** Onde está o blob corrente (o BFF assina o GET). */
    getCreationDownload(
      tool: CreationToolView,
      itemId: string,
      studioReader?: string,
    ): Promise<GatewayResponse<CreationDownloadTicketView>> {
      return gw.gatewayFetch(`/members/creations/${enc(tool)}/${enc(itemId)}/download`, {
        method: 'GET',
        ...(audience === 'adult' || studioReader
          ? {
              query: {
                ...(audience === 'adult' ? { audience } : {}),
                ...(studioReader ? { studioReader } : {}),
              },
            }
          : {}),
      })
    },
    /** Lixeira lógica (idempotente). O `storageKey` devolvido é o blob que o BFF apaga do R2. */
    deleteCreation(
      tool: CreationToolView,
      itemId: string,
      body: { baseRevision: number; maxFormatVersion?: number },
    ): Promise<GatewayResponse<CreationDeleteResultView>> {
      return gw.gatewayFetch(`/members/creations/${enc(tool)}/${enc(itemId)}`, {
        method: 'DELETE',
        ...(audience === 'adult' ? { query: { audience } } : {}),
        body,
      })
    },

    // ── Recados (conversas com o professor — canal de retorno) ────────────────
    /** Caixa de entrada do aluno (Route Handler). */
    listTeacherThreads(
      params: { limit?: number; before?: string } = {},
    ): Promise<
      GatewayResponse<{ threads: TeacherThreadSummaryView[]; nextCursor: string | null }>
    > {
      return gw.gatewayFetch('/members/teacher-threads', { query: { audience, ...params } })
    },
    /** Caixa de entrada do aluno (Server Component). */
    listTeacherThreadsReadonly(): Promise<
      GatewayResponse<{ threads: TeacherThreadSummaryView[]; nextCursor: string | null }>
    > {
      return teacherThreadsReadonlyCached()
    },
    /** Contador de conversas não-lidas (badge do sino) — Route Handler. */
    getTeacherThreadsUnread(): Promise<GatewayResponse<{ count: number }>> {
      return gw.gatewayFetch('/members/teacher-threads/unread-count', { query: { audience } })
    },
    /** Contador de não-lidas (Server Component). */
    getTeacherThreadsUnreadReadonly(): Promise<GatewayResponse<{ count: number }>> {
      return teacherThreadsUnreadReadonlyCached()
    },
    /** Uma conversa (cabeçalho + turnos). */
    getTeacherThread(
      threadId: string,
      before?: string,
    ): Promise<GatewayResponse<TeacherThreadView>> {
      return gw.gatewayFetch(`/members/teacher-threads/${enc(threadId)}`, {
        query: { audience, before },
      })
    },
    /** Aluno responde a uma conversa sua (devolve a conversa atualizada). */
    postTeacherMessage(
      threadId: string,
      body: string,
      /** O texto veio da fala transcrita (o Admin mostra o chip "falado"). */
      spoken: boolean,
      id: string,
    ): Promise<GatewayResponse> {
      return gw.gatewayFetch(`/members/teacher-threads/${enc(threadId)}/messages`, {
        method: 'POST',
        query: { audience },
        body: { id, body, spoken },
      })
    },
    /** Marca a conversa como lida (zera o não-lido do aluno). */
    markTeacherThreadRead(threadId: string): Promise<GatewayResponse<{ ok: true }>> {
      return gw.gatewayFetch(`/members/teacher-threads/${enc(threadId)}/read`, {
        method: 'POST',
        query: { audience },
      })
    },

    /**
     * Payload AUTORITATIVO da vitrine (Mural): título/resumo do admin + capa padrão +
     * elegibilidade (a criança enviou a entrega). O BFF usa no clique "Publicar no
     * Mural" — o conteúdo NÃO vem do cliente.
     */
    getShowcasePayload(
      lessonId: string,
      blockId: string,
    ): Promise<GatewayResponse<ShowcasePayloadView>> {
      return gw.gatewayFetch(
        `/members/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/showcase-payload`,
        { method: 'GET' },
      )
    },
    getLiveShowcasePayload(
      workspaceId: string,
      revision: number,
      clientIdempotencyKey: string,
    ): Promise<
      GatewayResponse<{
        eligible: boolean
        audience?: 'adult'
        project: Record<string, unknown>
        revision: number
        title: string
        playId: string
        publicationToken: string
      }>
    > {
      return gw.gatewayFetch(
        `/members/live/workspaces/${enc(workspaceId)}/showcase?revision=${revision}&clientIdempotencyKey=${enc(clientIdempotencyKey)}${audience === 'adult' ? '&audience=adult' : ''}`,
        { method: 'GET' },
      )
    },
    authorizeLivePublicationRuntime(
      workspaceId: string,
      input: StudioLivePublicationRuntimeRequest,
    ): Promise<GatewayResponse<unknown>> {
      return gw.gatewayFetch(`/members/live/workspaces/${enc(workspaceId)}/publication-runtime`, {
        method: 'POST',
        body: input,
      })
    },

    // ── Certificado de conclusão ─────────────────────────────────────────────
    listOwnCertificates(after?: {
      issuedAt: string
      id: string
    }): Promise<GatewayResponse<OwnCertificateListView>> {
      return gw.gatewayFetch('/members/certificates', {
        query: after ? { afterIssuedAt: after.issuedAt, afterId: after.id } : undefined,
      })
    },
    exportOwnCertificate(id: string): Promise<GatewayResponse<CertificateExportView>> {
      return gw.gatewayFetch(`/members/certificates/${enc(id)}/export`)
    },
    /** Estado do bloco certificado (elegível p/ emitir? já emitido?). */
    getCertificateState(
      lessonId: string,
      blockId: string,
    ): Promise<GatewayResponse<CertificateStateView>> {
      return gw.gatewayFetch(
        `/members/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/certificate`,
        { method: 'GET' },
      )
    },

    /**
     * Emite o certificado (idempotente por aluno+curso). Devolve o registro imutável +
     * a config do bloco (o BFF monta o PDF). 409 se ainda não concluiu todas as aulas.
     */
    issueCertificate(
      lessonId: string,
      blockId: string,
    ): Promise<GatewayResponse<CertificateIssueView>> {
      return gw.gatewayFetch(
        `/members/lessons/${enc(lessonId)}/blocks/${enc(blockId)}/certificate`,
        { method: 'POST' },
      )
    },

    /**
     * Validação PÚBLICA do certificado pelo id (lido do QR). Sem sessão (a página
     * `/validar/:id` é anônima) — chama a rota `public` do gateway, que injeta o token interno.
     */
    validateCertificate(id: string): Promise<GatewayResponse<CertificateValidationView>> {
      return publicGet<CertificateValidationView>(
        `/members/internal/certificates/${enc(id)}/validate`,
      )
    },

    /**
     * O resumo do simulado do Realizador pelo link que a pessoa gerou (a página pública
     * `/resumo/:token`, sem sessão). O token vai no CORPO (o log de acesso da borda grava o
     * caminho): `POST /members/public/assessment-shares/lookup`. Quem chama confere a forma
     * do token antes e nunca o registra. 404 igual para token ruim, vencido ou desfeito.
     */
    lookupAssessmentShare(token: string): Promise<GatewayResponse> {
      return publicPost('/members/public/assessment-shares/lookup', { token })
    },
  }
}

/**
 * Client da COMUNIDADE (fórum — @sistemazero/hub). `audience` é a vitrine do app
 * (só afeta a listagem de servidores). O hub gateia por matrícula/cargo no servidor.
 */
export function createHubClient(gw: GatewayModule, opts: { audience: MembersAudience }) {
  const { audience } = opts
  // O layout do Kids, a página do mural e a do curso perguntam no mesmo render: uma ida só, com
  // o prazo curto do menu (1,5 s, como a entrada do Arquipélago): leitura lenta = o menu de hoje.
  const myWallsReadonly = cache(
    (): Promise<GatewayResponse<MyWallsView>> =>
      gw.gatewayFetchReadonly('/hub/my-walls', { timeoutMs: 1500 }),
  )
  return {
    communityAgreementState(): Promise<GatewayResponse<CommunityAgreementState>> {
      return gw.gatewayFetch('/hub/community-agreements')
    },
    acceptCommunityAgreement(
      command: CommunityAgreementCommand,
    ): Promise<GatewayResponse<CommunityAgreementState>> {
      return gw.gatewayFetch('/hub/community-agreements', { method: 'POST', body: command })
    },
    listSpaces(): Promise<GatewayResponse<{ items: HubSpaceView[] }>> {
      return gw.gatewayFetch('/hub/spaces', { query: { audience } })
    },
    getSpace(slug: string): Promise<GatewayResponse<HubSpaceView>> {
      return gw.gatewayFetch(`/hub/spaces/${enc(slug)}`)
    },
    /**
     * Leitura para Server Component (sem refresh nem escrita de cookie): o cabeçalho do Mural
     * adulto confere `canInteract` antes de oferecer "Publicar um jogo meu" ao visitante.
     */
    getSpaceReadonly(slug: string): Promise<GatewayResponse<HubSpaceView>> {
      return gw.gatewayFetchReadonly(`/hub/spaces/${enc(slug)}`)
    },
    listChannels(slug: string): Promise<GatewayResponse<{ items: HubChannelView[] }>> {
      return gw.gatewayFetch(`/hub/spaces/${enc(slug)}/channels`)
    },
    listThreads(
      channelId: string,
      params: {
        cursor?: string
        limit?: number
        challenge?: string
        /** Filtros do Mural: `recent` (Novidades) e `plays` (Mais jogados); ausente = padrão. */
        sort?: HubThreadSort
        /** O ano do autor (só no mural da escola, lote 17). */
        grade?: InstitutionGrade
        /** Só os jogos do próprio autor ("Os meus", lote 17). */
        mine?: boolean
        /** "Minha turma" (Arquiteto): só estes autores; lista vazia = nenhum post. */
        authors?: readonly string[]
        /** O cartão do Mural do Construtor: o primeiro comentário visível de cada post (em lote). */
        origin?: 'team' | 'community'
        primeiroComentario?: boolean
        /** "Sem resposta" (Comunidade do Família, lote 5): só os tópicos sem comentário. */
        semResposta?: boolean
      } = {},
    ): Promise<GatewayResponse<HubThreadPage>> {
      return gw.gatewayFetch(`/hub/channels/${enc(channelId)}/threads`, {
        // `challenge` = prateleira do Desafio do mês (`m:YYYY-MM`) — só posts com a tag.
        query: {
          cursor: params.cursor,
          limit: params.limit,
          challenge: params.challenge,
          sort: params.sort,
          grade: params.grade,
          mine: params.mine ? '1' : undefined,
          authors: params.authors ? params.authors.join(',') : undefined,
          origin: params.origin,
          primeiroComentario: params.primeiroComentario ? '1' : undefined,
          semResposta: params.semResposta ? '1' : undefined,
        },
      })
    },
    /**
     * Os murais da criança (lote 17, `GET /hub/my-walls`): o Mural dos Criadores e o de cada
     * vínculo de aluno, e o padrão do Compartilhar. Só sessão de perfil Kids (o hub recusa o resto).
     */
    myWalls(): Promise<GatewayResponse<MyWallsView>> {
      return gw.gatewayFetch('/hub/my-walls')
    },
    /** O mesmo para Server Component (sem refresh nem cookie), uma ida por requisição. */
    myWallsReadonly,
    /**
     * Mural "Da minha família" (proposta Família): só a sessão REGULAR do adulto. Leitura para
     * Server Component (sem refresh nem escrita de cookie); o Hub pede ao Auth quem é da família
     * agora e devolve só jogos já publicados.
     */
    familyShowcaseReadonly(
      query?: FamilyShowcaseQuery,
    ): Promise<GatewayResponse<FamilyShowcaseView>> {
      return gw.gatewayFetchReadonly('/hub/showcase/family', { query })
    },
    familyShowcase(
      query: FamilyShowcaseQuery,
      signal: AbortSignal,
    ): Promise<GatewayResponse<FamilyShowcaseView>> {
      return gw.gatewayFetch('/hub/showcase/family', { query, signal })
    },
    createThread(
      channelId: string,
      body: {
        targetAgeBand?: import('@sistemazero/core/age-bands').AgeBand
        title: string
        body: string
        /** Referência opcional a um jogo do Mural ("Mostrar meu jogo no Clube"). */
        playId?: string | null
        attachmentIds?: string[]
      },
    ): Promise<GatewayResponse<HubThreadView>> {
      return gw.gatewayFetch(`/hub/channels/${enc(channelId)}/threads`, { method: 'POST', body })
    },
    /** Tópicos do PRÓPRIO aluno (sino "novas respostas") — só os dele, sem redação. */
    listMyThreads(): Promise<GatewayResponse<{ items: HubMyThreadView[] }>> {
      return gw.gatewayFetch('/hub/my-threads')
    },
    getThread(id: string): Promise<GatewayResponse<HubThreadView>> {
      return gw.gatewayFetch(`/hub/threads/${enc(id)}`)
    },
    editThread(id: string, body: string, version: number): Promise<GatewayResponse<HubThreadView>> {
      return gw.gatewayFetch(`/hub/threads/${enc(id)}`, {
        method: 'PATCH',
        body: { body, version },
      })
    },
    listComments(
      threadId: string,
      params: {
        after?: string
        limit?: number
        /** Mesa da família, lote 5: `desc` = "Mais recentes", paginado por `before`. */
        order?: 'asc' | 'desc'
        before?: string
        /** Mostra a resposta apagada pelo autor que ainda tem resposta (`deleted: true`). */
        apagadas?: boolean
      } = {},
    ): Promise<GatewayResponse<HubPage<HubCommentView>>> {
      return gw.gatewayFetch(`/hub/threads/${enc(threadId)}/comments`, {
        query: {
          after: params.after,
          limit: params.limit,
          order: params.order,
          before: params.before,
          apagadas: params.apagadas ? '1' : undefined,
        },
      })
    },
    createComment(
      threadId: string,
      body: {
        body: string
        replyToId?: string | null
        /** O jogo do Mural citado na resposta do Clube. */
        playId?: string | null
        attachmentIds?: string[]
      },
    ): Promise<GatewayResponse<HubCommentView>> {
      return gw.gatewayFetch(`/hub/threads/${enc(threadId)}/comments`, { method: 'POST', body })
    },
    editComment(
      id: string,
      body: string,
      version: number,
    ): Promise<GatewayResponse<HubCommentView>> {
      return gw.gatewayFetch(`/hub/comments/${enc(id)}`, {
        method: 'PATCH',
        body: { body, version },
      })
    },
    /** Mesa da família, lote 5: o autor apaga a própria resposta (devolve a resposta apagada). */
    deleteComment(id: string): Promise<GatewayResponse<HubCommentView>> {
      return gw.gatewayFetch(`/hub/comments/${enc(id)}`, { method: 'DELETE' })
    },
    react(
      target: 'thread' | 'comment',
      id: string,
      emoji: string,
    ): Promise<GatewayResponse<{ ok: true }>> {
      return gw.gatewayFetch(
        `/hub/${target === 'thread' ? 'threads' : 'comments'}/${enc(id)}/reactions`,
        {
          method: 'POST',
          body: { emoji },
        },
      )
    },
    unreact(
      target: 'thread' | 'comment',
      id: string,
      emoji: string,
    ): Promise<GatewayResponse<{ ok: true }>> {
      return gw.gatewayFetch(
        `/hub/${target === 'thread' ? 'threads' : 'comments'}/${enc(id)}/reactions/${enc(emoji)}`,
        { method: 'DELETE' },
      )
    },
    markSeen(channelId: string): Promise<GatewayResponse<{ ok: true }>> {
      return gw.gatewayFetch(`/hub/channels/${enc(channelId)}/seen`, { method: 'POST', body: {} })
    },
    /** Registra o metadado do anexo (o BFF já gerou a key + assinou o PUT). */
    registerAttachment(body: {
      kind: HubAttachmentKind
      mime: string
      sizeBytes: number
      originalName: string
      storageRef: string
    }): Promise<GatewayResponse<{ id: string }>> {
      return gw.gatewayFetch('/hub/attachments', { method: 'POST', body })
    },
    /** Autoriza e resolve a `storageRef` de um anexo (consumido só pela rota de serve). */
    resolveAttachment(id: string): Promise<GatewayResponse<HubResolvedAttachment>> {
      return gw.gatewayFetch(`/hub/attachments/${enc(id)}/resolve`)
    },
    /**
     * Auto-publica um projeto no Mural (em nome da criança). O hub trata como criação
     * de sistema (bypass staff_only, idempotente pela `idempotencyKey`). Conteúdo já
     * é autoritativo (vem do members + sessão), não do cliente.
     */
    createShowcaseThread(body: {
      spaceSlug: string
      // O hub resolve título/resumo/nome-do-autor/idempotência (members S2S + header
      // de perfil do gateway) — o corpo só diz QUAL projeto e a capa capturada.
      lessonId: string
      blockId: string
      coverImageUrl: string | null
    }): Promise<GatewayResponse<{ thread: HubThreadView; deduped: boolean }>> {
      return gw.gatewayFetch('/hub/internal/showcase-thread', { method: 'POST', body })
    },
    /**
     * Variação KID-DRIVEN ("Compartilhar" do Estúdio): a `description` é escrita pela
     * criança e o projeto ganha um `playId` (link público de jogar). Título/elegibilidade
     * continuam autoritativos do members; `clientIdempotencyKey` dedup-a duplo-clique.
     */
    prepareShowcaseThreadStudio(
      body: StudioLessonPublicationPreparation,
    ): Promise<GatewayResponse<StudioPublicationPreparation>> {
      return gw.gatewayFetchDual('/hub/internal/showcase-thread-studio/prepare', {
        method: 'POST',
        body,
      })
    },
    prepareShowcaseThreadStudioStandalone(
      body: StudioStandalonePublicationPreparation,
    ): Promise<GatewayResponse<StudioPublicationPreparation>> {
      return gw.gatewayFetchDual('/hub/internal/showcase-thread-studio-standalone/prepare', {
        method: 'POST',
        body,
      })
    },
    createShowcaseThreadStudio(body: {
      reservationId: string
      snapshotHash: string
      publisher: { authorId: string; accountId: string; audience: MembersAudience }
      spaceSlug: string
      lessonId: string
      blockId: string
      coverImageUrl: string | null
      description: string
      playId: string
      clientIdempotencyKey: string
      /** Metadado do projeto ({pro, extensions[]}) — selo de nível do remix no card (cosmético). */
      studioMeta?: StudioPublicProjectMetadata | null
      /** A autoria do projeto (Arquiteto): o hub saneia de novo; ausente preserva no update. */
      authorship?: import('../lib/showcase-authorship').ShowcaseAuthorship | null
      origem?: OrigemDoPost | null
    }): Promise<GatewayResponse<{ thread: HubThreadView; deduped: boolean }>> {
      return gw.gatewayFetchDual('/hub/internal/showcase-thread-studio', { method: 'POST', body })
    },
    /**
     * Variação do ESTÚDIO COMPLETO (produto vendável, SEM aula): `title` e `description`
     * vêm da criança (não há payload autoritativo do members). O hub re-valida a POSSE
     * do produto (S2S members) e tira o autor do header de perfil; `clientIdempotencyKey`
     * dedup-a duplo-clique (republicar = post novo).
     */
    createShowcaseThreadStudioStandalone(body: {
      reservationId: string
      snapshotHash: string
      publisher: { authorId: string; accountId: string; audience: MembersAudience }
      liveWorkspace?: { id: string; revision: number; playId: string; publicationToken: string }
      spaceSlug: string
      title: string
      description: string
      coverImageUrl: string | null
      playId: string
      clientIdempotencyKey: string
      /** Tag do Desafio do mês — o hub valida (posse + mês) com drop silencioso. */
      challengeKey?: string | null
      /** Metadado do projeto ({pro, extensions[]}) — selo de nível do remix no card (cosmético). */
      sourceProjectId?: string | null
      asNewPost?: boolean
      studioMeta?: StudioPublicProjectMetadata | null
      /** A autoria do projeto (Arquiteto): o hub saneia de novo; ausente preserva no update. */
      authorship?: import('../lib/showcase-authorship').ShowcaseAuthorship | null
      origem?: OrigemDoPost | null
    }): Promise<GatewayResponse<{ thread: HubThreadView; deduped: boolean }>> {
      return gw.gatewayFetchDual('/hub/internal/showcase-thread-studio-standalone', {
        method: 'POST',
        body,
      })
    },
    /** Republicar o mesmo projeto da aula: atualiza o post (o hub revalida tudo). */
    updateShowcaseThreadStudio(body: {
      publisher: { authorId: string; accountId: string; audience: MembersAudience }
      spaceSlug: string
      lessonId: string
      blockId: string
      coverImageUrl: string | null
      description: string
      playId: string
      clientIdempotencyKey: string
      studioMeta?: StudioPublicProjectMetadata | null
      /** A autoria do projeto (Arquiteto): o hub saneia de novo; ausente preserva no update. */
      authorship?: import('../lib/showcase-authorship').ShowcaseAuthorship | null
      origem?: OrigemDoPost | null
    }): Promise<GatewayResponse<StudioPublicationUpdate>> {
      return gw.gatewayFetchDual('/hub/internal/showcase-thread-studio/update', {
        method: 'POST',
        body,
      })
    },
    /** Republicar o mesmo projeto do Estúdio livre ou da oficina: atualiza o post. */
    updateShowcaseThreadStudioStandalone(body: {
      publisher: { authorId: string; accountId: string; audience: MembersAudience }
      liveWorkspace?: { id: string; revision: number; playId: string; publicationToken: string }
      spaceSlug: string
      title: string
      description: string
      coverImageUrl: string | null
      playId: string
      clientIdempotencyKey: string
      sourceProjectId?: string | null
      studioMeta?: StudioPublicProjectMetadata | null
      /** A autoria do projeto (Arquiteto): o hub saneia de novo; ausente preserva no update. */
      authorship?: import('../lib/showcase-authorship').ShowcaseAuthorship | null
      origem?: OrigemDoPost | null
    }): Promise<GatewayResponse<StudioPublicationUpdate>> {
      return gw.gatewayFetchDual('/hub/internal/showcase-thread-studio-standalone/update', {
        method: 'POST',
        body,
      })
    },
    /**
     * O post que hoje representa o projeto do próprio ator (ou `null`). `wall` = o mural do post
     * (lote 17; ausente com o hub de antes).
     */
    showcaseSource(
      body: StudioShowcaseSourceQuery,
    ): Promise<GatewayResponse<{ thread: HubThreadView | null; wall?: { slug: string } | null }>> {
      return gw.gatewayFetchDual('/hub/internal/showcase-source', { method: 'POST', body })
    },
    /**
     * Leva o post do próprio autor para outro mural (lote 17, regra adotada 64). O hub confere o
     * destino como numa publicação (`WALL_CLOSED`, `SHOWCASE_MOVE_NOT_ALLOWED`...).
     */
    moveShowcase(body: {
      playId: string
      spaceSlug: string
    }): Promise<GatewayResponse<StudioShowcaseMove>> {
      return gw.gatewayFetchDual('/hub/internal/showcase-move', { method: 'POST', body })
    },
    /** Restaurar uma versão do jogo carimba o selo "Atualizado" do post. */
    touchShowcase(playId: string): Promise<GatewayResponse<{ touched: boolean }>> {
      return gw.gatewayFetchDual('/hub/internal/showcase-thread-studio/touch', {
        method: 'POST',
        body: { playId },
      })
    },
    /**
     * Valida se o playId público ainda pertence a um post visível no Mural.
     * `countHit` funde o incremento de jogadas na MESMA ida (o chamador já
     * deduplicou por ip:playId — ver `routes/studio.ts`).
     */
    resolveStudioPlay(
      playId: string,
      countHit = false,
    ): Promise<
      GatewayResponse<{
        visible: boolean
        authorDisplayName?: string | null
        audience?: 'adult'
      }>
    > {
      return publicGet(
        `/hub/internal/studio-play/${enc(playId)}${audience === 'adult' ? `?audience=adult${countHit ? '&count=1' : ''}` : countHit ? '?count=1' : ''}`,
      )
    },
    resolveStudioCover(playId: string): Promise<
      GatewayResponse<{
        status: 'absent' | 'pending' | 'visible' | 'hidden' | 'deleted' | 'rejected'
        coverImageUrl: string | null
      }>
    > {
      return gw.gatewayFetchHmac(`/hub/internal/studio-cover/${enc(playId)}`, {
        query: { audience },
      })
    },
    drainStudioArtifactCleanups(): Promise<GatewayResponse<{ attempted: number }>> {
      return gw.gatewayFetchHmac('/hub/internal/studio-artifact-cleanups/drain', {
        method: 'POST',
        body: { audience },
      })
    },
    drainStudioReservationCleanups(): Promise<GatewayResponse<{ attempted: number }>> {
      return gw.gatewayFetchHmac('/hub/internal/studio-reservation-cleanups/drain', {
        method: 'POST',
        body: { audience },
      })
    },
    /** Jornada (RSC, sem refresh): jogos publicados no Mural + soma das jogadas. */
    myShowcaseStatsReadonly(): Promise<GatewayResponse<{ published: number; plays: number }>> {
      return gw.gatewayFetchReadonly('/hub/my-showcase-stats')
    },
    myShowcaseDeliveryReadonly(
      courseId: string,
    ): Promise<GatewayResponse<{ state: 'none' | 'pending' | 'delivered' }>> {
      return gw.gatewayFetchReadonly(`/hub/my-showcase-delivery/${enc(courseId)}`)
    },
    /** Retorno da moderação do PRÓPRIO aluno (lote 7). */
    myModeration(): Promise<GatewayResponse<HubMyModerationView>> {
      return gw.gatewayFetch('/hub/my-moderation')
    },
    myModerationSeen(): Promise<GatewayResponse<{ ok: true }>> {
      return gw.gatewayFetch('/hub/my-moderation/seen', { method: 'POST', body: {} })
    },
    /** Pedido de revisão de uma publicação do próprio aluno tirada do ar. */
    appeal(
      target: 'thread' | 'comment',
      id: string,
      message: string,
    ): Promise<GatewayResponse<{ ok: true }>> {
      return gw.gatewayFetch(
        `/hub/${target === 'thread' ? 'threads' : 'comments'}/${enc(id)}/appeal`,
        { method: 'POST', body: { message } },
      )
    },
    report(
      target: 'thread' | 'comment',
      id: string,
      reason: string,
      operationId: string,
    ): Promise<GatewayResponse<{ received: true }>> {
      return gw.gatewayFetch('/helpdesk/protected-hub-reports', {
        method: 'POST',
        body: { operationId, target: { kind: target, id }, reason },
      })
    },
  }
}

/** Client das rotas do PAYMENTS ("minhas compras"). */
export function createPaymentsClient(gw: GatewayModule) {
  return {
    /** "Minhas compras": o gateway injeta o e-mail das claims; o payments filtra por ele. */
    listMyPayments(params: {
      limit?: number
      offset?: number
      /** Só um tipo (Mesa da família, lote 6). Ausente = todos (o comportamento de antes). */
      kind?: PaymentKind
      /**
       * `family`: o histórico da família (rota própria `/payments/my/family-payments`, com limite
       * mais baixo na borda): as compras de quem vê completas e as do outro adulto só quando são
       * da família, na visão mínima (`FamilyPaymentSummaryView`).
       */
      scope?: 'family'
    }): Promise<GatewayResponse<Paginated<PaymentView | FamilyPaymentListItem>>> {
      return gw.gatewayFetch(
        params.scope === 'family' ? '/payments/my/family-payments' : '/payments/my',
        {
          query: {
            limit: params.limit,
            offset: params.offset,
            ...(params.kind ? { kind: params.kind } : {}),
          },
        },
      )
    },

    /**
     * A assinatura do pacote da família (Mesa da família, lote 6): qualquer adulto atual vê. A
     * família vem do Auth pela conta da sessão, no payments; o BFF nunca manda qual é.
     */
    listFamilySubscriptions(): Promise<GatewayResponse<FamilySubscriptionsView>> {
      return gw.gatewayFetch('/payments/my/family-subscriptions')
    },
    /** Qualquer adulto atual pausa a renovação do pacote (lembrete em 30 ou 60 dias). */
    pauseFamilySubscription(
      id: string,
      reminderDays: SubscriptionPauseReminderDays,
    ): Promise<
      GatewayResponse<{
        subscription: MySubscriptionView
        reminder: { days: SubscriptionPauseReminderDays; remindAt: string }
      }>
    > {
      return gw.gatewayFetch(`/payments/my/family-subscriptions/${enc(id)}/pause`, {
        method: 'POST',
        body: { reminderDays },
      })
    },
    /** Qualquer adulto atual cancela a renovação do pacote (motivo opcional). */
    cancelFamilySubscription(
      id: string,
      reason?: ExitReason,
    ): Promise<GatewayResponse<MySubscriptionView>> {
      return gw.gatewayFetch(`/payments/my/family-subscriptions/${enc(id)}`, {
        method: 'DELETE',
        body: reason ? { reason } : {},
      })
    },

    getMyPayment(id: string): Promise<GatewayResponse<PaymentView>> {
      return gw.gatewayFetch(`/payments/my/${enc(id)}`)
    },

    /** "Minhas assinaturas" (mesmo escopo por e-mail das claims). */
    listMySubscriptions(): Promise<GatewayResponse<{ items: MySubscriptionView[] }>> {
      return gw.gatewayFetch('/payments/my/subscriptions')
    },
    getCardConfig(): Promise<GatewayResponse<SubscriptionCardConfigView>> {
      return gw.gatewayFetch('/payments/my/card-config')
    },
    getActiveCardIntent(
      id: string,
    ): Promise<GatewayResponse<{ intent: SubscriptionCardIntentView | null; canUpdate: boolean }>> {
      return gw.gatewayFetch(`/payments/my/subscriptions/${enc(id)}/card-intents`)
    },
    createCardIntent(id: string): Promise<GatewayResponse<SubscriptionCardIntentView>> {
      return gw.gatewayFetch(`/payments/my/subscriptions/${enc(id)}/card-intents`, {
        method: 'POST',
        body: {},
      })
    },
    getCardIntent(
      id: string,
      intentId: string,
    ): Promise<GatewayResponse<SubscriptionCardIntentView>> {
      return gw.gatewayFetch(`/payments/my/subscriptions/${enc(id)}/card-intents/${enc(intentId)}`)
    },
    updateSubscriptionCard(
      id: string,
      intentId: string,
      input: {
        paymentToken: string
        card: { brand: string; last4: string }
      },
    ): Promise<GatewayResponse<SubscriptionCardIntentView>> {
      return gw.gatewayFetch(
        `/payments/my/subscriptions/${enc(id)}/card-intents/${enc(intentId)}`,
        { method: 'POST', body: input },
      )
    },

    getActiveRetryIntent(id: string): Promise<GatewayResponse<SubscriptionRetryContextView>> {
      return gw.gatewayFetch(`/payments/my/subscriptions/${enc(id)}/retry-intents`)
    },
    createRetryIntent(
      id: string,
      paymentId: string,
    ): Promise<GatewayResponse<SubscriptionRetryIntentView>> {
      return gw.gatewayFetch(`/payments/my/subscriptions/${enc(id)}/retry-intents`, {
        method: 'POST',
        body: { paymentId },
      })
    },
    getRetryIntent(
      id: string,
      intentId: string,
    ): Promise<GatewayResponse<SubscriptionRetryIntentView>> {
      return gw.gatewayFetch(`/payments/my/subscriptions/${enc(id)}/retry-intents/${enc(intentId)}`)
    },
    paySubscriptionCharge(
      id: string,
      intentId: string,
      input: { paymentToken: string; card: { brand: string; last4: string }; consent: true },
    ): Promise<GatewayResponse<SubscriptionRetryIntentView>> {
      return gw.gatewayFetch(
        `/payments/my/subscriptions/${enc(id)}/retry-intents/${enc(intentId)}`,
        { method: 'POST', body: input },
      )
    },

    /**
     * Cancela a PRÓPRIA assinatura (anti-IDOR no payments). O acesso segue até
     * o fim do ciclo pago + carência — o members expira sozinho.
     */
    cancelMySubscription(
      id: string,
      /** O motivo que a família escolheu (opcional; melhoria do admin, Lote 12). */
      reason?: ExitReason,
    ): Promise<GatewayResponse<MySubscriptionView>> {
      return gw.gatewayFetch(`/payments/my/subscriptions/${enc(id)}`, {
        method: 'DELETE',
        body: reason ? { reason } : {},
      })
    },

    /**
     * Pausa mensal da família (proposta Família): cancela a próxima renovação (o acesso segue até
     * o fim pago) e agenda o lembrete em 30 ou 60 dias. Nada volta a cobrar sozinho.
     */
    pauseMySubscription(
      id: string,
      reminderDays: SubscriptionPauseReminderDays,
    ): Promise<
      GatewayResponse<{
        subscription: MySubscriptionView
        reminder: { days: SubscriptionPauseReminderDays; remindAt: string }
      }>
    > {
      return gw.gatewayFetch(`/payments/my/subscriptions/${enc(id)}/pause`, {
        method: 'POST',
        body: { reminderDays },
      })
    },
  }
}
