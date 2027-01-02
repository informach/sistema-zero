import { Check, Compass, Eye, MessageCircle, RotateCcw, Search, Users } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { FamilyContext, Home, LastIdea } from './home'
import { lessons } from './language'
import { Bar, Frame, Next, Options, type Profile, type Props, Reveal, Say } from './shared'
import './flow.css'
export function childInfo(profile: Profile) {
  const n = profile.child?.answers.nome
  const girl = n?.pronoun === 'ela'
  return {
    girl,
    who: n ? (girl ? 'a ' : 'o ') + n.first : 'seu filho',
    of: n ? (girl ? 'da ' : 'do ') + n.first : 'do seu filho',
  }
}
export function activityPage(
  activity: Props,
  index: number,
  art: string,
  render: (profile: Profile) => ReactNode,
) {
  const item = lessons[index] ?? lessons[2]
  const comparison = index === 11 && activity.answers.compared === true
  return (
    <Frame
      activity={
        comparison
          ? { ...activity, instructions: 'O que você disse na primeira aula e o que diz hoje.' }
          : activity
      }
      art={art}
      title={
        comparison
          ? 'Suas respostas, lado a lado'
          : index === 3
            ? (p) => 'O que a tela pode ajudar ' + childInfo(p).who + ' a treinar'
            : item.title
      }
      goal={item.goal}
    >
      {(profile) => (
        <FamilyContext.Provider value={{ profile, index }}>
          {index >= 2 && index <= 10 && (
            <LastIdea key={profile.child?.id} profile={profile} activity={activity} />
          )}
          {render(profile)}
        </FamilyContext.Provider>
      )}
    </Frame>
  )
}
export function flow({ answers, onChange }: Props) {
  const step = Number(answers.step) || 0
  function update(data: Props['answers']) {
    onChange({ ...answers, ...data })
  }
  function go(step: number, completed = false) {
    const card = document.activeElement?.closest('.fa-lesson')
    update({ step, completed })
    requestAnimationFrame(() => {
      const el =
        card?.querySelector<HTMLElement>('[data-step]') ?? card?.querySelector<HTMLElement>('h3')
      if (el) {
        el.tabIndex = -1
        el.focus({ preventScroll: true })
        el.scrollIntoView({ block: 'start' })
      }
    })
  }
  return { step, update, go, answers }
}
export function Steps({
  labels,
  at,
  go,
}: {
  labels: readonly string[]
  at: number
  go: (i: number) => void
}) {
  return (
    <nav data-step="" className="fa-steps" aria-label="Passos">
      {labels.map((label, i) => (
        <button
          type="button"
          key={label}
          disabled={i > at}
          aria-label={label}
          aria-current={i === at ? 'step' : undefined}
          onClick={() => go(i)}
        >
          <span>{i < at ? <Check size={16} /> : i + 1}</span>
          <b>{label}</b>
        </button>
      ))}
    </nav>
  )
}
export function Again({ activity, children }: { activity: Props; children?: ReactNode }) {
  return (
    <>
      {' '}
      <Home activity={activity} />
      {children}
      <button
        type="button"
        className="fa-link"
        onClick={(e) => {
          e.currentTarget.closest('.fa-lesson')?.scrollIntoView({ block: 'start' })
          activity.onChange({})
        }}
      >
        <RotateCcw size={18} /> Fazer de novo
      </button>
    </>
  )
}
function MethodIcon({ kind }: { kind: number }) {
  const Icon = [Users, Search, Compass, MessageCircle][kind] ?? MessageCircle
  return <Icon aria-hidden="true" size={18} style={{ flexShrink: 0 }} />
}
export function Context({ kind, text }: { kind: number; text: string }) {
  return (
    <div className="fa-stack">
      <strong className="fa-kind">
        <MethodIcon kind={kind} />
        {
          [
            'Fazer junto',
            'Dar uma pista',
            'Escolher uma atividade que orienta',
            'Pedir a explicação',
          ][kind]
        }
      </strong>
      {text && <p>{text}</p>}
    </div>
  )
}
export type Reply = {
  phrase: string
  reaction: string
  line: string | null
  independent: boolean
  parts: readonly { who: string; weight: number; text: string }[]
}
export function Answer({
  reply,
  girl = false,
  children,
}: {
  reply: Reply
  girl?: boolean
  children?: ReactNode
}) {
  return (
    <div className="fa-response fa-stack">
      <Say girl={girl} text={reply.reaction} />
      {children}
      <Bar parts={reply.parts} />
    </div>
  )
}
export function Conversation({
  question,
  rows,
  girl = false,
  value,
  choose,
  after,
  before,
  summary,
  renderOption,
  next,
  go,
}: {
  question: string
  rows: readonly Reply[]
  girl?: boolean
  value: unknown
  choose: (i: number) => void
  before?: (i: number) => ReactNode
  summary?: (i: number) => ReactNode
  renderOption?: (text: string) => ReactNode
  after?: (i: number) => ReactNode
  next?: string
  go?: () => void
}) {
  const [others, toggle] = useState(false)
  const current = typeof value === 'number' ? rows[value] : null
  return (
    <div className="fa-stack">
      <h3>{question}</h3>
      <Options
        renderOption={renderOption}
        options={rows.map((r) => r.phrase)}
        value={value}
        choose={choose}
      />
      {current && (
        <Reveal>
          {before?.(Number(value))}
          <Answer girl={girl} reply={current}>
            {after?.(Number(value))}
          </Answer>
          {summary?.(Number(value))}
          <div className="fa-line">
            {next && go && <Next label={next} go={go} />}
            <button
              type="button"
              className="fa-link"
              aria-expanded={others}
              onClick={() => toggle(!others)}
            >
              <Eye size={18} />
              Ver o que as outras fazem
            </button>
          </div>
          {others &&
            rows
              .filter((r) => r !== current)
              .map((r) => (
                <div key={r.phrase}>
                  <b>{r.phrase}</b>
                  <Answer girl={girl} reply={r} />
                </div>
              ))}
        </Reveal>
      )}
    </div>
  )
}
export function Recap({
  items,
  methods,
  girls,
  short,
  shortQuotes,
}: {
  items: Reply[]
  methods: number[]
  shortQuotes: string[]
  short: string[]
  girls: boolean[]
}) {
  return (
    <div className="fa-recap">
      {items.map((r, i) => (
        <article className="fa-summary fa-stack" key={r.phrase}>
          <div className="fa-line">
            <MethodIcon kind={methods[i] ?? 0} />
            <b>
              {
                ['Fazer junto', 'Dar uma pista', 'Atividade que orienta', 'Pedir a explicação'][
                  methods[i] ?? 0
                ]
              }
            </b>
          </div>
          <strong>{(r.independent && shortQuotes[i]) || r.phrase}</strong>
          <Say short girl={girls[i]} text={(r.independent && short[i]) || r.reaction} />
        </article>
      ))}
    </div>
  )
}
