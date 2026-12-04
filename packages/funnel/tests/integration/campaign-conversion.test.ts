import { expect, test } from 'bun:test'
import { handleCampaignConversion } from '../../src/analytics/campaign-conversion'

/** Visitas e compras por origem para os Indicadores do admin (melhoria do admin, Lote 12). */
const deps = (report: () => Promise<never> | Promise<unknown>) => ({
  internalToken: 'test-only-internal-token',
  report: report as never,
})
const request = (body: unknown, token: string) =>
  new Request('http://localhost/api/internal/campaign-conversion', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'x-internal-token': token },
  })
const input = {
  from: '2026-11-01T00:00:00.000Z',
  to: '2026-12-01T00:00:00.000Z',
  excludeEmails: ['Teste@Exemplo.com'],
}

test('exige token, valida o período (até 92 dias) e não consulta antes disso', async () => {
  let calls = 0
  const offline = deps(async () => {
    calls++
    throw new Error('offline')
  })
  expect((await handleCampaignConversion(request(input, 'forged'), offline)).status).toBe(401)
  expect(
    (
      await handleCampaignConversion(
        request({ ...input, to: input.from }, offline.internalToken),
        offline,
      )
    ).status,
  ).toBe(400)
  expect(
    (
      await handleCampaignConversion(
        request({ ...input, from: '2026-01-01T00:00:00.000Z' }, offline.internalToken),
        offline,
      )
    ).status,
  ).toBe(400)
  expect(calls).toBe(0)
  expect(
    (await handleCampaignConversion(request(input, offline.internalToken), offline)).status,
  ).toBe(503)
  expect(calls).toBe(1)
})

test('repassa os e-mails de teste em minúsculas e devolve sem cache', async () => {
  let seen: unknown = null
  const ok = deps(async (value?: unknown) => {
    seen = value
    return {
      window: { from: input.from, to: input.to },
      available: false,
      summary: { sessions: 0, paid: 0 },
      campaigns: [],
    }
  })
  const response = await handleCampaignConversion(request(input, ok.internalToken), {
    internalToken: ok.internalToken,
    report: async (value) => {
      seen = value
      return {
        window: { from: input.from, to: input.to },
        available: false,
        summary: { sessions: 0, paid: 0 },
        campaigns: [],
      }
    },
  })
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect((seen as { excludeEmails: string[] }).excludeEmails).toEqual(['teste@exemplo.com'])
})
