import { describe, expect, test } from 'bun:test'
import { SCHOOL_PROFILE_NOT_IN_CLASS } from '@sistemazero/core/institutions'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { InstitutionSchoolActivitiesService } from '../../src/application/institution-school-activities.service'
import { activityRoutes } from '../../src/interfaces/http/activities.routes'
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
const PAULA = '22222222-2222-4222-8222-000000000001'
const MARCOS = '22222222-2222-4222-8222-000000000002'
const FAMILIA = '44444444-4444-4444-8444-444444444444'
const PERFIL = '33333333-3333-4333-8333-000000000001'
const AULA = 'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1'
const MISSING = '99999999-9999-4999-8999-999999999999'

/** `schoolAccess`: o dublê da correção das matrículas (lote F), pelo servidor inteiro. */
function montar(schoolAccess?: { syncProfileLinks: (profileId: string) => Promise<number> }) {
  const staff = new InMemoryStaffRepository()
  const store = new InMemoryInvitationStore(staff)
  const legacy = new FakeInstitutionsGateway()
  const world = new InMemoryActivitiesWorld()
  const gateway = new FakeActivitiesGateway()
  world.addSchool(A)
  world.addMember(A, PAULA, ['professor'], 'Paula')
  world.addMember(A, MARCOS, ['professor'], 'Marcos')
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
  gateway.owners.set(PERFIL, FAMILIA)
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
    requireAdminEnabled: true,
    internalToken: TOKEN,
    readiness: async () => {},
    ...(schoolAccess ? { schoolAccess: schoolAccess as never } : {}),
  })
  return { server, world, gateway, activities, sexto, ana }
}

type Server = ReturnType<typeof montar>['server']

function espaco(userId: string, role: string, extra: Record<string, string> = {}) {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': userId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-institutions': `${A}:escola:${role}`,
    ...extra,
  }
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
  const json = res.headers.get('content-type')?.includes('json')
  return {
    status: res.status,
    cache: res.headers.get('cache-control'),
    body: (json && text ? JSON.parse(text) : null) as Record<string, unknown> | null,
  }
}

const code = (r: { body: Record<string, unknown> | null }) =>
  (r.body?.error as { code?: string } | undefined)?.code

describe('rotas da atividade, dos recados e da aula em sala (E4)', () => {
  test('a atividade: criar (201), repetir (200), ler, mudar, atribuir, o resultado e os erros', async () => {
    const { server, gateway, sexto, ana } = montar()
    const base = `/institutions/space/${A}/school/activities`
    const paula = espaco(PAULA, 'professor')
    const corpo = {
      requestId: 'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f0',
      classId: sexto,
      content: { kind: 'jornada_aula', lessonId: AULA },
      instruction: 'Mova a nave e teste as bordas.',
    }
    expect(
      (
        await call(
          server,
          'POST',
          base,
          { ...paula, 'x-internal-token': 'errado-errado-errado' },
          corpo,
        )
      ).status,
    ).toBe(401)
    const suporte = await call(
      server,
      'POST',
      base,
      { ...paula, 'x-auth-impersonator-id': MISSING },
      corpo,
    )
    expect([suporte.status, code(suporte)]).toEqual([403, 'FORBIDDEN'])
    const kids = await call(server, 'GET', base, { ...paula, 'x-auth-kids-context': 'student' })
    expect(kids.status).toBe(403)
    const torto = await call(server, 'POST', base, paula, { ...corpo, open: 'sim' })
    expect([torto.status, code(torto)]).toEqual([400, 'VALIDATION_ERROR'])
    const outro = await call(server, 'POST', base, espaco(MARCOS, 'professor'), corpo)
    expect([outro.status, code(outro)]).toEqual([403, 'FORBIDDEN'])
    const criada = await call(server, 'POST', base, paula, corpo)
    expect([criada.status, criada.cache]).toEqual([201, 'private, no-store'])
    const activity = criada.body?.activity as { id: string; status: string }
    expect(activity.status).toBe('rascunho')
    expect((await call(server, 'POST', base, paula, corpo)).status).toBe(200)
    const lista = await call(server, 'GET', `${base}?state=rascunhos`, paula)
    expect((lista.body?.items as unknown[]).length).toBe(1)
    const estado = await call(server, 'GET', `${base}?state=todas`, paula)
    expect([estado.status, code(estado)]).toEqual([400, 'SCHOOL_INVALID'])
    expect((await call(server, 'GET', `${base}/${MISSING}`, paula)).status).toBe(404)
    expect(
      (await call(server, 'GET', `${base}/${activity.id}`, espaco(MARCOS, 'professor'))).status,
    ).toBe(404)
    const mudou = await call(server, 'PATCH', `${base}/${activity.id}`, paula, {
      dueOn: '2027-03-16',
      mayContinueAtHome: true,
    })
    expect((mudou.body?.activity as { dueOn: string }).dueOn).toBe('2027-03-16')
    const aberta = await call(server, 'POST', `${base}/${activity.id}/open`, paula)
    const recipients = (aberta.body?.activity as { recipients: { enrollmentId: string }[] })
      .recipients
    expect(recipients.map((r) => r.enrollmentId)).toEqual([ana])
    const troca = await call(server, 'PATCH', `${base}/${activity.id}`, paula, {
      content: { kind: 'jornada_aula', lessonId: AULA },
    })
    expect([troca.status, code(troca)]).toEqual([409, 'SCHOOL_CONFLICT'])
    // O resultado: Members fora, a página sai sem a situação lida.
    const resultado = await call(server, 'GET', `${base}/${activity.id}/results?limit=10`, paula)
    expect(resultado.status).toBe(200)
    expect(resultado.body?.progressUnavailable).toBe(true)
    const pagina = await call(server, 'GET', `${base}/${activity.id}/results?limit=999`, paula)
    expect([pagina.status, code(pagina)]).toEqual([400, 'SCHOOL_INVALID'])
    // Quem entrou depois: a lista vazia é recusada pela forma.
    const vazio = await call(server, 'POST', `${base}/${activity.id}/students`, paula, {
      enrollmentIds: [],
    })
    expect([vazio.status, code(vazio)]).toEqual([400, 'SCHOOL_INVALID'])
    // A aula fora do ar: 409 com o código próprio.
    gateway.contents.set(AULA, { ...gateway.contents.get(AULA), available: false })
    const fora = await call(server, 'POST', base, paula, { ...corpo, requestId: undefined })
    expect([fora.status, code(fora)]).toEqual([409, 'SCHOOL_CONTENT_UNAVAILABLE'])
    gateway.down = true
    const caiu = await call(server, 'POST', base, paula, { ...corpo, requestId: undefined })
    expect([caiu.status, code(caiu)]).toEqual([502, 'UPSTREAM_ERROR'])
    // Com o auth fora, nenhuma escrita passa (o vínculo é conferido antes).
    const semAuth = await call(server, 'POST', `${base}/${activity.id}/close`, paula)
    expect([semAuth.status, code(semAuth)]).toEqual([502, 'UPSTREAM_ERROR'])
    gateway.down = false
    const encerrada = await call(server, 'POST', `${base}/${activity.id}/close`, paula)
    expect((encerrada.body?.activity as { status: string }).status).toBe('encerrada')
  })

  test('A3: os alunos da turma para quem dá aula nela; outra turma 404, id torto 400', async () => {
    const { server, sexto, ana } = montar()
    const caminho = `/institutions/space/${A}/school/classes/${sexto}/students`
    const lidos = await call(server, 'GET', caminho, espaco(PAULA, 'professor'))
    expect([lidos.status, lidos.cache]).toEqual([200, 'private, no-store'])
    expect(lidos.body).toEqual({
      students: [
        {
          enrollmentId: ana,
          name: 'Ana Clara',
          status: 'ativa',
          hasProfile: true,
          activatedAt: expect.any(String),
        },
      ],
    })
    const outro = await call(server, 'GET', caminho, espaco(MARCOS, 'professor'))
    expect([outro.status, code(outro)]).toEqual([404, 'SCHOOL_NOT_FOUND'])
    const torto = await call(
      server,
      'GET',
      `/institutions/space/${A}/school/classes/turma/students`,
      espaco(PAULA, 'professor'),
    )
    expect(torto.status).toBe(400)
  })

  test('revisão da A3: o que pede a atenção, só nas turmas de quem pede; sem o token, 401', async () => {
    const { server, activities, sexto } = montar()
    const base = `/institutions/space/${A}/school/activities`
    const criada = await call(server, 'POST', base, espaco(PAULA, 'professor'), {
      classId: sexto,
      content: { kind: 'jornada_aula', lessonId: AULA },
      open: true,
    })
    const id = (criada.body?.activity as { id: string }).id
    await activities.studentSend(A, PERFIL, id, { body: 'Professora, travei.' })
    const caminho = `/institutions/space/${A}/school/attention`
    const lida = await call(server, 'GET', caminho, espaco(PAULA, 'professor'))
    expect([lida.status, lida.cache]).toEqual([200, 'private, no-store'])
    expect(lida.body?.progressUnavailable).toBe(false)
    expect(
      (lida.body?.items as { activity: { id: string }; unreadMessages: number }[]).map((i) => [
        i.activity.id,
        i.unreadMessages,
      ]),
    ).toEqual([[id, 1]])
    // O Marcos não dá aula no 6º A: nada pede a atenção dele.
    expect((await call(server, 'GET', caminho, espaco(MARCOS, 'professor'))).body).toEqual({
      items: [],
      progressUnavailable: false,
    })
    const semToken = { ...espaco(PAULA, 'professor'), 'x-internal-token': 'outro' }
    expect((await call(server, 'GET', caminho, semToken)).status).toBe(401)
    const torto = await call(
      server,
      'GET',
      '/institutions/space/escola/school/attention',
      espaco(PAULA, 'professor'),
    )
    expect(torto.status).toBe(400)
  })

  test('os recados: mandar (201), ler a conversa e marcar como lida; a família só lê', async () => {
    const { server, sexto, ana } = montar()
    const base = `/institutions/space/${A}/school/activities`
    const paula = espaco(PAULA, 'professor')
    const criada = await call(server, 'POST', base, paula, {
      classId: sexto,
      content: { kind: 'jornada_aula', lessonId: AULA },
      open: true,
    })
    const id = (criada.body?.activity as { id: string }).id
    const recado = await call(server, 'POST', `${base}/${id}/threads/${ana}/messages`, paula, {
      body: 'Como a nave volta pela borda?',
    })
    expect(recado.status).toBe(201)
    expect((recado.body?.message as { author: string }).author).toBe('professor')
    const longo = await call(server, 'POST', `${base}/${id}/threads/${ana}/messages`, paula, {
      body: 'x'.repeat(2001),
    })
    expect([longo.status, code(longo)]).toEqual([400, 'SCHOOL_INVALID'])
    const conversa = await call(server, 'GET', `${base}/${id}/threads/${ana}`, paula)
    expect((conversa.body?.messages as unknown[]).length).toBe(1)
    expect((await call(server, 'GET', `${base}/${id}/threads/${MISSING}`, paula)).status).toBe(404)
    const lida = await call(server, 'POST', `${base}/${id}/threads/${ana}/read`, paula)
    expect(lida.body).toEqual({ read: 0 })
    // A família: a conta da criança lê; a sessão de perfil não passa; outra conta, 404.
    const familia = `/institutions/family/children/${PERFIL}/school-messages`
    const conta = {
      'x-internal-token': TOKEN,
      'x-auth-user-id': FAMILIA,
      'x-auth-user-status': 'active',
    }
    const lidas = await call(server, 'GET', familia, conta)
    expect(lidas.status).toBe(200)
    expect((lidas.body?.threads as { messages: unknown[] }[])[0]?.messages).toHaveLength(1)
    expect(
      (await call(server, 'GET', familia, { ...conta, 'x-auth-account-id': PERFIL })).status,
    ).toBe(403)
    expect(
      (await call(server, 'GET', familia, { ...conta, 'x-auth-user-id': MISSING })).status,
    ).toBe(404)
  })

  test('a aula em sala: começar (201), ler, ligar o Zappy, encerrar; a rota interna é só do members', async () => {
    const { server, sexto } = montar()
    const paula = espaco(PAULA, 'professor')
    const turma = `/institutions/space/${A}/school/classes/${sexto}/session`
    const aberta = await call(server, 'POST', turma, paula, { zappyWindow: true })
    expect(aberta.status).toBe(201)
    const session = aberta.body?.session as { id: string; zappyOn: boolean }
    expect(session.zappyOn).toBe(true)
    const outra = await call(server, 'POST', turma, paula, {})
    expect([outra.status, code(outra)]).toEqual([409, 'SCHOOL_CONFLICT'])
    expect(((await call(server, 'GET', turma, paula)).body?.session as { id: string }).id).toBe(
      session.id,
    )
    const sessao = `/institutions/space/${A}/school/sessions/${session.id}`
    const desligou = await call(server, 'PATCH', sessao, paula, { zappyWindow: false })
    expect((desligou.body?.session as { zappyOn: boolean }).zappyOn).toBe(false)
    // A rota interna (E6): só o consumidor members com o token; a identidade de pessoa não vale.
    const interna = '/institutions/internal/class-sessions/status'
    const membros = {
      'content-type': 'application/json',
      'x-internal-token': TOKEN,
      'x-consumer-id': 'members',
    }
    const ok = await call(server, 'POST', interna, membros, { institutionId: A, classId: sexto })
    expect([ok.status, ok.cache]).toEqual([200, 'private, no-store'])
    expect(ok.body?.status).toMatchObject({ open: true, zappy: 'em_aula', zappyOn: false })
    expect(
      (
        await call(
          server,
          'POST',
          interna,
          { ...membros, 'x-consumer-id': 'funnel' },
          { institutionId: A, classId: sexto },
        )
      ).status,
    ).toBe(403)
    expect(
      (
        await call(
          server,
          'POST',
          interna,
          { ...membros, 'x-auth-user-id': PAULA },
          { institutionId: A, classId: sexto },
        )
      ).status,
    ).toBe(403)
    expect(
      (
        await call(
          server,
          'POST',
          interna,
          { ...membros, 'x-internal-token': 'errado-errado-errado' },
          { institutionId: A, classId: sexto },
        )
      ).status,
    ).toBe(401)
    const semTurma = await call(server, 'POST', interna, membros, {
      institutionId: A,
      classId: MISSING,
    })
    expect([semTurma.status, code(semTurma)]).toEqual([404, 'SCHOOL_NOT_FOUND'])
    // Revisão da E6: o perfil sem matrícula ativa na escola responde o código próprio do Core.
    const foraDaTurma = await call(server, 'POST', interna, membros, {
      institutionId: A,
      profileId: MISSING,
    })
    expect([foraDaTurma.status, code(foraDaTurma)]).toEqual([404, SCHOOL_PROFILE_NOT_IN_CLASS])
    const encerrada = await call(server, 'POST', `${sessao}/close`, paula)
    expect((encerrada.body?.session as { open: boolean }).open).toBe(false)
    expect((await call(server, 'GET', turma, paula)).body?.session).toBeNull()
  })
})

describe('lote F: a escola do filho e a correção depois do bilhete', () => {
  const conta = {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': FAMILIA,
    'x-auth-user-status': 'active',
  }

  test('a família lê a escola do filho; outra conta 404, sessão de perfil 403, sem token 401', async () => {
    const { server } = montar()
    const path = `/institutions/family/children/${PERFIL}/school`
    const lida = await call(server, 'GET', path, conta)
    expect(lida.status).toBe(200)
    expect(lida.cache).toBe('private, no-store')
    const enrollments = (lida.body?.school as { enrollments: { className: string }[] }).enrollments
    expect(enrollments.map((e) => e.className)).toEqual(['6º A'])
    expect((await call(server, 'GET', path, { ...conta, 'x-auth-user-id': MISSING })).status).toBe(
      404,
    )
    expect(
      (await call(server, 'GET', path, { ...conta, 'x-auth-account-id': PERFIL })).status,
    ).toBe(403)
    expect(
      (await call(server, 'GET', path, { ...conta, 'x-internal-token': 'outro' })).status,
    ).toBe(401)
  })

  test('Marco B: o "Para fazer" de casa só pela sessão da própria criança (ou suporte)', async () => {
    const { server } = montar()
    const path = '/institutions/learner/school-activities'
    const crianca = {
      'content-type': 'application/json',
      'x-internal-token': TOKEN,
      'x-auth-user-id': PERFIL,
      'x-auth-account-id': FAMILIA,
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'student',
      'x-auth-kids-session-id': 'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1',
    }
    const lida = await call(server, 'GET', path, crianca)
    expect([lida.status, lida.cache]).toEqual([200, 'private, no-store'])
    expect(lida.body?.activities).toEqual([])
    expect(
      (await call(server, 'GET', path, { ...crianca, 'x-auth-kids-context': 'support' })).status,
    ).toBe(200)
    // A conta adulta, o crachá da escola e outra conta não leem.
    expect((await call(server, 'GET', path, conta)).status).toBe(401)
    expect(
      (
        await call(server, 'GET', path, {
          ...crianca,
          'x-auth-kids-context': 'school',
          'x-auth-kids-institution-id': A,
        })
      ).status,
    ).toBe(401)
    expect(
      (await call(server, 'GET', path, { ...crianca, 'x-auth-account-id': MISSING })).status,
    ).toBe(404)
    expect(
      (await call(server, 'GET', path, { ...crianca, 'x-internal-token': 'outro' })).status,
    ).toBe(401)
  })

  test('a correção: só a conta dona, nunca a sessão de suporte; sem o serviço do acesso, 502', async () => {
    const { activities, server } = montar()
    const synced: string[] = []
    const app = activityRoutes({
      activities,
      internalToken: TOKEN,
      access: {
        syncProfileLinks: async (profileId: string) => {
          synced.push(profileId)
          return 1
        },
      },
    })
    const post = (headers: Record<string, string>, profileId = PERFIL) =>
      app.handle(
        new Request(`http://local/institutions/family/children/${profileId}/school-sync`, {
          method: 'POST',
          headers,
          body: '{}',
        }),
      )
    const ok = await post(conta)
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({ changed: 1 })
    expect(synced).toEqual([PERFIL])
    // Os erros pela borda do serviço inteiro (o mapa dos erros mora no `createServer`): a conferência
    // da conta vem antes de qualquer correção.
    const pelaBorda = (headers: Record<string, string>, profileId = PERFIL) =>
      call(server, 'POST', `/institutions/family/children/${profileId}/school-sync`, headers, {})
    expect((await pelaBorda(conta, MISSING)).status).toBe(404)
    expect((await pelaBorda({ ...conta, 'x-auth-impersonator-id': MISSING })).status).toBe(403)
    expect((await pelaBorda({ ...conta, 'x-auth-account-id': PERFIL })).status).toBe(403)
    const semAcesso = await pelaBorda(conta)
    expect([semAcesso.status, code(semAcesso)]).toEqual([502, 'UPSTREAM_ERROR'])
    expect(synced).toEqual([PERFIL])
  })

  test('revisão: quem acompanha o perfil, pela guarda de agora no Auth (read_progress lê, organize_activities corrige)', async () => {
    const synced: string[] = []
    // Pelo servidor inteiro: o mapa dos erros (404, 403) mora no `createServer`.
    const { server, gateway } = montar({
      syncProfileLinks: async (profileId: string) => {
        synced.push(profileId)
        return 1
      },
    })
    gateway.guardianNow = () => new Date('2027-03-09T15:00:00.000Z')
    const AVO = '22222222-2222-4222-8222-000000000009'
    const SESSAO = '55555555-5555-4555-8555-555555555555'
    const guarda = `${AVO}:${SESSAO}:${PERFIL}`
    const avo = {
      ...conta,
      'x-auth-user-id': AVO,
      // A sessão regular própria do Família que a borda declara (a do responsável).
      'x-auth-regular-session-id': SESSAO,
    }
    const pedir = (method: string, path: string, headers: Record<string, string>) =>
      call(
        server,
        method,
        `/institutions/family/children/${PERFIL}/${path}`,
        headers,
        method === 'POST' ? {} : undefined,
      )
    const statuses = async (headers: Record<string, string>) => [
      (await pedir('GET', 'school', headers)).status,
      (await pedir('GET', 'school-messages', headers)).status,
      (await pedir('POST', 'school-sync', headers)).status,
    ]
    // Com read_progress e organize_activities: lê a escola e os recados e corrige a matrícula.
    gateway.guardians.set(guarda, ['read_progress', 'organize_activities'])
    expect(await statuses(avo)).toEqual([200, 200, 200])
    expect(synced).toEqual([PERFIL])
    // Só read_progress: lê, não corrige. Só organize_activities: corrige, não lê.
    gateway.guardians.set(guarda, ['read_progress'])
    expect(await statuses(avo)).toEqual([200, 200, 404])
    gateway.guardians.set(guarda, ['organize_activities'])
    expect(await statuses(avo)).toEqual([404, 404, 200])
    // Sem a permissão nenhuma ou ex-responsável (a guarda acabou): 404 em tudo.
    gateway.guardians.set(guarda, ['communicate'])
    expect(await statuses(avo)).toEqual([404, 404, 404])
    gateway.guardians.delete(guarda)
    expect(await statuses(avo)).toEqual([404, 404, 404])
    // A sessão de suporte (a borda não declara a sessão de responsável) nunca corrige.
    gateway.guardians.set(guarda, ['read_progress', 'organize_activities'])
    const suporte = { ...conta, 'x-auth-user-id': AVO, 'x-auth-impersonator-id': MISSING }
    expect((await pedir('POST', 'school-sync', suporte)).status).not.toBe(200)
    expect((await pedir('GET', 'school', suporte)).status).not.toBe(200)
    // A dona continua como antes, sem perguntar pela guarda.
    const antes = gateway.calls.length
    expect((await pedir('GET', 'school', conta)).status).toBe(200)
    expect(gateway.calls.slice(antes)).toEqual(['ownership'])
    expect(synced).toEqual([PERFIL, PERFIL])
  })
})
