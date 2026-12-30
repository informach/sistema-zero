'use client'

import { RotateCcw, RotateCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '../../../lib/cn'
import { ZappyStill } from '../../lesson-ui/mascot'
import { FAISCA_DAY_STYLE, type FaiscaGameProps, GameButton } from './faisca-game-kit'

/** Posição na roda (0 = domingo, no alto; os dias andam no sentido do relógio), em % da caixa. */
function around(day: number, radius: number) {
  const angle = (day / 7) * Math.PI * 2
  return { left: `${50 + radius * Math.sin(angle)}%`, top: `${50 - radius * Math.cos(angle)}%` }
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/**
 * 09 · Roda dos dias. As sete placas ficam em roda: depois de sábado vem domingo. O Zappy anda
 * um dia por vez (↻ para a frente, ↺ para trás) e a criança toca a placa do dia pedido.
 */
export function RodaGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: FaiscaGameProps<'roda'>) {
  const still = mode === 'still'
  const zappy = still ? config.start : play.zappy
  /** Pegadas: quantos passos o Zappy deu desde o começo (só para contar, não vai ao servidor). */
  const [walked, setWalked] = useState(0)
  const fresh = play.zappy === config.start && play.answer === null
  useEffect(() => {
    if (fresh) setWalked(0)
  }, [fresh])

  function walk(delta: 1 | -1) {
    const next = (play.zappy + delta + 7) % 7
    setWalked((count) => count + delta)
    onPlay({ ...play, zappy: next })
    onSay(`${capital(FAISCA_DAY_STYLE[next]?.name ?? '')}.`)
  }

  const zappyAt = around(zappy, 22)
  return (
    <div className="flex flex-col items-center gap-4">
      {/* O fieldset não posiciona filhos absolutos em % da altura: a roda é um div dentro dele. */}
      <fieldset
        className="mx-auto w-full min-w-0 max-w-[22rem]"
        disabled={disabled}
        data-fg-wheel={zappy}
      >
        <legend className="sr-only">Roda dos dias da semana</legend>
        <div className="relative aspect-square w-full rounded-full bg-violet-50 shadow-[inset_0_0_0_3px_var(--sz-line)]">
          <span
            aria-hidden="true"
            className="absolute inset-[12%] rounded-full border-[1.6rem] border-violet-100"
          />
          {FAISCA_DAY_STYLE.map((day, index) => {
            const here = zappy === index
            const tag = index === config.start ? config.label : null
            const chosen = !still && play.answer === index
            return (
              <button
                key={day.short}
                type="button"
                aria-pressed={chosen}
                aria-label={`${capital(day.name)}${tag ? `, ${tag}` : ''}${here ? ', o Zappy está aqui' : ''}`}
                onClick={() => {
                  onPlay({ ...play, answer: index })
                  onSay(`${capital(day.name)}.`)
                }}
                className={cn(
                  'absolute flex size-16 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-2xl text-white shadow-[inset_0_-6px_0_rgb(0_0_0/0.2)] transition sm:size-20',
                  chosen && 'scale-110 ring-4 ring-amber-300 ring-offset-2',
                  chosen && marks.has(`dia-${index}`) && 'fg-wrong ring-rose-400',
                )}
                style={{ ...around(index, 38), background: day.color }}
              >
                <span className="text-lg font-black leading-none sm:text-xl">{day.short}</span>
                {tag ? (
                  <span className="absolute -top-3 rounded-full bg-slate-900 px-2 py-0.5 text-xs font-black text-white">
                    {tag}
                  </span>
                ) : null}
              </button>
            )
          })}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute size-14 -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ease-out sm:size-16"
            style={zappyAt}
            data-fg-zappy={zappy}
          >
            <ZappyStill expression="happy" className="size-full" />
          </span>
          {still ? null : (
            <span
              className="pointer-events-none absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-wrap justify-center gap-1"
              style={{ width: '22%' }}
              role="img"
              aria-label={`${Math.abs(walked)} passos`}
            >
              {Array.from({ length: Math.min(Math.abs(walked), 13) }, (_, index) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: pegadas iguais, sem identidade própria
                  key={index}
                  className={cn(
                    'size-2.5 rounded-full',
                    walked < 0 ? 'bg-sky-500' : 'bg-violet-500',
                  )}
                />
              ))}
            </span>
          )}
        </div>
      </fieldset>
      {still ? null : (
        <div className="flex gap-4">
          <GameButton label="Voltar um dia" tone="sky" disabled={disabled} onClick={() => walk(-1)}>
            <RotateCcw className="size-7" aria-hidden="true" />
            <span className="text-lg">Antes</span>
          </GameButton>
          <GameButton
            label="Andar um dia"
            tone="violet"
            disabled={disabled}
            onClick={() => walk(1)}
          >
            <RotateCw className="size-7" aria-hidden="true" />
            <span className="text-lg">Depois</span>
          </GameButton>
        </div>
      )}
    </div>
  )
}
