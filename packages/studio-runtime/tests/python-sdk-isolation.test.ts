import { expect, test } from 'bun:test'
import { verifyStudioPythonSdkRequest } from '@sistemazero/core/studio/python-sdk-service'
import { pythonSdkFixture, pythonSdkTestObservation } from '../../core/tests/fixtures/python-sdk'
import type { PythonInspectionSandbox } from '../src/python-inspection'
import { runIsolatedPythonSdkCuration } from '../src/python-sdk-isolation'
import { pythonDistributionFixture } from './python-distribution-fixture'

async function fixture() {
  const runtime = await pythonDistributionFixture({ missions: true, playtest: true })
  const f = await pythonSdkFixture({
    profileId: runtime.deployment.release.profileId,
    releaseId: runtime.deployment.release.releaseId,
    manifestSha256: runtime.deployment.release.manifestSha256,
  })
  const writes = new Map<string, string | Uint8Array>()
  let created = 0,
    destroyed = 0,
    executed = 0
  const controller = new AbortController()
  const sandbox: PythonInspectionSandbox = {
    async mkdir() {},
    async writeFile(path, data) {
      writes.set(
        path,
        typeof data === 'string' ? data : new Uint8Array(await new Response(data).arrayBuffer()),
      )
    },
    async exec(command) {
      expect(command).toBe('node /opt/sz-runtime/python-sdk-curation.mjs')
      executed++
      return { success: true, stdout: '', stderr: '' }
    },
    async readFile() {
      return {
        content: JSON.stringify(await pythonSdkTestObservation(f.request, 'host_sdk_bootstrap')),
      }
    },
    async destroy() {
      destroyed++
    },
  }
  const options = {
    request: f.request,
    approvedDeployment: runtime.deployment,
    bootstrapProjectId: 'host_sdk_bootstrap',
    signal: controller.signal,
    assertCurrent() {},
    createSandbox() {
      created++
      return sandbox
    },
    async readRuntime(path: string) {
      const bytes = runtime.contents.get(path)
      if (!bytes) throw new Error('fixture artifact absent')
      return new Blob([bytes]).stream()
    },
  }
  return {
    ...f,
    runtime,
    options,
    sandbox,
    writes,
    controller,
    counts: () => ({ created, destroyed, executed }),
  }
}
test('SDK isolation writes only the controlled source, never original source/assets, and confirms destruction', async () => {
  const f = await fixture()
  const sdk = await runIsolatedPythonSdkCuration(f.options)
  expect(sdk).toEqual(f.sdk)
  expect(f.counts()).toEqual({ created: 1, destroyed: 1, executed: 1 })
  const projectFiles = [...f.writes.keys()].filter((path) => path.includes('/project/'))
  expect(projectFiles).toHaveLength(1)
  expect(projectFiles[0]).toEndWith('/project/_sz_sdk_bootstrap.py')
  expect(
    [...f.writes.keys()].some(
      (path) => path.includes('private-image.png') || path.endsWith('/project/main.py'),
    ),
  ).toBe(false)
})
test('unadmitted original SDK fails before allocation, even with otherwise valid controlled source', async () => {
  const f = await fixture()
  const other = await pythonDistributionFixture({ missions: false, playtest: true })
  await expect(
    runIsolatedPythonSdkCuration({ ...f.options, approvedDeployment: other.deployment }),
  ).rejects.toThrow()
  expect(f.counts().created).toBe(0)
})
test('another bootstrap execution or altered stream is not accepted as SDK evidence', async () => {
  const f = await fixture()
  f.sandbox.readFile = async () => ({
    content: JSON.stringify(
      await pythonSdkTestObservation(
        await verifyStudioPythonSdkRequest(f.request),
        'some_other_bootstrap',
      ),
    ),
  })
  await expect(runIsolatedPythonSdkCuration(f.options)).rejects.toThrow()
  expect(f.counts().destroyed).toBe(1)
})
test('cleanup failure is propagated instead of returning an accepted inventory', async () => {
  const f = await fixture()
  f.sandbox.destroy = async () => {
    throw new Error('controlled cleanup failure')
  }
  await expect(runIsolatedPythonSdkCuration(f.options)).rejects.toThrow(
    'controlled cleanup failure',
  )
})
