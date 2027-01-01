'use client'
import {
  type CourseCatalog,
  isCourseCatalog,
  newCourseFor,
} from '@sistemazero/core/course/distribution'
import { Button, buttonVariants } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Pagination } from '@sistemazero/ui/pagination'
import { Select } from '@sistemazero/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { Copy, Pencil, Plus, Search, SquarePen } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState } from '@/components/admin/empty-state'
import { usePlatform } from '@/components/admin/platform-provider'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { CursosTabs } from '@/components/admin/section-tabs'
import { StatusBadge, statusLabel } from '@/components/admin/status-badge'
import { TableSkeletonRows } from '@/components/admin/table-skeleton'
import { useConfirm } from '@/components/admin/use-confirm'
import { MoreMenu } from '@/components/professor/more-menu'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { COURSE_DISTRIBUTION_BADGES, courseDistributionOf } from '@/lib/course-distribution'
import { isLiveCourse } from '@/lib/course-modality'
import { formatDate } from '@/lib/format'
import {
  createForegroundPriority,
  createScopeAuthority,
  runLatestForeground,
} from '@/lib/latest-wins'
import { COMMUNITY_NAMES } from '@/lib/platform'
import { offsetForPlatform, pageForPlatform } from '@/lib/platform-pagination'
import { slugify } from '@/lib/slug'
import { fetchSubmissionCountsSafe, submissionCountWarning } from '@/lib/submission-counts'
import {
  COURSE_LEARNER_LABELS,
  COURSE_MODALITY_LABELS,
  COURSE_STATUSES,
  type CourseView,
  type Paginated,
} from '@/lib/types'
import { CourseFormDialog, type CoursePrefill } from './course-form-dialog'
import { CoursePublicationDialog } from './course-publication-dialog'

const LIMIT = 20

export function CoursesClient({
  currentRole,
  showCoursePromotion = false,
}: {
  currentRole: string
  showCoursePromotion?: boolean
}) {
  const canWrite = currentRole === 'superadmin' || currentRole === 'admin'
  // A plataforma sugere o catálogo inicial sem limitar a busca da equipe.
  const platform = usePlatform()

  const [items, setItems] = useState<CourseView[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(() => ({ platform, offset: 0 }))
  const offset = offsetForPlatform(page, platform)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  /** Gravado × ao vivo ('' = todos). O BFF repassa `?modality=` ao members. */
  const [modality, setModality] = useState('')
  const [filter, setFilter] = useState<{ platform: typeof platform; catalog: CourseCatalog }>()
  const catalog =
    filter?.platform === platform ? filter.catalog : platform === 'adult' ? 'familia' : 'kids'
  function changeCatalog(raw: string) {
    if (!isCourseCatalog(raw)) return
    setPage({ platform, offset: 0 })
    setFilter({ platform, catalog: raw })
  }
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<CourseView | null>(null)
  const [cloning, setCloning] = useState<CourseView | null>(null)
  const [publishing, setPublishing] = useState<CourseView | null>(null)
  const [prefill, setPrefill] = useState<CoursePrefill | undefined>(undefined)
  const { confirm, confirmDialog } = useConfirm()
  const loadAuthority = useRef(createForegroundPriority()).current
  const mutationScope = useRef(createScopeAuthority(platform)).current
  mutationScope.update(platform)
  const renderScope = mutationScope.capture()

  useEffect(() => {
    setPage((current) => pageForPlatform(current, platform))
    // Formulários abertos pertencem à plataforma em que foram iniciados.
    setOpen(false)
    setEditing(null)
    setCloning(null)
    setPublishing(null)
    setPrefill(undefined)
  }, [platform])

  const load = useCallback(async () => {
    setLoading(true)
    await runLatestForeground(
      loadAuthority,
      () => {
        const params = new URLSearchParams({ limit: String(LIMIT), offset: String(offset) })
        params.set('catalog', catalog)
        if (q.trim()) params.set('q', q.trim())
        if (status) params.set('status', status)
        if (modality) params.set('modality', modality)
        return apiGet<Paginated<CourseView>>(`/api/members/courses?${params}`)
      },
      {
        onSuccess: (result) => {
          setItems(result.items)
          setTotal(result.total)
        },
        onError: (error) => {
          toast.error((error as ApiError).message ?? 'Não conseguimos carregar os cursos.')
        },
        onSettled: () => setLoading(false),
      },
    )
  }, [offset, q, status, modality, catalog, loadAuthority])

  useEffect(() => {
    const timer = setTimeout(() => void load(), 250)
    return () => {
      clearTimeout(timer)
      loadAuthority.invalidate()
    }
  }, [load, loadAuthority])

  function openCreate() {
    setEditing(null)
    setPrefill(
      newCourseFor(
        catalog === 'all' || catalog === 'legacy' || catalog === 'shared_journey'
          ? platform === 'adult'
            ? 'familia'
            : 'kids'
          : catalog,
      ),
    )
    setOpen(true)
  }
  function openEdit(c: CourseView) {
    setEditing(c)
    setPrefill(undefined)
    setOpen(true)
  }

  async function remove(c: CourseView) {
    const scope = mutationScope.capture()
    // Contagem ANTES do confirm (o `message` é fixo): a cascata do banco apaga as
    // entregas dos alunos do curso inteiro. Best-effort — falhou → confirm de sempre.
    const counts = await fetchSubmissionCountsSafe(c.id)
    const warning = submissionCountWarning(counts?.total ?? 0)
    confirm({
      title: 'Excluir curso',
      message: (
        <>
          Excluir o curso <strong className="text-foreground">{c.title}</strong>? Os módulos e as
          aulas dele somem, e não dá para desfazer.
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
      onConfirm: async () => {
        try {
          await apiSend(`/api/members/courses/${c.id}`, 'DELETE')
          toast.success('Curso excluído.')
          if (mutationScope.isCurrent(scope)) await load()
        } catch (err) {
          toast.error(
            (err as ApiError).message ?? 'Não foi possível excluir o curso. Tente de novo.',
          )
        }
      },
    })
  }

  return (
    <div className="space-y-6">
      {confirmDialog}
      <AdminHeader
        title="Cursos"
        description="Encontre o curso, confira onde ele aparece e organize as aulas."
        action={
          <Button onClick={openCreate} disabled={!canWrite}>
            <Plus className="size-4" /> Novo curso
          </Button>
        }
      />
      <CursosTabs />
      {canWrite ? null : <ReadOnlyNotice />}

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative min-w-0 flex-1 sm:min-w-56">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Buscar curso"
            placeholder="Buscar por título, endereço ou código…"
            value={q}
            onChange={(e) => {
              setPage({ platform, offset: 0 })
              setQ(e.target.value)
            }}
            className="pl-8"
          />
        </div>
        <Select
          value={status}
          onChange={(e) => {
            setPage({ platform, offset: 0 })
            setStatus(e.target.value)
          }}
          aria-label="Situação"
          className="sm:w-44"
        >
          <option value="">Todas as situações</option>
          {COURSE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s, 'catalog')}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Modalidade"
          value={modality}
          onChange={(e) => {
            setPage({ platform, offset: 0 })
            setModality(e.target.value)
          }}
          className="sm:w-44"
        >
          <option value="">Gravados e ao vivo</option>
          <option value="recorded">Só gravados</option>
          <option value="live">Só ao vivo</option>
        </Select>
        <Select
          aria-label="Catálogo"
          value={catalog}
          onChange={(e) => changeCatalog(e.target.value)}
          className="sm:w-56"
        >
          <option value="all">Todos os cursos</option>
          <option value="familia">Família</option>
          <option value="kids">Kids</option>
          <option value="escola">Escola</option>
          <option value="shared_journey">Jornada anterior</option>
          <option value="legacy">Cópias antigas</option>
        </Select>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Curso</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead>Atualizado</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeletonRows columns={4} />
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4}>
                  {q.trim() || status || modality || catalog !== 'all' ? (
                    <EmptyState
                      title="Nenhum curso com esse filtro"
                      description="Tente outra busca ou tire um dos filtros."
                      action={
                        catalog !== 'all' ? (
                          <Button variant="outline" onClick={() => changeCatalog('all')}>
                            Buscar nos outros catálogos
                          </Button>
                        ) : undefined
                      }
                    />
                  ) : (
                    <EmptyState
                      zappy="happy"
                      title="Nenhum curso cadastrado ainda"
                      description="Comece criando o primeiro curso. Ele nasce como rascunho."
                      action={
                        canWrite ? (
                          <Button onClick={openCreate}>
                            <Plus className="size-4" /> Novo curso
                          </Button>
                        ) : undefined
                      }
                    />
                  )}
                </TableCell>
              </TableRow>
            ) : (
              items.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{c.title}</span>

                      {c.learner === 'parents' ? (
                        <span className="rounded-full bg-warning-tint px-2 py-0.5 text-[11px] font-medium text-warning">
                          {COURSE_LEARNER_LABELS.parents}
                        </span>
                      ) : null}
                      {isLiveCourse(c) ? (
                        <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">
                          {COURSE_MODALITY_LABELS.live}
                        </span>
                      ) : null}
                      {courseDistributionOf(c) ? (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                          {COURSE_DISTRIBUTION_BADGES[courseDistributionOf(c)!]}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>/{c.slug}</span>
                      {c.clonedFrom ? (
                        <span
                          className="rounded-full bg-muted px-1.5 py-0.5 font-medium text-[11px]"
                          title={`Copiado do curso ${c.clonedFrom}. O que muda num não muda no outro.`}
                        >
                          Cópia de {c.clonedFrom}
                        </span>
                      ) : null}
                    </div>
                    {isLiveCourse(c) ? (
                      <div className="mt-1 text-xs text-muted-foreground">
                        Curso ao vivo: fora das trilhas. As turmas ficam em{' '}
                        <Link href="/admin/oficinas" className="underline underline-offset-2">
                          Oficinas
                        </Link>
                        .
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={c.status} kind="catalog" />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(c.updatedAt)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Link
                        href={`/admin/membros/cursos/${c.id}`}
                        className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                        aria-label={`Abrir ${c.title}`}
                        title="Abrir curso"
                      >
                        <SquarePen className="size-4" aria-hidden />
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(c)}
                        disabled={!canWrite}
                        aria-label={`Editar dados de ${c.title}`}
                        title="Editar dados"
                      >
                        <Pencil className="size-4" aria-hidden />
                      </Button>
                      <MoreMenu
                        label="Mais ações"
                        items={[
                          ...(c.origin === 'app_specific' &&
                          c.learner !== 'parents' &&
                          c.destination !== 'escola'
                            ? [
                                {
                                  label:
                                    c.audience === 'kids'
                                      ? 'Criar rascunho na Família'
                                      : 'Criar rascunho no Kids',
                                  icon: <Copy className="size-4" aria-hidden />,
                                  onSelect: () => setCloning(c),
                                  disabled: !canWrite,
                                },
                              ]
                            : []),
                          ...(showCoursePromotion &&
                          c.learner !== 'parents' &&
                          c.audience === 'kids' &&
                          !isLiveCourse(c)
                            ? [
                                {
                                  label: 'Promover para produção',
                                  icon: <Copy className="size-4" aria-hidden />,
                                  onSelect: () => {
                                    setPublishing(c)
                                  },
                                  disabled: !canWrite || c.status !== 'published',
                                  disabledReason:
                                    c.status !== 'published'
                                      ? 'Publique o curso Kids antes de promover o conteúdo'
                                      : undefined,
                                },
                              ]
                            : []),
                          {
                            label: 'Excluir curso',
                            onSelect: () => void remove(c),
                            disabled: !canWrite,
                          },
                        ]}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <Pagination
        total={total}
        limit={LIMIT}
        offset={offset}
        onChange={(nextOffset) => setPage({ platform, offset: nextOffset })}
      />

      <CourseFormDialog
        open={open}
        onClose={() => setOpen(false)}
        editing={editing}
        prefill={prefill}
        onSaved={async () => {
          if (!mutationScope.isCurrent(renderScope)) return
          await load()
        }}
      />

      <CloneCourseDialog
        course={cloning}
        onClose={() => setCloning(null)}
        onCloned={async () => {
          if (!mutationScope.isCurrent(renderScope)) return
          await load()
        }}
      />
      <CoursePublicationDialog
        course={publishing}
        operation="promote-kids"
        onClose={() => setPublishing(null)}
        onPublished={() => {
          if (mutationScope.isCurrent(renderScope)) void load()
        }}
      />
    </div>
  )
}

/**
 * Clonar o curso para a OUTRA plataforma (o substituto da "audiência Ambas",
 * decisão de produto de 24/08): o clone é um curso INDEPENDENTE na plataforma
 * destino — entra na chave-mestra/XP de lá sem regra nova. É um FORK:
 * edições depois do clone NÃO sincronizam (avisado aqui).
 */
function CloneCourseDialog({
  course,
  onClose,
  onCloned,
}: {
  course: CourseView | null
  onClose: () => void
  onCloned: () => Promise<void>
}) {
  const targetAudience = course?.audience === 'kids' ? 'adult' : 'kids'
  const targetLabel = COMMUNITY_NAMES[targetAudience]
  const live = isLiveCourse(course)
  const [slug, setSlug] = useState('')
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)

  // Sugestões derivadas do curso de origem (re-semeia ao abrir p/ outro curso).
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-semeia por curso
  useEffect(() => {
    if (!course) return
    setSlug(`${course.slug}-${targetAudience === 'kids' ? 'kids' : 'adulto'}`)
    setTitle(course.title)
  }, [course?.id])

  async function run() {
    if (!course) return
    setBusy(true)
    try {
      const view = await apiSend<CourseView>(`/api/members/courses/${course.id}/clone`, 'POST', {
        audience: targetAudience,
        // O clone MANTÉM a modalidade: um curso ao vivo vira outro curso ao vivo.
        modality: live ? 'live' : 'recorded',
        slug: slugify(slug) || undefined,
        title: title.trim() || undefined,
      })
      toast.success(`Curso copiado para a ${targetLabel}. A cópia nasce como rascunho.`)
      onClose()
      await onCloned()
      window.location.assign(`/admin/membros/cursos/${view.id}`)
    } catch (err) {
      toast.error((err as ApiError).message ?? 'Não foi possível copiar o curso. Tente de novo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={course !== null}
      onClose={onClose}
      title={`Copiar para a ${targetLabel}`}
      description={
        live
          ? 'O curso inteiro é copiado: módulos, aulas, partes e anexos. A cópia também é ao vivo e nasce como rascunho, sem turmas. Depois de copiar, o que muda num curso não muda no outro.'
          : course?.learner === 'parents'
            ? 'O curso inteiro é copiado: módulos, aulas, partes e anexos. Revise o conteúdo para a faixa antes de publicar. A cópia nasce em rascunho.'
            : 'O curso inteiro é copiado: módulos, aulas, partes e anexos. A cópia nasce como rascunho. Depois de copiar, o que muda num curso não muda no outro.'
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button onClick={() => void run()} disabled={busy || !slug.trim() || !title.trim()}>
            <Copy className="size-4" /> {busy ? 'Copiando…' : 'Copiar curso'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Título da cópia" htmlFor="clone-title">
          <Input id="clone-title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field
          label="Endereço da cópia"
          htmlFor="clone-slug"
          hint="Fica no endereço do curso e não pode repetir. A sugestão já vem com o nome da comunidade no fim."
        >
          <Input id="clone-slug" value={slug} onChange={(e) => setSlug(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  )
}
