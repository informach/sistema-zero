import { topicIds } from '@sistemazero/core/course-tools'
import { mapBits, uses } from '@sistemazero/core/course-tools/plan'
import { Check, Search } from 'lucide-react'
import { useContext, useState } from 'react'
import { ChildForm } from '../course-tools/profiles'
import { matchingThemes } from '../course-tools/theme-search'
import { activityPage, childInfo, flow, Steps } from './flow'
import { Home, useAgreement, useCatalog } from './home'
import { practice } from './practice'
import { Art, Listen, Next, Outcome, type Profile, type Props } from './shared'
import { ChildSuggestions } from './suggestions'
import './map.css'
const ids = topicIds as readonly (string | null)[]
const featured = [
  'janelas',
  'gato',
  'pecas',
  'dino',
  'bola',
  'carro',
  'musica',
  'jogar',
  'arte',
  'espaco',
  'hq',
  'cozinha',
]
const topicArt = (id: number) => (ids[id] === 'pecas' ? 'blocos' : 'assuntos/' + id)
const themes = matchingThemes('')
const name = (id: number) => themes.find((t) => t.key === ids[id])?.name
export default function MapPage(activity: Props) {
  return activityPage(
    activity,
    1,
    'mapa',
    (profile) =>
      profile.state && (
        <Picker key={profile.child?.id ?? 'guest'} activity={activity} profile={profile} />
      ),
  )
}
function Picker({ activity, profile }: { activity: Props; profile: Profile }) {
  const agreement = useAgreement(profile, activity, 'unknown')
  const suggestions = useContext(ChildSuggestions)
  const { child, state } = profile
  const { who, girl } = childInfo(profile)
  const pronoun = girl ? 'ela' : 'ele'
  const { answers, update, go } = flow(activity)
  const current = answers.owner === child?.id || answers.newChild === true
  const step = child && current ? Number(answers.step) || 0 : 0
  const [selected, pick] = useState<number[]>(child?.answers.assunto ?? state?.legacy ?? [])
  const [query, search] = useState('')
  const [full, warn] = useState(false)
  const [busy, wait] = useState(false)
  const [retry, fail] = useState<() => void>()
  const [bits, change] = useState<Record<number, number>>(
    child?.usos ??
      Object.fromEntries(
        selected.map((t) => [
          t,
          child?.answers.assunto && state?.children[0]?.id === child.id
            ? (state?.legacyUses ?? 0)
            : 0,
        ]),
      ),
  )
  const topic = selected.includes(Number(answers.topic))
    ? Number(answers.topic)
    : (selected[0] ?? 0)
  const mask = bits[topic] ?? 0
  const use = uses[Number(answers.lastUse)] ?? uses.find((u) => mapBits[u] & mask)
  async function save(topics: number[], values: Record<number, number>, last?: number) {
    if (!child || busy) return
    wait(true)
    fail(undefined)
    try {
      await profile.send({
        action: 'map',
        lessonId: activity.lessonId,
        blockId: activity.blockId,
        child: child.id,
        topics,
        uses: topics.map((t) => values[t] ?? 0),
      })
      const hasUse = topics.some((t) => values[t])
      const active = last === undefined ? topics[0] : topic
      update({
        step: 2,
        owner: child.id,
        unknown: !topics.length,
        topic: active ?? null,
        lastUse: last ?? uses.findIndex((u) => !!(mapBits[u] & (values[active ?? 0] ?? 0))),
        hasUse,
        completed: !topics.length || hasUse,
        idea: 0,
        agreed: false,
      })
    } catch {
      fail(() => () => save(topics, values, last))
    } finally {
      wait(false)
    }
  }
  function toggle(t: number) {
    warn(false)
    if (selected.includes(t)) pick(selected.filter((x) => x !== t))
    else if (selected.length >= 3) warn(true)
    else pick([...selected, t])
  }
  const visible = query.trim() ? matchingThemes(query).map((t) => t.key) : featured
  return (
    <>
      <Steps
        labels={['Seu filho', 'Do que ' + pronoun + ' gosta', 'O que ' + pronoun + ' faz com isso']}
        at={step}
        go={go}
      />
      {!step ? (
        <>
          <h3>Em qual filho você vai pensar neste curso?</h3>
          <p>Se você tem mais de um, comece por um. Depois dá pra acrescentar o outro.</p>
          {child ? (
            <Next label="Continuar" go={() => update({ owner: child.id, step: 1 })} />
          ) : (
            <ChildForm
              example
              profile={profile}
              suggestions={suggestions}
              done={() => activity.onChange({ step: 1, newChild: true })}
            />
          )}
        </>
      ) : step === 1 ? (
        <>
          <h3>Do que {who} gosta?</h3>
          <p>Escolha até três. Lembre da última vez que {pronoun} disse “Vem cá, olha isso!”</p>
          <label className="fa-line fa-summary">
            <Search size={20} />
            <input
              style={{ flex: 1, minWidth: 0 }}
              aria-label="Procurar assunto"
              placeholder="Procurar: skate, sereia, Minecraft…"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <div className="fa-topics">
            {[...new Set([...selected, ...visible.map((key) => ids.indexOf(key))])]
              .filter((t) => t >= 0)
              .map((t) => (
                <button
                  type="button"
                  key={t}
                  aria-pressed={selected.includes(t)}
                  onClick={() => toggle(t)}
                >
                  <Art id={topicArt(t)} size={52} />
                  {name(t)}
                  {selected.includes(t) && <Check size={17} />}
                </button>
              ))}
          </div>
          {!visible.length && <p>Tente procurar por outro nome.</p>}
          {full && <p role="status">Você já escolheu três. Tire um pra trocar.</p>}
          <div className="fa-line">
            <button
              type="button"
              className="sz-btn"
              disabled={busy || !selected.length}
              onClick={() => save(selected, bits)}
            >
              Continuar com {selected.length} {selected.length === 1 ? 'assunto' : 'assuntos'}
            </button>
            <button
              type="button"
              className="sz-btn-outline"
              disabled={busy}
              onClick={() => save([], {})}
            >
              Ainda não sei dizer
            </button>
          </div>
        </>
      ) : answers.unknown ? (
        <>
          <h3>Tudo bem. Comece por uma pergunta.</h3>
          <div className="fa-home fa-stack">
            <h3>Leve pra casa</h3>
            <div className="fa-paper fa-stack">
              <b>“Do que você queria me mostrar outro dia?”</b>
              <p>
                <b>Depois</b>Veja junto por um minutinho, sem olhar outra coisa.
              </p>
              <p>
                <b>Repare se</b>
                {pronoun} se anima e começa a explicar.
              </p>
              <div className="fa-line">
                {' '}
                <button
                  type="button"
                  className="sz-btn"
                  disabled={agreement.pending || answers.agreed === true}
                  onClick={() => agreement.remember(0, true, () => update({ agreed: true }))}
                >
                  {answers.agreed ? 'Combinado. A gente pergunta como foi.' : 'Vou tentar'}
                </button>
                {agreement.notice}
                <Listen
                  read={() =>
                    'Do que você queria me mostrar outro dia? Veja junto por um minutinho, sem olhar outra coisa. Repare se ' +
                    pronoun +
                    ' se anima e começa a explicar.'
                  }
                />
              </div>
            </div>
          </div>
          <p>Quando souber, volte aqui e marque.</p>
          <button type="button" className="sz-btn-outline" onClick={() => go(1)}>
            Escolher os assuntos
          </button>
        </>
      ) : (
        <>
          <div className="fa-map">
            {selected.map((t) => (
              <button
                type="button"
                key={t}
                disabled={busy}
                aria-pressed={t === topic}
                onClick={() =>
                  update({
                    topic: t,
                    lastUse: uses.findIndex((u) => !!(mapBits[u] & (bits[t] ?? 0))),
                    idea: 0,
                    agreed: false,
                  })
                }
              >
                <Art id={topicArt(t)} size={38} />
                {name(t)}
              </button>
            ))}
            <div>
              <span className="fa-initial" aria-hidden="true">
                {child?.answers.nome?.first[0]?.toLocaleUpperCase('pt-BR')}
              </span>
              <strong>{child?.answers.nome?.first}</strong>
              {child?.answers.idade} {child?.answers.idade === 1 ? 'ano' : 'anos'}
            </div>
          </div>
          <div className="fa-summary fa-blue fa-stack">
            <h3 className="fa-line">
              <Art id={topicArt(topic)} size={40} />
              {name(topic)}
            </h3>
            <b>O que {pronoun} faz com isso na tela?</b>
            <p>Pode marcar mais de um.</p>
            <div className="fa-line">
              {uses.map((u, i) => (
                <button
                  className="fa-chip"
                  disabled={busy}
                  type="button"
                  key={u}
                  aria-pressed={!!(mask & mapBits[u])}
                  onClick={() => {
                    const added = !(mask & mapBits[u])
                    const next = added ? mask | (mapBits[u] & 31) : mask & ~mapBits[u]
                    const values = { ...bits, [topic]: next }
                    change(values)
                    void save(
                      selected,
                      values,
                      added ? i : uses.findIndex((v) => !!(mapBits[v] & next)),
                    )
                  }}
                >
                  <Art id={['filme', 'jogar', 'fala', 'busca', 'desenho'][i] ?? 'fala'} size={23} />
                  {['Assiste', 'Joga', 'Conversa', 'Pesquisa', 'Cria'][i]}
                </button>
              ))}
            </div>
          </div>
          {mask > 0 && use && (
            <MapResult
              activity={activity}
              profile={profile}
              topic={topic}
              index={uses.indexOf(use)}
            />
          )}
        </>
      )}
      {retry && (
        <p role="alert">
          Não deu pra guardar agora. Suas escolhas continuam aqui.{' '}
          <button type="button" onClick={retry}>
            Tentar guardar
          </button>
        </p>
      )}
    </>
  )
}
function MapResult({
  activity,
  profile,
  topic,
  index,
}: {
  activity: Props
  profile: Profile
  topic: number
  index: number
}) {
  const { data } = useCatalog(activity, profile)
  const subject = data?.topics[topic]
  const item = subject?.ideas[uses[index] ?? 'Assistir'].tempo
  const { girl, who } = childInfo(profile)
  const skill = item?.habilidade ?? ''
  return (
    <>
      <h3>
        O que {['um vídeo', 'um jogo', 'uma conversa', 'uma pesquisa', 'criar'][index]}
        {subject && subject.name !== 'Outro assunto'
          ? ' sobre ' + subject.name.toLocaleLowerCase('pt-BR')
          : ''}{' '}
        pode fazer {girl ? 'pela' : 'pelo'} {who.slice(2)}
      </h3>
      {item && (
        <Outcome
          labels={['A tela permite', girl ? 'Ela exercita' : 'Ele exercita', 'Onde isso ajuda']}
          skill={skill + '.'}
          texts={[item.permite ?? '', skill + '. ' + practice[skill], data?.help[skill] ?? '']}
        />
      )}
      <Home activity={activity} />
    </>
  )
}
