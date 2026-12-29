import { CREATOR_CLUB_SLUGS, CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
import type { InstitutionGrade } from '@sistemazero/core/institutions'
import { ehFraseDoMural, frasesDoMural } from '@sistemazero/core/mural/frases'
import {
  type PrimeiroComentarioDoPost,
  trechoDoComentario,
} from '@sistemazero/core/mural/primeiro-comentario'
import type { Attachment, AttachmentLimits } from '../../domain/attachment/attachment'
import {
  AccessDeniedError,
  AttachmentNotFoundError,
  ChannelNotFoundError,
  CommentNotFoundError,
  ConcurrencyConflictError,
  CursorSortMismatchError,
  MuralBandChangedError,
  PostingNotAllowedError,
  ThreadNotFoundError,
  TooManyAttachmentsError,
  UserBannedError,
  UserMutedError,
} from '../../domain/hub-errors'
import { hubSubjectSnapshot } from '../../domain/identity/hub-general-context'
import type { AttachmentRepository } from '../../domain/ports/attachment-repository.port'
import type { CommunityReadRepository } from '../../domain/ports/community-read-repository.port'
import type { MembersGateway } from '../../domain/ports/members-gateway.port'
import type { ModerationRepository } from '../../domain/ports/moderation-repository.port'
import type { ReactionRepository } from '../../domain/ports/reaction-repository.port'
import type { ThreadRepository, ThreadSort } from '../../domain/ports/thread-repository.port'
import { readableReactions } from '../../domain/reactions/emoji'
import { ValidationError } from '../../domain/shared/errors'
import { type Channel, effectiveRequiresApproval, type Space } from '../../domain/space/space'
import type { Comment, Thread } from '../../domain/thread/thread'
import type { AccessResolutionService, Actor } from '../access/access-resolution.service'
import { ownsGeneralContent, requireHubGeneralActor } from '../access/general-actor'
import { AdultAuthorNames } from '../adult-author-names'
import type { CursorPos } from '../cursor'
import {
  type CommentView,
  comJogosCitados,
  type Page,
  type ThreadView,
  toAttachmentView,
  toCommentPage,
  toCommentView,
  toThreadPage,
  toThreadView,
} from '../mappers/thread-views'
import { PublicAuthorIdentities } from '../public-author-identities'
import { threadSlug } from '../slug'

const MAX_TITLE = 300
const MAX_BODY = 50_000

function assertCommunityAttachments(space: Space, attachmentIds: readonly string[] | undefined) {
  if (space.slug === CREATOR_CLUB_SLUGS.adult && attachmentIds?.length)
    throw new PostingNotAllowedError(
      'Nesta comunidade, compartilhe texto e links internos, sem anexos.',
    )
}

export interface CreateThreadCommand {
  /** Staff curation only; learners always use the fresh server-selected personal band. */
  targetAgeBand?: import('@sistemazero/core/age-bands').AgeBand
  title: string
  body: string
  /** Referência opcional a um jogo do Mural (`play_id`) — o card "Jogar" na conversa do Clube. */
  playId?: string | null
  attachmentIds?: string[]
}

/** Item leve dos tópicos do próprio autor (sino "novas respostas nas suas conversas"). */
export interface MyThreadView {
  id: string
  title: string
  slug: string
  channelId: string
  commentCount: number
  lastActivityAt: string
  /** Referência a um jogo do Mural, se a conversa apontar p/ um `/jogar/<id>`. */
  playId: string | null
  /** A capa do jogo do próprio autor, só nos posts do Mural ("Mostrar um jogo" no Clube). */
  coverImageUrl: string | null
}
/** Os filtros do mural da instituição na lista de posts (lote 17). */
export interface ThreadListFilters {
  origin?: 'team' | 'community'
  /** Só os jogos deste ano (só no mural da escola). */
  grade?: InstitutionGrade | null
  /** "Os meus": só os posts do próprio autor. */
  mine?: boolean
  /** "Minha turma" (Arquiteto): só os posts destes autores. Lista vazia = nenhum post. */
  authors?: readonly string[]
  /** O cartão do Mural do Construtor: cada post traz o primeiro comentário visível (em lote). */
  primeiroComentario?: boolean
  /** "Sem resposta" (Comunidade do Família, lote 5): só os tópicos sem comentário. */
  semResposta?: boolean
}

/**
 * A página de tópicos. `challengeTotal` (lote 5) só vem quando a consulta traz o Tema do mês
 * (`challenge`): o total de jogos do tema no canal com os mesmos filtros, não só a página.
 */
export type ThreadListPage = Page<ThreadView> & { challengeTotal?: number }

/** Mesa da família, lote 5: as opções novas da lista de respostas (todas opcionais). */
export interface CommentListOptions {
  /** `desc` = "Mais recentes" (pagina por `before`); ausente = crescente por `after`. */
  order?: 'asc' | 'desc'
  before?: CursorPos | null
  /** Inclui a marca "Resposta apagada" das respostas que o autor apagou e que têm resposta. */
  includeAuthorDeleted?: boolean
}

export interface CreateCommentCommand {
  body: string
  replyToId?: string | null
  /** "Mostrar um jogo" na resposta do Clube (24/12/2026): um jogo visível do Mural. */
  playId?: string | null
  attachmentIds?: string[]
}

export class ThreadService {
  private readonly identities: PublicAuthorIdentities
  constructor(
    private readonly read: CommunityReadRepository,
    private readonly access: AccessResolutionService,
    private readonly threads: ThreadRepository,
    private readonly reactions: ReactionRepository,
    private readonly moderation: ModerationRepository,
    private readonly attachments: AttachmentRepository,
    private readonly attachmentLimits: AttachmentLimits,
    private readonly clock: () => Date,
    private readonly newId: () => string,
    members?: Pick<MembersGateway, 'getPublicProfileIdentities'>,
    private readonly adultNames: AdultAuthorNames = new AdultAuthorNames(),
  ) {
    this.identities = new PublicAuthorIdentities(members, adultNames)
  }

  private async projectActor(actor: Actor, audience: string, authorDisplayName: string) {
    const context = requireHubGeneralActor(actor),
      subject = hubSubjectSnapshot(context)
    return this.identities.one(
      {
        authorId: actor.userId,
        authorAccountId: subject.creatorAccountSnapshotId,
        authorSubject: subject,
        authorDisplayName,
        authorPublic: actor.profilePublic,
      },
      audience,
      context,
    )
  }

  /**
   * Bloqueia escrita de quem está silenciado/banido NESTE canal (staff passa).
   * Considera mute/ban de servidor inteiro E os do próprio canal — os de outro
   * canal não bloqueiam aqui.
   */
  private async assertNotMutedOrBanned(
    actor: Actor,
    spaceId: string,
    channelId: string,
  ): Promise<void> {
    if (actor.privileged) return
    const mb = await this.moderation.findActiveForUser(
      actor.userId,
      spaceId,
      channelId,
      this.clock(),
      requireHubGeneralActor(actor),
    )
    if (!mb) return
    throw mb.kind === 'ban' ? new UserBannedError() : new UserMutedError()
  }

  /**
   * Mural da Faísca e do Explorador: o elogio é uma frase pronta. O texto livre num jogo do Mural é
   * recusado aqui, e não só escondido na tela. A conversa do Clube, no Explorador, continua livre.
   */
  private async assertFraseDoMural(actor: Actor, space: Space, thread: Thread, body: string) {
    if (actor.privileged || !thread.isShowcase) return
    const band = await this.access.socialBand(actor, space)
    if (frasesDoMural(band) && !ehFraseDoMural(body, band))
      throw new PostingNotAllowedError('No Mural, escolha uma das frases prontas.')
  }

  /** A Faísca ainda está aprendendo a ler: nela não existe conversa escrita em lugar nenhum. */
  private async assertPodeEscrever(actor: Actor, space: Space) {
    if (actor.privileged) return
    if ((await this.access.socialBand(actor, space)) === 'faisca')
      throw new PostingNotAllowedError('Nesta faixa a conversa é com as frases prontas do Mural.')
  }

  /** Só um jogo de vitrine ainda visível pode ser citado; nunca um id arbitrário. */
  private async jogoCitavel(actor: Actor, space: Space, playId: string | null | undefined) {
    if (!playId) return null
    const context = requireHubGeneralActor(actor)
    const { visible } = await this.threads.hasVisibleShowcasePlayId(
      playId,
      false,
      space.audience,
      context,
    )
    if (!visible) throw new PostingNotAllowedError('Jogo indisponível')
    return playId
  }

  /** As miniaturas dos jogos citados, numa leitura só (nenhuma quando ninguém citou jogo). */
  private async jogosCitados<V extends { id: string }>(
    actor: Actor,
    space: Space,
    items: readonly { id: string; playId?: string | null; isShowcase?: boolean }[],
    views: V[],
  ): Promise<V[]> {
    const citados = new Map(
      items.flatMap((item) =>
        item.playId && !item.isShowcase ? [[item.id, item.playId] as const] : [],
      ),
    )
    if (citados.size === 0) return views
    return comJogosCitados(
      views,
      citados,
      await this.threads.citedShowcaseGames(
        [...new Set(citados.values())],
        space.audience,
        requireHubGeneralActor(actor),
      ),
    )
  }

  /**
   * Valida os anexos a vincular ANTES de criar o conteúdo: nº ≤ limite e todos
   * `pending_upload` do próprio ator (não confiamos no cliente). Devolve os
   * metadados (para montar a view sem novo round-trip).
   */
  private async validateOwnedPending(actor: Actor, ids: string[]): Promise<Attachment[]> {
    const unique = [...new Set(ids)]
    if (unique.length === 0) return []
    if (unique.length > this.attachmentLimits.maxPerPost) throw new TooManyAttachmentsError()
    const owned = await this.attachments.findOwnedPending(
      actor.userId,
      unique,
      requireHubGeneralActor(actor),
    )
    if (owned.length !== unique.length) throw new AttachmentNotFoundError()
    return owned
  }

  // ── Tópicos ────────────────────────────────────────────────────────────────
  async createThread(
    actor: Actor,
    channelId: string,
    command: CreateThreadCommand,
  ): Promise<ThreadView> {
    const context = requireHubGeneralActor(actor),
      result = await this.createThreadOperation(actor, channelId, command)
    context.assertCurrent()
    return result
  }
  async listThreads(
    actor: Actor,
    channelId: string,
    cursor: CursorPos | null,
    limit: number,
    challengeKey: string | null = null,
    sort: ThreadSort = 'activity',
    filters: ThreadListFilters = {},
  ): Promise<ThreadListPage> {
    const context = requireHubGeneralActor(actor),
      result = await this.listThreadsOperation(
        actor,
        channelId,
        cursor,
        limit,
        challengeKey,
        sort,
        filters,
      )
    context.assertCurrent()
    return result
  }
  async listMyThreads(actor: Actor, limit = 50): Promise<{ items: MyThreadView[] }> {
    const context = requireHubGeneralActor(actor),
      result = await this.listMyThreadsOperation(actor, limit)
    context.assertCurrent()
    return result
  }
  async getThread(actor: Actor, id: string): Promise<ThreadView> {
    const context = requireHubGeneralActor(actor),
      result = await this.getThreadOperation(actor, id)
    context.assertCurrent()
    return result
  }
  async editThread(actor: Actor, id: string, body: string, version: number): Promise<ThreadView> {
    const context = requireHubGeneralActor(actor),
      result = await this.editThreadOperation(actor, id, body, version)
    context.assertCurrent()
    return result
  }
  async createComment(
    actor: Actor,
    threadId: string,
    command: CreateCommentCommand,
  ): Promise<CommentView> {
    const context = requireHubGeneralActor(actor),
      result = await this.createCommentOperation(actor, threadId, command)
    context.assertCurrent()
    return result
  }
  async listComments(
    actor: Actor,
    threadId: string,
    after: CursorPos | null,
    limit: number,
    options: CommentListOptions = {},
  ): Promise<Page<CommentView>> {
    const context = requireHubGeneralActor(actor),
      result = await this.listCommentsOperation(actor, threadId, after, limit, options)
    context.assertCurrent()
    return result
  }
  /** O AUTOR apaga a própria resposta (Mesa da família, lote 5). Devolve a marca apagada. */
  async deleteComment(actor: Actor, id: string): Promise<CommentView> {
    const context = requireHubGeneralActor(actor),
      result = await this.deleteCommentOperation(actor, id)
    context.assertCurrent()
    return result
  }
  async editComment(actor: Actor, id: string, body: string, version: number): Promise<CommentView> {
    const context = requireHubGeneralActor(actor),
      result = await this.editCommentOperation(actor, id, body, version)
    context.assertCurrent()
    return result
  }
  private async createThreadOperation(
    actor: Actor,
    channelId: string,
    cmd: CreateThreadCommand,
  ): Promise<ThreadView> {
    const context = requireHubGeneralActor(actor)
    const { space, channel } = await this.requireChannelAccess(actor, channelId)
    if (!(await this.access.canInteractChannel(actor, space, channel)))
      throw new AccessDeniedError()
    await this.assertNotMutedOrBanned(actor, space.id, channelId)
    // Canal "somente avisos": só staff abre tópico.
    if (channel.postingPolicy === 'staff_only' && !actor.privileged) {
      throw new PostingNotAllowedError('Apenas a equipe pode publicar neste canal')
    }
    await this.assertPodeEscrever(actor, space)
    const title = cmd.title.trim()
    const body = cmd.body.trim()
    if (!title || title.length > MAX_TITLE || body.length > MAX_BODY) {
      throw new PostingNotAllowedError('Título ou conteúdo inválido')
    }
    assertCommunityAttachments(space, cmd.attachmentIds)
    const owned = await this.validateOwnedPending(actor, cmd.attachmentIds ?? [])
    // Referência a um jogo do Mural ("Mostrar meu jogo no Clube"): VALIDA que é um post
    // de vitrine ainda visível — a criança só liga um /jogar público de verdade, nunca
    // um id arbitrário. Fronteira de segurança no hub (a autoria é só filtro de UX no app).
    const playId = await this.jogoCitavel(actor, space, cmd.playId)
    const status =
      !actor.privileged && effectiveRequiresApproval(space, channel) ? 'pending' : 'visible'
    // Adulto: o apelido do Auth (sem apelido não publica). Perfil: o nome do cabeçalho.
    const authorDisplayName = await this.adultNames.forPublication(actor)
    const publicAuthor = await this.projectActor(actor, space.audience, authorDisplayName)
    const id = this.newId()
    const now = this.clock()
    // O vínculo dos anexos acontece NA MESMA transação da criação (atomicidade).
    const thread = await this.threads.createThread({
      id,
      channelId,
      publishedKidsBand: await this.access.publicationBand(actor, space, cmd.targetAgeBand),
      authorId: actor.userId,
      // Conta do responsável (snapshot) — chave de coorte p/ a recompensa dada na aprovação.
      authorAccountId: hubSubjectSnapshot(context).creatorAccountSnapshotId,
      context,
      // Snapshot do nome + flag pública do AUTOR (confiáveis, do gateway) — o nome vira
      // link p/ o perfil público quando os pais liberaram (`profilePublic`).
      authorDisplayName,
      authorPublic: actor.profilePublic,
      title,
      slug: threadSlug(title, id),
      body,
      status,
      playId,
      attachmentIds: owned.map((a) => a.id),
      now,
    })
    const view = toThreadView({ ...thread, ...publicAuthor }, [], owned.map(toAttachmentView))
    return (await this.jogosCitados(actor, space, [thread], [view]))[0] ?? view
  }

  private async listThreadsOperation(
    actor: Actor,
    channelId: string,
    cursor: CursorPos | null,
    limit: number,
    /** Prateleira do desafio mensal (`m:YYYY-MM`) — filtra por `challenge_key`. */
    challengeKey: string | null = null,
    /** Ordem da listagem (filtros do Mural); o padrão é a de sempre. */
    sort: ThreadSort = 'activity',
    /** Os filtros do mural da instituição (lote 17): o ano e "Os meus". */
    filters: ThreadListFilters = {},
  ): Promise<ThreadListPage> {
    const context = requireHubGeneralActor(actor)
    // Cursor de outra ordem pularia ou repetiria itens: a chave de posição dele não é
    // a desta listagem. Recusa em vez de devolver uma página errada em silêncio.
    if (cursor && (cursor.s ?? 'activity') !== sort) throw new CursorSortMismatchError()
    const { space, channel } = await this.requireChannelAccess(actor, channelId)
    const creatorWall =
      !space.institution &&
      space.slug === CREATOR_SHOWCASE_SLUGS[space.audience] &&
      channel.slug === 'parede'
    if (filters.origin && !creatorWall)
      throw new ValidationError('Filtro disponível apenas no Mural dos Criadores.')
    const band = await this.access.socialBand(actor, space)
    if (band && cursor && cursor.b !== band) throw new MuralBandChangedError()
    // O mural da instituição não tem "Mais jogados" (regra adotada 69: não há classificação nem
    // liga), e o filtro por ano só existe no mural da escola.
    if (space.institution && sort === 'plays')
      throw new ValidationError('Este mural não tem a ordem "Mais jogados".')
    if (filters.grade && space.institution?.kind !== 'escola')
      throw new ValidationError('O filtro por ano só existe no mural da escola.')
    const { items, hasMore, total } = await this.threads.listThreads(channelId, {
      viewerId: actor.userId,
      ...(band ? { publishedKidsBand: band } : {}),
      ...(creatorWall ? { creatorGames: filters.origin ?? 'all' } : {}),
      context,
      includeAllPending: actor.privileged,
      cursor,
      limit,
      challengeKey,
      sort,
      grade: filters.grade ?? null,
      authorId: filters.mine ? actor.userId : null,
      ...(filters.authors ? { authorIds: filters.authors } : {}),
      // Clínica: só os jogos de quem participa agora.
      participantsOfSpace: this.access.participantsFilter(actor, space),
      ...(filters.semResposta ? { unansweredOnly: true } : {}),
      // Tema do mês (lote 5): o total da prateleira vem junto da página.
      ...(challengeKey ? { countTotal: true } : {}),
    })
    // Um jogo oficial pode circular fora da faixa ou do Mural de origem.
    // O perfil, os comentários, as reações e os anexos permanecem no público de origem.
    const local = items.filter(
      (t) => t.channelId === channelId && (!band || t.publishedKidsBand === band),
    )
    // Se um adaptador desrespeitar o escopo, nem mesmo um cartão parcial sai do Hub.
    const localIds = new Set(local.map((t) => t.id))
    if (
      items.some(
        (t) =>
          !localIds.has(t.id) &&
          !(
            creatorWall &&
            t.studioMeta?.teamGame &&
            t.status === 'visible' &&
            t.isShowcase &&
            t.playId
          ),
      )
    )
      throw new AccessDeniedError()
    const ids = [...localIds]
    const [reactions, attachments, primeiros] = await Promise.all([
      this.reactions.summarize('thread', ids, actor.userId, context),
      this.attachments.listByThreadIds(ids, requireHubGeneralActor(actor)),
      filters.primeiroComentario
        ? this.primeirosComentarios(actor, space, local)
        : Promise.resolve(null),
    ])
    const projected = await this.identities.project(local, space.audience, context)
    const byId = new Map(projected.map((t) => [t.id, t]))
    const page: ThreadListPage = toThreadPage(
      items.map(
        (t) =>
          byId.get(t.id) ?? {
            ...t,
            authorSubject: null,
            authorId: '',
            authorDisplayName: 'Equipe Sistema Zero',
            authorPublic: false,
            authorAccountId: null,
            viewerOwns: false,
            body: '',
            commentCount: 0,
            isLocked: true,
            authorship: null,
            origem: null,
            authorGrade: null,
          },
      ),
      hasMore,
      readableReactions(space.slug, reactions),
      attachments,
      sort,
      band ?? undefined,
    )
    for (const item of page.items) if (!byId.has(item.id)) item.gameOnly = true
    if (challengeKey && total !== undefined) page.challengeTotal = total
    page.items = await this.jogosCitados(actor, space, local, page.items)
    if (!primeiros) return page
    return {
      ...page,
      items: page.items.map((item) => {
        const primeiro = primeiros.get(item.id)
        return primeiro ? { ...item, primeiroComentario: primeiro } : item
      }),
    }
  }

  /**
   * O primeiro comentário visível de cada post da página, numa leitura só (sem uma ida por
   * cartão). O nome passa pela mesma projeção dos comentários do Mural (apelido atual; o BFF
   * redige como redige os comentários).
   */
  private async primeirosComentarios(
    actor: Actor,
    space: Space,
    items: Thread[],
  ): Promise<Map<string, PrimeiroComentarioDoPost>> {
    const context = requireHubGeneralActor(actor)
    const comentados = items.filter((t) => t.commentCount > 0).map((t) => t.id)
    if (comentados.length === 0) return new Map()
    const primeiros = await this.threads.firstVisibleComments(comentados, {
      viewerId: actor.userId,
      context,
      participantsOfSpace: this.access.participantsFilter(actor, space),
    })
    const projetados = await this.identities.project(primeiros, space.audience, context)
    return new Map(
      projetados.map((c) => {
        const view = toCommentView(c)
        return [
          c.threadId,
          {
            id: view.id,
            authorId: view.authorId,
            authorKind: view.authorKind,
            authorDisplayName: view.authorDisplayName,
            authorPublic: view.authorPublic,
            isOwn: view.isOwn,
            texto: trechoDoComentario(c.body),
          },
        ]
      }),
    )
  }

  /**
   * Tópicos VISÍVEIS do PRÓPRIO ator (mais recentes) — sino "novas respostas nas suas
   * conversas". Só os próprios (por `authorId`) → nunca vaza autor de terceiro; o app
   * compara `commentCount` com um baseline local p/ acender o pontinho.
   */
  private async listMyThreadsOperation(
    actor: Actor,
    limit = 30,
  ): Promise<{ items: MyThreadView[] }> {
    const context = requireHubGeneralActor(actor)
    const band = await this.access.actorBand(actor)
    let rows = await this.threads.listByAuthor(
      actor.userId,
      limit,
      context,
      actor.currentIdentity?.kind === 'learner_profile' ? band : undefined,
    )
    const allowed = new Map<string, boolean>()
    const spacesByChannel = new Map<string, Space>()
    for (const row of rows) {
      if (allowed.has(row.channelId)) continue
      const channel = await this.read.findActiveChannelById(row.channelId)
      const space = channel ? await this.read.findActiveSpaceById(channel.spaceId) : null
      if (space) spacesByChannel.set(row.channelId, space)
      allowed.set(
        row.channelId,
        Boolean(
          channel &&
            space &&
            !space.institution &&
            (await this.access.canAccessChannel(actor, space, channel)),
        ),
      )
    }
    rows = rows.filter((row) => allowed.get(row.channelId) === true)
    const visible: Thread[] = []
    for (const row of rows) {
      const space = spacesByChannel.get(row.channelId)
      if (space && (await this.access.threadInAudience(actor, space, row))) visible.push(row)
    }
    rows = visible
    return {
      items: rows.map((t) => ({
        id: t.id,
        title: t.title,
        slug: t.slug,
        channelId: t.channelId,
        commentCount: t.commentCount,
        lastActivityAt: t.lastActivityAt.toISOString(),
        playId: t.playId,
        coverImageUrl: t.isShowcase ? t.coverImageUrl : null,
      })),
    }
  }

  private async getThreadOperation(actor: Actor, threadId: string): Promise<ThreadView> {
    const context = requireHubGeneralActor(actor)
    const { thread, space } = await this.requireThreadView(actor, threadId)
    const [reactions, attachments] = await Promise.all([
      this.reactions.summarize('thread', [thread.id], actor.userId, context),
      this.attachments.listByThreadIds([thread.id], requireHubGeneralActor(actor)),
    ])
    const view = toThreadView(
      await this.identities.one(thread, space.audience, context),
      readableReactions(space.slug, reactions).get(thread.id) ?? [],
      (attachments.get(thread.id) ?? []).map(toAttachmentView),
    )
    return (await this.jogosCitados(actor, space, [thread], [view]))[0] ?? view
  }

  private async editThreadOperation(
    actor: Actor,
    threadId: string,
    body: string,
    expectedVersion: number,
  ): Promise<ThreadView> {
    const context = requireHubGeneralActor(actor)
    const { thread, space, channel } = await this.requireThreadView(actor, threadId)
    if (!(await this.access.canInteractChannel(actor, space, channel)))
      throw new AccessDeniedError()
    if (!ownsGeneralContent(actor, thread) && !actor.privileged) {
      throw new AccessDeniedError('Só o autor pode editar')
    }
    const trimmed = body.trim()
    if (!trimmed || trimmed.length > MAX_BODY) throw new PostingNotAllowedError('Conteúdo inválido')
    const updated: Thread = {
      ...thread,
      status:
        !actor.privileged &&
        effectiveRequiresApproval(space, channel) &&
        thread.status === 'visible'
          ? 'pending'
          : thread.status,
      version: expectedVersion,
      body: trimmed,
      editedAt: this.clock(),
    }
    const projected = await this.identities.one(updated, space.audience, context)
    const attachments = await this.attachments.listByThreadIds([thread.id], context)
    // O tópico foi carregado acima; falha aqui = conflito de versão (409), não 404.
    if (!(await this.threads.updateThread(updated, context))) throw new ConcurrencyConflictError()
    updated.version = expectedVersion + 1
    return toThreadView(
      { ...projected, version: updated.version },
      [],
      (attachments.get(thread.id) ?? []).map(toAttachmentView),
    )
  }

  // ── Comentários ──────────────────────────────────────────────────────────
  private async createCommentOperation(
    actor: Actor,
    threadId: string,
    cmd: CreateCommentCommand,
  ): Promise<CommentView> {
    const context = requireHubGeneralActor(actor)
    const { thread, space, channel } = await this.requireThreadView(actor, threadId)
    if (!(await this.access.canInteractChannel(actor, space, channel)))
      throw new AccessDeniedError()
    await this.assertNotMutedOrBanned(actor, space.id, thread.channelId)
    // Só se comenta em tópico VISÍVEL (pendente/oculto não recebe resposta).
    if (thread.status !== 'visible') throw new PostingNotAllowedError('Tópico indisponível')
    if (thread.isLocked && !actor.privileged) {
      throw new PostingNotAllowedError('Tópico trancado para novos comentários')
    }
    // Canal "somente avisos" (ex.: Recados da equipe): só a equipe RESPONDE. EXCEÇÃO:
    // posts de VITRINE (Mural, também `staff_only`) — ali a criança comenta moderado.
    if (channel.postingPolicy === 'staff_only' && !thread.isShowcase && !actor.privileged) {
      throw new PostingNotAllowedError('Apenas a equipe pode responder neste canal')
    }
    const body = cmd.body.trim()
    if (!body || body.length > MAX_BODY) throw new PostingNotAllowedError('Conteúdo inválido')
    if (!thread.isShowcase) await this.assertPodeEscrever(actor, space)
    await this.assertFraseDoMural(actor, space, thread, body)
    const playId = thread.isShowcase ? null : await this.jogoCitavel(actor, space, cmd.playId)
    assertCommunityAttachments(space, cmd.attachmentIds)
    const owned = await this.validateOwnedPending(actor, cmd.attachmentIds ?? [])
    const status =
      !actor.privileged && effectiveRequiresApproval(space, channel) ? 'pending' : 'visible'
    // O vínculo dos anexos acontece NA MESMA transação da criação (atomicidade).
    // Adulto: o apelido do Auth (sem apelido não publica). Perfil: o nome do cabeçalho.
    const authorDisplayName = await this.adultNames.forPublication(actor)
    const publicAuthor = await this.projectActor(actor, space.audience, authorDisplayName)
    const comment = await this.threads.createComment({
      id: this.newId(),
      threadId,
      expectedChannelId: channel.id,
      allowLocked: actor.privileged,
      authorId: actor.userId,
      authorAccountId: hubSubjectSnapshot(context).creatorAccountSnapshotId,
      context,
      authorDisplayName,
      authorPublic: actor.profilePublic,
      body,
      status,
      replyToId: cmd.replyToId ?? null,
      playId,
      attachmentIds: owned.map((a) => a.id),
      now: this.clock(),
    })
    const view = toCommentView({ ...comment, ...publicAuthor }, [], owned.map(toAttachmentView))
    return (await this.jogosCitados(actor, space, [comment], [view]))[0] ?? view
  }

  private async listCommentsOperation(
    actor: Actor,
    threadId: string,
    after: CursorPos | null,
    limit: number,
    options: CommentListOptions = {},
  ): Promise<Page<CommentView>> {
    const context = requireHubGeneralActor(actor)
    const desc = options.order === 'desc'
    // Cada ordem tem o seu cursor: `after` só na crescente, `before` só na "Mais recentes".
    if ((desc && after) || (!desc && options.before))
      throw new ValidationError('Página inválida. Abra as respostas novamente.')
    const { space } = await this.requireThreadView(actor, threadId)
    const { items, hasMore } = await this.threads.listComments(threadId, {
      viewerId: actor.userId,
      context,
      includeAllPending: actor.privileged,
      after: desc ? null : after,
      limit,
      // Clínica: só os comentários de quem participa agora (regra adotada 61).
      participantsOfSpace: this.access.participantsFilter(actor, space),
      ...(desc ? { order: 'desc' as const, before: options.before ?? null } : {}),
      ...(options.includeAuthorDeleted ? { includeAuthorDeleted: true } : {}),
    })
    const ids = items.map((c) => c.id)
    const [reactions, attachments] = await Promise.all([
      this.reactions.summarize('comment', ids, actor.userId, context),
      this.attachments.listByCommentIds(ids, requireHubGeneralActor(actor)),
    ])
    const page = toCommentPage(
      await this.identities.project(items, space.audience, context),
      hasMore,
      readableReactions(space.slug, reactions),
      attachments,
    )
    // A resposta apagada vem só na marca: o jogo citado nela também não aparece.
    const vivas = items.filter((c) => !c.authorDeletedAt)
    return { ...page, items: await this.jogosCitados(actor, space, vivas, page.items) }
  }

  private async editCommentOperation(
    actor: Actor,
    commentId: string,
    body: string,
    expectedVersion: number,
  ): Promise<CommentView> {
    const context = requireHubGeneralActor(actor)
    const comment = await this.threads.findCommentById(commentId, requireHubGeneralActor(actor))
    if (!comment) throw new CommentNotFoundError()
    // Garante acesso ao tópico-pai (e que o tópico existe/é visível ao ator).
    const { thread, space, channel } = await this.requireThreadView(actor, comment.threadId)
    if (!(await this.access.canInteractChannel(actor, space, channel)))
      throw new AccessDeniedError()
    if (!ownsGeneralContent(actor, comment) && !actor.privileged) {
      throw new AccessDeniedError('Só o autor pode editar')
    }
    const trimmed = body.trim()
    if (!trimmed || trimmed.length > MAX_BODY) throw new PostingNotAllowedError('Conteúdo inválido')
    await this.assertFraseDoMural(actor, space, thread, trimmed)
    const updated: Comment = {
      ...comment,
      status:
        !actor.privileged &&
        effectiveRequiresApproval(space, channel) &&
        comment.status === 'visible'
          ? 'pending'
          : comment.status,
      version: expectedVersion,
      body: trimmed,
      editedAt: this.clock(),
    }
    const projected = await this.identities.one(updated, space.audience, context)
    const attachments = await this.attachments.listByCommentIds([commentId], context)
    // O comentário foi carregado acima; falha aqui = conflito de versão (409), não 404.
    if (!(await this.threads.updateComment(updated, channel.id, context)))
      throw new ConcurrencyConflictError()
    updated.version = expectedVersion + 1
    return toCommentView(
      { ...projected, version: updated.version },
      [],
      (attachments.get(commentId) ?? []).map(toAttachmentView),
    )
  }

  /**
   * Mesa da família, lote 5: o AUTOR apaga a própria resposta (a equipe apaga pela moderação).
   * Quem não é o autor recebe 403 (como na edição); resposta que o ator não enxerga, 404.
   * Apagar de novo devolve a mesma marca (idempotente). A linha fica para denúncias e moderação.
   */
  private async deleteCommentOperation(actor: Actor, commentId: string): Promise<CommentView> {
    const context = requireHubGeneralActor(actor)
    const comment = await this.threads.findCommentById(commentId, context)
    if (!comment) throw new CommentNotFoundError()
    // O post existe e o ator o enxerga (acesso, público e visibilidade).
    const { space, channel } = await this.requireThreadView(actor, comment.threadId)
    if (!ownsGeneralContent(actor, comment)) throw new AccessDeniedError('Só o autor pode apagar')
    const tombstone = async (deletedAt: Date, version: number) =>
      toCommentView(
        await this.identities.one(
          { ...comment, status: 'deleted', authorDeletedAt: deletedAt, version },
          space.audience,
          context,
        ),
      )
    if (comment.authorDeletedAt) return tombstone(comment.authorDeletedAt, comment.version)
    if (comment.hiddenByMove || (comment.status !== 'visible' && comment.status !== 'pending'))
      throw new CommentNotFoundError()
    const now = this.clock()
    const outcome = await this.threads.deleteOwnComment({
      commentId,
      expectedChannelId: channel.id,
      now,
      context,
    })
    if (outcome === 'conflict') throw new ConcurrencyConflictError()
    if (outcome === 'not_found') throw new CommentNotFoundError()
    if (outcome === 'already_deleted') {
      const stored = await this.threads.findCommentById(commentId, context)
      return tombstone(stored?.authorDeletedAt ?? now, stored?.version ?? comment.version + 1)
    }
    return tombstone(now, comment.version + 1)
  }

  // ── Guards ──────────────────────────────────────────────────────────────────
  private async requireChannelAccess(
    actor: Actor,
    channelId: string,
  ): Promise<{ space: Space; channel: Channel }> {
    const channel = await this.read.findActiveChannelById(channelId)
    if (!channel) throw new ChannelNotFoundError()
    const space = await this.read.findActiveSpaceById(channel.spaceId)
    if (!space) throw new ChannelNotFoundError()
    if (!(await this.access.canAccessChannel(actor, space, channel))) throw new AccessDeniedError()
    return { space, channel }
  }

  /** Carrega o tópico e garante que o ator pode VÊ-LO (acesso + visibilidade). */
  private async requireThreadView(
    actor: Actor,
    threadId: string,
  ): Promise<{ thread: Thread; space: Space; channel: Channel }> {
    const thread = await this.threads.findThreadById(threadId, requireHubGeneralActor(actor))
    if (!thread) throw new ThreadNotFoundError()
    const { space, channel } = await this.requireChannelAccess(actor, thread.channelId)
    if (!(await this.access.threadInAudience(actor, space, thread))) throw new ThreadNotFoundError()
    const visible =
      thread.status === 'visible' ||
      (thread.status === 'pending' && (ownsGeneralContent(actor, thread) || actor.privileged))
    if (!visible) throw new ThreadNotFoundError()
    // Clínica (lote 17): o jogo de quem deixou de participar some da vista (detalhe e comentários).
    if (!(await this.access.isAuthorVisible(actor, space, thread.authorId)))
      throw new ThreadNotFoundError()
    return { thread, space, channel }
  }
}
