import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { Actor } from '../../src/application/access/access-resolution.service'
import { AdultAuthorNames, isAdultAccountActor } from '../../src/application/adult-author-names'
import type { HubActorIdentityContext } from '../../src/domain/identity/hub-actor-identity'
import { FakeAdultPublicIdentities } from '../fakes/adult-public-identities'
import { hubGeneralIdentityFixture } from '../support/hub-general-identity-fixture'

function actor(context: HubActorIdentityContext): Actor {
  const identity = context.identity
  return {
    userId: identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    accountId: context.authorizerAccountId,
    currentIdentity: context,
    learningActor: context.actor,
    kidsContext: false,
    displayName: 'Identidade do perfil',
    profilePublic: false,
    role: context.currentRole,
    status: 'active',
    privileged: false,
    institutions: [],
  }
}

test('a identidade qualificada do perfil vence UUID igual ao da conta ao escolher a fonte do apelido', async () => {
  const same = randomUUID(),
    f = hubGeneralIdentityFixture(same, { authorizerAccountId: same }),
    subject = actor(f.child()),
    identities = new FakeAdultPublicIdentities()
  identities.set(same, 'Apelido da conta, de outro namespace')
  expect(subject.userId).toBe(subject.accountId)
  expect(isAdultAccountActor(subject)).toBe(false)
  expect(await new AdultAuthorNames(identities).forPublication(subject)).toBe(subject.displayName)
  expect(identities.calls).toEqual([])
})

test('a conta adulta qualificada conserva sua fonte e a janela original', async () => {
  const f = hubGeneralIdentityFixture(),
    subject = actor(f.adult()),
    identities = new FakeAdultPublicIdentities()
  identities.set(f.same, 'Apelido da pessoa adulta')
  expect(isAdultAccountActor(subject)).toBe(true)
  expect(await new AdultAuthorNames(identities).forPublication(subject)).toBe(
    'Apelido da pessoa adulta',
  )
  f.setTime(f.started + 2000)
  expect(() => isAdultAccountActor(subject)).toThrow()
})
