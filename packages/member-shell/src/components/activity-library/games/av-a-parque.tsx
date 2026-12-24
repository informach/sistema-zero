'use client'

import { faiscaMinimumSeats } from '@sistemazero/core/activity-games'
import { useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { Cena, CeuDoParque, COR } from './av-a-pecas'
import { type FaiscaAvGameProps, PEDIR_VEREDITO, PlacaDoZappy, placaAberta } from './faisca-av-kit'
import { useFaiscaDrag } from './faisca-game-kit'

/**
 * Jogo 01 · Ninguém fica de fora (protótipo `V01-Carrinhos`): a montanha-russa (o mínimo de
 * carrinhos; o cartão de dez crianças) e as duas filas (o Zappy errou? Ligue os pares).
 */

export const ROUPAS = ['#ff8a3d', '#0f9a55', '#f368a6', '#6d3bf5', '#ffc02e', '#1b5cf3', '#e0567a']
export const CABELOS = ['#3b2414', '#0f1a33', '#8a5a2b', '#c0582b']

/** A criança do canvas (56 × 72): cabeça, cabelo e o corpo colorido. */
export function Crianca({
  index,
  width = 56,
  height = 72,
}: Readonly<{ index: number; width?: number; height?: number }>) {
  const roupa = ROUPAS[index % ROUPAS.length]
  const cabelo = CABELOS[index % CABELOS.length]
  return (
    <svg width={width} height={height} viewBox="0 0 56 72" aria-hidden="true">
      <circle cx="28" cy="18" r="14" fill="#f2c9a0" stroke="#0f1a33" strokeWidth="3" />
      <path d="M14 14 q14 -16 28 0" fill={cabelo} stroke="#0f1a33" strokeWidth="3" />
      <rect
        x="10"
        y="34"
        width="36"
        height="34"
        rx="14"
        fill={roupa}
        stroke="#0f1a33"
        strokeWidth="3"
      />
    </svg>
  )
}

/** O botão da criança (64 × 80): escolhida (amarelo), com par (azul) ou solta. */
function estiloCrianca(escolhida: boolean, comPar: boolean, errada: boolean) {
  return {
    width: 64,
    height: 80,
    padding: 4,
    borderRadius: 18,
    background: escolhida ? '#fff3c4' : comPar ? '#e2ebff' : 'transparent',
    boxShadow: errada
      ? `0 0 0 4px ${COR.vermelho}`
      : escolhida
        ? '0 0 0 4px #e8a317'
        : comPar
          ? `0 0 0 3px ${COR.azul}`
          : 'none',
  } as const
}

// ── Montanha-russa: sente todos com o menor número de carrinhos ─────────────────────────

export function CarrinhosView({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: FaiscaAvGameProps<'ninhos'>) {
  const [picked, setPicked] = useState<number | null>(null)
  const cap = config.perNest ?? 1
  const largura = cap === 3 ? 196 : 12 + cap * 62
  const noCarro = (car: number) => play.nestOf.flatMap((value, kid) => (value === car ? [kid] : []))
  const esperando = play.nestOf.flatMap((value, kid) => (value === null ? [kid] : []))

  /** No brinquedo do cartão ninguém confere: o Zappy fala o que o canvas falava. */
  const mudar = (nestOf: (number | null)[]) => {
    onPlay({ ...play, nestOf })
    if (mode !== 'toy' || nestOf.some((value) => value === null)) return
    const usados = new Set(nestOf).size
    onSay(
      usados > faiscaMinimumSeats(config)
        ? 'Todos sentados! Mas dá com menos carrinhos. Junte quem ficou com lugar vazio.'
        : 'Todo mundo sentado! Conte os carros usados e escolha no cartão.',
    )
  }
  const sentar = (kid: number, car: number) => {
    setPicked(null)
    if (play.nestOf[kid] === car) return
    if (noCarro(car).length >= cap) {
      onSay('Esse carrinho está cheio! Use outro.')
      if (play.nestOf[kid] !== null) mudar(play.nestOf.map((v, i) => (i === kid ? null : v)))
      return
    }
    mudar(play.nestOf.map((v, i) => (i === kid ? car : v)))
  }
  const descer = (kid: number) => {
    setPicked(null)
    mudar(play.nestOf.map((v, i) => (i === kid ? null : v)))
  }
  const drag = useFaiscaDrag(
    (item, target) => {
      const kid = Number(item)
      if (target.startsWith('carro-')) sentar(kid, Number(target.slice(6)))
      else if (target === 'chao' && play.nestOf[kid] !== null) descer(kid)
    },
    { pode: (kid, alvo) => alvo.startsWith('carro-') || play.nestOf[Number(kid)] !== null },
  )

  /** A criança e o toque dela: no chão, 92 × 92 (o vão entre elas conta); no carro, o lugar todo. */
  const crianca = (kid: number, toque: Readonly<{ width: number; height: number }>) => {
    const car = play.nestOf[kid] ?? null
    const escolhida = picked === kid
    const bind = drag.bind(String(kid), disabled)
    return (
      <button
        key={kid}
        type="button"
        disabled={disabled}
        aria-pressed={escolhida}
        aria-label={`Criança ${kid + 1}, ${car === null ? 'esperando' : `no carrinho ${car + 1}`}${escolhida ? ', escolhida' : ''}`}
        {...bind}
        onClick={drag.tap(() => {
          if (car !== null && picked === null) {
            descer(kid)
            return
          }
          setPicked(escolhida ? null : kid)
        })}
        className="fg-pop flex touch-none items-end justify-center disabled:cursor-default [&>svg]:shrink-0"
        style={{
          ...estiloCrianca(escolhida, false, false),
          ...toque,
          ...bind.style,
          transform:
            drag.dragging === String(kid) ? `${bind.style?.transform} scale(1.12)` : undefined,
        }}
      >
        <Crianca index={kid} />
      </button>
    )
  }

  return (
    <Cena
      cor="#f3f8ff"
      className="@container/carros flex min-h-[452px] flex-col items-center justify-between gap-6 px-4 pt-4 pb-4"
      fundo={
        <>
          <CeuDoParque chao={122} />
          <svg
            width="100%"
            height="300"
            viewBox="0 0 1152 300"
            preserveAspectRatio="none"
            style={{ position: 'absolute', left: 0, top: 0 }}
          >
            <path
              d="M0 236 C 160 120, 300 120, 420 200 S 700 300, 860 180 S 1060 120, 1152 170"
              stroke="#f368a6"
              strokeWidth="10"
              fill="none"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </>
      }
    >
      <div
        className="mt-10 flex flex-wrap justify-center gap-y-14 @max-[700px]/carros:mt-0 @max-[700px]/carros:gap-y-3"
        role="group"
        aria-label="Carrinhos"
      >
        {Array.from({ length: config.nests }, (_, car) => {
          const dentro = noCarro(car)
          const k = dentro.length
          const errado = marks.has(`ninho-${car}`)
          const brilha = picked !== null && k < cap && !disabled
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: o número é a identidade do carrinho
            <div key={car} className="relative px-[14px] pt-[44px]">
              <button
                type="button"
                data-fg-drop={`carro-${car}`}
                disabled={disabled}
                aria-label={`Carrinho ${car + 1}: ${k} de ${cap} lugares`}
                onClick={() =>
                  picked !== null ? sentar(picked, car) : onSay('Toque numa criança primeiro.')
                }
                className={cn('relative block disabled:cursor-default', errado && 'fg-wrong')}
                style={{ width: largura, height: 96 }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 14,
                    width: largura,
                    height: 70,
                    borderRadius: '18px 18px 28px 28px',
                    background: k ? COR.azul : COR.azulClaro,
                    boxShadow: `0 0 0 3px ${errado ? COR.vermelho : COR.tinta}${
                      brilha ? ', 0 0 0 9px #ffe7a3' : errado ? `, 0 0 0 8px #fbd0cc` : ''
                    }`,
                  }}
                />
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 14,
                    bottom: -8,
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: COR.tinta,
                  }}
                />
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    right: 14,
                    bottom: -8,
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: COR.tinta,
                  }}
                />
                <span
                  aria-hidden="true"
                  style={{ position: 'absolute', left: 10, top: 26, display: 'flex', gap: 8 }}
                >
                  {Array.from({ length: cap }, (_, seat) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: lugares iguais
                      key={seat}
                      style={{
                        width: 54,
                        height: 40,
                        borderRadius: 12,
                        boxSizing: 'border-box',
                        background: seat < k ? 'rgba(255,255,255,.25)' : '#fff',
                        border: `3px dashed ${seat < k ? 'transparent' : COR.tinta}`,
                      }}
                    />
                  ))}
                </span>
              </button>
              {dentro.map((kid, seat) => (
                <span
                  key={kid}
                  style={{
                    position: 'absolute',
                    // O toque de cada lugar vai até a borda do carrinho (os 14 px de cada lado).
                    left: (seat * (largura + 28)) / cap,
                    top: 0,
                    zIndex: 2,
                  }}
                >
                  {crianca(kid, { width: (largura + 28) / cap, height: 86 })}
                </span>
              ))}
              {/* O trilho embaixo dos carrinhos (encosta no do vizinho). */}
              <span
                aria-hidden="true"
                style={{
                  display: 'block',
                  height: 16,
                  margin: '14px -14px 0',
                  background: '#8a5a2b',
                }}
              />
            </div>
          )
        })}
      </div>
      <div
        data-fg-drop="chao"
        role="group"
        aria-label={`Esperando: ${esperando.length} crianças`}
        className="flex min-h-[92px] w-full flex-wrap items-end justify-center gap-y-1"
      >
        {esperando.map((kid) => crianca(kid, { width: 92, height: 92 }))}
      </div>
    </Cena>
  )
}

// ── Duas filas: o Zappy errou? Ligue cada criança de cima com uma de baixo ──────────────

/** As linhas dos pares, ligando o pé de cima à cabeça de baixo (medidas no desenho, sem a escala). */
type Linha = Readonly<{ key: string; x1: number; y1: number; x2: number; y2: number }>

/**
 * Mede onde ficou cada criança (as filas são montadas pelo CSS, que muda no celular) e devolve as
 * linhas dos pares. Mede de novo a cada mudança e quando o campo muda de tamanho.
 */
function useLinhasDosPares(pairs: readonly (readonly [number, number])[]) {
  const ref = useRef<HTMLDivElement>(null)
  const [linhas, setLinhas] = useState<readonly Linha[]>([])
  useLayoutEffect(() => {
    const campo = ref.current
    if (!campo) return
    const medir = () => {
      const caixa = campo.getBoundingClientRect()
      const escala = campo.offsetWidth ? caixa.width / campo.offsetWidth : 1
      if (!escala) return
      const ponto = (lado: 'cima' | 'baixo', i: number) => {
        const el = campo.querySelector<HTMLElement>(`[data-fila="${lado}-${i}"]`)
        if (!el) return null
        const r = el.getBoundingClientRect()
        return {
          x: (r.left + r.width / 2 - caixa.left) / escala,
          y: ((lado === 'cima' ? r.bottom - 4 : r.top + 4) - caixa.top) / escala,
        }
      }
      const novas: Linha[] = []
      for (const [a, b] of pairs) {
        const p1 = ponto('cima', a)
        const p2 = ponto('baixo', b)
        if (p1 && p2) novas.push({ key: `${a}-${b}`, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y })
      }
      const iguais = (x: readonly Linha[]) =>
        x.length === novas.length &&
        x.every((l, i) => {
          const n = novas[i]
          return (
            n &&
            l.key === n.key &&
            Math.abs(l.x1 - n.x1) < 0.5 &&
            Math.abs(l.x2 - n.x2) < 0.5 &&
            Math.abs(l.y1 - n.y1) < 0.5 &&
            Math.abs(l.y2 - n.y2) < 0.5
          )
        })
      setLinhas((antes) => (iguais(antes) ? antes : novas))
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(medir)
    observador.observe(campo)
    return () => observador.disconnect()
  }, [pairs])
  return { ref, linhas }
}

export function FilasView({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
  round,
}: FaiscaAvGameProps<'filas'>) {
  const [sel, setSel] = useState<{ lado: 'cima' | 'baixo'; i: number } | null>(null)
  const espera = placaAberta(config, round)
  const campo = useLinhasDosPares(play.pairs)
  const parDe = (lado: 'cima' | 'baixo', i: number) =>
    play.pairs.findIndex(([a, b]) => (lado === 'cima' ? a : b) === i)

  const tocar = (lado: 'cima' | 'baixo', i: number) => {
    if (espera) {
      onSay(PEDIR_VEREDITO)
      return
    }
    const ja = parDe(lado, i)
    if (ja >= 0) {
      setSel(null)
      onPlay({ ...play, pairs: play.pairs.filter((_, index) => index !== ja) })
      return
    }
    if (!sel || (sel.lado === lado && sel.i === i)) {
      setSel(sel ? null : { lado, i })
      return
    }
    if (sel.lado === lado) {
      setSel({ lado, i })
      onSay('Um par é uma criança de CIMA com uma de BAIXO.')
      return
    }
    const par: [number, number] = lado === 'baixo' ? [sel.i, i] : [i, sel.i]
    setSel(null)
    onPlay({ ...play, pairs: [...play.pairs, par] })
  }

  const botao = (lado: 'cima' | 'baixo', i: number) => {
    const comPar = parDe(lado, i) >= 0
    const escolhida = sel?.lado === lado && sel.i === i
    const errada = marks.has(`crianca-${lado}-${i}`)
    return (
      <button
        key={`${lado}-${i}`}
        type="button"
        disabled={disabled}
        aria-pressed={escolhida}
        aria-label={`Criança ${i + 1} de ${lado}${comPar ? ', com par' : ''}${escolhida ? ', escolhida' : ''}`}
        onClick={() => tocar(lado, i)}
        data-fila={`${lado}-${i}`}
        className={cn(
          // A fila inteira precisa caber, inclusive com cinco crianças no celular.
          'relative min-w-0 disabled:cursor-default [&>svg]:size-full',
          errada && 'fg-wrong',
        )}
        style={{ ...estiloCrianca(escolhida, comPar, errada), transition: 'background .2s' }}
      >
        <Crianca index={lado === 'cima' ? i : config.top + i} />
      </button>
    )
  }

  return (
    <Cena
      cor="#f3f8ff"
      className="flex min-h-[452px] flex-col items-center gap-4 px-4 pt-3 pb-4"
      fundo={<CeuDoParque chao={132} />}
    >
      <PlacaDoZappy
        config={config}
        round={round}
        onSay={onSay}
        disabled={disabled}
        mostre="Mostre! Ligue cada criança de cima com uma de baixo."
        entaoMostre="Então mostre! Ligue cada criança de cima com uma de baixo."
        className="relative z-10 w-full max-w-[1104px]"
      />
      {/*
        As filas: a comprida espalhada na largura toda; a outra apertadinha no meio. No celular a
        apertadinha quebra em duas linhas curtas (continua bem mais curta que a espalhada), para cada
        criança ter um toque grande.
      */}
      <div
        ref={campo.ref}
        role="group"
        aria-label="Duas filas de crianças"
        className={cn(
          '@container/filas relative mt-auto w-full max-w-[840px]',
          espera && 'opacity-90',
        )}
      >
        <svg
          aria-hidden="true"
          width="100%"
          height="100%"
          className="pointer-events-none absolute inset-0 overflow-visible"
        >
          {campo.linhas.map((l) => (
            <path
              key={l.key}
              d={`M${l.x1} ${l.y1} L${l.x2} ${l.y2}`}
              stroke={COR.azul}
              strokeWidth="7"
              strokeLinecap="round"
            />
          ))}
        </svg>
        {(['cima', 'baixo'] as const).map((lado) => {
          const n = lado === 'cima' ? config.top : config.bottom
          const espalhada = (config.longer === 'top') === (lado === 'cima')
          return (
            <div
              key={lado}
              className={cn(
                'relative flex',
                espalhada
                  ? 'justify-between px-5 @max-[620px]/filas:px-0'
                  : 'mx-auto flex-wrap justify-center gap-x-[22px] gap-y-2 @max-[620px]/filas:max-w-[260px] @max-[620px]/filas:gap-x-1',
                lado === 'baixo' && 'mt-[160px] @max-[620px]/filas:mt-[84px]',
              )}
            >
              {Array.from({ length: n }, (_, i) => botao(lado, i))}
            </div>
          )
        })}
      </div>
    </Cena>
  )
}
