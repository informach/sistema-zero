import { expect, test } from 'bun:test'
import { PublicationOwnershipUnresolvedError } from '../../../members/src/domain/studio/publication-binding.errors'
import { createPublicationBindingRig, publicationOwnerHash } from '../helpers/publication-binding'
import { sqlRejection } from '../helpers/sql-error'

async function unresolved(operation: Promise<unknown>) {
  try {
    await operation
  } catch (error) {
    if (!(error instanceof PublicationOwnershipUnresolvedError)) throw error
    return error
  }
  throw new Error('Uma origem sem prova recebeu vínculo de hospedagem.')
}

test('reserva sem espécie declarada e publicação guardada por outro autor não geram vínculo', async () => {
  const rig = await createPublicationBindingRig()
  try {
    const legacy = await rig.hub.publishFixture({ identityKind: null })
    await rig.auth.seedIdentity(legacy.input.accountId, legacy.input.authorId)
    const old = await rig.runtime.promote({
      publicationId: legacy.publicationId,
      ownerHash: publicationOwnerHash(legacy.input.authorId, legacy.input.accountId),
    })
    expect(
      (
        await unresolved(
          rig.services[0]!.resolvePublicationBinding(legacy.publicationId, old.activeRevision),
        )
      ).reason,
    ).toBe('source-unresolved')
    const current = await rig.hub.publishFixture()
    await rig.auth.seedIdentity(current.input.accountId, current.input.authorId)
    const other = await rig.auth.seedIdentity()
    const foreign = await rig.runtime.promote({
      publicationId: current.publicationId,
      ownerHash: publicationOwnerHash(other.profileId, other.accountId),
    })
    expect(
      (
        await unresolved(
          rig.services[0]!.resolvePublicationBinding(current.publicationId, foreign.activeRevision),
        )
      ).reason,
    ).toBe('revision-unverified')
    const counts = await rig.sql<
      { count: number }[]
    >`select count(*)::integer as count from members.studio_publication_bindings where publication_id in (${legacy.publicationId},${current.publicationId})`
    expect(counts[0]?.count).toBe(0)
  } finally {
    await rig.dispose()
  }
}, 90_000)

test('falha de outbox desfaz o vínculo e permite reaplicação depois da falha', async () => {
  const rig = await createPublicationBindingRig()
  let trigger = false
  try {
    const { publication, state } = await rig.publishOwnedFixture(),
      service = rig.services[0]!
    await rig.sql.unsafe(
      `create function members.mp_binding_outbox_fault() returns trigger language plpgsql as $$ begin if new.aggregate_id='${publication.publicationId}'::uuid then raise exception 'injected test fault' using errcode='23514',constraint='mp_binding_outbox_fault'; end if; return new; end; $$`,
    )
    await rig.sql`create trigger mp_binding_outbox_fault before insert on members.hosting_outbox for each row execute function members.mp_binding_outbox_fault()`
    trigger = true
    expect(
      await sqlRejection(
        service.resolveWithReceipt(publication.publicationId, state.activeRevision),
      ),
    ).toEqual({ code: '23514', constraint: 'mp_binding_outbox_fault' })
    const empty = await rig.sql<{ bindings: number; events: number }[]>`select
    (select count(*)::integer from members.studio_publication_bindings where publication_id=${publication.publicationId}) as bindings,
    (select count(*)::integer from members.hosting_outbox where aggregate_id=${publication.publicationId}) as events`
    expect(empty[0]).toEqual({ bindings: 0, events: 0 })
    await rig.sql`drop trigger mp_binding_outbox_fault on members.hosting_outbox`
    trigger = false
    await rig.sql`drop function members.mp_binding_outbox_fault()`
    expect(
      (await service.resolveWithReceipt(publication.publicationId, state.activeRevision)).binding
        .ownershipVersion,
    ).toBe(1)
  } finally {
    if (trigger) {
      await rig.sql`drop trigger mp_binding_outbox_fault on members.hosting_outbox`
      await rig.sql`drop function members.mp_binding_outbox_fault()`
    }
    await rig.dispose()
  }
}, 90_000)
