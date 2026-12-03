import { expect, mock, test } from 'bun:test'
import { canonicalRetirementFixture } from '../../core/tests/canonical-retirement-fixture'

/** Transporte e armazenamento simulados explicitamente; não é aceite do R2. */

mock.module('server-only', () => ({}))
const { drainCanonicalCreationRetirements } = await import(
  '../src/server/canonical-creation-retirement'
)
const now = new Date('2027-01-01T00:01:00.000Z')
const fixture = () => canonicalRetirementFixture(now)

function transport(options: { job?: unknown; receipt?: unknown; failStatus?: number } = {}) {
  const f = fixture(),
    calls: { path: string; body: unknown }[] = []
  let sent = false
  const gateway = {
    async gatewayFetchHmac(
      path: string,
      request: { method: 'POST'; body: unknown },
    ): Promise<{ status: number; body: unknown }> {
      calls.push({ path, body: request.body })
      if (path.endsWith('/claim')) {
        if (sent) return { status: 204, body: null }
        sent = true
        return { status: 200, body: { job: options.job ?? f.job } }
      }
      if (path.endsWith('/confirm')) return { status: 200, body: options.receipt ?? f.receipt }
      if (path.endsWith('/fail'))
        return { status: options.failStatus ?? 200, body: { released: true } }
      throw new Error('Destino não autorizado pela intenção.')
    },
  }
  return { ...f, calls, gateway }
}
test('worker exclui apenas chave exata e confirma recibo correlacionado, sem finalizar conta', async () => {
  const f = transport(),
    seen: string[][] = []
  const result = await drainCanonicalCreationRetirements({
    gateway: f.gateway,
    clock: () => now,
    deleteObjects: async (keys) => {
      seen.push([...keys])
    },
  })
  expect(result).toEqual({ completed: 1, failed: 0, unavailable: false })
  expect(seen).toEqual([[f.job.objectKey]])
  expect(f.calls.map((call) => call.path)).toEqual([
    '/members/internal/creation-retirements/claim',
    '/members/internal/creation-retirements/confirm',
    '/members/internal/creation-retirements/claim',
  ])
})
test('job malformado não chega ao armazenamento ou à confirmação', async () => {
  const f = transport({ job: { ...fixture().job, prefixes: ['creations/'] } })
  let deletions = 0
  const result = await drainCanonicalCreationRetirements({
    gateway: f.gateway,
    clock: () => now,
    deleteObjects: async () => {
      deletions++
    },
  })
  expect(result).toEqual({ completed: 0, failed: 0, unavailable: true })
  expect(deletions).toBe(0)
  expect(f.calls).toHaveLength(1)
})
test('R2 falhou: conserva retry com motivo fechado, nunca confirma nem repassa erro privado', async () => {
  const f = transport()
  const result = await drainCanonicalCreationRetirements({
    gateway: f.gateway,
    clock: () => now,
    deleteObjects: async () => {
      throw new Error('segredo-do-provedor-nao-repassar')
    },
  })
  expect(result.failed).toBe(1)
  expect(f.calls.some((call) => call.path.endsWith('/confirm'))).toBe(false)
  expect(f.calls.find((call) => call.path.endsWith('/fail'))?.body).toEqual({
    job: f.job,
    reason: 'storage_unavailable',
  })
  expect(JSON.stringify(f.calls)).not.toContain('segredo-do-provedor-nao-repassar')
})
test('tentativa vencida não exclui e confirmação divergente não declara sucesso', async () => {
  const late = transport()
  let deletes = 0
  expect(
    (
      await drainCanonicalCreationRetirements({
        gateway: late.gateway,
        clock: () => new Date('2027-01-01T00:11:00Z'),
        deleteObjects: async () => {
          deletes++
        },
      })
    ).failed,
  ).toBe(1)
  expect(deletes).toBe(0)
  const altered = transport({ receipt: { ...fixture().receipt, intentSha256: 'f'.repeat(64) } })
  expect(
    (
      await drainCanonicalCreationRetirements({
        gateway: altered.gateway,
        clock: () => now,
        deleteObjects: async () => {},
      })
    ).completed,
  ).toBe(0)
  expect(altered.calls.find((call) => call.path.endsWith('/fail'))?.body).toEqual({
    job: altered.job,
    reason: 'invalid_receipt',
  })
})
test('falha ao devolver lease é indisponibilidade explícita', async () => {
  const f = transport({ failStatus: 503 })
  const result = await drainCanonicalCreationRetirements({
    gateway: f.gateway,
    clock: () => now,
    deleteObjects: async () => {
      throw new Error('R2 indisponível')
    },
  })
  expect(result).toEqual({ completed: 0, failed: 1, unavailable: true })
})
