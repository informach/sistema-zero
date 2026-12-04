import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { NativePublicationBindingService } from '../../../members/src/application/studio/native-publication-binding.service'
import { NativePublicationEvidenceService } from '../../../members/src/application/studio/native-publication-evidence.service'
import { PublicationOwnershipUnresolvedError } from '../../../members/src/domain/studio/publication-binding.errors'
import { createLearningEventDeliveryLifecycleHttpGateway } from '../../../members/src/infrastructure/gateways/learning-event-delivery-lifecycle-http.gateway'
import { NativeStudioPublicationProofGateway } from '../../../members/src/infrastructure/gateways/native-studio-publication-proof.gateway'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleNativePublicationBindingRepository } from '../../../members/src/infrastructure/persistence/drizzle/native-publication-binding.repository'
import { createPublicationBindingRig, publicationOwnerHash } from '../helpers/publication-binding'

test('autoria nativa cruza Hub, Auth e revisão real sem depender do criador ativo', async () => {
  const rig = await createPublicationBindingRig()
  const connection = createDbConnection(assertDisposableEnvironment(process.env).databaseUrl, {
    max: 2,
  })
  try {
    const child = await rig.auth.seedIdentity()
    const nextGuardian = await rig.auth.seedIdentity()
    const familyId = randomUUID()
    await rig.auth
      .sql`insert into auth.family_accounts(id,state,principal_user_id,created_at,updated_at)
      values(${familyId},'active',${nextGuardian.accountId},now(),now())`
    await rig.auth
      .sql`update auth.profiles set custody_kind='family_account',family_id=${familyId},details_version=details_version+1 where id=${child.profileId}`
    const dates = await rig.auth.sql<
      { created: string }[]
    >`select to_char(created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as created from auth.profiles where id=${child.profileId}`
    const created = dates[0]?.created
    if (!created) throw new Error('A fixture precisa da geração real do Auth.')
    // The publishing entitlement is a declared Hub fixture. No parental or paid grant is claimed.
    const publication = await rig.hub.publishFixture({
      native: true,
      authorId: child.profileId,
      accountId: child.accountId,
      profileCreatedAt: created,
      actingAccountId: nextGuardian.accountId,
    })
    const ownerHash = publicationOwnerHash(child.profileId, child.accountId)
    const runtime = await rig.runtime.promote({
      publicationId: publication.publicationId,
      ownerHash,
    })
    const source = new NativeStudioPublicationProofGateway({
      baseUrl: rig.hostingConfig.HUB_BASE_URL,
      secret: rig.hostingConfig.GATEWAY_HMAC_SECRET,
    })
    const lifecycle = createLearningEventDeliveryLifecycleHttpGateway({
      baseUrl: rig.hostingConfig.AUTH_BASE_URL,
      internalToken: rig.hostingConfig.AUTH_INTERNAL_TOKEN,
      clock: () => new Date(),
    })
    const service = new NativePublicationEvidenceService({
      source,
      revisions: rig.authorities.revisions,
      lifecycle,
      clock: () => new Date(),
    })
    const first = await service.verify(publication.publicationId, runtime.activeRevision)
    expect(first.binding.author).toEqual({ kind: 'learner_profile', profileId: child.profileId })
    expect(first.generationCreatedAt).toBe(created)
    expect(first.binding.artifactOwnerHash).toBe(ownerHash)

    await rig.auth.sql`update auth.users set status='suspended' where id=${child.accountId}`
    const afterCreatorSuspended = await service.verify(
      publication.publicationId,
      runtime.activeRevision,
    )
    expect(afterCreatorSuspended.binding).toEqual(first.binding)
    expect(afterCreatorSuspended.receiptHash).toBe(first.receiptHash)
    expect(afterCreatorSuspended.identity).toEqual(first.identity)
    expect(afterCreatorSuspended.identity).not.toHaveProperty('currentGuardianAccountId')
    const repository = new DrizzleNativePublicationBindingRepository(connection.db)
    const native = new NativePublicationBindingService({ verifier: service, bindings: repository })
    const stored = await native.resolveWithReceipt(
      publication.publicationId,
      runtime.activeRevision,
    )
    expect(stored.receiptHash).toBe(first.receiptHash)
    expect(stored.binding.author).toEqual(first.binding.author)
    expect(
      await native.resolveWithReceipt(publication.publicationId, runtime.activeRevision),
    ).toEqual(stored)

    await rig.auth.sql`update auth.profiles set status='archived' where id=${child.profileId}`
    const archived = await service.verify(publication.publicationId, runtime.activeRevision).then(
      () => null,
      (error: unknown) => error,
    )
    if (!(archived instanceof PublicationOwnershipUnresolvedError))
      throw new Error('O perfil arquivado precisa ser recusado pela política de autoria.')
    expect(archived.reason).toBe('subject-unverified')
    expect(await repository.read(publication.publicationId, runtime.activeRevision)).toEqual(stored)
    await rig.auth
      .sql`update auth.profiles set status='active',created_at=created_at+interval '1 microsecond' where id=${child.profileId}`
    const otherGeneration = await service
      .verify(publication.publicationId, runtime.activeRevision)
      .then(
        () => null,
        (error: unknown) => error,
      )
    if (!(otherGeneration instanceof PublicationOwnershipUnresolvedError))
      throw new Error('A geração divergente precisa ser recusada.')
    expect(otherGeneration.reason).toBe('subject-unverified')

    const counts = await rig.sql<
      { n: number }[]
    >`select count(*)::int as n from members.entitlements where user_id in (${child.profileId},${child.accountId},${nextGuardian.accountId})`
    expect(counts[0]?.n).toBe(0)
  } finally {
    await connection.close()
    await rig.dispose()
  }
}, 90_000)
