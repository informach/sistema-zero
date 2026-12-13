import { expect, test } from 'bun:test'
import { pythonSourceFixture } from '../../core/tests/fixtures/python-source'
import {
  handlePythonSourceRequest,
  PYTHON_SOURCE_REFERENCE_HEADER,
  type PythonSourceJobNamespace,
} from '../src/python-source-requests'

async function fixture() {
  const f = await pythonSourceFixture()
  const calls: string[] = [],
    pending: Promise<unknown>[] = []
  let allowed = true,
    current = true
  let open = async () => ({
    status: 200,
    bodyJson: JSON.stringify({ ok: true, input: f.reference }),
  })
  const stub = {
    open: async () => {
      calls.push('open')
      return open()
    },
    upload: async (_raw: unknown, sha: string, bytes: Uint8Array) => {
      calls.push('upload')
      expect(sha).toBe(f.batch.inputs[0]!.snapshot.files[0]!.sha256)
      expect(bytes).toEqual(f.data)
      return { status: 200, bodyJson: JSON.stringify({ ok: true }) }
    },
    analyze: async () => {
      calls.push('analyze')
      return { status: 200, bodyJson: JSON.stringify({ ok: true, report: f.report }) }
    },
    cancel: async () => {
      calls.push('cancel')
      return {
        status: 200,
        bodyJson: JSON.stringify({ ok: true, retired: true, cleanupConfirmed: true }),
      }
    },
    receipt: async () => {
      calls.push('receipt')
      return { status: 200, bodyJson: JSON.stringify({ ok: true }) }
    },
  }
  const jobs: PythonSourceJobNamespace = {
    idFromName: (name) => ({ toString: () => name }),
    getByName(name) {
      expect(name).toBe(f.reference.jobId)
      calls.push('lookup')
      return stub
    },
  }
  const options = {
    jobs,
    assertCurrent() {
      if (!current) throw new Error('configuration changed')
    },
    async limit(owner: string) {
      expect(owner).toBe(f.scope.owner)
      calls.push('limit')
      return allowed
    },
    waitUntil(p: Promise<unknown>) {
      pending.push(p)
    },
  }
  const request = (path = '', body: unknown = f.open) =>
    new Request(`https://runtime.example/v1/python/source-inputs${path}`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  return {
    ...f,
    options,
    calls,
    pending,
    request,
    deny() {
      allowed = false
    },
    rotate() {
      current = false
    },
    setOpen(next: typeof open) {
      open = next
    },
  }
}
test('source ingress selects deterministic private namespace after bounded scope admission and quotas', async () => {
  const f = await fixture()
  const result = await handlePythonSourceRequest(f.request(), f.options)
  expect(result.status).toBe(200)
  expect(result.headers.get('Cache-Control')).toBe('no-store')
  expect(f.calls).toEqual(['limit', 'lookup', 'open'])
  const sha = f.batch.inputs[0]!.snapshot.files[0]!.sha256
  const upload = new Request(`https://runtime.example/v1/python/source-inputs/upload/${sha}`, {
    method: 'POST',
    body: f.data,
    headers: { [PYTHON_SOURCE_REFERENCE_HEADER]: JSON.stringify(f.reference) },
  })
  expect((await handlePythonSourceRequest(upload, f.options)).status).toBe(200)
  expect(f.calls.at(-1)).toBe('upload')
})
test('invalid purpose and changed protected context never reach source RPC', async () => {
  const f = await fixture()
  for (const request of [
    f.request('/analyze', { ...f.reference, kind: 'project-input' }),
    f.request('', { ...f.open, requestSha256: '0'.repeat(64) }),
    f.request('/remove', { ...f.scope, expiresAt: f.scope.expiresAt + 1 }),
    f.request('?unexpected=1'),
  ])
    expect((await handlePythonSourceRequest(request, f.options)).status).not.toBe(200)
  expect(f.calls).toEqual([])
})
test('rate-limited source traffic does not allocate a coordinator', async () => {
  const f = await fixture()
  f.deny()
  expect((await handlePythonSourceRequest(f.request(), f.options)).status).toBe(429)
  expect(f.calls).toEqual(['limit'])
})
test('oversized binary upload is rejected before RPC transfer', async () => {
  const f = await fixture(),
    sha = f.batch.inputs[0]!.snapshot.files[0]!.sha256
  const request = new Request(`https://runtime.example/v1/python/source-inputs/upload/${sha}`, {
    method: 'POST',
    body: new Uint8Array(1024 * 1024 + 1),
    headers: { [PYTHON_SOURCE_REFERENCE_HEADER]: JSON.stringify(f.reference) },
  })
  expect((await handlePythonSourceRequest(request, f.options)).status).toBe(413)
  expect(f.calls).not.toContain('upload')
})
test('abort during admission schedules nonce retirement even if opening RPC completes late', async () => {
  const f = await fixture(),
    controller = new AbortController()
  let release: () => void = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  let entered: () => void = () => {}
  const started = new Promise<void>((resolve) => {
    entered = resolve
  })
  f.setOpen(async () => {
    entered()
    await gate
    return { status: 200, bodyJson: JSON.stringify({ ok: true, input: f.reference }) }
  })
  const request = new Request(f.request(), { signal: controller.signal })
  const result = handlePythonSourceRequest(request, f.options)
  await started
  controller.abort()
  release()
  expect((await result).status).toBe(408)
  await Promise.all(f.pending)
  expect(f.calls).toContain('cancel')
})
test('configuration changes while awaiting RPC discard the result', async () => {
  const f = await fixture()
  f.setOpen(async () => {
    f.rotate()
    return { status: 200, bodyJson: JSON.stringify({ ok: true, input: f.reference }) }
  })
  expect((await handlePythonSourceRequest(f.request(), f.options)).status).toBe(503)
})
