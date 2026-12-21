'use client'

import type { FAISCA_COMBO_ITEMS } from '@sistemazero/core/activity-games'
import { Camera } from 'lucide-react'
import { useState } from 'react'
import { cn } from '../../../lib/cn'
import { type FaiscaGameProps, GameButton } from './faisca-game-kit'

// ── Todas as roupas do Zappy (combinações) ───────────────────────────────────────────────

type ComboItem = (typeof FAISCA_COMBO_ITEMS)[number]

/** Nome falado e cor de cada peça (chapéu, camiseta, sabor, cobertura). */
export const COMBO_STYLE: Record<ComboItem, { name: string; color: string }> = {
  cartola: { name: 'Cartola', color: '#1e293b' },
  bone: { name: 'Boné', color: '#ef4444' },
  amarela: { name: 'Camiseta amarela', color: '#facc15' },
  verde: { name: 'Camiseta verde', color: '#22c55e' },
  roxa: { name: 'Camiseta roxa', color: '#a855f7' },
  morango: { name: 'Sorvete de morango', color: '#f9a8d4' },
  chocolate: { name: 'Sorvete de chocolate', color: '#92400e' },
  menta: { name: 'Sorvete de menta', color: '#6ee7b7' },
  granulado: { name: 'Granulado', color: '#f97316' },
  calda: { name: 'Calda', color: '#7c2d12' },
  vermelha: { name: 'Vermelho', color: '#ef4444' },
  azul: { name: 'Azul', color: '#3b82f6' },
}

const SPRINKLES = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#ec4899'] as const

function Hat({ item }: Readonly<{ item: ComboItem }>) {
  if (item === 'cartola')
    return (
      <g>
        <rect x="26" y="2" width="28" height="22" rx="3" fill="#1e293b" />
        <rect x="26" y="17" width="28" height="4" fill="#ef4444" />
        <rect x="18" y="22" width="44" height="6" rx="3" fill="#0f172a" />
      </g>
    )
  return (
    <g>
      <path d="M22 26 q0 -18 18 -18 q18 0 18 18 z" fill={COMBO_STYLE.bone.color} />
      <path d="M50 24 h20 q2 0 2 3 q0 3 -3 3 h-19 z" fill="#b91c1c" />
      <circle cx="40" cy="8" r="2.5" fill="#b91c1c" />
    </g>
  )
}

function Shirt({ color }: Readonly<{ color: string }>) {
  return (
    <path
      d="M24 62 l-14 8 l6 14 l8 -4 v34 h32 v-34 l8 4 l6 -14 l-14 -8 q-8 6 -16 0 z"
      fill={color}
      stroke="#0f172a"
      strokeOpacity="0.15"
      strokeWidth="2"
    />
  )
}

/**
 * O Zappy vestido (roupas) ou o sorvete montado. Sem escolha, a peça aparece tracejada: assim a
 * criança vê o que falta escolher.
 */
export function ComboFigure({
  theme,
  row,
  column,
  className,
}: Readonly<{
  theme: 'roupas' | 'sorvete'
  row: ComboItem | null
  column: ComboItem | null
  className?: string
}>) {
  if (theme === 'sorvete')
    return (
      <svg viewBox="0 0 80 120" className={cn('h-32 w-24', className)} aria-hidden="true">
        <path d="M18 56 L40 116 L62 56 Z" fill="#f59e0b" />
        <path d="M24 66 L56 66 M28 78 L52 78 M32 90 L48 90" stroke="#b45309" strokeWidth="2" />
        {row ? (
          <circle cx="40" cy="42" r="24" fill={COMBO_STYLE[row].color} />
        ) : (
          <circle
            cx="40"
            cy="42"
            r="23"
            fill="#f8fafc"
            stroke="#94a3b8"
            strokeWidth="3"
            strokeDasharray="6 5"
          />
        )}
        {row && column === 'calda' ? (
          <path
            d="M17 36 q23 -16 46 0 v6 q-4 6 -6 0 q-4 8 -8 0 q-4 10 -9 0 q-4 8 -8 0 q-5 6 -8 0 z"
            fill={COMBO_STYLE.calda.color}
          />
        ) : null}
        {row && column === 'granulado'
          ? SPRINKLES.map((color, index) => (
              <rect
                key={color}
                x={24 + (index % 3) * 12}
                y={28 + Math.floor(index / 3) * 12 + (index % 2) * 3}
                width="7"
                height="3"
                rx="1.5"
                fill={color}
                transform={`rotate(${index * 37} ${27 + (index % 3) * 12} ${30 + Math.floor(index / 3) * 12})`}
              />
            ))
          : null}
      </svg>
    )
  return (
    <svg viewBox="0 0 80 120" className={cn('h-32 w-24', className)} aria-hidden="true">
      {column ? (
        <Shirt color={COMBO_STYLE[column].color} />
      ) : (
        <path
          d="M24 62 l-14 8 l6 14 l8 -4 v34 h32 v-34 l8 4 l6 -14 l-14 -8 q-8 6 -16 0 z"
          fill="#f8fafc"
          stroke="#94a3b8"
          strokeWidth="3"
          strokeDasharray="6 5"
        />
      )}
      <circle cx="40" cy="42" r="17" fill="#38bdf8" />
      <circle cx="34" cy="40" r="4" fill="#fff" />
      <circle cx="46" cy="40" r="4" fill="#fff" />
      <circle cx="34" cy="41" r="2" fill="#0f172a" />
      <circle cx="46" cy="41" r="2" fill="#0f172a" />
      <path d="M34 49 q6 5 12 0" stroke="#0f172a" strokeWidth="2.5" fill="none" />
      <g transform="translate(0 4)">
        {row ? (
          <Hat item={row} />
        ) : (
          <path
            d="M22 26 q0 -18 18 -18 q18 0 18 18 z"
            fill="#f8fafc"
            stroke="#94a3b8"
            strokeWidth="3"
            strokeDasharray="5 4"
          />
        )}
      </g>
    </svg>
  )
}

/** Uma peça sozinha, no cabide ou na prateleira. */
function PieceArt({
  theme,
  item,
  side,
}: Readonly<{ theme: 'roupas' | 'sorvete'; item: ComboItem; side: 'row' | 'column' }>) {
  if (theme === 'roupas')
    return side === 'row' ? (
      <svg viewBox="0 0 80 34" className="h-10 w-20" aria-hidden="true">
        <Hat item={item} />
      </svg>
    ) : (
      <svg viewBox="4 56 72 62" className="h-12 w-14" aria-hidden="true">
        <Shirt color={COMBO_STYLE[item].color} />
      </svg>
    )
  if (side === 'row')
    return (
      <svg viewBox="0 0 50 50" className="size-12" aria-hidden="true">
        <circle cx="25" cy="25" r="20" fill={COMBO_STYLE[item].color} />
      </svg>
    )
  return item === 'calda' ? (
    <svg viewBox="0 0 50 50" className="size-12" aria-hidden="true">
      <path
        d="M8 18 q17 -12 34 0 v6 q-3 5 -5 0 q-3 7 -6 0 q-3 9 -7 0 q-3 7 -6 0 q-4 5 -6 0 z"
        fill={COMBO_STYLE.calda.color}
      />
      <path d="M20 40 q5 -8 10 0 q0 6 -5 6 q-5 0 -5 -6 z" fill={COMBO_STYLE.calda.color} />
    </svg>
  ) : (
    <svg viewBox="0 0 50 50" className="size-12" aria-hidden="true">
      {SPRINKLES.map((color, index) => (
        <rect
          key={color}
          x={8 + (index % 3) * 13}
          y={12 + Math.floor(index / 3) * 16}
          width="9"
          height="4"
          rx="2"
          fill={color}
          transform={`rotate(${index * 41} ${12 + (index % 3) * 13} ${14 + Math.floor(index / 3) * 16})`}
        />
      ))}
    </svg>
  )
}

export function CombinacoesGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: FaiscaGameProps<'combinacoes'>) {
  const [row, setRow] = useState<number | null>(null)
  const [column, setColumn] = useState<number | null>(null)
  /** Muda a cada foto repetida, para a tremida recomeçar. */
  const [repeat, setRepeat] = useState<{ row: number; column: number; at: number } | null>(null)
  const still = mode === 'still'
  const rowItem = row === null ? null : (config.rows[row] ?? null)
  const columnItem = column === null ? null : (config.columns[column] ?? null)
  const has = (r: number, c: number) => play.photos.some(([pr, pc]) => pr === r && pc === c)
  // As bandeiras (Avançado) têm brinquedo próprio (`av-jogos-c.tsx`); aqui só roupas e sorvete.
  const theme = config.theme === 'sorvete' ? 'sorvete' : 'roupas'
  const roupas = theme === 'roupas'

  const photo = () => {
    if (row === null || column === null) {
      onSay(roupas ? 'Escolha um chapéu e uma camiseta.' : 'Escolha um sabor e uma cobertura.')
      return
    }
    if (has(row, column)) {
      setRepeat({ row, column, at: Date.now() })
      onSay('Essa já tem!')
      return
    }
    setRepeat(null)
    onPlay({ ...play, photos: [...play.photos, [row, column]] })
    const total = play.photos.length + 1
    onSay(total === 1 ? 'Uma foto!' : `${total} fotos!`)
  }

  const pieces = (side: 'row' | 'column') => {
    const items = side === 'row' ? config.rows : config.columns
    const chosen = side === 'row' ? row : column
    const label = roupas
      ? side === 'row'
        ? 'Chapéus'
        : 'Camisetas'
      : side === 'row'
        ? 'Sabores'
        : 'Coberturas'
    return (
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label={label}>
        {items.map((item, index) =>
          still ? (
            <span
              key={item}
              role="img"
              aria-label={COMBO_STYLE[item].name}
              className="flex min-h-16 min-w-16 items-center justify-center rounded-2xl bg-white p-1 shadow"
            >
              <PieceArt theme={theme} item={item} side={side} />
            </span>
          ) : (
            <button
              key={item}
              type="button"
              disabled={disabled}
              aria-label={COMBO_STYLE[item].name}
              aria-pressed={chosen === index}
              onClick={() => {
                if (side === 'row') setRow(chosen === index ? null : index)
                else setColumn(chosen === index ? null : index)
                setRepeat(null)
              }}
              className={cn(
                'flex min-h-16 min-w-16 items-center justify-center rounded-2xl border-4 border-white bg-white p-1 shadow-[0_5px_0_#e2e8f0] transition',
                chosen === index && 'border-sky-400 bg-sky-50',
              )}
            >
              <PieceArt theme={theme} item={item} side={side} />
            </button>
          ),
        )}
      </div>
    )
  }

  /**
   * O álbum cresce com o uso (como na proposta): só aparecem a linha e a coluna de uma peça que já
   * entrou numa foto, ou que a conferência apontou. A tabela inteira de “?” contaria por ela.
   */
  const marked = (r: number | null, c: number | null) =>
    [...marks].some((mark) => {
      if (!mark.startsWith('foto-')) return false
      const [, mr, mc] = mark.split('-')
      return (r === null || Number(mr) === r) && (c === null || Number(mc) === c)
    })
  const shownRows = config.rows.flatMap((item, r) =>
    play.photos.some(([pr]) => pr === r) || marked(r, null) ? [{ item, r }] : [],
  )
  const shownColumns = config.columns.flatMap((item, c) =>
    play.photos.some(([, pc]) => pc === c) || marked(null, c) ? [{ item, c }] : [],
  )
  const album = !shownRows.length ? (
    <p className="rounded-2xl border-4 border-dashed border-slate-200 px-5 py-4 font-bold text-slate-500">
      O álbum está vazio. Tire a primeira foto!
    </p>
  ) : (
    <table className="border-separate border-spacing-1" aria-label="Álbum de fotos">
      <thead>
        <tr>
          <td />
          {shownColumns.map(({ item }) => (
            <th key={item} scope="col" className="p-0">
              <span className="sr-only">{COMBO_STYLE[item].name}</span>
              <span className="flex justify-center opacity-80" aria-hidden="true">
                <PieceArt theme={theme} item={item} side="column" />
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {shownRows.map(({ item: rItem, r }) => (
          <tr key={rItem}>
            <th scope="row" className="p-0">
              <span className="sr-only">{COMBO_STYLE[rItem].name}</span>
              <span className="flex justify-center opacity-80" aria-hidden="true">
                <PieceArt theme={theme} item={rItem} side="row" />
              </span>
            </th>
            {shownColumns.map(({ item: cItem, c }) => {
              const taken = has(r, c)
              const shaking = repeat?.row === r && repeat.column === c
              return (
                <td
                  key={shaking ? `${cItem}-${repeat?.at}` : cItem}
                  aria-label={`${COMBO_STYLE[rItem].name} com ${COMBO_STYLE[cItem].name.toLowerCase()}: ${taken ? 'tem foto' : 'sem foto'}`}
                  className={cn(
                    'size-20 rounded-2xl p-0 text-center align-middle',
                    taken ? 'fg-pop bg-white shadow' : 'border-4 border-dashed border-slate-200',
                    shaking && 'fg-wrong ring-4 ring-amber-300',
                    !taken && marks.has(`foto-${r}-${c}`) && 'fg-wrong border-rose-300',
                  )}
                >
                  {taken ? (
                    <ComboFigure
                      theme={theme}
                      row={rItem}
                      column={cItem}
                      className="mx-auto h-[4.5rem] w-14"
                    />
                  ) : (
                    <span className="text-2xl font-black text-slate-300" aria-hidden="true">
                      ?
                    </span>
                  )}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )

  if (still)
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="flex flex-wrap items-center justify-center gap-6">
          {pieces('row')}
          <span className="text-3xl font-black text-slate-400" aria-hidden="true">
            +
          </span>
          {pieces('column')}
        </div>
        {album}
      </div>
    )

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex flex-wrap items-center justify-center gap-6">
        <div className="flex flex-col items-center gap-3">
          {pieces('row')}
          {pieces('column')}
        </div>
        <div className="flex flex-col items-center gap-2">
          <div
            key={repeat ? `rep-${repeat.at}` : 'figura'}
            className={cn('rounded-3xl bg-sky-50 p-2', repeat && 'fg-wrong')}
            role="img"
            aria-label={
              rowItem && columnItem
                ? `${COMBO_STYLE[rowItem].name} com ${COMBO_STYLE[columnItem].name.toLowerCase()}`
                : roupas
                  ? 'Zappy esperando a roupa'
                  : 'Casquinha vazia'
            }
          >
            <ComboFigure theme={theme} row={rowItem} column={columnItem} />
          </div>
          <GameButton label="Tirar foto" tone="violet" disabled={disabled} onClick={photo}>
            <Camera className="size-7" aria-hidden="true" /> Foto
          </GameButton>
        </div>
      </div>
      {album}
    </div>
  )
}
