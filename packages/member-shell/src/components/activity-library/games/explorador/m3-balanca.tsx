'use client'

import type { FaiscaGameConfigOf, FaiscaGamePlayOf } from '@sistemazero/core/activity-games'
import {
  exploradorPesosCubes,
  exploradorPesosOpen,
} from '@sistemazero/core/activity-games/explorador/m3'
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
 * Desenho: dois melões e a dica travada (1 melão = 3 laranjas); a cesta de laranjas vai para o
 * prato; Conferir. Brinquedo do cartão: três bolas abertas e 12 cubos para repartir (apoio).
 */

type Config = FaiscaGameConfigOf<'pesos'>
type Play = FaiscaGamePlayOf<'pesos'>

// O desenho da balança (960 × 370): o eixo no meio, os pratos a 300 dele.
const W = 960
const H = 370
const PIVO = { x: 480, y: 70 }
const BRACO = 300
const CUBO = 56

const ESCONDIDO = {
  saco: { um: 'saco', varios: 'sacos', num: 'num saco', iguais: 'Os sacos são iguais' },
  melao: { um: 'melão', varios: 'melões', num: 'num melão', iguais: 'Os melões são iguais' },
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
function Fantasma() {
  return (
    <svg width={CUBO} height={CUBO} viewBox="0 0 56 56" aria-hidden="true">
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
function Saco({ aberto }: Readonly<{ aberto: boolean }>) {
  return (
    <svg width="116" height="138" viewBox="0 0 100 120" aria-hidden="true">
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
        <>
          <path
            d="M22 44 Q 4 112 50 116 Q 96 112 78 44 Z"
            fill="#d9a066"
            stroke="#7a4f22"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M34 44 L 28 16 Q 50 26 72 16 L 66 44 Z"
            fill="#c98f55"
            stroke="#7a4f22"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path d="M30 44 H 70" stroke={M3_COR.ilha} strokeWidth="6" strokeLinecap="round" />
          <text
            x="50"
            y="92"
            textAnchor="middle"
            style={{ fontFamily: M3_TEXTO.fontFamily, fontWeight: 800, fontSize: 34, fill: '#fff' }}
            stroke="#0f1a33"
            strokeWidth="1.5"
          >
            ?
          </text>
        </>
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
function Laranja() {
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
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
  const dy = BRACO * Math.sin((ang * Math.PI) / 180)
  const ponta = {
    L: { x: PIVO.x - BRACO, y: PIVO.y - dy },
    R: { x: PIVO.x + BRACO, y: PIVO.y + dy },
  }
  const prato = { L: ponta.L.y + 210, R: ponta.R.y + 210 }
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

  const drag = useFaiscaDrag((item, alvo) => {
    if (item === 'laranja-cesta' && alvo === 'prato') laranja(true)
    else if (item === 'laranja-prato' && alvo === 'cesta') laranja(false)
    else if (item.startsWith('cubo-') && alvo.startsWith('escondido-'))
      encher(Number(alvo.slice('escondido-'.length)))
  })

  // ── O desenho ──
  const pecas: ReactNode[] = []
  const naDir = (k: number) => ({
    x: ponta.R.x - 146 + (k % 5) * 58,
    y: prato.R - 58 * (Math.floor(k / 5) + 1),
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
        ponta.L.x - 140 + k * 136,
        prato.L - 90,
        130,
        90,
        <svg width="130" height="90" viewBox="0 0 130 90" aria-hidden="true">
          {MELAO}
        </svg>,
        {
          label: 'Melão',
          onTap: () => onSay(`Um melão pesa o mesmo que ${m3Extenso(config.per ?? 0)} laranjas.`),
          className: tremendo(`escondido-${k}`) ? 'fg-m3-pisca' : undefined,
        },
      )
    for (let k = 0; k < play.pan; k++) {
      const p = naDir(k)
      peca(`l${k}`, p.x, p.y, 56, 56, <Laranja />, {
        label: 'Laranja no prato, toque para tirar',
        onTap: () => laranja(false),
        drag: k === play.pan - 1 ? 'laranja-prato' : undefined,
      })
    }
  } else {
    const fechados = config.stage === 'objeto' && !aberto
    for (let k = 0; k < config.count; k++) {
      const bola = config.hidden === 'bola'
      const w = bola ? 92 : 116
      const h = bola ? 92 : 138
      const x = ponta.L.x - 148 + k * (bola ? 100 : 120)
      const y = prato.L - h
      const n = play.fill[k] ?? 0
      peca(`p${k}`, x, y, w, h, bola ? <BolaM3 aberta /> : <Saco aberto={!fechados} />, {
        label: fechados
          ? `${m3Maiuscula(nome.um)} fechado`
          : `${m3Maiuscula(nome.um)} ${k + 1} aberto${bola ? 'a' : ''} com ${n} cubos`,
        onTap: () => encher(k),
        drop: `escondido-${k}`,
        className: tremendo(`escondido-${k}`) ? 'fg-wrong' : undefined,
        style: {
          zIndex: 12,
          borderRadius: 18,
          boxShadow: fechados ? 'none' : `0 0 0 4px ${M3_COR.amarelo}`,
        },
      })
      // Os cubos dentro, pequenos, de três em três.
      const x0 = x + w / 2 - 37
      const y0 = y + h - (bola ? 40 : 38)
      for (let i = 0; i < n; i++)
        pecas.push(
          <span
            key={`mini-${k}-${i}`}
            aria-hidden="true"
            className="fg-pop"
            style={{
              position: 'absolute',
              left: x0 + (i % 3) * 26,
              top: y0 - Math.floor(i / 3) * 25,
              width: 22,
              height: 22,
              borderRadius: 5,
              background: M3_COR.amarelo,
              boxShadow: `0 0 0 2px ${M3_COR.tinta}`,
              zIndex: 30,
              pointerEvents: 'none',
            }}
          />,
        )
    }
    for (let k = 0; k < esquerda; k++)
      peca(`e${k}`, ponta.L.x + 92, prato.L - 58 * (k + 1), 56, 56, <CuboM3 />, {
        label: 'Cubo da esquerda',
        onTap: () => tirarUm('L'),
      })
    const fantasmas = aberto ? usados : 0
    for (let k = 0; k < direita; k++) {
      const p = naDir(k)
      const fantasma = k >= direita - fantasmas
      if (fantasma) peca(`d${k}`, p.x, p.y, 56, 56, <Fantasma />)
      else
        peca(`d${k}`, p.x, p.y, 56, 56, <CuboM3 />, {
          label: 'Cubo da direita',
          onTap: aberto
            ? () => onSay(`Toque ${nome.num} para pôr um cubo dentro.`)
            : () => tirarUm('R'),
          drag: aberto ? `cubo-${k}` : undefined,
        })
    }
  }

  const status = dif === 0
  const balanca = (
    <M3Quadro largura={W} altura={H} className="mx-auto">
      <svg
        aria-hidden="true"
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        style={{ position: 'absolute', inset: 0 }}
      >
        <path
          d={`M${PIVO.x} ${PIVO.y + 10} L ${PIVO.x} 336`}
          stroke={M3_COR.escura}
          strokeWidth="20"
          strokeLinecap="round"
        />
        <path
          d={`M${PIVO.x - 80} 366 L ${PIVO.x + 80} 366 L ${PIVO.x + 44} 326 L ${PIVO.x - 44} 326 Z`}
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
            left: ponta[lado].x - 160,
            top: ponta[lado].y,
            width: 320,
            height: 232,
            zIndex: 5,
            transition: 'left .45s ease, top .45s ease',
          }}
        >
          <svg width="320" height="232" viewBox="0 0 320 232" aria-hidden="true">
            <path d="M160 0 L 12 210 M160 0 L 308 210" stroke="#8b6cc4" strokeWidth="4" />
            <path d="M0 210 Q 160 250 320 210 Z" style={{ fill: M3_COR.lilas }} />
            <path
              d="M0 210 L 320 210"
              stroke={M3_COR.escura}
              strokeWidth="7"
              strokeLinecap="round"
            />
          </svg>
        </div>
      ))}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: PIVO.x - 310,
          top: PIVO.y - 9,
          width: 620,
          height: 18,
          borderRadius: 9,
          background: '#8b6cc4',
          boxShadow: 'inset 0 -5px 0 #6b4f9e',
          transform: `rotate(${ang.toFixed(1)}deg)`,
          transition: 'transform .45s ease',
          zIndex: 6,
        }}
      />
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: PIVO.x - 14,
          top: PIVO.y - 14,
          width: 28,
          height: 28,
          borderRadius: '50%',
          background: M3_COR.amarelo,
          border: `4px solid ${M3_COR.amareloEscuro}`,
          boxSizing: 'border-box',
          zIndex: 7,
        }}
      />
      <span
        role="status"
        className={cn(tremendo('balanca') && 'fg-wrong')}
        style={{
          ...M3_TEXTO,
          position: 'absolute',
          left: PIVO.x - 100,
          top: PIVO.y - 52,
          width: 200,
          textAlign: 'center',
          fontSize: 24,
          color: status ? M3_COR.verdeEscuro : M3_COR.vermelho,
          zIndex: 7,
        }}
      >
        {status ? 'igual' : 'diferente'}
      </span>
      {pecas}
    </M3Quadro>
  )

  // ── Embaixo da balança ──
  let baixo: ReactNode = null
  if (config.stage === 'objeto' && !aberto) {
    const bandeja = (lado: 'L' | 'R') => (
      <div className="flex flex-col items-center gap-1">
        <span style={{ fontFamily: M3_NUNITO, fontWeight: 900, fontSize: 18, color: M3_COR.cinza }}>
          fora
        </span>
        <div
          className={cn(
            'grid place-items-center rounded-[22px] bg-white',
            fora === lado && tremendo('balanca') && 'fg-wrong',
          )}
          style={{ width: 104, height: 80, boxShadow: `inset 0 0 0 3px ${M3_COR.lilas}` }}
        >
          {fora === lado ? (
            <button
              type="button"
              aria-label="Cubo fora da balança, toque para devolver"
              disabled={disabled}
              onClick={devolver}
              className="grid size-16 place-items-center rounded-2xl border-0 bg-transparent p-0"
            >
              <CuboM3 />
            </button>
          ) : null}
        </div>
      </div>
    )
    baixo = (
      <div
        className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-end gap-3"
        style={{ maxWidth: W }}
      >
        {bandeja('L')}
        <div className="flex justify-center">
          <M3Botao
            label="Tirar dos dois"
            onClick={tirarDois}
            disabled={disabled}
            tom="cheio"
            className="min-h-[76px] flex-wrap"
          >
            <svg
              width="54"
              height="36"
              viewBox="0 0 54 36"
              aria-hidden="true"
              className="hidden @[520px]/m3:block"
            >
              <rect
                x="2"
                y="6"
                width="22"
                height="22"
                rx="5"
                fill="#ffc02e"
                stroke="#0f1a33"
                strokeWidth="2.5"
              />
              <rect
                x="30"
                y="6"
                width="22"
                height="22"
                rx="5"
                fill="#ffc02e"
                stroke="#0f1a33"
                strokeWidth="2.5"
              />
              <path
                d="M6 32 L 20 2 M34 32 L 48 2"
                stroke="#cf3f36"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>
            Tirar dos dois
          </M3Botao>
        </div>
        {bandeja('R')}
      </div>
    )
  } else if (config.stage === 'desenho') {
    const naCesta = (config.basket ?? 0) - play.pan
    baixo = (
      <div
        className="flex w-full flex-wrap items-end justify-between gap-4"
        style={{ maxWidth: W }}
      >
        <M3Quadro largura={330} altura={150}>
          <div
            role="img"
            aria-label={`Dica: um melão pesa o mesmo que ${m3Extenso(config.per ?? 0)} laranjas`}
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
        <div className="flex flex-col items-center gap-1">
          <span
            style={{ fontFamily: M3_NUNITO, fontWeight: 900, fontSize: 18, color: M3_COR.cinza }}
          >
            cesta de laranjas
          </span>
          <div
            data-fg-drop="cesta"
            className="flex flex-wrap content-start gap-1 rounded-[22px] p-2"
            style={{
              width: 316,
              minHeight: 132,
              background: '#fbe6c8',
              boxShadow: 'inset 0 0 0 3px #e0b77a',
            }}
          >
            {Array.from({ length: naCesta }, (_, k) => {
              const bind = drag.bind('laranja-cesta', disabled)
              const solta = k === naCesta - 1
              return (
                <button
                  // biome-ignore lint/suspicious/noArrayIndexKey: laranjas iguais da cesta
                  key={k}
                  type="button"
                  aria-label="Laranja na cesta, toque para pôr no prato"
                  disabled={disabled}
                  {...(solta ? bind : {})}
                  onClick={drag.tap(() => laranja(true))}
                  className="grid size-14 touch-none place-items-center rounded-2xl border-0 bg-transparent p-0"
                  style={solta ? bind.style : undefined}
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
      <M3Botao label="Repartir de novo" onClick={esvaziar} disabled={disabled || usados === 0}>
        Repartir de novo
      </M3Botao>
    )
  }

  return (
    <M3Cena className="flex flex-col items-center gap-3">
      {balanca}
      {baixo}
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
      pergunta={`${m3Maiuscula(m3Extenso(n))} bolas iguais pesam o mesmo que ${cubos} cubos. Quanto pesa uma bola?`}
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
