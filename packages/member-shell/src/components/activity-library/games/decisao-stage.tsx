'use client'
import {
  type CenaDecisao,
  cenaDecisao,
  DEMOS_DECISOES,
  type FaiscaGameConfigOf,
  type FaiscaGamePlayOf,
  JOGOS_AVANCADOS,
  limitePacotes,
  mesaDecisao,
  prontaDecisao,
} from '@sistemazero/core/activity-games'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lightbulb,
  Pause,
  Play,
  Pointer,
  RotateCcw,
  Star,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { ZappyStill } from '../../lesson-ui/mascot'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { face, MesaDecisao, Progresso, sign } from './decisao-mesa'
import type { GameStageProps } from './faisca-game-stage'

type Config = FaiscaGameConfigOf<'decisoes'>
type PlayState = FaiscaGamePlayOf<'decisoes'>
const optionArt: Record<string, string> = {
  Bola: 'ball',
  Pipa: 'kite',
  'Guarda-chuva': 'umbrella',
  Bolo: 'cake',
  Carrinho: 'car',
  Governo: 'bank',
  Banco: 'branch',
  Lia: 'lia',
  Loja: 'shop',
  'A ação': 'share',
  'A bolsa': 'shop',
  'A data': 'calendar',
  'Abre tarde': 'clock',
  'Tem poucas fichas': 'coin',
}
function demoState(s: CenaDecisao, frame: number) {
  const select = s.mode === 'pay' || s.mode === 'route'
  const both = s.mode === 'hold' || s.mode === 'pair' || (s.mode === 'time' && s.trip)
  const first = s.mode === 'route' && s.recipient === 'branch' ? 1 : 0
  const moves =
    frame === 0
      ? []
      : select
        ? frame === 1
          ? []
          : [first]
        : frame === 1
          ? [0]
          : both
            ? [0, 1]
            : []
  const highlight =
    frame === 0
      ? select
        ? '-1'
        : '0'
      : frame === 1
        ? select
          ? String(first)
          : both
            ? '1'
            : s.mode === 'pack' || s.mode === 'split'
              ? 'take'
              : 'undo'
        : undefined
  return { moves, highlight, selected: select && frame === 1 }
}
export function AmostraDecisao({ config }: { config: Config }) {
  const s = cenaDecisao(config)
  const icons =
    s.mode === 'bag' || s.mode === 'pay'
      ? [...s.products.map((item) => item.icon), s.mode === 'bag' ? 'basket' : 'card']
      : s.mode === 'split'
        ? ['wallet', s.icons[0], s.goals[1] ? s.icons[1] : 'coin']
        : s.mode === 'need'
          ? ['lia', ...s.clues]
          : s.mode === 'route'
            ? ['paper', 'coin', s.recipient]
            : s.mode === 'hold'
              ? ['clock', 'jar', 'coin']
              : s.mode === 'time'
                ? ['chest', 'calendar', 'open']
                : s.mode === 'path'
                  ? ['coin', 'share', 'coin']
                  : s.mode === 'goal'
                    ? ['pig', 'coin', 'ball']
                    : s.mode === 'trade'
                      ? ['lia', 'share', 'leo']
                      : s.mode === 'loan' || s.mode === 'pair'
                        ? ['paper', 'coin', 'calendar']
                        : [s.mode === 'deal' ? 'juice' : 'apple', 'coin', 'basket']
  return (
    <div className="fp-sample dec-sample" aria-hidden>
      {icons.map((k, i) => (
        <span key={k + (icons.indexOf(k) === i ? '' : '-fim')}>{face(k, 4.1)}</span>
      ))}
    </div>
  )
}
export function DemoDecisao({ config }: { config: Config }) {
  const scene = cenaDecisao(config)
  const [frame, setFrame] = useState(0)
  const [running, run] = useState(
    () =>
      typeof window === 'undefined' ||
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    if (!running || frame === 2) return
    const id = setTimeout(() => setFrame(frame + 1), 3200)
    return () => clearTimeout(id)
  }, [frame, running])
  const text = DEMOS_DECISOES[scene.demo][frame] ?? ''
  function go(n: number, auto = false) {
    setFrame(n)
    run(auto)
  }
  return (
    <div className="fp-demo dec-demo" data-demo={frame}>
      <div className="fp-demo-top">
        <strong>Veja como</strong>
        <button type="button" onClick={() => go(frame === 2 ? 0 : frame, !running || frame === 2)}>
          {running && frame < 2 ? (
            <>
              <Pause />
              Pausar
            </>
          ) : (
            <>
              <Play />
              Assistir
            </>
          )}
        </button>
        <button type="button" onClick={() => go(0, true)}>
          <RotateCcw />
          Ver de novo
        </button>
      </div>
      <div className="fp-demo-window" inert>
        <MesaDecisao
          scene={scene}
          title={JOGOS_AVANCADOS[config.game - 1]?.scene ?? ''}
          {...config}
          {...demoState(scene, frame)}
          disabled
        />
      </div>
      <div className="fp-demo-caption">
        <button
          type="button"
          disabled={frame === 0}
          aria-label="Passo anterior"
          onClick={() => go(frame - 1)}
        >
          <ArrowLeft />
        </button>
        <span className="flex-1" aria-live="polite">
          {text}
          <span className="dec-dots">
            {[0, 1, 2].map((i) => (
              <i key={i} data-current={i === frame} />
            ))}
          </span>
        </span>
        <ZappyOuvirButton key={text} textos={[text]} rotulo="Ouvir demonstração" />
        <button
          type="button"
          disabled={frame === 2}
          aria-label="Passo seguinte"
          onClick={() => go(frame + 1)}
        >
          <ArrowRight />
        </button>
      </div>
    </div>
  )
}
type Mode = 'play' | 'predict' | 'practice' | 'demo'
function Board({
  config,
  play,
  disabled,
  onPlay,
  say,
  mode,
  setMode,
  wrong,
  help,
}: {
  config: Config
  play: PlayState
  disabled: boolean
  onPlay: (p: PlayState) => void
  say: (s: string | null) => void
  mode: Mode
  setMode: (m: Mode) => void
  wrong?: boolean
  help?: boolean
}) {
  const s = cenaDecisao(config)
  const [selected, select] = useState(false)
  const [trial, setTrial] = useState<readonly number[]>([])
  const practice = mode === 'practice',
    predict = mode === 'predict',
    third = config.round === 3
  const moves = practice ? trial : play.moves
  const { counts } = mesaDecisao(s, moves)
  const ready = prontaDecisao(s, counts)
  const idea =
    play.prediction !== null ? `Minha ideia · ${s.options[play.prediction]}` : 'Quero prever'
  function update(next: readonly number[]) {
    select(false)
    const result = mesaDecisao(s, next)
    if (result.error) {
      say(result.error)
      return
    }
    say(null)
    if (practice) {
      setTrial(next)
      return
    }
    onPlay({ ...play, moves: next, answer: null })
  }
  const [a, b] = counts
  const target =
    ready || predict
      ? 'answers'
      : s.mode === 'split'
        ? a > s.goals[0] || b > s.goals[1]
          ? 'take'
          : a < s.goals[0]
            ? '0'
            : '1'
        : s.mode === 'route'
          ? s.recipient === 'bank'
            ? '0'
            : '1'
          : s.mode === 'time' && s.trip && a && b
            ? '2'
            : s.mode === 'bag' && counts[2]
              ? '2'
              : s.mode === 'pack' && a < limitePacotes(s.order, s.offers[0].quantity)
                ? '0'
                : s.mode === 'goal' || !a
                  ? '0'
                  : '1'
  return (
    <MesaDecisao
      scene={s}
      title={JOGOS_AVANCADOS[config.game - 1]?.scene ?? ''}
      {...config}
      moves={moves}
      selected={selected}
      disabled={disabled || predict}
      highlight={help && !practice ? target : undefined}
      onSelect={() => {
        select(!selected)
        say(!selected ? 'Agora toque no destino.' : null)
      }}
      onMove={update}
    >
      <div className={`response ${predict ? 'prediction' : ''}`}>
        {practice ? (
          <>
            {play.answer !== null && sign(`Sua escolha · ${s.options[play.answer]}`, 'soft')}
            <button
              type="button"
              className="flat"
              onClick={() => {
                select(false)
                setMode('play')
              }}
            >
              <ArrowLeft />
              Voltar ao cartão
            </button>
          </>
        ) : predict || ready ? (
          <>
            <div className="ansrow">
              {s.options.map((opt, i) => {
                const chosen = (predict ? play.prediction : play.answer) === i
                const icon = optionArt[opt]
                return (
                  <button
                    type="button"
                    key={opt}
                    aria-pressed={chosen}
                    className={`ans ${chosen ? (wrong ? 'wrong' : 'lit') : ''}`}
                    disabled={disabled}
                    onClick={() => {
                      onPlay(predict ? { ...play, prediction: i } : { ...play, answer: i })
                      say(null)
                    }}
                  >
                    {third && opt !== 'A' && opt !== 'B' && <i>{'ABCDE'[i]}</i>}
                    {icon ? (
                      face(icon, 2.4)
                    ) : opt === 'Sim' ? (
                      <Check />
                    ) : opt === 'Não' ? (
                      <X />
                    ) : null}
                    {opt}
                  </button>
                )
              })}
            </div>
            {predict ? (
              <button className="flat" type="button" onClick={() => setMode('play')}>
                Experimentar
                <ArrowRight />
              </button>
            ) : (
              third &&
              !disabled && (
                <button
                  className="flat"
                  type="button"
                  onClick={() => {
                    setTrial([])
                    setMode('practice')
                  }}
                >
                  Testar no brinquedo
                </button>
              )
            )}
          </>
        ) : (
          <>
            <Progresso scene={s} counts={counts} />
            {third && !moves.length && !disabled ? (
              <button type="button" className="earlyIdea" onClick={() => setMode('predict')}>
                <Lightbulb />
                {idea}
              </button>
            ) : third && play.prediction !== null ? (
              sign(idea, 'soft')
            ) : null}
          </>
        )}
      </div>
    </MesaDecisao>
  )
}
export function DecisaoFields({
  config,
  play,
  disabled,
  onPlay,
}: {
  config: Config
  play: PlayState
  disabled: boolean
  onPlay: (p: PlayState) => void
}) {
  const [mode, setMode] = useState<Mode>('play')
  const [message, say] = useState<string | null>(null)
  const scene = cenaDecisao(config)
  return (
    <div className="dec-shell">
      <p role="status">
        {message ??
          (mode === 'predict' || prontaDecisao(scene, mesaDecisao(scene, play.moves).counts)
            ? scene.question
            : scene.ask)}
      </p>
      <Board {...{ config, play, disabled, onPlay, say, mode, setMode }} />
    </div>
  )
}
export function DecisaoStage({
  config,
  state,
  result,
  disabled,
  readOnly,
  canCheck,
  delayed,
  hintCount,
  hints,
  onHint,
  onChange,
  onReset,
  onCheck,
  preencher,
}: GameStageProps & { config: Config }) {
  const [mode, show] = useState<Mode>('play')
  const [message, say] = useState<string | null>(null)
  const [key, reset] = useState(0)
  const [help, mark] = useState(false)
  useEffect(() => {
    if (result) say(null)
  }, [result])
  const play = state.play
  if (play.mechanic !== 'decisoes') return null
  const scene = cenaDecisao(config)
  const { counts } = mesaDecisao(scene, play.moves)
  const ready = prontaDecisao(scene, counts)
  const checked = delayed || mode !== 'play' ? undefined : result
  const passed = checked?.result === 'passed'
  const wrong = checked?.result === 'not_yet'
  const locked = disabled || passed || readOnly
  const ask =
    mode === 'predict' || (mode === 'play' && ready)
      ? scene.question
      : scene.mode === 'time' && scene.trip && counts[0] && counts[1] && mode === 'play'
        ? 'Toque no carro para separar duas fichas para a volta.'
        : config.round > 1 && !play.moves.length && mode === 'play'
          ? `${scene.intro} ${scene.ask}`
          : scene.ask
  const text = message ?? (checked?.feedback || ask)
  const guide =
    mode === 'predict'
      ? 'Escolha antes de testar.'
      : mode === 'practice'
        ? 'Teste e volte ao cartão.'
        : ready
          ? play.prediction !== null
            ? `Sua ideia era ${scene.options[play.prediction]}. E agora?`
            : 'Escolha e toque em Pronto!'
          : 'Toque nas figuras para testar.'
  function setMode(m: Mode) {
    show(m)
    say(null)
    mark(false)
  }
  return (
    <section
      className="fp-stage dec-stage"
      style={!preencher ? { minHeight: 0 } : undefined}
      aria-label="Jogo"
    >
      <div className="fp-ask">
        <button type="button" aria-label="Mostrar a pergunta de novo" onClick={() => say(ask)}>
          <ZappyStill
            expression={passed ? 'celebrating' : message ? 'speaking' : 'thinking'}
            className="size-full"
          />
        </button>
        <div role="status" data-status={checked?.result}>
          <p>{text}</p>
          <ZappyOuvirButton
            key={text}
            textos={[text, ...(text === scene.question ? scene.options : [])]}
            rotulo="Ouvir o Zappy"
          />
        </div>
      </div>
      <div className="fp-stage-main dec-shell">
        {mode === 'demo' ? (
          <DemoDecisao config={config} />
        ) : (
          <Board
            key={key}
            {...{ config, play, mode, setMode, wrong, help }}
            disabled={locked}
            say={(s) => {
              say(s)
              mark(false)
            }}
            onPlay={(next) => onChange({ ...state, play: next })}
          />
        )}
        {passed && (
          <div
            className="fg-celebrate pointer-events-none absolute inset-0 flex items-center justify-center"
            aria-hidden
          >
            {[0, 1, 2, 3, 4].map((n) => (
              <Star
                key={n}
                className="fg-star absolute size-14 fill-yellow-300 text-yellow-500"
                style={{ ['--fg-i' as string]: n }}
              />
            ))}
          </div>
        )}
      </div>
      {!passed && !readOnly && (
        <div className="fp-footer">
          {mode === 'demo' ? (
            <button type="button" className="fp-next" onClick={() => setMode('play')}>
              <ArrowLeft />
              Voltar ao jogo
            </button>
          ) : (
            <>
              <span>
                <Pointer />
                {guide}
              </span>
              {(message || wrong) && text !== ask && (
                <button type="button" onClick={() => say(ask)}>
                  Ver missão
                </button>
              )}
              {!delayed && hints.length > 0 && (
                <button
                  type="button"
                  aria-label="Dica"
                  disabled={disabled}
                  onClick={() => {
                    if (hintCount < hints.length) onHint()
                    say(hints[Math.min(hintCount, hints.length - 1)] ?? ask)
                    mark(true)
                  }}
                >
                  <Lightbulb color="#b45309" />
                  Pista
                </button>
              )}
              <button
                type="button"
                aria-label="Recomeçar"
                disabled={disabled}
                onClick={() => {
                  reset(key + 1)
                  setMode(mode === 'practice' ? 'practice' : 'play')
                  if (mode !== 'practice') onReset()
                }}
              >
                <RotateCcw />
                Reiniciar
              </button>
              {mode !== 'practice' && (
                <button type="button" disabled={disabled} onClick={() => setMode('demo')}>
                  <Play fill="currentColor" />
                  Ver como
                </button>
              )}
              {mode === 'play' && (
                <button
                  className="fp-next"
                  type="button"
                  aria-label="Conferir"
                  disabled={disabled || !canCheck || !ready || play.answer === null}
                  onClick={() => {
                    say(null)
                    onCheck()
                  }}
                >
                  <Check />
                  Pronto!
                </button>
              )}
            </>
          )}
        </div>
      )}
    </section>
  )
}
