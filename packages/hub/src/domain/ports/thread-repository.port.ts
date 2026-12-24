import type { FamilyShowcaseCursor } from '@sistemazero/core/family-membership'
import type { InstitutionGrade, InstitutionKind } from '@sistemazero/core/institutions'
import type { OrigemDoPost } from '@sistemazero/core/mural/origem'
import type { CursorPos } from '../../application/cursor'
import type { HubActorIdentityContext } from '../identity/hub-actor-identity'
import type { HubSubjectSnapshot } from '../identity/hub-general-context'
import type { FamilyShowcaseReadContext } from '../showcase/family-showcase-read-context'
import type { LearningPublicationAuthority } from '../showcase/learning-publication-authority'
import type { Comment, ContentStatus, Thread, ThreadStudioMeta } from '../thread/thread'

import type { StudioPublicationEvent } from './studio-event-repository.port'
import type {
  StudioReservationInput,
  StudioReservationOutcome,
} from './studio-reservation-repository.port'

export type ContentTransitionOutcome = 'updated' | 'not_found' | 'invalid_state'

/** Contexto já autorizado pelo serviço; revalidado com o post travado, nunca pelo navegador. */
export type ContentMutationScope =
  | { kind: 'channel'; channelId: string }
  | { kind: 'space'; spaceId: string }
  | {
      kind: 'institution'
      institutionId: string
      institutionKind: InstitutionKind
      channelId: string
    }

export interface CreateThreadInput {
  publishedKidsBand?: import('@sistemazero/core/age-bands').AgeBand | null
  context?: HubActorIdentityContext
  id: string
  channelId: string
  authorId: string
  /** Conta do responsável (snapshot) — chave de coorte p/ a recompensa dada na aprovação. */
  authorAccountId: string | null
  /** Primeiro nome do autor (snapshot exibido/clicável) ou `null`. */
  authorDisplayName: string | null
  /** Perfil do autor é público (opt-in dos pais) — snapshot p/ decidir o link do nome. */
  authorPublic: boolean
  title: string
  slug: string
  body: string
  status: ContentStatus
  /**
   * Referência opcional a um jogo do Mural (`play_id`), já VALIDADA pelo service
   * (`hasVisibleShowcasePlayId`) — o card de "Jogar" aparece dentro da conversa do Clube.
   */
  playId?: string | null
  /** Anexos `pending_upload` a vincular NA MESMA transação (atomicidade). */
  attachmentIds: string[]
  now: Date
}

/** Criação de um post de VITRINE (Mural) — auto-publicado pela criança (idempotente). */
export interface CreateShowcaseThreadInput {
  status?: 'visible' | 'pending'
  publishedKidsBand?: import('@sistemazero/core/age-bands').AgeBand | null
  /**
   * Achados 1 e 2 do Hub: o sujeito de quem publica do Estúdio livre ou da oficina (a sessão de
   * agora, qualificada no serviço). Gravado com o tópico em `general_content_subjects`; a publicação
   * de aula usa o vínculo da prova (`learningAuthority`) e não o recebe.
   */
  generalSubject?: HubSubjectSnapshot
  learningAuthority?: LearningPublicationAuthority
  studioEvents?: readonly StudioPublicationEvent[]
  authorAccountId?: string | null
  /** Persisted atomically with the thread for durable journey notification. Absent on standalone games. */
  coursePublication?: {
    userId: string
    accountId: string | null
    courseId: string
    audience: 'kids' | 'adult'
  }
  id: string
  channelId: string
  /** Perfil da criança (identidade de DADOS — o `authorId` do thread). */
  authorId: string
  /** Primeiro nome da criança (snapshot exibido na vitrine). */
  authorDisplayName: string
  /** Perfil do autor é público (opt-in dos pais) — snapshot p/ o link do nome. */
  authorPublic: boolean
  title: string
  slug: string
  /** Resumo do projeto (Markdown). */
  body: string
  /** Capa do projeto (URL pública) ou `null` (a UI cai num placeholder). */
  coverImageUrl: string | null
  /** Id público do artefato jogável (UUID) ou `null` — alimenta o "Acessar" do card. */
  playId: string | null
  /** Desafio mensal (`m:YYYY-MM`), já VALIDADO pelo service — `null`/ausente = post normal. */
  challengeKey?: string | null
  /** Metadado do projeto ({pro, extensions[]}, já saneado pelo service) — selo de nível do remix. */
  studioMeta?: ThreadStudioMeta | null
  authorship?: import('../thread/thread').ThreadAuthorship | null
  /** "De onde veio" (já normalizado pelo service); ausente/`null` = sem origem. */
  origem?: OrigemDoPost | null
  /** Chave de idempotência (hash perfil:curso:cadeia[:clientKey]) — UNIQUE; conflito devolve o existente. */
  idempotencyKey: string
  /**
   * Identidade do PROJETO (hash derivado no service): o post que a próxima publicação
   * do mesmo projeto ATUALIZA. Ao criar, a chave é tirada de qualquer post que a tinha
   * (é assim que "Publicar como jogo novo" passa o vínculo ao post novo).
   */
  showcaseSourceKey?: string | null
  /** O ano do vínculo do autor, só no mural da escola (lote 17). */
  authorGrade?: InstitutionGrade | null
  now: Date
}

/** Trocar o post de mural (lote 17, seção 4.4): o MESMO registro muda de canal. */
export interface MoveShowcaseThreadInput {
  publishedKidsBand?: import('@sistemazero/core/age-bands').AgeBand | null
  status?: 'pending' | 'visible'
  threadId: string
  /** O post precisa ser do próprio autor (a troca nunca alcança post alheio). */
  authorId: string
  toChannelId: string
  /** O ano do vínculo no mural de destino (só escola; nos outros, `null`). */
  authorGrade: InstitutionGrade | null
  now: Date
}

/** Atualização do post de vitrine pela própria criança (republicar o mesmo projeto). */
export interface UpdateShowcaseThreadInput {
  expectedPublishedBand?: import('@sistemazero/core/age-bands').AgeBand | null
  status?: 'pending' | 'visible'
  learningAuthority?: LearningPublicationAuthority
  expectedChannelId: string
  authorId: string
  sourceKey: string
  playId: string
  /** Só no Estúdio livre (na aula o título segue autoritativo do members). */
  title?: string
  body: string
  /** `null`/ausente = mantém a capa atual. */
  coverImageUrl?: string | null
  studioMeta: ThreadStudioMeta | null
  /** Ausente preserva a autoria do post (republicar sem os campos não apaga). */
  authorship?: import('../thread/thread').ThreadAuthorship | null
  /** A origem da publicação de agora: substitui a do post (`null` = o post fica sem origem). */
  origem?: OrigemDoPost | null
  now: Date
}

export interface CreateCommentInput {
  context?: HubActorIdentityContext
  id: string
  threadId: string
  expectedChannelId: string
  allowLocked: boolean
  authorId: string
  /** Conta do responsável (snapshot) — chave de coorte p/ a recompensa dada na aprovação. */
  authorAccountId: string | null
  /** Primeiro nome do autor (snapshot exibido/clicável) ou `null`. */
  authorDisplayName: string | null
  /** Perfil do autor é público (opt-in dos pais) — snapshot p/ o link do nome. */
  authorPublic: boolean
  body: string
  status: ContentStatus
  replyToId: string | null
  /** O jogo do Mural citado na resposta, já VALIDADO pelo service (24/12/2026). */
  playId?: string | null
  /** Anexos `pending_upload` a vincular NA MESMA transação (atomicidade). */
  attachmentIds: string[]
  now: Date
}

/** O jogo do Mural citado numa conversa do Clube: só o que a miniatura mostra. */
export interface JogoCitado {
  playId: string
  titulo: string
  capa: string | null
}

/**
 * Ordem da listagem de tópicos (filtros do Mural, 09/2026):
 * - `activity` (padrão): FIXADOS primeiro na página 1, depois última atividade;
 * - `recent`: data de publicação, mais novos primeiro ("Novidades");
 * - `plays`: jogadas do link público, mais jogados primeiro ("Mais jogados").
 * As duas alternativas NÃO puxam os fixados para o topo: a ordem é a promessa do filtro.
 */
export type ThreadSort = 'activity' | 'recent' | 'plays'

export interface ListThreadsOpts {
  creatorGames?: 'all' | 'team' | 'community'
  publishedKidsBand?: import('@sistemazero/core/age-bands').AgeBand
  context?: HubActorIdentityContext
  /** Vê os pendentes DESTE autor além dos visíveis (o autor vê o próprio aguardando). */
  viewerId: string
  /** Vê TODOS os pendentes (staff). */
  includeAllPending: boolean
  cursor: CursorPos | null
  limit: number
  /** Só posts do desafio (`m:YYYY-MM`) — prateleira do Mural; ausente = todos. */
  challengeKey?: string | null
  /** Ordem da página; ausente = `activity` (o comportamento de sempre). */
  sort?: ThreadSort
  /** Só os posts deste ano do autor (mural da escola, lote 17). */
  grade?: InstitutionGrade | null
  /** Só os posts deste autor ("Os meus", lote 17). */
  authorId?: string | null
  /** Só os posts destes autores ("Minha turma" do Arquiteto: a turma da oficina ao vivo). */
  authorIds?: readonly string[] | null
  /**
   * Clínica (lote 17): só os posts de quem é participante AGORA deste servidor. Tirar a
   * autorização tira da vista os jogos daquela criança.
   */
  participantsOfSpace?: string | null
  /** "Sem resposta" (Comunidade do Família, lote 5): só os tópicos com `comment_count = 0`. */
  unansweredOnly?: boolean
  /**
   * Conta também o total da lista inteira (mesmos filtros, sem cursor nem limite) em `total`:
   * a prateleira do Tema do mês mostra "N jogos até agora" (lote 5).
   */
  countTotal?: boolean
}

export interface FirstVisibleCommentsOpts {
  context?: HubActorIdentityContext
  viewerId: string
  /** Clínica (lote 17): só os comentários de quem é participante agora deste servidor. */
  participantsOfSpace?: string | null
}

export interface ListCommentsOpts {
  context?: HubActorIdentityContext
  viewerId: string
  includeAllPending: boolean
  after: CursorPos | null
  limit: number
  /** Clínica (lote 17): só os comentários de quem é participante agora deste servidor. */
  participantsOfSpace?: string | null
  /**
   * Mesa da família, lote 5: `desc` = mais recentes primeiro, paginado por `before` (o `after`
   * fica só na ordem crescente). Ausente = `asc`, a de sempre.
   */
  order?: 'asc' | 'desc'
  /** Cursor da ordem `desc`: só os comentários ANTES desta posição. */
  before?: CursorPos | null
  /**
   * Mesa da família, lote 5: inclui as respostas que o AUTOR apagou e que ainda têm resposta
   * visível apontando para elas (`replyToId`), para a tela dizer "Resposta apagada". Ausente =
   * a lista de sempre.
   */
  includeAuthorDeleted?: boolean
}

/** O autor apaga a própria resposta (Mesa da família, lote 5). */
export interface DeleteOwnCommentInput {
  context?: HubActorIdentityContext
  commentId: string
  /** O canal do post que a leitura acabou de conferir (o post não pode ter trocado de mural). */
  expectedChannelId: string
  now: Date
}

/**
 * `deleted` = apagou agora; `already_deleted` = o autor já tinha apagado (idempotente);
 * `not_found` = não existe, saiu por troca de mural ou não está mais `visible`/`pending`;
 * `conflict` = o post mudou de canal entre a leitura e a escrita.
 */
export type DeleteOwnCommentOutcome = 'deleted' | 'already_deleted' | 'not_found' | 'conflict'

/**
 * Agregado de participação de UM autor (perfil) no Clube (fórum) × Mural (vitrine)
 * — alimenta o "uso por ferramenta" do admin (rota S2S `activity-by-authors`).
 * Clube = conteúdo APROVADO (`visible`, mesma régua do XP): tópicos não-vitrine +
 * comentários cujo TÓPICO-PAI não é vitrine. Mural = vitrines visíveis.
 */
export interface AuthorActivity {
  authorId: string
  /** Tópicos `visible` com `isShowcase=false` do autor. */
  clubThreads: number
  /** Comentários `visible` do autor cujo tópico-pai tem `isShowcase=false`. */
  clubComments: number
  /** max(`createdAt`) entre os tópicos e comentários do Clube acima — `null` sem atividade. */
  lastClubActivityAt: Date | null
  /** Posts de vitrine `visible` do autor. */
  showcasePublished: number
  /** Soma de `playsCount` dessas vitrines (0 se nenhuma). */
  showcasePlays: number
  /** max(`createdAt`) dessas vitrines — `null` sem vitrine. */
  lastShowcaseAt: Date | null
}

export interface ThreadRepository {
  publicPortfolio?(
    authorId: string,
    cursor: { at: string; id: string } | null,
    limit: number,
  ): Promise<{
    items: {
      id: string
      title: string
      playId: string | null
      coverImageUrl: string | null
      createdAt: Date
      cursorAt: string
      publishedKidsBand: import('@sistemazero/core/age-bands').AgeBand | null
    }[]
    hasMore: boolean
  }>

  prepareStudioPublication(input: StudioReservationInput): Promise<StudioReservationOutcome>
  finalizeStudioPublication(
    reservationId: string,
    reservation: StudioReservationInput,
    thread: CreateShowcaseThreadInput,
  ): Promise<{ thread: Thread; deduped: boolean }>
  createThread(input: CreateThreadInput): Promise<Thread>
  /**
   * Cria (ou recupera) um post de vitrine de forma IDEMPOTENTE pela `idempotencyKey`.
   * `deduped: true` = já existia (re-conclusão/duplo-clique) → devolve o original.
   * Nasce sempre `visible` (decisão: aparece na hora) e `isShowcase: true`.
   */
  createShowcaseThread(
    input: CreateShowcaseThreadInput,
  ): Promise<{ thread: Thread; deduped: boolean }>
  /**
   * `visible: true` quando o playId pertence a um post de vitrine ainda visível,
   * com o `authorDisplayName` (1º nome snapshot) para a página pública de jogar.
   * `countHit` FUNDE o incremento de `playsCount` na mesma ida (sem bump de version);
   * o `playsCount` devolvido é o valor APÓS o hit — o UPDATE é atômico, cada hit vê
   * um valor distinto, então o crossing exato de 10/100 (marco de plays) é detectável
   * pelo chamador. `authorId`/`authorAccountId` (snapshots) alimentam o marco.
   */
  hasVisibleShowcasePlayId(
    playId: string,
    countHit?: boolean,
    audience?: 'adult' | 'kids',
    context?: HubActorIdentityContext,
  ): Promise<{
    visible: boolean
    authorSubject?: HubSubjectSnapshot | null
    authorDisplayName: string | null
    authorId: string | null
    authorAccountId: string | null
    playsCount: number
  }>
  /** Os jogos citados que ainda estão no Mural, numa leitura só (24/12/2026). */
  citedShowcaseGames(
    playIds: readonly string[],
    audience: 'adult' | 'kids',
    context?: HubActorIdentityContext,
  ): Promise<JogoCitado[]>
  /** Maintenance-only reference, including reversible hidden/pending states. */
  showcaseCoverReference(
    playId: string,
    audience: 'adult' | 'kids',
  ): Promise<{ status: ContentStatus | 'absent'; coverImageUrl: string | null }>
  /** Agregado da jornada: posts de vitrine visíveis do autor + soma das jogadas. */
  showcaseStatsByAuthor(authorId: string): Promise<{ published: number; plays: number }>

  /**
   * TODOS os posts de vitrine VISÍVEIS de UM autor (perfil), mais recentes primeiro,
   * até `limit`. Alimenta a seção "Jogos publicados" do perfil público kids — inclui
   * a CAPA (`coverImageUrl`) e
   * NÃO tem janela (o perfil mostra a vitrine inteira, não só a semana).
   */
  listShowcaseByAuthor(
    authorId: string,
    limit: number,
    audience?: 'adult' | 'kids',
    /**
     * `public` (lote 17, regra adotada 67): só os murais SEM instituição (o perfil público nunca
     * mostra o jogo do mural da escola ou da clínica). Ausente = todos (os jogos do próprio perfil).
     */
    scope?: 'all' | 'public',
  ): Promise<
    Array<{
      title: string
      playId: string | null
      coverImageUrl: string | null
      createdAt: Date
    }>
  >
  /**
   * Mural "Da minha família" (proposta Família): os jogos já publicados (vitrine `visible`, com
   * link de jogar) dos sujeitos qualificados pelos bindings atuais, só dos murais
   * sem instituição, do mais novo ao mais antigo. Nada novo fica visível: é leitura por referência.
   */
  listFamilyShowcase(
    context: FamilyShowcaseReadContext,
    limit: number,
    cursor?: FamilyShowcaseCursor | null,
  ): Promise<{
    items: Array<{
      threadId: string
      authorId: string
      authorKind: 'adult' | 'child'
      title: string
      playId: string
      coverImageUrl: string | null
      createdAt: Date
      /** Jogadas do link público (Mesa da família, lote 5). Opcional para os fakes antigos. */
      playsCount?: number
    }>
    hasMore: boolean
    nextCursor: FamilyShowcaseCursor | null
  }>
  findThreadById(id: string, context?: HubActorIdentityContext): Promise<Thread | null>
  /** O post de vitrine do PRÓPRIO autor com aquele link de jogar (qualquer estado), ou `null`. */
  findShowcaseByAuthorPlayId(authorId: string, playId: string): Promise<Thread | null>
  /**
   * Troca o post de mural numa transação, na ordem de trava do `setThreadStatus` (reserva →
   * conta do Estúdio → reserva → post): o MESMO registro muda de canal (id, `play_id`, capa,
   * versões, jogadas, chave do projeto e reserva intactos; nada vai à fila de limpeza), entra no
   * mural novo como novidade, perde a tag do desafio e o fixado; os comentários `visible` e
   * `pending` viram `hidden` SEM `moderated_at` (ninguém tirou do ar) e as reações do post e dos
   * comentários são apagadas. Só post `visible` do próprio autor; senão `null`.
   */
  moveShowcaseThread(input: MoveShowcaseThreadInput): Promise<{ thread: Thread } | null>
  /**
   * Os posts de vitrine (não apagados/recusados) do PRÓPRIO autor que hoje representam cada uma
   * destas chaves de projeto, numa consulta só (o Meu acervo do Construtor: quais criações estão no
   * Mural). Chave sem post não volta.
   */
  findShowcaseSourcesByKeys(
    authorId: string,
    sourceKeys: readonly string[],
  ): Promise<ShowcaseSourceRow[]>
  /** Post de vitrine (não apagado/recusado) que hoje representa o projeto. */
  findShowcaseBySourceKey(
    sourceKey: string,
    learningAuthority?: LearningPublicationAuthority,
  ): Promise<Thread | null>
  /**
   * Vincula um post ANTIGO do próprio autor ao projeto (adoção): o post precisa ser
   * vitrine do autor, com aquele `playId`, sem estar apagado/recusado e sem outro vínculo.
   */
  adoptShowcaseSource(
    authorId: string,
    playId: string,
    sourceKey: string,
    learningAuthority?: LearningPublicationAuthority,
  ): Promise<Thread | null>
  /** Thread da última reserva finalizada do autor num contexto (adoção de posts de aula antigos). */
  findFinalizedReservationThread(authorId: string, context: string): Promise<Thread | null>
  /**
   * Atualiza o post do projeto (descrição, capa, título, metadado) e carimba
   * `gameUpdatedAt`. Mantém id, playId, createdAt, lastActivityAt, challengeKey, jogadas,
   * comentários e reações. `null` quando o post não é mais do autor/projeto.
   */
  updateShowcaseThread(
    input: UpdateShowcaseThreadInput,
  ): Promise<{ thread: Thread; previousCoverUrl: string | null } | null>
  /** Só carimba `gameUpdatedAt` (restaurar uma versão antiga). `false` se não é do autor. */
  touchShowcaseGame(authorId: string, playId: string, now: Date): Promise<boolean>
  /**
   * Tópicos VISÍVEIS do autor (mais recentes por `lastActivityAt`) — alimenta o sino
   * "novas respostas nas suas conversas" (o app compara `commentCount` com um baseline
   * local). Só os próprios do autor → nunca vaza `authorId` de terceiros.
   */
  listByAuthor(
    authorId: string,
    limit: number,
    context?: HubActorIdentityContext,
    muralBand?: import('@sistemazero/core/age-bands').AgeBand | null,
  ): Promise<Thread[]>
  /** Página de tópicos (pinned primeiro, depois lastActivityAt desc). `hasMore` se veio `limit+1`. */
  listThreads(
    channelId: string,
    opts: ListThreadsOpts,
  ): Promise<{ items: Thread[]; hasMore: boolean; total?: number }>
  /** Maior `lastActivityAt` (tópicos visíveis) por canal — alimenta o badge de novidades. */
  latestActivityByChannel(
    channelIds: string[],
    context?: HubActorIdentityContext,
    muralBand?: import('@sistemazero/core/age-bands').AgeBand,
  ): Promise<Map<string, Date>>
  /**
   * Tópicos visíveis com `last_activity_at` depois do `since` de cada canal (o número de não
   * lidos, lote 5), numa consulta agrupada só. Contagem limitada a `cap`; canal sem nenhum fica
   * fora do mapa.
   */
  unreadCountByChannel(
    since: ReadonlyMap<string, Date>,
    cap: number,
    context?: HubActorIdentityContext,
    muralBand?: import('@sistemazero/core/age-bands').AgeBand,
  ): Promise<Map<string, number>>
  /** Edição do tópico (concorrência otimista por `version`). `false` se conflito. */
  updateThread(thread: Thread, context?: HubActorIdentityContext): Promise<boolean>

  // ── Moderação (status/flags) ──
  /** Guard atômico; deleted/rejected de vitrine gravam a outbox de artefatos na mesma TX. */
  setThreadStatus(
    id: string,
    status: ContentStatus,
    fromStatuses: readonly ContentStatus[],
    now: Date,
    bumpActivity?: boolean,
    scope?: ContentMutationScope,
  ): Promise<ContentTransitionOutcome>
  /** Fixar/desafixar tópico. */
  setThreadPinned(id: string, pinned: boolean): Promise<boolean>
  /** Trancar/destrancar comentários do tópico. */
  setThreadLocked(id: string, locked: boolean): Promise<boolean>
  /**
   * Muda o status do comentário. Ao APROVAR (→ visible) incrementa commentCount +
   * lastActivityAt do tópico-pai na MESMA transação (espelha o createComment).
   */
  setCommentStatus(
    id: string,
    status: ContentStatus,
    fromStatuses: readonly ContentStatus[],
    now: Date,
    scope?: ContentMutationScope,
  ): Promise<ContentTransitionOutcome>

  /** Cria o comentário E (mesma transação) incrementa commentCount + lastActivityAt do tópico. */
  createComment(input: CreateCommentInput): Promise<Comment>
  findCommentById(id: string, context?: HubActorIdentityContext): Promise<Comment | null>
  listComments(
    threadId: string,
    opts: ListCommentsOpts,
  ): Promise<{ items: Comment[]; hasMore: boolean }>
  /**
   * O PRIMEIRO comentário visível de cada tópico, numa leitura só (o cartão do Mural do
   * Construtor). Só `visible` e fora da troca de mural; pendente, oculto ou apagado não entra,
   * nem o pendente do próprio viewer. Tópico sem comentário assim não aparece na lista.
   */
  firstVisibleComments(threadIds: string[], opts: FirstVisibleCommentsOpts): Promise<Comment[]>
  updateComment(
    comment: Comment,
    expectedChannelId: string,
    context?: HubActorIdentityContext,
  ): Promise<boolean>
  /**
   * Apagamento lógico pelo AUTOR (só ele, nunca a equipe por esta via): `status = 'deleted'` +
   * `author_deleted_at`, o texto fica na linha (denúncias e moderação). Tira 1 do
   * `comment_count` quando estava visível; `last_activity_at` não muda.
   */
  deleteOwnComment(input: DeleteOwnCommentInput): Promise<DeleteOwnCommentOutcome>
}

/** O post que representa uma chave de projeto (a leitura em lote do Meu acervo). */
export interface ShowcaseSourceRow {
  sourceKey: string
  threadId: string
  channelId: string
  playId: string | null
  status: Thread['status']
}
