import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { PublicationOwnershipUnresolvedError } from '../../../members/src/domain/studio/publication-binding.errors'
import { createPublicationBindingRig, publicationOwnerHash } from '../helpers/publication-binding'

async function unresolved(operation: Promise<unknown>) {
  try {
    await operation
  } catch (error) {
    if (!(error instanceof PublicationOwnershipUnresolvedError)) throw error
    return error
  }
  throw new Error('Uma origem sem prova recebeu vínculo de hospedagem.')
}

test('duas instâncias gravam o mesmo recibo idempotente com Auth, Hub e R2 reais', async () => {
  const rig = await createPublicationBindingRig()
  try {
    const { publication, state } = await rig.publishOwnedFixture()
    const records = await Promise.all(
      rig.services.map((service) =>
        service.resolveWithReceipt(publication.publicationId, state.activeRevision),
      ),
    )
    expect(records[0]).toEqual(records[1])
    expect(records[0]?.binding).toMatchObject({
      accountId: publication.input.accountId,
      profileId: publication.input.authorId,
      revision: state.activeRevision,
      ownershipVersion: 1,
    })
    const rows = await rig.sql<{ bindings: number; events: number; entitlements: number }[]>`select
    (select count(*)::integer from members.studio_publication_bindings where publication_id=${publication.publicationId}) as bindings,
    (select count(*)::integer from members.hosting_outbox where aggregate_id=${publication.publicationId}) as events,
    (select count(*)::integer from members.entitlements where user_id in (${publication.input.authorId},${publication.input.accountId})) as entitlements`
    expect(rows[0]).toEqual({ bindings: 1, events: 1, entitlements: 0 })
  } finally {
    await rig.dispose()
  }
}, 90_000)

test('uma revisão nova avança a versão do recibo e não altera o recibo histórico', async () => {
  const rig = await createPublicationBindingRig()
  try {
    const { publication, state, ownerHash } = await rig.publishOwnedFixture(),
      service = rig.services[0]!
    const first = await service.resolveWithReceipt(publication.publicationId, state.activeRevision)
    const next = await rig.runtime.promote({
      publicationId: publication.publicationId,
      ownerHash,
      expectedVersion: 1,
      code: 'const value = 2',
    })
    const second = await service.resolveWithReceipt(publication.publicationId, next.activeRevision)
    expect(second.binding.ownershipVersion).toBe(2)
    expect(second.receiptId).not.toBe(first.receiptId)
    expect(
      await service.resolveWithReceipt(publication.publicationId, state.activeRevision),
    ).toEqual(first)
    const events = await rig.sql<
      { aggregate_version: string }[]
    >`select aggregate_version from members.hosting_outbox where aggregate_id=${publication.publicationId} order by aggregate_version`
    expect(events.map((row) => row.aggregate_version)).toEqual(['1', '2'])
  } finally {
    await rig.dispose()
  }
}, 90_000)

test('identificador legado de conta não é atribuído ao perfil novo de outra família', async () => {
  const rig = await createPublicationBindingRig()
  try {
    const publication = await rig.hub.publishFixture({ identityKind: 'account', audience: 'adult' })
    await rig.auth.seedIdentity(publication.input.accountId, randomUUID())
    await rig.auth.seedIdentity(randomUUID(), publication.input.authorId)
    const ownerHash = publicationOwnerHash(publication.input.authorId, publication.input.accountId)
    const state = await rig.runtime.promote({ publicationId: publication.publicationId, ownerHash })
    const error = await unresolved(
      rig.services[0]!.resolvePublicationBinding(publication.publicationId, state.activeRevision),
    )
    expect(error.code).toBe('OWNERSHIP_UNRESOLVED')
    expect(error.reason).toBe('account-identity')
    const rows = await rig.sql<
      { count: number }[]
    >`select count(*)::integer as count from members.studio_publication_bindings where publication_id=${publication.publicationId}`
    expect(rows[0]?.count).toBe(0)
  } finally {
    await rig.dispose()
  }
}, 90_000)

test('vínculo salvo nunca substitui a verificação atual do perfil ou da revisão', async () => {
  const rig = await createPublicationBindingRig()
  try {
    const { publication, state, ownerHash } = await rig.publishOwnedFixture(),
      service = rig.services[0]!
    await service.resolvePublicationBinding(publication.publicationId, state.activeRevision)
    await rig.auth
      .sql`update auth.profiles set status='archived' where id=${publication.input.authorId}`
    expect(
      (
        await unresolved(
          service.resolvePublicationBinding(publication.publicationId, state.activeRevision),
        )
      ).reason,
    ).toBe('profile-unverified')
    await rig.auth
      .sql`update auth.profiles set status='active' where id=${publication.input.authorId}`
    const other = await rig.auth.seedIdentity()
    await rig.auth
      .sql`update auth.profiles set account_user_id=${other.accountId} where id=${publication.input.authorId}`
    expect(
      (
        await unresolved(
          service.resolvePublicationBinding(publication.publicationId, state.activeRevision),
        )
      ).reason,
    ).toBe('profile-unverified')
    await rig.auth
      .sql`update auth.profiles set account_user_id=${publication.input.accountId} where id=${publication.input.authorId}`
    const response = await rig.runtime.command({
      operation: 'activate',
      playId: publication.publicationId,
      owner: ownerHash,
      requestId: randomUUID(),
      expectedVersion: 1,
      revision: state.activeRevision,
      disabled: true,
    })
    expect(response.status).toBe(200)
    expect(
      (
        await unresolved(
          service.resolvePublicationBinding(publication.publicationId, state.activeRevision),
        )
      ).reason,
    ).toBe('revision-unverified')
    const rows = await rig.sql<
      { count: number }[]
    >`select count(*)::integer as count from members.studio_publication_bindings where publication_id=${publication.publicationId}`
    expect(rows[0]?.count).toBe(1)
  } finally {
    await rig.dispose()
  }
}, 90_000)
