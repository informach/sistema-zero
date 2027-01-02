'use client'
import {
  checkTools,
  defaultTitle,
  infoNames,
  infos,
  readyActivities,
  releaseView,
  type Source,
  type Tool,
  type ToolConfig,
  tools,
} from '@sistemazero/core/course-tools'
import type { LessonDraft, LessonDraftDocument } from '@sistemazero/core/learning'
import { ToolArt, ToolCards } from '@sistemazero/ui/course-tools'
import { ArrowDown, ArrowUp, Check, GripVertical, Minus, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { LoadError } from '@/components/admin/empty-state'
import { apiGet, apiSend } from '@/lib/api'
import type { CourseTreeView, LessonBlockContent } from '@/lib/types'

type Doc = LessonDraftDocument<LessonBlockContent>
export function sources(doc: Doc, lesson: number, href: string): Source[] {
  return doc.blocks.flatMap(({ id, content: c }) =>
    c.kind === 'interactive'
      ? [
          {
            lesson,
            optional:
              !c.required && !doc.sections?.some((s) => s.completion?.blockIds.includes(id)),
            href,
            title: c.title,
            collects: c.collects,
            readyId: c.activity.type === 'platform' ? c.activity.readyId : undefined,
          },
        ]
      : [],
  )
}
async function readSources(
  course: CourseTreeView,
  signal: AbortSignal,
  local?: { id: string; doc: Doc },
) {
  const lessons = course.modules.flatMap((m) => m.lessons)
  const all: Source[] = []
  for (let i = 0; i < lessons.length && !signal.aborted; i += 3) {
    const batch = await Promise.all(
      lessons.slice(i, i + 3).map(async (l, j) => {
        const doc =
          l.id === local?.id
            ? local.doc
            : (
                await apiGet<LessonDraft<LessonBlockContent>>(
                  '/api/members/lessons/' + l.id + '/draft',
                )
              ).document
        return sources(doc, i + j + 1, '/admin/membros/cursos/' + course.id + '/aulas/' + l.id)
      }),
    )
    all.push(...batch.flat())
  }
  return all
}
function review(course: CourseTreeView, config: ToolConfig, rows: Source[], catalog = tools) {
  const lessons = course.modules.flatMap((m) => m.lessons)
  const when: Record<string, number> = {}
  const unavailable: Record<string, string> = {}
  for (const id of config.enabled) {
    const chosen = config.release[id]
    const index = lessons.findIndex((l) => l.id === chosen)
    if (chosen === null) when[id] = 0
    else if (chosen) {
      if (index >= 0) when[id] = index + 1
      if (!lessons[index]?.isPublished)
        unavailable[id] =
          'A aula que libera “' +
          catalog.find((t) => t.id === id)?.title +
          '” ' +
          (index < 0 ? 'foi arquivada' : 'não está publicada') +
          '. A ferramenta fica aberta desde o começo do curso.'
    }
  }
  const result = checkTools(config.enabled, rows, catalog, readyActivities, when)
  return {
    ...result,
    lessons,
    unavailable,
    warnings: [...Object.values(unavailable), ...result.warnings],
  }
}
const empty: ToolConfig = { title: defaultTitle, enabled: [], release: {} }
export function ReviewTools({ courseId, id, doc }: { courseId: string; id: string; doc: Doc }) {
  const [warnings, set] = useState<string[]>([])
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      const course = await apiGet<CourseTreeView>('/api/members/courses/' + courseId)
      if (!course.courseTools?.enabled.length && !readyActivities.length) return
      const rows = await readSources(course, controller.signal, { id, doc })
      if (!controller.signal.aborted)
        set(review(course, course.courseTools ?? empty, rows).warnings)
    }
    void load().catch(() => {
      if (!controller.signal.aborted)
        set(['Não foi possível conferir as ferramentas. Você pode continuar.'])
    })
    return () => controller.abort()
  }, [courseId, id, doc])
  return (
    <>
      {warnings.map((text) => (
        <p
          key={text}
          className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200"
        >
          {text}
        </p>
      ))}
    </>
  )
}
function Changes({ id }: { id: string }) {
  const [stats, show] = useState<Record<string, number[]>>()
  const [failed, fail] = useState(false)
  useEffect(() => {
    let current = true
    apiGet<{ reflection?: Record<string, number[]> }>('/api/members/analytics/courses/' + id)
      .then((result) => {
        if (current) show(result.reflection ?? {})
      })
      .catch(() => {
        if (current) fail(true)
      })
    return () => {
      current = false
    }
  }, [id])
  const questions = [
    {
      id: 'belief',
      title: 'Como a pessoa enxerga as telas',
      labels: ['Atrapalham', 'Diversão', 'Não sei como usar', 'Sei como usar'],
    },
    {
      id: 'recognize',
      title: 'Reconhece o que o filho exercita',
      labels: ['Ainda não', 'Desconfia', 'Dá um exemplo'],
    },
    {
      id: 'times',
      title: 'Quantas vezes ajudou na semana',
      labels: ['Nenhuma', 'Uma', 'Duas ou três', 'Quase todo dia'],
    },
  ]
  return (
    <section className="col-span-full rounded-3xl border bg-card p-6">
      <h2 className="text-lg font-bold">O que mudou para quem fez o curso</h2>
      {failed ? (
        <p role="alert">Não foi possível consultar os números.</p>
      ) : !stats ? (
        <p>Consultando…</p>
      ) : !Object.keys(stats).length ? (
        <p>Ainda há poucas respostas.</p>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {questions.map((q) => (
            <div className="rounded-2xl border p-4" key={q.id}>
              <h3 className="font-bold">{q.title}</h3>
              {['start', q.id === 'times' ? 'week' : 'end'].map((phase) => {
                const data = stats[phase + '.' + q.id]
                return (
                  <div key={phase} className="mt-3 text-sm">
                    <b>
                      {phase === 'start'
                        ? 'No começo'
                        : phase === 'week'
                          ? 'Depois de sete dias'
                          : 'No fim'}
                    </b>
                    {data ? (
                      q.labels.map((label, i) => (
                        <div key={label} className="flex justify-between gap-2 py-1">
                          <span>{label}</span>
                          <strong>{data[i] ?? 0}</strong>
                        </div>
                      ))
                    ) : (
                      <p>Ainda há poucas respostas.</p>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
export function ToolsTab({
  course,
  canWrite,
  reload,
  catalog = tools,
}: {
  course: CourseTreeView
  canWrite: boolean
  reload: () => Promise<void>
  catalog?: readonly Tool[]
}) {
  const [config, set] = useState<ToolConfig>(course.courseTools ?? empty)
  const [order, sort] = useState(() => [
    ...config.enabled,
    ...catalog.map((t) => t.id).filter((id) => !config.enabled.includes(id)),
  ])
  const [attempt, retry] = useState(0)
  const [rows, show] = useState<Source[] | null>(null)
  const [failed, fail] = useState(false)
  const [busy, wait] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    fail(false)
    void readSources(course, controller.signal)
      .then((r) => {
        if (!controller.signal.aborted) show(r)
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true)
      })
    return () => controller.abort()
  }, [course, attempt])
  const list = order.flatMap((id) => catalog.filter((t) => t.id === id))
  const report = review(course, config, rows ?? [], catalog)
  const { lessons } = report
  const [submitted, submit] = useState(false)
  const [previewCount, setPreviewCount] = useState<number>()
  function toggle(t: Tool) {
    const enabled = config.enabled.includes(t.id)
    const release = { ...config.release }
    if (!enabled && !Object.hasOwn(release, t.id)) {
      const from = checkTools([t.id], rows ?? [], catalog).checks[0]?.from
      const suggested = from && lessons[from - 1]
      if (suggested) release[t.id] = suggested.id
    }
    set({
      ...config,
      release,
      enabled: enabled ? config.enabled.filter((id) => id !== t.id) : [...config.enabled, t.id],
    })
  }
  const completedCount = Math.min(
    previewCount ?? Math.min(6, Math.floor(lessons.length / 2)),
    lessons.length,
  )
  const sample = releaseView(
    config,
    lessons,
    new Set(lessons.slice(0, completedCount).map((l) => l.id)),
    [],
    course.sequentialLock,
    null,
  )
  const active = list.filter((t) => config.enabled.includes(t.id))
  function move(id: string, pos: number) {
    if (!canWrite || !order.includes(id) || pos < 0 || pos >= order.length) return
    const copy = order.filter((x) => x !== id)
    copy.splice(pos, 0, id)
    sort(copy)
  }
  async function save() {
    submit(true)
    const missing = active.find((t) => config.release[t.id] === undefined)
    if (missing) {
      document.getElementById('release-' + missing.id)?.focus()
      return
    }
    wait(true)
    try {
      const { slug, title, subtitle, description, status, coverImageUrl, salesPageUrl, version } =
        course
      await apiSend('/api/members/courses/' + course.id, 'PATCH', {
        slug,
        title,
        subtitle,
        description,
        status,
        coverImageUrl,
        salesPageUrl,
        version,
        courseTools: {
          title: config.title.trim(),
          enabled: active.map((t) => t.id),
          release: Object.fromEntries(active.map((t) => [t.id, config.release[t.id]])),
        },
      })
      toast.success('Ferramentas salvas.')
      await reload()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível salvar.')
    } finally {
      wait(false)
    }
  }
  if (failed) return <LoadError what="as atividades" onRetry={() => retry(attempt + 1)} />
  if (!rows) return <p role="status">Conferindo as atividades…</p>
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      {rows.some((x) => x.readyId === 'antes-de-comecar' || x.readyId === 'antes-de-ir') && (
        <Changes id={course.id} />
      )}
      <fieldset
        disabled={!canWrite || busy}
        className="min-w-0 rounded-3xl border bg-card p-6 text-sm"
      >
        <h2 className="text-lg font-bold">Ferramentas do curso</h2>
        <p className="text-muted-foreground">
          Ligue as que este curso usa e escolha a aula que libera cada uma. Elas ficam na página do
          curso, acima das aulas. Arraste para mudar a ordem.
        </p>
        <label className="mt-5 block font-semibold">
          Título na página do curso
          <input
            maxLength={100}
            className="my-2 block w-full rounded-xl border bg-background px-3 py-2 font-normal"
            value={config.title}
            onChange={(e) => set({ ...config, title: e.target.value })}
          />
        </label>
        <p className="mb-4 text-xs text-muted-foreground">
          Quando a pessoa já cadastrou o filho, sai com o nome dele: “
          {config.title.replace('do seu filho', 'do Theo')}”.
        </p>
        <ul className="divide-y">
          {list.map((t, i) => {
            const result = report.checks.find((x) => x.tool === t)
            const n = (result?.missing.length ?? 0) + (result?.late.length ?? 0)
            const chosen = config.release[t.id]
            return (
              <li
                key={t.id}
                className="py-5"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => move(e.dataTransfer.getData('text/plain'), i)}
              >
                <div className="flex items-start gap-3">
                  <div className="flex flex-col">
                    <button
                      type="button"
                      draggable={canWrite}
                      className="cursor-grab py-2"
                      aria-label={'Mover ' + t.title}
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', t.id)}
                      onKeyDown={(e) => {
                        if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
                          e.preventDefault()
                          move(t.id, i + (e.key === 'ArrowUp' ? -1 : 1))
                        }
                      }}
                    >
                      <GripVertical size={17} />
                    </button>
                    {list.length > 1 && (
                      <>
                        <button
                          type="button"
                          aria-label={'Subir ' + t.title}
                          disabled={!i}
                          onClick={() => move(t.id, i - 1)}
                        >
                          <ArrowUp size={16} />
                        </button>
                        <button
                          type="button"
                          aria-label={'Descer ' + t.title}
                          disabled={i === list.length - 1}
                          onClick={() => move(t.id, i + 1)}
                        >
                          <ArrowDown size={16} />
                        </button>
                      </>
                    )}
                  </div>
                  <ToolArt art={t.art} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap justify-between gap-2">
                      <strong>{t.title}</strong>
                      <label className="flex items-center gap-2">
                        {result ? 'Ligada' : 'Desligada'}
                        <input
                          type="checkbox"
                          role="switch"
                          aria-checked={!!result}
                          aria-label={t.title}
                          className="h-5 w-10 cursor-pointer appearance-none rounded-full bg-muted-foreground/40 p-0.5 before:block before:size-4 before:rounded-full before:bg-white checked:bg-primary checked:before:translate-x-5"
                          checked={!!result}
                          onChange={() => toggle(t)}
                        />
                      </label>
                    </div>
                    <p>{t.description}</p>
                    <p className="text-xs text-muted-foreground">{t.audience}</p>
                    {result && (
                      <>
                        <label className="mt-3 flex flex-wrap items-center gap-3 font-bold">
                          Libera ao concluir
                          <select
                            id={'release-' + t.id}
                            className="min-w-0 flex-1 basis-52 rounded-xl border bg-background px-3 py-2 font-medium"
                            required
                            aria-invalid={submitted && chosen === undefined}
                            value={chosen === null ? 'start' : (chosen ?? '')}
                            onChange={(e) =>
                              set({
                                ...config,
                                release: {
                                  ...config.release,
                                  [t.id]: e.target.value === 'start' ? null : e.target.value,
                                },
                              })
                            }
                          >
                            {chosen === undefined && (
                              <option disabled value="">
                                Escolha uma aula
                              </option>
                            )}
                            <option value="start">Desde o começo do curso</option>
                            {lessons.map((l, i) => (
                              <option key={l.id} value={l.id}>
                                Aula {i + 1} · {l.title}
                              </option>
                            ))}
                            {chosen && !lessons.some((l) => l.id === chosen) && (
                              <option value={chosen}>Aula arquivada</option>
                            )}
                          </select>
                        </label>
                        {submitted && chosen === undefined && (
                          <p role="alert" className="mt-2 text-destructive">
                            Escolha uma aula ou “Desde o começo do curso”.
                          </p>
                        )}
                        {report.unavailable[t.id] && (
                          <p
                            role="status"
                            className="mt-2 rounded-xl border border-warning/30 bg-warning/10 p-3"
                          >
                            {report.unavailable[t.id]}
                          </p>
                        )}
                      </>
                    )}
                    {result ? (
                      <div
                        className={
                          'mt-3 rounded-2xl p-4 ' +
                          (n
                            ? 'bg-amber-50 dark:bg-amber-950'
                            : 'bg-emerald-50 dark:bg-emerald-950')
                        }
                      >
                        <strong
                          className={
                            'flex items-center gap-2 ' +
                            (n
                              ? 'text-amber-900 dark:text-amber-200'
                              : 'text-emerald-900 dark:text-emerald-200')
                          }
                        >
                          {n ? <TriangleAlert size={16} /> : <Check size={16} />}
                          {result.summary}
                        </strong>
                        <div className="mt-3 grid gap-3 md:grid-cols-2">
                          {t.requires.map((k) => (
                            <div key={k} className="grid grid-cols-[16px_minmax(0,1fr)] gap-x-2">
                              {report.byInfo.get(k)?.length && !result.late.includes(k) ? (
                                <Check
                                  aria-hidden
                                  size={16}
                                  className="mt-0.5 text-emerald-700 dark:text-emerald-300"
                                />
                              ) : (
                                <TriangleAlert
                                  aria-hidden
                                  size={16}
                                  className="mt-0.5 text-amber-700 dark:text-amber-300"
                                />
                              )}
                              <div>
                                {infoNames[k]}
                                {report.byInfo.get(k)?.length ? (
                                  report.byInfo.get(k)?.map((source) => (
                                    <a
                                      key={source.href + source.title}
                                      className="block text-xs text-primary"
                                      href={source.href}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                    >
                                      Aula {source.lesson} · {source.title}
                                      {source.optional ? ' · opcional' : ''}
                                    </a>
                                  ))
                                ) : (
                                  <small className="block">
                                    Nenhuma atividade deste curso recolhe
                                  </small>
                                )}
                                {result.late.includes(k) && (
                                  <small className="block">Só depois de a ferramenta abrir</small>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="mt-3 rounded-xl bg-muted p-3">
                        <b>Precisa de: </b>
                        {t.requires.map((k) => infoNames[k].toLowerCase()).join('; ')}.
                      </p>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
        <div className="flex flex-wrap items-center gap-3 border-t pt-4">
          <button
            type="button"
            className="rounded-full bg-primary px-4 py-2 font-bold text-primary-foreground disabled:opacity-50"
            disabled={!config.title.trim()}
            onClick={save}
          >
            Salvar ferramentas
          </button>
          Vale na página do curso assim que você salvar.
        </div>
      </fieldset>
      <aside className="space-y-4 text-sm">
        {report.warnings.length > 0 && (
          <div className="space-y-3 rounded-3xl border border-amber-300 bg-amber-50 p-5 dark:bg-amber-950">
            <h3 className="block font-bold">O que fazer com o aviso</h3>
            <p>
              Alguma atividade já pergunta isso? Abra a atividade e marque em “O que esta atividade
              recolhe”.
            </p>
            <p>
              Nenhuma pergunta? Inclua uma atividade, ou deixe assim: a própria ferramenta pergunta
              antes de começar.
            </p>
            <p>A informação chega depois? Escolha uma aula mais adiante para liberar.</p>
            <p>A atividade é opcional? Quem pular vai responder na ferramenta.</p>
            <p>O aviso não impede de salvar nem de publicar.</p>
            <a
              className="inline-flex items-center rounded-xl border bg-card px-3 py-2 font-bold hover:bg-muted"
              href="?aba=estrutura"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ver as atividades do curso
            </a>
          </div>
        )}
        <div className="space-y-3 rounded-3xl border bg-card p-5">
          <h3 className="block font-bold">O que este curso recolhe</h3>
          {infos.map((k) => {
            const first = report.byInfo.get(k)?.[0]
            return (
              <div
                key={k}
                className="grid grid-cols-[16px_minmax(0,1fr)] items-start gap-2 leading-5"
              >
                {first ? (
                  <Check
                    aria-hidden
                    size={16}
                    className="mt-0.5 text-emerald-700 dark:text-emerald-300"
                  />
                ) : (
                  <Minus aria-hidden size={16} className="mt-0.5" />
                )}
                <div>
                  {infoNames[k]}
                  <small className="block">
                    {first ? 'Aula ' + first.lesson : 'Ninguém recolhe'}
                  </small>
                </div>
              </div>
            )
          })}
        </div>
        <div className="rounded-3xl border bg-card p-5">
          <b>Antes de abrir</b>
          <p className="mt-2">
            A ferramenta aparece fechada na página do curso, com o nome da aula que libera.
          </p>
        </div>
        <div className="rounded-3xl border bg-card p-5">
          <b>Depois de abrir</b>
          <p className="mt-2">
            Não fecha mais. Se você trocar a aula, quem já liberou continua usando.
          </p>
        </div>
        <div className="rounded-3xl border bg-card p-5">
          <b>As aulas deste curso</b>
          <p className="mt-2">
            {course.sequentialLock
              ? 'Abrem uma de cada vez. Para chegar à aula escolhida, é preciso concluir as anteriores.'
              : 'Abrem em qualquer ordem. A pessoa pode ir direto à aula que libera a ferramenta.'}
          </p>
        </div>
        <div className="rounded-3xl border bg-card p-5">
          <b>Sem esperar uma aula</b>
          <p className="mt-2">Na lista de aulas também tem “Desde o começo do curso”.</p>
        </div>
      </aside>
      {!!active.length && (
        <div className="space-y-3 rounded-3xl border bg-card p-6 lg:col-span-2">
          <h3 className="text-lg font-bold">Como aparece na página do curso</h3>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>Um exemplo, com o Theo, de 8 anos.</p>
            {!!lessons.length && (
              <label className="flex flex-wrap items-center gap-2 text-sm">
                Aulas concluídas
                <select
                  className="rounded-xl border bg-background px-3 py-2"
                  value={completedCount}
                  onChange={(e) => setPreviewCount(Number(e.target.value))}
                >
                  {Array.from({ length: lessons.length + 1 }, (_, i) => (
                    <option key={lessons[i - 1]?.id ?? 'zero'} value={i}>
                      {i} de {lessons.length}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <ToolCards
            title={config.title}
            items={active.map((t) => ({
              ...t,
              gate: report.unavailable[t.id] ? undefined : sample.gates[t.id],
            }))}
            child={{ first: 'Theo', pronoun: 'ele' }}
            selector={<span className="rounded-full border bg-card px-4 py-2">Theo, 8 anos</span>}
          />
        </div>
      )}
    </div>
  )
}
