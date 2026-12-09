import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  ActivityManifest,
  ApplyActivityManifestCommand,
} from '@sistemazero/core/activity-manifests'
import { createMissaoSaberManifestFiles } from '@sistemazero/core/activity-manifests/pilot'
import { ActivityManifestService } from '../../src/application/activity-library/activity-manifests.service'
import { DrizzleActivityManifestRepository } from '../../src/infrastructure/persistence/drizzle/activity-manifests.repository'
import { activities } from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)(
  'reimportação canônica não duplica o piloto existente',
  () => {
    let h: ActivityPlayerHarness
    let service: ActivityManifestService
    beforeAll(async () => {
      h = await openActivityPlayerHarness()
      service = new ActivityManifestService(new DrizzleActivityManifestRepository(h.db, h.now))
    }, 120_000)
    afterAll(async () => {
      await h?.close()
    }, 30_000)

    test('a prévia bloqueia a cópia; escolher o destino já existente preserva os três IDs', async () => {
      const canonical = createMissaoSaberManifestFiles().find(
        (file) => file.manifest.kind === 'library',
      )!.manifest as Extract<ActivityManifest, { kind: 'library' }>
      const legacy: typeof canonical = {
        ...canonical,
        sourceNamespace: 'informach.missao-saber',
        key: 'missao-saber-explorador',
        library: { ...canonical.library, slug: 'missao-saber-explorador' },
      }
      const first = await service.preview({ manifest: legacy, targetLibraryId: null })
      const created = await service.apply(h.author, {
        manifest: legacy,
        targetLibraryId: null,
        expectedFingerprint: first.fingerprint,
        operationId: randomUUID(),
        resolutions: [],
      })
      const before = await h.db.select({ id: activities.id }).from(activities)
      const blocked = await service.preview({ manifest: canonical, targetLibraryId: null })
      expect(
        blocked.items.every(
          (item) => item.status === 'conflict' && item.allowedActions.length === 0,
        ),
      ).toBe(true)
      await expect(
        service.apply(h.author, {
          manifest: canonical,
          targetLibraryId: null,
          expectedFingerprint: blocked.fingerprint,
          operationId: randomUUID(),
          resolutions: [],
        }),
      ).rejects.toThrow()
      expect(await h.db.select({ id: activities.id }).from(activities)).toEqual(before)
      // A mesma proteção vale para o arquivo individual importado numa biblioteca canônica.
      const extended: typeof canonical = {
        ...canonical,
        activities: [
          { ...canonical.activities[0]!, sourceNamespace: 'tests.extended', key: 'outro-conteudo' },
        ],
      }
      const extendPreview = await service.preview({ manifest: extended, targetLibraryId: null })
      const destination = await service.apply(h.author, {
        manifest: extended,
        targetLibraryId: null,
        expectedFingerprint: extendPreview.fingerprint,
        operationId: randomUUID(),
        resolutions: [],
      })
      const single: ActivityManifest = {
        schemaVersion: 1,
        kind: 'activity',
        ...canonical.activities[0]!,
      }
      const singlePreview = await service.preview({
        manifest: single,
        targetLibraryId: destination.libraryId,
      })
      expect(singlePreview.items[0]?.status).toBe('conflict')
      expect(singlePreview.items[0]?.allowedActions).toEqual([])
      const afterExtended = await h.db.select({ id: activities.id }).from(activities)
      await expect(
        service.apply(h.author, {
          manifest: single,
          targetLibraryId: destination.libraryId,
          expectedFingerprint: singlePreview.fingerprint,
          operationId: randomUUID(),
          resolutions: [],
        }),
      ).rejects.toThrow()
      expect(await h.db.select({ id: activities.id }).from(activities)).toEqual(afterExtended)
      const reuse = await service.preview({
        manifest: canonical,
        targetLibraryId: created.libraryId,
      })
      const command: ApplyActivityManifestCommand = {
        manifest: canonical,
        targetLibraryId: created.libraryId,
        expectedFingerprint: reuse.fingerprint,
        operationId: randomUUID(),
        resolutions: [
          {
            kind: 'library',
            sourceNamespace: canonical.sourceNamespace,
            key: canonical.key,
            action: 'keep',
          },
        ],
      }
      const applied = await service.apply(h.author, command)
      expect(applied.items.map((item) => item.activityId)).toEqual(
        created.items.map((item) => item.activityId),
      )
      expect(await h.db.select({ id: activities.id }).from(activities)).toEqual(afterExtended)
    })
  },
)
