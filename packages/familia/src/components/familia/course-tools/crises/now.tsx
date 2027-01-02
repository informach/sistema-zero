import * as T from '@sistemazero/core/course-tools/crises'
import { ArrowRight, Play } from 'lucide-react'
import { useState } from 'react'
import { ChildScreen } from './child'
import { names } from './names'
import { Option, Picture, Speech } from './parts'
import type { Context } from './workspace'

const defaults: T.Setup[] = [
  { mode: 'stop', now: 'blocos', next: 'banho', stop: 0, minutes: 5 },
  { mode: 'day', figures: ['mercado', 'avo', 'casa'] },
  { mode: 'wait', figure: 'carrinhos', seconds: 3 },
]
const paths = [
  ['A hora de parar', 'O que {ele/ela} tá fazendo, quanto falta e o que vem depois.'],
  ['O dia', 'Duas ou três figuras, na ordem.'],
  ['Uma espera', 'Um treino curtinho, num dia bom.'],
]
export function Now(c: Context) {
  const { state, act, say, person, age, name, girl } = c
  const r = state.routine
  const resume =
    r?.current &&
    (r.current.mode === 'day'
      ? r.day === T.brasilia(state.now).date && (r.index ?? 0) < r.current.figures.length
      : !!r.deadline)
  const [screen, go] = useState(resume ? 'show' : 'home')
  const [setup, set] = useState<T.Setup>(r?.current ?? defaults[0]!)
  const [field, select] = useState(0)
  const [group, groupBy] = useState(0)
  const [other, custom] = useState(false)
  const [device, deviceChoice] = useState(0)
  const [why, reason] = useState<keyof typeof T.MOTIVOS>('Choveu')
  const [change, replace] = useState('cabaninha')
  const [feedback, rate] = useState<'easy' | 'same' | 'hard'>('same')
  const [fix, adjust] = useState(0)
  const [saved, mark] = useState(false)
  const figures =
    setup.mode === 'stop'
      ? [setup.now, setup.next]
      : setup.mode === 'day'
        ? setup.figures
        : [setup.figure]
  const who = (girl ? 'a ' : 'o ') + name
  const fig = (id: string) => T.FIGURAS[id]!
  const picture = (id: string) => <Picture person={person} id={id} />
  const back = (to = 'home') => (
    <button type="button" className="cr-link" onClick={() => go(to)}>
      Voltar
    </button>
  )
  const start = async () => {
    if (await act({ op: 'start', assembly: setup })) {
      rate('same')
      mark(false)
      go('show')
    }
  }
  const open = (a: T.Setup) => {
    set(a)
    go('build')
  }
  const choose = (id: string) => {
    if (field === -1) {
      replace(id)
      go('switch')
      return
    }
    if (setup.mode === 'stop')
      set(field === 0 ? { ...setup, now: id, stop: 0 } : { ...setup, next: id, benefit: 0 })
    if (setup.mode === 'day')
      set({ ...setup, figures: figures.map((k, i) => (i === field ? id : k)) })
    if (setup.mode === 'wait') set({ ...setup, figure: id })
    go('build')
  }
  if (screen === 'show' && r?.current)
    return (
      <ChildScreen
        {...c}
        routine={r}
        exit={async (hard) => {
          if (r.current?.mode === 'day') {
            go('build')
            return
          }
          if (r.current?.mode === 'wait' || (await act({ op: 'close' }))) {
            rate(hard ? 'hard' : 'same')
            go('result')
          }
        }}
      />
    )
  if (screen === 'home')
    return (
      <section>
        <h2>O que você quer mostrar?</h2>
        <div className="cr-menu">
          {defaults.map((a, i) => (
            <button
              key={a.mode}
              type="button"
              onClick={() =>
                open(
                  a.mode === 'wait'
                    ? { ...a, seconds: T.initialSeconds(state) }
                    : (r?.recent.find((x) => x.mode === a.mode) ?? a),
                )
              }
            >
              <span aria-hidden="true" className="cr-thumbs">
                {(i === 0
                  ? ['blocos', 'banho']
                  : i === 1
                    ? ['mercado', 'avo', 'casa']
                    : ['esperar']
                ).map((k) => (
                  <Picture key={k} person={person} id={k} />
                ))}
              </span>
              <span>
                <b>{paths[i]![0]}</b>
                <small>{say(paths[i]![1]!)}</small>
              </span>
            </button>
          ))}
        </div>
        {!!r?.recent.length && (
          <>
            <h2>Usar de novo</h2>
            {r.recent.map((a, i) => (
              <button key={JSON.stringify(a)} type="button" onClick={() => open(a)}>
                {a.mode === 'day'
                  ? a.figures.map((k) => fig(k).dia).join(', ')
                  : a.mode === 'stop'
                    ? `${fig(a.now).dia}, depois ${fig(a.next).dia} · ${a.minutes} min`
                    : `${fig(a.figure).dia} · ${a.seconds} s`}
              </button>
            ))}
          </>
        )}
        <button className="cr-link" type="button" onClick={c.choose}>
          Mudar quem aparece
        </button>
      </section>
    )
  if (screen === 'pick') {
    const waiting = setup.mode === 'wait'
    const list = waiting ? Object.keys(T.ESPERA) : T.MOMENTOS[group]![1]
    return (
      <section>
        {back(field === -1 ? 'switch' : 'build')}
        <h2>Escolha a figura</h2>
        {!waiting && (
          <select
            aria-label="Momento"
            value={group}
            onChange={(e) => groupBy(Number(e.target.value))}
          >
            {T.MOMENTOS.map(([title], i) => (
              <option key={title} value={i}>
                {title}
              </option>
            ))}
          </select>
        )}
        <div className="cr-grid">
          {list.map((k) => (
            <button key={k} type="button" onClick={() => choose(k)}>
              {picture(k)}
              {names[k]}
            </button>
          ))}
        </div>
      </section>
    )
  }
  if (screen === 'device')
    return (
      <section>
        <h2>O jogo é neste celular?</h2>
        <p>
          {say(
            'Quando o jogo abre, ele cobre esta tela. Escolha um jeito de {o/a} {nome} continuar vendo.',
          )}
        </p>
        {picture('celular')}
        {['Deixar em outro aparelho', 'Mostrar antes de abrir o jogo'].map((x, i) => (
          <Option key={x} label={x} on={device === i} click={() => deviceChoice(i)} />
        ))}
        <p className="cr-hint">
          {device === 0
            ? 'Pra abrir no outro aparelho, entre na sua conta da Família nele. O que você montou já vai estar lá.'
            : say('{Ele/Ela} vê o que vem depois. Você volta aqui quando faltar pouco.')}
        </p>
        <button type="button" className="cr-primary" onClick={start}>
          Continuar
        </button>
        {back('build')}
      </section>
    )
  if (screen === 'result' && setup.mode !== 'day') {
    const wait = setup.mode === 'wait'
    const success = wait ? T.espera(setup.figure as keyof typeof T.ESPERA, setup.seconds) : null
    return (
      <section>
        {success && (
          <Speech
            title="Entregue agora e fale"
            text={feedback === 'hard' ? success.parou : success.fim}
          />
        )}
        <h2>{wait ? 'Como foi?' : 'Como foi a troca?'}</h2>
        {wait && <Option label="Ficou fácil" on={feedback === 'easy'} click={() => rate('easy')} />}
        <Option
          label={say('{Ele/Ela} conseguiu')}
          on={feedback === 'same'}
          click={() => rate('same')}
        />
        <Option
          label={wait ? 'Ficou difícil' : 'Foi difícil'}
          on={feedback === 'hard'}
          click={() => rate('hard')}
        />
        {setup.mode === 'stop' &&
          (feedback === 'hard' ? (
            <>
              <p className="cr-hint">{T.DIFICIL.agora}</p>
              <h3>Da próxima vez, mude uma coisa só</h3>
              {T.DIFICIL.mudar.map(([label, hint], i) => (
                <Option
                  key={label}
                  on={fix === i}
                  label={label + ' ' + hint}
                  click={() => adjust(i)}
                />
              ))}
            </>
          ) : (
            <Speech
              title="Fale"
              text={say(T.conseguiu(T.stopping(fig(setup.now), setup.stop), fig(setup.next).fez))}
            />
          ))}
        {feedback !== 'hard' && c.unlocked.includes('diario') && (
          <button
            type="button"
            disabled={saved}
            onClick={async () => {
              const { apiSend } = await import('@/lib/api')
              const now = T.brasilia(Date.now())
              const entry = {
                id: crypto.randomUUID(),
                ...now,
                place: '',
                body: [],
                before: [],
                action: [],
                after: [],
                help: [],
                duration: '',
                note: '',
                success: wait ? 'esperou' : 'parou',
              }
              if (!c.preview)
                await apiSend(`/api/members/courses/${encodeURIComponent(c.slug)}/tools`, 'PUT', {
                  action: 'crisis',
                  tool: 'diario',
                  child: c.id,
                  revision: state.revision,
                  edit: { op: 'save', entry },
                })
              mark(true)
              await act({ op: 'read' })
            }}
          >
            {saved ? 'Anotado' : 'Anotar que deu certo'}
          </button>
        )}
        <button
          type="button"
          className="cr-primary"
          onClick={async () => {
            if (wait && !(await act({ op: 'feedback', feedback }))) return
            if (setup.mode === 'stop' && feedback === 'hard') {
              open({
                ...setup,
                minutes: fix === 0 ? 10 : setup.minutes,
                stop: fix === 1 ? 0 : setup.stop,
              })
              return
            }
            go('home')
          }}
        >
          {!wait && feedback === 'hard' ? 'Deixar pronto pra próxima' : 'Pronto'}
        </button>
      </section>
    )
  }
  if (screen === 'switch' && setup.mode === 'day')
    return (
      <section>
        <h2>O plano mudou</h2>
        <div className="cr-two">
          <label>
            Sai
            <select value={field} onChange={(e) => select(Number(e.target.value))}>
              {figures.map((id, i) => (
                <option key={['first', 'second', 'third'][i]} value={i}>
                  {names[id]}
                </option>
              ))}
            </select>
            {picture(figures[field]!)}
          </label>
          <label>
            Entra
            <select value={change} onChange={(e) => replace(e.target.value)}>
              {Object.keys(names)
                .filter((k) => k !== figures[field])
                .map((id) => (
                  <option value={id} key={id}>
                    {names[id]}
                  </option>
                ))}
            </select>
            {picture(change)}
          </label>
        </div>
        <h3>Por quê?</h3>
        <div className="cr-two">
          {(Object.keys(T.MOTIVOS) as (keyof typeof T.MOTIVOS)[]).map((k) => (
            <Option key={k} label={k} on={k === why} click={() => reason(k)} />
          ))}
        </div>
        <Speech
          text={say(
            T.mudou(why, fig(figures[field]!), fig(change), T.FIGURAS[figures[field + 1] ?? '']),
          )}
        />
        <button
          type="button"
          className="cr-primary"
          onClick={async () => {
            if (
              (r?.current?.mode === 'day' || (await act({ op: 'start', assembly: setup }))) &&
              (await act({ op: 'switch', index: field, to: change, reason: why }))
            ) {
              set({ ...setup, figures: figures.map((k, i) => (i === field ? change : k)) })
              go('show')
            }
          }}
        >
          Trocar na frente {girl ? 'da' : 'do'} {name}
        </button>
        {back('build')}
      </section>
    )
  const waitText =
    setup.mode === 'wait'
      ? T.espera(setup.figure as keyof typeof T.ESPERA, setup.seconds)
      : undefined
  const source = state.wait?.source
  const lesson = source ? c.outline.indexOf(source.lessonId) + 1 : 0
  const stop = setup.mode === 'stop' ? T.stopping(fig(setup.now), setup.stop) : null
  return (
    <section className="cr-setup">
      <div className="cr-stack">
        {setup.mode === 'day' && (
          <h2>
            O dia {girl ? 'da' : 'do'} {name}
          </h2>
        )}
        {setup.mode === 'wait' && (
          <>
            <h2>Treinar uma espera</h2>
            <p>
              {say(
                'Num dia bom, com uma coisa que {ele/ela} quer e que você pode entregar na hora.',
              )}
            </p>
            <h3>{say('O que {ele/ela} vai receber?')}</h3>
          </>
        )}
        <div className={figures.length === 3 ? 'cr-three' : 'cr-two'}>
          {figures.map((k, i) => (
            <button
              type="button"
              className="cr-fig"
              key={['first', 'second', 'third'][i]}
              onClick={() => {
                select(i)
                go('pick')
              }}
            >
              {setup.mode !== 'wait' && (
                <small>
                  {
                    (setup.mode === 'stop'
                      ? ['Agora', 'Depois']
                      : ['Primeiro', 'Depois', 'No fim'])[i]
                  }
                </small>
              )}
              {picture(k)}
              {names[k]}
              <strong>Trocar</strong>
            </button>
          ))}
        </div>
        {setup.mode === 'day' && (
          <button
            type="button"
            onClick={() =>
              set({
                ...setup,
                figures: figures.length === 3 ? figures.slice(0, 2) : [...figures, 'casa'],
              })
            }
          >
            {figures.length === 3 ? 'Deixar só duas' : 'Mais uma figura'}
          </button>
        )}
        {setup.mode === 'stop' && (
          <>
            <h3>Quanto falta</h3>
            <div className="cr-row">
              {[2, 5, 10, 0].map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={m === 0 ? other : !other && setup.minutes === m}
                  onClick={() => {
                    custom(!m)
                    if (m) set({ ...setup, minutes: m })
                  }}
                >
                  {m ? m + ' min' : 'Outro'}
                </button>
              ))}
            </div>
            {other && (
              <input
                aria-label="Minutos"
                type="number"
                min={1}
                max={60}
                value={setup.minutes || ''}
                onChange={(e) => set({ ...setup, minutes: Number(e.target.value) })}
              />
            )}
          </>
        )}
        {setup.mode === 'wait' && (
          <>
            <h3>De que tamanho?</h3>
            <p>
              {source && lesson
                ? `Na atividade da aula ${lesson}, você marcou “${source.size.toLowerCase()}”.`
                : say('Comece com o que {ele/ela} já consegue.')}
            </p>
            <div className="cr-row">
              <button
                type="button"
                aria-label="Diminuir"
                onClick={() => set({ ...setup, seconds: T.sizeAfter(setup.seconds, 'hard') })}
              >
                −
              </button>
              <b>
                {setup.seconds} {setup.seconds === 1 ? 'segundo' : 'segundos'}
              </b>
              <button
                type="button"
                aria-label="Aumentar"
                onClick={() => set({ ...setup, seconds: T.sizeAfter(setup.seconds, 'easy') })}
              >
                +
              </button>
            </div>
          </>
        )}
        <button
          type="button"
          className="cr-primary"
          disabled={
            setup.mode === 'stop' &&
            (!Number.isInteger(setup.minutes) || setup.minutes < 1 || setup.minutes > 60)
          }
          onClick={() =>
            setup.mode === 'stop' && ['video', 'jogar', 'celular', 'computador'].includes(setup.now)
              ? go('device')
              : start()
          }
        >
          <Play size={18} />
          {setup.mode === 'wait' ? 'Começar' : (girl ? 'Mostrar pra ' : 'Mostrar pro ') + name}
        </button>
      </div>
      <div className="cr-stack">
        {setup.mode === 'stop' && stop && (
          <>
            <label>
              Um bom ponto de parada
              <select
                value={setup.stop}
                onChange={(e) => set({ ...setup, stop: Number(e.target.value) })}
              >
                {[...fig(setup.now).paradas, T.PARADA_LIVRE].map((v, i) => (
                  <option key={v.rotulo} value={i}>
                    {v.rotulo}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Alguma coisa boa {fig(setup.next).em}
              <select
                value={setup.benefit ?? 0}
                onChange={(e) => set({ ...setup, benefit: Number(e.target.value) })}
              >
                {T.benefits(fig(setup.next), age).map((v, i) => (
                  <option key={v.texto} value={i}>
                    {say(v.texto)}
                  </option>
                ))}
              </select>
            </label>
            <Speech text={say(T.aviso(setup.minutes, stop, fig(setup.next).depois))} />
          </>
        )}
        {waitText && <Speech title={waitText.mostre} text={waitText.frase} />}
        {setup.mode === 'day' && (
          <>
            <Speech title="Aponte uma de cada vez e fale" text={say(T.oDia(figures.map(fig)))} />
            <h3>O plano mudou?</h3>
            <button
              type="button"
              onClick={() => {
                select(0)
                go('switch')
              }}
            >
              Trocar uma figura <ArrowRight size={18} />
            </button>
          </>
        )}
        {back()}
      </div>
    </section>
  )
}
