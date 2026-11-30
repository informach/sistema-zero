import { describe, expect, test } from 'bun:test'
import { ASSIGNMENT_INPUT_ISSUES } from '@sistemazero/core/institutions'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { ASSIGNMENT_FORBIDDEN_MESSAGES } from '../../src/domain/assignment'
import { createServer } from '../../src/interfaces/http/server'
import {
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  inMemoryEnrollments,
  silentLogger,
} from '../fakes/in-memory'
import { assignmentHarness, lessonSetOption } from '../fakes/in-memory-assignments'
import { inMemoryIdentity } from '../fakes/in-memory-identity'

// Rotas do lote 18 por `app.handle` (contrato em docs/familias-e-escolas/contratos/lote-18-tarefas.md,
// seções 4.7 e 4.8): o token interno, os papéis pelo cabeçalho, o envelope de cada erro,
// `private, no-store` e a rota da equipe sem nomes, objetivo nem fatos.
const TOKEN = 'token-interno-de-teste-123'
const PESSOA = '55555555-5555-4555-8555-555555555555'
const EQUIPE = '11111111-1111-4111-8111-111111111111'
const L1 = '11111111-0000-4000-8000-000000000001'
const L2 = '11111111-0000-4000-8000-000000000002'
const SET = '22222222-0000-4000-8000-000000000001'
const SET_RASCUNHO = '22222222-0000-4000-8000-000000000003'
const SET_SEM_NOTA = '22222222-0000-4000-8000-000000000004'
const L3 = '11111111-0000-4000-8000-000000000003'

function montar() {
  const h = assignmentHarness('2026-09-02T15:00:00.000Z')
  h.world.lesson(L1)
  h.world.lesson(L2, {
    objectives: [{ sectionId: 's1', checkId: 'c1', label: 'Mover a nave', optional: false }],
  })
  h.world.lesson(L3)
  h.gateway.sets.set(SET, { set: lessonSetOption(SET, [L1, L2]), usable: true })
  h.gateway.sets.set(SET_RASCUNHO, { set: lessonSetOption(SET_RASCUNHO, [L1]), usable: false })
  h.gateway.sets.set(SET_SEM_NOTA, { set: lessonSetOption(SET_SEM_NOTA, [L3]), usable: true })
  const school = h.db.addInstitution({ kind: 'escola', contractModes: ['grade', 'codigo'] })
  const clinic = h.db.addInstitution({ kind: 'clinica' })
  const paused = h.db.addInstitution({ kind: 'escola', status: 'pausada' })
  const staff = new InMemoryStaffRepository()
  const invitations = new InMemoryInvitationStore(staff)
  const server = createServer({
    logger: silentLogger,
    service: new InstitutionAdminService(staff),
    people: new InstitutionPeopleService({
      identity: inMemoryIdentity(invitations, h.gateway),
      tenant: (id) => invitations.tenant(id),
      lookup: invitations,
      gateway: h.gateway,
      communityUrl: null,
      logger: silentLogger,
    }),
    enrollments: inMemoryEnrollments(staff, invitations, h.gateway).service,
    assignments: h.service,
    requireAdminEnabled: true,
    internalToken: TOKEN,
    readiness: async () => {},
  })
  return { ...h, server, school, clinic, paused }
}

type Server = ReturnType<typeof montar>['server']

/** Quem trabalha na instituição: o vínculo vem no cabeçalho que a borda injeta. */
function espaco(
  institutionId: string,
  kind: 'escola' | 'clinica',
  role: string,
  extra: Record<string, string> = {},
): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': PESSOA,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-user-name': 'Camila%20Souza',
    'x-auth-institutions': `${institutionId}:${kind}:${role}`,
    ...extra,
  }
}

function equipe(role = 'staff'): Record<string, string> {
  return {
    'x-internal-token': TOKEN,
    'x-auth-user-id': EQUIPE,
    'x-auth-user-role': role,
    'x-auth-user-status': 'active',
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
const message = (r: { body: Record<string, unknown> | null }) =>
  (r.body?.error as { message?: string } | undefined)?.message

describe('rotas do espaço: token, sessão e vínculo', () => {
  test('sem o token interno, 401; com ele, private, no-store', async () => {
    const t = montar()
    const base = `/institutions/space/${t.school}/assignments`
    const { 'x-internal-token': _, ...noToken } = espaco(t.school, 'escola', 'gestao')
    expect((await call(t.server, 'GET', base, noToken)).status).toBe(401)
    const ok = await call(t.server, 'GET', base, espaco(t.school, 'escola', 'gestao'))
    expect(ok.status).toBe(200)
    expect(ok.cache).toBe('private, no-store')
    expect(ok.body).toEqual({ items: [] })
  })

  test('sessão de perfil, Kids, computador, aluno e vínculo de outra instituição: 403; suporte só lê', async () => {
    const t = montar()
    const base = `/institutions/space/${t.school}/assignments`
    const refused: Record<string, string>[] = [
      espaco(t.school, 'escola', 'gestao', { 'x-auth-account-id': PESSOA }),
      espaco(t.school, 'escola', 'gestao', { 'x-auth-kids-context': 'student' }),
      espaco(t.school, 'escola', 'gestao', { 'x-auth-desktop-device-id': 'pc-1' }),
      espaco(t.school, 'escola', 'aluno'),
      espaco(t.clinic, 'clinica', 'profissional'),
    ]
    for (const headers of refused) {
      const res = await call(t.server, 'GET', base, headers)
      expect([res.status, code(res)]).toEqual([403, 'FORBIDDEN'])
    }
    const support = espaco(t.school, 'escola', 'gestao', { 'x-auth-impersonator-id': EQUIPE })
    expect((await call(t.server, 'GET', base, support)).status).toBe(200)
    const write = await call(t.server, 'POST', base, support, { lessonSetId: SET, pass: false })
    expect([write.status, message(write)]).toEqual([
      403,
      ASSIGNMENT_FORBIDDEN_MESSAGES.supportWrite,
    ])
    expect(t.db.assignments).toEqual([])
  })
})

describe('criar, ver, mudar, passar e encerrar pelo espaço', () => {
  test('201 e 200 com o mesmo requestId; o detalhe com a criança; options; o envelope de cada erro', async () => {
    const t = montar()
    const ana = t.db.enroll(t.school, { childName: 'Ana', grade: 'ef4' })
    const gestao = espaco(t.school, 'escola', 'gestao')
    const base = `/institutions/space/${t.school}/assignments`
    const body = {
      requestId: '66666666-0000-4000-8000-000000000001',
      lessonSetId: SET,
      profileIds: [ana.profileId],
      pass: true,
      dueOn: '2026-09-10',
    }
    const created = await call(t.server, 'POST', base, gestao, body)
    expect(created.status).toBe(201)
    const assignment = created.body?.assignment as { id: string; phase: string }
    expect(assignment.phase).toBe('em_andamento')
    expect((await call(t.server, 'POST', base, gestao, body)).status).toBe(200)

    const options = await call(t.server, 'GET', `${base}/options`, gestao)
    expect(options.status).toBe(200)
    expect(options.body).toMatchObject({ kind: 'tarefa', gradingAllowed: true })
    expect((options.body?.children as { name: string }[]).map((c) => c.name)).toEqual(['Ana'])

    const detail = await call(
      t.server,
      'GET',
      `${base}/${assignment.id}?profileId=${ana.profileId}`,
      gestao,
    )
    expect(detail.status).toBe(200)
    const recipient = (detail.body?.recipients as Record<string, unknown>[])[0]
    expect(recipient?.childName).toBe('Ana')
    expect(Array.isArray(recipient?.lessons)).toBe(true)

    // 400 ASSIGNMENT_INVALID (a frase do core) e VALIDATION_ERROR (o tipo torto).
    const invalid = await call(t.server, 'POST', base, gestao, { lessonSetId: SET, pass: true })
    expect([invalid.status, code(invalid), message(invalid)]).toEqual([
      400,
      'ASSIGNMENT_INVALID',
      ASSIGNMENT_INPUT_ISSUES.children,
    ])
    const torto = await call(t.server, 'POST', base, gestao, { lessonSetId: SET, pass: 'sim' })
    expect([torto.status, code(torto)]).toEqual([400, 'VALIDATION_ERROR'])
    // 409 LESSON_SET_UNAVAILABLE e ASSIGNMENT_GRADING_NOT_ALLOWED.
    const unusable = await call(t.server, 'POST', base, gestao, {
      lessonSetId: SET_RASCUNHO,
      profileIds: [ana.profileId],
      pass: true,
    })
    expect([unusable.status, code(unusable)]).toEqual([409, 'LESSON_SET_UNAVAILABLE'])
    const noGrade = await call(t.server, 'POST', base, gestao, {
      lessonSetId: SET_SEM_NOTA,
      profileIds: [ana.profileId],
      pass: true,
      grading: true,
    })
    expect([noGrade.status, code(noGrade)]).toEqual([409, 'ASSIGNMENT_GRADING_NOT_ALLOWED'])
    // 409 ASSIGNMENT_STATE.
    const state = await call(t.server, 'PATCH', `${base}/${assignment.id}`, gestao, {
      lessonSetId: SET_SEM_NOTA,
    })
    expect([state.status, code(state)]).toEqual([409, 'ASSIGNMENT_STATE'])
    // 404 ASSIGNMENT_NOT_FOUND (inexistente).
    const missing = await call(
      t.server,
      'GET',
      `${base}/77777777-0000-4000-8000-000000000001`,
      gestao,
    )
    expect([missing.status, code(missing)]).toEqual([404, 'ASSIGNMENT_NOT_FOUND'])
    // 502 UPSTREAM_ERROR (o members fora ao criar).
    t.gateway.membersDown = true
    const down = await call(t.server, 'POST', base, gestao, {
      lessonSetId: SET,
      profileIds: [ana.profileId],
      pass: true,
    })
    expect([down.status, code(down)]).toEqual([502, 'UPSTREAM_ERROR'])
    t.gateway.membersDown = false

    const ended = await call(t.server, 'POST', `${base}/${assignment.id}/end`, gestao, {})
    expect(ended.status).toBe(200)
    expect((ended.body?.assignment as { status: string }).status).toBe('encerrada')
    const closed = await call(t.server, 'GET', `${base}?state=encerradas`, gestao)
    expect((closed.body?.items as unknown[]).length).toBe(1)
    expect((await call(t.server, 'GET', `${base}?state=todas`, gestao)).status).toBe(400)
  })

  test('PLAN_ALREADY_OPEN, INSTITUTION_UNAVAILABLE e o 403 da coordenação no detalhe', async () => {
    const t = montar()
    const theo = t.db.enroll(t.clinic, { childName: 'Theo', professionalUserId: PESSOA })
    const profissional = espaco(t.clinic, 'clinica', 'profissional')
    const base = `/institutions/space/${t.clinic}/assignments`
    const body = { lessonSetId: SET, profileIds: [theo.profileId], objective: 'Treinar passos' }
    const draft = await call(t.server, 'POST', base, profissional, { ...body, pass: false })
    expect(draft.status).toBe(201)
    const id = (draft.body?.assignment as { id: string }).id
    const twice = await call(t.server, 'POST', base, profissional, { ...body, pass: true })
    expect([twice.status, code(twice)]).toEqual([409, 'PLAN_ALREADY_OPEN'])
    const passed = await call(t.server, 'POST', `${base}/${id}/pass`, profissional, {})
    expect(passed.status).toBe(200)

    const coordenacao = espaco(t.clinic, 'clinica', 'coordenacao')
    const list = await call(t.server, 'GET', base, coordenacao)
    expect((list.body?.items as { restricted: boolean }[])[0]?.restricted).toBe(true)
    const refused = await call(t.server, 'GET', `${base}/${id}`, coordenacao)
    expect([refused.status, message(refused)]).toEqual([403, ASSIGNMENT_FORBIDDEN_MESSAGES.facts])

    const caio = t.db.enroll(t.paused, { childName: 'Caio' })
    const pausedRes = await call(
      t.server,
      'POST',
      `/institutions/space/${t.paused}/assignments`,
      espaco(t.paused, 'escola', 'gestao'),
      { lessonSetId: SET, profileIds: [caio.profileId], pass: true },
    )
    expect([pausedRes.status, code(pausedRes)]).toEqual([409, 'INSTITUTION_UNAVAILABLE'])
  })
})

describe('a rota da equipe', () => {
  test('sem nomes, objetivo nem fatos (as chaves listadas); só a equipe; o token interno', async () => {
    const t = montar()
    const ana = t.db.enroll(t.school, { childName: 'Ana Beatriz' })
    await call(
      t.server,
      'POST',
      `/institutions/space/${t.school}/assignments`,
      espaco(t.school, 'escola', 'gestao'),
      { lessonSetId: SET, profileIds: [ana.profileId], pass: true },
    )
    const path = `/institutions/admin/institutions/${t.school}/assignments`
    const res = await call(t.server, 'GET', path, equipe())
    expect(res.status).toBe(200)
    expect(res.cache).toBe('private, no-store')
    expect(Object.keys(res.body ?? {}).sort()).toEqual(['counts', 'items'])
    const item = (res.body?.items as Record<string, unknown>[])[0] ?? {}
    expect(Object.keys(item).sort()).toEqual(
      [
        'createdByRole',
        'dueAt',
        'id',
        'kind',
        'lessonSetTitle',
        'phase',
        'recipients',
        'resultsRecordedAt',
        'startsAt',
      ].sort(),
    )
    expect(JSON.stringify(res.body)).not.toContain('Ana Beatriz')
    expect((await call(t.server, 'GET', path, equipe('customer'))).status).toBe(403)
    const { 'x-internal-token': _, ...noToken } = equipe()
    expect((await call(t.server, 'GET', path, noToken)).status).toBe(401)
    const unknown = await call(
      t.server,
      'GET',
      '/institutions/admin/institutions/77777777-0000-4000-8000-000000000001/assignments',
      equipe(),
    )
    expect([unknown.status, code(unknown)]).toEqual([404, 'INSTITUTION_NOT_FOUND'])
  })
})
