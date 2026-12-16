'use client'

import { faiscaFramePlacements, faiscaMissingFrames } from '@sistemazero/core/activity-games'
import { type PointerEvent as ReactPointerEvent, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import {
  Achado,
  BotaoAchei,
  Lupa,
  MALHA,
  PALETA,
  palavra,
  TINTA,
  useTreme,
  VagaAchado,
  VERDE,
} from './av-b-pecas'
import type { FaiscaAvGameProps } from './faisca-av-kit'
import { useFaiscaDrag } from './faisca-game-kit'

/**
 * 05 · Quantos quadrados você vê? (protótipo V05): molduras transparentes que a criança arrasta
 * (ou toca e põe) sobre a figura em malha. Moldura encaixada é um achado: pinta e entra na fileira.
 * Repetido treme (“Esse já tem!”). “Achei todos” confere; achar todos confere sozinho.
 */

type Rect = Readonly<{ x: number; y: number; w: number; h: number }>
const chave = (rect: Rect) => `${rect.x},${rect.y},${rect.w},${rect.h}`

/** A cor da moldura pelo tamanho: pequena laranja, média azul, de três rosa. */
const COR_MOLDURA: Record<number, string> = {
  1: '#ff8a3d',
  2: '#1b5cf3',
  3: '#c8246f',
  4: '#6d3bf5',
}

const FALAS_GUARDEI = ['Guardei! Tem mais algum?', 'Mais um! Procure outro.', 'Achou! E agora?']

export function MoldurasAv({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
  round,
}: FaiscaAvGameProps<'molduras'>) {
  const { columns: cols, rows } = config
  const C = Math.min(140, Math.floor(330 / Math.max(cols, rows)))
  const found = play.found
  const total = faiscaFramePlacements(cols, rows, config.frames).length
  const toy = mode === 'toy'
  const [sel, setSel] = useState<number | null>(null)
  const [ultimo, setUltimo] = useState<number | null>(null)
  const [repetido, tremer] = useTreme<number>()
  const grab = useRef({ x: 0, y: 0 })
  const fileira = config.noun === 'fileira'

  function guardar(index: number, gx: number, gy: number) {
    const frame = config.frames[index]
    if (!frame || disabled) return
    const rect = { x: gx, y: gy, w: frame[0], h: frame[1] }
    const ja = found.findIndex((item) => chave(item) === chave(rect))
    setSel(null)
    if (ja >= 0) {
      setUltimo(ja)
      tremer(ja)
      onSay('Esse já tem!')
      return
    }
    const next = [...found, rect]
    setUltimo(next.length - 1)
    onPlay({ ...play, found: next })
    if (toy && next.length >= total) {
      onSay(
        fileira
          ? 'Achou todas! Conte os achados e escolha no cartão.'
          : 'Achou todos! Conte os achados e escolha no cartão.',
      )
      return
    }
    onSay(FALAS_GUARDEI[next.length % 3] ?? 'Guardei!')
  }

  const drag = useFaiscaDrag((item, target) => {
    const index = Number(item)
    const frame = config.frames[index]
    const [tx, ty] = target.split(',').map(Number) as [number, number]
    if (!frame) return
    const gx = tx - grab.current.x
    const gy = ty - grab.current.y
    if (gx >= 0 && gy >= 0 && gx + frame[0] <= cols && gy + frame[1] <= rows) guardar(index, gx, gy)
    else onSay('A moldura tem que ficar toda em cima da figura.')
  })

  function tocarCasa(x: number, y: number) {
    if (disabled) return
    const frame = sel === null ? null : config.frames[sel]
    if (sel === null || !frame) {
      onSay('Arraste uma moldura até a figura. Ou toque nela e depois aqui.')
      return
    }
    guardar(
      sel,
      Math.max(0, Math.min(x, cols - frame[0])),
      Math.max(0, Math.min(y, rows - frame[1])),
    )
  }

  function acheiTodos() {
    if (!toy) {
      round.onDone()
      return
    }
    // No brinquedo do cartão nada confere: o Zappy responde aqui mesmo.
    const missing = faiscaMissingFrames(config, found)
    const vez = round.done + 1
    round.onDone()
    if (!missing.length) {
      onSay('Achou todos! Conte os achados e escolha no cartão.')
      return
    }
    if (vez === 1) {
      onSay(
        fileira
          ? 'Ainda falta fileira! Primeiro todas de um. Depois de dois.'
          : 'Ainda falta quadrado! Procure os grandes.',
      )
      return
    }
    const next = missing[0]
    onSay(
      `${missing.length === 1 ? 'Falta um' : `Faltam ${palavra(missing.length)}`}. Experimente ${nomeDaMoldura(config.frames, fileira, next?.w ?? 1)}!`,
    )
  }

  const mostrar = repetido ?? ultimo ?? (found.length ? found.length - 1 : null)
  const marca = mostrar !== null ? found[mostrar] : undefined
  const corDe = (index: number) => PALETA[index % PALETA.length] ?? PALETA[0]
  const coluna = config.frames.every(([, h]) => h === 1) && config.frames.length > 2

  return (
    <div className="@container flex w-full flex-col gap-4">
      {/* Larga: figura e bandeja lado a lado (como no protótipo). Média (a partir de 40rem, que é
          como o palco monta um celular baixo): também lado a lado, a bandeja quebra em linhas.
          Estreita: uma em cima da outra, sem altura mínima, para caber sem rolar. */}
      <div className="flex flex-col gap-4 @min-[40rem]:flex-row">
        {/* A figura na malha de pontinhos. */}
        <div
          className="flex flex-1 items-center justify-center rounded-[26px] p-4 @min-[54rem]:min-h-[330px] @min-[54rem]:p-6"
          style={MALHA}
        >
          <div
            role="group"
            aria-label={fileira ? 'A fila de quadradinhos' : 'A figura de quadradinhos'}
            className="relative shrink-0 rounded-md"
            style={{
              width: cols * C,
              height: rows * C,
              boxShadow: `0 0 0 7px ${TINTA}, 0 12px 0 7px #c9d3e3`,
            }}
          >
            {Array.from({ length: rows * cols }, (_, index) => {
              const x = index % cols
              const y = Math.floor(index / cols)
              return (
                <button
                  key={`${x},${y}`}
                  type="button"
                  data-fg-drop={`${x},${y}`}
                  aria-label={`Casa ${index + 1}`}
                  disabled={disabled}
                  onClick={() => tocarCasa(x, y)}
                  className="absolute block"
                  style={{
                    left: x * C,
                    top: y * C,
                    width: C,
                    height: C,
                    background: sel !== null ? '#fffbe8' : '#fff',
                    boxShadow: `inset 0 0 0 3px ${TINTA}`,
                  }}
                />
              )
            })}
            {marca ? (
              <span
                key={`${chave(marca)}-${repetido ?? ''}`}
                className={cn(
                  'pointer-events-none absolute box-border rounded-[10px]',
                  repetido !== null ? 'fg-wrong' : 'fg-pop',
                )}
                style={{
                  left: marca.x * C,
                  top: marca.y * C,
                  width: marca.w * C,
                  height: marca.h * C,
                  border: `9px solid ${corDe(mostrar ?? 0)}`,
                  background: `${corDe(mostrar ?? 0)}33`,
                  zIndex: 15,
                }}
              />
            ) : null}
          </div>
        </div>
        {/* A bandeja das molduras. */}
        <div
          className={cn(
            'flex flex-wrap items-center justify-center gap-x-8 gap-y-4 rounded-[26px] p-4 @min-[40rem]:flex-1',
            '@min-[54rem]:min-h-[330px] @min-[54rem]:w-[522px] @min-[54rem]:flex-none @min-[54rem]:gap-8 @min-[54rem]:p-6',
            coluna && '@min-[54rem]:flex-col @min-[54rem]:flex-nowrap @min-[54rem]:items-start',
          )}
          style={{ background: VERDE.painel, boxShadow: `inset 0 0 0 3px ${VERDE.borda}` }}
        >
          {config.frames.map(([w, h], index) => {
            const handlers = drag.bind(String(index), disabled)
            const brilho = marks.has(`moldura-${w}-${h}`)
            const on = sel === index
            return (
              <button
                key={`${w}x${h}`}
                type="button"
                aria-label={`Moldura de ${w} por ${h}. Arraste até a figura, ou toque nela e depois na figura.`}
                aria-pressed={on}
                disabled={disabled}
                {...handlers}
                onPointerDown={(event: ReactPointerEvent<HTMLButtonElement>) => {
                  const box = event.currentTarget.getBoundingClientRect()
                  grab.current = {
                    x: Math.min(
                      w - 1,
                      Math.max(0, Math.floor(((event.clientX - box.left) / (box.width || 1)) * w)),
                    ),
                    y: Math.min(
                      h - 1,
                      Math.max(0, Math.floor(((event.clientY - box.top) / (box.height || 1)) * h)),
                    ),
                  }
                  handlers.onPointerDown(event)
                }}
                onClick={drag.tap(() => {
                  grab.current = { x: 0, y: 0 }
                  setSel(on ? null : index)
                  if (!on) onSay('Agora toque na figura, onde a moldura vai.')
                })}
                className={cn(
                  'relative shrink-0 touch-none bg-transparent',
                  brilho && 'animate-pulse',
                  drag.dragging === String(index) && 'z-30',
                )}
                style={{ width: w * C, height: h * C, ...handlers.style }}
              >
                <span
                  className="absolute inset-0 box-border rounded-[14px]"
                  style={{
                    border: `10px solid ${COR_MOLDURA[Math.max(w, h)] ?? '#1b5cf3'}`,
                    background: 'rgba(255,255,255,.22)',
                    boxShadow: on
                      ? '0 0 0 8px #ffc02e'
                      : brilho
                        ? '0 0 0 8px #ffe7a3'
                        : '0 5px 0 rgba(15,26,51,.15)',
                  }}
                />
                <span
                  className="absolute -top-1.5 left-1/2 flex h-[22px] w-11 -translate-x-1/2 items-center justify-center gap-[5px] rounded-[11px]"
                  style={{ background: COR_MOLDURA[Math.max(w, h)] ?? '#1b5cf3' }}
                >
                  <span className="size-1.5 rounded-full bg-white" />
                  <span className="size-1.5 rounded-full bg-white" />
                  <span className="size-1.5 rounded-full bg-white" />
                </span>
              </button>
            )
          })}
        </div>
      </div>
      {/* A fileira de achados e o “Achei todos”. */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-[26px] px-4 py-2"
        style={{ background: VERDE.faixa, boxShadow: `inset 0 0 0 3px ${VERDE.borda}` }}
      >
        <ol aria-label="Achados" className="flex min-h-24 flex-wrap items-center gap-3">
          <li aria-hidden="true" className="flex">
            <Lupa />
          </li>
          {found.map((rect, index) => {
            const m = 24
            const l0 = (104 - cols * m) / 2
            const t0 = (88 - rows * m) / 2
            return (
              <Achado
                key={chave(rect)}
                width={104}
                height={88}
                cor={corDe(index)}
                ativo={index === mostrar}
                treme={repetido === index || marks.has(`achado-${index}`)}
                label={`Achado ${index + 1}: moldura de ${rect.w} por ${rect.h}`}
              >
                {Array.from({ length: rows * cols }, (_, cell) => {
                  const x = cell % cols
                  const y = Math.floor(cell / cols)
                  const dentro =
                    x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h
                  return (
                    <span
                      key={`${x},${y}`}
                      className="absolute box-border"
                      style={{
                        left: l0 + x * m,
                        top: t0 + y * m,
                        width: m,
                        height: m,
                        background: dentro ? corDe(index) : '#fff',
                        border: `2px solid ${TINTA}`,
                      }}
                    />
                  )
                })}
              </Achado>
            )
          })}
          {mode === 'still' ? null : <VagaAchado width={104} height={88} />}
        </ol>
        {mode === 'still' ? null : (
          <BotaoAchei
            disabled={disabled}
            texto={fileira ? 'Achei todas' : 'Achei todos'}
            onClick={acheiTodos}
          />
        )}
      </div>
    </div>
  )
}

/** O nome da moldura na dica: pequena, média, grande ou “de dois”. */
function nomeDaMoldura(
  frames: readonly (readonly [number, number])[],
  fileira: boolean,
  w: number,
): string {
  if (fileira) return `a moldura de ${palavra(w)}`
  const sizes = [...new Set(frames.map(([fw]) => fw))].sort((a, b) => a - b)
  const index = sizes.indexOf(w)
  if (sizes.length === 1) return 'a moldura'
  if (index === 0) return 'a moldura pequena'
  if (index === sizes.length - 1) return 'a moldura grande'
  return 'a moldura média'
}
