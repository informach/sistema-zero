import { expect, test } from 'bun:test'
import { pythonSourceFixture } from '../../tests/fixtures/python-source'
import { analyzeStudioPythonSourceBatch } from './python-source-client'
import { createStudioPythonSourceReceipt } from './python-source-service'

async function fixture() {
  const f = await pythonSourceFixture()
  const receipt = await createStudioPythonSourceReceipt(f.proof)
  const calls: string[] = [],
    reads: string[] = []
  let allowed = true
  let handle: (path: string) => Promise<unknown> = async (path: string) =>
    path.endsWith('/remove')
      ? { ok: true, retired: true, cleanupConfirmed: true }
      : path.endsWith('/receipt')
        ? { ok: true, receipt }
        : path.endsWith('/analyze')
          ? { ok: true, report: f.report, receipt }
          : path.includes('/upload/')
            ? {
                ok: true,
                file: {
                  sha256: f.batch.inputs[0]!.snapshot.files[0]!.sha256,
                  bytes: f.data.byteLength,
                },
              }
            : { ok: true, input: f.reference }
  const options = {
    batch: f.batch,
    compilerSelection: f.open.compilerSelection,
    owner: f.scope.owner,
    requestId: f.scope.requestId,
    executionId: f.scope.executionId,
    issuedAt: f.scope.issuedAt,
    runtimeUrl: 'https://runtime.example',
    runtimeToken: 'private-test-token',
    signal: new AbortController().signal,
    async authorize() {
      if (!allowed) throw new Error('authorization withdrawn')
    },
    async read(input: string, path: string) {
      reads.push(`${input}/${path}`)
      return f.data.slice()
    },
    fetchImpl: (async (input, init) => {
      const path = new URL(String(input)).pathname
      calls.push(path)
      expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer private-test-token')
      return Response.json(await handle(path))
    }) as typeof fetch,
  }
  return {
    ...f,
    options,
    calls,
    reads,
    setHandle(next: typeof handle) {
      handle = next
    },
    withdraw() {
      allowed = false
    },
  }
}
test('private client sends only unique Python bytes, retains original SDK pins and retires syntax proof explicitly', async () => {
  const f = await fixture()
  const result = await analyzeStudioPythonSourceBatch(f.options)
  expect(f.reads).toEqual(['learner/main.py'])
  expect(f.calls.filter((path) => path.includes('/upload/'))).toHaveLength(1)
  expect(f.calls.some((path) => path.endsWith('/remove'))).toBe(false)
  expect(result.report.inputs[0]!.executionRuntimeManifestSha256).toBe('a'.repeat(64))
  await result.retire()
  await result.retire()
  expect(f.calls.filter((path) => path.endsWith('/remove'))).toHaveLength(1)
})
test('permission withdrawn after admission still retires private input using independent cleanup', async () => {
  const f = await fixture()
  f.setHandle(async (path) => {
    if (path.endsWith('/remove')) return { ok: true, retired: true, cleanupConfirmed: true }
    f.withdraw()
    return { ok: true, input: f.reference }
  })
  await expect(analyzeStudioPythonSourceBatch(f.options)).rejects.toThrow('authorization withdrawn')
  expect(f.calls.at(-1)).toEndWith('/remove')
  expect(f.reads).toHaveLength(0)
})
test('wrong source bytes are never uploaded and cleanup still occurs', async () => {
  const f = await fixture()
  f.options.read = async () => new Uint8Array([0])
  await expect(analyzeStudioPythonSourceBatch(f.options)).rejects.toThrow('fonte mudou')
  expect(f.calls.some((path) => path.includes('/upload/'))).toBe(false)
  expect(f.calls.at(-1)).toEndWith('/remove')
})
test('lost admission response and failed cleanup cannot be reported as success', async () => {
  const f = await fixture()
  f.options.fetchImpl = (async (input) => {
    const path = new URL(String(input)).pathname
    f.calls.push(path)
    if (path.endsWith('/remove'))
      return Response.json({ ok: true, retired: true, cleanupConfirmed: false })
    throw new Error('lost response')
  }) as typeof fetch
  await expect(analyzeStudioPythonSourceBatch(f.options)).rejects.toThrow('encerramento')
  expect(f.calls.at(-1)).toEndWith('/remove')
})
test('forged or omitted syntax receipts and context-swapped reports are retired rather than accepted', async () => {
  for (const mode of ['missing', 'tampered', 'context'] as const) {
    const f = await fixture()
    const receipt = await createStudioPythonSourceReceipt(f.proof)
    f.setHandle(async (path) =>
      path.endsWith('/remove')
        ? { ok: true, retired: true, cleanupConfirmed: true }
        : path.endsWith('/receipt')
          ? { ok: true, receipt }
          : path.endsWith('/analyze')
            ? {
                ok: true,
                report:
                  mode === 'context' ? { ...f.report, requestSha256: '0'.repeat(64) } : f.report,
                ...(mode === 'missing'
                  ? {}
                  : { receipt: { ...receipt, receiptSha256: '0'.repeat(64) } }),
              }
            : path.includes('/upload/')
              ? {
                  ok: true,
                  file: {
                    sha256: f.batch.inputs[0]!.snapshot.files[0]!.sha256,
                    bytes: f.data.byteLength,
                  },
                }
              : { ok: true, input: f.reference },
    )
    await expect(analyzeStudioPythonSourceBatch(f.options)).rejects.toThrow()
    expect(f.calls.at(-1)).toEndWith('/remove')
  }
})
test('syntax failure returns evidence without a receipt and retires private data immediately', async () => {
  const f = await fixture()
  const report = {
    ...f.report,
    inputs: f.report.inputs.map((input) => ({
      ...input,
      status: 'failed',
      files: input.files.map((file) => ({
        ...file,
        status: 'failed',
        structure: undefined,
        diagnostics: [{ message: 'invalid syntax' }],
      })),
    })),
  }
  f.setHandle(async (path) =>
    path.endsWith('/remove')
      ? { ok: true, retired: true, cleanupConfirmed: true }
      : path.endsWith('/analyze')
        ? { ok: true, report }
        : path.includes('/upload/')
          ? {
              ok: true,
              file: {
                sha256: f.batch.inputs[0]!.snapshot.files[0]!.sha256,
                bytes: f.data.byteLength,
              },
            }
          : { ok: true, input: f.reference },
  )
  const result = await analyzeStudioPythonSourceBatch(f.options)
  expect(result.receipt).toBeUndefined()
  expect(f.calls.at(-1)).toEndWith('/remove')
})

test('syntax receipt is attested against its live coordinator, not caller-edited proof or HTTP success alone', async () => {
  const f = await fixture()
  const result = await analyzeStudioPythonSourceBatch(f.options)
  const digest = result.receipt!.receiptSha256
  result.receipt!.reportSha256 = '0'.repeat(64)
  expect((await result.attest()).receiptSha256).toBe(digest)
  f.setHandle(async () => ({
    ok: true,
    receipt: { ...result.receipt, receiptSha256: '0'.repeat(64) },
  }))
  await expect(result.attest()).rejects.toThrow()
})
test('authorization withdrawal blocks receipt attestation while allowing independent retirement', async () => {
  const f = await fixture()
  const result = await analyzeStudioPythonSourceBatch(f.options)
  f.withdraw()
  await expect(result.attest()).rejects.toThrow('authorization withdrawn')
  await result.retire()
  expect(f.calls.at(-1)).toEndWith('/remove')
})

test('a lost cleanup acknowledgment can be retried without renewing withdrawn authorization', async () => {
  const f = await fixture()
  const lease = await analyzeStudioPythonSourceBatch(f.options)
  f.withdraw()
  f.setHandle(async () => ({ ok: true, retired: true, cleanupConfirmed: false }))
  await expect(lease.retire()).rejects.toThrow('encerramento')
  f.setHandle(async () => ({ ok: true, retired: true, cleanupConfirmed: true }))
  await lease.retire()
  await lease.retire()
  expect(f.calls.filter((path) => path.endsWith('/remove'))).toHaveLength(2)
})
