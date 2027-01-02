import { freeDates, useLabels, uses } from '@sistemazero/core/course-tools/plan'
import {
  hours,
  type PlanDay,
  type PlanResult,
  type PlanView,
} from '@sistemazero/core/course-tools/plan-commands'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { Check } from 'lucide-react'
import { useContext, useEffect, useId, useRef, useState } from 'react'
import { apiSend } from '@/lib/api'
import { image } from '../definition'
import { dayName, TopicButton } from './first-days'
import { observations } from './observations'
import { type Content, CourseSlug, PlanViewer } from './screen-plan'

export type RecordProps = Content & { day: PlanDay }

function Speak({
  value,
  onChange,
  limit,
  field,
  busy,
}: {
  value: string
  onChange: (s: string) => void
  limit: number
  field: string
  busy: (b: boolean) => void
}) {
  const viewerId = useContext(PlanViewer)
  if (!viewerId) return null
  return (
    <VoiceInputButton
      viewerId={viewerId}
      value={value}
      maxLength={limit}
      onChange={onChange}
      onBusyChange={busy}
      onSpoken={() => {}}
      textareaId={field}
      label="Falar em vez de escrever"
    />
  )
}
const dateLabel = (date: string) => dayName(date) + ', ' + date.slice(8) + '/' + date.slice(5, 7)
const textOf = (d: PlanDay) => d.pergunta ?? d.frase
export function EditPhrase({ day, act, child, back, view }: RecordProps & { back: () => void }) {
  const field = useId()
  const [dictating, record] = useState(false)
  const [value, write] = useState(textOf(day))
  const [time, pick] = useState<(typeof hours)[number]>(
    hours.find((h) => h === day.when) ?? hours[0],
  )
  const [reset, revert] = useState(false)
  const presets = day.presets ?? []
  function setTime(h: (typeof hours)[number]) {
    write(value.replace(time, h))
    pick(h)
  }
  return (
    <div className="pl-form pl-stack" data-screen="frase">
      <header className="pl-row">
        <h3>A frase de {dayName(day.date)?.toLowerCase()}</h3>
        <button type="button" className="sz-btn-outline" onClick={back}>
          Voltar
        </button>
      </header>
      <label>
        Escreva do jeito que vocês falam
        <textarea
          rows={5}
          id={field}
          maxLength={240}
          disabled={dictating}
          value={value}
          onChange={(e) => {
            write(e.target.value)
            revert(false)
          }}
        />
      </label>
      <Speak
        value={value}
        onChange={(v) => {
          write(v)
          revert(false)
        }}
        field={field}
        limit={240}
        busy={record}
      />
      <small>{value.length} de 240</small>
      {day.kind === 'corrido' && (
        <div>
          <h3>Quando {child.answers.nome?.pronoun} vai te contar?</h3>
          <div className="pl-actions">
            {hours.map((h) => (
              <button type="button" key={h} aria-pressed={time === h} onClick={() => setTime(h)}>
                {h}
              </button>
            ))}
          </div>
        </div>
      )}
      {presets.length > 0 && (
        <div className="pl-stack">
          <h3>Ou use uma destas</h3>
          <p>
            Servem pra qualquer{' '}
            {
              {
                Assistir: 'vídeo',
                Jogar: 'jogo',
                Comunicar: 'conversa',
                Pesquisar: 'pesquisa',
                Criar: 'criação',
              }[day.use]
            }
            , mesmo que não seja de {view.names[day.topic]?.toLocaleLowerCase('pt-BR')}.
          </p>
          {presets.map((p) => {
            const text = day.when ? p.replace(day.when, time) : p
            return (
              <button
                type="button"
                key={text}
                className="pl-preset"
                aria-pressed={text === value}
                onClick={() => {
                  write(text)
                  revert(false)
                }}
              >
                {text}
              </button>
            )
          })}
        </div>
      )}
      {day.custom && (
        <button
          type="button"
          className="sz-btn-outline"
          onClick={() => {
            write(day.original ?? day.frase)
            pick(hours.find((h) => h === day.baseTime) ?? hours[0])
            revert(true)
          }}
        >
          Voltar pra frase do plano
        </button>
      )}
      <button
        type="button"
        className="sz-btn"
        disabled={dictating || !value.trim() || value.length > 240}
        onClick={() =>
          act({
            operation: 'phrase',
            date: day.date,
            phrase: reset ? undefined : value,
            when: day.kind === 'corrido' ? time : undefined,
          })
        }
      >
        <Check />
        Guardar a frase
      </button>
    </div>
  )
}

export function summary(day: PlanDay, girl: boolean) {
  const r = day.result
  if (!r) return 'Sem resposta. Se quiser, conte agora.'
  if (r.answer === 'later') return 'Não deu tempo'
  if (r.answer === 'no') return girl ? 'Ela não quis' : 'Ele não quis'
  return 'Deu certo'
}
export function storyText(day: PlanDay, girl: boolean) {
  const r = day.result
  if (!r || r.answer !== 'yes') return summary(day, girl)
  const options = observations(day.use, girl)
  return [r.note, ...r.observed.map((i) => options[i])].filter(Boolean).join('\n') || 'Deu certo'
}
function usePhrases(
  day: PlanDay,
  child: string,
  topic: number,
  use: PlanDay['use'],
  active: boolean,
  revision: string | null,
) {
  const slug = useContext(CourseSlug)
  const [reply, receive] = useState<PlanView['ideas']>()
  const [failed, fail] = useState(false)
  const [attempt, retry] = useState(0)
  useEffect(() => {
    if (!active) {
      receive(undefined)
      return
    }
    let current = true
    receive(undefined)
    fail(false)
    apiSend<PlanView>('/api/members/courses/' + encodeURIComponent(slug) + '/tools', 'PUT', {
      action: 'plan',
      operation: 'read',
      child,
      ideas: { date: day.date, topic, use },
    })
      .then((data) => {
        if (!current) return
        if (!data.ideas?.phrases.length || data.revision !== revision) fail(true)
        else receive(data.ideas)
      })
      .catch(() => {
        if (current) fail(true)
      })
    return () => {
      current = false
    }
  }, [slug, child, day.date, topic, use, active, revision, attempt])
  return { ideas: reply, failed, again: () => retry((n) => n + 1) }
}
type Answer = PlanResult['answer']
const answers = ['yes', 'no', 'later'] as const
export function Reflection(
  props: RecordProps & {
    initial?: Answer
    start?: (a: Answer) => void
    exit?: () => void
    details?: React.ReactNode
  },
) {
  const { day, child, view, act, initial, exit, details } = props
  const girl = child.answers.nome?.pronoun === 'ela',
    he = girl ? 'ela' : 'ele'
  const field = useId()
  const [dictating, record] = useState(false)
  const old = day.result
  const [answer, set] = useState<Answer | undefined>(initial ?? (exit ? old?.answer : undefined))
  const [checked, mark] = useState(old?.answer === 'yes' ? old.observed : [])
  const [note, type] = useState(old?.answer === 'yes' ? (old.note ?? '') : '')
  const [change, choose] = useState<Extract<PlanResult, { answer: 'no' }>['change']>(
    old?.answer === 'no' ? old.change : 'hora',
  )
  const topics = view.settings.topics
  const other = topics.find((n) => n !== day.topic) ?? day.topic
  const [topic, pick] = useState(old?.answer === 'no' ? (old.topic ?? other) : other)
  const [next, setNext] = useState(
    old?.answer === 'yes' && old.next !== undefined && topics.includes(old.next)
      ? old.next
      : day.topic,
  )
  const [nextUse, setUse] = useState(old?.answer === 'yes' ? (old.use ?? day.use) : day.use)
  const [option, setOption] = useState(0)
  const seen = useRef(new Set<string>())

  const [changing, changeNext] = useState(false)
  const { ideas, failed, again } = usePhrases(
    day,
    child.id,
    next,
    nextUse,
    answer === 'yes',
    view.revision,
  )
  const visible = ideas?.phrases[option]
  useEffect(() => {
    if (answer === 'yes' && visible) seen.current.add(visible)
  }, [visible, answer])
  function anotherPhrase() {
    if (!ideas) return
    const unseen = ideas.phrases.findIndex((p) => p !== visible && !seen.current.has(p))
    setOption(unseen >= 0 ? unseen : (option + 1) % ideas.phrases.length)
  }
  const [use, select] = useState(
    old?.answer === 'no' && old.use ? old.use : (uses.find((u) => u !== day.use) ?? day.use),
  )
  const [hour, when] = useState<(typeof hours)[number]>(
    old?.answer === 'no' && old.when ? old.when : (hours.find((h) => h !== day.when) ?? hours[0]),
  )
  const { free, same, tomorrow } = freeDates(
    view.today,
    view.scheduled ?? view.days.map((d) => d.date),
    view.settings.days,
    day.date,
  )
  const [target, move] = useState(
    old?.answer === 'later' && old.target > view.today ? old.target : free,
  )
  const isToday = view.today === day.date
  const options = observations(day.use, girl)
  const changeLabels = {
    hora: 'A hora',
    uso: 'O uso da tela',
    assunto: 'O interesse',
    nada: 'Nada, foi só um dia',
  } as const
  const interest = (n: number) => view.names[n]?.toLocaleLowerCase('pt-BR') ?? 'esse interesse'
  const nextDay = dayName(same)?.toLowerCase() ?? ''
  const article = nextDay === 'domingo' || nextDay === 'sábado' ? 'o' : 'a'
  const following = 'próxim' + article + ' ' + nextDay
  const descriptions = {
    hora: day.when
      ? 'Espero ' +
        (day.use === 'Assistir' ? 'o vídeo' : 'a atividade') +
        ' acabar e falo depois, ' +
        hour +
        '.'
      : 'Espero a atividade acabar e falo depois.',
    uso:
      'N' +
      article +
      ' ' +
      nextDay +
      ' ' +
      he +
      ' prefere ' +
      useLabels[use].toLowerCase() +
      '. O interesse continua ' +
      interest(day.topic) +
      '.',
    assunto:
      {
        Assistir: 'Continua assistindo',
        Jogar: 'Continua jogando',
        Comunicar: 'Continua conversando',
        Pesquisar: 'Continua pesquisando',
        Criar: 'Continua criando',
      }[day.use] +
      ', agora com ' +
      interest(topic) +
      '.',
    nada: 'A mesma frase volta n' + article + ' ' + following + '.',
  }
  const nextSubjects = (
    <div className="pl-actions">
      {topics
        .filter((id) => id !== day.topic)
        .map((id) => (
          <TopicButton id={id} key={id} selected={id === topic} toggle={() => pick(id)} />
        ))}
    </div>
  )
  const save = () => {
    const result: PlanResult =
      answer === 'yes'
        ? { answer, observed: checked, note: note.trim() || undefined, next, use: nextUse, option }
        : answer === 'no'
          ? {
              answer,
              change,
              when: change === 'hora' ? hour : undefined,
              use: change === 'uso' ? use : undefined,
              topic: change === 'assunto' ? topic : undefined,
            }
          : { answer: 'later', target }
    return act({ operation: 'result', date: day.date, result })
  }
  return (
    <section
      className={props.start ? 'pl-stack pl-feedback pl-invite' : 'pl-stack pl-feedback'}
      data-screen={answer ?? 'responder'}
    >
      <header className="pl-row">
        <h2>{answer || exit ? 'Como foi?' : 'Já tentou? Conte como foi'}</h2>
        {(exit || answer) && (
          <button
            type="button"
            className="sz-btn-outline"
            onClick={() => (exit ? exit() : set(undefined))}
          >
            Voltar
          </button>
        )}
      </header>
      {exit && !initial && (
        <p>
          <b>{dateLabel(day.date)}</b> · {useLabels[day.use]}
          <br />“{textOf(day)}”
        </p>
      )}
      <section className="pl-story">
        <div>
          {answers.map((a, i) => (
            <button
              type="button"
              className="pl-answer"
              key={a}
              disabled={dictating}
              aria-pressed={(answer ?? old?.answer) === a}
              onClick={() => (props.start ? props.start(a) : set(a))}
            >
              <img
                width={40}
                height={40}
                alt=""
                src={image(['estrela', 'vento', 'relogio'][i] ?? 'estrela')}
              />
              {(answer ?? old?.answer) === a && <Check className="pl-selected" aria-hidden />}
              <span>
                {['Deu certo', girl ? 'Ela não quis' : 'Ele não quis', 'Não deu tempo'][i]}
              </span>
            </button>
          ))}
        </div>
      </section>
      {!answer && old && (
        <div className="pl-stack">
          <p>{storyText(day, girl)}</p>
          <p>{day.changeText}</p>
          <button
            type="button"
            className="sz-btn-outline"
            onClick={() => (props.start ? props.start(old.answer) : set(old.answer))}
          >
            Trocar resposta
          </button>
        </div>
      )}
      {answer === 'yes' && (
        <>
          <div>
            <h3>O que {he} fez?</h3>
            <p>Toque no que aconteceu. Se quiser, conte com as suas palavras.</p>
          </div>
          <div className="pl-actions">
            {options.map((text, i) => (
              <button
                key={text}
                type="button"
                aria-pressed={checked.includes(i)}
                onClick={() =>
                  mark(checked.includes(i) ? checked.filter((n) => n !== i) : [...checked, i])
                }
              >
                {checked.includes(i) && <Check />}
                {text}
              </button>
            ))}
          </div>
          <label>
            Conte com as suas palavras
            <textarea
              rows={3}
              maxLength={300}
              id={field}
              disabled={dictating}
              value={note}
              onChange={(e) => type(e.target.value)}
            />
          </label>
          <Speak value={note} onChange={type} field={field} limit={300} busy={record} />
          {details}
          <section className="pl-box pl-mist pl-stack">
            <h3>
              N{article} {following}
            </h3>
            {failed ? (
              <div role="alert">
                Abra o plano de novo pra conferir a frase.
                <button type="button" onClick={again}>
                  Tentar de novo
                </button>
              </div>
            ) : !ideas ? (
              <p role="status">Buscando a frase…</p>
            ) : (
              <>
                <p>
                  {ideas.locked
                    ? 'Essa frase já estava guardada.'
                    : (nextUse === day.use ? 'Continua em ' : 'Muda pra ') +
                      useLabels[nextUse].toLowerCase() +
                      ', agora com ' +
                      interest(next) +
                      '.'}
                </p>
                <p className="pl-quote" data-preview={ideas.date} aria-live="polite">
                  “{ideas.phrases[option]}”
                </p>
                {!ideas.locked && (
                  <>
                    <div className="pl-actions">
                      {ideas.phrases.length > 1 && (
                        <button type="button" onClick={anotherPhrase}>
                          Outra frase
                        </button>
                      )}
                      <button
                        type="button"
                        aria-expanded={changing}
                        onClick={() => changeNext(!changing)}
                      >
                        Mudar o uso ou o interesse
                      </button>
                    </div>
                    {changing && (
                      <div className="pl-actions">
                        {uses.map((u) => (
                          <button
                            type="button"
                            key={u}
                            aria-pressed={nextUse === u}
                            onClick={() => {
                              setUse(u)
                              setOption(0)
                            }}
                          >
                            {useLabels[u]}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="pl-actions" data-topics>
                      {topics.map((id) => (
                        <TopicButton
                          key={id}
                          id={id}
                          selected={id === next}
                          toggle={() => {
                            setNext(id)
                            setOption(0)
                          }}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </section>
        </>
      )}
      {answer === 'no' && (
        <>
          <div>
            <h3>O convite continua de pé</h3>
            <p>Você pode dizer “Tá bom. Se der vontade, depois você me chama.”</p>
          </div>
          <h3>O que você quer mudar na próxima?</h3>
          <div className="pl-stack pl-explanations">
            {(['hora', 'uso', 'assunto', 'nada'] as const).map((key) => (
              <div key={key} className="pl-stack">
                {' '}
                <button
                  className="pl-explain"
                  type="button"
                  disabled={key === 'assunto' && topics.length < 2}
                  aria-pressed={change === key}
                  onClick={() => choose(key)}
                >
                  {change === key && <Check />}
                  <span>
                    <b>{changeLabels[key]}</b>
                    <small>{descriptions[key]}</small>
                  </span>
                </button>
                {change === key && key === 'hora' && (
                  <div className="pl-actions">
                    {hours.map((h) => (
                      <button
                        type="button"
                        key={h}
                        aria-pressed={h === hour}
                        onClick={() => when(h)}
                      >
                        {h}
                      </button>
                    ))}
                  </div>
                )}
                {change === key && key === 'uso' && (
                  <div className="pl-actions">
                    {uses
                      .filter((u) => u !== day.use)
                      .map((u) => (
                        <button
                          type="button"
                          key={u}
                          aria-pressed={u === use}
                          onClick={() => select(u)}
                        >
                          {useLabels[u]}
                        </button>
                      ))}
                  </div>
                )}
                {change === key && key === 'assunto' && nextSubjects}
              </div>
            ))}
          </div>
        </>
      )}
      {answer === 'later' && (
        <>
          <div>
            <h3>Acontece</h3>
            <p>A frase não se perde. Ela espera o próximo dia que der.</p>
          </div>
          <h3>Pra quando ela vai?</h3>
          {[...new Set([free, same])].map((t) => (
            <button
              type="button"
              className="pl-explain"
              key={t}
              aria-pressed={target === t}
              onClick={() => move(t)}
            >
              {t === target && <Check />}
              <span>
                <b>
                  {t === same
                    ? article.toUpperCase() + ' ' + following
                    : t === tomorrow
                      ? 'Amanhã'
                      : dayName(t)}
                </b>
                <small>
                  {t === same
                    ? 'Entra no lugar da que ia vir.'
                    : dayName(t) + ' ainda não tem nada no plano.'}
                </small>
              </span>
            </button>
          ))}
        </>
      )}
      {answer && (
        <button
          type="button"
          className="sz-btn"
          disabled={
            dictating ||
            (failed && answer === 'yes') ||
            (answer === 'yes' && !ideas?.phrases[option])
          }
          onClick={save}
        >
          <Check />
          {answer === 'yes' ? 'Tá bom assim' : 'Guardar'}
        </button>
      )}
      {!isToday && !old && !answer && <p>Se quiser, conte agora.</p>}
    </section>
  )
}
