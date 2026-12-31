import { expect, test } from 'bun:test'
import { verifyStudioPythonDeployment } from '@sistemazero/core/studio/python-runtime-distribution'
import { pythonSourceFixture } from '../../core/tests/fixtures/python-source'
import type { PythonInspectionSandbox } from '../src/python-inspection'
import { runIsolatedPythonSourceAnalysis } from '../src/python-source-isolation'
import { pythonDistributionFixture } from './python-distribution-fixture'

async function fixture() {
  const runtime = await pythonDistributionFixture({ sourceAnalysis: true })
  const f = await pythonSourceFixture({
    profileId: runtime.deployment.release.profileId,
    releaseId: runtime.deployment.release.releaseId,
    manifestSha256: runtime.deployment.release.manifestSha256,
  })
  let created = 0,
    destroyed = 0,
    executed = 0
  const reads: string[] = [],
    writes = new Map<string, Uint8Array | string>()
  const controller = new AbortController()
  const sandbox: PythonInspectionSandbox = {
    async mkdir() {},
    async writeFile(path, body) {
      writes.set(
        path,
        typeof body === 'string' ? body : new Uint8Array(await new Response(body).arrayBuffer()),
      )
    },
    async readFile() {
      return { content: JSON.stringify(f.report) }
    },
    async exec(command) {
      expect(command).toBe('node /opt/sz-runtime/python-source-analysis.mjs')
      executed++
      return { success: true, stdout: '', stderr: '' }
    },
    async destroy() {
      destroyed++
    },
  }
  const options = {
    request: f.batch,
    approvedDeployment: runtime.deployment,
    signal: controller.signal,
    assertCurrent() {},
    createSandbox() {
      created++
      return sandbox
    },
    async readRuntime(path: string) {
      return new Blob([runtime.contents.get(path)!]).stream()
    },
    async readSource(id: string, path: string): Promise<ReadableStream<Uint8Array>> {
      reads.push(`${id}/${path}`)
      return new Blob([f.data]).stream()
    },
  }
  return {
    ...f,
    runtime,
    sandbox,
    options,
    controller,
    reads,
    writes,
    counts: () => ({ created, destroyed, executed }),
  }
}
test('private isolation writes Python sources for each input without project assets, executes one compiler and destroys SDK', async () => {
  const f = await fixture()
  const report = await runIsolatedPythonSourceAnalysis(f.options)
  expect(report).toEqual(f.report)
  const options = [...f.writes.entries()].find(([path]) =>
    path.endsWith('/python-source-analysis-options.json'),
  )?.[1]
  expect(typeof options).toBe('string')
  await verifyStudioPythonDeployment(JSON.parse(options as string).runtimeDeployment)
  expect(f.reads).toEqual(['learner/main.py', 'initial/main.py', 'solution/main.py'])
  expect([...f.writes.keys()].some((path) => path.endsWith('private-image.png'))).toBe(false)
  expect(f.counts()).toEqual({ created: 1, destroyed: 1, executed: 1 })
})
test('tampered source bytes fail before executing private compiler and still destroy the SDK', async () => {
  const f = await fixture()
  f.options.readSource = async () => new Blob(['tampered']).stream()
  await expect(runIsolatedPythonSourceAnalysis(f.options)).rejects.toThrow()
  expect(f.counts()).toEqual({ created: 1, destroyed: 1, executed: 0 })
})
test('wrong compiler selection never allocates private sandbox', async () => {
  const f = await fixture()
  f.options.approvedDeployment = (await pythonDistributionFixture()).deployment
  await expect(runIsolatedPythonSourceAnalysis(f.options)).rejects.toThrow()
  expect(f.counts()).toEqual({ created: 0, destroyed: 0, executed: 0 })
})
test('cancelled source read disposes late streams and private SDK without releasing a report', async () => {
  const f = await fixture()
  let entered: () => void = () => {},
    release: (value: ReadableStream<Uint8Array>) => void = () => {}
  const started = new Promise<void>((resolve) => {
      entered = resolve
    }),
    gate = new Promise<ReadableStream<Uint8Array>>((resolve) => {
      release = resolve
    })
  f.options.readSource = async () => {
    entered()
    return gate
  }
  const pending = runIsolatedPythonSourceAnalysis(f.options)
  await started
  f.controller.abort(new Error('request cancelled'))
  await expect(pending).rejects.toThrow()
  let cancelled = false
  release(
    new ReadableStream({
      cancel() {
        cancelled = true
      },
    }),
  )
  await new Promise((resolve) => setTimeout(resolve, 0))
  expect(cancelled).toBe(true)
  expect(f.counts().destroyed).toBe(1)
})
test('report for a different revision is rejected after native command and cleanup remains mandatory', async () => {
  const f = await fixture()
  f.sandbox.readFile = async () => ({
    content: JSON.stringify({ ...f.report, requestSha256: '0'.repeat(64) }),
  })
  await expect(runIsolatedPythonSourceAnalysis(f.options)).rejects.toThrow()
  expect(f.counts()).toEqual({ created: 1, destroyed: 1, executed: 1 })
})

test('private compiler overlaps only immutable runtime transfers, up to three at a time', async () => {
  const f = await fixture()
  const read = f.options.readRuntime
  let active = 0,
    peak = 0
  f.options.readRuntime = async (path) => {
    peak = Math.max(peak, ++active)
    await new Promise<void>((resolve) => setImmediate(resolve))
    active--
    return read(path)
  }
  expect(await runIsolatedPythonSourceAnalysis(f.options)).toEqual(f.report)
  expect(peak).toBe(3)
  expect(f.reads).toEqual(['learner/main.py', 'initial/main.py', 'solution/main.py'])
})

test('a failed compiler transfer drains its batch without reading private sources', async () => {
  const f = await fixture()
  const read = f.options.readRuntime
  const gate = Promise.withResolvers<void>()
  const entered = Promise.withResolvers<void>()
  let started = 0
  f.options.readRuntime = async (path) => {
    const ordinal = ++started
    if (ordinal === 1) throw new Error('failed download')
    entered.resolve()
    await gate.promise
    return read(path)
  }
  const done = runIsolatedPythonSourceAnalysis(f.options)
  void done.catch(() => {})
  await entered.promise
  try {
    await new Promise<void>((resolve) => setImmediate(resolve))
    expect(f.counts().destroyed).toBe(0)
  } finally {
    gate.resolve()
  }
  await expect(done).rejects.toThrow('failed download')
  expect(started).toBe(3)
  expect(f.reads).toHaveLength(0)
  expect(f.counts()).toEqual({ created: 1, destroyed: 1, executed: 0 })
})
