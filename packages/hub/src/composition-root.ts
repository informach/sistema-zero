import { randomUUID } from 'node:crypto'
import { createLogger, type Logger } from '@sistemazero/core/logging'
import { AccessResolutionService } from './application/access/access-resolution.service'
import { ResolveHubGeneralActorService } from './application/access/resolve-general-actor.service'
import { AdultRemovalPeerService } from './application/account-removal/adult-removal-peer.service'
import { LearnerRemovalPeerService } from './application/account-removal/learner-removal-peer.service'
import { AdultAuthorNames } from './application/adult-author-names'
import { AttachmentService } from './application/attachments/attachment.service'
import {
  ChannelAdminService,
  SpaceAdminService,
} from './application/community-admin/community-admin.service'
import { CommunityAgreementsService } from './application/community-agreements.service'
import { InstitutionWallService } from './application/institution-walls/institution-wall.service'
import { SchoolWallService } from './application/institution-walls/school-wall.service'
import { DeliverGeneralModerationService } from './application/moderation/deliver-general-moderation.service'
import { ModerationFeedbackService } from './application/moderation/feedback.service'
import { GeneralModerationService } from './application/moderation/general-moderation.service'
import { ModerationService } from './application/moderation/moderation.service'
import { ReportService } from './application/moderation/report.service'
import { ProfileMergeHubPeerService } from './application/profile-merge/profile-merge-peer.service'
import { PurgeUserDataService } from './application/purge-user-data/purge-user-data.service'
import { ReactionService } from './application/reactions/reaction.service'
import { ReadCommunityService } from './application/read-community/read-community.service'
import { ReadStateService } from './application/read-state/read-state.service'
import { HubSubjectReportService } from './application/reports/subject-report.service'
import { createWeeklyParentReportGames } from './application/reports/weekly-parent-report-games.factory'
import { DeliverShowcaseService } from './application/showcase/deliver-showcase.service'
import { DeliverStudioCleanupsService } from './application/showcase/deliver-studio-cleanups.service'
import { DeliverStudioEventsService } from './application/showcase/deliver-studio-events.service'
import { DeliverStudioReservationCleanupsService } from './application/showcase/deliver-studio-reservation-cleanups.service'
import { FamilyShowcaseService } from './application/showcase/family-showcase.service'
import { GetShowcaseDeliveryService } from './application/showcase/get-showcase-delivery.service'
import { ShowcaseService } from './application/showcase/showcase.service'
import { ThreadService } from './application/threads/thread.service'
import { noopStudioArtifactGateway } from './domain/ports/studio-artifact-gateway.port'
import { MicroCache } from './infrastructure/cache/micro-cache'
import {
  accessCacheTtlMs,
  attachmentLimits,
  type Env,
  showcaseWallChannelSlug,
} from './infrastructure/config/env'
import { createAdultPublicIdentityHttpGateway } from './infrastructure/gateways/adult-public-identity-http.gateway'
import { createAdultRemovalPurposeHttpGateway } from './infrastructure/gateways/adult-removal-purpose-http.gateway'
import { createFamilyShowcaseRosterV2HttpGateway } from './infrastructure/gateways/family-showcase-roster-v2-http.gateway'
import { createHubAccessHttpGateway } from './infrastructure/gateways/hub-access-http.gateway'
import { createHubActorIdentityHttpGateway } from './infrastructure/gateways/hub-actor-identity-http.gateway'
import { createHubModerationTargetHttpGateway } from './infrastructure/gateways/hub-moderation-target-http.gateway'
import { createLearnerRemovalPurposeHttpGateway } from './infrastructure/gateways/learner-removal-purpose-http.gateway'
import { createMembersHttpGateway } from './infrastructure/gateways/members-http.gateway'
import { createModerationDeliveryHttpGateway } from './infrastructure/gateways/moderation-delivery-http.gateway'
import { createMultiplayerPublicationWithdrawalNotifier } from './infrastructure/gateways/multiplayer-publication-withdrawal.gateway'
import { createProfileMergePurposeHttpGateway } from './infrastructure/gateways/profile-merge-purpose-http.gateway'
import { createPublicationConsentHttpGateway } from './infrastructure/gateways/publication-consent-http.gateway'
import { createStudioArtifactHttpGateway } from './infrastructure/gateways/studio-artifact-http.gateway'
import { createStudioReservationCleanupHttpGateway } from './infrastructure/gateways/studio-reservation-cleanup-http.gateway'
import { createHubSubjectReportAuthority } from './infrastructure/gateways/subject-report-authority-http.gateway'
import { withSentryMirror } from './infrastructure/observability/sentry'
import { DrizzleAdultRemovalPeerRepository } from './infrastructure/persistence/drizzle/adult-removal-peer.repository'
import { DrizzleAttachmentRepository } from './infrastructure/persistence/drizzle/attachment.repository'
import { DrizzleAttachmentObjectCleanupRepository } from './infrastructure/persistence/drizzle/attachment-object-cleanup.repository'
import { DrizzleCommunityAdminRepository } from './infrastructure/persistence/drizzle/community-admin.repository'
import { DrizzleCommunityAgreementsRepository } from './infrastructure/persistence/drizzle/community-agreements.repository'
import { DrizzleCommunityReadRepository } from './infrastructure/persistence/drizzle/community-read.repository'
import { createDbConnection, type DbConnection } from './infrastructure/persistence/drizzle/db'
import { DrizzleGeneralModerationRepository } from './infrastructure/persistence/drizzle/general-moderation.repository'
import { DrizzleGeneralModerationDecisionRepository } from './infrastructure/persistence/drizzle/general-moderation-decision.repository'
import { DrizzleGeneralModerationDeliveryRepository } from './infrastructure/persistence/drizzle/general-moderation-delivery.repository'
import { DrizzleGeneralThreadRepository } from './infrastructure/persistence/drizzle/general-thread.repository'
import { DrizzleInstitutionWallRepository } from './infrastructure/persistence/drizzle/institution-wall.repository'
import { DrizzleLearnerAttachmentCleanupRepository } from './infrastructure/persistence/drizzle/learner-attachment-cleanup.repository'
import { DrizzleLearnerRemovalPeerRepository } from './infrastructure/persistence/drizzle/learner-removal-peer.repository'
import { DrizzleProfileMergeHubRepository } from './infrastructure/persistence/drizzle/profile-merge.repository'
import { DrizzleProtectedReportTargetReader } from './infrastructure/persistence/drizzle/protected-report-target.reader'
import { DrizzleReactionRepository } from './infrastructure/persistence/drizzle/reaction.repository'
import { DrizzleReadStateRepository } from './infrastructure/persistence/drizzle/read-state.repository'
import { DrizzleSchoolWallRepository } from './infrastructure/persistence/drizzle/school-wall.repository'
import { DrizzleShowcaseDeliveryRepository } from './infrastructure/persistence/drizzle/showcase-delivery.repository'
import { DrizzleShowcasePlayStates } from './infrastructure/persistence/drizzle/showcase-play-states.repository'
import { DrizzleStudioCleanupRepository } from './infrastructure/persistence/drizzle/studio-cleanup.repository'
import { DrizzleStudioEventRepository } from './infrastructure/persistence/drizzle/studio-event.repository'
import { DrizzleStudioReservationCleanupRepository } from './infrastructure/persistence/drizzle/studio-reservation-cleanup.repository'
import { DrizzleHubSubjectReportRepository } from './infrastructure/persistence/drizzle/subject-report.reader'
import { DrizzleThreadRepository } from './infrastructure/persistence/drizzle/thread.repository'
import { DrizzleUserDataPurgeRepository } from './infrastructure/persistence/drizzle/user-data-purge.repository'
import { createServer } from './interfaces/http/server'

export interface Application {
  logger: Logger
  start(): Promise<void>
  stop(): Promise<void>
}

/**
 * Chave do advisory lock do ciclo de retenção. O espaço de advisory locks é GLOBAL
 * ao banco compartilhado do monorepo — precisa ser única entre os serviços
 * (members = 30792297..., payments = 8103081227979411315).
 */
const RETENTION_ADVISORY_LOCK_KEY = '51020304050607081'

/**
 * Raiz de composição (injeção de dependências). ÚNICO lugar que instancia adapters
 * concretos e os pluga nos ports. Cresce a cada fatia (spaces/channels/threads/...).
 */
export async function createApplication(env: Env): Promise<Application> {
  const logger = withSentryMirror(
    createLogger({
      level: env.NODE_ENV === 'production' ? 'info' : 'debug',
      pretty: env.NODE_ENV !== 'production',
    }),
  )

  const connection: DbConnection = createDbConnection(env.DATABASE_URL, {
    max: env.DATABASE_POOL_MAX,
  })
  const db = connection.db

  // Adapters
  const communityAdmin = new DrizzleCommunityAdminRepository(db)
  const communityRead = new DrizzleCommunityReadRepository(db)
  const publicationThreadRepo = new DrizzleThreadRepository(db)
  const threadRepo = new DrizzleGeneralThreadRepository(db)
  const reactionRepo = new DrizzleReactionRepository(db)
  const readStateRepo = new DrizzleReadStateRepository(db)
  const moderationRepo = new DrizzleGeneralModerationRepository(db)
  const attachmentRepo = new DrizzleAttachmentRepository(db)
  const actors = new ResolveHubGeneralActorService(
    createHubActorIdentityHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock: () => new Date(),
    }),
  )
  const generalAccess = createHubAccessHttpGateway({
    baseUrl: env.MEMBERS_BASE_URL,
    internalToken: env.MEMBERS_INTERNAL_TOKEN,
  })
  const moderationTargets = createHubModerationTargetHttpGateway({
    baseUrl: env.AUTH_BASE_URL,
    internalToken: env.AUTH_INTERNAL_TOKEN,
  })
  const members = createMembersHttpGateway({
    baseUrl: env.MEMBERS_BASE_URL,
    timeoutMs: env.MEMBERS_REQUEST_TIMEOUT_MS,
    internalToken: env.MEMBERS_INTERNAL_TOKEN,
    // Assina o webhook `/members/webhooks/showcase` (nível do aluno) — o members o verifica.
    hmacSecret: env.GATEWAY_HMAC_SECRET,
    logger,
  })
  // Limpeza de R2 na moderação: ao APAGAR um post do Mural, avisa o BFF do kids a
  // apagar o snapshot jogável + a capa. Sem `KIDS_BFF_BASE_URL` (dev/local) → no-op.
  const studioArtifacts =
    env.KIDS_BFF_BASE_URL || env.ADULT_BFF_BASE_URL
      ? createStudioArtifactHttpGateway({
          baseUrl: env.KIDS_BFF_BASE_URL,
          adultBaseUrl: env.ADULT_BFF_BASE_URL,
          hmacSecret: env.GATEWAY_HMAC_SECRET,
          timeoutMs: env.KIDS_BFF_REQUEST_TIMEOUT_MS,
          logger,
        })
      : noopStudioArtifactGateway
  const limits = attachmentLimits(env)

  // Casos de uso (admin da estrutura)
  const spaceAdmin = new SpaceAdminService(communityAdmin)
  const channelAdmin = new ChannelAdminService(communityAdmin)
  // Exclusão de usuário (painel): purga reações/leitura/mutes-bans.
  const userDataPurgeRepository = new DrizzleUserDataPurgeRepository(db)
  const purgeUserData = new PurgeUserDataService(userDataPurgeRepository)

  // Casos de uso (leitura do aluno, com resolução de acesso)
  // O mural de cada instituição (lote 17): a regra do vínculo lê o participante da clínica com o
  // micro-cache do serviço (mesmo TTL do acesso; o processo da sincronização o apaga na hora).
  const institutionWallRepo = new DrizzleInstitutionWallRepository(db)
  const accessResolution = new AccessResolutionService(
    members,
    institutionWallRepo,
    new MicroCache<boolean>(accessCacheTtlMs(env)),
    generalAccess,
  )
  // Apelido público do adulto (proposta Família): o Auth é a fonte única do nome adulto.
  const adultNames = new AdultAuthorNames(
    env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
      ? createAdultPublicIdentityHttpGateway({
          baseUrl: env.AUTH_BASE_URL,
          internalToken: env.AUTH_INTERNAL_TOKEN,
          timeoutMs: env.MEMBERS_REQUEST_TIMEOUT_MS,
        })
      : undefined,
  )
  if (!env.AUTH_BASE_URL || !env.AUTH_INTERNAL_TOKEN)
    logger.warn('hub.adult_nicknames_disabled', {
      hint: 'AUTH_BASE_URL/AUTH_INTERNAL_TOKEN ausentes: adultos não publicam (sem apelido do Auth)',
    })
  // Mural "Da minha família": o roster atual vem do Auth; sem ele a aba responde indisponível.
  const familyShowcase = new FamilyShowcaseService({
    roster:
      env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
        ? createFamilyShowcaseRosterV2HttpGateway({
            baseUrl: env.AUTH_BASE_URL,
            internalToken: env.AUTH_INTERNAL_TOKEN,
            timeoutMs: env.MEMBERS_REQUEST_TIMEOUT_MS,
          })
        : undefined,
    threads: threadRepo,
    adultNames,
    members,
  })
  if (!familyShowcase.configured)
    logger.warn('hub.family_showcase_disabled', {
      hint: 'AUTH_BASE_URL/AUTH_INTERNAL_TOKEN ausentes: o Mural da família responde indisponível',
    })
  const readCommunity = new ReadCommunityService(
    communityRead,
    accessResolution,
    readStateRepo,
    threadRepo,
    () => new Date(),
  )
  const threadService = new ThreadService(
    communityRead,
    accessResolution,
    threadRepo,
    reactionRepo,
    moderationRepo,
    attachmentRepo,
    limits,
    () => new Date(),
    () => randomUUID(),
    members,
    adultNames,
  )
  const attachmentService = new AttachmentService(
    attachmentRepo,
    communityRead,
    accessResolution,
    threadRepo,
    limits,
    () => new Date(),
    () => randomUUID(),
  )
  const reactionService = new ReactionService(
    communityRead,
    accessResolution,
    threadRepo,
    reactionRepo,
    moderationRepo,
    () => new Date(),
  )
  const readStateService = new ReadStateService(
    communityRead,
    accessResolution,
    readStateRepo,
    () => new Date(),
  )
  const reportService = new ReportService(
    accessResolution,
    new DrizzleProtectedReportTargetReader(db),
  )
  // P1-14: escolha do responsável sobre publicar criações nos espaços do Sistema Zero.
  const publicationConsent =
    env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
      ? createPublicationConsentHttpGateway({
          baseUrl: env.AUTH_BASE_URL,
          internalToken: env.AUTH_INTERNAL_TOKEN,
        })
      : undefined
  if (!publicationConsent)
    logger.warn('hub.publication_consent_disabled', {
      hint: 'AUTH_BASE_URL/AUTH_INTERNAL_TOKEN ausentes: envios de crianças ao Mural ficam indisponíveis',
    })
  // MP-25: o post de vitrine que sai do ar avisa as salas da publicação no Multiplayer.
  const publicationWithdrawals = createMultiplayerPublicationWithdrawalNotifier({
    url: env.MULTIPLAYER_REVOCATION_URL,
    token: env.MULTIPLAYER_REVOCATION_TOKEN,
    logger,
  })
  const showcaseService = new ShowcaseService(
    communityRead,
    publicationThreadRepo,
    members,
    () => new Date(),
    () => randomUUID(),
    accessResolution,
    {
      channelSlug: showcaseWallChannelSlug(env),
      adultWalls: new Set(['mural-dos-criadores-adulto']),
      consent: publicationConsent ?? { current: async () => 'temporarily_unavailable' as const },
      // A licença da Mostra adulta só se resolve com a identidade atual da sessão.
      qualifyActor: (actor) => actors.resolve(actor),
      adultNames,
      publications: publicationWithdrawals,
    },
  )
  const deliverStudioCleanups = new DeliverStudioCleanupsService(
    new DrizzleStudioCleanupRepository(db),
    studioArtifacts,
    () => new Date(),
  )
  const deliverReservationCleanups = new DeliverStudioReservationCleanupsService(
    new DrizzleStudioReservationCleanupRepository(db),
    createStudioReservationCleanupHttpGateway({
      baseUrl: env.KIDS_BFF_BASE_URL,
      adultBaseUrl: env.ADULT_BFF_BASE_URL,
      hmacSecret: env.GATEWAY_HMAC_SECRET,
      timeoutMs: env.KIDS_BFF_REQUEST_TIMEOUT_MS,
      logger,
    }),
    () => new Date(),
  )
  const moderationService = new GeneralModerationService({
    threads: threadRepo,
    moderation: moderationRepo,
    decisions: new DrizzleGeneralModerationDecisionRepository(db),
    targets: moderationTargets,
    reads: (context) =>
      new ModerationService(
        threadRepo,
        new DrizzleGeneralModerationRepository(db, context),
        new DrizzleAttachmentRepository(db, context),
        () => new Date(),
      ),
    clock: () => new Date(),
    publications: publicationWithdrawals,
  })

  // Readiness (`/readyz`, healthcheck do Railway): só promove a réplica quando o
  // banco responde — sem isto o redeploy promove uma réplica que ainda não fala
  // com o Postgres e o gateway vê 5xx.
  const readiness = async () => {
    const checks: Record<string, string> = { db: 'ok' }
    try {
      await connection.sql`select 1`
    } catch {
      checks.db = 'error'
    }
    return { ready: checks.db === 'ok', checks }
  }

  const adultRemovalPeer =
    env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
      ? new AdultRemovalPeerService(
          createAdultRemovalPurposeHttpGateway({
            baseUrl: env.AUTH_BASE_URL,
            internalToken: env.AUTH_INTERNAL_TOKEN,
            clock: () => new Date(),
          }),
          new DrizzleAdultRemovalPeerRepository(db, () => new Date()),
          () => new Date(),
        )
      : undefined
  // Exclusão definitiva do perfil da criança (lote 6): o par Hub e a fila dos anexos no R2.
  const learnerRemovalPeer =
    env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
      ? new LearnerRemovalPeerService(
          createLearnerRemovalPurposeHttpGateway({
            baseUrl: env.AUTH_BASE_URL,
            internalToken: env.AUTH_INTERNAL_TOKEN,
          }),
          new DrizzleLearnerRemovalPeerRepository(db, () => new Date()),
          () => new Date(),
        )
      : undefined
  // Lote M do Sistema Zero Escola: o par Hub da junção do perfil da escola no da família.
  const profileMergePeer =
    env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
      ? new ProfileMergeHubPeerService({
          repository: new DrizzleProfileMergeHubRepository(db),
          purpose: createProfileMergePurposeHttpGateway({
            baseUrl: env.AUTH_BASE_URL,
            internalToken: env.AUTH_INTERNAL_TOKEN,
          }),
        })
      : undefined
  const generalModerationDeliveries = new DrizzleGeneralModerationDeliveryRepository(db)
  const server = createServer({
    communityAgreements: {
      actors,
      service: new CommunityAgreementsService(new DrizzleCommunityAgreementsRepository(db)),
      internalToken: env.INTERNAL_API_TOKEN,
    },
    moderationDelivery: {
      repository: generalModerationDeliveries,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    env,
    logger,
    accountDeletionFence: userDataPurgeRepository,
    learnerRemoval: {
      ...(learnerRemovalPeer ? { service: learnerRemovalPeer } : {}),
      attachments: new DrizzleLearnerAttachmentCleanupRepository(db, () => new Date()),
      objects: new DrizzleAttachmentObjectCleanupRepository(db, () => new Date()),
      internalToken: env.INTERNAL_API_TOKEN,
    },
    ...(profileMergePeer
      ? { profileMergePeer: { service: profileMergePeer, internalToken: env.INTERNAL_API_TOKEN } }
      : {}),
    ...(adultRemovalPeer
      ? { adultRemovalPeer: { service: adultRemovalPeer, internalToken: env.INTERNAL_API_TOKEN } }
      : {}),
    readiness,
    spaces: {
      actors,
      read: readCommunity,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    threads: {
      actors,
      threads: threadService,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    attachments: {
      actors,
      attachments: attachmentService,
      requireAdminEnabled: env.REQUIRE_ADMIN,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    reactions: {
      actors,
      reactions: reactionService,
      readState: readStateService,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    report: {
      actors,
      report: reportService,
      // Retorno da moderação e pedido de revisão (Famílias e Escolas, lote 7).
      feedback: new ModerationFeedbackService(
        communityRead,
        threadRepo,
        moderationRepo,
        () => new Date(),
      ),
      internalToken: env.INTERNAL_API_TOKEN,
    },
    showcase: {
      cleanups: deliverStudioCleanups,
      reservationCleanups: deliverReservationCleanups,
      delivery: new GetShowcaseDeliveryService(new DrizzleShowcaseDeliveryRepository(db)),
      showcase: showcaseService,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    familyShowcase: { service: familyShowcase, internalToken: env.INTERNAL_API_TOKEN },
    admin: {
      requireAdminEnabled: env.REQUIRE_ADMIN,
      internalToken: env.INTERNAL_API_TOKEN,
      spaces: spaceAdmin,
      channels: channelAdmin,
      purgeUserData,
    },
    moderation: {
      actors,
      requireAdminEnabled: env.REQUIRE_ADMIN,
      internalToken: env.INTERNAL_API_TOKEN,
      moderation: moderationService,
      // MP-48: o estado das publicações do Mural para a fila do Multiplayer no Admin.
      showcasePlays: new DrizzleShowcasePlayStates(db),
    },
    // S2S direto members→hub (HMAC — report dos pais). NUNCA expor no gateway.
    internal: {
      showcase: showcaseService,
      webhookSecret: env.GATEWAY_HMAC_SECRET,
      toleranceSeconds: env.HMAC_TOLERANCE_SECONDS,
    },
    weeklyParentReportGames: createWeeklyParentReportGames({
      db,
      authBaseUrl: env.AUTH_BASE_URL,
      authInternalToken: env.AUTH_INTERNAL_TOKEN,
      parentReportHmacSecret: env.MEMBERS_PARENT_REPORT_HMAC_SECRET,
      toleranceSeconds: env.HMAC_TOLERANCE_SECONDS,
      clock: () => new Date(),
    }),
    subjectReport: {
      service: new HubSubjectReportService(
        createHubSubjectReportAuthority({
          actors: createHubActorIdentityHttpGateway({
            baseUrl: env.AUTH_BASE_URL,
            internalToken: env.AUTH_INTERNAL_TOKEN,
            clock: () => new Date(),
          }),
          baseUrl: env.AUTH_BASE_URL,
          internalToken: env.AUTH_INTERNAL_TOKEN,
          clock: () => new Date(),
        }),
        new DrizzleHubSubjectReportRepository(db),
      ),
      webhookSecret: env.GATEWAY_HMAC_SECRET,
      toleranceSeconds: env.HMAC_TOLERANCE_SECONDS,
    },
    // O mural de cada instituição (lote 17): a sincronização (consumidor HMAC `institutions` pela
    // borda) e o "tirar do ar" de quem cuida do mural.
    institution: {
      walls: new InstitutionWallService(
        institutionWallRepo,
        accessResolution,
        () => new Date(),
        () => randomUUID(),
      ),
      internalToken: env.INTERNAL_API_TOKEN,
    },
    // C4: o mural da escola. Só o serviço das escolas chega (HMAC pela borda), com a autoridade
    // de agora já resolvida; o hub guarda o envio e a decisão presa à revisão do jogo.
    schoolWall: {
      walls: new SchoolWallService(
        new DrizzleSchoolWallRepository(db),
        () => new Date(),
        () => randomUUID(),
      ),
      internalToken: env.INTERNAL_API_TOKEN,
    },
  })

  let cleanupTimer: ReturnType<typeof setInterval> | null = null
  let deliveryTimer: ReturnType<typeof setInterval> | null = null
  let deliveryCycle: Promise<void> | null = null
  let artifactCleanupTimer: ReturnType<typeof setInterval> | null = null
  let artifactCleanupCycle: Promise<void> | null = null
  const runArtifactCleanups = () => {
    if (artifactCleanupCycle) return
    artifactCleanupCycle = deliverStudioCleanups
      .drain()
      .then(() => deliverReservationCleanups.drain())
      .then(() => undefined)
      .catch((error) =>
        logger.error('studio.cleanup.delivery_failed', {
          error: error instanceof Error ? error.message : String(error),
        }),
      )
      .finally(() => {
        artifactCleanupCycle = null
      })
  }
  const deliverShowcase = new DeliverShowcaseService(
    new DrizzleShowcaseDeliveryRepository(db),
    members,
    () => new Date(),
  )
  const deliverStudioEvents = new DeliverStudioEventsService(
    new DrizzleStudioEventRepository(db),
    members,
    () => new Date(),
  )
  const deliverGeneralModeration = new DeliverGeneralModerationService(
    generalModerationDeliveries,
    createModerationDeliveryHttpGateway({
      baseUrl: env.MEMBERS_BASE_URL,
      internalToken: env.MEMBERS_INTERNAL_TOKEN,
    }),
    () => new Date(),
  )
  const runDeliveries = () => {
    if (deliveryCycle) return
    deliveryCycle = (async () => {
      // Bound each cycle; leases let other replicas work without duplicate claims.
      for (let i = 0; i < 5; i++) {
        const course = await deliverShowcase.execute()
        const studio = await deliverStudioEvents.execute()
        const moderation = await deliverGeneralModeration.execute()
        if (!course && !studio && !moderation) break
      }
    })()
      .catch((error) => {
        logger.error('showcase.delivery.failed', {
          error: error instanceof Error ? error.message : String(error),
        })
      })
      .finally(() => {
        deliveryCycle = null
      })
  }

  // Retenção do dedupe de webhooks (fora do hot path). Advisory xact-lock → só uma
  // réplica limpa por ciclo (solta sozinho no commit/crash).
  const runRetentionCycle = async () => {
    await connection.sql.begin(async (gate) => {
      const [row] = await gate`
        select pg_try_advisory_xact_lock(${RETENTION_ADVISORY_LOCK_KEY}::bigint) as locked
      `
      if (!row?.locked) return
      // ⚠️ Passamos ISO STRING (não `Date`) como parâmetro: no runtime Bun+postgres.js do
      // container de prod, bindar um `Date` estourava "argument must be of type string …
      // Received an instance of Date" → `retention.cleanup.failed` a cada ciclo (a poda
      // NUNCA rodava). Texto ISO vs timestamptz é comparado direto pelo Postgres.
      const cutoff = new Date(Date.now() - env.PROCESSED_WEBHOOKS_RETENTION_DAYS * 86_400_000)
      const deleted = await gate`
        delete from hub.processed_webhooks where processed_at < ${cutoff.toISOString()}
      `
      if (deleted.count > 0) logger.info('retention.pruned', { processedWebhooks: deleted.count })
      // Anexos órfãos (upload abandonado, nunca vinculado a tópico/comentário). O
      // objeto no R2 é do BFF (member-shell); aqui só limpamos o metadado.
      const orphanCutoff = new Date(Date.now() - env.ATTACHMENT_ORPHAN_RETENTION_HOURS * 3_600_000)
      const orphans = await gate`
        delete from hub.attachments
        where status = 'pending_upload' and created_at < ${orphanCutoff.toISOString()}
      `
      if (orphans.count > 0) logger.info('retention.pruned', { orphanAttachments: orphans.count })
    })
  }

  return {
    logger,
    async start() {
      runDeliveries()
      runArtifactCleanups()
      artifactCleanupTimer = setInterval(runArtifactCleanups, 5_000)
      deliveryTimer = setInterval(runDeliveries, 5_000)
      cleanupTimer = setInterval(() => {
        void runRetentionCycle().catch((error) =>
          logger.error('retention.cleanup.failed', {
            error: error instanceof Error ? error.message : String(error),
          }),
        )
      }, env.RETENTION_CLEANUP_INTERVAL_MS)
      // `::` = dual-stack — necessário p/ o private networking do Railway (IPv6).
      server.listen({ port: env.PORT, hostname: env.HOST })
      logger.info('http.listening', { port: env.PORT, host: env.HOST })
    },
    async stop() {
      if (cleanupTimer) clearInterval(cleanupTimer)
      if (deliveryTimer) clearInterval(deliveryTimer)
      if (artifactCleanupTimer) clearInterval(artifactCleanupTimer)
      await artifactCleanupCycle
      await deliveryCycle
      await server.stop()
      await connection.close()
      logger.info('app.stopped')
    },
  }
}
