import {
  SCHOOL_WALL_AUTHORS_MAX,
  type SchoolStaffRole,
  type SchoolWallHubCount,
  type SchoolWallHubDecide,
  type SchoolWallHubPost,
  type SchoolWallHubQuery,
  type SchoolWallHubSubmit,
  type SchoolWallHubWithdraw,
  type SchoolWallSource,
  type SchoolWallSourceKey,
} from '@sistemazero/core/institutions'
import type { GatewayResult } from '../../src/domain/invitation'
import type { SchoolInstitution, SchoolSpaceRepository } from '../../src/domain/school'
import type {
  SchoolWallGateway,
  SchoolWallStudent,
  SchoolWallTx,
} from '../../src/domain/school-wall'

/**
 * C4: o espaço da escola do mural em memória (a política de linha vira o filtro pela escola) e a
 * borda falsa até o hub e o Members, com as mesmas regras do hub (a prova do SQL é a de banco).
 */
export class InMemorySchoolWallWorld {
  institutions = new Map<string, SchoolInstitution>()
  students: Array<SchoolWallStudent & { institutionId: string; active: boolean }> = []
  teachers: Array<{ institutionId: string; classId: string; userId: string }> = []
  members: Array<{ institutionId: string; userId: string; role: SchoolStaffRole }> = []

  addSchool(id: string, patch: Partial<SchoolInstitution> = {}) {
    this.institutions.set(id, {
      id,
      kind: 'escola',
      name: 'Escola Ipê Amarelo',
      unitName: null,
      status: 'em_uso',
      ...patch,
    })
  }

  addStudent(
    institutionId: string,
    input: Omit<SchoolWallStudent, 'enrollmentId'> & { active?: boolean },
  ) {
    const row = {
      enrollmentId: crypto.randomUUID(),
      institutionId,
      active: input.active ?? true,
      profileId: input.profileId,
      classId: input.classId,
      className: input.className,
      grade: input.grade,
      fullName: input.fullName,
    }
    this.students.push(row)
    return row
  }

  private strip(row: SchoolWallStudent & { institutionId: string; active: boolean }) {
    const { institutionId: _i, active: _a, ...student } = row
    return student
  }

  tenant = (institutionId: string): SchoolSpaceRepository<SchoolWallTx> => ({
    run: async (member, work) => {
      const mine = () => this.students.filter((s) => s.institutionId === institutionId && s.active)
      const tx: SchoolWallTx = {
        institution: async () => this.institutions.get(institutionId) ?? null,
        teacherClassIds: async (userId) =>
          this.teachers
            .filter((t) => t.institutionId === institutionId && t.userId === userId)
            .map((t) => t.classId),
        wallStudentOfProfile: async (profileId) => {
          const found = mine().find((s) => s.profileId === profileId)
          return found ? this.strip(found) : null
        },
        wallStudents: async (filter) =>
          mine()
            .filter(
              (s) =>
                (!filter.classIds || filter.classIds.includes(s.classId)) &&
                (!filter.grades || filter.grades.includes(s.grade)),
            )
            .map((s) => this.strip(s)),
      }
      if (!member) return { ok: true as const, value: await work(tx, null) }
      const role =
        member.roles.find((r) =>
          this.members.some(
            (m) => m.institutionId === institutionId && m.userId === member.userId && m.role === r,
          ),
        ) ?? null
      if (!role) return { ok: false as const }
      return { ok: true as const, value: await work(tx, role) }
    },
  })
}

const sourceKey = (key: SchoolWallSourceKey) => `${key.profileId}:${key.lessonId}:${key.blockId}`
/** A ordem do hub: o mais novo primeiro (o instante e o id). */
const order = (post: SchoolWallHubPost) => `${post.createdAt}|${post.id}`
/** Revisão final: o hub recusa mais autores que o teto num pedido (`Authors.max`), como o real. */
const tooManyAuthors = (): GatewayResult => ({
  status: 400,
  body: { error: { code: 'VALIDATION_ERROR', message: 'Autores demais.' } },
})

export class FakeSchoolWallGateway implements SchoolWallGateway {
  posts: SchoolWallHubPost[] = []
  sources = new Map<string, SchoolWallSource>()
  queries: SchoolWallHubQuery[] = []
  counts: SchoolWallHubCount[] = []
  /** Quantas vezes as fontes foram lidas no Members. */
  sourcesCalls = 0
  /** Roda depois de o hub gravar a decisão (o Members pode cair entre as duas). */
  afterDecide: (() => void) | null = null
  decisions: SchoolWallHubDecide[] = []
  submits: SchoolWallHubSubmit[] = []
  linkChecks: Array<{ userId: string; institutionId: string; role: string }> = []
  revokedLinks = new Set<string>()
  /** Força o hub a devolver estes envios a mais (a defesa contra o hub torto). */
  leak: SchoolWallHubPost[] = []
  hubDown = false
  membersDown = false
  private clock = Date.parse('2026-12-06T12:00:00.000Z')

  /** O instante com os microssegundos, como o hub grava (o cursor depende dele). */
  private at() {
    this.clock += 1000
    return new Date(this.clock).toISOString().replace('Z', '000Z')
  }

  setSource(key: SchoolWallSourceKey, source: SchoolWallSource | null) {
    if (source) this.sources.set(sourceKey(key), source)
    else this.sources.delete(sourceKey(key))
  }

  /** Um envio já gravado no hub (o que o aluno mandou antes). */
  seed(post: Omit<SchoolWallHubPost, 'createdAt' | 'updatedAt'>) {
    const at = this.at()
    const row = { ...post, createdAt: at, updatedAt: at }
    this.posts.push(row)
    return row
  }

  async checkStaffLink(input: { userId: string; institutionId: string; role: string }) {
    this.linkChecks.push(input)
    return {
      status: 200,
      body: { active: !this.revokedLinks.has(`${input.institutionId}:${input.userId}`) },
    }
  }

  async submitSchoolWall(input: SchoolWallHubSubmit): Promise<GatewayResult> {
    if (this.hubDown) return { status: 503, body: null }
    this.submits.push(input)
    const live = this.posts.find(
      (p) =>
        p.institutionId === input.institutionId &&
        p.profileId === input.profileId &&
        p.blockId === input.blockId &&
        (p.status === 'esperando' || p.status === 'aprovado'),
    )
    if (
      live &&
      live.revision === input.revision &&
      live.contentFingerprint === input.contentFingerprint
    )
      return { status: 200, body: { post: live, created: false } }
    if (live) live.status = 'substituido'
    const at = this.at()
    const post: SchoolWallHubPost = {
      id: crypto.randomUUID(),
      institutionId: input.institutionId,
      profileId: input.profileId,
      classId: input.classId,
      lessonId: input.lessonId,
      blockId: input.blockId,
      revision: input.revision,
      contentFingerprint: input.contentFingerprint,
      title: input.title,
      status: 'esperando',
      reason: null,
      decidedByAccountId: null,
      decidedRole: null,
      decidedAt: null,
      createdAt: at,
      updatedAt: at,
    }
    this.posts.push(post)
    return { status: 201, body: { post, created: true } }
  }

  async querySchoolWall(input: SchoolWallHubQuery): Promise<GatewayResult> {
    if (this.hubDown) return { status: 503, body: null }
    this.queries.push(structuredClone(input))
    if (input.authors.length > SCHOOL_WALL_AUTHORS_MAX) return tooManyAuthors()
    const newer = (p: SchoolWallHubPost) =>
      this.posts.some(
        (other) =>
          other.institutionId === p.institutionId &&
          other.profileId === p.profileId &&
          other.lessonId === p.lessonId &&
          other.blockId === p.blockId &&
          order(other) > order(p),
      )
    const rows = [
      ...this.posts.filter(
        (p) =>
          p.institutionId === input.institutionId &&
          input.authors.includes(p.profileId) &&
          input.statuses.includes(p.status) &&
          (!input.postId || p.id === input.postId) &&
          (!input.cursor || order(p) < input.cursor) &&
          (!input.latestPerGame || !newer(p)),
      ),
      ...this.leak,
    ].sort((a, b) => (order(a) < order(b) ? 1 : -1))
    const items = rows.slice(0, input.limit)
    const last = items.at(-1)
    return {
      status: 200,
      body: { items, nextCursor: rows.length > input.limit && last ? order(last) : null },
    }
  }

  async countSchoolWall(input: SchoolWallHubCount): Promise<GatewayResult> {
    if (this.hubDown) return { status: 503, body: null }
    this.counts.push(structuredClone(input))
    if (input.authors.length > SCHOOL_WALL_AUTHORS_MAX) return tooManyAuthors()
    const counts = new Map<string, number>()
    for (const p of this.posts)
      if (
        p.institutionId === input.institutionId &&
        input.authors.includes(p.profileId) &&
        input.statuses.includes(p.status)
      )
        counts.set(p.profileId, (counts.get(p.profileId) ?? 0) + 1)
    return {
      status: 200,
      body: { counts: [...counts].map(([profileId, count]) => ({ profileId, count })) },
    }
  }

  async decideSchoolWall(input: SchoolWallHubDecide): Promise<GatewayResult> {
    if (this.hubDown) return { status: 503, body: null }
    this.decisions.push(structuredClone(input))
    if (input.authors.length > SCHOOL_WALL_AUTHORS_MAX) return tooManyAuthors()
    const post = this.posts.find(
      (p) => p.id === input.postId && p.institutionId === input.institutionId,
    )
    if (!post || !input.authors.includes(post.profileId))
      return { status: 404, body: { error: { code: 'SCHOOL_WALL_POST_NOT_FOUND' } } }
    const target =
      input.decision === 'aprovar'
        ? 'aprovado'
        : input.decision === 'recusar'
          ? 'recusado'
          : 'retirado'
    if (input.decision === 'retirar' ? post.status !== 'aprovado' : post.status !== 'esperando')
      return { status: 409, body: { error: { code: 'SCHOOL_WALL_ALREADY_DECIDED' } } }
    if (
      input.decision !== 'retirar' &&
      (post.revision !== input.revision || post.contentFingerprint !== input.contentFingerprint)
    )
      return { status: 409, body: { error: { code: 'SCHOOL_WALL_SOURCE_CHANGED' } } }
    post.status = target
    post.reason = target === 'aprovado' ? null : input.reason
    post.decidedByAccountId = input.actor.accountId
    post.decidedRole = input.actor.role
    post.decidedAt = this.at()
    this.afterDecide?.()
    return { status: 200, body: { post } }
  }

  async withdrawSchoolWall(input: SchoolWallHubWithdraw): Promise<GatewayResult> {
    if (this.hubDown) return { status: 503, body: null }
    const post = this.posts.find(
      (p) =>
        p.id === input.postId &&
        p.institutionId === input.institutionId &&
        p.profileId === input.profileId,
    )
    if (!post) return { status: 404, body: { error: { code: 'SCHOOL_WALL_POST_NOT_FOUND' } } }
    post.status = 'cancelado'
    return { status: 200, body: { post } }
  }

  async schoolWallSources(input: { items: SchoolWallSourceKey[] }): Promise<GatewayResult> {
    this.sourcesCalls += 1
    if (this.membersDown) return { status: 503, body: null }
    return {
      status: 200,
      body: {
        items: input.items.map((key) => ({
          ...key,
          source: this.sources.get(sourceKey(key)) ?? null,
        })),
      },
    }
  }

  async schoolWallDownload(
    input: SchoolWallSourceKey & { revision: number; contentFingerprint: string },
  ): Promise<GatewayResult> {
    if (this.membersDown) return { status: 503, body: null }
    const source = this.sources.get(sourceKey(input))
    if (
      !source ||
      source.revision !== input.revision ||
      source.contentFingerprint !== input.contentFingerprint
    )
      return { status: 409, body: { error: { code: 'SCHOOL_WALL_SOURCE_CHANGED' } } }
    return {
      status: 200,
      body: {
        profileId: input.profileId,
        lessonId: input.lessonId,
        blockId: input.blockId,
        item: { revision: source.revision, contentFingerprint: source.contentFingerprint },
        storageRef: 'subject-lesson-creations/v1/learner_profile/x',
        parts: [],
        generationCreatedAt: '2026-12-01T10:00:00.123456Z',
      },
    }
  }
}
