'use client'

import {
  LESSON_SET_ADMIN_TEXTS,
  LESSON_SET_STATUS_LABELS,
  type LessonSetCourseOption,
  type LessonSetStatus,
  type LessonSetView,
  lessonSetIssueText,
  lessonSetSummary,
} from '@sistemazero/core/lesson-sets'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { Plus } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { apiGet } from '@/lib/api'
import { cn } from '@/lib/cn'
import { LESSON_SET_STATUS_FILTERS, LESSON_SET_STATUS_TONE } from '@/lib/lesson-sets'
import { COMMUNITY_NAMES } from '@/lib/platform'
import { canWriteRole } from '@/lib/types'
import { LessonSetForm } from './lesson-set-form'

type Editing = { mode: 'create' } | { mode: 'edit'; set: LessonSetView } | null

/**
 * Conteúdo › Conjuntos (Famílias e Escolas, lote 18; contrato
 * `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 2.7, 10 e 12.1): a lista dos
 * conjuntos de aulas com o filtro por curso e por estado (nome, curso, quantas aulas, estado, avisos
 * e o resumo) e o formulário de criar e editar, com as ações de estado. A equipe lê; Admin monta,
 * publica, arquiva e apaga o rascunho (`canWriteRole`, a faixa `ReadOnlyNotice` para staff; a borda
 * confere cada escrita). Os conjuntos são sempre de cursos gravados para crianças, da Comunidade dos
 * Criadores: a tela não segue a lente.
 */
export function LessonSetsClient({ currentRole }: { currentRole: string }) {
  const canWrite = canWriteRole(currentRole)
  const [courses, setCourses] = useState<LessonSetCourseOption[] | null>(null)
  const [coursesFailed, setCoursesFailed] = useState(false)
  const [courseFilter, setCourseFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<LessonSetStatus | null>(null)
  const [sets, setSets] = useState<LessonSetView[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [editing, setEditing] = useState<Editing>(null)
  // Só a resposta do pedido mais recente vale (trocar o filtro no meio de uma carga).
  const latest = useRef(0)

  const loadCourses = useCallback(async () => {
    setCoursesFailed(false)
    try {
      const body = await apiGet<{ courses: LessonSetCourseOption[] }>(
        '/api/members/lesson-sets/courses',
      )
      setCourses(body.courses ?? [])
    } catch {
      setCoursesFailed(true)
    }
  }, [])

  const loadSets = useCallback(async (courseId: string, status: LessonSetStatus | null) => {
    const ticket = ++latest.current
    setFailed(false)
    setSets(null)
    const query = new URLSearchParams()
    if (courseId) query.set('courseId', courseId)
    if (status) query.set('status', status)
    const qs = query.toString()
    try {
      const body = await apiGet<{ sets: LessonSetView[] }>(
        `/api/members/lesson-sets${qs ? `?${qs}` : ''}`,
      )
      if (ticket === latest.current) setSets(body.sets ?? [])
    } catch {
      if (ticket === latest.current) setFailed(true)
    }
  }, [])

  useEffect(() => {
    void loadCourses()
  }, [loadCourses])

  useEffect(() => {
    void loadSets(courseFilter, statusFilter)
  }, [courseFilter, statusFilter, loadSets])

  const reload = () => void loadSets(courseFilter, statusFilter)
  const filtered = courseFilter !== '' || statusFilter !== null

  return (
    <div className="space-y-6">
      <AdminHeader
        title={LESSON_SET_ADMIN_TEXTS.title}
        description={LESSON_SET_ADMIN_TEXTS.subtitle}
        community={COMMUNITY_NAMES.kids}
        action={
          canWrite && editing?.mode !== 'create' ? (
            <Button onClick={() => setEditing({ mode: 'create' })}>
              <Plus aria-hidden />
              {LESSON_SET_ADMIN_TEXTS.newSet}
            </Button>
          ) : null
        }
      />

      {canWrite ? null : <ReadOnlyNotice />}

      {editing ? (
        <LessonSetForm
          key={editing.mode === 'edit' ? editing.set.id : 'novo'}
          courses={courses}
          coursesFailed={coursesFailed}
          onRetryCourses={() => void loadCourses()}
          set={editing.mode === 'edit' ? editing.set : null}
          canWrite={canWrite}
          onClose={() => setEditing(null)}
          onCreated={(created) => setEditing({ mode: 'edit', set: created })}
          onChanged={reload}
        />
      ) : null}

      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border">
        <fieldset className="flex flex-wrap items-center gap-1">
          <legend className="sr-only">Mostrar</legend>
          {LESSON_SET_STATUS_FILTERS.map((filter) => (
            <button
              key={filter.label}
              type="button"
              aria-pressed={statusFilter === filter.status}
              onClick={() => setStatusFilter(filter.status)}
              className={cn(
                '-mb-px border-b-[3px] px-3.5 py-2.5 text-[15px] font-bold transition-colors',
                statusFilter === filter.status
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {filter.label}
            </button>
          ))}
        </fieldset>
        <div className="flex items-center gap-2 pb-2 text-sm">
          <label htmlFor="conj-filtro-curso" className="text-muted-foreground">
            Curso
          </label>
          <Select
            id="conj-filtro-curso"
            value={courseFilter}
            disabled={courses === null}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="w-64"
          >
            <option value="">Todos os cursos</option>
            {(courses ?? []).map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {failed ? (
        <LoadError what="os conjuntos" onRetry={reload} />
      ) : sets === null ? (
        <div className="flex justify-center p-6">
          <Spinner />
        </div>
      ) : sets.length === 0 ? (
        <EmptyState
          zappy="happy"
          title={filtered ? 'Nenhum conjunto com este filtro' : 'Nenhum conjunto ainda'}
          description={
            filtered
              ? 'Troque o filtro para ver os outros.'
              : 'Monte o primeiro com as aulas de um curso. Ele nasce como rascunho.'
          }
        />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm" aria-label="Conjuntos de aulas">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th scope="col" className="p-3 font-medium">
                  Nome
                </th>
                <th scope="col" className="p-3 font-medium">
                  Curso
                </th>
                <th scope="col" className="p-3 font-medium">
                  Aulas
                </th>
                <th scope="col" className="p-3 font-medium">
                  Estado
                </th>
                <th scope="col" className="p-3 font-medium">
                  Avisos
                </th>
                <th scope="col" className="p-3 font-medium">
                  Resumo
                </th>
              </tr>
            </thead>
            <tbody>
              {sets.map((set) => (
                <tr key={set.id} className="border-t align-top" data-testid="conjunto">
                  <th scope="row" className="p-3 text-left font-semibold">
                    <button
                      type="button"
                      onClick={() => setEditing({ mode: 'edit', set })}
                      className="text-left underline-offset-4 hover:underline"
                    >
                      {set.title}
                    </button>
                  </th>
                  <td className="p-3">{set.course.title}</td>
                  <td className="p-3 tabular-nums">{set.lessons.length}</td>
                  <td className="p-3">
                    <Badge variant={LESSON_SET_STATUS_TONE[set.status]}>
                      {LESSON_SET_STATUS_LABELS[set.status]}
                    </Badge>
                  </td>
                  <td className="p-3">
                    {set.issues.length ? (
                      <ul className="space-y-1 text-warning">
                        {set.issues.map((issue) => (
                          <li key={issue}>{lessonSetIssueText(issue)}</li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-muted-foreground">Nenhum</span>
                    )}
                  </td>
                  <td className="p-3 text-muted-foreground">
                    {lessonSetSummary(
                      { lessons: set.lessons.length, meetings: set.meetings, skills: set.skills },
                      'turma',
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}
