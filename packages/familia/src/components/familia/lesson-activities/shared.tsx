import type { PlatformActivityProps } from '@sistemazero/member-shell/components/platform-activity'
import { ArrowRight, Brain, Check, RotateCcw, School, Tablet, Target, Volume2 } from 'lucide-react'
import { type ReactNode, useContext, useEffect, useRef, useState } from 'react'
import { ChildForm, ChildSelector, useProfiles } from '../course-tools/profiles'
import { ChildSuggestions } from './suggestions'
import './activities.css'

import { feminine } from './language'

function narration(root: HTMLElement | null) {
  if (!root) return ''
  if (root.classList.contains('fc-story')) {
    const section = root.querySelector('.fc-body')
    if (!section) return ''
    const content =
      section.querySelector('.fc-feedback') && !section.querySelector('.fc-home')
        ? section.querySelectorAll('.fc-feedback, .fc-other>div>p')
        : section.querySelectorAll(
            'h3,h4,p,button[aria-pressed],[data-read],.fc-signal [aria-current]',
          )
    return Array.from(content)
      .filter((node) => node.getClientRects().length > 0)
      .map((node) =>
        node instanceof HTMLElement ? node.innerText.trim() : node.textContent?.trim(),
      )
      .filter(Boolean)
      .join('. ')
  }
  const copy = root.cloneNode(true) as HTMLElement
  for (const el of copy.querySelectorAll(
    '.fa-actions,.fa-child,.fa-title p,nav,.fa-link,.fa-next,.fa-home button,button:not([aria-pressed]),[aria-hidden=true],svg',
  ))
    el.remove()
  return Array.from(
    copy.querySelectorAll(
      'h2,h3,h4,p,button[aria-pressed],.fa-outcome>div,.fa-legend>span,[data-read]',
    ),
  )
    .filter((el) => !el.parentElement?.closest('[data-read]'))
    .map((el) => el.textContent?.trim())
    .join('. ')
}
export type Props = PlatformActivityProps
export function Art({ id, alt = '', size = 46 }: { id: string; alt?: string; size?: number }) {
  return (
    <img
      src={'/atividades/' + id + '.svg'}
      alt={alt}
      width={size}
      style={{ width: size, maxWidth: '100%' }}
    />
  )
}
export function Listen({ read }: { read: () => string }) {
  const [supported, set] = useState(false)
  useEffect(() => {
    set(Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance))
    return () => window.speechSynthesis?.cancel()
  }, [])
  if (!supported) return null
  return (
    <button
      type="button"
      className="sz-btn-outline"
      aria-label="Ouvir"
      onClick={() => {
        speechSynthesis.cancel()
        const speech = new SpeechSynthesisUtterance(read())
        speech.lang = 'pt-BR'
        speechSynthesis.speak(speech)
      }}
    >
      <Volume2 size={19} />
      <span>Ouvir</span>
    </button>
  )
}
export type Profile = ReturnType<typeof useProfiles>
export function Frame({
  title,
  art,
  goal,
  story,
  activity,
  children,
}: {
  title: string | ((profile: Profile) => string)
  art: string
  goal: string
  story?: { page: number; response?: string; restart: () => void; icon: ReactNode }
  activity: Props
  children: (profile: Profile) => ReactNode
}) {
  const suggestions = useContext(ChildSuggestions)
  const profile = useProfiles(activity.courseSlug, activity.preview)
  const [form, toggle] = useState(false)
  const root = useRef<HTMLElement>(null)
  const female = profile.child?.answers.nome?.pronoun === 'ela'
  return (
    <section
      className={story ? 'fa-lesson sz-card fc-story' : 'fa-lesson sz-card'}
      data-page={story?.page}
      ref={root}
      aria-label={typeof title === 'string' ? title : title(profile)}
    >
      <div className="fa-header">
        <div className="fa-title">
          {story ? (
            <span>{story.icon}</span>
          ) : (
            goal && (
              <span>
                <Art id={art} size={60} />
              </span>
            )
          )}
          <div>
            <h2>{typeof title === 'string' ? title : title(profile)}</h2>
            <p>{female && !story ? feminine(activity.instructions) : activity.instructions}</p>
          </div>
        </div>
        <div className="fa-actions">
          <Listen
            key={story && story.page + String(story.response)}
            read={() => narration(root.current)}
          />
          {goal && art !== 'chave' && (
            <button
              aria-label="Fazer de novo"
              className="sz-btn-outline"
              type="button"
              onClick={() => {
                if (story) story.restart()
                else activity.onChange({})
                root.current?.scrollIntoView({ block: 'start' })
              }}
            >
              <RotateCcw size={18} />
              <span>Fazer de novo</span>
            </button>
          )}
        </div>
        {goal && !story?.page && (
          <p className="fa-goal">
            <Target size={21} />
            <span>
              <b>Pra quê:</b> {female && !story ? feminine(goal) : goal}
            </span>
          </p>
        )}
        {!story && goal && (art !== 'mapa' || profile.child) && (
          <div className="fa-child">
            {profile.child ? (
              <ChildSelector suggestions={suggestions} profile={profile} />
            ) : (
              <button
                className="sz-btn-outline"
                type="button"
                aria-expanded={form}
                onClick={() => toggle(!form)}
              >
                Dizer quem é seu filho
              </button>
            )}
          </div>
        )}
      </div>
      {profile.error && (
        <p role="alert">
          Não deu pra abrir a atividade agora.{' '}
          <button type="button" className="sz-btn-outline" onClick={profile.load}>
            Tentar de novo
          </button>
        </p>
      )}
      {form && !profile.child && (
        <ChildForm suggestions={suggestions} profile={profile} done={() => toggle(false)} />
      )}
      {children(profile)}
    </section>
  )
}
export function Options({
  options,
  renderOption,
  value,
  choose,
}: {
  options: readonly string[]
  renderOption?: (text: string) => ReactNode
  value: unknown
  choose: (i: number) => void
}) {
  return (
    <div className="fa-options">
      {options.map((text, i) => (
        <button type="button" aria-pressed={value === i} key={text} onClick={() => choose(i)}>
          <span>{value === i && <Check size={17} />}</span>
          {renderOption ? renderOption(text) : text}
        </button>
      ))}
    </div>
  )
}
export function Reveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (el && el.getBoundingClientRect().top > window.innerHeight - 95)
      window.scrollBy({ top: el.getBoundingClientRect().top - window.innerHeight + 115 })
  }, [])
  return (
    <div className="fa-stack" ref={ref} aria-live="polite">
      {children}
    </div>
  )
}
export function Outcome({
  texts,
  skill,
  female = false,
  adult = false,
  labels,
}: {
  skill?: string
  texts: readonly string[]
  female?: boolean
  adult?: boolean
  labels?: readonly string[]
}) {
  const who = female ? 'ela' : 'ele'
  const titles = labels ?? [
    adult ? 'A tela permite' : 'A tela permitiu',
    adult ? 'Quando é ' + who + ' que pensa, exercita' : female ? 'Ela exercitou' : 'Ele exercitou',
    'Onde isso ajuda',
  ]
  return (
    <div className="fa-outcome">
      {[Tablet, Brain, School].map((Icon, i) => (
        <div key={titles[i]}>
          <span>
            <Icon size={22} />
          </span>
          <div>
            <b>{titles[i]}</b>
            {i === 1 && skill && texts[i]?.startsWith(skill) ? (
              <>
                <strong>{skill}</strong>
                {texts[i].slice(skill.length)}
              </>
            ) : (
              texts[i]
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
export function Next({ label, go }: { label: string; go: () => void }) {
  return (
    <button type="button" className="sz-btn fa-next" onClick={go}>
      {label}
      <ArrowRight size={20} />
    </button>
  )
}
export function Say({
  text,
  girl = false,
  short,
}: {
  text: string
  short?: boolean
  girl?: boolean
}) {
  return (
    <div className="fa-say">
      <span>
        <Art id={girl ? 'debinha' : 'dede'} size={119} />
      </span>
      <p>
        {!short && <b>{girl ? 'Debinha' : 'Dedé'}</b>}
        {text}
      </p>
    </div>
  )
}
type Part = { who: string; weight: number; text: string }
export function Bar({ parts, small = false }: { parts: readonly Part[]; small?: boolean }) {
  return (
    <div className="fa-bar">
      {!small && <b>Quem pensou aqui?</b>}
      <div className="fa-strip" aria-hidden="true">
        {parts.map((p) => (
          <span key={p.who} data-person={p.who} style={{ flex: p.weight }} />
        ))}
      </div>
      {!small && (
        <div className="fa-legend">
          {parts.map((p) => (
            <span key={p.who}>
              <i data-person={p.who} />
              <b>{p.who}</b> {p.text}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
