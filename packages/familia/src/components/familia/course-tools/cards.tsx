import type { Game } from '@sistemazero/core/course-tools'
import { Dialog } from '@sistemazero/ui/dialog'
import {
  Brain,
  Check,
  Gamepad2,
  Play as PlayIcon,
  Plus,
  RefreshCw,
  Repeat,
  School,
  Star,
  Tablet,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { adapt, backdrop, definition, image, questions } from './definition'
import { TrainingFrame } from './frame'
import type { skillInvitation } from './invite'
import {
  games,
  levelFor,
  matchingThemes,
  type Theme,
  themeOf,
  themes,
  titleFor,
  topicOf,
} from './material'
export type Words = (text: string) => string
export type Play = (game: Game, mode: 'play' | 'more' | 'edit' | 'test', id?: string) => void

function ThemeButton({
  topic,
  on,
  select,
  lazy,
}: {
  topic: number
  on: boolean
  select: (x: number) => void
  lazy?: boolean
}) {
  const t = themeOf(topic)
  return (
    <button
      type="button"
      className="gj-choice gj-theme"
      aria-pressed={on}
      onClick={() => select(topic)}
    >
      <span style={{ backgroundImage: 'url("' + backdrop(t.scene) + '")' }}>
        <img
          alt=""
          src={image(t.hero)}
          width={112}
          height={90}
          loading={lazy ? 'lazy' : undefined}
        />
      </span>
      <strong>
        {t.name}
        {on && <Check size={21} />}
      </strong>
    </button>
  )
}

function TopicPicker({ value, select }: { value?: number; select: (topic: number) => void }) {
  const [query, search] = useState('')
  const groups = useMemo(() => {
    const grouped = new Map<string, Theme[]>()
    for (const theme of matchingThemes(query)) {
      const group = grouped.get(theme.group)
      if (group) group.push(theme)
      else grouped.set(theme.group, [theme])
    }
    return Array.from(grouped)
  }, [query])
  const other = topicOf(themes.find((t) => t.key === 'coracao')!)

  return (
    <>
      <input
        type="search"
        aria-label="Buscar assunto"
        placeholder="Buscar assunto"
        className="w-full min-h-12 p-3 border rounded-xl"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <div className="gj-picker">
        {!groups.length && (
          <section>
            <p role="status">Não achei esse. Escolhe um parecido ou usa “Outro assunto”.</p>
            <ThemeButton topic={other} on={value === other} select={select} />
          </section>
        )}
        {groups.map(([group, topics]) => (
          <section key={group}>
            <h3>{group}</h3>
            <div className="gj-grid gj-two">
              {topics.map((theme) => {
                const topic = topicOf(theme)
                return (
                  <ThemeButton
                    key={theme.key}
                    topic={topic}
                    on={topic === value}
                    select={select}
                    lazy
                  />
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}

export function Topics({
  items,
  value,
  select,
}: {
  items: number[]
  value?: number
  select: (x: number) => void
}) {
  const [open, show] = useState(false)
  const visible = value != null && !items.includes(value) ? [value, ...items.slice(0, 2)] : items
  return (
    <>
      <h2>1. Com que assunto?</h2>
      <div className="gj-grid gj-themes">
        {visible.map((x) => (
          <ThemeButton key={x} topic={x} on={x === value} select={select} />
        ))}
        <button type="button" className="gj-choice gj-theme gj-more" onClick={() => show(true)}>
          <span>
            <Plus size={36} />
          </span>
          <strong>Outro assunto</strong>
        </button>
      </div>
      <Dialog open={open} onClose={() => show(false)} title="Outro assunto">
        <TopicPicker
          value={value}
          select={(topic) => {
            select(topic)
            show(false)
          }}
        />
      </Dialog>
    </>
  )
}
export function Skills({
  words,
  invite,
  preferred,
  value,
  select,
}: {
  words: Words
  invite: ReturnType<typeof skillInvitation>
  preferred: string[]
  value?: string
  select: (s: string) => void
}) {
  const sorted = [...questions].sort(
    (a, b) => Number(preferred.includes(b.id)) - Number(preferred.includes(a.id)),
  )
  return (
    <>
      <h2>{words('2. O que vale a pena ele exercitar?')}</h2>
      {invite && !invite.answered && (
        <p className="mb-3">
          Na dúvida sobre qual escolher?{' '}
          <Link className="font-bold text-blue-700 underline" href={invite.href}>
            A aula {invite.number}
          </Link>{' '}
          te ajuda a descobrir.
        </p>
      )}
      <div className="gj-grid">
        {sorted.map((s) => (
          <button
            type="button"
            key={s.id}
            className="gj-choice gj-skill"
            aria-pressed={value === s.id}
            onClick={() => select(s.id)}
          >
            <img alt="" src={image(s.icon)} width={52} height={44} />
            <span>
              <strong>{s.name}</strong>
              {s.description}
              {invite?.answered && preferred.includes(s.id) && (
                <b className="mt-1 flex gap-1 items-center text-blue-700">
                  <Star size={16} />
                  Você marcou na aula {invite.number}
                </b>
              )}
            </span>
            {value === s.id && <Check className="gj-check" size={21} />}
          </button>
        ))}
      </div>
    </>
  )
}
export function Answer({
  label,
  detail,
  on,
  click,
}: {
  label: string
  detail?: string
  on: boolean
  click: () => void
}) {
  return (
    <button className="gj-choice gj-answer" type="button" aria-pressed={on} onClick={click}>
      <span className="gj-circle">{on && <Check size={16} />}</span>
      <span>
        <b>{label}</b>
        {detail && <span className="block">{detail}</span>}
      </span>
    </button>
  )
}
export function BoardPreview({ game, small = false }: { game: Game; small?: boolean }) {
  const holder = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(!small)
  useEffect(() => {
    if (!holder.current) return
    const board = holder.current
    const resize = () => board.style.setProperty('--board-scale', String(board.clientWidth / 390))
    resize()
    const sizes = new ResizeObserver(resize)
    sizes.observe(board)
    return () => sizes.disconnect()
  }, [])
  useEffect(() => {
    if (!small || !holder.current) return
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => setNear(entries.some((e) => e.isIntersecting)),
      { rootMargin: '240px' },
    )
    observer.observe(holder.current)
    return () => observer.disconnect()
  }, [small])
  const def = useMemo(() => (near ? definition(game, '', '', 'preview') : null), [game, near])
  return (
    <div ref={holder} className={small ? 'gj-mini gj-small' : 'gj-mini'} aria-hidden="true">
      <div>{def && <TrainingFrame definition={def} />}</div>
    </div>
  )
}
export function Ready({
  game,
  words,
  play,
  resume,
  change,
}: {
  game: Game
  words: Words
  play: Play
  resume?: (() => void) | undefined
  change: () => void
}) {
  const entry = games[game.game],
    skill = questions.find((q) => q.id === entry.skill)!,
    theme = themeOf(game.topic)
  let description = entry.description
  if (game.game === 'mudou' && levelFor(game.age, game.answer) !== 4)
    description = 'Dois desenhos quase iguais. Ele acha as diferenças.'
  if (game.game === 'contrario' && theme.key !== 'bola')
    description = 'Um desenho vai pra um lado. Ele vai pro outro.'
  if (game.game === 'ordem' && theme.key !== 'janelas')
    description = 'Ele põe as partes da história na ordem.'
  return (
    <div className="gj-ready">
      <BoardPreview game={game} />
      <div>
        <b className="text-blue-700">{words('O jogo do Theo')}</b>
        <h2>{titleFor(game.game, theme)}</h2>
        <p>{words(description)}</p>
        <div className="gj-tags">
          {[
            theme.name,
            skill.name,
            words(skill.answers[game.answer]!),
            game.age + (game.age === 1 ? ' ano' : ' anos'),
          ].map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
        <p className="rounded-2xl bg-white p-4">
          <strong>Repare se </strong>
          {words(skill.notice)}
        </p>
        <div className="gj-actions mt-4">
          <button
            type="button"
            className="sz-btn"
            onClick={() => (resume ? resume() : play(game, 'play'))}
          >
            <Gamepad2 />
            {resume
              ? 'Continuar de onde parou'
              : words(entry.pair || game.age <= 4 ? 'Jogar com ele' : 'Passar pro meu filho')}
          </button>
          <button type="button" className="sz-btn-outline" onClick={() => play(game, 'test')}>
            <PlayIcon />
            Experimentar antes
          </button>
          <button type="button" className="sz-btn-outline" onClick={change}>
            <RefreshCw />
            Outro jogo
          </button>
        </div>
      </div>
    </div>
  )
}
export function After({ game, play, words }: { game: Game; play: Play; words: Words }) {
  const [choice, set] = useState<number>()
  if (game.custom)
    return (
      <section className="gj-after">
        <h2>{words('Você jogou o jogo que o Theo fez')}</h2>
        <div className="gj-facts">
          <div>
            <Tablet />
            <p>
              <b>A tela permitiu</b>Montar um jogo tocando nos desenhos e ver alguém jogar na mesma
              hora.
            </p>
          </div>
          <div>
            <Brain />
            <p>
              <b>{words('Ele exercitou')}</b>
              <strong>Planejamento.</strong>{' '}
              {words(
                'Pra montar, ele pensou no que ia ser fácil e no que ia ser difícil pra você.',
              )}
            </p>
          </div>
          <div>
            <School />
            <p>
              <b>Onde isso ajuda</b>Num trabalho com várias etapas, pra saber por onde começar.
            </p>
          </div>
        </div>
        <div className="gj-actions">
          <button type="button" className="sz-btn" onClick={() => play(game, 'test')}>
            <PlayIcon />
            Jogar de novo
          </button>
          <button type="button" className="sz-btn-outline" onClick={() => play(game, 'edit')}>
            <Repeat />
            {words('Passar pra ele mudar')}
          </button>
        </div>
      </section>
    )
  const item = games[game.game],
    skill = questions.find((x) => x.id === item.skill)!,
    selected = choice == null ? undefined : item.options[choice]
  const story = game.game === 'historia',
    pair = game.game === 'quanto'
  const help = story
    ? [
        'Quando ele precisar esperar e a paciência acabar.',
        'Quando ele perder de verdade e chegar em casa com raiva.',
        'Quando ele for pra um lugar novo e der um frio na barriga.',
      ][game.seed % 3]!
    : item.help
  const more = story
    ? choice === 2
      ? 'Outra hora, tem mais uma história da Nina.'
      : 'Pergunte só isso: “E o que te ajudou naquele dia?” Outra hora, tem mais uma história da Nina.'
    : item.more
  return (
    <section className="gj-after">
      <h2>{words(item.ask)}</h2>
      <div className="gj-grid">
        {item.options.map((opt, i) => (
          <Answer
            key={opt.option}
            label={words(opt.option)}
            on={i === choice}
            click={() => set(i)}
          />
        ))}
      </div>
      {selected && (
        <div aria-live="polite">
          <h3>
            {words(
              selected.heading ||
                (choice === 2
                  ? 'Agora você já sabe como ajudar'
                  : 'Ele achou um caminho pra resolver'),
            )}
          </h3>
          <div className="gj-facts">
            <div>
              <Tablet />
              <p>
                <b>A tela permitiu</b>
                {words(item.allowed)}
              </p>
            </div>
            <div>
              <Brain />
              <p>
                <b>{words('Ele exercitou')}</b>
                <strong>{skill.name}. </strong>
                {words(selected.text)}
              </p>
            </div>
            <div>
              <School />
              <p>
                <b>Onde isso ajuda</b>
                {words(help)}
              </p>
            </div>
          </div>
          <div className="gj-grid gj-two mt-5">
            <article>
              <h3>
                <img width={54} alt="" src={image('volta')} />
                {words(
                  story || pair ? 'Se ele quiser continuar' : 'Mais uma rodada, um pouco diferente',
                )}
              </h3>
              <p>{words(more)}</p>
              <button
                type="button"
                className="sz-btn-outline"
                onClick={() => {
                  const { custom: _, ...data } = game
                  play({ ...data, seed: (game.seed % 2147483646) + 1 }, 'more')
                }}
              >
                <PlayIcon />
                {story ? 'Outra história' : pair ? 'Outra situação' : 'Jogar assim'}
              </button>
            </article>
            <article>
              <h3>
                <img width={54} alt="" src={image('magica')} />
                {words('Agora ele mexe no jogo')}
              </h3>
              <p>{words(item.make)}</p>
              <button type="button" className="sz-btn-outline" onClick={() => play(game, 'edit')}>
                <Repeat />
                {words('Passar pra ele mudar')}
              </button>
            </article>
          </div>
        </div>
      )}
    </section>
  )
}
