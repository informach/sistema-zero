import { describe, expect, test } from 'bun:test'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import {
  InstitutionSchoolPeopleService,
  SCHOOL_PEOPLE_SELF_REMOVAL,
} from '../../src/application/institution-school-people.service'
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

// A2 (G6 Equipe): a gestão convida, reenvia e tira pessoas pelo app Escola; a coordenação só lê.
const TOKEN = 'token-interno-de-teste-123'
const EQUIPE = '11111111-1111-4111-8111-111111111111'
const RENATA = '22222222-2222-4222-8222-000000000001'
const CARLA = '22222222-2222-4222-8222-000000000002'
const PAULA = '22222222-2222-4222-8222-000000000003'

async function montar() {
  const staff = new InMemoryStaffRepository()
  const store = new InMemoryInvitationStore(staff)
  const world = new InMemorySchoolWorld(staff, store)
  const gateway = new FakeInstitutionsGateway()
  const people = new InstitutionPeopleService({
    identity: inMemoryIdentity(store, gateway),
    tenant: (id) => store.tenant(id),
    lookup: store,
    gateway,
    communityUrl: null,
    escolaUrl: 'https://escola.exemplo.com.br',
    logger: silentLogger,
  })
  const server = createServer({
    logger: silentLogger,
    service: new InstitutionAdminService(staff),
    people,
    enrollments: inMemoryEnrollments(staff, store, gateway).service,
    schoolPeople: new InstitutionSchoolPeopleService({
      tenant: (id) => world.tenant(id),
      gateway,
      logger: silentLogger,
      people,
    }),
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
      createdBy: EQUIPE,
    })
    if (!created) throw new Error('seed')
    return created.id
  }
  const A = await criar('escola-a')
  const B = await criar('escola-b')
  acceptedStaff(store, A, {
    userId: RENATA,
    email: 'renata@a.edu.br',
    name: 'Renata',
    role: 'gestao',
  })
  acceptedStaff(store, A, {
    userId: CARLA,
    email: 'carla@a.edu.br',
    name: 'Carla',
    role: 'coordenacao',
  })
  acceptedStaff(store, A, {
    userId: PAULA,
    email: 'paula@a.edu.br',
    name: 'Paula',
    role: 'professor',
  })
  return { server, gateway, store, A, B }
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

const code = (r: { body: Record<string, unknown> | null }) =>
  (r.body?.error as { code?: string } | undefined)?.code

describe('A2: a equipe da escola pelo app Escola', () => {
  test('a gestão e a coordenação leem as pessoas; o professor e a outra escola não', async () => {
    const { server, A, B } = await montar()
    const base = `/institutions/space/${A}/school/people`
    const gestao = await call(server, 'GET', base, espaco(RENATA, A, 'gestao'))
    expect([gestao.status, gestao.cache]).toEqual([200, 'private, no-store'])
    const nomes = (gestao.body?.people as { name: string | null; status: string }[]).map(
      (p) => `${p.name}:${p.status}`,
    )
    expect(nomes.sort()).toEqual(['Carla:active', 'Paula:active', 'Renata:active'])
    expect((await call(server, 'GET', base, espaco(CARLA, A, 'coordenacao'))).status).toBe(200)
    expect((await call(server, 'GET', base, espaco(PAULA, A, 'professor'))).status).toBe(403)
    // O vínculo com A não abre B; o id da URL só escolhe.
    const outra = await call(
      server,
      'GET',
      `/institutions/space/${B}/school/people`,
      espaco(RENATA, A, 'gestao'),
    )
    expect(outra.status).toBe(403)
  })

  test('só a gestão convida; a função é da escola; o e-mail leva ao aceite do app Escola', async () => {
    const { server, gateway, A } = await montar()
    const base = `/institutions/space/${A}/school/invitations`
    const coordenacao = await call(server, 'POST', base, espaco(CARLA, A, 'coordenacao'), {
      email: 'beatriz@a.edu.br',
      role: 'professor',
    })
    expect(coordenacao.status).toBe(403)
    const papel = await call(server, 'POST', base, espaco(RENATA, A, 'gestao'), {
      email: 'beatriz@a.edu.br',
      role: 'profissional',
    })
    expect([papel.status, code(papel)]).toEqual([400, 'INSTITUTION_INVALID'])
    const criado = await call(server, 'POST', base, espaco(RENATA, A, 'gestao'), {
      email: 'Beatriz@A.edu.br',
      role: 'professor',
    })
    expect(criado.status).toBe(201)
    expect(criado.body).toMatchObject({
      emailSent: true,
      person: { email: 'beatriz@a.edu.br', role: 'professor', status: 'pending' },
    })
    expect(gateway.emails.at(-1)?.input.variables.link).toStartWith(
      'https://escola.exemplo.com.br/convite/instituicao?token=',
    )
    const repetido = await call(server, 'POST', base, espaco(RENATA, A, 'gestao'), {
      email: 'beatriz@a.edu.br',
      role: 'professor',
    })
    expect([repetido.status, code(repetido)]).toEqual([409, 'INVITATION_EXISTS'])
    // O suporte (a equipe entrando como a gestão) não escreve.
    const suporte = await call(
      server,
      'POST',
      base,
      {
        ...espaco(RENATA, A, 'gestao'),
        'x-auth-impersonator-id': EQUIPE,
      },
      { email: 'outra@a.edu.br', role: 'professor' },
    )
    expect(suporte.status).toBe(403)
  })

  test('o limite de 4 professores vale no convite pelo app', async () => {
    const { server, A } = await montar()
    const base = `/institutions/space/${A}/school/invitations`
    // Paula já é professora: cabem mais 3.
    for (const nome of ['ana', 'bia', 'caio']) {
      const r = await call(server, 'POST', base, espaco(RENATA, A, 'gestao'), {
        email: `${nome}@a.edu.br`,
        role: 'professor',
      })
      expect(r.status).toBe(201)
    }
    const quinto = await call(server, 'POST', base, espaco(RENATA, A, 'gestao'), {
      email: 'davi@a.edu.br',
      role: 'professor',
    })
    expect([quinto.status, code(quinto)]).toEqual([409, 'TEACHER_LIMIT'])
    // A coordenação não conta no limite.
    const coordenacao = await call(server, 'POST', base, espaco(RENATA, A, 'gestao'), {
      email: 'davi@a.edu.br',
      role: 'coordenacao',
    })
    expect(coordenacao.status).toBe(201)
  })

  test('reenviar e tirar da equipe: só a gestão, e ninguém tira a si mesmo', async () => {
    const { server, A } = await montar()
    const lista = await call(
      server,
      'GET',
      `/institutions/space/${A}/school/people`,
      espaco(RENATA, A, 'gestao'),
    )
    const pessoas = lista.body?.people as { invitationId: string; userId: string | null }[]
    const renata = pessoas.find((p) => p.userId === RENATA)?.invitationId
    const paula = pessoas.find((p) => p.userId === PAULA)?.invitationId
    const base = `/institutions/space/${A}/school/invitations`
    const si = await call(server, 'POST', `${base}/${renata}/revoke`, espaco(RENATA, A, 'gestao'))
    expect([si.status, (si.body?.error as { message?: string })?.message]).toEqual([
      400,
      SCHOOL_PEOPLE_SELF_REMOVAL,
    ])
    expect(
      (await call(server, 'POST', `${base}/${paula}/revoke`, espaco(CARLA, A, 'coordenacao')))
        .status,
    ).toBe(403)
    const tirada = await call(
      server,
      'POST',
      `${base}/${paula}/revoke`,
      espaco(RENATA, A, 'gestao'),
    )
    expect([tirada.status, (tirada.body?.person as { status: string }).status]).toEqual([
      200,
      'ended',
    ])
    const convite = await call(server, 'POST', base, espaco(RENATA, A, 'gestao'), {
      email: 'nova@a.edu.br',
      role: 'professor',
    })
    const novo = (convite.body?.person as { invitationId: string }).invitationId
    const reenvio = await call(
      server,
      'POST',
      `${base}/${novo}/resend`,
      espaco(RENATA, A, 'gestao'),
    )
    expect([reenvio.status, (reenvio.body?.person as { status: string }).status]).toEqual([
      200,
      'pending',
    ])
    const desconhecido = await call(
      server,
      'POST',
      `${base}/99999999-9999-4999-8999-999999999999/revoke`,
      espaco(RENATA, A, 'gestao'),
    )
    expect([desconhecido.status, code(desconhecido)]).toEqual([404, 'INVITATION_NOT_FOUND'])
  })
})
