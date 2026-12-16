'use client'

import {
  FAISCA_CARD_LETTERS,
  faiscaCellsAdjacent,
  faiscaFigureTileable,
  faiscaWayCheck,
} from '@sistemazero/core/activity-games'
import { type CSSProperties, useState } from 'react'
import { cn } from '../../../lib/cn'
import { BotaoCanvas, Lupa, MALHA, palavra, TINTA, useTreme, VERDE } from './av-b-pecas'
import { type FaiscaAvGameProps, PlacaDoZappy, placaAberta } from './faisca-av-kit'

/**
 * 07 · Dá ou não dá? (protótipo V07): cobrir a figura com dominós tocando em duas casas vizinhas
 * (a primeira acende, a segunda fecha o dominó; tocar num dominó tira).
 * - Criar (`ways`): cobriu tudo, guarda sozinho; pede OUTRO jeito (fileira de dois achados).
 * - Placa: o Zappy diz que dá; a criança cobre o máximo e aperta “Não dá!”.
 * - Brinquedo do cartão: as cinco figuras do cartão, uma por vez, com o selo de “dá”/“não dá”.
 */

type Cell = readonly [number, number]
type Piece = readonly [Cell, Cell]

const COR_DOMINO = ['#1b5cf3', '#ff8a3d', '#c8246f', '#6d3bf5', '#e8a317', '#14a3b8'] as const
const k = ([x, y]: Cell) => `${x},${y}`

function caixa(cells: readonly Cell[]) {
  let w = 0
  let h = 0
  for (const [x, y] of cells) {
    w = Math.max(w, x + 1)
    h = Math.max(h, y + 1)
  }
  return { w, h }
}

/** Duas casas vizinhas livres (onde ainda cabe dominó), ou `null`. */
function parLivre(livres: readonly Cell[]): Piece | null {
  const set = new Set(livres.map(k))
  for (const [x, y] of livres) {
    if (set.has(`${x + 1},${y}`))
      return [
        [x, y],
        [x + 1, y],
      ]
    if (set.has(`${x},${y + 1}`))
      return [
        [x, y],
        [x, y + 1],
      ]
  }
  return null
}

export function DominosAv({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
  round,
}: FaiscaAvGameProps<'dominos'>) {
  const toy = mode === 'toy'
  const still = mode === 'still'
  const criar = Boolean(config.ways) && !toy
  const figuras = (config.card?.options ?? []).flatMap((option, index) =>
    option.kind === 'figura'
      ? [{ index, cells: option.cells as readonly Cell[], label: option.label }]
      : [],
  )
  const fig = toy ? (play.figure ?? 0) : null
  const cells: readonly Cell[] =
    fig !== null
      ? (figuras.find((item) => item.index === fig)?.cells ?? config.cells)
      : config.cells
  const pieces = play.pieces as readonly Piece[]
  const placa = placaAberta(config, round)
  const [sel, setSel] = useState<Cell | null>(null)
  const [marcas, setMarcas] = useState<ReadonlySet<string>>(new Set())
  const [selos, setSelos] = useState<Readonly<Record<number, 'da' | 'naoda'>>>({})
  const [repetido, tremer] = useTreme<number>()
  const C = toy ? 96 : config.claim ? 112 : 104
  const { w, h } = caixa(cells)
  const altoMax = Math.max(h, ...figuras.map((item) => caixa(item.cells).h))
  const dono = (cell: Cell) => pieces.findIndex(([a, b]) => k(a) === k(cell) || k(b) === k(cell))
  const livresDe = (list: readonly Piece[]) => {
    const coberto = new Set(list.flatMap(([a, b]) => [k(a), k(b)]))
    return cells.filter((cell) => !coberto.has(k(cell)))
  }
  const livres = livresDe(pieces)

  function tocar(cell: Cell) {
    if (disabled || still) return
    if (placa) {
      onSay('Primeiro responda ao Zappy: está certo?')
      return
    }
    const i = dono(cell)
    if (i >= 0) {
      tirar(i)
      return
    }
    if (!sel) {
      setSel(cell)
      setMarcas(new Set())
      return
    }
    if (k(sel) === k(cell)) {
      setSel(null)
      return
    }
    if (!faiscaCellsAdjacent(sel, cell)) {
      setSel(cell)
      onSay('O dominó cobre duas casas vizinhas, uma do lado da outra.')
      return
    }
    const next = { ...play, pieces: [...pieces, [sel, cell] as Piece] }
    setSel(null)
    setMarcas(new Set())
    depois(next)
  }

  function tirar(index: number) {
    setSel(null)
    setMarcas(new Set())
    onPlay({ ...play, pieces: pieces.filter((_, i) => i !== index), none: false })
  }

  function depois(next: typeof play) {
    const falta = livresDe(next.pieces as readonly Piece[]).length
    if (criar && falta === 0) {
      guardar(next)
      return
    }
    onPlay(next)
    if (toy && falta === 0 && fig !== null) {
      setSelos({ ...selos, [fig]: 'da' })
      onSay('Essa dá! Coberta. Experimente outra figura.')
    }
  }

  function guardar(next: typeof play) {
    const check = faiscaWayCheck(config, next, round.found)
    if (check.ok) {
      const reset = { ...next, pieces: [], none: false }
      const achados = round.found.length + 1
      round.onFound([...round.found, next], reset)
      if (achados < (config.ways ?? 1)) onSay('Cobriu! Guardei. Agora cubra de OUTRO jeito.')
      return
    }
    onPlay(next)
    const rep = check.marks?.find((mark) => mark.startsWith('achado-'))
    if (rep) tremer(Number(rep.slice('achado-'.length)))
    else setMarcas(new Set((check.marks ?? []).map((mark) => mark.replace('casa-', ''))))
    onSay(check.feedback)
  }

  function conferir() {
    if (disabled) return
    if (placa) {
      onSay('Toque em Está certo ou em Não está.')
      return
    }
    if (!livres.length) {
      if (criar) guardar(play)
      return
    }
    setMarcas(new Set(livres.map(k)))
    if (!criar && !parLivre(livres)) {
      onSay(
        livres.length === 1
          ? `Sobrou uma casa! Dominó cobre de dois em dois. Com ${palavra(cells.length)} casas, sempre sobra uma. Então: dá?`
          : 'Ficaram casas soltas. Tire um dominó e arrume de novo.',
      )
      return
    }
    onSay(
      livres.length === 1
        ? 'Ainda tem uma casa sem dominó. Olhe a que pisca.'
        : 'Ainda tem casa sem dominó. Olhe as que piscam.',
    )
  }

  function naoDa() {
    if (disabled) return
    if (placa) {
      onSay('Primeiro responda ao Zappy: está certo?')
      return
    }
    if (faiscaFigureTileable(cells)) {
      onSay('Essa dá sim! Tente outro lugar para os dominós.')
      return
    }
    const par = parLivre(livres)
    if (par) {
      setMarcas(new Set(par.map(k)))
      onSay('Ainda cabe dominó. Cubra mais!')
      return
    }
    setMarcas(new Set(livres.map(k)))
    if (toy) {
      if (fig !== null) setSelos({ ...selos, [fig]: 'naoda' })
      onSay('Essa não dá! Agora escolha no cartão.')
      return
    }
    if (livres.length > 1) {
      onSay('Ficaram casas soltas. Arrume para sobrar só uma.')
      return
    }
    // Sobrou uma só: “Não dá!” decide (o palco confere).
    onPlay({ ...play, none: true })
  }

  function escolher(index: number) {
    if (disabled) return
    setSel(null)
    setMarcas(new Set())
    onPlay({ ...play, pieces: [], none: false, figure: index })
  }

  const figura = (
    <div
      role="group"
      aria-label="A figura de casas"
      className="relative shrink-0"
      style={{ width: w * C, height: h * C }}
    >
      {cells.map((cell) => {
        const [x, y] = cell
        const on = sel !== null && k(sel) === k(cell)
        const m = marcas.has(k(cell)) || marks.has(`casa-${k(cell)}`)
        return (
          <button
            key={k(cell)}
            type="button"
            aria-label={`Casa ${x + 1}, ${y + 1}`}
            aria-pressed={on}
            disabled={disabled || still}
            onClick={() => tocar(cell)}
            className={cn('absolute rounded-[14px]', m && 'animate-pulse')}
            style={{
              left: x * C + 4,
              top: y * C + 4,
              width: C - 8,
              height: C - 8,
              background: on ? '#ffe7a3' : m ? '#fde8e6' : VERDE.painel,
              boxShadow: on
                ? '0 0 0 5px #e8a317'
                : m
                  ? '0 0 0 5px #cf3f36'
                  : `inset 0 0 0 3px ${VERDE.linha}, 0 4px 0 ${VERDE.borda}`,
            }}
          />
        )
      })}
      {pieces.map(([a, b], index) => {
        const hor = a[1] === b[1]
        const x = Math.min(a[0], b[0])
        const y = Math.min(a[1], b[1])
        const dw = (hor ? 2 * C : C) - 14
        const dh = (hor ? C : 2 * C) - 14
        return (
          <button
            key={`${k(a)}|${k(b)}`}
            type="button"
            aria-label={`Dominó ${index + 1}. Toque para tirar.`}
            disabled={disabled || still}
            onClick={() => tirar(index)}
            className="fg-pop absolute"
            style={{ left: x * C + 7, top: y * C + 7, width: dw, height: dh, zIndex: 12 }}
          >
            <span
              className="absolute inset-0 rounded-2xl"
              style={{
                background: COR_DOMINO[index % COR_DOMINO.length],
                boxShadow: `inset 0 -8px 0 rgba(0,0,0,.22), inset 0 4px 0 rgba(255,255,255,.3), 0 0 0 3px ${TINTA}`,
              }}
            />
            <span
              className="absolute rounded-[3px]"
              style={{
                left: hor ? dw / 2 - 2 : 16,
                top: hor ? 16 : dh / 2 - 2,
                width: hor ? 4 : dw - 32,
                height: hor ? dh - 32 : 4,
                background: 'rgba(255,255,255,.75)',
              }}
            />
          </button>
        )
      })}
    </div>
  )

  const painel = criar ? (
    <div
      aria-label="Jeitos achados"
      role="group"
      className="flex flex-col items-center gap-4 rounded-[28px] p-4 @min-[54rem]:w-[416px] @min-[54rem]:shrink-0"
      style={{ background: VERDE.painel, boxShadow: `inset 0 0 0 3px ${VERDE.borda}` }}
    >
      <Lupa size={52} />
      <ol className="flex flex-wrap justify-center gap-4">
        {Array.from({ length: config.ways ?? 1 }, (_, index) => (
          <SlotDeJeito
            // biome-ignore lint/suspicious/noArrayIndexKey: a vaga é a posição
            key={index}
            index={index}
            cells={config.cells as readonly Cell[]}
            jeito={round.found[index]}
            treme={repetido === index || marks.has(`achado-${index}`)}
          />
        ))}
      </ol>
    </div>
  ) : toy ? (
    <fieldset
      aria-label="Figuras"
      disabled={disabled}
      // Estreita: as figuras em fila que quebra (duas linhas quando o palco monta largo); larga: a
      // grade de duas colunas do protótipo.
      className="flex flex-wrap justify-center gap-4 rounded-[28px] p-4 @min-[54rem]:grid @min-[54rem]:w-[416px] @min-[54rem]:shrink-0 @min-[54rem]:grid-cols-2 @min-[54rem]:justify-items-center"
      style={{ background: VERDE.painel, boxShadow: `inset 0 0 0 3px ${VERDE.borda}` }}
    >
      {figuras.map((item, n) => {
        const on = fig === item.index
        const selo = selos[item.index]
        const b = caixa(item.cells)
        const letra = FAISCA_CARD_LETTERS[item.index] ?? ''
        return (
          <button
            key={item.index}
            type="button"
            aria-label={`Figura ${letra}: ${item.label}`}
            aria-pressed={on}
            onClick={() => escolher(item.index)}
            className={cn(
              'relative h-[136px] w-[172px] rounded-3xl transition active:translate-y-1',
              n === figuras.length - 1 && figuras.length % 2 === 1 && '@min-[54rem]:col-span-2',
            )}
            style={{
              background: on ? '#fff3c4' : '#fff',
              boxShadow: on
                ? `0 0 0 5px ${VERDE.main}, 0 7px 0 5px ${VERDE.deep}`
                : '0 0 0 3px #d6deea, 0 7px 0 3px #b9c6d9',
            }}
          >
            <span className="sz-display absolute top-2.5 left-2.5 grid size-[34px] place-items-center rounded-full bg-[#0f1a33] text-xl font-extrabold text-white">
              {letra}
            </span>
            {item.cells.map(([x, y]) => (
              <span
                key={`${x},${y}`}
                className="absolute size-6 rounded-[5px]"
                style={{
                  left: 92 - (b.w * 26) / 2 + x * 26,
                  top: 76 - (b.h * 26) / 2 + y * 26,
                  background: VERDE.main,
                  boxShadow: `inset 0 -4px 0 ${VERDE.deep}`,
                }}
              />
            ))}
            {selo ? (
              <span
                className="absolute top-2.5 right-2.5 grid size-9 place-items-center rounded-full"
                style={{ background: selo === 'naoda' ? '#cf3f36' : VERDE.main }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d={selo === 'naoda' ? 'M6 6l12 12M18 6L6 18' : 'M5 12l5 5 9-10'}
                    stroke="#fff"
                    strokeWidth="3.6"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="sr-only">{selo === 'naoda' ? 'Não dá' : 'Dá'}</span>
              </span>
            ) : null}
          </button>
        )
      })}
    </fieldset>
  ) : null

  return (
    <div className="@container flex w-full flex-col gap-4">
      {config.claim ? (
        <PlacaDoZappy
          config={config}
          round={round}
          onSay={onSay}
          disabled={disabled}
          mostre="Mostre! Cubra o máximo que der e aperte Não dá!"
          entaoMostre="Então cubra tudo!"
        />
      ) : null}
      <div className="flex flex-col gap-4 @min-[54rem]:flex-row">
        <div
          // Estreita: só a altura da maior figura (no brinquedo a figura troca e a tela não pula).
          className="flex min-h-[var(--fg-alto)] flex-1 items-center justify-center rounded-[26px] p-4 @min-[54rem]:min-h-[380px] @min-[54rem]:p-6"
          style={{ ...MALHA, '--fg-alto': `${altoMax * C + 32}px` } as CSSProperties}
        >
          {figura}
        </div>
        {painel}
      </div>
      {still ? null : (
        <div className="flex flex-wrap items-center justify-end gap-4">
          <BotaoCanvas
            label="Não dá!"
            tom="naoda"
            disabled={disabled}
            onClick={naoDa}
            className="h-[84px] rounded-[28px] pr-[26px] pl-4 text-[30px]"
          >
            <span className="grid size-[50px] place-items-center rounded-2xl bg-[#cf3f36]">
              <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="#fff"
                  strokeWidth="3.4"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            Não dá!
          </BotaoCanvas>
          {toy ? null : (
            <BotaoCanvas
              label="Conferir"
              tom="verde"
              disabled={disabled}
              onClick={conferir}
              className="h-[84px] rounded-[28px] pr-[30px] pl-[18px] text-[32px]"
            >
              <span className="grid size-[54px] place-items-center rounded-[17px] bg-white">
                <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M5 12.5l4.5 4.5L19 7.5"
                    stroke={VERDE.main}
                    strokeWidth="3.4"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              Conferir
            </BotaoCanvas>
          )}
        </div>
      )}
    </div>
  )
}

/** Um jeito guardado (ou a vaga com “?”): a figura pequena com os dominós dele. */
function SlotDeJeito({
  index,
  cells,
  jeito,
  treme,
}: Readonly<{
  index: number
  cells: readonly Cell[]
  jeito: import('@sistemazero/core/activity-games').FaiscaGamePlay | undefined
  treme: boolean
}>) {
  const m = 44
  const { w, h } = caixa(cells)
  const l0 = (260 - w * m) / 2
  const t0 = (170 - h * m) / 2
  const pieces = jeito?.mechanic === 'dominos' ? (jeito.pieces as readonly Piece[]) : null
  return (
    <li
      role="img"
      aria-label={pieces ? `Jeito ${index + 1}` : `Vaga do jeito ${index + 1}`}
      className={cn('relative h-[170px] w-[260px] rounded-3xl', treme && 'fg-wrong')}
      style={
        pieces
          ? {
              background: '#fff',
              boxShadow: treme
                ? '0 0 0 5px #cf3f36'
                : `0 0 0 3px ${VERDE.linha}, 0 6px 0 3px ${VERDE.linha}`,
            }
          : { border: `3px dashed ${VERDE.linha}` }
      }
    >
      {pieces ? (
        <>
          {cells.map(([x, y]) => (
            <span
              key={`${x},${y}`}
              className="absolute rounded-md"
              style={{
                left: l0 + x * m,
                top: t0 + y * m,
                width: m - 4,
                height: m - 4,
                background: VERDE.painel,
                boxShadow: `inset 0 0 0 2px ${VERDE.linha}`,
              }}
            />
          ))}
          {pieces.map(([a, b], n) => {
            const hor = a[1] === b[1]
            return (
              <span
                key={`${k(a)}|${k(b)}`}
                className="absolute rounded-lg"
                style={{
                  left: l0 + Math.min(a[0], b[0]) * m + 4,
                  top: t0 + Math.min(a[1], b[1]) * m + 4,
                  width: (hor ? 2 * m : m) - 12,
                  height: (hor ? m : 2 * m) - 12,
                  background: COR_DOMINO[n % COR_DOMINO.length],
                  boxShadow: `0 0 0 2px ${TINTA}`,
                }}
              />
            )
          })}
        </>
      ) : (
        <span
          aria-hidden="true"
          className="sz-display absolute inset-0 grid place-items-center text-[54px] font-extrabold"
          style={{ color: VERDE.linha }}
        >
          ?
        </span>
      )}
    </li>
  )
}
