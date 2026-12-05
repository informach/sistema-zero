import { describe, expect, test } from 'bun:test'
import type { SchoolProfileLink, SchoolProfileResolveRequest } from '@sistemazero/core/institutions'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { InstitutionSchoolAccessService } from '../../src/application/institution-school-access.service'
import { InstitutionSchoolActivitiesService } from '../../src/application/institution-school-activities.service'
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
import { FakeActivitiesGateway, InMemoryActivitiesWorld } from '../fakes/in-memory-activities'
import { inMemoryIdentity } from '../fakes/in-memory-identity'

const TOKEN = 'token-interno-de-teste-123'
const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const PAULA = '22222222-2222-4222-8222-000000000001'
const PERFIL = '33333333-3333-4333-8333-000000000001'
const FAMILIA = '33333333-3333-4333-8333-000000000002'
const SESSAO = '55555555-5555-4555-8555-555555555555'
const AULA = 'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1'

const notUsed = (): GatewayResult => {
  throw new Error('não usado nas rotas do aluno')
}

function montar() {
  const staff = new InMemoryStaffRepository()
  const store = new InMemoryInvitationStore(staff)
  const legacy = new FakeInstitutionsGateway()
  const world = new InMemoryActivitiesWorld()
  const gateway = new FakeActivitiesGateway()
  world.addSchool(A)
  world.addSchool(B)
  world.addMember(A, PAULA, ['professor'], 'Paula')
  const sexto = world.addClass(A, { name: '6º A', grade: 'ef6' }, [PAULA])
  const ana = world.addStudent(A, sexto, 'Ana Clara', { profileId: PERFIL })
  gateway.contents.set(AULA, {
    kind: 'jornada_aula',
    id: AULA,
    revisionId: 'e0e0e0e0-e0e0-4e0e-8e0e-000000000001',
    title: 'Mova a nave',
    parentId: 'd2d2d2d2-d2d2-4d2d-8d2d-d2d2d2d2d2d2',
    parentTitle: 'Nave Contra Asteroides',
    number: 2,
    librarySlug: null,
    available: true,
  })
  // O Auth: o cadastro da Ana (na fake, o id da matrícula) e o perfil de agora dela.
  const authLinks: SchoolProfileLink[] = []
  const resolves: SchoolProfileResolveRequest[] = []
  const openChecks: string[] = []
  const auth: SchoolAccessGateway = {
    ensureLearnerProfile: async () => notUsed(),
    issueSchoolTickets: async () => notUsed(),
    issueSchoolBadges: async () => notUsed(),
    revokeSchoolLearner: async () => notUsed(),
    createSchoolDeviceCode: async () => notUsed(),
    listSchoolDevices: async () => notUsed(),
    revokeSchoolDevice: async () => notUsed(),
    resolveSchoolProfiles: async (input) => {
      resolves.push(input)
      return {
        status: 200,
        body: {
          links: authLinks.filter(
            (link) => 'profileId' in input && link.profileId === input.profileId,
          ),
        },
      }
    },
  }
  const access = new InstitutionSchoolAccessService({
    tenant: () => {
      throw new Error('não usado nas rotas do aluno')
    },
    gateway: { ...auth, checkStaffLink: legacy.checkStaffLink.bind(legacy) },
    links: {
      async apply(list) {
        let changed = 0
        for (const link of list)
          for (const e of world.state.enrollments)
            if (
              e.institutionId === link.institutionId &&
              e.enrollmentId === link.registrationId &&
              e.status !== 'encerrada' &&
              e.profileId !== link.profileId
            ) {
              e.profileId = link.profileId
              changed++
            }
        return changed
      },
      async hasOpenEnrollment(institutionId, profileId) {
        openChecks.push(profileId)
        return world.state.enrollments.some(
          (e) =>
            e.institutionId === institutionId &&
            e.profileId === profileId &&
            e.status !== 'encerrada',
        )
      },
    },
    logger: silentLogger,
  })
  const activities = new InstitutionSchoolActivitiesService({
    tenant: (id) => world.tenant(id),
    system: world.system(),
    gateway,
    logger: silentLogger,
    clock: () => new Date('2027-03-09T15:00:00.000Z'),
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
    activities,
    schoolAccess: access,
    requireAdminEnabled: true,
    internalToken: TOKEN,
    readiness: async () => {},
  })
  return { server, world, sexto, ana, authLinks, resolves, openChecks }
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

/** A sessão do crachá como a borda injeta (só depois de conferir a sessão no Auth). */
function cracha(profileId: string, institutionId = A, extra: Record<string, string> = {}) {
  return {
    'x-internal-token': TOKEN,
    'x-auth-user-id': profileId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-kids-context': 'school',
    'x-auth-kids-session-id': SESSAO,
    'x-auth-kids-institution-id': institutionId,
    ...extra,
  }
}

async function atribuir(server: Server, sexto: string) {
  const paula = {
    'x-internal-token': TOKEN,
    'x-auth-user-id': PAULA,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-institutions': `${A}:escola:professor`,
  }
  const criada = await call(server, 'POST', `/institutions/space/${A}/school/activities`, paula, {
    classId: sexto,
    content: { kind: 'jornada_aula', lessonId: AULA },
    instruction: 'Mova a nave e teste as bordas.',
    open: true,
  })
  return (criada.body?.activity as { id: string }).id
}

describe('rotas do aluno no tablet da escola (E5)', () => {
  test('só a sessão do crachá chega: o aluno da família, o responsável e o suporte não', async () => {
    const { server, sexto } = montar()
    await atribuir(server, sexto)
    const base = '/institutions/school-student/activities'
    const semToken = await call(server, 'GET', base, { ...cracha(PERFIL), 'x-internal-token': 'x' })
    expect(semToken.status).toBe(401)
    for (const context of [undefined, 'student', 'parent']) {
      const headers: Record<string, string> = cracha(PERFIL)
      if (context) headers['x-auth-kids-context'] = context
      else delete headers['x-auth-kids-context']
      expect((await call(server, 'GET', base, headers)).status).toBe(401)
    }
    const semEscola: Record<string, string> = cracha(PERFIL)
    delete semEscola['x-auth-kids-institution-id']
    expect((await call(server, 'GET', base, semEscola)).status).toBe(401)
    const forgedHeaders: Record<string, string>[] = [
      { 'x-auth-account-id': PAULA },
      { 'x-auth-impersonator-id': PAULA },
      { 'x-auth-regular-session-id': SESSAO },
    ]
    for (const extra of forgedHeaders)
      expect((await call(server, 'GET', base, cracha(PERFIL, A, extra))).status).toBe(403)
    const ok = await call(server, 'GET', base, cracha(PERFIL))
    expect([ok.status, ok.cache]).toEqual([200, 'private, no-store'])
    expect((ok.body?.activities as { content: { title: string } }[])[0]?.content.title).toBe(
      'Mova a nave',
    )
  })

  test('o aluno matriculado sem atividade recebe a lista vazia sem perguntar nada ao Auth', async () => {
    const { server, resolves, openChecks } = montar()
    const vazia = await call(
      server,
      'GET',
      '/institutions/school-student/activities',
      cracha(PERFIL),
    )
    expect([vazia.status, vazia.body?.activities]).toEqual([200, []])
    expect(openChecks).toEqual([])
    expect(resolves).toEqual([])
  })

  test('a escola é a da claim: o mesmo perfil com outra escola não vê nada', async () => {
    const { server, sexto, resolves } = montar()
    await atribuir(server, sexto)
    const outra = await call(
      server,
      'GET',
      '/institutions/school-student/activities',
      cracha(PERFIL, B),
    )
    expect(outra.body?.activities).toEqual([])
    expect(resolves).toEqual([{ profileId: PERFIL, institutionId: B }])
  })

  test('abrir, ler e mandar recado; o perfil da família ligado corrige a matrícula na hora', async () => {
    const { server, sexto, ana, world, authLinks } = montar()
    const activityId = await atribuir(server, sexto)
    const base = `/institutions/school-student/activities/${activityId}`
    expect((await call(server, 'POST', `${base}/open`, cracha(PERFIL))).status).toBe(200)
    const enviado = await call(server, 'POST', `${base}/messages`, cracha(PERFIL), {
      body: 'Terminei a parte 1!',
    })
    expect(enviado.status).toBe(201)
    const conversa = await call(server, 'GET', `${base}/thread`, cracha(PERFIL))
    expect((conversa.body?.messages as { body: string }[]).map((m) => m.body)).toEqual([
      'Terminei a parte 1!',
    ])
    // A família resgatou o bilhete ligando o perfil que já tinha: o Auth diz que a Ana é a FAMILIA.
    const antes = await call(server, 'POST', `${base}/open`, cracha(FAMILIA))
    expect(antes.status).toBe(404)
    authLinks.push({
      institutionId: A,
      registrationId: ana,
      profileId: FAMILIA,
      provisional: false,
    })
    const depois = await call(server, 'POST', `${base}/open`, cracha(FAMILIA))
    expect(depois.status).toBe(200)
    expect(world.state.enrollments.find((e) => e.enrollmentId === ana)?.profileId).toBe(FAMILIA)
    // O provisório antigo não alcança mais a atividade.
    expect((await call(server, 'POST', `${base}/open`, cracha(PERFIL))).status).toBe(404)
  })
})
