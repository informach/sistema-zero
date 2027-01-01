'use client'

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { type CourseModality, courseModalityOf } from '@sistemazero/core/course/modality'
import {
  isInteractiveBlock,
  isPdfAttachment,
  LESSON_SECTION_TEMPLATES,
  type LessonDraft,
  type LessonDraftIssue,
  MOLDA_LESSON_MAX_TRIANGLES,
} from '@sistemazero/core/learning'
import { PintaLessonModelSchema } from '@sistemazero/core/learning/pinta-lesson-model'
import {
  reconciliarVozesDoZappy,
  roteiroDoZappy,
  type SceneVozes,
} from '@sistemazero/core/learning/scene'
import {
  PYTHON_LEARNING_LEVELS,
  resolvePythonLearningLevel,
} from '@sistemazero/core/studio/python-learning'
import { BUILTIN_ART } from '@sistemazero/edisvg/builtins'
import {
  createLessonAsset,
  PINTA_LESSON_ASSET_OPTIONS,
  PINTA_TOOL_PRESETS,
  type PintaAsset,
  type PintaLessonAssetKind,
  sanitizePintaAsset,
} from '@sistemazero/pinta/assets'
import {
  BLOCK_LEVEL_OPTIONS,
  type BlockLevel,
  createEmptyProject,
  type EditableStudioProject,
  type IDEMode,
  normalizeBlockLevel,
  type StudioHandle,
} from '@sistemazero/studio'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import { ArrowLeft, ChevronDown, ExternalLink, GripVertical, Pencil, Plus } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { AdminHeader } from '@/components/admin/admin-header'
import { useConfirm } from '@/components/admin/use-confirm'
import { useSortableItem } from '@/components/dnd/use-sortable-item'
import {
  MoldaArtSlotFields,
  PintaArtSlotFields,
  StudioArtSlotsFields,
} from '@/components/editor/art-slot-fields'
import { CommerceBlockFields } from '@/components/editor/commerce-block-fields'
import { ConhecaTemaPicker } from '@/components/editor/conheca-tema-picker'
import { ReviewTools } from '@/components/editor/course-tools'
import { HtmlCodeEditor } from '@/components/editor/html-code-editor'
import { LearningBuilder } from '@/components/editor/learning-builder'
import { LessonBlockKindBadge } from '@/components/editor/lesson-block-kind'
import { LessonBriefFields } from '@/components/editor/lesson-brief-fields'
import { LessonContentCatalog } from '@/components/editor/lesson-content-catalog'
import { LessonCurriculumRefs } from '@/components/editor/lesson-curriculum-refs'
import { lessonEditorialWarnings } from '@/components/editor/lesson-editorial-warnings'
import { LessonManifestExport } from '@/components/editor/lesson-manifest-export'
import { LessonManifestImport } from '@/components/editor/lesson-manifest-import'
import { LessonMoreMenu } from '@/components/editor/lesson-more-menu'
import { LessonPublishedCompare } from '@/components/editor/lesson-published-compare'
import { LessonStructureEditor } from '@/components/editor/lesson-structure-editor'
import { LiveBroadcastCard } from '@/components/editor/live-broadcast-card'
import { PensaInitialBoardEditor } from '@/components/editor/pensa-initial-board-editor'
import { RichTextEditor } from '@/components/editor/rich-text-editor'
import { useLessonDraft } from '@/components/editor/use-lesson-draft'
import { VozZappyButton } from '@/components/editor/voz-zappy-button'
import { ZappySpeechEditor } from '@/components/editor/zappy-speech-editor'
import { AudioUploader } from '@/components/media/audio-uploader'
import { FileUploader, type UploadedFile } from '@/components/media/file-uploader'
import { ImageUploader } from '@/components/media/image-uploader'
import {
  type LessonVideoDeliveryReceipt,
  LessonVideoUploadRegistry,
  LessonVideoUploads,
  videoUploadStatusLabels,
} from '@/components/media/lesson-video-uploads'
import type { ReadyVideo } from '@/components/media/use-video-upload'
import { VideoThumbnailUploader } from '@/components/media/video-thumbnail-uploader'
import { VideoUploader } from '@/components/media/video-uploader'
import {
  PintaLessonAuthoring,
  type PintaLessonAuthoringHandle,
} from '@/components/pinta/pinta-lesson-authoring'
import { StudioBlocksPicker } from '@/components/studio/studio-blocks-picker'
import { StudioConfigClipboard } from '@/components/studio/studio-config-clipboard'
import { StudioEmbed } from '@/components/studio/studio-embed'
import { useStudioAuthoringOptions } from '@/components/studio/use-studio-authoring-options'
import { useStudioAuthoringPalette } from '@/components/studio/use-studio-authoring-palette'
import type { StudioAuthoringRuntimeScope } from '@/components/studio/use-studio-authoring-runtime'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import {
  importingGameAssetClash,
  lessonArtSlots,
  lessonGameImageNames,
  normalizeArtSlotName,
  studioArtSlotsFormIssue,
} from '@/lib/art-slot-authoring'
import { studentLessonLink } from '@/lib/course-modality'
import { EMPTY_LEARNING } from '@/lib/learning-form-defaults'
import {
  appendLessonSection,
  newAuthoringSection,
  type SectionStarterOptions,
} from '@/lib/lesson-authoring'
import {
  type BlockForm,
  briefFormFromContent,
  buildContent,
  EMPTY_BLOCK,
  EMPTY_MATERIALS,
  MOLDA_START_OPTIONS,
  MOLDA_TOOL_TIER_OPTIONS,
  type MoldaStartChoice,
  materialsFromContent,
  moldaFormFromContent,
  validateBlock,
  validateQuiz,
} from '@/lib/lesson-block-form'
import {
  type LessonFormBuffer,
  LessonFormBufferSlot,
  type LessonFormSnapshot,
} from '@/lib/lesson-form-buffer'
import { applyLessonVideoDelivery } from '@/lib/lesson-video-delivery'
import { studioAuthoringChoiceKey } from '@/lib/studio-authoring-options'
import {
  type AttachmentView,
  type BlockView,
  type CourseTreeView,
  DIALOGUE_MAX_LENGTH,
  DIALOGUE_POSES,
  type DialoguePose,
  LESSON_BLOCK_KIND_LABELS,
  type LessonBlockContent,
  type LessonBlockKind,
  type LessonContentView,
} from '@/lib/types'
import { MaterialsBuilder } from './materials-builder'
import { QuizBuilder } from './quiz-builder'

// O mapa vive em `lib/types.ts` desde a exportação de manifesto: a lista do que o formato
// NÃO carrega nomeia os blocos pelos MESMOS rótulos, e duas cópias divergiriam.
const KIND_LABELS = LESSON_BLOCK_KIND_LABELS
const subscribeEmptyForm = () => () => {}
const emptyBlockForm = () => EMPTY_BLOCK

/** Mutable third-party/editor boundaries receive copies, never the owned form bytes. */
function editorValue<T>(value: LessonFormSnapshot<T>): T
function editorValue(value: unknown): unknown {
  return structuredClone(value)
}

/** Nome de cada pose, só para o `alt` do seletor (a autora escolhe pela cara). */
const DIALOGUE_POSE_LABELS: Record<DialoguePose, string> = {
  speaking: 'Zappy acenando e falando',
  happy: 'Zappy feliz',
  thinking: 'Zappy pensativo',
  celebrating: 'Zappy comemorando',
}

// Os 6 degraus (dificuldade × eixo 2D/3D) vêm do PACOTE (`BLOCK_LEVEL_OPTIONS`,
// fonte única com labels) — não há lista hardcoded p/ desatualizar. Valores
// LEGADOS de aulas antigas são normalizados no load (`normalizeBlockLevel`).
const STUDIO_LEVELS = BLOCK_LEVEL_OPTIONS
// Categorias "sempre visíveis" do Estúdio: vêm do PACOTE (`CORE_CATEGORY_OPTIONS`),
// derivadas das categorias reais do toolbox — não há mais lista hardcoded p/ desatualizar.
/**
 * Qual preset gerou esta lista? Compara por CONJUNTO (a ordem do preset não é contrato).
 * Lista que não bate com nenhum é tratada como "tudo" — o único caso hoje é um bloco salvo por
 * um deploy mais novo, e mostrar um preset errado seria pior do que mostrar o mais permissivo.
 */
function presetOfAllowTools(allow?: string[]): 'essencial' | 'livre' | 'tudo' {
  if (!allow || allow.length === 0) return 'tudo'
  // ⚠️ Compara CONJUNTOS (a ordem do preset não é contrato) e deduplica os dois lados: uma lista
  // com repetição vinda de jsonb editado à mão passaria por igual só pelo tamanho.
  const atual = new Set(allow)
  const same = (a: readonly string[]) => {
    const preset = new Set(a)
    return preset.size === atual.size && [...preset].every((id) => atual.has(id))
  }
  if (same(PINTA_TOOL_PRESETS.essencial)) return 'essencial'
  if (same(PINTA_TOOL_PRESETS.livre)) return 'livre'
  return 'tudo'
}

export function LessonEditorClient(props: Parameters<typeof LessonEditorSession>[0]) {
  return (
    <LessonEditorSession key={`${props.authorId}:${props.courseId}:${props.lessonId}`} {...props} />
  )
}

function LessonEditorSession({
  courseId,
  lessonId,
  currentRole,
  authorId,
  studentAppUrls,
}: {
  courseId: string
  lessonId: string
  currentRole: string
  authorId: string
  /** URLs públicas dos apps de aluno ("Ver como aluno") — ausentes → botão oculto. */
  studentAppUrls?: { adult?: string; kids?: string }
}) {
  const canWrite = currentRole === 'superadmin' || currentRole === 'admin'
  const draftState = useLessonDraft(lessonId, authorId)
  const { session, draft } = draftState
  const exampleCapture = useRef<(() => Promise<void>) | null>(null)
  const sectionAuthoringGeneration = useRef(0)
  const [sectionAuthoringEpoch, setSectionAuthoringEpoch] = useState(0)
  const registerExampleCapture = useCallback((capture: () => Promise<void>) => {
    exampleCapture.current = capture
    return () => {
      if (exampleCapture.current === capture) exampleCapture.current = null
    }
  }, [])
  const canCaptureExample = useCallback(
    () =>
      canWrite && session.canEdit() && sectionAuthoringGeneration.current === sectionAuthoringEpoch,
    [canWrite, session, sectionAuthoringEpoch],
  )
  const loading = draftState.status === 'loading'
  const [preview, setPreview] = useState(false)
  const [reviewResult, setReviewResult] = useState<{
    document: NonNullable<typeof draft>['document']
    issues: LessonDraftIssue[]
  } | null>(null)
  const issues = reviewResult?.document === draft?.document ? (reviewResult?.issues ?? []) : []
  const [blockId, setBlockId] = useState('')
  const [blockSectionId, setBlockSectionId] = useState<string | null>(null)
  const [attachmentId, setAttachmentId] = useState('')
  const [editorVersion, setEditorVersion] = useState(0)
  const [area, setArea] = useState<'sections' | 'materials' | 'data'>('sections')
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [compareOpen, setCompareOpen] = useState(false)
  /** O menu "Mais" pediu o roteiro: a área Dados abre e o painel pedido já vem aberto. */
  const [roteiroPedido, setRoteiroPedido] = useState<'import' | 'export' | null>(null)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [focusRequest, setFocusRequest] = useState<{
    sectionId: string
    target?: 'completion' | 'settings'
    sequence: number
  }>()
  const blockReturnFocus = useRef<HTMLElement | null>(null)
  const blockReturnScroll = useRef(0)
  const blockHeadingRef = useRef<HTMLHeadingElement>(null)
  const [uploads] = useState(() => new LessonVideoUploadRegistry())
  const uploadStates = useSyncExternalStore(
    uploads.subscribe,
    uploads.getSnapshot,
    uploads.getSnapshot,
  )
  const activeUpload = Object.values(uploadStates).some((state) =>
    ['requesting-ticket', 'uploading', 'processing'].includes(state.phase),
  )
  const lesson = useMemo<LessonContentView | null>(
    () =>
      draft
        ? {
            id: lessonId,
            courseId,
            moduleId: '',
            sortOrder: 0,
            isPublished: draft.isPublished,
            title: draft.document.title,
            slug: draft.document.slug,
            estimatedMinutes: draft.document.estimatedMinutes,
            blocks: draft.document.blocks.map((b, sortOrder) => ({
              ...b,
              kind: b.content.kind,
              lessonId,
              sortOrder,
              blockRevision: b.id.replaceAll('-', ''),
            })),
            attachments: draft.document.attachments.map((a, sortOrder) => ({
              ...a,
              zappyStudentNotebook: a.zappyStudentNotebook ?? false,
              lessonId,
              sortOrder,
            })),
          }
        : null,
    [draft, lessonId, courseId],
  )
  /** Um arquivo pode ser usado como livro, download, fonte do Zappy ou combinado. */
  const attachmentUses = useMemo(() => {
    const uses = new Map<string, string[]>()
    const add = (id: string, use: string) => uses.set(id, [...(uses.get(id) ?? []), use])
    for (const block of draft?.document.blocks ?? []) {
      if (block.content.kind === 'ebook') add(block.content.attachmentId, 'Livro 3D')
      if (block.content.kind === 'materials')
        for (const item of block.content.items)
          if (item.kind === 'file') add(item.attachmentId, 'Material para baixar')
    }
    for (const attachment of draft?.document.attachments ?? [])
      if (attachment.zappyStudentNotebook) add(attachment.id, 'Passo a passo do projeto (Zappy)')
    return uses
  }, [draft])
  /** Slug/audience/status do curso + publicação DESTA aula (p/ o "Ver como aluno"). */
  const [courseInfo, setCourseInfo] = useState<{
    slug: string
    audience: 'adult' | 'kids'
    /** Curso ao vivo: transmissão no lugar do vídeo, anotações da professora por parte. */
    modality: CourseModality
    /** Curso para pais: o "Ver aula publicada" abre na área dos pais. */
    learner?: 'child' | 'parents'
    status: string
    lessonPublished: boolean
  } | null>(null)
  const live = courseInfo?.modality === 'live'
  const [busy, setBusy] = useState(false)
  const { confirm, confirmDialog } = useConfirm()

  const [blockOpen, setBlockOpen] = useState(false)
  const [editingBlock, setEditingBlock] = useState<BlockView | null>(null)
  const studioRuntimeScope: StudioAuthoringRuntimeScope | undefined =
    draft && canWrite
      ? {
          userId: authorId,
          context: {
            kind: 'authoring',
            lessonId,
            draftRevision: draft.revision,
            blockId: editingBlock?.id ?? null,
            purpose: 'authoring',
          },
        }
      : undefined
  const [blockForms] = useState(() => new LessonFormBufferSlot<BlockForm>(() => session.canEdit()))
  const blockOpening = useSyncExternalStore(
    blockForms.subscribe,
    blockForms.getCurrent,
    blockForms.getCurrent,
  )
  const blockForm = useSyncExternalStore(
    blockOpening?.subscribe ?? subscribeEmptyForm,
    blockOpening?.getSnapshot ?? emptyBlockForm,
    blockOpening?.getSnapshot ?? emptyBlockForm,
  )
  const interactiveFields = useMemo(
    () => editorValue<BlockForm['interactive']>(blockForm.interactive),
    [blockForm.interactive],
  )
  const quizFields = useMemo(() => editorValue<BlockForm['quiz']>(blockForm.quiz), [blockForm.quiz])
  const materialFields = useMemo(
    () => editorValue<BlockForm['materials']>(blockForm.materials),
    [blockForm.materials],
  )
  const setBlockForm = (
    change:
      | LessonFormSnapshot<BlockForm>
      | ((form: LessonFormSnapshot<BlockForm>) => LessonFormSnapshot<BlockForm>),
  ) => {
    if (!blockOpening) return false
    return typeof change === 'function' ? blockOpening.update(change) : blockOpening.set(change)
  }
  function openBlockForm(id: string, initial: BlockForm) {
    const previous = blockForms.getCurrent()
    if (previous) blockForms.close(previous)
    blockForms.open(id, initial)
  }
  const [studioAuthoringProject, setStudioAuthoringProject] =
    useState<EditableStudioProject | null>(null)
  const isPythonAuthoring = studioAuthoringProject?.programmingLanguage === 'python'
  const studioAuthoring = useStudioAuthoringOptions(
    blockOpen && blockForm.kind === 'studio' && !blockForm.galleryEnabled,
  )
  const studioPalette = useStudioAuthoringPalette(
    blockOpen && blockForm.kind === 'studio' && !blockForm.galleryEnabled,
    studioAuthoringProject,
    studioAuthoring.prepared,
  )
  const currentBlockEditor = useRef({ id: blockId, open: blockOpen, lessonId })
  if (
    currentBlockEditor.current.id !== blockId ||
    currentBlockEditor.current.open !== blockOpen ||
    currentBlockEditor.current.lessonId !== lessonId
  )
    currentBlockEditor.current = { id: blockId, open: blockOpen, lessonId }
  useEffect(() => {
    if (blockOpen) blockHeadingRef.current?.focus()
  }, [blockOpen])
  /**
   * Grava o dicionário da voz do Zappy no bloco.
   *
   * ⚠⚠ O dicionário é SUBSTITUÍDO, nunca fundido com o anterior: a chave é o texto falado, então
   * fundir manteria para sempre a entrada da frase ANTIGA — lixo que conta no teto de 40 entradas e
   * que um dia faria o bloco ser recusado por um áudio que ninguém mais ouve.
   *
   * ⚠ Na cena o dicionário mora na ATIVIDADE; no balão do Zappy, no próprio bloco.
   */
  const aplicarVozes = useCallback(
    (id: string, vozes: SceneVozes) => {
      const bloco = session.getSnapshot().draft?.document.blocks.find((b) => b.id === id)
      if (!bloco) return
      const atual = bloco.content
      const content: LessonBlockContent =
        atual.kind === 'dialogue'
          ? { ...atual, vozes }
          : atual.kind === 'quiz'
            ? { ...atual, vozes }
            : atual.kind === 'interactive' && atual.activity?.type === 'experimentation'
              ? { ...atual, activity: { ...atual.activity, vozes } }
              : atual
      if (content === atual) return
      session.enqueue({ type: 'block', block: { id, content } }, true)
    },
    [session],
  )
  const receiveVideo = useCallback(
    (id: string, video: ReadyVideo, receipt: LessonVideoDeliveryReceipt) => {
      applyLessonVideoDelivery({
        session,
        blockId: id,
        video,
        receipt,
        currentOpening: blockForms.getCurrent,
      })
    },
    [session, blockForms],
  )
  // Tipo de atividade do bloco Estúdio (redesenho 24/07): controla o segmented do
  // TOPO do form e o que aparece (Pro esconde a curadoria de blocos). NÃO entra no
  // payload — o kind REAL vive no projeto (o embed sincroniza via onKindResolved).
  const [studioKind, setStudioKind] = useState<'blocks' | 'pro'>('blocks')
  // "Configurações avançadas" colapsada (abre sozinha na edição fora do default).
  const [advancedOpen, setAdvancedOpen] = useState(false)
  // Handle do Estúdio embutido na autoria — lido no saveBlock (snapshot do projeto inicial).
  const studioHandleRef = useRef<StudioHandle | null>(null)
  const galleryStudioSeed = useMemo(
    () => createEmptyProject(blockId ?? 'gallery', 'Projeto da galeria'),
    [blockId],
  )
  // Handle do Pinta embutido — lido no saveBlock (snapshot do desenho inicial).
  const pintaCaptureRef = useRef<PintaLessonAuthoringHandle | null>(null)
  const [pintaRetained, setPintaRetained] = useState<{
    opening: LessonFormBuffer<BlockForm>
    json: string
  } | null>(null)
  const [pintaReplaceBase, setPintaReplaceBase] = useState<{
    opening: LessonFormBuffer<BlockForm>
    json: string
  } | null>(null)
  const [changingPintaSeed, setChangingPintaSeed] = useState(false)
  /**
   * O desenho que o embed do Pinta abre. Fixado por `useMemo` na CRIAÇÃO (tipo+tamanho) e vindo do
   * bloco na edição. ⚠️ Trocar o tipo/tamanho recria o desenho — por isso os selects só aparecem
   * em bloco NOVO, antes de haver traço para perder.
   */
  const pintaSeed = useMemo<PintaAsset | null>(() => {
    if (editingBlock?.content.kind === 'pinta' && !editingBlock.content.gallery) {
      // Vem do jsonb: sanea na borda. Malformado → o embed não monta e o save avisa, em vez de
      // abrir um editor com um desenho que sumiria no próximo load.
      return editingBlock.content.initialAsset == null
        ? createLessonAsset(blockForm.pintaAssetKind, blockForm.pintaSize)
        : sanitizePintaAsset(editingBlock.content.initialAsset)
    }
    return createLessonAsset(blockForm.pintaAssetKind, blockForm.pintaSize)
  }, [editingBlock, blockForm.pintaAssetKind, blockForm.pintaSize])
  const pintaSource = useMemo(() => {
    if (pintaRetained?.opening === blockOpening) return pintaRetained.json
    if (editingBlock?.content.kind === 'pinta') {
      const model = PintaLessonModelSchema.safeParse(editingBlock.content.initialAsset)
      if (model.success) return model.data
    }
    return pintaSeed
  }, [pintaRetained, blockOpening, editingBlock, pintaSeed])
  // Bloco cujas ENTREGAS o professor está acompanhando (dialog separado).

  const [attOpen, setAttOpen] = useState(false)
  const [editingAtt, setEditingAtt] = useState<AttachmentView | null>(null)
  const [attForm, setAttForm] = useState({
    label: '',
    url: '',
    fileType: '',
    sizeBytes: '',
    zappyStudentNotebook: false,
  })

  // Arrastar só após 5px (deixa o clique nos botões do card livre).
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const load = useCallback(async () => {
    await session.load()
    // "Ver como aluno": a árvore traz slug/audience/status + a publicação da aula
    // (o LessonContentView não os carrega). Best-effort — sem ela o botão só some.
    try {
      const tree = await apiGet<CourseTreeView>(`/api/members/courses/${courseId}`)
      const treeLesson = tree.modules.flatMap((m) => m.lessons).find((l) => l.id === lessonId)
      setCourseInfo({
        slug: tree.slug,
        audience: (tree.audience ?? 'adult') as 'adult' | 'kids',
        modality: courseModalityOf(tree.modality),
        learner: tree.learner,
        status: tree.status,
        lessonPublished: treeLesson?.isPublished ?? false,
      })
    } catch {
      setCourseInfo(null)
    }
  }, [lessonId, courseId, session])

  useEffect(() => {
    let active = true
    void apiGet<CourseTreeView>(`/api/members/courses/${courseId}`)
      .then((tree) => {
        if (!active) return
        const treeLesson = tree.modules.flatMap((m) => m.lessons).find((l) => l.id === lessonId)
        setCourseInfo({
          slug: tree.slug,
          audience: tree.audience === 'kids' ? 'kids' : 'adult',
          modality: courseModalityOf(tree.modality),
          learner: tree.learner,
          status: tree.status,
          lessonPublished: treeLesson?.isPublished ?? false,
        })
      })
      .catch((error) => {
        if (active) toast.error(error.message ?? 'Não foi possível carregar o curso.')
      })
    return () => {
      active = false
    }
  }, [lessonId, courseId])

  // ── Blocos ──
  function openCreateBlock(sectionId: string | null) {
    blockReturnFocus.current = window.document.activeElement as HTMLElement
    blockReturnScroll.current = window.scrollY
    setBlockSectionId(sectionId)
    setCatalogOpen(true)
  }
  function createBlock(kind: LessonBlockKind) {
    setStudioAuthoringProject(null)
    const id = crypto.randomUUID()
    setBlockId(id)
    setEditingBlock(null)
    openBlockForm(id, {
      ...EMPTY_BLOCK,
      kind,
      toolPurpose: ['delivery', 'closing'].includes(
        session.getSnapshot().draft?.document.sections.find((s) => s.id === blockSectionId)
          ?.intent ?? '',
      )
        ? 'submission'
        : 'experiment',
    })
    setStudioKind('blocks')
    setAdvancedOpen(false)
    setBlockOpen(true)
    setCatalogOpen(false)
  }
  function openEditBlock(b: BlockView) {
    blockReturnFocus.current = window.document.activeElement as HTMLElement
    blockReturnScroll.current = window.scrollY
    setBlockId(b.id)
    setBlockSectionId(
      session.getSnapshot().draft?.document.sections.find((s) => s.blockIds.includes(b.id))?.id ??
        null,
    )
    setEditingBlock(b)
    const c = b.content
    setStudioAuthoringProject(c.kind === 'studio' ? c.initialProject : null)
    openBlockForm(b.id, {
      ...EMPTY_BLOCK,
      kind: c.kind,
      galleryEnabled: (c.kind === 'studio' || c.kind === 'pinta') && !!c.gallery,
      galleryMin: c.kind === 'studio' || c.kind === 'pinta' ? (c.gallery?.minItems ?? 1) : 1,
      galleryMax: c.kind === 'studio' || c.kind === 'pinta' ? (c.gallery?.maxItems ?? 6) : 6,
      interactive: c.kind === 'interactive' ? c : EMPTY_LEARNING,
      toolPurpose:
        c.kind === 'studio' || c.kind === 'pinta' || c.kind === 'pensa'
          ? (c.purpose ?? 'submission')
          : 'submission',
      pensaInitialBoard: c.kind === 'pensa' ? c.initialBoard : null,
      conhecaTema: c.kind === 'conheca' ? c.tema : 'video',
      dialoguePose: c.kind === 'dialogue' ? (c.pose ?? 'speaking') : 'speaking',
      dialogueText: c.kind === 'dialogue' ? c.text : '',
      dialogueZappySpeech: c.kind === 'dialogue' ? c.zappySpeech : undefined,
      dialogueVozes: c.kind === 'dialogue' ? c.vozes : undefined,
      markdown: c.kind === 'rich_text' ? (c.markdown ?? '') : '',
      html: c.kind === 'rich_text' ? (c.html ?? '') : c.kind === 'embed' ? (c.html ?? '') : '',
      src: c.kind === 'video' ? c.src : '',
      posterUrl: c.kind === 'video' ? (c.posterUrl ?? '') : '',
      url: c.kind === 'image' || c.kind === 'audio' ? c.url : '',
      // Preserva o provider legado (youtube/file) — salvar sem trocar o vídeo não corrompe.
      provider: c.kind === 'video' ? c.provider : 'vimeo',
      durationSeconds:
        (c.kind === 'video' || c.kind === 'audio') && c.durationSeconds != null
          ? String(c.durationSeconds)
          : '',
      alt: c.kind === 'image' ? (c.alt ?? '') : '',
      caption: c.kind === 'image' ? (c.caption ?? '') : '',
      quiz:
        c.kind === 'quiz'
          ? { questions: c.questions, passingScore: c.passingScore, vozes: c.vozes }
          : EMPTY_BLOCK.quiz,
      captions: c.kind === 'video' ? (c.captions ?? []) : [],
      ebookAttachmentId: c.kind === 'ebook' ? c.attachmentId : '',
      title: c.kind === 'ebook' ? (c.title ?? '') : '',
      // Aula salva antes da reforma 2D/3D guarda o valor LEGADO → normaliza.
      studioLevel:
        c.kind === 'studio' ? (normalizeBlockLevel(c.level) ?? 'iniciante-2d') : 'iniciante-2d',
      studioCategories: c.kind === 'studio' ? (c.allowCategories ?? []) : [],
      // Legado SEM allowedModes = os 3 modos liberados (preserva na edição — só o
      // bloco NOVO nasce com o default enxuto ['blocks']).
      studioModes:
        c.kind === 'studio' ? (c.allowedModes ?? ['blocks', 'bridge', 'code']) : ['blocks'],
      studioAllowReveal: c.kind === 'studio' ? (c.allowLevelReveal ?? true) : true,
      studioPythonLevel: c.kind === 'studio' ? resolvePythonLearningLevel(c.pythonLevel) : 1,
      studioAllowBlocks: c.kind === 'studio' ? (c.allowBlocks ?? []) : [],
      studioChain: c.kind === 'studio' ? (c.chain ?? '') : '',
      studioArtSlots:
        c.kind === 'studio' ? (c.artSlots ?? []).map(({ name, mode }) => ({ name, mode })) : [],
      studioShowcaseEnabled: c.kind === 'studio' ? (c.showcase?.enabled ?? false) : false,
      studioShowcaseTitle: c.kind === 'studio' ? (c.showcase?.title ?? '') : '',
      studioShowcaseSummary: c.kind === 'studio' ? (c.showcase?.summary ?? '') : '',
      studioShowcaseCover: c.kind === 'studio' ? (c.showcase?.defaultCoverUrl ?? '') : '',
      certBaseImageUrl: c.kind === 'certificate' ? (c.baseImageUrl ?? '') : '',
      certIntroLine: c.kind === 'certificate' ? (c.introLine ?? '') : '',
      certCoursePhrase: c.kind === 'certificate' ? (c.coursePhrase ?? '') : '',
      certBodyText: c.kind === 'certificate' ? (c.bodyText ?? '') : '',
      certSig1Url: c.kind === 'certificate' ? (c.signatures?.[0]?.imageUrl ?? '') : '',
      certSig1Name: c.kind === 'certificate' ? (c.signatures?.[0]?.name ?? '') : '',
      certSig2Url: c.kind === 'certificate' ? (c.signatures?.[1]?.imageUrl ?? '') : '',
      certSig2Name: c.kind === 'certificate' ? (c.signatures?.[1]?.name ?? '') : '',
      certSig1Role: c.kind === 'certificate' ? (c.signatures?.[0]?.role ?? '') : '',
      certSig2Role: c.kind === 'certificate' ? (c.signatures?.[1]?.role ?? '') : '',
      certSig1Credentials: c.kind === 'certificate' ? (c.signatures?.[0]?.credentials ?? '') : '',
      certSig2Credentials: c.kind === 'certificate' ? (c.signatures?.[1]?.credentials ?? '') : '',
      comingSoonMessage: c.kind === 'coming_soon' ? (c.message ?? '') : '',
      commerceOfferRef: c.kind === 'purchase' ? c.offerRef : '',
      commerceCampaignCode: c.kind === 'gift' ? (c.campaignCode ?? '') : '',
      commerceBenefitCode: c.kind === 'gift' ? (c.benefitCode ?? '') : '',
      commerceDescription: c.kind === 'gift' || c.kind === 'purchase' ? (c.description ?? '') : '',
      commerceButtonLabel: c.kind === 'gift' || c.kind === 'purchase' ? (c.buttonLabel ?? '') : '',
      materials: c.kind === 'materials' ? materialsFromContent(c) : EMPTY_MATERIALS,
      materialsBookPreview: c.kind === 'materials' && c.bookPreview === true,
      // Tipo/tamanho não são re-hidratados: na EDIÇÃO quem manda é o desenho salvo (o editor
      // abre com ele e o botão "Tamanho" dele resolve o resto). Os selects ficam escondidos.
      pintaAssetKind: EMPTY_BLOCK.pintaAssetKind,
      pintaSize: EMPTY_BLOCK.pintaSize,
      pintaToolPreset: c.kind === 'pinta' ? presetOfAllowTools(c.allowTools) : 'essencial',
      pintaChain: c.kind === 'pinta' ? (c.chain ?? '') : '',
      pintaArtSlotName: c.kind === 'pinta' ? (c.artSlot?.name ?? '') : '',
      pintaArtSlotReplaces: c.kind === 'pinta' ? (c.artSlot?.replaces ?? '') : '',
      // "Para quem cria" (Visionário): o Molda traz pelo `moldaFormFromContent`, logo abaixo.
      ...briefFormFromContent(c.kind === 'pinta' ? c.brief : undefined),
      ...(c.kind === 'molda' ? moldaFormFromContent(c) : {}),
    })
    if (c.kind === 'studio') {
      const projectKind = (c.initialProject as { kind?: string } | undefined)?.kind
      setStudioKind(projectKind === 'pro' ? 'pro' : 'blocks')
      // "Configurações avançadas" abre sozinha quando algum campo está fora do
      // default — senão o autor editaria sem ver a curadoria custom que existe.
      const modes = c.allowedModes ?? ['blocks', 'bridge', 'code']
      const modesDefault = modes.length === 1 && modes[0] === 'blocks'
      setAdvancedOpen(
        (normalizeBlockLevel(c.level) ?? 'iniciante-2d') !== 'iniciante-2d' ||
          !modesDefault ||
          (c.allowCategories ?? []).length > 0 ||
          // ⚠️ Desde 08/08 o default é NÃO revelar, então quem foge do padrão é
          // quem PERMITE. Bloco legado sem o campo valia `true` e também foge —
          // deixar a condição antiga aqui abriria a seção em todo bloco novo e a
          // esconderia justamente nas aulas que liberam o destravamento.
          (c.allowLevelReveal ?? true) === true ||
          Boolean(c.showcase?.title || c.showcase?.summary || c.showcase?.defaultCoverUrl),
      )
    } else {
      setStudioKind('blocks')
      setAdvancedOpen(false)
    }
    setBlockOpen(true)
  }
  const captureBlock = useCallback(
    (immediate = false) => {
      if (!blockId || !blockOpen) return
      const opening = blockForms.getCurrent()
      if (!opening || opening.targetId !== blockId) return
      const blockForm = editorValue<BlockForm>(opening.getSnapshot())
      const project = blockForm.galleryEnabled
        ? editingBlock?.content.kind === 'studio'
          ? editingBlock.content.initialProject
          : galleryStudioSeed
        : (studioHandleRef.current?.getProject() ?? undefined)
      if (blockForm.kind === 'studio' && !project) return
      // Controls preserve the queued model; drawing changes use the full-document capture.
      const currentPinta = session
        .getSnapshot()
        .draft?.document.blocks.find((block) => block.id === blockId)?.content
      const pintaModel = currentPinta?.kind === 'pinta' ? currentPinta.initialAsset : null
      const content = buildContent(blockForm, project, editingBlock?.content, pintaModel)
      const before = session.getSnapshot().draft?.document
      const isNew = before && !before.blocks.some((b) => b.id === blockId)
      const accepted = session.enqueue(
        { type: 'block', block: { id: blockId, content }, sectionId: blockSectionId },
        immediate,
      )
      if (
        isNew &&
        (((content.kind === 'studio' || content.kind === 'pinta') && !content.gallery) ||
          content.kind === 'molda') &&
        blockSectionId
      ) {
        const section = before.sections.find((s) => s.id === blockSectionId)
        if (
          section &&
          !section.workspaceBlockId &&
          !section.externalTool &&
          !before.blocks.some(
            (b) =>
              section.blockIds.includes(b.id) &&
              (b.content.kind === 'studio' ||
                b.content.kind === 'pinta' ||
                b.content.kind === 'molda'),
          )
        ) {
          const current = session.getSnapshot().draft?.document
          if (current)
            session.enqueue(
              {
                type: 'structure',
                sections: current.sections.map((s) =>
                  s.id === blockSectionId ? { ...s, workspaceBlockId: blockId } : s,
                ),
              },
              immediate,
            )
        }
      }
      if ((content.kind === 'studio' || content.kind === 'pinta') && content.gallery) {
        const current = session.getSnapshot().draft?.document
        if (current?.sections.some((s) => s.workspaceBlockId === blockId))
          session.enqueue(
            {
              type: 'structure',
              sections: current.sections.map((s) =>
                s.workspaceBlockId === blockId ? { ...s, workspaceBlockId: null } : s,
              ),
            },
            immediate,
          )
      }
      if (content.kind === 'video' && content.provider === 'vimeo') {
        const current = session.getSnapshot().draft
        const plan = current?.document.plannedVideos.find((v) => v.blockId === blockId)
        const videoId = content.src.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/)?.[1] ?? null
        if (current && (!plan || plan.videoId !== videoId))
          session.enqueue(
            {
              type: 'planned-videos',
              plannedVideos: plan
                ? current.document.plannedVideos.map((v) =>
                    v.blockId === blockId ? { ...v, videoId } : v,
                  )
                : [
                    ...current.document.plannedVideos,
                    { blockId, instructions: 'Vídeo desta parte', videoId },
                  ],
            },
            immediate,
          )
      }
      return accepted
    },
    [blockId, blockOpen, editingBlock, session, blockSectionId, galleryStudioSeed, blockForms],
  )
  const currentCapture = useRef({
    lessonId,
    blockId,
    open: blockOpen,
    form: blockForm,
    capture: captureBlock,
    editorOwner: currentBlockEditor.current,
    environment: studioAuthoringChoiceKey(studioAuthoringProject),
    pintaSource,
  })
  currentCapture.current = {
    lessonId,
    blockId,
    open: blockOpen,
    form: blockForm,
    capture: captureBlock,
    editorOwner: currentBlockEditor.current,
    environment: studioAuthoringChoiceKey(studioAuthoringProject),
    pintaSource,
  }
  useEffect(() => {
    void editorVersion
    void blockForm
    captureBlock()
  }, [captureBlock, editorVersion, blockForm])

  /**
   * "Importar roteiro" e "Exportar roteiro" do menu Mais: os painéis continuam em Dados da aula.
   * Troca de área do mesmo jeito que as abas (guardando os editores antes) e pede o painel.
   */
  function abrirRoteiro(qual: 'import' | 'export') {
    void captureEditors()
      .then(() => {
        setArea('data')
        setPreview(false)
        setRoteiroPedido(qual)
      })
      .catch((error) => toast.error(error.message))
  }

  // O painel pedido pelo menu só existe depois que a área Dados aparece: abre e leva o foco até ele.
  // Se ele não estiver na tela (um bloco aberto, a aula ainda carregando), o pedido é descartado:
  // senão ficaria guardado e rolaria a tela sozinho mais tarde, sem ninguém ter pedido.
  useEffect(() => {
    if (!roteiroPedido || area !== 'data') return
    const painel = window.document.querySelector<HTMLDetailsElement>(
      `#lesson-roteiro-${roteiroPedido} details`,
    )
    if (!painel) {
      setRoteiroPedido(null)
      return
    }
    painel.open = true
    painel.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
    painel.querySelector<HTMLElement>('summary')?.focus()
    setRoteiroPedido(null)
  }, [roteiroPedido, area])

  /**
   * O primeiro problema do bloco aberto. Além do `validateBlock` (puro, só o form), o Estúdio
   * confere as vagas contra os blocos desta aula: um modelo 3D do Molda só entra "Nos materiais".
   */
  function blockFormIssue(): string | null {
    return (
      validateBlock(blockForm) ??
      (blockForm.kind === 'studio' && !blockForm.galleryEnabled
        ? studioArtSlotsFormIssue(
            blockForm.studioArtSlots,
            lessonArtSlots(draft?.document.blocks ?? [], editingBlock?.id),
          )
        : null)
    )
  }
  async function captureEditors() {
    const captureExample = exampleCapture.current
    const owner = currentCapture.current
    const assertCurrent = () => {
      const current = currentCapture.current
      if (
        currentBlockEditor.current !== owner.editorOwner ||
        current.editorOwner !== owner.editorOwner ||
        current.lessonId !== owner.lessonId ||
        current.blockId !== owner.blockId ||
        current.open !== owner.open ||
        current.form.kind !== owner.form.kind ||
        current.form.galleryEnabled !== owner.form.galleryEnabled ||
        current.environment !== owner.environment ||
        current.pintaSource !== owner.pintaSource
      )
        throw new Error(
          'A configuração do bloco mudou durante a gravação. Revise o bloco antes de continuar.',
        )
      return current
    }
    assertCurrent()
    await captureExample?.()
    if (exampleCapture.current !== captureExample)
      throw new Error('A parte em edição mudou durante a captura. Tente novamente.')
    assertCurrent()
    if (blockOpen && blockForm.kind === 'studio' && !blockForm.galleryEnabled) {
      await studioHandleRef.current?.save()
      assertCurrent()
    }
    assertCurrent()
    const drawing = blockOpen && blockForm.kind === 'pinta' && !blockForm.galleryEnabled
    if (drawing) {
      const capture = pintaCaptureRef.current
      if (!capture) throw Error('Aguarde o desenho completo abrir antes de continuar.')
      await capture.flush()
      assertCurrent()
      if (pintaCaptureRef.current !== capture)
        throw Error('A abertura do desenho mudou durante a gravação.')
    }
    assertCurrent().capture(true)
    if (drawing) {
      await session.flush()
      assertCurrent()
    }
  }
  async function changePintaCreation(
    change: (form: LessonFormSnapshot<BlockForm>) => LessonFormSnapshot<BlockForm>,
  ) {
    if (busy) return
    setBusy(true)
    setChangingPintaSeed(true)
    try {
      await captureEditors()
      const opening = blockForms.getCurrent(),
        capture = pintaCaptureRef.current
      if (!opening || !capture)
        throw Error('Aguarde o desenho completo abrir antes de mudar a tela.')
      const document = await capture.portable()
      if (blockForms.getCurrent() !== opening || pintaCaptureRef.current !== capture)
        throw Error('A abertura do desenho mudou.')
      setPintaReplaceBase({ opening, json: document.json })
      if (!setBlockForm(change)) throw Error('O formulário não pode trocar a tela agora.')
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Não foi possível mudar a tela. Seu desenho foi mantido.',
      )
    } finally {
      setChangingPintaSeed(false)
      setBusy(false)
    }
  }
  async function changeGalleryMode(galleryEnabled: boolean) {
    if (galleryEnabled === blockForm.galleryEnabled) return
    const apply = async () => {
      setBusy(true)
      try {
        if (!blockForm.galleryEnabled) {
          await captureEditors()
          if (blockForm.kind === 'pinta') {
            const opening = blockForms.getCurrent(),
              capture = pintaCaptureRef.current
            if (!opening || !capture)
              throw Error('Aguarde o desenho completo abrir antes de mudar o envio.')
            const document = await capture.portable()
            if (blockForms.getCurrent() !== opening || pintaCaptureRef.current !== capture)
              throw Error('A abertura do desenho mudou.')
            setPintaRetained({ opening, json: document.json })
          }
          const block = session.getSnapshot().draft?.document.blocks.find((b) => b.id === blockId)
          if (!block || (block.content.kind !== 'studio' && block.content.kind !== 'pinta'))
            throw new Error('Aguarde o projeto carregar antes de mudar onde o projeto é enviado.')
          // Keep the latest embedded seed while the gallery fields are open, including new blocks.
          setEditingBlock({
            ...block,
            kind: block.content.kind,
            lessonId,
            sortOrder: 0,
            blockRevision: block.id.replaceAll('-', ''),
          })
        }
        setBlockForm((form) => ({
          ...form,
          galleryEnabled,
          toolPurpose: galleryEnabled ? 'submission' : form.toolPurpose,
        }))
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : 'Não foi possível preparar o envio pela galeria.',
        )
      } finally {
        setBusy(false)
      }
    }
    const shared =
      session
        .getSnapshot()
        .draft?.document.sections.filter(
          (s) => s.workspaceBlockId === blockId && s.id !== blockSectionId,
        ) ?? []
    if (galleryEnabled && shared.length)
      confirm({
        title: 'Trocar o projeto compartilhado pelo envio da galeria',
        message: `Este projeto é usado por ${shared.length} outra(s) parte(s). A galeria não é um editor incorporado: os vínculos serão retirados e os objetivos deverão ser associados a outro projeto. O projeto inicial será preservado.`,
        confirmText: 'Trocar e revisar vínculos',
        onConfirm: apply,
      })
    else await apply()
  }
  async function closeBlock() {
    try {
      await captureEditors()
      const opening = blockForms.getCurrent()
      if (opening) blockForms.close(opening)
      currentBlockEditor.current = { id: blockId, open: false, lessonId }
      setBlockOpen(false)
      requestAnimationFrame(() => {
        blockReturnFocus.current?.focus({ preventScroll: true })
        window.scrollTo({ top: blockReturnScroll.current })
      })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível capturar o projeto.')
    }
  }
  /**
   * Restaurar e desfazer encerram os formularios e as transferencias abertos ANTES de recarregar:
   * um editor de bloco aberto sobre um documento que acabou de mudar gravaria o estado velho por
   * cima (a mesma limpeza do aviso de conflito).
   */
  function fecharTrabalhoLocal() {
    // Explicit reconciliation retires the old editor synchronously, before async restore.
    // Ordinary autosave revisions keep this generation and the same working copy.
    sectionAuthoringGeneration.current++
    setSectionAuthoringEpoch(sectionAuthoringGeneration.current)
    exampleCapture.current = null
    const opening = blockForms.getCurrent()
    if (opening) blockForms.close(opening)
    currentBlockEditor.current = { id: '', open: false, lessonId }
    uploads.clear()
    setBlockOpen(false)
    setEditingBlock(null)
    setAttOpen(false)
    setCatalogOpen(false)
    setPreview(false)
    setFocusRequest(undefined)
    setReviewResult(null)
  }
  // ⚠️ `busy` trava o resto do cabeçalho enquanto a restauração está em voo: sem ele, um
  // "Revisar e publicar" no meio do caminho validaria um documento que já mudou.
  async function restaurarDoPublicado(ids?: string[]) {
    setBusy(true)
    try {
      await beforePublish()
      const current = session.getSnapshot().draft
      if (!current) return
      await apiSend(`/api/members/lessons/${lessonId}/draft/restore-published`, 'POST', {
        expectedRevision: current.revision,
        operationId: crypto.randomUUID(),
        ...(ids ? { ids } : {}),
      })
      fecharTrabalhoLocal()
      await load()
      toast.success(
        ids ? 'Conteúdo trazido de volta.' : 'Rascunho restaurado da versão publicada.',
        {
          action: { label: 'Desfazer', onClick: () => void desfazerRestauracao() },
          duration: 12000,
        },
      )
    } finally {
      setBusy(false)
    }
  }
  async function desfazerRestauracao() {
    setBusy(true)
    try {
      const current = session.getSnapshot().draft
      if (!current) return
      await apiSend(`/api/members/lessons/${lessonId}/draft/undo-restore`, 'POST', {
        expectedRevision: current.revision,
        operationId: crypto.randomUUID(),
      })
      fecharTrabalhoLocal()
      await load()
      toast.success('Restauração desfeita.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível desfazer.')
    } finally {
      setBusy(false)
    }
  }
  async function beforePublish() {
    await captureEditors()
    await session.flush()
  }
  async function reviewLesson() {
    setBusy(true)
    try {
      await beforePublish()
      const current = session.getSnapshot().draft
      if (!current) return
      const found = await apiSend<LessonDraftIssue[]>(
        `/api/members/lessons/${lessonId}/draft/validate`,
        'POST',
        { expectedRevision: current.revision, operationId: crypto.randomUUID() },
      )
      setReviewResult({ document: current.document, issues: found })
      setReviewOpen(true)
    } catch (error) {
      toast.error((error as ApiError).message ?? 'Não foi possível revisar a aula.')
    } finally {
      setBusy(false)
    }
  }
  function createStructure(intent: string, options?: SectionStarterOptions) {
    const current = session.getSnapshot().draft
    if (!current || current.document.sections.length >= 60) return
    const template = LESSON_SECTION_TEMPLATES.find((t) => t.intent === intent)
    const section = {
      ...newAuthoringSection(),
      title: template?.title ?? 'Conheça a plataforma',
      intent: template?.intent ?? 'presentation',
    }
    const created: { id: string; content: LessonBlockContent }[] = []
    const add = (content: LessonBlockContent) => {
      const block = { id: crypto.randomUUID(), content }
      created.push(block)
      return block.id
    }
    const seed = (kind: LessonBlockKind, gallery = false) =>
      buildContent(
        {
          ...EMPTY_BLOCK,
          kind,
          toolPurpose: gallery ? 'submission' : 'experiment',
          galleryEnabled: gallery,
        },
        kind === 'studio' ? createEmptyProject(crypto.randomUUID(), 'Meu projeto') : undefined,
        undefined,
        null,
      )
    let sections = current.document.sections
    if (intent === 'application' || intent === 'delivery') {
      if (!options) return
      const existing = current.document.blocks.find((b) => b.id === options.workspaceBlockId)
      if (
        options.project === 'existing' &&
        (!existing || !['studio', 'pinta', 'molda', 'pensa'].includes(existing.content.kind))
      )
        return
      // Molda não tem galeria nem ferramenta completa fora da aula: só começa um projeto NOVO.
      if (
        (options.tool === 'molda' || options.tool === 'pensa') &&
        options.project !== 'new' &&
        options.project !== 'existing'
      )
        return
      add(
        seed(
          // Curso ao vivo: quem explica é a transmissão do encontro, nunca um bloco de vídeo.
          intent === 'application' && !live
            ? 'video'
            : courseInfo?.audience === 'adult'
              ? 'rich_text'
              : 'dialogue',
        ),
      )
      if (intent === 'application') {
        if (options.project === 'existing') section.workspaceBlockId = options.workspaceBlockId
        else if (
          options.project === 'external' &&
          options.tool !== 'molda' &&
          options.tool !== 'pensa'
        )
          section.externalTool = options.tool === 'studio' ? 'estudio' : 'pinta'
        else section.workspaceBlockId = add(seed(options.tool))
      } else if (
        options.project === 'existing' &&
        existing &&
        (existing.content.kind === 'studio' ||
          existing.content.kind === 'pinta' ||
          existing.content.kind === 'molda' ||
          existing.content.kind === 'pensa')
      ) {
        // Delivery moves the existing block; all references to that workspace stay intact.
        created.push({ id: existing.id, content: { ...existing.content, purpose: 'submission' } })
        sections = sections.map((s) => ({
          ...s,
          blockIds: s.blockIds.filter((id) => id !== existing.id),
          ...(s.completion
            ? {
                completion: {
                  ...s.completion,
                  blockIds: s.completion.blockIds.filter((id) => id !== existing.id),
                },
              }
            : {}),
        }))
      } else if (options.tool === 'pensa' || options.tool === 'molda') {
        const content = seed(options.tool)
        if (content.kind === 'pensa' || content.kind === 'molda')
          add({ ...content, purpose: 'submission' })
      } else add(seed(options.tool, true))
    } else if (intent === 'exploration') {
      add({
        ...EMPTY_LEARNING,
        activity: { type: 'experimentation', scene: 'world' },
      })
    } else
      add(
        seed(
          intent === 'presentation' && !live
            ? 'video'
            : intent === 'closing'
              ? 'quiz'
              : intent === 'material'
                ? 'ebook'
                : courseInfo?.audience === 'adult'
                  ? 'rich_text'
                  : 'dialogue',
        ),
      )
    try {
      for (const change of appendLessonSection(current.document, section, created, sections))
        session.enqueue(change, true)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível criar a parte.')
      return
    }
    const next = session.getSnapshot().draft?.document
    if (!next) return
    const videos = created.filter((b) => b.content.kind === 'video')
    if (videos.length)
      session.enqueue(
        {
          type: 'planned-videos',
          plannedVideos: [
            ...next.plannedVideos,
            ...videos.map((b) => ({ blockId: b.id, instructions: '', videoId: null })),
          ],
        },
        true,
      )
    setFocusRequest({
      sectionId: section.id,
      target: intent === 'platform' ? 'completion' : 'settings',
      sequence: Date.now(),
    })
    setArea('sections')
    const first = created[0]
    if (first && !['application', 'delivery', 'platform'].includes(intent))
      openEditBlock({
        ...first,
        kind: first.content.kind,
        lessonId,
        sortOrder: 0,
        blockRevision: first.id.replaceAll('-', ''),
      })
  }
  const publication = useRef<{ expectedRevision: string; operationId: string } | null>(null)
  async function publish(): Promise<boolean> {
    if (activeUpload) {
      toast.error('Aguarde o envio e o processamento dos vídeos antes de publicar.')
      return false
    }
    setBusy(true)
    setReviewResult(null)
    try {
      await beforePublish()
      const current = session.getSnapshot().draft
      if (!current) return false
      const retry = publication.current?.expectedRevision === current.revision
      const command =
        retry && publication.current
          ? publication.current
          : { expectedRevision: current.revision, operationId: crypto.randomUUID() }
      const found = retry
        ? []
        : await apiSend<LessonDraftIssue[]>(
            `/api/members/lessons/${lessonId}/draft/validate`,
            'POST',
            command,
          )
      setReviewResult({ document: current.document, issues: found })
      if (found.length) {
        toast.error('Confira as pendências indicadas nos blocos antes de publicar.')
        return false
      }
      const confirmPublication = session.publicationConfirmation(command.expectedRevision)
      publication.current = command
      const published = await apiSend<LessonDraft<LessonBlockContent>>(
        `/api/members/lessons/${lessonId}/draft/publish`,
        'POST',
        command,
      )
      publication.current = null
      const adoption = confirmPublication(published)
      if (adoption === 'stale') return false
      if (adoption === 'conflict') {
        toast.error(session.getSnapshot().error)
        return false
      }
      setCourseInfo((current) => (current ? { ...current, lessonPublished: true } : null))
      toast.success(
        live
          ? 'Aula publicada. Turmas novas deste curso ganham um encontro para ela.'
          : 'Aula publicada. A base do Zappy será atualizada com esta versão.',
      )
      return true
    } catch (error) {
      toast.error((error as ApiError).message ?? 'Não foi possível publicar.')
      return false
    } finally {
      setBusy(false)
    }
  }
  function deleteBlock(b: BlockView) {
    confirm({
      title: 'Retirar bloco do percurso',
      message:
        'O bloco será retirado ao publicar. Os envios e o histórico dos alunos serão preservados.',
      confirmText: 'Retirar bloco',
      confirmVariant: 'destructive',
      onConfirm: async () => {
        uploads.remove(b.id)
        session.enqueue({ type: 'remove-block', blockId: b.id }, true)
      },
    })
  }
  function handleAttachmentDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!lesson || !over || active.id === over.id) return
    const from = lesson.attachments.findIndex((a) => a.id === active.id)
    const to = lesson.attachments.findIndex((a) => a.id === over.id)
    if (from < 0 || to < 0) return
    session.enqueue(
      { type: 'attachments', attachments: arrayMove(lesson.attachments, from, to) },
      true,
    )
  }

  // ── Anexos ──
  function openCreateAtt() {
    setAttachmentId(crypto.randomUUID())
    setEditingAtt(null)
    setAttForm({ label: '', url: '', fileType: '', sizeBytes: '', zappyStudentNotebook: false })
    setAttOpen(true)
  }
  function openEditAtt(a: AttachmentView) {
    setAttachmentId(a.id)
    setEditingAtt(a)
    setAttForm({
      label: a.label,
      url: a.url,
      fileType: a.fileType ?? '',
      sizeBytes: a.sizeBytes == null ? '' : String(a.sizeBytes),
      zappyStudentNotebook: a.zappyStudentNotebook,
    })
    setAttOpen(true)
  }
  function saveAtt() {
    if (!attachmentId || !attForm.url || !attForm.label.trim()) {
      toast.error('Envie o arquivo e informe o nome antes de salvar.')
      return
    }
    if (attForm.zappyStudentNotebook && !isPdfAttachment(attForm)) {
      toast.error('O Passo a passo do projeto para o Zappy precisa ser um PDF.')
      return
    }
    const current = session.getSnapshot().draft
    if (!current) return
    const attachment = {
      id: attachmentId,
      label: attForm.label,
      url: attForm.url,
      fileType: attForm.fileType || null,
      sizeBytes: attForm.sizeBytes ? Number(attForm.sizeBytes) : null,
      zappyStudentNotebook: attForm.zappyStudentNotebook,
    }
    const attachments = current.document.attachments.some((a) => a.id === attachmentId)
      ? current.document.attachments.map((a) => (a.id === attachmentId ? attachment : a))
      : [...current.document.attachments, attachment]
    session.enqueue({ type: 'attachments', attachments }, true)
    setAttOpen(false)
  }
  function deleteAtt(a: AttachmentView) {
    const usages = attachmentUses.get(a.id)
    if (usages?.length) {
      toast.error(
        `Este arquivo está em uso: ${[...new Set(usages)].join(', ')}. Remova o vínculo antes de excluí-lo.`,
      )
      return
    }
    const current = session.getSnapshot().draft
    if (current)
      session.enqueue(
        {
          type: 'attachments',
          attachments: current.document.attachments.filter((item) => item.id !== a.id),
        },
        true,
      )
  }

  /**
   * O item de ARQUIVO de um bloco de materiais: sobe o arquivo, cria (ou reaproveita) o ANEXO da
   * aula e devolve o id dele, que é o que o bloco guarda.
   *
   * ⚠️⚠️ O bloco nunca guarda a URL. O anexo é quem tem a entrega privada por trás — R2
   * privado, `storageRef` que não chega ao navegador, marca d'água por aluno no PDF —, e o
   * `content` de um bloco viaja CRU para o aluno: um `r2priv:<key>` aqui vazaria a chave do bucket
   * e passaria por fora da marca d'água.
   *
   * ⚠️ Mesmo arquivo já anexado = mesmo anexo (dedupe por URL). Sem isso, trocar o arquivo de um
   * item duas vezes deixaria anexos órfãos na aula, que a autora veria na lista sem saber de onde
   * vieram.
   */
  function addMaterialAttachment(file: UploadedFile): string {
    const current = session.getSnapshot().draft
    if (!current) return ''
    const existente = current.document.attachments.find((a) => a.url === file.url)
    if (existente) return existente.id
    const attachment = {
      id: crypto.randomUUID(),
      label: file.filename,
      url: file.url,
      fileType: file.fileType || null,
      sizeBytes: file.sizeBytes ?? null,
    }
    session.enqueue(
      { type: 'attachments', attachments: [...current.document.attachments, attachment] },
      true,
    )
    return attachment.id
  }

  return (
    <LessonVideoUploads registry={uploads} onReady={receiveVideo}>
      <div className="space-y-6">
        {confirmDialog}
        <Link
          href={`/admin/membros/cursos/${courseId}`}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Conteúdo do curso
        </Link>

        {/* O título da aula na linha principal; o endereço é secundário e o ID não aparece. */}
        <AdminHeader
          title={lesson?.title || (loading ? 'Carregando a aula…' : 'Aula')}
          description={lesson ? `Endereço /${lesson.slug}` : undefined}
          acoesAbaixo
          action={
            <div className="flex flex-wrap gap-2">
              {canWrite ? (
                <Button
                  onClick={() => void reviewLesson()}
                  disabled={busy || loading || draftState.status === 'conflict'}
                >
                  {busy ? <Spinner /> : null}Revisar e publicar
                </Button>
              ) : null}
              {(() => {
                // "Ver como a criança vê" / "Ver como o aluno vê": abre a aula no app de quem
                // estuda (pela audience) com a PRÓPRIA conta de equipe (passe livre). Rascunho →
                // 404 nessa visão (o filtro roda antes do bypass), por isso só habilita publicado.
                // ⚠️ Curso ao vivo não tem essa porta: a aula abre pela sala do encontro.
                const link = studentLessonLink(courseInfo, studentAppUrls, lessonId)
                if (!link) return null
                const { url, enabled: publishedBoth } = link
                const kids = courseInfo?.audience === 'kids'
                return (
                  <Button
                    variant="outline"
                    disabled={!publishedBoth}
                    title={
                      publishedBoth
                        ? `Abre com o passe da equipe. As travas e a gamificação ${kids ? 'de uma criança' : 'de um aluno'} de verdade não são simuladas.`
                        : `Publique a aula e o curso para ver. O rascunho não abre na área ${kids ? 'da criança' : 'do aluno'}.`
                    }
                    onClick={() => window.open(url, '_blank', 'noopener')}
                  >
                    <ExternalLink className="size-4" />{' '}
                    {kids ? 'Ver como a criança vê' : 'Ver como o aluno vê'}
                  </Button>
                )
              })()}
              {canWrite ? (
                <VozZappyButton
                  blocos={draft?.document.blocks ?? []}
                  disabled={busy || loading || draftState.status === 'conflict'}
                  onVozes={aplicarVozes}
                />
              ) : null}
              <LessonMoreMenu
                items={[
                  {
                    id: 'compare',
                    label: 'Comparar com a versão publicada',
                    title:
                      'O que está publicado continua inteiro, mesmo o que você apagou no rascunho.',
                    disabled: busy || loading || !draft,
                    onSelect: () => setCompareOpen(true),
                  },
                  ...(canWrite && draft?.canUndoRestore
                    ? [
                        {
                          id: 'undo-restore',
                          label: 'Desfazer a restauração',
                          disabled: busy || loading,
                          onSelect: () => void desfazerRestauracao(),
                        },
                      ]
                    : []),
                  ...(canWrite && courseInfo
                    ? [
                        {
                          id: 'import-script',
                          label: 'Importar roteiro',
                          title: 'Abre a importação do roteiro em Dados da aula.',
                          disabled: loading || !lesson || blockOpen,
                          onSelect: () => abrirRoteiro('import'),
                        },
                      ]
                    : []),
                  // Exportar é LEITURA: quem só pode ver a aula também leva o roteiro embora.
                  ...(courseInfo && draft
                    ? [
                        {
                          id: 'export-script',
                          label: 'Exportar roteiro',
                          title: 'Abre a exportação do roteiro em Dados da aula.',
                          disabled: loading || !lesson || blockOpen,
                          onSelect: () => abrirRoteiro('export'),
                        },
                      ]
                    : []),
                  ...(canWrite && draft?.isPublished
                    ? [
                        {
                          id: 'unpublish',
                          label: 'Tirar a aula do ar',
                          destructive: true,
                          disabled: busy,
                          onSelect: () =>
                            confirm({
                              title: 'Tirar a aula do ar',
                              message: `A aula deixa de aparecer para ${courseInfo?.audience === 'kids' ? 'as crianças' : 'os alunos'}. O conteúdo e o histórico continuam guardados.`,
                              confirmText: 'Tirar do ar',
                              onConfirm: async () => {
                                await beforePublish()
                                const current = session.getSnapshot().draft
                                if (!current) return
                                await apiSend(
                                  `/api/members/lessons/${lessonId}/draft/unpublish`,
                                  'POST',
                                  {
                                    expectedRevision: current.revision,
                                    operationId: crypto.randomUUID(),
                                    readyVideoIds: [],
                                  },
                                )
                                await load()
                              },
                            }),
                        },
                      ]
                    : []),
                ]}
              />
            </div>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <p role="status" className="text-sm">
              {draftState.status === 'saved'
                ? 'Rascunho salvo'
                : draftState.status === 'saving'
                  ? 'Salvando…'
                  : draftState.status === 'loading'
                    ? 'Abrindo o rascunho…'
                    : draftState.error}
            </p>
            {draft ? (
              <Badge variant={draft.isPublished ? 'success' : 'muted'}>
                {draft.isPublished ? 'Aula publicada' : 'Aula ainda não publicada'}
              </Badge>
            ) : null}
          </div>
          {draftState.status === 'error' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void (draft ? session.flush() : session.load()).catch((error) =>
                  toast.error(error.message),
                )
              }}
            >
              Tentar novamente
            </Button>
          )}
        </div>
        {draftState.status === 'conflict' && (
          <div
            role="alert"
            className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4"
          >
            <p>
              Alguém salvou outra versão desta aula enquanto você editava. O que você fez aqui
              continua guardado neste navegador.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  const blob = new Blob([JSON.stringify(draftState.recovery, null, 2)], {
                    type: 'application/json',
                  })
                  const url = URL.createObjectURL(blob)
                  const link = window.document.createElement('a')
                  link.href = url
                  link.download = `aula-${lessonId}-copia-local.json`
                  link.click()
                  URL.revokeObjectURL(url)
                }}
              >
                Baixar a minha cópia
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  // Descartar a edição local explicitamente também descarta formulários e transferências.
                  fecharTrabalhoLocal()
                  void session.restoreServerVersion().catch((error) => toast.error(error.message))
                }}
              >
                Abrir a versão salva e guardar a minha cópia
              </Button>
            </div>
            <details>
              <summary className="cursor-pointer text-sm">Detalhes técnicos: a minha cópia</summary>
              <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap text-xs">
                {JSON.stringify(draftState.recovery?.document, null, 2)}
              </pre>
            </details>
          </div>
        )}
        {/* Curso ao vivo: o cartão fica no topo de todas as áreas (a transmissão é da aula
            inteira, não de uma parte), menos dentro do editor de um bloco. */}
        {draft && live && !blockOpen ? <LiveBroadcastCard /> : null}
        {draft && (
          <fieldset
            hidden={blockOpen}
            className="flex flex-wrap gap-2 border-b border-border pb-3"
            aria-label="Áreas de edição da aula"
          >
            {(
              [
                { id: 'sections', label: 'Partes da aula' },
                { id: 'materials', label: 'Arquivos da aula' },
                { id: 'data', label: 'Dados da aula' },
              ] as const
            ).map((item) => (
              <Button
                key={item.id}
                variant={area === item.id ? 'default' : 'ghost'}
                aria-pressed={area === item.id}
                onClick={() => {
                  void captureEditors()
                    .then(() => {
                      setArea(item.id)
                      setPreview(false)
                    })
                    .catch((error) => toast.error(error.message))
                }}
              >
                {item.label}
              </Button>
            ))}
          </fieldset>
        )}
        {draft && (
          <section
            hidden={area !== 'data' || blockOpen}
            className="rounded-xl border border-border bg-card p-4"
          >
            <h2 className="font-medium">Dados da aula</h2>
            <fieldset
              disabled={!canWrite || busy || draftState.status === 'conflict'}
              className="mt-4 grid gap-4 sm:grid-cols-2"
            >
              <Field label="Título">
                <Input
                  value={draft.document.title}
                  maxLength={200}
                  onChange={(e) =>
                    session.enqueue({
                      type: 'metadata',
                      title: e.target.value,
                      slug: draft.document.slug,
                      estimatedMinutes: draft.document.estimatedMinutes,
                    })
                  }
                />
              </Field>
              <Field
                label="Endereço"
                hint="Nome curto da aula, usado no roteiro e nos arquivos exportados."
              >
                <Input
                  value={draft.document.slug}
                  maxLength={200}
                  onChange={(e) =>
                    session.enqueue({
                      type: 'metadata',
                      title: draft.document.title,
                      slug: e.target.value,
                      estimatedMinutes: draft.document.estimatedMinutes,
                    })
                  }
                />
              </Field>
              <Field label="Duração estimada (minutos)">
                <Input
                  type="number"
                  min={0}
                  max={10000}
                  value={draft.document.estimatedMinutes ?? ''}
                  onChange={(e) =>
                    session.enqueue({
                      type: 'metadata',
                      title: draft.document.title,
                      slug: draft.document.slug,
                      estimatedMinutes: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                />
              </Field>
            </fieldset>
          </section>
        )}
        {issues
          .filter((issue) => !issue.blockId && !issue.sectionId)
          .map((issue) => (
            <p key={issue.message} role="alert" className="text-sm text-destructive">
              {issue.message}
            </p>
          ))}
        {loading ? (
          <Card className="py-10 text-center text-muted-foreground">
            <Spinner className="mx-auto" />
          </Card>
        ) : !lesson ? (
          <Card className="py-10 text-center text-muted-foreground">Aula não encontrada.</Card>
        ) : (
          <>
            {canWrite && courseInfo && area === 'data' && !blockOpen && (
              <div id="lesson-roteiro-import">
                <LessonManifestImport
                  lessonId={lessonId}
                  lessonSlug={lesson.slug}
                  courseSlug={courseInfo.slug}
                  live={live}
                  disabled={busy || draftState.status === 'conflict'}
                  beforeImport={beforePublish}
                  onImported={load}
                />
              </div>
            )}
            {/* Exportar é LEITURA: quem só pode ver a aula também pode levar o roteiro embora. */}
            {courseInfo && draft && area === 'data' && !blockOpen && (
              <div id="lesson-roteiro-export">
                <LessonManifestExport document={draft.document} courseSlug={courseInfo.slug} />
              </div>
            )}
            {/* E6 (Sistema Zero Escola): as referências da BNCC da aula (relatórios da escola). */}
            {area === 'data' && !blockOpen && (
              <div id="lesson-bncc">
                <LessonCurriculumRefs lessonId={lessonId} canWrite={canWrite} />
              </div>
            )}
            {draft && (
              <div hidden={area === 'data' || blockOpen}>
                <LessonStructureEditor
                  key={sectionAuthoringEpoch}
                  registerExampleCapture={registerExampleCapture}
                  canCaptureExample={canCaptureExample}
                  authorId={authorId}
                  draftRevision={draft.revision}
                  live={live}
                  // A prévia e o ensaio montam a aula no layout do app de destino: os
                  // dois divergem desde 13/09/2026 (o kids não tem a barra do topo e
                  // leva o índice para o cabeçalho da seção).
                  // ⚠️ O fallback é 'adult', NÃO o 'kids' do catálogo de conteúdo aqui
                  // embaixo. A árvore do curso é best-effort: se ela falhar (sessão
                  // expirada, 502) o `courseInfo` fica null PARA SEMPRE, e um default
                  // kids montaria um curso ADULTO na tela da criança — o mesmo bug ao
                  // contrário. 'adult' é o layout de sempre, então o pior caso aqui é
                  // o comportamento anterior a esta mudança. Casa com a leitura da
                  // árvore, que já resolve audiência ausente como 'adult'.
                  audience={courseInfo?.audience ?? 'adult'}
                  area={area === 'materials' ? 'materials' : 'sections'}
                  focusRequest={focusRequest}
                  uploadStatus={videoUploadStatusLabels(uploadStates)}
                  onCreateStructure={createStructure}
                  lesson={lesson}
                  document={draft.document}
                  canWrite={canWrite && !busy && session.canEdit()}
                  onChange={(change, immediate) => session.enqueue(change, immediate)}
                  onExampleChange={(change, immediate) =>
                    canCaptureExample() && session.enqueue(change, immediate)
                  }
                  onAddBlock={openCreateBlock}
                  onEditBlock={openEditBlock}
                  onRemoveBlock={deleteBlock}
                  issues={issues}
                  preview={preview}
                  onPreviewChange={(value) => {
                    void captureEditors()
                      .then(() => setPreview(value))
                      .catch((error) => toast.error(error.message))
                  }}
                />
              </div>
            )}
            <div hidden={area !== 'materials' || blockOpen} className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-muted-foreground">Arquivos da aula</h3>
                {canWrite ? (
                  <Button variant="outline" size="sm" onClick={openCreateAtt}>
                    <Plus className="size-4" /> Adicionar arquivo
                  </Button>
                ) : null}
              </div>
              {lesson.attachments.length === 0 ? (
                <Card className="py-6 text-center text-sm text-muted-foreground">
                  Nenhum arquivo enviado para esta aula.
                </Card>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleAttachmentDragEnd}
                >
                  <SortableContext
                    items={lesson.attachments.map((a) => a.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {lesson.attachments.map((a) => (
                      <SortableAttachmentItem
                        key={a.id}
                        attachment={a}
                        canWrite={canWrite}
                        usages={attachmentUses.get(a.id) ?? []}
                        onEdit={() => openEditAtt(a)}
                        onDelete={() => deleteAtt(a)}
                      />
                    ))}
                  </SortableContext>
                </DndContext>
              )}
            </div>
          </>
        )}

        <Dialog
          open={catalogOpen}
          onClose={() => setCatalogOpen(false)}
          title="Adicionar conteúdo"
          className="max-w-3xl"
        >
          <LessonContentCatalog
            audience={courseInfo?.audience ?? 'kids'}
            live={live}
            onSelect={createBlock}
          />
        </Dialog>
        {compareOpen && draft ? (
          <LessonPublishedCompare
            lessonId={lessonId}
            draft={draft.document}
            canWrite={canWrite}
            onClose={() => setCompareOpen(false)}
            onRestore={restaurarDoPublicado}
          />
        ) : null}
        {blockOpen && (
          <section className="space-y-5 rounded-2xl border border-border bg-card p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground">
                  {lesson?.title} →{' '}
                  {draft?.document.sections.find((s) => s.id === blockSectionId)?.title ??
                    'Materiais de apoio'}
                </p>
                <h2
                  ref={blockHeadingRef}
                  tabIndex={-1}
                  className="mt-1 text-xl font-semibold outline-none"
                >
                  {KIND_LABELS[blockForm.kind]}
                </h2>
              </div>
              <Button variant="outline" onClick={() => void closeBlock()}>
                <ArrowLeft className="size-4" />
                Voltar ao percurso
              </Button>
            </div>
            <fieldset disabled={!canWrite || busy || draftState.status === 'conflict'}>
              <div className="flex flex-col gap-4">
                {(blockFormIssue() ||
                  (blockForm.kind === 'interactive' &&
                    !isInteractiveBlock(blockForm.interactive)) ||
                  (blockForm.kind === 'quiz' && validateQuiz(blockForm.quiz))) && (
                  <p className="text-sm text-muted-foreground">
                    {blockFormIssue() ??
                      (blockForm.kind === 'quiz'
                        ? validateQuiz(blockForm.quiz)
                        : 'Complete os campos da descoberta antes de publicar.')}
                  </p>
                )}
                <LessonBlockKindBadge kind={blockForm.kind} />
                {blockForm.kind === 'interactive' && (
                  <LearningBuilder
                    sectionCriteria={draft?.document.sections.some(
                      (s) => s.completion !== undefined,
                    )}
                    kids={courseInfo?.audience === 'kids'}
                    missoesHref={`/admin/membros/cursos/${courseId}/aulas/${lessonId}/missoes`}
                    value={interactiveFields}
                    onChange={(interactive) => setBlockForm((form) => ({ ...form, interactive }))}
                  />
                )}
                {(blockForm.kind === 'studio' || blockForm.kind === 'pinta') && (
                  <Field label="Onde a criança faz este trabalho?" htmlFor="gallery-mode">
                    <Select
                      id="gallery-mode"
                      value={blockForm.galleryEnabled ? 'gallery' : 'embedded'}
                      onChange={(event) => void changeGalleryMode(event.target.value === 'gallery')}
                    >
                      <option value="embedded">Dentro da aula</option>
                      <option value="gallery">
                        Na ferramenta completa, com envio pela galeria
                      </option>
                    </Select>
                    {blockForm.galleryEnabled && (
                      <p className="text-sm text-muted-foreground">
                        A parte avança depois de enviar à equipe. Selecione este bloco no critério
                        de conclusão da parte.
                      </p>
                    )}
                  </Field>
                )}
                {blockForm.galleryEnabled && blockForm.kind === 'pinta' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Mínimo de desenhos" htmlFor="gallery-min">
                      <Input
                        id="gallery-min"
                        type="number"
                        min={1}
                        max={blockForm.galleryMax}
                        value={blockForm.galleryMin}
                        onChange={(event) =>
                          setBlockForm((form) => ({
                            ...form,
                            galleryMin: Math.max(
                              1,
                              Math.min(form.galleryMax, Number(event.target.value) || 1),
                            ),
                          }))
                        }
                      />
                    </Field>
                    <Field label="Máximo de desenhos" htmlFor="gallery-max">
                      <Input
                        id="gallery-max"
                        type="number"
                        min={blockForm.galleryMin}
                        max={12}
                        value={blockForm.galleryMax}
                        onChange={(event) =>
                          setBlockForm((form) => ({
                            ...form,
                            galleryMax: Math.max(
                              form.galleryMin,
                              Math.min(12, Number(event.target.value) || 1),
                            ),
                          }))
                        }
                      />
                    </Field>
                    <p className="text-sm text-muted-foreground sm:col-span-2">
                      Personagens, cenários e peças em pixel ou vetor. Mapas com peças vinculadas
                      não entram nesta seleção.
                    </p>
                  </div>
                )}
                {(blockForm.kind === 'studio' ||
                  blockForm.kind === 'pinta' ||
                  blockForm.kind === 'molda' ||
                  blockForm.kind === 'pensa') &&
                  !blockForm.galleryEnabled && (
                    <Field label="Papel desta ferramenta" htmlFor="tool-purpose">
                      <Select
                        id="tool-purpose"
                        value={blockForm.toolPurpose}
                        onChange={(e) =>
                          setBlockForm((form) => ({
                            ...form,
                            toolPurpose:
                              e.target.value === 'experiment' ? 'experiment' : 'submission',
                          }))
                        }
                      >
                        <option value="submission">Criação com projeto enviado à equipe</option>
                        <option value="experiment">Experimento livre, sem envio</option>
                      </Select>
                    </Field>
                  )}
                {blockForm.kind === 'dialogue' ? (
                  <>
                    {/* A escolha é pela CARA, não pelo nome: quem monta a aula está
                  decidindo a expressão, e nome de pose não desenha nada. */}
                    <fieldset className="space-y-2">
                      <legend className="font-medium text-sm">Pose do Zappy</legend>
                      <div className="flex flex-wrap gap-3">
                        {DIALOGUE_POSES.map((pose) => (
                          <label key={pose} className="cursor-pointer">
                            <input
                              type="radio"
                              name="dialogue-pose"
                              value={pose}
                              checked={blockForm.dialoguePose === pose}
                              onChange={() => setBlockForm((f) => ({ ...f, dialoguePose: pose }))}
                              className="peer sr-only"
                            />
                            {/* biome-ignore lint/performance/noImgElement: Immutable preoptimized local WebP thumbnails preserve the exact exported artwork. */}
                            <img
                              src={BUILTIN_ART[pose].poster.url}
                              alt={DIALOGUE_POSE_LABELS[pose]}
                              width={64}
                              height={64}
                              className="size-16 rounded-xl border-2 border-transparent bg-muted/40 object-contain peer-checked:border-primary peer-focus-visible:outline-2 peer-focus-visible:outline-ring"
                            />
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <Field
                      label="Fala do Zappy"
                      htmlFor="dialogue-text"
                      hint="Texto simples e curto: o balão existe para não ser parede de texto. As quebras de linha são preservadas. Na comunidade adulta o mesmo bloco vira um recado destacado, sem o personagem."
                    >
                      <Textarea
                        id="dialogue-text"
                        value={blockForm.dialogueText}
                        maxLength={DIALOGUE_MAX_LENGTH}
                        rows={3}
                        placeholder="Ex.: Agora a gente vai fazer o dinossauro pular! Toque no bloco verde."
                        onChange={(e) =>
                          setBlockForm((f) => ({
                            ...f,
                            dialogueText: e.target.value,
                            // A exceção pertence ao texto exibido. Ao reescrever a fala, ela não
                            // pode sobreviver escondida e trocar a voz de uma frase nova.
                            dialogueZappySpeech: undefined,
                            dialogueVozes: undefined,
                          }))
                        }
                      />
                      <p className="text-muted-foreground text-xs">
                        {blockForm.dialogueText.trim().length} de {DIALOGUE_MAX_LENGTH} caracteres
                      </p>
                    </Field>
                    {blockForm.dialogueText.trim() ? (
                      <ZappySpeechEditor
                        rows={[
                          {
                            id: 'dialogue',
                            label: 'Fala do balão',
                            visibleText: blockForm.dialogueText.trim(),
                            override: blockForm.dialogueZappySpeech,
                          },
                        ]}
                        onChange={(_id, dialogueZappySpeech) =>
                          setBlockForm((f) => {
                            const roteiro = roteiroDoZappy(
                              f.dialogueText.trim(),
                              dialogueZappySpeech,
                            )
                            return {
                              ...f,
                              dialogueZappySpeech,
                              dialogueVozes: reconciliarVozesDoZappy([roteiro], f.dialogueVozes),
                            }
                          })
                        }
                        onPreviewVoice={(_id, dialogueZappySpeech, novasVozes) =>
                          setBlockForm((f) => {
                            const roteiro = roteiroDoZappy(
                              f.dialogueText.trim(),
                              dialogueZappySpeech,
                            )
                            return {
                              ...f,
                              dialogueZappySpeech,
                              dialogueVozes: reconciliarVozesDoZappy(
                                [roteiro],
                                f.dialogueVozes,
                                novasVozes,
                              ),
                            }
                          })
                        }
                      />
                    ) : null}
                  </>
                ) : null}

                {blockForm.kind === 'rich_text' ? (
                  <Field
                    label="Conteúdo"
                    hint="Salvo como markdown. Aparece igual na área do aluno."
                  >
                    <RichTextEditor
                      content={blockForm.markdown}
                      onChange={(markdown) => setBlockForm((f) => ({ ...f, markdown }))}
                    />
                  </Field>
                ) : null}

                {blockForm.kind === 'gift' || blockForm.kind === 'purchase' ? (
                  <CommerceBlockFields
                    form={blockForm}
                    audience={courseInfo?.audience ?? 'kids'}
                    courseSlug={courseInfo?.slug}
                    onChange={(patch) => setBlockForm((f) => ({ ...f, ...patch }))}
                  />
                ) : null}
                {blockForm.kind === 'conheca' ? (
                  <ConhecaTemaPicker
                    value={blockForm.conhecaTema}
                    onChange={(conhecaTema) => setBlockForm((f) => ({ ...f, conhecaTema }))}
                  />
                ) : null}
                {blockForm.kind === 'coming_soon' ? (
                  <>
                    <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
                      Enquanto este bloco estiver aqui, o aluno vê <strong>só este recado</strong>.
                      Os outros blocos e os anexos da aula ficam escondidos e ele não consegue
                      concluí-la. Com a trava sequencial ligada,{' '}
                      <strong>as aulas seguintes também ficam bloqueadas</strong> até você tirar o
                      bloco. Você continua vendo a aula inteira, inclusive no “Ver como aluno”.
                      Terminou de montar? Apague o bloco e a aula volta ao normal.
                    </p>
                    <Field
                      label="Recado (opcional)"
                      hint="Em branco usa o recado padrão de cada plataforma (o do kids é escrito para crianças)."
                    >
                      <Textarea
                        value={blockForm.comingSoonMessage}
                        maxLength={500}
                        placeholder="Ex.: esta aula chega na semana que vem."
                        onChange={(e) =>
                          setBlockForm((f) => ({ ...f, comingSoonMessage: e.target.value }))
                        }
                      />
                    </Field>
                  </>
                ) : null}

                {blockForm.kind === 'materials' ? (
                  <>
                    <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
                      Este bloco aparece <strong>no ponto em que você o colocar</strong> na parte,
                      na ordem que você montar, inclusive embaixo do vídeo, na coluna do conteúdo.
                      Arquivos só são obrigatórios se você marcar o download em Configurar avanço.
                      Imagens, recados, links e vídeos incorporados continuam opcionais neste bloco.
                    </p>
                    <label className="flex items-start gap-3 rounded-lg border border-border p-3 text-sm">
                      <input
                        type="checkbox"
                        checked={blockForm.materialsBookPreview}
                        onChange={(event) =>
                          setBlockForm((form) => ({
                            ...form,
                            materialsBookPreview: event.target.checked,
                          }))
                        }
                        className="mt-1 size-4"
                      />
                      <span>
                        <strong>Mostrar o PDF como livro na aula</strong>
                        <span className="mt-1 block text-muted-foreground">
                          O primeiro PDF deste bloco aparece para leitura ao lado do vídeo quando
                          houver espaço. O download continua abaixo do vídeo.
                        </span>
                      </span>
                    </label>
                    <MaterialsBuilder
                      value={materialFields}
                      onChange={(materials) => setBlockForm((f) => ({ ...f, materials }))}
                      onUploadFile={addMaterialAttachment}
                      attachments={lesson?.attachments ?? []}
                      attachmentLabel={(id) =>
                        session.getSnapshot().draft?.document.attachments.find((a) => a.id === id)
                          ?.label ?? null
                      }
                    />
                  </>
                ) : null}

                {blockForm.kind === 'video' ? (
                  <>
                    {live ? (
                      <p
                        role="note"
                        className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm"
                      >
                        Este curso é ao vivo: o vídeo da aula é a transmissão do encontro, que vira
                        a gravação da turma. Este bloco de vídeo é antigo e continua editável, mas
                        não aparece mais na lista de conteúdos novos. Se ele não for necessário,
                        retire-o da aula.
                      </p>
                    ) : null}
                    <div className="grid items-start gap-5 xl:grid-cols-2">
                      <Field
                        label="Vídeo (Vimeo)"
                        hint="Sobe direto pro Vimeo (resumável); duração e transcrição entram sozinhas."
                      >
                        <VideoUploader
                          blockId={blockId}
                          currentSrc={blockForm.src || undefined}
                          autoCheckStatus
                          onReady={(v) =>
                            setBlockForm((f) => ({
                              ...f,
                              provider: 'vimeo',
                              src: v.embedUrl,
                              durationSeconds:
                                v.durationSeconds != null
                                  ? String(v.durationSeconds)
                                  : f.durationSeconds,
                              captions: v.captions.length > 0 ? v.captions : f.captions,
                            }))
                          }
                        />
                      </Field>
                      <Field
                        label="Capa do vídeo"
                        hint={
                          blockForm.provider === 'vimeo'
                            ? 'A capa é aplicada ao vídeo no Vimeo e também aparece nas aulas que reutilizam esse vídeo.'
                            : undefined
                        }
                      >
                        {/vimeo\.com\/(?:video\/)?\d{6,12}/.test(blockForm.src) ? (
                          <VideoThumbnailUploader
                            key={blockForm.src}
                            videoId={
                              blockForm.src.match(
                                /vimeo\.com\/(?:video\/)?(\d{6,12})/,
                              )?.[1] as string
                            }
                          />
                        ) : blockForm.provider === 'file' ? (
                          <ImageUploader
                            scope="block"
                            value={blockForm.posterUrl}
                            onChange={(posterUrl) => setBlockForm((f) => ({ ...f, posterUrl }))}
                          />
                        ) : (
                          <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                            {blockForm.src
                              ? 'Este player usa a capa configurada no provedor. A capa legada será preservada ao salvar.'
                              : 'Envie o vídeo para visualizar e personalizar sua capa.'}
                          </p>
                        )}
                      </Field>
                    </div>
                    {blockForm.durationSeconds || blockForm.captions.length > 0 ? (
                      <p className="text-xs text-muted-foreground">
                        {blockForm.durationSeconds
                          ? `Duração: ${blockForm.durationSeconds}s (automática do Vimeo)`
                          : null}
                        {blockForm.durationSeconds && blockForm.captions.length > 0 ? ' · ' : null}
                        {blockForm.captions.length > 0
                          ? `Transcrição: ${blockForm.captions.map((c) => c.lang).join(', ')}`
                          : null}
                      </p>
                    ) : null}
                    <details className="rounded-xl border border-border p-4">
                      <summary className="cursor-pointer text-sm font-medium">
                        Orientação de produção e detalhes do vídeo
                      </summary>
                      <div className="mt-3 space-y-3">
                        <Field label="Orientação para gravar este vídeo">
                          <Textarea
                            maxLength={5000}
                            value={
                              draft?.document.plannedVideos.find((v) => v.blockId === blockId)
                                ?.instructions ?? ''
                            }
                            onChange={(e) => {
                              const current = session.getSnapshot().draft
                              if (!current) return
                              const plans = current.document.plannedVideos
                              session.enqueue({
                                type: 'planned-videos',
                                plannedVideos: plans.some((v) => v.blockId === blockId)
                                  ? plans.map((v) =>
                                      v.blockId === blockId
                                        ? { ...v, instructions: e.target.value }
                                        : v,
                                    )
                                  : [
                                      ...plans,
                                      { blockId, instructions: e.target.value, videoId: null },
                                    ],
                              })
                            }}
                          />
                        </Field>
                        {blockForm.src && (
                          <Button
                            variant="ghost"
                            onClick={() => {
                              uploads.remove(blockId)
                              setBlockForm((f) => ({
                                ...f,
                                src: '',
                                posterUrl: '',
                                durationSeconds: '',
                                captions: [],
                                provider: 'vimeo',
                              }))
                            }}
                          >
                            Retirar vídeo vinculado
                          </Button>
                        )}
                      </div>
                    </details>
                  </>
                ) : null}

                {blockForm.kind === 'image' ? (
                  <>
                    <Field
                      label="Imagem"
                      hint="Otimizada (WebP) e hospedada no R2 automaticamente."
                    >
                      <ImageUploader
                        scope="block"
                        allowManualUrl={false}
                        value={blockForm.url}
                        onChange={(url) => setBlockForm((f) => ({ ...f, url }))}
                      />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Texto alternativo" htmlFor="balt" hint="Opcional.">
                        <Input
                          id="balt"
                          value={blockForm.alt}
                          onChange={(e) => setBlockForm((f) => ({ ...f, alt: e.target.value }))}
                        />
                      </Field>
                      <Field label="Legenda" htmlFor="bcap" hint="Opcional.">
                        <Input
                          id="bcap"
                          value={blockForm.caption}
                          onChange={(e) => setBlockForm((f) => ({ ...f, caption: e.target.value }))}
                        />
                      </Field>
                    </div>
                  </>
                ) : null}

                {blockForm.kind === 'audio' ? (
                  <>
                    <Field label="Áudio" hint="Hospedado no R2; a duração é detectada do arquivo.">
                      <AudioUploader
                        value={blockForm.url || undefined}
                        onUploaded={({ url, durationSeconds }) =>
                          setBlockForm((f) => ({
                            ...f,
                            url,
                            durationSeconds:
                              durationSeconds != null ? String(durationSeconds) : f.durationSeconds,
                          }))
                        }
                      />
                    </Field>
                    {blockForm.durationSeconds ? (
                      <p className="text-xs text-muted-foreground">
                        Duração: {blockForm.durationSeconds}s (automática do arquivo)
                      </p>
                    ) : null}
                  </>
                ) : null}

                {blockForm.kind === 'embed' ? (
                  <Field
                    label="HTML"
                    hint="Roda isolado na área do aluno, com largura total e proporção 16:9."
                  >
                    <HtmlCodeEditor
                      value={blockForm.html}
                      onChange={(html) => setBlockForm((f) => ({ ...f, html }))}
                    />
                  </Field>
                ) : null}

                {blockForm.kind === 'ebook' ? (
                  <>
                    <Field
                      label="E-book (PDF)"
                      hint="Escolha um PDF dos arquivos desta aula. O livro não cria um item de download nos materiais."
                    >
                      <Select
                        value={blockForm.ebookAttachmentId}
                        onChange={(event) =>
                          setBlockForm((form) => ({
                            ...form,
                            ebookAttachmentId: event.target.value,
                          }))
                        }
                      >
                        <option value="">Selecione um PDF</option>
                        {lesson?.attachments.filter(isPdfAttachment).map((attachment) => (
                          <option key={attachment.id} value={attachment.id}>
                            {attachment.label}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field
                      label="Enviar outro PDF"
                      hint="O arquivo fica disponível na biblioteca desta aula."
                    >
                      <FileUploader
                        accept="application/pdf,.pdf"
                        label="Enviar PDF (até 200 MB)"
                        onUploaded={(file) => {
                          const id = addMaterialAttachment(file)
                          if (!id) return
                          setBlockForm((form) => ({
                            ...form,
                            ebookAttachmentId: id,
                            title: form.title.trim()
                              ? form.title
                              : file.filename.replace(/\.pdf$/i, ''),
                          }))
                        }}
                      />
                    </Field>
                    <p className="text-xs text-muted-foreground">
                      Para usar o texto deste PDF nas respostas do Zappy, marque “Passo a passo do
                      projeto para o Zappy” em Arquivos da aula.
                    </p>
                    <Field label="Título" htmlFor="btitle" hint="Opcional. Aparece junto ao livro.">
                      <Input
                        id="btitle"
                        value={blockForm.title}
                        onChange={(e) => setBlockForm((f) => ({ ...f, title: e.target.value }))}
                      />
                    </Field>
                  </>
                ) : null}

                {blockForm.kind === 'quiz' ? (
                  <QuizBuilder
                    value={quizFields}
                    onChange={(quiz) => setBlockForm((f) => ({ ...f, quiz }))}
                  />
                ) : null}

                {blockForm.kind === 'pinta' && !blockForm.galleryEnabled ? (
                  <div className="flex flex-col gap-4">
                    {/* Tipo e tamanho só na CRIAÇÃO: trocá-los recria o desenho, e na edição isso
                  apagaria o que a professora já fez. Depois de criado, o botão "Tamanho" DENTRO
                  do editor é quem muda a tela (sem perder o traço). */}
                    {editingBlock ? null : (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="O que a criança vai desenhar">
                          <Select
                            value={blockForm.pintaAssetKind}
                            disabled={busy}
                            onChange={(e) => {
                              const kind = e.target.value as PintaLessonAssetKind
                              const sizes: readonly number[] =
                                PINTA_LESSON_ASSET_OPTIONS.find((o) => o.kind === kind)?.sizes ?? []
                              void changePintaCreation((f) => ({
                                ...f,
                                pintaAssetKind: kind,
                                // O tamanho atual pode não existir no tipo novo → cai no 1º dele.
                                pintaSize: sizes.includes(f.pintaSize)
                                  ? f.pintaSize
                                  : (sizes[0] ?? 32),
                              }))
                            }}
                          >
                            {PINTA_LESSON_ASSET_OPTIONS.map((o) => (
                              <option key={o.kind} value={o.kind}>
                                {o.label}
                              </option>
                            ))}
                          </Select>
                        </Field>
                        <Field
                          label="Tamanho da tela"
                          hint="Telas maiores viram desenhos mais pesados de enviar, por isso a lista para em 256."
                        >
                          <Select
                            value={String(blockForm.pintaSize)}
                            disabled={busy}
                            onChange={(e) => {
                              const size = Number(e.target.value)
                              void changePintaCreation((f) => ({ ...f, pintaSize: size }))
                            }}
                          >
                            {(
                              PINTA_LESSON_ASSET_OPTIONS.find(
                                (o) => o.kind === blockForm.pintaAssetKind,
                              )?.sizes ?? []
                            ).map((s) => (
                              <option key={s} value={s}>
                                {s} x {s}
                              </option>
                            ))}
                          </Select>
                        </Field>
                      </div>
                    )}
                    <Field
                      label="Desenho inicial"
                      hint="Desenhe o ponto de partida da criança. Pode deixar em branco: ela começa do zero na tela que você escolheu."
                    >
                      {pintaSource && blockOpening && blockId ? (
                        <div inert={changingPintaSeed} aria-busy={changingPintaSeed}>
                          <PintaLessonAuthoring
                            key={blockId}
                            authorId={authorId}
                            lessonId={lessonId}
                            blockId={blockId}
                            opening={blockOpening}
                            editorOwner={currentBlockEditor.current}
                            seed={pintaSource}
                            replacePreviousJSON={
                              pintaReplaceBase?.opening === blockOpening
                                ? pintaReplaceBase.json
                                : undefined
                            }
                            session={session}
                            captureRef={pintaCaptureRef}
                            assertCurrent={() => {
                              const current = currentCapture.current
                              if (
                                blockForms.getCurrent() !== blockOpening ||
                                current.blockId !== blockId ||
                                !current.open ||
                                current.form.kind !== 'pinta' ||
                                current.form.galleryEnabled ||
                                !blockOpening.isCurrent()
                              )
                                throw Error(
                                  'A abertura do desenho mudou. Revise o bloco antes de continuar.',
                                )
                            }}
                            captureControls={() => currentCapture.current.capture(true) === true}
                          />
                        </div>
                      ) : (
                        <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm">
                          Não consegui abrir o desenho completo desta aula. O conteúdo guardado foi
                          mantido.
                        </p>
                      )}
                    </Field>
                    <Field
                      label="Ferramentas liberadas"
                      hint="A tela da criança não precisa vir cheia. Comece pelo essencial e libere mais quando a aula pedir."
                    >
                      <Select
                        value={blockForm.pintaToolPreset}
                        onChange={(e) =>
                          setBlockForm((f) => ({
                            ...f,
                            pintaToolPreset: e.target.value as BlockForm['pintaToolPreset'],
                          }))
                        }
                      >
                        <option value="essencial">
                          Só o essencial (desenhar, apagar, pintar, cor)
                        </option>
                        <option value="livre">Desenho livre (formas, seleção e ajustes)</option>
                        <option value="tudo">Tudo (a caixa inteira)</option>
                      </Select>
                    </Field>
                    <Field
                      label="Desenho contínuo (nome)"
                      hint="Dê o MESMO nome nas aulas que constroem um único desenho: a criança abre cada aula com o que enviou na anterior. Vazio = aula independente. Atenção: todas as aulas da cadeia precisam ser do MESMO tipo de desenho (o salvamento recusa e diz qual aula já usa o nome): quando a criança traz o desenho da aula anterior, é ele que abre, e o tipo e o tamanho vêm dele, não daqui."
                    >
                      <Input
                        value={blockForm.pintaChain}
                        maxLength={80}
                        onChange={(e) =>
                          setBlockForm((f) => ({ ...f, pintaChain: e.target.value }))
                        }
                        placeholder="ex.: heroi-do-jogo"
                      />
                    </Field>
                    {blockForm.toolPurpose !== 'experiment' ? (
                      <PintaArtSlotFields
                        name={blockForm.pintaArtSlotName}
                        replaces={blockForm.pintaArtSlotReplaces}
                        gameImages={lessonGameImageNames(draft?.document.blocks ?? [])}
                        clash={importingGameAssetClash(
                          draft?.document.blocks ?? [],
                          blockForm.pintaArtSlotName,
                        )}
                        onChange={({ name, replaces }) =>
                          setBlockForm((f) => ({
                            ...f,
                            pintaArtSlotName: name,
                            pintaArtSlotReplaces: replaces,
                          }))
                        }
                      />
                    ) : null}
                    <LessonBriefFields
                      value={blockForm}
                      onChange={(patch) => setBlockForm((f) => ({ ...f, ...patch }))}
                    />
                  </div>
                ) : null}

                {blockForm.kind === 'pensa' ? (
                  <PensaInitialBoardEditor
                    value={blockForm.pensaInitialBoard}
                    onChange={(value) => setBlockForm((f) => ({ ...f, pensaInitialBoard: value }))}
                  />
                ) : null}
                {blockForm.kind === 'molda' ? (
                  <div className="flex flex-col gap-4">
                    {/* Sem editor embutido de propósito: o bloco não guarda modelo. A criança abre a
                  oficina com o ponto de partida escolhido aqui, e o modelo nasce no navegador dela. */}
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field
                        label="Como o modelo começa"
                        htmlFor="molda-start"
                        hint="Vazio para modelar do zero, ou um modelo pronto do Molda para a criança transformar."
                      >
                        <Select
                          id="molda-start"
                          value={blockForm.moldaStart}
                          onChange={(e) =>
                            setBlockForm((f) => ({
                              ...f,
                              moldaStart: e.target.value as MoldaStartChoice,
                            }))
                          }
                        >
                          {MOLDA_START_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Field
                        label="Nome do modelo"
                        htmlFor="molda-model-name"
                        hint="Só letras minúsculas, números e hífen. É o nome do modelo que a criança abre no Molda. Num jogo, o modelo entra nos materiais com o nome da vaga (em &quot;Modelo para o jogo&quot;), não com este."
                      >
                        <Input
                          id="molda-model-name"
                          value={blockForm.moldaModelName}
                          maxLength={48}
                          placeholder="ex.: minha-nave"
                          onChange={(e) =>
                            setBlockForm((f) => ({ ...f, moldaModelName: e.target.value }))
                          }
                          onBlur={() =>
                            setBlockForm((f) => ({
                              ...f,
                              moldaModelName: normalizeArtSlotName(f.moldaModelName),
                            }))
                          }
                        />
                      </Field>
                      <Field
                        label="Ferramentas liberadas"
                        htmlFor="molda-tools"
                        hint="As faixas se somam: as intermediárias vêm com as básicas."
                      >
                        <Select
                          id="molda-tools"
                          value={blockForm.moldaToolTier}
                          onChange={(e) =>
                            setBlockForm((f) => ({
                              ...f,
                              moldaToolTier: e.target.value as BlockForm['moldaToolTier'],
                            }))
                          }
                        >
                          {MOLDA_TOOL_TIER_OPTIONS.map((o) => (
                            <option key={o.value || 'host'} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Field
                        label="Limite de triângulos"
                        htmlFor="molda-max-triangles"
                        hint={`Opcional, de 1 a ${MOLDA_LESSON_MAX_TRIANGLES.toLocaleString('pt-BR')}. Vazio: o limite do próprio Molda. Um modelo acima do limite não é enviado.`}
                      >
                        <Input
                          id="molda-max-triangles"
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={MOLDA_LESSON_MAX_TRIANGLES}
                          value={blockForm.moldaMaxTriangles}
                          placeholder="ex.: 2000"
                          onChange={(e) =>
                            setBlockForm((f) => ({ ...f, moldaMaxTriangles: e.target.value }))
                          }
                        />
                      </Field>
                    </div>
                    {blockForm.toolPurpose !== 'experiment' ? (
                      <MoldaArtSlotFields
                        name={blockForm.moldaArtSlotName}
                        modelName={blockForm.moldaModelName}
                        clash={importingGameAssetClash(
                          draft?.document.blocks ?? [],
                          blockForm.moldaArtSlotName,
                        )}
                        onChange={(name) => setBlockForm((f) => ({ ...f, moldaArtSlotName: name }))}
                      />
                    ) : null}
                    <LessonBriefFields
                      value={blockForm}
                      onChange={(patch) => setBlockForm((f) => ({ ...f, ...patch }))}
                    />
                  </div>
                ) : null}

                {blockForm.kind === 'studio' && !blockForm.galleryEnabled ? (
                  <div className="flex flex-col gap-4">
                    {/* ── ESSENCIAL (redesenho 24/07): tipo → projeto → blocos visíveis →
                  projeto contínuo + última aula. O resto vive em "Configurações
                  avançadas" (colapsada — abre sozinha na edição fora do default). ── */}
                    <Field
                      label="Tipo de atividade"
                      hint="Blocos e Ponte é o Estúdio clássico; Código Pro é o projeto profissional (o modo Código é automático)."
                    >
                      <div className="flex gap-2 pt-1">
                        <Button
                          type="button"
                          size="sm"
                          variant={studioKind === 'blocks' ? 'default' : 'outline'}
                          aria-pressed={studioKind === 'blocks'}
                          onClick={() => setStudioKind('blocks')}
                        >
                          Blocos e Ponte
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={studioKind === 'pro' ? 'default' : 'outline'}
                          aria-pressed={studioKind === 'pro'}
                          onClick={() => setStudioKind('pro')}
                        >
                          Código Pro
                        </Button>
                      </div>
                    </Field>
                    <Field
                      label="Projeto inicial"
                      hint="Monte o código de partida, instale as extensões e dê o nome do projeto. É com ele que a aula começa."
                    >
                      <StudioEmbed
                        key={editingBlock?.id ?? 'new-studio'}
                        runtimeScope={studioRuntimeScope}
                        initialProject={
                          editingBlock && editingBlock.content.kind === 'studio'
                            ? editingBlock.content.initialProject
                            : null
                        }
                        handleRef={studioHandleRef}
                        onChange={(project) => {
                          setStudioAuthoringProject(project)
                          setEditorVersion((v) => v + 1)
                        }}
                        authoringOptions={studioAuthoring.prepared}
                        authoringError={studioAuthoring.error}
                        onReloadAuthoringOptions={studioAuthoring.retry}
                        onProjectReset={(project) => {
                          setStudioAuthoringProject(project)
                          setBlockForm((form) => ({
                            ...form,
                            studioAllowBlocks: [],
                            studioCategories: [],
                            studioModes: ['blocks'],
                            studioLevel: EMPTY_BLOCK.studioLevel,
                            studioPythonLevel: 1,
                            studioAllowReveal: EMPTY_BLOCK.studioAllowReveal,
                          }))
                        }}
                        professionalAuthoring
                        hideKindChooser
                        requestedKind={studioKind}
                        onKindResolved={(kind) => {
                          setStudioKind(kind)
                          setEditorVersion((v) => v + 1)
                        }}
                        features={{ terminal: false, ai: false, professional: true, export: false }}
                      />
                    </Field>
                    <p className="text-sm text-muted-foreground">
                      A entrada para ensaio e a solução são configuradas em Para avançar de cada
                      parte, sem alterar o projeto inicial da criança.
                    </p>
                    {studioKind === 'blocks' ? (
                      <Field
                        label="Blocos visíveis para o aluno"
                        hint="Vazio = a paleta curada pelo nível (em Configurações avançadas). Preenchido = o aluno vê SÓ estes blocos (+ as Áreas do projeto). Bom para aulas bem guiadas."
                      >
                        <StudioBlocksPicker
                          catalog={studioPalette.palette?.blocks ?? null}
                          error={studioPalette.error}
                          value={[...blockForm.studioAllowBlocks]}
                          onChange={(studioAllowBlocks) =>
                            setBlockForm((f) => ({ ...f, studioAllowBlocks }))
                          }
                        />
                      </Field>
                    ) : null}
                    <Field
                      label="Projeto contínuo (nome)"
                      hint="Use o mesmo nome para retomar a entrega da aula anterior. No experimento da Cena Viva, a criança retoma o projeto aprovado na última parte de montagem. Inclua uma verificação obrigatória nessa parte. Deixe em branco para começar um projeto independente."
                    >
                      <Input
                        value={blockForm.studioChain}
                        maxLength={80}
                        placeholder="ex.: jogo-da-cobrinha"
                        onChange={(e) =>
                          setBlockForm((f) => ({ ...f, studioChain: e.target.value }))
                        }
                      />
                    </Field>
                    <StudioArtSlotsFields
                      value={blockForm.studioArtSlots}
                      candidates={lessonArtSlots(draft?.document.blocks ?? [], editingBlock?.id)}
                      onChange={(studioArtSlots) => setBlockForm((f) => ({ ...f, studioArtSlots }))}
                    />
                    <div className="flex flex-col gap-1">
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          className="size-4 accent-primary"
                          checked={blockForm.studioShowcaseEnabled}
                          onChange={(e) =>
                            setBlockForm((f) => ({ ...f, studioShowcaseEnabled: e.target.checked }))
                          }
                        />
                        Última aula do projeto: libera o "Compartilhar" no Mural
                      </label>
                      <p className="text-xs text-muted-foreground">
                        Ligue SÓ no bloco da última aula: aí a criança ganha o botão "Compartilhar"
                        pra publicar o jogo no Mural (+ link público de jogar). O texto do post
                        (título, resumo e capa) fica em Configurações avançadas. Em branco, o texto
                        é escrito automaticamente.
                      </p>
                    </div>

                    {/* ── AVANÇADO (colapsada) ── */}
                    <div className="rounded-lg border border-border">
                      <button
                        type="button"
                        onClick={() => setAdvancedOpen((v) => !v)}
                        aria-expanded={advancedOpen}
                        className="flex w-full items-center justify-between px-3 py-2.5 text-sm font-medium"
                      >
                        Configurações avançadas
                        <ChevronDown
                          className={`size-4 transition-transform ${advancedOpen ? 'rotate-180' : ''}`}
                        />
                      </button>
                      {advancedOpen ? (
                        <div className="flex flex-col gap-4 border-t border-border p-3">
                          {studioKind === 'blocks' ? (
                            <>
                              <StudioConfigClipboard
                                current={{
                                  environmentKey: studioAuthoringChoiceKey(studioAuthoringProject),
                                  level: blockForm.studioLevel,
                                  ...(isPythonAuthoring
                                    ? { pythonLevel: blockForm.studioPythonLevel }
                                    : {}),
                                  modes: [...blockForm.studioModes],
                                  categories: [...blockForm.studioCategories],
                                  allowReveal: blockForm.studioAllowReveal,
                                  allowBlocks: [...blockForm.studioAllowBlocks],
                                }}
                                onPaste={(snap) =>
                                  setBlockForm((f) => ({
                                    ...f,
                                    studioLevel: snap.level,
                                    studioPythonLevel: resolvePythonLearningLevel(snap.pythonLevel),
                                    studioModes: snap.modes,
                                    studioCategories: snap.categories,
                                    studioAllowReveal: snap.allowReveal,
                                    studioAllowBlocks: snap.allowBlocks,
                                  }))
                                }
                              />
                              <div className="grid gap-4 sm:grid-cols-2">
                                <Field
                                  label="Nível"
                                  htmlFor="slevel"
                                  hint="Cura a paleta de blocos por dificuldade (vale quando a lista de blocos visíveis está vazia)."
                                >
                                  <Select
                                    id="slevel"
                                    value={
                                      isPythonAuthoring
                                        ? blockForm.studioPythonLevel
                                        : blockForm.studioLevel
                                    }
                                    onChange={(e) =>
                                      setBlockForm((f) => ({
                                        ...f,
                                        ...(isPythonAuthoring
                                          ? {
                                              studioPythonLevel: resolvePythonLearningLevel(
                                                Number(e.target.value),
                                              ),
                                            }
                                          : { studioLevel: e.target.value as BlockLevel }),
                                      }))
                                    }
                                  >
                                    {(isPythonAuthoring
                                      ? PYTHON_LEARNING_LEVELS
                                      : STUDIO_LEVELS
                                    ).map((l) => (
                                      <option key={l.value} value={l.value}>
                                        {l.label}
                                      </option>
                                    ))}
                                  </Select>
                                </Field>
                                <Field
                                  label="Modos do aluno"
                                  hint="Por padrão só Blocos; ligue a Ponte p/ o aluno alternar blocos ⇄ código."
                                >
                                  <div className="flex flex-wrap gap-3 pt-1.5">
                                    {(
                                      [
                                        { value: 'blocks', label: 'Blocos' },
                                        { value: 'bridge', label: 'Ponte (blocos ⇄ código)' },
                                      ] as { value: IDEMode; label: string }[]
                                    ).map((m) => (
                                      <label
                                        key={m.value}
                                        className="flex items-center gap-1.5 text-sm"
                                      >
                                        <input
                                          type="checkbox"
                                          className="size-4 accent-primary"
                                          checked={blockForm.studioModes.includes(m.value)}
                                          onChange={(e) =>
                                            setBlockForm((f) => ({
                                              ...f,
                                              studioModes: e.target.checked
                                                ? [...f.studioModes, m.value]
                                                : f.studioModes.filter((x) => x !== m.value),
                                            }))
                                          }
                                        />
                                        {m.label}
                                      </label>
                                    ))}
                                    {/* Bloco LEGADO que já libera o modo Código: dá pra remover,
                                  mas bloco novo nunca vê este checkbox (Código é do Pro). */}
                                    {blockForm.studioModes.includes('code') ? (
                                      <label className="flex items-center gap-1.5 text-sm">
                                        <input
                                          type="checkbox"
                                          className="size-4 accent-primary"
                                          checked
                                          onChange={() =>
                                            setBlockForm((f) => ({
                                              ...f,
                                              studioModes: f.studioModes.filter(
                                                (x) => x !== 'code',
                                              ),
                                            }))
                                          }
                                        />
                                        Código (legado)
                                      </label>
                                    ) : null}
                                  </div>
                                </Field>
                              </div>
                              <Field
                                label="Bloquinhos sempre visíveis"
                                hint="Categorias liberadas independente do nível (opcional)."
                              >
                                <div className="flex flex-wrap gap-3 pt-1.5">
                                  {(studioPalette.palette?.categories ?? []).map((cat) => (
                                    <label
                                      key={cat.value}
                                      className="flex items-center gap-1.5 text-sm"
                                    >
                                      <input
                                        type="checkbox"
                                        className="size-4 accent-primary"
                                        checked={blockForm.studioCategories.includes(cat.value)}
                                        onChange={(e) =>
                                          setBlockForm((f) => ({
                                            ...f,
                                            studioCategories: e.target.checked
                                              ? [...f.studioCategories, cat.value]
                                              : f.studioCategories.filter((x) => x !== cat.value),
                                          }))
                                        }
                                      />
                                      {cat.label}
                                    </label>
                                  ))}
                                </div>
                              </Field>
                              <label className="flex items-center gap-2 text-sm">
                                <input
                                  type="checkbox"
                                  className="size-4 accent-primary"
                                  checked={blockForm.studioAllowReveal}
                                  onChange={(e) =>
                                    setBlockForm((f) => ({
                                      ...f,
                                      studioAllowReveal: e.target.checked,
                                    }))
                                  }
                                />
                                Aluno pode revelar blocos avançados
                              </label>
                            </>
                          ) : null}
                          <fieldset className="rounded-lg border border-border p-3">
                            <legend className="px-1 text-xs text-muted-foreground">
                              Vitrine do Mural: texto do post
                            </legend>
                            {blockForm.studioShowcaseEnabled ? (
                              <div className="flex flex-col gap-3">
                                <p className="text-xs text-muted-foreground">
                                  Texto INICIAL do post (a criança ajusta ao publicar). Em branco, a
                                  descrição é escrita automaticamente. A capa padrão é a reserva
                                  quando o print falha.
                                </p>
                                <Field label="Título do post" htmlFor="bk-showcase-title">
                                  <Input
                                    id="bk-showcase-title"
                                    value={blockForm.studioShowcaseTitle}
                                    maxLength={300}
                                    placeholder="Ex.: Meu jogo da cobrinha"
                                    onChange={(e) =>
                                      setBlockForm((f) => ({
                                        ...f,
                                        studioShowcaseTitle: e.target.value,
                                      }))
                                    }
                                  />
                                </Field>
                                <Field
                                  label="Resumo do projeto"
                                  hint="Texto inicial do post (a criança pode ajustar ao publicar). Em branco, a descrição é escrita automaticamente."
                                >
                                  <Textarea
                                    value={blockForm.studioShowcaseSummary}
                                    maxLength={2000}
                                    placeholder="Um breve resumo do que se trata o projeto."
                                    onChange={(e) =>
                                      setBlockForm((f) => ({
                                        ...f,
                                        studioShowcaseSummary: e.target.value,
                                      }))
                                    }
                                  />
                                </Field>
                                <Field
                                  label="Capa padrão"
                                  hint="Usada em projetos web (e como reserva quando o print do jogo falha)."
                                >
                                  <ImageUploader
                                    scope="block"
                                    allowManualUrl={false}
                                    value={blockForm.studioShowcaseCover}
                                    onChange={(url) =>
                                      setBlockForm((f) => ({ ...f, studioShowcaseCover: url }))
                                    }
                                  />
                                </Field>
                              </div>
                            ) : (
                              <p className="text-xs text-muted-foreground">
                                Ligue "Última aula do projeto" (acima, no essencial) para configurar
                                o texto do post.
                              </p>
                            )}
                          </fieldset>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {blockForm.kind === 'certificate' ? (
                  <div className="flex flex-col gap-4">
                    <p className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                      Pode ficar em <strong>qualquer aula</strong>: o aluno libera o botão de emitir
                      quando <strong>todas as aulas antes dela</strong> estão concluídas (aulas
                      depois não contam), então precisa existir{' '}
                      <strong>ao menos uma aula antes</strong>: na 1ª aula do curso ele nunca
                      libera. Sai um PDF com número de série e QR de validação pública. Atenção: a
                      aula do certificado pode ter conteúdo livre (vídeo/texto de parabéns), mas{' '}
                      <strong>não</strong> pode ter quiz com nota de corte nem Estúdio (travam a
                      conclusão e seriam pulados na emissão).
                    </p>
                    <Field
                      label="Imagem base do certificado"
                      hint="Fundo A4 paisagem do curso (logo, título e decoração já desenhados). O conteúdo abaixo é escrito POR CIMA dela: deixe o miolo central livre."
                    >
                      <ImageUploader
                        scope="block"
                        value={blockForm.certBaseImageUrl}
                        onChange={(certBaseImageUrl) =>
                          setBlockForm((f) => ({ ...f, certBaseImageUrl }))
                        }
                      />
                    </Field>
                    <Field
                      label="Linha de abertura"
                      htmlFor="cert-intro"
                      hint='Acima do nome. Vazio usa "Certificamos que".'
                    >
                      <Input
                        id="cert-intro"
                        value={blockForm.certIntroLine}
                        maxLength={200}
                        placeholder="Certificamos que"
                        onChange={(e) =>
                          setBlockForm((f) => ({ ...f, certIntroLine: e.target.value }))
                        }
                      />
                    </Field>
                    <p className="text-xs text-muted-foreground">
                      O <strong>nome do aluno</strong> entra sozinho na emissão (perfil da criança
                      no Kids, conta no adulto). Logo abaixo dele vai a <strong>mensagem</strong>{' '}
                      (frase e/ou parágrafo), <strong>obrigatória</strong>.
                    </p>
                    <Field
                      label="Frase do curso"
                      htmlFor="cert-phrase"
                      hint="Logo abaixo do nome: o que o aluno concluiu (ex.: 'concluiu o Desafio do Primeiro Jogo em 5 dias')."
                    >
                      <Input
                        id="cert-phrase"
                        value={blockForm.certCoursePhrase}
                        maxLength={300}
                        placeholder="concluiu o Desafio do Primeiro Jogo em 5 dias"
                        onChange={(e) =>
                          setBlockForm((f) => ({ ...f, certCoursePhrase: e.target.value }))
                        }
                      />
                    </Field>
                    <Field
                      label="Parágrafo"
                      hint="Abaixo da frase: explica o que o aluno fez (até ~4 linhas no PDF)."
                    >
                      <Textarea
                        value={blockForm.certBodyText}
                        maxLength={2000}
                        placeholder="Durante o desafio, criou seu primeiro jogo do zero, aprendeu lógica de programação e publicou o projeto."
                        onChange={(e) =>
                          setBlockForm((f) => ({ ...f, certBodyText: e.target.value }))
                        }
                      />
                    </Field>
                    <fieldset className="rounded-lg border border-border p-3">
                      <legend className="px-1 text-xs text-muted-foreground">
                        Assinaturas (até 2)
                      </legend>
                      <p className="mb-2 text-xs text-muted-foreground">
                        A data de conclusão é automática (a da emissão). A <strong>imagem</strong> é
                        a assinatura (o rabisco, acima da linha); o <strong>nome</strong> aparece
                        abaixo da linha como rótulo. Para o certificado valer como horas na
                        faculdade ou no trabalho, uma assinatura é <strong>pela empresa</strong>{' '}
                        (sai a razão social e o CNPJ embaixo) e a outra é de quem{' '}
                        <strong>ministrou</strong> o curso (sai a formação e o registro).
                      </p>
                      <div className="grid gap-4 sm:grid-cols-2">
                        {([1, 2] as const).map((n) => {
                          const urlKey = n === 1 ? 'certSig1Url' : 'certSig2Url'
                          const nameKey = n === 1 ? 'certSig1Name' : 'certSig2Name'
                          const roleKey = n === 1 ? 'certSig1Role' : 'certSig2Role'
                          const credentialsKey =
                            n === 1 ? 'certSig1Credentials' : 'certSig2Credentials'
                          return (
                            <div key={n} className="flex flex-col gap-2">
                              <Field
                                label={`Assinatura ${n}`}
                                hint="PNG/JPG (fundo transparente fica melhor)."
                              >
                                <ImageUploader
                                  scope="block"
                                  value={blockForm[urlKey]}
                                  onChange={(url) => setBlockForm((f) => ({ ...f, [urlKey]: url }))}
                                />
                              </Field>
                              <Field label="Nome" htmlFor={`cert-sig-${n}-name`}>
                                <Input
                                  id={`cert-sig-${n}-name`}
                                  value={blockForm[nameKey]}
                                  maxLength={120}
                                  placeholder={
                                    n === 1 ? 'ex.: Helena Oliveira' : 'ex.: Vivianne Lima C. Moura'
                                  }
                                  onChange={(e) =>
                                    setBlockForm((f) => ({ ...f, [nameKey]: e.target.value }))
                                  }
                                />
                              </Field>
                              <Field label="Assina como" htmlFor={`cert-sig-${n}-role`}>
                                <Select
                                  id={`cert-sig-${n}-role`}
                                  value={blockForm[roleKey]}
                                  onChange={(e) =>
                                    setBlockForm((f) => ({
                                      ...f,
                                      [roleKey]: e.target.value as typeof f.certSig1Role,
                                    }))
                                  }
                                >
                                  <option value="">Só o nome</option>
                                  <option value="company">
                                    Pela empresa (razão social e CNPJ)
                                  </option>
                                  <option value="instructor">Ministrante do curso</option>
                                </Select>
                              </Field>
                              {blockForm[roleKey] === 'instructor' ? (
                                <Field
                                  label="Formação e registro"
                                  htmlFor={`cert-sig-${n}-credentials`}
                                  hint="Até 2 linhas de até 60 caracteres, embaixo do nome. Ex.: Psicóloga Infantil / Neuropsicóloga, e na linha de baixo CRP-04/19096."
                                >
                                  <Textarea
                                    id={`cert-sig-${n}-credentials`}
                                    rows={2}
                                    maxLength={200}
                                    value={blockForm[credentialsKey]}
                                    onChange={(e) =>
                                      setBlockForm((f) => ({
                                        ...f,
                                        [credentialsKey]: e.target.value,
                                      }))
                                    }
                                  />
                                </Field>
                              ) : null}
                            </div>
                          )
                        })}
                      </div>
                    </fieldset>
                  </div>
                ) : null}
              </div>
            </fieldset>
            <Button variant="outline" onClick={() => void closeBlock()}>
              Voltar ao percurso
            </Button>
          </section>
        )}

        <Dialog
          open={reviewOpen}
          onClose={() => setReviewOpen(false)}
          title="Revisar e publicar"
          className="max-w-3xl"
          footer={
            <Button
              disabled={
                busy || activeUpload || issues.length > 0 || draftState.status === 'conflict'
              }
              onClick={() => {
                void (async () => {
                  if (await publish()) setReviewOpen(false)
                })()
              }}
            >
              {busy && <Spinner />}Publicar aula
            </Button>
          }
        >
          <div className="space-y-4">
            <p className="text-sm">
              {activeUpload && (
                <span className="mb-2 block">
                  Há vídeos sendo enviados ou processados. Você pode continuar editando e publicar
                  quando terminarem.
                </span>
              )}
              {issues.length
                ? `${issues.length} pendência(s) impedem a publicação.`
                : 'Sem pendências detectadas na configuração. Confira também a prévia da aula.'}
            </p>
            {issues.map((issue) => (
              <div
                key={`${issue.sectionId ?? issue.blockId ?? 'lesson'}-${issue.message}`}
                className="rounded-xl border border-destructive/20 p-3"
              >
                <p className="text-xs text-muted-foreground">
                  {draft?.document.sections.find(
                    (s) =>
                      s.id === issue.sectionId ||
                      Boolean(issue.blockId && s.blockIds.includes(issue.blockId)),
                  )?.title ?? 'Dados ou materiais da aula'}
                </p>
                <p className="my-2 text-sm">{issue.message}</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setReviewOpen(false)
                    if (issue.blockId) {
                      const block = lesson?.blocks.find((b) => b.id === issue.blockId)
                      if (block) {
                        openEditBlock(block)
                        return
                      }
                    }
                    if (issue.sectionId) {
                      setArea('sections')
                      setFocusRequest({ sectionId: issue.sectionId, sequence: Date.now() })
                    } else setArea('data')
                  }}
                >
                  Revisar este item
                </Button>
              </div>
            ))}
            {reviewOpen && draft && (
              <ReviewTools courseId={courseId} id={lessonId} doc={draft.document} />
            )}
            {draft && lessonEditorialWarnings(draft.document, { live }).length > 0 && (
              <details>
                <summary className="cursor-pointer text-sm font-medium">
                  Sugestões didáticas (não impedem publicar)
                </summary>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
                  {lessonEditorialWarnings(draft.document, { live }).map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </Dialog>
        <Dialog
          open={attOpen}
          onClose={() => setAttOpen(false)}
          title={editingAtt ? 'Editar arquivo da aula' : 'Adicionar arquivo da aula'}
          footer={
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setAttOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={saveAtt}>Salvar arquivo</Button>
            </div>
          }
        >
          <div className="flex flex-col gap-4">
            <Field
              label="Arquivo"
              hint="Envie uma vez e escolha onde usar nesta aula. PDFs são entregues com marca d’água."
            >
              <FileUploader
                onUploaded={({ url, fileType, sizeBytes, filename }) =>
                  setAttForm((f) => ({
                    ...f,
                    url,
                    fileType,
                    sizeBytes: String(sizeBytes),
                    label: f.label.trim() ? f.label : filename,
                    zappyStudentNotebook:
                      f.zappyStudentNotebook && isPdfAttachment({ label: filename, url, fileType }),
                  }))
                }
              />
            </Field>
            <Field label="Rótulo" htmlFor="alabel">
              <Input
                id="alabel"
                value={attForm.label}
                onChange={(e) => setAttForm((f) => ({ ...f, label: e.target.value }))}
              />
            </Field>
            {attForm.url ? (
              <p className="truncate text-xs text-muted-foreground">
                Arquivo enviado: {attForm.url}
              </p>
            ) : null}
            {isPdfAttachment(attForm) ? (
              <label className="flex items-start gap-3 rounded-lg border border-border p-3 text-sm">
                <input
                  type="checkbox"
                  checked={attForm.zappyStudentNotebook}
                  onChange={(event) =>
                    setAttForm((form) => ({ ...form, zappyStudentNotebook: event.target.checked }))
                  }
                  className="mt-0.5 size-4 accent-primary"
                />
                <span>
                  <strong className="block">Passo a passo do projeto para o Zappy</strong>
                  <span className="text-muted-foreground">
                    Autoriza o Zappy a usar o texto deste PDF nas respostas. Não obriga o aluno a
                    baixá-lo.
                  </span>
                </span>
              </label>
            ) : null}
          </div>
        </Dialog>
      </div>
    </LessonVideoUploads>
  )
}

// ── Arquivo arrastável (card com handle, rótulo e usos) ───────────────────────
function SortableAttachmentItem({
  attachment,
  canWrite,
  usages,
  onEdit,
  onDelete,
}: {
  attachment: AttachmentView
  canWrite: boolean
  usages: string[]
  onEdit: () => void
  onDelete: () => void
}) {
  const { attributes, listeners, setNodeRef, style } = useSortableItem(attachment.id)

  return (
    <Card ref={setNodeRef} style={style} className="flex items-center justify-between gap-3 p-3">
      <div className="flex min-w-0 items-center gap-3">
        {canWrite ? (
          <button
            type="button"
            className="cursor-grab touch-none text-muted-foreground hover:text-foreground active:cursor-grabbing"
            aria-label="Arrastar anexo"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-4" />
          </button>
        ) : null}
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">{attachment.label}</div>
          <div className="truncate text-xs text-muted-foreground">{attachment.url}</div>
          <div className="mt-1 flex flex-wrap gap-1">
            {usages.length ? (
              [...new Set(usages)].map((use) => (
                <Badge key={use} variant="muted">
                  {use}
                </Badge>
              ))
            ) : (
              <span className="text-xs text-muted-foreground">Ainda sem uso nesta aula</span>
            )}
          </div>
        </div>
      </div>
      {canWrite ? (
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="sm" onClick={onEdit}>
            <Pencil className="size-4" /> Editar
          </Button>
          <Button variant="ghost" size="sm" onClick={onDelete}>
            Excluir
          </Button>
        </div>
      ) : null}
    </Card>
  )
}
