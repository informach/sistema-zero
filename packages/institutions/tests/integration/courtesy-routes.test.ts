import { describe, expect, test } from 'bun:test'
import { ENROLLMENT_AUTHORIZATION_VERSION } from '@sistemazero/core/institutions'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { createServer } from '../../src/interfaces/http/server'
import {
  FakeInstitutionsGateway,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  silentLogger,
} from '../fakes/in-memory'
import { inMemoryCourtesies } from '../fakes/in-memory-courtesy'
import { inMemoryIdentity } from '../fakes/in-memory-identity'

// Rotas do lote 16 por `app.handle` (contrato em docs/familias-e-escolas/contratos/lote-16-cortesia.md,
// seções 6.3, 6.8 e 6.10).
const TOKEN = 'token-interno-de-teste-123'
const ACTOR = '11111111-1111-4111-8111-111111111111'
const GESTORA = '55555555-5555-4555-8555-555555555555'
const FAMILIA = '22222222-2222-4222-8222-222222222222'
const MAE = 'mae@exemplo.com'

/** As chaves que a vista do espaço pode ter (`InstitutionCourtesyView`). */
const SPACE_VIEW_KEYS = [
  'canIndicate',
  'countedOn',
  'courtesies',
  'indicateBlocked',
  'institution',
  'open',
  'payingFamilies',
  'slots',
]
const ITEM_KEYS = [
  'acceptedAt',
  'childName',
  'email',
  'endedAt',
  'endedReason',
  'id',
  'indicatedAt',
  'indicatedVia',
  'lastDay',
  'rank',
  'renewalStopped',
  'renews',
  'status',
]

async function montar() {
  const staff = new InMemoryStaffRepository()
  const invitations = new InMemoryInvitationStore(staff)
  const gateway = new FakeInstitutionsGateway()
  const t = inMemoryCourtesies({ staff, invitations, gateway })
  const server = createServer({
    logger: silentLogger,
    service: new InstitutionAdminService(staff),
    people: new InstitutionPeopleService({
      identity: inMemoryIdentity(invitations, gateway),
      tenant: (id) => invitations.tenant(id),
      lookup: invitations,
      gateway,
      communityUrl: null,
      logger: silentLogger,
    }),
    enrollments: t.enrollments,
    courtesies: t.service,
    requireAdminEnabled: true,
    internalToken: TOKEN,
    readiness: async () => {},
  })
  const criar = async (name: string, code: string) => {
    const made = await staff.createInstitution({
      kind: 'clinica',
      name,
      slug: code.toLowerCase(),
      contractModes: ['codigo'],
      document: null,
      createdBy: ACTOR,
    })
    if (!made) throw new Error('seed')
    await staff.updateInstitution(made.id, { status: 'em_uso' })
    await staff.createCode(made.id, code, ACTOR)
    return made.id
  }
  const clinica = await criar('Clínica Girassol', 'GIRASSOL-CRIAR')
  const outra = await criar('Clínica Sol', 'SOL-2026')
  t.store.setCount(clinica, 20, '2099-12-31')
  return { ...t, server, clinica, outra, staff }
}

type Server = Awaited<ReturnType<typeof montar>>['server']

function equipe(role = 'admin'): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': ACTOR,
    'x-auth-user-role': role,
    'x-auth-user-status': 'active',
    'x-auth-user-name': 'Equipe%20Zero',
  }
}

/** Quem trabalha na instituição: o vínculo vem no cabeçalho que a borda injeta. */
function espaco(
  institutionId: string,
  role = 'coordenacao',
  extra: Record<string, string> = {},
): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': GESTORA,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-institutions': `${institutionId}:clinica:${role}`,
    ...extra,
  }
}

function familia(email = MAE): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': FAMILIA,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-kids-context': 'parent',
    'x-auth-user-email': email,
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

describe('rotas do plano de cortesia', () => {
  test('o token interno é exigido em todas, e todas respondem private, no-store', async () => {
    const t = await montar()
    const { 'x-internal-token': _, ...semToken } = equipe()
    for (const path of [
      `/institutions/admin/institutions/${t.clinica}/courtesy`,
      `/institutions/space/${t.clinica}/courtesy`,
    ]) {
      const res = await call(t.server, 'GET', path, semToken)
      expect(res.status).toBe(401)
    }
    const ok = await call(
      t.server,
      'GET',
      `/institutions/space/${t.clinica}/courtesy`,
      espaco(t.clinica),
    )
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    const admin = await call(
      t.server,
      'GET',
      `/institutions/admin/institutions/${t.clinica}/courtesy`,
      equipe('staff'),
    )
    expect(admin.headers.get('cache-control')).toBe('private, no-store')
  })

  test('equipe: a leitura é da equipe; indicar, cancelar, parar e contar só o admin', async () => {
    const t = await montar()
    const base = `/institutions/admin/institutions/${t.clinica}`
    expect((await call(t.server, 'GET', `${base}/courtesy`, equipe('staff'))).status).toBe(200)
    const corpo = { email: MAE, childName: 'Theo Lima', reason: 'A clínica pediu por telefone.' }
    expect(
      (await call(t.server, 'POST', `${base}/courtesies`, equipe('staff'), corpo)).status,
    ).toBe(403)
    expect(
      (await call(t.server, 'POST', `${base}/courtesy/recount`, equipe('staff'), {})).status,
    ).toBe(403)
    const criada = await call(t.server, 'POST', `${base}/courtesies`, equipe(), corpo)
    expect(criada.status).toBe(201)
    const { courtesy, emailSent } = (await criada.json()) as {
      courtesy: { id: string; indicatedVia: string }
      emailSent: boolean
    }
    expect({ via: courtesy.indicatedVia, emailSent }).toEqual({ via: 'equipe', emailSent: true })
    expect(t.staff.entries.map((e) => e.actorName)).toEqual(['Equipe Zero'])
    const vista = await call(t.server, 'GET', `${base}/courtesy`, equipe('staff'))
    const admin = (await vista.json()) as { courtesies: { indicatedByName: string; grants: [] }[] }
    expect(admin.courtesies[0]).toMatchObject({ indicatedByName: 'Equipe Zero', grants: [] })
    const cancelada = await call(
      t.server,
      'POST',
      `${base}/courtesies/${courtesy.id}/cancel`,
      equipe(),
      {},
    )
    expect(cancelada.status).toBe(200)
    expect(((await cancelada.json()) as { courtesy: { status: string } }).courtesy.status).toBe(
      'cancelada',
    )
    const parada = await call(
      t.server,
      'POST',
      `${base}/courtesies/${courtesy.id}/stop`,
      equipe(),
      {},
    )
    expect(parada.status).toBe(409)
    expect(await codigo(parada)).toBe('COURTESY_STATE')
    const contagem = await call(t.server, 'POST', `${base}/courtesy/recount`, equipe(), {})
    expect(contagem.status).toBe(200)
    expect(((await contagem.json()) as { countedOn: string }).countedOn).toBe('2026-12-01')
  })

  test('espaço: o vínculo do cabeçalho decide; o id da URL sozinho nunca autoriza', async () => {
    const t = await montar()
    const path = `/institutions/space/${t.clinica}/courtesy`
    expect((await call(t.server, 'GET', path, espaco(t.clinica))).status).toBe(200)
    expect((await call(t.server, 'GET', path, espaco(t.clinica, 'gestao'))).status).toBe(200)
    // Professor, profissional, vínculo de outra instituição ou nenhum vínculo: 403.
    for (const headers of [
      espaco(t.clinica, 'profissional'),
      espaco(t.clinica, 'professor'),
      espaco(t.outra),
      espaco(t.clinica, 'coordenacao', { 'x-auth-institutions': '' }),
    ]) {
      const res = await call(t.server, 'GET', path, headers)
      expect(res.status).toBe(403)
      expect(await codigo(res)).toBe('FORBIDDEN')
    }
    // A sessão de perfil, a do Kids e o computador do Marketing: 403 também com o vínculo.
    const restrictedContexts: Record<string, string>[] = [
      { 'x-auth-account-id': FAMILIA },
      { 'x-auth-kids-context': 'parent' },
      { 'x-auth-desktop-device-id': 'computador-1' },
    ]
    for (const extra of restrictedContexts) {
      expect(
        (await call(t.server, 'GET', path, espaco(t.clinica, 'coordenacao', extra))).status,
      ).toBe(403)
    }
    // O suporte lê, mas não escreve.
    const suporte = espaco(t.clinica, 'coordenacao', { 'x-auth-impersonator-id': ACTOR })
    expect((await call(t.server, 'GET', path, suporte)).status).toBe(200)
    const escrita = await call(
      t.server,
      'POST',
      `/institutions/space/${t.clinica}/courtesies`,
      suporte,
      {
        email: MAE,
        childName: 'Theo Lima',
      },
    )
    expect(escrita.status).toBe(403)
    expect(t.store.rows).toHaveLength(0)
  })

  test('espaço: indicar confere o vínculo na hora; a resposta só tem as chaves da vista', async () => {
    const t = await montar()
    const indicar = await call(
      t.server,
      'POST',
      `/institutions/space/${t.clinica}/courtesies`,
      espaco(t.clinica),
      { email: MAE, childName: 'Theo Lima' },
    )
    expect(indicar.status).toBe(201)
    expect(t.gateway.linkChecks).toEqual([
      { userId: GESTORA, institutionId: t.clinica, role: 'coordenacao' },
    ])
    // A família aceita (o aceite liga a inscrição e a conta à cortesia).
    const criada = await call(t.server, 'POST', '/institutions/enrollments', familia(), {
      code: 'GIRASSOL-CRIAR',
      child: { name: 'Theo Lima', birthDate: '2017-04-10' },
      professionalRef: null,
      authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
      responsible: true,
    })
    const { enrollment } = (await criada.json()) as { enrollment: { id: string } }
    const aceite = await call(
      t.server,
      'POST',
      `/institutions/enrollments/${enrollment.id}/courtesy`,
      familia(),
      {},
    )
    expect(aceite.status).toBe(200)
    const vista = await call(
      t.server,
      'GET',
      `/institutions/space/${t.clinica}/courtesy`,
      espaco(t.clinica),
    )
    const view = (await vista.json()) as Record<string, unknown> & {
      courtesies: Record<string, unknown>[]
    }
    expect(Object.keys(view).sort()).toEqual(SPACE_VIEW_KEYS)
    expect(Object.keys(view.institution as object).sort()).toEqual(['id', 'kind', 'name'])
    for (const item of view.courtesies) expect(Object.keys(item).sort()).toEqual(ITEM_KEYS)
    const texto = JSON.stringify(view)
    for (const proibido of ['accountId', 'payers', 'plan', 'lead', FAMILIA, enrollment.id])
      expect(texto).not.toContain(proibido)
    expect(view.courtesies[0]).toMatchObject({ status: 'ativa', childName: 'Theo L.', rank: 1 })
    // Vínculo encerrado no auth: a escrita é recusada; auth fora: 502.
    t.gateway.linkActive = false
    const id = (view.courtesies[0] as { id: string }).id
    const parar = await call(
      t.server,
      'POST',
      `/institutions/space/${t.clinica}/courtesies/${id}/stop`,
      espaco(t.clinica),
      {},
    )
    expect(parar.status).toBe(403)
    t.gateway.linkActive = true
    t.gateway.down = true
    const fora = await call(
      t.server,
      'POST',
      `/institutions/space/${t.clinica}/courtesies/${id}/stop`,
      espaco(t.clinica),
      {},
    )
    expect(fora.status).toBe(502)
    expect(await codigo(fora)).toBe('UPSTREAM_ERROR')
  })

  test('família: as opções trazem a indicação só para o e-mail certo', async () => {
    const t = await montar()
    await call(t.server, 'POST', `/institutions/space/${t.clinica}/courtesies`, espaco(t.clinica), {
      email: MAE,
      childName: 'Theo Lima',
    })
    const opcoes = async (headers: Record<string, string>) =>
      (
        (await (
          await call(
            t.server,
            'GET',
            '/institutions/enrollments/options?code=GIRASSOL-CRIAR',
            headers,
          )
        ).json()) as { courtesy?: unknown }
      ).courtesy
    expect(await opcoes(familia())).toEqual({ id: expect.any(String), childName: 'Theo Lima' })
    expect(await opcoes(familia('MAE%40exemplo.com'))).toEqual({
      id: expect.any(String),
      childName: 'Theo Lima',
    })
    expect(await opcoes(familia('outra@exemplo.com'))).toBeNull()
    const { 'x-auth-user-email': _, ...semEmail } = familia()
    expect(await opcoes(semEmail)).toBeNull()
  })

  test('o envelope dos erros novos', async () => {
    const t = await montar()
    const base = `/institutions/space/${t.clinica}`
    const invalido = await call(t.server, 'POST', `${base}/courtesies`, espaco(t.clinica), {
      email: 'sem-arroba',
      childName: 'Theo',
    })
    expect(invalido.status).toBe(400)
    expect(await invalido.json()).toEqual({
      error: { code: 'COURTESY_INVALID', message: 'Confira o e-mail do responsável.' },
    })
    await call(t.server, 'POST', `${base}/courtesies`, espaco(t.clinica), {
      email: MAE,
      childName: 'Theo Lima',
    })
    const semVaga = await call(t.server, 'POST', `${base}/courtesies`, espaco(t.clinica), {
      email: 'pai@exemplo.com',
      childName: 'Lia Lima',
    })
    expect(semVaga.status).toBe(409)
    expect(await codigo(semVaga)).toBe('COURTESY_NO_SLOT')
    t.store.setCount(t.clinica, 40, '2099-12-31')
    const repetido = await call(t.server, 'POST', `${base}/courtesies`, espaco(t.clinica), {
      email: MAE,
      childName: 'Lia Lima',
    })
    expect(await codigo(repetido)).toBe('COURTESY_EXISTS')
    const perdida = await call(
      t.server,
      'POST',
      `${base}/courtesies/00000000-0000-4000-8000-000000000999/cancel`,
      espaco(t.clinica),
      {},
    )
    expect(perdida.status).toBe(404)
    expect(await perdida.json()).toEqual({
      error: { code: 'COURTESY_NOT_FOUND', message: 'Não encontramos esta cortesia.' },
    })
    await t.staff.updateInstitution(t.clinica, { status: 'pausada' })
    const pausada = await call(t.server, 'POST', `${base}/courtesies`, espaco(t.clinica), {
      email: 'pai@exemplo.com',
      childName: 'Lia Lima',
    })
    expect(pausada.status).toBe(409)
    expect(await codigo(pausada)).toBe('COURTESY_UNAVAILABLE')
    t.lock.held = true
    const ocupada = await call(
      t.server,
      'POST',
      `/institutions/admin/institutions/${t.clinica}/courtesy/recount`,
      equipe(),
      {},
    )
    expect(ocupada.status).toBe(409)
    expect(await codigo(ocupada)).toBe('COURTESY_COUNT_BUSY')
    // A família sem a cortesia: 404 com a frase dela.
    const criada = await call(
      t.server,
      'POST',
      '/institutions/enrollments',
      familia('x@exemplo.com'),
      {
        code: 'SOL-2026',
        child: { name: 'Theo Lima', birthDate: '2017-04-10' },
        professionalRef: null,
        authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
        responsible: true,
      },
    )
    const { enrollment } = (await criada.json()) as { enrollment: { id: string } }
    const semCortesia = await call(
      t.server,
      'POST',
      `/institutions/enrollments/${enrollment.id}/courtesy`,
      familia('x@exemplo.com'),
      {},
    )
    expect(semCortesia.status).toBe(404)
    expect(await codigo(semCortesia)).toBe('COURTESY_NOT_FOUND')
    // A sessão de suporte não aceita pela família.
    const suporte = await call(
      t.server,
      'POST',
      `/institutions/enrollments/${enrollment.id}/courtesy`,
      { ...familia(), 'x-auth-impersonator-id': ACTOR },
      {},
    )
    expect(suporte.status).toBe(403)
  })
})
