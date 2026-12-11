import { type InstitutionGrade, WALL_MODERATION_SOURCES } from '@sistemazero/core/institutions'
import type { OrigemDoPost } from '@sistemazero/core/mural/origem'
import type { HubSubjectSnapshot } from '../identity/hub-general-context'

/**
 * Quem tirou um COMENTÁRIO do ar (`comments.moderation_source`, texto com CHECK escrito desta
 * lista): a equipe, a instituição ou, só no hub, a TROCA de mural (lote 17, regra adotada 64). O
 * comentário escondido pela troca não é moderação: não aparece em "Avisos da equipe" e não tem
 * pedido de revisão (voltar ao ar o poria num mural onde quem o escreveu não está).
 */
export const COMMENT_MODERATION_SOURCES = [...WALL_MODERATION_SOURCES, 'troca'] as const
export type CommentModerationSource = (typeof COMMENT_MODERATION_SOURCES)[number]
/** O valor da troca de mural em `comments.moderation_source`. */
export const COMMENT_HIDDEN_BY_MOVE = 'troca' satisfies CommentModerationSource

export type ContentStatus = 'pending' | 'visible' | 'hidden' | 'deleted' | 'rejected'

/**
 * Metadado do PROJETO de um post de vitrine do Estúdio (snapshot no publish):
 * `pro` = projeto do modo Código; `extensions` = ids das extensões instaladas.
 * É COSMÉTICO (alimenta o selo "remix a partir do nível X" no card do Mural) —
 * o gate REAL do remix é a checagem no clique sobre o snapshot jogável + a trava
 * de abertura do próprio Estúdio. Vem do BFF (corpo da rota interna, alcançável
 * na borda) — por isso NUNCA vira fronteira de segurança.
 */
export type ThreadStudioMeta =
  import('@sistemazero/core/studio/public-metadata').StudioPublicProjectMetadata

/** Tópico (postagem) de um canal. `body` é Markdown. */
export interface Thread {
  /** Personal age at publication. Legacy null is retained in the public portfolio only. */
  publishedKidsBand?: import('@sistemazero/core/age-bands').AgeBand | null
  authorSubject?: HubSubjectSnapshot | null
  viewerOwns?: boolean
  id: string
  version: number
  channelId: string
  authorId: string
  /** Conta do responsável (snapshot) — chave de coorte p/ a recompensa dada na aprovação. */
  authorAccountId: string | null
  title: string
  slug: string
  body: string
  isPinned: boolean
  isLocked: boolean
  status: ContentStatus
  commentCount: number
  /** Post de PROJETO da vitrine (Mural dos Criadores) — auto-publicado pela criança. */
  isShowcase: boolean
  /** Primeiro nome do autor (snapshot no create) — exibido na vitrine e no fórum (clicável). */
  authorDisplayName: string | null
  /** Perfil do autor é PÚBLICO (opt-in dos pais, snapshot) — o nome vira link p/ o perfil público. */
  authorPublic: boolean
  /** Capa do projeto (URL pública) — só na vitrine. */
  coverImageUrl: string | null
  /** Id público do artefato jogável (UUID) — só na vitrine do Estúdio; `null` = sem link de jogar. */
  playId: string | null
  /** Jogadas do link público (vaidade, best-effort — incrementado no resolve do /jogar). */
  playsCount: number
  /** Desafio mensal (game jam): `m:YYYY-MM` — só com posse Clube+Estúdio no mês certo. */
  challengeKey: string | null
  /** Metadado do projeto (vitrine do Estúdio) — selo de nível do remix. `null` = post antigo/sem projeto. */
  studioMeta: ThreadStudioMeta | null
  /**
   * "De onde veio" dos recursos do projeto (Construtor): `[]` = tudo feito no Estúdio; `null` =
   * post antigo ou de outra faixa (o antigo guarda a frase no fim do `body`). Opcional no tipo
   * para os fakes e as leituras que não a trazem.
   */
  origem?: OrigemDoPost | null
  /**
   * Última vez que a criança ATUALIZOU o jogo publicado (selo "Atualizado" no card).
   * `null` = nunca atualizado. Não muda `createdAt`, `lastActivityAt` nem a ordem do Mural.
   */
  gameUpdatedAt: Date | null
  /**
   * O ano do vínculo do autor (lote 17), gravado só no mural da escola, na criação e na troca de
   * mural: alimenta o filtro por ano e "de Sofia · 6º ano". `null` fora da escola.
   */
  authorGrade: InstitutionGrade | null
  lastActivityAt: Date
  createdAt: Date
  editedAt: Date | null
}

/** Comentário (resposta) de um tópico. */
export interface Comment {
  authorSubject?: HubSubjectSnapshot | null
  viewerOwns?: boolean
  id: string
  version: number
  threadId: string
  authorId: string
  /** Conta do responsável (snapshot) — chave de coorte p/ a recompensa dada na aprovação. */
  authorAccountId: string | null
  body: string
  status: ContentStatus
  replyToId: string | null
  /** Primeiro nome do autor (snapshot no create) — exibido/clicável no fórum. */
  authorDisplayName: string | null
  /** Perfil do autor é PÚBLICO (opt-in dos pais, snapshot) — o nome vira link. */
  authorPublic: boolean
  /**
   * Separado de sua origem por troca de mural. Bloqueia republicação/edição; comentários que
   * já tinham moderação preservam motivo e recurso, sem poder voltar ao ar no outro contexto.
   */
  hiddenByMove: boolean
  createdAt: Date
  editedAt: Date | null
}
