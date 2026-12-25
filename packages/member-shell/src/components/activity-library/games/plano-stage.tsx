'use client'
import {
  type FaiscaGameConfigOf,
  faltaNoPlano,
  PARTE_CERTA,
} from '@sistemazero/core/activity-games'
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

/** A primeira parte que ainda não passou, marcada pela conferência (`etapa-<i>`). */
function etapaMarcada(marks: readonly string[] | undefined) {
  const mark = marks?.find((m) => /^etapa-\d$/.test(m))
  return mark ? Number(mark.slice(6)) : null
}

/**
 * O “Continuar” confere a parte aberta no servidor: errada, a criança fica nela, com o recado dela;
 * certa, a conferência aponta a parte seguinte e a tela passa sozinha. Na devolutiva só no fim
 * (`delayed`) nada confere antes, e o botão só passa.
 */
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
  onDecide,
  preencher,
}: GameStageProps & { config: FaiscaGameConfigOf<'planejamento'> }) {
  const [said, setSaid] = useState<{ texto: string; tipo?: 'dica' | 'quase' } | null>(null)
  const say = (texto: string | null, tipo?: 'dica' | 'quase') =>
    setSaid(texto === null ? null : { texto, tipo })
  const [toy, showToy] = useState(false)
  const [demo, showDemo] = useState(false)
  useEffect(() => {
    if (result) setSaid(null)
  }, [result])
  if (state.play.mechanic !== 'planejamento') return null
  const checked = !delayed && !toy ? result : undefined
  const passed = checked?.result === 'passed'
  const marcada = checked?.result === 'not_yet' ? etapaMarcada(checked.marks) : null
  const play = marcada === null ? state.play : { ...state.play, step: marcada }
  const part = config.steps[play.step],
    move = play.moves[play.step]
  if (!part || !move) return null
  /** Passou de parte: a de antes está certa, e a nova ainda está por fazer. É avanço, não engano. */
  const seguiu = checked?.marks?.includes(PARTE_CERTA) ?? false
  const card = config.card
  const asked = toy && card ? card.toyPrompt : play.step === 0 ? prompt : part.ask
  /** A pergunta fica no alto do balão o tempo todo. O recado entra embaixo dela. */
  const dito = said?.texto === part.ask ? null : said
  const recado = dito?.texto ?? checked?.feedback ?? null
  const resposta = dito ? dito.tipo : recado ? (passed || seguiu ? 'certa' : 'quase') : undefined
  const pergunta = recado && !(toy && card) ? part.ask : asked
  const locked = disabled || readOnly || passed
  const still = Boolean(card && !toy)
  const next = config.steps[play.step + 1]
  /** O que falta para conferir: o botão não fica desligado, ele responde. */
  const falta = still
    ? state.choice == null
      ? 'Falta escolher. Toque em uma das figuras.'
      : null
    : faltaNoPlano(part, move)
  const pronto = card
    ? !falta
    : config.steps.every((step, i) => {
        const each = play.moves[i]
        return each && !faltaNoPlano(step, each)
      })
  const help = still
    ? 'Escolha uma figura. Ouça e confirme.'
    : part.mode === 'comparar' && move.trials.length >= 2
      ? 'Escolha uma opção e confirme.'
      : guidance[part.mode]
  const marks = new Set(checked?.result === 'not_yet' && !seguiu ? (checked.marks ?? []) : [])
  function seguir() {
    if (!next) return
    if (falta) {
      say(falta, 'quase')
    } else if (delayed) {
      say(null)
      onChange({ ...state, play: { ...play, step: play.step + 1 } })
    } else {
      say(null)
      onDecide({ ...state, play })
    }
  }
  return (
    <section
      className="fp-stage"
      style={!preencher ? { minHeight: 0 } : undefined}
      aria-label="Jogo"
    >
      <div className="fp-ask">
        <button type="button" aria-label="Mostrar a pergunta de novo" onClick={() => say(null)}>
          <ZappyStill
            expression={passed ? 'celebrating' : dito || seguiu ? 'speaking' : 'thinking'}
            className="size-full"
          />
        </button>
        <div data-status={seguiu ? 'passed' : checked?.result}>
          <div className="min-w-0 flex-1">
            <p
              className={recado && !seguiu ? 'mb-2 text-base font-bold text-slate-700' : undefined}
            >
              {pergunta}
            </p>
            <div role="status" data-resposta={resposta}>
              {recado && <p>{recado}</p>}
            </div>
          </div>
          <ZappyOuvirButton
            key={`${pergunta} ${recado}`}
            textos={recado ? [recado, pergunta] : [pergunta]}
            rotulo="Ouvir o Zappy"
          />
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
                onSay={(texto) => say(texto)}
                onContinue={seguir}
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
                    if (play !== state.play) onChange({ ...state, play })
                    if (hintCount < hints.length) onHint()
                    say(hints[Math.min(hintCount, hints.length - 1)] ?? asked, 'dica')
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
              {next && !pronto && (
                <button type="button" className="fp-next" disabled={disabled} onClick={seguir}>
                  Continuar <ArrowRight />
                </button>
              )}
              {!toy && (!next || pronto) && (
                <button
                  type="button"
                  className="fp-next"
                  aria-label="Conferir"
                  disabled={disabled || (pronto && !canCheck)}
                  onClick={() => (falta ? say(falta, 'quase') : onCheck())}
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
