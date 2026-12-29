import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createMissaoSaberDraft } from '@sistemazero/core/activity-interactions/pilot'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import { canonicalJson } from '../../src/domain/shared/stable-json'
import {
  contentRoles,
  editorialItems,
} from '../../src/infrastructure/persistence/drizzle/editorial.schema'
import {
  DrizzleMissaoSaberConsolidationRepository,
  MISSAO_SABER_CONSOLIDATION,
  type MissaoSaberConsolidationBand,
} from '../../src/infrastructure/persistence/drizzle/missao-saber-consolidation.repository'
import {
  accessGrantSources,
  accessGrants,
  accessRightsOperations,
  activities,
  activityDraftAuthors,
  activityDrafts,
  activityEditorialReviews,
  activityGuardianDemos,
  activityLibraries,
  activityLibraryOperations,
  activityManifestActivities,
  activityManifestLibraries,
  activityPreviews,
  activityRevisions,
  activitySuggestions,
  editorialTrackItems,
  editorialTracks,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)(
  'consolidação do piloto: PostgreSQL real e identidades preservadas',
  () => {
    let h: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    let repo: DrizzleMissaoSaberConsolidationRepository
    const actor = randomUUID()
    const now = new Date('2026-12-09T12:00:00.000Z')
    beforeAll(async () => {
      h = await openAccessRightsDatabase()
      repo = new DrizzleMissaoSaberConsolidationRepository(h.connection.db, () => now)
    }, 120_000)
    afterAll(async () => h?.close(), 30_000)
    beforeEach(async () => {
      // Este harness cria um banco descartável EXCLUSIVO deste arquivo, com migrations oficiais.
      await h.connection.db.execute(sql`truncate table
      members.activity_libraries, members.activity_library_operations,
      members.access_grant_sources, members.access_rights_operations,
      members.activity_guardian_demos, members.activity_suggestions,
      members.editorial_tracks, members.editorial_items, members.content_roles cascade`)
    })

    async function library(slug: string, version = 1) {
      const id = randomUUID()
      await h.connection.db.insert(activityLibraries).values({
        id,
        slug,
        title: `Biblioteca ${slug}`,
        description: 'Acervo de rascunhos para a prova.',
        state: 'draft',
        version,
        publishedAt: null,
        createdBy: actor,
        updatedBy: actor,
        createdAt: now,
        updatedAt: now,
      })
      return id
    }
    async function activity(libraryId: string, key: string, sourceNamespace: string) {
      const id = randomUUID()
      const draftId = randomUUID()
      const content = createMissaoSaberDraft('missao-saber-explorador-bloco-repete', randomUUID)
      const contentSha256 = sha256Hex(canonicalJson(content))
      const idMap = {
        'criterion:principal': content.criteria[0]!.id,
        'variant:familia': content.variants[0]!.id,
      }
      await h.connection.db.insert(activities).values({
        id,
        libraryId,
        currentRevisionId: null,
        createdBy: actor,
        createdAt: now,
        updatedAt: now,
      })
      await h.connection.db.insert(activityDrafts).values({
        id: draftId,
        activityId: id,
        version: 3,
        content,
        contentSha256,
        state: 'active',
        updatedBy: actor,
        createdAt: now,
        updatedAt: now,
      })
      await h.connection.db
        .insert(activityDraftAuthors)
        .values({ draftId, actorId: actor, firstAt: now })
      await h.connection.db.insert(activityManifestActivities).values({
        libraryId,
        sourceNamespace,
        sourceKey: key,
        activityId: id,
        contentVersion: 2,
        version: 4,
        lastImportedSha256: contentSha256,
        idMap,
        createdAt: now,
        updatedAt: now,
      })
      return { id, draftId, content, contentSha256, idMap }
    }
    async function pair(band: MissaoSaberConsolidationBand = 'explorador') {
      const mapping = MISSAO_SABER_CONSOLIDATION.find((row) => row.band === band)!
      const sourceId = await library(mapping.sourceKey, 8)
      const targetId = await library(mapping.targetKey, 3)
      for (const binding of [
        {
          libraryId: sourceId,
          sourceNamespace: 'informach.missao-saber',
          sourceKey: mapping.sourceKey,
        },
        {
          libraryId: targetId,
          sourceNamespace: 'informach.missao-saber.acervo',
          sourceKey: mapping.targetKey,
        },
      ])
        await h.connection.db.insert(activityManifestLibraries).values({
          ...binding,
          contentVersion: 1,
          version: 2,
          lastImportedSha256: 'a'.repeat(64),
          createdAt: now,
          updatedAt: now,
        })
      const source = []
      for (const key of mapping.activityKeys)
        source.push(await activity(sourceId, key, 'informach.missao-saber'))
      const target = await activity(targetId, `prova-${band}`, 'informach.missao-saber.acervo')
      return { band, sourceId, targetId, source, target }
    }
    async function previewFor(band: MissaoSaberConsolidationBand = 'explorador') {
      const bands = [band]
      const preview = await repo.preview({ bands })
      return {
        preview,
        command: { bands, operationId: randomUUID(), expectedFingerprint: preview.fingerprint },
      }
    }
    async function stored() {
      return {
        libraries: await h.connection.db
          .select()
          .from(activityLibraries)
          .orderBy(activityLibraries.id),
        activities: await h.connection.db.select().from(activities).orderBy(activities.id),
        drafts: await h.connection.db.select().from(activityDrafts).orderBy(activityDrafts.id),
        authors: await h.connection.db
          .select()
          .from(activityDraftAuthors)
          .orderBy(activityDraftAuthors.draftId),
        bindings: await h.connection.db
          .select()
          .from(activityManifestActivities)
          .orderBy(activityManifestActivities.activityId),
        libraryBindings: await h.connection.db
          .select()
          .from(activityManifestLibraries)
          .orderBy(activityManifestLibraries.sourceKey),
        operations: await h.connection.db.select().from(activityLibraryOperations),
      }
    }
    async function editorialPreview(
      draft: Awaited<ReturnType<typeof activity>>,
      libraryVersion: number,
    ) {
      const id = randomUUID()
      await h.connection.db.insert(activityPreviews).values({
        id,
        draftId: draft.draftId,
        draftVersion: 3,
        libraryVersion,
        content: draft.content,
        contentSha256: draft.contentSha256,
        ready: true,
        issues: [],
        materials: [],
        createdBy: actor,
        createdAt: now,
      })
      return id
    }

    test('prévia não escreve; move UUIDs e bindings sem tocar rascunhos, autores, idMap ou trilhas', async () => {
      const p = await pair()
      const previewId = await editorialPreview(p.source[0]!, 17)
      const [track] = await h.connection.db
        .insert(editorialTracks)
        .values({
          name: 'Trilha de repetição',
          objective: 'Investigar padrões de repetição com figuras.',
          audience: 'kids',
          ageBand: 'explorador',
          status: 'draft',
          createdByUserId: actor,
        })
        .returning()
      const [trackItem] = await h.connection.db
        .insert(editorialTrackItems)
        .values({
          trackId: track!.id,
          kind: 'activity',
          activityId: p.source[0]!.id,
          position: 0,
        })
        .returning()
      const before = await stored()
      const { preview, command } = await previewFor()
      expect(preview.canApply).toBe(true)
      expect(await stored()).toEqual(before)
      const result = await repo.apply(actor, command)
      expect(result.consolidated[0]!.activityIds).toEqual(p.source.map((row) => row.id).sort())
      expect(result.consolidated[0]!.targetVersion).toBe(18)
      const after = await stored()
      expect(after.drafts).toEqual(before.drafts)
      expect(after.authors).toEqual(before.authors)
      expect(after.activities.map((row) => row.id)).toEqual(before.activities.map((row) => row.id))
      expect(after.activities.every((row) => row.libraryId === p.targetId)).toBe(true)
      expect(after.libraries.find((row) => row.id === p.sourceId)?.state).toBe('archived')
      expect(after.libraries.find((row) => row.id === p.targetId)?.state).toBe('draft')
      expect(after.libraryBindings.every((row) => row.libraryId === p.targetId)).toBe(true)
      for (const row of before.bindings) {
        const moved = after.bindings.find((item) => item.activityId === row.activityId)!
        expect(moved.idMap).toEqual(row.idMap)
        expect(moved.lastImportedSha256).toBe(row.lastImportedSha256)
        expect(moved.contentVersion).toBe(row.contentVersion)
      }
      expect((await h.connection.db.select().from(activityPreviews))[0]?.id).toBe(previewId)
      expect((await h.connection.db.select().from(activityPreviews))[0]?.libraryVersion).toBe(17)
      expect(await h.connection.db.select().from(editorialTrackItems)).toEqual([trackItem!])
      expect(after.operations).toHaveLength(1)
      expect((await repo.preview({ bands: ['explorador'] })).canApply).toBe(false)
    })

    test('replay concorrente é um só; ator ou comando diferentes recusam a mesma operação', async () => {
      await pair()
      const { command } = await previewFor()
      const [first, replay] = await Promise.all([
        repo.apply(actor, command),
        repo.apply(actor, command),
      ])
      expect(first).toEqual(replay)
      expect((await stored()).operations).toHaveLength(1)
      await expect(repo.apply(randomUUID(), command)).rejects.toMatchObject({
        code: 'OPERATION_CONFLICT',
      })
      await expect(repo.apply(actor, { ...command, bands: ['inventor'] })).rejects.toMatchObject({
        code: 'OPERATION_CONFLICT',
      })
    })

    test('mudança no rascunho após a prévia exige nova conferência e não move nada', async () => {
      const p = await pair()
      const { command } = await previewFor()
      const draft = p.source[0]!
      const content = { ...draft.content, title: 'Título editorial atualizado' }
      await h.connection.db
        .update(activityDrafts)
        .set({
          version: 4,
          content,
          contentSha256: sha256Hex(canonicalJson(content)),
        })
        .where(eq(activityDrafts.id, draft.draftId))
      const before = await stored()
      await expect(repo.apply(actor, command)).rejects.toMatchObject({ code: 'STALE_PREVIEW' })
      expect(await stored()).toEqual(before)
    })

    test.each([
      'source',
      'target',
    ] as const)('biblioteca %s publicada fica pendente, inclusive se voltou a draft', async (side) => {
      const p = await pair()
      const id = side === 'source' ? p.sourceId : p.targetId
      await h.connection.db
        .update(activityLibraries)
        .set({ state: 'draft', publishedAt: now })
        .where(eq(activityLibraries.id, id))
      const { preview, command } = await previewFor()
      expect(preview.blockers.some((row) => row.code === 'NOT_UNPUBLISHED_DRAFT')).toBe(true)
      const before = await stored()
      await expect(repo.apply(actor, command)).rejects.toMatchObject({ code: 'BLOCKED' })
      expect(await stored()).toEqual(before)
    })

    test('revisão histórica sem currentRevisionId também bloqueia; nunca reescreve publicação', async () => {
      const p = await pair()
      const draft = p.source[0]!
      const previewId = await editorialPreview(draft, 8)
      const reviewer = randomUUID()
      const reviewId = randomUUID()
      await h.connection.db.insert(activityEditorialReviews).values({
        id: reviewId,
        previewId,
        reviewerId: reviewer,
        contentSha256: draft.contentSha256,
        decision: 'approved',
        summary: 'Revisão anterior preservada.',
        criteria: [],
        qualification: [],
        createdAt: now,
      })
      await h.connection.db.insert(activityRevisions).values({
        id: randomUUID(),
        activityId: draft.id,
        libraryId: p.sourceId,
        number: 1,
        title: draft.content.title,
        content: draft.content,
        contentSha256: draft.contentSha256,
        materials: [],
        previewId,
        reviewId,
        publishedBy: actor,
        approvedBy: reviewer,
        publishedAt: now,
      })
      const { preview, command } = await previewFor()
      expect(preview.blockers.some((row) => row.message.includes('activity_revisions'))).toBe(true)
      await expect(repo.apply(actor, command)).rejects.toMatchObject({ code: 'BLOCKED' })
      expect(await h.connection.db.select().from(activityRevisions)).toHaveLength(1)
    })

    test('atividade já importada no destino impede cópia ou fusão por título', async () => {
      const p = await pair()
      await activity(
        p.targetId,
        MISSAO_SABER_CONSOLIDATION[0].activityKeys[0],
        'informach.missao-saber',
      )
      const { preview, command } = await previewFor()
      expect(preview.blockers.some((row) => row.code === 'ACTIVITY_IDENTITY_COLLISION')).toBe(true)
      const before = await stored()
      await expect(repo.apply(actor, command)).rejects.toMatchObject({ code: 'BLOCKED' })
      expect(await stored()).toEqual(before)
    })

    test('licença revogada e JSON de direitos aninhado também bloqueiam', async () => {
      const p = await pair()
      const sourceId = randomUUID()
      const profileId = randomUUID()
      await h.connection.db.insert(accessGrantSources).values({
        kind: 'manual',
        id: sourceId,
        version: 1,
        state: 'revoked',
        beneficiaryKind: 'profile',
        beneficiaryId: profileId,
        profileCapacity: null,
        updatedAt: now,
      })
      await h.connection.db.insert(accessGrants).values({
        id: randomUUID(),
        sourceKind: 'manual',
        sourceId,
        sourceVersion: 1,
        beneficiaryKind: 'profile',
        beneficiaryId: profileId,
        resource: { kind: 'activity_library', libraryId: p.sourceId, catalogAudience: 'family' },
        actions: ['read'],
        startsAt: now,
        endsAt: null,
        policyVersion: 'test',
        status: 'revoked',
        revokedAt: now,
      })
      await h.connection.db.insert(accessRightsOperations).values({
        id: randomUUID(),
        requestHash: 'b'.repeat(64),
        resultVersion: 1,
        result: { sources: [{ resource: { libraryId: p.targetId } }] },
        createdAt: now,
      })
      const { preview, command } = await previewFor()
      expect(preview.blockers.some((row) => row.message.includes('access_grants.resource'))).toBe(
        true,
      )
      expect(
        preview.blockers.some((row) => row.message.includes('access_rights_operations.result')),
      ).toBe(true)
      await expect(repo.apply(actor, command)).rejects.toMatchObject({ code: 'BLOCKED' })
    })

    test('demonstração e sugestão sem FK histórica bloqueiam pelo UUID da atividade', async () => {
      const p = await pair()
      const staleLibrary = randomUUID()
      await h.connection.db.insert(activityGuardianDemos).values({
        id: randomUUID(),
        accountId: actor,
        libraryId: staleLibrary,
        activityId: p.source[0]!.id,
        revisionId: randomUUID(),
        variantId: randomUUID(),
        operationId: randomUUID(),
        createdAt: now,
      })
      await h.connection.db.insert(activitySuggestions).values({
        id: randomUUID(),
        profileId: randomUUID(),
        libraryId: staleLibrary,
        activityId: p.target.id,
        revisionId: randomUUID(),
        suggestedByAccountId: actor,
        authorizationVersion: 1,
        operationId: randomUUID(),
        requestHash: 'c'.repeat(64),
        state: 'open',
        createdAt: now,
      })
      const { preview, command } = await previewFor()
      expect(
        preview.blockers.some((row) => row.message.includes('activity_guardian_demos.activity_id')),
      ).toBe(true)
      expect(
        preview.blockers.some((row) => row.message.includes('activity_suggestions.activity_id')),
      ).toBe(true)
      await expect(repo.apply(actor, command)).rejects.toMatchObject({ code: 'BLOCKED' })
    })

    test.each([
      'grant',
      'binding',
    ] as const)('escritor concorrente de %s impede a conferência sem efeitos parciais', async (writerKind) => {
      const p = await pair()
      const otherLibrary = await library(`outra-${randomUUID()}`)
      const sourceId = randomUUID()
      const profileId = randomUUID()
      await h.connection.db.insert(accessGrantSources).values({
        kind: 'manual',
        id: sourceId,
        version: 1,
        state: 'confirmed',
        beneficiaryKind: 'profile',
        beneficiaryId: profileId,
        profileCapacity: null,
        updatedAt: now,
      })
      const { preview, command } = await previewFor()
      expect(preview.canApply).toBe(true)
      const before = await stored()
      const begun = Promise.withResolvers<void>()
      const release = Promise.withResolvers<void>()
      const writer = h.connection.db.transaction(async (tx) => {
        if (writerKind === 'grant')
          await tx.insert(accessGrants).values({
            id: randomUUID(),
            sourceKind: 'manual',
            sourceId,
            sourceVersion: 1,
            beneficiaryKind: 'profile',
            beneficiaryId: profileId,
            resource: {
              kind: 'activity_library',
              libraryId: p.sourceId,
              catalogAudience: 'family',
            },
            actions: ['read'],
            startsAt: now,
            endsAt: null,
            policyVersion: 'test',
            status: 'active',
          })
        else
          await tx.insert(activityManifestLibraries).values({
            libraryId: otherLibrary,
            sourceNamespace: 'informach.missao-saber',
            sourceKey: 'missao-saber-explorador',
            contentVersion: 1,
            version: 1,
            lastImportedSha256: 'a'.repeat(64),
            createdAt: now,
            updatedAt: now,
          })
        begun.resolve()
        await release.promise
      })
      try {
        await Promise.race([begun.promise, writer])
        await expect(repo.apply(actor, command)).rejects.toMatchObject({ code: 'CATALOG_BUSY' })
        expect(await stored()).toEqual(before)
      } finally {
        release.resolve()
        await writer
      }
      expect((await repo.preview({ bands: ['explorador'] })).canApply).toBe(false)
    })

    test('os três pares são atômicos: uma faixa pendente não altera as demais', async () => {
      await pair('explorador')
      await pair('construtor')
      const inventor = await pair('inventor')
      await h.connection.db
        .update(activityLibraries)
        .set({ state: 'published', publishedAt: now })
        .where(eq(activityLibraries.id, inventor.targetId))
      const preview = await repo.preview()
      expect(preview.pairs).toHaveLength(3)
      const before = await stored()
      await expect(
        repo.apply(actor, { operationId: randomUUID(), expectedFingerprint: preview.fingerprint }),
      ).rejects.toMatchObject({ code: 'BLOCKED' })
      expect(await stored()).toEqual(before)
    })

    test('pauta editorial e papéis de biblioteca exigem revisão específica', async () => {
      const p = await pair()
      await h.connection.db.insert(editorialItems).values({
        kind: 'atividade',
        title: 'Pauta anterior da atividade',
        audience: 'kids',
        targetKind: 'activity',
        targetId: p.source[0]!.id,
        targetParentId: p.sourceId,
        createdByUserId: actor,
        createdByName: 'Operador de teste',
      })
      await h.connection.db.insert(contentRoles).values({
        targetKind: 'library',
        targetId: p.targetId,
        userId: actor,
        userName: 'Operador de teste',
        role: 'autor',
        assignedByUserId: actor,
      })
      const { preview, command } = await previewFor()
      expect(
        preview.blockers.some((row) => row.message.includes('editorial_items.target_parent_id')),
      ).toBe(true)
      expect(preview.blockers.some((row) => row.message.includes('content_roles.target_id'))).toBe(
        true,
      )
      const before = await stored()
      await expect(repo.apply(actor, command)).rejects.toMatchObject({ code: 'BLOCKED' })
      expect(await stored()).toEqual(before)
      expect(await h.connection.db.select().from(editorialItems)).toHaveLength(1)
      expect(await h.connection.db.select().from(contentRoles)).toHaveLength(1)
    })

    test('falha SQL depois de mover a primeira faixa reverte todo o conjunto e o ledger', async () => {
      await pair('explorador')
      await pair('construtor')
      await pair('inventor')
      const preview = await repo.preview()
      expect(preview.canApply).toBe(true)
      const before = await stored()
      // Falha provocada somente no banco descartável, no segundo par, depois das primeiras escritas.
      await h.connection.db.execute(sql`create function members.consolidation_test_fail()
        returns trigger language plpgsql as $$
        begin
          if new.slug = 'missao-saber-acervo-construtor' then
            raise exception 'falha simulada na segunda faixa';
          end if;
          return new;
        end $$`)
      await h.connection.db.execute(sql`create trigger consolidation_test_fail
        before update on members.activity_libraries
        for each row execute function members.consolidation_test_fail()`)
      try {
        await expect(
          repo.apply(actor, {
            operationId: randomUUID(),
            expectedFingerprint: preview.fingerprint,
          }),
        ).rejects.toThrow()
        expect(await stored()).toEqual(before)
      } finally {
        await h.connection.db.execute(
          sql`drop trigger consolidation_test_fail on members.activity_libraries`,
        )
        await h.connection.db.execute(sql`drop function members.consolidation_test_fail()`)
      }
    })

    test('referência desconhecida no catálogo SQL exige revisão em vez de ser ignorada', async () => {
      const p = await pair()
      // Tabela apenas no banco descartável para simular uma nova dependência futura.
      await h.connection.db.execute(
        sql`create table members.consolidation_future_history (activity_id uuid not null)`,
      )
      try {
        await h.connection.db.execute(
          sql`insert into members.consolidation_future_history values (${p.source[0]!.id}::uuid)`,
        )
        const { preview, command } = await previewFor()
        expect(
          preview.blockers.some((row) =>
            row.message.includes('consolidation_future_history.activity_id'),
          ),
        ).toBe(true)
        await expect(repo.apply(actor, command)).rejects.toMatchObject({ code: 'BLOCKED' })
      } finally {
        await h.connection.db.execute(sql`drop table members.consolidation_future_history`)
      }
    })
  },
)
