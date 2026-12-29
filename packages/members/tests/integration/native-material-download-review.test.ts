import { expect, test } from 'bun:test'
import { buildApp } from '../helpers'
import { nativeMaterialDownloadFixture } from '../support/native-material-download-fixture'

/** Actual Members controller + native application and native memory writer. Session/course
 * sources are synthetic; this is HTTP protocol coverage, not Auth/PG integration. */
test('the material-download controller invokes the native writer and preserves optional downloads', async () => {
  const f = await nativeMaterialDownloadFixture(),
    token = 'native-material-review-token',
    { app } = buildApp({ internalToken: token, courseDownloads: f.service }),
    actor = {
      kind: 'adult_account',
      accountId: f.accountId,
      sessionId: f.sessionId,
      sessionExpiresAt: f.jwtExpiresAt,
    }
  const post = (itemId: string, consumer = 'member-shell') =>
    app.handle(
      new Request('http://localhost/members/internal/material-downloads', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': token,
          'x-consumer-id': consumer,
        },
        body: JSON.stringify({ actor, requesterAccountId: f.accountId, ...f.command, itemId }),
      }),
    )
  const required = await post(f.command.itemId)
  expect(required.status).toBe(200)
  expect(await required.json()).toMatchObject({
    required: true,
    progress: { answers: { downloadedMaterialItemIds: [f.command.itemId] } },
  })
  expect(f.writes).toHaveLength(1)
  const optional = await post(f.optionalItem)
  expect(optional.status).toBe(200)
  expect(await optional.json()).toEqual({ required: false })
  expect(f.writes).toHaveLength(1)
  expect((await post(f.command.itemId, 'untrusted-browser')).status).toBe(401)
  expect(f.writes).toHaveLength(1)
})
