import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
import type { FamilyTier } from '@sistemazero/core/family-tier'
import { hubSubjectSnapshotForIdentity } from '@sistemazero/core/hub-moderation-delivery'
import { ShowcasePublicationNotificationSchema } from '@sistemazero/core/hub-showcase-delivery'
import {
  INSTITUTION_GRADES,
  type InstitutionGrade,
  isInstitutionKind,
  type WallKind,
  type WallModerationSource,
  type WallRemovedBy,
} from '@sistemazero/core/institutions'
import {
  LearningDeliveryActorSchema,
  LearningShowcaseSourceSchema,
} from '@sistemazero/core/learning-identity'
import type { Logger } from '@sistemazero/core/logging'
import type { Attachment } from '../../src/domain/attachment/attachment'
import {
  ConcurrencyConflictError,
  DuplicateSlugError,
  PostingNotAllowedError,
} from '../../src/domain/hub-errors'
import type { HubActorIdentityContext } from '../../src/domain/identity/hub-actor-identity'
import {
  type HubSubjectSnapshot,
  hubSubjectSnapshot,
  sameHubSubject,
} from '../../src/domain/identity/hub-general-context'
import type { MuteBan, MuteBanKind } from '../../src/domain/moderation/mute-ban'
import { isActiveMuteBan } from '../../src/domain/moderation/mute-ban'
import type {
  AttachmentRepository,
  CreateAttachmentInput,
} from '../../src/domain/ports/attachment-repository.port'
import type {
  ChannelFields,
  CommunityAdminRepository,
  ListSpacesAdminFilter,
  SpaceFields,
} from '../../src/domain/ports/community-admin-repository.port'
import type { CommunityReadRepository } from '../../src/domain/ports/community-read-repository.port'
import type {
  CreateInstitutionWallInput,
  InstitutionWallRecord,
  InstitutionWallRepository,
  InstitutionWallTransaction,
  UpdateInstitutionWallInput,
} from '../../src/domain/ports/institution-wall-repository.port'
import type {
  ChallengeEntryArgs,
  ClubContributionArgs,
  CourseAccessResult,
  MembersGateway,
  MuralCommentArgs,
  MuralModerationMessageArgs,
  PlaysMilestoneArgs,
  ShowcaseEligibilityArgs,
  ShowcaseEligibilityResult,
  ShowcasePublishedArgs,
  StandaloneShowcaseArgs,
} from '../../src/domain/ports/members-gateway.port'
import type {
  AppealRecord,
  AuthorModeratedRow,
  CreateAppealInput,
  CreateMuteBanInput,
  CreateReportInput,
  ModeratableTarget,
  ModerationActionInput,
  ModerationRepository,
  PendingItem,
  ReportedContent,
  ReporterReportRow,
  ReportRecord,
  ReportStatus,
} from '../../src/domain/ports/moderation-repository.port'
import type { ProcessedWebhookRepository } from '../../src/domain/ports/processed-webhook-repository.port'
import type {
  ReactionRepository,
  ReactionSummaryItem,
  ReactionTarget,
} from '../../src/domain/ports/reaction-repository.port'
import type { ReadStateRepository } from '../../src/domain/ports/read-state-repository.port'
import type { StudioPublicationEvent } from '../../src/domain/ports/studio-event-repository.port'
import { studioPublicationEventAt } from '../../src/domain/ports/studio-event-repository.port'
import type {
  StudioReservationInput,
  StudioReservationOutcome,
} from '../../src/domain/ports/studio-reservation-repository.port'
import type {
  AuthorActivity,
  ContentMutationScope,
  CreateCommentInput,
  CreateShowcaseThreadInput,
  CreateThreadInput,
  DeleteOwnCommentInput,
  DeleteOwnCommentOutcome,
  FirstVisibleCommentsOpts,
  ListCommentsOpts,
  ListThreadsOpts,
  MoveShowcaseThreadInput,
  ShowcaseSourceRow,
  ThreadRepository,
  UpdateShowcaseThreadInput,
} from '../../src/domain/ports/thread-repository.port'
import type { FamilyShowcaseReadContext } from '../../src/domain/showcase/family-showcase-read-context'
import { learningPublicationNotification } from '../../src/domain/showcase/learning-publication-authority'
import type { Audience, Channel, Space } from '../../src/domain/space/space'
import type { Comment, Thread } from '../../src/domain/thread/thread'

export const silentLogger: Logger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
}

/**
 * A marca do Mural dos Criadores que a migration `0027` (e o seed) gravam (lote 17): o fake marca
 * pelo slug quando o teste não diz a marca, como o banco depois da migration.
 */
function creatorsWallMark(fields: Pick<SpaceFields, 'slug' | 'audience'>): WallKind | null {
  return (fields.slug === CREATOR_SHOWCASE_SLUGS.kids && fields.audience === 'kids') ||
    (fields.slug === CREATOR_SHOWCASE_SLUGS.adult && fields.audience === 'adult')
    ? 'criadores'
    : null
}

/** Fake in-memory de `CommunityAdminRepository` + `CommunityReadRepository`. */
export class InMemoryCommunityAdminRepository
  implements CommunityAdminRepository, CommunityReadRepository
{
  spaces: Space[] = []
  channels: Channel[] = []
  /** Os posts (para `wallGrades`); o helper liga ao fake de tópicos. */
  threadsSource: () => Thread[] = () => []

  async listSpacesAdmin(filter: ListSpacesAdminFilter): Promise<{ items: Space[]; total: number }> {
    let items = [...this.spaces]
    if (filter.audience) items = items.filter((s) => s.audience === filter.audience)
    if (filter.status) items = items.filter((s) => s.status === filter.status)
    if (filter.q) {
      const q = filter.q.toLowerCase()
      items = items.filter(
        (s) => s.name.toLowerCase().includes(q) || s.slug.toLowerCase().includes(q),
      )
    }
    items.sort((a, b) => a.sortOrder - b.sortOrder)
    const total = items.length
    return { items: items.slice(filter.offset, filter.offset + filter.limit), total }
  }

  async findSpaceById(id: string): Promise<Space | null> {
    return this.spaces.find((s) => s.id === id) ?? null
  }

  async createSpace(fields: SpaceFields): Promise<Space> {
    if (this.spaces.some((s) => s.slug === fields.slug)) throw new DuplicateSlugError()
    const now = new Date()
    const maxOrder = this.spaces
      .filter((s) => s.audience === fields.audience)
      .reduce((m, s) => Math.max(m, s.sortOrder + 1), 0)
    const { wallKind, ...rest } = fields
    const space: Space = {
      id: randomUUID(),
      version: 0,
      ...rest,
      sortOrder: maxOrder,
      wallKind: wallKind === undefined ? creatorsWallMark(fields) : wallKind,
      institution: null,
      createdAt: now,
      updatedAt: now,
    }
    this.spaces.push(space)
    return space
  }

  async updateSpace(space: Space): Promise<boolean> {
    const idx = this.spaces.findIndex((s) => s.id === space.id && s.version === space.version)
    if (idx === -1) return false
    if (this.spaces.some((s) => s.slug === space.slug && s.id !== space.id)) {
      throw new DuplicateSlugError()
    }
    this.spaces[idx] = { ...space, version: space.version + 1, updatedAt: new Date() }
    return true
  }

  async deleteSpace(id: string): Promise<boolean> {
    const before = this.spaces.length
    this.spaces = this.spaces.filter((s) => s.id !== id)
    this.channels = this.channels.filter((c) => c.spaceId !== id)
    return this.spaces.length < before
  }

  async listSpaceIds(audience: Audience): Promise<string[]> {
    return this.spaces
      .filter((s) => s.audience === audience)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((s) => s.id)
  }

  async reorderSpaces(audience: Audience, orderedIds: string[]): Promise<void> {
    orderedIds.forEach((id, i) => {
      const s = this.spaces.find((x) => x.id === id && x.audience === audience)
      if (s) s.sortOrder = i
    })
  }

  async listChannelsBySpace(spaceId: string): Promise<Channel[]> {
    return this.channels
      .filter((c) => c.spaceId === spaceId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
  }

  async findChannelById(id: string): Promise<Channel | null> {
    return this.channels.find((c) => c.id === id) ?? null
  }

  async createChannel(spaceId: string, fields: ChannelFields): Promise<Channel> {
    if (this.channels.some((c) => c.spaceId === spaceId && c.slug === fields.slug)) {
      throw new DuplicateSlugError()
    }
    const now = new Date()
    const maxOrder = this.channels
      .filter((c) => c.spaceId === spaceId)
      .reduce((m, c) => Math.max(m, c.sortOrder + 1), 0)
    const channel: Channel = {
      id: randomUUID(),
      version: 0,
      spaceId,
      ...fields,
      sortOrder: maxOrder,
      segment: null,
      createdAt: now,
      updatedAt: now,
    }
    this.channels.push(channel)
    return channel
  }

  async updateChannel(channel: Channel): Promise<boolean> {
    const idx = this.channels.findIndex((c) => c.id === channel.id && c.version === channel.version)
    if (idx === -1) return false
    if (
      this.channels.some(
        (c) => c.spaceId === channel.spaceId && c.slug === channel.slug && c.id !== channel.id,
      )
    ) {
      throw new DuplicateSlugError()
    }
    this.channels[idx] = { ...channel, version: channel.version + 1, updatedAt: new Date() }
    return true
  }

  async deleteChannel(id: string): Promise<boolean> {
    const before = this.channels.length
    this.channels = this.channels.filter((c) => c.id !== id)
    return this.channels.length < before
  }

  async listChannelIds(spaceId: string): Promise<string[]> {
    return this.channels
      .filter((c) => c.spaceId === spaceId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((c) => c.id)
  }

  async reorderChannels(spaceId: string, orderedIds: string[]): Promise<void> {
    orderedIds.forEach((id, i) => {
      const c = this.channels.find((x) => x.id === id && x.spaceId === spaceId)
      if (c) c.sortOrder = i
    })
  }

  // ── CommunityReadRepository (status='active') ───────────────────────────────
  async listActiveSpaces(audience: Audience): Promise<Space[]> {
    return this.spaces
      .filter((s) => s.audience === audience && s.status === 'active' && !s.institution)
      .sort((a, b) => a.sortOrder - b.sortOrder)
  }

  async findActiveSpaceById(id: string): Promise<Space | null> {
    return this.spaces.find((s) => s.id === id && s.status === 'active') ?? null
  }

  async findActiveSpaceBySlug(slug: string): Promise<Space | null> {
    return this.spaces.find((s) => s.slug === slug && s.status === 'active') ?? null
  }

  async listActiveChannels(spaceId: string): Promise<Channel[]> {
    return this.channels
      .filter((c) => c.spaceId === spaceId && c.status === 'active')
      .sort((a, b) => a.sortOrder - b.sortOrder)
  }

  async findActiveChannelById(id: string): Promise<Channel | null> {
    return this.channels.find((c) => c.id === id && c.status === 'active') ?? null
  }

  async findSpaceByChannelId(channelId: string): Promise<Space | null> {
    const channel = this.channels.find((c) => c.id === channelId)
    return channel ? (this.spaces.find((s) => s.id === channel.spaceId) ?? null) : null
  }

  async listInstitutionWalls(institutionIds: readonly string[]): Promise<Space[]> {
    return this.spaces
      .filter(
        (s) => s.status === 'active' && s.institution && institutionIds.includes(s.institution.id),
      )
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  async wallGrades(channelId: string): Promise<InstitutionGrade[]> {
    const present = new Set(
      this.threadsSource()
        .filter((t) => t.channelId === channelId && t.status === 'visible' && t.authorGrade)
        .map((t) => t.authorGrade),
    )
    return INSTITUTION_GRADES.filter((grade) => present.has(grade))
  }
}

/**
 * Fake de `InstitutionWallRepository` (lote 17) sobre o fake da estrutura: o servidor da
 * instituição, os canais e os participantes da clínica.
 */
export class InMemoryInstitutionWallRepository implements InstitutionWallRepository {
  readonly participants = new Map<string, Set<string>>()
  readonly versions = new Map<string, number>()
  constructor(private readonly structure: InMemoryCommunityAdminRepository) {}

  async inTransaction<T>(
    _institutionId: string,
    work: (tx: InstitutionWallTransaction) => Promise<T>,
  ): Promise<T> {
    const structure = this.structure
    const participants = this.participants
    const versions = this.versions
    const tx: InstitutionWallTransaction = {
      async findByInstitution(institutionId): Promise<InstitutionWallRecord | null> {
        const space = structure.spaces.find((s) => s.institution?.id === institutionId)
        return space
          ? { spaceId: space.id, slug: space.slug, syncVersion: versions.get(space.id) ?? 0 }
          : null
      },
      async createWall(input: CreateInstitutionWallInput) {
        if (structure.spaces.some((s) => s.slug === input.slug)) throw new DuplicateSlugError()
        structure.spaces.push({
          id: input.spaceId,
          version: 0,
          slug: input.slug,
          name: input.name,
          description: null,
          iconUrl: null,
          audience: 'kids',
          accessConfig: { visibility: 'role_gated', courses: [], communities: [], roles: [] },
          requiresApproval: true,
          teaserWhenLocked: false,
          sortOrder: structure.spaces.length,
          status: 'active',
          wallKind: 'instituicao',
          institution: {
            id: input.institutionId,
            kind: input.kind,
            name: input.name,
            status: input.status,
            open: input.open,
          },
          createdAt: input.now,
          updatedAt: input.now,
        })
        versions.set(input.spaceId, input.version)
        for (const [index, channel] of input.channels.entries())
          structure.channels.push({
            id: channel.id,
            version: 0,
            spaceId: input.spaceId,
            slug: channel.slug,
            name: channel.name,
            topic: null,
            accessConfig: null,
            postingPolicy: 'staff_only',
            requiresApproval: null,
            sortOrder: index,
            status: 'active',
            segment: channel.segment,
            createdAt: input.now,
            updatedAt: input.now,
          })
      },
      async updateWall(input: UpdateInstitutionWallInput) {
        const space = structure.spaces.find((s) => s.id === input.spaceId)
        if (!space?.institution) return
        space.name = input.name
        space.status = input.status === 'encerrada' ? 'archived' : 'active'
        space.institution = {
          ...space.institution,
          kind: input.kind,
          name: input.name,
          status: input.status,
          open: input.open,
        }
        space.version += 1
        space.updatedAt = input.now
        versions.set(space.id, input.version)
      },
      async replaceParticipants(spaceId, profileIds) {
        participants.set(spaceId, new Set(profileIds))
      },
    }
    return work(tx)
  }

  async isParticipant(spaceId: string, profileId: string): Promise<boolean> {
    return this.participants.get(spaceId)?.has(profileId) ?? false
  }
}

/** `(t,id) < (t2,id2)` lexicográfico (timestamp, depois id). */
function ltPos(aT: Date, aId: string, bT: Date, bId: string): boolean {
  if (aT.getTime() !== bT.getTime()) return aT.getTime() < bT.getTime()
  return aId < bId
}

/** Fake in-memory de `ThreadRepository`. */
export class InMemoryThreadRepository implements ThreadRepository {
  beforeParticipation?: (
    context: HubActorIdentityContext | undefined,
    channelId: string,
  ) => Promise<void>
  scopeForChannel?: (channelId: string) => Pick<Space, 'id' | 'institution'> | undefined
  readonly movedWhileModerated = new Set<string>()

  targetScopeMatches(target: 'thread' | 'comment', id: string, scope: ContentMutationScope) {
    const comment = target === 'comment' ? this.comments.find((item) => item.id === id) : null
    if (target === 'comment' && (!comment || comment.hiddenByMove)) return false
    const thread = this.threads.find((item) => item.id === (comment?.threadId ?? id))
    return Boolean(thread && this.matchesScope(thread, scope))
  }

  private matchesScope(thread: Thread, scope?: ContentMutationScope) {
    if (!scope) return true
    if ('channelId' in scope && scope.channelId !== thread.channelId) return false
    if (scope.kind === 'channel') return true
    const space = this.scopeForChannel?.(thread.channelId)
    return scope.kind === 'space'
      ? space?.id === scope.spaceId
      : space?.institution?.id === scope.institutionId.toLowerCase() &&
          space.institution.kind === scope.institutionKind
  }
  audienceForChannel?: (channelId: string) => 'adult' | 'kids' | undefined
  /** O canal é de um mural de instituição? (lote 17: o perfil público não lê esses murais). */
  institutionForChannel?: (channelId: string) => boolean
  /** Os participantes do mural da clínica (lote 17); o helper liga ao fake do mural. */
  wallParticipants?: (spaceId: string) => ReadonlySet<string>
  /** As reações (lote 17: trocar de mural apaga as do post e dos comentários). */
  reactions: InMemoryReactionRepository | null = null
  threads: Thread[] = []
  comments: Comment[] = []
  /** Wireado pelo helper de teste: o vínculo de anexos é atômico com o create. */
  attachments: InMemoryAttachmentRepository | null = null

  async createThread(input: CreateThreadInput): Promise<Thread> {
    await this.beforeParticipation?.(input.context, input.channelId)
    const thread: Thread = {
      id: input.id,
      version: 0,
      channelId: input.channelId,
      authorId: input.authorId,
      authorAccountId: input.authorAccountId,
      ...(input.context ? { authorSubject: hubSubjectSnapshot(input.context) } : {}),
      title: input.title,
      slug: input.slug,
      body: input.body,
      isPinned: false,
      isLocked: false,
      status: input.status,
      publishedKidsBand: input.publishedKidsBand ?? null,
      commentCount: 0,
      isShowcase: false,
      authorDisplayName: input.authorDisplayName,
      authorPublic: input.authorPublic,
      coverImageUrl: null,
      playId: input.playId ?? null,
      playsCount: 0,
      challengeKey: null,
      studioMeta: null,
      gameUpdatedAt: null,
      authorGrade: null,
      lastActivityAt: input.now,
      createdAt: input.now,
      editedAt: null,
    }
    this.threads.push(thread)
    if (input.attachmentIds.length > 0) {
      this.attachments?.linkMany(input.attachmentIds, { threadId: thread.id })
    }
    return thread
  }

  async listByAuthor(
    authorId: string,
    limit: number,
    _context?: HubActorIdentityContext,
    audienceBand?: AgeBand | null,
  ): Promise<Thread[]> {
    return this.threads
      .filter(
        (t) =>
          t.authorId === authorId &&
          t.status === 'visible' &&
          (audienceBand === undefined ||
            this.audienceForChannel?.(t.channelId) !== 'kids' ||
            this.institutionForChannel?.(t.channelId) ||
            (t.publishedKidsBand === audienceBand && audienceBand !== null)),
      )
      .sort((a, b) => b.lastActivityAt.getTime() - a.lastActivityAt.getTime())
      .slice(0, limit)
  }

  /**
   * Espelho do repositório de PUBLICAÇÃO (Drizzle): a linha que ele devolve não leva o vínculo de
   * sujeito. Quem o projeta são as leituras gerais e o `/jogar` (`projectGeneralSubjects`), a
   * partir do vínculo gravado com a prova da aula (`learning_publication_subjects`) ou, no Estúdio
   * livre e na oficina (achados 1 e 2), com a sessão de quem publicou (`general_content_subjects`).
   */
  private publicationRow(thread: Thread): Thread {
    const { authorSubject: _binding, ...row } = thread
    return row
  }
  private publicationSubject(input: CreateShowcaseThreadInput): HubSubjectSnapshot | null {
    if (!input.learningAuthority) return input.generalSubject ?? null
    const source = LearningShowcaseSourceSchema.parse(input.learningAuthority.source),
      identity = source.identity
    return hubSubjectSnapshotForIdentity(identity, source.learnerProfileCreatedAt)
  }

  /** Dedupe da vitrine: chave de idempotência → id do tópico (a chave não é do domínio). */
  private readonly showcaseKeys = new Map<string, string>()
  /** Identidade do projeto: id do tópico → chave (a chave não é do domínio). */
  readonly sourceKeys = new Map<string, string>()
  private linkable(t: Thread) {
    return t.isShowcase && ['visible', 'hidden', 'pending'].includes(t.status)
  }
  private sourceHolder(sourceKey: string): Thread | null {
    for (const [id, key] of this.sourceKeys)
      if (key === sourceKey) {
        const t = this.threads.find((x) => x.id === id)
        if (t && this.linkable(t)) return t
      }
    return null
  }
  async findShowcaseSourcesByKeys(
    authorId: string,
    sourceKeys: readonly string[],
  ): Promise<ShowcaseSourceRow[]> {
    const wanted = new Set(sourceKeys)
    const rows: ShowcaseSourceRow[] = []
    for (const [id, key] of this.sourceKeys) {
      if (!wanted.has(key)) continue
      const t = this.threads.find((x) => x.id === id)
      if (!t || t.authorId !== authorId || !this.linkable(t)) continue
      rows.push({
        sourceKey: key,
        threadId: t.id,
        channelId: t.channelId,
        playId: t.playId,
        status: t.status,
      })
    }
    return rows
  }
  async findShowcaseBySourceKey(sourceKey: string): Promise<Thread | null> {
    const holder = this.sourceHolder(sourceKey)
    return holder ? this.publicationRow(holder) : null
  }
  async adoptShowcaseSource(authorId: string, playId: string, sourceKey: string) {
    const holder = this.sourceHolder(sourceKey)
    if (holder) return this.publicationRow(holder)
    const t = this.threads.find(
      (x) =>
        x.authorId === authorId &&
        x.playId === playId &&
        this.linkable(x) &&
        !this.sourceKeys.has(x.id),
    )
    if (!t) return null
    this.sourceKeys.set(t.id, sourceKey)
    return this.publicationRow(t)
  }
  async findFinalizedReservationThread(authorId: string, context: string) {
    const found = [...this.studioReservations.values()]
      .filter((r) => r.authorId === authorId && r.context === context && r.phase === 'finalized')
      .map((r) => this.threads.find((t) => t.id === r.threadId))
      .filter((t): t is Thread => Boolean(t && this.linkable(t)))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    return found[0] ? this.publicationRow(found[0]) : null
  }
  async updateShowcaseThread(input: UpdateShowcaseThreadInput) {
    const t = this.threads.find(
      (x) =>
        this.sourceKeys.get(x.id) === input.sourceKey &&
        x.authorId === input.authorId &&
        x.playId === input.playId &&
        x.channelId === input.expectedChannelId &&
        (input.expectedPublishedBand === undefined ||
          (x.publishedKidsBand ?? null) === input.expectedPublishedBand) &&
        this.linkable(x),
    )
    if (!t) return null
    const previousCoverUrl =
      input.coverImageUrl && t.coverImageUrl !== input.coverImageUrl ? t.coverImageUrl : null
    t.body = input.body
    t.studioMeta = input.studioMeta
    if (input.authorship !== undefined) t.authorship = input.authorship
    t.origem = input.origem ?? null
    if (input.title) t.title = input.title
    if (input.coverImageUrl) t.coverImageUrl = input.coverImageUrl
    t.gameUpdatedAt = input.now
    t.version += 1
    return { thread: this.publicationRow(t), previousCoverUrl }
  }
  async touchShowcaseGame(authorId: string, playId: string, now: Date) {
    const t = this.threads.find(
      (x) => x.authorId === authorId && x.playId === playId && this.linkable(x),
    )
    if (!t) return false
    t.gameUpdatedAt = now
    return true
  }
  readonly studioReservations = new Map<
    string,
    Omit<StudioReservationInput, 'scopeKey' | 'accountId' | 'snapshotHash'> & {
      scopeKey: string | null
      accountId: string | null
      snapshotHash: string | null
      playId: string
      phase: 'reserved' | 'finalized' | 'retired'
      threadId?: string
    }
  >()

  async prepareStudioPublication(input: StudioReservationInput): Promise<StudioReservationOutcome> {
    const value = structuredClone(input)
    const saved = [...this.studioReservations.values()].find(
      (r) => r.scopeKey === value.scopeKey || r.idempotencyKey === value.idempotencyKey,
    )
    if (saved) {
      if (
        saved.authorId !== value.authorId ||
        (saved.accountId !== null && saved.accountId !== value.accountId) ||
        saved.audience !== value.audience
      )
        throw new PostingNotAllowedError('Reserva pertence a outro autor')
      if (saved.phase !== 'reserved') {
        const thread = this.threads.find((t) => t.id === saved.threadId)
        if (
          !thread ||
          saved.phase === 'retired' ||
          thread.status === 'deleted' ||
          thread.status === 'rejected'
        )
          return {
            state: 'retired',
            playId: saved.playId,
            thread: thread ? this.publicationRow(thread) : null,
          }
        return { state: 'finalized', thread: this.publicationRow(thread), deduped: true }
      }
      if (
        !saved.snapshotHash ||
        saved.scopeKey !== value.scopeKey ||
        saved.idempotencyKey !== value.idempotencyKey ||
        saved.semanticHash !== value.semanticHash ||
        saved.snapshotHash !== value.snapshotHash ||
        saved.context !== value.context ||
        (value.livePlayId && saved.playId !== value.livePlayId)
      )
        throw new ConcurrencyConflictError()
      return {
        state: 'reserved',
        reservationId: saved.id,
        playId: saved.playId,
        snapshotHash: saved.snapshotHash,
      }
    }
    const existingId = this.showcaseKeys.get(value.idempotencyKey)
    const thread = this.threads.find((t) => t.id === existingId)
    if (thread?.playId) {
      if (thread.authorId !== value.authorId) throw new PostingNotAllowedError('Autor divergente')
      const phase =
        thread.status === 'deleted' || thread.status === 'rejected' ? 'retired' : 'finalized'
      this.studioReservations.set(value.id, {
        ...value,
        scopeKey: null,
        accountId: null,
        snapshotHash: null,
        playId: thread.playId,
        phase,
        threadId: thread.id,
      })
      return phase === 'retired'
        ? { state: 'retired', playId: thread.playId, thread: this.publicationRow(thread) }
        : { state: 'finalized', thread: this.publicationRow(thread), deduped: true }
    }
    const playId = value.livePlayId ?? randomUUID()
    if (
      this.threads.some((thread) => thread.playId === playId) ||
      [...this.studioReservations.values()].some((reservation) => reservation.playId === playId)
    )
      throw new ConcurrencyConflictError()
    this.studioReservations.set(value.id, { ...value, playId, phase: 'reserved' })
    return { state: 'reserved', reservationId: value.id, playId, snapshotHash: value.snapshotHash }
  }

  async finalizeStudioPublication(
    id: string,
    input: StudioReservationInput,
    candidate: CreateShowcaseThreadInput,
  ) {
    const saved = this.studioReservations.get(id)
    if (
      !saved ||
      saved.authorId !== input.authorId ||
      saved.accountId !== input.accountId ||
      saved.audience !== input.audience
    )
      throw new PostingNotAllowedError('Reserva inválida')
    if (
      saved.scopeKey !== input.scopeKey ||
      saved.idempotencyKey !== input.idempotencyKey ||
      saved.semanticHash !== input.semanticHash ||
      saved.snapshotHash !== input.snapshotHash ||
      saved.context !== input.context ||
      saved.playId !== candidate.playId
    )
      throw new ConcurrencyConflictError()
    if (saved.phase !== 'reserved') {
      const thread = this.threads.find((t) => t.id === saved.threadId)
      if (!thread) throw new ConcurrencyConflictError()
      return { thread: this.publicationRow(thread), deduped: true }
    }
    const result = await this.createShowcaseThread(structuredClone(candidate))
    if (result.thread.playId !== saved.playId) throw new ConcurrencyConflictError()
    saved.phase = 'finalized'
    saved.threadId = result.thread.id
    for (const event of candidate.studioEvents ?? [])
      this.studioEvents.set(
        `studio:${result.thread.id}:${event.kind}`,
        structuredClone(studioPublicationEventAt(event, result.thread.createdAt.toISOString())),
      )
    return result
  }
  readonly studioEvents = new Map<string, StudioPublicationEvent>()
  readonly showcaseDeliveries = new Map<string, ShowcasePublishedArgs>()

  async createShowcaseThread(
    input: CreateShowcaseThreadInput,
  ): Promise<{ thread: Thread; deduped: boolean }> {
    const existingId = this.showcaseKeys.get(input.idempotencyKey)
    if (existingId) {
      const existing = this.threads.find((t) => t.id === existingId)
      if (existing) {
        if (input.coursePublication)
          this.showcaseDeliveries.set(
            existing.id,
            input.learningAuthority
              ? learningPublicationNotification(input.learningAuthority, existing)
              : ShowcasePublicationNotificationSchema.parse(input.coursePublication),
          )
        return { thread: this.publicationRow(existing), deduped: true }
      }
    }
    const authorSubject = this.publicationSubject(input)
    const thread: Thread = {
      id: input.id,
      version: 0,
      channelId: input.channelId,
      authorId: input.authorId,
      // Vitrine não recebe recompensa de Clube (usa course_showcased) → sem conta snapshot.
      authorAccountId: input.authorAccountId ?? null,
      // O vínculo da prova da aula, lido depois pelas leituras gerais e pelo `/jogar`.
      ...(authorSubject ? { authorSubject } : {}),
      title: input.title,
      slug: input.slug,
      body: input.body,
      isPinned: false,
      isLocked: false,
      status: input.status ?? 'visible',
      publishedKidsBand: input.publishedKidsBand ?? null,
      commentCount: 0,
      isShowcase: true,
      authorDisplayName: input.authorDisplayName,
      authorPublic: input.authorPublic,
      coverImageUrl: input.coverImageUrl,
      playId: input.playId,
      playsCount: 0,
      challengeKey: input.challengeKey ?? null,
      studioMeta: input.studioMeta ?? null,
      authorship: input.authorship ?? null,
      ...(input.origem != null ? { origem: input.origem } : {}),
      gameUpdatedAt: null,
      authorGrade: input.authorGrade ?? null,
      lastActivityAt: input.now,
      createdAt: input.now,
      editedAt: null,
    }
    if (input.showcaseSourceKey) {
      for (const [id, key] of this.sourceKeys)
        if (key === input.showcaseSourceKey) this.sourceKeys.delete(id)
      this.sourceKeys.set(thread.id, input.showcaseSourceKey)
    }
    this.threads.push(thread)
    this.showcaseKeys.set(input.idempotencyKey, thread.id)
    if (input.coursePublication)
      this.showcaseDeliveries.set(
        thread.id,
        input.learningAuthority
          ? learningPublicationNotification(input.learningAuthority, thread)
          : ShowcasePublicationNotificationSchema.parse(input.coursePublication),
      )
    return { thread: this.publicationRow(thread), deduped: false }
  }

  async citedShowcaseGames(playIds: readonly string[], audience: 'adult' | 'kids') {
    return this.threads.flatMap((t) =>
      t.playId &&
      playIds.includes(t.playId) &&
      t.isShowcase &&
      t.status === 'visible' &&
      (this.audienceForChannel
        ? this.audienceForChannel(t.channelId) === audience
        : audience === 'kids')
        ? [{ playId: t.playId, titulo: t.title, capa: t.coverImageUrl }]
        : [],
    )
  }

  async hasVisibleShowcasePlayId(
    playId: string,
    countHit = false,
    audience?: 'adult' | 'kids',
  ): Promise<{
    visible: boolean
    authorSubject: HubSubjectSnapshot | null
    authorDisplayName: string | null
    authorId: string | null
    authorAccountId: string | null
    playsCount: number
  }> {
    const found = this.threads.find(
      (t) =>
        t.playId === playId &&
        t.isShowcase &&
        t.status === 'visible' &&
        (audience === undefined ||
          (this.audienceForChannel
            ? this.audienceForChannel(t.channelId) === audience
            : audience === 'kids')),
    )
    if (found && countHit) found.playsCount += 1
    return {
      visible: Boolean(found),
      // Como no Drizzle: o `/jogar` projeta o vínculo de sujeito; sem ele, o nome fica genérico.
      authorSubject: found?.authorSubject ?? null,
      authorDisplayName: found?.authorDisplayName ?? null,
      authorId: found?.authorId ?? null,
      authorAccountId: found?.authorAccountId ?? null,
      playsCount: found?.playsCount ?? 0,
    }
  }

  async showcaseCoverReference(playId: string, audience: 'adult' | 'kids') {
    const reservation = [...this.studioReservations.values()].find(
      (value) => value.playId === playId && value.audience === audience,
    )
    if (reservation?.phase === 'reserved')
      return { status: 'pending' as const, coverImageUrl: null }
    const found = this.threads.find(
      (thread) =>
        thread.playId === playId &&
        thread.isShowcase &&
        (this.audienceForChannel
          ? this.audienceForChannel(thread.channelId) === audience
          : audience === 'kids'),
    )
    return {
      status:
        reservation?.phase === 'retired' &&
        found?.status !== 'deleted' &&
        found?.status !== 'rejected'
          ? ('deleted' as const)
          : (found?.status ?? (reservation ? ('deleted' as const) : ('absent' as const))),
      coverImageUrl: found?.coverImageUrl ?? null,
    }
  }

  async showcaseStatsByAuthor(authorId: string): Promise<{ published: number; plays: number }> {
    const mine = this.threads.filter(
      (t) => t.authorId === authorId && t.isShowcase && t.status === 'visible',
    )
    return { published: mine.length, plays: mine.reduce((sum, t) => sum + t.playsCount, 0) }
  }

  async activityByAuthors(authorIds: string[]): Promise<AuthorActivity[]> {
    // Espelha o repo Drizzle: Clube = `visible` não-vitrine (comentário exige o
    // tópico-PAI existir e não ser vitrine — inner join); Mural = vitrines visíveis.
    // UM item por id dado, na ordem dada, zeros/nulls sem atividade.
    const maxDate = (dates: Date[]): Date | null =>
      dates.length === 0 ? null : new Date(Math.max(...dates.map((d) => d.getTime())))
    return authorIds.map((authorId) => {
      const clubThreads = this.threads.filter(
        (t) => t.authorId === authorId && !t.isShowcase && t.status === 'visible',
      )
      const clubComments = this.comments.filter((c) => {
        if (c.authorId !== authorId || c.status !== 'visible') return false
        const parent = this.threads.find((t) => t.id === c.threadId)
        return Boolean(parent && parent.status === 'visible' && !parent.isShowcase)
      })
      const showcases = this.threads.filter(
        (t) => t.authorId === authorId && t.isShowcase && t.status === 'visible',
      )
      return {
        authorId,
        clubThreads: clubThreads.length,
        clubComments: clubComments.length,
        lastClubActivityAt: maxDate([
          ...clubThreads.map((t) => t.createdAt),
          ...clubComments.map((c) => c.createdAt),
        ]),
        showcasePublished: showcases.length,
        showcasePlays: showcases.reduce((sum, t) => sum + t.playsCount, 0),
        lastShowcaseAt: maxDate(showcases.map((t) => t.createdAt)),
      }
    })
  }

  async listShowcaseByAuthors(
    authorIds: string[],
    from: Date,
    to: Date,
  ): Promise<Array<{ authorId: string; title: string; playId: string | null; createdAt: Date }>> {
    return this.threads
      .filter(
        (t) =>
          authorIds.includes(t.authorId) &&
          t.isShowcase &&
          t.status === 'visible' &&
          t.createdAt >= from &&
          t.createdAt < to,
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((t) => ({
        authorId: t.authorId,
        title: t.title,
        playId: t.playId,
        createdAt: t.createdAt,
      }))
  }

  async listFamilyShowcase(
    context: FamilyShowcaseReadContext,
    limit: number,
    cursor?: import('@sistemazero/core/family-membership').FamilyShowcaseCursor | null,
  ) {
    context.assertCurrent()
    const seen = new Set<string>()
    const rows = this.threads
      .flatMap((t) => {
        if (!t.isShowcase || t.status !== 'visible' || !t.playId) return []
        if (this.institutionForChannel?.(t.channelId)) return []
        const bound = t.authorSubject
        const kind =
          bound && context.subjects.some((s) => sameHubSubject(s, bound))
            ? bound.subjectKind === 'adult_account'
              ? ('adult' as const)
              : ('child' as const)
            : null
        if (!kind) return []
        return [
          {
            threadId: t.id,
            authorId: t.authorId,
            authorKind: kind,
            title: t.title,
            playId: t.playId,
            coverImageUrl: t.coverImageUrl,
            createdAt: t.createdAt,
            playsCount: t.playsCount,
          },
        ]
      })
      .sort(
        (a, b) =>
          b.createdAt.getTime() - a.createdAt.getTime() || b.threadId.localeCompare(a.threadId),
      )
      .filter((row) => {
        if (seen.has(row.playId)) return false
        seen.add(row.playId)
        return true
      })
      .filter(
        (row) =>
          !cursor ||
          row.createdAt.toISOString().replace('Z', '000Z') < cursor.createdAt ||
          (row.createdAt.toISOString().replace('Z', '000Z') === cursor.createdAt &&
            row.threadId < cursor.threadId),
      )
      .slice(0, limit + 1)
    const items = rows.slice(0, limit),
      last = items.at(-1),
      hasMore = rows.length > limit
    return {
      items,
      hasMore,
      nextCursor:
        hasMore && last
          ? {
              viewerId: context.viewerId,
              rosterHash: context.rosterHash,
              createdAt: last.createdAt.toISOString().replace('Z', '000Z'),
              threadId: last.threadId,
            }
          : null,
    }
  }

  async listShowcaseByAuthor(
    authorId: string,
    limit: number,
    audience?: 'adult' | 'kids',
    scope: 'all' | 'public' = 'all',
  ): Promise<
    Array<{ title: string; playId: string | null; coverImageUrl: string | null; createdAt: Date }>
  > {
    return this.threads
      .filter(
        (t) =>
          t.authorId === authorId &&
          t.isShowcase &&
          t.status === 'visible' &&
          (audience === undefined ||
            (this.audienceForChannel
              ? this.audienceForChannel(t.channelId) === audience
              : audience === 'kids')) &&
          (scope === 'all' || !this.institutionForChannel?.(t.channelId)),
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit)
      .map((t) => ({
        title: t.title,
        playId: t.playId,
        coverImageUrl: t.coverImageUrl,
        createdAt: t.createdAt,
      }))
  }

  async findThreadById(id: string): Promise<Thread | null> {
    return this.threads.find((t) => t.id === id) ?? null
  }

  async findShowcaseByAuthorPlayId(authorId: string, playId: string): Promise<Thread | null> {
    const found = this.threads
      .filter((t) => t.authorId === authorId && t.playId === playId && t.isShowcase)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]
    return found ? this.publicationRow(found) : null
  }

  async moveShowcaseThread(input: MoveShowcaseThreadInput): Promise<{ thread: Thread } | null> {
    const t = this.threads.find(
      (x) => x.id === input.threadId && x.authorId === input.authorId && x.isShowcase,
    )
    if (t?.status !== 'visible') return null
    const commentIds = new Set(this.comments.filter((c) => c.threadId === t.id).map((c) => c.id))
    if (this.reactions)
      this.reactions.rows = this.reactions.rows.filter(
        (r) =>
          !(r.target === 'thread' && r.targetId === t.id) &&
          !(r.target === 'comment' && commentIds.has(r.targetId)),
      )
    for (const c of this.comments)
      if (c.threadId === t.id) {
        if (!c.hiddenByMove && (c.status === 'hidden' || c.status === 'rejected'))
          this.movedWhileModerated.add(c.id)
        if (c.status === 'visible' || c.status === 'pending') c.status = 'hidden'
        c.hiddenByMove = true
        c.version += 1
      }
    t.channelId = input.toChannelId
    t.status = input.status ?? t.status
    t.publishedKidsBand = input.publishedKidsBand ?? t.publishedKidsBand
    t.authorGrade = input.authorGrade
    t.challengeKey = null
    t.isPinned = false
    t.commentCount = 0
    t.createdAt = input.now
    t.lastActivityAt = input.now
    t.version += 1
    return { thread: this.publicationRow(t) }
  }

  async listThreads(
    channelId: string,
    opts: ListThreadsOpts,
  ): Promise<{ items: Thread[]; hasMore: boolean; total?: number }> {
    const { total, ...page } = await this.listThreadsPage(channelId, opts)
    return opts.countTotal ? { ...page, total } : page
  }

  private async listThreadsPage(
    channelId: string,
    opts: ListThreadsOpts,
  ): Promise<{ items: Thread[]; hasMore: boolean; total: number }> {
    const visible = (t: Thread) =>
      t.status === 'visible' ||
      (t.status === 'pending' && (opts.includeAllPending || t.authorId === opts.viewerId))
    const byActivityDesc = (a: Thread, b: Thread) =>
      b.lastActivityAt.getTime() - a.lastActivityAt.getTime() || (a.id < b.id ? 1 : -1)
    const participants = opts.participantsOfSpace
      ? (this.wallParticipants?.(opts.participantsOfSpace) ?? new Set<string>())
      : null
    const all = this.threads.filter(
      (t) =>
        t.channelId === channelId &&
        (!opts.publishedKidsBand ||
          t.publishedKidsBand === opts.publishedKidsBand ||
          (opts.creatorGames &&
            !opts.challengeKey &&
            !opts.authorIds &&
            t.studioMeta?.teamGame &&
            t.isShowcase &&
            t.playId &&
            t.status === 'visible')) &&
        (opts.creatorGames !== 'team' || t.studioMeta?.teamGame) &&
        (opts.creatorGames !== 'community' || !t.studioMeta?.teamGame) &&
        visible(t) &&
        (!opts.challengeKey || t.challengeKey === opts.challengeKey) &&
        (!opts.grade || t.authorGrade === opts.grade) &&
        (!opts.authorId || t.authorId === opts.authorId) &&
        (!opts.authorIds || opts.authorIds.includes(t.authorId)) &&
        (!participants || participants.has(t.authorId)) &&
        (!opts.unansweredOnly || t.commentCount === 0),
    )
    const total = all.length
    const sort = opts.sort ?? 'activity'
    if (sort !== 'activity') {
      // Espelho do repositório Drizzle: chave total (jogadas?, criação, id), sem fixados no topo.
      const key = (t: Thread): [number, number, string] => [
        sort === 'plays' ? t.playsCount : 0,
        t.createdAt.getTime(),
        t.id,
      ]
      const desc = (a: Thread, b: Thread) => {
        const [ka, kb] = [key(a), key(b)]
        return kb[0] - ka[0] || kb[1] - ka[1] || (ka[2] < kb[2] ? 1 : ka[2] > kb[2] ? -1 : 0)
      }
      let rows = [...all].sort(desc)
      const c = opts.cursor
      if (c) {
        const pos: [number, number, string] = [
          sort === 'plays' ? (c.n ?? 0) : 0,
          c.t.getTime(),
          c.id,
        ]
        rows = rows.filter((t) => {
          const k = key(t)
          return (
            k[0] < pos[0] ||
            (k[0] === pos[0] && (k[1] < pos[1] || (k[1] === pos[1] && k[2] < pos[2])))
          )
        })
      }
      return { items: rows.slice(0, opts.limit), hasMore: rows.length > opts.limit, total }
    }
    const pinned = all.filter((t) => t.isPinned).sort(byActivityDesc)
    let rest = all.filter((t) => !t.isPinned).sort(byActivityDesc)
    if (opts.cursor) {
      const c = opts.cursor
      rest = rest.filter((t) => ltPos(t.lastActivityAt, t.id, c.t, c.id))
    }
    const slice = rest.slice(0, opts.limit + 1)
    const hasMore = slice.length > opts.limit
    const page = slice.slice(0, opts.limit)
    return { items: opts.cursor === null ? [...pinned, ...page] : page, hasMore, total }
  }

  async unreadCountByChannel(
    since: ReadonlyMap<string, Date>,
    cap: number,
    _context?: HubActorIdentityContext,
    audienceBand?: AgeBand,
  ): Promise<Map<string, number>> {
    const map = new Map<string, number>()
    for (const t of this.threads) {
      const after = since.get(t.channelId)
      if (
        !after ||
        t.status !== 'visible' ||
        t.lastActivityAt <= after ||
        (audienceBand !== undefined && t.publishedKidsBand !== audienceBand)
      )
        continue
      map.set(t.channelId, Math.min((map.get(t.channelId) ?? 0) + 1, cap))
    }
    return map
  }

  async latestActivityByChannel(
    channelIds: string[],
    _context?: HubActorIdentityContext,
    audienceBand?: AgeBand,
  ): Promise<Map<string, Date>> {
    const map = new Map<string, Date>()
    for (const t of this.threads) {
      if (
        t.status !== 'visible' ||
        !channelIds.includes(t.channelId) ||
        (audienceBand !== undefined && t.publishedKidsBand !== audienceBand)
      )
        continue
      const cur = map.get(t.channelId)
      if (!cur || t.lastActivityAt > cur) map.set(t.channelId, t.lastActivityAt)
    }
    return map
  }

  async updateThread(thread: Thread, context?: HubActorIdentityContext): Promise<boolean> {
    if (
      context &&
      thread.authorSubject &&
      sameHubSubject(hubSubjectSnapshot(context), thread.authorSubject)
    )
      await this.beforeParticipation?.(context, thread.channelId)
    const idx = this.threads.findIndex(
      (t) => t.id === thread.id && t.version === thread.version && t.channelId === thread.channelId,
    )
    if (idx === -1) return false
    this.threads[idx] = { ...thread, version: thread.version + 1 }
    return true
  }

  async setThreadStatus(
    id: string,
    status: Thread['status'],
    fromStatuses: readonly Thread['status'][],
    now: Date,
    bumpActivity = false,
    scope?: ContentMutationScope,
  ): Promise<'updated' | 'not_found' | 'invalid_state'> {
    const t = this.threads.find((x) => x.id === id)
    if (!t || !this.matchesScope(t, scope)) return 'not_found'
    if (!fromStatuses.includes(t.status)) return 'invalid_state'
    t.status = status
    if (status === 'deleted' || status === 'rejected') this.sourceKeys.delete(id)
    if (status === 'deleted' || status === 'rejected')
      for (const reservation of this.studioReservations.values())
        if (reservation.threadId === id) reservation.phase = 'retired'
    if (bumpActivity) t.lastActivityAt = now
    return 'updated'
  }

  async setThreadPinned(id: string, pinned: boolean): Promise<boolean> {
    const t = this.threads.find((x) => x.id === id)
    if (!t) return false
    t.isPinned = pinned
    return true
  }

  async setThreadLocked(id: string, locked: boolean): Promise<boolean> {
    const t = this.threads.find((x) => x.id === id)
    if (!t) return false
    t.isLocked = locked
    return true
  }

  async setCommentStatus(
    id: string,
    status: Comment['status'],
    fromStatuses: readonly Comment['status'][],
    now: Date,
    scope?: ContentMutationScope,
  ): Promise<'updated' | 'not_found' | 'invalid_state'> {
    const c = this.comments.find((x) => x.id === id)
    if (!c) return 'not_found'
    const thread = this.threads.find((t) => t.id === c.threadId)
    if (!thread || !this.matchesScope(thread, scope)) return 'not_found'
    if (!fromStatuses.includes(c.status)) return 'invalid_state'
    if (status === 'visible' && c.hiddenByMove) return 'invalid_state'
    const prev = c.status
    c.status = status
    if (thread) {
      if (status === 'visible' && prev !== 'visible') {
        thread.commentCount += 1
        thread.lastActivityAt = now
      } else if (status !== 'visible' && prev === 'visible') {
        thread.commentCount = Math.max(0, thread.commentCount - 1)
      }
    }
    return 'updated'
  }

  async createComment(input: CreateCommentInput): Promise<Comment> {
    const parent = this.threads.find((t) => t.id === input.threadId)
    if (
      !parent ||
      parent.channelId !== input.expectedChannelId ||
      parent.status !== 'visible' ||
      (parent.isLocked && !input.allowLocked)
    )
      throw new ConcurrencyConflictError()
    await this.beforeParticipation?.(input.context, parent.channelId)
    const comment: Comment = {
      id: input.id,
      version: 0,
      threadId: input.threadId,
      authorId: input.authorId,
      authorAccountId: input.authorAccountId,
      ...(input.context ? { authorSubject: hubSubjectSnapshot(input.context) } : {}),
      authorDisplayName: input.authorDisplayName,
      authorPublic: input.authorPublic,
      hiddenByMove: false,
      body: input.body,
      status: input.status,
      replyToId: input.replyToId,
      playId: input.playId ?? null,
      createdAt: input.now,
      editedAt: null,
    }
    this.comments.push(comment)
    if (input.status === 'visible') {
      const thread = this.threads.find((t) => t.id === input.threadId)
      if (thread) {
        thread.commentCount += 1
        thread.lastActivityAt = input.now
      }
    }
    if (input.attachmentIds.length > 0) {
      this.attachments?.linkMany(input.attachmentIds, { commentId: comment.id })
    }
    return comment
  }

  async findCommentById(id: string): Promise<Comment | null> {
    return this.comments.find((c) => c.id === id) ?? null
  }

  async firstVisibleComments(
    threadIds: string[],
    opts: FirstVisibleCommentsOpts,
  ): Promise<Comment[]> {
    const participants = opts.participantsOfSpace
      ? (this.wallParticipants?.(opts.participantsOfSpace) ?? new Set<string>())
      : null
    const primeiros = new Map<string, Comment>()
    for (const c of [...this.comments].sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime() || (a.id < b.id ? -1 : 1),
    ))
      if (
        threadIds.includes(c.threadId) &&
        !primeiros.has(c.threadId) &&
        c.status === 'visible' &&
        !c.hiddenByMove &&
        (!participants || participants.has(c.authorId))
      )
        primeiros.set(c.threadId, c)
    return [...primeiros.values()]
  }

  async listComments(
    threadId: string,
    opts: ListCommentsOpts,
  ): Promise<{ items: Comment[]; hasMore: boolean }> {
    // Lote 5: a resposta que o autor apagou e que ainda tem resposta visível vira marca.
    const tombstone = (c: Comment) =>
      opts.includeAuthorDeleted === true &&
      c.status === 'deleted' &&
      Boolean(c.authorDeletedAt) &&
      this.comments.some((r) => r.replyToId === c.id && r.status === 'visible' && !r.hiddenByMove)
    const visible = (c: Comment) =>
      c.status === 'visible' ||
      (c.status === 'pending' && (opts.includeAllPending || c.authorId === opts.viewerId)) ||
      tombstone(c)
    const participants = opts.participantsOfSpace
      ? (this.wallParticipants?.(opts.participantsOfSpace) ?? new Set<string>())
      : null
    let rows = this.comments
      .filter(
        (c) =>
          c.threadId === threadId &&
          visible(c) &&
          !c.hiddenByMove &&
          (!participants || participants.has(c.authorId)),
      )
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime() || (a.id < b.id ? -1 : 1))
    if (opts.order === 'desc') {
      rows.reverse()
      const b = opts.before
      if (b) rows = rows.filter((c) => ltPos(c.createdAt, c.id, b.t, b.id))
    } else if (opts.after) {
      const a = opts.after
      rows = rows.filter((c) => ltPos(a.t, a.id, c.createdAt, c.id))
    }
    const slice = rows.slice(0, opts.limit + 1)
    const hasMore = slice.length > opts.limit
    return { items: slice.slice(0, opts.limit), hasMore }
  }

  async updateComment(
    comment: Comment,
    expectedChannelId: string,
    context?: HubActorIdentityContext,
  ): Promise<boolean> {
    if (
      context &&
      comment.authorSubject &&
      sameHubSubject(hubSubjectSnapshot(context), comment.authorSubject)
    )
      await this.beforeParticipation?.(context, expectedChannelId)
    const thread = this.threads.find((t) => t.id === comment.threadId)
    if (!thread || thread.channelId !== expectedChannelId) return false
    const idx = this.comments.findIndex((c) => c.id === comment.id && c.version === comment.version)
    if (idx === -1 || this.comments[idx]?.hiddenByMove) return false
    this.comments[idx] = { ...comment, version: comment.version + 1 }
    return true
  }

  /** Lote 5: o autor apaga a própria resposta (a mesma régua do Drizzle). */
  async deleteOwnComment(input: DeleteOwnCommentInput): Promise<DeleteOwnCommentOutcome> {
    const c = this.comments.find((x) => x.id === input.commentId)
    if (!c) return 'not_found'
    const thread = this.threads.find((t) => t.id === c.threadId)
    if (!thread) return 'not_found'
    if (thread.channelId !== input.expectedChannelId) return 'conflict'
    const subject = input.context ? hubSubjectSnapshot(input.context) : null
    if (!subject || !c.authorSubject || !sameHubSubject(subject, c.authorSubject))
      return 'not_found'
    if (c.authorDeletedAt) return 'already_deleted'
    if (c.hiddenByMove || (c.status !== 'visible' && c.status !== 'pending')) return 'not_found'
    if (c.status === 'visible') thread.commentCount = Math.max(0, thread.commentCount - 1)
    c.status = 'deleted'
    c.authorDeletedAt = input.now
    c.version += 1
    return 'deleted'
  }
}

/** Fake in-memory de `AttachmentRepository`. */
export class InMemoryAttachmentRepository implements AttachmentRepository {
  rows: Attachment[] = []

  async create(input: CreateAttachmentInput): Promise<Attachment> {
    const a: Attachment = {
      id: input.id,
      ownerId: input.ownerId,
      ...(input.context ? { ownerSubject: hubSubjectSnapshot(input.context) } : {}),
      threadId: null,
      commentId: null,
      kind: input.kind,
      storageRef: input.storageRef,
      mime: input.mime,
      sizeBytes: input.sizeBytes,
      width: null,
      height: null,
      durationSeconds: null,
      originalName: input.originalName,
      status: 'pending_upload',
      createdAt: input.now,
    }
    this.rows.push(a)
    return a
  }

  async findById(id: string): Promise<Attachment | null> {
    return this.rows.find((a) => a.id === id) ?? null
  }

  async findOwnedPending(ownerId: string, ids: string[]): Promise<Attachment[]> {
    const set = new Set(ids)
    return this.rows.filter(
      (a) => a.ownerId === ownerId && a.status === 'pending_upload' && set.has(a.id),
    )
  }

  /**
   * Helper de teste (não faz parte da porta): o vínculo real acontece DENTRO da
   * transação do `createThread`/`createComment` do repo Drizzle; aqui o fake do
   * thread repo chama isto para espelhar a atomicidade.
   */
  linkMany(ids: string[], target: { threadId?: string; commentId?: string }): void {
    const set = new Set(ids)
    for (const a of this.rows) {
      if (!set.has(a.id) || a.status !== 'pending_upload') continue
      if (target.threadId) a.threadId = target.threadId
      if (target.commentId) a.commentId = target.commentId
      a.status = 'ready'
    }
  }

  async listByThreadIds(threadIds: string[]): Promise<Map<string, Attachment[]>> {
    const set = new Set(threadIds)
    const map = new Map<string, Attachment[]>()
    for (const a of this.rows) {
      if (a.status !== 'ready' || !a.threadId || !set.has(a.threadId)) continue
      const list = map.get(a.threadId) ?? []
      list.push(a)
      map.set(a.threadId, list)
    }
    return map
  }

  async listByCommentIds(commentIds: string[]): Promise<Map<string, Attachment[]>> {
    const set = new Set(commentIds)
    const map = new Map<string, Attachment[]>()
    for (const a of this.rows) {
      if (a.status !== 'ready' || !a.commentId || !set.has(a.commentId)) continue
      const list = map.get(a.commentId) ?? []
      list.push(a)
      map.set(a.commentId, list)
    }
    return map
  }
}

/** Fake in-memory de `ReactionRepository`. */
export class InMemoryReactionRepository implements ReactionRepository {
  beforeParticipation?: (
    context: HubActorIdentityContext | undefined,
    channelId: string,
  ) => Promise<void>
  scopeAllowed?: (target: ReactionTarget, targetId: string, scope: ContentMutationScope) => boolean
  rows: Array<{
    target: ReactionTarget
    targetId: string
    userId: string
    emoji: string
  }> = []

  async add(
    target: ReactionTarget,
    targetId: string,
    userId: string,
    emoji: string,
    _now?: Date,
    scope?: ContentMutationScope,
    context?: HubActorIdentityContext,
  ): Promise<void> {
    if (scope && 'channelId' in scope) await this.beforeParticipation?.(context, scope.channelId)
    if (scope && !this.scopeAllowed?.(target, targetId, scope)) throw new ConcurrencyConflictError()
    const exists = this.rows.some(
      (r) =>
        r.target === target && r.targetId === targetId && r.userId === userId && r.emoji === emoji,
    )
    if (!exists) this.rows.push({ target, targetId, userId, emoji })
  }

  async remove(
    target: ReactionTarget,
    targetId: string,
    userId: string,
    emoji: string,
    scope?: ContentMutationScope,
  ): Promise<boolean> {
    if (scope && !this.scopeAllowed?.(target, targetId, scope)) throw new ConcurrencyConflictError()
    const before = this.rows.length
    this.rows = this.rows.filter(
      (r) =>
        !(
          r.target === target &&
          r.targetId === targetId &&
          r.userId === userId &&
          r.emoji === emoji
        ),
    )
    return this.rows.length < before
  }

  async summarize(
    target: ReactionTarget,
    targetIds: string[],
    userId: string,
  ): Promise<Map<string, ReactionSummaryItem[]>> {
    const map = new Map<string, ReactionSummaryItem[]>()
    for (const id of targetIds) {
      const rows = this.rows.filter((r) => r.target === target && r.targetId === id)
      if (rows.length === 0) continue
      const byEmoji = new Map<string, { count: number; me: boolean }>()
      for (const r of rows) {
        const cur = byEmoji.get(r.emoji) ?? { count: 0, me: false }
        cur.count += 1
        if (r.userId === userId) cur.me = true
        byEmoji.set(r.emoji, cur)
      }
      map.set(
        id,
        [...byEmoji.entries()].map(([emoji, v]) => ({
          emoji,
          count: v.count,
          reactedByMe: v.me,
        })),
      )
    }
    return map
  }
}

/** Fake in-memory de `ReadStateRepository`. */
export class InMemoryReadStateRepository implements ReadStateRepository {
  rows = new Map<string, Date>() // key: `${userId}|${channelId}`

  async markSeen(userId: string, channelId: string, now: Date): Promise<void> {
    this.rows.set(`${userId}|${channelId}`, now)
  }

  async lastSeen(userId: string, channelIds: string[]): Promise<Map<string, Date>> {
    const map = new Map<string, Date>()
    for (const id of channelIds) {
      const v = this.rows.get(`${userId}|${id}`)
      if (v) map.set(id, v)
    }
    return map
  }
}

/** Fake in-memory de `ModerationRepository` (lê threads/structure por referência). */
export class InMemoryModerationRepository implements ModerationRepository {
  reports: ReportRecord[] = []
  mutesBans: MuteBan[] = []
  actions: ModerationActionInput[] = []

  constructor(
    private readonly threads: InMemoryThreadRepository,
    private readonly structure: InMemoryCommunityAdminRepository,
  ) {}

  async listPending(opts: {
    spaceId?: string
    audience?: 'adult' | 'kids'
    limit: number
    offset: number
  }) {
    const channelSpace = new Map(this.structure.channels.map((c) => [c.id, c.spaceId]))
    const items: PendingItem[] = []
    for (const t of this.threads.threads) {
      if (t.status !== 'pending') continue
      const sid = channelSpace.get(t.channelId)
      const space = this.structure.spaces.find((item) => item.id === sid)
      if (
        !sid ||
        !space ||
        (opts.spaceId && sid !== opts.spaceId) ||
        (opts.audience && space.audience !== opts.audience)
      )
        continue
      items.push({
        type: 'thread',
        id: t.id,
        spaceId: sid,
        channelId: t.channelId,
        threadId: null,
        authorId: t.authorId,
        authorAccountId: t.authorAccountId,
        authorSubject: t.authorSubject,
        authorDisplayName: t.authorDisplayName,
        title: t.title,
        body: t.body,
        createdAt: t.createdAt,
        context: this.contextFor(t.channelId, null, null),
      })
    }
    for (const c of this.threads.comments) {
      if (c.status !== 'pending') continue
      const thread = this.threads.threads.find((x) => x.id === c.threadId)
      if (!thread) continue
      const sid = channelSpace.get(thread.channelId)
      const space = this.structure.spaces.find((item) => item.id === sid)
      if (
        !sid ||
        !space ||
        (opts.spaceId && sid !== opts.spaceId) ||
        (opts.audience && space.audience !== opts.audience)
      )
        continue
      items.push({
        type: 'comment',
        id: c.id,
        spaceId: sid,
        channelId: thread.channelId,
        threadId: c.threadId,
        authorId: c.authorId,
        authorAccountId: c.authorAccountId,
        authorSubject: c.authorSubject,
        authorDisplayName: c.authorDisplayName,
        title: null,
        body: c.body,
        createdAt: c.createdAt,
        context: this.contextFor(thread.channelId, thread, c.replyToId),
      })
    }
    items.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    return { items: items.slice(opts.offset, opts.offset + opts.limit), total: items.length }
  }

  async createReport(input: CreateReportInput): Promise<void> {
    if (
      input.expectedChannelId &&
      !this.threads.targetScopeMatches(input.targetType, input.targetId, {
        kind: 'channel',
        channelId: input.expectedChannelId,
      })
    )
      throw new ConcurrencyConflictError()
    this.reports.push({
      id: randomUUID(),
      targetType: input.targetType,
      targetId: input.targetId,
      spaceId: input.spaceId,
      spaceAudience: input.spaceAudience,
      reporterId: input.reporterId,
      reporterAccountId: input.reporterAccountId,
      ...(input.context ? { reporterSubject: hubSubjectSnapshot(input.context) } : {}),
      reporterDisplayName: input.reporterDisplayName,
      reason: input.reason,
      status: 'open',
      resolvedBy: null,
      resolvedAt: null,
      createdAt: input.now,
      content: null,
    })
  }

  async listReports(opts: {
    spaceId?: string
    audience?: 'adult' | 'kids'
    status?: ReportStatus
    limit: number
    offset: number
  }) {
    let rows = [...this.reports]
    if (opts.spaceId) rows = rows.filter((r) => r.spaceId === opts.spaceId)
    if (opts.audience) {
      rows = rows.filter((r) => r.spaceAudience === opts.audience || r.spaceAudience === 'unknown')
    }
    if (opts.status) rows = rows.filter((r) => r.status === opts.status)
    rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    return {
      items: rows.slice(opts.offset, opts.offset + opts.limit).map((report) => ({
        ...report,
        content: this.reportedContentFor(report.targetType, report.targetId),
      })),
      total: rows.length,
    }
  }

  private contextFor(channelId: string, thread: Thread | null, replyToId: string | null) {
    const channel = this.structure.channels.find((item) => item.id === channelId)
    const space = this.structure.spaces.find((item) => item.id === channel?.spaceId)
    if (!channel || !space) throw new Error('Estrutura inconsistente no fake de moderação')
    const replyTo = replyToId
      ? (this.threads.comments.find((item) => item.id === replyToId) ?? null)
      : null
    return {
      spaceName: space.name,
      spaceAudience: space.audience,
      channelName: channel.name,
      thread: thread
        ? {
            id: thread.id,
            authorId: thread.authorId,
            authorAccountId: thread.authorAccountId,
            authorSubject: thread.authorSubject,
            authorDisplayName: thread.authorDisplayName,
            title: thread.title,
            body: thread.body,
            createdAt: thread.createdAt,
          }
        : null,
      replyTo: replyTo
        ? {
            id: replyTo.id,
            authorId: replyTo.authorId,
            authorAccountId: replyTo.authorAccountId,
            authorSubject: replyTo.authorSubject,
            authorDisplayName: replyTo.authorDisplayName,
            title: null,
            body: replyTo.body,
            createdAt: replyTo.createdAt,
          }
        : null,
    }
  }

  private reportedContentFor(type: 'thread' | 'comment', id: string): ReportedContent | null {
    if (type === 'thread') {
      const thread = this.threads.threads.find((item) => item.id === id)
      if (!thread) return null
      const channel = this.structure.channels.find((item) => item.id === thread.channelId)
      if (!channel) return null
      return {
        type,
        id,
        spaceId: channel.spaceId,
        channelId: thread.channelId,
        threadId: null,
        authorId: thread.authorId,
        authorAccountId: thread.authorAccountId,
        authorSubject: thread.authorSubject,
        authorDisplayName: thread.authorDisplayName,
        title: thread.title,
        body: thread.body,
        createdAt: thread.createdAt,
        status: thread.status,
        context: this.contextFor(thread.channelId, null, null),
      }
    }
    const comment = this.threads.comments.find((item) => item.id === id)
    if (!comment) return null
    const thread = this.threads.threads.find((item) => item.id === comment.threadId)
    if (!thread) return null
    const channel = this.structure.channels.find((item) => item.id === thread.channelId)
    if (!channel) return null
    return {
      type,
      id,
      spaceId: channel.spaceId,
      channelId: thread.channelId,
      threadId: thread.id,
      authorId: comment.authorId,
      authorAccountId: comment.authorAccountId,
      authorSubject: comment.authorSubject,
      authorDisplayName: comment.authorDisplayName,
      title: null,
      body: comment.body,
      createdAt: comment.createdAt,
      status: comment.status,
      context: this.contextFor(thread.channelId, thread, comment.replyToId),
    }
  }

  async findReportById(id: string): Promise<ReportRecord | null> {
    return this.reports.find((r) => r.id === id) ?? null
  }

  async resolveReport(
    id: string,
    status: ReportStatus,
    resolvedBy: string,
    now: Date,
  ): Promise<boolean> {
    const r = this.reports.find((x) => x.id === id && x.status === 'open')
    if (!r) return false
    r.status = status
    r.resolvedBy = resolvedBy
    r.resolvedAt = now
    this.outcomes.set(r.id, status === 'dismissed' ? 'kept' : 'handled')
    return true
  }

  async createMuteBan(input: CreateMuteBanInput): Promise<MuteBan> {
    // Dedup: substitui o ativo de MESMO escopo (user, space, canal, tipo).
    this.mutesBans = this.mutesBans.filter(
      (m) =>
        !(
          m.userId === input.userId &&
          m.spaceId === input.spaceId &&
          m.kind === input.kind &&
          m.channelId === input.channelId &&
          isActiveMuteBan(m, input.now)
        ),
    )
    const mb: MuteBan = {
      id: randomUUID(),
      userId: input.userId,
      spaceId: input.spaceId,
      channelId: input.channelId,
      kind: input.kind,
      expiresAt: input.expiresAt,
      reason: input.reason,
      createdBy: input.createdBy,
      createdAt: input.now,
    }
    this.mutesBans.push(mb)
    return mb
  }

  async removeMuteBan(
    userId: string,
    spaceId: string,
    kind: MuteBanKind,
    now: Date,
  ): Promise<boolean> {
    const before = this.mutesBans.length
    this.mutesBans = this.mutesBans.filter(
      (m) =>
        !(
          m.userId === userId &&
          m.spaceId === spaceId &&
          m.kind === kind &&
          isActiveMuteBan(m, now)
        ),
    )
    return this.mutesBans.length < before
  }

  async findActiveForUser(
    userId: string,
    spaceId: string,
    channelId: string,
    now: Date,
  ): Promise<MuteBan | null> {
    const active = this.mutesBans.filter(
      (m) =>
        m.userId === userId &&
        m.spaceId === spaceId &&
        (m.channelId === null || m.channelId === channelId) &&
        isActiveMuteBan(m, now),
    )
    if (active.length === 0) return null
    return active.find((m) => m.kind === 'ban') ?? active[0] ?? null
  }

  async listMutesBans(spaceId: string): Promise<MuteBan[]> {
    return this.mutesBans.filter((m) => m.spaceId === spaceId)
  }

  async logAction(input: ModerationActionInput): Promise<void> {
    this.actions.push(input)
  }

  // ── Retorno da moderação e recurso (lote 7) ──
  appeals: AppealRecord[] = []
  /** O motivo, a data e quem tirou do ar (`thread:<id>` | `comment:<id>`). */
  readonly marks = new Map<
    string,
    { reason: string | null; at: Date; source: WallModerationSource }
  >()

  /** Quem tirou do ar (lote 17): a instituição dona do mural do conteúdo, ou a equipe. */
  private removedBy(target: ModeratableTarget, id: string): WallRemovedBy {
    if (this.marks.get(`${target}:${id}`)?.source !== 'instituicao') return 'equipe'
    const threadId =
      target === 'thread' ? id : this.threads.comments.find((c) => c.id === id)?.threadId
    const channelId = this.threads.threads.find((t) => t.id === threadId)?.channelId
    const spaceId = this.structure.channels.find((c) => c.id === channelId)?.spaceId
    const kind = this.structure.spaces.find((s) => s.id === spaceId)?.institution?.kind
    return isInstitutionKind(kind) ? kind : 'equipe'
  }
  readonly seen = new Map<string, Date>()
  /** O que a equipe decidiu em cada denúncia (`reports.outcome`). */
  readonly outcomes = new Map<string, 'removed' | 'handled' | 'kept'>()

  private contentStatus(target: ModeratableTarget, id: string) {
    return target === 'thread'
      ? (this.threads.threads.find((t) => t.id === id)?.status ?? null)
      : (this.threads.comments.find((c) => c.id === id)?.status ?? null)
  }

  async recordContentModeration(
    target: ModeratableTarget,
    id: string,
    reason: string | null,
    at: Date,
    source: WallModerationSource = 'equipe',
  ): Promise<void> {
    const key = `${target}:${id}`
    this.marks.set(key, { reason: reason ?? this.marks.get(key)?.reason ?? null, at, source })
  }

  async resolveOpenReportsForTarget(
    target: ModeratableTarget,
    id: string,
    resolvedBy: string,
    at: Date,
  ): Promise<number> {
    let n = 0
    for (const r of this.reports)
      if (r.targetType === target && r.targetId === id && r.status === 'open') {
        r.status = 'resolved'
        r.resolvedBy = resolvedBy
        r.resolvedAt = at
        this.outcomes.set(r.id, 'removed')
        n++
      }
    return n
  }

  async listReportsByReporter(reporterId: string, limit: number): Promise<ReporterReportRow[]> {
    return this.reports
      .filter((r) => r.reporterId === reporterId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit)
      .map((r) => ({
        id: r.id,
        targetType: r.targetType,
        reason: r.reason,
        status: r.status,
        createdAt: r.createdAt,
        resolvedAt: r.resolvedAt,
        outcome: this.outcomes.get(r.id) ?? null,
        contentStatus: this.contentStatus(r.targetType, r.targetId),
      }))
  }

  async listModeratedByAuthor(authorId: string, limit: number): Promise<AuthorModeratedRow[]> {
    const appealOf = (target: ModeratableTarget, id: string) => {
      const a = this.appeals.find((x) => x.targetType === target && x.targetId === id)
      return a
        ? {
            status: a.status,
            createdAt: a.createdAt,
            resolvedAt: a.resolvedAt,
            resolutionNote: a.resolutionNote,
          }
        : null
    }
    const rows: AuthorModeratedRow[] = []
    for (const t of this.threads.threads) {
      const mark = this.marks.get(`thread:${t.id}`)
      if (t.authorId !== authorId || !mark) continue
      rows.push({
        targetType: 'thread',
        hiddenByMove: false,
        targetId: t.id,
        status: t.status,
        title: t.title,
        body: t.body,
        isShowcase: Boolean(t.isShowcase),
        coverImageUrl: t.coverImageUrl,
        playId: t.playId,
        moderatedAt: mark.at,
        moderationReason: mark.reason,
        removedBy: this.removedBy('thread', t.id),
        appeal: appealOf('thread', t.id),
      })
    }
    for (const c of this.threads.comments) {
      const mark = this.marks.get(`comment:${c.id}`)
      // O comentário escondido pela troca de mural (lote 17) não é moderação.
      if (
        c.authorId !== authorId ||
        !mark ||
        (c.hiddenByMove && !this.threads.movedWhileModerated.has(c.id))
      )
        continue
      rows.push({
        targetType: 'comment',
        hiddenByMove: c.hiddenByMove,
        targetId: c.id,
        status: c.status,
        title: null,
        body: c.body,
        isShowcase: false,
        moderatedAt: mark.at,
        moderationReason: mark.reason,
        removedBy: this.removedBy('comment', c.id),
        appeal: appealOf('comment', c.id),
      })
    }
    return rows.sort((a, b) => b.moderatedAt.getTime() - a.moderatedAt.getTime()).slice(0, limit)
  }

  async createAppeal(input: CreateAppealInput): Promise<AppealRecord | null> {
    if (
      this.appeals.some((a) => a.targetType === input.targetType && a.targetId === input.targetId)
    )
      return null
    const mark = this.marks.get(`${input.targetType}:${input.targetId}`)
    const appeal: AppealRecord = {
      id: randomUUID(),
      targetType: input.targetType,
      targetId: input.targetId,
      spaceId: input.spaceId,
      spaceAudience: input.spaceAudience,
      authorId: input.authorId,
      authorAccountId: input.authorAccountId,
      ...(input.context ? { authorSubject: hubSubjectSnapshot(input.context) } : {}),
      authorDisplayName: input.authorDisplayName,
      message: input.message,
      status: 'open',
      resolvedBy: null,
      resolvedAt: null,
      resolutionNote: null,
      createdAt: input.now,
      content: null,
      moderationReason: mark?.reason ?? null,
      moderatedAt: mark?.at ?? null,
      removedBy: this.removedBy(input.targetType, input.targetId),
    }
    this.appeals.push(appeal)
    return { ...appeal }
  }

  async listAppeals(
    opts: Parameters<ModerationRepository['listAppeals']>[0],
  ): Promise<{ items: AppealRecord[]; total: number }> {
    const all = this.appeals
      .filter(
        (a) =>
          (!opts.status || a.status === opts.status) &&
          (!opts.audience || a.spaceAudience === opts.audience) &&
          (!opts.spaceId || a.spaceId === opts.spaceId),
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    return {
      items: all.slice(opts.offset, opts.offset + opts.limit).map((a) => ({ ...a })),
      total: all.length,
    }
  }

  async findAppealById(id: string): Promise<AppealRecord | null> {
    const a = this.appeals.find((x) => x.id === id)
    return a ? { ...a } : null
  }

  async resolveAppeal(
    id: string,
    status: 'accepted' | 'denied',
    resolvedBy: string,
    note: string | null,
    at: Date,
  ): Promise<boolean> {
    const a = this.appeals.find((x) => x.id === id && x.status === 'open')
    if (!a) return false
    a.status = status
    a.resolvedBy = resolvedBy
    a.resolvedAt = at
    a.resolutionNote = note
    return true
  }

  async closeOpenAppealForTarget(
    target: ModeratableTarget,
    id: string,
    resolvedBy: string,
    at: Date,
  ): Promise<boolean> {
    const a = this.appeals.find(
      (x) => x.targetType === target && x.targetId === id && x.status === 'open',
    )
    if (!a) return false
    a.status = 'denied'
    a.resolvedBy = resolvedBy
    a.resolvedAt = at
    return true
  }

  async reviseAcceptedAppeal(id: string, status: 'denied', note: string | null): Promise<boolean> {
    const a = this.appeals.find((x) => x.id === id && x.status === 'accepted')
    if (!a) return false
    a.status = status
    a.resolutionNote = note
    return true
  }

  async getModerationSeenAt(userId: string): Promise<Date | null> {
    return this.seen.get(userId) ?? null
  }

  async markModerationSeen(userId: string, at: Date): Promise<void> {
    this.seen.set(userId, at)
  }
}

/** Fake in-memory de `ProcessedWebhookRepository` (dedupe de webhooks). */
export class InMemoryProcessedWebhookRepository implements ProcessedWebhookRepository {
  ids = new Map<string, string>()

  async isProcessed(deliveryId: string): Promise<boolean> {
    return this.ids.has(deliveryId)
  }

  async markProcessed(deliveryId: string, eventName: string): Promise<void> {
    if (!this.ids.has(deliveryId)) this.ids.set(deliveryId, eventName)
  }
}

/** UUID do curso na fonte de protocolo; os slugs de checkAccess continuam sendo referências de catálogo. */
export const TEST_SHOWCASE_COURSE_ID = '90000000-0000-4000-8000-000000000001'

/** Dublê identificado do Members: não atesta Auth real nem autoriza por igualdade de UUID. */
export class FakeMembersGateway implements MembersGateway {
  /** Explicit synthetic age source used by fixtures that model one known age. */
  fixturePersonalBand: import('@sistemazero/core/age-bands').AgeBand | null = null
  readonly personalBands = new Map<string, import('@sistemazero/core/age-bands').AgeBand | null>()
  constructor(private readonly clock: () => Date = () => new Date()) {}
  /** Origem sintética explícita de protocolo; nunca deduzida do responsável que fez o pedido. */
  readonly learnerCreatorsByProfile = new Map<string, string>()
  readonly fixtureCreatorAccountId = '90000000-0000-4000-8000-000000000002'
  publicIdentities = new Map<string, { publicNickname: string; publicProfileEnabled: boolean }>()
  async getPublicProfileIdentities(ids: string[]) {
    return new Map(
      ids.flatMap((id) => {
        const identity = this.publicIdentities.get(id)
        return identity ? [[id, identity] as const] : []
      }),
    )
  }
  adultCapabilities = new Map<string, string[]>()
  /** Só a escolha de aparecer: o nome público do adulto é o apelido do Auth. */
  adultIdentities = new Map<string, { publicEnabled: boolean }>()
  async getAdultCreatorState(userId: string) {
    return {
      capabilities: this.adultCapabilities.get(userId) ?? [],
      ...(this.adultIdentities.get(userId) ?? { publicEnabled: false }),
    }
  }
  liveMuralLearners = new Set<string>()
  async getLiveMuralAccess(userId: string, accountId: string) {
    return this.liveMuralLearners.has(`${accountId}:${userId}`)
  }
  liveEligibility: { eligible: boolean; title: string; audience?: 'adult' | 'kids' } = {
    eligible: false,
    title: '',
  }
  async getLiveShowcaseEligibility() {
    return this.liveEligibility
  }
  /** userId → cursos com matrícula ativa. */
  grantsByUser = new Map<string, Set<string>>()
  /** userIds com chave-mestra ADULTA (all_courses) ativa. */
  masters = new Set<string>()
  /** userIds com chave-mestra KIDS (all_kids_courses) ativa. */
  mastersKids = new Set<string>()
  /** userId → chaves de comunidade ativas (entitlement `community`). */
  communitiesByUser = new Map<string, Set<string>>()
  /** Contas SEM o degrau completo (lote 12: só instituição e/ou plano pelo código). */
  withoutFullPlan = new Set<string>()
  /** O degrau da conta (lote 17, `not-in-plan`); ausente = members anterior (sem o campo). */
  familyTiers = new Map<string, FamilyTier>()
  /** A chave dos pais do Clube por perfil (lote 17); ausente = o campo não vem (ligado). */
  clubeByProfile = new Map<string, boolean>()
  /** Perfis em que o access-check com `profileId` falha (members fora). */
  failingProfiles = new Set<string>()
  /**
   * Revisão do C4: perfis em que ler a chave dos pais falha. Como no Members, a chave só é lida
   * quando a ref do Clube vem em `courseRefs` (a posse simples não depende dela).
   */
  failingClubeReads = new Set<string>()
  /** Os `profileId` recebidos (o hub só manda no Clube Kids). */
  profileCalls: string[] = []
  calls = 0
  /** Elegibilidade da vitrine: default ELEGÍVEL/kids; sobrescreva por teste. */
  showcaseEligibility: ShowcaseEligibilityResult = {
    eligible: true,
    title: 'Meu joguinho',
    summary: 'Um jogo de plataforma com a faísca pulando.',
    defaultCoverUrl: 'https://cdn.example.com/capa-padrao.png',
    chain: 'cadeia-1',
    courseId: TEST_SHOWCASE_COURSE_ID,
    audience: 'kids',
  }
  eligibilityCalls: ShowcaseEligibilityArgs[] = []

  async checkAccess(
    userId: string,
    courseRefs: string[],
    _communityRefs: string[] = [],
    profileId?: string,
  ): Promise<CourseAccessResult> {
    this.calls++
    if (profileId) {
      this.profileCalls.push(profileId)
      if (this.failingProfiles.has(profileId)) throw new Error('members fora')
      const asksClube = courseRefs.some(
        (ref) => ref === 'clube-dos-criadores' || ref === 'adult-clube-dos-criadores',
      )
      if (asksClube && this.failingClubeReads.has(profileId))
        throw new Error('chaves dos pais fora')
    }
    const owned = this.grantsByUser.get(userId) ?? new Set<string>()
    const tier = this.familyTiers.get(userId)
    const clube = profileId ? this.clubeByProfile.get(profileId) : undefined
    return {
      granted: courseRefs.filter((c) => owned.has(c)),
      hasMaster: this.masters.has(userId),
      hasMasterKids: this.mastersKids.has(userId),
      communities: [...(this.communitiesByUser.get(userId) ?? [])],
      fullPlan: !this.withoutFullPlan.has(userId),
      ...(tier ? { familyTier: tier } : {}),
      ...(clube === undefined ? {} : { clube }),
    }
  }

  async getShowcaseEligibility(args: ShowcaseEligibilityArgs): Promise<ShowcaseEligibilityResult> {
    this.eligibilityCalls.push(structuredClone(args))
    if (args.privileged)
      throw new PostingNotAllowedError('A prévia da equipe não publica como aluno.')
    const actor = LearningDeliveryActorSchema.parse(args.actor),
      at = this.clock().toISOString(),
      { authority: override, ...payload } = this.showcaseEligibility
    if ((actor.kind === 'learner_profile') !== (payload.audience === 'kids'))
      return { ...payload, eligible: false }
    const source = LearningShowcaseSourceSchema.parse({
      learnerProfileCreatedAt:
        actor.kind === 'learner_profile' ? '2020-01-01T00:00:00.123456Z' : null,
      request: { actor, lessonId: args.lessonId, blockId: args.blockId },
      identity:
        actor.kind === 'learner_profile'
          ? {
              kind: 'learner_profile',
              profileId: actor.actor.profileId,
              creatorAccountSnapshotId:
                this.learnerCreatorsByProfile.get(actor.actor.profileId) ??
                this.fixtureCreatorAccountId,
            }
          : { kind: 'adult_account', accountId: actor.accountId },
      checkedAt: at,
      validUntil: new Date(
        Math.min(Date.parse(at) + 2000, Date.parse(actor.sessionExpiresAt)),
      ).toISOString(),
      payload,
    })
    return {
      ...payload,
      authority: override ?? {
        source,
        transportStartedAt: at,
        receivedAt: at,
        observedAt: at,
        closed: false,
      },
    }
  }

  /** Registra as notificações de "publicou no Mural" (nível do aluno) — best-effort. */
  showcaseNotifications: ShowcasePublishedArgs[] = []
  async notifyShowcasePublished(args: ShowcasePublishedArgs): Promise<boolean> {
    this.showcaseNotifications.push(args)
    return true
  }

  /** Registra as notificações do DESAFIO do mês (XP + badge) — best-effort. */
  challengeNotifications: ChallengeEntryArgs[] = []
  async notifyChallengeEntry(args: ChallengeEntryArgs): Promise<boolean> {
    this.challengeNotifications.push(args)
    return true
  }

  /** Registra as recompensas de contribuição no Clube (aprovação) — best-effort. */
  clubContributions: ClubContributionArgs[] = []
  async notifyClubContribution(args: ClubContributionArgs): Promise<void> {
    this.clubContributions.push(args)
  }

  /** Registra os marcos "comentar no Mural" (aprovação) — best-effort. */
  muralComments: MuralCommentArgs[] = []
  async notifyMuralComment(args: MuralCommentArgs): Promise<void> {
    this.muralComments.push(args)
  }

  /** Registra as publicações STANDALONE (marco + XP diário de publicar) — best-effort. */
  standaloneShowcases: StandaloneShowcaseArgs[] = []
  async notifyStandaloneShowcase(args: StandaloneShowcaseArgs): Promise<boolean> {
    this.standaloneShowcases.push(args)
    return true
  }

  /** Registra os marcos de plays (jogo cruzou 10/100 jogadas) — best-effort. */
  playsMilestones: PlaysMilestoneArgs[] = []
  async notifyPlaysMilestone(args: PlaysMilestoneArgs): Promise<void> {
    this.playsMilestones.push(args)
  }

  /** Registra os recados de moderação do Mural (motivo → recado ao aluno) — best-effort. */
  moderationMessages: MuralModerationMessageArgs[] = []
  async notifyMuralModerationMessage(args: MuralModerationMessageArgs): Promise<void> {
    this.moderationMessages.push(args)
  }
}
