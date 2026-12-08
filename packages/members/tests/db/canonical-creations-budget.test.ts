/** SQL real; os frames de identidade são fixtures declaradas, sem emissão Auth simulada. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { PINTA_PALETTE_LIBRARY_ITEM_ID } from '@sistemazero/core/creations'
import { PINTA_PALETTE_WRITE_PROTOCOL } from '@sistemazero/core/creations/pinta-palette-writer'
import type { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import type { LearningCreationUpload } from '../../src/domain/ports/learning-creations-repository.port'
import { DrizzleCanonicalLearningCreationsRepository } from '../../src/infrastructure/persistence/drizzle/learning-creations.repository'
import { simulateCanonicalCreationSource } from '../support/creation-source-mode-fixture'
import { insertFreeToolLicenseFixture } from '../support/free-tool-license-fixture'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'
import { numberedAcceptanceFixture } from '../support/numbered-creation-intent-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const limits = { maxItemBytes: 1000, maxTotalBytes: 2000, maxItemsPerTool: 10 }
describe.skipIf(!accessRightsDatabaseUrl)('criações canônicas: orçamento por instrução', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const clock = () => new Date()
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    // Virada, lote V5: o gravador canônico da família e do adulto só grava com a fonte virada.
    await simulateCanonicalCreationSource(database.connection)
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  async function contexts() {
    const profileId = randomUUID(),
      creatorAccountSnapshotId = randomUUID(),
      authorizerAccountId = randomUUID(),
      familyId = randomUUID(),
      payer = randomUUID()
    for (const ref of ['molda', 'pinta'])
      await insertFreeToolLicenseFixture(database.connection.db, { payer, ref, at: clock() })
    return {
      profileId,
      capture: (readClock = clock) =>
        learningCreationContextFixture({
          kind: 'learner_profile',
          profileId,
          creatorAccountSnapshotId,
          authorizerAccountId,
          familyId,
          financialOriginAccountId: payer,
          clock: readClock,
          authCreatedAtUTC6: '2025-01-01T00:00:00.123456Z',
        }),
    }
  }
  function repository() {
    return new DrizzleCanonicalLearningCreationsRepository(database.connection.db, clock)
  }
  function upload(): LearningCreationUpload {
    return {
      tool: 'molda',
      itemId: randomUUID(),
      name: 'Prova de orçamento',
      kind: 'model',
      itemUpdatedAt: clock(),
      bytes: 20,
      thumb: null,
      baseRevision: 0,
      formatVersion: 1,
      limits,
      numberedIntent: numberedAcceptanceFixture(),
    }
  }
  /** A primeira leitura da linha espera de verdade; o comando seguinte recebe só o restante. */
  async function afterRowWait<T>(
    profileId: string,
    itemId: string,
    table: 'learning_creations' | 'learning_creation_inventory_floors',
    invoke: (context: LearningCreationContext) => Promise<T>,
    capture: () => LearningCreationContext,
  ) {
    let release = () => {},
      arrive = (_pid: number) => {}
    const barrier = new Promise<void>((resolve) => {
        release = resolve
      }),
      arrived = new Promise<number>((resolve) => {
        arrive = resolve
      }),
      holder = database.connection.sql.begin(async (tx) => {
        const [backend] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        if (!backend) throw new Error('PID da barreira ausente.')
        await tx`select id from members.learning_creations where subject_kind='learner_profile' and subject_id=${profileId}::uuid and item_id=${itemId} for update`
        arrive(backend.pid)
        await barrier
      }),
      name = `creation_budget_${randomUUID().replaceAll('-', '')}`
    let pending: Promise<T> | undefined,
      installed = false
    try {
      const blocker = await Promise.race([
          arrived,
          holder.then(() => {
            throw new Error('Barreira ausente.')
          }),
        ]),
        context = capture(),
        end = context.validUntil
      // Só os dados deste caso; o erro mostra falta de rearme, sem depender do resultado finalguard.
      await database.connection.sql.unsafe(`create function public.${name}() returns trigger language plpgsql as $$ begin
        if NEW.subject_id='${profileId}'::uuid and current_setting('statement_timeout')::interval >
          ('${end}'::timestamptz-clock_timestamp()) + interval '100 milliseconds' then
          raise exception 'CREATION_ORIGINAL_BUDGET_NOT_REARMED'; end if; return NEW; end $$`)
      await database.connection.sql.unsafe(
        `create trigger ${name} before insert or update on members.${table} for each row execute function public.${name}()`,
      )
      installed = true
      pending = invoke(context)
      // Impede rejeição não observada enquanto inspecionamos a espera real.
      const observed = pending.then(
        () => null,
        (error: unknown) => error,
      )
      const until = Date.now() + 1000
      let witnessed = false
      while (Date.now() < until) {
        const [row] = await database.connection.sql<{ waiting: boolean }[]>`select exists(
          select 1 from pg_stat_activity where datname=current_database() and ${blocker}=any(pg_blocking_pids(pid))
        ) as waiting`
        if (row?.waiting) {
          witnessed = true
          break
        }
        await Bun.sleep(10)
      }
      expect(witnessed).toBe(true)
      // Consome parte mensurável da janela de 2s; não é um atraso para disfarçar uma corrida.
      await Bun.sleep(400)
      release()
      await holder
      const error = await observed
      if (error) throw error
      return await pending
    } finally {
      release()
      await holder
      await pending?.catch(() => {})
      if (installed)
        await database.connection.sql.unsafe(`drop trigger ${name} on members.${table}`)
      await database.connection.sql.unsafe(`drop function if exists public.${name}()`)
    }
  }
  test('reserva rearma o UPDATE depois de esperar a linha sem reiniciar Auth', async () => {
    const f = await contexts(),
      input = upload(),
      store = repository()
    expect(await store.reserve(f.capture(), input)).toMatchObject({ ok: true, revision: 1 })
    expect(
      await afterRowWait(
        f.profileId,
        input.itemId,
        'learning_creations',
        (context) =>
          store.reserve(context, { ...input, numberedIntent: numberedAcceptanceFixture() }),
        f.capture,
      ),
    ).toMatchObject({ ok: true, revision: 2 })
  }, 10_000)
  test('commit de paleta rearma o helper de geração após espera e conserva ACK histórico', async () => {
    const f = await contexts(),
      store = repository(),
      input: LearningCreationUpload = {
        ...upload(),
        tool: 'pinta',
        itemId: PINTA_PALETTE_LIBRARY_ITEM_ID,
        kind: 'palette-library',
        paletteWrite: { protocol: PINTA_PALETTE_WRITE_PROTOCOL, baseGeneration: null },
      },
      reservation = await store.reserve(f.capture(), input)
    if (!reservation.ok || !reservation.paletteTicket) throw new Error('Ticket real ausente.')
    const commit = {
      tool: input.tool,
      itemId: input.itemId,
      revision: reservation.revision,
      limits,
      paletteProof: { ticket: reservation.paletteTicket, sha256: 'a'.repeat(64) },
    }
    expect(
      await afterRowWait(
        f.profileId,
        input.itemId,
        'learning_creation_inventory_floors',
        (context) => store.commit(context, commit),
        f.capture,
      ),
    ).toMatchObject({ ok: true, alreadyCommitted: false })
    expect(await store.commit(f.capture(), commit)).toMatchObject({
      ok: true,
      alreadyCommitted: true,
    })
    // Uma operação explícita posterior tem fonte atual nova; o ticket histórico já expirou.
    // Frames sintéticos declarados: esta prova não renova uma RPC nem fabrica sessão produtiva.
    const later = new Date(Date.now() + 11 * 60_000),
      laterClock = () => later,
      subsequent = new DrizzleCanonicalLearningCreationsRepository(
        database.connection.db,
        laterClock,
      )
    expect(await subsequent.commit(f.capture(laterClock), commit)).toMatchObject({
      ok: true,
      alreadyCommitted: true,
    })
  }, 10_000)
})
