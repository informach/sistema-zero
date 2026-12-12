import type {
  LessonDraft,
  LessonDraftCommand,
  LessonDraftDocument,
  LessonDraftIssue,
} from '@sistemazero/core/learning'
import type { PintaLessonModel } from '@sistemazero/core/learning/pinta-lesson-model'

export interface StudioDraftRuntimeContext {
  revision: string
  block: { kind: string | null; environment: unknown; curation: unknown } | null
}

export interface StudioDraftObjectiveReferenceScope {
  lessonId: string
  blockId: string
  sectionId: string
  draftRevision: string
}

/** Server-side admission only; never populated from the public draft command body. */
export interface LessonDraftModelAdmission {
  verifiedPintaModels: readonly PintaLessonModel[]
}

export interface LessonDraftRepository {
  /** Private source snapshots of this section only; never materializes a draft. */
  readStudioObjectiveReferences(
    scope: StudioDraftObjectiveReferenceScope,
  ): Promise<{ initialProject: unknown; registry: unknown } | null>
  /** Scalar fence for the same existing draft/block/section association. */
  isStudioObjectiveReferencesCurrent(scope: StudioDraftObjectiveReferenceScope): Promise<boolean>
  /** Existing draft only; no materialization, sources, assets or publication reads. */
  readStudioRuntimeContext(
    lessonId: string,
    blockId: string | null,
  ): Promise<StudioDraftRuntimeContext | null>
  read(lessonId: string): Promise<LessonDraft>
  change(
    lessonId: string,
    authorId: string,
    command: LessonDraftCommand,
    admission?: LessonDraftModelAdmission,
  ): Promise<LessonDraft>
  replace(
    lessonId: string,
    authorId: string,
    expectedRevision: string,
    operationId: string,
    document: LessonDraftDocument,
    admission?: LessonDraftModelAdmission,
  ): Promise<LessonDraft>
  publish(
    lessonId: string,
    authorId: string,
    expectedRevision: string,
    operationId: string,
    readyVideoIds: string[],
  ): Promise<LessonDraft>
  validate(
    lessonId: string,
    expectedRevision: string,
    readyVideoIds: string[],
  ): Promise<LessonDraftIssue[]>
  /** O que está publicado AGORA, no formato do rascunho (o painel compara com ele). */
  readPublished(lessonId: string): Promise<{ document: LessonDraftDocument; revision: string }>
  /** Traz o publicado de volta: `'all'` substitui tudo; uma lista traz só aquelas peças. */
  restorePublished(
    lessonId: string,
    authorId: string,
    expectedRevision: string,
    operationId: string,
    ids: string[] | 'all',
  ): Promise<LessonDraft>
  /** Desfaz a última restauração — vale só até a próxima alteração do rascunho. */
  undoRestore(
    lessonId: string,
    authorId: string,
    expectedRevision: string,
    operationId: string,
  ): Promise<LessonDraft>
  unpublish(
    lessonId: string,
    authorId: string,
    expectedRevision: string,
    operationId: string,
  ): Promise<LessonDraft>
}
