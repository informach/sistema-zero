import { describe, expect, test } from 'bun:test'
import type { SchoolWorkshopCourseView } from '@sistemazero/core/institutions'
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
const CURSO = '33333333-3333-4333-8333-000000000001'
const CURSO_SEM_TABLET = '33333333-3333-4333-8333-000000000002'
const AULA = (n: number) => `44444444-4444-4444-8444-00000000000${n}`
const CURSOS: SchoolWorkshopCourseView[] = [
  {
    courseId: CURSO,
    slug: 'jogos-ao-vivo',
    title: 'Jogos ao vivo',
    description: '',
    lessons: [1, 2, 3].map((n) => ({ id: AULA(n), title: `Aula ${n}` })),
    formats: ['onsite', 'guided_group', 'classroom'],
    onsiteIssue: null,
  },
  {
    courseId: CURSO_SEM_TABLET,
    slug: 'pinta-ao-vivo',
    title: 'Pinta ao vivo',
    description: '',
    lessons: [{ id: AULA(9), title: 'Aula única' }],
    formats: ['guided_group'],
    onsiteIssue: 'Antes da turma presencial, qualifique no tablet: Pinta.',
  },
]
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
  const membros = { fora: false, pedidos: 0 }
  // E-5: o Members da turma do live (os comandos recebidos e o modo de resposta).
  const turmas = {
    modo: 'ok' as 'ok' | 'fora' | 'ocupado',
    comandos: [] as Record<string, unknown>[],
    cancelados: [] as Record<string, unknown>[],
  }
  const workshops = new InstitutionSchoolWorkshopsService({
    ...deps,
    live: {
      async materializeSchoolWorkshop(command) {
        turmas.comandos.push(command as unknown as Record<string, unknown>)
        if (turmas.modo === 'fora') return { status: 502, body: null }
        if (turmas.modo === 'ocupado')
          return {
            status: 200,
            body: {
              kind: 'refused',
              reason: 'Uma das pessoas que conduzem já tem outro compromisso neste horário.',
            },
          }
        return {
          status: 200,
          body: {
            kind: 'materialized',
            cohortId: '55555555-5555-4555-8555-000000000001',
            excluded: [],
            sessions: [{ lessonId: AULA(1), sessionId: '66666666-6666-4666-8666-000000000001' }],
          },
        }
      },
      async cancelSchoolWorkshop(command) {
        turmas.cancelados.push(command as unknown as Record<string, unknown>)
        return { status: 200, body: { cohortId: '55555555-5555-4555-8555-000000000001' } }
      },
    },
    content: {
      async workshopCourses() {
        membros.pedidos++
        return membros.fora
          ? { status: 502, body: null }
          : { status: 200, body: { courses: CURSOS } }
      },
      async workshopCourse(courseId) {
        membros.pedidos++
        if (membros.fora) return { status: 502, body: null }
        return {
          status: 200,
          body: { course: CURSOS.find((c) => c.courseId === courseId) ?? null },
        }
      },
    },
  })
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
  const sexto = await schools.createClass(
    A,
    { schoolYearId: ano.id, name: '6º ano A', grade: 'ef6', shift: 'tarde', capacity: 30 },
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
  return { server, store, relogio, membros, turmas, A, B, quinto: quinto.id, sexto: sexto.id }
}

type Server = Awaited<ReturnType<typeof montar>>['server']

function espaco_(userId: string, institutionId: string, role: string): Record<string, string> {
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
      espaco_(CARLA, A, 'coordenacao'),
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
      (await call(server, 'POST', base, espaco_(PAULA, A, 'professor'), delegacao(BETO))).status,
    ).toBe(403)
    expect((await call(server, 'GET', base, espaco_(PAULA, A, 'professor'))).status).toBe(403)
    expect(
      (
        await call(
          server,
          'GET',
          `/institutions/space/${B}/school/educator-delegations`,
          espaco_(RENATA, A, 'gestao'),
        )
      ).status,
    ).toBe(403)
    const lista = await call(server, 'GET', base, espaco_(RENATA, A, 'gestao'))
    expect(lista.body).toMatchObject({ limits: LIMITES, educatorsInUse: 1 })
    expect((lista.body?.delegations as unknown[]).length).toBe(1)
  })

  test('recusas: fora da equipe, formato fora do contrato, a mesma pessoa duas vezes e o teto', async () => {
    const { server, A, B } = await montar()
    const base = `/institutions/space/${A}/school/educator-delegations`
    const gestao = espaco_(RENATA, A, 'gestao')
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
      espaco_(RENATA, A, 'gestao'),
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
    const gestao = espaco_(RENATA, A, 'gestao')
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

  test('E-3: os cursos aptos nos formatos do contrato; a oferta guarda o publicado e recusa blocos', async () => {
    const { server, A, membros } = await montar()
    const espaco = `/institutions/space/${A}/school`
    const gestao = espaco_(RENATA, A, 'gestao')
    const cursos = await call(server, 'GET', `${espaco}/workshop-courses`, gestao)
    expect(cursos.status).toBe(200)
    // O contrato tem presencial e sala de aula: o curso sem tablet (só grupo guiado) sai da lista.
    expect(cursos.body?.courses).toEqual([{ ...CURSOS[0], formats: ['onsite', 'classroom'] }])
    const oferta = {
      courseId: CURSO,
      format: 'onsite',
      title: '  Oficina de jogos do 5º ano ',
      logistics: 'Sala de informática.',
      lessonIds: [AULA(1), AULA(3)],
    }
    const criada = await call(server, 'POST', `${espaco}/workshop-offerings`, gestao, oferta)
    expect(criada.status).toBe(201)
    expect(criada.body?.offering).toMatchObject({
      courseTitle: 'Jogos ao vivo',
      title: 'Oficina de jogos do 5º ano',
      lessons: [
        { id: AULA(1), title: 'Aula 1' },
        { id: AULA(3), title: 'Aula 3' },
      ],
      version: 1,
      status: 'ativa',
    })
    const id = (criada.body?.offering as { id: string }).id
    for (const [extra, frase] of [
      [
        { blocks: [{ kind: 'studio' }] },
        'A escola escolhe o conteúdo publicado pelo Sistema Zero: não envia blocos, partes nem regras.',
      ],
      [
        { courseId: CURSO_SEM_TABLET, format: 'onsite', lessonIds: [AULA(9)] },
        'Antes da turma presencial, qualifique no tablet: Pinta.',
      ],
      [{ lessonIds: [AULA(3), AULA(1)] }, 'As aulas seguem a ordem do curso.'],
    ] as const) {
      const r = await call(server, 'POST', `${espaco}/workshop-offerings`, gestao, {
        ...oferta,
        ...extra,
      })
      expect([r.status, mensagem(r)]).toEqual([400, frase])
    }
    // Mudar na versão vista sobe a versão; a versão velha é recusada; o curso não muda.
    const mudada = await call(server, 'PATCH', `${espaco}/workshop-offerings/${id}`, gestao, {
      version: 1,
      format: 'classroom',
      lessonIds: [AULA(2)],
    })
    expect(mudada.body?.offering).toMatchObject({ version: 2, format: 'classroom' })
    const velha = await call(server, 'PATCH', `${espaco}/workshop-offerings/${id}`, gestao, {
      version: 1,
      title: 'Outro título',
    })
    expect(velha.status).toBe(409)
    const curso = await call(server, 'PATCH', `${espaco}/workshop-offerings/${id}`, gestao, {
      version: 2,
      courseId: CURSO_SEM_TABLET,
    })
    expect(curso.status).toBe(400)
    const arquivada = await call(
      server,
      'POST',
      `${espaco}/workshop-offerings/${id}/archive`,
      gestao,
      {
        version: 2,
      },
    )
    expect(arquivada.body?.offering).toMatchObject({ status: 'arquivada', version: 3 })
    expect(
      (
        await call(server, 'PATCH', `${espaco}/workshop-offerings/${id}`, gestao, {
          version: 3,
          title: 'De novo',
        })
      ).status,
    ).toBe(409)
    // O Members fora: 502, sem gravar nada.
    membros.fora = true
    expect(
      (await call(server, 'POST', `${espaco}/workshop-offerings`, gestao, oferta)).status,
    ).toBe(502)
    membros.fora = false
    const lista = await call(server, 'GET', `${espaco}/workshop-offerings`, gestao)
    expect((lista.body?.offerings as unknown[]).length).toBe(1)
  })

  test('E-3: o professor escolhe só com a delegação select_content, e no formato dela', async () => {
    const { server, A } = await montar()
    const espaco = `/institutions/space/${A}/school`
    const professora = espaco_(PAULA, A, 'professor')
    const oferta = {
      courseId: CURSO,
      format: 'onsite',
      title: 'Oficina da Paula',
      logistics: '',
      lessonIds: [AULA(1)],
    }
    expect((await call(server, 'GET', `${espaco}/workshop-courses`, professora)).status).toBe(403)
    expect(
      (await call(server, 'POST', `${espaco}/workshop-offerings`, professora, oferta)).status,
    ).toBe(403)
    await call(
      server,
      'POST',
      `${espaco}/educator-delegations`,
      espaco_(CARLA, A, 'coordenacao'),
      delegacao(PAULA, { actions: ['select_content'], formats: ['classroom'] }),
    )
    expect((await call(server, 'GET', `${espaco}/workshop-courses`, professora)).status).toBe(200)
    // A delegação é só da sala de aula online: o presencial não.
    expect(
      (await call(server, 'POST', `${espaco}/workshop-offerings`, professora, oferta)).status,
    ).toBe(403)
    const online = await call(server, 'POST', `${espaco}/workshop-offerings`, professora, {
      ...oferta,
      format: 'classroom',
    })
    expect(online.status).toBe(201)
  })

  test('E-4: agendar reserva sala, turma e quem conduz; o choque tem um vencedor', async () => {
    const { server, A, quinto, sexto } = await montar()
    const espaco = `/institutions/space/${A}/school`
    const gestao = espaco_(RENATA, A, 'gestao')
    const oferta = await call(server, 'POST', `${espaco}/workshop-offerings`, gestao, {
      courseId: CURSO,
      format: 'onsite',
      title: 'Jogos do 5º ano',
      logistics: '',
      lessonIds: [AULA(1), AULA(2)],
    })
    const { id: offeringId, version: offeringVersion } = oferta.body?.offering as {
      id: string
      version: number
    }
    const encontros = (dia: number, hora = 13) => [
      {
        lessonId: AULA(1),
        startsAt: `2027-03-${dia}T${hora}:00:00-03:00`,
        endsAt: `2027-03-${dia}T${hora + 1}:00:00-03:00`,
      },
      {
        lessonId: AULA(2),
        startsAt: `2027-03-${dia + 7}T${hora}:00:00-03:00`,
        endsAt: `2027-03-${dia + 7}T${hora + 1}:00:00-03:00`,
      },
    ]
    const agenda = (extra: Record<string, unknown> = {}) => ({
      offeringId,
      offeringVersion,
      classId: quinto,
      conductorUserIds: [PAULA],
      encounters: encontros(10),
      ...extra,
    })
    // Sem a delegação de conduzir, ninguém conduz.
    const semDelegacao = await call(
      server,
      'POST',
      `${espaco}/workshop-schedules`,
      gestao,
      agenda(),
    )
    expect([semDelegacao.status, mensagem(semDelegacao)]).toEqual([
      400,
      'Quem conduz precisa da delegação para conduzir esta turma neste formato até o último encontro.',
    ])
    for (const userId of [PAULA, BETO])
      await call(
        server,
        'POST',
        `${espaco}/educator-delegations`,
        gestao,
        delegacao(userId, { actions: ['conduct'], formats: ['onsite'] }),
      )
    const criada = await call(server, 'POST', `${espaco}/workshop-schedules`, gestao, agenda())
    expect(criada.status).toBe(201)
    expect(criada.body?.schedule).toMatchObject({
      offeringTitle: 'Jogos do 5º ano',
      format: 'onsite',
      status: 'agendada',
      version: 1,
    })
    const id = (criada.body?.schedule as { id: string }).id
    // A mesma turma, a mesma pessoa e a única sala no mesmo horário: recusados.
    const mesmaTurma = await call(server, 'POST', `${espaco}/workshop-schedules`, gestao, {
      ...agenda({ conductorUserIds: [BETO] }),
      encounters: encontros(10, 13),
    })
    expect([mesmaTurma.status, mensagem(mesmaTurma)]).toEqual([
      409,
      'Esta turma já tem uma oficina neste horário.',
    ])
    const sala = await call(
      server,
      'POST',
      `${espaco}/workshop-schedules`,
      gestao,
      agenda({ classId: sexto, conductorUserIds: [BETO] }),
    )
    expect([sala.status, mensagem(sala)]).toEqual([
      409,
      'O contrato tem uma sala por vez, e ela já está reservada neste horário.',
    ])
    // Em outro horário, cabe.
    const outra = await call(
      server,
      'POST',
      `${espaco}/workshop-schedules`,
      gestao,
      agenda({ classId: sexto, conductorUserIds: [BETO], encounters: encontros(10, 15) }),
    )
    expect(outra.status).toBe(201)
    // Reagendar: uma agenda nova; a anterior fica reagendada, apontando a nova.
    const reagendada = await call(
      server,
      'POST',
      `${espaco}/workshop-schedules/${id}/reschedule`,
      gestao,
      { version: 1, conductorUserIds: [PAULA], encounters: encontros(11) },
    )
    expect(reagendada.status).toBe(200)
    const nova = reagendada.body?.schedule as { id: string; previousId: string; version: number }
    expect([nova.previousId, nova.version]).toEqual([id, 2])
    const lista = await call(server, 'GET', `${espaco}/workshop-schedules`, gestao)
    const anterior = (
      lista.body?.schedules as { id: string; status: string; replacedById: string }[]
    ).find((item) => item.id === id)
    expect(anterior).toMatchObject({ status: 'reagendada', replacedById: nova.id })
    // A versão velha não muda mais nada; cancelar a nova vale uma vez.
    expect(
      (
        await call(server, 'POST', `${espaco}/workshop-schedules/${id}/reschedule`, gestao, {
          version: 1,
          conductorUserIds: [PAULA],
          encounters: encontros(12),
        })
      ).status,
    ).toBe(409)
    const cancelada = await call(
      server,
      'POST',
      `${espaco}/workshop-schedules/${nova.id}/cancel`,
      gestao,
      { version: 2 },
    )
    expect(cancelada.body?.schedule).toMatchObject({ status: 'cancelada' })
    expect(
      (
        await call(server, 'POST', `${espaco}/workshop-schedules/${nova.id}/cancel`, gestao, {
          version: 2,
        })
      ).status,
    ).toBe(409)
  })

  test('E-4: o professor agenda só com a delegação de agendar na turma; quem conduz vê as suas', async () => {
    const { server, A, quinto } = await montar()
    const espaco = `/institutions/space/${A}/school`
    const gestao = espaco_(RENATA, A, 'gestao')
    const professora = espaco_(PAULA, A, 'professor')
    const oferta = await call(server, 'POST', `${espaco}/workshop-offerings`, gestao, {
      courseId: CURSO,
      format: 'onsite',
      title: 'Jogos do 5º ano',
      logistics: '',
      lessonIds: [AULA(1)],
    })
    const { id: offeringId } = oferta.body?.offering as { id: string }
    const agenda = {
      offeringId,
      offeringVersion: 1,
      classId: quinto,
      conductorUserIds: [PAULA],
      encounters: [
        {
          lessonId: AULA(1),
          startsAt: '2027-03-10T13:00:00-03:00',
          endsAt: '2027-03-10T14:00:00-03:00',
        },
      ],
    }
    await call(
      server,
      'POST',
      `${espaco}/educator-delegations`,
      gestao,
      delegacao(PAULA, { actions: ['conduct'], formats: ['onsite'] }),
    )
    expect(
      (await call(server, 'POST', `${espaco}/workshop-schedules`, professora, agenda)).status,
    ).toBe(403)
    // Quem só conduz vê as agendas em que conduz.
    expect(
      (await call(server, 'POST', `${espaco}/workshop-schedules`, gestao, agenda)).status,
    ).toBe(201)
    const vista = await call(server, 'GET', `${espaco}/workshop-schedules`, professora)
    expect((vista.body?.schedules as unknown[]).length).toBe(1)
    expect(
      (await call(server, 'GET', `${espaco}/workshop-schedules`, espaco_(BETO, A, 'professor')))
        .body?.schedules,
    ).toEqual([])
  })

  test('E-8: a agenda online pede a gravação e o live recebe a política; o presencial não grava', async () => {
    const { server, A, quinto, turmas } = await montar()
    const espaco = `/institutions/space/${A}/school`
    const gestao = espaco_(RENATA, A, 'gestao')
    const ofertar = async (format: 'onsite' | 'classroom') =>
      (
        (
          await call(server, 'POST', `${espaco}/workshop-offerings`, gestao, {
            courseId: CURSO,
            format,
            title: `Jogos ${format}`,
            logistics: '',
            lessonIds: [AULA(1)],
          })
        ).body?.offering as { id: string }
      ).id
    const online = await ofertar('classroom')
    const presencial = await ofertar('onsite')
    await call(
      server,
      'POST',
      `${espaco}/educator-delegations`,
      gestao,
      delegacao(PAULA, {
        label: 'professor',
        actions: ['conduct', 'schedule'],
        formats: ['onsite', 'classroom'],
      }),
    )
    const agenda = (offeringId: string, dia: number, recordingRetentionDays?: number) =>
      call(server, 'POST', `${espaco}/workshop-schedules`, gestao, {
        offeringId,
        offeringVersion: 1,
        classId: quinto,
        conductorUserIds: [PAULA],
        encounters: [
          {
            lessonId: AULA(1),
            startsAt: `2027-03-${dia}T13:00:00-03:00`,
            endsAt: `2027-03-${dia}T14:00:00-03:00`,
          },
        ],
        ...(recordingRetentionDays === undefined ? {} : { recordingRetentionDays }),
      })
    const negada = await agenda(presencial, 9, 30)
    expect(negada.status).toBe(400)
    expect(turmas.comandos).toHaveLength(0)
    const criada = await agenda(online, 10, 30)
    expect(criada.status).toBe(201)
    const schedule = criada.body?.schedule as { id: string; recordingRetentionDays: number }
    expect(schedule.recordingRetentionDays).toBe(30)
    expect(turmas.comandos.at(-1)).toMatchObject({
      format: 'classroom',
      recordingPolicy: { purpose: 'cohort_replay', retentionDays: 30 },
    })
    // Reagendar sem dizer nada mantém; `null` desliga.
    const mantida = await call(
      server,
      'POST',
      `${espaco}/workshop-schedules/${schedule.id}/reschedule`,
      gestao,
      {
        version: 1,
        conductorUserIds: [PAULA],
        encounters: [
          {
            lessonId: AULA(1),
            startsAt: '2027-03-11T13:00:00-03:00',
            endsAt: '2027-03-11T14:00:00-03:00',
          },
        ],
      },
    )
    const nova = mantida.body?.schedule as { id: string; recordingRetentionDays: number }
    expect(nova.recordingRetentionDays).toBe(30)
    const desligada = await call(
      server,
      'POST',
      `${espaco}/workshop-schedules/${nova.id}/reschedule`,
      gestao,
      {
        version: 2,
        conductorUserIds: [PAULA],
        encounters: [
          {
            lessonId: AULA(1),
            startsAt: '2027-03-12T13:00:00-03:00',
            endsAt: '2027-03-12T14:00:00-03:00',
          },
        ],
        recordingRetentionDays: null,
      },
    )
    expect(
      (desligada.body?.schedule as { recordingRetentionDays: number | null })
        .recordingRetentionDays,
    ).toBeNull()
    expect(turmas.comandos.at(-1)?.recordingPolicy).toBeNull()
  })

  test('E-5: a agenda vira a turma do live; reagendar leva a mesma raiz; fora do ar fica pendente', async () => {
    const { server, A, quinto, turmas } = await montar()
    const espaco = `/institutions/space/${A}/school`
    const gestao = espaco_(RENATA, A, 'gestao')
    const oferta = await call(server, 'POST', `${espaco}/workshop-offerings`, gestao, {
      courseId: CURSO,
      format: 'onsite',
      title: 'Jogos do 5º ano',
      logistics: '',
      lessonIds: [AULA(1)],
    })
    const { id: offeringId } = oferta.body?.offering as { id: string }
    await call(
      server,
      'POST',
      `${espaco}/educator-delegations`,
      gestao,
      delegacao(PAULA, {
        label: 'monitor',
        actions: ['conduct', 'assist', 'schedule'],
        formats: ['onsite'],
      }),
    )
    const encontro = (dia: number) => [
      {
        lessonId: AULA(1),
        startsAt: `2027-03-${dia}T13:00:00-03:00`,
        endsAt: `2027-03-${dia}T14:00:00-03:00`,
      },
    ]
    const criada = await call(server, 'POST', `${espaco}/workshop-schedules`, gestao, {
      offeringId,
      offeringVersion: 1,
      classId: quinto,
      conductorUserIds: [PAULA],
      encounters: encontro(10),
    })
    const agenda = criada.body?.schedule as { id: string; materialization: Record<string, unknown> }
    expect(agenda.materialization).toMatchObject({
      state: 'done',
      cohortId: '55555555-5555-4555-8555-000000000001',
      sessions: [{ lessonId: AULA(1), sessionId: '66666666-6666-4666-8666-000000000001' }],
    })
    // O comando: a raiz é a própria agenda; quem conduz com o rótulo e só as ações do live.
    expect(turmas.comandos[0]).toMatchObject({
      institutionId: A,
      rootScheduleId: agenda.id,
      scheduleId: agenda.id,
      scheduleVersion: 1,
      courseId: CURSO,
      format: 'onsite',
      conductors: [
        { userId: PAULA, name: 'Paula', role: 'monitor', actions: ['conduct', 'assist'] },
      ],
      participants: [],
    })
    // Reagendar com o Members fora: a agenda nova fica pendente; tentar de novo leva a mesma raiz.
    turmas.modo = 'fora'
    const reagendada = await call(
      server,
      'POST',
      `${espaco}/workshop-schedules/${agenda.id}/reschedule`,
      gestao,
      { version: 1, conductorUserIds: [PAULA], encounters: encontro(11) },
    )
    const nova = reagendada.body?.schedule as {
      id: string
      materialization: Record<string, unknown>
    }
    expect(nova.materialization).toMatchObject({ state: 'pending' })
    turmas.modo = 'ok'
    const sincronizada = await call(
      server,
      'POST',
      `${espaco}/workshop-schedules/${nova.id}/sync`,
      gestao,
    )
    expect(
      (sincronizada.body?.schedule as { materialization: unknown }).materialization,
    ).toMatchObject({
      state: 'done',
    })
    expect(turmas.comandos.at(-1)).toMatchObject({
      rootScheduleId: agenda.id,
      scheduleId: nova.id,
      scheduleVersion: 2,
    })
    // O Members recusa (quem conduz ocupado em outro lugar): a frase fica na agenda.
    turmas.modo = 'ocupado'
    const recusada = await call(
      server,
      'POST',
      `${espaco}/workshop-schedules/${nova.id}/sync`,
      gestao,
    )
    expect((recusada.body?.schedule as { materialization: unknown }).materialization).toMatchObject(
      {
        state: 'refused',
        reason: 'Uma das pessoas que conduzem já tem outro compromisso neste horário.',
      },
    )
    // Cancelar fecha a turma pela mesma raiz.
    turmas.modo = 'ok'
    await call(server, 'POST', `${espaco}/workshop-schedules/${nova.id}/cancel`, gestao, {
      version: 2,
    })
    expect(turmas.cancelados).toEqual([
      { institutionId: A, rootScheduleId: agenda.id, scheduleId: nova.id },
    ])
    // Quem não agenda não força a sincronização.
    expect(
      (
        await call(
          server,
          'POST',
          `${espaco}/workshop-schedules/${nova.id}/sync`,
          espaco_(BETO, A, 'professor'),
        )
      ).status,
    ).toBe(403)
  })
})
