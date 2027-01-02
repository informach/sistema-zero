import { House, RefreshCw } from 'lucide-react'
import { useContext, useState } from 'react'
import { ChildForm, ChildSelector } from '../../course-tools/profiles'
import { Next, Options, type Profile, type Props, Reveal } from '../shared'
import { ChildSuggestions } from '../suggestions'
import { beto } from './beto'
import { activities, homeKeys, localDate, personal, plan, toggle, validEntry } from './home'
import { lia } from './lia'
import { luna } from './luna'
import { Choice, PictureView, type Question, type State } from './parts'
import { pedidos } from './pedidos'

type Context = { profile: Profile; state: State; kind: number }
const best = (q: Question) => q.l.find((a) => a.boa)?.scene ?? q.scene
const recaps = [
  luna.questions.map((q) => q.before[1].scene),
  [best(beto.questions[0]), beto.wait[1], beto.questions[3].scene],
  [best(pedidos.questions[1]), best(pedidos.questions[4]), best(pedidos.questions[8])],
  [best(lia.questions[0]), best(lia.questions[4]), best(lia.questions[5])],
]
function forChild({ profile, state }: Context) {
  const n = profile.child?.answers.nome
  const prefix = 'home_' + (profile.child?.id ?? 'guest') + '_'
  const read = (key: string) => state.activity.answers[prefix + key]
  const save = (changes: Props['answers']) =>
    state.update(Object.fromEntries(Object.entries(changes).map(([k, v]) => [prefix + k, v])))
  return { read, save, say: (text: string) => personal(text, n?.pronoun === 'ela', n?.first) }
}
export function Finish(props: Context) {
  const { profile, kind, state } = props
  const suggestions = useContext(ChildSuggestions)
  const [form, setForm] = useState(false)
  const item = activities[kind] ?? luna
  const { say } = forChild(props)
  return (
    <>
      <h3>{item.fim.h}</h3>
      <p>{item.fim.p}</p>
      <div className="fc-recap">
        {item.fim.l.map(([label, title, detail], i) => {
          const scene = recaps[kind]?.[i]
          return (
            <article key={label}>
              {scene && <PictureView scene={scene} />}
              <div>
                <b>{label}</b>
                <p>{title}</p>
                {detail && <p>{kind === 2 ? '“' + detail + '”' : detail}</p>}
              </div>
            </article>
          )
        })}
      </div>
      <section className="fc-home" key={profile.child?.id ?? 'guest'}>
        <div className="fa-line">
          <House />
          <h3>{say(item.casa.h)}</h3>
        </div>
        {profile.child ? (
          <ChildSelector
            profile={profile}
            suggestions={suggestions}
            question="Pra quem é a atividade?"
          />
        ) : form ? (
          <ChildForm profile={profile} suggestions={suggestions} done={() => setForm(false)} />
        ) : (
          <button type="button" className="sz-btn-outline" onClick={() => setForm(true)}>
            Dizer quem é seu filho
          </button>
        )}
        {kind === 0 ? <Entry {...props} /> : <Take {...props} />}
      </section>
      {kind === 3 && (
        <button type="button" className="fa-link" onClick={() => state.go(6)}>
          Voltar
        </button>
      )}
    </>
  )
}
function Entry(props: Context) {
  const c = luna.casa
  const { read, save, say } = forChild(props)
  const step = Number(read('step')) || 0
  const when = c.quando
  const choice = c.passos[step]
  const today = localDate(new Date())
  const day = String(read('date') ?? '')
  const time = String(read('time') ?? '')
  const ok = validEntry(day, time)
  function back() {
    save({ step: Math.max(0, step - 1), saved: false })
  }
  if (step === -1)
    return (
      <>
        <h3>{c.pulou[0]}</h3>
        <p>{say(c.pulou[1])}</p>
        <Next label="Voltar" go={back} />
      </>
    )
  if (choice) {
    const [title, sub, items] = choice
    return (
      <>
        <p>{say(c.s)}</p>
        <b>Toque {step + 1} de 3</b>
        <h3>{say(title)}</h3>
        <p>{sub}</p>
        <div className="fa-options">
          {items.map(([id, label]) => (
            <Choice
              key={id}
              active={read('answer' + step) === id}
              onClick={() => save({ ['answer' + step]: id, step: step + 1, saved: false })}
            >
              <img width="40" height="34" src={'/atividades/crises/diario/' + id + '.svg'} alt="" />
              {say(label)}
            </Choice>
          ))}
        </div>
        <div className="fa-line">
          {step > 0 && (
            <button type="button" className="fa-link" onClick={back}>
              Voltar
            </button>
          )}
          <button
            type="button"
            className="fa-link"
            onClick={() =>
              save({
                step: -1,
                answer0: null,
                answer1: null,
                answer2: null,
                time: null,
                date: null,
                when: null,
                saved: false,
              })
            }
          >
            {c.semLembrar}
          </button>
        </div>
      </>
    )
  }
  return (
    <>
      <h3>{c.pronto}</h3>
      <p>{say('A última vez que ficou difícil com o Theo.')}</p>
      <div className="fc-recap">
        {c.passos.map(([, , items], i) => {
          const selected = items.find(([id]) => id === read('answer' + i))
          return (
            selected && (
              <article key={selected[0]}>
                <img width="52" src={'/atividades/crises/diario/' + selected[0] + '.svg'} alt="" />
                <div>
                  <b>{say(['Antes', 'Ele fez', 'Depois'][i] ?? '')}</b>
                  <p>{say(selected[1])}</p>
                </div>
              </article>
            )
          )
        })}
      </div>
      <h3>{when.t}</h3>
      <Options
        options={when.l}
        value={['today', 'yesterday', 'other'].indexOf(String(read('when')))}
        choose={(i) =>
          save({
            when: ['today', 'yesterday', 'other'][i] ?? null,
            date: i === 2 ? '' : localDate(new Date(), -i),
            saved: false,
          })
        }
      />
      {read('when') === 'other' && (
        <input
          aria-label="Outro dia"
          type="date"
          max={today}
          value={day}
          onChange={(e) => save({ date: e.target.value, saved: false })}
        />
      )}
      <h3>{when.t2}</h3>
      <Options
        options={when.l2.map(([label]) => label)}
        value={when.l2.findIndex(([, t]) => time === t)}
        choose={(i) => save({ time: when.l2[i]?.[1] ?? null, saved: false })}
      />
      {day && time && !ok && <p role="alert">Escolha um dia e uma hora que já passaram.</p>}
      <div className="fa-line">
        <button
          type="button"
          className="sz-btn"
          disabled={!ok || !!read('saved')}
          onClick={() => {
            if (validEntry(day, time)) save({ saved: true })
          }}
        >
          {read('saved') ? c.guardou : c.guardaSo}
        </button>
        <button
          type="button"
          className="sz-btn-outline"
          onClick={() => save({ step: 0, saved: false })}
        >
          Mudar
        </button>
      </div>
    </>
  )
}
function Take(props: Context) {
  const { state, profile, kind } = props
  const { read, save, say } = forChild(props)
  const [failure, fail] = useState(false)
  const [busy, setBusy] = useState(false)
  const c = kind === 1 ? beto.casa : kind === 2 ? pedidos.casa : lia.casa
  const groups = homeKeys[kind - 1]
  if (!groups) return null
  const chosen = (key: string) => {
    const value = read(key)
    return Array.isArray(value) ? value : []
  }
  const left = chosen('left'),
    right = chosen('right')
  const variant = Number(read('variant')) || 0
  const idea = plan(kind, left, right, variant, profile.child?.answers.idade)
  const agreed = read('agreed') === true
  async function agree() {
    if (busy || !idea) return
    setBusy(true)
    try {
      if (kind !== 3)
        await profile.send({
          action: 'takeaway',
          child: profile.child?.id ?? null,
          operation: 'agree',
          idea: {
            practice: kind === 1 ? 'wait' : 'request',
            lessonId: state.activity.lessonId,
            topic: null,
            use: groups?.[0].findIndex((k) => k === left[0]) ?? 0,
            partner: 0,
            variant: 0,
            workshop: false,
          },
        })
      save({ agreed: true })
      fail(false)
    } catch {
      fail(true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      {[c.l1, c.l2].map((list, i) => {
        const key = i ? 'right' : 'left'
        const selected = chosen(key)
        return (
          <div className="fa-stack" key={key}>
            <h3>{say(i ? c.t2 : c.t1)}</h3>
            <div className="fa-options">
              {list.map((label, n) => {
                const id = groups[i]?.[n]
                return (
                  id && (
                    <Choice
                      key={id}
                      active={selected.includes(id)}
                      onClick={() => {
                        if (busy) return
                        fail(false)
                        save({
                          [key]: kind === 3 ? toggle(selected, id) : [id],
                          variant: 0,
                          agreed: false,
                        })
                      }}
                    >
                      {say(label)}
                    </Choice>
                  )
                )
              })}
            </div>
          </div>
        )
      })}
      {idea && (
        <Reveal>
          <div className="fc-feedback fa-stack">
            <h3>“{say(idea.phrase ?? '')}”</h3>
            <p>
              <b>Depois</b> {say(idea.after ?? '')}
            </p>
            <p>
              <b>Repare se</b> {say(c.repare)}
            </p>
            <div className="fa-line">
              {agreed ? (
                <p role="status">
                  {kind === 3 ? 'Combinado.' : 'Combinado. A gente pergunta como foi.'}
                </p>
              ) : (
                <button type="button" disabled={busy} className="sz-btn" onClick={agree}>
                  {failure ? 'Tentar guardar' : 'Vou tentar'}
                </button>
              )}
              <button
                type="button"
                className="sz-btn-outline"
                disabled={busy}
                onClick={() => save({ variant: (variant + 1) % idea.count })}
              >
                <RefreshCw size={16} /> Outra ideia
              </button>
            </div>
          </div>
        </Reveal>
      )}
      {kind === 2 && <p>{say(pedidos.casa.jaUsa)}</p>}
    </>
  )
}

export function Previous({ kind, profile, state }: Context) {
  const [busy, setBusy] = useState(false)
  const [error, fail] = useState(false)
  const child = profile.child
  const idea = (child ?? profile.state)?.practiceIdea
  if (
    !idea ||
    idea.lessonId === state.activity.lessonId ||
    !((kind === 2 && idea.practice === 'wait') || (kind === 3 && idea.practice === 'request'))
  )
    return null
  const k = kind - 2
  const key = homeKeys[k]?.[0][idea.use]
  const other = homeKeys[k]?.[1][0]
  if (!key || !other) return null
  const phrase = plan(k + 1, [key], [other], 0, child?.answers.idade)?.phrase
  const girl = child?.answers.nome?.pronoun === 'ela'
  async function reply() {
    if (!idea || busy) return
    setBusy(true)
    try {
      await profile.send({ action: 'takeaway', child: child?.id ?? null, operation: 'reply', idea })
      fail(false)
    } catch {
      fail(true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="fa-home fa-stack">
      <h3>Da última vez, você ia tentar</h3>
      <p>“{personal(phrase ?? '', girl)}”</p>
      <div className="fa-line">
        {['Deu certo', girl ? 'Ela não quis' : 'Ele não quis', 'Não deu tempo'].map((t) => (
          <button key={t} type="button" disabled={busy} onClick={reply}>
            {t}
          </button>
        ))}
      </div>
      {error && (
        <button type="button" onClick={reply}>
          Tentar guardar
        </button>
      )}
    </div>
  )
}
