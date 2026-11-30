import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rmdir, unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  collectPublicationInventory,
  inventoryCsv,
  writePublicationInventory,
} from '../../../../scripts/multiplayer/publication-inventory'
import { DrizzleStudioPublicationInventoryRepository } from '../../../hub/src/infrastructure/persistence/drizzle/studio-publication-inventory.repository'
import { createHubProvenanceRig } from '../../../hub/tests/helpers/studio-provenance'
import { createPublicationBindingRig } from '../helpers/publication-binding'

test('inventário lê autoridades reais, conserva legado e não grava vínculo, evento ou direito', async () => {
  const rig = await createPublicationBindingRig()
  const directory = await mkdtemp(join(tmpdir(), 'sz-mp-inventory-')),
    runId = randomUUID()
  try {
    const owned = await rig.publishOwnedFixture(),
      legacy = await rig.hub.publishFixture({ identityKind: null })
    const injected = '=HYPERLINK("https://fixture.invalid")'
    await rig.sql`insert into hub.threads(id,channel_id,author_id,title,slug,body,is_showcase,play_id,created_at,last_activity_at) values (${randomUUID()},${owned.publication.channelId},${owned.publication.input.authorId},'Legado sintético',${randomUUID()},'',true,${injected},now(),now())`
    const counts = async () => {
      const [row] = await rig.sql`select
        (select count(*)::int from members.studio_publication_bindings) as bindings,
        (select count(*)::int from members.hosting_outbox) as events,
        (select count(*)::int from members.entitlements) as entitlements`
      return row
    }
    const before = await counts()
    const deps = {
      observations: new DrizzleStudioPublicationInventoryRepository(rig.hub.db),
      ...rig.authorities,
    }
    const report = await collectPublicationInventory(deps),
      again = await collectPublicationInventory(deps)
    expect(await counts()).toEqual(before)
    expect(report.inventoryHash).toBe(again.inventoryHash)
    expect(
      report.entries.find((e) => e.observation.publicationId === owned.publication.publicationId),
    ).toMatchObject({
      resolution: 'verified-evidence',
      revisions: [{ revision: owned.state.activeRevision, resolution: 'verified-evidence' }],
    })
    expect(
      report.entries.find((e) => e.observation.publicationId === legacy.publicationId),
    ).toMatchObject({ resolution: 'unresolved', revisions: [] })
    expect(report.entries.find((e) => e.observation.publicationId === injected)).toMatchObject({
      reason: 'invalid-publication-id',
    })
    expect(inventoryCsv(report)).toContain('"\'=HYPERLINK(')
    expect(JSON.stringify(report)).not.toContain('Participante sintético')
    expect(JSON.stringify(report)).not.toContain('const value')
    const files = await writePublicationInventory(directory, runId, report)
    expect((await Bun.file(files.json).json()).inventoryHash).toBe(report.inventoryHash)
    let duplicate: unknown
    try {
      await writePublicationInventory(directory, runId, report)
    } catch (error) {
      duplicate = error
    }
    expect(duplicate).toHaveProperty('code', 'EEXIST')
    expect((await Bun.file(files.json).json()).inventoryHash).toBe(report.inventoryHash)
  } finally {
    await rig.dispose()
    for (const extension of ['json', 'csv'])
      await unlink(join(directory, `${runId}.${extension}`)).catch((e) => {
        if (e.code !== 'ENOENT') throw e
      })
    await rmdir(directory)
  }
}, 120000)

test('paginação tem ordem estável, inclui posts sem reserva e recusa página fora do limite', async () => {
  const rig = await createHubProvenanceRig()
  try {
    await rig.publishFixture({ identityKind: null })
    const reader = new DrizzleStudioPublicationInventoryRepository(rig.db)
    const all = await reader.page(null, 100),
      paged: string[] = []
    let after: string | null = null
    for (;;) {
      const page = await reader.page(after, 1)
      if (!page.length) break
      paged.push(page[0]!.publicationId)
      after = page[0]!.publicationId
    }
    expect(paged).toEqual(all.map((e) => e.publicationId))
    let invalid: unknown
    try {
      await reader.page(null, 101)
    } catch (error) {
      invalid = error
    }
    expect(invalid).toBeInstanceOf(Error)
  } finally {
    await rig.dispose()
  }
}, 120000)

test('leitor funciona antes da expansão e não preenche a espécie de identidade antiga', async () => {
  const rig = await createHubProvenanceRig()
  const legacy = await rig.publishFixture({ identityKind: null })
  const saved = await rig.sql<
    { id: string; kind: string | null }[]
  >`select id, author_identity as kind from hub.studio_publication_reservations`
  let removed = false
  try {
    await rig.sql`alter table hub.studio_publication_reservations drop column author_identity`
    removed = true
    const reader = new DrizzleStudioPublicationInventoryRepository(rig.db)
    const entries = await reader.page(null, 100)
    expect(
      entries
        .find((e) => e.publicationId === legacy.publicationId)
        ?.records.find((r) => r.source === 'reservation')?.authorIdentity,
    ).toBeNull()
  } finally {
    try {
      if (removed) {
        // Restore the precise expansion contract in this disposable database only.
        await rig.sql`alter table hub.studio_publication_reservations add column author_identity text`
        await rig.sql`alter table hub.studio_publication_reservations add constraint studio_reservation_author_identity_ck check (author_identity is null or author_identity in ('profile','account'))`
        for (const row of saved)
          await rig.sql`update hub.studio_publication_reservations set author_identity=${row.kind} where id=${row.id}`
      }
    } finally {
      await rig.dispose()
    }
  }
}, 30000)
