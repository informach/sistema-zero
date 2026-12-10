import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ProfileCommercialOrigin } from '@sistemazero/core/profile-admission'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { createProfileCommercialOriginGateway } from '../../src/infrastructure/gateways/profile-commercial-origin.gateway'

const fetchOf = (respond: () => Promise<Response>) =>
  Object.assign(respond, { preconnect() {} }) as unknown as typeof fetch

async function failure(work: Promise<unknown>) {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}

test('revisão do C3: rede, prazo e resposta torta do Auth viram a indisponibilidade tipada', async () => {
  const profileId = randomUUID()
  const gateway = (respond: () => Promise<Response>) =>
    createProfileCommercialOriginGateway({
      baseUrl: 'http://auth.test',
      internalToken: 'internal-token',
      fetchImpl: fetchOf(respond),
    })
  for (const respond of [
    async () => {
      throw new TypeError('fetch failed')
    },
    async () => {
      throw new DOMException('The operation timed out.', 'TimeoutError')
    },
    async () => new Response('not json', { status: 200 }),
    async () => Response.json({ profileId, model: 'other' }),
    async () => Response.json({}, { status: 503 }),
  ])
    expect(await failure(gateway(respond).read(profileId))).toBeInstanceOf(
      LearningIdentityUnavailableError,
    )
  expect(await failure(createProfileCommercialOriginGateway({}).read(profileId))).toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
  const now = Date.now()
  const proof: ProfileCommercialOrigin = {
    profileId,
    model: 'profile_allocation',
    checkedAt: new Date(now).toISOString(),
    validUntil: new Date(now + 2000).toISOString(),
  }
  expect(await gateway(async () => Response.json(proof)).read(profileId)).toEqual(proof)
})
