import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { buildApp, TEST_WEBHOOK_SECRET } from '../helpers'

/** Positive counts/visibility/namespace now have SQL coverage in subject-report.test.ts. */
test('agregados privados por UUID cru não sobrevivem como fallback HMAC', async () => {
  const { app } = buildApp()
  for (const path of ['/hub/internal/activity-by-authors', '/hub/internal/showcase-by-authors']) {
    const body = JSON.stringify({
        authorIds: [randomUUID()],
        from: new Date(Date.now() - 1000).toISOString(),
        to: new Date().toISOString(),
      }),
      ts = Math.floor(Date.now() / 1000)
    const signature = signHmac(
      TEST_WEBHOOK_SECRET,
      canonicalHmacMessage({ method: 'POST', path, body }),
      ts,
    )
    const response = await app.handle(
      new Request(`http://local${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-signature': `t=${ts},v1=${signature}` },
        body,
      }),
    )
    expect(response.status).toBe(404)
    expect(await response.json()).not.toHaveProperty('items')
  }
})
