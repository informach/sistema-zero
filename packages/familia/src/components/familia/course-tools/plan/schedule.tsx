import { kinds, planSkills, type Use, useLabels, uses } from '@sistemazero/core/course-tools/plan'
import type { PlanDay, PlanResult } from '@sistemazero/core/course-tools/plan-commands'
import { useSceneVoice } from '@sistemazero/member-shell/components/use-scene-voice'
import {
  ArrowRight,
  Brain,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  Lightbulb,
  Pencil,
  RefreshCw,
  School,
  Tablet,
  Volume2,
} from 'lucide-react'
import { useContext, useEffect, useState } from 'react'
import { cursoHref } from '@/lib/familia-routes'
import { image } from '../definition'
import { themeOf, titleFor } from '../material'
import { dayName, KindPicker, labels, Scene, TopicButton } from './first-days'
import { Review } from './history'
import { Reflection } from './reflection'
import { Reminder } from './reminder'
import { type Content, OpenPhrase } from './screen-plan'
import { ExportPlan, SendMessage } from './send'

export const icons = {
  Assistir: 'filme',
  Jogar: 'jogar',
  Comunicar: 'fala',
  Pesquisar: 'busca',
  Criar: 'desenhotela',
}
const lower = (s: string) => s.charAt(0).toLocaleLowerCase('pt-BR') + s.slice(1)
const person = (content: Pick<Content, 'child'>) =>
  content.child.answers.nome?.pronoun === 'ela' ? 'ela' : 'ele'
type Props = Content & { day: PlanDay }
function Choices({ day, view, act }: Props) {
  const change = (change: { use: Use } | { topic: number }) =>
    act({ operation: 'change', date: day.date, change })
  return (
    <div className="pl-stack">
      <div className="pl-uses" role="group" aria-label="Uso da tela">
        {uses.map((use) => (
          <button
            key={use}
            type="button"
            aria-pressed={use === day.use}
            onClick={() => change({ use })}
          >
            <img alt="" src={`/plano/${icons[use]}.svg`} />
            {useLabels[use]}
          </button>
        ))}
      </div>
      <div className="pl-actions" role="group" aria-label="Interesse">
        {view.settings.topics.map((id) => (
          <TopicButton
            key={id}
            id={id}
            selected={id === day.topic}
            toggle={() => change({ topic: id })}
          />
        ))}
      </div>
    </div>
  )
}
function gameTitle(child: Content['child'], id?: string) {
  const game = child.games.find((g) => g.id === id)?.game
  return game ? titleFor(game.game, themeOf(game.topic)) : undefined
}
function Ready(props: Props) {
  const { day, view, child, act } = props
  if (day.use !== 'Jogar')
    return (
      <div className="pl-ready">
        <Check />
        <div>
          <strong data-first>{day.frase}</strong>
          <p>{day.sinal}</p>
        </div>
      </div>
    )
  const options = [...view.activities, { id: null, title: view.suggestion, skill: undefined }]
  return (
    <div className="pl-stack pl-games" role="group" aria-label="Escolha uma atividade">
      {options.map((opt) => {
        const picked = (day.gameId ?? null) === opt.id
        return (
          <button
            key={opt.id ?? 'age'}
            className="pl-ready"
            type="button"
            aria-pressed={picked}
            onClick={() => act({ operation: 'change', date: day.date, change: { gameId: opt.id } })}
          >
            <span className="pl-tick">{picked && <Check />}</span>
            <span>
              <strong data-first={picked || undefined}>
                {gameTitle(child, opt.id ?? undefined) ?? opt.title}
              </strong>
              <small>
                {opt.id
                  ? 'Você fez em “Criar um jogo”.'
                  : `Uma sugestão pra quem tem ${child.answers.idade} ${child.answers.idade === 1 ? 'ano' : 'anos'}. Olhe uma rodada antes.`}{' '}
                {opt.skill && <>Treina {lower(view.choices[opt.skill] ?? '')}.</>}
              </small>
            </span>
          </button>
        )
      })}
    </div>
  )
}
function Training({ day, view, capital }: Props & { capital?: boolean }) {
  const marked = day.skill && view.choices[day.skill]
  const ability = planSkills(
    day.gameId && marked ? marked : day.habilidade,
    day.kind !== 'parar' ? marked : undefined,
  ).join(' e ')
  return capital ? ability.charAt(0).toUpperCase() + ability.slice(1) : ability
}
function Swaps(props: Props) {
  const { day, act } = props
  const edit = useContext(OpenPhrase)
  return (
    <>
      <button
        type="button"
        className="sz-btn-outline"
        disabled={!!day.custom}
        onClick={() => act({ operation: 'change', date: day.date, change: { another: true } })}
      >
        <RefreshCw />
        {day.kind === 'parar' ? 'Outra atividade' : 'Outra frase'}
      </button>
      <button type="button" className="sz-btn-outline" onClick={() => edit(day)}>
        <Pencil />
        Mudar do meu jeito
      </button>
    </>
  )
}
function WeekCard(props: Props & { open: boolean; expand: () => void }) {
  const { day, view, act, open, expand } = props
  const title = dayName(day.date)
  const passed = day.date < view.today && view.settings.saved
  return (
    <article className={`pl-week-day ${day.kind}`} data-open={open}>
      <header>
        <h3>{title}</h3>
        <div className="pl-compact">
          <span>{labels[day.kind]}</span>
          <button type="button" className="sz-btn-outline" aria-expanded={open} onClick={expand}>
            Trocar
            <ChevronDown />
          </button>
        </div>
        <div className="pl-edit">
          {!passed && (
            <KindPicker
              value={day.kind}
              select={(kind) => act({ operation: 'change', date: day.date, change: { kind } })}
            />
          )}
        </div>
      </header>
      <div className="pl-stack">
        <p className="pl-compact">
          {useLabels[day.use]} · {view.names[day.topic]}
        </p>
        <div className="pl-edit">{!passed && <Choices {...props} />}</div>
        <p className="pl-quote">
          {day.kind === 'parar' ? (
            <>
              <small>Deixe pronto</small>
              {gameTitle(props.child, day.gameId) ?? day.frase}
            </>
          ) : (
            `“${day.frase}”`
          )}
        </p>
        <div className="pl-edit pl-stack">
          {day.pergunta && <p>À noite, pergunte “{day.pergunta}”</p>}
          {day.habilidade && (
            <p className="pl-line">
              <Brain />
              <span>
                <b>Treina</b> <Training {...props} />
              </span>
            </p>
          )}
          <div className="pl-actions">
            {passed ? <Reflection key={view.revision} {...props} /> : <Swaps {...props} />}
          </div>
        </div>
      </div>
    </article>
  )
}

export function Week(props: Content & { edit: () => void; expanded?: string }) {
  const { view, child, act, edit } = props
  const [opened, expand] = useState<string | undefined>(props.expanded)
  const name = child.answers.nome
  if (view.review?.length)
    return (
      <section data-screen="semana">
        <Review {...props} />
      </section>
    )
  return (
    <section className="pl-stack" data-screen="semana">
      <header className="pl-row">
        <div>
          <h2>
            A semana {person(props) === 'ela' ? 'da' : 'do'} {name?.first}
          </h2>
          <p>Já tá pronta. Troque só o que não combinar com a sua casa.</p>
        </div>
        <button type="button" className="sz-btn-outline" onClick={edit}>
          <Pencil />
          Mudar os dias
        </button>
      </header>
      <ExportPlan view={view} child={child} />
      <div className="pl-week">
        {view.days.map((day) => (
          <WeekCard
            key={day.date}
            {...props}
            day={day}
            open={(opened ?? view.days[0]?.date) === day.date}
            expand={() => expand(day.date)}
          />
        ))}
      </div>
      <Reminder key={view.revision} {...props} />
      {!view.settings.saved && (
        <div className="pl-save">
          <button type="button" className="sz-btn" onClick={() => act({ operation: 'saveWeek' })}>
            <Check />
            Guardar a semana
          </button>
        </div>
      )}
    </section>
  )
}
function Phrase(props: Props) {
  const { day, child, act } = props
  const he = person(props)
  const voice = useSceneVoice()
  const msg = (child.answers.idade ?? 0) >= 12 && day.kind === 'corrido'
  const text = day.pergunta ?? day.frase
  return (
    <section
      className="pl-box pl-sun pl-stack pl-phrase"
      data-message={msg ? (text.length > 150 ? 'long' : 'short') : undefined}
    >
      {day.kind === 'parar' ? (
        <>
          <b>O que fica pronto pra {he}</b>
          <Ready {...props} />
          <h3>{he === 'ele' ? 'Ele' : 'Ela'} já faz sem ajuda?</h3>
          <div className="pl-actions pl-alone">
            <button
              type="button"
              aria-pressed={day.independent === true}
              onClick={() => act({ operation: 'alone', date: day.date, can: true })}
              className="sz-btn-outline"
            >
              {day.independent === true && <Check />} Já
            </button>
            <button
              type="button"
              aria-pressed={day.independent === false}
              onClick={() => act({ operation: 'alone', date: day.date, can: false })}
              className="sz-btn-outline"
            >
              {day.independent === false && <Check />} Ainda não
            </button>
          </div>
          {day.independent === false && (
            <p role="status">
              {day.together
                ? `A primeira atividade ficou pra ${dayName(day.together)?.toLowerCase()}. Façam junto nessa primeira vez.`
                : 'Faça a primeira vez junto, num dia com tempo.'}
            </p>
          )}
          <b>No fim do dia</b>
        </>
      ) : (
        <b>
          {day.kind === 'tempo'
            ? `Sente do lado ${he === 'ela' ? 'dela' : 'dele'} e comece assim`
            : msg
              ? 'Mande por mensagem'
              : 'Fale e volte pro que tava fazendo'}
        </b>
      )}
      <p data-first={day.kind === 'parar' ? undefined : true} className="pl-quote">
        “{text}”
      </p>
      {msg && (
        <div className="pl-actions pl-message">
          <SendMessage text={text} />
        </div>
      )}
      {day.fazer && day.kind === 'tempo' && <p>{day.fazer}</p>}
      {day.kind !== 'parar' && (
        <p className="pl-line">
          <Eye />
          <span>
            <b>Repare se</b> {lower(day.sinal)}
          </span>
        </p>
      )}
      <div className="pl-actions">
        {voice.temVoz && (
          <button
            type="button"
            className="sz-btn-outline"
            onClick={() => (voice.falando ? voice.parar() : voice.falar([text]))}
          >
            <Volume2 />
            {voice.falando ? 'Parar' : 'Ouvir'}
          </button>
        )}
        <Swaps {...props} />
      </div>
    </section>
  )
}

function Guide({ day, child, slug, outline, view }: Props & { slug: string; outline: string[] }) {
  const { guide } = day
  const practiceName = day.skill
    ? planSkills(view.choices[day.skill], day.gameId ? undefined : day.habilidade)[0]
    : undefined
  const name = child.answers.nome
  const [opened, expand] = useState(false)
  const lesson = outline[guide.aula - 1]
  const [section, setSection] = useState<string>()
  useEffect(() => {
    if (!opened || !lesson) return
    setSection(undefined)
    const controller = new AbortController()
    async function findPart(lesson: string) {
      try {
        const url = `${cursoHref(slug)}/ferramentas/plano-telas-aliadas/parte?${new URLSearchParams({ aula: lesson, video: String(guide.video), nome: guide.nome })}`
        const response = await fetch(url, { cache: 'no-store', signal: controller.signal })
        if (response.ok) {
          const data: unknown = await response.json()
          if (!controller.signal.aborted && typeof data === 'string' && data) setSection(data)
        }
      } catch {
        /* O passo a passo continua disponível se a aula estiver fora do ar. */
      }
    }
    void findPart(lesson)
    return () => controller.abort()
  }, [opened, lesson, slug, guide.video, guide.nome])
  return (
    <section className="pl-guide">
      <button type="button" aria-expanded={opened} onClick={() => expand(!opened)}>
        <Lightbulb />
        <span>
          <b>Como fazer</b>
          <small>{guide.sua.charAt(0).toUpperCase() + guide.sua.slice(1)}.</small>
        </span>
        <ChevronDown />
      </button>
      <div className="pl-steps" data-open={opened}>
        <p className="pl-desktop">
          <b>A sua parte</b>
          {guide.sua.charAt(0).toUpperCase() + guide.sua.slice(1)}.
        </p>
        <p>
          <b>
            A parte {name?.pronoun === 'ela' ? 'da' : 'do'} {name?.first}
          </b>
          {guide.child.charAt(0).toUpperCase() + guide.child.slice(1)}.
        </p>
        <p>
          <b>Treino de hoje{practiceName ? `: ${lower(practiceName)}` : ''}</b>
          {day.exercise ?? (day.kind === 'parar' ? day.sinal : guide.sinal)}
        </p>
        <p>
          <b>{child.answers.idade === 1 ? 'Com 1 ano' : `Aos ${child.answers.idade} anos`}</b>
          {day.tip}
        </p>
        <p>
          <b>Se {name?.pronoun} não quiser</b>“Tá bom. Se der vontade, depois você me chama.” O
          convite continua de pé.
        </p>
        {section && lesson && (
          <a
            className="pl-link"
            href={`${cursoHref(slug, lesson)}#section=${encodeURIComponent(section)}`}
          >
            Rever esse pedaço na aula {guide.aula}
            <ArrowRight />
          </a>
        )}
      </div>
    </section>
  )
}

function Details(props: Props & { past?: boolean }) {
  const { day } = props
  const he = person(props) === 'ela' ? 'Ela' : 'Ele'
  return (
    <section className="pl-details">
      {day.permite && (
        <p>
          <Tablet />
          <span>
            <b>A tela {props.past ? 'permitiu' : 'permite'}</b>
            {day.permite}
          </span>
        </p>
      )}
      {day.habilidade && (
        <p>
          <Brain />
          <span>
            <b>
              {he} {props.past ? 'exercitou' : 'exercita'}
            </b>
            <Training {...props} capital />.
          </span>
        </p>
      )}
      {day.daily && (
        <p>
          <School />
          <span>
            <b>Onde isso ajuda</b>
            {day.daily}
          </span>
        </p>
      )}
    </section>
  )
}

function Next({ view, child }: Content) {
  const coming = [
    ...view.days.filter((d) => d.date > view.today),
    ...view.days.filter((d) => d.date < view.today && !d.extra),
  ].slice(0, 3)
  return coming.length ? (
    <section className="pl-stack">
      <h2>Os próximos dias</h2>
      <div className="pl-next">
        {coming.map((day) => (
          <div className={day.kind} key={day.date}>
            <h3>
              {dayName(day.date)} · {useLabels[day.use]}
            </h3>
            <p>
              {day.kind === 'parar' ? (
                <>
                  <small>Deixe pronto</small>
                  {gameTitle(child, day.gameId) ?? day.frase}
                </>
              ) : (
                `“${day.frase}”`
              )}
            </p>
          </div>
        ))}
      </div>
    </section>
  ) : null
}

export function Today(props: Content & { slug: string; outline: string[]; week: () => void }) {
  const [answer, respond] = useState<PlanResult['answer']>()
  const { view, act, child } = props
  const day = view.days.find((d) => d.date === view.today)

  const today = dayName(view.today)?.toLocaleLowerCase('pt-BR')
  if (!day)
    return (
      <div className="pl-stack" data-screen="livre">
        <section className="pl-box pl-sun pl-stack">
          <div>
            <h2>Hoje é {today}, e não tem nada no plano</h2>
            <p>Quer aproveitar a tela hoje também? Toque em como você tá, e a ideia aparece.</p>
          </div>
          {kinds.map((k) => (
            <button
              type="button"
              className="pl-free"
              key={k}
              onClick={() => act({ operation: 'today', kind: k })}
            >
              {labels[k]}
              <ChevronRight />
            </button>
          ))}
        </section>
        <Next {...props} />
        <div>
          <button type="button" className="sz-btn-outline" onClick={props.week}>
            Ver a semana
            <ArrowRight />
          </button>
        </div>
      </div>
    )
  const girl = child.answers.nome?.pronoun === 'ela'
  const data = { ...props, day }
  if (answer)
    return (
      <div data-screen={day.kind} className="pl-stack">
        <div className="pl-box pl-sun pl-line pl-remember">
          <img alt="" width={52} height={48} src={`/plano/${icons[day.use]}.svg`} />
          <div>
            <b>
              {dayName(day.date)} · {useLabels[day.use]} · {view.names[day.topic]}
            </b>
            <h2>“{day.pergunta ?? day.frase}”</h2>
          </div>
        </div>
        <Reflection
          {...data}
          initial={answer}
          exit={() => respond(undefined)}
          details={<Details {...data} past />}
        />
      </div>
    )
  return (
    <div className="pl-today" data-screen={day.kind}>
      <header className={`pl-today-top ${day.kind}`}>
        <Scene girl={girl} kind={day.kind} />
        <div className={`pl-heading ${day.kind}`}>
          <h2>Hoje é {today}</h2>
          <p className="pl-mobile-day">Um dia {labels[day.kind].toLowerCase()}</p>
          <p className="pl-prompt">Como você tá hoje? Se mudou, é só trocar.</p>
        </div>
      </header>
      <Phrase {...data} />
      <section className={`pl-shift ${day.kind}`}>
        <h3>Seu dia mudou?</h3>
        <KindPicker
          value={day.kind}
          select={(kind) => act({ operation: 'change', date: day.date, change: { kind } })}
        />
      </section>
      <Reflection
        key={view.revision}
        {...data}
        start={(a) => {
          respond(a)
          window.scrollTo(0, 0)
        }}
      />
      <Guide key={day.key} {...data} />
      <section className="pl-box pl-mist pl-stack pl-replace">
        <div>
          <h2>{girl ? 'Ela' : 'Ele'} tá fazendo outra coisa na tela?</h2>
          <p>Toque no uso ou no interesse. A frase muda na hora.</p>
        </div>
        <Choices {...data} />
      </section>
      {day.result?.answer !== 'no' && <Details {...data} />}
      <Next {...props} />
    </div>
  )
}
