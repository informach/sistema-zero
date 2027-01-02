import type { Survey } from '@sistemazero/core/course-tools'
import { uses } from '@sistemazero/core/course-tools/plan'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { ToolArt } from '@sistemazero/ui/course-tools'
import { ArrowRight, Download, Play } from 'lucide-react'
import { useContext, useEffect, useId, useRef, useState } from 'react'
import { cursoHref } from '@/lib/familia-routes'
import { activityPage, childInfo } from './flow'
import { useCatalog } from './home'
import { practice } from './practice'
import { Options, Outcome, type Profile, type Props } from './shared'
import { LessonLinks } from './suggestions'
import { advice, beliefs, frequency, recognition, rows } from './survey-copy'
import './survey.css'
export default function Start(activity: Props) {
  return activityPage(
    activity,
    0,
    'fala',
    (profile) => profile.state && <Questions profile={profile} activity={activity} phase="start" />,
  )
}
export function Final(activity: Props) {
  return activityPage(
    activity,
    11,
    'fala',
    (profile) => profile.state && <Questions profile={profile} activity={activity} phase="end" />,
  )
}

function Text({
  value,
  set,
  label,
}: {
  value: string
  set: (text: string) => void
  label: string
}) {
  const { viewer } = useContext(LessonLinks)
  const field = useId()
  const [busy, record] = useState(false)
  return (
    <div className="fa-stack">
      <textarea
        aria-label={label}
        id={field}
        placeholder={label}
        maxLength={600}
        rows={3}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      <div className="fa-line">
        {viewer && (
          <VoiceInputButton
            viewerId={viewer}
            value={value}
            maxLength={600}
            onChange={set}
            onBusyChange={record}
            onSpoken={() => {}}
            textareaId={field}
            label="Falar em vez de escrever"
          />
        )}
        {value && (
          <button type="button" className="fa-link" disabled={busy} onClick={() => set('')}>
            Apagar o que escrevi
          </button>
        )}
      </div>
    </div>
  )
}
function Questions({
  activity,
  profile,
  phase,
}: {
  activity: Props
  profile: Profile
  phase: 'start' | 'end'
}) {
  const end = phase === 'end'
  const [data, set] = useState<Survey>(profile.state?.reflection?.[phase] ?? {})
  const [show, compare] = useState(end && !!activity.answers.compared)
  const [status, mark] = useState<'busy' | 'error' | 'saved' | 'idle'>('idle')
  const sequence = useRef(0)
  const current = useRef(data)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const pending = useRef<(() => void) | undefined>(undefined)
  function flush() {
    clearTimeout(timer.current)
    pending.current?.()
    pending.current = undefined
  }
  useEffect(() => flush, [])
  function type(change: Survey) {
    clearTimeout(timer.current)
    current.current = { ...current.current, ...change }
    set(current.current)
    mark('busy')
    sequence.current++
    pending.current = () => void save({})
    timer.current = setTimeout(flush, 300)
  }
  const { who, of, girl } = end
    ? childInfo(profile)
    : { who: 'seu filho', of: 'do seu filho', girl: false }
  const pronoun = girl ? 'ela' : 'ele'
  async function save(change: Survey, finished = false) {
    clearTimeout(timer.current)
    pending.current = undefined
    const value = { ...current.current, ...change }
    if (value.recognize !== 2) delete value.example
    current.current = value
    set(value)
    const seq = ++sequence.current
    mark('busy')
    try {
      await profile.send({
        action: 'survey',
        phase,
        lessonId: activity.lessonId,
        blockId: activity.blockId,
        data: value,
        finished,
        child: end ? profile.child?.id : undefined,
      })
      if (seq !== sequence.current) return
      mark('saved')
      if (finished) {
        compare(true)
        activity.onChange({ compared: true, completed: true })
        window.scrollTo(0, 0)
      } else if (!end && !activity.answers.responded)
        activity.onChange({ responded: true, completed: true })
    } catch {
      if (seq === sequence.current) mark('error')
    }
  }
  if (show)
    return (
      <Comparison
        data={data}
        activity={activity}
        profile={profile}
        edit={() => {
          compare(false)
          activity.onChange({})
        }}
      />
    )
  const heading = (n: number, text: string) => (
    <h3 className="fa-number">
      <span>{n}</span>
      {text}
    </h3>
  )
  return (
    <div className="fa-survey fa-stack">
      <div
        className="fa-together"
        aria-hidden="true"
        style={{ backgroundImage: "url('/plano/sala.svg')" }}
      >
        <img alt="" src="/plano/dede.svg" />
        <img alt="" src="/plano/julio.svg" />
        <span>
          <Play size={68} />
        </span>
      </div>
      {heading(
        1,
        'Quando você pensa nas telas e no desenvolvimento ' +
          of +
          ', qual frase parece mais com você?',
      )}
      <Options value={data.belief} options={beliefs} choose={(belief) => save({ belief })} />
      {heading(
        2,
        'Pense numa coisa que ' +
          who +
          ' adora ver ou jogar. Como você usaria isso pra ajudar ' +
          pronoun +
          ' a se desenvolver?',
      )}
      <Text label="Escreva aqui" value={data.idea ?? ''} set={(idea) => type({ idea })} />
      {heading(
        3,
        'Quando ' + who + ' assiste ou joga, você sabe dizer o que ' + pronoun + ' tá exercitando?',
      )}
      <Options
        value={data.recognize}
        options={recognition}
        choose={(recognize) => save({ recognize })}
      />
      {data.recognize === 2 && (
        <>
          <b>Conte um</b>
          <Text
            label="Conte um exemplo"
            value={data.example ?? ''}
            set={(example) => type({ example })}
          />
        </>
      )}
      {end ? (
        <>
          {heading(
            4,
            'A quarta pergunta fica pra daqui a sete dias, depois da sua primeira semana com o plano. A gente te chama.',
          )}
          <button
            type="button"
            className="sz-btn"
            disabled={
              status === 'busy' || data.belief === undefined || data.recognize === undefined
            }
            onClick={() => save({}, true)}
          >
            Ver o que mudou
          </button>
        </>
      ) : (
        <>
          {heading(
            4,
            'Nos últimos sete dias, quantas vezes você aproveitou um vídeo ou um jogo do seu filho pra ajudar ele a pensar, explicar ou inventar?',
          )}
          <Options value={data.times} options={frequency} choose={(times) => save({ times })} />
        </>
      )}
      {status === 'error' ? (
        <p role="alert">
          Não deu pra guardar agora. Suas escolhas continuam aqui.{' '}
          <button type="button" onClick={() => save({})}>
            Tentar guardar
          </button>
        </p>
      ) : (
        !end && (
          <p role="status">
            {status === 'saved' ? 'Guardado. ' : status === 'busy' ? 'Guardando… ' : ''}Não tem
            resposta certa. Elas ficam na sua conta, e a nossa equipe só vê os números de todo mundo
            somados, sem o seu nome.
          </p>
        )
      )}
    </div>
  )
}
function Comparison({
  activity,
  profile,
  data,
  edit,
}: {
  activity: Props
  profile: Profile
  data: Survey
  edit: () => void
}) {
  const { girl, who } = childInfo(profile)
  const { plan, ids } = useContext(LessonLinks)
  const r = profile.state?.reflection
  const before =
    r?.start && Object.values(r.start).some((x) => x !== undefined && x !== '')
      ? rows(r.start)
      : null
  const today = rows({ ...data, times: r?.week })
  if (r?.week === undefined) today[3] = 'A gente pergunta daqui a sete dias.'
  const headings = [
    'Como você enxerga as telas',
    'Como usaria o que ' + (girl ? 'ela' : 'ele') + ' adora',
    'O que ' + (girl ? 'ela' : 'ele') + ' exercita quando assiste ou joga',
    'Quantas vezes você aproveita pra ajudar',
  ]
  const tip = advice(data, who, girl)
  const { data: catalog } = useCatalog(activity, profile)
  const subjects = (profile.child?.answers.assunto ?? []).flatMap((id) => catalog?.topics[id] ?? [])
  const skills = profile.child?.answers.exercitar
  const match = subjects
    .flatMap((subject) =>
      uses.flatMap((use) =>
        [subject.ideas[use].tempo, subject.ideas[use].corrido].map((idea) => ({ subject, idea })),
      ),
    )
    .find(({ idea }) => skills?.some((s) => catalog?.trains[idea.habilidade ?? '']?.includes(s)))
  const subject = match?.subject ?? subjects[0]
  const idea = match?.idea ?? subject?.ideas.Assistir.tempo
  const skill = idea?.habilidade ?? ''
  const lines = [idea?.permite ?? '', skill + '. ' + practice[skill], catalog?.help[skill] ?? '']
  async function pdf() {
    const { buildSheet } = await import('../course-tools/plan/plan-pdf')
    const bytes = await buildSheet({
      title: 'Suas respostas · ' + new Date().toLocaleDateString('pt-BR'),
      first: profile.child?.answers.nome?.first ?? '',
      rows: [
        ...headings.map((heading, i) => ({
          heading,
          text: before ? '' : 'Hoje · ' + today[i],
          comparison: before ? ([before[i] ?? '', today[i] ?? ''] as [string, string]) : undefined,
        })),
        ...(idea ? [{ heading: 'O que a tela já pode fazer', text: lines.join('\n') }] : []),
      ],
    })
    const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'minhas-respostas.pdf'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  }
  return (
    <>
      {!before && <p>No começo do curso, você não respondeu. Fica guardado o de hoje.</p>}
      {headings.map((h, i) => (
        <div className="fa-stack" key={h}>
          <b>{h}</b>
          <div className={before ? 'fa-comparison' : ''}>
            {before && (
              <div className="fa-summary">
                <b>Na primeira aula</b>
                <p>{before[i]}</p>
              </div>
            )}
            {before && <ArrowRight className="fa-between" aria-hidden="true" />}
            <div className="fa-summary fa-blue">
              <b>Hoje</b>
              <p>
                <strong>{today[i]}</strong>
              </p>
            </div>
          </div>
        </div>
      ))}
      <div className="fa-advice">
        <b>{tip.text}</b>
        {tip.lesson > 0 && ids?.[tip.lesson - 1] && (
          <a className="fa-link" href={cursoHref(activity.courseSlug, ids[tip.lesson - 1])}>
            Rever a aula {tip.lesson}
          </a>
        )}
      </div>
      {subject && idea && (
        <>
          <h3>
            O que a tela já pode fazer {girl ? 'pela' : 'pelo'} {profile.child?.answers.nome?.first}
          </h3>
          <p>
            Com {subject.name.toLocaleLowerCase('pt-BR')}, que {girl ? 'ela' : 'ele'} adora
            {match ? ', e com o que você marcou na aula 2.' : '.'}
          </p>
          <Outcome
            labels={['A tela permite', girl ? 'Ela exercita' : 'Ele exercita', 'Onde isso ajuda']}
            skill={skill + '.'}
            texts={lines}
          />
        </>
      )}
      {plan && (
        <div className="fa-summary fa-blue fa-line">
          <ToolArt art="plano" />
          <div className="fa-stack">
            {plan.open ? (
              <>
                <b>O seu Plano Telas Aliadas já tá aberto.</b>
                <a
                  className="sz-btn"
                  href={cursoHref(activity.courseSlug) + '/ferramentas/plano-telas-aliadas'}
                >
                  Abrir o meu plano
                </a>
              </>
            ) : (
              <>
                <b>Falta só escolher por onde começar</b>
                <p>Conclua a aula e libere o seu Plano Telas Aliadas.</p>
              </>
            )}
          </div>
        </div>
      )}
      <div className="fa-line">
        <button type="button" className="sz-btn-outline" onClick={pdf}>
          <Download size={19} />
          Baixar em PDF
        </button>
        <button type="button" className="fa-link" onClick={edit}>
          Mudar as minhas respostas
        </button>
      </div>
    </>
  )
}
