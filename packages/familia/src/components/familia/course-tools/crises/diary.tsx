import * as T from '@sistemazero/core/course-tools/crises'
import { useState } from 'react'
import { SendMessage } from '../plan/send'
import { Option, Picture, Speech } from './parts'
import type { Context } from './workspace'

const prior = { ...T.CORPO, ...T.ANTES }
const label = (v: string | (string | null)[]) => (typeof v === 'string' ? v : (v[0] ?? ''))
function describe(e: T.Entry) {
  return e.success
    ? label(T.CERTO[e.success])
    : [
        ...e.body.map((k) => label(T.CORPO[k])),
        ...e.before.map((k) => label(T.ANTES[k])),
        ...e.action.map((k) => T.FEZ[k]),
        ...e.after.map((k) => T.DEPOIS[k]),
        ...e.help.map((k) => T.AJUDOU[k]),
        e.duration,
      ]
        .filter(Boolean)
        .join(', ')
}
export function Diary(c: Context) {
  const { state, person, say, act } = c
  const today = T.brasilia(state.now).date
  const blank = (): T.Entry => ({
    ...T.brasilia(Date.now()),
    id: crypto.randomUUID(),
    place: 'em casa',
    action: [],
    after: [],
    before: [],
    help: [],
    body: [],
    note: '',
    duration: '',
  })
  const key = 'cr-draft:' + c.viewer + ':' + c.slug + ':' + c.id
  const [draft] = useState(() => {
    try {
      return !c.preview && c.viewer
        ? (JSON.parse(localStorage.getItem(key) ?? 'null') as {
            entry: T.Entry
            step: number
          } | null)
        : null
    } catch {
      return null
    }
  })
  const [entry, set] = useState<T.Entry>(() => draft?.entry ?? blank())
  const [screen, go] = useState(draft ? 'edit' : 'home')
  const [step, move] = useState(draft?.step ?? 0)
  const [extra, write] = useState(false)
  const [when, change] = useState(false)
  const [details, include] = useState(false)
  const [notice, warn] = useState('')
  const [remind, ask] = useState(true)
  const entries = [...state.entries].sort((a, b) =>
    (b.date + b.time).localeCompare(a.date + a.time),
  )
  const report = T.patterns(entries, today, !!state.trial)
  const [clue, pick] = useState<Exclude<T.Clue, 'bem' | 'dor'>>(
    report?.before.map((r) => r.key).find((key) => key !== 'dor' && key !== 'bem') ?? 'barulho',
  )
  const [own, custom] = useState(false)
  const [text, type] = useState('')
  const article = c.girl ? 'a ' : 'o '
  function update(entry: T.Entry, stepNow = step) {
    set(entry)
    move(stepNow)
    if (!c.preview && c.viewer)
      try {
        localStorage.setItem(key, JSON.stringify({ entry, step: stepNow }))
      } catch {
        warn('Não deu pra guardar o rascunho neste aparelho.')
      }
  }
  function clear() {
    if (!c.preview && c.viewer)
      try {
        localStorage.removeItem(key)
      } catch {}
  }
  function edit(item: T.Entry) {
    set(item)
    move(0)
    change(false)
    write(!!item.note)
    warn('')
    go(item.success ? 'good' : 'edit')
  }
  const existing = entries.some((x) => x.id === entry.id)
  async function save() {
    if (!T.marked(entry)) {
      warn('Marque pelo menos uma opção.')
      return
    }
    if (await act({ op: 'save', entry })) {
      clear()
      warn('')
      go('saved')
    }
  }
  const back = (
    <button type="button" onClick={() => go('home')}>
      Ver o diário
    </button>
  )
  const remove = existing && (
    <button
      type="button"
      onClick={async () => {
        if (
          window.confirm('Apagar este registro?') &&
          (await act({ op: 'delete', id: entry.id }))
        ) {
          clear()
          go('home')
        }
      }}
    >
      Apagar este registro
    </button>
  )
  function choices<K extends 'body' | 'before' | 'action' | 'after' | 'help'>(
    key: K,
    list: Record<string, string | (string | null)[]>,
    alone?: string,
  ) {
    const values: string[] = entry[key]
    return (
      <div className="cr-grid">
        {Object.entries(list).map(([id, v]) => (
          <Option
            key={id}
            label={say(label(v))}
            on={values.includes(id)}
            click={() => update({ ...entry, [key]: T.toggle(values, id, alone) })}
          >
            <Picture person={person} id={'diario/' + id} />
          </Option>
        ))}
      </div>
    )
  }
  if (screen === 'edit')
    return (
      <section>
        <b>Passo {step + 1} de 4</b>
        <progress max={4} value={step + 1} />
        {step === 0 && (
          <>
            <button type="button" onClick={() => change(!when)}>
              {entry.date === today ? 'Hoje' : entry.date}, {entry.time}, {entry.place} · Trocar
            </button>
            {when && (
              <>
                <input
                  aria-label="Dia"
                  value={entry.date}
                  max={today}
                  type="date"
                  onChange={(e) => update({ ...entry, date: e.target.value })}
                />
                <input
                  aria-label="Hora"
                  value={entry.time}
                  type="time"
                  onChange={(e) => update({ ...entry, time: e.target.value })}
                />
                <input
                  aria-label="Lugar"
                  value={entry.place}
                  maxLength={120}
                  onChange={(e) => update({ ...entry, place: e.target.value })}
                />
              </>
            )}
            <h2>
              Como {article}
              {c.name} tava hoje?
            </h2>
            <p>O corpo vem primeiro. Pode marcar mais de um.</p>
            {choices('body', T.CORPO, 'bem')}
          </>
        )}
        {step === 1 && (
          <>
            <h2>O que aconteceu logo antes?</h2>
            <p>Pode marcar mais de um.</p>
            {choices('before', T.ANTES)}
          </>
        )}
        {step === 2 && (
          <>
            <h2>{say('O que {ele/ela} fez?')}</h2>
            <p>Marque só o que dava pra ver, como numa filmagem.</p>
            {choices('action', T.FEZ)}
            <h3>Quanto durou, mais ou menos?</h3>
            <div className="cr-three">
              {T.TEMPO.map((t) => (
                <Option
                  key={t}
                  label={t}
                  on={entry.duration === t}
                  click={() => update({ ...entry, duration: t === entry.duration ? '' : t })}
                />
              ))}
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <h2>O que veio logo depois?</h2>
            <p>Não é certo nem errado. É só o que aconteceu.</p>
            {choices('after', T.DEPOIS, 'nada')}
            <h3>O que ajudou?</h3>
            {choices('help', T.AJUDOU)}
            <button type="button" onClick={() => write(!extra)}>
              Escrever mais alguma coisa
            </button>
            {extra && (
              <textarea
                aria-label="Mais alguma coisa"
                maxLength={500}
                value={entry.note}
                onChange={(e) => update({ ...entry, note: e.target.value })}
              />
            )}
          </>
        )}
        {notice && <p role="alert">{notice}</p>}
        <div className="cr-row">
          <button type="button" onClick={() => (step ? update(entry, step - 1) : go('home'))}>
            Voltar
          </button>
          <button
            type="button"
            className="cr-primary"
            onClick={() => (step === 3 ? save() : update(entry, step + 1))}
          >
            {step === 3 ? 'Guardar' : 'Continuar'}
          </button>
        </div>
        {remove}
      </section>
    )
  if (screen === 'good')
    return (
      <section>
        <h2>O que deu certo hoje?</h2>
        <p>Um toque já guarda. Pequeno também conta.</p>
        <div className="cr-grid">
          {(Object.keys(T.CERTO) as (keyof typeof T.CERTO)[]).map((k) => (
            <Option
              key={k}
              label={say(label(T.CERTO[k][0] ?? ''))}
              on={k === entry.success}
              click={() => set({ ...entry, success: k })}
            >
              <Picture person={person} id={'diario/' + (k === 'mudou' ? 'aceitou' : k)} />
            </Option>
          ))}
        </div>
        {entry.success && (
          <Speech
            title={say('Fale pra {ele/ela} o que você viu')}
            text={say(T.CERTO[entry.success][1] ?? T.PEDIU[state.method ?? 'nao'])}
          />
        )}
        <button className="cr-primary" type="button" onClick={save}>
          Guardar
        </button>
        {remove}
        {back}
      </section>
    )
  if (screen === 'saved') {
    const advice = T.health(entries, entry, today)
    return (
      <section>
        <h2>Anotado</h2>
        <p>{say(describe(entry))}</p>
        {advice.injury && (
          <p>
            {say('Se {ele/ela} se machucou feio, vá agora pro pronto-socorro ou ligue pro 192.')}
          </p>
        )}
        {advice.consult && (
          <>
            <p>
              {say(
                'Vale marcar uma consulta. Dente, ouvido, barriga e intestino preso incomodam muito, e nem sempre {ele/ela} consegue contar.',
              )}
            </p>
            <button type="button" onClick={() => act({ op: 'appointment' })}>
              Me lembre amanhã
            </button>
          </>
        )}
        {back}
      </section>
    )
  }
  const counters = [
    [
      'O que mais apareceu antes',
      report?.before.map((a) => [label(prior[a.key]), a.count] as const),
    ],
    ['O que mais veio depois', report?.after.map((a) => [T.DEPOIS[a.key], a.count] as const)],
    ['O que mais ajudou', report?.help.map((a) => [T.AJUDOU[a.key], a.count] as const)],
  ] as const
  const trial = state.trial
  const outcome = trial && T.outcome(entries, trial, today)
  if (screen === 'trial')
    return (
      <section>
        <h2>Qual ajuste vocês vão testar?</h2>
        <p>Um só, por duas semanas. Assim dá pra ver se ajudou.</p>
        {report?.before.map(({ key, count }) =>
          key === 'bem' ? null : key === 'dor' ? (
            <p key={key}>Vale marcar uma consulta.</p>
          ) : (
            <Option
              key={key}
              on={!own && clue === key}
              label={say(
                prior[key][1] + ' · ' + label(prior[key]) + ', ' + count + ' de ' + report.total,
              )}
              click={() => {
                pick(key)
                custom(false)
              }}
            />
          ),
        )}
        <Option label="Escrever outro" on={own} click={() => custom(true)} />
        {own && (
          <textarea
            aria-label="Outro ajuste"
            value={text}
            maxLength={500}
            onChange={(e) => type(e.target.value)}
          />
        )}
        <label>
          <input type="checkbox" checked={remind} onChange={(e) => ask(e.target.checked)} /> Me
          lembrar por e-mail em duas semanas
        </label>
        <button
          type="button"
          className="cr-primary"
          onClick={async () => {
            if (
              await act({ op: 'trial', clue, text: own ? text : say(prior[clue][1] ?? ''), remind })
            )
              go('home')
          }}
        >
          Começar hoje
        </button>
        {back}
      </section>
    )
  if (screen === 'summary') {
    const summary = say(
      [
        'Resumo ' + (c.girl ? 'da ' : 'do ') + c.name,
        ...counters.map(([title, data]) =>
          data?.length
            ? title +
              ': ' +
              data.map(([text, n]) => text + ', em ' + n + ' de ' + report?.total).join('. ')
            : '',
        ),
        ...Object.keys(T.CERTO).flatMap((k) => {
          const items = entries.filter((e) => e.success === k)
          return items[0] ? [describe(items[0]) + ' · ' + items.length] : []
        }),
        trial?.text,
        ...(details
          ? entries.map((e) => [e.date, e.time, e.place, describe(e), e.note].join(' '))
          : []),
      ]
        .filter(Boolean)
        .join('\n'),
    )
    return (
      <section>
        <h2>O que vai no resumo</h2>
        <label>
          <input type="checkbox" checked={details} onChange={(e) => include(e.target.checked)} />{' '}
          Cada registro, com dia e hora
        </label>
        <p style={{ whiteSpace: 'pre-line' }}>{summary}</p>
        <SendMessage text={summary} />
        <button type="button" onClick={() => window.print()}>
          Salvar em PDF
        </button>
        {back}
      </section>
    )
  }
  return (
    <section className="cr-setup">
      <div className="cr-stack">
        <button type="button" className="cr-primary" onClick={() => edit(blank())}>
          + Anotar uma crise
        </button>
        <button type="button" onClick={() => edit({ ...blank(), success: 'pediu' })}>
          Anotar o que deu certo
        </button>
        {!report ? (
          <div className="cr-hint">
            <h2>Ainda é cedo pra ver o que se repete</h2>
            <p>
              Você tem {entries.length} {entries.length === 1 ? 'registro' : 'registros'}. Depois de
              umas semanas, esse espaço mostra o que mais apareceu antes e o que mais ajudou.
            </p>
          </div>
        ) : (
          <>
            {counters.map(([title, list]) => (
              <div className="cr-stack" key={title}>
                <h3>{title}</h3>
                {list?.map(([text, count]) => (
                  <div key={text}>
                    {say(text)} · {count} de {report.total}
                    <progress value={count} max={report.total} />
                  </div>
                ))}
              </div>
            ))}
            <p>
              São {report.total} crises em {report.days} dias.
            </p>
            {report.canStart && (
              <button type="button" onClick={() => go('trial')}>
                Escolher um ajuste
              </button>
            )}
          </>
        )}
        {trial && (
          <div className="cr-hint">
            <h3>{trial.text}</h3>
            {outcome ? (
              <>
                <h3>
                  {say(
                    T.FIM_DO_TESTE[outcome.result][0]!.replace('{pista}', label(prior[trial.clue])),
                  )}
                </h3>
                <p>{say(T.FIM_DO_TESTE[outcome.result][1]!)}</p>
                <p>
                  Antes, {outcome.before.hits} de {outcome.before.total}. Durante,{' '}
                  {outcome.during.hits} de {outcome.during.total}.
                </p>
              </>
            ) : (
              <>
                <p>Hoje deu pra fazer?</p>
                {(['yes', 'no', 'skip'] as const).map((a, i) => (
                  <Option
                    key={a}
                    on={trial.days[today] === a}
                    label={['Deu', 'Não deu', 'Nem precisou'][i]!}
                    click={() => act({ op: 'answer', answer: a })}
                  />
                ))}
              </>
            )}
            <button type="button" onClick={() => act({ op: 'stopTrial' })}>
              Parar o teste
            </button>
          </div>
        )}
      </div>
      <div className="cr-stack">
        <h2>Últimos registros</h2>
        {entries.map((e) => (
          <button key={e.id} type="button" onClick={() => edit(e)}>
            {say(describe(e))}
            <small>
              {e.date} · {e.time}
            </small>
          </button>
        ))}
        <button type="button" onClick={() => go('summary')}>
          Montar um resumo pra equipe
        </button>
      </div>
    </section>
  )
}
