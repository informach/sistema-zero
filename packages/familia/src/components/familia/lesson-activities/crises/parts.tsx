import { Check, CircleAlert, CircleCheck, Eye, House, Undo2 } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { Next, type Props, Reveal } from '../shared'
export type Picture = { src: string; alt: string; speech?: string }
export type Answer = {
  id: string
  t: string
  h: string
  p: string
  boa?: number
  scene?: Picture
  faz?: string
  prova?: readonly (readonly [number, string])[]
}
export type Question = { scene: Picture; tx: string; t: string; l: readonly Answer[] }
export type State = {
  activity: Props
  page: number
  update: Props['onChange']
  go: (page: number, data?: Props['answers']) => void
  last: number
}
const url = (s: string, large = false) =>
  '/atividades/crises/' + s + (large ? '' : '-720') + '.webp'
export function PictureView({
  scene,
  number,
  preload,
}: {
  scene: Picture
  number?: number
  preload?: readonly Picture[]
}) {
  const paths = preload?.map((x) => x.src).join(' ')
  useEffect(() => {
    if (!paths) return
    const images = paths.split(' ').map((path) => {
      const img = new Image()
      img.fetchPriority = 'low'
      img.sizes = '(max-width: 640px) 92vw, 550px'
      img.srcset = url(path) + ' 720w, ' + url(path, true) + ' 1440w'
      img.src = url(path)
      return img
    })
    return () => {
      for (const img of images) img.onload = null
    }
  }, [paths])
  return (
    <div className="fc-art" data-scene={scene.src}>
      <img
        width="720"
        height="405"
        alt={scene.alt}
        src={url(scene.src)}
        sizes="(max-width: 640px) 92vw, 550px"
        srcSet={url(scene.src) + ' 720w, ' + url(scene.src, true) + ' 1440w'}
      />
      {(scene.speech || number !== undefined) && (
        <span
          className={
            number !== undefined ? 'fc-count' : scene.src.startsWith('luna/') ? 'fc-left' : ''
          }
          data-read=""
        >
          {scene.speech ?? number}
        </span>
      )}
    </div>
  )
}
export function Tabs({
  state,
  labels,
  starts,
}: {
  state: State
  labels: string[]
  starts: number[]
}) {
  const { page, go, activity, last } = state
  const max = Math.max(page, Number(activity.answers.seen) || 0)
  return (
    <nav className="fc-tabs" aria-label="As partes da atividade">
      {[...starts, last].map((start, i) => {
        const active =
          page >= start && page < (starts[i + 1] ?? (i === starts.length ? last + 1 : last))
        return (
          <button
            key={start}
            type="button"
            disabled={max < start}
            aria-label={labels[i] ?? 'Na sua casa'}
            aria-current={active ? 'step' : undefined}
            onClick={() => go(start)}
          >
            {labels[i] ?? <House size={20} />}
          </button>
        )
      })}
    </nav>
  )
}
export function Choice({
  active,
  children,
  onClick,
}: {
  active: boolean
  children: ReactNode
  onClick: () => void
}) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick}>
      <span>{active && <Check size={17} />}</span>
      {children}
    </button>
  )
}
export function Explain({ a }: { a: Answer }) {
  return (
    <section className="fc-feedback">
      <h3>{a.h}</h3>
      {a.prova?.map(([ok, x], i) => (
        <div className="fa-line" key={x}>
          {ok ? <CircleCheck color="#0a7d5c" /> : <CircleAlert color="#b4531a" />}
          <p>
            <b>{i ? 'No nervoso' : 'Num dia calmo'}</b> {x}
          </p>
        </div>
      ))}
      <p>{a.p}</p>
      {a.faz && (
        <p>
          <b>Da próxima vez</b> {a.faz}
        </p>
      )}
    </section>
  )
}
export function Ask({
  state,
  q,
  next,
  media,
  tx,
  afterPick,
}: {
  state: State
  q: Question
  next?: string
  media?: ReactNode
  tx?: string
  afterPick?: string
}) {
  const { activity, page, go, update, last } = state
  const key = 'pick' + page
  const picked =
    activity.answers.retry === key ? undefined : q.l.find((a) => a.id === activity.answers[key])
  const [open, toggle] = useState(false)
  function choose(value: string) {
    toggle(false)
    update(value ? { [key]: value, retry: null } : { retry: key })
  }
  const proceed = () => go(page + 1)
  const label = next ?? (page + 1 === last ? 'Agora, na sua casa' : 'Continuar')
  return (
    <>
      <div className={'fc-grid' + (picked ? ' fc-selected' : '')}>
        {media ?? (
          <PictureView
            scene={picked?.scene ?? q.scene}
            preload={q.l.flatMap((a) => (a.scene ? [a.scene] : []))}
          />
        )}
        <div className="fa-stack">
          <p className={picked && !afterPick ? 'fc-context' : ''}>
            {picked && afterPick ? afterPick : (tx ?? q.tx)}
          </p>
          <h3>{q.t}</h3>
          <div className="fa-options">
            {q.l.map((a) => (
              <Choice key={a.id} active={picked === a} onClick={() => choose(a.id)}>
                {a.t}
              </Choice>
            ))}
          </div>
        </div>
      </div>
      {picked && (
        <Reveal key={picked.id}>
          <Explain a={picked} />
          <div className="fa-line">
            {picked.boa ? (
              <>
                <Next label={label} go={proceed} />
                <button
                  className="fa-link"
                  type="button"
                  aria-expanded={open}
                  onClick={() => toggle(!open)}
                >
                  <Eye size={18} />
                  Ver o que as outras mostram
                </button>
              </>
            ) : (
              <>
                <button className="sz-btn" type="button" onClick={() => choose('')}>
                  <Undo2 size={18} />
                  Tentar outra
                </button>
                <button type="button" className="fa-link" onClick={proceed}>
                  {label}
                </button>
              </>
            )}
          </div>
          {open &&
            q.l
              .filter((a) => a !== picked)
              .map((a) => (
                <div key={a.id} className="fc-other">
                  <PictureView scene={a.scene ?? q.scene} />
                  <div>
                    <p>{a.t}</p>
                    <Explain a={a} />
                  </div>
                </div>
              ))}
        </Reveal>
      )}
    </>
  )
}
