import { afterEach, expect, test } from 'bun:test'
import { readLegacyReports } from '../src/lib/hub-legacy-reports'

const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})
function respond(status: number, code: string) {
  globalThis.fetch = Object.assign(
    async () => Response.json({ error: { code, message: 'Falha controlada' } }, { status }),
    { preconnect: originalFetch.preconnect },
  )
}

test('somente o código e status exatos isolam o histórico protegido', async () => {
  respond(503, 'HUB_LEGACY_REPORT_HISTORY_HELD')
  expect(await readLegacyReports('/api/hub/admin/reports')).toEqual({ state: 'protected_hold' })
})

test('indisponibilidade e recusa não viram hold nem ausência de denúncias', async () => {
  for (const [status, code] of [
    [503, 'INTERNAL_ERROR'],
    [403, 'HUB_LEGACY_REPORT_HISTORY_HELD'],
    [422, 'HUB_LEGACY_REPORT_HISTORY_HELD'],
  ] as const) {
    respond(status, code)
    let rejection: unknown
    try {
      await readLegacyReports('/api/hub/admin/reports')
    } catch (error) {
      rejection = error
    }
    expect(rejection).toEqual({ status, code, message: 'Falha controlada' })
  }
})
