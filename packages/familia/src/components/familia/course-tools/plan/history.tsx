import { topicIds } from '@sistemazero/core/course-tools'
import { planSkills, useLabels, uses } from '@sistemazero/core/course-tools/plan'
import type { PlanDay } from '@sistemazero/core/course-tools/plan-commands'
import { ArrowRight, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { image } from '../definition'
import { matchingThemes, themeOf, topicOf } from '../material'
import { dayName, TopicButton } from './first-days'
import { observations } from './observations'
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
  if (props.review) {
    const status = day.result?.answer
    return (
      <article className="pl-recap">
        <div className="pl-line">
          <img src={`/plano/${icons[day.use]}.svg`} alt="" width={42} height={42} />
          <div>
            <h3>{dayName(day.date)}</h3>
            {useLabels[day.use]} · {view.names[day.topic] ?? themeOf(day.topic).name}
          </div>
        </div>
        <b className="pl-line">
          {status && (
            <img
              src={image(status === 'yes' ? 'estrela' : status === 'no' ? 'vento' : 'relogio')}
              width={32}
              height={32}
              alt=""
            />
          )}
          {summary(day, girl)}
        </b>
        <div>
          <strong>Nesta semana</strong>
          <p>{day.changeText ?? 'O plano segue com os dias que você escolheu.'}</p>
        </div>
        <button type="button" className="sz-btn-outline" onClick={() => toggle(true)}>
          {day.result ? 'Trocar resposta' : 'Contar agora'}
        </button>
      </article>
    )
  }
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
          <p className="pl-observations">{storyText(day, girl)}</p>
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
export function Review(props: Content & { edit: () => void }) {
  if (!props.view.review?.length) return null
  return (
    <section data-screen="resumo" className="pl-stack">
      <div>
        <h2>A semana que passou</h2>
        <p>A próxima já tá pronta, com o que você contou.</p>
      </div>
      <div className="pl-frame pl-recap-list">
        {props.view.review.map((d) => (
          <RecordedDay key={d.date + '-' + props.view.revision} {...props} day={d} review />
        ))}
      </div>
      <div className="pl-actions">
        <button className="sz-btn-outline" type="button" onClick={props.edit}>
          Mudar os dias
        </button>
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
function cardText(day: PlanDay, girl: boolean) {
  const r = day.result
  if (r?.answer !== 'yes') return summary(day, girl)
  return r.note || observations(day.use, girl)[r.observed[0] ?? -1] || summary(day, girl)
}
function monthText(days: PlanDay[], view: Content['view'], girl: boolean) {
  if (!days.length) return 'Quando você contar como foi, aparece aqui.'
  const start = new Date(view.today + 'T12:00:00Z')
  start.setUTCDate(start.getUTCDate() - 29)
  const since = start.toISOString().slice(0, 10)
  const counts = new Map<string, number>()
  for (const d of days) {
    if (d.date < since || d.result?.answer !== 'yes') continue
    const skills = planSkills(d.habilidade, d.skill ? view.choices[d.skill] : undefined)
    for (const item of skills) {
      if (!item) continue
      const key = item.toLocaleLowerCase('pt-BR').replace(/\.$/, '').trim()
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  }
  const top = planSkills(...[...counts].sort((a, b) => b[1] - a[1]).map(([name]) => name)).slice(
    0,
    3,
  )
  return top.length
    ? 'Em um mês, ' +
        (girl ? 'ela' : 'ele') +
        ' treinou ' +
        new Intl.ListFormat('pt-BR').format(top) +
        '.'
    : 'Abra um uso pra rever as datas e contar como foi.'
}
export function Past(props: Content & { loadMore: () => void }) {
  const { child, view, act } = props
  const { nome } = child.answers
  const girl = child.answers.nome?.pronoun === 'ela'
  const [query, search] = useState('')
  const [adding, show] = useState(false)
  const [confirm, remove] = useState(false)
  const [selected, choose] = useState<number>()

  const [opened, open] = useState<PlanDay['use']>()
  const topics = view.settings.topics
  const matches = matchingThemes(query)
    .map(topicOf)
    .filter((id) => !topics.includes(id))
  const proposed = Array.from(topicIds.keys())
    .filter((n) => topicIds[n] && !topics.includes(n))
    .slice(0, 4)
  const add = (n: number) =>
    act({ operation: 'settings', topics: [...topics, n], skills: view.settings.skills })
  const days = [
    ...view.days.filter((d) => d.date <= view.today).reverse(),
    ...(view.archive ?? []).filter((a) => !view.days.some((d) => d.date === a.date)),
  ]
  return (
    <section className="pl-stack" data-screen="historico">
      <div>
        <h2>
          O que {girl ? 'a' : 'o'} {nome?.first} já fez com a tela
        </h2>
        <p>{monthText(days, view, girl)}</p>
      </div>
      <div className="pl-cards">
        {uses.map((use) => {
          const entries = days.filter((d) => d.use === use)
          const latest =
            entries.find(
              (d) => d.result?.answer === 'yes' && (d.result.note || d.result.observed.length),
            ) ??
            entries.find((d) => d.result) ??
            entries[0]
          return (
            <button
              key={use}
              type="button"
              className="pl-record"
              disabled={!entries.length}
              aria-expanded={opened === use}
              onClick={() => open(opened === use ? undefined : use)}
            >
              <img src={`/plano/${icons[use]}.svg`} width={46} height={46} alt="" />
              <strong>{useLabels[use]}</strong>
              <span>{latest ? cardText(latest, girl) : 'Ainda não entrou no plano.'}</span>
              {!!entries.length && (
                <b>
                  {opened === use
                    ? 'Fechar'
                    : entries.length === 1
                      ? 'Ver como foi'
                      : 'Ver as ' + entries.length + ' vezes'}
                </b>
              )}
            </button>
          )
        })}
      </div>
      {opened && (
        <section className="pl-frame pl-all" aria-live="polite">
          <h3>{useLabels[opened]}</h3>
          {days
            .filter((d) => d.use === opened)
            .map((day) => (
              <RecordedDay key={day.date + '-' + view.revision} {...props} day={day} />
            ))}
        </section>
      )}
      <ExportPlan view={view} child={child} past />
      {view.more && (
        <button type="button" className="sz-btn-outline" onClick={props.loadMore}>
          Ver dias anteriores
        </button>
      )}
      <div className="pl-box pl-mist pl-stack">
        <h2>Do que mais {girl ? 'ela' : 'ele'} tá gostando agora?</h2>
        <p>Toque num interesse pra colocar no plano.</p>
        <div className="pl-actions">
          {proposed.map((n) => (
            <TopicButton key={n} id={n} selected={false} toggle={() => void add(n)} />
          ))}
          <button type="button" className="sz-btn-outline" onClick={() => show(!adding)}>
            <Plus />
            Procurar outro
          </button>
        </div>
        {adding && (
          <>
            <label>
              Procure um interesse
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
            {!matches.length && <p>Procure outro nome pra esse interesse.</p>}
            {selected !== undefined && (
              <button
                type="button"
                className="sz-btn"
                onClick={() =>
                  add(selected).then(() => {
                    choose(undefined)
                    search('')
                    show(false)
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
