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
import type { ModuleAnimation } from '@sistemazero/core/course/module-animation'
import { Badge } from '@sistemazero/ui/badge'
import { Button, buttonVariants } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Pencil,
  Plus,
  SquarePen,
} from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { statusLabel } from '@/components/admin/status-badge'
import { useConfirm } from '@/components/admin/use-confirm'
import { useSortableItem } from '@/components/dnd/use-sortable-item'
import { ToolsTab } from '@/components/editor/course-tools'
import { ModuleAnimationUploader } from '@/components/media/module-animation-uploader'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import { isLiveCourse } from '@/lib/course-modality'
import type { CourseTab } from '@/lib/course-tabs'
import { COMMUNITY_NAMES } from '@/lib/platform'
import { slugify } from '@/lib/slug'
import {
  fetchSubmissionCountsSafe,
  moduleSubmissionCount,
  submissionCountWarning,
} from '@/lib/submission-counts'
import type { CourseTreeView, LessonView, ModuleView } from '@/lib/types'
import { CourseFormDialog } from '../course-form-dialog'
import { CourseBandPanel } from './course-band-panel'
import { CourseBenefitsPanel } from './course-benefits-panel'
import { CourseHealthPanel } from './course-health-panel'
import { CourseSkillsPanel } from './course-skills-panel'
import { CourseSubmissionsPanel } from './course-submissions-client'

type Tree = CourseTreeView
type TreeModule = Tree['modules'][number]

export function CourseEditorClient({
  courseId,
  currentRole,
  initialTab = 'estrutura',
}: {
  courseId: string
  currentRole: string
  /** A aba aberta ao chegar (`?aba=saude` abre direto a Saúde do curso). */
  initialTab?: CourseTab
}) {
  const canWrite = currentRole === 'superadmin' || currentRole === 'admin'

  // Aba do curso: "Estrutura" (árvore de módulos/aulas) × "Entregas" (entregas do
  // Estúdio de todas as aulas, centralizadas). Estado local — a sub-rota de aula
  // vive fora deste componente, então não dá p/ usar layout com abas por rota.
  const [tab, setTab] = useState<CourseTab>(
    initialTab === 'beneficios' && !canWrite ? 'estrutura' : initialTab,
  )

  const [tree, setTree] = useState<Tree | null>(null)
  const [loading, setLoading] = useState(true)
  /** O curso não existe (excluído ou endereço errado): a tela diz isso, não "não carregou". */
  const [notFound, setNotFound] = useState(false)
  const [busy, setBusy] = useState(false)
  const { confirm, confirmDialog } = useConfirm()
  // Módulos COLAPSADOS (default = tudo expandido).
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

  // Dialog de edição do PRÓPRIO curso (mesmo form da listagem — reusa CourseFormDialog).
  const [courseEditOpen, setCourseEditOpen] = useState(false)

  const [moduleOpen, setModuleOpen] = useState(false)
  const [editingModule, setEditingModule] = useState<ModuleView | null>(null)
  const [moduleForm, setModuleForm] = useState<{
    title: string
    summary: string
    animation: ModuleAnimation | null
  }>({ title: '', summary: '', animation: null })
  const [moduleAnimationUploading, setModuleAnimationUploading] = useState(false)

  const [lessonOpen, setLessonOpen] = useState(false)
  const [lessonModuleId, setLessonModuleId] = useState<string>('')
  const [lessonForm, setLessonForm] = useState({
    slug: '',
    title: '',
    estimatedMinutes: '',
  })
  // Slug da nova aula = auto do título até o autor editar o slug à mão (dirty).
  const [lessonSlugDirty, setLessonSlugDirty] = useState(false)

  // Arrastar só após 5px (deixa o clique nos botões do card livre).
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setTree(await apiGet<Tree>(`/api/members/courses/${courseId}`))
      setNotFound(false)
    } catch (err) {
      if ((err as ApiError).status === 404) {
        setTree(null)
        setNotFound(true)
      } else {
        toast.error((err as ApiError).message ?? 'Não conseguimos carregar o curso.')
      }
    } finally {
      setLoading(false)
    }
  }, [courseId])

  useEffect(() => {
    load()
  }, [load])

  async function run(fn: () => Promise<unknown>, okMsg?: string) {
    setBusy(true)
    try {
      await fn()
      if (okMsg) toast.success(okMsg)
      await load()
    } catch (err) {
      toast.error((err as ApiError).message ?? 'Não deu certo. Tente de novo.')
    } finally {
      setBusy(false)
    }
  }

  function toggleCollapsed(moduleId: string) {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(moduleId)) next.delete(moduleId)
      else next.add(moduleId)
      return next
    })
  }

  // ── Reordenação (drag-and-drop, otimista; falhou → toast + reload) ─────────
  async function persistOrder(url: string, orderedIds: string[]) {
    try {
      await apiSend(url, 'POST', { orderedIds })
    } catch (err) {
      toast.error(
        (err as ApiError).message ?? 'Não conseguimos salvar a nova ordem. Tente de novo.',
      )
      await load()
    }
  }

  function handleModuleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!tree || !over || active.id === over.id) return
    const oldIdx = tree.modules.findIndex((m) => m.id === active.id)
    const newIdx = tree.modules.findIndex((m) => m.id === over.id)
    if (oldIdx === -1 || newIdx === -1) return
    const reordered = arrayMove(tree.modules, oldIdx, newIdx)
    setTree({ ...tree, modules: reordered })
    void persistOrder(
      `/api/members/courses/${courseId}/modules/reorder`,
      reordered.map((m) => m.id),
    )
  }

  function handleLessonDragEnd(mod: TreeModule, event: DragEndEvent) {
    const { active, over } = event
    if (!tree || !over || active.id === over.id) return
    const oldIdx = mod.lessons.findIndex((l) => l.id === active.id)
    const newIdx = mod.lessons.findIndex((l) => l.id === over.id)
    if (oldIdx === -1 || newIdx === -1) return
    const lessons = arrayMove(mod.lessons, oldIdx, newIdx)
    setTree({
      ...tree,
      modules: tree.modules.map((m) => (m.id === mod.id ? { ...m, lessons } : m)),
    })
    void persistOrder(
      `/api/members/modules/${mod.id}/lessons/reorder`,
      lessons.map((l) => l.id),
    )
  }

  // ── Módulos ──
  function openCreateModule() {
    setEditingModule(null)
    setModuleForm({ title: '', summary: '', animation: null })
    setModuleOpen(true)
  }
  function openEditModule(m: ModuleView) {
    setEditingModule(m)
    setModuleForm({ title: m.title, summary: m.summary ?? '', animation: m.animation ?? null })
    setModuleOpen(true)
  }
  async function saveModule() {
    if (!moduleForm.title.trim()) {
      toast.error('Escreva o título do módulo.')
      return
    }
    const payload = {
      title: moduleForm.title.trim(),
      summary: moduleForm.summary.trim() || null,
      animation: moduleForm.animation,
    }
    await run(async () => {
      if (editingModule) await apiSend(`/api/members/modules/${editingModule.id}`, 'PATCH', payload)
      else await apiSend(`/api/members/courses/${courseId}/modules`, 'POST', payload)
      setModuleOpen(false)
    }, 'Módulo salvo.')
  }
  async function deleteModule(m: ModuleView) {
    // Contagem ANTES do confirm (o `message` é fixo): a cascata do banco apaga as
    // entregas dos alunos das aulas do módulo. Best-effort — falhou → confirm de sempre.
    const counts = await fetchSubmissionCountsSafe(courseId)
    const lessonIds = tree?.modules.find((x) => x.id === m.id)?.lessons.map((l) => l.id) ?? []
    const warning = submissionCountWarning(moduleSubmissionCount(counts, lessonIds))
    confirm({
      title: 'Excluir módulo',
      message: (
        <>
          Excluir o módulo <strong className="text-foreground">{m.title}</strong>? As aulas dele
          somem junto, e não dá para desfazer.
          {warning ? (
            <>
              {' '}
              <strong className="text-destructive">{warning}</strong>
            </>
          ) : null}
        </>
      ),
      confirmText: 'Excluir',
      confirmVariant: 'destructive',
      onConfirm: () =>
        run(() => apiSend(`/api/members/modules/${m.id}`, 'DELETE'), 'Módulo excluído.'),
    })
  }

  // ── Aulas ──
  function openCreateLesson(moduleId: string) {
    setLessonModuleId(moduleId)
    // Aula nova nasce RASCUNHO — o autor publica quando o conteúdo estiver pronto.
    setLessonForm({ slug: '', title: '', estimatedMinutes: '' })
    setLessonSlugDirty(false) // slug em branco → autogera do título
    setLessonOpen(true)
  }
  async function saveLesson() {
    if (!lessonForm.title.trim() || !lessonForm.slug.trim()) {
      toast.error('Preencha o título e o endereço da aula.')
      return
    }
    await submitLesson()
  }

  async function submitLesson() {
    const mins = lessonForm.estimatedMinutes.trim()
    const payload = {
      slug: lessonForm.slug.trim(),
      title: lessonForm.title.trim(),
      estimatedMinutes: mins ? Number(mins) : null,
      isPublished: false,
    }
    await run(async () => {
      await apiSend(`/api/members/modules/${lessonModuleId}/lessons`, 'POST', payload)
      setLessonOpen(false)
    }, 'Aula salva.')
  }
  async function deleteLesson(l: LessonView) {
    const counts = await fetchSubmissionCountsSafe(courseId)
    const warning = submissionCountWarning(counts?.byLesson[l.id] ?? 0)
    confirm({
      title: 'Excluir aula',
      message: (
        <>
          Excluir a aula <strong className="text-foreground">{l.title}</strong>? As partes dela
          somem junto, e não dá para desfazer.
          {warning ? (
            <>
              {' '}
              <strong className="text-destructive">{warning}</strong>
            </>
          ) : null}
        </>
      ),
      confirmText: 'Excluir',
      confirmVariant: 'destructive',
      onConfirm: () =>
        run(() => apiSend(`/api/members/lessons/${l.id}`, 'DELETE'), 'Aula excluída.'),
    })
  }

  return (
    <div className="space-y-6">
      {confirmDialog}
      <Link
        href="/admin/membros/cursos"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Cursos
      </Link>

      <AdminHeader
        title={tree?.title ?? 'Curso'}
        // A descrição já diz a comunidade do PRÓPRIO curso: o selo da lente mentiria quando
        // o curso é da outra comunidade (link direto).
        community={false}
        description={
          tree
            ? `Endereço /${tree.slug} · ${statusLabel(tree.status, 'catalog')} · ${
                COMMUNITY_NAMES[tree.audience === 'kids' ? 'kids' : 'adult']
              }${
                isLiveCourse(tree)
                  ? ' · Ao vivo: cada aula publicada vira um encontro das turmas em Oficinas'
                  : ''
              }`
            : undefined
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setCourseEditOpen(true)}
              disabled={!tree || !canWrite}
            >
              <Pencil className="size-4" /> Editar dados do curso
            </Button>
            {tab === 'estrutura' ? (
              <Button onClick={openCreateModule} disabled={!tree || !canWrite}>
                <Plus className="size-4" /> Novo módulo
              </Button>
            ) : null}
          </div>
        }
      />
      {canWrite ? null : <ReadOnlyNotice />}

      {notFound ? (
        <Card>
          <EmptyState
            zappy="thinking"
            title="Curso não encontrado"
            description="Ele pode ter sido excluído, ou o endereço está errado."
            action={
              <Link href="/admin/membros/cursos" className={buttonVariants({ variant: 'outline' })}>
                <ArrowLeft className="size-4" aria-hidden /> Voltar aos cursos
              </Link>
            }
          />
        </Card>
      ) : null}

      {/* O que mostrar do curso: Estrutura (árvore) × Projetos (Estúdio, todas as aulas). São
          botões de alternar (`aria-pressed`), não abas: o conteúdo troca logo abaixo. */}
      {notFound ? null : (
        <div
          role="group"
          aria-label="O que mostrar do curso"
          className="flex flex-wrap items-center gap-1 border-b border-border"
        >
          {(
            [
              ['estrutura', 'Estrutura'],
              // Trilhas por faixa (U4): a faixa, a área, a BNCC do curso e as competências.
              ['faixa', 'Faixa e marcações'],
              ['ferramentas', 'Ferramentas'],
              ['projetos', 'Projetos'],
              // Lote 11 da melhoria do admin: as habilidades e a saúde do curso, sem sair dele.
              ['habilidades', 'Habilidades'],
              ['saude', 'Saúde'],
              ...(canWrite ? [['beneficios', 'Benefícios'] as const] : []),
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
              className={cn(
                '-mb-px border-b-2 px-3 py-2 text-sm transition-colors',
                tab === key
                  ? 'border-primary font-semibold text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {notFound ? null : tab === 'saude' ? (
        <CourseHealthPanel courseId={courseId} />
      ) : tab === 'ferramentas' ? (
        tree ? (
          <ToolsTab key={tree.version} course={tree} canWrite={canWrite} reload={load} />
        ) : loading ? (
          <Spinner />
        ) : (
          <LoadError what="o curso" onRetry={() => void load()} />
        )
      ) : tab === 'faixa' ? (
        tree ? (
          <CourseBandPanel courseId={courseId} audience={tree.audience} canWrite={canWrite} />
        ) : loading ? (
          <Card className="py-10 text-center text-muted-foreground">
            <Spinner className="mx-auto" />
          </Card>
        ) : (
          <Card>
            <LoadError what="o curso" onRetry={() => void load()} />
          </Card>
        )
      ) : tab === 'habilidades' ? (
        loading ? (
          <Card className="py-10 text-center text-muted-foreground">
            <Spinner className="mx-auto" />
          </Card>
        ) : tree ? (
          <CourseSkillsPanel courseId={courseId} audience={tree.audience} />
        ) : (
          <Card>
            <LoadError what="o curso" onRetry={() => void load()} />
          </Card>
        )
      ) : tab === 'beneficios' ? (
        tree ? (
          <CourseBenefitsPanel courseSlug={tree.slug} audience={tree.audience} />
        ) : null
      ) : tab === 'projetos' ? (
        <CourseSubmissionsPanel courseId={courseId} audience={tree?.audience ?? 'kids'} />
      ) : loading ? (
        <Card className="py-10 text-center text-muted-foreground">
          <Spinner className="mx-auto" />
        </Card>
      ) : !tree ? (
        <Card>
          <LoadError what="o curso" onRetry={() => void load()} />
        </Card>
      ) : tree.modules.length === 0 ? (
        <Card>
          <EmptyState
            zappy="happy"
            title="Este curso ainda não tem módulos"
            description="O módulo junta as aulas. Crie o primeiro e depois as aulas dele."
            action={
              canWrite ? (
                <Button onClick={openCreateModule}>
                  <Plus className="size-4" /> Novo módulo
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleModuleDragEnd}
        >
          <SortableContext
            items={tree.modules.map((m) => m.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-4">
              {tree.modules.map((mod) => (
                <SortableModuleItem
                  key={mod.id}
                  mod={mod}
                  courseId={courseId}
                  canWrite={canWrite}
                  expanded={!collapsed.has(mod.id)}
                  onToggle={() => toggleCollapsed(mod.id)}
                  onEditModule={() => openEditModule(mod)}
                  onDeleteModule={() => void deleteModule(mod)}
                  onCreateLesson={() => openCreateLesson(mod.id)}
                  onDeleteLesson={(l) => void deleteLesson(l)}
                  onLessonDragEnd={(e) => handleLessonDragEnd(mod, e)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {tree ? (
        <CourseFormDialog
          open={courseEditOpen}
          onClose={() => setCourseEditOpen(false)}
          editing={tree}
          onSaved={load}
        />
      ) : null}

      <Dialog
        open={moduleOpen}
        onClose={() => {
          if (!moduleAnimationUploading) setModuleOpen(false)
        }}
        title={editingModule ? 'Editar módulo' : 'Novo módulo'}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setModuleOpen(false)}
              disabled={busy || moduleAnimationUploading}
            >
              Cancelar
            </Button>
            <Button onClick={saveModule} disabled={busy || moduleAnimationUploading}>
              {busy ? <Spinner /> : null}
              Salvar
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label="Título" htmlFor="mtitle">
            <Input
              id="mtitle"
              value={moduleForm.title}
              onChange={(e) => setModuleForm((f) => ({ ...f, title: e.target.value }))}
            />
          </Field>
          <Field label="Resumo" htmlFor="msummary" hint="Opcional.">
            <Textarea
              id="msummary"
              value={moduleForm.summary}
              onChange={(e) => setModuleForm((f) => ({ ...f, summary: e.target.value }))}
            />
          </Field>
          {tree?.audience === 'kids' ? (
            <Field
              label="Animação da trilha"
              htmlFor="manimation-file"
              hint="Opcional. A animação aparece ao lado das aulas deste módulo."
            >
              <ModuleAnimationUploader
                inputId="manimation-file"
                value={moduleForm.animation}
                onChange={(animation) => setModuleForm((f) => ({ ...f, animation }))}
                onUploadingChange={setModuleAnimationUploading}
              />
            </Field>
          ) : null}
        </div>
      </Dialog>

      <Dialog
        open={lessonOpen}
        onClose={() => setLessonOpen(false)}
        title="Nova aula"
        footer={
          <>
            <Button variant="outline" onClick={() => setLessonOpen(false)} disabled={busy}>
              Cancelar
            </Button>
            <Button onClick={saveLesson} disabled={busy}>
              {busy ? <Spinner /> : null}
              Salvar
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Endereço"
              htmlFor="lslug"
              hint="Nome curto da aula, usado no roteiro e nos arquivos exportados. Não pode repetir dentro do curso."
            >
              <Input
                id="lslug"
                value={lessonForm.slug}
                onChange={(e) => {
                  setLessonSlugDirty(true)
                  setLessonForm((f) => ({ ...f, slug: e.target.value }))
                }}
              />
            </Field>
            <Field label="Duração em minutos" htmlFor="lmin" hint="Opcional.">
              <Input
                id="lmin"
                type="number"
                min={0}
                value={lessonForm.estimatedMinutes}
                onChange={(e) => setLessonForm((f) => ({ ...f, estimatedMinutes: e.target.value }))}
              />
            </Field>
          </div>
          <Field label="Título" htmlFor="ltitle">
            <Input
              id="ltitle"
              value={lessonForm.title}
              onChange={(e) => {
                const title = e.target.value
                setLessonForm((f) => ({
                  ...f,
                  title,
                  // Autogera o slug do título até o autor editá-lo à mão (dirty).
                  ...(!lessonSlugDirty ? { slug: slugify(title) } : {}),
                }))
              }}
            />
          </Field>
          <p className="text-sm text-muted-foreground">
            A aula nasce como rascunho. Monte as partes dela e publique pelo editor da aula.
          </p>
        </div>
      </Dialog>
    </div>
  )
}

// ── Módulo arrastável (card colapsável com contadores e DnD aninhado de aulas) ──
function SortableModuleItem({
  mod,
  courseId,
  canWrite,
  expanded,
  onToggle,
  onEditModule,
  onDeleteModule,
  onCreateLesson,
  onDeleteLesson,
  onLessonDragEnd,
}: {
  mod: TreeModule
  courseId: string
  canWrite: boolean
  expanded: boolean
  onToggle: () => void
  onEditModule: () => void
  onDeleteModule: () => void
  onCreateLesson: () => void
  onDeleteLesson: (l: LessonView) => void
  onLessonDragEnd: (event: DragEndEvent) => void
}) {
  const { attributes, listeners, setNodeRef, style } = useSortableItem(mod.id)
  const lessonSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  )

  const published = mod.lessons.filter((l) => l.isPublished).length
  const totalMinutes = mod.lessons.reduce((s, l) => s + (l.estimatedMinutes ?? 0), 0)

  return (
    <Card ref={setNodeRef} style={style} className="p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-1">
          {canWrite ? (
            <button
              type="button"
              className="mt-0.5 cursor-grab touch-none text-muted-foreground hover:text-foreground active:cursor-grabbing"
              aria-label="Arrastar módulo"
              {...attributes}
              {...listeners}
            >
              <GripVertical className="size-4" />
            </button>
          ) : null}
          <button
            type="button"
            className="mt-0.5 text-muted-foreground hover:text-foreground"
            aria-label={expanded ? 'Colapsar módulo' : 'Expandir módulo'}
            onClick={onToggle}
          >
            {expanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
          </button>
          <div className="min-w-0">
            <div className="font-semibold">{mod.title}</div>
            {mod.summary ? (
              <div className="text-sm text-muted-foreground">{mod.summary}</div>
            ) : null}
            {mod.animation ? (
              <div className="text-xs text-muted-foreground">Com animação da trilha</div>
            ) : null}
            <div className="mt-0.5 text-xs text-muted-foreground">
              {published} de {mod.lessons.length}{' '}
              {mod.lessons.length === 1 ? 'aula publicada' : 'aulas publicadas'}
              {totalMinutes > 0 ? ` · ${totalMinutes} min` : ''}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="sm" onClick={onEditModule} disabled={!canWrite}>
            <Pencil className="size-4" /> Editar
          </Button>
          <Button variant="ghost" size="sm" onClick={onDeleteModule} disabled={!canWrite}>
            Excluir
          </Button>
        </div>
      </div>

      {expanded ? (
        <>
          <div className="mt-3 divide-y divide-border border-t border-border">
            {mod.lessons.length === 0 ? (
              <div className="py-3 text-sm text-muted-foreground">
                Este módulo ainda não tem aulas.
              </div>
            ) : (
              <DndContext
                sensors={lessonSensors}
                collisionDetection={closestCenter}
                onDragEnd={onLessonDragEnd}
              >
                <SortableContext
                  items={mod.lessons.map((l) => l.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {mod.lessons.map((lesson) => (
                    <SortableLessonItem
                      key={lesson.id}
                      lesson={lesson}
                      courseId={courseId}
                      canWrite={canWrite}
                      onDelete={() => onDeleteLesson(lesson)}
                    />
                  ))}
                </SortableContext>
              </DndContext>
            )}
          </div>

          <div className="mt-2">
            <Button variant="outline" size="sm" onClick={onCreateLesson} disabled={!canWrite}>
              <Plus className="size-4" /> Nova aula
            </Button>
          </div>
        </>
      ) : null}
    </Card>
  )
}

// ── Aula arrastável (linha com handle, badge de publicação e ações) ──────────
function SortableLessonItem({
  lesson,
  courseId,
  canWrite,
  onDelete,
}: {
  lesson: LessonView
  courseId: string
  canWrite: boolean
  onDelete: () => void
}) {
  const { attributes, listeners, setNodeRef, style } = useSortableItem(lesson.id)

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex flex-col items-stretch gap-2 bg-background py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
    >
      <div className="flex min-w-0 items-center gap-2">
        {canWrite ? (
          <button
            type="button"
            className="cursor-grab touch-none text-muted-foreground hover:text-foreground active:cursor-grabbing"
            aria-label="Arrastar aula"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-4" />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="min-w-0 break-words text-sm font-medium">{lesson.title}</span>
            <Badge variant={lesson.isPublished ? 'success' : 'muted'}>
              {lesson.isPublished ? 'Publicada' : 'Rascunho'}
            </Badge>
          </div>
          <div className="truncate text-xs text-muted-foreground">
            /{lesson.slug}
            {lesson.estimatedMinutes != null ? ` · ${lesson.estimatedMinutes} min` : ''}
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-1">
        <Link
          href={`/admin/membros/cursos/${courseId}/aulas/${lesson.id}`}
          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
        >
          <SquarePen className="size-4" /> Abrir aula
        </Link>
        <Button variant="ghost" size="sm" onClick={onDelete} disabled={!canWrite}>
          Excluir
        </Button>
      </div>
    </div>
  )
}
