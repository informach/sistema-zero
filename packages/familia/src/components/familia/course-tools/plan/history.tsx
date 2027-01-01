import { useLabels, uses } from '@sistemazero/core/course-tools/plan'
import type { PlanDay } from '@sistemazero/core/course-tools/plan-commands'
import { ArrowRight, ChevronDown, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { matchingThemes, themeOf, topicOf } from '../material'
import { dayName, TopicButton } from './first-days'
import { Reflection, storyText, summary } from './reflection'
import type { Content } from './screen-plan'

import { ExportPlan } from './send'

const icons = {
  Assistir: 'filme',
  Jogar: 'jogar',
  Comunicar: 'fala',
  Pesquisar: 'busca',
  Criar: 'desenhotela',
} as const
const dated = (date: string) => date.split('-').reverse().join('/')
function RecordedDay(props: Content & { day: PlanDay; review?: boolean }) {
  const { day, child, act, view } = props
  const [edit, toggle] = useState(false)
  const [confirm, remove] = useState(false)
  const girl = child.answers.nome?.pronoun === 'ela'
  if (edit) return <Reflection {...props} exit={() => toggle(false)} />
  return (
    <article className="pl-history-row pl-stack">
      <header className="pl-row">
        <h3>
          {dayName(day.date)} · {dated(day.date)}
        </h3>
        <b>
          {useLabels[day.use]} · {view.names[day.topic] ?? themeOf(day.topic).name}
        </b>
      </header>
      <p>{day.pergunta ?? day.frase}</p>
      <div>
        <b>{summary(day, girl)}</b>
        {day.result?.answer === 'yes' && storyText(day, girl) !== summary(day, girl) && (
          <p>{storyText(day, girl)}</p>
        )}
        <p>{day.changeText}</p>
      </div>
      <div className="pl-actions">
        <button type="button" className="sz-btn-outline" onClick={() => toggle(true)}>
          {day.result ? 'Trocar resposta' : 'Contar agora'}
        </button>
        {!props.review && (
          <button type="button" className="sz-btn-outline" onClick={() => remove(true)}>
            <Trash2 />
            Apagar
          </button>
        )}
      </div>
      {confirm && (
        <div className="pl-stack" role="alert">
          <p>Apagar o registro de {dated(day.date)}?</p>
          <div className="pl-actions">
            <button type="button" className="sz-btn-outline" onClick={() => remove(false)}>
              Voltar
            </button>
            <button
              type="button"
              className="sz-btn"
              onClick={() => act({ operation: 'deleteDay', date: day.date })}
            >
              Apagar esse registro
            </button>
          </div>
        </div>
      )}
    </article>
  )
}
export function Review(props: Content) {
  if (!props.view.review?.length) return null
  return (
    <section data-screen="resumo" className="pl-stack">
      <div>
        <h2>A semana que passou</h2>
        <p>A próxima já tá pronta, com o que você contou.</p>
      </div>
      <div className="pl-frame">
        {props.view.review.map((d) => (
          <RecordedDay key={d.date + '-' + props.view.revision} {...props} day={d} review />
        ))}
      </div>
      <div>
        <button
          className="sz-btn"
          type="button"
          onClick={() => props.act({ operation: 'closeReview' })}
        >
          Ver a semana nova
          <ArrowRight />
        </button>
      </div>
    </section>
  )
}
export function Past(props: Content & { loadMore: () => void }) {
  const { child, view, act } = props
  const { nome } = child.answers
  const girl = child.answers.nome?.pronoun === 'ela'
  const [query, search] = useState('')
  const [adding, show] = useState(false)
  const [confirm, remove] = useState(false)
  const [selected, choose] = useState<number>()
  const topics = view.settings.topics
  const matches = matchingThemes(query)
    .map(topicOf)
    .filter((id) => !topics.includes(id))
  const days = [...view.days.filter((d) => d.date <= view.today).reverse(), ...(view.archive ?? [])]
  return (
    <section className="pl-stack" data-screen="historico">
      <div>
        <h2>
          O que {girl ? 'a' : 'o'} {nome?.first} já fez com a tela
        </h2>
        <p>Abra um uso pra rever as datas e contar como foi.</p>
      </div>
      <div className="pl-frame">
        {uses.map((use) => {
          const entries = days.filter((d) => d.use === use)
          const wins = entries.filter((d) => d.result?.answer === 'yes')
          const recent = wins.find(
            (d) => d.result?.answer === 'yes' && (d.result.note || d.result.observed.length),
          )
          return (
            <details key={use} className="pl-record">
              <summary>
                <img src={`/plano/${icons[use]}.svg`} width={44} height={44} alt="" />
                <span>
                  <h3>{useLabels[use]}</h3>
                  <span>
                    {recent
                      ? storyText(recent, girl)
                      : entries[0]
                        ? summary(entries[0], girl)
                        : 'Ainda não entrou no plano'}
                  </span>
                  {entries.length > 0 && (
                    <b>
                      {entries.length === 1
                        ? 'Ver como foi'
                        : 'Ver as ' + entries.length + ' vezes'}
                    </b>
                  )}
                </span>
                <ChevronDown />
              </summary>
              {entries.length === 0 && <p>Ainda não entrou no plano.</p>}
              {entries.map((day) => (
                <RecordedDay key={day.date + '-' + view.revision} {...props} day={day} />
              ))}
            </details>
          )
        })}
      </div>
      <ExportPlan view={view} child={child} past />
      {view.more && (
        <button type="button" className="sz-btn-outline" onClick={props.loadMore}>
          Ver dias anteriores
        </button>
      )}
      <div className="pl-box pl-mist pl-stack">
        <h2>Do que mais {girl ? 'ela' : 'ele'} tá gostando agora?</h2>
        <p>Acrescente um interesse pra ter mais ideias no plano.</p>
        <div className="pl-actions">
          {topics.map((n) => (
            <span className="pl-topic" key={n}>
              {view.names[n]}
            </span>
          ))}
          <button type="button" className="sz-btn-outline" onClick={() => show(!adding)}>
            <Plus />
            Procurar outro
          </button>
        </div>
        {adding && (
          <>
            <label>
              Procure um assunto
              <input type="search" value={query} onChange={(e) => search(e.target.value)} />
            </label>
            <div className="pl-actions">
              {matches.map((id) => (
                <TopicButton
                  id={id}
                  selected={selected === id}
                  key={id}
                  toggle={() => choose(id)}
                />
              ))}
            </div>
            {!matches.length && <p>Procure outro nome pra esse assunto.</p>}
            {selected !== undefined && (
              <button
                type="button"
                className="sz-btn"
                onClick={() =>
                  act({
                    operation: 'settings',
                    topics: [...topics, selected],
                    skills: view.settings.skills,
                  })
                }
              >
                Acrescentar {themeOf(selected).name}
              </button>
            )}
          </>
        )}
      </div>
      <div className="pl-actions">
        <button type="button" className="sz-btn-outline" onClick={() => remove(!confirm)}>
          Apagar o plano
        </button>
      </div>
      {confirm && (
        <div role="alert" className="pl-stack">
          <p>
            Apagar o plano e todo o histórico {girl ? 'da' : 'do'} {nome?.first}?
          </p>
          <div className="pl-actions">
            <button type="button" className="sz-btn-outline" onClick={() => remove(false)}>
              Voltar
            </button>
            <button
              type="button"
              className="sz-btn"
              onClick={() => act({ operation: 'deletePlan' })}
            >
              Sim, apagar o plano
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
