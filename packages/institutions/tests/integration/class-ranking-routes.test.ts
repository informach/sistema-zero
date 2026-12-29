import { describe, expect, test } from 'bun:test'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { InstitutionSchoolClassRankingService } from '../../src/application/institution-school-class-ranking.service'
import type { GatewayResult } from '../../src/domain/invitation'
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

/**
 * Trilhas por faixa (G1b): o ranking da turma pelas rotas, no app Escola (a régua das telas de
 * turma) e no tablet (a sessão do crachá). O Members é um dublê que responde na ordem dada.
 */

const TOKEN = 'token-interno-de-teste-123'
const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const PAULA = '22222222-2222-4222-8222-000000000001'
const MARCOS = '22222222-2222-4222-8222-000000000002'
const CLARICE = '22222222-2222-4222-8222-000000000003'
const PEDRO = '22222222-2222-4222-8222-000000000004'
const ANA = '33333333-3333-4333-8333-000000000001'
const BRUNO = '33333333-3333-4333-8333-000000000002'
const CARLA = '33333333-3333-4333-8333-000000000003'
const EVA = '33333333-3333-4333-8333-000000000004'
const FABIO = '33333333-3333-4333-8333-000000000005'
const GIL = '33333333-3333-4333-8333-000000000006'
const SEM_MATRICULA = '33333333-3333-4333-8333-000000000099'
const SESSAO = '55555555-5555-4555-8555-555555555555'

/** O Members de mentira: o XP do mês de cada perfil; só aparece quem está em `shown`. */
class FakeRankingMembers {
  readonly calls: string[][] = []
  /** Quem vê, em cada pedido (`null` = a equipe, sem quem vê). */
  readonly viewers: (string | null)[] = []
  answer: ((profileIds: readonly string[]) => GatewayResult) | null = null
  xp = new Map<string, number>([
    [ANA, 80],
    [BRUNO, 80],
    [CARLA, 120],
    [GIL, 30],
  ])
  /** A chave dos pais: quem pode aparecer (a Eva e o Fábio nem chegam a ser pedidos). */
  shown = new Set([ANA, BRUNO, CARLA, GIL])

  async classRanking(input: {
    profileIds: readonly string[]
    viewerProfileId?: string
  }): Promise<GatewayResult> {
    this.calls.push([...input.profileIds])
    this.viewers.push(input.viewerProfileId ?? null)
    if (this.answer) return this.answer(input.profileIds)
    // Empate com o mesmo XP: o Members desempata pelo id (o Bruno antes da Ana não importa aqui:
    // a ordem que vale é a que ele devolve).
    const ranked = input.profileIds
      .filter((id) => this.shown.has(id))
      .map((profileId) => ({ profileId, xp: this.xp.get(profileId) ?? 0 }))
      .sort((a, b) => b.xp - a.xp || b.profileId.localeCompare(a.profileId))
    let position = 0
    let previous: number | null = null
    const entries = ranked.map((entry, index) => {
      if (entry.xp !== previous) {
        position = index + 1
        previous = entry.xp
      }
      return { ...entry, position }
    })
    const viewer = input.viewerProfileId
    return {
      status: 200,
      body: {
        monthKey: 'm:2027-03',
        entries,
        hiddenCount: input.profileIds.length - entries.length,
        viewerShown: viewer === undefined ? null : this.shown.has(viewer),
      },
    }
  }
}

function montar() {
  const staff = new InMemoryStaffRepository()
  const store = new InMemoryInvitationStore(staff)
  const legacy = new FakeInstitutionsGateway()
  const world = new InMemoryActivitiesWorld()
  const links = new FakeActivitiesGateway()
  const members = new FakeRankingMembers()
  world.addSchool(A)
  world.addSchool(B)
  world.addMember(A, PAULA, ['professor'], 'Paula')
  world.addMember(A, MARCOS, ['professor'], 'Marcos')
  world.addMember(A, CLARICE, ['coordenacao'], 'Clarice')
  world.addMember(B, PEDRO, ['professor'], 'Pedro')
  const sexto = world.addClass(A, { name: '6º A', grade: 'ef6', rankingEnabled: true }, [PAULA])
  const ana = world.addStudent(A, sexto, 'Ana Clara Souza', { profileId: ANA })
  const bruno = world.addStudent(A, sexto, 'Bruno Tavares', { profileId: BRUNO })
  const carla = world.addStudent(A, sexto, 'Carla Dias', { profileId: CARLA })
  // Sem perfil (o bilhete ainda não foi resgatado) e a matrícula só pedida: fora do pedido.
  world.addStudent(A, sexto, 'Davi Lima')
  world.addStudent(A, sexto, 'Eva Rocha', { status: 'solicitada', profileId: EVA })
  const setimo = world.addClass(A, { name: '7º B', grade: 'ef7' }, [MARCOS])
  world.addStudent(A, setimo, 'Fábio Nunes', { profileId: FABIO })
  const turmaB = world.addClass(B, { name: '6º Azul', grade: 'ef6', rankingEnabled: true }, [PEDRO])
  world.addStudent(B, turmaB, 'Gil Prado', { profileId: GIL })
  // A correção do perfil pelo Auth (lote E5): quem está em `pending` ganha a matrícula dada.
  const pending = new Map<string, string>()
  const syncs: string[] = []
  const access = {
    async syncStudentProfile(_institutionId: string, profileId: string) {
      syncs.push(profileId)
      const enrollmentId = pending.get(profileId)
      if (!enrollmentId) return false
      world.setEnrollment(enrollmentId, { profileId })
      pending.delete(profileId)
      return true
    },
  }
  const ranking = new InstitutionSchoolClassRankingService({
    tenant: (id) => world.tenant(id),
    gateway: {
      checkStaffLink: links.checkStaffLink.bind(links),
      classRanking: members.classRanking.bind(members),
    },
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
    classRanking: ranking,
    // Só a correção do perfil é usada pelas rotas do ranking.
    schoolAccess: access as never,
    requireAdminEnabled: true,
    internalToken: TOKEN,
    readiness: async () => {},
  })
  return { server, world, members, sexto, setimo, ana, bruno, carla, pending, syncs }
}

type Server = ReturnType<typeof montar>['server']

async function get(server: Server, path: string, headers: Record<string, string>) {
  const res = await server.handle(new Request(`http://local${path}`, { headers }))
  const text = await res.text()
  return {
    status: res.status,
    cache: res.headers.get('cache-control'),
    text,
    body: (text ? JSON.parse(text) : null) as Record<string, unknown> | null,
  }
}

function equipe(userId: string, claims: string) {
  return {
    'x-internal-token': TOKEN,
    'x-auth-user-id': userId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-institutions': claims,
  }
}

/** A sessão do crachá como a borda injeta (só depois de conferir a sessão no Auth). */
function cracha(profileId: string, institutionId = A) {
  return {
    'x-internal-token': TOKEN,
    'x-auth-user-id': profileId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-kids-context': 'school',
    'x-auth-kids-session-id': SESSAO,
    'x-auth-kids-institution-id': institutionId,
  }
}

const rankingDa = (classId: string, institutionId = A) =>
  `/institutions/space/${institutionId}/school/classes/${classId}/ranking`
const TABLET = '/institutions/school-student/class-ranking'

describe('G1b: o ranking da turma no app Escola', () => {
  test('a professora da turma vê o mês, na ordem e com as posições do Members, com os nomes', async () => {
    const { server, members, sexto, ana, bruno, carla } = montar()
    const res = await get(server, rankingDa(sexto), equipe(PAULA, `${A}:escola:professor`))
    expect(res.status).toBe(200)
    expect(res.cache).toBe('private, no-store')
    expect(res.body).toEqual({
      enabled: true,
      className: '6º A',
      monthKey: 'm:2027-03',
      hiddenCount: 0,
      entries: [
        { position: 1, xp: 120, firstName: 'Carla D.', enrollmentId: carla, name: 'Carla Dias' },
        { position: 2, xp: 80, firstName: 'Bruno T.', enrollmentId: bruno, name: 'Bruno Tavares' },
        { position: 2, xp: 80, firstName: 'Ana S.', enrollmentId: ana, name: 'Ana Clara Souza' },
      ],
    })
    // Só os alunos ATIVOS com perfil vão ao Members (sem o Davi, sem a Eva só pedida).
    expect(members.calls).toEqual([[ANA, BRUNO, CARLA]])
  })

  test('a ordem e as posições que o Members devolve são mantidas como vieram', async () => {
    const { server, members, sexto } = montar()
    members.answer = () => ({
      status: 200,
      body: {
        monthKey: 'm:2027-03',
        entries: [
          { profileId: ANA, xp: 50, position: 1 },
          { profileId: CARLA, xp: 50, position: 1 },
          { profileId: BRUNO, xp: 10, position: 3 },
        ],
        hiddenCount: 0,
        viewerShown: null,
      },
    })
    const res = await get(server, rankingDa(sexto), equipe(PAULA, `${A}:escola:professor`))
    expect(
      (res.body?.entries as { firstName: string; position: number }[]).map((e) => [
        e.firstName,
        e.position,
      ]),
    ).toEqual([
      ['Ana S.', 1],
      ['Carla D.', 1],
      ['Bruno T.', 3],
    ])
  })

  test('a coordenação vê qualquer turma da escola', async () => {
    const { server, sexto } = montar()
    const res = await get(server, rankingDa(sexto), equipe(CLARICE, `${A}:escola:coordenacao`))
    expect(res.status).toBe(200)
    expect(res.body?.enabled).toBe(true)
  })

  test('o professor de outra turma ou de outra escola não vê, e o Members nem é chamado', async () => {
    const { server, members, sexto } = montar()
    // O Marcos dá aula na escola, mas não no 6º A: a turma é invisível para ele.
    const outraTurma = await get(server, rankingDa(sexto), equipe(MARCOS, `${A}:escola:professor`))
    expect(outraTurma.status).toBe(404)
    expect((outraTurma.body?.error as { code: string }).code).toBe('SCHOOL_NOT_FOUND')
    // O Pedro é da escola B: sem o vínculo da escola A no cabeçalho, 403.
    const outraEscola = await get(server, rankingDa(sexto), equipe(PEDRO, `${B}:escola:professor`))
    expect(outraEscola.status).toBe(403)
    // Com o cabeçalho forjado para a escola A, o convite aceito no banco recusa.
    const forjado = await get(server, rankingDa(sexto), equipe(PEDRO, `${A}:escola:professor`))
    expect(forjado.status).toBe(403)
    // A turma da escola A pedida pelo espaço da escola B não existe lá.
    const pelaOutra = await get(server, rankingDa(sexto, B), equipe(PEDRO, `${B}:escola:professor`))
    expect(pelaOutra.status).toBe(404)
    expect(members.calls).toEqual([])
  })

  test('com o ranking desligado na turma, só `{enabled: false}`, sem ir ao Members', async () => {
    const { server, members, setimo } = montar()
    const res = await get(server, rankingDa(setimo), equipe(MARCOS, `${A}:escola:professor`))
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ enabled: false })
    expect(members.calls).toEqual([])
  })

  test('a turma fora do ano letivo em curso é 409', async () => {
    const { server, world, members, sexto } = montar()
    world.setYearOf(sexto, { endsOn: '2027-03-08' })
    const res = await get(server, rankingDa(sexto), equipe(PAULA, `${A}:escola:professor`))
    expect(res.status).toBe(409)
    expect(res.body?.error).toEqual({
      code: 'SCHOOL_CONFLICT',
      message: 'O ranking é só das turmas do ano letivo em curso.',
    })
    expect(members.calls).toEqual([])
  })

  test('o Members fora, recusando ou torto: 503 indisponível, nunca a lista vazia', async () => {
    const { server, members, sexto } = montar()
    const respostas: GatewayResult[] = [
      { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } },
      { status: 504, body: null },
      { status: 403, body: { error: { code: 'FORBIDDEN' } } },
      // Formato torto (sem o mês) e um perfil que não foi pedido.
      { status: 200, body: { entries: [] } },
      {
        status: 200,
        body: { monthKey: 'm:2027-03', entries: [{ profileId: FABIO, xp: 9, position: 1 }] },
      },
      // O mesmo perfil duas vezes.
      {
        status: 200,
        body: {
          monthKey: 'm:2027-03',
          entries: [
            { profileId: ANA, xp: 9, position: 1 },
            { profileId: ANA, xp: 9, position: 1 },
          ],
        },
      },
    ]
    for (const resposta of respostas) {
      members.answer = () => resposta
      const res = await get(server, rankingDa(sexto), equipe(PAULA, `${A}:escola:professor`))
      expect({ status: res.status, error: res.body?.error }).toEqual({
        status: 503,
        error: {
          code: 'CLASS_RANKING_UNAVAILABLE',
          message: 'O ranking da turma não abriu agora. Tente de novo daqui a pouco.',
        },
      })
    }
  })
})

describe('G1b: o ranking da turma no tablet', () => {
  test('o aluno vê a própria turma, com o apelido do crachá e sem id de ninguém', async () => {
    const { server, members } = montar()
    const res = await get(server, TABLET, cracha(ANA))
    expect(res.status).toBe(200)
    expect(res.cache).toBe('private, no-store')
    expect(res.body).toEqual({
      enabled: true,
      className: '6º A',
      monthKey: 'm:2027-03',
      entries: [
        { position: 1, xp: 120, firstName: 'Carla D.', isMe: false },
        { position: 2, xp: 80, firstName: 'Bruno T.', isMe: false },
        { position: 2, xp: 80, firstName: 'Ana S.', isMe: true },
      ],
    })
    // Nem o perfil, nem a matrícula, nem o nome completo dos colegas saem para o tablet.
    for (const segredo of [ANA, BRUNO, CARLA, 'Carla Dias', 'Bruno Tavares', 'enrollmentId'])
      expect(res.text.includes(segredo)).toBe(false)
    expect(members.calls).toEqual([[ANA, BRUNO, CARLA]])
    expect(members.viewers).toEqual([ANA])
  })

  test('o aluno fora do ranking (a chave dos pais ou a Faísca) não vê a posição de ninguém', async () => {
    const { server, members, sexto } = montar()
    members.shown.delete(BRUNO)
    expect((await get(server, TABLET, cracha(BRUNO))).body).toEqual({ enabled: false })
    expect(members.viewers).toEqual([BRUNO])
    // A professora vê a turma sem o Bruno, e só quantos ficaram de fora.
    const res = await get(server, rankingDa(sexto), equipe(PAULA, `${A}:escola:professor`))
    expect(res.body?.hiddenCount).toBe(1)
    expect(res.text.includes('Bruno')).toBe(false)
  })

  test('o aluno de outra turma ou de outra escola só vê a turma dele', async () => {
    const { server, members } = montar()
    // O Fábio é do 7º B, que está com o ranking desligado: nada da turma sai.
    const fabio = await get(server, TABLET, cracha(FABIO))
    expect(fabio.body).toEqual({ enabled: false })
    // O Gil é da escola B: vê o 6º Azul, só com ele.
    const gil = await get(server, TABLET, cracha(GIL, B))
    expect(gil.body).toEqual({
      enabled: true,
      className: '6º Azul',
      monthKey: 'm:2027-03',
      entries: [{ position: 1, xp: 30, firstName: 'Gil P.', isMe: true }],
    })
    // A Ana na sessão de um tablet da escola B não tem matrícula lá: 404.
    const anaNaB = await get(server, TABLET, cracha(ANA, B))
    expect(anaNaB.status).toBe(404)
    expect(members.calls).toEqual([[GIL]])
  })

  test('com o ranking desligado ou a turma fora do ano, o tablet não vê nada da turma', async () => {
    const { server, world, members, sexto } = montar()
    world.setRanking(sexto, false)
    expect((await get(server, TABLET, cracha(ANA))).body).toEqual({ enabled: false })
    world.setRanking(sexto, true)
    world.setYearOf(sexto, { status: 'encerrado' })
    expect((await get(server, TABLET, cracha(ANA))).body).toEqual({ enabled: false })
    expect(members.calls).toEqual([])
  })

  test('o perfil fora da matrícula é corrigido pelo Auth uma vez; sem matrícula, 404', async () => {
    const { server, world, members, syncs, pending, carla } = montar()
    // A família ligou o perfil que já tinha: a matrícula da Carla ainda aponta o provisório.
    const NOVO = '33333333-3333-4333-8333-000000000010'
    world.setEnrollment(carla, { profileId: null })
    pending.set(NOVO, carla)
    members.shown.add(NOVO)
    members.xp.set(NOVO, 120)
    const corrigido = await get(server, TABLET, cracha(NOVO))
    expect(corrigido.status).toBe(200)
    expect((corrigido.body?.entries as Record<string, unknown>[]).filter((e) => e.isMe)).toEqual([
      { position: 1, xp: 120, firstName: 'Carla D.', isMe: true },
    ])
    expect(syncs).toEqual([NOVO])
    const sem = await get(server, TABLET, cracha(SEM_MATRICULA))
    expect(sem.status).toBe(404)
    expect((sem.body?.error as { message: string }).message).toBe(
      'O ranking da turma abre para quem está matriculado.',
    )
    expect(syncs).toEqual([NOVO, SEM_MATRICULA])
  })

  test('o Members fora é 503 também no tablet', async () => {
    const { server, members } = montar()
    members.answer = () => ({ status: 502, body: null })
    const res = await get(server, TABLET, cracha(ANA))
    expect(res.status).toBe(503)
    expect((res.body?.error as { code: string }).code).toBe('CLASS_RANKING_UNAVAILABLE')
  })

  test('só a sessão do crachá chega: a sessão da equipe não abre a rota do tablet', async () => {
    const { server } = montar()
    const res = await get(server, TABLET, equipe(PAULA, `${A}:escola:professor`))
    expect(res.status).toBe(401)
  })
})
