import { expect, test } from 'bun:test'
import { pythonSdkFixture } from '../../tests/fixtures/python-sdk'
import { curateStudioPythonSdk } from './python-sdk-client'
import { verifyStudioPythonSdkOpen } from './python-sdk-service'

async function fixture() {
  const f = await pythonSdkFixture()
  const paths: string[] = []
  let allowed = true,
    reads = 0,
    lost = false,
    cleanup = true
  const controller = new AbortController()
  const options: Parameters<typeof curateStudioPythonSdk>[0] = {
    request: f.request,
    owner: f.scope.owner,
    requestId: f.scope.requestId,
    executionId: f.scope.executionId,
    issuedAt: f.scope.issuedAt,
    runtimeUrl: 'https://runtime.example',
    runtimeToken: 'private-sdk-fixture',
    signal: controller.signal,
    async authorize() {
      reads++
      if (!allowed) throw new Error('permission withdrawn')
    },
    fetchImpl: async (input, init) => {
      const path = new URL(String(input)).pathname.replace('/v1/python/sdk-curations', '')
      expect(init?.redirect).toBe('error')
      paths.push(path)
      if (path === '') {
        const open = await verifyStudioPythonSdkOpen(JSON.parse(String(init?.body)))
        expect(open).toEqual(f.open)
        if (lost) throw new Error('admission response lost')
        return Response.json({ ok: true, input: f.reference })
      }
      if (path === '/curate') return Response.json({ ok: true, sdk: f.sdk, receipt: f.receipt })
      if (path === '/receipt') return Response.json({ ok: true, receipt: f.receipt })
      if (path === '/remove')
        return Response.json({ ok: cleanup, retired: true, cleanupConfirmed: cleanup })
      throw new Error('unexpected private path')
    },
  }
  return {
    ...f,
    options,
    paths,
    controller,
    reads: () => reads,
    revoke: () => {
      allowed = false
    },
    lose: () => {
      lost = true
    },
    failCleanup: () => {
      cleanup = false
    },
  }
}
test('server SDK lease sends metadata only, attests before use and retires idempotently', async () => {
  const f = await fixture()
  const lease = await curateStudioPythonSdk(f.options)
  expect(lease.sdk).toEqual(f.sdk)
  expect(f.paths).toEqual(['', '/curate', '/receipt'])
  expect(f.reads()).toBeGreaterThan(6)
  await lease.attest()
  await lease.retire()
  await lease.retire()
  expect(f.paths.filter((path) => path === '/remove')).toHaveLength(1)
  await expect(lease.attest()).rejects.toThrow()
})
test('a lost admission reply still retires by owner/nonce without a service reference', async () => {
  const f = await fixture()
  f.lose()
  await expect(curateStudioPythonSdk(f.options)).rejects.toThrow('admission response lost')
  expect(f.paths).toEqual(['', '/remove'])
})
test('withdrawal blocks attest while cleanup remains available independently', async () => {
  const f = await fixture()
  const lease = await curateStudioPythonSdk(f.options)
  f.revoke()
  await expect(lease.attest()).rejects.toThrow('permission withdrawn')
  await lease.retire()
  expect(f.paths.at(-1)).toBe('/remove')
})
test('caller cancellation does not cancel the cleanup operation', async () => {
  const f = await fixture()
  const lease = await curateStudioPythonSdk(f.options)
  f.controller.abort(new Error('cancelled'))
  await expect(lease.attest()).rejects.toThrow()
  await lease.retire()
  expect(f.paths.at(-1)).toBe('/remove')
})
test('mutated returned inventory and unconfirmed cleanup cannot be reported as accepted evidence', async () => {
  const f = await fixture()
  const lease = await curateStudioPythonSdk(f.options)
  lease.sdk.modules[0]?.members?.push({ name: 'invented', module: null })
  await expect(lease.attest()).rejects.toThrow()
  f.failCleanup()
  await expect(lease.retire()).rejects.toThrow('encerramento')
})
