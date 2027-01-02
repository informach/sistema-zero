import {
  benefits,
  dots,
  FIGURAS,
  type Routine,
  stopping,
  timing,
} from '@sistemazero/core/course-tools/crises'
import { Lock } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { names } from './names'
import { Full, Picture } from './parts'
import type { Context } from './workspace'
export function ChildScreen({
  routine: r,
  person,
  age,
  say,
  exit,
  state,
  sync,
  act,
}: Context & { routine: Routine; exit: (hard: boolean) => void }) {
  const a = r.current!
  const [ask, confirm] = useState(false)
  const [now, tick] = useState(() => performance.now())
  const [early, end] = useState(false)
  const [shown, hide] = useState(false)
  const pressed = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const deadline = r.deadline ?? 0
  const clock = timing(a.mode === 'stop' ? a.minutes : 1, deadline, state.now, sync, now)
  useEffect(() => {
    const timer = setInterval(() => tick(performance.now()), 100)
    let lock: WakeLockSentinel | undefined,
      closed = false
    const keep = async () => {
      try {
        const sentinel = await navigator.wakeLock?.request('screen')
        if (closed) await sentinel?.release()
        else lock = sentinel
      } catch {}
    }
    void keep()
    const resume = () => {
      if (!document.hidden) {
        void keep()
        void act({ op: 'read' })
      }
    }
    const back = () => {
      history.pushState({ childView: true }, '')
      confirm(true)
    }
    history.pushState({ childView: true }, '')
    window.addEventListener('popstate', back)
    document.addEventListener('visibilitychange', resume)
    return () => {
      closed = true
      clearInterval(timer)
      clearTimeout(pressed.current)
      void lock?.release()
      window.removeEventListener('popstate', back)
      document.removeEventListener('visibilitychange', resume)
      if (history.state?.childView) history.back()
    }
  }, [act])
  const done = early || clock.done
  const item = (id: string) => (
    <div className="cr-big">
      <Picture large person={person} id={id} />
      <h2>{names[id]}</h2>
    </div>
  )
  const index = r.index ?? 0
  const dayDone = a.mode === 'day' && index >= a.figures.length
  const stop = () => exit(a.mode === 'wait' && !done)
  return (
    <Full exit={() => confirm(true)}>
      <section className="cr-child">
        <header>
          <h1>{a.mode === 'day' ? 'O dia' : a.mode === 'wait' ? 'Esperar' : 'Agora'}</h1>
          <button
            type="button"
            className="cr-link"
            onPointerDown={() => {
              pressed.current = setTimeout(stop, 1000)
            }}
            onPointerUp={() => clearTimeout(pressed.current)}
            onPointerLeave={() => clearTimeout(pressed.current)}
            onPointerCancel={() => clearTimeout(pressed.current)}
            onClick={(e) => {
              if (e.detail === 0) confirm(true)
            }}
          >
            <Lock size={17} />
            Segure pra sair
          </button>
        </header>
        {ask ? (
          <>
            <h2>Sair daqui?</h2>
            <button type="button" onClick={stop}>
              Sair
            </button>
            <button type="button" className="cr-primary" onClick={() => confirm(false)}>
              Continuar
            </button>
          </>
        ) : a.mode === 'stop' ? (
          done ? (
            item(a.next)
          ) : (
            <>
              {item(a.now)}
              <progress aria-label="Quanto falta" max={1} value={clock.fraction} />
              {clock.warning && <strong>{say(stopping(FIGURAS[a.now]!, a.stop).rotulo)}</strong>}
              <div className="cr-next">
                <Picture person={person} id={a.next} />
                <div>
                  ↓ Depois<h2>{names[a.next]}</h2>
                </div>
              </div>
              <strong>{say(benefits(FIGURAS[a.next]!, age)[a.benefit ?? 0]?.texto ?? '')}</strong>
              <button
                type="button"
                className="cr-primary"
                onClick={async () => {
                  end(true)
                  await act({ op: 'finish' })
                }}
              >
                Terminei
              </button>
            </>
          )
        ) : a.mode === 'day' ? (
          r.change && !shown ? (
            <>
              <h2>O plano mudou</h2>
              <div className="cr-two">
                <del>{item(r.change.from)}</del>
                {item(a.figures[r.change.index]!)}
              </div>
              {a.figures[r.change.index + 1] && (
                <p>Depois {names[a.figures[r.change.index + 1]!]}, igualzinho.</p>
              )}
              <button type="button" className="cr-primary" onClick={() => hide(true)}>
                Pronto
              </button>
            </>
          ) : dayDone ? (
            <>
              <h2>Pronto!</h2>
              <button type="button" onClick={stop}>
                Voltar
              </button>
            </>
          ) : (
            <>
              {item(a.figures[index]!)}
              <div className="cr-row">
                {a.figures.map((id, i) => (
                  <div
                    key={['first', 'second', 'third'][i]}
                    aria-current={i === index ? 'step' : undefined}
                  >
                    <Picture person={person} id={id} />
                    {i < index ? '✓ ' : ''}
                    {names[id]}
                  </div>
                ))}
              </div>
              <button type="button" className="cr-primary" onClick={() => act({ op: 'next' })}>
                Pronto
              </button>
            </>
          )
        ) : (
          <>
            {item(a.figure)}
            <div className="cr-dots">
              {dots(a.seconds, clock.remaining).map((d, i) => (
                <span
                  key={String.fromCharCode(65 + i)}
                  style={{ background: `linear-gradient(to top,#75cfad ${d.fill * 100}%,white 0)` }}
                >
                  {d.number}
                </span>
              ))}
            </div>
            <button type="button" onClick={stop}>
              {done ? 'Entregar' : 'Parar e entregar'}
            </button>
          </>
        )}
      </section>
    </Full>
  )
}
