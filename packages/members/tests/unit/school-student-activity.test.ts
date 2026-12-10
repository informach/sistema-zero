import { describe, expect, test } from 'bun:test'
import type { SchoolStudentRecipientView } from '@sistemazero/core/institutions'
import { Elysia } from 'elysia'
import { SchoolStudentActivityService } from '../../src/application/school-access/school-student-activity.service'
import type { SchoolRecipientSource } from '../../src/domain/ports/school-student-lessons.port'
import { createSchoolRecipientHttpGateway } from '../../src/infrastructure/gateways/school-recipient-http.gateway'
import type { AttemptRecord } from '../../src/infrastructure/persistence/drizzle/activity-attempts.repository'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { schoolStudentRoutes } from '../../src/interfaces/http/routes/school-student.routes'
import { silentLogger } from '../fakes/in-memory'

const TOKEN = 'token-interno-de-teste-123'
const ESCOLA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const OUTRA = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const PERFIL = '33333333-3333-4333-8333-000000000001'
const SESSAO = '55555555-5555-4555-8555-555555555555'
const TAREFA = 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1'
const MATRICULA = 'c2c2c2c2-c2c2-4c2c-8c2c-c2c2c2c2c2c2'
const RECEBEU = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'
const ATIVIDADE = 'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1'
const REVISAO = 'f2f2f2f2-f2f2-4f2f-8f2f-000000000001'
const BIBLIOTECA = 'f3f3f3f3-f3f3-4f3f-8f3f-f3f3f3f3f3f3'
const CASA = 'f4f4f4f4-f4f4-4f4f-8f4f-000000000001'
const SALA = 'f4f4f4f4-f4f4-4f4f-8f4f-000000000002'
const LICENCA = 'f5f5f5f5-f5f5-4f5f-8f5f-f5f5f5f5f5f5'
const NOVA = 'f6f6f6f6-f6f6-4f6f-8f6f-f6f6f6f6f6f6'
const NOW = new Date('2027-03-09T15:00:00.000Z')

const recipient: SchoolStudentRecipientView = {
  institutionId: ESCOLA,
  activityId: TAREFA,
  enrollmentId: MATRICULA,
  recipientId: RECEBEU,
  libraryActivityId: ATIVIDADE,
  revisionId: REVISAO,
}

/** As duas etapas mínimas de uma variante (construir e jogar), como a política pede. */
function steps(prefix: string) {
  const build = `${prefix}-0000-4000-8000-000000000001`
  return [
    {
      id: build,
      workspace: {
        kind: 'project',
        tool: 'studio',
        start: {
          kind: 'material',
          project: { materialId: `${prefix}-0000-4000-8000-0000000000aa`, sha256: 'a'.repeat(64) },
        },
      },
      criterionIds: [],
    },
    {
      id: `${prefix}-0000-4000-8000-000000000002`,
      workspace: { kind: 'playtest', projectStepId: build },
      criterionIds: [],
    },
  ]
}

/** A revisão presa com a variante da equipe ANTES da do aluno (a escolha não é a primeira). */
function pinned(extra: { withdrawal?: unknown; variants?: unknown[] } = {}) {
  return {
    revision: {
      id: REVISAO,
      activityId: ATIVIDADE,
      libraryId: BIBLIOTECA,
      current: true,
      withdrawal: extra.withdrawal ?? null,
    },
    content: {
      title: 'Grupos que multiplicam',
      criteria: [],
      variants: extra.variants ?? [
        { id: SALA, audience: 'professional', steps: steps('a0a0a0a0') },
        { id: CASA, audience: 'home', steps: steps('b0b0b0b0') },
      ],
    },
    materials: [],
  }
}

function montar(
  options: {
    confirm?: Awaited<ReturnType<SchoolRecipientSource['confirm']>>
    pinned?: ReturnType<typeof pinned> | null
    seat?: { grantIds: string[]; validUntil: Date | null } | null
    open?: Partial<AttemptRecord> | null
  } = {},
) {
  const asked: unknown[] = []
  const seatsAsked: unknown[] = []
  const written: unknown[] = []
  const service = new SchoolStudentActivityService({
    recipients: {
      confirm: async (input) => {
        asked.push(input)
        return options.confirm === undefined ? recipient : options.confirm
      },
    },
    library: {
      pinnedRevision: async () =>
        (options.pinned === undefined ? pinned() : options.pinned) as never,
    },
    seats: {
      covers: async (input) => {
        seatsAsked.push(input)
        return options.seat === undefined ? { grantIds: [LICENCA], validUntil: null } : options.seat
      },
    },
    attempts: {
      startSchoolAttempt: async (attempt) => {
        written.push(attempt)
        if (options.open)
          return {
            attempt: { ...attempt, version: 1, updatedAt: NOW, ...options.open },
            created: false,
          }
        return { attempt: { ...attempt, version: 1, updatedAt: NOW }, created: true }
      },
    },
    clock: () => NOW,
    logger: silentLogger,
    newId: () => NOVA,
  })
  const routes = new Elysia()
    .onError(({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger: silentLogger })
      set.status = status
      return body
    })
    .use(schoolStudentRoutes({ internalToken: TOKEN, activities: service }))
  return { service, routes, asked, seatsAsked, written }
}

/** O teste só entrega pedidos ao app: não depende dos tipos das rotas montadas. */
type Handles = Pick<Elysia, 'handle'>

const cracha = {
  'x-internal-token': TOKEN,
  'x-auth-user-id': PERFIL,
  'x-auth-user-status': 'active',
  'x-auth-kids-context': 'school',
  'x-auth-kids-session-id': SESSAO,
  'x-auth-kids-institution-id': ESCOLA,
}

async function start(routes: Handles, headers: Record<string, string> = cracha) {
  const res = await routes.handle(
    new Request(`http://local/members/school-student/activities/${TAREFA}/attempt`, {
      method: 'POST',
      headers,
    }),
  )
  return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}

describe('a tentativa da escola na atividade da biblioteca (lote K)', () => {
  test('grava sem conta nem família, com a origem da escola, a variante do aluno e a licença da vaga', async () => {
    const { routes, asked, seatsAsked, written } = montar()
    const res = await start(routes)
    expect(res.status).toBe(201)
    expect(res.body.attempt).toEqual({
      attemptId: NOVA,
      state: 'created',
      startedAt: NOW.toISOString(),
      created: true,
      activityTitle: 'Grupos que multiplicam',
    })
    // A escola e o perfil vêm da sessão do crachá (cabeçalhos da borda), nunca do corpo.
    expect(asked).toEqual([{ institutionId: ESCOLA, profileId: PERFIL, activityId: TAREFA }])
    expect(seatsAsked).toEqual([
      {
        profileId: PERFIL,
        institutionId: ESCOLA,
        resource: {
          kind: 'activity_library',
          libraryId: BIBLIOTECA,
          catalogAudience: 'institution',
        },
        action: 'start',
      },
    ])
    expect(written).toHaveLength(1)
    expect(written[0]).toMatchObject({
      profileId: PERFIL,
      creatorAccountId: null,
      familyId: null,
      libraryId: BIBLIOTECA,
      activityId: ATIVIDADE,
      revisionId: REVISAO,
      variantId: CASA,
      libraryLicenseId: LICENCA,
      origin: {
        kind: 'institution_assignment',
        institutionId: ESCOLA,
        enrollmentId: MATRICULA,
        assignmentId: TAREFA,
        recipientId: RECEBEU,
      },
      state: 'created',
    })
  })

  test('repetir devolve a aberta da mesma atividade da escola (200)', async () => {
    const { routes } = montar({
      open: {
        id: 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1',
        state: 'in_progress',
        origin: {
          kind: 'institution_assignment',
          institutionId: ESCOLA,
          enrollmentId: MATRICULA,
          assignmentId: TAREFA,
          recipientId: RECEBEU,
        },
      },
    })
    const res = await start(routes)
    expect(res.status).toBe(200)
    expect(res.body.attempt).toMatchObject({ state: 'in_progress', created: false })
  })

  test('as recusas: não recebeu, sem conferir, retirada, sem variante do aluno, sem vaga e aberta em casa', async () => {
    const casos: [Parameters<typeof montar>[0], number, string][] = [
      [{ confirm: 'not_found' }, 404, 'SCHOOL_ACTIVITY_NOT_FOUND'],
      [{ confirm: { ...recipient, institutionId: OUTRA } }, 404, 'SCHOOL_ACTIVITY_NOT_FOUND'],
      [{ confirm: null }, 503, 'SCHOOL_ACCESS_UNAVAILABLE'],
      [{ pinned: null }, 404, 'SCHOOL_ACTIVITY_NOT_FOUND'],
      [
        { pinned: pinned({ withdrawal: { blocksExecution: true } }) },
        410,
        'ACTIVITY_REVISION_WITHDRAWN',
      ],
      [
        {
          pinned: pinned({
            variants: [{ id: SALA, audience: 'professional', steps: steps('a0a0a0a0') }],
          }),
        },
        409,
        'SCHOOL_ACTIVITY_UNAVAILABLE',
      ],
      [{ seat: null }, 403, 'SCHOOL_SEAT_REQUIRED'],
      [
        {
          open: {
            origin: {
              kind: 'family_library',
              familyId: OUTRA,
              libraryLicenseId: LICENCA,
            },
          },
        },
        409,
        'SCHOOL_ACTIVITY_UNAVAILABLE',
      ],
    ]
    for (const [options, status, code] of casos) {
      const { routes } = montar(options)
      const res = await start(routes)
      expect([status, code]).toEqual([res.status, (res.body.error as { code: string }).code])
    }
  })

  test('só a sessão do crachá: a criança da família, o responsável e o suporte não chegam', async () => {
    const { routes, asked } = montar()
    for (const headers of [
      { ...cracha, 'x-auth-kids-context': 'student' },
      { ...cracha, 'x-auth-kids-context': 'parent' },
      { ...cracha, 'x-auth-account-id': PERFIL },
      { ...cracha, 'x-auth-impersonator-id': PERFIL },
    ])
      expect((await start(routes, headers)).status).toBe(403)
    const { 'x-auth-kids-institution-id': _drop, ...semEscola } = cracha
    expect((await start(routes, semEscola)).status).toBe(401)
    expect(asked).toEqual([])
    // Sem o serviço montado (a borda sem configurar), 424.
    const semServico = new Elysia().use(schoolStudentRoutes({ internalToken: TOKEN }))
    expect((await start(semServico)).status).toBe(424)
  })
})

describe('o fio com o serviço das escolas (lote K)', () => {
  test('assina como members; só o 404 do serviço é "não recebeu"; outra escola é indisponível', async () => {
    const calls: { url: string; init: RequestInit }[] = []
    let reply: () => Response = () => Response.json(recipient)
    const gateway = createSchoolRecipientHttpGateway({
      gatewayUrl: 'http://borda/',
      hmacSecret: 'segredo',
      fetchImpl: async (url, init) => {
        calls.push({ url: String(url), init: init ?? {} })
        return reply()
      },
    })
    const pedido = { institutionId: ESCOLA, profileId: PERFIL, activityId: TAREFA }
    expect(await gateway.confirm(pedido)).toEqual(recipient)
    expect(calls[0]?.url).toBe('http://borda/institutions/internal/school-student/recipient')
    const headers = calls[0]?.init.headers as Record<string, string>
    expect(headers['x-consumer-id']).toBe('members')
    expect(headers['x-signature']).toMatch(/^t=\d+,v1=[0-9a-f]+$/)
    expect(JSON.parse(String(calls[0]?.init.body))).toEqual(pedido)
    reply = () => Response.json({ error: { code: 'SCHOOL_NOT_FOUND' } }, { status: 404 })
    expect(await gateway.confirm(pedido)).toBe('not_found')
    reply = () => Response.json({ error: { code: 'ROUTE_NOT_FOUND' } }, { status: 404 })
    expect(await gateway.confirm(pedido)).toBeNull()
    reply = () => Response.json({ ...recipient, institutionId: OUTRA })
    expect(await gateway.confirm(pedido)).toBeNull()
    reply = () => Response.json({ ...recipient, revisionId: 'r1' })
    expect(await gateway.confirm(pedido)).toBeNull()
    reply = () => new Response('x', { status: 503 })
    expect(await gateway.confirm(pedido)).toBeNull()
  })
})
