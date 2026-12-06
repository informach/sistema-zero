import { describe, expect, test } from 'bun:test'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { InstitutionSchoolService } from '../../src/application/institution-school.service'
import { InstitutionSchoolAdminService } from '../../src/application/institution-school-admin.service'
import { InstitutionSchoolWorkshopsService } from '../../src/application/institution-school-workshops.service'
import { createServer } from '../../src/interfaces/http/server'
import {
  FakeInstitutionsGateway,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  inMemoryEnrollments,
  silentLogger,
} from '../fakes/in-memory'
import { inMemoryIdentity } from '../fakes/in-memory-identity'
import { acceptedStaff, InMemorySchoolWorld } from '../fakes/in-memory-school'

// Oficinas da escola, E-2: a gestão e a coordenação delegam as ações das oficinas a pessoas da
// equipe, dentro do contrato; o Members pergunta a autoridade atual a cada operação.
const TOKEN = 'token-interno-de-teste-123'
const EQUIPE = { id: '11111111-1111-4111-8111-111111111111', name: 'Equipe' }
const RENATA = '22222222-2222-4222-8222-000000000001'
const CARLA = '22222222-2222-4222-8222-000000000002'
const PAULA = '22222222-2222-4222-8222-000000000003'
const BETO = '22222222-2222-4222-8222-000000000004'
const DUDA = '22222222-2222-4222-8222-000000000005'
const ESTRANHA = '22222222-2222-4222-8222-000000000009'
const LIMITES = {
  educatorsPerUnit: 2,
  simultaneousRooms: 1,
  formats: ['onsite', 'classroom'],
  studentsPerEncounter: 40,
  endsOn: '2027-06-30',
}

async function montar(opcoes: { oficinas?: boolean } = {}) {
  const staff = new InMemoryStaffRepository()
  const store = new InMemoryInvitationStore(staff)
  const world = new InMemorySchoolWorld(staff, store)
  const gateway = new FakeInstitutionsGateway()
  const relogio = { now: new Date('2027-03-01T15:00:00Z') }
  const clock = () => relogio.now
  const deps = { tenant: (id: string) => world.tenant(id), gateway, logger: silentLogger, clock }
  const schools = new InstitutionSchoolService(deps)
  const admin = new InstitutionSchoolAdminService({
    repo: world.staffRepository(),
    logger: silentLogger,
    clock,
  })
  const workshops = new InstitutionSchoolWorkshopsService(deps)
  const server = createServer({
    logger: silentLogger,
    service: new InstitutionAdminService(staff),
    people: new InstitutionPeopleService({
      identity: inMemoryIdentity(store, gateway),
      tenant: (id) => store.tenant(id),
      lookup: store,
      gateway,
      communityUrl: null,
      logger: silentLogger,
    }),
    enrollments: inMemoryEnrollments(staff, store, gateway).service,
    schools,
    schoolAdmin: admin,
    schoolWorkshops: workshops,
    requireAdminEnabled: true,
    internalToken: TOKEN,
    readiness: async () => {},
  })
  const criar = async (slug: string) => {
    const created = await staff.createInstitution({
      kind: 'escola',
      name: `Escola ${slug}`,
      slug,
      contractModes: ['grade'],
      document: null,
      createdBy: EQUIPE.id,
    })
    if (!created) throw new Error('seed')
    await staff.updateInstitution(created.id, { status: 'em_uso' })
    return created.id
  }
  const A = await criar('escola-a')
  const B = await criar('escola-b')
  for (const [userId, name, role] of [
    [RENATA, 'Renata', 'gestao'],
    [CARLA, 'Carla', 'coordenacao'],
    [PAULA, 'Paula', 'professor'],
    [BETO, 'Beto', 'professor'],
    [DUDA, 'Duda', 'professor'],
  ] as const)
    acceptedStaff(store, A, { userId, email: `${name.toLowerCase()}@a.edu.br`, name, role })
  const gestora = { userId: RENATA, name: 'Renata', roles: ['gestao' as const] }
  const ano = await schools.createYear(
    A,
    { label: '2027', startsOn: '2027-02-01', endsOn: '2027-12-15', status: 'ativo' },
    gestora,
  )
  const quinto = await schools.createClass(
    A,
    { schoolYearId: ano.id, name: '5º ano B', grade: 'ef5', shift: 'tarde', capacity: 30 },
    gestora,
  )
  const contrato = await admin.createContract(
    A,
    { seats: 20, startsOn: '2027-02-01', endsOn: '2027-12-31' },
    EQUIPE,
  )
  if (opcoes.oficinas !== false)
    await admin.setModules(
      A,
      contrato.id,
      { modules: [{ module: 'oficinas', allClasses: true, workshopLimits: LIMITES }] },
      EQUIPE,
    )
  await admin.activate(A, contrato.id, EQUIPE)
  return { server, store, relogio, A, B, quinto: quinto.id }
}

type Server = Awaited<ReturnType<typeof montar>>['server']

function espaco(userId: string, institutionId: string, role: string): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': userId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-institutions': `${institutionId}:escola:${role}`,
  }
}

const MEMBERS = {
  'content-type': 'application/json',
  'x-internal-token': TOKEN,
  'x-consumer-id': 'members',
}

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
      headers,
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

const mensagem = (r: { body: Record<string, unknown> | null }) =>
  (r.body?.error as { message?: string } | undefined)?.message

const delegacao = (userId: string, extra: Record<string, unknown> = {}) => ({
  userId,
  label: 'professor',
  actions: ['conduct', 'assist'],
  allClasses: true,
  classIds: [],
  formats: ['onsite'],
  startsOn: '2027-03-01',
  endsOn: null,
  ...extra,
})

describe('E-2: a delegação de educador das oficinas da escola', () => {
  test('a coordenação concede dentro do contrato; o professor e a outra escola não', async () => {
    const { server, A, B, quinto } = await montar()
    const base = `/institutions/space/${A}/school/educator-delegations`
    const concedida = await call(
      server,
      'POST',
      base,
      espaco(CARLA, A, 'coordenacao'),
      delegacao(PAULA, { allClasses: false, classIds: [quinto], actions: ['assist', 'conduct'] }),
    )
    expect([concedida.status, concedida.cache]).toEqual([201, 'private, no-store'])
    // Guardada na ordem da régua; sem fim, vale até o fim das oficinas.
    expect(concedida.body?.delegation).toMatchObject({
      userId: PAULA,
      name: 'Paula',
      actions: ['conduct', 'assist'],
      classIds: [quinto],
      endsOn: '2027-06-30',
      status: 'ativa',
    })
    expect(
      (await call(server, 'POST', base, espaco(PAULA, A, 'professor'), delegacao(BETO))).status,
    ).toBe(403)
    expect((await call(server, 'GET', base, espaco(PAULA, A, 'professor'))).status).toBe(403)
    expect(
      (
        await call(
          server,
          'GET',
          `/institutions/space/${B}/school/educator-delegations`,
          espaco(RENATA, A, 'gestao'),
        )
      ).status,
    ).toBe(403)
    const lista = await call(server, 'GET', base, espaco(RENATA, A, 'gestao'))
    expect(lista.body).toMatchObject({ limits: LIMITES, educatorsInUse: 1 })
    expect((lista.body?.delegations as unknown[]).length).toBe(1)
  })

  test('recusas: fora da equipe, formato fora do contrato, a mesma pessoa duas vezes e o teto', async () => {
    const { server, A, B } = await montar()
    const base = `/institutions/space/${A}/school/educator-delegations`
    const gestao = espaco(RENATA, A, 'gestao')
    const fora = await call(server, 'POST', base, gestao, delegacao(ESTRANHA))
    expect([fora.status, mensagem(fora)]).toEqual([400, 'Escolha uma pessoa da equipe da escola.'])
    const formato = await call(
      server,
      'POST',
      base,
      gestao,
      delegacao(PAULA, { formats: ['guided_group'] }),
    )
    expect([formato.status, mensagem(formato)]).toEqual([
      400,
      'O contrato não tem o formato grupo guiado online.',
    ])
    const turmaDeOutra = await call(
      server,
      'POST',
      base,
      gestao,
      delegacao(PAULA, { allClasses: false, classIds: [B] }),
    )
    expect(turmaDeOutra.status).toBe(400)
    const staff = await call(server, 'POST', base, gestao, { ...delegacao(PAULA), staff: true })
    expect(staff.status).toBe(400)
    expect((await call(server, 'POST', base, gestao, delegacao(PAULA))).status).toBe(201)
    const repetida = await call(server, 'POST', base, gestao, delegacao(PAULA))
    expect(repetida.status).toBe(409)
    expect((await call(server, 'POST', base, gestao, delegacao(BETO))).status).toBe(201)
    // Duas pessoas é o teto do contrato (monitores incluídos).
    const teto = await call(server, 'POST', base, gestao, delegacao(DUDA, { label: 'monitor' }))
    expect([teto.status, mensagem(teto)]).toEqual([
      409,
      'O contrato tem até 2 educadores nas oficinas (monitores incluídos). Revogue uma delegação antes de conceder outra.',
    ])
  })

  test('sem as Oficinas no contrato em vigor, nada é concedido', async () => {
    const { server, A } = await montar({ oficinas: false })
    const r = await call(
      server,
      'POST',
      `/institutions/space/${A}/school/educator-delegations`,
      espaco(RENATA, A, 'gestao'),
      delegacao(PAULA),
    )
    expect([r.status, mensagem(r)]).toEqual([
      409,
      'A escola não tem as Oficinas no contrato em vigor.',
    ])
  })

  test('a autoridade para o Members: ação, turma e formato; revogar, vencer e sair da equipe recusam', async () => {
    const { server, store, relogio, A, quinto } = await montar()
    const base = `/institutions/space/${A}/school/educator-delegations`
    const gestao = espaco(RENATA, A, 'gestao')
    const concedida = await call(
      server,
      'POST',
      base,
      gestao,
      delegacao(PAULA, { allClasses: false, classIds: [quinto] }),
    )
    const id = (concedida.body?.delegation as { id: string }).id
    const autoridade = (extra: Record<string, unknown> = {}) =>
      call(server, 'POST', '/institutions/internal/school-workshops/authority', MEMBERS, {
        institutionId: A,
        userId: PAULA,
        action: 'conduct',
        classId: quinto,
        format: 'onsite',
        ...extra,
      })
    expect((await autoridade()).body).toEqual({ allowed: true, delegationId: id })
    for (const recusa of [
      { action: 'schedule' },
      { format: 'classroom' },
      { userId: BETO },
      { classId: ESTRANHA },
    ])
      expect((await autoridade(recusa)).body).toEqual({ allowed: false, delegationId: null })
    // Só o consumidor members, sem identidade de usuário.
    const semConsumidor = await call(
      server,
      'POST',
      '/institutions/internal/school-workshops/authority',
      { 'content-type': 'application/json', 'x-internal-token': TOKEN },
      { institutionId: A, userId: PAULA, action: 'conduct', classId: quinto, format: 'onsite' },
    )
    expect(semConsumidor.status).toBe(403)
    // Sair da equipe recusa na hora, sem revogar.
    const convite = store.rows.find((r) => r.institutionId === A && r.acceptedUserId === PAULA)
    if (!convite) throw new Error('seed')
    convite.status = 'ended'
    expect((await autoridade()).body).toEqual({ allowed: false, delegationId: null })
    convite.status = 'accepted'
    // Depois do fim das oficinas, a delegação venceu.
    relogio.now = new Date('2027-07-02T15:00:00Z')
    expect((await autoridade()).body).toEqual({ allowed: false, delegationId: null })
    relogio.now = new Date('2027-03-02T15:00:00Z')
    const revogada = await call(server, 'POST', `${base}/${id}/revoke`, gestao)
    expect(revogada.body?.delegation).toMatchObject({ id, status: 'revogada' })
    expect((await autoridade()).body).toEqual({ allowed: false, delegationId: null })
    // Revogar de novo é 404; depois de revogar, a pessoa pode receber outra delegação.
    expect((await call(server, 'POST', `${base}/${id}/revoke`, gestao)).status).toBe(404)
    expect(
      (
        await call(
          server,
          'POST',
          base,
          gestao,
          delegacao(PAULA, { startsOn: '2027-03-02', formats: ['classroom'] }),
        )
      ).status,
    ).toBe(201)
    expect((await autoridade({ format: 'classroom' })).body?.allowed).toBe(true)
  })
})
