import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { OWNED_LEARNING_PROFILE_HEADER } from '@sistemazero/core/learning-identity'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { FreeToolAccessService } from '../../src/application/creations/free-tool-access.service'
import { FreeToolAccessUnavailableError } from '../../src/domain/creations/authorized-free-tool-context'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { buildApp } from '../helpers'

const clock = () => new Date('2027-04-01T12:00:00.000Z')
const source = freeToolActorFixture({ clock, kind: 'owned_learner_profile', adultSelf: true })
if (source.actor.kind !== 'owned_learner_profile') throw new Error('Fixture de titular ausente.')
const headers = {
  'x-auth-user-id': source.actor.accountId,
  'x-auth-account-id': source.actor.accountId,
  'x-auth-user-status': 'active',
  // This trusted header cannot replace the current role/ownership response from Auth.
  'x-auth-user-role': 'admin',
  [REGULAR_SESSION_HEADER]: source.actor.sessionId,
  [SESSION_EXPIRATION_HEADER]: source.actor.sessionExpiresAt,
  [OWNED_LEARNING_PROFILE_HEADER]: source.actor.profileId,
}
const path =
  'http://localhost/members/access?audience=adult&refs=estudio-completo,pinta,molda,pensa,other'

test('consulta selecionada usa autoridade própria uma vez e retorna licença por ferramenta', async () => {
  let authorities = 0
  const access = new FreeToolAccessService({
    clock,
    actors: {
      resolve: async (actor) => {
        expect(actor).toEqual(source.actor)
        authorities++
        return source
      },
    },
    reader: {
      read: async (_source, selection) => ({
        mode: 'editor',
        licenseOwned: selection.resource.tool === 'molda',
        journeyAllowed: true,
        dailyLimitReached: false,
        nextChangeAt: null,
        observationHash: 'a'.repeat(64),
      }),
    },
    subjects: {
      assertSubject: async () => {
        throw new Error('Reserva não lê own_library.')
      },
    },
    shadow: { observeTools: () => {} },
  })
  const { app } = buildApp({
    creationSource: { mode: async () => 'canonical' },
    freeToolsAccess: access,
  })
  const response = await app.handle(new Request(path, { headers }))
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  const body = await response.json()
  expect(body).toMatchObject({
    creationSource: 'canonical_subject',
    access: {
      'estudio-completo': false,
      pinta: false,
      molda: true,
      pensa: false,
      other: false,
    },
  })
  expect(JSON.stringify(body)).not.toContain('readReceipt')
  expect(JSON.stringify(body)).not.toContain('creatorAccountSnapshotId')
  expect(authorities).toBe(1)
})

test('negação e queda atuais nunca caem no passe livre legado da equipe', async () => {
  for (const [error, status] of [
    [new AccessDeniedError(), 403],
    [new FreeToolAccessUnavailableError(), 503],
  ] as const) {
    const access = new FreeToolAccessService({
      clock,
      actors: {
        resolve: async () => {
          throw error
        },
      },
      reader: {
        read: async () => {
          throw new Error('Não deve chegar ao SQL.')
        },
      },
      subjects: { assertSubject: async () => {} },
      shadow: { observeTools: () => {} },
    })
    const { app } = buildApp({
      creationSource: { mode: async () => 'canonical' },
      freeToolsAccess: access,
    })
    expect((await app.handle(new Request(path, { headers }))).status).toBe(status)
  }
  const { app } = buildApp({ creationSource: { mode: async () => 'canonical' } })
  expect((await app.handle(new Request(path, { headers }))).status).toBe(503)
  expect(
    (await app.handle(new Request(path, { headers: { ...headers, [REGULAR_SESSION_HEADER]: '' } })))
      .status,
  ).toBe(403)
  expect(
    (
      await app.handle(
        new Request(path, {
          headers: {
            ...headers,
            [OWNED_LEARNING_PROFILE_HEADER]: randomUUID(),
            'x-auth-kids-context': 'parent',
          },
        }),
      )
    ).status,
  ).toBe(403)
})
