'use client'

import type { ActivityInteractionView } from '@sistemazero/core/activity-attempts'
import {
  type ActivityFaiscaGameState,
  type FaiscaGameConfig,
  faiscaGameDecides,
  faiscaGameHasCheckButton,
} from '@sistemazero/core/activity-games'
import { ArrowLeft, Check, Lightbulb, RotateCcw, Star, ToyBrick } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '../../../lib/cn'
import { ZappyStill } from '../../lesson-ui/mascot'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { FaiscaCardOptions } from './faisca-card'
import { faiscaCardFigure } from './faisca-card-figure'
import { FaiscaGameFields } from './faisca-game-fields'
import { GameButton } from './faisca-game-kit'

/**
 * Palco dos jogos da Faísca: o Zappy fala (balão + voz) e o jogo responde na hora, no movimento
 * que decide (a carta, a peça no buraco, o "Voar!"), como nos canvas; os jogos de montar e
 * arrumar mantêm o Conferir. Sem caixas de texto nem listas escritas: a dica sai no balão e conta
 * como apoio. Com a devolutiva só no fim (`delayed`), todo jogo tem o Conferir: lá ele só guarda.
 */
export function FaiscaGameStage({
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
}: Readonly<{
  stepId: string
  prompt: string
  hints: readonly string[]
  config: FaiscaGameConfig
  state: ActivityFaiscaGameState
  /** A última conferência, só quando a tela não mudou desde ela. */
  result?: ActivityInteractionView
  disabled: boolean
  readOnly: boolean
  canCheck: boolean
  delayed: boolean
  hintCount: number
  onHint: () => void
  onChange: (state: ActivityFaiscaGameState) => void
  onReset: () => void
  onCheck: () => void
  /** A jogada que decide: guarda e confere já. */
  onDecide: (state: ActivityFaiscaGameState) => void
}>) {
  const [said, setSaid] = useState<string | null>(null)
  const card = config.card
  /** No cartão de desafio: a criança está no cartão ou testando no brinquedo. */
  const [view, setView] = useState<'cartao' | 'brinquedo'>('cartao')
  const toy = Boolean(card) && view === 'brinquedo'
  const asked = toy && card ? card.toyPrompt : prompt
  const passed = !delayed && result?.result === 'passed'
  const checked = !delayed && (result?.result === 'passed' || result?.result === 'not_yet')
  useEffect(() => {
    if (result) setSaid(null)
  }, [result])
  const balloon = said ?? (checked && result?.feedback && !toy ? result.feedback : asked)
  const marks = new Set(!delayed && result?.result === 'not_yet' ? (result.marks ?? []) : [])
  const locked = disabled || readOnly || passed
  /** Cada mudança do jogo: a que decide já confere (no brinquedo do cartão, nada confere). */
  function play(next: ActivityFaiscaGameState, decided = false) {
    setSaid(null)
    if (!delayed && !toy && (decided || faiscaGameDecides(config, state, next))) onDecide(next)
    else onChange(next)
  }
  return (
    <section className="fg-stage flex flex-col gap-4" aria-label="Jogo">
      <div className="flex items-start gap-3">
        <button
          type="button"
          aria-label="Ouvir a pergunta de novo"
          onClick={() => setSaid(asked)}
          className="shrink-0 rounded-full"
        >
          <ZappyStill
            expression={passed ? 'celebrating' : said ? 'speaking' : 'thinking'}
            className={cn('size-20 sm:size-24', passed && 'fg-hop')}
          />
        </button>
        <div
          role="status"
          className={cn(
            'fg-balloon relative flex min-h-20 min-w-0 flex-1 flex-wrap items-center gap-3 rounded-3xl border-4 bg-white p-4 text-lg font-bold leading-snug',
            passed ? 'border-emerald-300' : checked ? 'border-amber-300' : 'border-sky-200',
          )}
        >
          <p className="min-w-0 flex-1">{balloon}</p>
          <ZappyOuvirButton key={balloon} textos={[balloon]} rotulo="Ouvir o Zappy" />
        </div>
      </div>
      <div
        className={cn(
          'relative rounded-[2rem] bg-white/70 p-3 sm:p-5',
          passed && 'pointer-events-none',
        )}
      >
        {card ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-violet-100 px-4 py-1 text-base font-black text-violet-700">
                {toy ? 'Brinquedo do cartão' : 'Cartão de desafio'}
              </span>
              {toy ? (
                <GameButton
                  label="Voltar ao cartão"
                  tone="violet"
                  onClick={() => setView('cartao')}
                >
                  <ArrowLeft className="size-6" aria-hidden="true" /> Voltar ao cartão
                </GameButton>
              ) : (
                <GameButton
                  label="Testar no brinquedo"
                  tone="violet"
                  disabled={locked}
                  onClick={() => {
                    setSaid(null)
                    setView('brinquedo')
                    if (!state.tested) {
                      onChange({ ...state, tested: true })
                      onHint()
                    }
                  }}
                >
                  <ToyBrick className="size-6" aria-hidden="true" /> Testar no brinquedo
                </GameButton>
              )}
            </div>
            <div data-fg-view={toy ? 'brinquedo' : 'cartao'}>
              {(!toy && faiscaCardFigure(config)) || (
                <FaiscaGameFields
                  id={stepId}
                  config={config}
                  state={state}
                  disabled={locked}
                  marks={toy ? new Set() : marks}
                  mode={toy ? 'toy' : 'still'}
                  onChange={(next) => {
                    setSaid(null)
                    onChange(next)
                  }}
                  onDecide={(next) => {
                    setSaid(null)
                    onChange(next)
                  }}
                  onSay={setSaid}
                />
              )}
            </div>
            {toy ? null : (
              <FaiscaCardOptions
                config={config}
                choice={state.choice ?? null}
                disabled={locked}
                marks={marks}
                onChoose={(choice) => play({ ...state, choice })}
              />
            )}
          </div>
        ) : (
          <FaiscaGameFields
            id={stepId}
            config={config}
            state={state}
            disabled={locked}
            marks={marks}
            onChange={(next) => play(next)}
            onDecide={(next) => play(next, true)}
            onSay={setSaid}
          />
        )}
        {passed ? (
          <div
            className="fg-celebrate pointer-events-none absolute inset-0 flex items-center justify-center"
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 4].map((index) => (
              <Star
                key={index}
                className="fg-star absolute size-14 fill-yellow-300 text-yellow-500"
                style={{ ['--fg-i' as string]: index }}
              />
            ))}
          </div>
        ) : null}
      </div>
      {!readOnly && !passed ? (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {!delayed && hints.length ? (
            <GameButton
              label="Dica"
              tone="amber"
              disabled={disabled}
              onClick={() => {
                const index = Math.min(hintCount, hints.length - 1)
                if (hintCount < hints.length) onHint()
                setSaid(hints[index] ?? null)
              }}
            >
              <Lightbulb className="size-7" aria-hidden="true" />
            </GameButton>
          ) : null}
          <GameButton
            label="Recomeçar"
            tone="rose"
            disabled={disabled}
            onClick={() => {
              setSaid(null)
              setView('cartao')
              onReset()
            }}
          >
            <RotateCcw className="size-7" aria-hidden="true" />
          </GameButton>
          {delayed || faiscaGameHasCheckButton(config) ? (
            <GameButton
              label="Conferir"
              tone="green"
              disabled={!canCheck || toy}
              onClick={onCheck}
              className="min-h-16 px-8 text-xl"
            >
              <Check className="size-8" aria-hidden="true" /> Conferir
            </GameButton>
          ) : null}
        </div>
      ) : null}
      {delayed && result ? (
        <p role="status" className="text-center font-semibold">
          Guardado! Você vê como foi no final.
        </p>
      ) : null}
    </section>
  )
}
