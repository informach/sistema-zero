import {
  isSchoolWallCursor,
  isSchoolWallView,
  normalizeSchoolWallQuery,
  parseSchoolWallDecisionInput,
  parseSchoolWallHubCounts,
  parseSchoolWallHubPage,
  parseSchoolWallHubPost,
  parseSchoolWallSources,
  parseSchoolWallSubmitInput,
  SCHOOL_WALL_AUTHORS_MAX,
  SCHOOL_WALL_PAGE_MAX,
  SCHOOL_WALL_PAGE_SCAN_MAX,
  SCHOOL_WALL_REVIEW_MAX,
  SCHOOL_WALL_SOURCES_MAX,
  type SchoolStaffRole,
  type SchoolWallAttentionView,
  type SchoolWallHubCount,
  type SchoolWallHubPage,
  type SchoolWallHubPost,
  type SchoolWallHubQuery,
  type SchoolWallListView,
  type SchoolWallPostStatus,
  type SchoolWallPostView,
  type SchoolWallReviewItemView,
  type SchoolWallReviewView,
  type SchoolWallSource,
  type SchoolWallSourceKey,
  type SchoolWallState,
  type SchoolWallView,
  sameSchoolWallSource,
  schoolBadgeNickname,
  schoolWallCursorAfter,
  schoolWallSegmentGrades,
  schoolWallState,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import type { InstitutionsGateway } from '../domain/invitation'
import {
  type SchoolActor,
  type SchoolInstitution,
  SchoolNotFoundError,
  type SchoolSpaceRepository,
} from '../domain/school'
import {
  SCHOOL_WALL_ERRORS,
  SchoolWallError,
  type SchoolWallGateway,
  type SchoolWallStudent,
  type SchoolWallTx,
} from '../domain/school-wall'
import { EVERYONE, SchoolAccess } from './school-access'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const STUDENT_OWN_STATUSES: SchoolWallPostStatus[] = [
  'esperando',
  'aprovado',
  'recusado',
  'retirado',
]

export interface InstitutionSchoolWallDeps {
  tenant: (institutionId: string) => SchoolSpaceRepository<SchoolWallTx>
  gateway: SchoolWallGateway & Pick<InstitutionsGateway, 'checkStaffLink'>
  logger: Logger
}

interface StudentScope {
  institution: SchoolInstitution
  me: SchoolWallStudent
  /** Os alunos do mesmo segmento da escola, com a matrícula ativa (o próprio aluno incluído). */
  segment: SchoolWallStudent[]
  canPublish: boolean
  paused: boolean
}

interface StaffScope {
  institution: SchoolInstitution
  role: SchoolStaffRole
  /** Os alunos que a pessoa alcança agora: as turmas dela (professor) ou a escola inteira. */
  students: SchoolWallStudent[]
}

function keyOf(post: SchoolWallHubPost): SchoolWallSourceKey {
  return { profileId: post.profileId, lessonId: post.lessonId, blockId: post.blockId }
}

/** A ordem do hub: o mais novo primeiro, pelo instante exato e pelo id (a mesma do cursor). */
function hubOrder(post: SchoolWallHubPost): string {
  return `${post.createdAt}|${post.id}`
}

/**
 * Revisão final: os autores em lotes do teto do hub (`SCHOOL_WALL_AUTHORS_MAX`), sem repetir. Uma
 * escola com mais alunos que o teto não perde ninguém na leitura, na conta nem na decisão.
 */
function authorBatches(authors: readonly string[]): string[][] {
  const unique = [...new Set(authors)]
  const batches: string[][] = []
  for (let start = 0; start < unique.length; start += SCHOOL_WALL_AUTHORS_MAX)
    batches.push(unique.slice(start, start + SCHOOL_WALL_AUTHORS_MAX))
  return batches
}

/**
 * C4 (Sistema Zero Escola, S03): o mural da escola. Este serviço é a autoridade de agora e o único
 * caminho até o hub (o envio e a decisão) e o Members (a fonte do jogo).
 *
 * - **O aluno** (sessão do crachá; a borda conferiu a sessão no Auth): só com a matrícula ATIVA
 *   nesta escola. Vê os jogos aprovados dos alunos do mesmo segmento (anos iniciais, anos finais ou
 *   ensino médio), da própria turma, e os próprios envios com a situação. O nome nunca aparece, só
 *   o apelido do crachá. A escola em uso recebe envios; pausada, só ver e jogar.
 * - **A equipe** (app Escola): o professor só nas turmas em que dá aula (`class_teachers`), a
 *   coordenação e a gestão na escola inteira, pelo convite aceito no banco; decidir confere ainda o
 *   vínculo no Auth na hora (`SchoolAccess.teach`). Aprovar pede a escola em uso; tirar do mural e
 *   não aprovar valem também com ela pausada (revisão final).
 * - **A aprovação** prende a revisão e a impressão do jogo (o objeto canônico confirmado do rascunho
 *   da aula). Toda leitura confere a fonte de agora no Members: o jogo editado sai do mural (`mudou`)
 *   até uma nova aprovação. O jogo de quem saiu da escola some com a matrícula.
 * - **Fechados no mural da escola:** comentários, reações, anexos e notificações (não existem
 *   aqui), e clínica e parceira.
 *
 * ⚠️ Nenhuma chamada HTTP dentro da transação: a autoridade sai da transação e só então vão o hub e
 * o Members.
 */
export class InstitutionSchoolWallService {
  private readonly access: SchoolAccess<SchoolWallTx>

  constructor(private readonly deps: InstitutionSchoolWallDeps) {
    this.access = new SchoolAccess<SchoolWallTx>({
      tenant: deps.tenant,
      gateway: deps.gateway,
      logger: deps.logger,
    })
  }

  // ── A autoridade de agora ─────────────────────────────────────────────────────────────────

  /**
   * O aluno da sessão do crachá nesta escola. Sem a matrícula ativa do perfil: 404 (a rota corrige o
   * perfil pelo Auth uma vez e tenta de novo). Clínica, parceira, escola em preparação ou encerrada:
   * fechado.
   */
  private async studentScope(institutionId: string, profileId: string): Promise<StudentScope> {
    const result = await this.deps.tenant(institutionId).run(null, async (tx) => {
      const institution = await tx.institution()
      if (!institution) throw new SchoolNotFoundError()
      if (institution.kind !== 'escola') throw SCHOOL_WALL_ERRORS.closed()
      if (institution.status !== 'em_uso' && institution.status !== 'pausada')
        throw SCHOOL_WALL_ERRORS.closed()
      const me = await tx.wallStudentOfProfile(profileId)
      if (!me) throw new SchoolNotFoundError('O mural da escola abre para quem está matriculado.')
      // Revisão final: a lista do segmento é inteira (sem teto), então o próprio aluno está nela; o
      // hub recebe os autores em lotes.
      const segment = await tx.wallStudents({ grades: schoolWallSegmentGrades(me.grade) })
      return {
        institution,
        me,
        segment: segment.some((s) => s.profileId === me.profileId) ? segment : [me, ...segment],
        canPublish: institution.status === 'em_uso',
        paused: institution.status === 'pausada',
      }
    })
    if (!result.ok) throw new SchoolNotFoundError()
    return result.value
  }

  /**
   * Quem trabalha na escola, pelo convite aceito no banco (e, ao decidir, o vínculo no Auth na hora).
   * O professor alcança só as turmas dele; a coordenação e a gestão, a escola inteira. Uma turma
   * pedida fora do alcance é 404.
   *
   * Revisão final: `access` diz o que a pessoa vai fazer. Ler (`read`) e tirar ou não aprovar
   * (`remove`) valem com a escola pausada (os alunos ainda veem os jogos aprovados, então a equipe
   * precisa poder tirar um); aprovar (`approve`) pede a escola em uso. As duas escritas conferem o
   * vínculo no Auth, o convite aceito, o papel e as turmas do professor.
   */
  private async staffScope(
    institutionId: string,
    actor: SchoolActor,
    access: 'read' | 'approve' | 'remove',
    classId?: string,
  ): Promise<StaffScope> {
    if (classId !== undefined && !UUID.test(classId)) throw new SchoolNotFoundError()
    const wanted = classId?.toLowerCase()
    const work = async (
      tx: SchoolWallTx,
      institution: SchoolInstitution,
      role: SchoolStaffRole,
    ) => {
      if (institution.kind !== 'escola') throw SCHOOL_WALL_ERRORS.closed()
      if (institution.status !== 'em_uso' && institution.status !== 'pausada')
        throw SCHOOL_WALL_ERRORS.closed()
      if (access === 'approve' && institution.status === 'pausada')
        throw SCHOOL_WALL_ERRORS.paused()
      const own =
        role === 'professor'
          ? (await tx.teacherClassIds(actor.userId)).map((id) => id.toLowerCase())
          : null
      if (wanted && own && !own.includes(wanted)) throw new SchoolNotFoundError()
      const students = await tx.wallStudents(
        wanted ? { classIds: [wanted] } : own ? { classIds: own } : {},
      )
      return { institution, role, students }
    }
    return access === 'read'
      ? this.access.read(institutionId, actor, EVERYONE, work)
      : this.access.teach(institutionId, actor, work, { whilePaused: true })
  }

  // ── O hub e o Members ─────────────────────────────────────────────────────────────────────

  private hubFailure(
    result: { status: number; body: unknown },
    operation: string,
  ): SchoolWallError {
    const code = (result.body as { error?: { code?: unknown } } | null)?.error?.code
    if (result.status === 404 && code === 'SCHOOL_WALL_POST_NOT_FOUND')
      return SCHOOL_WALL_ERRORS.notFound()
    if (result.status === 409 && code === 'SCHOOL_WALL_SOURCE_CHANGED')
      return SCHOOL_WALL_ERRORS.changed()
    if (result.status === 409 && code === 'SCHOOL_WALL_ALREADY_DECIDED')
      return new SchoolWallError(
        409,
        'SCHOOL_WALL_ALREADY_DECIDED',
        'Este jogo já foi decidido. Atualize a página para ver como está.',
      )
    if (result.status === 409 && code === 'SCHOOL_WALL_REQUEST_CONFLICT')
      return new SchoolWallError(
        409,
        'SCHOOL_WALL_REQUEST_CONFLICT',
        'Outro envio deste jogo chegou ao mesmo tempo. Tente de novo.',
      )
    this.deps.logger.warn('institutions.school_wall.hub_failed', {
      operation,
      status: result.status,
    })
    return SCHOOL_WALL_ERRORS.unavailable()
  }

  /**
   * Uma página do mural para todos os autores pedidos. Revisão final: com mais autores que o teto do
   * hub, cada lote lê a mesma página (o mesmo cursor e o mesmo tamanho) e as páginas se juntam na
   * ordem do hub. O cursor seguinte aponta logo depois do último envio entregue: a próxima página
   * de cada lote começa ali, sem repetir nem pular.
   */
  private async hubPage(query: SchoolWallHubQuery): Promise<SchoolWallHubPage> {
    const batches = authorBatches(query.authors)
    if (batches.length <= 1) return this.hubBatchPage({ ...query, authors: batches[0] ?? [] })
    const pages = await Promise.all(
      batches.map((authors) => this.hubBatchPage({ ...query, authors })),
    )
    const merged = pages
      .flatMap((page) => page.items)
      .sort((a, b) => (hubOrder(a) < hubOrder(b) ? 1 : hubOrder(a) > hubOrder(b) ? -1 : 0))
    const items = merged.slice(0, query.limit)
    const last = items.at(-1)
    const more = merged.length > query.limit || pages.some((page) => page.nextCursor !== null)
    if (!more || !last) return { items, nextCursor: null }
    const nextCursor = schoolWallCursorAfter(last)
    if (!nextCursor) {
      this.deps.logger.warn('institutions.school_wall.hub_shape', { operation: 'merge' })
      throw SCHOOL_WALL_ERRORS.unavailable()
    }
    return { items, nextCursor }
  }

  /** Uma página do hub de um lote, conferida contra a autoridade mandada (escola, autores, situação). */
  private async hubBatchPage(query: SchoolWallHubQuery): Promise<SchoolWallHubPage> {
    if (!query.authors.length) return { items: [], nextCursor: null }
    const result = await this.deps.gateway.querySchoolWall(query)
    if (result.status !== 200) throw this.hubFailure(result, 'query')
    const page = parseSchoolWallHubPage(result.body)
    const allowed = new Set(query.authors)
    if (
      !page ||
      page.items.length > query.limit ||
      page.items.some(
        (post) =>
          post.institutionId !== query.institutionId ||
          !allowed.has(post.profileId) ||
          !query.statuses.includes(post.status) ||
          (query.postId !== undefined && post.id !== query.postId),
      )
    ) {
      this.deps.logger.warn('institutions.school_wall.hub_shape', { status: result.status })
      throw SCHOOL_WALL_ERRORS.unavailable()
    }
    return page
  }

  /**
   * Revisão do C4: a conta exata por autor no hub (o mesmo filtro da consulta), conferida contra os
   * autores pedidos. O P1 e o número da aba do P2 saem daqui, nunca de uma página lida.
   */
  private async hubCounts(query: SchoolWallHubCount): Promise<Map<string, number>> {
    // Revisão final: um pedido por lote de autores; os lotes não se repetem, então a soma é exata.
    const parts = await Promise.all(
      authorBatches(query.authors).map((authors) => this.hubBatchCounts({ ...query, authors })),
    )
    return new Map(parts.flatMap((part) => [...part]))
  }

  private async hubBatchCounts(query: SchoolWallHubCount): Promise<Map<string, number>> {
    if (!query.authors.length) return new Map()
    const result = await this.deps.gateway.countSchoolWall(query)
    if (result.status !== 200) throw this.hubFailure(result, 'count')
    const counts = parseSchoolWallHubCounts(result.body, query.authors)
    if (!counts) {
      this.deps.logger.warn('institutions.school_wall.hub_shape', { operation: 'count' })
      throw SCHOOL_WALL_ERRORS.unavailable()
    }
    return counts
  }

  /** O envio que o hub devolveu numa escrita, conferido contra o que foi pedido. */
  private hubPost(
    result: { status: number; body: unknown },
    expected: { institutionId: string; postId?: string; profileId?: string },
    operation: string,
  ): SchoolWallHubPost {
    const post = parseSchoolWallHubPost((result.body as { post?: unknown } | null)?.post)
    if (
      !post ||
      post.institutionId !== expected.institutionId ||
      (expected.postId !== undefined && post.id !== expected.postId) ||
      (expected.profileId !== undefined && post.profileId !== expected.profileId)
    ) {
      this.deps.logger.warn('institutions.school_wall.hub_shape', { operation })
      throw SCHOOL_WALL_ERRORS.unavailable()
    }
    return post
  }

  /** A fonte de agora de cada jogo no Members, na ordem (em lotes de `SCHOOL_WALL_SOURCES_MAX`). */
  private async sources(
    keys: readonly SchoolWallSourceKey[],
  ): Promise<Array<SchoolWallSource | null>> {
    const out: Array<SchoolWallSource | null> = []
    for (let start = 0; start < keys.length; start += SCHOOL_WALL_SOURCES_MAX) {
      const items = keys.slice(start, start + SCHOOL_WALL_SOURCES_MAX).map((key) => ({ ...key }))
      const result = await this.deps.gateway.schoolWallSources({ items })
      const parsed = result.status === 200 ? parseSchoolWallSources(result.body, items) : null
      if (!parsed) {
        this.deps.logger.warn('institutions.school_wall.sources_failed', { status: result.status })
        throw SCHOOL_WALL_ERRORS.unavailable()
      }
      out.push(...parsed)
    }
    return out
  }

  /**
   * O que o BFF precisa para abrir o jogo aprovado (a revisão, as partes e a geração do autor), só
   * na versão do envio. O jogo que mudou é 409.
   */
  private async download(post: SchoolWallHubPost): Promise<unknown> {
    const result = await this.deps.gateway.schoolWallDownload({
      ...keyOf(post),
      revision: post.revision,
      contentFingerprint: post.contentFingerprint,
    })
    const code = (result.body as { error?: { code?: unknown } } | null)?.error?.code
    if (result.status === 409 && code === 'SCHOOL_WALL_SOURCE_CHANGED')
      throw SCHOOL_WALL_ERRORS.changed()
    const body = result.body as Record<string, unknown> | null
    if (
      result.status !== 200 ||
      typeof body !== 'object' ||
      body === null ||
      body.profileId !== post.profileId ||
      body.lessonId !== post.lessonId ||
      body.blockId !== post.blockId
    ) {
      this.deps.logger.warn('institutions.school_wall.download_failed', { status: result.status })
      throw SCHOOL_WALL_ERRORS.unavailable()
    }
    return body
  }

  // ── As vistas ─────────────────────────────────────────────────────────────────────────────

  private postView(
    post: SchoolWallHubPost,
    author: SchoolWallStudent,
    me: SchoolWallStudent,
    state: SchoolWallState,
  ): SchoolWallPostView {
    const mine = post.profileId === me.profileId
    return {
      id: post.id,
      title: post.title,
      // O apelido do crachá, do cadastro de agora: o nome completo nunca sai para os colegas.
      authorNickname: schoolBadgeNickname(author.fullName),
      className: author.className,
      mine,
      state,
      createdAt: post.createdAt,
      reason: mine ? post.reason : null,
    }
  }

  private reviewItem(
    post: SchoolWallHubPost,
    author: SchoolWallStudent,
    state: SchoolWallState,
  ): SchoolWallReviewItemView {
    return {
      id: post.id,
      title: post.title,
      studentName: author.fullName,
      authorNickname: schoolBadgeNickname(author.fullName),
      className: author.className,
      classId: author.classId,
      lessonId: post.lessonId,
      blockId: post.blockId,
      revision: post.revision,
      contentFingerprint: post.contentFingerprint,
      state,
      createdAt: post.createdAt,
      decidedAt: post.decidedAt,
      reason: post.reason,
    }
  }

  // ── O aluno no tablet (K5) ────────────────────────────────────────────────────────────────

  /**
   * O mural do tablet: o segmento (`todos`), a turma (`turma`) ou os próprios envios (`meus`).
   *
   * Revisão do C4:
   * - o cursor vai ao hub e volta para o "Ver mais"; o torto é 400 (nunca a primeira página de novo);
   * - a página do hub que sai inteira na conferência da fonte (o jogo que mudou não aparece) não
   *   vira "Ainda não há jogos": o serviço segue lendo até `SCHOOL_WALL_PAGE_SCAN_MAX` páginas e
   *   devolve o cursor de onde parou;
   * - "Meus" traz só o envio mais novo de cada jogo (`latestPerGame`): o recusado ou tirado que tem
   *   um envio mais novo do mesmo jogo fica de fora; a recusa mais nova aparece com o motivo dela.
   */
  async studentWall(
    institutionId: string,
    profileId: string,
    query: { view?: string; q?: string; cursor?: string },
  ): Promise<SchoolWallListView> {
    const view: SchoolWallView = isSchoolWallView(query.view) ? query.view : 'todos'
    const scope = await this.studentScope(institutionId, profileId)
    const authors =
      view === 'meus'
        ? [scope.me]
        : view === 'turma'
          ? scope.segment.filter((s) => s.classId === scope.me.classId)
          : scope.segment
    const byProfile = new Map(authors.map((s) => [s.profileId, s]))
    const q = normalizeSchoolWallQuery(query.q)
    let cursor = query.cursor === undefined || query.cursor === '' ? undefined : query.cursor
    if (cursor !== undefined && !isSchoolWallCursor(cursor))
      throw SCHOOL_WALL_ERRORS.invalid('Esta página do mural não existe. Abra o mural de novo.')
    const items: SchoolWallPostView[] = []
    let nextCursor: string | null = null
    for (let round = 0; round < SCHOOL_WALL_PAGE_SCAN_MAX; round += 1) {
      const page = await this.hubPage({
        institutionId,
        authors: authors.map((s) => s.profileId),
        statuses: view === 'meus' ? STUDENT_OWN_STATUSES : ['aprovado'],
        limit: SCHOOL_WALL_PAGE_MAX,
        ...(view === 'meus' ? { latestPerGame: true } : {}),
        ...(q ? { q } : {}),
        ...(cursor ? { cursor } : {}),
      })
      const sources = await this.sources(page.items.map(keyOf))
      page.items.forEach((post, index) => {
        const author = byProfile.get(post.profileId)
        const state = schoolWallState(post.status, post, sources[index] ?? null)
        if (!author || !state) return
        // Os colegas só veem o jogo aprovado na versão de agora.
        if (view !== 'meus' && state !== 'no_mural') return
        items.push(this.postView(post, author, scope.me, state))
      })
      nextCursor = page.nextCursor
      if (items.length > 0 || nextCursor === null) break
      cursor = nextCursor
    }
    return {
      schoolName: scope.institution.name,
      canPublish: scope.canPublish,
      paused: scope.paused,
      view,
      items,
      nextCursor,
    }
  }

  /** Um envio que o aluno alcança agora: o próprio (qualquer situação) ou o aprovado do segmento. */
  private async studentTarget(scope: StudentScope, institutionId: string, postId: string) {
    if (!UUID.test(postId)) throw SCHOOL_WALL_ERRORS.notFound()
    const id = postId.toLowerCase()
    const page = await this.hubPage({
      institutionId,
      authors: scope.segment.map((s) => s.profileId),
      statuses: STUDENT_OWN_STATUSES,
      postId: id,
      limit: 1,
    })
    const post = page.items[0]
    const author = post ? scope.segment.find((s) => s.profileId === post.profileId) : undefined
    if (!post || !author) throw SCHOOL_WALL_ERRORS.notFound()
    const mine = post.profileId === scope.me.profileId
    if (!mine && post.status !== 'aprovado') throw SCHOOL_WALL_ERRORS.notFound()
    const [source] = await this.sources([keyOf(post)])
    const state = schoolWallState(post.status, post, source ?? null)
    if (!state || (!mine && state !== 'no_mural')) throw SCHOOL_WALL_ERRORS.notFound()
    return { post, author, state }
  }

  async studentPost(
    institutionId: string,
    profileId: string,
    postId: string,
  ): Promise<SchoolWallPostView> {
    const scope = await this.studentScope(institutionId, profileId)
    const { post, author, state } = await this.studentTarget(scope, institutionId, postId)
    return this.postView(post, author, scope.me, state)
  }

  /**
   * Jogar: o jogo aprovado do colega (ou o próprio envio vivo) na versão do envio. Devolve ao BFF o
   * que ele precisa para derivar os endereços e conferir os bytes contra a impressão. Revogação,
   * edição e saída da escola valem aqui também: nada disso abre.
   */
  async studentPlay(institutionId: string, profileId: string, postId: string) {
    const scope = await this.studentScope(institutionId, profileId)
    const { post, author, state } = await this.studentTarget(scope, institutionId, postId)
    if (state !== 'no_mural' && state !== 'esperando') throw SCHOOL_WALL_ERRORS.notFound()
    return {
      post: this.postView(post, author, scope.me, state),
      download: await this.download(post),
    }
  }

  /**
   * O envio do aluno: a versão confirmada do rascunho da aula que o BFF leu pela sessão do crachá,
   * conferida de novo no Members (a mesma revisão e a mesma impressão, num Estúdio com vitrine de
   * uma aula publicada). O título vem da aula. A turma é a da matrícula de agora.
   */
  async studentSubmit(institutionId: string, profileId: string, input: unknown) {
    const command = parseSchoolWallSubmitInput(input)
    if (!command)
      throw new SchoolWallError(400, 'SCHOOL_WALL_INVALID', 'O envio ao mural não está completo.')
    const scope = await this.studentScope(institutionId, profileId)
    if (!scope.canPublish) throw SCHOOL_WALL_ERRORS.paused()
    const key = {
      profileId: scope.me.profileId,
      lessonId: command.lessonId,
      blockId: command.blockId,
    }
    const [source] = await this.sources([key])
    if (!source) throw SCHOOL_WALL_ERRORS.notPublishable()
    if (!sameSchoolWallSource(source, command)) throw SCHOOL_WALL_ERRORS.changed()
    const result = await this.deps.gateway.submitSchoolWall({
      institutionId,
      profileId: scope.me.profileId,
      classId: scope.me.classId,
      lessonId: command.lessonId,
      blockId: command.blockId,
      revision: command.revision,
      contentFingerprint: command.contentFingerprint,
      title: source.title,
      requestId: command.requestId,
    })
    if (result.status !== 200 && result.status !== 201) throw this.hubFailure(result, 'submit')
    const post = this.hubPost(result, { institutionId, profileId: scope.me.profileId }, 'submit')
    const state = schoolWallState(post.status, post, source)
    if (!state) throw SCHOOL_WALL_ERRORS.unavailable()
    return {
      post: this.postView(post, scope.me, scope.me, state),
      created: result.status === 201,
    }
  }

  /** O aluno tira o próprio envio vivo (esperando ou no mural). */
  async studentWithdraw(institutionId: string, profileId: string, postId: string) {
    if (!UUID.test(postId)) throw SCHOOL_WALL_ERRORS.notFound()
    const scope = await this.studentScope(institutionId, profileId)
    const id = postId.toLowerCase()
    const result = await this.deps.gateway.withdrawSchoolWall({
      institutionId,
      postId: id,
      profileId: scope.me.profileId,
    })
    if (result.status !== 200) throw this.hubFailure(result, 'withdraw')
    this.hubPost(result, { institutionId, postId: id, profileId: scope.me.profileId }, 'withdraw')
    return { withdrawn: true }
  }

  // ── A equipe no app Escola (P1 e P2) ──────────────────────────────────────────────────────

  /**
   * A revisão da turma (ou de todas as turmas que a pessoa alcança): esperando e no mural. Revisão do
   * C4: `pendingCount` é a conta exata do hub de todos os envios esperando (o que mudou depois do
   * envio entra: a equipe pode não aprovar), o mesmo critério do P1; as listas vão até o teto.
   */
  async review(
    institutionId: string,
    actor: SchoolActor,
    query: { classId?: string },
  ): Promise<SchoolWallReviewView> {
    const scope = await this.staffScope(institutionId, actor, 'read', query.classId)
    const byProfile = new Map(scope.students.map((s) => [s.profileId, s]))
    const authors = scope.students.map((s) => s.profileId)
    const [waiting, onWall, counts] = await Promise.all([
      this.hubPage({
        institutionId,
        authors,
        statuses: ['esperando'],
        limit: SCHOOL_WALL_REVIEW_MAX,
      }),
      this.hubPage({
        institutionId,
        authors,
        statuses: ['aprovado'],
        limit: SCHOOL_WALL_REVIEW_MAX,
      }),
      this.hubCounts({ institutionId, authors, statuses: ['esperando'] }),
    ])
    const posts = [...waiting.items, ...onWall.items]
    const sources = await this.sources(posts.map(keyOf))
    const pending: SchoolWallReviewItemView[] = []
    const shown: SchoolWallReviewItemView[] = []
    posts.forEach((post, index) => {
      const author = byProfile.get(post.profileId)
      const state = schoolWallState(post.status, post, sources[index] ?? null)
      if (!author || !state) return
      ;(post.status === 'esperando' ? pending : shown).push(this.reviewItem(post, author, state))
    })
    return {
      pending,
      onWall: shown,
      pendingCount: [...counts.values()].reduce((total, count) => total + count, 0),
    }
  }

  /**
   * "Pede sua atenção" (P1): quantos jogos esperam a pessoa, nas turmas que ela alcança, no total e
   * por turma (a turma de agora do autor, não a do envio). Revisão do C4: a conta exata do hub (o
   * mesmo critério do número da aba do P2, com o jogo que mudou depois do envio), sem ler página;
   * a turma com mais jogos esperando vem primeiro (o "Olhar" vai para ela).
   */
  async attention(institutionId: string, actor: SchoolActor): Promise<SchoolWallAttentionView> {
    const scope = await this.staffScope(institutionId, actor, 'read')
    const classOf = new Map(scope.students.map((s) => [s.profileId, s.classId]))
    const counts = await this.hubCounts({
      institutionId,
      authors: scope.students.map((s) => s.profileId),
      statuses: ['esperando'],
    })
    const byClass = new Map<string, number>()
    for (const [profileId, count] of counts) {
      const classId = classOf.get(profileId)
      if (classId) byClass.set(classId, (byClass.get(classId) ?? 0) + count)
    }
    const classes = [...byClass]
      .map(([classId, pending]) => ({ classId, pending }))
      .sort((a, b) => b.pending - a.pending || a.classId.localeCompare(b.classId))
    return { pending: classes.reduce((total, entry) => total + entry.pending, 0), classes }
  }

  /** O envio que a pessoa alcança agora (das turmas dela), em qualquer situação decidível. */
  private async staffTarget(
    scope: StaffScope,
    institutionId: string,
    postId: string,
    statuses: SchoolWallPostStatus[],
  ) {
    if (!UUID.test(postId)) throw SCHOOL_WALL_ERRORS.notFound()
    const page = await this.hubPage({
      institutionId,
      authors: scope.students.map((s) => s.profileId),
      statuses,
      postId: postId.toLowerCase(),
      limit: 1,
    })
    const post = page.items[0]
    const author = post ? scope.students.find((s) => s.profileId === post.profileId) : undefined
    if (!post || !author) throw SCHOOL_WALL_ERRORS.notFound()
    return { post, author }
  }

  /**
   * Aprovar, não aprovar ou tirar do mural. Aprovar e não aprovar levam a revisão e a impressão que
   * a pessoa viu, conferidas contra o envio. O vínculo é conferido no Auth na hora. Revisão final:
   * aprovar pede a escola em uso; não aprovar e tirar valem também com a escola pausada.
   *
   * Revisão do C4:
   * - só aprovar confere a fonte de agora no Members (o jogo que mudou nunca é aprovado). Não
   *   aprovar (com o motivo) e tirar do mural valem também para o jogo que mudou;
   * - a resposta sai do envio que o hub gravou, sem ler o Members de novo: uma falha do Members
   *   depois da decisão salva não vira 503. Aprovar usa a fonte que conferiu antes de decidir.
   */
  async decide(institutionId: string, actor: SchoolActor, postId: string, input: unknown) {
    const command = parseSchoolWallDecisionInput(input)
    if (!command)
      throw new SchoolWallError(400, 'SCHOOL_WALL_INVALID', 'A decisão do mural não está completa.')
    const scope = await this.staffScope(
      institutionId,
      actor,
      command.decision === 'aprovar' ? 'approve' : 'remove',
    )
    const { post, author } = await this.staffTarget(scope, institutionId, postId, [
      'esperando',
      'aprovado',
      'recusado',
      'retirado',
    ])
    if (command.decision !== 'retirar' && !sameSchoolWallSource(post, command))
      throw SCHOOL_WALL_ERRORS.changed()
    let checked: SchoolWallSource | null = null
    if (command.decision === 'aprovar') {
      const [source] = await this.sources([keyOf(post)])
      if (!sameSchoolWallSource(source ?? null, post)) throw SCHOOL_WALL_ERRORS.changed()
      checked = source ?? null
    }
    const result = await this.deps.gateway.decideSchoolWall({
      institutionId,
      postId: post.id,
      // Revisão final: só o autor do envio, que `staffTarget` já achou nas turmas de quem decide
      // (a lista inteira pode passar do teto do hub).
      authors: [author.profileId],
      decision: command.decision,
      revision: command.revision,
      contentFingerprint: command.contentFingerprint,
      reason: command.reason,
      actor: { accountId: actor.userId, role: scope.role },
    })
    if (result.status !== 200) throw this.hubFailure(result, 'decide')
    const decided = this.hubPost(result, { institutionId, postId: post.id }, 'decide')
    const state = schoolWallState(decided.status, decided, checked)
    if (!state) throw SCHOOL_WALL_ERRORS.unavailable()
    return { post: this.reviewItem(decided, author, state) }
  }

  /** A equipe joga o envio antes de decidir (ou o jogo no mural), na versão do envio. */
  async staffPlay(institutionId: string, actor: SchoolActor, postId: string) {
    const scope = await this.staffScope(institutionId, actor, 'read')
    const { post, author } = await this.staffTarget(scope, institutionId, postId, [
      'esperando',
      'aprovado',
    ])
    const download = await this.download(post)
    const state = post.status === 'aprovado' ? 'no_mural' : 'esperando'
    return { post: this.reviewItem(post, author, state), download }
  }
}
