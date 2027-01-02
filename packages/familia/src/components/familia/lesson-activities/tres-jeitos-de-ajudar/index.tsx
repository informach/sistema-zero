import { Check, Eye, RefreshCw, RotateCcw } from 'lucide-react'
import { useRef, useState } from 'react'
import { LastIdea, useAgreement } from '../home'
import {
  Art,
  Bar,
  Frame,
  Listen,
  Next,
  Options,
  Outcome,
  type Profile,
  type Props,
  Reveal,
  Say,
} from '../shared'
import { days, methods, week } from './content'

import { scenes } from './scenes'

function dayScenes(day: number) {
  return day === 2 ? scenes.sexta : day === 3 ? scenes.sabado : undefined
}
function Reaction({ day, option, text }: { day: number; option: number; text: string }) {
  const result = dayScenes(day)?.[option + 1]
  if (!result) return <Say text={text} />
  return (
    <div className="fa-two fa-result">
      <div className="fa-tablet">
        <Art {...result} size={720} />
      </div>
      <Say text={text} />
    </div>
  )
}
const preferences = ['tempo', 'corrido', 'parar'] as const
function Home({ activity, profile }: { activity: Props; profile: Profile }) {
  const promise = useAgreement(profile, activity, 'days')
  const { child, send } = profile
  const [pending, setPending] = useState<number>()
  const [failed, fail] = useState(false)
  const savedIdea =
    activity.answers.ideaChild === (child?.id ?? null) ? activity.answers.idea : undefined
  const [ideaIndex, rotate] = useState(typeof savedIdea === 'number' ? savedIdea : undefined)
  const name = child?.answers.nome
  const female = name?.pronoun === 'ela'
  const who = name ? (female ? 'a ' : 'o ') + name.first : 'seu filho'
  const saved = child?.answers.participar
  const selected =
    pending ??
    (saved
      ? preferences.indexOf(saved)
      : !child && typeof activity.answers.day === 'number'
        ? activity.answers.day
        : -1)
  const index = ideaIndex ?? (selected < 0 ? 1 : selected)
  const day = days[index] ?? days[1]
  const personalize = (s: string) => (female ? s.replace(/\bele\b/g, 'ela') : s)
  const [trying, agree] = useState(typeof savedIdea === 'number')
  async function pick(i: number) {
    if (pending !== undefined && !failed && child) return
    const { idea, ideaChild, ...remaining } = activity.answers
    if (idea !== undefined) activity.onChange(remaining)
    rotate(i)
    agree(false)
    fail(false)
    setPending(i)
    if (!child) {
      activity.onChange({ ...remaining, day: i })
      return
    }
    try {
      await send({
        action: 'activity',
        child: child.id,
        lessonId: activity.lessonId,
        blockId: activity.blockId,
        data: { participar: preferences[i] },
      })
      setPending(undefined)
    } catch {
      fail(true)
    }
  }
  return (
    <div className="fa-home fa-stack">
      <div className="fa-line">
        <Art id="lar" />
        <div>
          <h3>Leve pra casa</h3>Pra próxima vez que {who} travar num jogo ou num desenho.
        </div>
      </div>
      <b>Como costuma ser um dia comum na sua casa?</b>
      <div className="fa-line">
        {days.map((d, i) => (
          <button
            type="button"
            key={d.label}
            disabled={!!child && pending !== undefined && !failed}
            aria-pressed={selected === i}
            onClick={() => pick(i)}
          >
            <Art id={['coracao', 'fala', 'estrela'][i] ?? 'estrela'} size={28} />
            {d.label}
            {selected === i && <Check size={16} />}
          </button>
        ))}
      </div>
      {failed && pending !== undefined && (
        <p role="alert">
          Não deu pra guardar agora. Suas escolhas continuam aqui.{' '}
          <button type="button" onClick={() => pick(pending)}>
            Tentar guardar
          </button>
        </p>
      )}
      {selected >= 0 && <p>{personalize((days[selected] ?? days[1]).line)}</p>}
      <div className="fa-paper fa-stack">
        <h3>{day.phrase}</h3>
        <div className="fa-two">
          <p>
            <b>Depois</b>
            {personalize(day.after)}
          </p>
          <p>
            <b>Repare se</b>
            {personalize(day.watch)}
          </p>
        </div>
        <div className="fa-line">
          <button
            className="sz-btn"
            type="button"
            disabled={trying || promise.pending}
            onClick={() =>
              promise.remember(index, true, () => {
                agree(true)
                activity.onChange({
                  ...activity.answers,
                  idea: index,
                  ideaChild: child?.id ?? null,
                })
              })
            }
          >
            <Check size={18} />
            {trying ? 'Combinado. A gente pergunta como foi.' : 'Vou tentar'}
          </button>
          <button
            type="button"
            className="sz-btn-outline"
            onClick={() =>
              promise.remember(index, false, () => {
                rotate((index + 1) % days.length)
                agree(false)
                const { idea, ideaChild, ...rest } = activity.answers
                activity.onChange(rest)
              })
            }
          >
            <RefreshCw size={16} />
            Outra ideia
          </button>
          {promise.notice}
          <Listen
            read={() =>
              personalize(day.phrase + ' Depois: ' + day.after + ' Repare se ' + day.watch)
            }
          />
        </div>
      </div>
    </div>
  )
}
function Summary({ activity, profile }: { activity: Props; profile: Profile }) {
  const results = week.map(
    (item, i) => item.choices[Number(activity.answers['phrase' + i])] ?? item.choices[0],
  )
  return (
    <>
      <h3>
        Na mesma semana, {results.every((r) => r.independent) ? 'você usou' : 'couberam'} os três
        jeitos
      </h3>
      <div className="fa-two">
        {week.map((item, i) => {
          const r = results[i] ?? item.choices[0]
          const method = item.method
          const [art, label] = methods[method]
          return (
            <article className="fa-summary fa-stack" key={item.day}>
              <b>{item.day}</b>
              <p>{item.summary}</p>
              <div className="fa-line">
                <Art id={art} />
                <div>
                  <b>{method === 2 ? 'Atividade que orienta' : label}</b>
                  {r.line}
                </div>
              </div>
              <Bar parts={r.parts} small />
              <p className="fa-paper">
                <b>A tela {r.independent ? 'permitiu' : 'permite'}</b>{' '}
                {item.allows.charAt(0).toLowerCase() + item.allows.slice(1)}.{' '}
                {r.independent ? 'Ele exercitou' : 'Quando é ele que pensa, exercita'}{' '}
                <strong>{item.skill}</strong>.
              </p>
            </article>
          )
        })}
      </div>
      <div className="fa-legend">
        {[
          'Você',
          'A atividade',
          ...(results.some((r) => r.parts.some((p) => p.who === 'A irmã')) ? ['A irmã'] : []),
          'Dedé',
        ].map((who) => (
          <span key={who}>
            <i data-person={who} />
            {who} pensou
          </span>
        ))}
      </div>
      <Home key={profile.child?.id ?? 'guest'} profile={profile} activity={activity} />
      <button className="fa-link" type="button" onClick={() => activity.onChange({})}>
        <RotateCcw size={17} />
        Fazer de novo
      </button>
    </>
  )
}
export default function Week(activity: Props) {
  const { answers, onChange } = activity
  const step = Number(answers.step) || 0
  const item = week[step] ?? week[0]
  const method = Number(answers['method' + step])
  const phrase = Number(answers['phrase' + step])
  const choice = item?.choices[phrase]
  const before = dayScenes(step)?.[0]
  const [others, toggle] = useState(false)
  const heading = useRef<HTMLDivElement>(null)
  function move(next: number) {
    toggle(false)
    onChange({ ...answers, step: next, completed: next === 4 })
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true })
      heading.current?.scrollIntoView({ block: 'start' })
    })
  }
  return (
    <Frame
      activity={activity}
      title="Três jeitos de ajudar"
      art="volta"
      goal="Escolher a ajuda que faz a tela trabalhar a favor do seu filho, no tempo que você tem."
    >
      {(profile) => (
        <div
          ref={heading}
          tabIndex={-1}
          className="fa-stack"
          role="group"
          aria-label={step === 4 ? 'A semana inteira' : (item?.day ?? 'A semana inteira')}
        >
          <LastIdea profile={profile} activity={activity} />
          {step === 4 ? (
            <Summary profile={profile} activity={activity} />
          ) : (
            <>
              <nav className="fa-week" aria-label="Momentos da semana">
                {week.map((d, i) => (
                  <button
                    key={d.day}
                    type="button"
                    aria-current={step === i ? 'step' : undefined}
                    data-done={answers['phrase' + i] !== undefined}
                    disabled={
                      i !== step &&
                      answers['phrase' + i] === undefined &&
                      (i === 0 || answers['phrase' + (i - 1)] === undefined)
                    }
                    onClick={() => move(i)}
                  >
                    <b>
                      {answers['phrase' + i] !== undefined && (
                        <Check aria-label="Feito" size={14} />
                      )}
                      {d.day.slice(0, 3)}
                    </b>
                    {d.day.split(', ')[1]}
                  </button>
                ))}
              </nav>
              <div className="fa-two fa-scene">
                <div className="fa-tablet">
                  {step === 0 ? (
                    <div className="fa-messages">
                      {['Travei na fase do rio', 'O barco vira toda hora!'].map((t) => (
                        <p key={t}>
                          <b>Dedé</b>
                          {t}
                        </p>
                      ))}
                    </div>
                  ) : (
                    <Art
                      {...(before ?? {
                        id: 'ponte',
                        alt: 'Uma ponte de blocos com um pedaço caído no meio',
                      })}
                      size={720}
                    />
                  )}
                </div>
                <div className="fa-stack">
                  <p>
                    <b>{item.day}.</b> {item.scene}
                  </p>
                  {item.message && <Say text={item.message} />}
                </div>
              </div>
              <div className="fa-stack">
                <h3>O que cabe agora?</h3>
                <div className="fa-methods">
                  {methods.map(([art, label, hint], i) => (
                    <button
                      type="button"
                      aria-pressed={method === i}
                      key={art}
                      onClick={() => onChange({ ...answers, ['method' + step]: i })}
                    >
                      <Art id={art} />
                      <span>
                        <b>{label}</b>
                        {hint}
                      </span>
                      {method === i && <Check size={18} />}
                    </button>
                  ))}
                </div>
                {item.hints[method] && <p role="status">{item.hints[method]}</p>}
              </div>
              {methods[method] && (
                <Reveal>
                  <h3>{item.question}</h3>
                  <Options
                    options={item.choices.map((c) => c.phrase)}
                    value={phrase}
                    choose={(i) => onChange({ ...answers, ['phrase' + step]: i })}
                  />
                  {choice && (
                    <Reveal>
                      <div className="fa-response fa-stack">
                        <Reaction day={step} option={phrase} text={choice.reaction} />
                        <Bar parts={choice.parts} />
                      </div>
                      <Outcome
                        skill={
                          ['Raciocínio.', 'Flexibilidade.', 'Criatividade.', 'Planejamento.'][step]
                        }
                        texts={item.concepts}
                        adult={!choice.independent}
                      />
                      <div className="fa-line">
                        <Next label={item.next} go={() => move(step + 1)} />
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
                        item.choices.map((c, i) =>
                          c === choice ? null : (
                            <div className="fa-response fa-stack" key={c.phrase}>
                              <b>{c.phrase}</b>
                              <Reaction day={step} option={i} text={c.reaction} />
                              <Bar parts={c.parts} />
                            </div>
                          ),
                        )}
                    </Reveal>
                  )}
                </Reveal>
              )}
            </>
          )}
        </div>
      )}
    </Frame>
  )
}
