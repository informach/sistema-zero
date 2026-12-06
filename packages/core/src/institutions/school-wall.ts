/**
 * C4 (Sistema Zero Escola, S03): o mural da escola. O aluno manda o jogo da aula do tablet; a
 * professora da turma (ou a coordenação e a gestão, na escola inteira) olha e aprova; só então o
 * jogo aparece no mural, para quem é do mesmo segmento da escola.
 *
 * - A autoridade é a fonte atual de cada pedido: o Auth confere a sessão do crachá ou a da equipe e
 *   o serviço das escolas confere a matrícula ativa, a turma, o ano, a função e as turmas de quem dá
 *   aula. Claims antigas e projeções velhas nunca decidem.
 * - O conteúdo e a aprovação moram no hub (`hub.school_wall_posts`). O serviço das escolas é o único
 *   que fala com o hub, com o conjunto de autores que a autoridade de agora alcança.
 * - A fonte do jogo é o objeto canônico confirmado do rascunho da aula (C1), lido no Members. A
 *   aprovação prende a revisão e a impressão do jogo: editar (outra revisão) invalida a aprovação, e
 *   o jogo sai do mural até uma nova aprovação.
 * - Clínica e parceira continuam fechadas.
 *
 * Sem zod e sem nada de servidor: roda no navegador. As frases não têm travessão.
 */

import { isContentFingerprint } from '../creations/content-fingerprint'
import type { InstitutionGrade, SchoolStaffRole } from './index'

// ── Vocabulário ─────────────────────────────────────────────────────────────────────────────

/**
 * A situação gravada de cada envio (`hub.school_wall_posts.status`, CHECK no hub):
 * - `esperando`: a professora ainda não olhou;
 * - `aprovado`: aprovado nesta revisão e nesta impressão;
 * - `recusado`: a professora não aprovou;
 * - `retirado`: estava no mural e a equipe da escola tirou;
 * - `substituido`: o aluno mandou uma versão nova do mesmo jogo;
 * - `cancelado`: o aluno tirou o envio.
 * Valor novo exige migration no hub.
 */
export const SCHOOL_WALL_POST_STATUSES = [
  'esperando',
  'aprovado',
  'recusado',
  'retirado',
  'substituido',
  'cancelado',
] as const
export type SchoolWallPostStatus = (typeof SCHOOL_WALL_POST_STATUSES)[number]

/** Os envios vivos: um por jogo (aluno, bloco) em cada escola. */
export const SCHOOL_WALL_LIVE_STATUSES = [
  'esperando',
  'aprovado',
] as const satisfies readonly SchoolWallPostStatus[]

/** O que a equipe da escola decide. `retirar` só vale para o jogo aprovado. */
export const SCHOOL_WALL_DECISIONS = ['aprovar', 'recusar', 'retirar'] as const
export type SchoolWallDecision = (typeof SCHOOL_WALL_DECISIONS)[number]

/** As abas do mural no tablet (K5): o segmento da escola, a turma e os envios do próprio aluno. */
export const SCHOOL_WALL_VIEWS = ['todos', 'turma', 'meus'] as const
export type SchoolWallView = (typeof SCHOOL_WALL_VIEWS)[number]

/**
 * O estado que a tela mostra, calculado com a fonte de agora (nunca gravado):
 * - `esperando`: a professora ainda não olhou e o jogo não mudou;
 * - `no_mural`: aprovado e o jogo de agora é o mesmo que a professora aprovou;
 * - `mudou`: o jogo mudou depois do envio ou da aprovação (a aprovação não vale mais);
 * - `recusado` e `retirado`: como gravados.
 */
export const SCHOOL_WALL_STATES = [
  'esperando',
  'no_mural',
  'mudou',
  'recusado',
  'retirado',
] as const
export type SchoolWallState = (typeof SCHOOL_WALL_STATES)[number]

/** O título vem da aula (o do admin no bloco, ou o da aula): a criança não escreve. */
export const SCHOOL_WALL_TITLE_MAX = 120
/** O motivo de não aprovar ou de tirar do mural, opcional. */
export const SCHOOL_WALL_REASON_MAX = 300
/** Uma página do mural no tablet. */
export const SCHOOL_WALL_PAGE_MAX = 24
/**
 * Revisão do C4: quantas páginas do hub o serviço das escolas lê numa resposta do tablet quando os
 * jogos de uma página saem todos na conferência da fonte (o jogo que mudou não aparece). A página
 * vazia com cursor nunca vira "Ainda não há jogos": o serviço segue lendo até este teto e devolve o
 * cursor para o "Ver mais".
 */
export const SCHOOL_WALL_PAGE_SCAN_MAX = 4
/** Uma página da revisão da professora (cada lista). */
export const SCHOOL_WALL_REVIEW_MAX = 50
/**
 * Até quantos autores a autoridade manda ao hub num pedido. Revisão final: a escola pode ter mais;
 * o serviço das escolas divide a lista em lotes deste tamanho e junta as páginas e as contas.
 */
export const SCHOOL_WALL_AUTHORS_MAX = 2000
/** Até quantas fontes o Members confere de uma vez. */
export const SCHOOL_WALL_SOURCES_MAX = 100
/** A busca pelo título, no máximo. */
export const SCHOOL_WALL_QUERY_MAX = 60

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?Z$/
/**
 * O cursor do mural: o instante do envio com os microssegundos e o id do envio, como o hub grava
 * (`2026-12-06T12:00:00.123456Z|<uuid minúsculo>`). Revisão do C4: o hub, o serviço das escolas e
 * o BFF recusam o cursor torto (400); nenhum deles o trata como "sem cursor".
 */
const SCHOOL_WALL_CURSOR =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z\|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isSchoolWallPostStatus(value: unknown): value is SchoolWallPostStatus {
  return (
    typeof value === 'string' && (SCHOOL_WALL_POST_STATUSES as readonly string[]).includes(value)
  )
}

export function isSchoolWallDecision(value: unknown): value is SchoolWallDecision {
  return typeof value === 'string' && (SCHOOL_WALL_DECISIONS as readonly string[]).includes(value)
}

export function isSchoolWallView(value: unknown): value is SchoolWallView {
  return typeof value === 'string' && (SCHOOL_WALL_VIEWS as readonly string[]).includes(value)
}

export function isSchoolWallState(value: unknown): value is SchoolWallState {
  return typeof value === 'string' && (SCHOOL_WALL_STATES as readonly string[]).includes(value)
}

/** O cursor do mural na forma que o hub grava (ver `SCHOOL_WALL_CURSOR`). */
export function isSchoolWallCursor(value: unknown): value is string {
  return typeof value === 'string' && SCHOOL_WALL_CURSOR.test(value)
}

/**
 * Revisão final: o cursor que aponta logo depois deste envio, na forma do hub (o instante exato e o
 * id). O serviço das escolas o monta ao juntar as páginas de vários lotes de autores. `null` quando
 * o envio não tem a forma do hub.
 */
export function schoolWallCursorAfter(post: { createdAt: string; id: string }): string | null {
  const cursor = `${post.createdAt}|${post.id}`
  return isSchoolWallCursor(cursor) ? cursor : null
}

/** Uma revisão confirmada: inteiro positivo. */
function isRevision(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

/**
 * O motivo da equipe: os espaços juntados, até `SCHOOL_WALL_REASON_MAX` code points. Vazio ou
 * ausente vira `null`; o que não é texto, ou passa do teto, é `undefined` (recusa).
 */
export function normalizeSchoolWallReason(raw: unknown): string | null | undefined {
  if (raw === undefined || raw === null) return null
  if (typeof raw !== 'string') return undefined
  const clean = raw.normalize('NFC').replace(/\s+/g, ' ').trim()
  if (!clean) return null
  return [...clean].length <= SCHOOL_WALL_REASON_MAX ? clean : undefined
}

/** A busca pelo título: os espaços juntados, até `SCHOOL_WALL_QUERY_MAX`; vazia vira `null`. */
export function normalizeSchoolWallQuery(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const clean = raw.normalize('NFC').replace(/\s+/g, ' ').trim()
  return clean ? [...clean].slice(0, SCHOOL_WALL_QUERY_MAX).join('') : null
}

// ── A fonte do jogo e o estado ─────────────────────────────────────────────────────────────

/** A revisão confirmada do objeto canônico do rascunho da aula (C1) e a impressão dela. */
export interface SchoolWallSourceRef {
  revision: number
  contentFingerprint: string
}

/** A fonte de agora, como o Members a lê: a revisão, a impressão e o título da aula. */
export interface SchoolWallSource extends SchoolWallSourceRef {
  title: string
}

export function sameSchoolWallSource(
  left: SchoolWallSourceRef | null | undefined,
  right: SchoolWallSourceRef | null | undefined,
): boolean {
  return (
    left !== null &&
    left !== undefined &&
    right !== null &&
    right !== undefined &&
    isRevision(left.revision) &&
    isContentFingerprint(left.contentFingerprint) &&
    left.revision === right.revision &&
    left.contentFingerprint === right.contentFingerprint
  )
}

/**
 * O estado da tela de um envio, com a fonte de agora do Members (`null` quando o jogo sumiu ou não
 * deu para ler). Sem a mesma revisão e a mesma impressão, o envio vivo vira `mudou`: a aprovação
 * nunca passa para outra versão. `substituido` e `cancelado` não aparecem (`null`).
 */
export function schoolWallState(
  status: SchoolWallPostStatus,
  post: SchoolWallSourceRef,
  current: SchoolWallSourceRef | null,
): SchoolWallState | null {
  if (status === 'recusado' || status === 'retirado') return status
  if (status !== 'esperando' && status !== 'aprovado') return null
  if (!sameSchoolWallSource(post, current)) return 'mudou'
  return status === 'aprovado' ? 'no_mural' : 'esperando'
}

// ── O hub (só o serviço das escolas fala com ele) ───────────────────────────────────────────

/** Um envio como o hub guarda. */
export interface SchoolWallHubPost {
  id: string
  institutionId: string
  profileId: string
  /** A turma do aluno quando mandou (só informação: a autoridade de agora decide). */
  classId: string
  lessonId: string
  blockId: string
  revision: number
  contentFingerprint: string
  title: string
  status: SchoolWallPostStatus
  reason: string | null
  decidedByAccountId: string | null
  decidedRole: SchoolStaffRole | null
  decidedAt: string | null
  createdAt: string
  updatedAt: string
}

/** `POST /hub/internal/school-wall/submit`: um envio novo (a fonte já conferida no Members). */
export interface SchoolWallHubSubmit {
  institutionId: string
  profileId: string
  classId: string
  lessonId: string
  blockId: string
  revision: number
  contentFingerprint: string
  title: string
  requestId: string
}

/**
 * `POST /hub/internal/school-wall/query`: os envios da escola cujos autores a autoridade de agora
 * alcança (`authors`), nas situações pedidas. O hub nunca devolve um autor fora da lista.
 *
 * `latestPerGame` (revisão do C4, a aba "Meus"): só o envio mais novo de cada jogo (perfil, aula e
 * bloco). O recusado ou tirado que tem um envio mais novo do mesmo jogo, em qualquer situação, fica
 * de fora; o filtro vale linha a linha, então o cursor não repete nem pula.
 */
export interface SchoolWallHubQuery {
  institutionId: string
  authors: string[]
  statuses: SchoolWallPostStatus[]
  postId?: string
  q?: string
  cursor?: string
  latestPerGame?: boolean
  limit: number
}

/**
 * `POST /hub/internal/school-wall/count` (revisão do C4): quantos envios cada autor tem nas
 * situações pedidas, com o mesmo filtro da consulta (a escola e os autores que a autoridade de agora
 * mandou). O autor sem envio não vem. A conta é exata: o P1 e o P2 não leem uma página para contar.
 */
export interface SchoolWallHubCount {
  institutionId: string
  authors: string[]
  statuses: SchoolWallPostStatus[]
}

export interface SchoolWallHubCounts {
  counts: { profileId: string; count: number }[]
}

export interface SchoolWallHubPage {
  items: SchoolWallHubPost[]
  nextCursor: string | null
}

/**
 * `POST /hub/internal/school-wall/decide`: a decisão da equipe, presa à revisão e à impressão que
 * a pessoa viu. O autor do envio precisa estar em `authors` (as turmas de quem decide agora).
 */
export interface SchoolWallHubDecide {
  institutionId: string
  postId: string
  authors: string[]
  decision: SchoolWallDecision
  revision: number
  contentFingerprint: string
  reason: string | null
  actor: { accountId: string; role: SchoolStaffRole }
}

/** `POST /hub/internal/school-wall/withdraw`: o próprio aluno tira o envio vivo. */
export interface SchoolWallHubWithdraw {
  institutionId: string
  postId: string
  profileId: string
}

const SCHOOL_STAFF_ROLES_LOCAL = ['gestao', 'coordenacao', 'professor'] as const

function isStaffRole(value: unknown): value is SchoolStaffRole {
  return (
    typeof value === 'string' && (SCHOOL_STAFF_ROLES_LOCAL as readonly string[]).includes(value)
  )
}

function nullableString(value: unknown, max: number): string | null | undefined {
  if (value === null) return null
  if (typeof value !== 'string' || [...value].length > max) return undefined
  return value
}

function nullableInstant(value: unknown): string | null | undefined {
  if (value === null) return null
  return typeof value === 'string' && ISO_INSTANT.test(value) ? value : undefined
}

/** Um envio do hub, conferido campo a campo (o corpo torto vira `null`). */
export function parseSchoolWallHubPost(raw: unknown): SchoolWallHubPost | null {
  if (!isRecord(raw)) return null
  const reason = nullableString(raw.reason, SCHOOL_WALL_REASON_MAX)
  const decidedByAccountId =
    raw.decidedByAccountId === null
      ? null
      : isUuid(raw.decidedByAccountId)
        ? raw.decidedByAccountId
        : undefined
  const decidedRole =
    raw.decidedRole === null ? null : isStaffRole(raw.decidedRole) ? raw.decidedRole : undefined
  const decidedAt = nullableInstant(raw.decidedAt)
  if (
    !isUuid(raw.id) ||
    !isUuid(raw.institutionId) ||
    !isUuid(raw.profileId) ||
    !isUuid(raw.classId) ||
    !isUuid(raw.lessonId) ||
    !isUuid(raw.blockId) ||
    !isRevision(raw.revision) ||
    !isContentFingerprint(raw.contentFingerprint) ||
    typeof raw.title !== 'string' ||
    !raw.title ||
    [...raw.title].length > SCHOOL_WALL_TITLE_MAX ||
    !isSchoolWallPostStatus(raw.status) ||
    reason === undefined ||
    decidedByAccountId === undefined ||
    decidedRole === undefined ||
    decidedAt === undefined ||
    typeof raw.createdAt !== 'string' ||
    !ISO_INSTANT.test(raw.createdAt) ||
    typeof raw.updatedAt !== 'string' ||
    !ISO_INSTANT.test(raw.updatedAt)
  )
    return null
  return {
    id: raw.id.toLowerCase(),
    institutionId: raw.institutionId.toLowerCase(),
    profileId: raw.profileId.toLowerCase(),
    classId: raw.classId.toLowerCase(),
    lessonId: raw.lessonId.toLowerCase(),
    blockId: raw.blockId.toLowerCase(),
    revision: raw.revision,
    contentFingerprint: raw.contentFingerprint,
    title: raw.title,
    status: raw.status,
    reason,
    decidedByAccountId: decidedByAccountId === null ? null : decidedByAccountId.toLowerCase(),
    decidedRole,
    decidedAt,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  }
}

/** Uma página do hub (`{items, nextCursor}`), ou `null` quando qualquer item vem torto. */
export function parseSchoolWallHubPage(raw: unknown): SchoolWallHubPage | null {
  if (!isRecord(raw) || !Array.isArray(raw.items)) return null
  const items: SchoolWallHubPost[] = []
  for (const entry of raw.items) {
    const post = parseSchoolWallHubPost(entry)
    if (!post) return null
    items.push(post)
  }
  const nextCursor = raw.nextCursor
  if (nextCursor !== null && !isSchoolWallCursor(nextCursor)) return null
  return { items, nextCursor }
}

/**
 * A conta do hub por autor (`{counts: [{profileId, count}]}`), conferida contra os autores pedidos:
 * autor fora do pedido, repetido ou conta que não é inteiro positivo recusam a resposta inteira.
 */
export function parseSchoolWallHubCounts(
  raw: unknown,
  asked: readonly string[],
): Map<string, number> | null {
  if (!isRecord(raw) || !Array.isArray(raw.counts)) return null
  const allowed = new Set(asked.map((profileId) => profileId.toLowerCase()))
  const out = new Map<string, number>()
  for (const entry of raw.counts) {
    if (!isRecord(entry) || !isUuid(entry.profileId)) return null
    const profileId = entry.profileId.toLowerCase()
    const count = entry.count
    if (
      !allowed.has(profileId) ||
      out.has(profileId) ||
      typeof count !== 'number' ||
      !Number.isSafeInteger(count) ||
      count < 1
    )
      return null
    out.set(profileId, count)
  }
  return out
}

// ── O Members (a fonte do jogo) ─────────────────────────────────────────────────────────────

/** Um jogo a conferir: o perfil do autor, a aula e o bloco do Estúdio. */
export interface SchoolWallSourceKey {
  profileId: string
  lessonId: string
  blockId: string
}

/**
 * `POST /members/internal/school-wall/sources` (só o serviço das escolas): a fonte de agora de cada
 * jogo, na mesma ordem do pedido. `null` quando o bloco não é um Estúdio publicável daquela aula ou
 * nada foi confirmado.
 */
export interface SchoolWallSourcesView {
  items: Array<SchoolWallSourceKey & { source: SchoolWallSource | null }>
}

/** A resposta do Members conferida contra o pedido (mesma ordem e mesmas chaves). */
export function parseSchoolWallSources(
  raw: unknown,
  asked: readonly SchoolWallSourceKey[],
): Array<SchoolWallSource | null> | null {
  if (!isRecord(raw) || !Array.isArray(raw.items) || raw.items.length !== asked.length) return null
  const out: Array<SchoolWallSource | null> = []
  for (let index = 0; index < asked.length; index += 1) {
    const entry = raw.items[index]
    const key = asked[index]
    if (!isRecord(entry) || !key) return null
    if (
      !isUuid(entry.profileId) ||
      !isUuid(entry.lessonId) ||
      !isUuid(entry.blockId) ||
      entry.profileId.toLowerCase() !== key.profileId.toLowerCase() ||
      entry.lessonId.toLowerCase() !== key.lessonId.toLowerCase() ||
      entry.blockId.toLowerCase() !== key.blockId.toLowerCase()
    )
      return null
    const source = entry.source
    if (source === null) {
      out.push(null)
      continue
    }
    if (
      !isRecord(source) ||
      !isRevision(source.revision) ||
      !isContentFingerprint(source.contentFingerprint) ||
      typeof source.title !== 'string' ||
      !source.title ||
      [...source.title].length > SCHOOL_WALL_TITLE_MAX
    )
      return null
    out.push({
      revision: source.revision,
      contentFingerprint: source.contentFingerprint,
      title: source.title,
    })
  }
  return out
}

// ── O que as telas leem ─────────────────────────────────────────────────────────────────────

/** Um jogo no mural do tablet (K5). O nome do cadastro nunca aparece: só o apelido do crachá. */
export interface SchoolWallPostView {
  id: string
  title: string
  authorNickname: string
  className: string
  mine: boolean
  state: SchoolWallState
  createdAt: string
  /** O motivo da equipe, só para o próprio aluno (`null` para os colegas). */
  reason: string | null
}

/** `GET /institutions/school-student/wall?view=&q=&cursor=` (K5). */
export interface SchoolWallListView {
  schoolName: string
  /** A escola em uso: o aluno manda jogos. Pausada: só ver e jogar. */
  canPublish: boolean
  paused: boolean
  view: SchoolWallView
  items: SchoolWallPostView[]
  nextCursor: string | null
}

/** Um envio na revisão da equipe (P2, aba "Mural da turma"). A equipe vê o nome do aluno. */
export interface SchoolWallReviewItemView {
  id: string
  title: string
  studentName: string
  authorNickname: string
  className: string
  classId: string
  lessonId: string
  blockId: string
  revision: number
  contentFingerprint: string
  state: SchoolWallState
  createdAt: string
  decidedAt: string | null
  reason: string | null
}

/**
 * `GET /institutions/space/:institutionId/school/wall?classId=` (P2): os envios esperando a equipe
 * e os jogos no mural, só das turmas que a pessoa alcança agora. Revisão do C4: `pendingCount` é a
 * conta exata do hub de todos os envios esperando a equipe, com o jogo que mudou depois do envio
 * (a equipe pode não aprovar; aprovar só a versão de agora). É o mesmo critério do P1. As listas
 * mostram até `SCHOOL_WALL_REVIEW_MAX` cada; a tela diz em texto quando há mais e quantos mudaram.
 */
export interface SchoolWallReviewView {
  pending: SchoolWallReviewItemView[]
  onWall: SchoolWallReviewItemView[]
  pendingCount: number
}

/**
 * `GET /institutions/space/:institutionId/school/wall/attention` (P1): quantos esperam, no total e
 * por turma, pela conta exata do hub (revisão do C4), com o mesmo critério do `pendingCount` do P2.
 * O "Olhar" leva à aba "Mural da turma" da turma com mais jogos esperando.
 */
export interface SchoolWallAttentionView {
  pending: number
  classes: { classId: string; pending: number }[]
}

// ── Os pedidos ──────────────────────────────────────────────────────────────────────────────

/**
 * O envio do aluno (o BFF do tablet leu a revisão confirmada do rascunho da aula pela sessão do
 * crachá). A escola, o perfil e a turma vêm da sessão e da matrícula de agora, nunca do navegador.
 */
export interface SchoolWallSubmitInput {
  lessonId: string
  blockId: string
  revision: number
  contentFingerprint: string
  requestId: string
}

export function parseSchoolWallSubmitInput(raw: unknown): SchoolWallSubmitInput | null {
  if (!isRecord(raw)) return null
  if (
    !isUuid(raw.lessonId) ||
    !isUuid(raw.blockId) ||
    !isRevision(raw.revision) ||
    !isContentFingerprint(raw.contentFingerprint) ||
    !isUuid(raw.requestId)
  )
    return null
  return {
    lessonId: raw.lessonId.toLowerCase(),
    blockId: raw.blockId.toLowerCase(),
    revision: raw.revision,
    contentFingerprint: raw.contentFingerprint,
    requestId: raw.requestId.toLowerCase(),
  }
}

/** A decisão da equipe: aprovar e não aprovar levam a revisão e a impressão que a pessoa viu. */
export interface SchoolWallDecisionInput {
  decision: SchoolWallDecision
  revision: number
  contentFingerprint: string
  reason: string | null
}

export function parseSchoolWallDecisionInput(raw: unknown): SchoolWallDecisionInput | null {
  if (!isRecord(raw) || !isSchoolWallDecision(raw.decision)) return null
  const reason = normalizeSchoolWallReason(raw.reason)
  if (reason === undefined) return null
  if (!isRevision(raw.revision) || !isContentFingerprint(raw.contentFingerprint)) return null
  return {
    decision: raw.decision,
    revision: raw.revision,
    contentFingerprint: raw.contentFingerprint,
    // Aprovar não guarda motivo.
    reason: raw.decision === 'aprovar' ? null : reason,
  }
}

// ── As vistas conferidas no navegador e nos BFFs ───────────────────────────────────────────

function parsePostView(raw: unknown): SchoolWallPostView | null {
  if (!isRecord(raw)) return null
  const reason = nullableString(raw.reason, SCHOOL_WALL_REASON_MAX)
  if (
    !isUuid(raw.id) ||
    typeof raw.title !== 'string' ||
    typeof raw.authorNickname !== 'string' ||
    typeof raw.className !== 'string' ||
    typeof raw.mine !== 'boolean' ||
    !isSchoolWallState(raw.state) ||
    typeof raw.createdAt !== 'string' ||
    reason === undefined
  )
    return null
  return {
    id: raw.id,
    title: raw.title,
    authorNickname: raw.authorNickname,
    className: raw.className,
    mine: raw.mine,
    state: raw.state,
    createdAt: raw.createdAt,
    reason,
  }
}

/** A lista do mural (K5), ou `null` quando o corpo vem torto. */
export function parseSchoolWallListView(raw: unknown): SchoolWallListView | null {
  if (!isRecord(raw) || !Array.isArray(raw.items)) return null
  if (
    typeof raw.schoolName !== 'string' ||
    typeof raw.canPublish !== 'boolean' ||
    typeof raw.paused !== 'boolean' ||
    !isSchoolWallView(raw.view)
  )
    return null
  const items: SchoolWallPostView[] = []
  for (const entry of raw.items) {
    const item = parsePostView(entry)
    if (!item) return null
    items.push(item)
  }
  const nextCursor = raw.nextCursor
  if (nextCursor !== null && !isSchoolWallCursor(nextCursor)) return null
  return {
    schoolName: raw.schoolName,
    canPublish: raw.canPublish,
    paused: raw.paused,
    view: raw.view,
    items,
    nextCursor,
  }
}

/** Um jogo do mural (o detalhe), ou `null`. */
export function parseSchoolWallPostView(raw: unknown): SchoolWallPostView | null {
  return parsePostView(raw)
}

/** Um envio da revisão da equipe (a decisão e jogar devolvem um), ou `null`. */
export function parseSchoolWallReviewItem(raw: unknown): SchoolWallReviewItemView | null {
  if (!isRecord(raw)) return null
  const reason = nullableString(raw.reason, SCHOOL_WALL_REASON_MAX)
  const decidedAt =
    raw.decidedAt === null ? null : typeof raw.decidedAt === 'string' ? raw.decidedAt : undefined
  if (
    !isUuid(raw.id) ||
    typeof raw.title !== 'string' ||
    typeof raw.studentName !== 'string' ||
    typeof raw.authorNickname !== 'string' ||
    typeof raw.className !== 'string' ||
    !isUuid(raw.classId) ||
    !isUuid(raw.lessonId) ||
    !isUuid(raw.blockId) ||
    !isRevision(raw.revision) ||
    !isContentFingerprint(raw.contentFingerprint) ||
    !isSchoolWallState(raw.state) ||
    typeof raw.createdAt !== 'string' ||
    decidedAt === undefined ||
    reason === undefined
  )
    return null
  return {
    id: raw.id,
    title: raw.title,
    studentName: raw.studentName,
    authorNickname: raw.authorNickname,
    className: raw.className,
    classId: raw.classId,
    lessonId: raw.lessonId,
    blockId: raw.blockId,
    revision: raw.revision,
    contentFingerprint: raw.contentFingerprint,
    state: raw.state,
    createdAt: raw.createdAt,
    decidedAt,
    reason,
  }
}

/** A revisão da equipe (P2), ou `null` quando o corpo vem torto. */
export function parseSchoolWallReviewView(raw: unknown): SchoolWallReviewView | null {
  if (!isRecord(raw) || !Array.isArray(raw.pending) || !Array.isArray(raw.onWall)) return null
  if (
    typeof raw.pendingCount !== 'number' ||
    !Number.isSafeInteger(raw.pendingCount) ||
    raw.pendingCount < 0
  )
    return null
  const pending: SchoolWallReviewItemView[] = []
  for (const entry of raw.pending) {
    const item = parseSchoolWallReviewItem(entry)
    if (!item) return null
    pending.push(item)
  }
  const onWall: SchoolWallReviewItemView[] = []
  for (const entry of raw.onWall) {
    const item = parseSchoolWallReviewItem(entry)
    if (!item) return null
    onWall.push(item)
  }
  return { pending, onWall, pendingCount: raw.pendingCount }
}

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0

/** A conta do P1, ou `null` (o total precisa ser a soma das turmas). */
export function parseSchoolWallAttention(raw: unknown): SchoolWallAttentionView | null {
  if (!isRecord(raw) || !isCount(raw.pending) || !Array.isArray(raw.classes)) return null
  const classes: { classId: string; pending: number }[] = []
  for (const entry of raw.classes) {
    if (!isRecord(entry) || !isUuid(entry.classId) || !isCount(entry.pending) || !entry.pending)
      return null
    classes.push({ classId: entry.classId, pending: entry.pending })
  }
  const sum = classes.reduce((total, entry) => total + entry.pending, 0)
  return sum === raw.pending ? { pending: raw.pending, classes } : null
}

// ── Os segmentos (quem vê o quê) ────────────────────────────────────────────────────────────

/**
 * Os anos do mesmo segmento do aluno (a regra adotada 4 do lote 17: anos iniciais, anos finais e
 * ensino médio). O mural do tablet mostra só os jogos de quem está numa turma desses anos.
 */
export function schoolWallSegmentGrades(grade: InstitutionGrade): InstitutionGrade[] {
  if (/^ef[1-5]$/.test(grade)) return ['ef1', 'ef2', 'ef3', 'ef4', 'ef5']
  if (/^ef[6-9]$/.test(grade)) return ['ef6', 'ef7', 'ef8', 'ef9']
  if (/^em[1-3]$/.test(grade)) return ['em1', 'em2', 'em3']
  throw new RangeError(`Ano escolar fora do vocabulário: ${String(grade)}`)
}

// ── Textos (as telas K5, P1, P2 e o bloco do Estúdio no tablet) ────────────────────────────

export const SCHOOL_WALL_TEXTS = {
  subtitle: 'Os jogos que a sua escola publicou. Só quem é da escola vê.',
  publish: 'Publicar meu jogo',
  howTitle: 'Como publicar',
  howText:
    'Seu jogo vai primeiro para a professora olhar. Depois aparece aqui com o seu apelido, nunca com o seu nome.',
  publishSteps:
    'Para publicar, abra a aula do jogo e toque em "Mandar para o mural da escola". A professora olha antes de o jogo aparecer aqui.',
  views: { todos: 'Todos', turma: 'Minha turma', meus: 'Meus' },
  empty: 'Ainda não há jogos neste mural.',
  emptyMine: 'Você ainda não mandou nenhum jogo para o mural.',
  paused: 'O mural está pausado. Dá para ver e jogar, mas não publicar agora.',
  closed: 'O mural da escola não está aberto agora.',
  unavailable: 'Não deu para abrir o mural agora. Tente de novo.',
  play: 'Jogar',
  close: 'Voltar ao mural',
  playUnavailable: 'Não deu para abrir este jogo agora. Ele pode ter mudado ou saído do mural.',
  states: {
    esperando: 'Esperando a professora',
    no_mural: 'No mural',
    mudou: 'Mudou depois do envio. Mande de novo pela aula.',
    recusado: 'A professora não aprovou',
    retirado: 'Saiu do mural',
  } satisfies Record<SchoolWallState, string>,
  cancel: 'Tirar meu envio',
  more: 'Ver mais',
  loadingMore: 'Carregando mais jogos…',
  moreUnavailable: 'Não deu para ver mais jogos agora. Tente de novo.',
  send: 'Mandar para o mural da escola',
  sendAgain: 'Mandar de novo',
  sending: 'Mandando…',
  sent: 'Seu jogo foi para a professora olhar. Ele aparece no mural da escola depois que ela aprovar.',
  alreadyOnWall: 'Este jogo já está no mural.',
  alreadyWaiting: 'Este jogo já está esperando a professora.',
  sendSaveFirst:
    'Guarde o jogo antes de mandar. O que vai para a professora é a última versão guardada.',
  sendOnlyJavascript: 'Por enquanto, só jogos de blocos e JavaScript vão para o mural da escola.',
  sendFailed: 'Não deu para mandar agora. Tente de novo.',
  sendClosed: 'O mural da escola não está recebendo jogos agora.',
} as const

export const SCHOOL_WALL_STAFF_TEXTS = {
  tab: 'Mural da turma',
  attention: (count: number) =>
    count === 1 ? '1 publicação esperando o mural' : `${count} publicações esperando o mural`,
  attentionHint: 'Só aparecem para a escola depois que você aprova.',
  look: 'Olhar',
  pendingTitle: 'Esperando você',
  onWallTitle: 'No mural',
  noPending: 'Nenhum jogo esperando agora.',
  noOnWall: 'Ainda não há jogos desta turma no mural.',
  approve: 'Aprovar',
  reject: 'Não aprovar',
  remove: 'Tirar do mural',
  play: 'Jogar',
  reasonLabel: 'Motivo (opcional, o aluno lê)',
  changed: 'O jogo mudou depois do envio. O aluno precisa mandar de novo.',
  changedPending: (count: number) =>
    count === 1
      ? '1 jogo desta lista mudou depois do envio. Ele conta no número da aba: dá para não aprovar ou esperar o aluno mandar de novo.'
      : `${count} jogos desta lista mudaram depois do envio. Eles contam no número da aba: dá para não aprovar ou esperar o aluno mandar de novo.`,
  moreThanShown: (shown: number, total: number) =>
    `Aparecem os ${shown} mais novos de ${total}. Decida estes para ver os outros.`,
  rules:
    'Você aprova uma versão do jogo. Se o aluno mudar o jogo depois, ele sai do mural até você aprovar de novo.',
  unavailable: 'Não deu para carregar o mural da turma agora.',
  playUnavailable: 'Não deu para abrir este jogo agora.',
} as const
