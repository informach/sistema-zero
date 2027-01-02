import { Camera as CameraIcon, HeartHandshake, MessagesSquare, Timer } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { flow } from '../flow'
import { Frame, Next, type Props } from '../shared'
import { beto } from './beto'
import { Film } from './film'
import { Finish, Previous } from './finish'
import { activities } from './home'
import { lia } from './lia'
import { luna } from './luna'
import { Ask, PictureView, type State, Tabs } from './parts'
import { pedidos } from './pedidos'
import { Wait } from './wait'
import './story.css'

const settings = [
  {
    icon: CameraIcon,
    last: 4,
    scene: luna.questions[0].reaction,
    text: luna.abre,
    labels: ['Segunda', 'Quarta', 'Sábado'],
    starts: [1, 2, 3],
  },
  {
    icon: Timer,
    last: 6,
    scene: beto.wait[0],
    text: beto.abre,
    labels: ['Dia bom', 'Dormiu mal', 'Deu errado'],
    starts: [1, 2, 3],
  },
  {
    icon: MessagesSquare,
    last: 10,
    scene: pedidos.questions[0].scene,
    text: 'Cada um dos três ficou nervoso e não teve como pedir. Comece pelo Léo, de quatro anos.',
    labels: ['Léo', 'Bia', 'Tito'],
    starts: [1, 4, 7],
  },
  {
    icon: HeartHandshake,
    last: 7,
    scene: lia.questions[0].scene,
    text: 'São cinco momentos da mesma festa. Dá pra voltar e tentar outra resposta quantas vezes quiser.',
    labels: [],
    starts: [],
  },
] as const
function Breathe({ ready }: { ready: () => void }) {
  const [out, toggle] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => toggle(!out), out ? 6000 : 4000)
    return () => clearTimeout(timer)
  }, [out])
  const m = lia.questions[2]
  return (
    <div className="fc-grid">
      <PictureView scene={m.scene} />
      <div className="fa-stack">
        <p>{m.tx}</p>
        <h3>{lia.respira.t}</h3>
        <p>{lia.respira.p}</p>
        <div className="fc-breath" role="status">
          <b>{out ? 'Solte o ar' : 'Puxe o ar'}</b>
        </div>
        <Next label={lia.respira.b} go={ready} />
      </div>
    </div>
  )
}
function PartyStep({ state }: { state: State }) {
  const { page, activity, update, go } = state
  const moment = page > 4 ? page - 1 : page
  const m = lia.questions[page - 1]
  if (!m) return null
  return (
    <>
      <nav aria-label="Momentos da festa" className="fc-phase">
        <div>
          Momento {moment} de 5 <strong>{m.fase}</strong>
        </div>
        <div>
          {[1, 2, 3, 4, 6].map((start, i) => (
            <button
              type="button"
              key={start}
              aria-label={'Momento ' + (i + 1)}
              aria-current={moment === i + 1 ? 'step' : undefined}
              disabled={start > Number(activity.answers.seen ?? page)}
              onClick={() => go(start)}
            >
              <span />
            </button>
          ))}
        </div>
      </nav>
      {page === 3 && !activity.answers.breathed ? (
        <Breathe ready={() => update({ breathed: true })} />
      ) : (
        <Ask
          state={state}
          q={m}
          next={page === 4 ? 'Continuar' : page === 6 ? undefined : 'Próximo momento'}
        />
      )}
    </>
  )
}
function Body({ state, kind }: { state: State; kind: number }) {
  const { page } = state
  if (kind === 0) return <Film state={state} />
  if (kind === 1) {
    const question = beto.questions[page - 2]
    return page <= 2 ? <Wait state={state} /> : question ? <Ask q={question} state={state} /> : null
  }
  if (kind === 2) {
    const q = pedidos.questions[page - 1]
    return q ? (
      <Ask
        state={state}
        q={q}
        next={page === 3 ? 'Ir pra Bia' : page === 6 ? 'Ir pro Tito' : undefined}
      />
    ) : null
  }
  return <PartyStep state={state} />
}
function Story({ activity, kind }: { activity: Props; kind: 0 | 1 | 2 | 3 }) {
  const { answers, step, update } = flow(activity)
  const node = useRef<HTMLDivElement>(null)
  const { nome, sub, pra } = activities[kind]
  const { last, icon: Icon, scene, text, labels, starts } = settings[kind]
  const page = Number.isInteger(step) && step >= 0 && step <= last ? step : 0
  const response =
    String(answers['pick' + page] ?? '') +
    String(answers.retry ?? '') +
    String(answers.day ?? '') +
    String(answers.night ?? '') +
    String(answers.breathed ?? '') +
    String(answers['frames' + page] ?? '')
  const go: State['go'] = (next, data) =>
    update({
      ...data,
      step: next,
      seen: Math.max(Number(answers.seen) || 0, next),
      completed: next === last || answers.completed === true,
    })
  const state = { page, activity, go, update, last }
  useEffect(() => {
    if (!page) return
    const section = node.current?.closest<HTMLElement>('.fc-story')
    if (!section) return
    section.tabIndex = -1
    section.focus({ preventScroll: true })
    section.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [page])
  function restart() {
    const keep = Object.fromEntries(
      Object.entries(answers).filter(([key]) => key.startsWith('home_')),
    )
    activity.onChange(keep)
  }
  return (
    <Frame
      title={nome}
      activity={{ ...activity, instructions: sub }}
      goal={pra}
      art=""
      story={{ page, response, restart, icon: <Icon size={40} /> }}
    >
      {(profile) => (
        <div ref={node} key={page} className="fa-stack fc-body">
          {page !== 0 && kind !== 3 && (
            <Tabs state={state} labels={[...labels]} starts={[...starts]} />
          )}
          {!page ? (
            <>
              <div className="fc-grid">
                <PictureView scene={scene} />
                <div className="fa-stack">
                  <p>{text}</p>
                  <Next
                    label={kind ? 'Começar' : 'Voltar a cena'}
                    go={() => go(1, kind ? {} : { frames1: 1 })}
                  />
                </div>
              </div>
              <Previous state={state} profile={profile} kind={kind} />
            </>
          ) : page === last ? (
            <Finish state={state} kind={kind} profile={profile} />
          ) : (
            <Body state={state} kind={kind} />
          )}
        </div>
      )}
    </Frame>
  )
}
export function Camera(activity: Props) {
  return <Story activity={activity} kind={0} />
}
export function Waiting(activity: Props) {
  return <Story activity={activity} kind={1} />
}
export function Request(activity: Props) {
  return <Story activity={activity} kind={2} />
}
export function Party(activity: Props) {
  return <Story activity={activity} kind={3} />
}
