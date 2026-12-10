import { describe, expect, test } from 'bun:test'
import { ENROLLMENT_AUTHORIZATION_VERSION } from '@sistemazero/core/institutions'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { InstitutionEnrollmentService } from '../../src/application/institution-enrollment.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { createServer } from '../../src/interfaces/http/server'
import {
  FakeInstitutionsGateway,
  InMemoryEnrollmentStore,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  silentLogger,
} from '../fakes/in-memory'
import { inMemoryIdentity } from '../fakes/in-memory-identity'

// Rotas da inscrição por `app.handle` (contrato em docs/familias-e-escolas/contratos/lote-14-codigo.md).
// E1 (04/12/2026): a consulta do código, as opções, criar pelo código, as rotas do funil, o aceite
// da cortesia e o acompanhamento da área saíram; ficam ler, listar, escolher a criança e encerrar.
const TOKEN = 'token-interno-de-teste-123'
const ACTOR = '11111111-1111-4111-8111-111111111111'
const FAMILIA = '22222222-2222-4222-8222-222222222222'
const OUTRA = '33333333-3333-4333-8333-333333333333'
const QUALQUER = '44444444-4444-4444-8444-444444444444'

async function montar(opts: { internalToken?: string } = { internalToken: TOKEN }) {
  const staff = new InMemoryStaffRepository()
  const invitations = new InMemoryInvitationStore(staff)
  const gateway = new FakeInstitutionsGateway()
  const store = new InMemoryEnrollmentStore(staff, invitations)
  const clock = () => new Date('2026-12-01T15:00:00Z')
  const server = createServer({
    logger: silentLogger,
    service: new InstitutionAdminService(staff),
    people: new InstitutionPeopleService({
      identity: inMemoryIdentity(invitations, gateway, clock),
      tenant: (id) => invitations.tenant(id),
      lookup: invitations,
      gateway,
      communityUrl: null,
      logger: silentLogger,
    }),
    enrollments: new InstitutionEnrollmentService({
      identity: inMemoryIdentity(store, gateway, clock),
      repo: store,
      tenant: (id) => store.tenant(id),
      gateway,
      logger: silentLogger,
      clock,
    }),
    requireAdminEnabled: true,
    internalToken: opts.internalToken,
    readiness: async () => {},
  })
  const escola = await staff.createInstitution({
    kind: 'escola',
    name: 'Escola Aurora',
    slug: 'escola-aurora',
    contractModes: ['grade'],
    document: null,
    createdBy: ACTOR,
  })
  if (!escola) throw new Error('seed')
  await staff.updateInstitution(escola.id, { status: 'em_uso' })
  const pendente = () =>
    store.seed({ institutionId: escola.id, accountId: FAMILIA, status: 'aguardando_pagamento' })
  return { server, gateway, store, staff, escola: escola.id, pendente }
}

type Server = Awaited<ReturnType<typeof montar>>['server']

/** O responsável do Kids (o mais comum na inscrição). */
function familia(extra: Record<string, string> = {}, userId = FAMILIA): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': userId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-kids-context': 'parent',
    ...extra,
  }
}

function call(
  server: Server,
  method: string,
  path: string,
  headers: Record<string, string>,
  body?: unknown,
) {
  return server.handle(
    new Request(`http://local${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  )
}

async function codigo(res: Response): Promise<string | undefined> {
  return ((await res.json()) as { error?: { code?: string } }).error?.code
}

describe('E1: as rotas do código, do funil e da cortesia saíram', () => {
  test('a consulta do código, as opções, criar, o funil, a cortesia e o acompanhamento: 404', async () => {
    const { server, pendente } = await montar()
    const id = pendente().id
    const funil = {
      'content-type': 'application/json',
      'x-internal-token': TOKEN,
      'x-consumer-id': 'funnel',
    }
    const removidas: [string, string, Record<string, string>, unknown][] = [
      ['POST', '/institutions/codes/lookup', familia(), { code: 'GIRASSOL-CRIAR' }],
      ['POST', '/institutions/internal/codes/lookup', funil, { code: 'GIRASSOL-CRIAR' }],
      ['POST', '/institutions/enrollments', familia(), { code: 'GIRASSOL-CRIAR' }],
      ['POST', '/institutions/internal/enrollments/check', funil, { enrollmentId: id }],
      ['POST', '/institutions/internal/enrollments/confirm', funil, { enrollmentId: id }],
      ['POST', '/institutions/internal/families/code-plan-eligibility', funil, {}],
      ['POST', `/institutions/enrollments/${id}/courtesy`, familia(), {}],
      ['GET', `/institutions/enrollments/${id}/follow-up`, familia(), undefined],
    ]
    for (const [method, path, headers, body] of removidas) {
      const res = await call(server, method, path, headers, body)
      expect([path, res.status]).toEqual([path, 404])
    }
    // `options` agora cai no `/enrollments/:id` (não é uuid de uma inscrição da conta).
    const opcoes = await call(server, 'GET', '/institutions/enrollments/options', familia())
    expect([opcoes.status, await codigo(opcoes)]).toEqual([404, 'ENROLLMENT_NOT_FOUND'])
  })
})

describe('a família', () => {
  test('lê e lista, sem o código na vista; outra conta: 404', async () => {
    const { server, pendente } = await montar()
    const id = pendente().id
    const lida = await call(server, 'GET', `/institutions/enrollments/${id}`, familia())
    expect(lida.status).toBe(200)
    expect(lida.headers.get('cache-control')).toBe('private, no-store')
    const { enrollment } = (await lida.json()) as { enrollment: Record<string, unknown> }
    expect(enrollment).toMatchObject({
      id,
      institutionName: 'Escola Aurora',
      institutionKind: 'escola',
      status: 'aguardando_pagamento',
    })
    for (const key of ['code', 'payable', 'institutionSellsCodePlan'])
      expect(key in enrollment).toBe(false)
    const lista = await call(server, 'GET', '/institutions/enrollments', familia())
    expect(((await lista.json()) as { enrollments: unknown[] }).enrollments).toHaveLength(1)
    const outra = await call(server, 'GET', `/institutions/enrollments/${id}`, familia({}, OUTRA))
    expect([outra.status, await codigo(outra)]).toEqual([404, 'ENROLLMENT_NOT_FOUND'])
  })

  test('a conta adulta também passa; perfil, aluno, computador e sem identidade não', async () => {
    const { server } = await montar()
    const adulta = familia()
    delete adulta['x-auth-kids-context']
    expect((await call(server, 'GET', '/institutions/enrollments', adulta)).status).toBe(200)
    const restrictedHeaders: Record<string, string>[] = [
      { 'x-auth-account-id': FAMILIA },
      { 'x-auth-kids-context': 'student' },
      { 'x-auth-desktop-device-id': 'pc-1' },
      { 'x-auth-user-status': 'blocked' },
    ]
    for (const extra of restrictedHeaders) {
      const res = await call(server, 'GET', '/institutions/enrollments', familia(extra))
      expect(res.status).toBe(403)
    }
    const anonima = await call(server, 'GET', '/institutions/enrollments', {
      'x-internal-token': TOKEN,
    })
    expect(anonima.status).toBe(401)
    expect(
      (
        await call(server, 'GET', '/institutions/enrollments', {
          ...familia(),
          'x-internal-token': 'x',
        })
      ).status,
    ).toBe(401)
  })

  test('a sessão de suporte lê, mas não escreve', async () => {
    const { server, pendente } = await montar()
    const id = pendente().id
    const suporte = familia({ 'x-auth-impersonator-id': ACTOR })
    expect((await call(server, 'GET', '/institutions/enrollments', suporte)).status).toBe(200)
    const escrita = await call(server, 'POST', `/institutions/enrollments/${id}/end`, suporte, {})
    expect([escrita.status, await codigo(escrita)]).toEqual([403, 'FORBIDDEN'])
  })

  test('escolher a criança fora de aguardando_crianca → 409; corpo torto → 400; encerrar a pendente cancela', async () => {
    const { server, gateway, pendente } = await montar()
    const id = pendente().id
    const maya = gateway.addProfile(FAMILIA, 'Maya')
    const escolha = await call(server, 'POST', `/institutions/enrollments/${id}/child`, familia(), {
      profileId: maya,
      responsible: true,
      authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
      authorizationContext: 'a'.repeat(64),
    })
    expect([escolha.status, await codigo(escolha)]).toEqual([409, 'ENROLLMENT_UNAVAILABLE'])
    const torto = await call(server, 'POST', `/institutions/enrollments/${id}/child`, familia(), {
      profileId: maya,
    })
    expect([torto.status, await codigo(torto)]).toEqual([400, 'VALIDATION_ERROR'])
    const fim = await call(server, 'POST', `/institutions/enrollments/${id}/end`, familia(), {})
    expect(fim.status).toBe(200)
    expect(((await fim.json()) as { enrollment: { status: string } }).enrollment.status).toBe(
      'cancelada',
    )
    const fantasma = await call(
      server,
      'POST',
      `/institutions/enrollments/${QUALQUER}/end`,
      familia(),
      {},
    )
    expect([fantasma.status, await codigo(fantasma)]).toEqual([404, 'ENROLLMENT_NOT_FOUND'])
  })

  test('esperando a criança: a prévia e a escolha confirmam a inscrição', async () => {
    const { server, gateway, store, escola } = await montar()
    const seeded = store.seed({
      institutionId: escola,
      accountId: FAMILIA,
      status: 'aguardando_crianca',
    })
    const maya = gateway.addProfile(FAMILIA, 'Maya Lima')
    const previa = await call(
      server,
      'POST',
      `/institutions/enrollments/${seeded.id}/child`,
      familia(),
      { profileId: maya, preview: true },
    )
    expect(previa.status).toBe(200)
    const { preview } = (await previa.json()) as {
      preview: { authorization: { version: string; text: string; context: string } }
    }
    expect(preview.authorization.text).toContain('Maya Lima')
    const escolha = await call(
      server,
      'POST',
      `/institutions/enrollments/${seeded.id}/child`,
      familia(),
      {
        profileId: maya,
        responsible: true,
        authorizationVersion: preview.authorization.version,
        authorizationContext: preview.authorization.context,
      },
    )
    expect(escolha.status).toBe(200)
    const { enrollment } = (await escolha.json()) as {
      enrollment: { status: string; child: { profileId: string } }
    }
    expect(enrollment).toMatchObject({ status: 'confirmada', child: { profileId: maya } })
  })
})
