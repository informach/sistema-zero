import { describe, expect, test } from 'bun:test'
import type { ChildPlanCardView, EnrollmentFollowUpView } from '@sistemazero/core/institutions'
import {
  isChildPlanCardView,
  isEnrollmentFollowUpView,
  isInstitutionEnrollmentView,
} from '../src/lib/institution-enrollment'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'
import { createInstitutionEnrollmentReads } from '../src/server/institution-enrollments'

/**
 * As duas leituras do Kids no lote 19 (contrato `docs/familias-e-escolas/contratos/lote-19-area.md`,
 * seções 10.5 e 15.7): o acompanhamento da família (`readEnrollmentFollowUp`) e o cartão do plano
 * no Início da criança (`readChildPlans`), com as guardas novas e o `endedBy` na inscrição.
 * O serviço ainda está sendo feito: as respostas falsas seguem as vistas do core.
 */

const ENROLLMENT_ID = '70000000-0000-4000-8000-000000000019'
const PROFILE_ID = '80000000-0000-4000-8000-000000000019'
const PLAN_ID = '90000000-0000-4000-8000-000000000019'
const COURSE_ID = 'a0000000-0000-4000-8000-000000000019'
const LESSON = (n: number) => `b0000000-0000-4000-8000-00000000001${n}`

const reply = (body: unknown, status = 200): GatewayResponse<unknown> => ({ body, status })

function setup(routes: Record<string, GatewayResponse<unknown>>) {
  const reads: { path: string; opts?: CallOpts }[] = []
  const api = createInstitutionEnrollmentReads({
    gateway: {
      async gatewayFetchReadonly<T>(path: string, opts?: CallOpts) {
        reads.push({ path, opts })
        return (routes[path] ?? reply({ error: { code: 'NOT_FOUND' } }, 404)) as GatewayResponse<T>
      },
    },
    publicPost: async <T>() => reply({}, 503) as GatewayResponse<T>,
  })
  return { api, reads }
}

function followUp(over: Partial<EnrollmentFollowUpView> = {}): EnrollmentFollowUpView {
  return {
    enrollmentId: ENROLLMENT_ID,
    institution: { name: 'Clínica Girassol', kind: 'clinica' },
    child: { profileId: PROFILE_ID, name: 'Theo Martins' },
    professional: { shortName: 'Camila L.' },
    coordination: [{ shortName: 'Sílvia R.' }],
    authorizedAt: '2026-08-20T12:00:00.000Z',
    plan: {
      id: PLAN_ID,
      objective: 'Terminar o que começa',
      lessonSetTitle: 'A Chave do Farol, aulas 4 a 6',
      weeklyLessons: 2,
      passedAt: '2026-11-23T12:00:00.000Z',
      reviewOn: null,
      lessonsTotal: 3,
      lessonsDone: 1,
      lessonsThisWeek: 1,
      progressUnavailable: false,
    },
    ...over,
  }
}

function card(over: Partial<ChildPlanCardView> = {}): ChildPlanCardView {
  return {
    planId: PLAN_ID,
    institution: { name: 'Clínica Girassol', kind: 'clinica' },
    professionalShortName: 'Camila L.',
    objective: 'Pedir ajuda depois de tentar',
    lessonSetTitle: 'A Chave do Farol, aulas 4 a 6',
    course: { id: COURSE_ID, title: 'A Chave do Farol' },
    weeklyLessons: 2,
    lessons: [
      { id: LESSON(4), number: 4, title: 'A porta', state: 'feita_na_semana' },
      { id: LESSON(5), number: 5, title: 'A memória', state: 'sua_vez' },
      { id: LESSON(6), number: 6, title: 'O farol', state: 'depois' },
    ],
    nextLessonId: LESSON(5),
    lessonsThisWeek: 1,
    progressUnavailable: false,
    ...over,
  }
}

const followUpPath = `/institutions/enrollments/${ENROLLMENT_ID}/follow-up`

describe('lote 19: o acompanhamento da inscrição (readEnrollmentFollowUp)', () => {
  test('id fora do uuid nem vai à borda', async () => {
    const q = setup({})
    expect(await q.api.readEnrollmentFollowUp('nao-e-uuid')).toEqual({ kind: 'not-found' })
    expect(await q.api.readEnrollmentFollowUp('../follow-up')).toEqual({ kind: 'not-found' })
    expect(q.reads).toEqual([])
  })

  test('200 no formato: a vista, pela rota da família e com prazo próprio', async () => {
    const value = followUp()
    const q = setup({ [followUpPath]: reply(value) })
    expect(await q.api.readEnrollmentFollowUp(ENROLLMENT_ID)).toEqual({ kind: 'ok', value })
    expect(q.reads.map((r) => r.path)).toEqual([followUpPath])
    expect(typeof q.reads[0]?.opts?.timeoutMs).toBe('number')
  })

  test('sem profissional, sem coordenação e sem plano também passa', async () => {
    const value = followUp({ professional: null, coordination: [], plan: null })
    const q = setup({ [followUpPath]: reply(value) })
    expect(await q.api.readEnrollmentFollowUp(ENROLLMENT_ID)).toEqual({ kind: 'ok', value })
  })

  test('404 ENROLLMENT_NOT_FOUND é "não existe"; 404 sem o código (rota ausente) é indisponível', async () => {
    expect(
      await setup({
        [followUpPath]: reply({ error: { code: 'ENROLLMENT_NOT_FOUND', message: 'x' } }, 404),
      }).api.readEnrollmentFollowUp(ENROLLMENT_ID),
    ).toEqual({ kind: 'not-found' })
    expect(await setup({}).api.readEnrollmentFollowUp(ENROLLMENT_ID)).toEqual({
      kind: 'unavailable',
    })
  })

  test('409 (não confirmada ou de escola) e 5xx são indisponível', async () => {
    const unavailable = reply(
      {
        error: {
          code: 'ENROLLMENT_UNAVAILABLE',
          message: 'Esta inscrição não tem acompanhamento de profissional.',
        },
      },
      409,
    )
    expect(
      await setup({ [followUpPath]: unavailable }).api.readEnrollmentFollowUp(ENROLLMENT_ID),
    ).toEqual({ kind: 'unavailable' })
    expect(
      await setup({ [followUpPath]: reply({}, 502) }).api.readEnrollmentFollowUp(ENROLLMENT_ID),
    ).toEqual({ kind: 'unavailable' })
  })

  test('resposta torta vira indisponível (a guarda)', async () => {
    const tortas: unknown[] = [
      { ...followUp(), institution: { name: 'Colégio Araucária', kind: 'escola' } },
      { ...followUp(), child: { profileId: null, name: 'Theo' } },
      { ...followUp(), professional: { shortName: '' } },
      { ...followUp(), coordination: [{ shortName: 3 }] },
      { ...followUp(), plan: { ...followUp().plan, lessonsThisWeek: -1 } },
      { ...followUp(), plan: { ...followUp().plan, progressUnavailable: 'não' } },
      { ...followUp(), enrollmentId: 'x' },
      null,
    ]
    for (const torta of tortas) {
      expect(isEnrollmentFollowUpView(torta)).toBe(false)
      expect(
        await setup({ [followUpPath]: reply(torta) }).api.readEnrollmentFollowUp(ENROLLMENT_ID),
      ).toEqual({ kind: 'unavailable' })
    }
  })
})

describe('lote 19: os planos combinados da criança (readChildPlans)', () => {
  test('200 no formato: os cartões, com prazo curto (Início da criança)', async () => {
    const plans = [card(), card({ planId: crypto.randomUUID(), professionalShortName: null })]
    const q = setup({ '/institutions/me/plans': reply({ plans }) })
    expect(await q.api.readChildPlans()).toEqual(plans)
    expect(q.reads.map((r) => r.path)).toEqual(['/institutions/me/plans'])
    const timeout = q.reads[0]?.opts?.timeoutMs ?? 0
    expect(timeout > 0 && timeout <= 3000).toBe(true)
  })

  test('sem as evidências: as aulas sem estado também passam', async () => {
    const plans = [
      card({
        progressUnavailable: true,
        lessonsThisWeek: null,
        nextLessonId: null,
        lessons: card().lessons.map((lesson) => ({ ...lesson, state: null })),
      }),
    ]
    expect(
      await setup({ '/institutions/me/plans': reply({ plans }) }).api.readChildPlans(),
    ).toEqual(plans)
  })

  test('lista vazia é lista vazia (a criança sem plano)', async () => {
    expect(
      await setup({ '/institutions/me/plans': reply({ plans: [] }) }).api.readChildPlans(),
    ).toEqual([])
  })

  test('falha da borda ou do serviço = null: a sessão da conta (403), a rota ausente, 5xx', async () => {
    const respostas = [
      reply(
        { error: { code: 'FORBIDDEN', message: 'Esta parte é da criança, na sessão dela.' } },
        403,
      ),
      reply({ error: { code: 'NOT_FOUND' } }, 404),
      reply({}, 502),
      reply({ planos: [] }),
    ]
    for (const resposta of respostas)
      expect(await setup({ '/institutions/me/plans': resposta }).api.readChildPlans()).toBeNull()
  })

  test('um cartão torto derruba a leitura inteira (null)', async () => {
    const tortas: unknown[] = [
      { ...card(), institution: { name: 'Colégio', kind: 'escola' } },
      {
        ...card(),
        lessons: [{ id: LESSON(4), number: 4, title: 'A porta', state: 'feita_ontem' }],
      },
      { ...card(), lessons: [{ id: 'x', number: 4, title: 'A porta', state: null }] },
      { ...card(), course: { id: COURSE_ID } },
      { ...card(), weeklyLessons: 1.5 },
      { ...card(), nextLessonId: 'aula-5' },
      { ...card(), progressUnavailable: undefined },
    ]
    for (const torta of tortas) {
      expect(isChildPlanCardView(torta)).toBe(false)
      expect(
        await setup({
          '/institutions/me/plans': reply({ plans: [card(), torta] }),
        }).api.readChildPlans(),
      ).toBeNull()
    }
  })
})

describe('lote 19: a guarda da inscrição com o endedBy', () => {
  const enrollment = (over: Record<string, unknown> = {}) => ({
    id: ENROLLMENT_ID,
    code: 'GIRASSOL-CRIAR',
    institutionName: 'Clínica Girassol',
    institutionKind: 'clinica',
    status: 'encerrada',
    payable: false,
    institutionSellsCodePlan: true,
    child: { profileId: PROFILE_ID, name: 'Theo' },
    grade: null,
    professionalName: 'Camila L.',
    authorization: {
      version: 'inscricao-2026-12-v1',
      text: 'Autorizo.',
      at: '2026-08-20T12:00:00Z',
    },
    confirmedAt: '2026-08-20T12:05:00Z',
    endedAt: '2026-10-03T15:00:00Z',
    createdAt: '2026-08-20T12:00:00Z',
    ...over,
  })

  test('ausente (serviço antigo), null ou do vocabulário passa', () => {
    expect(isInstitutionEnrollmentView(enrollment())).toBe(true)
    expect(isInstitutionEnrollmentView(enrollment({ endedBy: null }))).toBe(true)
    for (const endedBy of ['familia', 'instituicao', 'equipe'])
      expect(isInstitutionEnrollmentView(enrollment({ endedBy }))).toBe(true)
  })

  test('fora do vocabulário recusa a inscrição', () => {
    for (const endedBy of ['clinica', '', 1, {}])
      expect(isInstitutionEnrollmentView(enrollment({ endedBy }))).toBe(false)
  })
})
