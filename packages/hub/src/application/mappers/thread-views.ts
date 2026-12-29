import type { AgeBand } from '@sistemazero/core/age-bands'
import type { InstitutionGrade } from '@sistemazero/core/institutions'
import type { OrigemDoPost } from '@sistemazero/core/mural/origem'
import type { PrimeiroComentarioDoPost } from '@sistemazero/core/mural/primeiro-comentario'
import type { Attachment } from '../../domain/attachment/attachment'
import type { ReactionSummaryItem } from '../../domain/ports/reaction-repository.port'
import type { JogoCitado, ThreadSort } from '../../domain/ports/thread-repository.port'
import type { Comment, ContentStatus, Thread, ThreadStudioMeta } from '../../domain/thread/thread'
import { type CursorPos, encodeCursor } from '../cursor'

type ReactionMap = Map<string, ReactionSummaryItem[]>
const reactionsFor = (map: ReactionMap | undefined, id: string): ReactionSummaryItem[] =>
  map?.get(id) ?? []

/** Anexo na view (SEM storageRef — o download é pela rota BFF `/api/hub/attachments/:id`). */
export interface AttachmentView {
  id: string
  kind: Attachment['kind']
  mime: string
  sizeBytes: number
  width: number | null
  height: number | null
  durationSeconds: number | null
  originalName: string
}

export function toAttachmentView(a: Attachment): AttachmentView {
  return {
    id: a.id,
    kind: a.kind,
    mime: a.mime,
    sizeBytes: a.sizeBytes,
    width: a.width,
    height: a.height,
    durationSeconds: a.durationSeconds,
    originalName: a.originalName,
  }
}

type AttachmentMap = Map<string, Attachment[]>
const attachmentsFor = (map: AttachmentMap | undefined, id: string): AttachmentView[] =>
  (map?.get(id) ?? []).map(toAttachmentView)

export interface ThreadView {
  isTeamGame?: true
  gameOnly?: true
  isOwn: boolean
  authorKind: 'adult_account' | 'learner_profile' | 'unknown'
  id: string
  version: number
  channelId: string
  authorId: string
  title: string
  slug: string
  body: string
  isPinned: boolean
  isLocked: boolean
  status: ContentStatus
  /** Conveniência p/ a UI: aguardando aprovação (só o autor/staff enxerga). */
  pending: boolean
  commentCount: number
  /** Post de projeto da vitrine (Mural) — a UI renderiza como card com capa/autor. */
  isShowcase: boolean
  /** Primeiro nome do autor (snapshot) — exibido/clicável; o BFF decide o link pela flag. */
  authorDisplayName: string | null
  /** Perfil do autor é público (opt-in dos pais) — o BFF expõe o link só quando true. */
  authorPublic: boolean
  /** Capa do projeto (URL pública) — só na vitrine. */
  coverImageUrl: string | null
  /** Id público do artefato jogável (UUID) — só na vitrine do Estúdio; o BFF deriva o link /jogar. */
  playId: string | null
  /** Jogadas do link público (contador de vaidade, best-effort). */
  playsCount: number
  /** Desafio mensal (`m:YYYY-MM`) — a UI mostra o selo/prateleira do mês. */
  challengeKey: string | null
  /** Metadado do projeto ({pro, extensions[]}) — selo de nível do remix; `null` = post antigo. */
  studioMeta: ThreadStudioMeta | null
  /** A autoria do projeto (decisão, próximo teste, créditos, ajuda do Zappy); `null` sem ela. */
  authorship: import('../../domain/thread/thread').ThreadAuthorship | null
  /**
   * "De onde veio" dos recursos do projeto (Construtor). Ausente = o post não guarda a origem
   * (antigo ou de outra faixa); `[]` = tudo feito no Estúdio.
   */
  origem?: OrigemDoPost
  /**
   * O primeiro comentário visível do post (cartão do Mural do Construtor). Só quando a lista foi
   * pedida com `primeiroComentario=1` e o post tem um comentário assim.
   */
  primeiroComentario?: PrimeiroComentarioDoPost
  /** Última atualização do jogo publicado (selo "Atualizado"); `null` = nunca atualizado. */
  gameUpdatedAt: string | null
  /** O ano do autor no mural da escola (lote 17: "de Sofia · 6º ano"); `null` fora da escola. */
  authorGrade: InstitutionGrade | null
  /** Conversa do Clube que cita um jogo do Mural ainda no ar: a miniatura dele. */
  jogo?: JogoCitado
  reactions: ReactionSummaryItem[]
  attachments: AttachmentView[]
  lastActivityAt: string
  createdAt: string
  editedAt: string | null
}

export interface CommentView {
  isOwn: boolean
  authorKind: 'adult_account' | 'learner_profile' | 'unknown'
  id: string
  version: number
  threadId: string
  authorId: string
  /** Primeiro nome do autor (snapshot) — exibido/clicável; o BFF decide o link pela flag. */
  authorDisplayName: string | null
  /** Perfil do autor é público (opt-in dos pais) — o BFF expõe o link só quando true. */
  authorPublic: boolean
  body: string
  status: ContentStatus
  pending: boolean
  reactions: ReactionSummaryItem[]
  attachments: AttachmentView[]
  replyToId: string | null
  /** O jogo do Mural citado na resposta, enquanto estiver no ar (24/12/2026). */
  jogo?: JogoCitado
  createdAt: string
  editedAt: string | null
  /**
   * Mesa da família, lote 5: o AUTOR apagou esta resposta. Vem só na marca ("Resposta apagada"):
   * `body` vazio, sem reações nem anexos. Ausente = resposta comum.
   */
  deleted?: true
}

export interface Page<T> {
  audienceBand?: AgeBand
  items: T[]
  nextCursor: string | null
  hasMore: boolean
}

export function toThreadView(
  t: Thread,
  reactions: ReactionSummaryItem[] = [],
  attachments: AttachmentView[] = [],
): ThreadView {
  const { teamGame, ...metadata } = t.studioMeta ?? {}
  return {
    ...(teamGame && t.isShowcase && t.playId ? { isTeamGame: true as const } : {}),
    isOwn: t.viewerOwns === true,
    authorKind: t.authorSubject?.subjectKind ?? 'unknown',
    id: t.id,
    version: t.version,
    channelId: t.channelId,
    authorId: t.authorId,
    title: t.title,
    slug: t.slug,
    body: t.body,
    isPinned: t.isPinned,
    isLocked: t.isLocked,
    status: t.status,
    pending: t.status === 'pending',
    commentCount: t.commentCount,
    isShowcase: t.isShowcase,
    authorDisplayName: t.authorDisplayName,
    authorPublic: t.authorPublic,
    coverImageUrl: t.coverImageUrl,
    playId: t.playId,
    playsCount: t.playsCount,
    challengeKey: t.challengeKey,
    studioMeta: t.studioMeta ? (metadata as ThreadStudioMeta) : null,
    authorship: t.authorship ?? null,
    ...(t.origem ? { origem: t.origem } : {}),
    gameUpdatedAt: t.gameUpdatedAt ? t.gameUpdatedAt.toISOString() : null,
    authorGrade: t.authorGrade ?? null,
    reactions,
    attachments,
    lastActivityAt: t.lastActivityAt.toISOString(),
    createdAt: t.createdAt.toISOString(),
    editedAt: t.editedAt ? t.editedAt.toISOString() : null,
  }
}

export function toCommentView(
  c: Comment,
  reactions: ReactionSummaryItem[] = [],
  attachments: AttachmentView[] = [],
): CommentView {
  // Lote 5: a resposta que o autor apagou sai sem o texto, as reações e os anexos (o texto fica
  // só na linha, para denúncias e moderação).
  if (c.authorDeletedAt && c.status === 'deleted')
    return {
      isOwn: c.viewerOwns === true,
      authorKind: c.authorSubject?.subjectKind ?? 'unknown',
      id: c.id,
      version: c.version,
      threadId: c.threadId,
      authorId: c.authorId,
      authorDisplayName: c.authorDisplayName,
      authorPublic: c.authorPublic,
      body: '',
      status: 'deleted',
      pending: false,
      reactions: [],
      attachments: [],
      replyToId: c.replyToId,
      createdAt: c.createdAt.toISOString(),
      editedAt: null,
      deleted: true,
    }
  return {
    isOwn: c.viewerOwns === true,
    authorKind: c.authorSubject?.subjectKind ?? 'unknown',
    id: c.id,
    version: c.version,
    threadId: c.threadId,
    authorId: c.authorId,
    authorDisplayName: c.authorDisplayName,
    authorPublic: c.authorPublic,
    body: c.body,
    status: c.status,
    pending: c.status === 'pending',
    reactions,
    attachments,
    replyToId: c.replyToId,
    createdAt: c.createdAt.toISOString(),
    editedAt: c.editedAt ? c.editedAt.toISOString() : null,
  }
}

/**
 * Junta às conversas e respostas a miniatura do jogo citado, numa leitura só. Jogo que saiu do
 * Mural some da conversa (a leitura só devolve os que estão no ar).
 */
export function comJogosCitados<V extends { id: string; jogo?: JogoCitado }>(
  views: V[],
  citados: ReadonlyMap<string, string>,
  jogos: readonly JogoCitado[],
): V[] {
  if (jogos.length === 0) return views
  const porId = new Map(jogos.map((jogo) => [jogo.playId, jogo]))
  return views.map((view) => {
    const jogo = porId.get(citados.get(view.id) ?? '')
    return jogo ? { ...view, jogo } : view
  })
}

/** A posição do último item da página NA CHAVE da ordem pedida (ver `ThreadSort`). */
function threadCursorFor(t: Thread, sort: ThreadSort): CursorPos {
  if (sort === 'recent') return { t: t.createdAt, id: t.id, s: 'recent' }
  if (sort === 'plays') return { t: t.createdAt, id: t.id, s: 'plays', n: t.playsCount }
  return { t: t.lastActivityAt, id: t.id }
}

export function toThreadPage(
  items: Thread[],
  hasMore: boolean,
  reactions?: ReactionMap,
  attachments?: AttachmentMap,
  sort: ThreadSort = 'activity',
  audienceBand?: AgeBand,
): Page<ThreadView> {
  const last = items[items.length - 1]
  return {
    ...(audienceBand ? { audienceBand } : {}),
    items: items.map((t) =>
      toThreadView(t, reactionsFor(reactions, t.id), attachmentsFor(attachments, t.id)),
    ),
    nextCursor:
      hasMore && last
        ? encodeCursor({
            ...threadCursorFor(last, sort),
            ...(audienceBand ? { b: audienceBand } : {}),
          })
        : null,
    hasMore,
  }
}

export function toCommentPage(
  items: Comment[],
  hasMore: boolean,
  reactions?: ReactionMap,
  attachments?: AttachmentMap,
): Page<CommentView> {
  const last = items[items.length - 1]
  return {
    items: items.map((c) =>
      toCommentView(c, reactionsFor(reactions, c.id), attachmentsFor(attachments, c.id)),
    ),
    nextCursor: hasMore && last ? encodeCursor({ t: last.createdAt, id: last.id }) : null,
    hasMore,
  }
}
