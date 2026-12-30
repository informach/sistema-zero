'use client'

import type { FAISCA_COMBO_ITEMS } from '@sistemazero/core/activity-games'
import { Camera } from 'lucide-react'
import { useState } from 'react'
import { cn } from '../../../lib/cn'
import { ZAPPY_SRC } from '../../lesson-ui/mascot'
import { Rostinho } from './faisca-arte'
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
        <path d="M27 5 q13 -4 26 0 l-2 20 h-22 z" fill="#2b3550" />
        <path d="M44 3 q5 .4 9 2 l-2 20 h-7 z" fill="#1b2338" />
        <path d="M28.2 17 h23.6 l-.5 5 h-22.6 z" fill="#f0445c" />
        <rect x="17" y="23" width="46" height="6.4" rx="3.2" fill="#1b2338" />
      </g>
    )
  return (
    <g>
      <path d="M21 27 q0 -19 19 -19 q19 0 19 19 z" fill="#f0445c" />
      <path d="M46 8.8 q13 3.4 13 18.2 h-10 q2 -10 -3 -18.2 z" fill="#c92b45" />
      <path d="M33 9 q-6 8 -5 18" stroke="#ffb3bf" strokeWidth="1.8" fill="none" />
      <path d="M50 24 h20 q3.4 .6 3.4 3.4 q0 3 -4 3 h-22 z" fill="#a91f38" />
      <circle cx="40" cy="8" r="3" fill="#a91f38" />
    </g>
  )
}

function Shirt({ color }: Readonly<{ color: string }>) {
  return (
    <g>
      <path
        d="M27 61 l-17 9 l7 15 l8 -4 v31 q0 3 3 3 h24 q3 0 3 -3 v-31 l8 4 l7 -15 l-17 -9 q-13 9 -26 0 z"
        fill={color}
      />
      <path
        d="M50 63 l3 -2 l17 9 l-7 15 l-8 -4 v31 q0 3 -3 3 h-8 q8 -24 6 -52 z"
        fill="#000"
        opacity="0.13"
      />
      <path d="M27 61 q13 9 26 0 l2 1.4 q-14 11 -30 0 z" fill="#fff" opacity="0.75" />
    </g>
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
        <path d="M19 56 h42 l-18.6 58 q-2.4 4 -4.8 0 z" fill="#f2b45c" />
        <path d="M48 56 h13 l-18.6 58 q-1 2 -2.4 2 q8 -30 8 -60 z" fill="#d98f34" />
        <path
          d="M23 68 l30 14 M29 86 l18 9 M57 68 l-30 14 M51 86 l-18 9"
          stroke="#b9722a"
          strokeWidth="1.8"
        />
        {row ? (
          <g>
            <path
              d="M14 46 a26 26 0 0 1 52 0 q1 9 -6 9 q-4 0 -6 -3 q-3 7 -8 7 t-7 -5 q-4 6 -9 5 t-6 -7 q-10 4 -10 -6 z"
              fill={COMBO_STYLE[row].color}
            />
            <path
              d="M50 22 a26 26 0 0 1 16 24 q1 9 -6 9 q-4 0 -6 -3 q4 -14 -4 -30 z"
              fill="#000"
              opacity="0.12"
            />
            <path
              d="M22 38 q3 -9 11 -12"
              stroke="#fff"
              strokeWidth="3.4"
              strokeLinecap="round"
              fill="none"
              opacity="0.7"
            />
            <Rostinho x={40} y={44} abre={7} raio={2.8} sorriso={4.4} />
          </g>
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
            d="M16 36 q6 -17 24 -17 t24 17 q-4 6 -8 0 q-4 7 -8 0 q-4 8 -9 0 q-4 7 -8 0 q-5 6 -15 0 z"
            fill={COMBO_STYLE.calda.color}
          />
        ) : null}
        {row && column === 'granulado'
          ? SPRINKLES.map((color, index) => (
              <rect
                key={color}
                x={24 + (index % 3) * 12}
                y={23 + Math.floor(index / 3) * 7 + (index % 2) * 3}
                width="7"
                height="3"
                rx="1.5"
                fill={color}
                transform={`rotate(${index * 37} ${27 + (index % 3) * 12} ${25 + Math.floor(index / 3) * 7})`}
              />
            ))
          : null}
      </svg>
    )
  return (
    <svg viewBox="20 6 60 84" className={cn('h-36 w-28', className)} aria-hidden="true">
      <image href={ZAPPY_SRC.happy} width="100" height="100" />
      <g transform="translate(29 32.6) scale(0.525 0.43)">
        {column ? (
          <Shirt color={COMBO_STYLE[column].color} />
        ) : (
          <path
            d="M27 61 l-17 9 l7 15 l8 -4 v34 h30 v-34 l8 4 l7 -15 l-17 -9 q-13 9 -26 0 z"
            fill="#fff"
            fillOpacity="0.75"
            stroke="#7b8aa8"
            strokeWidth="3.4"
            strokeDasharray="6 5"
          />
        )}
      </g>
      <g transform="translate(17 10) scale(0.82)">
        {row ? (
          <Hat item={row} />
        ) : (
          <path
            d="M22 28 q0 -20 18 -20 q18 0 18 20 z"
            fill="#fff"
            fillOpacity="0.75"
            stroke="#7b8aa8"
            strokeWidth="2.4"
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
        <circle cx="25" cy="25" r="21" fill={COMBO_STYLE[item].color} />
        <path d="M34 6 a21 21 0 0 1 -9 40 q18 -14 9 -40 z" fill="#000" opacity="0.12" />
        <path
          d="M11 21 q2 -7 9 -9"
          stroke="#fff"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
          opacity="0.7"
        />
        <Rostinho x={25} y={26} abre={6} raio={2.4} sorriso={3.8} />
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
                'flex min-h-16 min-w-16 items-center justify-center rounded-2xl border-4 border-white bg-white p-1 shadow-[0_5px_0_var(--sz-card-step)] transition',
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
