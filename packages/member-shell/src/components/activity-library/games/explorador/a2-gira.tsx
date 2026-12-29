'use client'

import {
  type AULA_GIRA_CORES,
  aulaGiraTriangulos,
} from '@sistemazero/core/activity-games/explorador/a2'
import { useEffect, useState } from 'react'
import { cn } from '../../../../lib/cn'
import {
  A2_BALOO,
  A2_COR,
  A2_PACE,
  A2Cartas,
  A2Certo,
  A2IconeGirar,
  A2Prancha,
  a2Maiuscula,
  a2Palavra,
  useA2Arrasto,
  useA2Depois,
} from './a2-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * A05 · A forma continua quando gira (protótipo `A05-Gira`).
 * - Momento 1: o triângulo grande. Tocar em cada lado conta 1, 2, 3 (o mesmo lado não conta de
 *   novo); depois Girar (o botão, arrastar para os lados ou tocar no triângulo) vira a ponta, e as
 *   cartas perguntam “ainda tem quantos lados?”. A carta confere; errada, os lados piscam para
 *   contar de novo (marca `recontar`).
 * - Momento 2: seis figuras soltas. Tocar em todos os triângulos, até os que viraram. A figura de
 *   quatro lados confere (o porquê) e os lados aparecem contados, 1 a 4; o círculo treme com a borda
 *   tracejada (“não tem lado reto”).
 */

type Props = ExploradorGameProps<'aula_gira'>
type Ponto = readonly [number, number]

const COR: Record<(typeof AULA_GIRA_CORES)[number], readonly [string, string]> = {
  laranja: ['#ff8a3d', '#c95f17'],
  azul: ['#1b5cf3', '#1343b8'],
  rosa: ['#f368a6', '#c8246f'],
  ciano: ['#2bb3c0', '#1a7f88'],
  roxo: ['#6d3bf5', '#4b22c9'],
  verde: ['#0f9a55', '#0a6e3c'],
}

const ladosDe = (p: readonly Ponto[]) => p.map((a, i) => [a, p[(i + 1) % p.length] ?? a] as const)
const caminho = (p: readonly Ponto[]) => `M${p.map(([x, y]) => `${x} ${y}`).join(' L')} Z`

export function GiraJogo(props: Props) {
  return props.config.momento === 1 ? <Girar {...props} /> : <Achar {...props} />
}

// ── Momento 1: contar, girar e contar de novo ──

function Girar({ config, play, disabled, marks, onPlay, onDecide, onSay }: Props) {
  const P = config.pontos ?? []
  const N = P.length
  const lados = ladosDe(P)
  const { depois } = useA2Depois()
  /** O ângulo na tela (o giro da jogada conta as voltas; o lado do arraste só muda o desenho). */
  const [angulo, setAngulo] = useState(play.giro * 90)
  const [girando, setGirando] = useState(false)
  const [repetido, setRepetido] = useState<number | null>(null)
  useEffect(() => {
    if (play.giro === 0) setAngulo(0)
  }, [play.giro])
  // A carta errada: os lados piscam e a contagem recomeça.
  const recontar = marks.has('recontar')
  const contados = recontar ? [] : play.lados
  const fase = girando
    ? 'girando'
    : play.giro === 0
      ? contados.length >= N
        ? 'girar'
        : 'contar'
      : 'quantos'
  const podeGirar = !disabled && (fase === 'girar' || fase === 'quantos')

  function girar(sentido: 1 | -1) {
    if (!podeGirar) return
    setAngulo((antes) => antes + sentido * 90)
    setGirando(true)
    onPlay({ ...play, giro: Math.min(12, play.giro + 1), lados: [], resposta: null })
    onSay('Girando...')
    depois(() => {
      setGirando(false)
      onSay('A ponta virou para outro lado. Ainda tem quantos lados?')
    }, A2_PACE.giro)
  }
  const drag = useA2Arrasto((_, dx) => {
    const dv = dx * 0.6
    if (Math.abs(dv) >= 25) girar(dv > 0 ? 1 : -1)
  })
  const vivo = drag.arrasto ? angulo + drag.arrasto.dx * 0.6 : angulo

  function contar(i: number) {
    if (disabled || fase === 'girando') return
    if (fase === 'girar') {
      onSay('Agora gire o triângulo.')
      return
    }
    // Depois da carta (certa ou errada), tocar num lado começa a contar de novo.
    const antes = recontar || play.resposta !== null ? [] : play.lados
    if (antes.includes(i)) {
      setRepetido(i)
      depois(() => setRepetido(null), 900)
      onSay('Esse lado já foi contado. Procure outro.')
      return
    }
    const novos = [...antes, i]
    onPlay({ ...play, lados: novos, resposta: null })
    if (novos.length < N) onSay(`${a2Maiuscula(a2Palavra(novos.length))}!`)
    else if (play.giro === 0) onSay(`${a2Maiuscula(a2Palavra(N))} lados! Agora gire o triângulo.`)
    else onSay(`${a2Maiuscula(a2Palavra(N))} lados de novo! Quantos lados ele tem?`)
  }
  function tocarFigura() {
    if (fase === 'contar') onSay('Toque nas bordas retas do triângulo.')
    else if (fase === 'girar') girar(1)
  }

  const cx = P.reduce((s, p) => s + p[0], 0) / (N || 1)
  const cy = P.reduce((s, p) => s + p[1], 0) / (N || 1)
  const passou = disabled && play.resposta !== null && !marks.size
  return (
    <A2Prancha altura={500} label="O triângulo que gira">
      <svg
        aria-hidden="true"
        width="1152"
        height="500"
        viewBox="0 0 1152 500"
        className="absolute inset-0"
      >
        <defs>
          <pattern
            id="fg-a2-malha"
            x="20"
            y="20"
            width="48"
            height="48"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="0" cy="0" r="2.5" fill="#d7eadf" />
          </pattern>
        </defs>
        <rect width="1152" height="500" fill="url(#fg-a2-malha)" />
      </svg>
      <div
        className="absolute"
        style={{
          // Sozinho na contagem, fica no meio; depois abre lugar para o Girar e as cartas.
          left: fase === 'contar' ? 366 : 126,
          top: 24,
          width: 420,
          height: 420,
          zIndex: 6,
          transform: `rotate(${vivo}deg)`,
          transition: drag.arrasto
            ? 'none'
            : 'transform .9s cubic-bezier(.4,1.4,.6,1), left .5s ease-out',
        }}
      >
        <button
          type="button"
          aria-label={
            fase === 'contar'
              ? 'Triângulo. Toque nos lados para contar.'
              : 'Triângulo. Arraste para os lados ou toque para girar.'
          }
          disabled={disabled}
          {...drag.bind('figura', !podeGirar)}
          onClick={drag.toque(tocarFigura)}
          className="absolute inset-0 touch-none border-0 bg-transparent p-0"
          style={{ cursor: podeGirar ? 'grab' : 'default' }}
        />
        <svg
          width="420"
          height="420"
          viewBox="0 0 420 420"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          <path d={caminho(P)} fill={A2_COR.clara} />
          {lados.map(([a, b], i) => {
            const on = contados.includes(i)
            return (
              <path
                // biome-ignore lint/suspicious/noArrayIndexKey: os lados da figura são fixos
                key={i}
                d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`}
                stroke={repetido === i ? A2_COR.vermelho : on ? A2_COR.main : A2_COR.tinta}
                strokeWidth={on ? 16 : 10}
                strokeLinecap="round"
                fill="none"
                className={recontar ? 'fg-a2-acende' : undefined}
              />
            )
          })}
        </svg>
        {lados.map(([a, b], i) => {
          const L = Math.hypot(b[0] - a[0], b[1] - a[1])
          const w = L - 50
          const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: os lados da figura são fixos
              key={i}
              type="button"
              aria-label={`Lado ${i + 1}`}
              disabled={disabled}
              onClick={() => contar(i)}
              className="absolute border-0 bg-transparent p-0"
              style={{
                left: (a[0] + b[0]) / 2 - w / 2,
                top: (a[1] + b[1]) / 2 - 36,
                width: w,
                height: 72,
                transform: `rotate(${ang}deg)`,
                cursor: 'pointer',
              }}
            />
          )
        })}
        {contados.map((i, k) => {
          const [a, b] = lados[i] ?? [
            [0, 0],
            [0, 0],
          ]
          const mx = (a[0] + b[0]) / 2
          const my = (a[1] + b[1]) / 2
          const m = Math.hypot(mx - cx, my - cy) || 1
          return (
            <span
              key={i}
              aria-hidden="true"
              className="pointer-events-none absolute"
              style={{
                left: mx + ((mx - cx) / m) * 44 - 26,
                top: my + ((my - cy) / m) * 44 - 26,
                width: 52,
                height: 52,
                transform: `rotate(${-vivo}deg)`,
                transition: drag.arrasto ? 'none' : 'transform .9s cubic-bezier(.4,1.4,.6,1)',
              }}
            >
              <span
                className="fg-a2-aparece absolute inset-0 grid place-items-center rounded-full text-[30px] font-extrabold text-white"
                style={{ background: A2_COR.tinta, fontFamily: A2_BALOO }}
              >
                {k + 1}
              </span>
            </span>
          )
        })}
      </div>
      {fase === 'contar' ? null : (
        <button
          type="button"
          aria-label="Girar o triângulo"
          disabled={!podeGirar}
          onClick={() => girar(1)}
          className={cn(
            'absolute flex items-center gap-4 rounded-[34px] border-0 text-[40px] font-extrabold text-white transition active:translate-y-1',
            fase === 'girar' && 'fg-a2-brilha',
          )}
          style={{
            left: 676,
            top: 108,
            height: 112,
            padding: '0 40px 0 20px',
            background: A2_COR.main,
            boxShadow: `0 9px 0 ${A2_COR.degrau}`,
            fontFamily: A2_BALOO,
            zIndex: 20,
          }}
        >
          <span className="grid size-[72px] place-items-center rounded-[22px] bg-white">
            <A2IconeGirar size={44} cor={A2_COR.main} />
          </span>
          Girar
        </button>
      )}
      {fase === 'quantos' ? (
        <A2Cartas
          options={config.cartas ?? []}
          value={play.resposta}
          passou={passou}
          marks={marks}
          disabled={disabled}
          onPick={(n) => onDecide?.({ ...play, resposta: n })}
          style={{ left: 626, top: 316, zIndex: 30 }}
        />
      ) : null}
    </A2Prancha>
  )
}

// ── Momento 2: achar todos os triângulos ──

function Achar({ config, play, disabled, marks, onPlay, onDecide, onSay }: Props) {
  const figuras = config.figuras ?? []
  const triangulos = aulaGiraTriangulos(config)
  const { depois } = useA2Depois()
  const [conta, setConta] = useState<{ i: number; k: number } | null>(null)
  const [circulo, setCirculo] = useState<number | null>(null)
  const linhas = Math.ceil(figuras.length / 3)
  const altura = 28 + linhas * 256

  function contarLados(i: number, n: number) {
    setConta({ i, k: 0 })
    for (let k = 1; k <= n; k++)
      depois(
        () => {
          setConta({ i, k })
          onSay(String(k))
        },
        A2_PACE.conta * (k + 1),
      )
    depois(
      () => {
        setConta(null)
        onSay(`${a2Maiuscula(a2Palavra(n))} lados não é triângulo. Procure os de três.`)
      },
      A2_PACE.conta * (n + 2),
    )
  }
  function tocar(i: number) {
    if (disabled || conta) return
    const tri = triangulos.includes(i)
    if (tri && play.achados.includes(i)) {
      onSay('Esse você já achou. Procure outro.')
      return
    }
    // A figura errada da vez anterior sai da lista: só ficam os triângulos achados.
    const achados = [...play.achados.filter((k) => triangulos.includes(k)), i]
    const proxima = { ...play, achados }
    if (!tri) {
      const n = figuras[i]?.pontos?.length ?? 0
      if (n) contarLados(i, n)
      else {
        setCirculo(i)
        depois(() => setCirculo(null), 2000)
      }
      onDecide?.(proxima)
      return
    }
    const achou = achados.length
    if (triangulos.every((k) => achados.includes(k))) {
      onDecide?.(proxima)
      return
    }
    onPlay(proxima)
    onSay(
      achou === 1
        ? 'Isso! Três lados: triângulo.'
        : triangulos.length - achou === 1
          ? 'Mais um! Falta um.'
          : 'Mais um triângulo!',
    )
  }

  return (
    <A2Prancha altura={altura} label="As figuras soltas">
      {figuras.map((figura, i) => {
        const col = i % 3
        const lin = Math.floor(i / 3)
        const naLinha = Math.min(3, figuras.length - lin * 3)
        const x0 = 576 - (naLinha * 280 - 30) / 2
        const achado = triangulos.includes(i) && play.achados.includes(i)
        const ruim = marks.has(`figura-${i}`) || conta?.i === i || circulo === i
        const [cor, borda] = COR[figura.cor]
        const p = figura.pontos
        const d = p ? caminho(p) : 'M15 90 A85 85 0 1 0 185 90 A85 85 0 1 0 15 90 Z'
        const k = conta?.i === i ? conta.k : 0
        const contados = p && k ? ladosDe(p).slice(0, k) : []
        const fx = p ? p.reduce((s, q) => s + q[0], 0) / p.length : 100
        const fy = p ? p.reduce((s, q) => s + q[1], 0) / p.length : 90
        const semLado = circulo === i || (marks.has(`figura-${i}`) && marks.has('sem-lado'))
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as figuras soltas são fixas, na ordem da config
            key={i}
            type="button"
            aria-label={`${a2Maiuscula(figura.nome)}${achado ? ', achado' : ''}`}
            disabled={disabled}
            onClick={() => tocar(i)}
            className={cn('absolute rounded-[30px] border-0 p-0', semLado && 'fg-wrong')}
            style={{
              left: x0 + col * 280,
              top: 28 + lin * 256,
              width: 250,
              height: 228,
              zIndex: 6,
              background: achado ? A2_COR.fundo : ruim ? A2_COR.vermelhoClaro : '#fff',
              boxShadow: achado
                ? '0 0 0 5px #0f9a55, 0 8px 0 5px #0a6e3c'
                : ruim
                  ? `0 0 0 5px ${A2_COR.vermelho}`
                  : `0 0 0 3px ${A2_COR.clara}, 0 8px 0 3px ${A2_COR.borda}`,
              cursor: 'pointer',
            }}
          >
            <svg
              width="250"
              height="228"
              viewBox="-25 -24 250 228"
              aria-hidden="true"
              style={{ overflow: 'visible' }}
            >
              <path
                d={d}
                fill={cor}
                stroke={ruim ? A2_COR.vermelho : borda}
                strokeWidth="6"
                strokeLinejoin="round"
                strokeDasharray={semLado ? '10 8' : undefined}
              />
              {contados.map(([a, b]) => (
                <path
                  key={`${a[0]}-${a[1]}`}
                  d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`}
                  stroke={A2_COR.tinta}
                  strokeWidth="12"
                  strokeLinecap="round"
                  fill="none"
                />
              ))}
              {contados.map(([a, b], n) => {
                const mx = (a[0] + b[0]) / 2
                const my = (a[1] + b[1]) / 2
                const m = Math.hypot(fx - mx, fy - my) || 1
                const x = Math.round(mx - ((fx - mx) / m) * 24)
                const y = Math.round(my - ((fy - my) / m) * 24)
                return (
                  <g key={`n-${a[0]}-${a[1]}`}>
                    <circle
                      cx={x}
                      cy={y}
                      r="18"
                      fill={A2_COR.tinta}
                      stroke="#fff"
                      strokeWidth="3"
                    />
                    <text
                      x={x}
                      y={y + 8}
                      textAnchor="middle"
                      fontFamily={A2_BALOO}
                      fontWeight="800"
                      fontSize="24"
                      fill="#fff"
                    >
                      {n + 1}
                    </text>
                  </g>
                )
              })}
            </svg>
            {achado ? <A2Certo style={{ right: 10, top: 10 }} /> : null}
          </button>
        )
      })}
    </A2Prancha>
  )
}
