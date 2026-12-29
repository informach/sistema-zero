import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  PALETTE_LIBRARY_ITEM_ID,
  PALETTE_LIBRARY_KIND,
} from '../../src/domain/creations/palette-library'
import { DrizzleCreationsRepository } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { prepareTestDatabase } from './test-database'

/**
 * O índice "guardado na sua conta" contra Postgres real: a reserva sob advisory lock
 * (a primeira reserva de um item novo não tem linha para o `for update`), a quota
 * dentro da transação, o commit condicionado à revisão RESERVADA que PROMOVE os
 * `pending_*`, o contador monotônico, a idempotência, a lixeira lógica e o `usage`
 * agregado — os SQLs que o fake reimplementa em JS.
 */

const testDatabaseUrl = await prepareTestDatabase()
if (!testDatabaseUrl) {
  console.warn('[tests/db] Postgres indisponível (porta 5433?) — criações PULADO.')
}

const LIMITS = { maxItemBytes: 40 * 1024 * 1024, maxTotalBytes: 1000, maxItemsPerTool: 3 }

describe.skipIf(!testDatabaseUrl)('índice das criações (Postgres real)', () => {
  let conn: DbConnection
  let repo: DrizzleCreationsRepository
  const perfil = randomUUID()
  const conta = randomUUID()
  const now = new Date('2026-08-18T12:00:00.000Z')

  beforeAll(async () => {
    conn = createDbConnection(testDatabaseUrl as string)
    await conn.sql`create schema if not exists members`
    await conn.sql.unsafe(`do $$ begin
      if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
                     where t.typname = 'creation_tool' and n.nspname = 'members') then
        create type members.creation_tool as enum ('studio', 'pinta', 'molda');
      end if;
    end $$;`)
    // O banco de tests/db é compartilhado e o enum pode ter nascido antes do `molda` (0072):
    // o mesmo `ADD VALUE IF NOT EXISTS` da migration, fora de transação (exigência do Postgres).
    await conn.sql.unsafe(`alter type members.creation_tool add value if not exists 'molda'`)
    await conn.sql.unsafe(`alter type members.creation_tool add value if not exists 'sonora'`)
    // Os rascunhos da fase (0100), pelo mesmo motivo.
    await conn.sql.unsafe(
      `alter type members.creation_tool add value if not exists 'lesson-studio'`,
    )
    await conn.sql.unsafe(`alter type members.creation_tool add value if not exists 'lesson-pinta'`)
    // O mesmo DDL da migration 0067. ⚠️ Recria do zero: o banco de tests/db é compartilhado
    // e a `user-data-purge.test.ts` cria esta MESMA tabela com um DDL mínimo (sem as
    // colunas `pending_*`); com `if not exists` o primeiro a rodar venceria e este teste
    // quebraria por ORDEM de arquivos, não por lógica.
    await conn.sql.unsafe(`drop table if exists members.creations cascade`)
    await conn.sql.unsafe(`create table members.creations (
      id uuid primary key,
      user_id uuid not null,
      account_id uuid not null,
      tool members.creation_tool not null,
      item_id varchar(64) not null,
      name varchar(120) not null,
      kind varchar(40) not null,
      item_updated_at timestamptz not null,
      revision integer not null default 0,
      format_version integer not null default 1,
      last_reserved_revision integer not null default 0,
      pending_revision integer,
      pending_format_version integer,
      pending_bytes integer,
      pending_name varchar(120),
      pending_kind varchar(40),
      pending_item_updated_at timestamptz,
      pending_thumb text,
      parts jsonb not null default '[]'::jsonb,
      pending_parts jsonb,
      content_fingerprint varchar(70),
      pending_content_fingerprint varchar(70),
      -- O conteúdo pedagógico pendente da revisão (members 0324, perfis pedagógicos).
      pending_pedagogical_content jsonb,
      bytes integer not null default 0,
      storage_ref text,
      thumb text,
      deleted_at timestamptz,
      created_at timestamptz not null,
      synced_at timestamptz not null
    )`)
    await conn.sql.unsafe(
      `create unique index creations_user_tool_item_uq on members.creations (user_id, tool, item_id)`,
    )
    await conn.sql.unsafe(
      `create index creations_user_tool_idx on members.creations (user_id, tool, deleted_at)`,
    )
    await conn.sql`insert into members.creations (id, user_id, account_id, tool, item_id, name, kind, item_updated_at, revision, storage_ref, created_at, synced_at)
      values (${randomUUID()}, ${conta}, ${conta}, 'pinta', 'legacy-preserved', 'Legado', 'drawing', ${now.toISOString()}, 1, 'creations/legacy/original.gz', ${now.toISOString()}, ${now.toISOString()})`
    const migration = await Bun.file(
      new URL(
        '../../src/infrastructure/persistence/drizzle/migrations/0130_oval_trish_tilby.sql',
        import.meta.url,
      ),
    ).text()
    await conn.sql.begin(async (tx) => {
      for (const statement of migration.split('--> statement-breakpoint')) {
        if (statement.trim()) await tx.unsafe(statement)
      }
    })
    // O mesmo índice parcial da migration 0069 (quota por perfil em index-only scan).
    await conn.sql.unsafe(
      `create index creations_usage_idx on members.creations (user_id, tool, bytes) where deleted_at is null and storage_ref is not null`,
    )
    await conn.sql.unsafe(`create table if not exists members.account_deletion_fences (
      account_id uuid primary key,
      created_at timestamptz not null
    )`)
    await conn.sql.unsafe('drop table if exists members.creation_inventory_floors')
    await conn.sql.unsafe('drop table if exists members.pinta_causal_units')
    await conn.sql.unsafe('drop function if exists members.pinta_graph_individual_write()')
    await conn.sql.unsafe('drop function if exists members.pinta_palette_write_fence()')
    await conn.sql.unsafe('drop function if exists members.pinta_palette_generation_fence()')
    // 0174/0175 criam tabelas e funções sem `if not exists`; o banco de tests/db é compartilhado.
    await conn.sql.unsafe('drop table if exists members.studio_sealed_heads')
    await conn.sql.unsafe('drop table if exists members.studio_sealed_objects')
    await conn.sql.unsafe('drop function if exists members.studio_sealed_creation_fence()')
    await conn.sql.unsafe('drop function if exists members.studio_sealed_head_fence()')
    for (const name of [
      '0166_pinta_inventory_floor',
      '0167_backfill_pinta_inventory_floor',
      '0168_pinta_causal_units',
      '0170_pinta_causal_writer_fence',
      '0171_pinta_palette_write_authority',
      '0172_pinta_palette_write_fence',
      '0173_studio_sealed_readers',
      '0174_studio_sealed_writer',
      '0175_studio_sealed_writer_fence',
    ]) {
      const migration = await Bun.file(
        new URL(
          `../../src/infrastructure/persistence/drizzle/migrations/${name}.sql`,
          import.meta.url,
        ),
      ).text()
      for (const statement of migration.split('--> statement-breakpoint'))
        if (statement.trim()) await conn.sql.unsafe(statement)
    }
    // 0284: o marcador permanente de origem que o gravador V1 lê antes de tocar as tabelas
    // cercadas (`assertLegacyCreationProfileOrigin`). Só o CREATE TABLE da migration: a FK
    // aponta para `canonical_learner_profiles`, que este schema esparso não monta, e nenhum
    // perfil daqui é institucional (a cerca inteira é provada em school-legacy-creation-fence).
    await conn.sql.unsafe('drop table if exists members.creation_profile_origins cascade')
    const [origins] = (
      await Bun.file(
        new URL(
          '../../src/infrastructure/persistence/drizzle/migrations/0284_school_storage_origin.sql',
          import.meta.url,
        ),
      ).text()
    ).split('--> statement-breakpoint')
    if (!origins?.includes('CREATE TABLE "members"."creation_profile_origins"'))
      throw new Error('A 0284 mudou: ajuste o marcador de origem desta fixture.')
    await conn.sql.unsafe(origins)
    // Virada, lote V8: o gravador V1 lê a linha de controle da fonte antes de gravar
    // (`refuseLegacyCreationWriteWhenCanonical`). Só a tabela da 0218 (a FK aponta para
    // `creation_source_operations`, que este schema esparso não monta) com a linha `legacy` da 0219.
    await conn.sql.unsafe('drop table if exists members.creation_source_controls cascade')
    await conn.sql.unsafe(`create table members.creation_source_controls (
      id text primary key not null,
      mode text default 'legacy' not null,
      version integer default 0 not null,
      operation_id uuid
    )`)
    await conn.sql.unsafe(
      "insert into members.creation_source_controls (id, mode, version, operation_id) values ('creations', 'legacy', 0, null)",
    )
    // 0324: o conteúdo pedagógico pendente da reserva (perfis pedagógicos no Admin). Só a coluna
    // da `creations`: o resto da migration é de tabelas que este schema esparso não monta.
    await conn.sql.unsafe(
      'alter table members.creations add column if not exists pending_pedagogical_content jsonb',
    )
    repo = new DrizzleCreationsRepository(conn.db)
  })

  afterAll(async () => {
    await conn?.sql.end({ timeout: 5 })
  })

  const base = {
    userId: perfil,
    accountId: conta,
    tool: 'studio' as const,
    formatVersion: 2,
    verifiedFormatVersion: 2,
    itemId: 'proj-1',
    name: 'Nave',
    kind: 'classic',
    itemUpdatedAt: now,
    bytes: 100,
    thumb: null,
    now,
    limits: LIMITS,
  }

  test('Sonora mantém a revisão da conta diante de um envio atrasado', async () => {
    const input = {
      ...base,
      userId: randomUUID(),
      accountId: randomUUID(),
      tool: 'sonora' as const,
      itemId: 'cancao',
      kind: 'sonora-faisca',
      formatVersion: 1,
      baseRevision: 0,
    }
    const ticket = await repo.reserveUpload(input)
    if (!ticket.ok) throw Error('Reserva recusada')
    expect(
      await repo.commit({ ...input, revision: ticket.revision, storageRef: 'som' }),
    ).toMatchObject({ ok: true })
    expect(await repo.reserveUpload(input)).toMatchObject({ reason: 'stale-base' })
    expect((await repo.get(input.userId, 'sonora', input.itemId))?.revision).toBe(ticket.revision)
  })
  test('backfill escolhe o maior formato histórico confirmado ou pendente e preserva o piso existente', async () => {
    const userId = randomUUID(),
      accountId = randomUUID()
    const insert = async (
      item: string,
      format: number,
      kind: string,
      pendingVersion: number,
      pendingKind: string,
    ) => {
      await conn.sql`insert into members.creations(id,user_id,account_id,audience,tool,item_id,name,kind,item_updated_at,revision,format_version,pending_revision,last_reserved_revision,pending_format_version,pending_kind,pending_bytes,pending_name,pending_item_updated_at,created_at,synced_at,deleted_at)
        values(${randomUUID()},${userId},${accountId},'kids','pinta',${item},'test',${kind},now(),1,${format},2,2,${pendingVersion},${pendingKind},10,'pending',now(),now(),now(),now())`
    }
    await insert('a', 8, 'tilemap', 1, 'sprite')
    await insert('b', 1, 'sprite', 99, 'map-set')
    await insert('c', 200, 'sprite', 251, 'sprite')
    const sql = await Bun.file(
      new URL(
        '../../src/infrastructure/persistence/drizzle/migrations/0167_backfill_pinta_inventory_floor.sql',
        import.meta.url,
      ),
    ).text()
    await conn.sql.unsafe(sql)
    const get = async () =>
      (
        await conn.sql`select required_version from members.creation_inventory_floors where user_id=${userId}`
      )[0]!.required_version
    expect(await get()).toBe(99)
    await conn.sql`delete from members.creations where user_id=${userId} and item_id='b'`
    await conn.sql.unsafe(sql)
    expect(await get()).toBe(99)
  })
  test.each([
    7, 99,
  ])('a reserva de um mapa %i protege os outros IDs, inclusive tickets que já fizeram PUT', async (version) => {
    const userId = randomUUID(),
      accountId = randomUUID()
    const input = {
      ...base,
      userId,
      accountId,
      tool: 'pinta' as const,
      itemId: 'sheet',
      kind: 'tileset',
      formatVersion: 6,
    }
    const ticket = await repo.reserveUpload(input)
    if (!ticket.ok) throw Error('Reserva inicial recusada')
    const commit = { ...input, revision: ticket.revision, storageRef: 'original' }
    expect(await repo.commit(commit)).toMatchObject({ ok: true, alreadyCommitted: false })
    const pending = await repo.reserveUpload({
      ...input,
      baseRevision: 1,
      ...(version === 99 ? { maxReadFormatVersion: 7 } : {}),
    })
    if (!pending.ok) throw Error('Reserva da folha recusada')
    expect(
      await repo.reserveUpload({
        ...input,
        itemId: 'map',
        kind: 'tilemap',
        formatVersion: version,
        baseRevision: 3,
      }),
    ).toMatchObject({ reason: 'stale-base' })
    expect(
      await repo.reserveUpload({ ...input, itemId: 'brush', kind: 'sprite', formatVersion: 1 }),
    ).toMatchObject({ ok: true })
    // No upload or commit of the map. A restarted repository must already see its barrier.
    const map = await repo.reserveUpload({
      ...input,
      itemId: 'map',
      kind: 'tilemap',
      formatVersion: version,
      baseRevision: 0,
    })
    expect(map).toMatchObject({ ok: true, revision: 1 })
    const reopened = new DrizzleCreationsRepository(conn.db)
    const denied = { ok: false, reason: 'client-outdated', requiredVersion: version } as const
    expect(
      await reopened.reserveUpload({
        ...input,
        itemId: 'brush',
        kind: 'sprite',
        formatVersion: 1,
        ...(version === 99 ? { maxReadFormatVersion: 7 } : {}),
      }),
    ).toEqual(denied)
    expect(
      await reopened.commit({ ...commit, revision: pending.revision, storageRef: 'orphan' }),
    ).toEqual(denied)
    expect(await reopened.commit(commit)).toMatchObject({ ok: true, alreadyCommitted: true })
    expect(await reopened.get(userId, 'pinta', 'sheet')).toMatchObject({
      storageRef: 'original',
      revision: 1,
      pending: null,
    })
    expect(
      await reopened.softDelete(userId, 'pinta', 'sheet', 1, now, version === 99 ? 7 : 6),
    ).toEqual(denied)
    if (version === 7) {
      expect(
        await reopened.reserveUpload({
          ...input,
          itemId: 'brush',
          kind: 'sprite',
          formatVersion: 1,
          maxReadFormatVersion: 7,
        }),
      ).toMatchObject({ ok: true })
    }
    expect(await reopened.softDelete(userId, 'pinta', 'map', 0, now, version)).toMatchObject({
      ok: true,
    })
    await reopened.compactTombstones(new Date(now.getTime() + 1000), 50)
    expect(
      await reopened.reserveUpload({
        ...input,
        itemId: 'new-sprite',
        kind: 'sprite',
        formatVersion: 1,
      }),
    ).toEqual(denied)
    for (const [target, patch] of [
      [new DrizzleCreationsRepository(conn.db, 'adult'), {}],
      [repo, { userId: randomUUID() }],
      [repo, { userId: randomUUID(), accountId: randomUUID() }],
      [repo, { tool: 'studio' as const, formatVersion: 2 }],
    ] as const) {
      expect(await target.reserveUpload({ ...input, itemId: 'separate', ...patch })).toMatchObject({
        ok: true,
      })
    }
  })

  test('reserva substituída por serviço antigo não herda a capacidade da revisão anterior', async () => {
    const userId = randomUUID(),
      accountId = randomUUID()
    const input = {
      ...base,
      userId,
      accountId,
      tool: 'pinta' as const,
      itemId: 'sprite',
      kind: 'sprite',
      formatVersion: 1,
    }
    const modern = await repo.reserveUpload({ ...input, maxReadFormatVersion: 7 })
    expect(modern).toMatchObject({ ok: true, revision: 1 })
    expect(
      await repo.reserveUpload({ ...input, itemId: 'world', kind: 'tilemap', formatVersion: 7 }),
    ).toMatchObject({ inventoryFloor: 7 })
    // An older repository only knew the pre-migration pending columns.
    await conn.sql`update members.creations set pending_revision=2,last_reserved_revision=2 where user_id=${userId} and item_id='sprite'`
    expect(await repo.commit({ ...input, revision: 2, storageRef: 'old-ticket' })).toEqual({
      ok: false,
      reason: 'client-outdated',
      requiredVersion: 7,
    })
    expect(await repo.get(userId, 'pinta', 'sprite')).toMatchObject({
      revision: 0,
      storageRef: null,
      pending: null,
    })
  })
  test('commits racing a reservation cannot publish a stale dependency after the floor has been established', async () => {
    const userId = randomUUID(),
      accountId = randomUUID()
    const input = {
      ...base,
      userId,
      accountId,
      tool: 'pinta' as const,
      itemId: 'art',
      kind: 'sprite',
      formatVersion: 1,
    }
    const reserved = await repo.reserveUpload(input)
    if (!reserved.ok) throw Error('Reserva inicial recusada')
    // Hold the actual repository lock to queue the two independent transactions in this order.
    let release!: () => void, locked!: () => void
    const gate = new Promise<void>((r) => {
        release = r
      }),
      ready = new Promise<void>((r) => {
        locked = r
      })
    const held = conn.sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${userId}`},0))`
      locked()
      await gate
    })
    await ready
    async function waitForQueue(n: number) {
      for (let i = 0; i < 200; i++) {
        const [row] =
          await conn.sql`select count(*)::int as n from pg_locks waiter join pg_locks holder using(locktype,database,classid,objid,objsubid) where waiter.locktype='advisory' and not waiter.granted and holder.granted and holder.objid=(hashtextextended(${`creation-quota:${userId}`},0) & 4294967295)::oid`
        if (row!.n >= n) return
        await Bun.sleep(5)
      }
      throw Error('Transações não alcançaram o lock')
    }
    let blocked: Promise<unknown> | undefined, map: Promise<unknown> | undefined
    try {
      map = repo.reserveUpload({ ...input, itemId: 'map', kind: 'tilemap', formatVersion: 7 })
      await waitForQueue(1)
      blocked = repo.commit({ ...input, revision: reserved.revision, storageRef: 'uncommitted' })
      await waitForQueue(2)
    } finally {
      release()
      await held
    }
    expect(await map).toMatchObject({ ok: true })
    expect(await blocked).toEqual({ ok: false, reason: 'client-outdated', requiredVersion: 7 })
  })
  test('cerca de exclusão recusa reserva mesmo com credencial antiga', async () => {
    const fencedAccount = randomUUID()
    await conn.sql`
      insert into members.account_deletion_fences (account_id, created_at)
      values (${fencedAccount}, now())
      on conflict (account_id) do nothing`

    expect(
      await repo.reserveUpload({
        ...base,
        userId: randomUUID(),
        accountId: fencedAccount,
        itemId: 'depois-da-exclusao',
      }),
    ).toEqual({ ok: false, reason: 'account-deleting' })
  })
  const key = (rev: number) => `creations/${perfil}/studio/proj-1/${rev}.json.gz`
  test('migração conserva registro e chave legados como Kids, invisíveis no adulto', async () => {
    expect((await repo.get(conta, 'pinta', 'legacy-preserved'))?.storageRef).toBe(
      'creations/legacy/original.gz',
    )
    expect(
      await new DrizzleCreationsRepository(conn.db, 'adult').get(
        conta,
        'pinta',
        'legacy-preserved',
      ),
    ).toBeNull()
  })
  test('mesma conta e mesmo item mantêm versões, cotas e exclusões isoladas por público', async () => {
    const adult = new DrizzleCreationsRepository(conn.db, 'adult')
    const userId = randomUUID()
    const input = { ...base, userId, accountId: userId, itemId: 'same-item' }
    for (const repository of [repo, adult]) {
      const reserved = await repository.reserveUpload(input)
      if (!reserved.ok) throw new Error('Reserva recusada')
      expect(reserved.revision).toBe(1)
      expect(
        await repository.commit({
          userId,
          tool: input.tool,
          itemId: input.itemId,
          revision: 1,
          storageRef: `${repository.audience}/blob`,
          verifiedFormatVersion: 2,
          now,
          limits: LIMITS,
        }),
      ).toMatchObject({ ok: true })
    }
    expect((await repo.get(userId, input.tool, input.itemId))?.storageRef).toBe('kids/blob')
    expect((await adult.get(userId, input.tool, input.itemId))?.storageRef).toBe('adult/blob')
    expect((await repo.usage(userId)).totalBytes).toBe(100)
    expect((await adult.usage(userId)).totalBytes).toBe(100)
    await adult.softDelete(userId, input.tool, input.itemId, 1, now, 2)
    expect((await repo.get(userId, input.tool, input.itemId))?.deletedAt).toBeNull()
    expect((await adult.usage(userId)).totalBytes).toBe(0)
    expect((await repo.usage(userId)).totalBytes).toBe(100)
  })
  test('manifesto verificado precisa corresponder às partes reservadas dentro da transação', async () => {
    const input = {
      ...base,
      userId: randomUUID(),
      itemId: 'manifesto',
      bytes: 100,
      parts: [{ hash: 'a'.repeat(64), bytes: 30 }],
    }
    const reserved = await repo.reserveUpload(input)
    if (!reserved.ok) throw new Error('Reserva ausente')
    const before = await repo.get(input.userId, input.tool, input.itemId)
    const commit = {
      userId: input.userId,
      tool: input.tool,
      itemId: input.itemId,
      revision: reserved.revision,
      storageRef: 'manifesto',
      verifiedFormatVersion: 2,
      now,
      limits: LIMITS,
    }
    expect(await repo.commit({ ...commit, verifiedPartHashes: [] })).toEqual({
      ok: false,
      reason: 'manifest-mismatch',
    })
    expect(await repo.get(input.userId, input.tool, input.itemId)).toEqual(before)
    expect(
      await repo.commit({
        ...commit,
        verifiedPartHashes: ['a'.repeat(64)],
        uploadedParts: ['a'.repeat(64)],
      }),
    ).toMatchObject({ ok: true })
  })
  test('formato validado deve coincidir com a reserva sob lock, sem promover divergências', async () => {
    for (const [reservedVersion, verifiedVersion] of [
      [2, 3],
      [3, 2],
    ]) {
      const input = {
        ...base,
        userId: randomUUID(),
        itemId: `formato-${reservedVersion}`,
        formatVersion: reservedVersion,
      }
      const reserved = await repo.reserveUpload(input)
      if (!reserved.ok) throw new Error('Reserva recusada')
      const attempted = await repo.commit({
        ...input,
        revision: reserved.revision,
        storageRef: 'mismatched',
        verifiedPartHashes: [],
        verifiedFormatVersion: verifiedVersion,
      })
      expect(attempted).toEqual({ ok: false, reason: 'manifest-mismatch' })
      expect((await repo.get(input.userId, input.tool, input.itemId))?.revision).toBe(0)
      expect(
        await repo.commit({
          ...input,
          revision: reserved.revision,
          storageRef: 'matched',
          verifiedPartHashes: [],
          verifiedFormatVersion: reservedVersion,
        }),
      ).toMatchObject({ ok: true })
    }
  })
  test('o corte do Studio recusa formato antigo também dentro da transação', async () => {
    expect(await repo.reserveUpload({ ...base, userId: randomUUID(), formatVersion: 1 })).toEqual({
      ok: false,
      reason: 'client-outdated',
      requiredVersion: 2,
    })
  })

  test.each([
    2, 6,
  ])('delete confere capacidade contra formato %s confirmado e pendente sob lock', async (formatVersion) => {
    const input = {
      ...base,
      tool: 'pinta' as const,
      formatVersion: 1,
      userId: randomUUID(),
      itemId: 'delete-formato',
    }
    const first = await repo.reserveUpload(input)
    if (!first.ok) throw new Error('Expected initial reservation')
    await repo.commit({ ...input, revision: first.revision, storageRef: 'original' })
    const next = await repo.reserveUpload({ ...input, formatVersion })
    if (!next.ok) throw new Error('Expected future reservation')
    const before = await repo.get(input.userId, input.tool, input.itemId)
    for (const cap of formatVersion === 6 ? [undefined, 1, 4, 5] : [undefined, 1]) {
      expect(
        await repo.softDelete(input.userId, input.tool, input.itemId, first.revision, now, cap),
      ).toEqual({ ok: false, reason: 'client-outdated', requiredVersion: formatVersion })
      expect(await repo.get(input.userId, input.tool, input.itemId)).toEqual(before)
    }
    await repo.commit({ ...input, revision: next.revision, storageRef: 'future' })
    expect(
      await repo.softDelete(input.userId, input.tool, input.itemId, next.revision, now),
    ).toEqual({ ok: false, reason: 'client-outdated', requiredVersion: formatVersion })
    expect(
      await repo.softDelete(
        input.userId,
        input.tool,
        input.itemId,
        first.revision,
        now,
        formatVersion,
      ),
    ).toMatchObject({ ok: false, reason: 'stale-base' })
    expect(
      await repo.softDelete(
        input.userId,
        input.tool,
        input.itemId,
        next.revision,
        now,
        formatVersion,
      ),
    ).toMatchObject({ ok: true, deleted: true, storageRef: 'future' })
  })

  test.each([
    2, 6,
  ])('delete reavalia formato %s após atualização concorrente sob lock', async (formatVersion) => {
    const input = {
      ...base,
      tool: 'pinta' as const,
      formatVersion: 1,
      userId: randomUUID(),
      itemId: 'delete-lock',
    }
    const first = await repo.reserveUpload(input)
    if (!first.ok) throw new Error('Expected reservation')
    await repo.commit({ ...input, revision: first.revision, storageRef: 'original' })
    let release!: () => void
    let locked!: () => void
    const ready = new Promise<void>((resolve) => {
      locked = resolve
    })
    const barrier = new Promise<void>((resolve) => {
      release = resolve
    })
    const promoted = conn.sql.begin(async (sql) => {
      await sql`update members.creations set format_version = ${formatVersion} where user_id = ${input.userId} and item_id = ${input.itemId}`
      locked()
      await barrier
    })
    await ready
    const deleting = repo.softDelete(
      input.userId,
      input.tool,
      input.itemId,
      first.revision,
      now,
      formatVersion === 6 ? 4 : undefined,
    )
    release()
    await promoted
    expect(await deleting).toEqual({
      ok: false,
      reason: 'client-outdated',
      requiredVersion: formatVersion,
    })
    expect(await repo.get(input.userId, input.tool, input.itemId)).toMatchObject({
      formatVersion,
      storageRef: 'original',
      deletedAt: null,
    })
  })

  test('delete repetido cancela uma reserva compatível de restauro sem renovar a lápide', async () => {
    const input = {
      ...base,
      tool: 'pinta' as const,
      formatVersion: 1,
      userId: randomUUID(),
      itemId: 'delete-restauro',
    }
    const first = await repo.reserveUpload(input)
    if (!first.ok) throw new Error('Expected reservation')
    await repo.commit({ ...input, revision: first.revision, storageRef: 'original' })
    await repo.softDelete(input.userId, input.tool, input.itemId, first.revision, now)
    const pending = await repo.reserveUpload({ ...input, formatVersion: 2 })
    if (!pending.ok) throw new Error('Expected restoration reservation')
    expect(
      await repo.softDelete(input.userId, input.tool, input.itemId, first.revision, now),
    ).toEqual({ ok: false, reason: 'client-outdated', requiredVersion: 2 })
    const later = new Date(now.getTime() + 60_000)
    expect(
      await repo.softDelete(input.userId, input.tool, input.itemId, first.revision, later, 2),
    ).toMatchObject({ ok: true, deleted: false })
    expect(await repo.get(input.userId, input.tool, input.itemId)).toMatchObject({
      pending: null,
      deletedAt: now,
      storageRef: null,
      bytes: 0,
    })
    expect(
      await repo.commit({ ...input, revision: pending.revision, storageRef: 'late-restoration' }),
    ).toEqual({ ok: false })
  })

  test('formatos são monotônicos em reservas concorrentes e commits, inclusive reserva legada', async () => {
    const input = {
      ...base,
      tool: 'pinta' as const,
      formatVersion: 1,
      userId: randomUUID(),
      itemId: 'formatos',
    }
    const old = await repo.reserveUpload(input)
    expect(old.ok).toBe(true)
    const next = await repo.reserveUpload({ ...input, formatVersion: 2 })
    expect(next.ok).toBe(true)
    if (!old.ok || !next.ok) throw new Error('Reserva deveria ter sido aceita')
    const attempts = await Promise.all(Array.from({ length: 4 }, () => repo.reserveUpload(input)))
    for (const attempt of attempts) {
      expect(attempt).toEqual({ ok: false, reason: 'client-outdated', requiredVersion: 2 })
    }
    expect((await repo.get(input.userId, input.tool, input.itemId))?.formatVersion).toBe(1)
    expect(await repo.commit({ ...input, revision: old.revision, storageRef: 'old' })).toEqual({
      ok: false,
    })
    expect((await repo.commit({ ...input, revision: next.revision, storageRef: 'new' })).ok).toBe(
      true,
    )
    expect(
      (await repo.listPage(input.userId, input.tool, { limit: 10 })).items[0]?.formatVersion,
    ).toBe(2)
    // Simula uma reserva feita pelo backend anterior durante um deploy misto.
    await conn.sql`update members.creations set pending_revision = 3, pending_format_version = null,
      pending_bytes = 100, pending_name = 'velho', pending_kind = 'classic', pending_item_updated_at = ${now.toISOString()}
      where user_id = ${input.userId} and item_id = ${input.itemId}`
    expect(await repo.commit({ ...input, revision: 3, storageRef: 'legacy' })).toEqual({
      ok: false,
      reason: 'client-outdated',
      requiredVersion: 2,
    })
    const record = await repo.get(input.userId, input.tool, input.itemId)
    expect(record?.storageRef).toBe('new')
    expect(record?.formatVersion).toBe(2)
    expect(record?.pending).toBeNull()
  })

  // A página que vai embora no meio da subida (lote 1, item 9, 22/11/2026): a reserva fica
  // pendurada, sem commit. A página seguinte reserva com a MESMA base (a marca não avançou): a base
  // é conferida com a revisão confirmada, então passa, e a reserva nova troca a pendurada.
  test('a reserva pendurada de uma página que morreu é trocada pela próxima com a mesma base', async () => {
    const dono = { ...base, userId: randomUUID(), accountId: randomUUID(), itemId: 'jogo-que-caiu' }
    expect(await repo.reserveUpload(dono)).toEqual({ ok: true, revision: 1, missingParts: [] })
    expect((await repo.commit({ ...dono, revision: 1, storageRef: 'caiu/1' })).ok).toBe(true)

    // Página 1: reserva com a base 1 e morre antes do commit.
    expect(await repo.reserveUpload({ ...dono, bytes: 120, baseRevision: 1 })).toEqual({
      ok: true,
      revision: 2,
      missingParts: [],
    })
    // Página 2: a mesma base passa e a reserva ganha número (e chave no armazenamento) novos.
    expect(await repo.reserveUpload({ ...dono, bytes: 130, baseRevision: 1 })).toEqual({
      ok: true,
      revision: 3,
      missingParts: [],
    })
    // Um PUT velho da página 1 que chegasse tarde não confirma por cima da reserva nova.
    expect(await repo.commit({ ...dono, revision: 2, storageRef: 'caiu/2' })).toEqual({
      ok: false,
    })
    expect(await repo.commit({ ...dono, revision: 3, storageRef: 'caiu/3' })).toEqual({
      ok: true,
      alreadyCommitted: false,
      previousStorageRef: 'caiu/1',
      releasedPartRefs: [],
    })
    const [listado] = await repo.list(dono.userId, 'studio')
    expect(listado?.revision).toBe(3)
    expect(listado?.bytes).toBe(130)
    // A próxima edição já parte da revisão 3.
    expect((await repo.reserveUpload({ ...dono, baseRevision: 3 })).ok).toBe(true)
    expect(await repo.reserveUpload({ ...dono, baseRevision: 1 })).toEqual({
      ok: false,
      reason: 'stale-base',
      currentRevision: 3,
    })
  })

  test('reserva → commit promove os pendentes; commit errado recusado; lixeira; contador nunca volta; idempotência', async () => {
    const first = await repo.reserveUpload(base)
    expect(first).toEqual({ ok: true, revision: 1, missingParts: [] })
    // Reserva sem commit: fora da lista, fora do usage.
    expect(await repo.list(perfil, 'studio')).toHaveLength(0)
    expect((await repo.usage(perfil)).countByTool.studio).toBe(0)

    expect(
      await repo.commit({ ...base, verifiedFormatVersion: 2, revision: 7, storageRef: 'x' }),
    ).toEqual({ ok: false })
    expect(
      await repo.commit({ ...base, verifiedFormatVersion: 2, revision: 1, storageRef: key(1) }),
    ).toEqual({
      ok: true,
      alreadyCommitted: false,
      previousStorageRef: null,
      releasedPartRefs: [],
    })
    const listed = await repo.list(perfil, 'studio')
    expect(listed).toHaveLength(1)
    expect(listed[0]?.revision).toBe(1)
    expect(listed[0]?.bytes).toBe(100)

    // Revisão-base: quem conhece a 1 passa; base vencida (0, "nunca vi") ou futura é recusada
    // com a corrente; sem `baseRevision` não há conferência.
    expect(await repo.reserveUpload({ ...base, baseRevision: 0 })).toEqual({
      ok: false,
      reason: 'stale-base',
      currentRevision: 1,
    })
    // Reenvio: a reserva NÃO muda o que a lista mostra; o commit promove tudo.
    const later = new Date('2026-08-18T13:00:00.000Z')
    const second = await repo.reserveUpload({
      ...base,
      name: 'Nave 2',
      bytes: 250,
      itemUpdatedAt: later,
      baseRevision: 1,
    })
    expect(second).toEqual({ ok: true, revision: 2, missingParts: [] })
    const beforeCommit = (await repo.list(perfil, 'studio'))[0]
    expect(beforeCommit?.name).toBe('Nave')
    expect(beforeCommit?.bytes).toBe(100)
    expect(beforeCommit?.itemUpdatedAt.toISOString()).toBe(now.toISOString())
    // Um commit(1) repetido com a reserva 2 em voo é IDEMPOTENTE (1 já é a corrente): 200 sem
    // mexer em nada — nunca 409, senão o BFF apagaria o blob vivo como "recusado".
    expect(
      await repo.commit({ ...base, verifiedFormatVersion: 2, revision: 1, storageRef: key(1) }),
    ).toEqual({
      ok: true,
      alreadyCommitted: true,
      previousStorageRef: null,
      releasedPartRefs: [],
    })
    expect((await repo.list(perfil, 'studio'))[0]?.name).toBe('Nave')
    // O commit certo devolve a chave anterior para o BFF apagar.
    expect(
      await repo.commit({ ...base, verifiedFormatVersion: 2, revision: 2, storageRef: key(2) }),
    ).toEqual({
      ok: true,
      alreadyCommitted: false,
      previousStorageRef: key(1),
      releasedPartRefs: [],
    })
    const afterCommit = (await repo.list(perfil, 'studio'))[0]
    expect(afterCommit?.name).toBe('Nave 2')
    expect(afterCommit?.bytes).toBe(250)
    expect(afterCommit?.itemUpdatedAt.toISOString()).toBe(later.toISOString())
    const usage = await repo.usage(perfil)
    expect(usage.totalBytes).toBe(250)
    expect(usage.countByTool.studio).toBe(1)
    // Idempotente: confirmar de novo a corrente é ok, sem chave anterior.
    expect(
      await repo.commit({ ...base, verifiedFormatVersion: 2, revision: 2, storageRef: key(2) }),
    ).toEqual({
      ok: true,
      alreadyCommitted: true,
      previousStorageRef: null,
      releasedPartRefs: [],
    })

    // Duas reservas em voo → revisões diferentes; só a última confirma. E a revisão CORRENTE
    // (2) continua idempotente mesmo com as reservas em voo (o BFF apaga chaves "recusadas").
    const a = await repo.reserveUpload({ ...base, bytes: 10 })
    const b = await repo.reserveUpload({ ...base, bytes: 20 })
    expect(a).toEqual({ ok: true, revision: 3, missingParts: [] })
    expect(b).toEqual({ ok: true, revision: 4, missingParts: [] })
    expect(
      await repo.commit({ ...base, verifiedFormatVersion: 2, revision: 2, storageRef: key(2) }),
    ).toEqual({
      ok: true,
      alreadyCommitted: true,
      previousStorageRef: null,
      releasedPartRefs: [],
    })
    expect(
      await repo.commit({ ...base, verifiedFormatVersion: 2, revision: 3, storageRef: key(3) }),
    ).toEqual({ ok: false })
    expect(
      (await repo.commit({ ...base, verifiedFormatVersion: 2, revision: 4, storageRef: key(4) }))
        .ok,
    ).toBe(true)

    // Outro dono não enxerga.
    expect(await repo.list(randomUUID(), 'studio')).toHaveLength(0)

    // Lixeira lógica + idempotência; a reserva NÃO ressuscita, o commit sim; o contador segue.
    // A lixeira SOLTA o blob (devolve a chave para o BFF apagar) e zera `storage_ref`.
    expect(await repo.softDelete(perfil, 'studio', 'proj-1', 4, now, 2)).toEqual({
      ok: true,
      deleted: true,
      storageRef: key(4),
      partRefs: [],
      revision: 4,
    })
    expect(await repo.softDelete(perfil, 'studio', 'proj-1', 4, now, 2)).toEqual({
      ok: true,
      deleted: false,
      storageRef: null,
      partRefs: [],
      revision: 4,
    })
    expect((await repo.get(perfil, 'studio', 'proj-1'))?.storageRef).toBeNull()
    expect(await repo.list(perfil, 'studio')).toEqual([
      expect.objectContaining({ itemId: 'proj-1', revision: 4, deletedAt: now }),
    ])
    expect((await repo.usage(perfil)).totalBytes).toBe(0)
    const fifth = await repo.reserveUpload({ ...base, bytes: 10 })
    expect(fifth).toEqual({ ok: true, revision: 5, missingParts: [] })
    expect((await repo.get(perfil, 'studio', 'proj-1'))?.deletedAt).not.toBeNull()
    expect((await repo.commit({ ...base, revision: 5, storageRef: key(5) })).ok).toBe(true)
    expect((await repo.get(perfil, 'studio', 'proj-1'))?.deletedAt).toBeNull()
    const restored = await repo.list(perfil, 'studio')
    expect(restored).toHaveLength(1)
    expect(restored[0]).not.toHaveProperty('deletedAt')
  })

  test('quota dentro da transação: total de bytes e itens por ferramenta; reservas concorrentes de item NOVO não dão 500', async () => {
    const dono = randomUUID()
    const item = (itemId: string, bytes: number) => ({
      ...base,
      userId: dono,
      itemId,
      bytes,
    })
    // 3 itens de 300 = 900 ≤ 1000; o 4º estoura o teto de itens (3).
    for (const id of ['a', 'b', 'c']) {
      const r = await repo.reserveUpload(item(id, 300))
      expect(r.ok).toBe(true)
      if (r.ok) {
        expect(
          (
            await repo.commit({
              ...item(id, 300),
              revision: r.revision,
              storageRef: `k/${id}/${r.revision}`,
            })
          ).ok,
        ).toBe(true)
      }
    }
    expect(await repo.reserveUpload(item('d', 1))).toEqual({ ok: false, reason: 'items-per-tool' })
    // Reenviar `a` com 400: 900 − 300 + 400 = 1000 cabe; com 401 não.
    expect(await repo.reserveUpload(item('a', 401))).toEqual({ ok: false, reason: 'total-bytes' })
    const a400 = await repo.reserveUpload(item('a', 400))
    expect(a400.ok).toBe(true)
    // Quota no COMMIT: `b` reserva 400 também (cabe sozinha: 900 − 300 + 400); depois de `a`
    // commitar 400 (total 1000), o commit de `b` estoura → recusa E mata a reserva de `b`.
    const b400 = await repo.reserveUpload(item('b', 400))
    expect(b400.ok).toBe(true)
    if (a400.ok) {
      expect(
        (await repo.commit({ ...item('a', 400), revision: a400.revision, storageRef: 'k/a/x' })).ok,
      ).toBe(true)
    }
    if (b400.ok) {
      expect(
        await repo.commit({ ...item('b', 400), revision: b400.revision, storageRef: 'k/b/x' }),
      ).toEqual({ ok: false, reason: 'total-bytes' })
      expect((await repo.get(dono, 'studio', 'b'))?.pending).toBeNull()
      // Sem reserva, o mesmo commit vira mismatch (o cliente reserva de novo).
      expect(
        await repo.commit({ ...item('b', 400), revision: b400.revision, storageRef: 'k/b/x' }),
      ).toEqual({ ok: false })
    }

    // Três reservas CONCORRENTES de um item que ainda não existe (duas abas reconciliando o
    // mesmo desenho só-local): o advisory lock serializa — uma linha só, três revisões, sem
    // violar a unique (antes: 23505 → 500 + Sentry).
    const outro = randomUUID()
    const concurrent = () => repo.reserveUpload({ ...base, userId: outro, itemId: 'zz', bytes: 1 })
    const results = await Promise.all([concurrent(), concurrent(), concurrent()])
    expect(results.every((r) => r.ok)).toBe(true)
    expect(results.map((r) => (r.ok ? r.revision : -1)).sort()).toEqual([1, 2, 3])
    expect((await repo.get(outro, 'studio', 'zz'))?.lastReservedRevision).toBe(3)

    // Dois itens diferentes reservaram antes de qualquer commit. Os commits
    // concorrentes são serializados pela quota do PERFIL: só um dos 60 bytes
    // cabe no teto de 100, independentemente de quem chegar primeiro.
    const lote = randomUUID()
    const tight = { maxItemBytes: 40 * 1024 * 1024, maxTotalBytes: 100, maxItemsPerTool: 10 }
    const pendingA = { ...base, userId: lote, itemId: 'lote-a', bytes: 60, limits: tight }
    const pendingB = { ...base, userId: lote, itemId: 'lote-b', bytes: 60, limits: tight }
    const [ticketA, ticketB] = await Promise.all([
      repo.reserveUpload(pendingA),
      repo.reserveUpload(pendingB),
    ])
    expect(ticketA.ok).toBe(true)
    expect(ticketB.ok).toBe(true)
    if (!ticketA.ok || !ticketB.ok) throw new Error('reservas do lote deveriam ser válidas')
    const committed = await Promise.all([
      repo.commit({ ...pendingA, revision: ticketA.revision, storageRef: 'k/lote-a/1' }),
      repo.commit({ ...pendingB, revision: ticketB.revision, storageRef: 'k/lote-b/1' }),
    ])
    expect(committed.filter((result) => result.ok)).toHaveLength(1)
    expect(committed.filter((result) => !result.ok)).toEqual([
      expect.objectContaining({ ok: false, reason: 'total-bytes' }),
    ])
    expect((await repo.usage(lote)).totalBytes).toBe(60)
  })

  test('biblioteca de paletas: fora da CONTAGEM de itens (bytes contam), e nunca recusada pelo teto', async () => {
    // O SQL real do FILTER e das cláusulas de skip (o fake espelha em JS).
    const dono = randomUUID()
    const item = (itemId: string, kind: string) => ({
      ...base,
      userId: dono,
      tool: 'pinta' as const,
      itemId,
      kind,
      bytes: 10,
    })
    const save = async (itemId: string, kind: string) => {
      const r = await repo.reserveUpload(item(itemId, kind))
      if (!r.ok) return r
      return repo.commit({
        ...item(itemId, kind),
        revision: r.revision,
        storageRef: `k/${itemId}/${r.revision}`,
      })
    }

    // Teto de desenhos (3) CHEIO → desenho novo recusado, biblioteca passa.
    for (const id of ['d-a', 'd-b', 'd-c']) expect((await save(id, 'pixel-sprite')).ok).toBe(true)
    expect(await repo.reserveUpload(item('d-d', 'pixel-sprite'))).toEqual({
      ok: false,
      reason: 'items-per-tool',
    })
    expect((await save(PALETTE_LIBRARY_ITEM_ID, PALETTE_LIBRARY_KIND)).ok).toBe(true)

    // O usage do SQL: a biblioteca fica FORA da contagem e DENTRO dos bytes.
    const usage = await repo.usage(dono)
    expect(usage.countByTool.pinta).toBe(3)
    expect(usage.totalBytes).toBe(40)

    // E o desenho novo continua recusado (a biblioteca não abriu vaga).
    expect(await repo.reserveUpload(item('d-d', 'pixel-sprite'))).toEqual({
      ok: false,
      reason: 'items-per-tool',
    })

    // ⚠️ A identidade da biblioteca é TUDO OU NADA: ferramenta + item reservado +
    // kind reservado. Kind sozinho com itemId arbitrário não ganha isenção nenhuma
    // e, mais que isso, é RECUSADO na origem em vez de virar linha malformada —
    // `classifyPintaPaletteLibraryCreation` chama isso de `invalid-partial`.
    // (A contagem do SQL já filtrava pela TRIPLA exata, então nunca houve brecha
    // de teto aqui; o que mudou é não deixar a linha torta nascer.)
    expect(await repo.reserveUpload(item('desenho-falso', PALETTE_LIBRARY_KIND))).toEqual({
      ok: false,
      reason: 'palette-library-identity',
    })

    // Uma linha legada com o id reservado e kind comum não pode virar biblioteca.
    const legado = randomUUID()
    // ⚠️ `Date` NÃO pode ser bindado em SQL cru do postgres.js: o driver chama
    // `Buffer.byteLength` no valor e estoura ("Received an instance of Date").
    // O Drizzle aplica o mapper da coluna; a tag `sql` crua, não.
    const iso = now.toISOString()
    await conn.sql`
      insert into members.creations (
        id, user_id, account_id, tool, item_id, name, kind, item_updated_at,
        revision, last_reserved_revision, bytes, storage_ref, created_at, synced_at
      ) values (
        ${randomUUID()}, ${legado}, ${conta}, 'pinta', ${PALETTE_LIBRARY_ITEM_ID},
        'legado', 'pixel-sprite', ${iso}, 1, 1, 10, 'k/legado/1', ${iso}, ${iso}
      )
    `
    expect(
      await repo.reserveUpload({
        ...item(PALETTE_LIBRARY_ITEM_ID, PALETTE_LIBRARY_KIND),
        userId: legado,
      }),
    ).toEqual({ ok: false, reason: 'palette-library-identity' })
  })

  test('PARTES no Postgres real: JSONB vai e volta com `rev`, commit exige as enviadas, idempotência não solta nada, `pending_parts` vira NULL, lixeira e ressurreição', async () => {
    const dono = randomUUID()
    const H = (c: string) => c.repeat(64)
    const item = { ...base, userId: dono, itemId: 'jogo' }
    const key = (rev: number) => `creations/${dono}/studio/jogo/${rev}.json.gz`
    // 1) reserva com 2 partes novas (com bytes): as duas faltam, com a revisão 1 na chave.
    const r1 = await repo.reserveUpload({
      ...item,
      bytes: 100,
      parts: [
        { hash: H('a'), bytes: 100 },
        { hash: H('b'), bytes: 200 },
      ],
    })
    expect(r1).toEqual({
      ok: true,
      revision: 1,
      missingParts: [
        { hash: H('a'), bytes: 100, rev: 1 },
        { hash: H('b'), bytes: 200, rev: 1 },
      ],
    })
    expect((await repo.get(dono, 'studio', 'jogo'))?.pending?.bytes).toBe(400)
    // 2) commit sem as partes enviadas: recusado, a reserva fica.
    expect(await repo.commit({ ...item, revision: 1, storageRef: key(1) })).toEqual({
      ok: false,
      reason: 'parts-missing',
      hashes: [H('a'), H('b')],
    })
    expect((await repo.get(dono, 'studio', 'jogo'))?.pending?.revision).toBe(1)
    // 3) commit com as partes: promove; `pending_parts` vira SQL NULL.
    expect(
      await repo.commit({
        ...item,
        revision: 1,
        storageRef: key(1),
        uploadedParts: [H('a'), H('b')],
      }),
    ).toEqual({ ok: true, alreadyCommitted: false, previousStorageRef: null, releasedPartRefs: [] })
    const rec = await repo.get(dono, 'studio', 'jogo')
    expect(rec?.parts).toEqual([
      { hash: H('a'), bytes: 100, rev: 1 },
      { hash: H('b'), bytes: 200, rev: 1 },
    ])
    expect(rec?.pending).toBeNull()
    expect(rec?.bytes).toBe(400)
    const nulls =
      await conn.sql`select (pending_parts is null) as sql_null from members.creations where user_id = ${dono}`
    expect(nulls[0]?.sql_null).toBe(true)
    // 4) re-commit da revisão corrente é idempotente e NÃO solta as partes correntes.
    expect(await repo.commit({ ...item, revision: 1, storageRef: key(1) })).toEqual({
      ok: true,
      alreadyCommitted: true,
      previousStorageRef: null,
      releasedPartRefs: [],
    })
    // 5) revisão 2: A conhecida (sem bytes; mantém rev 1), C nova (rev 2); B sai → solta B.
    const r2 = await repo.reserveUpload({
      ...item,
      bytes: 50,
      parts: [{ hash: H('a') }, { hash: H('c'), bytes: 30 }],
    })
    expect(r2).toEqual({
      ok: true,
      revision: 2,
      missingParts: [{ hash: H('c'), bytes: 30, rev: 2 }],
    })
    expect(
      await repo.commit({ ...item, revision: 2, storageRef: key(2), uploadedParts: [H('c')] }),
    ).toEqual({
      ok: true,
      alreadyCommitted: false,
      previousStorageRef: key(1),
      releasedPartRefs: [{ hash: H('b'), bytes: 200, rev: 1 }],
    })
    expect((await repo.get(dono, 'studio', 'jogo'))?.parts).toEqual([
      { hash: H('a'), bytes: 100, rev: 1 },
      { hash: H('c'), bytes: 30, rev: 2 },
    ])
    // 6) B volta: é faltante de novo (precisa de bytes) e sobe com chave NOVA (rev 3).
    expect(await repo.reserveUpload({ ...item, bytes: 1, parts: [{ hash: H('b') }] })).toEqual({
      ok: false,
      reason: 'parts-need-bytes',
      hashes: [H('b')],
    })
    const r3 = await repo.reserveUpload({
      ...item,
      bytes: 1,
      parts: [{ hash: H('b'), bytes: 200 }],
    })
    expect(r3).toEqual({
      ok: true,
      revision: 3,
      missingParts: [{ hash: H('b'), bytes: 200, rev: 3 }],
    })
    await repo.commit({ ...item, revision: 3, storageRef: key(3), uploadedParts: [H('b')] })
    // 7) lixeira devolve as partes correntes e zera; ressurreição trata tudo como faltante.
    const del = await repo.softDelete(dono, 'studio', 'jogo', 3, now, 2)
    expect(del).toEqual({
      ok: true,
      deleted: true,
      storageRef: key(3),
      partRefs: [{ hash: H('b'), bytes: 200, rev: 3 }],
      revision: 3,
    })
    expect((await repo.get(dono, 'studio', 'jogo'))?.parts).toEqual([])
    expect(await repo.reserveUpload({ ...item, bytes: 1, parts: [{ hash: H('b') }] })).toEqual({
      ok: false,
      reason: 'parts-need-bytes',
      hashes: [H('b')],
    })
  })

  test('paginação é estável e compactação remove somente o lote de lápides anterior ao corte', async () => {
    const owner = randomUUID()
    const account = randomUUID()
    const save = async (itemId: string, itemUpdatedAt: Date) => {
      const input = { ...base, userId: owner, accountId: account, itemId, itemUpdatedAt }
      const reserved = await repo.reserveUpload(input)
      if (!reserved.ok) throw new Error(`reserva recusada: ${reserved.reason}`)
      await repo.commit({ ...input, revision: reserved.revision, storageRef: `k/${itemId}` })
    }
    await save('mais-novo', new Date('2026-03-03T00:00:00.000Z'))
    await save('mais-antigo', new Date('2026-03-02T00:00:00.000Z'))

    const first = await repo.listPage(owner, 'studio', { limit: 1 })
    expect(first.items.map((item) => item.itemId)).toEqual(['mais-novo'])
    expect(first.nextCursor).not.toBeNull()
    const second = await repo.listPage(owner, 'studio', {
      limit: 1,
      cursor: first.nextCursor as NonNullable<typeof first.nextCursor>,
    })
    expect(second.items.map((item) => item.itemId)).toEqual(['mais-antigo'])
    expect(second.nextCursor).toBeNull()

    await repo.softDelete(owner, 'studio', 'mais-novo', 1, new Date('2025-01-01'), 2)
    await repo.softDelete(owner, 'studio', 'mais-antigo', 1, new Date('2025-01-02'), 2)
    expect(await repo.compactTombstones(new Date('2025-02-01'), 1)).toBe(1)
    expect(await repo.get(owner, 'studio', 'mais-novo')).toBeNull()
    expect(await repo.get(owner, 'studio', 'mais-antigo')).not.toBeNull()
  })
})
