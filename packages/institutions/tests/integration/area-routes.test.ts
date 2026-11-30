import { describe, expect, test } from 'bun:test'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { AREA_FORBIDDEN_MESSAGES } from '../../src/domain/area'
import { createServer } from '../../src/interfaces/http/server'
import { silentLogger } from '../fakes/in-memory'
import { areaHarness } from '../fakes/in-memory-area'

// Rotas do lote 19 por `app.handle` (contrato `docs/familias-e-escolas/contratos/lote-19-area.md`,
// seções 5.3, 5.6 e 15.3): o token interno, as sessões recusadas, a visita, o envelope de cada
// erro, `private, no-store` e as chaves de cada vista (nenhuma com conta, origem do plano, lead,
// texto da autorização, e-mail da família ou o objetivo na forma da coordenação).
const TOKEN = 'token-interno-de-teste-123'
const EQUIPE = '22222222-2222-4222-8222-222222222222'
const L1 = 'a1a1a1a1-0000-4000-8000-000000000001'
const L2 = 'a1a1a1a1-0000-4000-8000-000000000002'

async function montar() {
  const h = areaHarness()
  const { area, world, gateway } = h
  const clinic = await area.addInstitution({
    kind: 'clinica',
    name: 'Clínica Girassol',
    code: 'GIRASSOL',
  })
  const silvia = area.member(clinic, { name: 'Sílvia Ramos', role: 'coordenacao' })
  const camila = area.member(clinic, { name: 'Camila Souza Lima', role: 'profissional' })
  const theo = area.enroll(clinic, {
    childName: 'Theo Martins',
    professionalUserId: camila.userId,
    professionalName: 'Camila L.',
  })
  const plan = area.addPlan(clinic, theo.profileId as string, {
    lessons: [
      { id: L1, number: 1, title: 'A nave se move' },
      { id: L2, number: 2, title: 'A nave atira' },
    ],
  })
  world.lesson(L1)
  world.lesson(L2)
  gateway.ages.set(theo.profileId as string, 11)
  const server = createServer({
    logger: silentLogger,
    service: new InstitutionAdminService(area.staff),
    people: h.people,
    enrollments: h.enrollments,
    area: h.service,
    requireAdminEnabled: true,
    internalToken: TOKEN,
    readiness: async () => {},
  })
  return { ...h, server, clinic, silvia, camila, theo, plan }
}

type Ctx = Awaited<ReturnType<typeof montar>>

/** A conta adulta com o vínculo de área no cabeçalho que a borda injeta. */
function pessoa(
  userId: string,
  links: string,
  extra: Record<string, string> = {},
): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': userId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-user-name': 'S%C3%ADlvia%20Ramos',
    'x-auth-institutions': links,
    ...extra,
  }
}

function equipe(extra: Record<string, string> = {}): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': EQUIPE,
    'x-auth-user-role': 'staff',
    'x-auth-user-status': 'active',
    'x-auth-user-name': 'Equipe',
    ...extra,
  }
}

async function call(
  ctx: Ctx,
  method: string,
  path: string,
  headers: Record<string, string>,
  body?: unknown,
) {
  const res = await ctx.server.handle(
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
    text,
    // A resposta é conferida chave a chave no teste.
    body: (text ? JSON.parse(text) : null) as any,
  }
}

const FORBIDDEN_KEYS = ['"accountId"', '"planSource"', '"leadId"', '"authorizationText"']

describe('as rotas da área (lote 19)', () => {
  test('o token interno; `private, no-store`; a lista das áreas pelo cabeçalho', async () => {
    const c = await montar()
    const coord = pessoa(c.silvia.userId, `${c.clinic}:clinica:coordenacao`)
    const { 'x-internal-token': _token, ...semToken } = coord
    expect((await call(c, 'GET', '/institutions/space', semToken)).status).toBe(401)
    const list = await call(c, 'GET', '/institutions/space', coord)
    expect(list.status).toBe(200)
    expect(list.cache).toBe('private, no-store')
    expect(list.body.spaces).toHaveLength(1)
    expect(Object.keys(list.body.spaces[0]).sort()).toEqual([
      'id',
      'kind',
      'name',
      'role',
      'status',
      'viewerName',
      'visit',
    ])
    expect(list.body.spaces[0]).toMatchObject({ role: 'coordenacao', viewerName: 'Sílvia Ramos' })
    // Sem vínculo de área (só escola): a lista vazia.
    const school = await call(
      c,
      'GET',
      '/institutions/space',
      pessoa(c.silvia.userId, `${c.clinic}:escola:gestao`),
    )
    expect(school.body).toEqual({ spaces: [] })
  })

  test('sessão de perfil, Kids e computador → 403; o suporte lê, mas não escreve', async () => {
    const c = await montar()
    const coord = pessoa(c.silvia.userId, `${c.clinic}:clinica:coordenacao`)
    const disallowedSessionHeaders: readonly Record<string, string>[] = [
      { 'x-auth-account-id': '33333333-3333-4333-8333-333333333333' },
      { 'x-auth-kids-context': 'parent' },
      { 'x-auth-desktop-device-id': 'computador' },
    ]
    for (const extra of disallowedSessionHeaders) {
      const res = await call(c, 'GET', `/institutions/space/${c.clinic}`, { ...coord, ...extra })
      expect({ extra, status: res.status, code: res.body?.error?.code }).toEqual({
        extra,
        status: 403,
        code: 'FORBIDDEN',
      })
    }
    const support = { ...coord, 'x-auth-impersonator-id': EQUIPE }
    expect((await call(c, 'GET', `/institutions/space/${c.clinic}/children`, support)).status).toBe(
      200,
    )
    const write = await call(c, 'POST', `/institutions/space/${c.clinic}/invitations`, support, {
      email: 'nova@exemplo.com',
    })
    expect(write.status).toBe(403)
    expect(write.body.error.message).toBe(AREA_FORBIDDEN_MESSAGES.supportWrite)
  })

  test('a visita da equipe: sem entrada → 403; com entrada, lê; escrever → 403', async () => {
    const c = await montar()
    const before = await call(c, 'GET', `/institutions/space/${c.clinic}/overview`, equipe())
    expect([before.status, before.body.error.message]).toEqual([
      403,
      AREA_FORBIDDEN_MESSAGES.visitMissing,
    ])
    c.area.staffEntry(c.clinic, EQUIPE, '2026-11-25T14:30:00.000Z')
    const overview = await call(c, 'GET', `/institutions/space/${c.clinic}/overview`, equipe())
    expect(overview.status).toBe(200)
    expect(overview.body.payingFamilies).toBeNull()
    const write = await call(
      c,
      'POST',
      `/institutions/space/${c.clinic}/enrollments/${c.theo.id}/end`,
      equipe(),
      {},
    )
    expect([write.status, write.body.error.message]).toEqual([
      403,
      AREA_FORBIDDEN_MESSAGES.visitReadOnly,
    ])
    // A sessão de suporte da equipe não é visita.
    const support = await call(
      c,
      'GET',
      `/institutions/space/${c.clinic}`,
      equipe({ 'x-auth-impersonator-id': EQUIPE }),
    )
    expect(support.status).toBe(403)
  })

  test('as chaves de cada vista; nada de conta, origem do plano, lead nem autorização', async () => {
    const c = await montar()
    const coord = pessoa(c.silvia.userId, `${c.clinic}:clinica:coordenacao`)
    const prof = pessoa(c.camila.userId, `${c.clinic}:clinica:profissional`)
    const overview = await call(c, 'GET', `/institutions/space/${c.clinic}/overview`, coord)
    expect(Object.keys(overview.body).sort()).toEqual([
      'attention',
      'children',
      'code',
      'counts',
      'institution',
      'payingFamilies',
      'professionals',
    ])
    const children = await call(c, 'GET', `/institutions/space/${c.clinic}/children`, coord)
    expect(Object.keys(children.body).sort()).toEqual([
      'children',
      'professionals',
      'role',
      'truncated',
      'visit',
    ])
    // A forma da coordenação: sem objetivo, conjunto nem posto.
    for (const secret of ['Terminar o que começa', 'A Chave do Farol', '"objective"'])
      expect(children.text.includes(secret)).toBe(false)
    const professionals = await call(
      c,
      'GET',
      `/institutions/space/${c.clinic}/professionals`,
      coord,
    )
    expect(Object.keys(professionals.body).sort()).toEqual(['canInvite', 'professionals'])
    expect(Object.keys(professionals.body.professionals[0]).sort()).toEqual([
      'acceptedAt',
      'children',
      'email',
      'expiresAt',
      'invitationId',
      'invitedAt',
      'name',
      'plansActive',
      'status',
    ])
    const mine = await call(c, 'GET', `/institutions/space/${c.clinic}/children`, prof)
    expect(Object.keys(mine.body).sort()).toEqual([
      'children',
      'progressUnavailable',
      'role',
      'truncated',
    ])
    const file = await call(
      c,
      'GET',
      `/institutions/space/${c.clinic}/children/${c.theo.profileId}`,
      prof,
    )
    expect(file.status).toBe(200)
    expect(Object.keys(file.body).sort()).toEqual([
      'child',
      'institution',
      'plan',
      'progressUnavailable',
      'skills',
      'week',
    ])
    expect(Object.keys(file.body.child).sort()).toEqual([
      'age',
      'authorizedAt',
      'confirmedAt',
      'enrollmentId',
      'level',
      'name',
      'profileId',
    ])
    for (const res of [overview, children, professionals, mine, file])
      for (const key of FORBIDDEN_KEYS) expect(res.text.includes(key)).toBe(false)
  })

  test('o envelope de cada erro', async () => {
    const c = await montar()
    const coord = pessoa(c.silvia.userId, `${c.clinic}:clinica:coordenacao`)
    const prof = pessoa(c.camila.userId, `${c.clinic}:clinica:profissional`)
    // A coordenação pedindo a ficha: 403 com a frase de `Modelo.txt:214`.
    const facts = await call(
      c,
      'GET',
      `/institutions/space/${c.clinic}/children/${c.theo.profileId}`,
      coord,
    )
    expect([facts.status, facts.body.error]).toEqual([
      403,
      { code: 'FORBIDDEN', message: AREA_FORBIDDEN_MESSAGES.facts },
    ])
    // A criança que o profissional não atende: 404 `CHILD_NOT_FOUND`.
    const other = await call(
      c,
      'GET',
      `/institutions/space/${c.clinic}/children/cccccccc-9999-4999-8999-999999999999`,
      prof,
    )
    expect([other.status, other.body.error.code]).toEqual([404, 'CHILD_NOT_FOUND'])
    // `professionalRef` que não é profissional da instituição: 400 `PROFESSIONAL_INVALID`.
    const invalid = await call(
      c,
      'POST',
      `/institutions/space/${c.clinic}/enrollments/${c.theo.id}/professional`,
      coord,
      { professionalRef: c.silvia.invitationId },
    )
    expect([invalid.status, invalid.body.error.code]).toEqual([400, 'PROFESSIONAL_INVALID'])
    // Id que não é uuid: 400 `VALIDATION_ERROR` (sem tocar no banco).
    const runs = c.area.runs
    const badId = await call(c, 'GET', '/institutions/space/nao-e-uuid/children', coord)
    expect([badId.status, badId.body.error.code]).toEqual([400, 'VALIDATION_ERROR'])
    expect(c.area.runs).toBe(runs)
    // O profissional na parte da coordenação: 403.
    const notCoord = await call(c, 'GET', `/institutions/space/${c.clinic}/professionals`, prof)
    expect([notCoord.status, notCoord.body.error.message]).toEqual([
      403,
      AREA_FORBIDDEN_MESSAGES.coordinationOnly,
    ])
    // Tirar do espaço e tirar de novo: 200 igual; escolher quem atende na encerrada → 409.
    const ended = await call(
      c,
      'POST',
      `/institutions/space/${c.clinic}/enrollments/${c.theo.id}/end`,
      coord,
      {},
    )
    expect(ended.status).toBe(200)
    expect(Object.keys(ended.body).sort()).toEqual(['endedAt', 'enrollmentId'])
    const again = await call(
      c,
      'POST',
      `/institutions/space/${c.clinic}/enrollments/${c.theo.id}/end`,
      coord,
      {},
    )
    expect(again.body).toEqual(ended.body)
    const closed = await call(
      c,
      'POST',
      `/institutions/space/${c.clinic}/enrollments/${c.theo.id}/professional`,
      coord,
      { professionalRef: null },
    )
    expect([closed.status, closed.body.error]).toEqual([
      409,
      { code: 'ENROLLMENT_UNAVAILABLE', message: 'Esta inscrição já foi encerrada.' },
    ])
  })

  test('convidar pelo espaço: 201 com `{ person, emailSent }`', async () => {
    const c = await montar()
    const coord = pessoa(c.silvia.userId, `${c.clinic}:clinica:coordenacao`)
    const res = await call(c, 'POST', `/institutions/space/${c.clinic}/invitations`, coord, {
      email: 'nova@exemplo.com',
    })
    expect(res.status).toBe(201)
    expect(Object.keys(res.body).sort()).toEqual(['emailSent', 'person'])
    expect(res.body.person).toMatchObject({ role: 'profissional', status: 'pending' })
    const bad = await call(c, 'POST', `/institutions/space/${c.clinic}/invitations`, coord, {
      email: 'nao-e-email',
    })
    expect([bad.status, bad.body.error.code]).toEqual([400, 'INSTITUTION_INVALID'])
  })

  test('o cartão da criança e o acompanhamento da família', async () => {
    const c = await montar()
    const crianca = {
      'x-internal-token': TOKEN,
      'x-auth-user-id': c.theo.profileId as string,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-account-id': c.theo.accountId,
      'x-auth-kids-context': 'student',
      'x-auth-institutions': `${c.clinic}:clinica:aluno`,
    }
    const plans = await call(c, 'GET', '/institutions/me/plans', crianca)
    expect(plans.status).toBe(200)
    expect(plans.cache).toBe('private, no-store')
    expect(plans.body.plans).toHaveLength(1)
    expect(Object.keys(plans.body.plans[0]).sort()).toEqual([
      'course',
      'institution',
      'lessonSetTitle',
      'lessons',
      'lessonsThisWeek',
      'nextLessonId',
      'objective',
      'planId',
      'professionalShortName',
      'progressUnavailable',
      'weeklyLessons',
    ])
    // A conta adulta não lê o cartão da criança.
    const adult = await call(c, 'GET', '/institutions/me/plans', {
      ...crianca,
      'x-auth-account-id': '',
      'x-auth-kids-context': '',
    })
    expect([adult.status, adult.body.error.message]).toEqual([
      403,
      AREA_FORBIDDEN_MESSAGES.childSession,
    ])
    const familia = {
      'x-internal-token': TOKEN,
      'x-auth-user-id': c.theo.accountId,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'parent',
    }
    const follow = await call(c, 'GET', `/institutions/enrollments/${c.theo.id}/follow-up`, familia)
    expect(follow.status).toBe(200)
    expect(Object.keys(follow.body).sort()).toEqual([
      'authorizedAt',
      'child',
      'coordination',
      'enrollmentId',
      'institution',
      'plan',
      'professional',
    ])
    for (const key of FORBIDDEN_KEYS) expect(follow.text.includes(key)).toBe(false)
    // O suporte lê; de outra conta → 404; id torto → 400.
    expect(
      (
        await call(c, 'GET', `/institutions/enrollments/${c.theo.id}/follow-up`, {
          ...familia,
          'x-auth-impersonator-id': EQUIPE,
        })
      ).status,
    ).toBe(200)
    const outra = await call(c, 'GET', `/institutions/enrollments/${c.theo.id}/follow-up`, {
      ...familia,
      'x-auth-user-id': '44444444-4444-4444-8444-444444444444',
    })
    expect([outra.status, outra.body.error.code]).toEqual([404, 'ENROLLMENT_NOT_FOUND'])
    expect(
      (await call(c, 'GET', '/institutions/enrollments/nao-e-uuid/follow-up', familia)).status,
    ).toBe(400)
    // A inscrição da família traz quem encerrou (lote 19).
    const enrollment = await call(c, 'GET', `/institutions/enrollments/${c.theo.id}`, familia)
    expect(enrollment.body.enrollment.endedBy).toBeNull()
  })
})
