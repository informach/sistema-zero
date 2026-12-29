'use client'

import {
  LESSON_SET_ADMIN_TEXTS,
  LESSON_SET_DESCRIPTION_MAX,
  LESSON_SET_EDIT_NOTE,
  LESSON_SET_MAX_LESSONS,
  LESSON_SET_MEETINGS_MAX,
  LESSON_SET_STATUS_LABELS,
  LESSON_SET_TITLE_MAX,
  type LessonSetCourseOption,
  type LessonSetView,
  lessonSetIssueText,
  lessonSetLessonLabel,
  lessonSetSuggestedTitle,
  lessonSetSummary,
  parseLessonSetInput,
  type UpdateLessonSetInput,
} from '@sistemazero/core/lesson-sets'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { LoadError } from '@/components/admin/empty-state'
import { useConfirm } from '@/components/admin/use-confirm'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import {
  LESSON_SET_ACTION_LABELS,
  LESSON_SET_ACTION_TARGET,
  LESSON_SET_STATUS_TONE,
  type LessonSetAction,
  type LessonSetField,
  type LessonSetFormValue,
  lessonIdsInOrder,
  lessonNumbersOf,
  lessonSetActions,
  lessonSetChanges,
  lessonSetErrorMessage,
  lessonSetFormLessons,
  lessonSetIssueField,
  sameLessonsAsSaved,
} from '@/lib/lesson-sets'

type StateAction = Exclude<LessonSetAction, 'deleteDraft'>
type Busy = 'save' | LessonSetAction | null

const ACTION_DONE: Readonly<Record<StateAction, string>> = {
  publish: 'Conjunto publicado. Ele está em uso.',
  archive: 'Conjunto arquivado.',
  restore: 'Conjunto em uso de novo.',
}

/** O nome que a tela sugere para um conjunto guardado (curso e números das aulas dele). */
function savedSuggestion(set: LessonSetView): string {
  return lessonSetSuggestedTitle(
    set.course.title,
    set.lessons.flatMap((lesson) => (lesson.number === null ? [] : [lesson.number])),
  )
}

/** A régua de "update" sempre devolve os quatro campos quando o formulário manda os quatro. */
function formValueOf(
  value: UpdateLessonSetInput,
  fallback: LessonSetFormValue,
): LessonSetFormValue {
  return {
    title: value.title ?? fallback.title,
    description: value.description === undefined ? fallback.description : value.description,
    meetings: value.meetings === undefined ? fallback.meetings : value.meetings,
    lessonIds: value.lessonIds ?? fallback.lessonIds,
  }
}

/**
 * Criar e editar um conjunto de aulas (seções 2.2, 2.3 e 2.7 do contrato do lote 18): o curso (só
 * na criação: o curso não muda depois), as aulas em caixas de marcar na ordem do curso ("Aula 1 · A
 * nave se move", com "fora do ar" na despublicada), o nome sugerido pelo curso e pelos números das
 * aulas (editável), a descrição, os encontros e a prévia das habilidades, que saem da marcação das
 * aulas e por isso aparecem depois de salvar. As ações conforme o estado: "Publicar" e "Apagar o
 * rascunho", "Arquivar", "Voltar a usar". As mudanças não salvas vão junto com a ação de estado.
 * A régua do conjunto é a do core (`parseLessonSetInput`), a mesma que o members aplica; as
 * recusas do servidor aparecem com a frase dele. Staff vê tudo, sem poder mudar.
 */
export function LessonSetForm({
  courses,
  coursesFailed,
  onRetryCourses,
  set,
  canWrite,
  onClose,
  onCreated,
  onChanged,
}: {
  courses: LessonSetCourseOption[] | null
  coursesFailed: boolean
  onRetryCourses: () => void
  /** `null` = novo conjunto. */
  set: LessonSetView | null
  canWrite: boolean
  onClose: () => void
  /** O rascunho nasceu: a tela passa a editá-lo. */
  onCreated: (set: LessonSetView) => void
  /** Algo mudou no servidor: a lista lê de novo. */
  onChanged: () => void
}) {
  const [current, setCurrent] = useState<LessonSetView | null>(set)
  const [courseId, setCourseId] = useState(set?.course.id ?? '')
  const [selected, setSelected] = useState<string[]>(set ? set.lessons.map((l) => l.id) : [])
  const [title, setTitle] = useState(set?.title ?? '')
  const [titleDirty, setTitleDirty] = useState(set ? set.title !== savedSuggestion(set) : false)
  const [description, setDescription] = useState(set?.description ?? '')
  const [meetings, setMeetings] = useState(set && set.meetings !== null ? String(set.meetings) : '')
  const [errors, setErrors] = useState<Partial<Record<LessonSetField, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState<Busy>(null)
  const { confirm, confirmDialog } = useConfirm()
  const formRef = useRef<HTMLFormElement>(null)
  const focused = useRef(false)

  // No conjunto novo, o foco vai ao curso assim que a lista de cursos chega (uma vez só).
  useEffect(() => {
    if (focused.current || set || !canWrite || courses === null) return
    focused.current = true
    formRef.current?.querySelector<HTMLSelectElement>('#conj-curso')?.focus()
  }, [set, canWrite, courses])

  const courseOption = courses?.find((course) => course.id === courseId) ?? null
  const savedCourse = current && current.course.id === courseId ? current : null
  const courseTitle = courseOption?.title ?? savedCourse?.course.title ?? ''
  const rows = lessonSetFormLessons(courseOption?.lessons ?? [], savedCourse?.lessons ?? [])
  const orderedSelection = lessonIdsInOrder(rows, selected)
  const suggested = courseTitle
    ? lessonSetSuggestedTitle(courseTitle, lessonNumbersOf(rows, selected))
    : ''
  const shownTitle = titleDirty ? title : suggested
  const full = orderedSelection.length >= LESSON_SET_MAX_LESSONS
  const readOnly = !canWrite

  function rawInput() {
    return {
      title: shownTitle,
      description: description.trim() === '' ? null : description,
      meetings: meetings.trim() === '' ? null : Number(meetings),
      lessonIds: orderedSelection,
    }
  }

  // O que mudou desde o último salvamento (sem acusar erro enquanto a pessoa digita).
  const draft = rawInput()
  const parsedDraft = current ? parseLessonSetInput(draft, 'update') : null
  const pendingChanges =
    current && parsedDraft
      ? !parsedDraft.ok ||
        Object.keys(lessonSetChanges(current, formValueOf(parsedDraft.value, draft))).length > 0
      : false

  function adopt(saved: LessonSetView) {
    setCurrent(saved)
    setCourseId(saved.course.id)
    setSelected(saved.lessons.map((lesson) => lesson.id))
    setTitle(saved.title)
    setTitleDirty(saved.title !== savedSuggestion(saved))
    setDescription(saved.description ?? '')
    setMeetings(saved.meetings === null ? '' : String(saved.meetings))
    setErrors({})
  }

  function showIssue(issue: string) {
    const field = lessonSetIssueField(issue)
    if (!field) {
      setFormError(issue)
      return
    }
    const next: Partial<Record<LessonSetField, string>> = {}
    next[field] = issue
    setErrors(next)
  }

  /** A régua do core sobre o formulário inteiro; `null` mostra a recusa no campo. */
  function validateUpdate(): LessonSetFormValue | null {
    const input = rawInput()
    const parsed = parseLessonSetInput(input, 'update')
    if (!parsed.ok) {
      showIssue(parsed.issue)
      return null
    }
    setErrors({})
    return formValueOf(parsed.value, input)
  }

  /** Relê o conjunto depois de uma recusa de estado (outra aba pode ter mudado); o formulário fica. */
  async function refresh(id: string) {
    try {
      const body = await apiGet<{ set: LessonSetView }>(`/api/members/lesson-sets/${id}`)
      setCurrent(body.set)
    } catch {
      // A recusa já está na tela; a lista relida mostra o que existe.
    }
    onChanged()
  }

  function toggleLesson(id: string, on: boolean) {
    setSelected((list) => {
      const next = on
        ? [...list, id]
        : list.filter((item) => item.toLowerCase() !== id.toLowerCase())
      return lessonIdsInOrder(rows, next)
    })
    setErrors((e) => ({ ...e, lessons: undefined }))
  }

  function changeCourse(id: string) {
    setCourseId(id)
    // As aulas são do curso: trocar o curso começa a escolha de novo.
    setSelected([])
    setErrors({})
  }

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (readOnly || busy) return
    setFormError(null)
    if (!current) {
      const parsed = parseLessonSetInput({ courseId, ...rawInput() }, 'create')
      if (!parsed.ok) {
        showIssue(parsed.issue)
        return
      }
      setErrors({})
      setBusy('save')
      try {
        const body = await apiSend<{ set: LessonSetView }>(
          '/api/members/lesson-sets',
          'POST',
          parsed.value,
        )
        adopt(body.set)
        toast.success('Rascunho salvo.')
        onCreated(body.set)
        onChanged()
      } catch (error) {
        setFormError(lessonSetErrorMessage(error, 'Não foi possível salvar o conjunto agora.'))
      } finally {
        setBusy(null)
      }
      return
    }
    const next = validateUpdate()
    if (!next) return
    const changes = lessonSetChanges(current, next)
    if (Object.keys(changes).length === 0) {
      toast.info('Nada mudou desde o último salvamento.')
      return
    }
    setBusy('save')
    try {
      const body = await apiSend<{ set: LessonSetView }>(
        `/api/members/lesson-sets/${current.id}`,
        'PATCH',
        changes,
      )
      adopt(body.set)
      toast.success('Mudanças salvas.')
      onChanged()
    } catch (error) {
      setFormError(lessonSetErrorMessage(error, 'Não foi possível salvar as mudanças agora.'))
      if ((error as ApiError).code === 'LESSON_SET_STATE') void refresh(current.id)
    } finally {
      setBusy(null)
    }
  }

  async function changeStatus(action: StateAction) {
    if (!current || readOnly || busy) return
    setFormError(null)
    const next = validateUpdate()
    if (!next) return
    const body = { ...lessonSetChanges(current, next), status: LESSON_SET_ACTION_TARGET[action] }
    setBusy(action)
    try {
      const res = await apiSend<{ set: LessonSetView }>(
        `/api/members/lesson-sets/${current.id}`,
        'PATCH',
        body,
      )
      adopt(res.set)
      toast.success(ACTION_DONE[action])
      onChanged()
    } catch (error) {
      setFormError(lessonSetErrorMessage(error, 'Não foi possível mudar o estado agora.'))
      const code = (error as ApiError).code
      if (code === 'LESSON_SET_STATE' || code === 'LESSON_SET_NOT_FOUND') void refresh(current.id)
    } finally {
      setBusy(null)
    }
  }

  function askDelete() {
    if (!current || readOnly || busy) return
    const target = current
    confirm({
      title: 'Apagar o rascunho?',
      message: `${target.title} sai da lista de conjuntos. Não dá para desfazer.`,
      confirmText: LESSON_SET_ACTION_LABELS.deleteDraft,
      confirmVariant: 'destructive',
      onConfirm: async () => {
        setFormError(null)
        setBusy('deleteDraft')
        try {
          await apiSend<null>(`/api/members/lesson-sets/${target.id}`, 'DELETE')
          toast.success('Rascunho apagado.')
          onChanged()
          onClose()
        } catch (error) {
          setFormError(lessonSetErrorMessage(error, 'Não foi possível apagar o rascunho agora.'))
          if ((error as ApiError).code === 'LESSON_SET_STATE') void refresh(target.id)
        } finally {
          setBusy(null)
        }
      },
    })
  }

  // A prévia das habilidades: só vale para as aulas guardadas (o members lê a marcação delas).
  const skillsKnown = current !== null && sameLessonsAsSaved(current, orderedSelection)
  const meetingsValue = Number(meetings)
  const previewMeetings =
    meetings.trim() !== '' &&
    Number.isInteger(meetingsValue) &&
    meetingsValue >= 1 &&
    meetingsValue <= LESSON_SET_MEETINGS_MAX
      ? meetingsValue
      : null
  const previewSet = current
    ? { lessons: orderedSelection.length, meetings: previewMeetings, skills: current.skills }
    : null

  const heading = current ? current.title : LESSON_SET_ADMIN_TEXTS.newSet
  const fields = LESSON_SET_ADMIN_TEXTS.fields

  return (
    <Card>
      <CardContent className="p-5">
        <form
          ref={formRef}
          noValidate
          onSubmit={save}
          aria-labelledby="conj-form-titulo"
          className="space-y-5"
          data-testid="conjunto-form"
        >
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="conj-form-titulo" className="font-semibold text-lg">
              {heading}
            </h2>
            {current ? (
              <Badge variant={LESSON_SET_STATUS_TONE[current.status]}>
                {LESSON_SET_STATUS_LABELS[current.status]}
              </Badge>
            ) : null}
          </div>

          {current && current.issues.length > 0 ? (
            <div
              role="note"
              data-testid="conjunto-avisos"
              className="rounded-xl bg-warning-tint px-4 py-3 text-[15px] text-warning"
            >
              <ul className="space-y-1">
                {current.issues.map((issue) => (
                  <li key={issue}>{lessonSetIssueText(issue)}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {current && current.status !== 'rascunho' ? (
            <p className="text-muted-foreground text-sm" data-testid="conjunto-nota">
              {LESSON_SET_EDIT_NOTE}
            </p>
          ) : null}

          <fieldset disabled={readOnly || busy !== null} className="space-y-5">
            <Field
              label={fields.course}
              htmlFor="conj-curso"
              error={errors.course}
              hint={current ? 'O curso não muda depois de criar o conjunto.' : undefined}
            >
              <Select
                id="conj-curso"
                value={courseId}
                disabled={current !== null || courses === null}
                onChange={(e) => changeCourse(e.target.value)}
              >
                {current ? (
                  <option value={current.course.id}>{current.course.title}</option>
                ) : (
                  <>
                    <option value="">Escolha um curso</option>
                    {(courses ?? []).map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.status === 'draft' ? `${course.title} (rascunho)` : course.title}
                      </option>
                    ))}
                  </>
                )}
              </Select>
            </Field>

            <fieldset
              className="space-y-2"
              aria-describedby={errors.lessons ? 'conj-aulas-erro' : 'conj-aulas-dica'}
            >
              <legend className="font-medium text-sm">{fields.lessons}</legend>
              <p id="conj-aulas-dica" className="text-muted-foreground text-xs">
                Marque de 1 a {LESSON_SET_MAX_LESSONS} aulas. Elas entram no conjunto na ordem do
                curso.
              </p>
              {coursesFailed && !current ? (
                <LoadError what="os cursos" onRetry={onRetryCourses} />
              ) : courses === null && !current ? (
                <div className="flex justify-center p-4">
                  <Spinner />
                </div>
              ) : courseId === '' ? (
                <p className="text-muted-foreground text-sm">Escolha o curso para ver as aulas.</p>
              ) : rows.length === 0 ? (
                <p className="text-muted-foreground text-sm">Este curso ainda não tem aulas.</p>
              ) : (
                <ul className="grid gap-x-6 gap-y-1.5 md:grid-cols-2" data-testid="conjunto-aulas">
                  {rows.map((lesson) => {
                    const checked = orderedSelection.includes(lesson.id)
                    return (
                      <li key={lesson.id}>
                        <label
                          className={
                            lesson.available
                              ? 'inline-flex items-start gap-2 text-sm'
                              : 'inline-flex items-start gap-2 text-muted-foreground text-sm'
                          }
                        >
                          <input
                            type="checkbox"
                            className="mt-0.5 size-4"
                            checked={checked}
                            disabled={!checked && full}
                            onChange={(e) => toggleLesson(lesson.id, e.target.checked)}
                          />
                          {lessonSetLessonLabel(lesson)}
                        </label>
                      </li>
                    )
                  })}
                </ul>
              )}
              {errors.lessons ? (
                <p id="conj-aulas-erro" role="alert" className="text-destructive text-xs">
                  {errors.lessons}
                </p>
              ) : null}
            </fieldset>

            <div className="space-y-1.5">
              <Field
                label={fields.title}
                htmlFor="conj-nome"
                error={errors.title}
                hint="Sugerido pelo curso e pelos números das aulas. Dá para mudar."
              >
                <Input
                  id="conj-nome"
                  value={shownTitle}
                  maxLength={LESSON_SET_TITLE_MAX}
                  onChange={(e) => {
                    setTitle(e.target.value)
                    setTitleDirty(true)
                  }}
                />
              </Field>
              {titleDirty && suggested && shownTitle !== suggested ? (
                <Button
                  type="button"
                  size="xs"
                  variant="link"
                  className="px-0"
                  onClick={() => setTitleDirty(false)}
                >
                  Usar o nome sugerido: {suggested}
                </Button>
              ) : null}
            </div>

            <Field
              label={fields.description}
              htmlFor="conj-descricao"
              error={errors.description}
              hint={`Até ${LESSON_SET_DESCRIPTION_MAX} caracteres.`}
            >
              <Textarea
                id="conj-descricao"
                value={description}
                rows={2}
                maxLength={LESSON_SET_DESCRIPTION_MAX}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Field>

            <Field
              label={fields.meetings}
              htmlFor="conj-encontros"
              error={errors.meetings}
              hint={`De 1 a ${LESSON_SET_MEETINGS_MAX}. Entra no resumo que a escola lê.`}
            >
              <Input
                id="conj-encontros"
                type="number"
                inputMode="numeric"
                min={1}
                max={LESSON_SET_MEETINGS_MAX}
                step={1}
                value={meetings}
                onChange={(e) => setMeetings(e.target.value)}
                className="w-32"
              />
            </Field>
          </fieldset>

          <section aria-labelledby="conj-habilidades" className="space-y-2 rounded-xl border p-4">
            <h3 id="conj-habilidades" className="font-medium text-sm">
              O que o conjunto pratica
            </h3>
            {skillsKnown && previewSet ? (
              <dl className="space-y-1 text-sm" data-testid="conjunto-previa">
                <div>
                  <dt className="inline font-medium">Na escola: </dt>
                  <dd className="inline">{lessonSetSummary(previewSet, 'turma')}</dd>
                </div>
                <div>
                  <dt className="inline font-medium">Na clínica e no projeto: </dt>
                  <dd className="inline">{lessonSetSummary(previewSet, 'familia')}</dd>
                </div>
              </dl>
            ) : (
              <p className="text-muted-foreground text-sm" data-testid="conjunto-previa-depois">
                As habilidades saem da marcação das aulas, nas partes e nos objetivos. Elas aparecem
                aqui depois de salvar.
              </p>
            )}
          </section>

          {formError ? (
            <p
              role="alert"
              className="rounded-xl bg-destructive/10 px-4 py-3 text-destructive text-sm"
            >
              {formError}
            </p>
          ) : null}

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {canWrite ? (
                <>
                  <Button
                    type="submit"
                    disabled={busy !== null || (current !== null && !pendingChanges)}
                    aria-busy={busy === 'save' || undefined}
                  >
                    {busy === 'save' ? <Spinner /> : null}
                    {current ? 'Salvar as mudanças' : 'Salvar o rascunho'}
                  </Button>
                  {current
                    ? lessonSetActions(current.status).map((action) =>
                        action === 'deleteDraft' ? (
                          <Button
                            key={action}
                            type="button"
                            variant="destructive"
                            disabled={busy !== null}
                            onClick={askDelete}
                          >
                            {LESSON_SET_ACTION_LABELS[action]}
                          </Button>
                        ) : (
                          <Button
                            key={action}
                            type="button"
                            variant="outline"
                            disabled={busy !== null}
                            aria-busy={busy === action || undefined}
                            onClick={() => void changeStatus(action)}
                          >
                            {busy === action ? <Spinner /> : null}
                            {LESSON_SET_ACTION_LABELS[action]}
                          </Button>
                        ),
                      )
                    : null}
                </>
              ) : null}
              <Button type="button" variant="ghost" disabled={busy !== null} onClick={onClose}>
                Fechar
              </Button>
            </div>
            {canWrite && current && pendingChanges ? (
              <p className="text-muted-foreground text-xs" data-testid="conjunto-pendente">
                Há mudanças ainda não salvas. Elas vão junto se você publicar, arquivar ou voltar a
                usar.
              </p>
            ) : null}
          </div>
        </form>
        {confirmDialog}
      </CardContent>
    </Card>
  )
}
