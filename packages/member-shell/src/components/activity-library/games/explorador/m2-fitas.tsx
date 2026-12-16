'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import { EXPLORADOR_FITA_MESA } from '@sistemazero/core/activity-games/explorador/m2'
import {
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  useContext,
  useRef,
  useState,
} from 'react'
import { cn } from '../../../../lib/cn'
import { FaiscaEscala } from '../faisca-game-kit'
import { BALOO, Botao, Cartas, NUNITO, Pergunta, TINTA, useDepois, VERDE } from './m2-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * E05 · A fita e a régua (protótipo `E05-FitaRegua`).
 * - Objeto: duas fitas soltas na mesa; a rosa começa mais longe da parede e parece maior. A criança
 *   arrasta cada fita (ou aperta Encostar na parede), mede com clipes e toca na mais comprida.
 * - Desenho e brinquedo do cartão: a régua de 0 a 12 com a fita (ou o lápis) em cima, fora do zero;
 *   arrastar leva o objeto pela régua (ou Arrastar para o zero); a carta escolhe a medida.
 */

const CORES = {
  rosa: { cor: '#f8b4cf', borda: '#e07aa6', texto: '#c8246f', nome: 'rosa' },
  azul: { cor: '#bcd3ff', borda: '#1b5cf3', texto: '#1343b8', nome: 'azul' },
} as const

/** Um clipe de papel (o do canvas). */
export function Clipe({
  className,
  style,
}: Readonly<{ className?: string; style?: CSSProperties }>) {
  return (
    <svg
      viewBox="0 0 70 34"
      aria-hidden="true"
      className={className}
      style={style}
      preserveAspectRatio="xMidYMid meet"
    >
      <path
        d="M8 9 H56 A8 8 0 0 1 56 25 H14 A5 5 0 0 1 14 15 H52"
        stroke="#46536e"
        strokeWidth="3.4"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * Arrastar na horizontal, em unidades da faixa (clipes ou centímetros): o dedo anda e a peça
 * acompanha; ao soltar, a peça vai para a unidade mais perto. Tocar sem arrastar é outro gesto.
 */
function useArrastoX(onSolta: (id: number, unidades: number) => void) {
  const escala = useContext(FaiscaEscala)
  const [arrasto, setArrasto] = useState<{ id: number; dx: number } | null>(null)
  const origem = useRef<{ id: number; x: number; unidade: number; moved: boolean } | null>(null)
  const suprime = useRef(false)
  function bind(id: number, unidade: () => number, disabled: boolean) {
    return {
      onPointerDown(event: ReactPointerEvent<HTMLElement>) {
        if (disabled || event.button !== 0) return
        origem.current = { id, x: event.clientX, unidade: unidade(), moved: false }
        event.currentTarget.setPointerCapture?.(event.pointerId)
      },
      onPointerMove(event: ReactPointerEvent<HTMLElement>) {
        const o = origem.current
        if (!o) return
        const dx = (event.clientX - o.x) / escala
        if (!o.moved && Math.abs(dx) < 8) return
        o.moved = true
        setArrasto({ id, dx })
      },
      onPointerUp(event: ReactPointerEvent<HTMLElement>) {
        const o = origem.current
        origem.current = null
        setArrasto(null)
        if (!o?.moved || o.unidade <= 0) return
        suprime.current = true
        setTimeout(() => {
          suprime.current = false
        }, 0)
        onSolta(id, (event.clientX - o.x) / escala / o.unidade)
      },
      onPointerCancel() {
        origem.current = null
        setArrasto(null)
      },
    }
  }
  /** O clique que o navegador manda depois de um arraste não conta como toque. */
  const toque = (action: () => void) => () => {
    if (!suprime.current) action()
  }
  return { bind, toque, arrasto }
}

export function FitasJogo(props: ExploradorGameProps<'fitas'>) {
  return props.config.ribbons ? <Fitas {...props} /> : <Regua {...props} />
}

// ── Objeto: as duas fitas e a parede ──

function Fitas({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'fitas'>) {
  // O erro mostra o porquê na mesa: as fitas deslizam para a parede, com os clipes. Sem mexer na
  // jogada (o aviso fica na tela); o próximo toque já parte delas na parede.
  const naParede = marks.has('parede')
  const base = naParede ? { ...play, at: play.at.map(() => 0), clips: true } : play
  const ribbons = config.ribbons ?? []
  const faixa = useRef<HTMLDivElement>(null)
  /** A mesa tem 12 clipes e mais 2 de folga para o “9 clipes” no fim da fita. */
  const TOTAL = EXPLORADOR_FITA_MESA + 2
  const unidade = () => (faixa.current?.offsetWidth ?? 0) / TOTAL
  const pct = (n: number) => `${(n / TOTAL) * 100}%`
  const { bind, toque, arrasto } = useArrastoX((id, unidades) => {
    const fita = ribbons[id]
    if (!fita) return
    let x = Math.round((base.at[id] ?? 0) + unidades)
    x = Math.max(0, Math.min(EXPLORADOR_FITA_MESA - fita.length, x))
    const at = base.at.map((value, index) => (index === id ? x : value))
    onPlay({ ...base, at })
  })
  const errada = base.pick !== null && marks.has(`fita-${base.pick}`) ? base.pick : null

  function encostar() {
    onPlay({ ...base, at: base.at.map(() => 0) })
    onSay('As duas encostadas na parede!')
  }
  function medir() {
    onPlay({ ...base, clips: true })
    onSay(
      ribbons.map((fita) => `A ${CORES[fita.color].nome} mede ${fita.length} clipes.`).join(' '),
    )
  }

  return (
    <div className="@container flex w-full flex-col gap-6 py-1">
      <Pergunta className="px-1">Qual fita é mais comprida? Toque nela.</Pergunta>
      <div className="flex items-stretch gap-3 @min-[40rem]:gap-5">
        <div className="flex shrink-0 flex-col items-center gap-1">
          <div
            aria-hidden="true"
            className="w-6 flex-1 rounded-lg @min-[40rem]:w-8"
            style={{
              background: '#c9a978',
              boxShadow: 'inset 0 0 0 3px #7a5a2b',
              backgroundImage:
                'repeating-linear-gradient(0deg, transparent 0 28px, #7a5a2b 28px 31px)',
            }}
          />
          <span
            className="text-[15px] font-black @min-[40rem]:text-lg"
            style={{ color: '#7a5a2b' }}
          >
            parede
          </span>
        </div>
        <div ref={faixa} className="relative h-[236px] min-w-0 flex-1">
          {ribbons.map((fita, index) => {
            const cor = CORES[fita.color]
            const arrastando = arrasto?.id === index
            const x = base.at[index] ?? fita.start
            const ruim = errada === index
            return (
              <div key={fita.color}>
                <button
                  type="button"
                  aria-label={`Fita ${cor.nome}. Toque para escolher, arraste para mover.`}
                  aria-pressed={base.pick === index}
                  disabled={disabled}
                  {...bind(index, unidade, disabled)}
                  onClick={toque(() => onDecide?.({ ...base, pick: index }))}
                  className={cn(
                    'absolute flex h-[72px] touch-none items-center rounded-xl',
                    !arrastando && 'transition-[left] duration-500',
                    ruim && 'fg-wrong',
                  )}
                  style={{
                    left: pct(x),
                    width: pct(fita.length),
                    top: 16 + index * 122,
                    background: cor.cor,
                    boxShadow: `inset 0 0 0 4px ${cor.borda}, ${ruim ? '0 0 0 4px #cf3f36' : base.pick === index ? `0 0 0 4px ${VERDE.main}` : '0 5px 0 rgba(15,26,51,.15)'}`,
                    transform: arrastando ? `translateX(${arrasto.dx}px)` : undefined,
                    zIndex: arrastando ? 30 : 10,
                    cursor: 'grab',
                  }}
                >
                  {base.clips
                    ? Array.from({ length: fita.length }, (_, clip) => (
                        <Clipe
                          // biome-ignore lint/suspicious/noArrayIndexKey: clipes iguais, em fila
                          key={clip}
                          className="pointer-events-none h-[34px] min-w-0 flex-1 px-[3%]"
                        />
                      ))
                    : null}
                </button>
                <span
                  aria-hidden={!base.clips}
                  className={cn(
                    'sz-display pointer-events-none absolute pl-2 text-[22px] leading-none font-extrabold whitespace-nowrap @min-[40rem]:text-[28px]',
                    !arrastando && 'transition-[left] duration-500',
                  )}
                  style={{
                    left: pct(x + fita.length),
                    top: 16 + index * 122 + 22,
                    color: cor.texto,
                    transform: arrastando ? `translateX(${arrasto.dx}px)` : undefined,
                  }}
                >
                  {base.clips ? (
                    <>
                      {fita.length}
                      <span className="hidden @min-[36rem]:inline"> clipes</span>
                    </>
                  ) : null}
                </span>
              </div>
            )
          })}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-4 @min-[40rem]:justify-start @min-[40rem]:pl-14">
        <Botao
          tom="contorno"
          label="Encostar na parede"
          disabled={disabled}
          onClick={encostar}
          className="min-h-[76px] px-6 text-[24px] @min-[40rem]:text-[28px]"
        >
          Encostar na parede
        </Botao>
        <Botao
          tom="verde"
          label="Medir com clipes"
          disabled={disabled}
          onClick={medir}
          className="min-h-[76px] px-6 text-[24px] @min-[40rem]:text-[28px]"
        >
          <span className="grid h-10 w-14 place-items-center rounded-[10px] bg-white">
            <Clipe className="h-6 w-12" />
          </span>
          Medir com clipes
        </Botao>
      </div>
    </div>
  )
}

// ── Desenho e brinquedo: a régua ──

/** A ponta do lápis, a borracha e o corpo (o lápis do canvas). */
function Lapis() {
  return (
    <span className="flex h-full w-full items-stretch">
      <span
        className="w-[22px] shrink-0 rounded-l-[4px]"
        style={{ background: '#f368a6', boxShadow: `inset 0 0 0 4px ${TINTA}` }}
      />
      <span
        className="-ml-1 min-w-0 flex-1"
        style={{ background: '#ffc02e', boxShadow: `inset 0 0 0 4px ${TINTA}` }}
      />
      <svg
        viewBox="0 0 56 48"
        className="-ml-1 h-full w-[52px] shrink-0"
        aria-hidden="true"
        preserveAspectRatio="none"
      >
        <path
          d="M2 2 L54 24 L2 46 Z"
          fill="#f2c9a0"
          stroke={TINTA}
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path d="M38 17 L54 24 L38 31 Z" fill={TINTA} />
      </svg>
    </span>
  )
}

function Regua({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'fitas'>) {
  const ruler = config.ruler ?? { size: 12, object: 'fita' as const, from: 0, to: 1 }
  const L = ruler.to - ruler.from
  const lapis = ruler.object === 'lapis'
  const objeto = lapis ? 'o lápis' : 'a fita'
  const toy = mode === 'toy'
  const still = mode === 'still'
  const faixa = useRef<HTMLDivElement>(null)
  const { depois } = useDepois()
  const [errada, setErrada] = useState<number | null>(null)
  const [vaosLocal, setVaosLocal] = useState(false)
  const ini = play.at[0] ?? ruler.from
  const pct = (n: number) => `${(n / ruler.size) * 100}%`
  const unidade = () => (faixa.current?.offsetWidth ?? 0) / ruler.size
  const { bind, toque, arrasto } = useArrastoX((_, unidades) => mover(Math.round(ini + unidades)))
  const vaos = (marks.has('vaos') || vaosLocal) && !arrasto
  const certa = toy && play.answer === L

  function mover(to: number) {
    const x = Math.max(0, Math.min(ruler.size - L, to))
    setErrada(null)
    setVaosLocal(false)
    if (x !== ini) onPlay({ ...play, at: [x], answer: toy ? play.answer : null })
  }
  function aoZero() {
    mover(0)
    depois(() => onSay('No zero! Agora veja onde a ponta chega.'), 300)
  }
  function escolher(n: number) {
    if (!toy) {
      onDecide?.({ ...play, answer: n })
      return
    }
    // No brinquedo do cartão nada confere: o próprio brinquedo mostra (como no canvas).
    onPlay({ ...play, answer: n })
    if (n === L) {
      setErrada(null)
      onSay(`Do zero, a ponta chega no ${L}! Volte ao cartão e escolha.`)
      return
    }
    setErrada(n)
    setVaosLocal(true)
    onSay(`Conte os espaços embaixo ${lapis ? 'do lápis' : 'da fita'}. Eles mostram a medida.`)
  }

  const dx = arrasto ? arrasto.dx : 0
  const fim = ini + L
  return (
    <div className="@container flex w-full flex-col gap-4 py-1">
      <Pergunta className="px-1">{lapis ? 'Quanto mede o lápis?' : 'Quanto mede a fita?'}</Pergunta>
      <div className="px-4 @min-[40rem]:px-10">
        <div ref={faixa} className="relative h-[230px]">
          {/* O objeto em cima da régua (arrasta pela régua). */}
          <button
            type="button"
            aria-label={`${lapis ? 'Lápis' : 'Fita'} do ${ini} ao ${fim}. Arraste pela régua.`}
            disabled={disabled}
            {...bind(0, unidade, disabled || still)}
            onClick={toque(() =>
              onSay(`Arraste ${objeto} pela régua. Ou toque em Arrastar para o zero.`),
            )}
            className={cn(
              'absolute top-[10px] h-[56px] touch-none p-0',
              !arrasto && 'transition-[left] duration-500',
            )}
            style={{
              left: pct(ini),
              width: pct(L),
              transform: arrasto ? `translateX(${dx}px)` : undefined,
              zIndex: 20,
              cursor: 'grab',
            }}
          >
            {lapis ? (
              <Lapis />
            ) : (
              <span
                className="block h-full w-full rounded-md"
                style={{ background: '#f8b4cf', boxShadow: 'inset 0 0 0 4px #e07aa6' }}
              />
            )}
          </button>
          {/* As linhas tracejadas do começo e do fim do objeto até a régua. */}
          {arrasto
            ? null
            : [ini, fim].map((value) => (
                <span
                  key={value}
                  aria-hidden="true"
                  className="absolute top-[66px] h-[52px] border-l-4 border-dashed transition-[left] duration-500"
                  style={{ left: pct(value), marginLeft: -2, borderColor: TINTA }}
                />
              ))}
          {/* Os espaços contados (o porquê do erro). */}
          {vaos
            ? Array.from({ length: L }, (_, j) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: os espaços, em ordem
                  key={j}
                  aria-hidden="true"
                  className="fg-pop sz-display absolute top-[80px] grid h-[30px] place-items-center rounded-lg text-[20px] font-extrabold text-white"
                  style={{
                    left: pct(ini + j),
                    width: pct(1),
                    background: '#0f9a55',
                    boxShadow: '0 0 0 2px #fff',
                    animationDelay: `${j * 0.12}s`,
                  }}
                >
                  {j + 1}
                </span>
              ))
            : null}
          {/* A régua amarela: marcas de cm e de meio cm, os números embaixo. */}
          <div
            aria-hidden="true"
            className="absolute top-[118px] -right-7 -left-7 h-[96px] rounded-[10px] @min-[40rem]:-right-10"
            style={{ background: '#ffd666', boxShadow: 'inset 0 0 0 4px #b98100' }}
          />
          {Array.from({ length: ruler.size * 2 + 1 }, (_, k) => {
            const meia = k % 2 === 1
            return (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: as marcas da régua são fixas
                key={k}
                aria-hidden="true"
                className="absolute top-[118px] w-[4px] rounded-b"
                style={{
                  left: pct(k / 2),
                  marginLeft: meia ? -1.25 : -2,
                  width: meia ? 2.5 : 4,
                  height: meia ? 20 : 36,
                  background: TINTA,
                }}
              />
            )
          })}
          {Array.from({ length: ruler.size + 1 }, (_, k) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: as marcas da régua são fixas
              key={k}
              aria-hidden="true"
              className="sz-display absolute top-[160px] grid h-[46px] w-[46px] -translate-x-1/2 place-items-center rounded-full text-[20px] font-extrabold @min-[40rem]:text-[30px]"
              style={{
                left: pct(k),
                color: TINTA,
                boxShadow: !arrasto && ini === 0 && k === fim ? '0 0 0 5px #0f9a55' : undefined,
              }}
            >
              {k}
            </span>
          ))}
          <span
            aria-hidden="true"
            className="absolute top-[126px] -right-7 text-[13px] font-black @min-[40rem]:-right-[36px] @min-[40rem]:text-[16px]"
            style={{ color: '#7a5a2b' }}
          >
            cm
          </span>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-4">
        {still ? null : (
          <Botao
            tom="contorno"
            label="Arrastar para o zero"
            disabled={disabled}
            onClick={aoZero}
            className="min-h-[84px] px-5 text-[24px]"
          >
            Arrastar para o zero
          </Botao>
        )}
        {still ? null : (
          <Cartas
            options={config.options ?? []}
            value={play.answer}
            disabled={disabled}
            marks={marks}
            passou={certa}
            errada={errada}
            onPick={escolher}
          />
        )}
      </div>
    </div>
  )
}

/** A figura do cartão (R3): a régua com o lápis parado, fora do zero, e a pergunta. */
export function FitasCartao({ config }: Readonly<{ config: FaiscaGameConfigOf<'fitas'> }>) {
  const ruler = config.ruler
  if (!ruler) return null
  const X0 = 72
  const CM = 80
  const Y = 150
  const xa = X0 + ruler.from * CM
  const xb = X0 + ruler.to * CM
  const objeto = ruler.object === 'lapis' ? 'O lápis' : 'A fita'
  return (
    <svg
      role="img"
      aria-label={`Uma régua de 0 a ${ruler.size} centímetros. ${objeto} começa no ${ruler.from} e termina no ${ruler.to}.`}
      viewBox="0 0 1104 262"
      className="h-auto w-full"
    >
      <rect x="0" y="0" width="1104" height="262" rx="22" fill="#f2f8f4" />
      <text
        x="552"
        y="42"
        textAnchor="middle"
        fontFamily={NUNITO}
        fontWeight="900"
        fontSize="28"
        fill={TINTA}
      >
        {`${objeto} começa no ${ruler.from} e termina no ${ruler.to}. Quanto mede?`}
      </text>
      <ReguaSvg x0={X0} y={Y} cm={CM} n={ruler.size} />
      {ruler.object === 'lapis' ? (
        <>
          <path
            d={`M${xa} 92 L${xb - 60} 92 L${xb - 60} 136 L${xa} 136 Z`}
            fill="#ffc02e"
            stroke={TINTA}
            strokeWidth="4"
          />
          <path
            d={`M${xa} 92 L${xa + 26} 92 L${xa + 26} 136 L${xa} 136 Z`}
            fill="#f368a6"
            stroke={TINTA}
            strokeWidth="4"
          />
          <path
            d={`M${xb - 60} 92 L${xb} 114 L${xb - 60} 136 Z`}
            fill="#f2c9a0"
            stroke={TINTA}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path d={`M${xb - 18} 107 L${xb} 114 L${xb - 18} 121 Z`} fill={TINTA} />
          <path
            d={`M${xa} 138 L${xa} 150 M${xb} 116 L${xb} 150`}
            stroke={TINTA}
            strokeWidth="3"
            strokeDasharray="5 5"
          />
        </>
      ) : (
        <>
          <rect
            x={xa}
            y="92"
            width={xb - xa}
            height="44"
            rx="6"
            fill="#f8b4cf"
            stroke="#e07aa6"
            strokeWidth="4"
          />
          <path
            d={`M${xa} 138 L${xa} 150 M${xb} 138 L${xb} 150`}
            stroke={TINTA}
            strokeWidth="3"
            strokeDasharray="5 5"
          />
        </>
      )}
    </svg>
  )
}

/** A régua amarela em SVG (a do canvas: marcas de cm e de meio cm e os números). */
function ReguaSvg({ x0, y, cm, n }: Readonly<{ x0: number; y: number; cm: number; n: number }>) {
  const marcas = Array.from(
    { length: n + 1 },
    (_, k) => `M${x0 + k * cm} ${y} L${x0 + k * cm} ${y + 36}`,
  ).join(' ')
  const meias = Array.from(
    { length: n },
    (_, k) => `M${x0 + k * cm + cm / 2} ${y} L${x0 + k * cm + cm / 2} ${y + 20}`,
  ).join(' ')
  return (
    <>
      <rect
        x={x0 - 36}
        y={y}
        width={n * cm + 72}
        height="94"
        rx="10"
        fill="#ffd666"
        stroke="#b98100"
        strokeWidth="4"
      />
      <path d={marcas} stroke={TINTA} strokeWidth="4" strokeLinecap="round" />
      <path d={meias} stroke={TINTA} strokeWidth="2.5" strokeLinecap="round" />
      {Array.from({ length: n + 1 }, (_, k) => (
        <text
          // biome-ignore lint/suspicious/noArrayIndexKey: as marcas da régua são fixas
          key={k}
          x={x0 + k * cm}
          y={y + 76}
          textAnchor="middle"
          fontFamily={BALOO}
          fontWeight="800"
          fontSize="32"
          fill={TINTA}
        >
          {k}
        </text>
      ))}
      <text
        x={x0 + n * cm + 22}
        y={y + 76}
        fontFamily={NUNITO}
        fontWeight="900"
        fontSize="18"
        fill="#7a5a2b"
      >
        cm
      </text>
    </>
  )
}
