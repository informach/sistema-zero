'use client'

import { type Child, planTool } from '@sistemazero/core/course-tools'
import type {
  PlanCommand,
  PlanDay,
  PlanEdit,
  PlanView,
} from '@sistemazero/core/course-tools/plan-commands'
import { useSceneVoice } from '@sistemazero/member-shell/components/use-scene-voice'
import { Volume2 } from 'lucide-react'
import { createContext, useCallback, useEffect, useRef, useState } from 'react'
import { apiSend } from '@/lib/api'
import { ChildForm, ChildSelector, type Suggestion, useProfiles } from '../profiles'
import { ToolHeader, ToolPath } from '../tool-header'
import { FirstDays } from './first-days'
import { Past } from './history'
import { EditPhrase } from './reflection'
import { Today, Week } from './schedule'
import './plan.css'

export const CourseSlug = createContext('')
export const OpenPhrase = createContext<(day: PlanDay) => void>(() => {})
export const PlanViewer = createContext<string | null>(null)
interface Props {
  viewerId?: string | null
  slug: string
  title: string
  outline: string[]
  suggestions: Suggestion[]
  preview?: boolean
}

export function ScreenPlan(props: Props) {
  const { slug, title, preview, suggestions } = props
  const profile = useProfiles(slug, preview)
  const { state, error, child, load } = profile
  const requested = useRef(false)
  const [opening, openChild] = useState(false)
  const [wrong, showWrong] = useState(false)
  const active = profile.state
  const choose = profile.send
  useEffect(() => {
    const wanted = new URL(location.href).searchParams.get('filho')
    if (!active || !wanted || requested.current) return
    requested.current = true
    if (wanted === child?.id) return
    if (!active.children.some((c) => c.id === wanted)) {
      showWrong(true)
      return
    }
    openChild(true)
    void choose({ action: 'select', child: wanted })
      .catch(() => showWrong(true))
      .finally(() => openChild(false))
  }, [active, choose, child?.id])
  const ready = !!child?.answers.nome && child.answers.idade !== undefined
  const [first, showIntro] = useState(true)
  const content = useRef<HTMLDivElement>(null)
  const voice = useSceneVoice()
  return (
    <div className="sz-page plan">
      <ToolPath slug={slug} course={title} name={planTool.title} />
      <div className="sz-card plan-main" data-intro={first}>
        <ToolHeader
          art={planTool.art}
          name={planTool.title}
          intro={
            first
              ? 'Marque os dias que você consegue. O plano monta a semana.'
              : 'A semana pronta, com o que você contou nas aulas.'
          }
          purpose=""
          child={
            ready ? (
              <ChildSelector
                profile={profile}
                suggestions={suggestions}
                question="Pra quem é o plano?"
              />
            ) : null
          }
          actions={
            voice.temVoz && (
              <button
                type="button"
                className="sz-btn-outline"
                onClick={() =>
                  voice.falando
                    ? voice.parar()
                    : voice.falar((content.current?.innerText ?? '').split('\n').filter(Boolean))
                }
              >
                <Volume2 size={18} />
                {voice.falando ? 'Parar' : 'Ouvir'}
              </button>
            )
          }
        />
        <div ref={content} className="plan-body">
          <PlanViewer.Provider value={props.viewerId ?? null}>
            {opening ? (
              <p role="status">Abrindo o plano…</p>
            ) : wrong ? (
              <div role="alert">
                <p>Escolha uma ficha pra abrir o plano.</p>
                <button type="button" onClick={() => showWrong(false)}>
                  Ver as fichas
                </button>
              </div>
            ) : error ? (
              <button type="button" className="sz-btn-outline" onClick={load}>
                Tentar de novo
              </button>
            ) : !state ? (
              <p role="status">Buscando a ficha…</p>
            ) : !ready || !child ? (
              <ChildForm profile={profile} child={child} suggestions={suggestions} />
            ) : preview ? (
              <p>Abra o plano pela página do curso pra escolher os dias.</p>
            ) : (
              <Workspace
                profile={profile}
                showIntro={showIntro}
                key={child.id}
                child={child}
                slug={slug}
                outline={props.outline}
              />
            )}
          </PlanViewer.Provider>
        </div>
      </div>
    </div>
  )
}

export type PlanAction = (cmd: PlanEdit) => Promise<void>
export interface Content {
  view: PlanView
  child: Child
  act: PlanAction
}
function WeekQuestion({ profile }: { profile: ReturnType<typeof useProfiles> }) {
  const [answer, save] = useState<number>()
  const [error, fail] = useState(false)
  const [sending, send] = useState(false)
  const { state, child } = profile
  const r = state?.reflection
  if (!child || !r || (r.child && r.child !== child.id)) return null
  const times = ['Nenhuma vez', 'Uma vez', 'Duas ou três', 'Quase todo dia']
  const first = r.start?.times
  if (answer !== undefined)
    return (
      <p role="status">
        {first === undefined
          ? 'Guardado. Valeu por contar!'
          : 'Na primeira aula, você marcou “' + times[first]?.toLowerCase() + '”.'}
      </p>
    )
  if (!state?.weekDue) return null
  return (
    <section className="sz-card space-y-3 p-5">
      <h2 className="text-xl font-black">Uma pergunta rápida sobre a sua semana</h2>
      <p>
        Nos últimos sete dias, quantas vezes você aproveitou um vídeo ou um jogo{' '}
        {child.answers.nome?.pronoun === 'ela' ? 'da' : 'do'} {child.answers.nome?.first} pra ajudar{' '}
        {child.answers.nome?.pronoun ?? 'ele'} a pensar, explicar ou inventar?
      </p>
      <p>Essa pergunta só aparece uma vez.</p>
      <div className="flex flex-wrap gap-2">
        {times.map((label, i) => (
          <button
            type="button"
            className="sz-btn-outline"
            disabled={sending}
            key={label}
            onClick={async () => {
              send(true)
              fail(false)
              try {
                await profile.send({ action: 'week', child: child.id, times: i })
                save(i)
              } catch {
                fail(true)
              } finally {
                send(false)
              }
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {error && <p role="alert">Não deu pra guardar. Tente de novo.</p>}
    </section>
  )
}
function Workspace({
  profile,
  slug,
  child,
  outline,
  showIntro,
}: Pick<Props, 'slug' | 'outline'> & { profile: ReturnType<typeof useProfiles>; child: Child } & {
  showIntro: (first: boolean) => void
}) {
  const [view, setView] = useState<PlanView>()
  const [tab, select] = useState<'today' | 'week' | 'start' | 'past'>()
  const [busy, wait] = useState(false)
  const [retry, setRetry] = useState<PlanCommand>()
  const [problem, explain] = useState<'access' | 'newer' | 'retry'>('retry')
  const [notice, announce] = useState('')
  const [editing, edit] = useState<PlanDay>()
  const [expanded, expand] = useState<string>()
  const returnY = useRef(0)
  const back = useCallback(() => {
    edit(undefined)
    requestAnimationFrame(() => window.scrollTo(0, returnY.current))
  }, [])
  useEffect(() => {
    if (!notice || notice.startsWith('Sem internet')) return
    const timer = window.setTimeout(() => announce(''), 3000)
    return () => window.clearTimeout(timer)
  }, [notice])
  const current = useRef(0)
  const archiveTab = useRef(false)
  useEffect(() => {
    function showOffline() {
      announce('Sem internet. Suas mudanças ficam aqui até você tentar de novo.')
    }
    function showOnline() {
      announce('A conexão voltou.')
    }
    window.addEventListener('offline', showOffline)
    window.addEventListener('online', showOnline)
    if (!navigator.onLine) showOffline()
    return () => {
      window.removeEventListener('offline', showOffline)
      window.removeEventListener('online', showOnline)
    }
  }, [])
  const send = useCallback(
    async (cmd: PlanCommand) => {
      const seq = ++current.current
      wait(true)
      setRetry(undefined)
      announce('')
      try {
        const data = await apiSend<PlanView>(
          `/api/members/courses/${encodeURIComponent(slug)}/tools`,
          'PUT',
          cmd,
        )
        if (cmd.operation === 'result') window.scrollTo(0, 0)
        if (cmd.operation !== 'read' && cmd.operation !== 'deletePlan' && archiveTab.current) {
          const refreshed = await apiSend<PlanView>(
            `/api/members/courses/${encodeURIComponent(slug)}/tools`,
            'PUT',
            { action: 'plan', operation: 'read', child: cmd.child, archive: true },
          )
          if (seq === current.current) setView(refreshed)
          return
        }
        if (seq !== current.current) return
        if (cmd.operation === 'read' && cmd.archive && cmd.before)
          setView((prev) => ({
            ...data,
            archive: [...(prev?.archive ?? []), ...(data.archive ?? [])],
          }))
        else setView(data)
        if (cmd.operation === 'phrase') back()
        if (cmd.operation === 'read')
          select(
            cmd.archive
              ? 'past'
              : data.review?.length
                ? 'week'
                : data.settings.saved
                  ? 'today'
                  : data.days.length
                    ? 'week'
                    : 'start',
          )
        else if (cmd.operation === 'deletePlan') select('start')
        else if (cmd.operation === 'closeReview') select('week')
        else if (cmd.operation === 'preview') select('week')
        else if (cmd.operation === 'saveWeek') select('today')
        else
          announce(
            cmd.operation === 'reminder'
              ? cmd.minute === null
                ? 'Lembrete desligado'
                : 'Lembrete ligado'
              : 'Guardado',
          )
        if (['saveWeek', 'preview'].includes(cmd.operation)) window.scrollTo(0, 0)
      } catch (error) {
        if (seq !== current.current) return
        const status =
          error && typeof error === 'object' && 'status' in error ? error.status : undefined
        if (status === 403 || status === 404) {
          setView(undefined)
          explain('access')
        } else if (
          status === 409 ||
          ((status === 400 || status === 422) &&
            error &&
            typeof error === 'object' &&
            'message' in error &&
            typeof error.message === 'string' &&
            error.message.includes('plano de novo'))
        )
          explain('newer')
        else explain('retry')
        setRetry(cmd)
        window.scrollTo(0, 0)
      } finally {
        if (seq === current.current) wait(false)
      }
    },
    [slug, back],
  )
  const read = useCallback(
    () => send({ action: 'plan', operation: 'read', child: child.id }),
    [child.id, send],
  )
  useEffect(() => {
    void read()
    return () => {
      current.current++
    }
  }, [read])
  const act: PlanAction = async (cmd) => {
    if (!view || busy) return
    archiveTab.current = tab === 'past'
    await send({ ...cmd, action: 'plan', child: child.id, revision: view.revision })
  }
  useEffect(() => showIntro(!tab || tab === 'start'), [tab, showIntro])
  const tabs = [
    ['today', 'Hoje'],
    ['week', 'A semana'],
    ['past', 'Já fizeram'],
  ] as const
  return (
    <>
      {retry && (
        <div role="alert" className="plan-error">
          {problem === 'access'
            ? 'Confira se o curso e a ferramenta estão abertos pra sua conta.'
            : problem === 'newer'
              ? 'O plano mudou em outra tela. Recarregue pra ver o que ficou guardado.'
              : retry.operation === 'read'
                ? 'Não deu pra abrir.'
                : 'Não deu pra guardar.'}
          {problem === 'retry' && (
            <button type="button" onClick={() => send(retry)}>
              Tentar de novo
            </button>
          )}
          {problem === 'access' ? (
            <a href={'/cursos/' + encodeURIComponent(slug)} className="sz-btn-outline">
              Ver o curso
            </a>
          ) : (
            view && (
              <button type="button" onClick={read}>
                Recarregar
              </button>
            )
          )}
        </div>
      )}
      {!view ? (
        !retry && <p role="status">Montando o plano…</p>
      ) : (
        <div aria-busy={busy}>
          {!editing && tab !== 'start' && (
            <nav aria-label="Plano" className="pl-tabs">
              {tabs.map(([key, text]) => (
                <button
                  type="button"
                  disabled={busy}
                  key={key}
                  aria-current={tab === key ? 'page' : undefined}
                  onClick={() => {
                    if (key === 'past')
                      void send({
                        action: 'plan',
                        operation: 'read',
                        archive: true,
                        child: child.id,
                      })
                    else select(key)
                    announce('')
                  }}
                >
                  {key === 'past' && <span className="pl-full-tab">O que </span>}
                  {key === 'past' ? <span className="pl-tab-label">já fizeram</span> : text}
                </button>
              ))}
            </nav>
          )}
          <div className="pl-notice" role="status">
            {notice}
          </div>
          {tab === 'week' ||
          view.review?.length ||
          tab === 'start' ||
          (typeof location !== 'undefined' && location.hash === '#semana') ? (
            <WeekQuestion profile={profile} />
          ) : null}
          <CourseSlug.Provider value={slug}>
            <OpenPhrase.Provider
              value={(day) => {
                returnY.current = window.scrollY
                expand(day.date)
                edit(day)
                window.scrollTo(0, 0)
              }}
            >
              <fieldset
                className="pl-content"
                onClickCapture={() => {
                  if (notice && navigator.onLine) announce('')
                }}
                disabled={busy || !!retry}
              >
                <legend className="sr-only">Plano Telas Aliadas</legend>
                {editing ? (
                  <EditPhrase day={editing} child={child} view={view} act={act} back={back} />
                ) : tab === 'start' ? (
                  <FirstDays child={child} view={view} act={act} />
                ) : tab === 'week' ? (
                  <Week
                    expanded={expanded}
                    child={child}
                    view={view}
                    act={act}
                    edit={() => select('start')}
                  />
                ) : tab === 'today' ? (
                  <Today
                    key={view.revision}
                    child={child}
                    view={view}
                    act={act}
                    slug={slug}
                    outline={outline}
                    week={() => select('week')}
                  />
                ) : (
                  <Past
                    child={child}
                    act={act}
                    view={view}
                    loadMore={() =>
                      void send({
                        action: 'plan',
                        operation: 'read',
                        archive: true,
                        child: child.id,
                        before: view.archive?.at(-1)?.date,
                      })
                    }
                  />
                )}
              </fieldset>
            </OpenPhrase.Provider>
          </CourseSlug.Provider>
        </div>
      )}
    </>
  )
}
