import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import {
  type ActivityManifest,
  ActivityManifestSchema,
  type ActivityTrackImportIndex,
  ActivityTrackImportIndexSchema,
} from '@sistemazero/core/activity-manifests'
import { eq, sql } from 'drizzle-orm'
import {
  destinoDaMissaoSaber,
  manifestosDaMissaoSaber,
} from '../../../../scripts/missao-saber/destinos'
import { ActivityManifestService } from '../../src/application/activity-library/activity-manifests.service'
import { ActivityTrackImportService } from '../../src/application/activity-library/activity-track-import.service'
import { BandTrackService } from '../../src/application/band-tracks/band-track.service'
import { DrizzleActivityManifestRepository } from '../../src/infrastructure/persistence/drizzle/activity-manifests.repository'
import { DrizzleActivityTrackImportRepository } from '../../src/infrastructure/persistence/drizzle/activity-track-import.repository'
import { DrizzleBandAuthoringRepository } from '../../src/infrastructure/persistence/drizzle/band-authoring.repository'
import { DrizzleBandTrackRepository } from '../../src/infrastructure/persistence/drizzle/band-track.repository'
import {
  activityLibraryOperations,
  editorialTracks,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

const source = new URL(
  '../../../../docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber/acervo/',
  import.meta.url,
)
describe.skipIf(!accessRightsDatabaseUrl)(
  '14 trilhas: importação sobre vínculos reais, sem duplicar atividades',
  () => {
    let h: ActivityPlayerHarness
    let service: ActivityTrackImportService
    let index: ActivityTrackImportIndex
    let firstActivity: ActivityManifest
    beforeAll(async () => {
      h = await openActivityPlayerHarness()
      service = new ActivityTrackImportService(
        new DrizzleActivityTrackImportRepository(h.db, h.now),
      )
      index = ActivityTrackImportIndexSchema.parse(
        await Bun.file(new URL('trilhas.json', source)).json(),
      )
      const manifests = new ActivityManifestService(
        new DrizzleActivityManifestRepository(h.db, h.now),
      )
      const paths = [
        ...(await manifestosDaMissaoSaber('avaliacoes')),
        ...(await manifestosDaMissaoSaber('acervo')),
      ]
      expect(paths).toHaveLength(18)
      for (const path of paths) {
        const manifest = ActivityManifestSchema.parse(
          await Bun.file(destinoDaMissaoSaber(fileURLToPath(source), path)).json(),
        )
        if (manifest.kind === 'library') {
          const entry = manifest.activities.find(
            (activity) => activity.key === index.tracks[0]!.activityKeys[0],
          )
          if (entry) firstActivity = { schemaVersion: 1, kind: 'activity', ...entry }
        }
        const input = { manifest, targetLibraryId: null }
        const preview = await manifests.preview(input)
        await manifests.apply(h.author, {
          ...input,
          operationId: randomUUID(),
          expectedFingerprint: preview.fingerprint,
          resolutions: [],
        })
      }
    }, 120_000)
    afterAll(async () => {
      await h?.close()
    }, 30_000)
    const input = () => ({ index, libraryIds: null })
    async function prepared() {
      const preview = await service.preview(input())
      return { ...input(), operationId: randomUUID(), expectedFingerprint: preview.fingerprint }
    }

    test('confere 432 referências, cria 14 rascunhos em ordem e conserva todos os complementos no recibo', async () => {
      const before = await h.db.select().from(editorialTracks)
      const preview = await service.preview(input())
      expect(preview.canApply).toBe(true)
      expect(preview.tracks).toHaveLength(14)
      expect(await h.db.select().from(editorialTracks)).toEqual(before)
      expect(preview.tracks.find((t) => t.key === 'canguru-b')).toMatchObject({
        suggestedBand: 'arquiteto',
        ageBand: 'inventor',
      })
      const command = {
        ...input(),
        operationId: randomUUID(),
        expectedFingerprint: preview.fingerprint,
      }
      const result = await service.apply(h.author, command)
      expect(result.tracks).toHaveLength(14)
      expect(result.tracks.every((t) => t.status === 'created')).toBe(true)
      for (const track of result.tracks) {
        const [row] = await h.db
          .select()
          .from(editorialTracks)
          .where(eq(editorialTracks.id, track.trackId))
        expect(row?.status).toBe('draft')
        const refs = await h.db.execute<{
          key: string
        }>(sql`select b.source_key as key from members.editorial_track_items i
        join members.activity_manifest_activities b on b.activity_id=i.activity_id
        where i.track_id=${track.trackId}::uuid and b.source_namespace=${index.sourceNamespace} order by i.position`)
        expect(refs.map((r) => r.key)).toEqual(
          index.tracks.find((t) => t.id === track.key)!.activityKeys,
        )
      }
      const [ledger] = await h.db
        .select()
        .from(activityLibraryOperations)
        .where(eq(activityLibraryOperations.requestId, command.operationId))
      expect(ledger?.result).toEqual({ receipt: result, index })
      expect(await service.apply(h.author, command)).toEqual(result)
      await expect(service.apply(randomUUID(), command)).rejects.toMatchObject({
        code: 'ACTIVITY_MANIFEST_OPERATION_CONFLICT',
      })
    }, 30_000)

    test('novo pedido conserva edição normal; prévia antiga recusa e não cria trilha parcial', async () => {
      const command = await prepared()
      const preview = await service.preview(input())
      const first = preview.tracks[0]!
      const normal = new BandTrackService({
        tracks: new DrizzleBandTrackRepository(h.db),
        areas: new DrizzleBandAuthoringRepository(h.db),
        clock: h.now,
      })
      const old = await normal.get(first.trackId)
      const edited = await normal.update({ userId: h.author, role: 'admin' }, first.trackId, {
        version: old.version,
        name: 'Trilha revisada pela equipe',
      })
      await expect(service.apply(h.author, command)).rejects.toMatchObject({
        code: 'ACTIVITY_MANIFEST_PREVIEW_STALE',
      })
      const result = await service.apply(h.author, await prepared())
      expect(result.tracks.every((t) => t.status === 'kept')).toBe(true)
      expect(await normal.get(first.trackId)).toEqual(edited)
      expect(
        await h.db
          .select()
          .from(activityLibraryOperations)
          .where(eq(activityLibraryOperations.requestId, command.operationId)),
      ).toHaveLength(0)
    })

    test('atividade ausente e banco reservado recusam a aplicação inteira', async () => {
      for (const key of ['atividade-nao-importada', index.tracks[1]!.diagnosticActivityKey]) {
        const small = {
          ...index,
          tracks: [
            {
              ...index.tracks[0]!,
              id: `prova-${randomUUID()}`,
              path: ['origem'],
              activityKeys: [key],
            },
          ],
        }
        const preview = await service.preview({ index: small, libraryIds: null })
        expect(preview.canApply).toBe(false)
        expect(preview.tracks[0]?.status).toBe('blocked')
        expect([
          ...(preview.tracks[0]?.missingKeys ?? []),
          ...(preview.tracks[0]?.reservedKeys ?? []),
        ]).toContain(key)
        await expect(
          service.apply(h.author, {
            index: small,
            libraryIds: null,
            operationId: randomUUID(),
            expectedFingerprint: preview.fingerprint,
          }),
        ).rejects.toMatchObject({ code: 'ACTIVITY_MANIFEST_CONFLICT' })
        expect(
          await h.db
            .select()
            .from(editorialTracks)
            .where(eq(editorialTracks.id, preview.tracks[0]!.trackId)),
        ).toHaveLength(0)
      }
    })
    test('origem em dois destinos exige seleção explícita e conserva a trilha já editada', async () => {
      const duplicate = await h.authoring.library(null)
      const manifests = new ActivityManifestService(
        new DrizzleActivityManifestRepository(h.db, h.now),
      )
      const command = { manifest: firstActivity, targetLibraryId: duplicate.id }
      const checked = await manifests.preview(command)
      await manifests.apply(h.author, {
        ...command,
        operationId: randomUUID(),
        expectedFingerprint: checked.fingerprint,
        resolutions: [],
      })
      const ambiguous = await service.preview(input())
      expect(ambiguous.canApply).toBe(false)
      expect(ambiguous.tracks[0]?.ambiguousKeys).toContain(index.tracks[0]!.activityKeys[0]!)
      const libraryIds = ambiguous.libraries
        .filter((library) => library.id !== duplicate.id)
        .map((library) => library.id)
      const selected = await service.preview({ index, libraryIds })
      expect(selected.canApply).toBe(true)
      expect(selected.tracks.every((track) => track.status === 'existing')).toBe(true)
      const kept = await service.apply(h.author, {
        index,
        libraryIds,
        operationId: randomUUID(),
        expectedFingerprint: selected.fingerprint,
      })
      expect(kept.tracks.every((track) => track.status === 'kept')).toBe(true)
    })
  },
)
