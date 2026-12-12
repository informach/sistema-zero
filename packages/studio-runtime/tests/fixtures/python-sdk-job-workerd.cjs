const assert = require('node:assert/strict')
const { openPythonTestWorker } = require('./python-native-worker.cjs')
async function main() {
  const { seed, worker } = await openPythonTestWorker()
  const origin = `http://${worker.address}:${worker.port}`
  const send = async (f, route, body, status = 200) => {
    const response = await fetch(`${origin}/${route}?job=${f.reference.jobId}`, {
      method: body === undefined ? 'GET' : 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    })
    const text = await response.text()
    assert.equal(response.status, status, text)
    return JSON.parse(text)
  }
  const diag = (f) => send(f, 'diagnostics')
  const admit = async (f) => {
    f.reference = (await send(f, 'open', f.open)).input
  }
  const until = async (f, predicate) => {
    const end = Date.now() + 10000
    for (;;) {
      const value = await diag(f)
      if (predicate(value)) return value
      if (Date.now() >= end) throw new Error('SDK lifecycle condition not reached')
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
  }
  try {
    const unauthorized = await fetch(`${origin}/v1/python/sdk-curations`, {
      method: 'POST',
      body: 'INVALID PRIVATE JSON',
    })
    assert.equal(unauthorized.status, 401, await unauthorized.text())
    const f = seed.happy
    await admit(f)
    assert.ok((await diag(f)).metadata > 1, 'SDK metadata did not cross the SQL chunk boundary')
    assert.equal((await send(f, 'open', f.open)).input.generation, f.reference.generation)
    await send(f, 'curate', { ...f.reference, generation: seed.prestart.reference.generation }, 409)
    const result = await send(f, 'curate', f.reference)
    assert.equal(result.receipt.sdkSha256, f.receipt.sdkSha256)
    let d = await diag(f)
    assert.equal(d.state.cleanupConfirmed, true)
    assert.equal(d.metadata, 0)
    await send(f, 'restart', undefined, 409)
    const attested = await send(f, 'receipt', {
      reference: f.reference,
      digest: result.receipt.receiptSha256,
    })
    assert.deepEqual(attested.receipt, result.receipt)
    await send(f, 'update', { state: d.state, patch: { cleanupConfirmed: false } }, 409)
    await send(f, 'cancel', f.scope)
    await send(f, 'receipt', { reference: f.reference, digest: result.receipt.receiptSha256 }, 410)
    d = await diag(f)
    assert.equal(
      (await send(f, 'purge', { state: d.state, now: f.scope.expiresAt + 60000 })).purged,
      true,
    )

    const pre = seed.prestart
    await send(pre, 'cancel', pre.scope)
    await send(pre, 'open', pre.open, 410)
    assert.equal((await diag(pre)).metadata, 0)

    const cleanup = seed.cleanup
    await admit(cleanup)
    await send(cleanup, 'control', { failCleanup: true })
    await send(cleanup, 'curate', cleanup.reference, 503)
    d = await diag(cleanup)
    assert.equal(d.state.receipt, undefined)
    assert.equal(d.state.cleanupConfirmed, false)
    assert.equal(d.metadata, 0)
    await send(cleanup, 'restart', undefined, 409)
    await send(cleanup, 'control', { failCleanup: false })
    await send(cleanup, 'alarm')
    assert.equal((await diag(cleanup)).state.cleanupConfirmed, true)

    const lost = seed.lost
    await admit(lost)
    await send(lost, 'control', { holdCleanup: true })
    await send(lost, 'curate', lost.reference, 503)
    await send(lost, 'control', { holdCleanup: false, releaseCleanup: true })
    await send(lost, 'alarm')
    assert.equal((await diag(lost)).state.cleanupConfirmed, true)

    const race = seed.race
    await admit(race)
    await send(race, 'control', { pause: true })
    const inFlight = send(race, 'curate', race.reference, 408)
    await until(race, (value) => value.executed)
    await send(race, 'open', race.open, 409)
    const during = await diag(race)
    assert.equal(
      during.alarm,
      during.state.deadline,
      'Repeated admission extended a running deadline',
    )
    await send(race, 'cancel', race.scope)
    await send(race, 'control', { release: true })
    await inFlight
    d = await diag(race)
    assert.equal(d.state.retired, true)
    assert.equal(d.state.receipt, undefined)
    assert.equal(d.metadata, 0)

    const expiry = seed.expiry
    await admit(expiry)
    await send(expiry, 'control', { pause: true })
    const expiring = send(expiry, 'curate', expiry.reference, 408)
    const active = await until(expiry, (value) => value.executed)
    await send(expiry, 'update', { state: active.state, patch: { deadline: Date.now() - 1 } })
    await send(expiry, 'alarm')
    await send(expiry, 'control', { release: true })
    await expiring
    assert.equal((await diag(expiry)).state.retired, true)

    const revoked = seed.revoked
    await admit(revoked)
    await send(revoked, 'control', { denyAdmission: true })
    await send(revoked, 'curate', revoked.reference, 503)
    assert.equal((await diag(revoked)).executed, undefined)
    await send(revoked, 'cancel', revoked.scope)
    console.log(
      JSON.stringify({
        verified: true,
        nativeSql: true,
        cases: 7,
        unauthorized: true,
        resetPreserved: true,
        prestartFence: true,
        cleanupRetry: true,
        lostCleanupRetry: true,
        cancelledInFlight: true,
        revokedAdmission: true,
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
