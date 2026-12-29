'use client'

import type { FaiscaGameConfigOf, FaiscaGamePlayOf } from '@sistemazero/core/activity-games'
import {
  exploradorPesosCubes,
  exploradorPesosOpen,
} from '@sistemazero/core/activity-games/explorador/m3'
import { ArrowDown, Box } from 'lucide-react'
import { type CSSProperties, type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  M3_COR,
  M3_NUNITO,
  M3_TEXTO,
  M3Botao,
  M3Cena,
  M3FiguraCartao,
  M3Quadro,
  m3Extenso,
  m3Maiuscula,
} from './m3-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * E09 · A balança dos pesos escondidos (protótipo `E09-Balanca`). Objeto: dois sacos e 3 cubos
 * contra 11 cubos; tocar num cubo tira só dele (a balança pende e o cubo vai para “fora”), “Tirar
 * dos dois” tira um de cada lado (continua reta). Sem cubos soltos à esquerda, os sacos abrem e a
 * criança reparte os cubos da direita (tocar no saco, ou arrastar o cubo até ele); Conferir.
 * Desenho: duas melancias e a dica travada (1 melancia = 3 laranjas); a cesta de laranjas vai para o
 * prato; Conferir. Brinquedo do cartão: três bolas abertas e 12 cubos para repartir (apoio).
 */

type Config = FaiscaGameConfigOf<'pesos'>
type Play = FaiscaGamePlayOf<'pesos'>

const CUBO = 56

/**
 * As medidas do desenho da balança. `LARGO` é o de tela larga (960 × 352, as peças de 74, para elas
 * terem pelo menos 48 px num tablet deitado);
 * no contêiner estreito (celular em pé) vale o `retrato`: 310 de largura, pratos juntos, as peças
 * de 46 em fileiras de 3 e o prato fundo o bastante para a pilha mais alta.
 */
type Geo = Readonly<{
  W: number
  H: number
  px: number
  py: number
  braco: number
  fundo: number
  prato: number
  cubo: number
  passo: number
  porLinha: number
  dirX: number
  esqX: number
  escX: number
  saco: readonly [number, number]
  sacoPasso: number
  bola: number
  bolaPasso: number
  melao: readonly [number, number]
  melaoPasso: number
  mini: number
  miniPasso: readonly [number, number]
  miniDx: number
  miniDy: number
  posteFim: number
  baseY: readonly [number, number]
  baseMeia: readonly [number, number]
  poste: number
  bracoMeio: number
  bracoAltura: number
  pivo: number
  statusDy: number
  statusFonte: number
}>
const LARGO: Geo = {
  W: 960,
  H: 352,
  px: 480,
  py: 46,
  braco: 285,
  fundo: 240,
  prato: 390,
  cubo: 74,
  passo: 76,
  porLinha: 5,
  dirX: -189,
  esqX: 102,
  escX: -186,
  saco: [128, 153],
  sacoPasso: 132,
  bola: 108,
  bolaPasso: 118,
  melao: [124, 86],
  melaoPasso: 128,
  mini: 24,
  miniPasso: [28, 27],
  miniDx: 40,
  miniDy: 41,
  posteFim: 322,
  baseY: [312, 350],
  baseMeia: [80, 44],
  poste: 20,
  bracoMeio: 295,
  bracoAltura: 18,
  pivo: 28,
  statusDy: 44,
  statusFonte: 28,
}
// A balança de mesa da rodada dos sacos. A 600 px o alvo ainda tem mais de 44 px.
const MESA: Geo = {
  ...LARGO,
  W: 760,
  H: 354,
  px: 380,
  py: 20,
  braco: 200,
  fundo: 180,
  prato: 300,
  cubo: 58,
  passo: 60,
  dirX: -149,
  esqX: 68,
  escX: -118,
  saco: [90, 102],
  sacoPasso: 92,
  mini: 16,
  miniPasso: [19, 18],
  miniDx: 27,
  miniDy: 27,
}

function BalancaDeMesa({ g, ang }: Readonly<{ g: Geo; ang: number }>) {
  const fator = g.prato / 360
  const y = g.py + g.fundo + 64 * fator
  const altura = g.H - y
  return (
    <svg
      width={g.W}
      height={g.H}
      viewBox={`0 0 ${g.W} ${g.H}`}
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0 }}
    >
      <g transform={`translate(${g.px} ${y})`}>
        <path d={`M0 -4 L${altura * 0.58} ${altura * 0.86}H${-altura * 0.58}Z`} fill="#46536e" />
        <rect
          x={-altura}
          y={altura * 0.8}
          width={2 * altura}
          height={altura * 0.2}
          rx={altura * 0.1}
          fill="#26324c"
        />
        <path
          d={`M${-g.braco} 0H${g.braco}`}
          stroke="#46536e"
          strokeWidth={22 * fator}
          strokeLinecap="round"
          style={{ transform: `rotate(${ang}deg)`, transition: 'transform .45s ease' }}
        />
        {[-1, 1].map((lado) => (
          <g
            key={lado}
            style={{
              transform: `translate(${lado * g.braco}px, ${lado * g.braco * Math.sin((ang * Math.PI) / 180)}px)`,
              transition: 'transform .45s ease',
            }}
          >
            <g transform={`scale(${fator})`}>
              <path d="M0 0V-26" stroke="#46536e" strokeWidth="18" strokeLinecap="round" />
              <path
                d="M-172 -58h344q-6 44 -56 44h-232q-50 0 -56 -44z"
                fill={ang === 0 ? '#1b5cf3' : '#b85c00'}
              />
              <rect
                x="-180"
                y="-64"
                width="360"
                height="14"
                rx="7"
                fill={ang === 0 ? '#6e9bff' : '#ffab4f'}
              />
            </g>
          </g>
        ))}
        <circle r={21 * fator} fill="#ffc02e" />
        <circle r={9 * fator} fill="#b98100" />
      </g>
    </svg>
  )
}

function retrato(config: Config): Geo {
  const direita =
    config.stage === 'desenho' ? (config.basket ?? 0) : Math.max(config.rightCubes ?? 0, 1)
  const fileiras = Math.ceil(direita / 3)
  const fundo = Math.max(fileiras * 48, 56, (config.leftCubes ?? 0) * 48) + 12
  const py = 32
  const posteFim = py + fundo + 28
  return {
    W: 310,
    H: posteFim + 20,
    px: 155,
    py,
    braco: 80,
    fundo,
    prato: 150,
    cubo: 46,
    passo: 48,
    porLinha: 3,
    dirX: -71,
    esqX: 25,
    escX: -71,
    saco: [46, 55],
    sacoPasso: 48,
    bola: 46,
    bolaPasso: 48,
    melao: [68, 47],
    melaoPasso: 70,
    mini: 9,
    miniPasso: [11, 10],
    miniDx: 16,
    miniDy: 17,
    posteFim,
    baseY: [posteFim - 6, posteFim + 18],
    baseMeia: [44, 26],
    poste: 10,
    bracoMeio: 104,
    bracoAltura: 10,
    pivo: 18,
    statusDy: 30,
    statusFonte: 18,
  }
}

const ESCONDIDO = {
  saco: { um: 'saco', varios: 'sacos', num: 'num saco', iguais: 'Os sacos são iguais' },
  melao: {
    um: 'melancia',
    varios: 'melancias',
    num: 'numa melancia',
    iguais: 'As melancias são iguais',
  },
  bola: { um: 'bola', varios: 'bolas', num: 'numa bola', iguais: 'As bolas são iguais' },
} as const

export function CuboM3({ size = CUBO }: Readonly<{ size?: number }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      <rect
        x="3"
        y="3"
        width="50"
        height="50"
        rx="9"
        fill="#ffc02e"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <path d="M10 14 H 34" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
    </svg>
  )
}
function CuboDaMesa({ size }: Readonly<{ size: number }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 38 38" aria-hidden="true">
      <rect x="3" y="3" width="32" height="34" rx="6" fill="#ffb02e" />
      <rect x="3" y="3" width="32" height="8" rx="4" fill="#ffd27a" />
    </svg>
  )
}
function Fantasma({ size = CUBO }: Readonly<{ size?: number }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      <rect
        x="4"
        y="4"
        width="48"
        height="48"
        rx="9"
        fill="none"
        stroke="#b9a7ee"
        strokeWidth="3"
        strokeDasharray="6 5"
      />
    </svg>
  )
}
function Saco({ aberto, w = 116, h = 138 }: Readonly<{ aberto: boolean; w?: number; h?: number }>) {
  return (
    <svg width={w} height={h} viewBox="0 0 100 120" aria-hidden="true">
      {aberto ? (
        <>
          <path
            d="M14 40 Q 2 112 50 116 Q 98 112 86 40 Z"
            fill="#d9a066"
            stroke="#7a4f22"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <ellipse
            cx="50"
            cy="40"
            rx="36"
            ry="11"
            fill="#7a4f22"
            stroke="#7a4f22"
            strokeWidth="3.5"
          />
        </>
      ) : (
        <g transform="translate(50 114) scale(.94)">
          <path
            d="M-44 0C-66 -50 -44 -82 -20 -90H20C44 -82 66 -50 44 0Q0 8 -44 0z"
            fill="#d9a766"
          />
          <path d="M20 -90C44 -82 66 -50 44 0Q34 2 22 3C40 -40 34 -74 8 -90z" fill="#c48f4c" />
          <path d="M-22 -92Q0 -120 22 -92z" fill="#e6bd85" />
          <rect x="-24" y="-98" width="48" height="12" rx="6" fill="#a5662a" />
          <circle cx="0" cy="-42" r="22" fill="#fff6e2" />
          <text
            x="0"
            y="-32"
            textAnchor="middle"
            style={{
              fontFamily: M3_TEXTO.fontFamily,
              fontWeight: 800,
              fontSize: 28,
              fill: '#7a4a21',
            }}
          >
            ?
          </text>
        </g>
      )}
    </svg>
  )
}
export function BolaM3({ aberta, size = 92 }: Readonly<{ aberta?: boolean; size?: number }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 92 92" aria-hidden="true">
      {aberta ? (
        <circle
          cx="46"
          cy="46"
          r="42"
          fill="#fde1ee"
          stroke="#f368a6"
          strokeWidth="5"
          strokeDasharray="10 6"
        />
      ) : (
        <>
          <circle cx="46" cy="46" r="42" fill="#f368a6" stroke="#0f1a33" strokeWidth="3.5" />
          <path d="M8 40 Q 46 56 84 40" stroke="#fff" strokeWidth="6" fill="none" opacity=".6" />
        </>
      )}
    </svg>
  )
}
const MELAO = (
  <>
    <ellipse cx="65" cy="45" rx="60" ry="40" fill="#2e9d57" stroke="#1d6b3b" strokeWidth="4" />
    <path
      d="M26 18 q 8 27 0 54 M50 7 q 9 38 0 76 M78 7 q 9 38 0 76 M102 18 q 8 27 0 54"
      stroke="#1d6b3b"
      strokeWidth="5"
      fill="none"
      strokeLinecap="round"
    />
    <ellipse cx="44" cy="24" rx="14" ry="6" fill="#fff" opacity=".3" />
  </>
)
const LARANJA = (
  <>
    <circle cx="28" cy="30" r="24" fill="#ff8a1f" stroke="#b45a07" strokeWidth="3" />
    <circle cx="20" cy="22" r="4" fill="#ffc27a" />
    <ellipse cx="36" cy="7" rx="9" ry="4.5" fill="#45a85f" transform="rotate(-20 36 7)" />
  </>
)
function Laranja({ size }: Readonly<{ size?: number }>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      aria-hidden="true"
      className={size ? undefined : 'size-full'}
    >
      {LARANJA}
    </svg>
  )
}

/** 0, 1, 2… (as peças iguais têm a posição como nome). */
const lista = (n: number) => Array.from({ length: n }, (_, i) => i)

/** A inclinação da balança (graus), como no canvas: até 9°, o lado mais pesado desce. */
function inclinacao(dif: number) {
  return dif === 0 ? 0 : -Math.sign(dif) * Math.min(9, 3 + Math.abs(dif) * 1.5)
}

export function PesosGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'pesos'>) {
  const [treme, setTreme] = useState<readonly string[]>([])
  const toy = mode === 'toy'
  const nome = ESCONDIDO[config.hidden]
  const aberto = exploradorPesosOpen(config, play)
  const total = exploradorPesosCubes(config, play)
  const usados = play.fill.reduce((a, b) => a + b, 0)
  const [t0, t1] = play.taken
  const retirados =
    t0 !== t1
      ? `Saíram ${t0} ≠ ${t1}`
      : t0 === 0
        ? 'Nenhum saiu ainda'
        : t0 === 1
          ? 'Saiu 1 de cada lado'
          : `Saíram ${t0} de cada lado`
  const esquerda = (config.leftCubes ?? 0) - t0
  const direita = (config.rightCubes ?? 0) - t1
  const fora = t0 > t1 ? 'L' : t1 > t0 ? 'R' : null
  const dif =
    config.stage === 'objeto'
      ? t1 - t0
      : config.stage === 'desenho'
        ? config.count * (config.per ?? 0) - play.pan
        : 0
  const ang = inclinacao(dif)
  const tremendo = (id: string) => marks.has(id) || treme.includes(id)

  const mexer = (next: Play, fala?: string) => {
    setTreme([])
    onPlay(next)
    if (fala) onSay(fala)
  }
  const avisar = (fala: string, ids: readonly string[] = []) => {
    setTreme(ids)
    onSay(fala)
  }

  // ── Objeto: tirar cubos ──
  const depois = (taken: readonly [number, number], fala: string) => {
    const left = (config.leftCubes ?? 0) - taken[0]
    if (left === 0 && taken[0] === taken[1]) {
      const sobra = (config.rightCubes ?? 0) - taken[1]
      mexer(
        { ...play, taken },
        `Só os ${nome.varios} ficaram: valem ${sobra} cubos. Toque nos ${nome.varios} e reparta os ${sobra} cubos.`,
      )
      return
    }
    mexer({ ...play, taken }, fala)
  }
  const tirarUm = (lado: 'L' | 'R') => {
    if (fora === lado) {
      avisar('Agora não está igual! Devolva o cubo ou tire um do outro lado.', ['balanca'])
      return
    }
    const taken: [number, number] = lado === 'L' ? [t0 + 1, t1] : [t0, t1 + 1]
    if (fora) depois(taken, 'Tirou um de cada lado: ficou reta de novo!')
    else mexer({ ...play, taken }, 'Agora não está igual! A balança pendeu.')
  }
  const tirarDois = () => {
    if (fora) {
      avisar('A balança não está igual. Devolva o cubo primeiro.', ['balanca'])
      return
    }
    if (esquerda === 0) {
      onSay(`Do lado dos ${nome.varios} não há mais cubos.`)
      return
    }
    depois([t0 + 1, t1 + 1], 'Tirou um de cada lado: continua reta!')
  }
  const devolver = () => {
    if (!fora) return
    const taken: [number, number] = fora === 'L' ? [t0 - 1, t1] : [t0, t1 - 1]
    mexer({ ...play, taken }, 'Devolveu. A balança ficou reta de novo.')
  }

  // ── Repartir nos escondidos (objeto aberto e brinquedo) ──
  const encher = (k: number) => {
    if (!aberto) {
      onSay(`O ${nome.um} está fechado. Deixe só os ${nome.varios} na balança para descobrir.`)
      return
    }
    if (usados >= total) {
      onSay(
        toy
          ? 'Todos os cubos já estão dentro. Reparta de novo se precisar.'
          : 'Todos os cubos já estão dentro. Toque em Conferir ou reparta de novo.',
      )
      return
    }
    const fill = play.fill.map((n, i) => (i === k ? n + 1 : n))
    const next = { ...play, fill }
    if (toy && usados + 1 === total) {
      setTreme([])
      onPlay(next)
      if (fill.every((n) => n === fill[0]))
        onSay(
          `${m3Maiuscula(m3Extenso(fill[0] ?? 0))} cubos em cada ${nome.um}! Volte ao cartão e escolha.`,
        )
      else {
        setTreme(fill.map((_, i) => `escondido-${i}`))
        onSay(
          `${nome.iguais}: o mesmo em cada um${config.hidden === 'bola' ? 'a' : ''}. Reparta de novo.`,
        )
      }
      return
    }
    mexer(next, String(fill[k]))
  }
  const esvaziar = () =>
    mexer({ ...play, fill: play.fill.map(() => 0) }, 'Os cubos voltaram. Reparta de novo.')

  // ── Desenho: laranjas ──
  const laranja = (por: boolean) => {
    if (por && play.pan >= (config.basket ?? 0)) return
    if (!por && play.pan <= 0) return
    mexer({ ...play, pan: play.pan + (por ? 1 : -1) })
  }

  const drag = useFaiscaDrag(
    (item, alvo) => {
      if (item.startsWith('laranja-cesta') && alvo === 'prato') laranja(true)
      else if (item.startsWith('laranja-prato') && alvo === 'cesta') laranja(false)
      else if (item.startsWith('cubo-') && alvo.startsWith('escondido-'))
        encher(Number(alvo.slice('escondido-'.length)))
    },
    {
      pode: (item, alvo) =>
        item.startsWith('laranja-cesta')
          ? alvo === 'prato'
          : item.startsWith('laranja-prato')
            ? alvo === 'cesta'
            : alvo.startsWith('escondido-'),
    },
  )

  // ── O desenho (com as medidas do canvas, ou em retrato) ──
  const mesa =
    config.stage === 'objeto' &&
    config.hidden === 'saco' &&
    config.count <= 2 &&
    (config.leftCubes ?? 0) <= 3 &&
    (config.rightCubes ?? 0) <= 15
  const Cubo = mesa ? CuboDaMesa : CuboM3
  const status = dif === 0
  const desenhar = (g: Geo) => {
    const dy = g.braco * Math.sin((ang * Math.PI) / 180)
    const ponta = {
      L: { x: g.px - g.braco, y: g.py - dy },
      R: { x: g.px + g.braco, y: g.py + dy },
    }
    const prato = { L: ponta.L.y + g.fundo, R: ponta.R.y + g.fundo }
    const pecas: ReactNode[] = []
    const naDir = (k: number) => ({
      x: ponta.R.x + g.dirX + (k % g.porLinha) * g.passo,
      y: prato.R - g.passo * (Math.floor(k / g.porLinha) + 1),
    })
    const peca = (
      key: string,
      x: number,
      y: number,
      w: number,
      h: number,
      conteudo: ReactNode,
      extra: Readonly<{
        label?: string
        onTap?: () => void
        drag?: string
        drop?: string
        className?: string
        style?: CSSProperties
      }> = {},
    ) => {
      const bind = extra.drag ? drag.bind(extra.drag, disabled) : null
      const estilo: CSSProperties = {
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        transition: drag.dragging === extra.drag ? 'none' : 'left .45s ease, top .45s ease',
        zIndex: drag.dragging && drag.dragging === extra.drag ? 50 : 20,
        ...extra.style,
      }
      pecas.push(
        extra.onTap ? (
          <div key={key} data-fg-drop={extra.drop} className={extra.className} style={estilo}>
            <button
              type="button"
              aria-label={extra.label}
              disabled={disabled}
              {...(bind ?? {})}
              onClick={bind ? drag.tap(extra.onTap) : extra.onTap}
              className="grid size-full touch-none place-items-center rounded-2xl border-0 bg-transparent p-0 disabled:cursor-default"
              style={bind?.style}
            >
              {conteudo}
            </button>
          </div>
        ) : (
          <div
            key={key}
            data-fg-drop={extra.drop}
            aria-hidden="true"
            className={extra.className}
            style={{ ...estilo, pointerEvents: 'none' }}
          >
            {conteudo}
          </div>
        ),
      )
    }

    if (config.stage === 'desenho') {
      for (let k = 0; k < config.count; k++)
        peca(
          `m${k}`,
          ponta.L.x + k * g.melaoPasso - (config.count * g.melaoPasso) / 2,
          prato.L - g.melao[1],
          g.melao[0],
          g.melao[1],
          <svg width={g.melao[0]} height={g.melao[1]} viewBox="0 0 130 90" aria-hidden="true">
            {MELAO}
          </svg>,
          {
            label: 'Melancia',
            onTap: () =>
              onSay(`Uma melancia pesa o mesmo que ${m3Extenso(config.per ?? 0)} laranjas.`),
            className: tremendo(`escondido-${k}`) ? 'fg-m3-pisca' : undefined,
          },
        )
      for (let k = 0; k < play.pan; k++) {
        const p = naDir(k)
        peca(`l${k}`, p.x, p.y, g.cubo, g.cubo, <Laranja size={g.cubo} />, {
          label: 'Laranja no prato, toque para tirar',
          onTap: () => laranja(false),
          drag: `laranja-prato-${k}`,
        })
      }
    } else {
      const fechados = config.stage === 'objeto' && !aberto
      for (let k = 0; k < config.count; k++) {
        const bola = config.hidden === 'bola'
        const w = bola ? g.bola : g.saco[0]
        const h = bola ? g.bola : g.saco[1]
        const passo = bola ? g.bolaPasso : g.sacoPasso
        // Com cubos soltos no prato, os escondidos começam na ponta; sozinhos, ficam no meio.
        const x =
          ponta.L.x + k * passo + ((config.leftCubes ?? 0) ? g.escX : -(config.count * passo) / 2)
        const y = prato.L - h
        const n = play.fill[k] ?? 0
        const desenho = bola ? (
          <BolaM3 aberta size={g.bola} />
        ) : (
          <Saco aberto={!fechados} w={w} h={h} />
        )
        peca(`p${k}`, x, y, w, h, desenho, {
          label: fechados
            ? `${m3Maiuscula(nome.um)} fechado`
            : `${m3Maiuscula(nome.um)} ${k + 1} ${bola ? 'aberta' : 'aberto'} com ${n} cubos`,
          onTap: () => encher(k),
          drop: `escondido-${k}`,
          className: tremendo(`escondido-${k}`) ? 'fg-wrong' : undefined,
          style: {
            zIndex: 12,
            borderRadius: g.cubo / 3,
            boxShadow: fechados ? 'none' : `0 0 0 ${g.cubo > 50 ? 4 : 3}px ${M3_COR.amarelo}`,
          },
        })
        // Os cubos dentro, pequenos, de três em três.
        const x0 = x + w / 2 - g.miniDx
        const y0 = y + h - g.miniDy - (bola ? 2 : 0)
        for (let i = 0; i < n; i++)
          pecas.push(
            <span
              key={`mini-${k}-${i}`}
              aria-hidden="true"
              className="fg-pop"
              style={{
                position: 'absolute',
                left: x0 + (i % 3) * g.miniPasso[0],
                top: y0 - Math.floor(i / 3) * g.miniPasso[1],
                width: g.mini,
                height: g.mini,
                borderRadius: g.mini / 4,
                background: M3_COR.amarelo,
                boxShadow: `0 0 0 2px ${M3_COR.tinta}`,
                zIndex: 30,
                pointerEvents: 'none',
              }}
            />,
          )
      }
      for (let k = 0; k < esquerda; k++)
        peca(
          `e${k}`,
          ponta.L.x + g.esqX,
          prato.L - g.passo * (k + 1),
          g.cubo,
          g.cubo,
          <Cubo size={g.cubo} />,
          {
            label: 'Cubo da esquerda',
            onTap: () => tirarUm('L'),
          },
        )
      const fantasmas = aberto ? usados : 0
      for (let k = 0; k < direita; k++) {
        const p = naDir(k)
        const fantasma = k >= direita - fantasmas
        if (fantasma) peca(`d${k}`, p.x, p.y, g.cubo, g.cubo, <Fantasma size={g.cubo} />)
        else
          peca(`d${k}`, p.x, p.y, g.cubo, g.cubo, <Cubo size={g.cubo} />, {
            label: 'Cubo da direita',
            onTap: aberto
              ? () => onSay(`Toque ${nome.num} para pôr um cubo dentro.`)
              : () => tirarUm('R'),
            drag: aberto ? `cubo-${k}` : undefined,
          })
      }
    }

    const esc = g.prato / 320
    return (
      <M3Quadro largura={g.W} altura={g.H} className="mx-auto">
        {mesa ? (
          <BalancaDeMesa g={g} ang={ang} />
        ) : (
          <>
            <svg
              aria-hidden="true"
              width={g.W}
              height={g.H}
              viewBox={`0 0 ${g.W} ${g.H}`}
              style={{ position: 'absolute', inset: 0 }}
            >
              <path
                d={`M${g.px} ${g.py + 10} L ${g.px} ${g.posteFim}`}
                stroke={M3_COR.escura}
                strokeWidth={g.poste}
                strokeLinecap="round"
              />
              <path
                d={`M${g.px - g.baseMeia[0]} ${g.baseY[1]} L ${g.px + g.baseMeia[0]} ${g.baseY[1]} L ${g.px + g.baseMeia[1]} ${g.baseY[0]} L ${g.px - g.baseMeia[1]} ${g.baseY[0]} Z`}
                style={{ fill: M3_COR.escura }}
              />
            </svg>
            {(['L', 'R'] as const).map((lado) => (
              <div
                key={lado}
                aria-hidden="true"
                data-fg-drop={lado === 'R' && config.stage === 'desenho' ? 'prato' : undefined}
                style={{
                  position: 'absolute',
                  left: ponta[lado].x - g.prato / 2,
                  top: ponta[lado].y,
                  width: g.prato,
                  height: g.fundo + 22,
                  zIndex: 5,
                  transition: 'left .45s ease, top .45s ease',
                }}
              >
                <svg
                  width={g.prato}
                  height={g.fundo + 22}
                  viewBox={`0 0 ${g.prato} ${g.fundo + 22}`}
                  aria-hidden="true"
                >
                  <path
                    d={`M${g.prato / 2} 0 L ${12 * esc} ${g.fundo} M${g.prato / 2} 0 L ${g.prato - 12 * esc} ${g.fundo}`}
                    stroke="#8b6cc4"
                    strokeWidth={esc < 1 ? 3 : 4}
                  />
                  <path
                    d={`M0 ${g.fundo} Q ${g.prato / 2} ${g.fundo + 40 * esc} ${g.prato} ${g.fundo} Z`}
                    style={{ fill: M3_COR.lilas }}
                  />
                  <path
                    d={`M0 ${g.fundo} L ${g.prato} ${g.fundo}`}
                    stroke={M3_COR.escura}
                    strokeWidth={esc < 1 ? 5 : 7}
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            ))}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: g.px - g.bracoMeio,
                top: g.py - g.bracoAltura / 2,
                width: 2 * g.bracoMeio,
                height: g.bracoAltura,
                borderRadius: g.bracoAltura / 2,
                background: '#8b6cc4',
                boxShadow: `inset 0 -${Math.round(g.bracoAltura / 3.6)}px 0 #6b4f9e`,
                transform: `rotate(${ang.toFixed(1)}deg)`,
                transition: 'transform .45s ease',
                zIndex: 6,
              }}
            />
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: g.px - g.pivo / 2,
                top: g.py - g.pivo / 2,
                width: g.pivo,
                height: g.pivo,
                borderRadius: '50%',
                background: M3_COR.amarelo,
                border: `${g.pivo > 20 ? 4 : 3}px solid ${M3_COR.amareloEscuro}`,
                boxSizing: 'border-box',
                zIndex: 7,
              }}
            />
          </>
        )}
        <span
          role="status"
          className={cn(mesa && 'sr-only', tremendo('balanca') && 'fg-wrong')}
          style={{
            ...M3_TEXTO,
            position: 'absolute',
            left: g.px - 100,
            top: g.py - g.statusDy,
            width: mesa ? 1 : 200,
            textAlign: 'center',
            fontSize: g.statusFonte,
            color: status ? M3_COR.verdeEscuro : M3_COR.vermelho,
            zIndex: 7,
          }}
        >
          {status ? 'igual' : 'diferente'}
        </span>
        {pecas}
      </M3Quadro>
    )
  }
  const vertical = retrato(config)
  const balanca = (
    <>
      <div className="w-full min-w-0 @max-[599px]/m3:hidden">{desenhar(mesa ? MESA : LARGO)}</div>
      <div className="hidden w-full @max-[599px]/m3:block" data-m3-retrato="">
        {desenhar(mesa ? { ...vertical, H: vertical.H + 40 } : vertical)}
      </div>
    </>
  )

  // ── Embaixo da balança ──
  const selo = (
    <span role="status" className="kz-selo" style={{ background: '#fff', color: 'var(--sz-ink)' }}>
      <Box size={22} aria-hidden="true" />
      {retirados}
    </span>
  )
  let baixo: ReactNode = null
  if (config.stage === 'objeto' && !aberto) {
    const bandeja = (lado: 'L' | 'R') => (
      <div
        className={cn(
          'flex items-center gap-2 @max-[599px]/m3:flex-col @max-[599px]/m3:gap-1',
          lado === 'R' && 'flex-row-reverse',
        )}
      >
        <span style={{ fontFamily: M3_NUNITO, fontWeight: 900, fontSize: 24, color: M3_COR.cinza }}>
          fora
        </span>
        <div
          className={cn(
            'grid h-20 w-[104px] place-items-center rounded-[22px] bg-white @max-[599px]/m3:h-16 @max-[599px]/m3:w-[72px]',
            tremendo('balanca') && 'fg-wrong',
          )}
          style={{ boxShadow: `inset 0 0 0 3px ${M3_COR.lilas}` }}
        >
          <button
            type="button"
            aria-label="Cubo fora da balança, toque para devolver"
            disabled={disabled}
            onClick={devolver}
            className="grid size-16 place-items-center rounded-2xl border-0 bg-transparent p-0 @max-[599px]/m3:size-14"
          >
            <Cubo size={CUBO} />
          </button>
        </div>
      </div>
    )
    baixo = (
      <div
        className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-end gap-3"
        style={{ maxWidth: LARGO.W }}
      >
        {fora === 'L' ? bandeja('L') : <span />}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <M3Botao
            label="Tirar dos dois lados"
            onClick={tirarDois}
            disabled={disabled}
            style={{ fontSize: 'clamp(17px, 3.4cqi, 24px)' }}
            className="min-h-14 flex-wrap px-4"
          >
            <ArrowDown
              className="hidden @[440px]/m3:block"
              size={28}
              strokeWidth={3}
              aria-hidden="true"
            />
            Tirar dos dois lados
          </M3Botao>
          {selo}
        </div>
        {fora === 'R' ? bandeja('R') : <span />}
      </div>
    )
  } else if (config.stage === 'desenho') {
    const naCesta = (config.basket ?? 0) - play.pan
    baixo = (
      <div className="flex w-full flex-wrap items-end justify-between gap-4 @min-[600px]/m3:w-[356px] @min-[600px]/m3:shrink-0 @min-[600px]/m3:justify-center @min-[600px]/m3:gap-3">
        <div className="w-[330px] max-w-full @max-[599px]/m3:w-[120px]">
          <M3Quadro largura={330} altura={150}>
            <div
              role="img"
              aria-label={`Dica: uma melancia pesa o mesmo que ${m3Extenso(config.per ?? 0)} laranjas`}
              style={{
                width: 330,
                height: 150,
                borderRadius: 24,
                background: '#fff',
                boxShadow: `0 0 0 3px ${M3_COR.amarelo}, 0 6px 0 3px ${M3_COR.amareloEscuro}`,
              }}
            >
              <svg width="330" height="150" viewBox="0 0 330 150" aria-hidden="true">
                <g transform="translate(296 10)">
                  <rect
                    x="0"
                    y="10"
                    width="22"
                    height="18"
                    rx="4"
                    fill="#ffc02e"
                    stroke="#b98100"
                    strokeWidth="3"
                  />
                  <path
                    d="M5 10 v-3 a6 6 0 0 1 12 0 v3"
                    stroke="#b98100"
                    strokeWidth="3.5"
                    fill="none"
                  />
                </g>
                <path
                  d="M165 30 V 128"
                  stroke={M3_COR.escura}
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <path d="M130 138 H 200 L 186 124 H 144 Z" style={{ fill: M3_COR.escura }} />
                <rect x="30" y="26" width="270" height="9" rx="4" fill="#8b6cc4" />
                <circle cx="165" cy="30" r="7" fill="#ffc02e" stroke="#b98100" strokeWidth="3" />
                <path d="M18 104 Q 80 122 142 104 Z" style={{ fill: M3_COR.lilas }} />
                <path d="M188 104 Q 250 122 312 104 Z" style={{ fill: M3_COR.lilas }} />
                <path
                  d="M80 34 L 22 104 M80 34 L 138 104 M250 34 L 192 104 M250 34 L 308 104"
                  stroke="#8b6cc4"
                  strokeWidth="2.5"
                />
                <g transform="translate(46 54) scale(.52)">{MELAO}</g>
                {lista(config.per ?? 0).map((i) => (
                  <g
                    key={i}
                    transform={`translate(${250 - ((config.per ?? 0) * 30) / 2 + i * 30 - 4} 74) scale(.5)`}
                  >
                    {LARANJA}
                  </g>
                ))}
              </svg>
            </div>
          </M3Quadro>
        </div>
        <div className="flex flex-col items-center gap-1">
          <span
            style={{ fontFamily: M3_NUNITO, fontWeight: 900, fontSize: 21, color: M3_COR.cinza }}
          >
            cesta de laranjas
          </span>
          <div
            data-fg-drop="cesta"
            className="flex min-h-[132px] w-[354px] flex-wrap content-start gap-1 rounded-[22px] p-2 @max-[599px]/m3:min-h-0 @max-[599px]/m3:w-[170px]"
            style={{
              background: '#fbe6c8',
              boxShadow: 'inset 0 0 0 3px #e0b77a',
            }}
          >
            {Array.from({ length: naCesta }, (_, k) => {
              const bind = drag.bind(`laranja-cesta-${k}`, disabled)
              return (
                <button
                  // biome-ignore lint/suspicious/noArrayIndexKey: laranjas iguais da cesta
                  key={k}
                  type="button"
                  aria-label="Laranja na cesta, toque para pôr no prato"
                  disabled={disabled}
                  {...bind}
                  onClick={drag.tap(() => laranja(true))}
                  className="grid size-16 touch-none place-items-center rounded-2xl border-0 bg-transparent p-0 @max-[599px]/m3:size-[48px]"
                  style={bind.style}
                >
                  <Laranja />
                </button>
              )
            })}
          </div>
        </div>
      </div>
    )
  } else {
    baixo = (
      <M3Botao
        label="Repartir de novo"
        onClick={esvaziar}
        disabled={disabled || usados === 0}
        className="@max-[599px]/m3:min-h-12"
      >
        Repartir de novo
      </M3Botao>
    )
  }

  return (
    <M3Cena sobreCenario={mesa}>
      {/* Na tela larga, a dica e a cesta ficam ao lado da balança: embaixo, tudo encolhia para caber. */}
      <div
        className={cn(
          'flex flex-col items-center gap-3',
          config.stage === 'desenho' && '@min-[600px]/m3:flex-row',
        )}
      >
        {balanca}
        {baixo}
        {config.stage === 'objeto' && aberto ? selo : null}
      </div>
    </M3Cena>
  )
}

/** O cartão: três bolas iguais pesam o mesmo que 12 cubos. */
export function figuraPesos(config: Config): ReactNode {
  if (!config.card) return null
  const n = config.count
  const cubos = config.rightCubes ?? 0
  const porLinha = Math.min(6, cubos)
  return (
    <M3FiguraCartao
      label={`Balança equilibrada: ${m3Extenso(n)} bolas iguais de um lado e ${cubos} cubos do outro.`}
      topo={45}
    >
      <path
        d="M552 80 V 236"
        strokeWidth="12"
        strokeLinecap="round"
        style={{ stroke: M3_COR.escura }}
      />
      <path d="M500 252 H 604 L 584 232 H 520 Z" style={{ fill: M3_COR.escura }} />
      <rect x="370" y="74" width="364" height="12" rx="6" fill="#8b6cc4" />
      <circle cx="552" cy="80" r="10" fill="#ffc02e" stroke="#b98100" strokeWidth="4" />
      <path
        d="M392 80 L 302 206 M392 80 L 482 206 M712 80 L 622 206 M712 80 L 802 206"
        stroke="#8b6cc4"
        strokeWidth="3"
      />
      <path d="M290 206 Q 392 230 494 206 Z" style={{ fill: M3_COR.lilas }} />
      <path
        d="M290 206 H 494"
        strokeWidth="5"
        strokeLinecap="round"
        style={{ stroke: M3_COR.escura }}
      />
      <path d="M610 206 Q 712 230 814 206 Z" style={{ fill: M3_COR.lilas }} />
      <path
        d="M610 206 H 814"
        strokeWidth="5"
        strokeLinecap="round"
        style={{ stroke: M3_COR.escura }}
      />
      {Array.from({ length: n }, (_, k) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: bolas iguais
        <g key={`b${k}`} transform={`translate(${392 - (n * 62) / 2 + k * 62 + 3} 150) scale(.6)`}>
          <BolaM3 />
        </g>
      ))}
      {lista(cubos).map((k) => (
        <g
          key={`c${k}`}
          transform={`translate(${712 - (porLinha * 33) / 2 + (k % porLinha) * 33} ${172 - Math.floor(k / porLinha) * 33}) scale(${31 / 56})`}
        >
          <CuboM3 />
        </g>
      ))}
    </M3FiguraCartao>
  )
}
