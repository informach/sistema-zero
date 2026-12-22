import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityPlayerViewSchema,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import { ActivityDraftContentSchema } from '@sistemazero/core/activity-library'
import {
  ACTIVITY_MANIFEST_MAX_BYTES,
  type ActivityManifest,
  type ActivityManifestResolution,
  ActivityManifestSchema,
  type ApplyActivityManifestCommand,
  materializeActivityManifestContent,
  type PreviewActivityManifestCommand,
} from '@sistemazero/core/activity-manifests'
import { createMissaoSaberManifestFiles } from '@sistemazero/core/activity-manifests/pilot'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import { ActivityManifestService } from '../../src/application/activity-library/activity-manifests.service'
import { canonicalJson } from '../../src/domain/shared/stable-json'
import { DrizzleActivityManifestRepository } from '../../src/infrastructure/persistence/drizzle/activity-manifests.repository'
import {
  accessGrants,
  activities,
  activityAttempts,
  activityDraftAuthors,
  activityDrafts,
  activityEditorialReviews,
  activityLibraries,
  activityLibraryOperations,
  activityManifestActivities,
  activityManifestLibraries,
  activityPreviews,
  activityRevisions,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

type LibraryManifest = Extract<ActivityManifest, { kind: 'library' }>
const seed = createMissaoSaberManifestFiles().find((file) => file.manifest.kind === 'library')!
  .manifest as LibraryManifest
function fresh(): LibraryManifest {
  const key = `prova-${randomUUID()}`
  return ActivityManifestSchema.parse({
    ...seed,
    sourceNamespace: 'tests.manifests',
    key,
    library: { ...seed.library, slug: key },
    activities: seed.activities.map((entry) => ({
      ...entry,
      sourceNamespace: 'tests.manifests',
    })),
  }) as LibraryManifest
}
const titleChange = (manifest: LibraryManifest, title: string): LibraryManifest => ({
  ...manifest,
  contentVersion: manifest.contentVersion + 1,
  activities: manifest.activities.map((entry, index) =>
    index
      ? entry
      : {
          ...entry,
          contentVersion: entry.contentVersion + 1,
          content: { ...entry.content, title },
        },
  ),
})
const previewCommand = (
  manifest: ActivityManifest,
  targetLibraryId: string | null = null,
): PreviewActivityManifestCommand => ({ manifest, targetLibraryId })

describe.skipIf(!accessRightsDatabaseUrl)(
  'manifestos editoriais: PostgreSQL e fluxo real de autoria',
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

    async function prepared(
      command: PreviewActivityManifestCommand,
      resolutions: readonly ActivityManifestResolution[] = [],
    ): Promise<ApplyActivityManifestCommand> {
      const preview = await service.preview(command)
      return {
        ...command,
        operationId: randomUUID(),
        expectedFingerprint: preview.fingerprint,
        resolutions,
      }
    }
    const importFile = async (manifest: LibraryManifest) =>
      service.apply(h.author, await prepared(previewCommand(manifest)))
    async function effects() {
      return {
        libraries: (await h.db.select({ id: activityLibraries.id }).from(activityLibraries)).length,
        drafts: (await h.db.select({ id: activityDrafts.id }).from(activityDrafts)).length,
        operations: (
          await h.db
            .select({ id: activityLibraryOperations.requestId })
            .from(activityLibraryOperations)
        ).length,
        bindings: (
          await h.db
            .select({ id: activityManifestActivities.activityId })
            .from(activityManifestActivities)
        ).length,
        libraryBindings: (
          await h.db
            .select({ id: activityManifestLibraries.libraryId })
            .from(activityManifestLibraries)
        ).length,
        previews: (await h.db.select({ id: activityPreviews.id }).from(activityPreviews)).length,
        reviews: (
          await h.db.select({ id: activityEditorialReviews.id }).from(activityEditorialReviews)
        ).length,
        revisions: (await h.db.select({ id: activityRevisions.id }).from(activityRevisions)).length,
        grants: (await h.db.select({ id: accessGrants.id }).from(accessGrants)).length,
        attempts: (await h.db.select({ id: activityAttempts.id }).from(activityAttempts)).length,
        rewards: (await h.db.select({ id: xpEvents.id }).from(xpEvents)).length,
      }
    }

    test('repara uma cópia importada incompatível sem interpretar nem publicar o conteúdo antigo', async () => {
      const manifest = fresh()
      const item = (await importFile(manifest)).items[0]!
      const [draft] = await h.db
        .select()
        .from(activityDrafts)
        .where(eq(activityDrafts.id, item.draftId))
      const legacy = { ...ActivityDraftContentSchema.parse(draft!.content), title: '' }
      const digest = sha256Hex(canonicalJson(legacy))
      expect(ActivityDraftContentSchema.safeParse(legacy).success).toBe(false)
      const command = previewCommand(titleChange(manifest, 'Pergunta revisada'))
      const refused = () =>
        expect(service.preview(command)).rejects.toMatchObject({
          code: 'ACTIVITY_MANIFEST_CONFLICT',
        })
      await h.db
        .update(activityDrafts)
        .set({ content: legacy })
        .where(eq(activityDrafts.id, item.draftId))
      // O selo gravado ainda confere com a origem, mas não com o corpo.
      await refused()
      await h.db
        .update(activityDrafts)
        .set({ contentSha256: digest })
        .where(eq(activityDrafts.id, item.draftId))
      // Uma edição local tem selo próprio e também deve bloquear a reposição.
      await refused()
      await h.db
        .update(activityManifestActivities)
        .set({ lastImportedSha256: digest })
        .where(eq(activityManifestActivities.activityId, item.activityId))
      const preview = await service.preview(command)
      expect(preview.items[0]).toMatchObject({
        status: 'update',
        currentContent: null,
        activityId: item.activityId,
        draftId: item.draftId,
      })
      const before = await effects()
      await service.apply(h.author, await prepared(command))
      const [after] = await h.db
        .select()
        .from(activityDrafts)
        .where(eq(activityDrafts.id, item.draftId))
      expect(ActivityDraftContentSchema.parse(after!.content).title).toBe('Pergunta revisada')
      expect(after!.version).toBe(draft!.version + 1)
      expect((await effects()).revisions).toBe(before.revisions)
      expect((await service.preview(command)).items[0]?.status).toBe('unchanged')
    })

    test('prévia não escreve; aplicar cria rascunhos normais sem publicar, revisar, acessar ou premiar', async () => {
      const manifest = fresh()
      const before = await effects()
      const preview = await service.preview(previewCommand(manifest))
      expect(preview.library.status).toBe('create')
      expect(preview.items.map((item) => item.status)).toEqual(['create', 'create', 'create'])
      expect(await effects()).toEqual(before)
      const result = await service.apply(h.author, {
        ...previewCommand(manifest),
        operationId: randomUUID(),
        expectedFingerprint: preview.fingerprint,
        resolutions: [],
      })
      expect(result.libraryStatus).toBe('created')
      expect((await h.libraryRepo.getLibrary(result.libraryId)).state).toBe('draft')
      const item = result.items[0]!
      const draft = await h.libraryRepo.getDraft(item.draftId)
      const [stored] = await h.db
        .select()
        .from(activityDrafts)
        .where(eq(activityDrafts.id, item.draftId))
      expect(stored?.contentSha256).toBe(sha256Hex(canonicalJson(draft.content)))
      expect(draft.state).toBe('active')
      const after = await effects()
      expect(after).toEqual({
        ...before,
        libraries: before.libraries + 1,
        drafts: before.drafts + 3,
        operations: before.operations + 1,
        bindings: before.bindings + 3,
        libraryBindings: before.libraryBindings + 1,
      })
      const edited = await h.libraryRepo.saveDraft(h.author, {
        requestId: randomUUID(),
        draftId: draft.id,
        expectedVersion: draft.version,
        content: ActivityDraftContentSchema.parse({
          ...draft.content,
          title: 'Editável na autoria normal',
        }),
      })
      expect(edited.content.title).toBe('Editável na autoria normal')
    })

    test('replay concorrente é um só; mesmo operationId com arquivo ou ator diferente recusa', async () => {
      const manifest = fresh()
      const command = await prepared(previewCommand(manifest))
      const [first, second] = await Promise.all([
        service.apply(h.author, command),
        service.apply(h.author, command),
      ])
      expect(first).toEqual(second)
      expect((await h.libraryRepo.listActivities(first.libraryId)).items).toHaveLength(3)
      await expect(service.apply(randomUUID(), command)).rejects.toMatchObject({
        code: 'ACTIVITY_MANIFEST_OPERATION_CONFLICT',
      })
      await expect(
        service.apply(h.author, { ...command, manifest: titleChange(manifest, 'Outro arquivo') }),
      ).rejects.toMatchObject({ code: 'ACTIVITY_MANIFEST_OPERATION_CONFLICT' })
      const draft = await h.libraryRepo.getDraft(first.items[0]!.draftId)
      await h.libraryRepo.saveDraft(h.author, {
        requestId: randomUUID(),
        draftId: draft.id,
        expectedVersion: draft.version,
        content: { ...draft.content, title: 'Alterado depois do recibo' },
      })
      expect(await service.apply(h.author, command)).toEqual(first)
    })

    test('importar igual mantém versões; atualizar reutiliza IDs e conserva itens ausentes', async () => {
      const manifest = fresh()
      const first = await importFile(manifest)
      const initial = await h.libraryRepo.getDraft(first.items[0]!.draftId)
      const unchangedPreview = await service.preview(previewCommand(manifest))
      expect(unchangedPreview.library.status).toBe('unchanged')
      expect(unchangedPreview.items.every((item) => item.status === 'unchanged')).toBe(true)
      const unchanged = await service.apply(h.author, await prepared(previewCommand(manifest)))
      expect(unchanged.items[0]?.status).toBe('unchanged')
      expect((await h.libraryRepo.getDraft(initial.id)).version).toBe(initial.version)
      const changed = titleChange(manifest, 'Novo título importado')
      const subset = { ...changed, activities: changed.activities.slice(0, 1) }
      const preview = await service.preview(previewCommand(subset))
      expect(preview.items[0]?.status).toBe('update')
      const applied = await service.apply(h.author, await prepared(previewCommand(subset)))
      const next = await h.libraryRepo.getDraft(applied.items[0]!.draftId)
      expect(next.content.title).toBe('Novo título importado')
      expect(next.content.objectives.map((item) => item.id)).toEqual(
        initial.content.objectives.map((item) => item.id),
      )
      expect(
        next.content.variants.map((item) => [item.id, item.steps.map((step) => step.id)]),
      ).toEqual(
        initial.content.variants.map((item) => [item.id, item.steps.map((step) => step.id)]),
      )
      expect((await h.libraryRepo.listActivities(first.libraryId)).items).toHaveLength(3)
    })

    test('edição manual exige keep/replace; decisão ausente não grava nem os novos itens', async () => {
      const manifest = fresh()
      const first = await importFile(manifest)
      const draft = await h.libraryRepo.getDraft(first.items[0]!.draftId)
      await h.libraryRepo.saveDraft(h.author, {
        requestId: randomUUID(),
        draftId: draft.id,
        expectedVersion: draft.version,
        content: { ...draft.content, title: 'Título manual preservado' },
      })
      const changed = titleChange(manifest, 'Título do arquivo novo')
      const newEntry = { ...changed.activities[0]!, key: 'atividade-acrescentada' }
      const next = { ...changed, activities: [...changed.activities, newEntry] }
      const command = await prepared(previewCommand(next))
      const before = await effects()
      await expect(service.apply(h.author, command)).rejects.toMatchObject({
        code: 'ACTIVITY_MANIFEST_CONFLICT',
      })
      expect(await effects()).toEqual(before)
      const resolution = {
        kind: 'activity' as const,
        sourceNamespace: manifest.activities[0]!.sourceNamespace,
        key: manifest.activities[0]!.key,
        action: 'keep' as const,
      }
      const kept = await service.apply(h.author, { ...command, resolutions: [resolution] })
      expect(kept.items[0]?.status).toBe('kept')
      expect((await h.libraryRepo.getDraft(draft.id)).content.title).toBe(
        'Título manual preservado',
      )
      expect(kept.items.at(-1)?.status).toBe('created')
      const replace = await prepared(previewCommand(next), [{ ...resolution, action: 'replace' }])
      const importer = randomUUID()
      await service.apply(importer, replace)
      expect((await h.libraryRepo.getDraft(draft.id)).content.title).toBe('Título do arquivo novo')
      const authors = await h.db
        .select()
        .from(activityDraftAuthors)
        .where(eq(activityDraftAuthors.draftId, draft.id))
      expect(authors.map((row) => row.actorId)).toContain(h.author)
      expect(authors.map((row) => row.actorId)).toContain(importer)
    })

    test('fingerprint vence com alteração de metadados, draft, vínculo ou item ausente do arquivo', async () => {
      const manifest = fresh()
      const first = await importFile(manifest)
      const subset = {
        ...titleChange(manifest, 'Importação depois da prévia'),
        activities: titleChange(manifest, 'Importação depois da prévia').activities.slice(0, 1),
      }
      const staleMetadata = await prepared(previewCommand(subset))
      const library = await h.libraryRepo.getLibrary(first.libraryId)
      await h.libraryRepo.updateLibrary(h.author, {
        requestId: randomUUID(),
        libraryId: library.id,
        expectedVersion: library.version,
        title: 'Metadados modificados',
        description: library.description,
        curriculumFramework: library.curriculumFramework,
      })
      await expect(service.apply(h.author, staleMetadata)).rejects.toMatchObject({
        code: 'ACTIVITY_MANIFEST_PREVIEW_STALE',
      })
      const keepLibrary: ActivityManifestResolution = {
        kind: 'library',
        sourceNamespace: manifest.sourceNamespace,
        key: manifest.key,
        action: 'keep',
      }
      const staleDraft = await prepared(previewCommand(subset), [keepLibrary])
      const draft = await h.libraryRepo.getDraft(first.items[0]!.draftId)
      await h.libraryRepo.saveDraft(h.author, {
        requestId: randomUUID(),
        draftId: draft.id,
        expectedVersion: draft.version,
        content: { ...draft.content, description: 'Mudança concorrente no rascunho.' },
      })
      await expect(service.apply(h.author, staleDraft)).rejects.toMatchObject({
        code: 'ACTIVITY_MANIFEST_PREVIEW_STALE',
      })
      const staleBinding = await prepared(previewCommand(subset))
      await h.db
        .update(activityManifestActivities)
        .set({ version: sql`${activityManifestActivities.version} + 1` })
        .where(eq(activityManifestActivities.activityId, first.items[0]!.activityId))
      await expect(service.apply(h.author, staleBinding)).rejects.toMatchObject({
        code: 'ACTIVITY_MANIFEST_PREVIEW_STALE',
      })
      const staleAbsent = await prepared(previewCommand(subset))
      await h.libraryRepo.createDraft(h.author, {
        requestId: randomUUID(),
        libraryId: first.libraryId,
        title: 'Criada depois da prévia, ausente do arquivo',
      })
      await expect(service.apply(h.author, staleAbsent)).rejects.toMatchObject({
        code: 'ACTIVITY_MANIFEST_PREVIEW_STALE',
      })
    })

    test('falha SQL no segundo item reverte biblioteca, primeiro rascunho, vínculos e ledger', async () => {
      const base = fresh()
      const manifest = {
        ...base,
        activities: base.activities.map((entry, index) =>
          index === 1
            ? { ...entry, content: { ...entry.content, title: 'Falha planejada da prova' } }
            : entry,
        ),
      }
      const command = await prepared(previewCommand(manifest))
      const before = await effects()
      await h.db.execute(
        sql`alter table members.activity_drafts add constraint manifest_fixture_fail_ck check (content->>'title' <> 'Falha planejada da prova')`,
      )
      try {
        await expect(service.apply(h.author, command)).rejects.toBeDefined()
        expect(await effects()).toEqual(before)
      } finally {
        await h.db.execute(
          sql`alter table members.activity_drafts drop constraint manifest_fixture_fail_ck`,
        )
      }
      expect((await service.apply(h.author, command)).items).toHaveLength(3)
    })

    test('exportar manual não escreve; roundtrip reconhece biblioteca, atividade e UUID do contrato comum', async () => {
      const library = await h.authoring.library(null)
      const content = materializeActivityManifestContent(seed.activities[0]!.content, () =>
        randomUUID(),
      )
      const draft = await h.authoring.draftWith(library, content)
      // UUID aceito pelo contrato de identidade, sem exigir bits RFC de versão/variante.
      const manualActivityId = '11111111-2222-3333-4444-555555555555'
      await h.db.transaction(async (tx) => {
        const [old] = await tx.select().from(activities).where(eq(activities.id, draft.activityId))
        await tx.insert(activities).values({ ...old!, id: manualActivityId })
        await tx
          .update(activityDrafts)
          .set({ activityId: manualActivityId })
          .where(eq(activityDrafts.id, draft.id))
        await tx.delete(activities).where(eq(activities.id, draft.activityId))
      })
      const before = await effects()
      const exported = await service.exportLibrary(library.id)
      const individual = await service.exportActivity(manualActivityId)
      expect(await effects()).toEqual(before)
      expect(individual.key).toBe(`activity-${manualActivityId}`)
      expect(individual.sourceNamespace).toBe('sistema-zero.manual')
      const preview = await service.preview(previewCommand(exported, library.id))
      expect(preview.items[0]).toMatchObject({
        status: 'unchanged',
        activityId: manualActivityId,
        draftId: draft.id,
      })
      const applied = await service.apply(
        h.author,
        await prepared(previewCommand(exported, library.id)),
      )
      expect(applied.items[0]?.activityId).toBe(manualActivityId)
      expect((await h.libraryRepo.listActivities(library.id)).items).toHaveLength(1)
      expect((await h.libraryRepo.getDraft(draft.id)).content).toEqual(content)
    })

    test('nós acrescentados pelo editor sobrevivem ao export/reimport com o binding parcial', async () => {
      const first = await importFile(fresh())
      const draft = await h.libraryRepo.getDraft(first.items[0]!.draftId)
      const criterion = {
        ...draft.content.criteria[0]!,
        id: randomUUID(),
        statement: 'Novo critério do editor',
      }
      const objective = {
        ...draft.content.objectives[0]!,
        id: randomUUID(),
        criterionIds: [criterion.id],
      }
      const variant = {
        ...draft.content.variants[0]!,
        id: randomUUID(),
        title: 'Nova variante do editor',
        steps: draft.content.variants[0]!.steps.map((step) => ({
          ...step,
          id: randomUUID(),
          criterionIds: [criterion.id],
        })),
      }
      const step = {
        ...draft.content.variants[0]!.steps[0]!,
        id: randomUUID(),
        title: 'Etapa acrescentada na variante importada',
        criterionIds: [criterion.id],
      }
      const content = ActivityDraftContentSchema.parse({
        ...draft.content,
        criteria: [...draft.content.criteria, criterion],
        objectives: [...draft.content.objectives, objective],
        variants: [
          ...draft.content.variants.map((item, index) =>
            index ? item : { ...item, steps: [...item.steps, step] },
          ),
          variant,
        ],
      })
      await h.libraryRepo.saveDraft(h.author, {
        requestId: randomUUID(),
        draftId: draft.id,
        expectedVersion: draft.version,
        content,
      })
      const exported = await service.exportActivity(draft.activityId)
      const preview = await service.preview(previewCommand(exported, first.libraryId))
      expect(preview.items[0]?.status).toBe('unchanged')
      await service.apply(h.author, await prepared(previewCommand(exported, first.libraryId)))
      expect((await h.libraryRepo.getDraft(draft.id)).content).toEqual(content)
      expect(await service.exportActivity(draft.activityId)).toEqual(exported)
    })

    test('publicação e tentativa fixada permanecem; importer vira autor e não pode aprovar própria alteração', async () => {
      const manifest = fresh()
      const first = await importFile(manifest)
      const draft = await h.libraryRepo.getDraft(first.items[0]!.draftId)
      const preview = await h.libraryRepo.preview(h.author, {
        requestId: randomUUID(),
        draftId: draft.id,
        expectedVersion: draft.version,
      })
      expect(preview.issues).toEqual([])
      const publication = ActivityDraftContentSchema.parse(draft.content)
      const criteria = publication.variants.flatMap((variant) =>
        publication.criteria.map((criterion) => ({
          variantId: variant.id,
          criterionId: criterion.id,
          baseline: 'not_met' as const,
          solution: 'met' as const,
          note: '',
        })),
      )
      const review = await h.libraryRepo.recordReview(h.reviewer, {
        requestId: randomUUID(),
        previewId: preview.id,
        contentSha256: preview.contentSha256,
        decision: 'approved',
        summary: 'Conferido na prova de publicação.',
        criteria,
      })
      const revision = await h.libraryRepo.publish(h.author, {
        requestId: randomUUID(),
        draftId: draft.id,
        expectedVersion: draft.version,
        expectedCurrentRevisionId: null,
        previewId: preview.id,
        contentSha256: preview.contentSha256,
        reviewId: review.id,
      })
      const library = await h.libraryRepo.getLibrary(first.libraryId)
      await h.libraryRepo.changeLibraryState(h.author, {
        requestId: randomUUID(),
        libraryId: library.id,
        expectedVersion: library.version,
        action: 'publish',
      })
      const kid = h.child()
      await h.grantLibrary(library.id, kid.profileId)
      const page = LearnerLibraryPageSchema.parse(
        (await h.call(h.studentHeaders(kid), 'GET', '/members/activity-libraries')).body,
      )
      const card = page.items.find((item) => item.libraryId === library.id)!
      const started = await h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', {
        operationId: randomUUID(),
        revisionId: revision.id,
        variantId: publication.variants[0]!.id,
        origin: { kind: 'family_library', libraryLicenseId: card.libraryLicenseId },
      })
      expect(started.status).toBe(200)
      const attempt = ActivityPlayerViewSchema.parse(started.body)
      const importer = randomUUID()
      const changed = {
        ...titleChange(manifest, 'Rascunho ainda não publicado'),
        library: { ...manifest.library, title: 'Título novo no catálogo' },
      }
      const incoming = await service.preview(previewCommand(changed))
      expect(incoming.library.reason).toContain('imediatamente')
      await service.apply(importer, await prepared(previewCommand(changed)))
      const pinned = ActivityPlayerViewSchema.parse(
        (
          await h.call(
            h.studentHeaders(kid),
            'GET',
            `/members/activity-attempts/${attempt.attempt.id}`,
          )
        ).body,
      )
      expect(pinned.attempt.revisionId).toBe(revision.id)
      expect(pinned.content.title).toBe(attempt.content.title)
      expect(await h.libraryRepo.listRevisions(draft.activityId)).toHaveLength(1)
      expect((await h.libraryRepo.getDraft(draft.id)).content.title).toBe(
        'Rascunho ainda não publicado',
      )
      const next = await h.libraryRepo.getDraft(draft.id)
      const nextPreview = await h.libraryRepo.preview(h.author, {
        requestId: randomUUID(),
        draftId: next.id,
        expectedVersion: next.version,
      })
      await expect(
        h.libraryRepo.recordReview(importer, {
          requestId: randomUUID(),
          previewId: nextPreview.id,
          contentSha256: nextPreview.contentSha256,
          decision: 'approved',
          summary: 'Tentativa de aprovar a própria importação.',
          criteria,
        }),
      ).rejects.toMatchObject({ code: 'SELF_REVIEW' })
    })

    test('biblioteca arquivada bloqueia; rascunho arquivado só permite manter; origem manual não sequestra binding', async () => {
      const manifest = fresh()
      const first = await importFile(manifest)
      await h.db
        .update(activityDrafts)
        .set({ state: 'archived' })
        .where(eq(activityDrafts.id, first.items[0]!.draftId))
      const preview = await service.preview(
        previewCommand(titleChange(manifest, 'Arquivo diferente')),
      )
      expect(preview.items[0]?.allowedActions).toEqual(['keep'])
      const forged = {
        ...manifest.activities[1]!,
        schemaVersion: 1 as const,
        kind: 'activity' as const,
        sourceNamespace: 'sistema-zero.manual',
        key: `activity-${first.items[1]!.activityId}`,
      }
      const collision = await service.preview(previewCommand(forged, first.libraryId))
      expect(collision.items[0]).toMatchObject({ status: 'conflict', allowedActions: [] })
      await expect(
        service.apply(h.author, await prepared(previewCommand(forged, first.libraryId))),
      ).rejects.toMatchObject({ code: 'ACTIVITY_MANIFEST_CONFLICT' })
      const library = await h.libraryRepo.getLibrary(first.libraryId)
      await h.libraryRepo.changeLibraryState(h.author, {
        requestId: randomUUID(),
        libraryId: library.id,
        expectedVersion: library.version,
        action: 'archive',
      })
      const archived = await service.preview(previewCommand(manifest))
      expect(archived.library).toMatchObject({ status: 'conflict', allowedActions: [] })
    })

    test('atividade publicada sem rascunho exige criação explícita e nunca devolve ID de rascunho inexistente no keep', async () => {
      const first = await importFile(fresh())
      const draft = await h.libraryRepo.getDraft(first.items[0]!.draftId)
      const preview = await h.libraryRepo.preview(h.author, {
        requestId: randomUUID(),
        draftId: draft.id,
        expectedVersion: draft.version,
      })
      const criteria = draft.content.variants.flatMap((variant) =>
        draft.content.criteria.map((criterion) => ({
          variantId: variant.id,
          criterionId: criterion.id,
          baseline: 'not_met' as const,
          solution: 'met' as const,
          note: '',
        })),
      )
      const review = await h.libraryRepo.recordReview(h.reviewer, {
        requestId: randomUUID(),
        previewId: preview.id,
        contentSha256: preview.contentSha256,
        decision: 'approved',
        summary: 'Revisão de publicação para a prova de recuperação.',
        criteria,
      })
      const revision = await h.libraryRepo.publish(h.author, {
        requestId: randomUUID(),
        draftId: draft.id,
        expectedVersion: draft.version,
        expectedCurrentRevisionId: null,
        previewId: preview.id,
        contentSha256: preview.contentSha256,
        reviewId: review.id,
      })
      const exported = await service.exportActivity(draft.activityId)
      if (exported.kind !== 'activity') throw new Error('A prova exige um arquivo de atividade.')
      // Montagem legada declarada: mantém íntegros revisão, preview e review, mas deixa a atividade
      // publicada sem rascunho atual. A API normal não cria esse estado; o import precisa recusá-lo
      // com keep ou abrir um rascunho novo explicitamente, preservando todo o histórico.
      await h.db.transaction(async (tx) => {
        const [original] = await tx
          .select()
          .from(activities)
          .where(eq(activities.id, draft.activityId))
        const parkingId = randomUUID()
        await tx.insert(activities).values({ ...original!, id: parkingId, currentRevisionId: null })
        await tx
          .update(activityDrafts)
          .set({ activityId: parkingId })
          .where(eq(activityDrafts.id, draft.id))
        await tx
          .update(activityManifestActivities)
          .set({ lastImportedSha256: null })
          .where(eq(activityManifestActivities.activityId, draft.activityId))
      })
      const changed = {
        ...exported,
        contentVersion: exported.contentVersion + 1,
        content: { ...exported.content, title: 'Novo rascunho da atividade publicada' },
      }
      const command = previewCommand(changed, first.libraryId)
      const check = await service.preview(command)
      expect(check.items[0]).toMatchObject({
        status: 'conflict',
        draftId: null,
        allowedActions: ['replace'],
      })
      const resolution = {
        kind: 'activity' as const,
        sourceNamespace: changed.sourceNamespace,
        key: changed.key,
        action: 'keep' as const,
      }
      await expect(
        service.apply(h.author, await prepared(command, [resolution])),
      ).rejects.toMatchObject({ code: 'ACTIVITY_MANIFEST_CONFLICT' })
      expect(
        await h.db
          .select()
          .from(activityDrafts)
          .where(eq(activityDrafts.activityId, draft.activityId)),
      ).toEqual([])
      const applied = await service.apply(
        h.author,
        await prepared(command, [{ ...resolution, action: 'replace' }]),
      )
      expect(await h.libraryRepo.getDraft(applied.items[0]!.draftId)).toMatchObject({
        activityId: draft.activityId,
        state: 'active',
      })
      expect((await h.libraryRepo.listRevisions(draft.activityId)).map((item) => item.id)).toEqual([
        revision.id,
      ])
    })

    test('não liga bibliotecas por slug; projeto ou anexo recusa exportação inteira', async () => {
      const manifest = fresh()
      const first = await importFile(manifest)
      const stranger = { ...manifest, key: `${manifest.key}-outro` }
      const preview = await service.preview(previewCommand(stranger))
      expect(preview.library).toMatchObject({
        status: 'conflict',
        libraryId: null,
        allowedActions: [],
      })
      const existing = await h.libraryRepo.getLibrary(first.libraryId)
      await h.authoring.draftWith(
        existing,
        await h.authoring.content('Projeto que não deve desaparecer do export'),
      )
      const before = await effects()
      await expect(service.exportLibrary(existing.id)).rejects.toMatchObject({
        code: 'ACTIVITY_MANIFEST_NOT_PORTABLE',
        message: expect.stringContaining('Projeto que não deve desaparecer do export'),
      })
      expect(await effects()).toEqual(before)
    })

    test('origens diferentes criando o mesmo slug recebem conflito de conferência após rollback', async () => {
      const first = fresh()
      const second = { ...fresh(), library: { ...first.library } }
      const commands = await Promise.all([
        prepared(previewCommand(first)),
        prepared(previewCommand(second)),
      ])
      const before = await effects()
      const entered = Promise.withResolvers<void>()
      const release = Promise.withResolvers<void>()
      // Cerca sintética só da prova: permite os dois plans e retém os INSERTs até observar
      // duas escritas aguardando. Assim a UNIQUE real, e não apenas a releitura, resolve a corrida.
      const holder = h.db.transaction(async (tx) => {
        await tx.execute(sql`lock table members.activity_libraries in share mode`)
        entered.resolve()
        await release.promise
      })
      await entered.promise
      const applying = Promise.allSettled(
        commands.map((command) => service.apply(h.author, command)),
      )
      let waiting = 0
      try {
        const deadline = Date.now() + 3_000
        while (waiting < 2 && Date.now() < deadline) {
          const rows = await h.db.execute(
            sql`select count(*)::int as waiting from pg_locks where relation = 'members.activity_libraries'::regclass and mode = 'RowExclusiveLock' and not granted`,
          )
          waiting = Number(rows[0]?.waiting ?? 0)
          if (waiting < 2) await Bun.sleep(10)
        }
      } finally {
        release.resolve()
        await holder
      }
      const results = await applying
      expect(waiting).toBe(2)
      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
      const rejected = results.find(
        (result) => result.status === 'rejected',
      ) as PromiseRejectedResult
      expect(rejected.reason).toMatchObject({ code: 'ACTIVITY_MANIFEST_PREVIEW_STALE' })
      const after = await effects()
      expect(after.libraries).toBe(before.libraries + 1)
      expect(after.drafts).toBe(before.drafts + 3)
      expect(after.operations).toBe(before.operations + 1)
    })

    test('comparação de conteúdos atuais tem orçamento agregado sem tratar omissão como conteúdo vazio', async () => {
      const manifest = fresh()
      const first = await importFile(manifest)
      for (const item of first.items) {
        const draft = await h.libraryRepo.getDraft(item.draftId)
        const source = draft.content.variants[0]!
        const variants = []
        let content = draft.content
        while (Buffer.byteLength(JSON.stringify(content), 'utf8') < 760_000) {
          variants.push({
            ...source,
            id: randomUUID(),
            steps: Array.from({ length: 64 }, () => ({ ...source.steps[0]!, id: randomUUID() })),
          })
          content = ActivityDraftContentSchema.parse({ ...draft.content, variants })
        }
        expect(Buffer.byteLength(JSON.stringify(content), 'utf8')).toBeLessThan(1_000_000)
        await h.libraryRepo.saveDraft(h.author, {
          requestId: randomUUID(),
          draftId: draft.id,
          expectedVersion: draft.version,
          content,
        })
      }
      const before = await effects()
      const preview = await service.preview(previewCommand(manifest))
      expect(preview.items[0]?.currentContent).not.toBeNull()
      expect(preview.items[2]).toMatchObject({
        status: 'conflict',
        currentContent: null,
        reason: expect.stringContaining('limite de exibição'),
      })
      expect(Buffer.byteLength(JSON.stringify(preview), 'utf8')).toBeLessThan(
        ACTIVITY_MANIFEST_MAX_BYTES + 128 * 1024,
      )
      expect(await effects()).toEqual(before)
    })

    test('salvamento normal e apply concorrentes seguem a mesma ordem de travas e só um vence o CAS', async () => {
      const manifest = fresh()
      const first = await importFile(manifest)
      const draft = await h.libraryRepo.getDraft(first.items[0]!.draftId)
      const command = await prepared(
        previewCommand(titleChange(manifest, 'Importação concorrente')),
      )
      const results = await Promise.allSettled([
        service.apply(h.author, command),
        h.libraryRepo.saveDraft(h.author, {
          requestId: randomUUID(),
          draftId: draft.id,
          expectedVersion: draft.version,
          content: { ...draft.content, title: 'Edição concorrente' },
        }),
      ])
      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
      const failure = results.find(
        (result) => result.status === 'rejected',
      ) as PromiseRejectedResult
      expect(['VERSION_CONFLICT', 'ACTIVITY_MANIFEST_PREVIEW_STALE']).toContain(failure.reason.code)
    })
  },
)
