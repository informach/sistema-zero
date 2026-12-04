import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { learningPublicationSubjects } from '../../../hub/src/infrastructure/persistence/drizzle/schema'
import { and, eq } from '../../../hub/tests/drizzle-operators'
import { createHubProvenanceRig } from '../../../hub/tests/helpers/studio-provenance'
import { NativeStudioPublicationProofGateway } from '../../../members/src/infrastructure/gateways/native-studio-publication-proof.gateway'
import { createMultiplayerRig } from '../helpers/rig'

test('a fonte nativa exige origem atômica da reserva e thread, sem classificar legado', async () => {
  const master = await createMultiplayerRig()
  let hub: Awaited<ReturnType<typeof createHubProvenanceRig>> | undefined
  try {
    hub = await createHubProvenanceRig()
    const legacy = await hub.publishFixture()
    expect(await hub.proofs.readNativeProvenance(legacy.publicationId, 'kids')).toEqual({
      status: 'unresolved',
      reason: 'legacy-identity',
    })
    expect((await hub.proofs.readProvenance(legacy.publicationId, 'kids')).status).toBe('available')

    const currentGuardian = randomUUID()
    const child = await hub.publishFixture({ native: true, actingAccountId: currentGuardian })
    const found = await hub.proofs.readNativeProvenance(child.publicationId, 'kids')
    expect(found.status).toBe('available')
    if (found.status !== 'available') throw new Error('A origem nativa precisa ser demonstrada.')
    expect(found.proof.origin.identity).toEqual({
      kind: 'learner_profile',
      profileId: child.input.authorId,
      creatorAccountSnapshotId: child.input.accountId,
    })
    expect(child.input.accountId).not.toBe(currentGuardian)
    expect(found.proof.origin.learnerProfileCreatedAt).toBe('2026-01-01T00:00:00.000001Z')
    const rows = await hub.db
      .select()
      .from(learningPublicationSubjects)
      .where(eq(learningPublicationSubjects.subjectId, child.input.authorId))
    expect(rows).toHaveLength(2)

    const node = await hub.listen()
    const gateway = new NativeStudioPublicationProofGateway({
      baseUrl: node.url,
      secret: node.secret,
    })
    expect(await gateway.read(child.publicationId)).toEqual(found.proof)
    const unsigned = await fetch(`${node.url}/hub/internal/studio-publication-native-provenance`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ publicationId: child.publicationId, audience: 'kids' }),
    })
    expect(unsigned.status).toBe(401)
    expect(await unsigned.text()).not.toContain(child.input.authorId)

    await hub.db
      .update(learningPublicationSubjects)
      .set({ courseId: randomUUID() })
      .where(
        and(
          eq(learningPublicationSubjects.targetKind, 'thread'),
          eq(learningPublicationSubjects.targetId, child.thread.id),
        ),
      )
    expect(await hub.proofs.readNativeProvenance(child.publicationId, 'kids')).toEqual({
      status: 'unresolved',
      reason: 'incomplete',
    })
    await expect(gateway.read(child.publicationId)).rejects.toMatchObject({
      reason: 'source-unresolved',
    })
    await hub.db
      .delete(learningPublicationSubjects)
      .where(
        and(
          eq(learningPublicationSubjects.targetKind, 'reservation'),
          eq(learningPublicationSubjects.targetId, child.reservationId),
        ),
      )
    expect((await hub.proofs.readNativeProvenance(child.publicationId, 'kids')).status).toBe(
      'unresolved',
    )

    const adult = await hub.publishFixture({
      native: true,
      identityKind: 'account',
      audience: 'adult',
    })
    const adultProof = await hub.proofs.readNativeProvenance(adult.publicationId, 'adult')
    expect(adultProof.status).toBe('available')
    if (adultProof.status !== 'available') throw new Error('Origem adulta ausente.')
    expect(adultProof.proof.origin.identity).toEqual({
      kind: 'adult_account',
      accountId: adult.input.accountId,
    })
    expect(adultProof.proof.origin.learnerProfileCreatedAt).toBeNull()
    expect(await gateway.read(adult.publicationId)).toEqual(adultProof.proof)
  } finally {
    try {
      await hub?.dispose()
    } finally {
      await master.dispose()
    }
  }
}, 90_000)
