import { expect, test } from 'bun:test'
import { pythonSdkFixture } from '../../core/tests/fixtures/python-sdk'
import { handlePythonSdkRequest } from '../src/python-sdk-requests'

async function fixture() {
  const f = await pythonSdkFixture()
  const paths: string[] = []
  const tasks: Promise<unknown>[] = []
  const options = {
    assertCurrent() {},
    async limit() {
      return true
    },
    waitUntil(work: Promise<unknown>) {
      tasks.push(work)
    },
    jobs: {
      idFromName(id: string) {
        return { toString: () => id }
      },
      getByName(id: string) {
        expect(id).toBe(f.reference.jobId)
        const response = (body: unknown) => ({ status: 200, bodyJson: JSON.stringify(body) })
        return {
          async open() {
            paths.push('open')
            return response({ ok: true, input: f.reference })
          },
          async curate() {
            paths.push('curate')
            return response({ ok: true, sdk: f.sdk, receipt: f.receipt })
          },
          async cancel() {
            paths.push('remove')
            return response({ ok: true, retired: true, cleanupConfirmed: true })
          },
          async receipt() {
            paths.push('receipt')
            return response({ ok: true, receipt: f.receipt })
          },
        }
      },
    },
  }
  const send = (path: string, body: unknown) =>
    handlePythonSdkRequest(
      new Request(`https://runtime.example/v1/python/sdk-curations${path}`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
      options,
    )
  return { ...f, send, paths, tasks, options }
}
test('private SDK ingress has metadata-only operations and no upload route', async () => {
  const f = await fixture()
  expect((await f.send('', f.open)).status).toBe(200)
  expect((await f.send('/curate', f.reference)).status).toBe(200)
  expect(
    (await f.send('/receipt', { reference: f.reference, receiptSha256: f.receipt.receiptSha256 }))
      .status,
  ).toBe(200)
  expect((await f.send('/remove', f.scope)).status).toBe(200)
  expect((await f.send('/upload/fake', { source: 'private' })).status).toBe(404)
  expect(f.paths).toEqual(['open', 'curate', 'receipt', 'remove'])
})
test('a different purpose or an unknown source property is rejected before RPC', async () => {
  const f = await fixture()
  expect((await f.send('/curate', { ...f.reference, kind: 'python-source-analysis' })).status).toBe(
    400,
  )
  expect((await f.send('', { ...f.open, source: 'private' })).status).toBe(400)
  expect(f.paths).toEqual([])
})
test('configuration withdrawal after admission triggers independent retirement', async () => {
  const f = await fixture()
  let fences = 0
  f.options.assertCurrent = () => {
    if (++fences >= 5) throw new Error('withdrawn')
  }
  expect((await f.send('', f.open)).status).toBe(503)
  await Promise.all(f.tasks)
  expect(f.paths.at(-1)).toBe('remove')
})
