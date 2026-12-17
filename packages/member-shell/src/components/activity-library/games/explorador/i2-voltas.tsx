'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  EXPLORADOR_VOLTAS_PASSOS,
  exploradorVoltasRepete,
} from '@sistemazero/core/activity-games/explorador/i2'
import {
  EXPLORADOR_ROBO_DIRECOES,
  type ExploradorRoboComando,
  type ExploradorRoboDirecao,
  exploradorRoboAnda,
} from '@sistemazero/core/activity-games/explorador/m2'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import {
  BALOO,
  BotaoI2,
  Cartas,
  COR,
  EM_PE,
  em,
  I2_PACE,
  LARGO,
  NUNITO,
  Tela,
  Texto,
  TINTA,
  useRetratoI2,
  VERDE,
} from './i2-comum'
import { useDepois } from './m2-comum'
import { RoboSvg } from './m2-robo'
import type { ExploradorGameProps } from './tipos'

/**
 * I06 · O robô e as voltas (protótipos `I06-Robo` e `I06-Robo-celular`).
 * - Objeto (conferir): o programa da Debinha tem um cartão trocado; tocar num cartão troca
 *   Frente → Direita → Esquerda; Andar faz o robô andar e confere (sem placa: desvio combinado).
 * - Desenho (2 etapas): a escada na malha e o corpo da repetição; a carta diz quantas vezes, o robô
 *   anda e confere.
 * - Brinquedo do cartão: a seta gira um quarto de volta a cada passo; a cada 4, uma volta inteira.
 */

const ICONE: Record<ExploradorRoboComando, string> = {
  frente: 'M12 20V5M6 11l6-6 6 6',
  direita: 'M6 21V13a6 6 0 0 1 6-6h7M15 3l4 4-4 4',
  esquerda: 'M18 21V13a6 6 0 0 0-6-6H5M9 3L5 7l4 4',
}
const COR_CMD: Record<ExploradorRoboComando, readonly [string, string]> = {
  frente: ['#3b4a6b', '#1f2a44'],
  direita: ['#0f9a55', '#0a6e3c'],
  esquerda: ['#e8701a', '#a44c0c'],
}
const NOME: Record<ExploradorRoboComando, string> = {
  frente: 'Frente',
  direita: 'Direita',
  esquerda: 'Esquerda',
}
const FALA: Record<ExploradorRoboComando, string> = {
  frente: 'frente',
  direita: 'vira à direita',
  esquerda: 'vira à esquerda',
}
const PROXIMO: Record<ExploradorRoboComando, ExploradorRoboComando> = {
  frente: 'direita',
  direita: 'esquerda',
  esquerda: 'frente',
}
const RUMO: Record<ExploradorRoboDirecao, string> = {
  cima: 'para cima',
  direita: 'para a direita',
  baixo: 'para baixo',
  esquerda: 'para a esquerda',
}
const grau = (facing: ExploradorRoboDirecao) => EXPLORADOR_ROBO_DIRECOES.indexOf(facing) * 90
const SETA = 'M50 88 V18 M24 42 L50 14 L76 42'

function Icone({ command, size }: Readonly<{ command: ExploradorRoboComando; size: number }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flex: 'none' }}>
      <path
        d={ICONE[command]}
        stroke="#fff"
        strokeWidth={2.8}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function Biblioteca() {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 96 96"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <path
        d="M10 36 L48 12 L86 36 Z"
        fill="#7656b8"
        stroke="#3a2470"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <rect
        x={14}
        y={36}
        width={68}
        height={48}
        rx={3}
        fill="#efe7ff"
        stroke="#3a2470"
        strokeWidth={3}
      />
      <path d="M26 42 V78 M40 42 V78 M56 42 V78 M70 42 V78" stroke="#3a2470" strokeWidth={5} />
      <rect x={8} y={82} width={80} height={8} rx={3} fill="#3a2470" />
      <rect
        x={30}
        y={20}
        width={36}
        height={12}
        rx={3}
        fill="#ffc02e"
        stroke="#3a2470"
        strokeWidth={2}
      />
    </svg>
  )
}
function Bandeira() {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 96 96"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <path d="M30 86 V12" stroke={TINTA} strokeWidth={6} strokeLinecap="round" />
      <path
        d="M33 14 H78 L66 30 L78 46 H33 Z"
        fill="#cf3f36"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <ellipse cx={30} cy={86} rx={16} ry={5} fill={TINTA} opacity={0.3} />
    </svg>
  )
}

export function VoltasJogo(props: ExploradorGameProps<'voltas'>) {
  const [ref, retrato] = useRetratoI2()
  return (
    <div ref={ref} className="w-full">
      {props.config.seta ? (
        <Seta {...props} retrato={retrato} />
      ) : (
        <Malha {...props} retrato={retrato} />
      )}
    </div>
  )
}

type Props = ExploradorGameProps<'voltas'> & { retrato: boolean }
type Pose = Readonly<{ x: number; y: number; deg: number; facing: ExploradorRoboDirecao }>

// ── Objeto e desenho: a malha ──

function Malha({ config, play, disabled, marks, onPlay, onDecide, onSay, retrato }: Props) {
  const desenho = config.stage === 'desenho'
  const n = config.lado ?? 5
  const robot = config.robot ?? { at: [0, 0] as const, facing: 'cima' as const }
  const goal = config.goal ?? [0, 0]
  const inicio: Pose = {
    x: robot.at[0],
    y: robot.at[1],
    deg: grau(robot.facing),
    facing: robot.facing,
  }
  const [pose, setPose] = useState<Pose>(inicio)
  const [rastro, setRastro] = useState<readonly (readonly [number, number])[]>([])
  const [passo, setPasso] = useState(-1)
  const [bateu, setBateu] = useState(false)
  const [rodando, setRodando] = useState(false)
  const [escolhida, setEscolhida] = useState<number | null>(null)
  const { depois, cancelar } = useDepois()
  const travado = disabled || rodando
  const G = desenho
    ? retrato
      ? { x: 32, y: 4, cell: 46 }
      : { x: 36, y: 24, cell: 80 }
    : retrato
      ? { x: 55, y: 4, cell: 46 }
      : { x: 36, y: 24, cell: 96 }
  const C = G.cell
  const pad = Math.round(C * 0.1)
  const centro = ([x, y]: readonly [number, number]) =>
    [G.x + x * C + C / 2, G.y + y * C + C / 2] as const

  function volta() {
    cancelar()
    setPose(inicio)
    setRastro([])
    setPasso(-1)
    setBateu(false)
  }
  /** O robô anda comando a comando; no fim, `fim`. */
  function executar(program: readonly ExploradorRoboComando[], fim: () => void) {
    volta()
    setRodando(true)
    setRastro([robot.at])
    const passos = exploradorRoboAnda({ columns: n, rows: n }, robot, program)
    let deg = inicio.deg
    passos.forEach((step, index) => {
      depois(
        () => {
          const command = program[index]
          if (command === 'direita') deg += 90
          if (command === 'esquerda') deg -= 90
          setPose({ x: step.x, y: step.y, deg, facing: step.facing })
          setPasso(index)
          if (step.bump) setBateu(true)
          else setRastro((antes) => [...antes, [step.x, step.y]])
        },
        I2_PACE.passo * (index + 1),
      )
    })
    depois(
      () => {
        setRodando(false)
        fim()
      },
      I2_PACE.passo * (passos.length + 1),
    )
  }
  function tocarCartao(index: number) {
    if (travado) return
    const command = play.program[index]
    if (!command) return
    const program = play.program.map((item, other) => (other === index ? PROXIMO[item] : item))
    volta()
    onPlay({ ...play, program })
    onSay(`Cartão ${index + 1}: ${FALA[PROXIMO[command]]}.`)
  }
  function andar() {
    if (travado) return
    const now = play
    executar(now.program, () => onDecide?.(now))
  }
  function escolher(vezes: number) {
    if (travado) return
    setEscolhida(vezes)
    executar(exploradorVoltasRepete(config.repeat ?? [], vezes), () =>
      onDecide?.({ ...play, answer: vezes }),
    )
  }

  // A parede onde bateu (a borda para onde o robô olha).
  const lado = n * C
  const parede = bateu || marks.has('parede')
  const paredeR =
    pose.facing === 'cima'
      ? em(G.x + pose.x * C, G.y - 14, C, 10)
      : pose.facing === 'baixo'
        ? em(G.x + pose.x * C, G.y + lado + 4, C, 10)
        : pose.facing === 'esquerda'
          ? em(G.x - 14, G.y + pose.y * C, 10, C)
          : em(G.x + lado + 4, G.y + pose.y * C, 10, C)
  // A escada do desenho: o caminho de cinco repetições (ou até bater).
  const escada = desenho
    ? (() => {
        const passos = exploradorRoboAnda(
          { columns: n, rows: n },
          robot,
          exploradorVoltasRepete(config.repeat ?? [], 5),
        )
        const pts: (readonly [number, number])[] = [robot.at]
        for (const p of passos) {
          if (p.bump) break
          const last = pts.at(-1)
          if (!last || last[0] !== p.x || last[1] !== p.y) pts.push([p.x, p.y])
        }
        return pts.map((p, i) => `${i ? 'L' : 'M'}${centro(p).join(' ')}`).join(' ')
      })()
    : null
  const W = retrato ? EM_PE : LARGO
  const H = desenho ? (retrato ? 452 : 512) : retrato ? 376 : 512

  const malha = (
    <>
      <span
        aria-hidden="true"
        style={{
          ...em(G.x, G.y, lado, lado),
          borderRadius: 14,
          backgroundColor: '#fff',
          backgroundImage: `linear-gradient(${COR.linha} 2px, transparent 2px), linear-gradient(90deg, ${COR.linha} 2px, transparent 2px)`,
          backgroundSize: `${C}px ${C}px`,
          boxShadow: `0 0 0 4px ${TINTA}`,
        }}
      />
      {escada ? (
        <svg aria-hidden="true" width={W} height={H} style={{ ...em(0, 0), pointerEvents: 'none' }}>
          <path
            d={escada}
            fill="none"
            stroke="#9cd1b5"
            strokeWidth={retrato ? 10 : 14}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}
      {rastro.map((p, i) => {
        const [cx, cy] = centro(p)
        const r = retrato ? 6 : 8
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: o rastro do robô, em ordem
            key={i}
            aria-hidden="true"
            style={{
              ...em(cx - r, cy - r, 2 * r, 2 * r),
              borderRadius: '50%',
              background: COR.amarelo,
              boxShadow: `0 0 0 2px ${COR.amareloEscuro}`,
            }}
          />
        )
      })}
      <span
        role="img"
        aria-label={desenho ? 'Bandeira' : 'Biblioteca'}
        className={cn(marks.has('alvo') && 'animate-pulse')}
        style={em(G.x + goal[0] * C + pad, G.y + goal[1] * C + pad, C - 2 * pad, C - 2 * pad)}
      >
        {desenho ? <Bandeira /> : <Biblioteca />}
      </span>
      {parede && !rodando ? (
        <span
          aria-hidden="true"
          className="animate-pulse"
          style={{ ...paredeR, borderRadius: 6, background: COR.vermelho }}
        />
      ) : null}
      <span
        role="img"
        aria-label={`Robô olhando ${RUMO[pose.facing]}`}
        style={{
          ...em(G.x + pose.x * C + pad, G.y + pose.y * C + pad, C - 2 * pad, C - 2 * pad),
          zIndex: 20,
          transform: `rotate(${pose.deg}deg)`,
          transition: 'left .35s ease, top .35s ease, transform .35s ease',
        }}
      >
        <span className={cn('block h-full w-full', bateu && 'fg-wrong')}>
          <RoboSvg className="h-full w-full" />
        </span>
      </span>
    </>
  )

  if (!desenho) {
    const cartaoR = (i: number) =>
      retrato
        ? em(3 + (i % 4) * 84, 240 + Math.floor(i / 4) * 68, 76, 64)
        : em(576 + (i % 4) * 136, 110 + Math.floor(i / 4) * 120, 124, 104)
    const proximo = play.program.length
    const andarR = retrato
      ? proximo < 8
        ? cartaoR(proximo)
        : em(3, 376, 334, 64)
      : em(576, 358, 280, 84)
    return (
      <Tela largura={W} altura={H}>
        {malha}
        {retrato ? null : (
          <>
            <Texto tamanho={28} style={em(576, 26)}>
              Programa da Debinha
            </Texto>
            <Texto nunito tamanho={19} cor={COR.cinza} style={em(576, 66)}>
              Toque num cartão para trocar.
            </Texto>
          </>
        )}
        {play.program.map((command, i) => {
          const ruim = marks.has(`comando-${i}`) && !rodando
          const ativo = passo === i
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: os cartões do programa, em ordem
              key={i}
              type="button"
              aria-label={`Cartão ${i + 1}: ${NOME[command]}. Toque para trocar.`}
              disabled={travado}
              onClick={() => tocarCartao(i)}
              className={cn(
                'flex flex-col items-center justify-center active:translate-y-1',
                ruim && 'fg-wrong',
              )}
              style={{
                ...cartaoR(i),
                borderRadius: retrato ? 16 : 22,
                background: COR_CMD[command][0],
                boxShadow:
                  ativo || ruim
                    ? `0 0 0 5px ${ruim ? COR.vermelho : COR.amarelo}, 0 6px 0 5px ${ruim ? '#9e2a22' : COR.amareloEscuro}`
                    : `0 6px 0 ${COR_CMD[command][1]}`,
                color: '#fff',
                gap: retrato ? 1 : 2,
                fontFamily: NUNITO,
                fontWeight: 900,
                fontSize: retrato ? 14 : 17,
              }}
            >
              <Icone command={command} size={retrato ? 26 : 46} />
              <span style={{ lineHeight: 1.05 }}>{NOME[command]}</span>
              <span
                style={{
                  position: 'absolute',
                  left: retrato ? 5 : 9,
                  top: retrato ? 3 : 6,
                  fontSize: retrato ? 11 : 15,
                  opacity: 0.8,
                }}
              >
                {i + 1}
              </span>
            </button>
          )
        })}
        <BotaoI2
          label="Andar"
          tamanho={retrato ? 20 : 32}
          disabled={travado}
          onClick={andar}
          style={andarR}
        >
          <svg
            width={retrato ? 22 : 36}
            height={retrato ? 22 : 36}
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M7 4l13 8-13 8z" fill="#fff" />
          </svg>
          Andar
        </BotaoI2>
      </Tela>
    )
  }

  const corpo = config.repeat ?? []
  const vezes = escolhida ?? play.answer
  const volta1 = rodando && passo >= 0 ? Math.floor(passo / corpo.length) + 1 : 0
  const repTxt = vezes ? (volta1 ? `${volta1}/${vezes}` : String(vezes)) : '?'
  const fs = retrato ? 20 : 30
  const mini = retrato ? 36 : 84
  return (
    <Tela largura={W} altura={H}>
      {malha}
      <div
        className="flex flex-col items-center justify-center"
        style={{
          ...(retrato ? em(6, 290, 328, 86) : em(576, 28, 540, 200)),
          boxSizing: 'border-box',
          borderRadius: retrato ? 20 : 26,
          background: '#fff',
          boxShadow: `0 0 0 3px ${VERDE.linha}`,
          gap: retrato ? 6 : 18,
        }}
      >
        <span
          aria-label={`Repete ${vezes ?? 'quantas'} vezes: ${corpo.map((c) => FALA[c]).join(', ')}`}
          role="img"
          className="flex items-center whitespace-nowrap"
          style={{ fontFamily: BALOO, fontWeight: 800, fontSize: fs, color: VERDE.texto, gap: 8 }}
        >
          Repete
          <span
            className="grid place-items-center"
            style={{
              minWidth: fs * 1.6,
              height: fs * 1.5,
              padding: '0 6px',
              boxSizing: 'border-box',
              borderRadius: 12,
              border: `3px dashed ${VERDE.main}`,
              background: vezes ? COR.amareloClaro : '#fff',
              fontSize: fs * 1.2,
            }}
          >
            {repTxt}
          </span>
          vezes:
        </span>
        <span className="flex" style={{ gap: retrato ? 8 : 14 }} aria-hidden="true">
          {corpo.map((command, j) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: o corpo da repetição, em ordem
              key={j}
              className="grid place-items-center"
              style={{
                width: mini,
                height: mini,
                borderRadius: 12,
                background: COR_CMD[command][0],
                boxShadow:
                  rodando && passo >= 0 && passo % corpo.length === j
                    ? `0 0 0 4px ${COR.amarelo}`
                    : 'none',
              }}
            >
              <Icone command={command} size={mini - 18} />
            </span>
          ))}
        </span>
      </div>
      {retrato ? null : (
        <Texto tamanho={28} style={em(576, 260)}>
          Quantas vezes repetir?
        </Texto>
      )}
      <Cartas
        options={config.options ?? []}
        value={vezes}
        disabled={travado}
        marks={rodando ? new Set() : marks}
        onPick={escolher}
        {...(retrato
          ? { x: 6, y: 386, w: 76, h: 64, fs: 34, gap: 8 }
          : { x: 576, y: 308, w: 120, h: 104, fs: 52, gap: 18 })}
      />
    </Tela>
  )
}

// ── Brinquedo do cartão: a seta dos passos ──

function SetaSvg({ size, stroke, cor }: Readonly<{ size: number; stroke: number; cor: string }>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <path
        d={SETA}
        stroke={cor}
        strokeWidth={stroke}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function Seta({ config, play, disabled, onPlay, onSay, retrato }: Props) {
  const seta = config.seta ?? { from: 'cima' as const, passos: 15 }
  const p = play.passos
  const alvo = seta.passos
  const agora =
    EXPLORADOR_ROBO_DIRECOES[(EXPLORADOR_ROBO_DIRECOES.indexOf(seta.from) + p) % 4] ?? 'cima'
  function umPasso() {
    if (disabled) return
    if (p >= EXPLORADOR_VOLTAS_PASSOS) {
      onSay(`Chega de passos. Toque em Recomeçar e conte até ${alvo}.`)
      return
    }
    const next = p + 1
    onPlay({ ...play, passos: next })
    onSay(
      next % 4 === 0
        ? `${next} passos: mais uma volta inteira! Aponta ${RUMO[seta.from]} de novo.`
        : String(next),
    )
  }
  function zerar() {
    if (disabled) return
    onPlay({ ...play, passos: 0 })
    onSay(`A seta voltou ${RUMO[seta.from]}. Conte de novo.`)
  }
  function pronto() {
    if (disabled) return
    if (p === alvo)
      onSay(`Depois de ${alvo} passos ela aponta ${RUMO[agora]}! Volte ao cartão e escolha.`)
    else if (p < alvo) onSay(`Ainda não: são ${alvo} passos. Faltam ${alvo - p}.`)
    else onSay(`Passou: são ${alvo} passos. Toque em Recomeçar.`)
  }
  const S = retrato
    ? { cx: 6, cy: 30, d: 136, x0: 86, y0: 204, gx: 56, gy: 38, s: 34, lx: 6, lw: 72, fs: 13 }
    : { cx: 66, cy: 48, d: 330, x0: 616, y0: 100, gx: 86, gy: 66, s: 56, lx: 446, lw: 150, fs: 19 }
  const giro = grau(seta.from) + p * 90
  return (
    <Tela largura={retrato ? EM_PE : LARGO} altura={retrato ? 356 : 480}>
      <span
        aria-hidden="true"
        style={{
          ...em(S.cx, S.cy, S.d, S.d),
          borderRadius: '50%',
          background: '#fff',
          boxShadow: `0 0 0 4px ${VERDE.linha}, inset 0 0 0 ${retrato ? 10 : 16}px #eef6f1`,
        }}
      />
      <span
        aria-hidden="true"
        style={{
          ...em(S.cx + S.d / 2 - 8, S.cy + 6, 16, 16),
          borderRadius: '50%',
          background: VERDE.linha,
        }}
      />
      <span
        role="img"
        aria-label={`Seta apontando ${RUMO[agora]}`}
        style={{
          ...em(S.cx + S.d * 0.12, S.cy + S.d * 0.12, S.d * 0.76, S.d * 0.76),
          transform: `rotate(${giro}deg)`,
          transition: 'transform .45s ease',
        }}
      >
        <SetaSvg size={S.d * 0.76} stroke={11} cor={VERDE.main} />
      </span>
      <span
        aria-live="polite"
        style={{
          ...(retrato ? em(150, 4, 184) : em(446, 20)),
          fontFamily: BALOO,
          fontWeight: 800,
          fontSize: retrato ? 26 : 30,
          color: VERDE.texto,
        }}
      >
        Passos: <b style={{ fontSize: retrato ? 40 : 52 }}>{p}</b>
      </span>
      {[0, 1, 2, 3].map((k) => {
        const on = p >= 4 * (k + 1)
        return (
          <span
            key={k}
            aria-hidden="true"
            className="grid place-items-center"
            style={{
              ...em(S.lx, S.y0 + k * S.gy, S.lw, S.s),
              borderRadius: 14,
              background: on ? VERDE.main : '#eef2f7',
              color: on ? '#fff' : '#9aa6bd',
              fontFamily: NUNITO,
              fontWeight: 900,
              fontSize: S.fs,
              lineHeight: 1,
            }}
          >
            {k + 1} {k ? 'voltas' : 'volta'}
          </span>
        )
      })}
      {Array.from({ length: EXPLORADOR_VOLTAS_PASSOS }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: as 16 casas dos passos, fixas
          key={i}
          aria-hidden="true"
          className="grid place-items-center"
          style={{
            ...em(S.x0 + (i % 4) * S.gx, S.y0 + Math.floor(i / 4) * S.gy, S.s, S.s),
            borderRadius: 12,
            background: i < p ? (i === p - 1 ? COR.amareloClaro : '#fff') : '#eef2f7',
            boxShadow: `inset 0 0 0 2px ${i < p ? '#9cd1b5' : COR.borda}`,
          }}
        >
          <span
            style={{
              display: 'block',
              transform: `rotate(${grau(seta.from) + (i + 1) * 90}deg)`,
              opacity: i < p ? 1 : 0,
            }}
          >
            <SetaSvg size={S.s - 10} stroke={12} cor={VERDE.main} />
          </span>
        </span>
      ))}
      <BotaoI2
        label="Um passo"
        tamanho={retrato ? 24 : 30}
        disabled={disabled}
        onClick={umPasso}
        style={retrato ? em(150, 56, 184, 64) : em(446, 388, 260, 84)}
      />
      <BotaoI2
        label="Recomeçar a seta"
        tom="branco"
        tamanho={retrato ? 17 : 24}
        disabled={disabled}
        onClick={zerar}
        style={retrato ? em(150, 130, 88, 64) : em(726, 388, 190, 84)}
      >
        Recomeçar
      </BotaoI2>
      <BotaoI2
        label="Pronto"
        tom="amarelo"
        tamanho={retrato ? 22 : 26}
        disabled={disabled}
        onClick={pronto}
        style={retrato ? em(246, 130, 88, 64) : em(936, 388, 180, 84)}
      />
    </Tela>
  )
}

// ── A figura do cartão (R3) ──

export function VoltasCartao({ config }: Readonly<{ config: FaiscaGameConfigOf<'voltas'> }>) {
  const [ref, retrato] = useRetratoI2()
  const seta = config.seta
  if (!seta) return null
  const q = `A seta aponta ${RUMO[seta.from]}. A cada passo, ela gira um quarto de volta para a direita. Para onde ela aponta depois de ${seta.passos} passos?`
  const desenhaSeta = (x: number, y: number, s: number) => (
    <g transform={`translate(${x} ${y}) scale(${s / 100})`}>
      <circle cx={50} cy={50} r={48} fill="#fff" stroke="#9cd1b5" strokeWidth={4} />
      <g transform={`rotate(${grau(seta.from)} 50 50)`}>
        <path
          d={SETA}
          stroke="#0b7a54"
          strokeWidth={10}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </g>
  )
  const giro = (x: number, y: number, s: number) => (
    <g transform={`translate(${x} ${y}) scale(${s / 100})`}>
      <path
        d="M30 70 A40 40 0 0 1 70 30"
        fill="none"
        stroke={TINTA}
        strokeWidth={7}
        strokeLinecap="round"
      />
      <path
        d="M58 16 L74 30 L58 44"
        fill="none"
        stroke={TINTA}
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  )
  const t = (
    x: number,
    y: number,
    fs: number,
    txt: string,
    cor = TINTA,
    fonte = NUNITO,
    peso = 900,
  ) => (
    <text
      key={`${x}-${y}`}
      x={x}
      y={y}
      textAnchor="middle"
      fontFamily={fonte}
      fontWeight={peso}
      fontSize={fs}
      fill={cor}
    >
      {txt}
    </text>
  )
  return (
    <div ref={ref} className="w-full">
      {retrato ? (
        <svg
          role="img"
          aria-label={q}
          viewBox="0 0 342 236"
          className="mx-auto h-auto w-full max-w-[342px]"
        >
          <rect width={342} height={236} rx={18} fill={COR.fundo} />
          {t(171, 26, 17, `A seta aponta ${RUMO[seta.from]}. A cada passo,`)}
          {t(171, 48, 17, 'ela gira um quarto de volta para a')}
          {t(171, 70, 17, 'direita. Para onde ela aponta')}
          {t(171, 92, 17, `depois de ${seta.passos} passos?`)}
          {desenhaSeta(22, 116, 106)}
          {giro(160, 118, 56)}
          {t(190, 196, 14, '1 passo =', COR.cinza)}
          {t(190, 214, 14, '1/4 de volta', COR.cinza)}
          {t(290, 170, 40, String(seta.passos), '#06472f', BALOO, 800)}
          {t(290, 194, 15, 'passos', '#06472f')}
        </svg>
      ) : (
        <svg role="img" aria-label={q} viewBox="0 0 1104 262" className="h-auto w-full">
          <rect width={1104} height={262} rx={22} fill={COR.fundo} />
          {t(
            552,
            40,
            26,
            `A seta aponta ${RUMO[seta.from]}. A cada passo, ela gira um quarto de volta para a direita.`,
          )}
          {t(552, 76, 26, `Para onde ela aponta depois de ${seta.passos} passos?`)}
          {desenhaSeta(290, 96, 150)}
          {giro(500, 120, 90)}
          {t(545, 240, 20, '1 passo = 1/4 de volta', COR.cinza)}
          {t(760, 190, 72, String(seta.passos), '#06472f', BALOO, 800)}
          {t(760, 226, 22, 'passos', '#06472f')}
        </svg>
      )}
    </div>
  )
}
