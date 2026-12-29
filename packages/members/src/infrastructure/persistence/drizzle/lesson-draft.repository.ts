import { createHash, randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { parentsLessonIssues } from '@sistemazero/core/course/learner'
import { liveLessonCompletionIssues } from '@sistemazero/core/course/modality'
import { ValidationError } from '@sistemazero/core/errors'
import {
  applyLessonDraftChange,
  defaultLessonSection,
  isPdfAttachment,
  type LessonDraft,
  type LessonDraftCommand,
  type LessonDraftDocument,
  type LessonDraftIssue,
  lessonStudioExampleTransportIssues,
  lessonStudioProjectExampleIssues,
  restoreFromPublished,
  validateLessonSections,
} from '@sistemazero/core/learning'
import { and, eq, inArray, isNull, notInArray, sql } from 'drizzle-orm'
import {
  assertBlockCoherent,
  assertCurrentStudioAuthoring,
  assertPintaChainTypeMatches,
  canonicalizeBlockContent,
  guardArtSlots,
  startArtSlotGuard,
} from '../../../application/content-admin/content-admin.service'
import { lessonDraftSectionIssues } from '../../../application/content-admin/lesson-draft-section-issues'
import { draftArtSlotIssues, hasArtSlots } from '../../../domain/course/art-slot-course'
import { blockRevisionFingerprint } from '../../../domain/course/block-revision'
import { certificateLessonIssues } from '../../../domain/course/certificate-lesson'
import {
  ContentNotFoundError,
  LessonNotFoundError,
  NoPublishedLessonError,
} from '../../../domain/course/course.errors'
import type { LessonBlockContent } from '../../../domain/course/lesson-block'
import { importedLearningId } from '../../../domain/learning/learning-import'
import { LessonDraftConflictError } from '../../../domain/learning/lesson-draft.errors'
import { assertPintaModelReferences } from '../../../domain/learning/pinta-lesson-model'
import { publishedLessonRevisions } from '../../../domain/learning/published-lesson-revisions'
import type {
  LessonDraftModelAdmission,
  LessonDraftRepository,
  StudioDraftObjectiveReferenceScope,
  StudioDraftRuntimeContext,
} from '../../../domain/ports/lesson-draft-repository.port'
import { stableJson } from '../../../domain/shared/stable-json'
import type { StudioAuthoringPolicy } from '../../../domain/studio/authoring-policy'
import { studioChainCandidate } from '../../../domain/studio/chain-environment'
import { DrizzleContentAdminRepository, quizGateFingerprint } from './content-admin.repository'
import { DrizzleCourseRepository } from './course.repository'
import type { Database } from './db'
import { withEditorialPublicationInTransaction } from './editorial-publication-transaction'
import { lockLessonStructure } from './lesson-structure'
import {
  courses,
  lessonAttachments,
  lessonBlocks,
  lessonCriteriaMigrationSnapshots,
  lessonDraftOperations,
  lessonDrafts,
  lessonStructures,
  lessons,
  modules,
  quizAttempts,
} from './schema'
import { studioObjectiveExamplesProjection } from './studio-objective-examples-projection'
import { studioCurationProjection, studioEnvironmentProjection } from './studio-runtime-projection'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export type ParsePublishedBlock = (value: unknown) => LessonBlockContent
const fingerprint = (value: unknown) => createHash('sha256').update(stableJson(value)).digest('hex')

async function publishedSnapshot(tx: Transaction, lessonId: string) {
  const lesson = await new DrizzleCourseRepository(tx).findLessonWithContent(lessonId, {
    includePrivateStudioAuthoring: true,
  })
  if (!lesson) throw new LessonNotFoundError()
  const [structure] = await tx
    .select()
    .from(lessonStructures)
    .where(eq(lessonStructures.lessonId, lessonId))
  const [migration] = await tx
    .select()
    .from(lessonCriteriaMigrationSnapshots)
    .where(eq(lessonCriteriaMigrationSnapshots.lessonId, lessonId))
  const revisions = publishedLessonRevisions(lesson, structure?.sections, migration)
  return {
    lesson,
    structure,
    compatibleRevisions: revisions.compatible,
    revision: revisions.current,
  }
}

function initialDocument(
  snapshot: Awaited<ReturnType<typeof publishedSnapshot>>,
): LessonDraftDocument {
  const { lesson, structure } = snapshot
  const document: LessonDraftDocument = {
    title: lesson.title,
    slug: lesson.slug,
    estimatedMinutes: lesson.estimatedMinutes,
    blocks: lesson.blocks.map((b) => ({ id: b.id, content: { ...b.content } })),
    attachments: lesson.attachments.map(
      ({ id, label, url, fileType, sizeBytes, zappyStudentNotebook }) => ({
        id,
        label,
        url,
        fileType,
        sizeBytes,
        ...(zappyStudentNotebook ? { zappyStudentNotebook: true } : {}),
      }),
    ),
    sections: structure?.sections ?? [
      defaultLessonSection(
        lesson.id,
        lesson.title,
        lesson.blocks.map((b) => b.id),
      ),
    ],
    plannedVideos: [],
  }
  document.sections = document.sections.map((section) => {
    const blockIds = [...section.blockIds]
    for (const [index, instructions] of section.pendingMedia.entries()) {
      const blockId = importedLearningId(lesson.id, 'block', `video-${section.id}-${index}`)
      document.blocks.push({ id: blockId, content: { kind: 'video', provider: 'vimeo', src: '' } })
      document.plannedVideos.push({ blockId, instructions, videoId: null })
      blockIds.push(blockId)
    }
    return { ...section, blockIds, pendingMedia: [] }
  })
  return document
}

/** Course first, then lesson: same lock order as the journey/showcase guards. */
async function lockDraft(tx: Transaction, lessonId: string) {
  const [lesson] = await tx
    .select({ courseId: lessons.courseId })
    .from(lessons)
    .where(and(eq(lessons.id, lessonId), isNull(lessons.archivedAt)))
  if (!lesson) throw new LessonNotFoundError()
  const [course] = await tx
    .select({ id: courses.id, slug: courses.slug })
    .from(courses)
    .where(eq(courses.id, lesson.courseId))
    .for('update')
  if (!course) throw new LessonNotFoundError()
  await lockLessonStructure(tx, lessonId)
  return course
}

async function readDraft(tx: Transaction, lessonId: string): Promise<LessonDraft> {
  const snapshot = await publishedSnapshot(tx, lessonId)
  let [row] = await tx.select().from(lessonDrafts).where(eq(lessonDrafts.lessonId, lessonId))
  if (!row) {
    ;[row] = await tx
      .insert(lessonDrafts)
      .values({
        lessonId,
        revision: randomUUID(),
        publishedRevision: snapshot.revision,
        document: initialDocument(snapshot),
      })
      .returning()
  }
  if (!row) throw new Error('Não foi possível criar o rascunho da aula')
  return {
    ...row,
    isPublished: snapshot.lesson.isPublished,
    canUndoRestore: row.previousDocument !== null,
    updatedAt: row.updatedAt.toISOString(),
  }
}

function checkDocumentBounds(document: LessonDraftDocument) {
  if (
    document.blocks.length > 200 ||
    document.sections.length > 60 ||
    document.attachments.length > 100 ||
    document.plannedVideos.length > 200
  )
    throw new ValidationError('A aula excede o limite de blocos, seções ou anexos.')
  const ids = document.blocks.map((b) => b.id)
  if (new Set(ids).size !== ids.length)
    throw new ValidationError('Há blocos duplicados no rascunho.')
  const assigned = document.sections.flatMap((s) => s.blockIds)
  if (
    new Set(assigned).size !== assigned.length ||
    ids.some((id) => !assigned.includes(id)) ||
    assigned.some((id) => !ids.includes(id))
  )
    throw new ValidationError('Cada bloco precisa estar em uma seção da aula.')
  if (
    new Set(document.plannedVideos.map((v) => v.blockId)).size !== document.plannedVideos.length ||
    document.plannedVideos.some(
      (v) => !document.blocks.some((b) => b.id === v.blockId && b.content.kind === 'video'),
    )
  )
    throw new ValidationError(
      'Os vídeos planejados precisam corresponder a blocos de vídeo distintos da aula.',
    )
}

function isVimeoVideo(src: string, id: string) {
  try {
    const url = new URL(src)
    return (
      url.protocol === 'https:' &&
      url.hostname === 'player.vimeo.com' &&
      url.pathname === `/video/${id}`
    )
  } catch {
    return false
  }
}

export class DrizzleLessonDraftRepository implements LessonDraftRepository {
  constructor(
    private readonly db: Database | Transaction,
    private readonly parseBlock: ParsePublishedBlock,
    private readonly studioPolicy?: StudioAuthoringPolicy,
  ) {}

  async read(lessonId: string) {
    return this.db.transaction(async (tx) => {
      await lockDraft(tx, lessonId)
      return readDraft(tx, lessonId)
    })
  }

  async readStudioRuntimeContext(lessonId: string, blockId: string | null) {
    // One MVCC snapshot binds metadata to its revision, without loading source/media
    // into the service, creating drafts or locking course authoring.
    const [context] = await this.db
      .select({
        revision: lessonDrafts.revision,
        block: sql<StudioDraftRuntimeContext['block']>`(
        select jsonb_build_object(
          'kind', block->'content'->'kind',
          'environment', ${studioEnvironmentProjection(sql`block->'content'->'initialProject'`)},
          'curation', ${studioCurationProjection(sql`block->'content'`)}
        ) from jsonb_array_elements(${lessonDrafts.document}->'blocks') as block
        where block->>'id' = ${blockId} limit 1
      )`,
      })
      .from(lessonDrafts)
      .where(eq(lessonDrafts.lessonId, lessonId))
    return context ?? null
  }

  private objectiveReferenceContext(scope: StudioDraftObjectiveReferenceScope) {
    const content = sql`(
      select block->'content'
      from jsonb_array_elements(${lessonDrafts.document}->'blocks') as block
      where block->>'id' = ${scope.blockId} limit 1
    )`
    const where = and(
      eq(lessonDrafts.lessonId, scope.lessonId),
      eq(lessonDrafts.revision, scope.draftRevision),
      sql`(${content}->>'kind') = 'studio'`,
      sql`exists (
        select 1 from jsonb_array_elements(${lessonDrafts.document}->'sections') as section
        where section->>'id' = ${scope.sectionId}
          and section->>'workspaceBlockId' = ${scope.blockId}
      )`,
    )
    return { content, where }
  }

  async readStudioObjectiveReferences(scope: StudioDraftObjectiveReferenceScope) {
    const { content, where } = this.objectiveReferenceContext(scope)
    const [row] = await this.db
      .select({
        initialProject: sql<unknown>`(${content}->'initialProject')`,
        registry: studioObjectiveExamplesProjection(content, scope.sectionId),
      })
      .from(lessonDrafts)
      .where(where)
      .limit(1)
    return row ? { initialProject: row.initialProject, registry: row.registry ?? undefined } : null
  }

  async isStudioObjectiveReferencesCurrent(scope: StudioDraftObjectiveReferenceScope) {
    const { where } = this.objectiveReferenceContext(scope)
    const [row] = await this.db
      .select({ lessonId: lessonDrafts.lessonId })
      .from(lessonDrafts)
      .where(where)
      .limit(1)
    return row !== undefined
  }

  private async write(
    lessonId: string,
    authorId: string,
    expectedRevision: string,
    operationId: string,
    input: unknown,
    update: (draft: LessonDraft, tx: Transaction) => Promise<LessonDraftDocument>,
  ) {
    return this.db.transaction(async (tx) => {
      const authoringCourse = await lockDraft(tx, lessonId)
      const draft = await readDraft(tx, lessonId)
      const hash = fingerprint({ authorId, expectedRevision, input })
      const [previous] = await tx
        .select()
        .from(lessonDraftOperations)
        .where(
          and(
            eq(lessonDraftOperations.lessonId, lessonId),
            eq(lessonDraftOperations.operationId, operationId),
          ),
        )
      if (previous) {
        if (previous.fingerprint !== hash || previous.revision !== draft.revision)
          throw new LessonDraftConflictError()
        return draft
      }
      if (draft.revision !== expectedRevision) throw new LessonDraftConflictError()
      const document = await update(draft, tx)
      checkDocumentBounds(document)
      const [exampleIssue] = lessonStudioProjectExampleIssues(document.sections, document.blocks)
      if (exampleIssue) throw new ValidationError(exampleIssue.message)
      const [transportIssue] = lessonStudioExampleTransportIssues(document, authoringCourse.slug)
      if (transportIssue) throw new ValidationError(transportIssue.message)
      for (const block of document.blocks)
        if (block.content.kind === 'studio') {
          assertCurrentStudioAuthoring(block.content.initialProject)
        }
      const revision = randomUUID()
      const updatedAt = new Date()
      const snapshot = await publishedSnapshot(tx, lessonId)
      const marca = (chave: string) => input !== null && typeof input === 'object' && chave in input
      const restaurando = marca('restore')
      // Publicar, despublicar e RESTAURAR alinham o rascunho ao que está no ar. ⚠️ Sem incluir a
      // restauração aqui, o rascunho restaurado nasceria "em conflito" com o publicado e a
      // publicação seguinte falharia com `LessonDraftConflictError`.
      const publishedRevision =
        marca('publish') || marca('unpublish') || restaurando
          ? snapshot.revision
          : draft.publishedRevision
      // O desfazer vale só até a próxima alteração: qualquer outro write limpa o guardado.
      const guardado = { previousDocument: restaurando ? draft.document : null }
      await tx
        .update(lessonDrafts)
        .set({
          document,
          revision,
          publishedRevision,
          ...guardado,
          updatedBy: authorId,
          updatedAt,
        })
        .where(eq(lessonDrafts.lessonId, lessonId))
      await tx
        .insert(lessonDraftOperations)
        .values({ lessonId, operationId, authorId, fingerprint: hash, revision })
      return {
        ...draft,
        document,
        revision,
        publishedRevision,
        isPublished: snapshot.lesson.isPublished,
        canUndoRestore: restaurando,
        updatedBy: authorId,
        updatedAt: updatedAt.toISOString(),
      }
    })
  }

  async change(
    lessonId: string,
    authorId: string,
    command: LessonDraftCommand,
    admission?: LessonDraftModelAdmission,
  ) {
    return this.write(
      lessonId,
      authorId,
      command.expectedRevision,
      command.operationId,
      command.change,
      async (draft) => {
        const document = applyLessonDraftChange(draft.document, command.change)
        assertPintaModelReferences(draft.document, document, admission?.verifiedPintaModels)
        return document
      },
    )
  }

  async unpublish(
    lessonId: string,
    authorId: string,
    expectedRevision: string,
    operationId: string,
  ) {
    return this.write(
      lessonId,
      authorId,
      expectedRevision,
      operationId,
      { unpublish: true },
      async (draft, tx) => {
        const snapshot = await publishedSnapshot(tx, lessonId)
        if (
          snapshot.revision !== draft.publishedRevision &&
          !snapshot.compatibleRevisions.includes(draft.publishedRevision)
        )
          throw new LessonDraftConflictError()
        const content = new DrizzleContentAdminRepository(tx, this.studioPolicy)
        const course = await new DrizzleCourseRepository(tx).findCourseById(
          snapshot.lesson.courseId,
        )
        if (
          course?.status === 'published' &&
          (await content.countPublishedLessons(course.id, { excludeLessonId: lessonId })) === 0
        )
          throw new NoPublishedLessonError(
            'Esta é a última aula publicada — despublique o curso antes de removê-la.',
          )
        // Despublicar tira desta aula os desenhos das vagas de arte que ela preenche: a mesma
        // conferência do curso (a trava do curso já é do write()).
        await guardArtSlots(content, snapshot.lesson.courseId, () =>
          content.updateLesson(lessonId, {
            title: snapshot.lesson.title,
            slug: snapshot.lesson.slug,
            estimatedMinutes: snapshot.lesson.estimatedMinutes,
            isPublished: false,
          }),
        )
        return draft.document
      },
    )
  }

  async replace(
    lessonId: string,
    authorId: string,
    expectedRevision: string,
    operationId: string,
    document: LessonDraftDocument,
    admission?: LessonDraftModelAdmission,
  ) {
    return this.write(
      lessonId,
      authorId,
      expectedRevision,
      operationId,
      { replace: document },
      async (draft) => {
        assertPintaModelReferences(draft.document, document, admission?.verifiedPintaModels)
        return document
      },
    )
  }

  /**
   * O que esta PUBLICADO agora, no formato do rascunho.
   *
   * ⚠️ E a mesma conversao que nasce um rascunho do zero (`initialDocument`), de proposito: o
   * painel compara peca a peca com o rascunho, e duas conversoes diferentes mostrariam
   * diferenca onde nao ha.
   */
  async readPublished(lessonId: string) {
    return this.db.transaction(async (tx) => {
      const snapshot = await publishedSnapshot(tx, lessonId)
      return { document: initialDocument(snapshot), revision: snapshot.revision }
    })
  }

  /**
   * Traz o publicado de volta para o rascunho: `'all'` substitui tudo, uma lista traz so
   * aquelas pecas (ver `restoreFromPublished`, no core).
   *
   * O rascunho de antes fica guardado para o "Desfazer" — ate a proxima alteracao.
   */
  async restorePublished(
    lessonId: string,
    authorId: string,
    expectedRevision: string,
    operationId: string,
    ids: string[] | 'all',
  ) {
    return this.write(
      lessonId,
      authorId,
      expectedRevision,
      operationId,
      { restore: ids },
      async (draft, tx) =>
        restoreFromPublished(
          draft.document,
          initialDocument(await publishedSnapshot(tx, lessonId)),
          ids,
        ),
    )
  }

  /** Desfaz a ultima restauracao. Sem nada guardado (ou depois de qualquer edicao), 404. */
  async undoRestore(
    lessonId: string,
    authorId: string,
    expectedRevision: string,
    operationId: string,
  ) {
    return this.write(
      lessonId,
      authorId,
      expectedRevision,
      operationId,
      { undoRestore: true },
      async (_draft, tx) => {
        const [row] = await tx
          .select({ document: lessonDrafts.previousDocument })
          .from(lessonDrafts)
          .where(eq(lessonDrafts.lessonId, lessonId))
        if (!row?.document) throw new ContentNotFoundError('Não há restauração para desfazer.')
        return row.document
      },
    )
  }

  private inspect(document: LessonDraftDocument, readyVideoIds: string[]) {
    const issues: LessonDraftIssue[] = []
    const blocks: { id: string; content: LessonBlockContent }[] = []
    if (
      !document.title.trim() ||
      document.title.length > 300 ||
      document.slug.length > 200 ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(document.slug)
    )
      issues.push({ message: 'Informe o título e um slug válido para a aula.' })
    const invalid = validateLessonSections(
      document.sections,
      document.blocks.map((b) => ({ id: b.id, kind: b.content.kind })),
    )
    if (invalid) issues.push({ message: invalid })
    issues.push(...lessonStudioProjectExampleIssues(document.sections, document.blocks))
    if (document.sections.some((s) => s.pendingMedia.length))
      issues.push({
        message: 'Converta as mídias pendentes em cartões de vídeo antes de publicar.',
      })
    if (new Set(document.attachments.map((a) => a.id)).size !== document.attachments.length)
      issues.push({ message: 'Há anexos duplicados.' })
    for (const attachment of document.attachments) {
      if (
        !attachment.label.trim() ||
        attachment.label.length > 200 ||
        attachment.url.length > 2000 ||
        !/^(https?:\/\/|r2priv:)./.test(attachment.url)
      )
        issues.push({ message: 'Informe o rótulo e um arquivo ou URL válida para cada anexo.' })
      if (attachment.zappyStudentNotebook && !isPdfAttachment(attachment))
        issues.push({ message: `O Caderno do aluno “${attachment.label}” precisa ser um PDF.` })
    }
    const anexosDaAula = new Set(document.attachments.map((a) => a.id))
    for (const block of document.blocks) {
      try {
        const content = canonicalizeBlockContent(this.parseBlock(block.content), this.studioPolicy)
        assertBlockCoherent(content, this.studioPolicy)
        blocks.push({ id: block.id, content })
        if (content.kind === 'ebook') {
          const pdf = document.attachments.find(
            (attachment) => attachment.id === content.attachmentId,
          )
          if (!pdf || !isPdfAttachment(pdf))
            issues.push({
              blockId: block.id,
              message: 'O Livro 3D precisa de um PDF existente nos arquivos desta aula.',
            })
        }
        // ⚠️ O item de arquivo aponta para um anexo DESTA aula. Um id órfão (o anexo foi
        // apagado depois) desapareceria calado na projeção do aluno: a autora precisa ver isso
        // ANTES de publicar, e o recado nomeia o bloco.
        if (content.kind === 'materials') {
          const itemIds = content.items.map((i) => i.id)
          if (new Set(itemIds).size !== itemIds.length)
            issues.push({ blockId: block.id, message: 'Há itens repetidos nos materiais.' })
          if (content.items.some((i) => i.kind === 'file' && !anexosDaAula.has(i.attachmentId)))
            issues.push({
              blockId: block.id,
              message:
                'Um arquivo destes materiais não existe mais. Suba o arquivo de novo ou tire o item.',
            })
        }
      } catch (error) {
        issues.push({
          blockId: block.id,
          message: error instanceof Error ? error.message : 'Conteúdo incompleto.',
        })
      }
    }
    for (const message of certificateLessonIssues(document.sections, blocks))
      issues.push({ message })
    for (const video of document.plannedVideos) {
      const content = document.blocks.find((b) => b.id === video.blockId)?.content
      if (
        !video.videoId ||
        !readyVideoIds.includes(video.videoId) ||
        content?.provider !== 'vimeo' ||
        typeof content.src !== 'string' ||
        !isVimeoVideo(content.src, video.videoId)
      )
        issues.push({
          blockId: video.blockId,
          message: 'Envie o vídeo planejado e aguarde a confirmação do processamento no Vimeo.',
        })
    }
    issues.push(...lessonDraftSectionIssues(document, blocks))
    return { issues, blocks }
  }

  async validate(lessonId: string, expectedRevision: string, readyVideoIds: string[]) {
    const draft = await this.read(lessonId)
    if (draft.revision !== expectedRevision) throw new LessonDraftConflictError()
    const courses = new DrizzleCourseRepository(this.db)
    const lesson = await courses.findLesson(lessonId)
    const course = lesson ? await courses.findCourseById(lesson.courseId) : null
    return [
      ...this.inspect(draft.document, readyVideoIds).issues,
      ...(course?.modality === 'live'
        ? liveLessonCompletionIssues(draft.document.blocks, draft.document.sections)
        : []),
      ...(course?.learner === 'parents' ? parentsLessonIssues(draft.document.blocks) : []),
      ...(await this.artSlotIssues(lessonId, draft.document)),
    ]
  }

  /** O "Conferir" das vagas de arte: o que publicar este rascunho criaria no curso. */
  private async artSlotIssues(
    lessonId: string,
    document: LessonDraftDocument,
  ): Promise<LessonDraftIssue[]> {
    const [position] = await this.db
      .select({
        courseId: lessons.courseId,
        lessonOrder: lessons.sortOrder,
        moduleOrder: modules.sortOrder,
      })
      .from(lessons)
      .innerJoin(modules, eq(modules.id, lessons.moduleId))
      .where(eq(lessons.id, lessonId))
    if (!position) return []
    const content = new DrizzleContentAdminRepository(this.db, this.studioPolicy)
    return draftArtSlotIssues(
      await content.listArtSlotBlocks(position.courseId),
      {
        lessonId,
        lessonTitle: document.title.trim(),
        moduleOrder: position.moduleOrder,
        lessonOrder: position.lessonOrder,
      },
      document.blocks,
      document.sections,
    ).map((issue) => ({ message: issue.message }))
  }

  async publish(
    lessonId: string,
    authorId: string,
    expectedRevision: string,
    operationId: string,
    readyVideoIds: string[],
  ) {
    // A trava roda dentro da operação nova: a repetição devolve o rascunho sem conferir de novo.
    const result = await this.write(
      lessonId,
      authorId,
      expectedRevision,
      operationId,
      { publish: true },
      async (draft, tx) => {
        const snapshot = await publishedSnapshot(tx, lessonId)
        if (
          snapshot.revision !== draft.publishedRevision &&
          !snapshot.compatibleRevisions.includes(draft.publishedRevision)
        )
          throw new LessonDraftConflictError()
        const { issues, blocks } = this.inspect(draft.document, readyVideoIds)
        const publishingCourse = await new DrizzleCourseRepository(tx).findCourseById(
          snapshot.lesson.courseId,
        )
        if (publishingCourse?.modality === 'live')
          issues.push(...liveLessonCompletionIssues(draft.document.blocks, draft.document.sections))
        if (publishingCourse?.learner === 'parents')
          issues.push(...parentsLessonIssues(draft.document.blocks))
        if (issues.length) throw new ValidationError(issues.map((i) => i.message).join('\n'))
        return withEditorialPublicationInTransaction(
          tx,
          { kind: 'lesson', id: lessonId },
          { goingLive: !snapshot.lesson.isPublished },
          async () => {
            const content = new DrizzleContentAdminRepository(tx, this.studioPolicy)
            const ids = blocks.map((b) => b.id)
            const existingRows = await tx
              .select()
              .from(lessonBlocks)
              .where(eq(lessonBlocks.lessonId, lessonId))
            // Vagas de arte: a aula só entra na conferência do curso se preenche ou importa alguma,
            // antes ou depois (a conferência lê todos os jogos do curso; aula sem vaga não paga isso).
            const confirmArtSlots =
              blocks.some((block) => hasArtSlots(block.content)) ||
              existingRows.some((row) => !row.archivedAt && hasArtSlots(row.content))
                ? await startArtSlotGuard(content, snapshot.lesson.courseId)
                : null
            // Course lock is already held by write(). Claim BEFORE any old chain is overwritten.
            await content.claimStudioChains(
              snapshot.lesson.courseId,
              blocks.flatMap((block) => studioChainCandidate(block.content)),
              existingRows.flatMap((block) => studioChainCandidate(block.content)),
            )
            // Client-provided identities can only create new rows or retain this lesson's own rows.
            if (ids.length) {
              const foreign = await tx
                .select({ id: lessonBlocks.id })
                .from(lessonBlocks)
                .where(
                  and(inArray(lessonBlocks.id, ids), sql`${lessonBlocks.lessonId} <> ${lessonId}`),
                )
              if (foreign.length) throw new ValidationError('Um bloco pertence a outra aula.')
            }
            await tx
              .update(lessonBlocks)
              .set({ archivedAt: new Date() })
              .where(
                and(
                  eq(lessonBlocks.lessonId, lessonId),
                  isNull(lessonBlocks.archivedAt),
                  ids.length ? notInArray(lessonBlocks.id, ids) : undefined,
                ),
              )
            // Só deslocar quem muda de posição. Os removidos já foram arquivados e
            // não ocupam o índice único. Liberar todos os destinos antes das trocas.
            const byId = new Map(existingRows.map((row) => [row.id, row]))
            const moving = blocks.flatMap((block, position) => {
              const row = byId.get(block.id)
              return row && !row.archivedAt && row.sortOrder !== position ? [row.id] : []
            })
            if (moving.length)
              await tx
                .update(lessonBlocks)
                .set({ sortOrder: sql`${lessonBlocks.sortOrder} - 2000000` })
                .where(
                  and(
                    eq(lessonBlocks.lessonId, lessonId),
                    inArray(lessonBlocks.id, moving),
                    isNull(lessonBlocks.archivedAt),
                  ),
                )
            for (const [sortOrder, block] of blocks.entries()) {
              const old = byId.get(block.id)
              if (old && old.kind !== block.content.kind)
                throw new ValidationError(
                  'Para trocar o tipo, adicione outro bloco. O histórico do bloco original será preservado.',
                )
              // A revisão pedagógica desconsidera exemplos do professor e habilidades.
              // Pular a escrita somente quando o JSON completo também permaneceu igual.
              if (
                old &&
                !old.archivedAt &&
                old.sortOrder === sortOrder &&
                isDeepStrictEqual(old.content, block.content)
              )
                continue
              let previousContent = old?.content
              if (old) {
                try {
                  previousContent = canonicalizeBlockContent(this.parseBlock(old.content))
                } catch {
                  /* Previously invalid content gets a new revision after repair. */
                }
              }
              const changed =
                !old ||
                blockRevisionFingerprint(previousContent) !==
                  blockRevisionFingerprint(block.content)
              const values = {
                lessonId,
                kind: block.content.kind,
                content: block.content,
                archivedAt: null,
                sortOrder,
                contentRevision: changed ? randomUUID().replaceAll('-', '') : old.contentRevision,
              }
              await tx
                .insert(lessonBlocks)
                .values({ id: block.id, ...values })
                .onConflictDoUpdate({ target: lessonBlocks.id, set: values })
              if (old && quizGateFingerprint(old.content) !== quizGateFingerprint(block.content))
                await tx.delete(quizAttempts).where(eq(quizAttempts.blockId, block.id))
            }
            // Validate against the final set, avoiding transient conflicts while replacing content.
            if ((await content.countCertificateBlocks(snapshot.lesson.courseId)) > 1)
              throw new ValidationError('O curso já possui um bloco de certificado.')
            for (const block of blocks)
              if (block.content.kind === 'pinta' && block.content.chain?.trim())
                await assertPintaChainTypeMatches(
                  content,
                  snapshot.lesson.courseId,
                  block.content,
                  block.id,
                )
            const attachmentIds = draft.document.attachments.map((a) => a.id)
            if (attachmentIds.length) {
              const foreign = await tx
                .select({ id: lessonAttachments.id })
                .from(lessonAttachments)
                .where(
                  and(
                    inArray(lessonAttachments.id, attachmentIds),
                    sql`${lessonAttachments.lessonId} <> ${lessonId}`,
                  ),
                )
              if (foreign.length) throw new ValidationError('Um anexo pertence a outra aula.')
            }
            await tx.delete(lessonAttachments).where(eq(lessonAttachments.lessonId, lessonId))
            if (draft.document.attachments.length)
              await tx.insert(lessonAttachments).values(
                draft.document.attachments.map((a, sortOrder) => ({
                  ...a,
                  zappyStudentNotebook: a.zappyStudentNotebook ?? false,
                  lessonId,
                  sortOrder,
                })),
              )
            await tx
              .update(lessons)
              .set({
                title: draft.document.title.trim(),
                slug: draft.document.slug,
                estimatedMinutes: draft.document.estimatedMinutes,
                isPublished: true,
                updatedAt: new Date(),
              })
              .where(eq(lessons.id, lessonId))
            const structure = {
              lessonId,
              sections: draft.document.sections,
              revision: randomUUID(),
            }
            await tx
              .insert(lessonStructures)
              .values(structure)
              .onConflictDoUpdate({ target: lessonStructures.lessonId, set: structure })
            // Depois das partes: a ordem do desenho e do jogo DENTRO da aula vem delas.
            await confirmArtSlots?.()
            return {
              ...draft.document,
              blocks: blocks.map((b) => ({ id: b.id, content: { ...b.content } })),
            }
          },
        )
      },
    )
    return result
  }
}
