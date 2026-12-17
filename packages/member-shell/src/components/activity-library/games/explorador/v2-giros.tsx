'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  EXPLORADOR_GIROS_CICLO,
  type ExploradorGirosBota,
  type ExploradorGirosPasso,
  exploradorGirosBota,
  exploradorGirosCantos,
  exploradorGirosVira,
} from '@sistemazero/core/activity-games/explorador/v2'
import { cn } from '../../../../lib/cn'
import { useRetratoI2 } from './i2-comum'
import { PlacaConferir } from './placa-conferir'
import type { ExploradorGameProps } from './tipos'
import {
  AcaoV,
  BALOO,
  COR,
  COR_V,
  NUNITO,
  noPalco,
  Palco,
  PorqueNoPalco,
  Rotulo,
  SvgPagina,
  TINTA,
  VERDE,
} from './v2-comum'

/**
 * V06 · A ordem dos giros (protótipos `V06-Giros` e `V06-Giros-celular`).
 * - Objeto (contraexemplo): a placa da Debinha (“a ordem não importa”). Depois, dois caminhos com a
 *   bota: A (girar, depois espelhar) e B (espelhar, depois girar), cada um com os dois botões na
 *   ordem. Com os dois feitos, as botas finais (bico para baixo × bico para cima) e o porquê.
 * - Desenho (vale sempre): o robô repete “anda 2, vira à direita” na malha 5 × 5; 4 repetições
 *   fecham o quadrado e aparecem as cartas-figura: onde ele está depois de 100?
 * - Brinquedo do cartão: a bota com Girar e Espelhar, na ordem do cartão.
 * No celular os dois caminhos ficam um em cima do outro e as cartas-figura em 2 × 2.
 */

const COR_CAMINHO = [
  { cor: '#e0508c', escura: '#9e2a5c', nome: 'Caminho A' },
  { cor: '#2f7fd8', escura: '#1b4f8f', nome: 'Caminho B' },
] as const
const BICO: Readonly<Record<ExploradorGirosBota['aponta'], string>> = {
  direita: 'para a direita',
  baixo: 'para baixo',
  esquerda: 'para a esquerda',
  cima: 'para cima',
}
/** O giro da bota desenhada (bico à direita) para cada bico: sem espelho e espelhada. */
const ROT: Readonly<Record<ExploradorGirosBota['aponta'], readonly [number, number]>> = {
  direita: [0, 180],
  baixo: [90, 270],
  esquerda: [180, 0],
  cima: [270, 90],
}

/** O cano da bota (o lado de cima dela): sem espelho, um quarto antes do bico; espelhada, depois. */
const cano = (bota: ExploradorGirosBota) =>
  BICO[exploradorGirosVira(bota.aponta, bota.espelhada ? 1 : -1)]

const plano = (passos: readonly ExploradorGirosPasso[]) =>
  passos.map((passo, i) => (i === 0 ? passo : `depois ${passo}`)).join(', ')

type Props = ExploradorGameProps<'giros'> & { retrato: boolean }

export function GirosJogo(props: ExploradorGameProps<'giros'>) {
  const [ref, retrato] = useRetratoI2()
  const { config } = props
  return (
    <div ref={ref} className="w-full">
      {config.stage === 'objeto' ? (
        <Caminhos {...props} retrato={retrato} />
      ) : config.stage === 'desenho' ? (
        <Quadrado {...props} retrato={retrato} />
      ) : (
        <Brinquedo {...props} retrato={retrato} />
      )}
    </div>
  )
}

/** A bota do protótipo, com o bico para a direita (viewBox 100 × 100). */
function BotaFigura({ cor, escura }: Readonly<{ cor: string; escura: string }>) {
  return (
    <>
      <rect x={17} y={6} width={32} height={12} rx={4} fill={escura} />
      <path
        d="M20 16 H46 V56 C56 56 70 58 78 66 C82 70 82 78 80 84 H20 Z"
        fill={cor}
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d="M62 59 C70 61 76 63 78 66 C82 70 82 78 80 84 H62 Z"
        fill={escura}
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <rect x={16} y={82} width={68} height={10} rx={3} fill={TINTA} />
      <path
        d="M27 30 h12 M27 40 h12"
        stroke="#fff"
        strokeWidth={3}
        strokeLinecap="round"
        opacity={0.8}
      />
    </>
  )
}

/** A bota numa orientação (o giro e o espelho do CSS do protótipo: primeiro espelha, depois gira). */
function Bota({
  bota,
  s,
  cor,
  escura,
}: Readonly<{ bota: ExploradorGirosBota; s: number; cor: string; escura: string }>) {
  const rot = ROT[bota.aponta][bota.espelhada ? 1 : 0]
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={{
        display: 'block',
        transform: `rotate(${rot}deg) scaleX(${bota.espelhada ? -1 : 1})`,
        transition: 'transform .45s ease',
      }}
    >
      <BotaFigura cor={cor} escura={escura} />
    </svg>
  )
}

function IconeGiro({ s }: Readonly<{ s: number }>) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" style={{ flex: 'none' }}>
      <path
        d="M5 18 A9 9 0 0 1 15 6"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.8}
        strokeLinecap="round"
      />
      <path
        d="M12 2.5 L16 6 L12 9.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconeEspelho({ s }: Readonly<{ s: number }>) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" style={{ flex: 'none' }}>
      <rect
        x={10}
        y={2}
        width={4}
        height={20}
        rx={1.5}
        fill="#bfe6ff"
        stroke="currentColor"
        strokeWidth={2}
      />
      <path
        d="M7 12 H2 M4.5 9.5 L2 12 L4.5 14.5 M17 12 H22 M19.5 9.5 L22 12 L19.5 14.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** A seta reta entre as casas de bota. */
function Seta({ x, y, w, sw = 4 }: Readonly<{ x: number; y: number; w: number; sw?: number }>) {
  return (
    <path
      d={`M${x} ${y} H${x + w - 6} M${x + w - 14} ${y - 9} L${x + w - 4} ${y} L${x + w - 14} ${y + 9}`}
      fill="none"
      stroke={COR_V.cinza}
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}

/** Uma casa de bota: vazia (o passo ainda não veio), com a bota, ou em destaque (a bota final). */
function Casa({
  at,
  s,
  bs,
  bota,
  cor,
  escura,
  destaque,
  retrato,
}: Readonly<{
  at: ReturnType<ReturnType<typeof noPalco>>
  s: number
  bs: number
  bota: ExploradorGirosBota | null
  cor: string
  escura: string
  destaque: boolean
  retrato: boolean
}>) {
  return (
    <span
      role="img"
      aria-label={bota ? `Bota com o bico ${BICO[bota.aponta]}` : 'Casa vazia'}
      style={{
        ...at,
        width: s,
        height: s,
        boxSizing: 'border-box',
        borderRadius: retrato ? 16 : 22,
        background: bota ? '#fff' : '#eef2f7',
        boxShadow: destaque
          ? `0 0 0 5px ${COR.amarelo}, 0 6px 0 5px ${COR.amareloEscuro}`
          : bota
            ? '0 0 0 3px #d6deea'
            : 'inset 0 0 0 3px #c9d3e3',
        display: 'grid',
        placeItems: 'center',
      }}
    >
      {bota ? <Bota bota={bota} s={bs} cor={cor} escura={escura} /> : null}
    </span>
  )
}

/** Um botão de passo (Girar / Espelhar), numerado, no estado feito, próximo ou esperando. */
function BotaoPasso({
  at,
  w,
  h,
  k,
  passo,
  feito,
  proximo,
  cor,
  escura,
  prefixo,
  disabled,
  onClick,
  retrato,
}: Readonly<{
  at: ReturnType<ReturnType<typeof noPalco>>
  w: number
  h: number
  k: number
  passo: ExploradorGirosPasso
  feito: boolean
  proximo: boolean
  cor: string
  escura: string
  prefixo: string
  disabled: boolean
  onClick: () => void
  retrato: boolean
}>) {
  const girar = passo === 'girar'
  const s = retrato ? 24 : 40
  return (
    <button
      type="button"
      aria-label={`${prefixo}${k + 1}: ${girar ? 'Girar um quarto de volta' : 'Espelhar'}`}
      aria-pressed={feito}
      disabled={disabled}
      onClick={onClick}
      className="transition active:translate-y-1"
      style={{
        ...at,
        width: w,
        height: h,
        zIndex: 20,
        border: 0,
        borderRadius: retrato ? 18 : 24,
        background: feito ? COR_V.okClaro : proximo ? cor : '#fff',
        color: feito ? '#06472f' : proximo ? '#fff' : COR_V.cinza,
        boxShadow: feito
          ? `0 0 0 3px ${COR_V.ok}`
          : proximo
            ? `0 6px 0 ${escura}`
            : '0 0 0 3px #d6deea, 0 6px 0 3px #b9c6d9',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        justifyContent: 'center',
        gap: retrato ? 2 : 6,
        padding: retrato ? '0 6px 0 22px' : '0 10px 0 30px',
        textAlign: 'left',
        fontFamily: BALOO,
        fontWeight: 800,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: retrato ? 6 : 10,
          top: retrato ? 3 : 6,
          fontFamily: NUNITO,
          fontWeight: 900,
          fontSize: retrato ? 13 : 18,
          opacity: 0.85,
        }}
      >
        {k + 1}
      </span>
      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: retrato ? 6 : 10,
          fontSize: retrato ? 19 : 27,
          lineHeight: 1,
        }}
      >
        {girar ? <IconeGiro s={s} /> : <IconeEspelho s={s} />}
        {girar ? 'Girar' : 'Espelhar'}
      </span>
      <span style={{ fontSize: retrato ? 14 : 20, lineHeight: 1.05 }}>
        {girar
          ? retrato
            ? 'um quarto'
            : 'um quarto de volta'
          : retrato
            ? 'no espelho'
            : 'no espelho em pé'}
      </span>
    </button>
  )
}

// ── Objeto: os dois caminhos ──

/** Onde fica cada caminho: o título, as casas (x de cada uma, y) e os botões (x de cada um, y). */
type LayoutCaminho = Readonly<{
  tit: readonly [number, number]
  casa: readonly [readonly number[], number]
  bot: readonly [readonly number[], number]
}>
type LayoutCaminhos = Readonly<{
  s: number
  bs: number
  caminhos: readonly LayoutCaminho[]
  bw: number
  bh: number
  porque: number
}>
const L1: Readonly<Record<'largo' | 'emPe', LayoutCaminhos>> = {
  largo: {
    s: 150,
    bs: 122,
    caminhos: [
      { tit: [48, 124], casa: [[48, 243, 438], 166], bot: [[48, 323], 336] },
      { tit: [612, 124], casa: [[612, 807, 1002], 166], bot: [[612, 887], 336] },
    ],
    bw: 265,
    bh: 110,
    porque: 350,
  },
  emPe: {
    s: 80,
    bs: 64,
    caminhos: [
      { tit: [24, 108], casa: [[24, 143, 262], 134], bot: [[24, 197], 224] },
      { tit: [24, 300], casa: [[24, 143, 262], 326], bot: [[24, 197], 416] },
    ],
    bw: 169,
    bh: 64,
    porque: 304,
  },
}
const SEM_LAYOUT: LayoutCaminho = { tit: [0, 0], casa: [[], 0], bot: [[], 0] }

function Caminhos({ config, play, disabled, marks, onPlay, onDecide, onSay, retrato }: Props) {
  const P = noPalco(retrato)
  const L = retrato ? L1.emPe : L1.largo
  const inicio = config.bota ?? 'direita'
  const caminhos = config.caminhos ?? []
  const feitos = play.feitos ?? [0, 0]
  const liberado = play.veredito != null
  const completo = (f: readonly number[]) => caminhos.every((c, i) => (f[i] ?? 0) >= c.length)
  const fim = completo(feitos)
  const decide = onDecide ?? onPlay
  const quem = config.placa?.quem === 'dede' ? 'o Dedé' : 'a Debinha'

  function passo(cam: number, k: number) {
    if (disabled) return
    if (!liberado) {
      onSay(`Primeiro responda: o que ${quem} diz vale sempre?`)
      return
    }
    if (fim) {
      onSay('Agora escolha o porquê.')
      return
    }
    const seq = caminhos[cam] ?? []
    const feito = feitos[cam] ?? 0
    const nome = COR_CAMINHO[cam]?.nome ?? ''
    if (feito >= seq.length) {
      onSay(`${nome} já terminou.`)
      return
    }
    if (k < feito) {
      onSay(`Esse passo já foi. Agora toque no passo ${feito + 1}.`)
      return
    }
    if (k > feito) {
      onSay(`Neste caminho, primeiro ${seq[feito] === 'girar' ? 'gira' : 'espelha'}.`)
      return
    }
    const next = feitos.map((n, i) => (i === cam ? n + 1 : n))
    if (completo(next)) {
      decide({ ...play, feitos: next })
      return
    }
    onPlay({ ...play, feitos: next })
    if (k + 1 < seq.length)
      onSay(
        seq[k] === 'girar'
          ? 'Girou um quarto de volta, como o ponteiro do relógio.'
          : 'Espelhou: esquerda e direita trocaram.',
      )
    else
      onSay(
        `${nome}: bico ${BICO[exploradorGirosBota(inicio, seq).aponta]}. Agora o outro caminho.`,
      )
  }

  return (
    <Palco retrato={retrato}>
      <SvgPagina retrato={retrato}>
        {retrato ? (
          [174, 366].flatMap((y) =>
            [107, 226].map((x) => <Seta key={`${x}-${y}`} x={x} y={y} w={34} sw={3} />),
          )
        ) : (
          <>
            {[48, 612].flatMap((x0) => [
              <Seta key={`${x0}-a`} x={x0 + 156} y={241} w={33} />,
              <Seta key={`${x0}-b`} x={x0 + 351} y={241} w={33} />,
            ])}
            <path
              d="M600 130 V450"
              stroke={COR_V.verdeMeio}
              strokeWidth={3}
              strokeDasharray="8 8"
            />
          </>
        )}
      </SvgPagina>
      {caminhos.map((seq, cam) => {
        const visual = COR_CAMINHO[cam] ?? COR_CAMINHO[0]
        const feito = feitos[cam] ?? 0
        const lay = L.caminhos[cam] ?? SEM_LAYOUT
        const [tx, ty] = lay.tit
        const [cx, cy] = lay.casa
        const [bx, by] = lay.bot
        const acabou = feito >= seq.length
        return (
          <div key={visual.nome}>
            <span
              aria-live="polite"
              style={{
                ...P(tx, ty),
                width: retrato ? 342 : 540,
                whiteSpace: 'nowrap',
                fontFamily: BALOO,
                fontWeight: 800,
                fontSize: retrato ? 17 : 23,
                color: visual.escura,
              }}
            >
              {acabou
                ? `${visual.nome} deu: bico ${BICO[exploradorGirosBota(inicio, seq).aponta]}`
                : `${visual.nome}: ${plano(seq)}`}
            </span>
            {[0, 1, 2].map((i) => (
              <Casa
                key={i}
                at={P(cx[i] ?? 0, cy)}
                s={L.s}
                bs={L.bs}
                bota={i <= feito ? exploradorGirosBota(inicio, seq.slice(0, i)) : null}
                cor={visual.cor}
                escura={visual.escura}
                destaque={fim && i === seq.length}
                retrato={retrato}
              />
            ))}
            {seq.map((p, k) => (
              <BotaoPasso
                // biome-ignore lint/suspicious/noArrayIndexKey: os passos fixos do caminho
                key={k}
                at={P(bx[k] ?? 0, by)}
                w={L.bw}
                h={L.bh}
                k={k}
                passo={p}
                feito={k < feito}
                proximo={liberado && k === feito}
                cor={visual.cor}
                escura={visual.escura}
                prefixo={`${visual.nome}, `}
                disabled={disabled}
                onClick={() => passo(cam, k)}
                retrato={retrato}
              />
            ))}
          </div>
        )
      })}
      {!liberado && config.placa ? (
        <div style={{ ...(retrato ? P(16, 492, 358) : P(48, 466, 1104)), zIndex: 35 }}>
          <PlacaConferir
            placa={config.placa}
            disabled={disabled}
            onResponder={(veredito) => {
              if (veredito === 'certo') {
                decide({ ...play, veredito })
                return
              }
              onPlay({ ...play, veredito })
              onSay('Vamos testar. Faça os dois caminhos, na ordem dos botões.')
            }}
          />
        </div>
      ) : null}
      <PorqueNoPalco
        porque={config.porque}
        escolha={play.porque}
        marks={marks}
        disabled={disabled}
        onEscolher={(porque) => decide({ ...play, porque })}
        topo={L.porque}
        retrato={retrato}
      />
    </Palco>
  )
}

// ── Desenho: o robô e o quadrado ──

const NOMES_CANTO = ['no começo', 'um lado depois', 'do outro lado', 'um lado antes'] as const
const MINI = [
  [10, 50],
  [10, 10],
  [50, 10],
  [50, 50],
] as const

/** O robô visto de cima, olhando para cima (o mesmo do Intermediário). */
function Robo() {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <rect
        x={4}
        y={38}
        width={20}
        height={34}
        rx={9}
        fill="#e8701a"
        stroke={TINTA}
        strokeWidth={3}
      />
      <rect
        x={76}
        y={38}
        width={20}
        height={34}
        rx={9}
        fill="#0f9a55"
        stroke={TINTA}
        strokeWidth={3}
      />
      <rect
        x={20}
        y={24}
        width={60}
        height={64}
        rx={16}
        fill="#b8c6dc"
        stroke={TINTA}
        strokeWidth={3.5}
      />
      <rect x={28} y={10} width={44} height={26} rx={10} fill={TINTA} />
      <circle cx={40} cy={23} r={5.5} fill="#5ee0ff" />
      <circle cx={60} cy={23} r={5.5} fill="#5ee0ff" />
      <path
        d="M50 46 L62 66 L38 66 Z"
        fill="#fff"
        stroke={TINTA}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** O desenho da carta-figura: o quadrado, o começo marcado e o robô num canto. */
function MiniQuadrado({ s, canto }: Readonly<{ s: number; canto: number }>) {
  const [cx, cy] = MINI[canto] ?? MINI[0]
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 60 60"
      aria-hidden="true"
      style={{ flex: 'none', display: 'block' }}
    >
      <rect
        x={10}
        y={10}
        width={40}
        height={40}
        fill="none"
        stroke={COR_V.verdeMeio}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      <rect
        x={3}
        y={43}
        width={14}
        height={14}
        rx={3}
        fill="#fff3c4"
        stroke="#e8a317"
        strokeWidth={2}
      />
      <circle cx={cx} cy={cy} r={7} fill={TINTA} />
      <circle cx={cx} cy={cy} r={3} fill="#5ee0ff" />
    </svg>
  )
}

function IconeAnda({ s }: Readonly<{ s: number }>) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" style={{ flex: 'none' }}>
      <path
        d="M12 20V5M6 11l6-6 6 6"
        fill="none"
        stroke="#fff"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function Ficha({
  fs,
  s,
  children,
  giro,
}: Readonly<{ fs: number; s: number; children: string; giro: boolean }>) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: fs < 20 ? 3 : 4,
        padding: fs < 20 ? '2px 6px 2px 3px' : '2px 10px 2px 6px',
        borderRadius: 12,
        background: COR_V.ok,
        color: '#fff',
        fontSize: fs,
      }}
    >
      {giro ? <IconeGiro s={s} /> : <IconeAnda s={s} />}
      {children}
    </span>
  )
}

function Quadrado({ config, play, disabled, marks, onPlay, onDecide, onSay, retrato }: Props) {
  const P = noPalco(retrato)
  const robo = config.robo ?? { at: [0, 4] as const, facing: 'cima' as const }
  const anda = config.anda ?? 2
  const vezes = config.vezes ?? 100
  const reps = play.reps ?? 0
  const fechou = reps >= EXPLORADOR_GIROS_CICLO
  const lado = config.malha ?? 5
  const G = retrato ? { x: 45, y: 110, c: 60 } : { x: 60, y: 136, c: 96 }
  const cantos = exploradorGirosCantos(robo, anda)
  const errou = marks.has('comeco')
  const decide = onDecide ?? onPlay
  const centro = ([x, y]: readonly [number, number]) =>
    `${G.x + x * G.c + G.c / 2} ${G.y + y * G.c + G.c / 2}`
  const rastro = Array.from({ length: Math.min(reps, EXPLORADOR_GIROS_CICLO) + 1 }, (_, i) =>
    centro(cantos[i % EXPLORADOR_GIROS_CICLO] ?? robo.at),
  )
  const [rx, ry] = cantos[reps % EXPLORADOR_GIROS_CICLO] ?? robo.at
  const pad = Math.round(G.c * 0.1)
  const giroInicial = { cima: 0, direita: 90, baixo: 180, esquerda: 270 }[robo.facing]
  const [sx, sy] = robo.at
  const tag = retrato ? { w: 84, h: 30, fs: 14 } : { w: 120, h: 38, fs: 19 }

  function umaRep() {
    if (disabled) return
    if (fechou) {
      onSay(`O quadrado já fechou. Agora escolha: e com ${vezes}?`)
      return
    }
    const agora = reps + 1
    onPlay({ ...play, reps: agora })
    if (agora === EXPLORADOR_GIROS_CICLO)
      onSay(
        `Voltou ao começo: ${EXPLORADOR_GIROS_CICLO} repetições fecham o quadrado. Depois de ${vezes} repetições, onde ele está?`,
      )
    else
      onSay(
        agora === 1
          ? `1 repetição: andou ${anda} e virou.`
          : `${agora} repetições. Ainda não voltou ao começo.`,
      )
  }

  return (
    <Palco retrato={retrato}>
      <span
        aria-hidden="true"
        style={{
          ...P(G.x, G.y, lado * G.c, lado * G.c),
          borderRadius: 14,
          backgroundColor: '#fff',
          backgroundImage:
            'linear-gradient(#c7d3e6 2px, transparent 2px), linear-gradient(90deg, #c7d3e6 2px, transparent 2px)',
          backgroundSize: `${G.c}px ${G.c}px`,
          boxShadow: `0 0 0 4px ${TINTA}`,
        }}
      />
      <span
        aria-hidden="true"
        className={cn(errou && 'animate-pulse')}
        style={{
          ...P(G.x + sx * G.c + 4, G.y + sy * G.c + 4, G.c - 8, G.c - 8),
          borderRadius: 10,
          background: '#fff3c4',
          boxShadow: 'inset 0 0 0 3px #e8a317',
        }}
      />
      {reps > 0 ? (
        <SvgPagina retrato={retrato}>
          <path
            d={rastro.map((p, i) => `${i ? 'L' : 'M'}${p}`).join(' ')}
            fill="none"
            stroke={COR_V.verdeMeio}
            strokeWidth={retrato ? 10 : 14}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </SvgPagina>
      ) : null}
      <span
        role="img"
        aria-label={`Robô depois de ${reps} repetições`}
        style={{
          ...P(G.x + rx * G.c + pad, G.y + ry * G.c + pad, G.c - 2 * pad, G.c - 2 * pad),
          transform: `rotate(${giroInicial + reps * 90}deg)`,
          zIndex: 20,
          transition: 'left .35s ease, top .35s ease, transform .35s ease',
        }}
      >
        <Robo />
      </span>
      {fechou ? (
        <span
          aria-hidden="true"
          className={cn('grid place-items-center', errou && 'animate-pulse')}
          style={{
            ...P(
              G.x + Math.round(1.5 * G.c) - tag.w / 2,
              G.y + Math.round(3.5 * G.c) - tag.h / 2,
              tag.w,
              tag.h,
            ),
            zIndex: 21,
            borderRadius: 10,
            background: '#fff3c4',
            boxShadow: '0 0 0 2px #e8a317',
            fontFamily: BALOO,
            fontWeight: 800,
            fontSize: tag.fs,
            color: TINTA,
          }}
        >
          {errou ? '4, 8, 12…' : String(EXPLORADOR_GIROS_CICLO)}
        </span>
      ) : null}
      {!retrato || !fechou ? (
        <div
          style={{
            ...(retrato ? P(24, 420, 342, 100) : P(600, 136, 540, 120)),
            boxSizing: 'border-box',
            borderRadius: retrato ? 18 : 24,
            background: '#fff',
            boxShadow: `0 0 0 3px ${VERDE.linha}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: retrato ? 8 : 10,
            padding: retrato ? '0 12px' : '0 20px',
            fontFamily: BALOO,
            fontWeight: 800,
            color: VERDE.texto,
          }}
        >
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: retrato ? 6 : 10,
              fontSize: retrato ? 16 : 26,
              whiteSpace: 'nowrap',
            }}
          >
            Repete:
            <Ficha fs={retrato ? 15 : 22} s={retrato ? 16 : 26} giro={false}>
              {`Anda ${anda}`}
            </Ficha>
            <Ficha fs={retrato ? 15 : 22} s={retrato ? 16 : 26} giro>
              Vira à direita
            </Ficha>
          </span>
          <span aria-live="polite" style={{ fontSize: retrato ? 18 : 22 }}>
            Repetições: <b style={{ fontSize: retrato ? 24 : 30 }}>{reps}</b>
          </span>
        </div>
      ) : null}
      {fechou ? (
        <>
          <Rotulo
            at={retrato ? P(24, 416) : P(600, 274)}
            largura={retrato ? undefined : 540}
            tamanho={retrato ? 19 : 26}
          >
            {retrato
              ? `E depois de ${vezes} repetições?`
              : `Depois de ${vezes} repetições, onde ele está?`}
          </Rotulo>
          <fieldset disabled={disabled} className="m-0 min-w-0 border-0 p-0">
            <legend className="sr-only">Escolha uma carta</legend>
            {NOMES_CANTO.map((txt, i) => {
              const on = play.canto === i
              const ruim = on && marks.has(`carta-${i}`)
              const x = retrato ? 24 + (i % 2) * 172 : 600 + (i % 2) * 279
              const y = retrato ? 448 + Math.floor(i / 2) * 104 : 356 + Math.floor(i / 2) * 110
              return (
                <button
                  key={txt}
                  type="button"
                  aria-label={txt}
                  aria-pressed={on}
                  onClick={() => decide({ ...play, canto: i })}
                  className={cn('transition active:translate-y-1', ruim && 'fg-wrong')}
                  style={{
                    ...P(x, y, retrato ? 150 : 265, 96),
                    zIndex: 30,
                    border: 0,
                    borderRadius: retrato ? 20 : 22,
                    background: ruim ? COR.vermelhoClaro : on ? COR.amareloClaro : '#fff',
                    boxShadow: ruim
                      ? '0 0 0 5px #cf3f36, 0 7px 0 5px #9e2a22'
                      : on
                        ? `0 0 0 5px ${COR.amarelo}, 0 7px 0 5px ${COR.amareloEscuro}`
                        : '0 0 0 3px #d6deea, 0 7px 0 3px #b9c6d9',
                    display: 'flex',
                    alignItems: 'center',
                    gap: retrato ? 6 : 12,
                    padding: retrato ? '0 6px' : '0 12px',
                    textAlign: 'left',
                    fontFamily: BALOO,
                    fontWeight: 800,
                    fontSize: retrato ? 16 : 20,
                    lineHeight: 1.05,
                    color: VERDE.texto,
                  }}
                >
                  <MiniQuadrado s={retrato ? 58 : 76} canto={i} />
                  <span style={retrato ? { width: 70 } : undefined}>{txt}</span>
                </button>
              )
            })}
          </fieldset>
        </>
      ) : (
        <AcaoV
          label="Uma repetição"
          primario
          disabled={disabled}
          onClick={umaRep}
          tamanho={retrato ? 26 : 30}
          at={retrato ? P(24, 540, 342, 64) : P(600, 276, 320, 84)}
        />
      )}
    </Palco>
  )
}

// ── Brinquedo do cartão: a bota com os passos do cartão ──

function Brinquedo({ config, play, disabled, onPlay, onSay, retrato }: Props) {
  const P = noPalco(retrato)
  const inicio = config.bota ?? 'direita'
  const seq = config.sequencia ?? []
  const passos = play.passos ?? 0
  const visual = COR_CAMINHO[0]
  const L = retrato
    ? { s: 100, bs: 80, casa: [24, 145, 266], cy: 150, bot: [24, 197], by: 290, bw: 169, bh: 64 }
    : {
        s: 180,
        bs: 146,
        casa: [200, 470, 740],
        cy: 170,
        bot: [200, 560],
        by: 400,
        bw: 330,
        bh: 110,
      }

  function passoT(k: number) {
    if (disabled || passos >= seq.length) return
    if (k !== passos) {
      onSay(
        passos === 0
          ? `No cartão, primeiro ${seq[0] === 'girar' ? 'gira' : 'espelha'}.`
          : `Já ${seq[0] === 'girar' ? 'girou. Agora espelhe' : 'espelhou. Agora gire'}.`,
      )
      return
    }
    const agora = passos + 1
    onPlay({ ...play, passos: agora })
    const bota = exploradorGirosBota(inicio, seq.slice(0, agora))
    if (agora === seq.length) onSay(`Bico ${BICO[bota.aponta]}! Volte ao cartão e escolha.`)
    else if (seq[k] === 'girar')
      onSay(`Girou: o bico aponta ${BICO[bota.aponta]} e o cano ${cano(bota)}. Agora espelhe.`)
    else onSay('Espelhou: esquerda e direita trocaram. Agora gire.')
  }

  return (
    <Palco retrato={retrato}>
      <SvgPagina retrato={retrato}>
        {retrato ? (
          <>
            <Seta x={128} y={200} w={14} sw={3} />
            <Seta x={249} y={200} w={14} sw={3} />
          </>
        ) : (
          <>
            <Seta x={390} y={260} w={70} />
            <Seta x={660} y={260} w={70} />
          </>
        )}
      </SvgPagina>
      <Rotulo at={retrato ? P(24, 112) : P(200, 122)} tamanho={retrato ? 19 : 28}>
        {seq[0] === 'girar' ? 'Primeiro gira, depois espelha.' : 'Primeiro espelha, depois gira.'}
      </Rotulo>
      {[0, 1, 2].map((i) => (
        <Casa
          key={i}
          at={P(L.casa[i] ?? 0, L.cy)}
          s={L.s}
          bs={L.bs}
          bota={i <= passos ? exploradorGirosBota(inicio, seq.slice(0, i)) : null}
          cor={visual.cor}
          escura={visual.escura}
          destaque={passos === seq.length && i === seq.length}
          retrato={retrato}
        />
      ))}
      {seq.map((p, k) => (
        <BotaoPasso
          // biome-ignore lint/suspicious/noArrayIndexKey: os passos fixos do cartão
          key={k}
          at={P(L.bot[k] ?? 0, L.by)}
          w={L.bw}
          h={L.bh}
          k={k}
          passo={p}
          feito={k < passos}
          proximo={k === passos}
          cor={visual.cor}
          escura={visual.escura}
          prefixo=""
          disabled={disabled}
          onClick={() => passoT(k)}
          retrato={retrato}
        />
      ))}
    </Palco>
  )
}

// ── A figura do cartão (R3) ──

export function GirosCartao({ config }: Readonly<{ config: FaiscaGameConfigOf<'giros'> }>) {
  const [ref, retrato] = useRetratoI2()
  if (!config.bota || !config.sequencia) return null
  const q =
    'A bota aponta para a direita. Gire um quarto de volta, como o relógio, e depois espelhe no espelho em pé. Como fica a bota?'
  const aria = `${q} Desenho: a bota com o bico para a direita, a seta curva do giro e o espelho em pé.`
  const cor = COR_CAMINHO[0]
  const espelho = (x: number, y: number, w: number, hh: number) => (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={hh}
        rx={6}
        fill="#d6f0ff"
        stroke={COR_V.cinza}
        strokeWidth={3}
      />
      <path
        d={`M${x + w * 0.3} ${y + hh * 0.15} l${w * 0.35} ${-w * 0.2} M${x + w * 0.3} ${y + hh * 0.3} l${w * 0.35} ${-w * 0.2}`}
        stroke="#fff"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <path
        d={`M${x + w / 2} ${y + hh} v10 M${x - 6} ${y + hh + 10} h${w + 12}`}
        stroke={COR_V.cinza}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </g>
  )
  const giro = (x: number, y: number, s: number) => (
    <g transform={`translate(${x} ${y}) scale(${(s / 24).toFixed(3)})`}>
      <path
        d="M5 18 A9 9 0 0 1 15 6"
        fill="none"
        stroke={TINTA}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <path
        d="M12 2.5 L16 6 L12 9.5"
        fill="none"
        stroke={TINTA}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  )
  const texto = (x: number, y: number, fs: number, txt: string, cinza = false) => (
    <text
      key={`${y}-${txt}`}
      x={x}
      y={y}
      textAnchor="middle"
      fontFamily={NUNITO}
      fontWeight={900}
      fontSize={fs}
      fill={cinza ? COR_V.cinza : TINTA}
    >
      {txt}
    </text>
  )
  return (
    <div ref={ref} className="w-full">
      {retrato ? (
        <svg
          role="img"
          aria-label={aria}
          viewBox="0 0 342 236"
          className="mx-auto h-auto w-full max-w-[342px]"
        >
          <rect width={342} height={236} rx={18} fill="#f2f8f4" />
          {[
            'A bota aponta para a direita. Gire',
            'um quarto de volta, como o relógio,',
            'e depois espelhe no espelho em pé.',
            'Como fica a bota?',
          ].map((l, i) => texto(171, 22 + i * 20, 16, l))}
          <g transform="translate(20 104)">
            <BotaFigura cor={cor.cor} escura={cor.escura} />
          </g>
          {giro(134, 118, 56)}
          {texto(162, 196, 13, '1. girar', true)}
          {espelho(232, 100, 40, 96)}
          {texto(252, 228, 13, '2. espelhar', true)}
          <text
            x={312}
            y={170}
            textAnchor="middle"
            fontFamily={BALOO}
            fontWeight={800}
            fontSize={40}
            fill={VERDE.texto}
          >
            ?
          </text>
        </svg>
      ) : (
        <svg role="img" aria-label={aria} viewBox="0 0 1104 262" className="h-auto w-full">
          <rect width={1104} height={262} rx={22} fill="#f2f8f4" />
          {texto(
            552,
            38,
            24,
            'A bota aponta para a direita. Gire um quarto de volta, como o relógio,',
          )}
          {texto(552, 70, 24, 'e depois espelhe no espelho em pé. Como fica a bota?')}
          <g transform="translate(250 92) scale(1.5)">
            <BotaFigura cor={cor.cor} escura={cor.escura} />
          </g>
          {giro(470, 110, 100)}
          {texto(520, 240, 20, '1. girar um quarto de volta', true)}
          {espelho(690, 92, 64, 130)}
          {texto(722, 256, 20, '2. espelhar', true)}
          <text
            x={880}
            y={196}
            textAnchor="middle"
            fontFamily={BALOO}
            fontWeight={800}
            fontSize={90}
            fill={VERDE.texto}
          >
            ?
          </text>
        </svg>
      )}
    </div>
  )
}
