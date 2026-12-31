'use client'
import {
  type Child,
  type Game,
  gameSchema,
  type SavedGame,
  skills,
  type ToolCommand,
} from '@sistemazero/core/course-tools'
import { useSceneVoice } from '@sistemazero/member-shell/components/use-scene-voice'
import { ToolArt } from '@sistemazero/ui/course-tools'
import { ChevronRight, Play, RotateCcw, Target, Volume2, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cursoHref } from '@/lib/familia-routes'
import { After, Answer, BoardPreview, Ready, Skills, type Play as Start, Topics } from './cards'
import { adapt, definition, questions } from './definition'
import { TrainingFrame } from './frame'
import { skillInvitation } from './invite'
import { games, levelFor, themeOf, themes, titleFor, topicOf } from './material'
import { ChildForm, ChildSelector, type Suggestion, useProfiles } from './profiles'
import './game.css'

interface Props {
  slug: string
  title: string
  adult: string
  outline: string[]
  preview?: boolean
  suggestions: Suggestion[]
}
type Profiles = ReturnType<typeof useProfiles>
interface Session {
  data: ReturnType<typeof definition>
  test: boolean
  game: Game
}
export function CreateGame(props: Props) {
  const profile = useProfiles(props.slug, props.preview)
  if (profile.error)
    return (
      <button type="button" className="sz-btn-outline" onClick={profile.load}>
        Tentar de novo
      </button>
    )
  if (!profile.state) return <p role="status">Abrindo o jogo…</p>
  return <Workspace key={profile.child?.id ?? 'nova'} {...props} profile={profile} />
}
function Workspace({
  profile,
  adult,
  outline,
  slug,
  title,
  suggestions,
}: Props & { profile: Profiles }) {
  const { child, send } = profile,
    answers = child?.answers,
    first = answers?.nome?.first ?? '',
    girl = answers?.nome?.pronoun === 'ela'
  const [topic, setTopic] = useState<number>(),
    [skill, setSkill] = useState<string>(),
    [answer, setAnswer] = useState<number>(),
    [second, swap] = useState(false)
  const [seed, shuffle] = useState(1),
    [replace, edit] = useState<string>(),
    [savedAge, keepAge] = useState<number>()
  const [session, launch] = useState<Session>(),
    [visible, show] = useState(false),
    [after, finish] = useState<Game>()
  const [failed, fail] = useState<ToolCommand[]>([])
  const page = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const voice = useSceneVoice()
  const age = savedAge ?? answers?.idade ?? 8
  const words = (text: string) => adapt(text, first, girl, topic ?? 7)
  const selected = questions.find((q) => q.id === skill)
  const code = selected?.games[Number(second)] as Game['game'] | undefined
  const ready = useMemo<Game | undefined>(
    () =>
      code && topic !== undefined && answer != null
        ? { version: 1, game: code, answer, age, topic, seed }
        : undefined,
    [topic, age, code, answer, seed],
  )
  const items =
    answers?.assunto ??
    ['gato', 'pecas', 'bola'].map((id) => topicOf(themes.find((t) => t.key === id)!))
  const invite = child
    ? skillInvitation(slug, outline, profile.state?.skillLessons ?? [], child)
    : null
  function save(cmd: ToolCommand) {
    void send(cmd).catch(() => fail((q) => [...q, cmd]))
  }
  function reset() {
    setTopic(undefined)
    setSkill(undefined)
    setAnswer(undefined)
    edit(undefined)
    keepAge(undefined)
    swap(false)
    launch(undefined)
    finish(undefined)
    voice.parar()
    shuffle((crypto.getRandomValues(new Uint32Array(1))[0]! % 2147483646) + 1)
  }
  function restore({ id, game }: SavedGame) {
    reset()
    setTopic(game.topic)
    setSkill(games[game.game].skill)
    setAnswer(game.answer)
    swap(questions.find((q) => q.id === games[game.game].skill)?.games[1] === game.game)
    shuffle(game.seed)
    edit(id)
    keepAge(game.age)
  }
  function reopen() {
    voice.parar()
    history.pushState({ training: true }, '', window.location.href)
    show(true)
  }
  const play: Start = (game, mode, id) => {
    if (!child) return
    if (mode === 'play') save({ action: 'save', game, child: child.id, replace: id ?? replace })
    launch({
      game,
      data: definition(game, adult, first, mode === 'test' ? 'play' : mode),
      test: mode === 'test',
    })
    reopen()
  }
  useEffect(() => {
    if (!visible) return
    const modal = dialog.current!
    modal.showModal()
    const onBack = () => show(false)
    window.addEventListener('popstate', onBack)
    return () => {
      window.removeEventListener('popstate', onBack)
      modal.close()
    }
  }, [visible])
  function exit() {
    if (history.state?.training) history.back()
    else show(false)
  }
  function onEvent(event: string, data?: number | number[]) {
    if (!session || !child) return
    if (event === 'saiu') {
      exit()
      return
    }
    if (event === 'mudou') {
      const game = gameSchema.safeParse({ ...session.game, custom: data })
      if (game.success) {
        save({ action: 'save', child: child.id, game: game.data })
        launch({ ...session, game: game.data })
      }
    }
    if (event === 'acabou') {
      exit()
      if (!session.test) {
        finish(session.game)
        page.current?.scrollIntoView()
      }
      launch(undefined)
    }
  }
  const complete = child && answers?.nome && answers.idade != null
  const paused = session && !visible && !session.test
  function chooseTopic(n: number) {
    setTopic(n)
    keepAge(undefined)
    launch(undefined)
    const fromMap = child?.source.assunto
    if (child && (!answers?.assunto || (fromMap?.origin === 'activity' && !fromMap.lessonId)))
      save({ action: 'first', child: child.id, data: { assunto: [n] } })
  }
  function chooseSkill(s: string) {
    if (s !== skill) {
      setSkill(s)
      setAnswer(undefined)
      swap(false)
      launch(undefined)
    }
    const value = skills.find((x) => x === s)
    if (child && value && !answers?.exercitar)
      save({ action: 'first', child: child.id, data: { exercitar: [value] } })
  }
  const error = failed.length > 0 && (
    <p role="alert" className="gj-alert">
      Não deu pra guardar agora. O jogo continua aqui.{' '}
      <button
        type="button"
        onClick={() => {
          fail([])
          for (const cmd of failed) save(cmd)
        }}
      >
        Tentar de novo
      </button>
    </p>
  )
  return (
    <div className="sz-page gj">
      <div className="gj-crumb">
        <Link href={cursoHref(slug)}>{title}</Link>
        <ChevronRight size={17} /> Criar um jogo
      </div>
      <div ref={page} className="sz-card gj-main">
        <header className="gj-header">
          <ToolArt art="jogo" />
          <div className="grow">
            <h1>Criar um jogo</h1>
            <p>{words('Responda três perguntas. O jogo sai pronto, do jeito do seu filho.')}</p>
          </div>
          <div className="gj-actions">
            {voice.temVoz && (
              <button
                type="button"
                className="sz-btn-outline"
                onClick={() =>
                  voice.falando
                    ? voice.parar()
                    : voice.falar((page.current?.innerText ?? '').split('\n').filter(Boolean))
                }
              >
                <Volume2 />
                {voice.falando ? 'Parar' : 'Ouvir'}
              </button>
            )}
            {complete && (
              <button type="button" className="sz-btn-outline" onClick={reset}>
                <RotateCcw />
                Começar de novo
              </button>
            )}
          </div>
        </header>
        <div className="gj-purpose">
          <Target />
          <p className="grow">
            <strong>Pra quê: </strong>
            {words('Usar o assunto que ele adora pra exercitar uma coisa que ele precisa.')}
          </p>
          <ChildSelector profile={profile} suggestions={suggestions} />
        </div>
        {error}
        {paused && (!ready || session.game !== ready) && (
          <button type="button" className="sz-btn mt-4" onClick={reopen}>
            Continuar de onde parou
          </button>
        )}
        {!complete ? (
          <>
            <h2>Pra quem é o jogo?</h2>
            <p>Você responde uma vez só. Fica guardado pro curso inteiro.</p>
            <div className="gj-grid gj-two gj-onboard">
              <ChildForm profile={profile} suggestions={suggestions} child={child} />
              <aside>
                <strong>Depois, são só três perguntas</strong>
                {['Com que assunto?', 'O que vale a pena exercitar?', 'Como tá hoje?'].map(
                  (x, i) => (
                    <p key={x}>
                      <b>{i + 1}</b>
                      {x}
                    </p>
                  ),
                )}
                O jogo sai pronto, do tamanho certo pra idade.
              </aside>
            </div>
          </>
        ) : after ? (
          <After
            key={after.seed}
            game={after}
            words={(text) => adapt(text, first, girl, after.topic)}
            play={play}
          />
        ) : (
          <>
            <Shelf
              child={child}
              words={words}
              play={play}
              restore={restore}
              drop={(id) => {
                if (id === replace) edit(undefined)
                save({ action: 'drop', child: child.id, id })
              }}
              undo={(game) => save({ action: 'save', child: child.id, game })}
            />
            <Topics items={items} value={topic} select={chooseTopic} />
            <Skills
              words={words}
              invite={invite}
              preferred={answers.exercitar ?? []}
              value={skill}
              select={chooseSkill}
            />
            {selected && code && (
              <>
                <h2>{words('3. Como ele tá hoje?')}</h2>
                <div className="gj-grid">
                  {selected.answers.map((label, i) => (
                    <Answer
                      label={words(label)}
                      on={answer === i}
                      key={label}
                      detail={words(
                        games[code].levels[skill === 'sentir' ? i : levelFor(age, i) - 1]!,
                      )}
                      click={() => {
                        launch(undefined)
                        setAnswer(i)
                        shuffle((crypto.getRandomValues(new Uint32Array(1))[0]! % 2147483646) + 1)
                      }}
                    />
                  ))}
                </div>
              </>
            )}
            {ready ? (
              <Ready
                game={ready}
                words={words}
                play={play}
                resume={paused && session.game === ready ? reopen : undefined}
                change={() => {
                  launch(undefined)
                  swap(!second)
                }}
              />
            ) : (
              <p className="gj-placeholder">Responda às três perguntas, e o jogo aparece aqui.</p>
            )}
          </>
        )}
      </div>
      <dialog
        className="gj-play"
        ref={dialog}
        aria-label={session?.data.title || 'Jogo'}
        onCancel={(e) => {
          e.preventDefault()
          exit()
        }}
      >
        {session && (
          <>
            <div className="gj-bar">
              <button type="button" onClick={exit}>
                <X /> Sair
              </button>
              <strong>{session.data.title}</strong>
            </div>
            {error}
            <div className="gj-frame">
              <TrainingFrame paused={!visible} definition={session.data} onEvent={onEvent} />
            </div>
          </>
        )}
      </dialog>
    </div>
  )
}
function Shelf({
  child,
  play,
  restore,
  drop,
  undo,
  words,
}: {
  child: Child
  play: Start
  restore: (x: SavedGame) => void
  drop: (id: string) => void
  undo: (game: Game) => void
  words: (t: string) => string
}) {
  const [all, expand] = useState(false),
    [removed, hide] = useState<SavedGame>()
  useEffect(() => {
    if (!removed) return
    const timer = setTimeout(() => hide(undefined), 6000)
    return () => clearTimeout(timer)
  }, [removed])
  if (!child.games.length && !removed) return null
  return (
    <section>
      <h2>Os jogos que vocês já têm</h2>
      {removed && (
        <p role="status">
          Jogo retirado.{' '}
          <button
            className="sz-btn-outline"
            type="button"
            onClick={() => {
              undo(removed.game)
              hide(undefined)
            }}
          >
            Desfazer
          </button>
        </p>
      )}
      <div className="gj-grid gj-two">
        {child.games
          .filter((x) => x.id !== removed?.id)
          .slice(0, all ? undefined : 4)
          .map((x) => {
            const game = x.game,
              entry = games[game.game]
            return (
              <div key={x.id} className="gj-saved">
                <BoardPreview game={game} small />
                <div>
                  <strong>{titleFor(game.game, themeOf(game.topic))}</strong>
                  <p>
                    {game.custom
                      ? words('O Theo mexeu neste')
                      : questions.find((q) => q.id === entry.skill)?.name}
                  </p>
                  <div className="gj-actions">
                    <button
                      type="button"
                      className="sz-btn-outline"
                      onClick={() => play(game, 'play', x.id)}
                    >
                      <Play />
                      Jogar
                    </button>
                    <button type="button" onClick={() => restore(x)}>
                      Mudar
                    </button>
                    <button
                      type="button"
                      disabled={!!removed}
                      onClick={() => {
                        hide(x)
                        drop(x.id)
                      }}
                    >
                      Tirar
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
      </div>
      {child.games.length > 4 && (
        <button type="button" className="sz-btn-outline mt-3" onClick={() => expand(!all)}>
          {all ? 'Ver menos' : 'Ver todos'}
        </button>
      )}
      <h2 className="border-t pt-5">Fazer um jogo novo</h2>
    </section>
  )
}
