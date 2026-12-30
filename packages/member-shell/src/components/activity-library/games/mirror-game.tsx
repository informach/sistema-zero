'use client'

import { type FAISCA_BEAD_COLORS, faiscaUnfoldedMarks } from '@sistemazero/core/activity-games'
import { FoldHorizontal, UnfoldHorizontal } from 'lucide-react'
import { useState } from 'react'
import { cn } from '../../../lib/cn'
import { BEAD_HEX } from './counting-games'
import { PaperMark } from './faisca-card'
import { type FaiscaGameProps, GameButton } from './faisca-game-kit'

type Bead = (typeof FAISCA_BEAD_COLORS)[number]

/**
 * 05 · Espelho. pintar: a asa esquerda já vem pintada e a criança pinta a direita tocando os
 * quadradinhos (a linha do espelho brilha no meio). dobra: o papel dobrado com furos é a figura
 * do cartão; no brinquedo, “Abrir o papel” mostra os furos dos dois lados da dobra.
 */
export function EspelhoGame(props: FaiscaGameProps<'espelho'>) {
  return props.config.mode === 'dobra' ? <FolhaDobrada {...props} /> : <AsaPintada {...props} />
}

function AsaPintada({ config, play, disabled, marks, onPlay, onSay }: FaiscaGameProps<'espelho'>) {
  const [chosen, setChosen] = useState<Bead | null>(null)
  const first = config.colors[0] ?? 'rosa'
  const color = chosen && config.colors.includes(chosen) ? chosen : first
  const left = new Map(config.cells.map((item) => [`${item.x},${item.y}`, item.color]))
  const right = new Map(play.painted.map((item) => [`${item.x},${item.y}`, item.color]))

  /** Toque pinta com a cor escolhida; tocar de novo na mesma cor apaga. */
  function tap(x: number, y: number) {
    const key = `${x},${y}`
    const rest = play.painted.filter((item) => `${item.x},${item.y}` !== key)
    onPlay({ ...play, painted: right.get(key) === color ? rest : [...rest, { x, y, color }] })
  }

  const columns = Array.from({ length: config.columns }, (_, index) => index)
  const rows = Array.from({ length: config.rows }, (_, index) => index)
  // No celular a asa da esquerda (só desenho) fica um pouco menor; a de tocar mantém 44px.
  const leftCell = 'size-10 sm:size-14 @max-[296px]/asas:w-9'
  const cellSize = 'size-11 sm:size-14'
  const grid = { gridTemplateColumns: `repeat(${config.columns}, auto)` }

  return (
    <div className="@container/asas flex flex-col items-center gap-4">
      {config.colors.length > 1 ? (
        <fieldset className="flex items-center gap-4" disabled={disabled}>
          <legend className="sr-only">Escolher a cor</legend>
          {config.colors.map((option) => (
            <button
              key={option}
              type="button"
              aria-label={`Cor ${option}`}
              aria-pressed={option === color}
              onClick={() => {
                setChosen(option)
                onSay(`Cor ${option}.`)
              }}
              className={cn(
                'size-14 rounded-full border-4 shadow-[0_4px_0_rgb(15_23_42/0.15)] transition',
                option === color
                  ? 'scale-110 border-amber-300 ring-4 ring-amber-200'
                  : 'border-white',
              )}
              style={{ background: BEAD_HEX[option] }}
            />
          ))}
        </fieldset>
      ) : null}
      <div className="mx-auto flex w-fit max-w-full items-stretch gap-1 overflow-x-auto rounded-[2rem] bg-violet-100/70 px-1 py-5 sm:gap-3 sm:px-4 @max-[296px]/asas:gap-0.5 @max-[296px]/asas:px-0">
        <div
          className="grid shrink-0 gap-0.5 rounded-2xl bg-white/70 p-0.5 sm:gap-1 sm:p-1.5"
          style={grid}
          role="img"
          aria-label={`Asa esquerda com ${config.cells.length} quadradinhos pintados`}
        >
          {rows.flatMap((y) =>
            columns.map((x) => {
              const paint = left.get(`${x},${y}`)
              return (
                <span
                  key={`${x},${y}`}
                  className={cn(leftCell, 'rounded-lg border-2 border-violet-100')}
                  style={{ background: paint ? BEAD_HEX[paint] : '#faf5ff' }}
                />
              )
            }),
          )}
        </div>
        <div className="relative flex w-3 shrink-0 justify-center" aria-hidden="true">
          {/* O corpo da borboleta e a linha do espelho, que brilha. */}
          <span className="absolute -top-4 h-4 w-7 rounded-t-full border-x-2 border-t-2 border-violet-400" />
          <span className="absolute inset-y-0 w-3 rounded-full bg-violet-300/60" />
          <span className="absolute inset-y-0 border-l-4 border-dashed border-sky-400 drop-shadow-[0_0_6px_var(--kz-azul)]" />
        </div>
        <fieldset
          className="grid shrink-0 gap-0.5 rounded-2xl bg-white/70 p-0.5 sm:gap-1 sm:p-1.5"
          style={grid}
          disabled={disabled}
        >
          <legend className="sr-only">Asa direita: toque para pintar</legend>
          {rows.flatMap((y) =>
            columns.map((column) => {
              const x = config.columns + column
              const paint = right.get(`${x},${y}`)
              return (
                <button
                  key={`${x},${y}`}
                  type="button"
                  aria-pressed={Boolean(paint)}
                  aria-label={`Asa direita, linha ${y + 1}, coluna ${column + 1}${paint ? `: ${paint}` : ''}`}
                  data-fg-cell={`${x},${y}`}
                  onClick={() => tap(x, y)}
                  className={cn(
                    cellSize,
                    'rounded-lg border-2 transition active:scale-95',
                    paint ? 'border-white/70 shadow-inner' : 'border-violet-200 bg-violet-50',
                    marks.has(`quadro-${x},${y}`) && 'fg-wrong ring-4 ring-rose-400',
                  )}
                  style={paint ? { background: BEAD_HEX[paint] } : undefined}
                />
              )
            }),
          )}
        </fieldset>
      </div>
    </div>
  )
}

const SIZE = 48

function FolhaDobrada({ config, play, disabled, mode, onPlay, onSay }: FaiscaGameProps<'espelho'>) {
  const still = mode === 'still'
  const opened = !still && play.opened
  const halfWidth = config.columns * SIZE
  const height = config.rows * SIZE
  const width = still ? halfWidth : halfWidth * 2
  const mirrored = faiscaUnfoldedMarks(config).filter((item) => item.x >= config.columns)
  const lines = (offset: number) => [
    ...Array.from({ length: config.columns - 1 }, (_, index) => {
      const x = offset + (index + 1) * SIZE
      return <line key={`v${x}`} x1={x} x2={x} y1={0} y2={height} />
    }),
    ...Array.from({ length: config.rows - 1 }, (_, index) => {
      const y = (index + 1) * SIZE
      return <line key={`h${offset}-${y}`} x1={offset} x2={offset + halfWidth} y1={y} y2={y} />
    }),
  ]

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="w-full max-w-md rounded-[2rem] bg-rose-50 p-4">
        <svg
          viewBox={`-6 -6 ${width + 12} ${height + 12}`}
          className="mx-auto block h-auto w-full"
          style={{ maxWidth: `${(width + 12) * 1.2}px` }}
          role="img"
          aria-label={
            opened
              ? `Papel aberto com ${config.marks.length * 2} furos`
              : `Papel dobrado com ${config.marks.length} furos; a dobra fica à direita`
          }
          data-fg-paper={opened ? 'aberto' : 'dobrado'}
        >
          <rect
            width={halfWidth}
            height={height}
            rx={6}
            fill="#ffffff"
            stroke="#fb7185"
            strokeWidth={3}
          />
          <g stroke="#fde2e4" strokeWidth={1.5}>
            {lines(0)}
          </g>
          {config.marks.map((item) => (
            <PaperMark key={`${item.shape}-${item.x}-${item.y}`} {...item} size={SIZE} />
          ))}
          {still ? null : (
            <g
              style={{
                transform: `scaleX(${opened ? 1 : 0})`,
                transformOrigin: `${halfWidth}px 0px`,
                transition: 'transform 0.6s cubic-bezier(0.34, 1.3, 0.64, 1)',
              }}
              aria-hidden={!opened}
            >
              <rect
                x={halfWidth}
                width={halfWidth}
                height={height}
                rx={6}
                fill="#fff7f8"
                stroke="#fb7185"
                strokeWidth={3}
              />
              <g stroke="#fde2e4" strokeWidth={1.5}>
                {lines(halfWidth)}
              </g>
              {mirrored.map((item) => (
                <PaperMark key={`${item.shape}-${item.x}-${item.y}`} {...item} size={SIZE} />
              ))}
            </g>
          )}
          {/* A dobra: tracejada e forte quando fechado, um vinco suave quando aberto. */}
          <line
            x1={halfWidth}
            x2={halfWidth}
            y1={-4}
            y2={height + 4}
            stroke={opened ? '#fda4af' : '#e11d48'}
            strokeWidth={opened ? 2 : 5}
            strokeDasharray="8 6"
          />
        </svg>
      </div>
      {still ? null : (
        <GameButton
          label={opened ? 'Dobrar de novo' : 'Abrir o papel'}
          tone="violet"
          disabled={disabled}
          onClick={() => {
            onPlay({ ...play, opened: !opened })
            onSay(
              opened ? 'Dobrei o papel de novo.' : 'Abri o papel! Olhe os furos dos dois lados.',
            )
          }}
        >
          {opened ? (
            <FoldHorizontal className="size-7" aria-hidden="true" />
          ) : (
            <UnfoldHorizontal className="size-7" aria-hidden="true" />
          )}
          <span className="text-lg">{opened ? 'Dobrar' : 'Abrir'}</span>
        </GameButton>
      )}
    </div>
  )
}
