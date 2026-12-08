import { describe, expect, test } from 'bun:test'
import type { ProfileMergeView } from '@sistemazero/core/profile-merge'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { createSchoolTicketRoutes, readTicketCheck } from '../src/server/school-ticket'

/**
 * Lote M do Sistema Zero Escola: "Ligar o perfil que já temos" com o perfil da escola que já tem
 * trabalho abre a junção com a prévia (em vez de recusar com SCHOOL_PROVISIONAL_HAS_WORK). O BFF
 * devolve a junção validada e não pede a correção da matrícula (o bilhete ainda não foi resgatado).
 */
const sid = '66666666-aaaa-4666-8666-666666666666'
const S = '44444444-aaaa-4444-8444-444444444444'
const F = '55555555-aaaa-4555-8555-555555555555'
const RUN = '77777777-aaaa-4777-8777-777777777777'
const parent: SessionUser = {
  id: '22222222-aaaa-4222-8222-222222222222',
  email: 'adulto@example.invalid',
  firstName: 'Mariana',
  lastName: 'Costa',
  role: 'customer',
  status: 'active',
  regularSessionId: sid,
}
const view: ProfileMergeView = {
  runId: RUN,
  origin: 'school_ticket',
  state: 'preview',
  source: { profileId: S, name: 'Bruno' },
  target: { profileId: F, name: 'Bruno' },
  institutionName: 'Escola Ipê Amarelo',
  preview: { peers: [], previewHash: 'a'.repeat(64), expiresAt: '2026-12-08T12:30:00.000Z' },
  steps: [],
  reason: null,
  createdAt: '2026-12-08T12:00:00.000Z',
  consentedAt: null,
  finishedAt: null,
}
describe('o bilhete com o perfil da escola que já tem trabalho', () => {
  test('o resgate devolve a junção com a prévia, sem a correção da matrícula', async () => {
    const calls: string[] = []
    const routes = createSchoolTicketRoutes({
      getSession: async () => parent,
      gatewayFetch: (async (path: string) => {
        calls.push(path)
        if (path === '/auth/school/tickets/redeem')
          return {
            status: 200,
            body: { mode: 'link_existing', profileId: F, replay: false, merge: view },
          }
        return { status: 404, body: null }
      }) as never,
    })
    const response = await routes.redeem.POST(
      new Request('https://familia.test/api/familia/bilhete/resgatar', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-sz-session': sid },
        body: JSON.stringify({
          code: 'K7QM-4P2X',
          birthDate: '2016-03-14',
          mode: 'link_existing',
          profileId: F,
        }),
      }),
    )
    expect(response.status).toBe(200)
    const body = (await response.json()) as { merge: ProfileMergeView; mode: string }
    expect(body.mode).toBe('link_existing')
    expect(body.merge.runId).toBe(RUN)
    expect(calls).toEqual(['/auth/school/tickets/redeem'])
  })
})

describe('revisão do lote M: o bilhete no BFF', () => {
  const student = {
    name: 'Theo Almeida Costa',
    className: '5º ano B',
    institutionName: 'Escola Ipê',
  }
  const expiresAt = '2027-04-02T15:00:00.000Z'

  test('a conferência só passa a junção ligada quando o Auth diz true; desligada, igual a antes', () => {
    expect(readTicketCheck({ status: 'ok', student, expiresAt })).toEqual({
      status: 'ok',
      student,
      expiresAt,
    })
    expect(
      Object.keys(
        readTicketCheck({ status: 'ok', student, expiresAt, profileMergeAvailable: 'sim' }) ?? {},
      ),
    ).toEqual(['status', 'student', 'expiresAt'])
    expect(
      readTicketCheck({ status: 'ok', student, expiresAt, profileMergeAvailable: true }),
    ).toEqual({
      status: 'ok',
      student,
      expiresAt,
      profileMergeAvailable: true,
    })
  })

  function redeemWith(reply: { status: number; body: unknown }) {
    const routes = createSchoolTicketRoutes({
      getSession: async () => parent,
      gatewayFetch: (async (path: string) =>
        path === '/auth/school/tickets/redeem' ? reply : { status: 404, body: null }) as never,
    })
    return routes.redeem.POST(
      new Request('https://familia.test/api/familia/bilhete/resgatar', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-sz-session': sid },
        body: JSON.stringify({
          code: 'K7QM-4P2X',
          birthDate: '2016-03-14',
          mode: 'link_existing',
          profileId: F,
        }),
      }),
    )
  }

  test('a junção ainda preparando a prévia (previewing) passa para a tela ler de novo', async () => {
    const response = await redeemWith({
      status: 200,
      body: {
        mode: 'link_existing',
        profileId: F,
        replay: false,
        merge: { ...view, state: 'previewing', preview: null },
      },
    })
    expect(response.status).toBe(200)
    const body = (await response.json()) as { merge: ProfileMergeView }
    expect(body.merge.state).toBe('previewing')
  })

  test('o nascimento diferente passa com o código e a frase do Auth', async () => {
    const message =
      'As datas de nascimento dos dois perfis são diferentes. Corrija a data no perfil da família antes de juntar.'
    const response = await redeemWith({
      status: 409,
      body: { error: { code: 'PROFILE_MERGE_NOT_ALLOWED', message } },
    })
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({ error: { code: 'PROFILE_MERGE_NOT_ALLOWED', message } })
  })
})
