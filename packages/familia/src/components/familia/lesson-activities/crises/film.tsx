import { LockKeyhole, Pause, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Next } from '../shared'
import { luna } from './luna'
import { Ask, PictureView, type State } from './parts'
export function Film({ state }: { state: State }) {
  const {
    activity: { answers },
    update,
    page,
  } = state
  const d = luna.questions[page - 1] ?? luna.questions[0]
  const picked = answers.retry !== 'pick' + page && d.l.some((x) => x.id === answers['pick' + page])
  const key = 'frames' + page
  const count = Math.min(3, Number(answers[key]) || 0)
  const [view, show] = useState<number>()
  const [paused, pause] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [previous, remember] = useState(picked)
  if (previous !== picked) {
    remember(picked)
    show(undefined)
  }
  const at = view ?? (picked ? 4 : count - 1)
  const frames = [...d.before, { tx: d.cena, scene: d.reaction }, { tx: d.tx, scene: d.scene }]
  const current = frames[at] ?? frames[0]
  const advance = () => {
    show(undefined)
    update({ [key]: count + 1 })
  }
  useEffect(() => {
    if (paused || count === 0 || count === 3) return
    const id = setTimeout(() => {
      show(undefined)
      update({ [key]: count + 1 })
    }, 3000)
    return () => clearTimeout(id)
  }, [paused, count, key, update])
  if (!count || !current)
    return (
      <div className="fc-grid">
        <PictureView scene={d.reaction} preload={d.before.map((f) => f.scene)} />
        <div className="fa-stack">
          <p>{d.cena}</p>
          <Next label="Voltar a cena" go={advance} />
        </div>
      </div>
    )
  const media = (
    <div className="fc-film">
      <PictureView
        scene={current.scene}
        preload={count < 3 ? d.before.slice(count, count + 1).map((f) => f.scene) : [d.scene]}
      />
      <div role="group" aria-label="A gravação, do começo ao fim">
        {frames.map((frame, i) => {
          const open = i < count || i === 3 || (i === 4 && picked)
          return (
            <button
              key={frame.scene.src}
              type="button"
              disabled={!open}
              aria-current={at === i ? 'true' : undefined}
              aria-label={
                (i < 3 ? 'Antes, quadro ' + (i + 1) : i === 3 ? 'O que ela fez' : 'Depois') +
                (open ? '' : ', ainda fechado')
              }
              onClick={() => {
                show(i)
                pause(true)
              }}
            >
              {open ? (
                <PictureView scene={frame.scene} />
              ) : i === 4 ? (
                <LockKeyhole size={18} />
              ) : (
                <Play size={18} />
              )}
            </button>
          )
        })}
      </div>
      <div className="fc-labels" aria-hidden="true">
        <span>Antes</span>
        <span>Ela fez</span>
        <span>Depois</span>
      </div>
    </div>
  )
  return count === 3 ? (
    <Ask
      state={state}
      q={d}
      media={media}
      next={page === 1 ? 'Ir pra quarta' : page === 2 ? 'Ir pra sábado' : undefined}
      tx={current.tx}
      afterPick={current.tx}
    />
  ) : (
    <div className="fc-grid">
      {media}
      <div className="fa-stack">
        <p aria-live="polite">{current.tx}</p>
        <button type="button" className="sz-btn-outline" onClick={() => pause(!paused)}>
          {paused ? (
            <>
              <Play />
              Continuar
            </>
          ) : (
            <>
              <Pause />
              Parar
            </>
          )}
        </button>
        {paused && <Next label="Próximo quadro" go={advance} />}
      </div>
    </div>
  )
}
