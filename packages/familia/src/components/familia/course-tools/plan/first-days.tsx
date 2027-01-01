import { topicIds } from '@sistemazero/core/course-tools'
import { type Kind, kinds } from '@sistemazero/core/course-tools/plan'
import type { PlanSettings } from '@sistemazero/core/course-tools/plan-commands'
import { ArrowRight, Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { image } from '../definition'
import { matchingThemes, themeOf, topicOf } from '../material'
import type { Content } from './screen-plan'

export const labels = { tempo: 'Com tempo', corrido: 'Corrido', parar: 'Sem poder parar' }
export const weekdays = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
export const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay()
export const dayName = (date: string) => weekdays[weekday(date)]
const art = { tempo: 'coracao', corrido: 'fala', parar: 'estrela' }

export function KindPicker({ value, select }: { value: Kind; select: (k: Kind) => void }) {
  return (
    <div className="pl-kinds" role="group" aria-label="Como você vai estar?">
      {kinds.map((k) => (
        <button key={k} type="button" aria-pressed={k === value} onClick={() => select(k)}>
          <img alt="" src={`/plano/${art[k]}.svg`} />
          {labels[k]}
        </button>
      ))}
    </div>
  )
}

export function Scene({ kind, girl }: { kind: Kind; girl: boolean }) {
  return (
    <div
      className={`pl-scene ${kind}`}
      style={{
        backgroundImage: kind === 'corrido' ? 'url(/plano/cozinha.svg)' : 'url(/plano/sala.svg)',
      }}
      aria-hidden="true"
    >
      {kind !== 'parar' && <img className="pl-adult" alt="" src="/plano/julio.svg" />}
      {kind !== 'corrido' && (
        <img className="pl-kid" alt="" src={girl ? '/plano/debinha.svg' : '/plano/dede.svg'} />
      )}
      <img
        alt=""
        className="pl-item"
        src={
          kind === 'tempo'
            ? image('tablet')
            : `/plano/${kind === 'corrido' ? 'panela' : 'separada'}.svg`
        }
      />
    </div>
  )
}

export function TopicButton({
  id,
  selected,
  toggle,
}: {
  id: number
  selected: boolean
  toggle: () => void
}) {
  const theme = themeOf(id)
  return (
    <button type="button" className="pl-topic" aria-pressed={selected} onClick={toggle}>
      <img alt="" src={image(theme.key)} width="28" height="24" />
      {theme.name}
    </button>
  )
}

function flip<T>(items: T[], value: T) {
  return items.includes(value) ? items.filter((x) => x !== value) : [...items, value]
}

export function FirstDays({ child, view, act }: Content) {
  const { settings, choices } = view
  const { nome } = child.answers
  const girl = nome?.pronoun === 'ela'
  const [topics, setTopics] = useState(settings.topics)
  const [skills, setSkills] = useState(settings.skills)
  const [days, mark] = useState<PlanSettings['days']>(settings.days)
  const [picker, open] = useState<'topics' | 'skills'>()
  const [query, search] = useState('')
  const matches = matchingThemes(query)
    .map(topicOf)
    .filter((id) => topicIds[id])
  const valid = !!days.length && !!topics.length
  const change = (weekday: number, kind?: Kind) => {
    const next = days.filter((d) => d.weekday !== weekday)
    mark(kind ? [...next, { weekday, kind }] : next)
  }
  return (
    <div className="pl-stack pl-first" data-screen="dias">
      <p className="pl-purpose">
        <strong>Pra quê: </strong>Usar a tela a favor {girl ? 'dela' : 'dele'} no dia que você tem,
        e ajustar com o que aconteceu.
      </p>
      <section className="pl-box pl-sun pl-stack">
        <div>
          <h2>
            O plano já conhece {girl ? 'a' : 'o'} {nome?.first}
          </h2>
          <p>Entra tudo o que você marcou nas aulas. Toque pra tirar ou acrescentar.</p>
        </div>
        <div className="pl-pair">
          <div>
            <h3>Do que {girl ? 'ela' : 'ele'} gosta</h3>
            <div className="pl-actions">
              {topics.map((n) => (
                <TopicButton key={n} id={n} selected toggle={() => setTopics(flip(topics, n))} />
              ))}
              <button
                type="button"
                className="sz-btn-outline"
                aria-expanded={picker === 'topics'}
                onClick={() => open(picker === 'topics' ? undefined : 'topics')}
              >
                <Plus />
                Outro
              </button>
            </div>
            {picker === 'topics' && (
              <div className="pl-picker">
                <label>
                  Procure um interesse
                  <input type="search" value={query} onChange={(e) => search(e.target.value)} />
                </label>
                <div className="pl-actions">
                  {matches
                    .filter((id) => !topics.includes(id))
                    .map((id) => (
                      <TopicButton
                        key={id}
                        id={id}
                        selected={false}
                        toggle={() => {
                          setTopics([...topics, id])
                          open(undefined)
                          search('')
                        }}
                      />
                    ))}
                </div>
                {!matches.length && <p role="status">Tente outro nome pra esse interesse.</p>}
              </div>
            )}
          </div>
          <div>
            <h3>O que vale a pena exercitar</h3>
            <div className="pl-actions">
              {(Object.keys(choices) as typeof skills)
                .filter((s) => skills.includes(s) || picker === 'skills')
                .map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="pl-topic"
                    aria-pressed={skills.includes(s)}
                    onClick={() => setSkills(flip(skills, s))}
                  >
                    {skills.includes(s) && <Check />}
                    {choices[s]}
                  </button>
                ))}
              <button
                type="button"
                className="sz-btn-outline"
                aria-expanded={picker === 'skills'}
                onClick={() => open(picker === 'skills' ? undefined : 'skills')}
              >
                <Plus />
                Outra
              </button>
            </div>
          </div>
        </div>
      </section>
      <section className="pl-box pl-mist pl-stack">
        <div>
          <h2>Em quais dias você quer usar o plano?</h2>
          <p>Marque só os que dão. Um dia já vale. Depois diga como você vai estar em cada um.</p>
        </div>
        <div className="pl-days">
          {[1, 2, 3, 4, 5, 6, 0].map((n) => {
            const kind = days.find((d) => d.weekday === n)?.kind
            return (
              <div key={n} className="pl-date">
                <button
                  type="button"
                  aria-pressed={!!kind}
                  onClick={() => change(n, kind ? undefined : view.defaultKind)}
                >
                  {kind ? <Check /> : <Plus />}
                  {weekdays[n]}
                </button>
                {kind && <KindPicker value={kind} select={(k) => change(n, k)} />}
              </div>
            )
          })}
        </div>
      </section>
      <h2>O que muda em cada um</h2>
      <div className="pl-legend">
        {kinds.map((k) => (
          <article key={k}>
            <Scene kind={k} girl={girl} />
            <div>
              <h3>{labels[k]}</h3>
              <p>
                {k === 'tempo'
                  ? `Dá pra sentar um pouquinho com ${girl ? 'ela' : 'ele'}. Vocês fazem junto.`
                  : k === 'corrido'
                    ? 'Só dá pra falar uma frase. Você deixa uma pista e escuta depois.'
                    : 'Não dá nem pra uma frase. Uma atividade que você já escolheu orienta.'}
              </p>
            </div>
          </article>
        ))}
      </div>
      <div>
        {!valid && (
          <p id="plan-needed">
            {!topics.length
              ? 'Escolha um interesse pra montar a semana.'
              : 'Marque pelo menos um dia pra montar a semana.'}
          </p>
        )}
        <button
          type="button"
          className="sz-btn"
          disabled={!valid}
          aria-describedby={valid ? undefined : 'plan-needed'}
          onClick={() => act({ operation: 'preview', topics, skills, days })}
        >
          Montar a semana
          <ArrowRight />
        </button>
      </div>
    </div>
  )
}
