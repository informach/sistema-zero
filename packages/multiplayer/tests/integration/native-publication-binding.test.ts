import { expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  NativePublicationBindingEvidenceV2Schema,
  PublicationBindingV2Schema,
  publicationBindingEvidenceV2Material,
  studioPublicationOwnerMaterial,
} from '@sistemazero/core/multiplayer'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import type { NativePublicationBindingRepository } from '../../../members/src/domain/ports/native-publication-binding.port'
import type { StudioPublicationBindingRepository } from '../../../members/src/domain/ports/studio-publication-binding.port'
import { PublicationOwnershipUnresolvedError } from '../../../members/src/domain/studio/publication-binding.errors'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleNativePublicationBindingRepository } from '../../../members/src/infrastructure/persistence/drizzle/native-publication-binding.repository'
import { DrizzleStudioPublicationBindingRepository } from '../../../members/src/infrastructure/persistence/drizzle/studio-publication-binding.repository'
import { source } from '../../../members/tests/fakes/native-publication-fixture'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'
import { sqlRejection } from '../helpers/sql-error'

/** Explicit preverified facts for SQL isolation. Actual Hub/Auth/runtime verification has its own integration. */
function input(
  adult = false,
  authorId: string = randomUUID(),
): Parameters<NativePublicationBindingRepository['bindVerified']>[0] {
  const original = source(adult),
    publicationId = randomUUID(),
    accountId = adult ? authorId : randomUUID()
  const author = adult
    ? { kind: 'adult_account', accountId }
    : { kind: 'learner_profile', profileId: authorId }
  const identity = adult
    ? { kind: 'adult_account', accountId }
    : { kind: 'learner_profile', profileId: authorId, creatorAccountSnapshotId: accountId }
  const ownerHash = createHash('sha256')
    .update(studioPublicationOwnerMaterial(authorId, accountId))
    .digest('hex')
  const revision = 'a'.repeat(64)
  const evidence = NativePublicationBindingEvidenceV2Schema.parse({
    version: 2,
    author,
    subjectGenerationCreatedAt: '2026-01-01T00:00:00.123456Z',
    proof: { ...original.publication, publicationId, authorId, accountId },
    origin: { ...original.origin, identity },
    artifact: {
      publicationId,
      revision,
      ownerHash,
      sourceHash: 'c'.repeat(64),
      artifactHash: 'd'.repeat(64),
    },
  })
  return {
    binding: PublicationBindingV2Schema.omit({ ownershipVersion: true }).parse({
      version: 2,
      publicationId,
      revision,
      author,
      artifactOwnerHash: ownerHash,
      audience: evidence.proof.audience,
      space: evidence.proof.space,
    }),
    evidence,
    receiptId: randomUUID(),
    receiptHash: createHash('sha256')
      .update(publicationBindingEvidenceV2Material(evidence))
      .digest('hex'),
    assertCurrent: () => Date.now(),
  }
}

function historical(
  candidate: Parameters<NativePublicationBindingRepository['bindVerified']>[0],
): Parameters<StudioPublicationBindingRepository['bindVerified']>[0] {
  const identity = candidate.evidence.origin.identity
  if (identity.kind !== 'learner_profile')
    throw new Error('Fixture histórica infantil obrigatória.')
  return {
    binding: {
      publicationId: candidate.binding.publicationId,
      revision: candidate.binding.revision,
      accountId: identity.creatorAccountSnapshotId,
      profileId: identity.profileId,
      audience: candidate.binding.audience,
      space: candidate.binding.space,
    },
    receiptId: randomUUID(),
    receiptHash: 'f'.repeat(64),
    createdAt: new Date(),
  }
}

async function setup() {
  const rig = await createMultiplayerRig()
  await applyMembersHistory(rig.db.sql)
  const environment = assertDisposableEnvironment(process.env)
  const connection = createDbConnection(environment.databaseUrl, { max: 3 })
  return {
    rig,
    connection,
    repository: new DrizzleNativePublicationBindingRepository(connection.db),
    dispose: async () => {
      await connection.close()
      await rig.dispose()
    },
  }
}

test('recibo nativo e evento são únicos entre conexões, r1 permanece depois de r2 e adulteração é recusada', async () => {
  const f = await setup()
  const peer = createDbConnection(assertDisposableEnvironment(process.env).databaseUrl, { max: 2 })
  try {
    const first = input()
    const bindings = await Promise.all([
      f.repository.bindVerified(first),
      new DrizzleNativePublicationBindingRepository(peer.db).bindVerified({
        ...first,
        receiptId: randomUUID(),
      }),
    ])
    expect(bindings[0]).toEqual(bindings[1])
    const second = {
      ...first,
      binding: { ...first.binding, revision: 'b'.repeat(64) },
      evidence: {
        ...first.evidence,
        artifact: { ...first.evidence.artifact, revision: 'b'.repeat(64) },
      },
      receiptId: randomUUID(),
    }
    second.receiptHash = createHash('sha256')
      .update(publicationBindingEvidenceV2Material(second.evidence))
      .digest('hex')
    const next = await f.repository.bindVerified(second)
    expect(next.binding.ownershipVersion).toBe(2)
    expect(await f.repository.read(first.binding.publicationId, first.binding.revision)).toEqual(
      bindings[0],
    )
    const counts = await f.rig.db.sql<
      { bindings: number; events: number }[]
    >`select (select count(*)::int from members.studio_publication_subject_bindings where publication_id=${first.binding.publicationId}) as bindings, (select count(*)::int from members.hosting_outbox where aggregate_id=${first.binding.publicationId}) as events`
    expect(counts[0]).toEqual({ bindings: 2, events: 2 })
    const [event] = await f.rig.db.sql<
      { payload: unknown }[]
    >`select payload from members.hosting_outbox where event_id=${next.receiptId}`
    expect(event?.payload).toEqual({
      version: 2,
      binding: next.binding,
      receiptId: next.receiptId,
      receiptHash: next.receiptHash,
    })
    await f.rig.db
      .sql`update members.studio_publication_subject_bindings set receipt=jsonb_set(receipt,'{evidence,artifact,sourceHash}',to_jsonb(${'f'.repeat(64)}::text)) where publication_id=${first.binding.publicationId} and revision=${first.binding.revision}`
    await expect(
      f.repository.read(first.binding.publicationId, first.binding.revision),
    ).rejects.toBeInstanceOf(PublicationOwnershipUnresolvedError)
  } finally {
    await peer.close()
    await f.dispose()
  }
}, 60_000)

test('cerca adulta não encerra o namespace infantil nem a autoria da criança cujo criador foi removido', async () => {
  const f = await setup()
  try {
    const id = randomUUID()
    const adult = input(true, id),
      child = input(false, id)
    const origin = child.evidence.origin.identity
    if (origin.kind !== 'learner_profile') throw new Error('Origem infantil obrigatória.')
    await f.rig.db
      .sql`insert into members.account_deletion_fences(account_id,created_at) values(${id},now()),(${origin.creatorAccountSnapshotId},now())`
    const rejected = await f.repository.bindVerified(adult).then(
      () => null,
      (error: unknown) => error,
    )
    expect(rejected instanceof ForbiddenError).toBe(true)
    const accepted = await f.repository.bindVerified(child)
    expect(accepted.binding.author).toEqual({ kind: 'learner_profile', profileId: id })
    expect(await f.repository.read(adult.binding.publicationId, adult.binding.revision)).toBeNull()
    expect(await f.repository.read(child.binding.publicationId, child.binding.revision)).toEqual(
      accepted,
    )
  } finally {
    await f.dispose()
  }
}, 60_000)

test('namespace adulto não vira perfil e o ledger histórico não pode sobrescrever um vínculo nativo', async () => {
  const f = await setup()
  try {
    const adult = input(true)
    const stored = await f.repository.bindVerified(adult)
    expect(stored.binding.author).toEqual(adult.binding.author)
    const child = input()
    await f.repository.bindVerified(child)
    const legacy = new DrizzleStudioPublicationBindingRepository(f.connection.db)
    const conflict = await legacy.bindVerified(historical(child)).then(
      () => null,
      (error: unknown) => error,
    )
    expect(conflict instanceof PublicationOwnershipUnresolvedError).toBe(true)
    const previous = input()
    await legacy.bindVerified(historical(previous))
    const reverse = await f.repository.bindVerified(previous).then(
      () => null,
      (error: unknown) => error,
    )
    expect(reverse instanceof PublicationOwnershipUnresolvedError).toBe(true)
  } finally {
    await f.dispose()
  }
}, 60_000)

test('uma janela que termina no meio da transação reverte perfil, recibo e evento', async () => {
  const f = await setup()
  const peer = createDbConnection(assertDisposableEnvironment(process.env).databaseUrl, { max: 2 })
  const held = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  let blocker: Promise<unknown> | undefined
  try {
    const candidate = input()
    blocker = peer.sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${`members-publication-binding:${candidate.binding.publicationId}`},0))`
      held.resolve()
      await release.promise
    })
    await held.promise
    let expired = false
    const attempt = f.repository.bindVerified({
      ...candidate,
      assertCurrent: () => {
        if (expired) throw new Error('Janela original encerrada.')
        return Date.now()
      },
    })
    const observed = Date.now() + 1000
    let waiting = false
    while (!waiting && Date.now() < observed) {
      const [state] = await peer.sql<
        { waiting: boolean }[]
      >`select exists(select 1 from pg_stat_activity where datname=current_database() and wait_event='advisory' and pid<>pg_backend_pid()) as waiting`
      waiting = state?.waiting === true
      if (!waiting) await Bun.sleep(5)
    }
    expired = true
    release.resolve()
    await blocker
    const refusal = await attempt.then(
      () => null,
      (error: unknown) => error,
    )
    if (!(refusal instanceof Error)) throw new Error('Uma janela vencida permitiu gravar o recibo.')
    expect(refusal.message).toBe('Janela original encerrada.')
    expect(waiting).toBe(true)
    const identity = candidate.evidence.origin.identity
    if (identity.kind !== 'learner_profile') throw new Error('Fixture infantil obrigatória.')
    const [counts] = await f.rig.db.sql<
      { bindings: number; events: number; profiles: number }[]
    >`select (select count(*)::int from members.studio_publication_subject_bindings where publication_id=${candidate.binding.publicationId}) as bindings, (select count(*)::int from members.hosting_outbox where aggregate_id=${candidate.binding.publicationId}) as events, (select count(*)::int from members.canonical_learner_profiles where profile_id=${identity.profileId}) as profiles`
    expect(counts).toEqual({ bindings: 0, events: 0, profiles: 0 })
  } finally {
    release.resolve()
    await blocker
    await peer.close()
    await f.dispose()
  }
}, 60_000)

test('erro da outbox reverte o recibo e o perfil criados na mesma transação', async () => {
  const f = await setup()
  try {
    const candidate = input()
    await f.rig.db
      .sql`insert into members.hosting_outbox(event_id,aggregate_id,aggregate_version,kind,payload,payload_hash,created_at,available_at)
      values(${candidate.receiptId},${randomUUID()},1,'test.seed','{}'::jsonb,${'e'.repeat(64)},now(),now())`
    expect(await sqlRejection(f.repository.bindVerified(candidate))).toEqual({
      code: '23505',
      constraint: 'hosting_outbox_pkey',
    })
    const [counts] = await f.rig.db.sql<
      { bindings: number; events: number; profiles: number }[]
    >`select (select count(*)::int from members.studio_publication_subject_bindings where publication_id=${candidate.binding.publicationId}) as bindings,
      (select count(*)::int from members.hosting_outbox where aggregate_id=${candidate.binding.publicationId}) as events,
      (select count(*)::int from members.canonical_learner_profiles where profile_id=${candidate.binding.author.kind === 'learner_profile' ? candidate.binding.author.profileId : null}) as profiles`
    expect(counts).toEqual({ bindings: 0, events: 0, profiles: 0 })
  } finally {
    await f.dispose()
  }
}, 60_000)

test('uma geração nova ou recibo adulterado não toma a identidade já registrada', async () => {
  const f = await setup()
  try {
    const candidate = input()
    await f.repository.bindVerified(candidate)
    const altered = {
      ...candidate,
      evidence: {
        ...candidate.evidence,
        subjectGenerationCreatedAt: '2026-01-01T00:00:00.123457Z',
        origin: {
          ...candidate.evidence.origin,
          learnerProfileCreatedAt: '2026-01-01T00:00:00.123457Z',
        },
      },
    }
    altered.receiptHash = createHash('sha256')
      .update(publicationBindingEvidenceV2Material(altered.evidence))
      .digest('hex')
    for (const other of [altered, { ...candidate, receiptHash: 'f'.repeat(64) }]) {
      const rejected = await f.repository.bindVerified(other).then(
        () => null,
        (error: unknown) => error,
      )
      expect(rejected instanceof PublicationOwnershipUnresolvedError).toBe(true)
    }
    expect(
      (await f.repository.read(candidate.binding.publicationId, candidate.binding.revision))
        ?.receiptHash,
    ).toBe(candidate.receiptHash)
  } finally {
    await f.dispose()
  }
}, 60_000)
