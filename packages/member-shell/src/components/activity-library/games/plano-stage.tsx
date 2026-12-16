'use client'
import { type FaiscaGameConfigOf, prontoNoPlano } from '@sistemazero/core/activity-games'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lightbulb,
  Play,
  Pointer,
  RotateCcw,
  Star,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { ZappyStill } from '../../lesson-ui/mascot'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { FaiscaCardOptions } from './faisca-card'
import type { GameStageProps } from './faisca-game-stage'
import { PlanoDemo, PlanoGame } from './plano-game'

const guidance = {
  cesta: 'Toque para colocar ou devolver.',
  plano: 'Escolha um brinquedo e um lanche.',
  comparar: 'Toque em duas opções para comparar.',
  escolha: 'Toque em uma figura.',
  prever: 'Mostre o seu palpite.',
  transferir: 'Arraste ou toque no destino.',
  dividir: 'Toque na moeda e no destino.',
}

export function PlanoStage({
  stepId,
  prompt,
  hints,
  config,
  state,
  result,
  disabled,
  readOnly,
  canCheck,
  delayed,
  hintCount,
  onHint,
  onChange,
  onReset,
  onCheck,
  preencher,
}: GameStageProps & { config: FaiscaGameConfigOf<'planejamento'> }) {
  const [said, say] = useState<string | null>(null)
  const [toy, showToy] = useState(false)
  const [demo, showDemo] = useState(false)
  useEffect(() => {
    if (result) say(null)
  }, [result])
  const play = state.play
  if (play.mechanic !== 'planejamento') return null
  const part = config.steps[play.step],
    move = play.moves[play.step]
  if (!part || !move) return null
  const card = config.card
  const asked = toy && card ? card.toyPrompt : play.step === 0 ? prompt : part.ask
  const checked = !delayed && !toy ? result : undefined
  const passed = checked?.result === 'passed'
  const text = said ?? (checked?.feedback || asked)
  const locked = disabled || readOnly || passed
  const still = Boolean(card && !toy)
  const next = config.steps[play.step + 1]
  const help = still
    ? 'Escolha uma figura. Ouça e confirme.'
    : part.mode === 'comparar' && move.trials.length >= 2
      ? 'Escolha uma opção e confirme.'
      : guidance[part.mode]
  const marks = new Set(checked?.result === 'not_yet' ? (checked.marks ?? []) : [])
  return (
    <section
      className="fp-stage"
      style={!preencher ? { minHeight: 0 } : undefined}
      aria-label="Jogo"
    >
      <div className="fp-ask">
        <button type="button" aria-label="Mostrar a pergunta de novo" onClick={() => say(asked)}>
          <ZappyStill
            expression={passed ? 'celebrating' : said ? 'speaking' : 'thinking'}
            className="size-full"
          />
        </button>
        <div role="status" data-status={checked?.result}>
          <p>{text}</p>
          <ZappyOuvirButton key={text} textos={[text]} rotulo="Ouvir o Zappy" />
        </div>
      </div>
      <div className="fp-stage-main">
        {demo ? (
          <PlanoDemo config={config} initial={play.step} />
        ) : (
          <>
            <div
              className={still ? 'fp-card' : 'flex flex-1 flex-col'}
              data-fg-view={card ? (toy ? 'brinquedo' : 'cartao') : undefined}
            >
              <PlanoGame
                id={stepId}
                config={config}
                play={play}
                mode={still ? 'still' : toy ? 'toy' : 'play'}
                disabled={locked || still}
                marks={marks}
                onPlay={(next) => onChange({ ...state, play: next })}
                onDecide={(next) => onChange({ ...state, play: next })}
                onSay={say}
                footerHelp
              />
              {card && still && (
                <FaiscaCardOptions
                  config={config}
                  choice={state.choice ?? null}
                  disabled={locked}
                  marks={marks}
                  onChoose={(choice) => {
                    onChange({ ...state, choice })
                    const option = card.options[choice]
                    if (option?.kind === 'compra') say(option.label)
                    if (option?.kind === 'numero') say(String(option.value))
                  }}
                />
              )}
            </div>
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
          </>
        )}
      </div>
      {!passed && !readOnly && (
        <div className="fp-footer">
          {demo ? (
            <button className="fp-next" type="button" onClick={() => showDemo(false)}>
              <ArrowLeft />
              Voltar ao jogo
            </button>
          ) : (
            <>
              <span>
                <Pointer />
                {help}
              </span>
              {!delayed && hints.length > 0 && (
                <button
                  type="button"
                  aria-label="Dica"
                  disabled={disabled}
                  onClick={() => {
                    if (hintCount < hints.length) onHint()
                    say(hints[Math.min(hintCount, hints.length - 1)] ?? asked)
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
                  say(null)
                  showToy(false)
                  onReset()
                }}
              >
                <RotateCcw />
                Reiniciar
              </button>
              {card ? (
                <button
                  type="button"
                  className="fp-tryout"
                  aria-label={toy ? 'Voltar ao cartão' : 'Testar no brinquedo'}
                  disabled={disabled}
                  onClick={() => {
                    say(null)
                    showToy(!toy)
                    if (!toy && !state.tested) {
                      onChange({ ...state, tested: true })
                      onHint()
                    }
                  }}
                >
                  {toy ? <ArrowLeft /> : <Play fill="currentColor" />}
                  {toy ? 'Voltar ao cartão' : 'Testar no brinquedo'}
                </button>
              ) : (
                <button type="button" disabled={disabled} onClick={() => showDemo(true)}>
                  <Play fill="currentColor" />
                  Ver como
                </button>
              )}
              {next && !canCheck && (
                <button
                  type="button"
                  className="fp-next"
                  disabled={disabled || !prontoNoPlano(part, move)}
                  onClick={() => {
                    onChange({ ...state, play: { ...play, step: play.step + 1 } })
                    say(next.ask)
                  }}
                >
                  Continuar <ArrowRight />
                </button>
              )}
              {!toy && (!next || canCheck) && (
                <button
                  type="button"
                  className="fp-next"
                  aria-label="Conferir"
                  disabled={disabled || !canCheck}
                  onClick={onCheck}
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
