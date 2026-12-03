import { expect, test } from 'bun:test'
import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { createCurrentLearningActorHttpGateway } from '../../src/infrastructure/gateways/current-learning-actor-http.gateway'

test('autoridade privada não segue redirect que exponha credencial e SID a outra origem', async () => {
  const token = 'credencial-sintetica-revisao-redirect'
  const actor = LearningDeliveryActorSchema.parse({
    kind: 'adult_account',
    accountId: '11111111-1111-4111-8111-111111111111',
    sessionId: '22222222-2222-4222-8222-222222222222',
    sessionExpiresAt: new Date(Date.now() + 60_000).toISOString(),
  })
  if (actor.kind !== 'adult_account') throw new Error('A fixture exige a sessão adulta real.')
  const sessionId = actor.sessionId
  let leakedCredential = false,
    leakedSid = false
  const target = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    async fetch(request) {
      const body = await request.text()
      leakedCredential ||= request.headers.get('x-internal-token') === token
      leakedSid ||= body.includes(sessionId)
      return Response.json({ state: 'denied', request: JSON.parse(body) })
    },
  })
  const origin = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch() {
      return Response.redirect(`http://127.0.0.1:${target.port}/another-origin`, 307)
    },
  })
  try {
    await createCurrentLearningActorHttpGateway({
      baseUrl: `http://127.0.0.1:${origin.port}`,
      internalToken: token,
      clock: () => new Date(),
    })
      .resolve(actor)
      .catch(() => null)
    expect({ leakedCredential, leakedSid }).toEqual({ leakedCredential: false, leakedSid: false })
  } finally {
    await origin.stop(true)
    await target.stop(true)
  }
})
