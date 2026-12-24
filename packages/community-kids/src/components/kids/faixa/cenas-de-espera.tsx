'use client'

import { VOLTA_DA_ESPERA } from '@sistemazero/member-shell/components/estados/cartao-de-espera'
import type { MomentoDaEspera } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import {
  ZAPPY_SRC,
  type ZappyExpression,
} from '@sistemazero/member-shell/components/lesson-ui/mascot'
import { useMenosMovimento } from '@sistemazero/member-shell/lib/use-menos-movimento'
import { type ReactNode, useId } from 'react'
import { ToolArtDesenho } from '../tool-art'

/**
 * As cenas das esperas (proposta do Explorador, 24/12/2026, pranchas "Retomar a aula" e
 * "Carregamentos"): o caminho das partes que o Zappy acende, as três estrelas da atividade, o jogo,
 * os desenhos das ferramentas, o livro, o personagem, o quarto e a oficina. Usadas da Faísca ao
 * Inventor; do Arquiteto em diante, o cartão sóbrio do member-shell.
 *
 * ⚠️ Tudo se mexe por SMIL no próprio SVG (um relógio só, sem CSS). Com "menos movimento", nenhuma
 * animação é desenhada e a cena fica parada num quadro que ainda faz sentido.
 */

const D = `${VOLTA_DA_ESPERA}s`
/** A curva do voo do Zappy e do risco do caminho: os dois precisam andar juntos. */
const VOO = {
  keyTimes: '0;0.85;1',
  calcMode: 'spline',
  keySplines: '0.45 0.1 0.55 0.9;0 0 1 1',
  dur: D,
  repeatCount: 'indefinite',
} as const

function Acende({ atraso, dur = VOLTA_DA_ESPERA }: { atraso: number; dur?: number }) {
  return (
    <animate
      attributeName="opacity"
      values="0;1;1;0"
      keyTimes="0;0.12;0.78;1"
      dur={`${dur}s`}
      begin={`${atraso.toFixed(2)}s`}
      repeatCount="indefinite"
    />
  )
}

/** O que cai e encaixa (os blocos, os cubos e as peças). */
function Cai({ atraso }: { atraso: number }) {
  return (
    <>
      <animateTransform
        attributeName="transform"
        type="translate"
        values="0 -190;0 0;0 -9;0 0;0 0;0 0"
        keyTimes="0;0.14;0.18;0.22;0.96;1"
        dur={D}
        begin={`${atraso}s`}
        repeatCount="indefinite"
      />
      <animate
        attributeName="opacity"
        values="0;1;1;0;0"
        keyTimes="0;0.14;0.86;0.96;1"
        dur={D}
        begin={`${atraso}s`}
        repeatCount="indefinite"
      />
    </>
  )
}

function Flutua({ dur = 1.6 }: { dur?: number }) {
  return (
    <animateTransform
      attributeName="transform"
      type="translate"
      values="0 0;0 -8;0 0"
      dur={`${dur}s`}
      repeatCount="indefinite"
    />
  )
}

function Risca({ dur, atraso = 0 }: { dur?: number; atraso?: number }) {
  return (
    <animate
      attributeName="stroke-dashoffset"
      values="1;0;0"
      {...VOO}
      dur={dur ? `${dur}s` : D}
      begin={`${atraso}s`}
    />
  )
}

/** O Zappy voando por um caminho. `sobra` é quanto ele fica acima da linha. */
function ZappyVoando({
  d,
  tamanho,
  sobra,
  pose,
  brilho = false,
}: {
  d: string
  tamanho: number
  sobra: number
  pose: ZappyExpression
  brilho?: boolean
}) {
  const luz = useId()
  return (
    <g>
      <animateMotion path={d} keyPoints="0;1;1" {...VOO} />
      {brilho ? (
        <>
          <radialGradient id={luz}>
            <stop offset="0" stopColor="#ffd15c" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffd15c" stopOpacity="0" />
          </radialGradient>
          <circle cy={-(sobra + tamanho / 2)} r={tamanho * 0.78} fill={`url(#${luz})`} />
        </>
      ) : null}
      <g>
        <Flutua dur={0.9} />
        <image
          href={ZAPPY_SRC[pose]}
          x={-tamanho / 2}
          y={-(sobra + tamanho)}
          width={tamanho}
          height={tamanho}
        />
      </g>
    </g>
  )
}

type Medida = Readonly<{ w: number; h: number }>

/**
 * Duas composições no mesmo palco, a do computador e a do celular: encolher a mesma deixaria os
 * números das partes ilegíveis em 390 px.
 */
function Palco({
  cor,
  computador,
  celular,
  children,
}: {
  cor: string
  computador: Medida
  celular: Medida
  children: (medida: Medida, noCelular: boolean) => ReactNode
}) {
  return (
    <div
      aria-hidden
      className="w-full overflow-hidden rounded-[1.875rem]"
      style={{ background: cor }}
    >
      <svg
        aria-hidden
        viewBox={`0 0 ${computador.w} ${computador.h}`}
        className="hidden w-full sm:block"
      >
        {children(computador, false)}
      </svg>
      <svg aria-hidden viewBox={`0 0 ${celular.w} ${celular.h}`} className="block w-full sm:hidden">
        {children(celular, true)}
      </svg>
    </div>
  )
}

/** Um desenho centrado, na mesma composição em todo tamanho de tela. */
function PalcoCentrado({
  cor,
  largura,
  altura,
  meio = 480,
  children,
}: {
  cor: string
  /** A altura do palco na tela (a faixa decide). */
  altura: number
  /** O canto esquerdo e a largura do desenho dentro dos 892 do canvas. */
  largura?: number
  meio?: number
  children: ReactNode
}) {
  const w = largura ?? meio
  return (
    <div
      aria-hidden
      className="grid w-full place-items-center overflow-hidden rounded-[1.875rem]"
      style={{ background: cor, height: `min(${altura}px, 68vw)` }}
    >
      <svg
        aria-hidden
        viewBox={`${446 - w / 2} 0 ${w} 350`}
        className="block size-full"
        preserveAspectRatio="xMidYMid meet"
      >
        {children}
      </svg>
    </div>
  )
}

/** Os tamanhos de cada faixa que usa cena. */
export type FaixaDaCena = 'faisca' | 'explorador' | 'construtor' | 'inventor'

const CAMINHO: Readonly<
  Record<
    FaixaDaCena,
    { h: number; r: number; z: number; amp: number; numeros: boolean; ceu: readonly string[] }
  >
> = {
  faisca: {
    h: 400,
    r: 40,
    z: 170,
    amp: 30,
    numeros: false,
    ceu: ['#24407f', '#2f5a9e', '#2f7d6a'],
  },
  explorador: {
    h: 360,
    r: 36,
    z: 140,
    amp: 34,
    numeros: true,
    ceu: ['#17213f', '#223057', '#2b3c6b'],
  },
  construtor: {
    h: 320,
    r: 30,
    z: 112,
    amp: 34,
    numeros: true,
    ceu: ['#17213f', '#223057', '#2b3c6b'],
  },
  inventor: {
    h: 270,
    r: 25,
    z: 88,
    amp: 28,
    numeros: true,
    ceu: ['#17213f', '#223057', '#2b3c6b'],
  },
}
const DIA = ['#aee3fb', '#8fd694', '#5cbf74'] as const

function pontosDoCaminho(w: number, h: number, n: number, amp: number, margem: number) {
  const x0 = w * margem
  const x1 = w * (1 - margem)
  const em = (t: number) =>
    [x0 + (x1 - x0) * t, h * 0.62 + Math.sin(t * Math.PI * 2.2 + 0.4) * amp] as const
  return {
    d: `M${Array.from({ length: 61 }, (_, i) =>
      em(i / 60)
        .map((v) => v.toFixed(1))
        .join(' '),
    ).join(' L')}`,
    partes: Array.from({ length: n }, (_, i) => em(n === 1 ? 0 : i / (n - 1))),
  }
}

/**
 * O Zappy é um vagalume: ele voa pelas partes e acende o caminho. À noite, a retomada da aula; de
 * dia, o mapa. `apagado` é a falha: o caminho sem luz e o Zappy dormindo no começo.
 */
export function CenaDoCaminho({
  faixa,
  partes,
  pose = 'happy',
  dia = false,
  apagado = false,
  baixa = false,
}: {
  faixa: FaixaDaCena
  partes: number
  pose?: ZappyExpression
  dia?: boolean
  apagado?: boolean
  /** Com texto e botões embaixo (a demora e a falha), a cena fica um pouco menor. */
  baixa?: boolean
}) {
  const menos = useMenosMovimento()
  const parado = menos || apagado
  const forma = CAMINHO[faixa]
  const [ceu, longe, perto] = dia ? DIA : forma.ceu
  const h = baixa ? Math.round(forma.h * 0.9) : forma.h
  const n = Math.min(8, Math.max(2, partes))
  return (
    <Palco cor={ceu ?? '#17213f'} computador={{ w: 892, h }} celular={{ w: 330, h: 280 }}>
      {({ w, h: alto }, noCelular) => {
        const naTela = noCelular ? Math.min(n, 5) : n
        const r = noCelular ? Math.min(28, 118 / naTela) : Math.min(forma.r, 260 / naTela)
        const z = noCelular ? 104 : forma.z
        const { d, partes: bolas } = pontosDoCaminho(
          w,
          alto,
          naTela,
          noCelular ? 24 : forma.amp,
          noCelular ? 0.17 : 0.1,
        )
        const ate = apagado ? 0 : 0.55
        const aqui = bolas[Math.round((naTela - 1) * ate)] ?? [w / 2, alto / 2]
        return (
          <>
            {dia
              ? [
                  [0.14, 0.16],
                  [0.52, 0.1],
                  [0.84, 0.2],
                ].map(([x = 0, y = 0]) => (
                  <g key={x} fill="#fff" transform={`translate(${w * x} ${alto * y})`}>
                    <circle r="17" />
                    <circle cx="24" cy="-9" r="22" />
                    <circle cx="50" r="16" />
                    <rect x="-6" y="0" width="64" height="17" rx="8" />
                  </g>
                ))
              : Array.from({ length: noCelular ? 12 : 26 }, (_, i) => (
                  <circle
                    // biome-ignore lint/suspicious/noArrayIndexKey: as estrelas do céu são fixas.
                    key={i}
                    cx={(i * 173) % w}
                    cy={((i * 97) % Math.round(alto * 0.42)) + 10}
                    r={1.6 + (i % 3)}
                    fill="#fff"
                    opacity={0.35 + (i % 4) * 0.15}
                  />
                ))}
            <path
              d={`M0 ${alto * 0.66} Q${w * 0.2} ${alto * 0.46} ${w * 0.42} ${alto * 0.64} T${w} ${alto * 0.56} V${alto} H0Z`}
              fill={longe}
            />
            <path
              d={`M0 ${alto * 0.86} Q${w * 0.3} ${alto * 0.7} ${w * 0.6} ${alto * 0.86} T${w} ${alto * 0.8} V${alto} H0Z`}
              fill={perto}
            />
            <path
              d={d}
              fill="none"
              stroke="#fff"
              strokeOpacity={dia ? 0.75 : 0.22}
              strokeWidth={noCelular ? 11 : 16}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {apagado ? null : (
              <path
                d={d}
                pathLength={1}
                fill="none"
                stroke="#ffc02e"
                strokeWidth={noCelular ? 11 : 16}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="1"
                strokeDashoffset={parado ? 1 - ate : 1}
              >
                {parado ? null : <Risca />}
              </path>
            )}
            {bolas.map(([x, y], i) => {
              const desenho = forma.numeros ? (
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="sz-display"
                  fontSize={r * 0.95}
                  fontWeight={800}
                >
                  {i + 1}
                </text>
              ) : (
                <path
                  d={ESTRELA}
                  transform={`scale(${(r * 1.2) / 24}) translate(-12 -12)`}
                  fill="currentColor"
                />
              )
              return (
                <g key={x} transform={`translate(${x} ${y})`}>
                  <circle r={r + 5} fill="#fff" />
                  <circle r={r} fill={perto} />
                  {forma.numeros ? <g fill="#fff">{desenho}</g> : null}
                  <g opacity={parado && !apagado && i / (naTela - 1) <= ate ? 1 : 0}>
                    <circle r={r} fill="#ffc02e" />
                    <g fill="#0f1a33" color="#0f1a33">
                      {desenho}
                    </g>
                    {parado ? null : (
                      <Acende atraso={(i / (naTela - 1)) * VOLTA_DA_ESPERA * 0.85 * 0.86} />
                    )}
                  </g>
                </g>
              )
            })}
            {parado ? (
              <image
                href={ZAPPY_SRC[pose]}
                x={aqui[0] - z / 2}
                y={aqui[1] - r - z - 4}
                width={z}
                height={z}
              />
            ) : (
              <ZappyVoando d={d} tamanho={z} sobra={r + 4} pose={pose} brilho={!dia} />
            )}
          </>
        )
      }}
    </Palco>
  )
}

const ESTRELA =
  'M12 2.4l2.95 6.1 6.65.93-4.84 4.64 1.18 6.6L12 17.5l-5.94 3.17 1.18-6.6L2.4 9.43l6.65-.93z'

const ESTRELAS: Readonly<Record<FaixaDaCena, { h: number; s: number; z: number; g: number }>> = {
  faisca: { h: 420, s: 176, z: 138, g: 54 },
  explorador: { h: 360, s: 150, z: 112, g: 60 },
  construtor: { h: 300, s: 118, z: 88, g: 64 },
  inventor: { h: 250, s: 92, z: 70, g: 70 },
}

/** Três estrelas, as três rodadas do jogo: o Zappy pula e acende uma por uma. */
export function CenaDasEstrelas({ faixa, falha }: { faixa: FaixaDaCena; falha?: ZappyExpression }) {
  const menos = useMenosMovimento()
  const forma = ESTRELAS[faixa]
  return (
    <Palco
      cor="#d9efe4"
      computador={{ w: 892, h: falha ? Math.min(330, forma.h) : forma.h }}
      celular={{ w: 330, h: 260 }}
    >
      {({ w, h }, noCelular) => {
        const { s, z, g } = noCelular
          ? { s: 84, z: 84, g: 14 }
          : falha
            ? { s: Math.min(130, forma.s), z: Math.min(200, h * 0.6), g: 36 }
            : forma
        const y = h - s - 46
        const x0 = falha && !noCelular ? w - 3 * s - 2 * g - 90 : (w - 3 * s - 2 * g) / 2
        const centro = (i: number) => x0 + i * (s + g) + s / 2
        const topo = y + 6
        const salto = 2 * Math.min(0.42 * s, Math.max(12, topo - z - 12))
        const d = `M${Math.max(centro(0) - s, z / 2 + 4)} ${topo} Q${centro(0) - s * 0.5} ${topo - salto} ${centro(0)} ${topo} Q${(centro(0) + centro(1)) / 2} ${topo - salto} ${centro(1)} ${topo} Q${(centro(1) + centro(2)) / 2} ${topo - salto} ${centro(2)} ${topo}`
        return (
          <>
            <ellipse cx={w / 2} cy={h * 1.07} rx={w * 0.6} ry={h * 0.35} fill="#bfe3cf" />
            {[0, 1, 2].map((i) => (
              <g key={i} transform={`translate(${centro(i) - s / 2} ${y}) scale(${s / 24})`}>
                <path
                  d={ESTRELA}
                  fill="#fff"
                  stroke="#0b7a54"
                  strokeWidth="1.1"
                  strokeLinejoin="round"
                />
                {falha ? null : (
                  <path
                    d={ESTRELA}
                    fill="#ffc02e"
                    stroke="#0b7a54"
                    strokeWidth="1.1"
                    strokeLinejoin="round"
                    opacity={menos && i < 2 ? 1 : 0}
                  >
                    {menos ? null : <Acende atraso={0.28 + i * 1.08} />}
                  </path>
                )}
              </g>
            ))}
            {falha || menos ? (
              <image
                href={ZAPPY_SRC[falha ?? 'happy']}
                x={falha ? (noCelular ? (w - z) / 2 : 90) : centro(1) - z / 2}
                y={falha ? (noCelular ? 24 : h - z - 40) : topo - z * 0.96}
                width={z}
                height={z}
              />
            ) : (
              <ZappyVoando d={d} tamanho={z} sobra={-z * 0.04} pose="happy" />
            )}
          </>
        )
      }}
    </Palco>
  )
}

/** A altura do palco das cenas centradas em cada faixa. */
const ALTURA: Readonly<Record<FaixaDaCena, number>> = {
  faisca: 390,
  explorador: 350,
  construtor: 290,
  inventor: 240,
}

function Bloco({
  x,
  y,
  w,
  cor,
  degrau,
  palavra,
  atraso,
  parado,
}: {
  x: number
  y: number
  w: number
  cor: string
  degrau: string
  palavra: number
  atraso: number
  parado: boolean
}) {
  const forma = (alto: number) =>
    `M10 0H34l6 9h22l6-9H${w - 10}q10 0 10 10V${alto}q0 10-10 10H68l-6 9H40l-6-9H10Q0 ${alto + 10} 0 ${alto}V10Q0 0 10 0Z`
  return (
    <g transform={`translate(${x} ${y})`}>
      <g>
        {parado ? null : <Cai atraso={atraso} />}
        <path d={forma(54)} fill={degrau} transform="translate(0 1)" />
        <path d={forma(48)} fill={cor} />
        <rect x="24" y="24" width={palavra} height="14" rx="7" fill="#fff" opacity="0.9" />
        <rect x={36 + palavra} y="20" width="52" height="22" rx="11" fill="#fff" opacity="0.45" />
      </g>
    </g>
  )
}

function Cubo({ x, y, atraso, parado }: { x: number; y: number; atraso: number; parado: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g>
        {parado ? null : <Cai atraso={atraso} />}
        <path d="M60 0 120 34 60 68 0 34Z" fill="#3ED1BF" />
        <path d="M0 34 60 68V138L0 104Z" fill="#07ACB0" />
        <path d="M120 34 60 68V138L120 104Z" fill="#0A7889" />
      </g>
    </g>
  )
}

const RISCO = 'M250 230 C300 90 380 90 420 190 S540 300 590 170 S640 110 660 130'

/** Uma imagem que ganha cor de baixo para cima (o personagem e o quarto). */
function Enche({ children, parado }: { children: ReactNode; parado: boolean }) {
  const id = useId()
  return (
    <>
      <g style={{ filter: 'grayscale(1) brightness(1.5)' }} opacity="0.3">
        {children}
      </g>
      <clipPath id={id}>
        <rect x="0" y="0" width="892" height="350">
          {parado ? null : (
            <animate
              attributeName="y"
              values="350;0;0"
              keyTimes="0;0.8;1"
              dur="3.2s"
              repeatCount="indefinite"
            />
          )}
        </rect>
      </clipPath>
      <g clipPath={`url(#${id})`}>{children}</g>
    </>
  )
}

/** A cena de cada momento, menos a retomada (que tem a quantidade de partes da aula). */
export function CenaDaEspera({
  momento,
  faixa,
  capa,
}: {
  momento: MomentoDaEspera
  faixa: FaixaDaCena
  capa?: string | null
}) {
  const parado = useMenosMovimento()
  const altura = ALTURA[faixa]
  switch (momento) {
    case 'atividade':
      return <CenaDasEstrelas faixa={faixa} />
    case 'mapa':
      return <CenaDoCaminho faixa={faixa} partes={6} dia />
    case 'estudio':
      return (
        <PalcoCentrado cor="#dbe6fd" altura={altura}>
          <Bloco
            x={276}
            y={36}
            w={330}
            cor="#ffb204"
            degrau="#c98a00"
            palavra={90}
            atraso={0}
            parado={parado}
          />
          <Bloco
            x={276}
            y={103}
            w={286}
            cor="#1b5cf3"
            degrau="#1343b8"
            palavra={64}
            atraso={0.45}
            parado={parado}
          />
          <Bloco
            x={276}
            y={170}
            w={310}
            cor="#6d3bf5"
            degrau="#4b22c9"
            palavra={78}
            atraso={0.9}
            parado={parado}
          />
          <Bloco
            x={276}
            y={237}
            w={250}
            cor="#0b7a54"
            degrau="#005639"
            palavra={50}
            atraso={1.35}
            parado={parado}
          />
        </PalcoCentrado>
      )
    case 'pinta':
      return (
        <PalcoCentrado cor="#e7dffc" altura={altura} meio={520}>
          <rect x="216" y="41" width="460" height="282" rx="18" fill="#c9b9f4" />
          <rect x="216" y="34" width="460" height="282" rx="18" fill="#fff" />
          <path
            d={RISCO}
            pathLength={1}
            fill="none"
            stroke="#6d3bf5"
            strokeWidth="20"
            strokeLinecap="round"
            strokeDasharray="1"
            strokeDashoffset={parado ? 0 : 1}
          >
            {parado ? null : <Risca />}
          </path>
          <g transform={parado ? 'translate(660 130)' : undefined}>
            {parado ? null : <animateMotion path={RISCO} keyPoints="0;1;1" {...VOO} />}
            <g transform="translate(-22 -97) scale(1.1)">
              <ToolArtDesenho tool="pinta" />
            </g>
          </g>
        </PalcoCentrado>
      )
    case 'molda':
    case 'cenarios':
      return (
        <PalcoCentrado cor="#d3f2ef" altura={altura}>
          <ellipse cx="446" cy="292" rx="190" ry="34" fill="#9fdcd8" />
          <Cubo x={386} y={82} atraso={0.9} parado={parado} />
          <Cubo x={320} y={154} atraso={0} parado={parado} />
          <Cubo x={452} y={154} atraso={0.45} parado={parado} />
        </PalcoCentrado>
      )
    case 'pensa':
      return (
        <PalcoCentrado cor="#fdebd0" altura={altura}>
          <g stroke="#ffc02e" strokeWidth="13" strokeLinecap="round">
            {[-150, -120, -90, -60, -30, 0, 180].map((angulo, i) => {
              const r = (angulo * Math.PI) / 180
              const ponto = (raio: number) =>
                `${(446 + Math.cos(r) * raio).toFixed(1)} ${(170 + Math.sin(r) * raio).toFixed(1)}`
              return (
                <path key={angulo} d={`M${ponto(108)}L${ponto(140)}`} opacity={parado ? 1 : 0}>
                  {parado ? null : <Acende atraso={i * 0.12} dur={2.8} />}
                </path>
              )
            })}
          </g>
          <g>
            {parado ? null : <Flutua />}
            <g transform="translate(361 108) scale(1.7)">
              <ToolArtDesenho tool="pensa" />
            </g>
          </g>
        </PalcoCentrado>
      )
    case 'jogo':
      return (
        <PalcoCentrado cor="#c9d9f8" altura={altura}>
          <circle cx="446" cy="175" r="150" fill="#fff" opacity="0.35">
            {parado ? null : (
              <animate
                attributeName="opacity"
                values="0.2;0.5;0.2"
                dur="2.2s"
                repeatCount="indefinite"
              />
            )}
          </circle>
          <CapaDoJogo capa={capa} />
          <circle cx="446" cy="175" r="59" fill="#fff" />
          <circle cx="446" cy="175" r="52" fill="#1b5cf3" />
          <path
            d="M432 152l36 23-36 23z"
            fill="#fff"
            stroke="#fff"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <circle
            cx="446"
            cy="175"
            r="66"
            fill="none"
            stroke="#ffc02e"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray="130 500"
          >
            {parado ? null : (
              <animateTransform
                attributeName="transform"
                type="rotate"
                from="0 446 175"
                to="360 446 175"
                dur="1.4s"
                repeatCount="indefinite"
              />
            )}
          </circle>
        </PalcoCentrado>
      )
    case 'livro':
      return (
        <PalcoCentrado cor="#fdebd0" altura={altura}>
          <g fill="#fff" stroke="#b55a00" strokeWidth="9" strokeLinejoin="round">
            <path d="M446 92C390 56 300 56 236 76V276C300 256 390 256 446 292Z" />
            <path d="M446 92C502 56 592 56 656 76V276C592 256 502 256 446 292Z" />
          </g>
          <g
            fill="none"
            stroke="#ffc02e"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray="1"
          >
            {[0, 1, 2].map((i) => (
              <g key={i}>
                <path
                  d={`M274 ${122 + i * 42}Q350 ${106 + i * 42} 410 ${130 + i * 42}`}
                  pathLength={1}
                  strokeDashoffset={parado ? 0 : 1}
                >
                  {parado ? null : <Risca dur={3} atraso={i * 0.3} />}
                </path>
                <path
                  d={`M482 ${130 + i * 42}Q542 ${106 + i * 42} 618 ${122 + i * 42}`}
                  pathLength={1}
                  strokeDashoffset={parado ? 0 : 1}
                >
                  {parado ? null : <Risca dur={3} atraso={0.9 + i * 0.3} />}
                </path>
              </g>
            ))}
          </g>
        </PalcoCentrado>
      )
    case 'personagem':
      return (
        <PalcoCentrado cor="#fbe6d2" altura={altura} meio={360}>
          <Enche parado={parado}>
            {capa ? (
              <image
                href={capa}
                x="291"
                y="20"
                width="310"
                height="310"
                preserveAspectRatio="xMidYMid meet"
              />
            ) : (
              <g>
                <path d="M362 330V262q0-54 54-54h60q54 0 54 54v68Z" fill="#1b5cf3" />
                <circle cx="446" cy="130" r="74" fill="#e8b08c" />
                <path d="M370 134q-8-92 76-96 84 4 76 96-14-44-76-44t-76 44Z" fill="#5a3522" />
                <circle cx="420" cy="134" r="8" fill="#0f1a33" />
                <circle cx="472" cy="134" r="8" fill="#0f1a33" />
                <path
                  d="M422 162q24 20 48 0"
                  fill="none"
                  stroke="#0f1a33"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <path d={ESTRELA} transform="translate(422 236) scale(2)" fill="#ffc02e" />
              </g>
            )}
          </Enche>
        </PalcoCentrado>
      )
    case 'quarto':
      return (
        <PalcoCentrado cor="#fbe6d2" altura={altura} meio={520}>
          <Enche parado={parado}>
            <rect x="226" y="34" width="440" height="286" rx="26" fill="#cfe0fb" />
            <path d="M226 246h440v48q0 26-26 26H252q-26 0-26-26Z" fill="#d9a066" />
            <rect x="264" y="70" width="118" height="100" rx="14" fill="#fff" />
            <rect x="274" y="80" width="98" height="80" rx="8" fill="#8fd0f5" />
            <path d="M323 80v80M274 120h98" stroke="#fff" strokeWidth="8" />
            <rect x="430" y="190" width="204" height="70" rx="18" fill="#6d3bf5" />
            <rect x="430" y="168" width="70" height="44" rx="16" fill="#fff" />
            <rect x="418" y="130" width="18" height="150" rx="9" fill="#8a5a2b" />
            <rect x="626" y="190" width="18" height="90" rx="9" fill="#8a5a2b" />
            <rect x="268" y="222" width="100" height="58" rx="10" fill="#b5713a" />
            <rect x="306" y="196" width="10" height="28" fill="#5b6785" />
            <path d="M282 200l14-38h30l14 38Z" fill="#ffc02e" />
            <path d={ESTRELA} transform="translate(520 74) scale(2.4)" fill="#ffc02e" />
          </Enche>
        </PalcoCentrado>
      )
    case 'oficina':
      return (
        <PalcoCentrado cor="#fbdde9" altura={altura}>
          {[0, 0.7, 1.4].map((atraso) => (
            <circle
              key={atraso}
              cx="446"
              cy="175"
              r="112"
              fill="none"
              stroke="#c8246f"
              strokeWidth="10"
              opacity={parado ? 0.25 : 0}
            >
              {parado ? null : (
                <>
                  <animate
                    attributeName="r"
                    values="80;170"
                    dur="2.1s"
                    begin={`${atraso}s`}
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="opacity"
                    values="0.9;0"
                    dur="2.1s"
                    begin={`${atraso}s`}
                    repeatCount="indefinite"
                  />
                </>
              )}
            </circle>
          ))}
          <circle cx="446" cy="175" r="94" fill="#fff" />
          <circle cx="446" cy="175" r="85" fill="#c8246f" />
          <rect x="398" y="145" width="64" height="60" rx="13" fill="#fff" />
          <path
            d="M470 168l26-17v48l-26-17z"
            fill="#fff"
            stroke="#fff"
            strokeWidth="5"
            strokeLinejoin="round"
          />
        </PalcoCentrado>
      )
    default:
      // `pecas`: as peças caem no lugar delas.
      return (
        <PalcoCentrado cor="#eef3fc" altura={Math.round(altura * 0.74)}>
          {['#1b5cf3', '#ffc02e', '#0b7a54', '#c8246f'].map((cor, i) => (
            <g key={cor} transform={`translate(${232 + i * 112} 126)`}>
              <rect
                width="96"
                height="96"
                rx="22"
                fill="none"
                stroke="#b9c6d9"
                strokeWidth="4"
                strokeDasharray="10 9"
              />
              <g>
                {parado ? null : <Cai atraso={i * 0.35} />}
                <rect y="7" width="96" height="96" rx="22" fill="#0f1a33" opacity="0.22" />
                <rect width="96" height="96" rx="22" fill={cor} />
              </g>
            </g>
          ))}
        </PalcoCentrado>
      )
  }
}

function CapaDoJogo({ capa }: { capa?: string | null }) {
  const id = useId()
  return (
    <>
      <rect x="268" y="56" width="356" height="256" rx="34" fill="#9db6f3" />
      <rect x="268" y="47" width="356" height="256" rx="34" fill="#fff" />
      <clipPath id={id}>
        <rect x="276" y="55" width="340" height="240" rx="26" />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        {capa ? (
          <image
            href={capa}
            x="276"
            y="55"
            width="340"
            height="240"
            preserveAspectRatio="xMidYMid slice"
          />
        ) : (
          <>
            <rect x="276" y="55" width="340" height="240" fill="#8fd0f5" />
            <circle cx="560" cy="100" r="24" fill="#ffc02e" />
            <path d="M276 240q90-60 180-10t160-16v90H276Z" fill="#5cbf74" />
            <rect x="306" y="196" width="70" height="16" rx="8" fill="#b5713a" />
            <rect x="520" y="176" width="70" height="16" rx="8" fill="#b5713a" />
          </>
        )}
      </g>
    </>
  )
}
