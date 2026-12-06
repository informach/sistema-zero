'use client'

import {
  SCHOOL_EDUCATOR_LABEL_NAMES,
  SCHOOL_EDUCATOR_LABELS,
  SCHOOL_WORKSHOP_ACTION_LABELS,
  SCHOOL_WORKSHOP_ACTIONS,
  SCHOOL_WORKSHOP_FORMAT_LABELS,
  type SchoolWorkshopCourseView,
  type SchoolWorkshopFormat,
} from '@sistemazero/core/institutions'
import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'
import { escolaFetch, resultMessage } from '@/lib/escola-api'
import { saoPauloDay } from '@/lib/escola-format'
import { buildEncounters } from '@/lib/school-workshops-view'

type Message = { tone: 'ok' | 'error'; text: string } | null

function Alert({ message }: { message: Message }) {
  if (!message) return null
  return (
    <p
      className="escola-alert"
      data-tone={message.tone}
      role={message.tone === 'error' ? 'alert' : 'status'}
    >
      {message.text}
    </p>
  )
}

/** Um botão que chama o BFF e relê a página; a recusa do serviço aparece ao lado. */
function ActionButton({
  label,
  path,
  body,
  fallback,
  confirmText,
}: {
  label: string
  path: string
  body?: unknown
  fallback: string
  confirmText?: string
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [message, setMessage] = useState<Message>(null)
  async function run() {
    setLoading(true)
    setMessage(null)
    const result = await escolaFetch(path, body === undefined ? {} : { body })
    setLoading(false)
    setConfirming(false)
    if (!result.ok) return setMessage({ tone: 'error', text: resultMessage(result, fallback) })
    router.refresh()
  }
  return (
    <div className="escola-actions">
      {confirmText && confirming ? (
        <>
          <span className="escola-sm">{confirmText}</span>
          <button type="button" className="escola-btn2" disabled={loading} onClick={run}>
            Confirmar
          </button>
          <button type="button" className="escola-btn2" onClick={() => setConfirming(false)}>
            Manter
          </button>
        </>
      ) : (
        <button
          type="button"
          className="escola-btn2"
          disabled={loading}
          onClick={() => (confirmText ? setConfirming(true) : void run())}
        >
          {label}
        </button>
      )}
      <Alert message={message} />
    </div>
  )
}

export function RevokeDelegation({ id, name }: { id: string; name: string }) {
  return (
    <ActionButton
      label="Revogar"
      path={`/api/escola/oficinas/delegacoes/${id}/revogar`}
      fallback="Não foi possível revogar agora. Tente de novo."
      confirmText={`${name || 'Esta pessoa'} deixa de conduzir na hora.`}
    />
  )
}

export function OfferingArchive({ id, version }: { id: string; version: number }) {
  return (
    <ActionButton
      label="Arquivar"
      path={`/api/escola/oficinas/ofertas/${id}/arquivar`}
      body={{ version }}
      fallback="Não foi possível arquivar agora. Tente de novo."
      confirmText="A oficina sai da lista; as agendas feitas continuam."
    />
  )
}

export function ScheduleActions({
  id,
  version,
  retry,
}: {
  id: string
  version: number
  retry: boolean
}) {
  return (
    <div className="escola-actions">
      {retry ? (
        <ActionButton
          label="Tentar de novo"
          path={`/api/escola/oficinas/agendas/${id}/sincronizar`}
          fallback="Não foi possível montar a turma agora. Tente de novo em instantes."
        />
      ) : null}
      <ActionButton
        label="Cancelar"
        path={`/api/escola/oficinas/agendas/${id}/cancelar`}
        body={{ version }}
        fallback="Não foi possível cancelar agora. Tente de novo."
        confirmText="A oficina é cancelada e os alunos saem da turma."
      />
    </div>
  )
}

function toggle<T>(list: readonly T[], value: T, on: boolean): T[] {
  return on
    ? [...list.filter((item) => item !== value), value]
    : list.filter((item) => item !== value)
}

/** Conceder a delegação: a pessoa, o rótulo, as ações, as turmas, os formatos e o período. */
export function DelegationForm({
  people,
  classes,
  formats,
}: {
  people: { userId: string; name: string }[]
  classes: { id: string; name: string }[]
  formats: readonly SchoolWorkshopFormat[]
}) {
  const router = useRouter()
  const base = useId()
  const [userId, setUserId] = useState(people[0]?.userId ?? '')
  const [label, setLabel] = useState<string>('professor')
  const [actions, setActions] = useState<string[]>(['conduct', 'assist'])
  const [allClasses, setAllClasses] = useState(true)
  const [classIds, setClassIds] = useState<string[]>([])
  const [chosenFormats, setChosenFormats] = useState<string[]>(formats.slice(0, 1))
  const [startsOn, setStartsOn] = useState(saoPauloDay(new Date()))
  const [endsOn, setEndsOn] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<Message>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setLoading(true)
    setMessage(null)
    const result = await escolaFetch('/api/escola/oficinas/delegacoes', {
      body: {
        userId,
        label,
        actions: SCHOOL_WORKSHOP_ACTIONS.filter((action) => actions.includes(action)),
        allClasses,
        classIds: allClasses ? [] : classIds,
        formats: chosenFormats,
        startsOn,
        endsOn: endsOn || null,
      },
    })
    setLoading(false)
    if (!result.ok)
      return setMessage({
        tone: 'error',
        text: resultMessage(result, 'Não foi possível conceder agora. Tente de novo.'),
      })
    setMessage({ tone: 'ok', text: 'Delegação concedida.' })
    router.refresh()
  }

  if (people.length === 0)
    return <p className="escola-sub">Convide a pessoa em Equipe antes de dar a delegação.</p>
  return (
    <form className="escola-form" onSubmit={submit} noValidate aria-label="Conceder delegação">
      <h3>Conceder delegação</h3>
      <div className="escola-field">
        <label htmlFor={`${base}-pessoa`}>Pessoa</label>
        <select
          id={`${base}-pessoa`}
          className="escola-input"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
        >
          {people.map((person) => (
            <option key={person.userId} value={person.userId}>
              {person.name}
            </option>
          ))}
        </select>
      </div>
      <div className="escola-field">
        <label htmlFor={`${base}-rotulo`}>Como ela aparece</label>
        <select
          id={`${base}-rotulo`}
          className="escola-input"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        >
          {SCHOOL_EDUCATOR_LABELS.map((item) => (
            <option key={item} value={item}>
              {SCHOOL_EDUCATOR_LABEL_NAMES[item]}
            </option>
          ))}
        </select>
      </div>
      <fieldset className="escola-field">
        <legend>O que ela pode fazer</legend>
        {SCHOOL_WORKSHOP_ACTIONS.map((action) => (
          <label key={action} className="escola-check">
            <input
              type="checkbox"
              checked={actions.includes(action)}
              onChange={(e) => setActions((list) => toggle(list, action, e.target.checked))}
            />
            {SCHOOL_WORKSHOP_ACTION_LABELS[action]}
          </label>
        ))}
      </fieldset>
      <fieldset className="escola-field">
        <legend>Formatos</legend>
        {formats.map((format) => (
          <label key={format} className="escola-check">
            <input
              type="checkbox"
              checked={chosenFormats.includes(format)}
              onChange={(e) => setChosenFormats((list) => toggle(list, format, e.target.checked))}
            />
            {SCHOOL_WORKSHOP_FORMAT_LABELS[format]}
          </label>
        ))}
      </fieldset>
      <fieldset className="escola-field">
        <legend>Turmas</legend>
        <label className="escola-check">
          <input
            type="checkbox"
            checked={allClasses}
            onChange={(e) => setAllClasses(e.target.checked)}
          />
          Todas as turmas
        </label>
        {allClasses
          ? null
          : classes.map((item) => (
              <label key={item.id} className="escola-check">
                <input
                  type="checkbox"
                  checked={classIds.includes(item.id)}
                  onChange={(e) => setClassIds((list) => toggle(list, item.id, e.target.checked))}
                />
                {item.name}
              </label>
            ))}
      </fieldset>
      <div className="escola-field">
        <label htmlFor={`${base}-inicio`}>Começa em</label>
        <input
          id={`${base}-inicio`}
          className="escola-input"
          type="date"
          value={startsOn}
          onChange={(e) => setStartsOn(e.target.value)}
        />
      </div>
      <div className="escola-field">
        <label htmlFor={`${base}-fim`}>Termina em (opcional)</label>
        <input
          id={`${base}-fim`}
          className="escola-input"
          type="date"
          value={endsOn}
          onChange={(e) => setEndsOn(e.target.value)}
        />
        <span className="escola-hint">Sem data, vale até o fim das oficinas do contrato.</span>
      </div>
      <Alert message={message} />
      <button type="submit" className="escola-btn" data-tone="brand" disabled={loading}>
        Conceder
      </button>
    </form>
  )
}

/** Escolher a oficina: o curso publicado, o formato, o título, as orientações e as aulas. */
export function OfferingForm({ courses }: { courses: SchoolWorkshopCourseView[] }) {
  const router = useRouter()
  const base = useId()
  const [courseId, setCourseId] = useState(courses[0]?.courseId ?? '')
  const course = courses.find((item) => item.courseId === courseId) ?? null
  const [format, setFormat] = useState<string>(course?.formats[0] ?? '')
  const [title, setTitle] = useState('')
  const [logistics, setLogistics] = useState('')
  const [lessonIds, setLessonIds] = useState<string[]>(course?.lessons.map((l) => l.id) ?? [])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<Message>(null)

  function pickCourse(id: string) {
    const next = courses.find((item) => item.courseId === id)
    setCourseId(id)
    setFormat(next?.formats[0] ?? '')
    setLessonIds(next?.lessons.map((l) => l.id) ?? [])
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!course) return
    setLoading(true)
    setMessage(null)
    const result = await escolaFetch('/api/escola/oficinas/ofertas', {
      body: {
        courseId,
        format,
        title: title.trim(),
        logistics: logistics.trim(),
        // Na ordem do curso (a régua recusa fora de ordem).
        lessonIds: course.lessons.map((l) => l.id).filter((id) => lessonIds.includes(id)),
      },
    })
    setLoading(false)
    if (!result.ok)
      return setMessage({
        tone: 'error',
        text: resultMessage(result, 'Não foi possível salvar a oficina. Tente de novo.'),
      })
    setMessage({ tone: 'ok', text: 'Oficina escolhida.' })
    setTitle('')
    setLogistics('')
    router.refresh()
  }

  if (courses.length === 0)
    return (
      <p className="escola-sub">Ainda não há curso ao vivo disponível nos formatos do contrato.</p>
    )
  return (
    <form className="escola-form" onSubmit={submit} noValidate aria-label="Escolher oficina">
      <h3>Escolher oficina</h3>
      <div className="escola-field">
        <label htmlFor={`${base}-curso`}>Curso</label>
        <select
          id={`${base}-curso`}
          className="escola-input"
          value={courseId}
          onChange={(e) => pickCourse(e.target.value)}
        >
          {courses.map((item) => (
            <option key={item.courseId} value={item.courseId}>
              {item.title}
            </option>
          ))}
        </select>
      </div>
      <div className="escola-field">
        <label htmlFor={`${base}-formato`}>Formato</label>
        <select
          id={`${base}-formato`}
          className="escola-input"
          value={format}
          onChange={(e) => setFormat(e.target.value)}
        >
          {(course?.formats ?? []).map((item) => (
            <option key={item} value={item}>
              {SCHOOL_WORKSHOP_FORMAT_LABELS[item]}
            </option>
          ))}
        </select>
        {course?.onsiteIssue ? <span className="escola-hint">{course.onsiteIssue}</span> : null}
      </div>
      <div className="escola-field">
        <label htmlFor={`${base}-titulo`}>Título</label>
        <input
          id={`${base}-titulo`}
          className="escola-input"
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <div className="escola-field">
        <label htmlFor={`${base}-orientacoes`}>Orientações (sala, materiais, combinados)</label>
        <textarea
          id={`${base}-orientacoes`}
          className="escola-input"
          value={logistics}
          maxLength={1000}
          onChange={(e) => setLogistics(e.target.value)}
        />
      </div>
      <fieldset className="escola-field">
        <legend>Aulas da oficina</legend>
        {(course?.lessons ?? []).map((lesson) => (
          <label key={lesson.id} className="escola-check">
            <input
              type="checkbox"
              checked={lessonIds.includes(lesson.id)}
              onChange={(e) => setLessonIds((list) => toggle(list, lesson.id, e.target.checked))}
            />
            {lesson.title}
          </label>
        ))}
      </fieldset>
      <Alert message={message} />
      <button type="submit" className="escola-btn" data-tone="brand" disabled={loading}>
        Salvar oficina
      </button>
    </form>
  )
}

/** Agendar: a oficina, a turma, quem conduz e um dia por aula, no mesmo horário. */
export function ScheduleForm({
  offerings,
  classes,
  conductors,
}: {
  offerings: {
    id: string
    version: number
    title: string
    /** E-8: só a oficina online pode pedir a gravação. */
    online: boolean
    lessons: { id: string; title: string }[]
  }[]
  classes: { id: string; name: string }[]
  conductors: { userId: string; name: string }[]
}) {
  const router = useRouter()
  const base = useId()
  const [recording, setRecording] = useState('')
  const [offeringId, setOfferingId] = useState(offerings[0]?.id ?? '')
  const offering = offerings.find((item) => item.id === offeringId) ?? null
  const [classId, setClassId] = useState(classes[0]?.id ?? '')
  const [who, setWho] = useState<string[]>(conductors[0] ? [conductors[0].userId] : [])
  const [days, setDays] = useState<string[]>([])
  const [time, setTime] = useState('14:00')
  const [duration, setDuration] = useState('60')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<Message>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!offering) return
    const encounters = buildEncounters(
      offering.lessons.map((lesson) => lesson.id),
      offering.lessons.map((_, index) => days[index] ?? ''),
      time,
      Number(duration),
    )
    if (!encounters)
      return setMessage({
        tone: 'error',
        text: 'Escolha um dia para cada aula, o horário e a duração.',
      })
    setLoading(true)
    setMessage(null)
    const result = await escolaFetch<{
      schedule?: { materialization?: { state?: string; reason?: string | null } | null }
    }>('/api/escola/oficinas/agendas', {
      body: {
        offeringId,
        offeringVersion: offering.version,
        classId,
        conductorUserIds: who,
        encounters,
        ...(offering.online && recording ? { recordingRetentionDays: Number(recording) } : {}),
      },
    })
    setLoading(false)
    if (!result.ok)
      return setMessage({
        tone: 'error',
        text: resultMessage(result, 'Não foi possível agendar agora. Tente de novo.'),
      })
    const materialization = result.body?.schedule?.materialization
    setMessage(
      materialization?.state === 'refused'
        ? { tone: 'error', text: materialization.reason ?? 'A turma não pôde ser montada.' }
        : { tone: 'ok', text: 'Oficina agendada.' },
    )
    router.refresh()
  }

  return (
    <form className="escola-form" onSubmit={submit} noValidate aria-label="Agendar oficina">
      <h3>Agendar oficina</h3>
      <div className="escola-field">
        <label htmlFor={`${base}-oficina`}>Oficina</label>
        <select
          id={`${base}-oficina`}
          className="escola-input"
          value={offeringId}
          onChange={(e) => {
            setOfferingId(e.target.value)
            setDays([])
          }}
        >
          {offerings.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </div>
      <div className="escola-field">
        <label htmlFor={`${base}-turma`}>Turma</label>
        <select
          id={`${base}-turma`}
          className="escola-input"
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
        >
          {classes.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </div>
      <fieldset className="escola-field">
        <legend>Quem conduz</legend>
        {conductors.length === 0 ? (
          <span className="escola-hint">Dê a delegação de conduzir a alguém da equipe antes.</span>
        ) : (
          conductors.map((person) => (
            <label key={person.userId} className="escola-check">
              <input
                type="checkbox"
                checked={who.includes(person.userId)}
                onChange={(e) => setWho((list) => toggle(list, person.userId, e.target.checked))}
              />
              {person.name}
            </label>
          ))
        )}
      </fieldset>
      {(offering?.lessons ?? []).map((lesson, index) => (
        <div key={lesson.id} className="escola-field">
          <label htmlFor={`${base}-dia-${index}`}>{`Dia de “${lesson.title}”`}</label>
          <input
            id={`${base}-dia-${index}`}
            className="escola-input"
            type="date"
            value={days[index] ?? ''}
            onChange={(e) =>
              setDays((list) => {
                const next = [...list]
                next[index] = e.target.value
                return next
              })
            }
          />
        </div>
      ))}
      <div className="escola-field">
        <label htmlFor={`${base}-hora`}>Horário</label>
        <input
          id={`${base}-hora`}
          className="escola-input"
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
        />
      </div>
      <div className="escola-field">
        <label htmlFor={`${base}-duracao`}>Duração (minutos)</label>
        <input
          id={`${base}-duracao`}
          className="escola-input"
          type="number"
          min={10}
          max={240}
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
        />
      </div>
      {offering?.online ? (
        <div className="escola-field">
          <label htmlFor={`${base}-gravacao`}>Gravação dos encontros</label>
          <select
            id={`${base}-gravacao`}
            className="escola-input"
            value={recording}
            onChange={(e) => setRecording(e.target.value)}
          >
            <option value="">Não gravar</option>
            <option value="7">Gravar e deixar 7 dias para a turma rever</option>
            <option value="14">Gravar e deixar 14 dias para a turma rever</option>
            <option value="30">Gravar e deixar 30 dias para a turma rever</option>
          </select>
          <p className="escola-sm escola-sub">
            Cada família autoriza no Sistema Zero Família. Sem a autorização de todas, a turma não é
            gravada.
          </p>
        </div>
      ) : null}
      <Alert message={message} />
      <button type="submit" className="escola-btn" data-tone="brand" disabled={loading}>
        Agendar
      </button>
    </form>
  )
}
