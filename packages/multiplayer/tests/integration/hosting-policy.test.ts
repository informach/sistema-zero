import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { type PublicationBinding, RightsIntervalSchema } from '@sistemazero/core/multiplayer'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleStudioHostingPolicyRepository } from '../../../members/src/infrastructure/persistence/drizzle/studio-hosting-policy.repository'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'
import { sqlRejection } from '../helpers/sql-error'

/** Valid normalized Members facts, not purchases, grants or an entitlement-success mock. */
async function hostingRig() {
  const environment = assertDisposableEnvironment(process.env),
    rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
  } catch (error) {
    await rig.dispose()
    throw error
  }
  const connection = createDbConnection(environment.databaseUrl, { max: 4 }),
    repository = new DrizzleStudioHostingPolicyRepository(connection.db)
  const binding: PublicationBinding = {
    publicationId: randomUUID(),
    revision: 'a'.repeat(64),
    accountId: randomUUID(),
    profileId: randomUUID(),
    audience: 'kids',
    ownershipVersion: 1,
    space: { kind: 'public', id: null },
  }
  return {
    sql: rig.db.sql,
    repository,
    binding,
    async source(
      options: {
        id?: string
        kind?: 'purchase' | 'subscription' | 'manual' | 'institution'
        version?: number
        startsAt?: string
        endsAt?: string | null
        capability?: 'single-player' | 'multiplayer'
        revokedAt?: string
      } = {},
    ) {
      const id = randomUUID(),
        sourceId = options.id ?? randomUUID(),
        sourceVersion = options.version ?? 1,
        capability = options.capability ?? 'multiplayer'
      const checked = RightsIntervalSchema.parse({
        sourceId,
        sourceVersion,
        startsAt: options.startsAt ?? '2027-01-01T00:00:00Z',
        endsAt: options.endsAt === undefined ? '2027-02-01T00:00:00Z' : options.endsAt,
        benefits: {
          singlePlayer: capability === 'single-player',
          multiplayer: capability === 'multiplayer',
        },
      })
      await rig.db
        .sql`insert into members.studio_hosting_intervals(id,account_id,profile_id,source_kind,source_id,source_version,capability,starts_at,ends_at,status,revoked_at,evidence_hash,created_at)
        values (${id},${binding.accountId},${binding.profileId},${options.kind ?? 'purchase'},${sourceId},${sourceVersion},${capability},${checked.startsAt},${checked.endsAt},${options.revokedAt ? 'revoked' : 'confirmed'},${options.revokedAt ?? null},${'b'.repeat(64)},now())`
      return { id, sourceId }
    },
    async events() {
      return rig.db
        .sql`select aggregate_version,payload from members.hosting_outbox where aggregate_id=${binding.profileId} order by aggregate_version`
    },
    async dispose() {
      try {
        await connection.close()
      } finally {
        await rig.dispose()
      }
    },
  }
}

test('projeção não antecipa período futuro e aplica T e T+12 meses no instante exato', async () => {
  const rig = await hostingRig()
  try {
    await rig.source()
    await rig.source({ capability: 'single-player' })
    await rig.source({ startsAt: '2027-03-01T00:00:00Z', endsAt: '2027-04-01T00:00:00Z' })
    const before = await rig.repository.resolve(
      rig.binding,
      () => new Date('2027-01-31T23:59:59.999Z'),
    )
    const ended = await rig.repository.resolve(rig.binding, () => new Date('2027-02-01T00:00:00Z'))
    expect(before.multiplayer.allowed).toBe(true)
    expect(ended.multiplayer).toMatchObject({
      allowed: false,
      reason: 'ACCESS_ENDED',
      effectiveEnd: '2027-02-01T00:00:00.000Z',
    })
    expect(ended.individual.allowed).toBe(true)
    const sleeping = await rig.repository.resolve(
      rig.binding,
      () => new Date('2028-02-01T00:00:00Z'),
    )
    expect(sleeping.individual.allowed).toBe(false)
    expect(sleeping.multiplayer.rightsEpoch).toBe(before.multiplayer.rightsEpoch)
    expect((await rig.events()).length).toBe(1)
    const [stored] =
      await rig.sql`select single_player_allowed,multiplayer_allowed from members.studio_hosting_projection where profile_id=${rig.binding.profileId}`
    expect(stored).toEqual({ single_player_allowed: false, multiplayer_allowed: false })
  } finally {
    await rig.dispose()
  }
}, 60000)

test('fontes independentes sobrevivem à revogação e snapshot novo substitui versões antigas', async () => {
  const rig = await hostingRig()
  try {
    const subscription = await rig.source({ kind: 'subscription', endsAt: '2027-04-01T00:00:00Z' })
    await rig.source({ kind: 'institution', endsAt: '2027-05-01T00:00:00Z' })
    const original = await rig.repository.resolve(
      rig.binding,
      () => new Date('2027-02-01T00:00:00Z'),
    )
    await rig.source({
      id: subscription.sourceId,
      kind: 'subscription',
      version: 2,
      endsAt: '2027-04-01T00:00:00Z',
      revokedAt: '2027-02-01T00:00:00Z',
    })
    const revoked = await rig.repository.resolve(
      rig.binding,
      () => new Date('2027-02-01T00:00:00Z'),
    )
    expect(revoked.multiplayer).toMatchObject({
      allowed: true,
      effectiveEnd: '2027-05-01T00:00:00.000Z',
      rightsEpoch: original.multiplayer.rightsEpoch + 1,
    })
    const [institution] =
      await rig.sql`select source_id from members.studio_hosting_intervals where profile_id=${rig.binding.profileId} and source_kind='institution'`
    await rig.source({
      id: institution!.source_id,
      kind: 'institution',
      version: 2,
      endsAt: '2027-05-01T00:00:00Z',
      revokedAt: '2027-02-01T00:00:00Z',
    })
    expect(
      (await rig.repository.resolve(rig.binding, () => new Date('2027-02-01T00:00:00Z')))
        .multiplayer.allowed,
    ).toBe(false)
    expect((await rig.events()).length).toBe(3)
  } finally {
    await rig.dispose()
  }
}, 60000)

test('revogação conhecida vale em T, período ilimitado explícito não vence antes e renovação reativa a publicação', async () => {
  const rig = await hostingRig()
  try {
    const source = await rig.source({
      kind: 'subscription',
      endsAt: null,
      revokedAt: '2027-02-01T00:00:05Z',
    })
    const before = await rig.repository.resolve(rig.binding, () => new Date('2027-02-01T00:00:04Z'))
    expect(before.multiplayer).toMatchObject({
      allowed: true,
      recheckAt: '2027-02-01T00:00:05.000Z',
    })
    expect(
      (await rig.repository.resolve(rig.binding, () => new Date('2027-02-01T00:00:05Z')))
        .multiplayer.allowed,
    ).toBe(false)
    await rig.source({
      id: source.sourceId,
      kind: 'subscription',
      version: 2,
      startsAt: '2027-02-01T00:00:06Z',
      endsAt: '2027-08-01T00:00:00Z',
    })
    const renewed = await rig.repository.resolve(
      rig.binding,
      () => new Date('2027-02-01T00:00:06Z'),
    )
    expect(renewed.multiplayer).toMatchObject({
      allowed: true,
      binding: { publicationId: rig.binding.publicationId },
      rightsEpoch: before.multiplayer.rightsEpoch + 1,
    })
  } finally {
    await rig.dispose()
  }
}, 60000)

test('exclusão é terminal e não concede graça individual nem quando há intervalo ilimitado', async () => {
  const rig = await hostingRig()
  try {
    await rig.source({ endsAt: null })
    await rig.source({ endsAt: null, capability: 'single-player' })
    const before = await rig.repository.resolve(rig.binding, () => new Date('2027-02-01T00:00:00Z'))
    await rig.sql`insert into members.account_deletion_fences(account_id,created_at) values (${rig.binding.accountId},'2027-02-01T00:00:01Z')`
    const fenced = await rig.repository.resolve(rig.binding, () => new Date('2027-02-01T00:00:02Z'))
    expect(fenced.individual.allowed).toBe(false)
    expect(fenced.multiplayer.allowed).toBe(false)
    expect(fenced.multiplayer.rightsEpoch).toBe(before.multiplayer.rightsEpoch + 1)
    // Even accidental removal of the external fence cannot resurrect this saved deletion fence.
    await rig.sql`delete from members.account_deletion_fences where account_id=${rig.binding.accountId}`
    expect(
      (await rig.repository.resolve(rig.binding, () => new Date('2027-02-01T00:00:03Z'))).individual
        .allowed,
    ).toBe(false)
  } finally {
    await rig.dispose()
  }
}, 60000)

test('concorrência conserva uma época/evento e falha de outbox não deixa projeção parcial', async () => {
  const rig = await hostingRig()
  let trigger = false
  try {
    await rig.source()
    await rig.sql.unsafe(
      `create function members.mp_policy_outbox_fault() returns trigger language plpgsql as $$ begin if new.aggregate_id='${rig.binding.profileId}'::uuid then raise exception 'injected test fault' using errcode='23514',constraint='mp_policy_outbox_fault'; end if; return new; end; $$`,
    )
    await rig.sql`create trigger mp_policy_outbox_fault before insert on members.hosting_outbox for each row execute function members.mp_policy_outbox_fault()`
    trigger = true
    expect(
      await sqlRejection(
        rig.repository.resolve(rig.binding, () => new Date('2027-01-02T00:00:00Z')),
      ),
    ).toMatchObject({ code: '23514', constraint: 'mp_policy_outbox_fault' })
    const [row] =
      await rig.sql`select count(*)::int as count from members.studio_hosting_projection where profile_id=${rig.binding.profileId}`
    expect(row?.count).toBe(0)
    await rig.sql`drop trigger mp_policy_outbox_fault on members.hosting_outbox`
    trigger = false
    await rig.sql`drop function members.mp_policy_outbox_fault()`
    const decisions = await Promise.all([
      rig.repository.resolve(rig.binding, () => new Date('2027-01-02T00:00:00Z')),
      rig.repository.resolve(rig.binding, () => new Date('2027-01-02T00:00:00Z')),
    ])
    expect(decisions[0]).toEqual(decisions[1])
    expect(decisions[0]?.multiplayer.rightsEpoch).toBe(1)
    expect((await rig.events()).length).toBe(1)
  } finally {
    if (trigger) {
      await rig.sql`drop trigger mp_policy_outbox_fault on members.hosting_outbox`
      await rig.sql`drop function members.mp_policy_outbox_fault()`
    }
    await rig.dispose()
  }
}, 60000)

test('o relógio é lido depois da espera pelo lock e não conserva uma autorização anterior a T', async () => {
  const rig = await hostingRig()
  let release = () => {},
    ready = () => {}
  const released = new Promise<void>((resolve) => {
      release = resolve
    }),
    locked = new Promise<void>((resolve) => {
      ready = resolve
    })
  let transaction: Promise<unknown> | undefined
  try {
    await rig.source()
    transaction = rig.sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${`members-account:${rig.binding.accountId}`},0))`
      ready()
      await released
    })
    await locked
    let now = '2027-01-31T23:59:59.999Z',
      clockReads = 0
    const pending = rig.repository.resolve(rig.binding, () => {
      clockReads++
      return new Date(now)
    })
    const deadline = Date.now() + 1000
    for (;;) {
      const [waiting] =
        await rig.sql`select count(*)::int as count from pg_locks l join pg_stat_activity a on a.pid=l.pid where a.datname=current_database() and l.locktype='advisory' and not l.granted`
      if (waiting?.count > 0) break
      if (Date.now() > deadline) throw new Error('A resolução não aguardou o lock esperado.')
      await Bun.sleep(10)
    }
    expect(clockReads).toBe(0)
    now = '2027-02-01T00:00:00Z'
    release()
    expect((await pending).multiplayer.allowed).toBe(false)
    expect(clockReads).toBe(1)
  } finally {
    release()
    await transaction
    await rig.dispose()
  }
}, 60000)

test('uma réplica antiga não sobrescreve projeção de política futura', async () => {
  const rig = await hostingRig()
  try {
    await rig.source()
    await rig.repository.resolve(rig.binding, () => new Date('2027-01-02T00:00:00Z'))
    await rig.sql`update members.studio_hosting_projection set policy_version=2 where profile_id=${rig.binding.profileId}`
    let failure: unknown
    try {
      await rig.repository.resolve(rig.binding, () => new Date('2027-01-02T00:00:01Z'))
    } catch (error) {
      failure = error
    }
    expect(failure).toBeInstanceOf(Error)
    const [stored] =
      await rig.sql`select policy_version,rights_epoch from members.studio_hosting_projection where profile_id=${rig.binding.profileId}`
    expect(stored).toEqual({ policy_version: '2', rights_epoch: '1' })
    expect((await rig.events()).length).toBe(1)
  } finally {
    await rig.dispose()
  }
}, 60000)
