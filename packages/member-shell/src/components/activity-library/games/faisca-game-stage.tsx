'use client'

import type { ActivityInteractionView } from '@sistemazero/core/activity-attempts'
import type { ActivityFaiscaGameState, FaiscaGameConfig } from '@sistemazero/core/activity-games'
import { Check, Lightbulb, RotateCcw, Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '../../../lib/cn'
import { ZappyStill } from '../../lesson-ui/mascot'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { FaiscaGameFields } from './faisca-game-fields'
import { GameButton } from './faisca-game-kit'

/**
 * Palco dos jogos da Faísca: o Zappy fala (balão + voz), a criança mexe no jogo e confere.
 * Sem caixas de texto nem listas escritas: a dica sai no balão e conta como apoio.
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
}>) {
  const [said, setSaid] = useState<string | null>(null)
  const passed = !delayed && result?.result === 'passed'
  const checked = !delayed && (result?.result === 'passed' || result?.result === 'not_yet')
  useEffect(() => {
    if (result) setSaid(null)
  }, [result])
  const balloon = said ?? (checked && result?.feedback ? result.feedback : prompt)
  const marks = new Set(!delayed && result?.result === 'not_yet' ? (result.marks ?? []) : [])
  const locked = disabled || readOnly || passed
  return (
    <section className="fg-stage flex flex-col gap-4" aria-label="Jogo">
      <div className="flex items-start gap-3">
        <button
          type="button"
          aria-label="Ouvir a pergunta de novo"
          onClick={() => setSaid(prompt)}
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
        <FaiscaGameFields
          id={stepId}
          config={config}
          state={state}
          disabled={locked}
          marks={marks}
          onChange={(next) => {
            setSaid(null)
            onChange(next)
          }}
          onSay={setSaid}
        />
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
              onReset()
            }}
          >
            <RotateCcw className="size-7" aria-hidden="true" />
          </GameButton>
          <GameButton
            label="Conferir"
            tone="green"
            disabled={!canCheck}
            onClick={onCheck}
            className="min-h-16 px-8 text-xl"
          >
            <Check className="size-8" aria-hidden="true" /> Conferir
          </GameButton>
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
