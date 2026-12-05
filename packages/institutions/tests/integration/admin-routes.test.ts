import { describe, expect, test } from 'bun:test'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { createServer } from '../../src/interfaces/http/server'
import {
  FakeInstitutionsGateway,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  inMemoryEnrollments,
  silentLogger,
} from '../fakes/in-memory'
import { inMemoryIdentity } from '../fakes/in-memory-identity'

const TOKEN = 'token-interno-de-teste-123'
const ADMIN_ID = '11111111-1111-4111-8111-111111111111'

function app(opts: { metricsToken?: string } = {}) {
  const repo = new InMemoryStaffRepository()
  const store = new InMemoryInvitationStore(repo)
  const server = createServer({
    logger: silentLogger,
    service: new InstitutionAdminService(repo),
    people: new InstitutionPeopleService({
      identity: inMemoryIdentity(store, new FakeInstitutionsGateway()),
      tenant: (id) => store.tenant(id),
      lookup: store,
      gateway: new FakeInstitutionsGateway(),
      communityUrl: null,
      logger: silentLogger,
    }),
    enrollments: inMemoryEnrollments(repo, store).service,
    requireAdminEnabled: true,
    internalToken: TOKEN,
    metricsToken: opts.metricsToken,
    countByStatus: () => repo.countByStatus(),
    readiness: async () => {},
  })
  return { repo, server }
}

function headers(role: string, extra: Record<string, string> = {}): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': ADMIN_ID,
    'x-auth-user-role': role,
    'x-auth-user-status': 'active',
    'x-auth-user-name': encodeURIComponent('Júlia da Equipe'),
    ...extra,
  }
}

function call(
  server: ReturnType<typeof app>['server'],
  method: string,
  path: string,
  init: { headers?: Record<string, string>; body?: unknown } = {},
) {
  return server.handle(
    new Request(`http://local${path}`, {
      method,
      headers: init.headers ?? headers('admin'),
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    }),
  )
}

const NEW = { kind: 'escola', name: 'Escola Girassol', contractModes: ['grade'] }

describe('rotas da equipe', () => {
  test('sem o token interno, 401 (antes de olhar o corpo)', async () => {
    const { server } = app()
    const res = await call(server, 'POST', '/institutions/admin/institutions', {
      headers: { ...headers('admin'), 'x-internal-token': 'errado-errado-errado' },
      body: { lixo: true },
    })
    expect(res.status).toBe(401)
  })

  test('sem os cabeçalhos do gateway, 401; aluno ou conta inativa, 403', async () => {
    const { server } = app()
    const noRole = await call(server, 'GET', '/institutions/admin/institutions', {
      headers: { 'x-internal-token': TOKEN },
    })
    expect(noRole.status).toBe(401)
    const member = await call(server, 'GET', '/institutions/admin/institutions', {
      headers: headers('member'),
    })
    expect(member.status).toBe(403)
    const inactive = await call(server, 'GET', '/institutions/admin/institutions', {
      headers: { ...headers('admin'), 'x-auth-user-status': 'suspended' },
    })
    expect(inactive.status).toBe(403)
  })

  test('staff lê e registra entrada, mas não cria', async () => {
    const { server } = app()
    const created = await call(server, 'POST', '/institutions/admin/institutions', { body: NEW })
    expect(created.status).toBe(201)
    const { institution } = (await created.json()) as { institution: { id: string } }

    const staffCreate = await call(server, 'POST', '/institutions/admin/institutions', {
      headers: headers('staff'),
      body: NEW,
    })
    expect(staffCreate.status).toBe(403)

    const list = await call(server, 'GET', '/institutions/admin/institutions?kind=escola', {
      headers: headers('staff'),
    })
    expect(list.status).toBe(200)
    expect(((await list.json()) as { items: unknown[] }).items).toHaveLength(1)

    const entry = await call(
      server,
      'POST',
      `/institutions/admin/institutions/${institution.id}/entries`,
      { headers: headers('staff'), body: { reason: 'Ajudar a coordenação no primeiro acesso' } },
    )
    expect(entry.status).toBe(201)
    const body = (await entry.json()) as { entry: { actorName: string } }
    expect(body.entry.actorName).toBe('Júlia da Equipe')
  })

  test('validação com envelope fixo e 404; E1: só escola com a grade; o código saiu', async () => {
    const { server } = app()
    const invalid = await call(server, 'POST', '/institutions/admin/institutions', {
      body: { kind: 'hospital', name: 'X', contractModes: [] },
    })
    expect(invalid.status).toBe(400)
    expect(await invalid.json()).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'Requisição inválida' },
    })

    const badId = await call(server, 'GET', '/institutions/admin/institutions/nao-e-uuid')
    expect(badId.status).toBe(400)

    const missing = await call(
      server,
      'GET',
      '/institutions/admin/institutions/00000000-0000-4000-8000-999999999999',
    )
    expect(missing.status).toBe(404)

    // E1: clínica, parceira e os modos que não são a grade nem passam da borda do serviço.
    for (const body of [
      { kind: 'clinica', name: 'Clínica Girassol', contractModes: ['codigo'] },
      { kind: 'parceira', name: 'Ateliê Curumim', contractModes: ['vagas'] },
      { kind: 'escola', name: 'Escola Ipê', contractModes: ['grade', 'codigo'] },
    ]) {
      const refused = await call(server, 'POST', '/institutions/admin/institutions', { body })
      expect(refused.status).toBe(400)
    }

    const created = await call(server, 'POST', '/institutions/admin/institutions', { body: NEW })
    const { institution } = (await created.json()) as { institution: { id: string } }
    const code = await call(
      server,
      'POST',
      `/institutions/admin/institutions/${institution.id}/codes`,
      { body: { code: 'girassol-criar' } },
    )
    expect(code.status).toBe(404)

    const modes = await call(
      server,
      'PATCH',
      `/institutions/admin/institutions/${institution.id}`,
      { body: { contractModes: ['codigo'] } },
    )
    expect(modes.status).toBe(400)
  })

  test('saúde aberta; métricas só com token', async () => {
    const without = app().server
    expect((await call(without, 'GET', '/healthz')).status).toBe(200)
    expect((await call(without, 'GET', '/readyz')).status).toBe(200)
    expect((await call(without, 'GET', '/metrics')).status).toBe(404)

    const withToken = app({ metricsToken: 'metricas-de-teste-1234' }).server
    expect((await call(withToken, 'GET', '/metrics', { headers: {} })).status).toBe(401)
    const ok = await call(withToken, 'GET', '/metrics', {
      headers: { 'x-metrics-token': 'metricas-de-teste-1234' },
    })
    expect(ok.status).toBe(200)
  })
})
