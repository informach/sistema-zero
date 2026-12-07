const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const { createRequire } = require('node:module')
const localRequire = createRequire(
  require.resolve('wrangler/package.json', { paths: [process.cwd()] }),
)
const { unstable_dev } = localRequire('wrangler')
async function main() {
  const seed = JSON.parse(await fs.readFile(process.argv[3], 'utf8'))
  const worker = await unstable_dev(process.argv[2], {
    config: process.argv[4],
    ip: '127.0.0.1',
    port: 0,
    local: true,
    persist: false,
    envFiles: [],
    logLevel: 'error',
    experimental: {
      disableExperimentalWarning: true,
      disableDevRegistry: true,
      watch: false,
      forceLocal: true,
      enableContainers: false,
    },
  })
  const origin = `http://${worker.address}:${worker.port}`
  const send = async (fixture, route, body, status = 200) => {
    const response = await fetch(`${origin}/${route}?job=${fixture.reference.jobId}`, {
      method: body === undefined ? 'GET' : 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    })
    const text = await response.text()
    assert.equal(response.status, status, text)
    return JSON.parse(text)
  }
  const upload = (f, reference = f.reference, status = 200) =>
    send(
      f,
      'upload',
      { reference, sha: f.batch.inputs[0].snapshot.files[0].sha256, bytes: f.data },
      status,
    )
  const admit = async (f) => {
    const result = await send(f, 'open', f.open)
    f.reference = result.input
    await upload(f)
  }
  const diag = (f) => send(f, 'diagnostics')
  try {
    const f = seed.happy
    const opened = await send(f, 'open', f.open)
    f.reference = opened.input
    assert.ok(
      (await diag(f)).metadata > 1,
      'Native SQL proof did not cross the metadata chunk boundary',
    )
    await send(f, 'open', seed.prestart.open, 409)
    await send(
      f,
      'upload',
      {
        reference: { ...f.reference, generation: seed.prestart.reference.generation },
        sha: f.batch.inputs[0].snapshot.files[0].sha256,
        bytes: [0],
      },
      409,
    )
    await send(
      f,
      'upload',
      { reference: f.reference, sha: f.batch.inputs[0].snapshot.files[0].sha256, bytes: [0] },
      400,
    )
    assert.equal((await send(f, 'open', f.open)).input.generation, f.reference.generation)
    await send(f, 'analyze', f.reference, 409)
    assert.equal((await diag(f)).state.status, 'uploading')
    await upload(f)
    await upload(f)
    assert.equal((await diag(f)).files, 1)
    await send(f, 'restart', {}, 409)
    assert.equal((await send(f, 'open', f.open)).input.generation, f.reference.generation)
    const result = await send(f, 'analyze', f.reference)
    assert.ok(result.receipt, 'Successful syntax did not create a service-owned receipt')
    let d = await diag(f)
    assert.equal(d.state.status, 'succeeded')
    assert.equal(d.state.cleanupConfirmed, true)
    assert.equal(d.files, 0)
    assert.equal(d.metadata, 0)
    assert.equal(d.destroyed, 1)
    assert.equal(result.report.inputs[0].executionRuntimeManifestSha256, 'a'.repeat(64))
    await send(f, 'restart', {}, 409)
    assert.equal(
      (await send(f, 'receipt', { reference: f.reference, digest: result.receipt.receiptSha256 }))
        .receipt.receiptSha256,
      result.receipt.receiptSha256,
    )
    await send(f, 'receipt', { reference: f.reference, digest: '0'.repeat(64) }, 503)
    await send(f, 'cancel', f.reference.scope)
    await send(f, 'receipt', { reference: f.reference, digest: result.receipt.receiptSha256 }, 410)
    await upload(f, f.reference, 410)
    await send(f, 'open', f.open, 410)
    assert.equal((await diag(f)).files, 0)
    const early = await diag(f)
    assert.equal(
      (
        await send(f, 'purge', {
          state: early.state,
          now: early.state.reference.scope.expiresAt - 1,
        })
      ).purged,
      false,
    )

    const p = seed.prestart
    await send(p, 'cancel', p.scope)
    await send(p, 'open', p.open, 410)
    await send(p, 'restart', {}, 409)
    await send(p, 'open', p.open, 410)
    assert.equal((await diag(p)).state.sandboxCreated, false)
    assert.equal((await diag(p)).files, 0)

    const c = seed.cleanup
    await admit(c)
    await send(c, 'control', { failCleanup: true })
    await send(c, 'analyze', c.reference, 503)
    d = await diag(c)
    assert.equal(d.state.status, 'failed')
    assert.equal(d.state.cleanupConfirmed, false)
    assert.equal(d.files, 0)
    assert.equal(d.metadata, 0)
    assert.ok(
      d.alarm <= Date.now() + 31000,
      'Failed terminal SDK cleanup did not schedule a prompt retry',
    )
    await send(c, 'control', { failCleanup: false })
    await send(c, 'alarm', {})
    d = await diag(c)
    assert.equal(d.state.cleanupConfirmed, true)
    await send(c, 'update', { state: d.state, changes: { status: 'running' } }, 409)
    await send(c, 'update', { state: d.state, changes: { cleanupConfirmed: false } }, 409)
    await send(c, 'update', { state: d.state, changes: { reference: f.reference } }, 409)

    const l = seed.lost
    await admit(l)
    await send(l, 'control', { holdCleanup: true })
    await send(l, 'analyze', l.reference, 503)
    d = await diag(l)
    assert.equal(d.state.cleanupConfirmed, false)
    await send(l, 'control', { holdCleanup: false })
    await send(l, 'alarm', {})
    d = await diag(l)
    assert.equal(d.state.cleanupConfirmed, true)
    assert.ok(d.destroyed >= 2, 'A lost cleanup RPC permanently pinned every alarm')
    await send(l, 'control', { releaseCleanup: true })
    assert.equal((await diag(l)).state.cleanupConfirmed, true)

    const r = seed.race
    await admit(r)
    await send(r, 'control', { pause: true })
    const running = send(r, 'analyze', r.reference, 408)
    for (let tries = 0; tries < 100; tries++) {
      if ((await diag(r)).executed) break
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    assert.equal((await diag(r)).executed, true)
    await send(r, 'cancel', r.scope)
    await send(r, 'control', { release: true })
    await running
    d = await diag(r)
    assert.equal(d.state.retired, true)
    assert.equal(d.state.cleanupConfirmed, true)
    assert.equal(d.files, 0)
    assert.equal(d.metadata, 0)
    assert.equal(d.state.receipt, undefined)
    console.log(
      JSON.stringify({
        verified: true,
        nativeSql: true,
        resetPreserved: true,
        prestartFence: true,
        lateUploadFence: true,
        receiptRetired: true,
        cleanupRetry: true,
        lostCleanupRetry: true,
        cancelledInFlight: true,
      }),
    )
  } finally {
    await worker.stop()
  }
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
