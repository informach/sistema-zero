import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ValidationError } from '@sistemazero/core/errors'
import {
  defaultLessonSection,
  evaluateLearning,
  type InteractiveBlock,
  isLearningManifest,
  type LessonDraft,
  type LessonDraftChange,
  readManifestStudioProjectExamples,
} from '@sistemazero/core/learning'
import type { PintaLessonModel } from '@sistemazero/core/learning/pinta-lesson-model'
import {
  createLessonAsset,
  type PintaWorkshopAsset,
  pintaAssetFromWire,
} from '@sistemazero/pinta/assets'
import { eq, sql } from 'drizzle-orm'
import {
  caminhoAula,
  listarArquivosAulas,
} from '../../../../docs/aulas-interativas-tecnico/qa/caminhos'
import { LearningImportService } from '../../src/application/learning/learning-import.service'
import { PintaLessonModelAuthoringService } from '../../src/application/learning/pinta-lesson-model-authoring.service'
import { importedLearningId } from '../../src/domain/learning/learning-import'
import { LessonDraftConflictError } from '../../src/domain/learning/lesson-draft.errors'
import { DrizzleContentAdminRepository } from '../../src/infrastructure/persistence/drizzle/content-admin.repository'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleLearningRepository } from '../../src/infrastructure/persistence/drizzle/learning.repository'
import { DrizzleLessonDraftRepository } from '../../src/infrastructure/persistence/drizzle/lesson-draft.repository'
import { memberStudioContentProjection } from '../../src/infrastructure/persistence/drizzle/member-studio-content-projection'
import {
  courses,
  lessonAttachments,
  lessonBlocks,
  lessonCompletions,
  lessonStructures,
  lessons,
  modules,
  studioSubmissions,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { parsePublishedLessonBlock } from '../../src/interfaces/http/lesson-draft.dtos'
import { createPintaModelAuthoringFixture } from '../fixtures/pinta-model-authoring'

const actor = randomUUID()

async function rejectionOf(operation: Promise<unknown>): Promise<unknown> {
  try {
    await operation
    return null
  } catch (error) {
    return error
  }
}
const interactive: InteractiveBlock = {
  kind: 'interactive',
  title: 'Ordene',
  instructions: 'Prepare e desenhe.',
  hints: [],
  required: true,
  activity: { type: 'html', html: '<p>Prepare e desenhe.</p>' },
  checkpoint: {
    prompt: 'O que vem primeiro?',
    choices: [
      { id: 'a', label: 'Preparar' },
      { id: 'b', label: 'Desenhar' },
    ],
    correctChoiceId: 'a',
    explanation: 'Preparar vem antes de desenhar.',
  },
}

/** Registered inside the upgrade suite, after actual migrations; all cases own their lesson fixtures. */
export function lessonDraftCases(getDb: () => Database) {
  let models: ReturnType<typeof createPintaModelAuthoringFixture>
  beforeAll(() => {
    models = createPintaModelAuthoringFixture()
  })
  afterAll(() => {
    models?.close()
  })
  async function fixture() {
    const db = getDb(),
      now = new Date(),
      courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID()
    await db.insert(courses).values({
      id: courseId,
      slug: courseId,
      title: 'Curso',
      audience: 'kids',
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(modules).values({
      id: moduleId,
      courseId,
      title: 'Módulo',
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(lessons).values({
      id: lessonId,
      moduleId,
      courseId,
      slug: 'aula',
      title: 'Publicada',
      sortOrder: 0,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    })
    const repo = new DrizzleLessonDraftRepository(db, parsePublishedLessonBlock)
    const reader = new DrizzleCourseRepository(db),
      content = new DrizzleContentAdminRepository(db)
    const change = (draft: LessonDraft, change: LessonDraftChange) =>
      repo.change(lessonId, actor, {
        expectedRevision: draft.revision,
        operationId: randomUUID(),
        change,
      })
    const publish = (draft: LessonDraft, ready: string[] = []) =>
      repo.publish(lessonId, actor, draft.revision, randomUUID(), ready)
    return { db, now, courseId, moduleId, lessonId, repo, reader, content, change, publish }
  }
  async function authorPinta(
    repo: DrizzleLessonDraftRepository,
    lessonId: string,
    blockId: string,
    content: { kind: 'pinta'; [key: string]: unknown },
    asset: PintaWorkshopAsset,
  ) {
    const before = await repo.read(lessonId)
    const saved = await repo.change(lessonId, actor, {
      expectedRevision: before.revision,
      operationId: randomUUID(),
      change: {
        type: 'block',
        sectionId: before.document.sections[0]?.id,
        block: {
          id: blockId,
          content: {
            ...content,
            initialAsset:
              before.document.blocks.find((block) => block.id === blockId)?.content.initialAsset ??
              null,
          },
        },
      },
    })
    const prepared = await models.prepare(asset)
    const draft = await new PintaLessonModelAuthoringService(repo, models.source).change(
      lessonId,
      actor,
      {
        expectedRevision: saved.revision,
        operationId: randomUUID(),
        change: { type: 'pinta-model', blockId, model: prepared.model },
      },
      prepared.sourceURL,
      AbortSignal.timeout(5000),
    )
    return { draft, model: prepared.model }
  }
  describe('shared lesson draft and atomic publication', () => {
    async function exampleFixture() {
      const f = await fixture()
      const project = {
        formatVersion: 2,
        id: 'same-project-id',
        kind: 'classic',
        name: 'Criar',
        files: { 'index.html': '', 'style.css': '', 'script.js': '' },
        installedExtensions: [],
      }
      const block = await f.content.createBlock(f.lessonId, 'studio', {
        kind: 'studio',
        initialProject: project,
        purpose: 'experiment',
      })
      const initial = await f.repo.read(f.lessonId)
      const section = initial.document.sections[0]
      if (!section) throw new Error('Expected a section')
      const draft = await f.change(initial, {
        type: 'structure',
        sections: initial.document.sections.map((part) =>
          part.id === section.id ? { ...part, workspaceBlockId: block.id } : part,
        ),
      })
      return { ...f, project, block, section, draft }
    }

    test('private examples use the real draft CAS and idempotency ledger without cross-workspace reuse', async () => {
      const f = await exampleFixture()
      const exampleId = randomUUID()
      const command = {
        expectedRevision: f.draft.revision,
        operationId: randomUUID(),
        change: {
          type: 'studio-example' as const,
          blockId: f.block.id,
          sectionId: f.section.id,
          role: 'solution' as const,
          action: { type: 'save' as const, exampleId, project: f.project },
        },
      }
      const first = await f.repo.change(f.lessonId, actor, command)
      const replay = await f.repo.change(f.lessonId, actor, command)
      expect(replay.revision).toBe(first.revision)
      expect(replay.document).toEqual(first.document)
      const stale = await rejectionOf(
        f.repo.change(f.lessonId, actor, { ...command, operationId: randomUUID() }),
      )
      expect(stale).toBeInstanceOf(LessonDraftConflictError)
      expect(stale).toMatchObject({ code: 'LESSON_DRAFT_CONFLICT' })
      const overwritten = await rejectionOf(
        f.repo.change(f.lessonId, actor, {
          ...command,
          change: {
            ...command.change,
            action: {
              ...command.change.action,
              project: { ...f.project, name: 'Different bytes' },
            },
          },
        }),
      )
      expect(overwritten).toBeInstanceOf(LessonDraftConflictError)
      expect(overwritten).toMatchObject({ code: 'LESSON_DRAFT_CONFLICT' })
      const other = await exampleFixture()
      const foreign = await rejectionOf(
        other.change(other.draft, {
          type: 'studio-example',
          blockId: other.block.id,
          sectionId: other.section.id,
          role: 'solution',
          action: { type: 'reuse', exampleId },
        }),
      )
      expect(foreign).toBeInstanceOf(ValidationError)
      expect(foreign).toMatchObject({
        code: 'VALIDATION_ERROR',
        message: expect.stringContaining('neste Estúdio'),
      })
      const final = await f.repo.read(f.lessonId)
      expect(final.revision).toBe(first.revision)
      expect(final.document).toEqual(first.document)
    })

    test('updating and publishing a section solution preserves every stored submission field', async () => {
      const f = await exampleFixture()
      const save = (draft: LessonDraft, exampleId: string, name: string) =>
        f.change(draft, {
          type: 'studio-example',
          blockId: f.block.id,
          sectionId: f.section.id,
          role: 'solution',
          action: { type: 'save', exampleId, project: { ...f.project, name } },
        })
      await f.publish(await save(f.draft, randomUUID(), 'Solução v1'))
      const [original] = await f.db
        .insert(studioSubmissions)
        .values({
          id: randomUUID(),
          userId: randomUUID(),
          subjectKind: 'learner_profile',
          accountId: randomUUID(),
          lessonId: f.lessonId,
          courseId: f.courseId,
          blockId: f.block.id,
          project: { ...f.project, name: 'Meu jogo original' },
          message: 'terminei!',
          score: 100,
          results: [{ checkId: 'loop', passed: true }],
          submittedAt: f.now,
          checkedAt: f.now,
          passedAt: f.now,
        })
        .returning()
      if (!original) throw new Error('Expected the existing student submission')
      const readSubmission = () =>
        f.db.select().from(studioSubmissions).where(eq(studioSubmissions.id, original.id))
      // A changed immutable snapshot gets a new ID through the section-example command.
      const nextExampleId = randomUUID()
      const updated = await save(await f.repo.read(f.lessonId), nextExampleId, 'Solução v2')
      expect(await readSubmission()).toEqual([original])
      await f.publish(updated)
      expect(await readSubmission()).toEqual([original])
      const published = await f.repo.readPublished(f.lessonId)
      expect(
        published.document.blocks.find((block) => block.id === f.block.id)?.content,
      ).toMatchObject({
        projectExamples: {
          sections: { [f.section.id]: { solutionExampleId: nextExampleId } },
          examples: { [nextExampleId]: { ...f.project, name: 'Solução v2' } },
        },
      })
    })

    test('large private examples are projected inside PostgreSQL and authoring snapshots stay complete', async () => {
      const f = await exampleFixture()
      const before = await f.reader.findLessonWithContent(f.lessonId)
      const privateMarker = 'PRIVATE_PROJECT_EXAMPLE_SQL_SENTINEL'
      const saved = await f.change(f.draft, {
        type: 'studio-example',
        blockId: f.block.id,
        sectionId: f.section.id,
        role: 'solution',
        action: {
          type: 'save',
          exampleId: randomUUID(),
          project: {
            ...f.project,
            files: { ...f.project.files, 'script.js': `//${privateMarker}${'x'.repeat(900_000)}` },
          },
        },
      })
      await f.publish(saved)
      const projected = await f.reader.findLessonWithContent(f.lessonId)
      const privateView = await f.reader.findLessonWithContent(f.lessonId, {
        includePrivateStudioAuthoring: true,
      })
      const published = await f.repo.readPublished(f.lessonId)
      expect(JSON.stringify(projected)).not.toContain(privateMarker)
      expect(JSON.stringify(privateView)).toContain(privateMarker)
      expect(JSON.stringify(published.document)).toContain(privateMarker)
      expect(projected?.blocks[0]?.contentRevision).toBe(before?.blocks[0]?.contentRevision)
      const [sizes] = await f.db
        .select({
          raw: sql<number>`octet_length(${lessonBlocks.content}::text)`,
          public: sql<number>`octet_length(${memberStudioContentProjection(lessonBlocks.content)}::text)`,
        })
        .from(lessonBlocks)
        .where(eq(lessonBlocks.id, f.block.id))
      expect(sizes?.raw).toBeGreaterThan(900_000)
      expect(sizes?.public).toBeLessThan(10_000)
      const tooLargeInitial = {
        ...f.project,
        files: { ...f.project.files, 'script.js': 'x'.repeat(1_300_000) },
      }
      await expect(
        f.content.updateBlock(f.block.id, 'studio', {
          kind: 'studio',
          initialProject: tooLargeInitial,
          purpose: 'experiment',
        }),
      ).rejects.toThrow('2 MiB')
      expect(
        await f.reader.findLessonWithContent(f.lessonId, { includePrivateStudioAuthoring: true }),
      ).toEqual(privateView)
      const fittingInitial = {
        ...f.project,
        files: { ...f.project.files, 'script.js': 'x'.repeat(1_150_000) },
      }
      expect(
        await f.content.updateBlock(f.block.id, 'studio', {
          kind: 'studio',
          initialProject: fittingInitial,
          purpose: 'experiment',
        }),
      ).not.toBeNull()
      const beforeNonStudio = await f.reader.findLessonWithContent(f.lessonId, {
        includePrivateStudioAuthoring: true,
      })
      await expect(
        f.content.createBlock(f.lessonId, 'rich_text', {
          kind: 'rich_text',
          markdown: 'x'.repeat(50_000),
        }),
      ).rejects.toThrow('2 MiB')
      expect(
        await f.reader.findLessonWithContent(f.lessonId, { includePrivateStudioAuthoring: true }),
      ).toEqual(beforeNonStudio)
      const structure = await new DrizzleLearningRepository(f.db).getStructure(f.lessonId)
      if (!structure) throw new Error('Expected a published structure')
      await expect(
        new DrizzleLearningRepository(f.db).saveStructure(
          f.lessonId,
          structure.revision,
          structure.sections.map((part) => ({ ...part, workspaceBlockId: null })),
        ),
      ).rejects.toThrow('parte')
    })

    test('republicar sem mudança não regrava blocos e editar um preserva as demais versões físicas', async () => {
      const f = await fixture()
      const create = (markdown: string) =>
        f.content.createBlock(f.lessonId, 'rich_text', { kind: 'rich_text', markdown })
      const first = await create('O começo')
      const second = await create('A conclusão')
      const versions = async () =>
        f.db
          .select({
            id: lessonBlocks.id,
            pos: lessonBlocks.sortOrder,
            rev: lessonBlocks.contentRevision,
            tx: sql<string>`xmin::text`,
          })
          .from(lessonBlocks)
          .where(eq(lessonBlocks.lessonId, f.lessonId))
          .orderBy(lessonBlocks.sortOrder)
      const start = await f.publish(await f.repo.read(f.lessonId))
      const before = await versions()
      expect(before.map((b) => b.id)).toEqual([first.id, second.id])
      const again = await f.publish(start)
      expect(await versions()).toEqual(before)
      const edit = await f.change(again, {
        type: 'block',
        block: { id: first.id, content: { kind: 'rich_text', markdown: 'A introdução' } },
      })
      await f.publish(edit)
      const after = await versions()
      expect(after[0]?.rev).not.toBe(before[0]?.rev)
      expect(after[0]?.tx).not.toBe(before[0]?.tx)
      expect(after[1]).toEqual(before[1])
      const remove = await f.change(await f.repo.read(f.lessonId), {
        type: 'remove-block',
        blockId: first.id,
      })
      await f.publish(remove)
      const shifted = (await versions()).find((b) => b.id === second.id)
      expect(shifted?.pos).toBe(0)
      expect(shifted?.rev).toBe(before[1]?.rev)
    })

    test('aula criada em rascunho passa a publicada pelo mesmo fluxo de revisão', async () => {
      const f = await fixture()
      await f.db.update(lessons).set({ isPublished: false }).where(eq(lessons.id, f.lessonId))
      const draft = await f.repo.read(f.lessonId)
      expect(draft.isPublished).toBe(false)

      const published = await f.publish(draft)
      expect(published.isPublished).toBe(true)
      expect((await f.repo.read(f.lessonId)).isPublished).toBe(true)
      expect((await f.reader.findLessonWithContent(f.lessonId))?.isPublished).toBe(true)
    })

    /**
     * "Trazer a versao publicada de volta" — contra Postgres REAL.
     *
     * ⚠️ O fake in-memory reimplementa isto em JS, entao nenhum teste de integracao alcanca as
     * colunas `previous_*` da migration 0089 nem o UPDATE que as grava e limpa.
     */
    test('restores the published lesson into the draft, and undoes it once', async () => {
      const f = await fixture()
      const bloco = await f.content.createBlock(f.lessonId, 'rich_text', {
        kind: 'rich_text',
        markdown: 'O que é uma variável',
      })
      const publicado = await f.repo.read(f.lessonId)
      expect(publicado.canUndoRestore).toBe(false)

      // Ela apaga o bloco sem querer — o publicado nao e tocado.
      const apagado = await f.change(publicado, { type: 'remove-block', blockId: bloco.id })
      expect(apagado.document.blocks.map((b) => b.id)).not.toContain(bloco.id)
      const noAr = await f.repo.readPublished(f.lessonId)
      expect(noAr.document.blocks.map((b) => b.id)).toContain(bloco.id)

      const restaurado = await f.repo.restorePublished(
        f.lessonId,
        actor,
        apagado.revision,
        randomUUID(),
        [bloco.id],
      )
      expect(restaurado.document.blocks.map((b) => b.id)).toContain(bloco.id)
      expect(restaurado.canUndoRestore).toBe(true)
      // O rascunho restaurado esta alinhado ao ar: a publicacao seguinte nao da conflito.
      expect((await f.publish(restaurado)).isPublished).toBe(true)

      // Publicar e uma alteracao: o desfazer sai de cena.
      const depoisDoPublish = await f.repo.read(f.lessonId)
      expect(depoisDoPublish.canUndoRestore).toBe(false)
      let falhou: unknown
      try {
        await f.repo.undoRestore(f.lessonId, actor, depoisDoPublish.revision, randomUUID())
      } catch (error) {
        falhou = error
      }
      expect(falhou).toBeInstanceOf(Error)
    })

    test('undo brings back the draft as it was before the restore', async () => {
      const f = await fixture()
      const bloco = await f.content.createBlock(f.lessonId, 'rich_text', {
        kind: 'rich_text',
        markdown: 'Resumo da aula',
      })
      const apagado = await f.change(await f.repo.read(f.lessonId), {
        type: 'remove-block',
        blockId: bloco.id,
      })
      const restaurado = await f.repo.restorePublished(
        f.lessonId,
        actor,
        apagado.revision,
        randomUUID(),
        'all',
      )
      const desfeito = await f.repo.undoRestore(
        f.lessonId,
        actor,
        restaurado.revision,
        randomUUID(),
      )
      expect(desfeito.document).toEqual(apagado.document)
      expect(desfeito.canUndoRestore).toBe(false)
    })

    test('old Studio authoring cannot replace an updated shared draft', async () => {
      const f = await fixture()
      const block = await f.content.createBlock(f.lessonId, 'studio', {
        kind: 'studio',
        initialProject: { formatVersion: 2, name: 'Atual', files: {} },
      })
      const draft = await f.repo.read(f.lessonId)
      const document = structuredClone(draft.document)
      document.blocks.find((b) => b.id === block.id)!.content.initialProject = {
        formatVersion: 1,
        name: 'Aba antiga',
        files: {},
      }
      let failure: unknown
      try {
        await f.repo.replace(f.lessonId, actor, draft.revision, randomUUID(), document)
      } catch (error) {
        failure = error
      }
      expect(failure).toBeInstanceOf(Error)
      expect((failure as Error).message).toContain('Studio atualizado')
      expect((await f.repo.read(f.lessonId)).document).toEqual(draft.document)
      expect((await f.repo.read(f.lessonId)).revision).toBe(draft.revision)
    })

    test('publication refuses impossible Studio criteria and keeps the published snapshot unchanged', async () => {
      const f = await fixture()
      const workspace = await f.content.createBlock(f.lessonId, 'studio', {
        kind: 'studio',
        purpose: 'experiment',
        initialProject: {
          formatVersion: 2,
          name: 'Jogo',
          files: {},
          installedExtensions: [{ id: 'game-2d', version: '1.0.0', installedAt: 0 }],
        },
        allowBlocks: ['sz_g2d_setup_stage'],
      })
      const section = {
        ...defaultLessonSection(randomUUID(), 'Praticar', [workspace.id]),
        workspaceBlockId: workspace.id,
        completion: {
          version: 1 as const,
          blockIds: [],
          projectChecks: [
            {
              id: 'stage',
              label: 'Preparar tela',
              rule: {
                type: 'usesBlock' as const,
                blockType: 'sz_g2d_setup_stage',
                area: 'appearance' as const,
              },
            },
          ],
        },
      }
      let draft = await f.repo.read(f.lessonId)
      draft = await f.change(draft, { type: 'structure', sections: [section] })
      const before = await f.reader.findLessonWithContent(f.lessonId)
      const failure = await f.publish(draft).then(
        () => null,
        (error: unknown) => error,
      )
      expect(failure).toBeInstanceOf(Error)
      expect(String(failure)).toContain('encaixado')
      expect(await f.reader.findLessonWithContent(f.lessonId)).toEqual(before)
      draft = await f.change(draft, {
        type: 'structure',
        sections: [
          {
            ...section,
            completion: {
              ...section.completion,
              projectChecks: [
                {
                  ...section.completion.projectChecks[0]!,
                  rule: {
                    type: 'usesBlock',
                    blockType: 'sz_g2d_setup_stage',
                    area: 'start',
                    inputs: { W: 480 },
                  },
                },
              ],
            },
          },
        ],
      })
      await f.publish(draft)
    })
    test('criteria migration preserves draft edits, adds previous implicit gates and rebases only the matching published snapshot', async () => {
      const f = await fixture()
      const first = await f.content.createBlock(f.lessonId, 'interactive', interactive)
      const second = await f.content.createBlock(f.lessonId, 'interactive', interactive)
      const section = {
        ...defaultLessonSection(randomUUID(), 'Etapa', [first.id, second.id]),
        completion: { version: 1 as const, blockIds: [first.id] },
      }
      await f.db
        .insert(lessonStructures)
        .values({ lessonId: f.lessonId, revision: randomUUID(), sections: [section] })
        .onConflictDoUpdate({ target: lessonStructures.lessonId, set: { sections: [section] } })
      let draft = await f.repo.read(f.lessonId)
      draft = await f.change(draft, {
        type: 'metadata',
        title: 'Minha edição pendente',
        slug: 'aula',
        estimatedMinutes: 3,
      })
      const statements = readFileSync(
        resolve(
          import.meta.dir,
          '../../src/infrastructure/persistence/drizzle/migrations/0085_explicit_section_criteria.sql',
        ),
        'utf8',
      ).split('--> statement-breakpoint')
      await f.db.transaction(async (tx) => {
        for (const statement of statements)
          if (statement.trim()) await tx.execute(sql.raw(statement))
      })
      const migrated = await f.repo.read(f.lessonId)
      expect(migrated.document.title).toBe('Minha edição pendente')
      expect(migrated.document.sections[0]?.completion?.blockIds).toEqual([first.id, second.id])
      expect(migrated.revision).not.toBe(draft.revision)
      await f.db
        .update(lessons)
        .set({ title: 'Publicação concorrente' })
        .where(eq(lessons.id, f.lessonId))
      const rejection = await f.publish(migrated).then(
        () => null,
        (error: unknown) => error,
      )
      expect(rejection).toBeInstanceOf(Error)
      await f.db.update(lessons).set({ title: 'Publicada' }).where(eq(lessons.id, f.lessonId))
      await f.publish(migrated)
      expect((await f.reader.findLessonWithContent(f.lessonId))?.title).toBe(
        'Minha edição pendente',
      )
    })
    test('incomplete edits remain private; failed publication leaves the entire published snapshot intact', async () => {
      const f = await fixture()
      const before = await f.reader.findLessonWithContent(f.lessonId)
      let draft = await f.repo.read(f.lessonId)
      draft = await f.change(draft, {
        type: 'metadata',
        title: 'Editando',
        slug: 'aula',
        estimatedMinutes: 3,
      })
      draft = await f.change(draft, {
        type: 'block',
        sectionId: f.lessonId,
        block: { id: randomUUID(), content: { kind: 'video', provider: 'vimeo', src: '' } },
      })
      expect((await f.repo.read(f.lessonId)).document.title).toBe('Editando')
      await expect(f.publish(draft)).rejects.toThrow()
      expect(await f.reader.findLessonWithContent(f.lessonId)).toEqual(before)
      expect((await f.repo.read(f.lessonId)).revision).toBe(draft.revision)
    })
    test('publication requires valid criteria in every section and keeps invalid edits private', async () => {
      const f = await fixture()
      const block = await f.content.createBlock(f.lessonId, 'interactive', interactive)
      const before = await f.reader.findLessonWithContent(f.lessonId)
      let draft = await f.repo.read(f.lessonId)
      const section = {
        ...defaultLessonSection(randomUUID(), 'Confira', [block.id]),
        completion: { version: 1 as const, blockIds: [] as string[] },
      }
      draft = await f.change(draft, { type: 'structure', sections: [section] })
      expect(
        (await f.repo.validate(f.lessonId, draft.revision, [])).some((issue) =>
          issue.message.includes('checagem'),
        ),
      ).toBe(true)
      await expect(f.publish(draft)).rejects.toThrow()
      expect(await f.reader.findLessonWithContent(f.lessonId)).toEqual(before)
      draft = await f.change(draft, {
        type: 'structure',
        sections: [{ ...section, completion: { version: 1, blockIds: [block.id] } }],
      })
      expect(await f.repo.validate(f.lessonId, draft.revision, [])).toEqual([])
      await f.publish(draft)
      expect(
        (await new DrizzleLearningRepository(f.db).getStructure(f.lessonId))?.sections[0]
          ?.completion?.blockIds,
      ).toEqual([block.id])
    })

    test('concurrent authors cannot overwrite one another; exact network retries are idempotent', async () => {
      const f = await fixture(),
        draft = await f.repo.read(f.lessonId)
      const command = {
        expectedRevision: draft.revision,
        operationId: randomUUID(),
        change: { type: 'metadata' as const, title: 'Autor A', slug: 'aula', estimatedMinutes: 5 },
      }
      const writes = await Promise.allSettled([
        f.repo.change(f.lessonId, actor, command),
        f.repo.change(f.lessonId, randomUUID(), {
          ...command,
          operationId: randomUUID(),
          change: { ...command.change, title: 'Autor B' },
        }),
      ])
      expect(writes.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
      const current = await f.repo.read(f.lessonId)
      const retry = {
        expectedRevision: current.revision,
        operationId: randomUUID(),
        change: { ...command.change, title: 'Última versão' },
      }
      const saved = await f.repo.change(f.lessonId, actor, retry)
      expect((await f.repo.change(f.lessonId, actor, retry)).revision).toBe(saved.revision)
      const rejected = await Promise.allSettled([
        f.repo.change(f.lessonId, randomUUID(), retry),
        f.repo.change(f.lessonId, actor, {
          ...retry,
          change: { ...retry.change, title: 'Outro conteúdo' },
        }),
      ])
      expect(rejected.map((r) => r.status)).toEqual(['rejected', 'rejected'])
      expect((await f.repo.read(f.lessonId)).revision).toBe(saved.revision)
    })
    test('reorganizing and repeating the same workspace preserves content revisions, passes, submissions and completion', async () => {
      const f = await fixture(),
        owner = {
          userId: randomUUID(),
          accountId: randomUUID(),
          subjectKind: 'learner_profile' as const,
        }
      const studio = await f.content.createBlock(f.lessonId, 'studio', {
        kind: 'studio',
        initialProject: { formatVersion: 2, name: 'Jogo', files: { 'index.html': '' } },
      })
      const activity = await f.content.createBlock(f.lessonId, 'interactive', interactive)
      if (!activity.contentRevision) throw new Error('Missing revision')
      const learning = new DrizzleLearningRepository(f.db)
      await learning.recordAttempt(owner, f.lessonId, {
        id: randomUUID(),
        blockId: activity.id,
        revision: activity.contentRevision,
        answers: { participated: true, checkpoint: 'a' },
        hintsUsed: 0,
        result: evaluateLearning(interactive, { participated: true, checkpoint: 'a' }),
        createdAt: f.now.toISOString(),
      })
      await f.db.insert(studioSubmissions).values({
        id: randomUUID(),
        ...owner,
        lessonId: f.lessonId,
        courseId: f.courseId,
        blockId: studio.id,
        project: { name: 'Trabalho da criança' },
        submittedAt: f.now,
      })
      await f.db.insert(lessonCompletions).values({
        id: randomUUID(),
        userId: owner.userId,
        subjectKind: 'learner_profile',
        lessonId: f.lessonId,
        courseId: f.courseId,
        completedAt: f.now,
      })
      let draft = await f.repo.read(f.lessonId)
      const first = {
        ...defaultLessonSection(randomUUID(), 'Descobrir', [activity.id, studio.id]),
        workspaceBlockId: studio.id,
      }
      const second = {
        ...defaultLessonSection(randomUUID(), 'Continuar', []),
        workspaceBlockId: studio.id,
      }
      draft = await f.change(draft, {
        type: 'structure',
        sections: [first, second],
      })
      await f.publish(draft)
      const published = await f.reader.findLessonWithContent(f.lessonId)
      expect(published?.blocks).toHaveLength(2)
      expect(published?.blocks.find((b) => b.id === activity.id)?.contentRevision).toBe(
        activity.contentRevision,
      )
      expect((await learning.getProgress(owner, f.lessonId)).blocks[0]?.result?.passed).toBe(true)
      expect(
        await f.db
          .select()
          .from(studioSubmissions)
          .where(eq(studioSubmissions.lessonId, f.lessonId)),
      ).toHaveLength(1)
      expect(
        await f.db
          .select()
          .from(lessonCompletions)
          .where(eq(lessonCompletions.lessonId, f.lessonId)),
      ).toHaveLength(1)
    })
    test('removed blocks are archived and disappear from content while historical work survives', async () => {
      const f = await fixture(),
        block = await f.content.createBlock(f.lessonId, 'studio', {
          kind: 'studio',
          initialProject: { formatVersion: 2, name: 'Jogo', files: {} },
        })
      await f.db.insert(studioSubmissions).values({
        id: randomUUID(),
        userId: actor,
        subjectKind: 'learner_profile',
        lessonId: f.lessonId,
        courseId: f.courseId,
        blockId: block.id,
        project: { saved: 'original' },
        submittedAt: f.now,
      })
      const draft = await f.change(await f.repo.read(f.lessonId), {
        type: 'remove-block',
        blockId: block.id,
      })
      await f.publish(draft)
      expect((await f.reader.findLessonWithContent(f.lessonId))?.blocks).toHaveLength(0)
      expect(
        (await f.db.select().from(lessonBlocks).where(eq(lessonBlocks.id, block.id)))[0]
          ?.archivedAt,
      ).toBeInstanceOf(Date)
      expect(
        (
          await f.db.select().from(studioSubmissions).where(eq(studioSubmissions.blockId, block.id))
        )[0]?.project,
      ).toEqual({ saved: 'original' })
    })
    test('a final-set course validation rolls back blocks, metadata, attachments and the draft revision', async () => {
      const f = await fixture()
      await f.content.createBlock(f.lessonId, 'certificate', { kind: 'certificate' })
      const second = await f.content.createLesson(f.moduleId, f.courseId, {
        title: 'Segunda',
        slug: 'segunda',
        estimatedMinutes: null,
        isPublished: true,
      })
      const before = await f.reader.findLessonWithContent(second.id)
      let draft = await f.repo.read(second.id)
      const document = {
        ...draft.document,
        title: 'Não publicar parcialmente',
        blocks: [{ id: randomUUID(), content: { kind: 'certificate' } }],
        attachments: [
          {
            id: randomUUID(),
            label: 'Arquivo',
            url: 'https://example.com/a.pdf',
            fileType: null,
            sizeBytes: null,
          },
        ],
      }
      document.sections = [
        defaultLessonSection(
          second.id,
          'Diploma',
          document.blocks.map((b) => b.id),
        ),
      ]
      draft = await f.repo.replace(second.id, actor, draft.revision, randomUUID(), document)
      await expect(
        f.repo.publish(second.id, actor, draft.revision, randomUUID(), []),
      ).rejects.toThrow('certificado')
      expect(await f.reader.findLessonWithContent(second.id)).toEqual(before)
      expect((await f.repo.read(second.id)).revision).toBe(draft.revision)
    })
    test('a identificação do caderno pertence ao arquivo e sobrevive à publicação', async () => {
      const f = await fixture()
      const cadernoId = randomUUID()
      const mapaId = randomUUID()
      const draft = await f.change(await f.repo.read(f.lessonId), {
        type: 'attachments',
        attachments: [
          {
            id: cadernoId,
            label: 'Caderno do aluno',
            url: 'r2priv:aulas/caderno.pdf',
            fileType: 'application/pdf',
            sizeBytes: 42,
            zappyStudentNotebook: true,
          },
          {
            id: mapaId,
            label: 'Mapa dos pais',
            url: 'r2priv:aulas/mapa.pdf',
            fileType: 'application/pdf',
            sizeBytes: 23,
          },
        ],
      })
      expect(draft.document.attachments.find((a) => a.id === cadernoId)?.zappyStudentNotebook).toBe(
        true,
      )

      await f.publish(draft)
      const published = await f.reader.findLessonWithContent(f.lessonId)
      expect(published?.attachments.find((a) => a.id === cadernoId)?.zappyStudentNotebook).toBe(
        true,
      )
      expect(published?.attachments.find((a) => a.id === mapaId)?.zappyStudentNotebook).toBe(false)
      expect((await f.repo.read(f.lessonId)).document.attachments).toContainEqual({
        id: cadernoId,
        label: 'Caderno do aluno',
        url: 'r2priv:aulas/caderno.pdf',
        fileType: 'application/pdf',
        sizeBytes: 42,
        zappyStudentNotebook: true,
      })
    })
    test('publishing cannot steal block or attachment IDs from another lesson', async () => {
      const f = await fixture(),
        other = await fixture()
      const foreign = await other.content.createBlock(other.lessonId, 'rich_text', {
        kind: 'rich_text',
        markdown: 'Outra aula',
      })
      let draft = await f.change(await f.repo.read(f.lessonId), {
        type: 'block',
        sectionId: f.lessonId,
        block: { id: foreign.id, content: { ...foreign.content } },
      })
      await expect(f.publish(draft)).rejects.toThrow('outra aula')
      draft = await f.change(draft, { type: 'remove-block', blockId: foreign.id })
      const id = randomUUID()
      await f.db.insert(lessonAttachments).values({
        id,
        lessonId: other.lessonId,
        label: 'Original',
        url: 'https://example.com/a.pdf',
        sortOrder: 0,
      })
      draft = await f.change(draft, {
        type: 'attachments',
        attachments: [
          {
            id,
            label: 'Inválido',
            url: 'https://example.com/a.pdf',
            fileType: null,
            sizeBytes: null,
          },
        ],
      })
      await expect(f.publish(draft)).rejects.toThrow('outra aula')
    })
    test('planned Vimeo videos require a ready matching ID; publication retry returns the same revision', async () => {
      const f = await fixture(),
        id = randomUUID(),
        videoId = '123456789'
      let draft = await f.change(await f.repo.read(f.lessonId), {
        type: 'block',
        sectionId: f.lessonId,
        block: {
          id,
          content: {
            kind: 'video',
            provider: 'vimeo',
            src: `https://player.vimeo.com/video/${videoId}`,
          },
        },
      })
      draft = await f.change(draft, {
        type: 'planned-videos',
        plannedVideos: [{ blockId: id, instructions: 'Demonstre o pulo', videoId }],
      })
      await expect(f.publish(draft)).rejects.toThrow('Vimeo')
      draft = await f.change(draft, {
        type: 'block',
        block: {
          id,
          content: {
            kind: 'video',
            provider: 'vimeo',
            src: `https://player.vimeo.com/video/${videoId}0`,
          },
        },
      })
      await expect(f.publish(draft, [videoId])).rejects.toThrow('Vimeo')
      draft = await f.change(draft, {
        type: 'block',
        block: {
          id,
          content: {
            kind: 'video',
            provider: 'vimeo',
            src: `https://player.vimeo.com/video/${videoId}?h=private`,
          },
        },
      })
      const operationId = randomUUID()
      const published = await f.repo.publish(f.lessonId, actor, draft.revision, operationId, [
        videoId,
      ])
      expect(
        (await f.repo.publish(f.lessonId, actor, draft.revision, operationId, [])).revision,
      ).toBe(published.revision)
    })
    test('Pinta chain type remains consistent across final published content', async () => {
      const f = await fixture()
      const first = await authorPinta(
        f.repo,
        f.lessonId,
        randomUUID(),
        { kind: 'pinta', chain: 'heroi' },
        createLessonAsset('pixel-sprite', 32, 'Herói'),
      )
      await f.publish(first.draft)
      const second = await f.content.createLesson(f.moduleId, f.courseId, {
        title: 'Continuação',
        slug: 'continuacao',
        isPublished: true,
        estimatedMinutes: null,
      })
      const secondId = randomUUID()
      const consistent = await authorPinta(
        f.repo,
        second.id,
        secondId,
        { kind: 'pinta', chain: 'heroi' },
        createLessonAsset('pixel-sprite', 32, 'Herói de novo'),
      )
      await f.repo.publish(second.id, actor, consistent.draft.revision, randomUUID(), [])
      expect((await f.reader.findLessonWithContent(second.id))?.blocks).toHaveLength(1)
      const incompatible = await authorPinta(
        f.repo,
        second.id,
        secondId,
        { kind: 'pinta', chain: 'heroi' },
        createLessonAsset('vector-background', 32, 'Cenário'),
      )
      await expect(
        f.repo.publish(second.id, actor, incompatible.draft.revision, randomUUID(), []),
      ).rejects.toThrow('mesmo tipo')
      expect((await f.reader.findLessonWithContent(second.id))?.blocks[0]?.content).toMatchObject({
        initialAsset: consistent.model,
      })
    })
    const paths = listarArquivosAulas().filter((path) => path.endsWith('.manifesto.json'))
    test('o corpus de importação inclui as aulas e seus vídeos planejados', async () => {
      expect(paths.length).toBeGreaterThanOrEqual(28)
      let videos = 0
      for (const path of paths) {
        const manifest: unknown = await Bun.file(caminhoAula(path)).json()
        if (!isLearningManifest(manifest)) throw new Error(`Invalid ${path}`)
        videos += manifest.blocks.filter(
          (block) => typeof (block as { plannedVideo?: unknown }).plannedVideo === 'string',
        ).length
      }
      expect(videos).toBeGreaterThan(100)
    })
    // Cada manifesto tem a mesma prova completa e o mesmo limite anterior de 30 s.
    // O crescimento do catálogo não deve consumir um único prazo para todas as aulas.
    for (const path of paths)
      test(`manifesto ${path}: importação, repetição e reimportação preservam vídeos e trabalho`, async () => {
        const manifest: unknown = await Bun.file(caminhoAula(path)).json()
        if (!isLearningManifest(manifest)) throw new Error(`Invalid ${path}`)
        const plannedEsperado = manifest.blocks.filter(
          (block) => typeof (block as { plannedVideo?: unknown }).plannedVideo === 'string',
        ).length
        expect(manifest.version).toBe(5)
        const f = await fixture()
        await f.db
          .update(courses)
          .set({ slug: `${manifest.courseSlug}-${f.courseId}` })
          .where(eq(courses.id, f.courseId))
        const linkedManifest = {
          ...manifest,
          courseSlug: `${manifest.courseSlug}-${f.courseId}`,
          lessonSlug: 'aula',
        }
        const video = await f.content.createBlock(f.lessonId, 'video', {
          kind: 'video',
          provider: 'vimeo',
          src: 'https://player.vimeo.com/video/987654321',
        })
        const before = await f.reader.findLessonWithContent(f.lessonId)
        const pintaModels = new Map<string, PintaLessonModel>()
        for (const entry of manifest.blocks) {
          if (!('content' in entry) || entry.content.kind !== 'pinta') continue
          const asset = pintaAssetFromWire(entry.content.initialAsset)
          if (!asset) continue
          const blockId = importedLearningId(f.lessonId, 'block', entry.key)
          const authored = await authorPinta(f.repo, f.lessonId, blockId, entry.content, asset)
          pintaModels.set(blockId, authored.model)
        }
        const service = new LearningImportService(f.repo, f.reader)
        const plan = await service.preview(f.lessonId, linkedManifest),
          operationId = randomUUID()
        const result = await service.apply(
          f.lessonId,
          linkedManifest,
          plan.fingerprint,
          actor,
          operationId,
        )
        const retry = await service.apply(
          f.lessonId,
          linkedManifest,
          plan.fingerprint,
          actor,
          operationId,
        )
        expect(retry.revision).toBe(result.revision)
        let draft = await f.repo.read(f.lessonId)
        expect(draft.document.plannedVideos).toHaveLength(plannedEsperado)
        for (const entry of manifest.blocks)
          if (
            'content' in entry &&
            ['studio', 'pinta', 'materials', 'certificate'].includes(entry.content.kind)
          ) {
            const actual: unknown = draft.document.blocks.find(
              (block) => block.id === importedLearningId(f.lessonId, 'block', entry.key),
            )?.content
            let expected: unknown = entry.content
            const model = pintaModels.get(importedLearningId(f.lessonId, 'block', entry.key))
            if (entry.content.kind === 'pinta' && model)
              expected = { ...entry.content, initialAsset: model }
            if (entry.content.kind === 'studio' && entry.content.projectExamples !== undefined) {
              const read = readManifestStudioProjectExamples(entry.content.projectExamples)
              if (read.kind !== 'valid') throw new Error(`Invalid Studio examples in ${path}`)
              expected = {
                ...entry.content,
                projectExamples: {
                  ...read.value,
                  sections: Object.fromEntries(
                    Object.entries(read.value.sections).map(([key, binding]) => [
                      importedLearningId(f.lessonId, 'section', key),
                      binding,
                    ]),
                  ),
                },
              }
            }
            expect(actual).toEqual(expected)
          }
        // O vídeo preservado precisa pertencer a uma seção. O importador usa a última
        // seção de fechamento quando existe; caso contrário, usa a última seção.
        const destination =
          draft.document.sections.findLast((section) => section.intent === 'closing') ??
          draft.document.sections.at(-1)
        expect(destination?.blockIds).toContain(video.id)
        const planned = draft.document.plannedVideos[0]
        if (planned) {
          draft = await f.change(draft, {
            type: 'block',
            block: {
              id: planned.blockId,
              content: {
                kind: 'video',
                provider: 'vimeo',
                src: 'https://player.vimeo.com/video/123456789',
              },
            },
          })
          draft = await f.change(draft, {
            type: 'planned-videos',
            plannedVideos: draft.document.plannedVideos.map((v) =>
              v.blockId === planned.blockId ? { ...v, videoId: '123456789' } : v,
            ),
          })
          const next = await service.preview(f.lessonId, linkedManifest)
          await service.apply(f.lessonId, linkedManifest, next.fingerprint, actor, randomUUID())
          expect(
            (await f.repo.read(f.lessonId)).document.plannedVideos.find(
              (v) => v.blockId === planned.blockId,
            )?.videoId,
          ).toBe('123456789')
        }
        expect(await f.reader.findLessonWithContent(f.lessonId)).toEqual(before)
      }, 30000)
  })
}
