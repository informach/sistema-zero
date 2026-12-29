import { describe, expect, test } from 'bun:test'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { InstitutionSchoolAccessService } from '../../src/application/institution-school-access.service'
import { InstitutionSchoolWallService } from '../../src/application/institution-school-wall.service'
import type { GatewayResult } from '../../src/domain/invitation'
import type { SchoolAccessGateway } from '../../src/domain/school-access'
import { createServer } from '../../src/interfaces/http/server'
import {
  FakeInstitutionsGateway,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  inMemoryEnrollments,
  silentLogger,
} from '../fakes/in-memory'
import { inMemoryIdentity } from '../fakes/in-memory-identity'
import { FakeSchoolWallGateway, InMemorySchoolWallWorld } from '../fakes/in-memory-school-wall'

const TOKEN = 'token-interno-de-teste-123'
const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const QUINTO_B = '10000000-0000-4000-8000-000000000001'
const ANA = '20000000-0000-4000-8000-000000000001'
const BRUNO = '20000000-0000-4000-8000-000000000002'
const ANA_FAMILIA = '20000000-0000-4000-8000-000000000009'
const PAULA = '30000000-0000-4000-8000-000000000001'
const SESSAO = '55555555-5555-4555-8555-555555555555'
const LESSON = '40000000-0000-4000-8000-000000000001'
const FP = `v2:${'1'.repeat(64)}`

const notUsed = (): GatewayResult => {
  throw new Error('não usado nas rotas do mural')
}

function montar() {
  const staff = new InMemoryStaffRepository()
  const store = new InMemoryInvitationStore(staff)
  const legacy = new FakeInstitutionsGateway()
  const world = new InMemorySchoolWallWorld()
  const gateway = new FakeSchoolWallGateway()
  world.addSchool(A)
  world.addStudent(A, {
    profileId: ANA,
    classId: QUINTO_B,
    className: '5º ano B',
    grade: 'ef5',
    fullName: 'Ana Clara Ferreira',
  })
  world.addStudent(A, {
    profileId: BRUNO,
    classId: QUINTO_B,
    className: '5º ano B',
    grade: 'ef5',
    fullName: 'Bruno Tavares',
  })
  world.members.push({ institutionId: A, userId: PAULA, role: 'professor' })
  world.teachers.push({ institutionId: A, classId: QUINTO_B, userId: PAULA })
  const resolves: string[] = []
  // O Auth: a família ligou o perfil que já tinha (ANA_FAMILIA) à matrícula da Ana.
  const auth: SchoolAccessGateway = {
    ensureLearnerProfile: async () => notUsed(),
    issueSchoolTickets: async () => notUsed(),
    issueSchoolBadges: async () => notUsed(),
    revokeSchoolLearner: async () => notUsed(),
    createSchoolDeviceCode: async () => notUsed(),
    listSchoolDevices: async () => notUsed(),
    revokeSchoolDevice: async () => notUsed(),
    resolveSchoolProfiles: async (input) => {
      if ('profileId' in input) resolves.push(input.profileId)
      return {
        status: 200,
        body: {
          links:
            'profileId' in input && input.profileId === ANA_FAMILIA
              ? [
                  {
                    institutionId: A,
                    registrationId: '60000000-0000-4000-8000-000000000001',
                    profileId: ANA_FAMILIA,
                    provisional: false,
                  },
                ]
              : [],
        },
      }
    },
  }
  const access = new InstitutionSchoolAccessService({
    tenant: () => {
      throw new Error('não usado nas rotas do mural')
    },
    gateway: { ...auth, checkStaffLink: legacy.checkStaffLink.bind(legacy) },
    links: {
      async apply(list) {
        let changed = 0
        for (const link of list) {
          const ana = world.students.find((s) => s.profileId === ANA)
          if (ana && link.profileId === ANA_FAMILIA) {
            ana.profileId = ANA_FAMILIA
            changed++
          }
        }
        return changed
      },
      async hasOpenEnrollment(institutionId, profileId) {
        return world.students.some(
          (s) => s.institutionId === institutionId && s.profileId === profileId,
        )
      },
    },
    logger: silentLogger,
  })
  const wall = new InstitutionSchoolWallService({
    tenant: world.tenant,
    gateway,
    logger: silentLogger,
  })
  const server = createServer({
    logger: silentLogger,
    service: new InstitutionAdminService(staff),
    people: new InstitutionPeopleService({
      identity: inMemoryIdentity(store, legacy),
      tenant: (id) => store.tenant(id),
      lookup: store,
      gateway: legacy,
      communityUrl: null,
      logger: silentLogger,
    }),
    enrollments: inMemoryEnrollments(staff, store, legacy).service,
    schoolAccess: access,
    schoolWall: wall,
    requireAdminEnabled: true,
    internalToken: TOKEN,
    readiness: async () => {},
  })
  return { server, world, gateway, resolves }
}

type Server = ReturnType<typeof montar>['server']

async function call(
  server: Server,
  method: string,
  path: string,
  headers: Record<string, string>,
  body?: unknown,
) {
  const res = await server.handle(
    new Request(`http://local${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  )
  const text = await res.text()
  return {
    status: res.status,
    cache: res.headers.get('cache-control'),
    body: (text ? JSON.parse(text) : null) as Record<string, unknown> | null,
  }
}

function cracha(profileId: string, extra: Record<string, string> = {}) {
  return {
    'x-internal-token': TOKEN,
    'x-auth-user-id': profileId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-kids-context': 'school',
    'x-auth-kids-session-id': SESSAO,
    'x-auth-kids-institution-id': A,
    ...extra,
  }
}

const paula = {
  'x-internal-token': TOKEN,
  'x-auth-user-id': PAULA,
  'x-auth-user-role': 'customer',
  'x-auth-user-status': 'active',
  'x-auth-institutions': `${A}:escola:professor`,
}

function aprovado(gateway: FakeSchoolWallGateway, profileId: string) {
  const blockId = crypto.randomUUID()
  gateway.setSource(
    { profileId, lessonId: LESSON, blockId },
    { revision: 1, contentFingerprint: FP, title: 'O farol que pisca' },
  )
  return gateway.seed({
    id: crypto.randomUUID(),
    institutionId: A,
    profileId,
    classId: QUINTO_B,
    lessonId: LESSON,
    blockId,
    revision: 1,
    contentFingerprint: FP,
    title: 'O farol que pisca',
    status: 'aprovado',
    reason: null,
    decidedByAccountId: PAULA,
    decidedRole: 'professor',
    decidedAt: '2026-12-06T11:00:00.000Z',
  })
}

describe('C4: as rotas do mural da escola no serviço das escolas', () => {
  test('o tablet: só a sessão do crachá, sem cache, com a matrícula de agora', async () => {
    const { server, gateway } = montar()
    const post = aprovado(gateway, BRUNO)
    const list = await call(
      server,
      'GET',
      '/institutions/school-student/wall?view=todos',
      cracha(ANA),
    )
    expect([list.status, list.cache]).toEqual([200, 'private, no-store'])
    expect((list.body?.items as { authorNickname: string }[]).map((i) => i.authorNickname)).toEqual(
      ['Bruno T.'],
    )
    // Revisão do C4: o cursor torto é 400 com o código (nunca a primeira página de novo).
    const torto = await call(
      server,
      'GET',
      '/institutions/school-student/wall?view=todos&cursor=torto',
      cracha(ANA),
    )
    expect([torto.status, (torto.body?.error as { code: string }).code]).toEqual([
      400,
      'SCHOOL_WALL_INVALID',
    ])
    // A sessão do aluno de casa, o responsável ou sem a escola da claim: fora.
    const casa: Record<string, string> = cracha(ANA, { 'x-auth-kids-context': 'student' })
    expect((await call(server, 'GET', '/institutions/school-student/wall', casa)).status).toBe(401)
    expect(
      (
        await call(
          server,
          'GET',
          '/institutions/school-student/wall',
          cracha(ANA, { 'x-auth-account-id': PAULA }),
        )
      ).status,
    ).toBe(403)
    expect(
      (
        await call(server, 'GET', '/institutions/school-student/wall', {
          ...cracha(ANA),
          'x-internal-token': 'x',
        })
      ).status,
    ).toBe(401)
    const played = await call(
      server,
      'POST',
      `/institutions/school-student/wall/posts/${post.id}/play`,
      cracha(ANA),
      {},
    )
    expect(played.status).toBe(200)
    const detail = await call(
      server,
      'GET',
      `/institutions/school-student/wall/posts/${crypto.randomUUID()}`,
      cracha(ANA),
    )
    expect([detail.status, (detail.body?.error as { code: string }).code]).toEqual([
      404,
      'SCHOOL_WALL_POST_NOT_FOUND',
    ])
  })

  test('o perfil da família ligado depois do bilhete: a matrícula é corrigida pelo Auth uma vez', async () => {
    const { server, gateway, resolves } = montar()
    aprovado(gateway, BRUNO)
    const list = await call(server, 'GET', '/institutions/school-student/wall', cracha(ANA_FAMILIA))
    expect(list.status).toBe(200)
    expect(resolves).toEqual([ANA_FAMILIA])
    // Sem matrícula nem depois da correção: 404.
    const other = await call(
      server,
      'GET',
      '/institutions/school-student/wall',
      cracha(crypto.randomUUID()),
    )
    expect(other.status).toBe(404)
  })

  test('mandar e o corpo torto; a recusa do mural com o código e o status', async () => {
    const { server, gateway } = montar()
    const blockId = crypto.randomUUID()
    const body = {
      lessonId: LESSON,
      blockId,
      revision: 1,
      contentFingerprint: FP,
      requestId: crypto.randomUUID(),
    }
    const refused = await call(
      server,
      'POST',
      '/institutions/school-student/wall/posts',
      cracha(ANA),
      body,
    )
    expect([refused.status, (refused.body?.error as { code: string }).code]).toEqual([
      409,
      'SCHOOL_WALL_NOT_PUBLISHABLE',
    ])
    gateway.setSource(
      { profileId: ANA, lessonId: LESSON, blockId },
      { revision: 1, contentFingerprint: FP, title: 'O farol que pisca' },
    )
    const sent = await call(
      server,
      'POST',
      '/institutions/school-student/wall/posts',
      cracha(ANA),
      body,
    )
    expect(sent.status).toBe(201)
    const again = await call(
      server,
      'POST',
      '/institutions/school-student/wall/posts',
      cracha(ANA),
      body,
    )
    expect(again.status).toBe(200)
    const invalid = await call(
      server,
      'POST',
      '/institutions/school-student/wall/posts',
      cracha(ANA),
      {
        ...body,
        contentFingerprint: 'x',
      },
    )
    expect([invalid.status, (invalid.body?.error as { code: string }).code]).toEqual([
      400,
      'SCHOOL_WALL_INVALID',
    ])
  })

  test('a equipe: só com o vínculo de escola do cabeçalho; a professora revisa e decide', async () => {
    const { server, gateway } = montar()
    const blockId = crypto.randomUUID()
    gateway.setSource(
      { profileId: BRUNO, lessonId: LESSON, blockId },
      { revision: 1, contentFingerprint: FP, title: 'O farol que pisca' },
    )
    const waiting = gateway.seed({
      id: crypto.randomUUID(),
      institutionId: A,
      profileId: BRUNO,
      classId: QUINTO_B,
      lessonId: LESSON,
      blockId,
      revision: 1,
      contentFingerprint: FP,
      title: 'O farol que pisca',
      status: 'esperando',
      reason: null,
      decidedByAccountId: null,
      decidedRole: null,
      decidedAt: null,
    })
    const base = `/institutions/space/${A}/school/wall`
    const semVinculo = await call(server, 'GET', base, {
      ...paula,
      'x-auth-institutions': `${crypto.randomUUID()}:escola:professor`,
    })
    expect(semVinculo.status).toBe(403)
    // O aluno no tablet nunca chega às rotas da equipe.
    expect((await call(server, 'GET', base, cracha(ANA))).status).toBe(403)
    const review = await call(server, 'GET', `${base}?classId=${QUINTO_B}`, paula)
    expect([review.status, review.body?.pendingCount]).toEqual([200, 1])
    const attention = await call(server, 'GET', `${base}/attention`, paula)
    expect(attention.body).toEqual({ pending: 1, classes: [{ classId: QUINTO_B, pending: 1 }] })
    const played = await call(server, 'POST', `${base}/posts/${waiting.id}/play`, paula, {})
    expect(played.status).toBe(200)
    const decided = await call(server, 'POST', `${base}/posts/${waiting.id}/decision`, paula, {
      decision: 'aprovar',
      revision: 1,
      contentFingerprint: FP,
    })
    expect([decided.status, (decided.body?.post as { state: string }).state]).toEqual([
      200,
      'no_mural',
    ])
    // O suporte (entrando como a professora) não decide.
    const suporte = await call(
      server,
      'POST',
      `${base}/posts/${waiting.id}/decision`,
      { ...paula, 'x-auth-impersonator-id': PAULA },
      { decision: 'retirar', revision: 1, contentFingerprint: FP },
    )
    expect(suporte.status).toBe(403)
  })
})
