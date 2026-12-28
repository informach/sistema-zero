import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { CREATOR_CLUB_SLUGS } from '@sistemazero/core/creations'
import {
  KIDS_IDENTITY_HEADERS,
  REGULAR_SESSION_HEADER,
  SESSION_EXPIRATION_HEADER,
} from '@sistemazero/core/security'
import { z } from 'zod'
import { AccessResolutionService } from '../src/application/access/access-resolution.service'
import { AdultAuthorNames } from '../src/application/adult-author-names'
import { AttachmentService } from '../src/application/attachments/attachment.service'
import {
  ChannelAdminService,
  SpaceAdminService,
} from '../src/application/community-admin/community-admin.service'
import { CommunityAgreementsService } from '../src/application/community-agreements.service'
import { InstitutionWallService } from '../src/application/institution-walls/institution-wall.service'
import { ModerationFeedbackService } from '../src/application/moderation/feedback.service'
import { GeneralModerationService } from '../src/application/moderation/general-moderation.service'
import { ModerationService } from '../src/application/moderation/moderation.service'
import { ReportService } from '../src/application/moderation/report.service'
import { PurgeUserDataService } from '../src/application/purge-user-data/purge-user-data.service'
import { ReactionService } from '../src/application/reactions/reaction.service'
import { ReadCommunityService } from '../src/application/read-community/read-community.service'
import { ReadStateService } from '../src/application/read-state/read-state.service'
import { DeliverStudioCleanupsService } from '../src/application/showcase/deliver-studio-cleanups.service'
import { DeliverStudioReservationCleanupsService } from '../src/application/showcase/deliver-studio-reservation-cleanups.service'
import { FamilyShowcaseService } from '../src/application/showcase/family-showcase.service'
import { GetShowcaseDeliveryService } from '../src/application/showcase/get-showcase-delivery.service'
import { ShowcaseService } from '../src/application/showcase/showcase.service'
import { ThreadService } from '../src/application/threads/thread.service'
import type { AttachmentLimits } from '../src/domain/attachment/attachment'
import { requireHubGeneralStaff } from '../src/domain/identity/hub-general-context'
import type { FamilyShowcaseRosterV2Source } from '../src/domain/ports/family-showcase-roster-v2-source.port'
import type { PublicationConsentSource } from '../src/domain/ports/publication-consent.port'
import type { PublicationWithdrawalNotifier } from '../src/domain/ports/publication-withdrawal-notifier.port'
import type { ShowcasePlayStatesReader } from '../src/domain/ports/showcase-play-states.port'
import type { StudioArtifactGateway } from '../src/domain/ports/studio-artifact-gateway.port'
import { noopStudioArtifactGateway } from '../src/domain/ports/studio-artifact-gateway.port'
import { MicroCache } from '../src/infrastructure/cache/micro-cache'
import type { Env } from '../src/infrastructure/config/env'
import { createServer } from '../src/interfaces/http/server'
import { FakeAdultPublicIdentities } from './fakes/adult-public-identities'
import { ProtocolCommunityAgreements } from './fakes/community-agreements'
import {
  protocolModerationDecisions,
  protocolModerationTargets,
  systemModerationReads,
} from './fakes/general-moderation-protocol'
import {
  FakeMembersGateway,
  InMemoryAttachmentRepository,
  InMemoryCommunityAdminRepository,
  InMemoryInstitutionWallRepository,
  InMemoryModerationRepository,
  InMemoryProcessedWebhookRepository,
  InMemoryReactionRepository,
  InMemoryReadStateRepository,
  InMemoryThreadRepository,
  silentLogger,
} from './fakes/in-memory'
import { ProtocolHubActors, protocolHubAccess } from './support/hub-protocol-actor'

/** Segredo HMAC dos webhooks nos testes (o gateway re-assina como consumer `gateway`). */
export const TEST_WEBHOOK_SECRET = 'test-gateway-hmac-secret-0001'
export const TEST_INTERNAL_API_TOKEN = 'test-hub-internal-token-0001'

/** Limites de anexo dos testes (pequenos p/ exercitar os erros de tamanho). */
const TEST_ATTACHMENT_LIMITS: AttachmentLimits = {
  maxBytesByKind: {
    image: 10 * 1024 * 1024,
    pdf: 25 * 1024 * 1024,
    document: 25 * 1024 * 1024,
    audio: 25 * 1024 * 1024,
    video: 200 * 1024 * 1024,
  },
  maxPerPost: 10,
}

export function buildApp(
  opts: {
    /** Fato etário sintético explícito; ausente mantém idade desconhecida. */
    fixturePersonalBand?: AgeBand | null
    internalToken?: string
    requireAdmin?: boolean
    accessCacheTtlMs?: number
    /** Relógio injetável (testes de ordenação/cursor incrementam manualmente). */
    clock?: () => Date
    readiness?: () => Promise<{ ready: boolean; checks: Record<string, string> }>
    /** Slug do canal da parede dentro do servidor de vitrine. */
    showcaseWallChannelSlug?: string
    /** Gateway de limpeza de R2 (moderação) — injetável p/ espiar a chamada no delete. */
    studioArtifacts?: StudioArtifactGateway
    /** Contas já cercadas por exclusão (simula a barreira durável do Postgres). */
    deletedAccountIds?: string[]
    /** P1-14: escolha do responsável sobre publicar (dublê do Auth `consent-state`). */
    publicationConsent?: PublicationConsentSource
    /** Dublê do apelido público adulto do Auth (proposta Família). */
    adultNicknames?: FakeAdultPublicIdentities
    /** Dublê do roster da família do Auth (Mural "Da minha família"); ausente = não composto. */
    familyRoster?: FamilyShowcaseRosterV2Source
    /** MP-25: o aviso de publicação retirada ao Multiplayer (dublê para espiar). */
    publications?: PublicationWithdrawalNotifier
    /** MP-48: o estado das publicações pelo `playId` (padrão: lido dos tópicos em memória). */
    showcasePlays?: ShowcasePlayStatesReader
  } = {},
) {
  const adultNicknames = opts.adultNicknames ?? new FakeAdultPublicIdentities()
  const adultNames = new AdultAuthorNames(adultNicknames)
  const repo = new InMemoryCommunityAdminRepository()
  const threadRepo = new InMemoryThreadRepository()
  threadRepo.scopeForChannel = (id) =>
    repo.spaces.find(
      (space) => space.id === repo.channels.find((channel) => channel.id === id)?.spaceId,
    )
  threadRepo.audienceForChannel = (id) =>
    repo.spaces.find(
      (space) => space.id === repo.channels.find((channel) => channel.id === id)?.spaceId,
    )?.audience
  const agreements = new ProtocolCommunityAgreements()
  const requireAgreement: NonNullable<typeof threadRepo.beforeParticipation> = async (
    context,
    channelId,
  ) => {
    if (
      repo.spaces.find((s) => s.id === repo.channels.find((c) => c.id === channelId)?.spaceId)
        ?.slug === CREATOR_CLUB_SLUGS.adult
    )
      await agreements.require(context)
  }
  threadRepo.beforeParticipation = requireAgreement
  const reactionRepo = new InMemoryReactionRepository()
  reactionRepo.beforeParticipation = requireAgreement
  reactionRepo.scopeAllowed = (target, id, scope) =>
    threadRepo.targetScopeMatches(target, id, scope)
  const readStateRepo = new InMemoryReadStateRepository()
  // O mural de cada instituição (lote 17): a sincronização cria o servidor no fake da estrutura,
  // e o fake dos tópicos lê os participantes da clínica e se o canal é de instituição.
  const wallRepo = new InMemoryInstitutionWallRepository(repo)
  threadRepo.wallParticipants = (spaceId) => wallRepo.participants.get(spaceId) ?? new Set()
  threadRepo.institutionForChannel = (id) =>
    Boolean(
      repo.spaces.find(
        (space) => space.id === repo.channels.find((channel) => channel.id === id)?.spaceId,
      )?.institution,
    )
  threadRepo.reactions = reactionRepo
  repo.threadsSource = () => threadRepo.threads
  const moderationRepo = new InMemoryModerationRepository(threadRepo, repo)
  const attachmentRepo = new InMemoryAttachmentRepository()
  // O create de tópico/comentário vincula anexos atomicamente (espelha o repo Drizzle).
  threadRepo.attachments = attachmentRepo
  const processedWebhookRepo = new InMemoryProcessedWebhookRepository()
  const clock = opts.clock ?? (() => new Date())
  const members = new FakeMembersGateway(clock)
  members.fixturePersonalBand = opts.fixturePersonalBand ?? null
  const internalToken = opts.internalToken ?? TEST_INTERNAL_API_TOKEN
  const access = new AccessResolutionService(
    members,
    wallRepo,
    new MicroCache<boolean>(opts.accessCacheTtlMs ?? 0),
    protocolHubAccess(members, clock),
  )
  const actors = new ProtocolHubActors(members, clock)
  const showcaseService = () =>
    new ShowcaseService(repo, threadRepo, members, clock, () => randomUUID(), access, {
      channelSlug: opts.showcaseWallChannelSlug ?? 'parede',
      adultWalls: new Set(['mural-dos-criadores-adulto']),
      consent: opts.publicationConsent,
      // Como na composição real: a licença da Mostra adulta pede a identidade atual da sessão.
      qualifyActor: (actor) => actors.resolve(actor),
      adultNames,
      ...(opts.publications ? { publications: opts.publications } : {}),
    })
  const legacyModerationProtocol = new ModerationService(
    threadRepo,
    moderationRepo,
    attachmentRepo,
    clock,
    opts.studioArtifacts,
    repo,
    members,
  )
  // A fronteira da equipe do Sistema Zero (espelho de `general-moderation-boundary.ts`): filas,
  // pedidos, restrições e decisões só alcançam espaços sem instituição.
  const institutionalSpace = (spaceId: string) =>
    Boolean(repo.spaces.find((space) => space.id === spaceId)?.institution)
  const staffModerationReads = systemModerationReads(moderationRepo, institutionalSpace)
  const moderationService = new GeneralModerationService({
    threads: threadRepo,
    moderation: staffModerationReads,
    decisions: protocolModerationDecisions(
      legacyModerationProtocol,
      threadRepo,
      institutionalSpace,
    ),
    targets: protocolModerationTargets(members, clock),
    reads: () =>
      new ModerationService(
        threadRepo,
        staffModerationReads,
        attachmentRepo,
        clock,
        opts.studioArtifacts,
        repo,
        members,
      ),
    clock,
    ...(opts.publications ? { publications: opts.publications } : {}),
  })
  const limits = TEST_ATTACHMENT_LIMITS
  const env = { NODE_ENV: 'test', MAX_REQUEST_BODY_BYTES: 64 * 1024 } as unknown as Env

  const app = createServer({
    communityAgreements: {
      actors,
      service: new CommunityAgreementsService(agreements),
      internalToken,
    },
    env,
    logger: silentLogger,
    accountDeletionFence: {
      isFenced: async (accountId: string) => opts.deletedAccountIds?.includes(accountId) ?? false,
    },
    readiness: opts.readiness ?? (async () => ({ ready: true, checks: { db: 'ok' } })),
    spaces: {
      actors,
      read: new ReadCommunityService(repo, access, readStateRepo, threadRepo, clock),
      internalToken,
    },
    threads: {
      actors,
      threads: new ThreadService(
        repo,
        access,
        threadRepo,
        reactionRepo,
        moderationRepo,
        attachmentRepo,
        limits,
        clock,
        () => randomUUID(),
        members,
        adultNames,
      ),
      internalToken,
    },
    attachments: {
      actors,
      attachments: new AttachmentService(
        attachmentRepo,
        repo,
        access,
        threadRepo,
        limits,
        clock,
        () => randomUUID(),
      ),
      requireAdminEnabled: opts.requireAdmin ?? false,
      internalToken,
    },
    reactions: {
      actors,
      reactions: new ReactionService(repo, access, threadRepo, reactionRepo, moderationRepo, clock),
      readState: new ReadStateService(repo, access, readStateRepo, clock),
      internalToken,
    },
    report: {
      actors,
      report: new ReportService(access, {
        read: async () => {
          throw new Error('Fonte privada não composta nesta fixture.')
        },
      }),
      feedback: new ModerationFeedbackService(repo, threadRepo, moderationRepo, clock),
      internalToken,
    },
    showcase: {
      reservationCleanups: new DeliverStudioReservationCleanupsService(
        { claim: async () => null, acknowledge: async () => {} },
        { cleanupReservation: async () => false },
        clock,
      ),
      cleanups: new DeliverStudioCleanupsService(
        { claim: async () => null, acknowledge: async () => {} },
        opts.studioArtifacts ?? noopStudioArtifactGateway,
        clock,
      ),
      delivery: new GetShowcaseDeliveryService({ findStatus: async () => 'none' }),
      showcase: showcaseService(),
      internalToken,
    },
    familyShowcase: {
      service: new FamilyShowcaseService({
        roster: opts.familyRoster,
        threads: threadRepo,
        adultNames,
        members,
      }),
      internalToken,
    },
    admin: {
      requireAdminEnabled: opts.requireAdmin ?? false,
      internalToken,
      spaces: new SpaceAdminService(repo),
      channels: new ChannelAdminService(repo),
      purgeUserData: new PurgeUserDataService({
        purgeForUser: async () => {},
        isFenced: async () => false,
      }),
    },
    moderation: {
      actors,
      requireAdminEnabled: opts.requireAdmin ?? false,
      internalToken,
      moderation: moderationService,
      // MP-48: espelho em memória de `DrizzleShowcasePlayStates` (a prova SQL fica em tests/db).
      showcasePlays: opts.showcasePlays ?? {
        async read(playIds, context) {
          requireHubGeneralStaff(context)
          const wanted = new Set(playIds.map((id) => id.toLowerCase()))
          return threadRepo.threads.flatMap((thread) =>
            thread.isShowcase &&
            thread.playId &&
            wanted.has(thread.playId.toLowerCase()) &&
            !threadRepo.scopeForChannel?.(thread.channelId)?.institution
              ? [
                  {
                    playId: thread.playId.toLowerCase(),
                    threadId: thread.id,
                    status: thread.status,
                    audience: threadRepo.audienceForChannel?.(thread.channelId) ?? 'adult',
                    createdAt: thread.createdAt,
                  },
                ]
              : [],
          )
        },
      },
    },
    internal: {
      showcase: showcaseService(),
      webhookSecret: TEST_WEBHOOK_SECRET,
      toleranceSeconds: 300,
    },
    institution: {
      walls: new InstitutionWallService(wallRepo, access, clock, () => randomUUID()),
      internalToken,
    },
  })

  return {
    app,
    agreements,
    actors,
    repo,
    threadRepo,
    reactionRepo,
    readStateRepo,
    moderationRepo,
    legacyModerationProtocol,
    attachmentRepo,
    processedWebhookRepo,
    members,
    access,
    wallRepo,
    adultNicknames,
  }
}

/** Headers de um ator admin (X-Auth-User-* injetados pelo gateway). */
export function adminHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-auth-user-id': '11111111-1111-1111-1111-111111111111',
    'x-auth-user-role': 'admin',
    'x-auth-user-status': 'active',
    [REGULAR_SESSION_HEADER]: '90000000-0000-4000-8000-000000000003',
    [SESSION_EXPIRATION_HEADER]: '2099-01-01T00:00:00.000Z',
    'x-internal-token': TEST_INTERNAL_API_TOKEN,
    ...extra,
  }
}

/** Headers de um aluno comum (role customer). */
export function studentHeaders(
  userId: string,
  extra: Record<string, string> = {},
): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-auth-user-id': userId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    ...(extra[KIDS_IDENTITY_HEADERS.context] === 'student'
      ? { [KIDS_IDENTITY_HEADERS.sessionId]: '90000000-0000-4000-8000-000000000004' }
      : { [REGULAR_SESSION_HEADER]: '90000000-0000-4000-8000-000000000003' }),
    [SESSION_EXPIRATION_HEADER]: '2099-01-01T00:00:00.000Z',
    'x-internal-token': TEST_INTERNAL_API_TOKEN,
    ...extra,
  }
}

/** Perfil de estudo sintético; a faixa continua vindo do fake Members, nunca do header. */
export function learnerHeaders(userId: string, extra: Record<string, string> = {}) {
  return studentHeaders(userId, {
    'x-auth-account-id': userId,
    'x-auth-kids-context': 'student',
    ...extra,
  })
}

/** Passo explícito de moderação para cenários cujo ponto de partida é um jogo já aprovado. */
export async function approvePublishedThread(
  app: { handle(request: Request): Promise<Response> },
  threadId: string,
  internalToken = TEST_INTERNAL_API_TOKEN,
) {
  const response = await app.handle(
    jsonRequest('POST', `/hub/admin/threads/${threadId}/approve`, {
      headers: adminHeaders({ 'x-internal-token': internalToken }),
    }),
  )
  if (response.status !== 200)
    throw new Error(`A aprovação de preparação do cenário falhou: ${response.status}`)
}

/** Usa as rotas reais; conserva a resposta original (pending) e aprova como passo separado. */
async function approvePublicationResponse(
  app: { handle(request: Request): Promise<Response> },
  response: Response,
  internalToken: string | null,
) {
  if (response.status !== 200) return response
  const { thread } = z
    .object({ thread: z.object({ id: z.string(), status: z.string() }) })
    .parse(await response.clone().json())
  if (thread.status === 'pending')
    await approvePublishedThread(app, thread.id, internalToken ?? undefined)
  return response
}

/** Cenários legados de leitura/jogadas começam com publicação já aprovada, não pulam a fila. */
export async function publishApprovedStudioRequest(
  app: { handle(request: Request): Promise<Response> },
  request: Request,
) {
  return approvePublicationResponse(
    app,
    await publishStudioRequest(app, request),
    request.headers.get('x-internal-token'),
  )
}

export async function publishApprovedLessonRequest(
  app: { handle(request: Request): Promise<Response> },
  request: Request,
) {
  return approvePublicationResponse(
    app,
    await app.handle(request),
    request.headers.get('x-internal-token'),
  )
}

export async function postApprovedThreadRequest(
  app: { handle(request: Request): Promise<Response> },
  request: Request,
) {
  const response = await app.handle(request)
  if (response.status !== 201) return response
  const thread = z
    .object({ id: z.string(), status: z.string() })
    .parse(await response.clone().json())
  if (thread.status === 'pending')
    await approvePublishedThread(
      app,
      thread.id,
      request.headers.get('x-internal-token') ?? undefined,
    )
  return response
}

/** Faz uma request JSON contra a app Elysia (via app.handle). */
export function jsonRequest(
  method: string,
  path: string,
  opts: { headers?: Record<string, string>; body?: unknown } = {},
): Request {
  const studioBody =
    method === 'POST' &&
    path.startsWith('/hub/internal/showcase-thread-studio') &&
    opts.body &&
    typeof opts.body === 'object' &&
    !Array.isArray(opts.body) &&
    !('publisher' in opts.body) &&
    opts.headers?.['x-auth-user-id']
      ? {
          ...opts.body,
          publisher: {
            authorId: opts.headers['x-auth-user-id'],
            accountId: opts.headers['x-auth-account-id'] ?? opts.headers['x-auth-user-id'],
            audience:
              'spaceSlug' in opts.body &&
              typeof opts.body.spaceSlug === 'string' &&
              opts.body.spaceSlug.endsWith('-adulto')
                ? 'adult'
                : 'kids',
          },
        }
      : opts.body
  return new Request(`http://local${path}`, {
    method,
    headers: opts.headers ?? { 'content-type': 'application/json' },
    body: studioBody === undefined ? undefined : JSON.stringify(studioBody),
  })
}

/** Exercise the two real HTTP phases explicitly in legacy publication scenarios. */
export async function publishStudioRequest(
  app: { handle(request: Request): Promise<Response> },
  request: Request,
) {
  const body = z.record(z.string(), z.unknown()).parse(await request.clone().json())
  const prepareBody: Record<string, unknown> = {
    ...body,
    snapshotHash: body.snapshotHash ?? 'a'.repeat(64),
  }
  delete prepareBody.playId
  delete prepareBody.coverImageUrl
  delete prepareBody.reservationId
  if (prepareBody.liveWorkspace)
    prepareBody.liveWorkspace = {
      ...z.record(z.string(), z.unknown()).parse(prepareBody.liveWorkspace),
      playId: body.playId,
    }
  const prepared = await app.handle(
    new Request(`${request.url}/prepare`, {
      method: 'POST',
      headers: request.headers,
      body: JSON.stringify(prepareBody),
    }),
  )
  if (prepared.status !== 200) return prepared
  const result = await readStudioPreparation(prepared)
  if (result.state === 'existing')
    return Response.json({ thread: result.thread, deduped: true, existing: true })
  if (result.state !== 'reserved') return Response.json({ thread: result.thread, deduped: true })
  return app.handle(
    new Request(request.url, {
      method: 'POST',
      headers: request.headers,
      body: JSON.stringify({
        ...body,
        liveWorkspace: prepareBody.liveWorkspace,
        snapshotHash: prepareBody.snapshotHash,
        reservationId: result.reservationId,
        playId: result.playId,
      }),
    }),
  )
}

const studioThreadSchema = z
  .object({ id: z.string(), playId: z.string(), status: z.string(), createdAt: z.string() })
  .passthrough()
const studioPreparationSchema = z.discriminatedUnion('state', [
  z.object({
    state: z.literal('reserved'),
    reservationId: z.string(),
    playId: z.string(),
    snapshotHash: z.string(),
  }),
  z.object({ state: z.literal('finalized'), thread: studioThreadSchema, deduped: z.literal(true) }),
  z.object({
    state: z.literal('retired'),
    thread: studioThreadSchema.nullable(),
    playId: z.string(),
  }),
  z.object({ state: z.literal('existing'), thread: studioThreadSchema, playId: z.string() }),
])
export async function readStudioPreparation(response: Pick<Response, 'json'>) {
  return studioPreparationSchema.parse(await response.json())
}
export async function readStudioReserved(response: Pick<Response, 'json'>) {
  const value = await readStudioPreparation(response)
  if (value.state !== 'reserved') throw new Error('Expected private Studio reservation')
  return value
}
export async function readStudioPublication(response: Pick<Response, 'json'>) {
  return z.object({ thread: studioThreadSchema, deduped: z.boolean() }).parse(await response.json())
}

export { TEST_SHOWCASE_COURSE_ID } from './fakes/in-memory'
