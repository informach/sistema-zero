'use client'
import { useSceneVoice } from '@sistemazero/member-shell/components/use-scene-voice'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  ChevronRight,
  CirclePlay,
  RotateCcw,
  School,
  Tablet,
  Volume2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cursoHref } from '@/lib/familia-routes'
import { ChildForm, ChildSelector, type Suggestion, useProfiles } from '../profiles'
import { ToolHeader, ToolPath } from '../tool-header'
import { type Item, type Material, pronome, resposta } from './frase'
import { linkedLesson } from './lesson'
import { Protecao } from './protecao'
import { useScenes } from './scenes'
import '../game.css'
import './dizer.css'

const uses = [
  ['Assistir', 'Assistindo', 'filme', '#ffe3c2'],
  ['Jogar', 'Jogando', 'jogar', '#ffedb0'],
  ['Comunicar', 'Conversando', 'fala', '#d2f2e6'],
  ['Pesquisar', 'Pesquisando', 'busca', '#dbe9ff'],
  ['Criar', 'Criando', 'desenhotela', '#e8ddff'],
] as const
type Use = (typeof uses)[number]
type Props = {
  slug: string
  course: string
  material: Material
  preview?: boolean
  suggestions?: Suggestion[]
  outline?: { id: string; completed: boolean }[]
  lessons?: Record<string, { number: number; id: string; completed: boolean }>
}
const title = 'O que eu digo agora?'
const second = 'O que aconteceu?'
const safety = 'Aconteceu algo estranho'
function localVoice() {
  return window.speechSynthesis?.getVoices().find((v) => v.lang.toLowerCase().startsWith('pt'))
    ?.localService
}
export function Dizer({
  slug,
  course,
  material,
  preview,
  suggestions,
  lessons,
  outline = [],
}: Props) {
  const profile = useProfiles(slug, preview)
  const { child, state, error, load } = profile
  const voice = useSceneVoice()
  const { parar } = voice
  const [useChoice, choose] = useState<Use>()
  const [item, select] = useState<Item>()
  const [short, time] = useState(true)
  const [help, protect] = useState(false)
  const [offlineVoice, allow] = useState(false)
  const frame = useRef<HTMLDivElement>(null)
  const girl = child?.answers.nome?.pronoun === 'ela'
  const age = child?.answers.idade
  const first = child?.answers.nome?.first
  const topic = child?.answers.assunto?.[0]
  const question = 'O que ' + (girl ? 'a ' : 'o ') + first + ' tá fazendo na tela?'
  const options = material.items.filter((s) => s.uso === useChoice?.[0])
  const answer =
    item && age
      ? resposta(item, age, girl, short, topic === undefined ? null : material.topics[topic])
      : undefined
  const images = useScenes(uses)
  const lesson =
    useChoice &&
    (lessons?.[useChoice[0]] ?? linkedLesson(useChoice[0], outline, state?.activityLessons))
  const step = help ? 3 : item ? 2 : useChoice ? 1 : 0
  const focus = useRef(false)
  useEffect(() => {
    const update = () => allow(!!localVoice())
    update()
    window.speechSynthesis?.addEventListener?.('voiceschanged', update)
    return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', update)
  }, [])
  useEffect(() => {
    const back = (event: PopStateEvent) => {
      parar()
      const next = event.state?.dizer ?? 0
      focus.current = true
      protect(next === 3)
      if (next < 2) select(undefined)
      if (next < 1) choose(undefined)
    }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [parar])
  useEffect(() => {
    if (!focus.current) return
    focus.current = false
    frame.current
      ?.querySelector<HTMLElement>('[data-current],.dz-shield')
      ?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  })
  // O histórico só conhece o passo. Toda a escolha vive neste componente.
  function advance(next: number) {
    parar()
    focus.current = true
    if (next > step)
      history.pushState(
        { dizer: next },
        '',
        next === 3 ? cursoHref(slug) + '/aconteceu-algo-estranho' : location.href,
      )
    if (next < step) history.go(next - step)
  }
  function listen(lines: string[]) {
    return voice.temVoz && offlineVoice ? (
      <button
        type="button"
        className="sz-btn-outline"
        onClick={() => (voice.falando ? parar() : localVoice() && voice.falar(lines))}
      >
        <Volume2 />
        {voice.falando ? 'Parar' : 'Ouvir'}
      </button>
    ) : null
  }
  function picture(s: Item) {
    const src = images[s.uso + (girl ? 'ela' : 'ele') + options.indexOf(s)]
    return <img className="dz-scene" src={src} alt="" width="122" height="88" />
  }
  const ready = !!first && !!age
  return (
    <div ref={frame} className="sentry-block" data-sentry-block="">
      {help ? (
        <Protecao slug={slug} course={course} girl={girl} back={() => history.back()} />
      ) : (
        <div
          className="gj dizer"
          data-step={step}
          onClickCapture={(e) => {
            if ((e.target as Element).closest('.tool-child')) parar()
          }}
        >
          <ToolPath slug={slug} course={course} name={title} />
          <div className="sz-card gj-main">
            <ToolHeader
              art="fala"
              name={title}
              intro="Uma frase pra hora em que você não sabe o que falar."
              purpose={
                'Ajudar ' +
                (girl ? 'sua filha' : 'seu filho') +
                ' na hora, sem dar a resposta pronta.'
              }
              child={
                ready ? (
                  <ChildSelector
                    question="Pra quem é a frase?"
                    profile={profile}
                    suggestions={suggestions}
                  />
                ) : null
              }
              actions={
                ready ? (
                  <>
                    {listen(
                      useChoice
                        ? [second, ...options.map((s) => pronome(s.nome, girl))]
                        : [question, ...uses.map((u) => u[1])],
                    )}
                    {useChoice && (
                      <button type="button" className="sz-btn-outline" onClick={() => advance(0)}>
                        <RotateCcw />
                        Começar de novo
                      </button>
                    )}
                  </>
                ) : null
              }
            />
            {error ? (
              <div className="dz-loading">
                Não deu pra abrir agora.{' '}
                <button type="button" className="sz-btn-outline" onClick={load}>
                  Tentar de novo
                </button>
              </div>
            ) : !state ? (
              <div className="dz-loading" role="status">
                Carregando…
              </div>
            ) : !ready ? (
              <div className="dz-form">
                <ChildForm profile={profile} child={child} suggestions={suggestions} />
              </div>
            ) : (
              <>
                <section className="dz-start">
                  <h2 tabIndex={-1} data-current={step === 0 || undefined}>
                    {question}
                  </h2>
                  <div className="dz-uses">
                    {uses.map((u) => (
                      <button
                        type="button"
                        key={u[0]}
                        style={{ backgroundColor: u[3] }}
                        aria-pressed={u === useChoice}
                        onClick={() => {
                          if (u === useChoice) return
                          advance(1)
                          choose(u)
                          select(undefined)
                        }}
                      >
                        <img alt="" src={'/dizer/' + u[2] + '.svg'} width="54" />
                        {u[1]}
                        {u === useChoice && <Check />}
                      </button>
                    ))}
                  </div>
                </section>
                {useChoice && (
                  <div className="dz-body">
                    <section className="dz-list">
                      <div className="dz-strip" style={{ background: useChoice[3] }}>
                        <img src={'/dizer/' + useChoice[2] + '.svg'} alt="" width="40" />
                        {useChoice[1]}
                        <button className="sz-btn-outline" type="button" onClick={() => advance(0)}>
                          Trocar
                        </button>
                      </div>
                      <h2 tabIndex={-1} data-current={step === 1 || undefined}>
                        {second}
                      </h2>
                      <div className="dz-options">
                        {options.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            aria-pressed={item === s}
                            onClick={() => {
                              advance(2)
                              select(s)
                            }}
                          >
                            {picture(s)}
                            <span>{pronome(s.nome, girl)}</span>
                            {item === s ? <Check /> : <ChevronRight />}
                          </button>
                        ))}
                      </div>
                      <p>
                        Aconteceu outra coisa?{' '}
                        <a href={cursoHref(slug) + '#duvidas'}>Conte pra nossa equipe</a>
                      </p>
                    </section>
                    {answer && item && (
                      <section className="dz-result">
                        <h2>O que você pode dizer</h2>
                        <div className="dz-card" aria-live="polite">
                          <header style={{ background: useChoice[3] }}>
                            {picture(item)}
                            <div>
                              {useChoice[1]}
                              <h3 data-current tabIndex={-1}>
                                {answer.name}
                              </h3>
                            </div>
                            <button
                              className="sz-btn-outline"
                              type="button"
                              onClick={() => advance(1)}
                            >
                              Trocar
                            </button>
                          </header>
                          <div className="dz-time" style={{ background: useChoice[3] }}>
                            <div>
                              {['Só um minutinho', 'Dá pra sentar'].map((label, i) => (
                                <button
                                  key={label}
                                  type="button"
                                  aria-pressed={short === (i === 0)}
                                  onClick={() => {
                                    parar()
                                    time(i === 0)
                                  }}
                                >
                                  {label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="dz-say">
                            <strong>Fale do seu jeito</strong>
                            <blockquote>“{answer.phrase}”</blockquote>
                            <p>
                              <strong>Depois</strong>
                              {answer.after}
                            </p>
                            {listen([answer.phrase, answer.after])}
                          </div>
                          <p className="dz-alt">
                            <strong>{answer.condition}</strong>“{answer.alternative}”
                          </p>
                          {answer.warning && (
                            <div className="dz-warning">
                              {answer.warning}
                              {answer.safety && (
                                <button
                                  className="sz-btn-outline"
                                  type="button"
                                  onClick={() => {
                                    advance(3)
                                    protect(true)
                                  }}
                                >
                                  Abrir “{safety}”<ArrowRight />
                                </button>
                              )}
                            </div>
                          )}
                          {lesson && (
                            <div className="dz-lesson">
                              {lesson.completed ? (
                                <a href={cursoHref(slug, lesson.id)}>
                                  <CirclePlay />
                                  Rever isso na aula {lesson.number}
                                </a>
                              ) : (
                                <>
                                  <BookOpen />A aula {lesson.number} vai mostrar mais sobre isso
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </section>
                    )}
                  </div>
                )}
                {answer && (
                  <>
                    <div className="dz-skills">
                      <div>
                        <Tablet />
                        <p>
                          <strong>A tela permite</strong>
                          {answer.allows}
                        </p>
                      </div>
                      <div>
                        <Brain />
                        <p>
                          <strong>{girl ? 'Ela' : 'Ele'} exercita</strong>
                          <b>{answer.skill}.</b> {answer.meaning}
                        </p>
                      </div>
                      <div>
                        <School />
                        <p>
                          <strong>Onde isso ajuda</strong>
                          {answer.helps}
                        </p>
                      </div>
                    </div>
                    <button
                      className="sz-btn-outline dz-another"
                      type="button"
                      onClick={() => advance(1)}
                    >
                      <ArrowLeft />
                      Ver outra situação
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
