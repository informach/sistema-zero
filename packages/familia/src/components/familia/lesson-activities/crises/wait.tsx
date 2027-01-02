import { Hand, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Next, Options } from '../shared'
import { beto } from './beto'
import { type Day, observe, report, sizes, supports } from './clock'
import { Ask, PictureView, type State } from './parts'

export function Wait({ state }: { state: State }) {
  const { activity, page, update, go } = state
  const day: Day = page === 1 ? 'bom' : 'ruim'
  const good = day === 'bom'
  const name = good ? 'day' : 'night'
  const a = activity.answers
  const size = sizes.findIndex((x) => x === a[name + 'Size'])
  const help = supports.findIndex((x) => x === a[name + 'Help'])
  const seconds = beto.segundos[day][size] ?? 0
  const ready = size >= 0 && help >= 0 && seconds > 0
  const [manual, setManual] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [running, run] = useState(false)
  useEffect(() => {
    if (!running) return
    window.speechSynthesis?.cancel()
  }, [running])
  const [elapsed, setElapsed] = useState(0)
  const origin = useRef(0)
  const result = observe(day, seconds, help, Number(a[name + 'Time']) || 0, true)
  const done = !a[name + 'Retry'] && a[name] && result.end === a[name] ? result.end : null
  const live = observe(day, seconds, help, elapsed)
  const signal = done ? result.signal : live.signal
  const scene = beto.wait[signal * 2 + Number(!good)] ?? beto.wait[0]
  const title = good ? 'Ir pro outro dia' : 'Ver quando dá errado'
  const root = useRef<HTMLDivElement>(null)
  function align() {
    requestAnimationFrame(() => {
      const section = root.current?.closest('.fc-story')
      if (!section) return
      const stop = section.querySelector('.fc-stop')
      if (!stop) {
        section.scrollIntoView({ block: 'start', behavior: 'instant' })
        return
      }
      // Na espera, mantenha o botão acima da navegação mesmo com texto maior.
      const top = section.getBoundingClientRect().top - 64
      const overflow = stop.getBoundingClientRect().bottom + 72 - window.innerHeight
      window.scrollBy({ top: Math.max(top, overflow), behavior: 'instant' })
    })
  }
  function tick(time: number, stop = false) {
    const status = observe(day, seconds, help, time, stop)
    setElapsed(status.time)
    if (status.end) {
      run(false)
      update({
        [name]: status.end,
        [name + 'Time']: status.time,
        [name + 'Retry']: false,
        ...(good ? { retry: status.end === 'deu' ? 'pick1' : null } : {}),
      })
      align()
    }
  }
  const tickRef = useRef(tick)
  useEffect(() => {
    tickRef.current = tick
  })
  useEffect(() => {
    if (!running) return
    function reset() {
      origin.current = performance.now()
      setElapsed(0)
    }
    const timer = manual
      ? undefined
      : setInterval(() => {
          if (!document.hidden) tickRef.current((performance.now() - origin.current) / 1000)
        }, 50)
    document.addEventListener('visibilitychange', reset)
    window.addEventListener('pageshow', reset)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', reset)
      window.removeEventListener('pageshow', reset)
    }
  }, [running, manual])
  const signalName = (
    <div className="fc-signal" role="status" aria-live="polite">
      {beto.sinais.map(([label], index) => (
        <span
          key={label}
          aria-current={signal === index ? 'step' : undefined}
          data-active={index <= signal}
        >
          <i />
          {label}
        </span>
      ))}
      <span className="sr-only">{beto.sinais[signal]?.[0]}</span>
    </div>
  )
  function start(step: boolean) {
    if (!ready) return
    setManual(step)
    origin.current = performance.now()
    setElapsed(0)
    run(true)
    align()
  }
  const text = report(done, seconds, help, result.time, signal)
  const pictures = beto.wait.filter((_, i) => i % 2 === Number(!good) && i < 8)
  function retry() {
    update({ [name + 'Retry']: true, ...(done === 'amanha' ? { nightSize: 'short' } : {}) })
    setElapsed(0)
    align()
  }
  if (done === 'deu')
    return (
      <>
        <Ask state={state} q={beto.questions[0]} next={title} tx={text} />
        <button type="button" className="fa-link" onClick={retry}>
          Tentar outro tamanho
        </button>
      </>
    )
  if (done) {
    const [h, p, f] = beto.fins[done]
    const effect = done === 'parou' || done === 'passou'
    return (
      <div className="fa-stack" ref={root}>
        <div className="fc-grid">
          <PictureView scene={done === 'passou' ? scene : good ? beto.wait[9] : beto.wait[10]} />
          <div className="fa-stack">
            {text && <p>{text}</p>}
            {done !== 'amanha' && signalName}
          </div>
        </div>
        <section className="fc-feedback">
          <h3>{h}</h3>
          <p>{p}</p>
          {effect && <p>{beto.meio.efeito[help]}</p>}
          <p>
            <b>Da próxima vez</b> {effect && !good ? beto.fazRuim : f}
          </p>
        </section>
        <div className="fa-line">
          <button type="button" className="sz-btn" onClick={retry}>
            {done === 'amanha' ? 'Tentar 1 segundo' : 'Tentar outro tamanho'}
          </button>
          <button type="button" className="fa-link" onClick={() => go(page + 1)}>
            {title}
          </button>
        </div>
      </div>
    )
  }
  if (running)
    return (
      <div ref={root} className="fc-grid">
        <PictureView
          scene={scene}
          preload={pictures}
          number={help === 0 ? Math.floor(elapsed) : undefined}
        />
        <div className="fa-stack">
          <div className="fc-time">
            <b>{Math.floor(elapsed)}</b> de {seconds} {seconds === 1 ? 'segundo' : 'segundos'}
            <progress max={seconds} value={elapsed} />
          </div>
          {signalName}
          <button
            type="button"
            className="sz-btn fc-stop"
            onClick={() =>
              tick(manual ? elapsed : (performance.now() - origin.current) / 1000, true)
            }
          >
            <Hand /> Paro aqui
          </button>
          <p>Olhe pro Beto. Quando aparecer um sinal, pare.</p>
          {manual && <Next label={beto.passo[1]} go={() => tick(elapsed + 1)} />}
        </div>
      </div>
    )
  const choices = beto.esperas[day]
  return (
    <div className="fc-grid" ref={root}>
      <PictureView scene={good ? beto.wait[0] : beto.wait[8]} preload={pictures} />
      <div className="fa-stack fc-setup">
        <h3>{choices.t}</h3>
        <Options
          options={choices.l}
          value={size}
          choose={(i) => {
            if (!good && i === 2) {
              update({ nightSize: 'tomorrow', night: 'amanha', nightTime: 0, nightRetry: false })
              align()
            } else update({ [name + 'Size']: sizes[i] ?? null })
          }}
        />
        <h3>{beto.meio.t}</h3>
        <Options
          options={beto.meio.l}
          value={help}
          choose={(i) => update({ [name + 'Help']: supports[i] ?? null })}
        />
        <button className="sz-btn" type="button" disabled={!ready} onClick={() => start(manual)}>
          <Play size={18} />
          Começar a espera
        </button>
        <button className="fa-link" type="button" disabled={!ready} onClick={() => start(true)}>
          {beto.passo[0]}
        </button>
      </div>
    </div>
  )
}
