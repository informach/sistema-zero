'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  EXPLORADOR_ROBO_DIRECOES,
  EXPLORADOR_ROBO_MAX,
  type ExploradorRoboComando,
  type ExploradorRoboDirecao,
  exploradorRoboAnda,
} from '@sistemazero/core/activity-games/explorador/m2'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { BALOO, Botao, M2_PACE, NUNITO, palavra, TINTA, useDepois, VERDE } from './m2-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * E06 · Para onde o robô vai? (protótipo `E06-Robo`).
 * - Objeto: o robô de costas (olhando para cima) e a padaria; a criança monta o programa (até 8
 *   comandos; tocar num da fila apaga) e aperta Andar: o robô anda comando a comando e o jogo confere.
 * - Desenho: o robô vem na nossa direção (olha para baixo), o programa vem pronto; a criança toca a
 *   casa (A, B, C) onde ele para; o robô anda e o jogo confere.
 * - Brinquedo do cartão: a seta que gira um quarto de volta por toque, com o contador.
 * A mão direita do robô é verde e a esquerda, laranja (a legenda ao lado mostra).
 */

const ICONE: Record<ExploradorRoboComando, string> = {
  frente: 'M12 20V5M6 11l6-6 6 6',
  direita: 'M6 21V13a6 6 0 0 1 6-6h7M15 3l4 4-4 4',
  esquerda: 'M18 21V13a6 6 0 0 0-6-6H5M9 3L5 7l4 4',
}
const COR: Record<ExploradorRoboComando, readonly [string, string]> = {
  frente: ['#3b4a6b', '#1f2a44'],
  direita: ['#0f9a55', '#0a6e3c'],
  esquerda: ['#e8701a', '#a44c0c'],
}
const NOME: Record<ExploradorRoboComando, string> = {
  frente: 'Frente',
  direita: 'Vira à direita',
  esquerda: 'Vira à esquerda',
}
const RUMO: Record<ExploradorRoboDirecao, string> = {
  cima: 'para cima',
  direita: 'para a direita',
  baixo: 'para baixo',
  esquerda: 'para a esquerda',
}
const grau = (facing: ExploradorRoboDirecao) => EXPLORADOR_ROBO_DIRECOES.indexOf(facing) * 90

/** O robô visto de cima, olhando para cima: a mão esquerda laranja, a direita verde. */
export function RoboSvg({ className }: Readonly<{ className?: string }>) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <rect
        x="4"
        y="38"
        width="20"
        height="34"
        rx="9"
        fill="#e8701a"
        stroke={TINTA}
        strokeWidth="3"
      />
      <rect
        x="76"
        y="38"
        width="20"
        height="34"
        rx="9"
        fill="#0f9a55"
        stroke={TINTA}
        strokeWidth="3"
      />
      <rect
        x="20"
        y="24"
        width="60"
        height="64"
        rx="16"
        fill="#b8c6dc"
        stroke={TINTA}
        strokeWidth="3.5"
      />
      <rect x="28" y="10" width="44" height="26" rx="10" fill={TINTA} />
      <circle cx="40" cy="23" r="5.5" fill="#5ee0ff" />
      <circle cx="60" cy="23" r="5.5" fill="#5ee0ff" />
      <path
        d="M50 46 L62 66 L38 66 Z"
        fill="#fff"
        stroke={TINTA}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function PadariaSvg({ className }: Readonly<{ className?: string }>) {
  return (
    <svg viewBox="0 0 96 96" role="img" aria-label="Padaria" className={className}>
      <rect
        x="12"
        y="34"
        width="72"
        height="54"
        rx="4"
        fill="#ffe7c2"
        stroke="#8a5a2b"
        strokeWidth="3"
      />
      <path
        d="M6 34 L14 14 H82 L90 34 Z"
        fill="#cf3f36"
        stroke="#8a2620"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M30 14 L26 34 M50 14 V34 M66 14 L70 34" stroke="#fff" strokeWidth="6" />
      <rect x="38" y="58" width="20" height="30" rx="3" fill="#8a5a2b" />
      <ellipse cx="26" cy="54" rx="10" ry="6" fill="#d9963c" stroke="#8a5a2b" strokeWidth="2" />
      <ellipse cx="70" cy="54" rx="10" ry="6" fill="#d9963c" stroke="#8a5a2b" strokeWidth="2" />
    </svg>
  )
}

function Icone({
  command,
  size = 40,
}: Readonly<{ command: ExploradorRoboComando; size?: number }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        d={ICONE[command]}
        stroke="#fff"
        strokeWidth="2.8"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * A legenda das mãos do robô (pisca quando o erro é a direita trocada). Deitada (`deitada`) no
 * celular em pé, para caber ao lado dos botões.
 */
function Maos({ pisca, deitada = false }: Readonly<{ pisca: boolean; deitada?: boolean }>) {
  const nomes = (
    <>
      <span style={{ color: '#a44c0c' }}>esquerda</span>
      <span style={{ color: '#0a6e3c' }}>direita</span>
    </>
  )
  return (
    <div
      role="img"
      aria-label="As mãos do robô: a esquerda é laranja, a direita é verde."
      className={cn(
        'flex shrink-0 items-center rounded-[22px] bg-white',
        deitada ? 'gap-1.5 px-2 py-1.5' : 'w-[150px] flex-col px-2 pt-2 pb-2',
        pisca && 'animate-pulse',
      )}
      style={{ boxShadow: pisca ? '0 0 0 5px #ffc02e' : `0 0 0 3px ${VERDE.linha}` }}
    >
      <RoboSvg className={deitada ? 'size-[50px]' : 'size-[78px]'} />
      {deitada ? (
        <span className="flex flex-col text-[14px] leading-[1.1] font-black">
          {nomes}
          <span className="text-[12px] font-extrabold" style={{ color: '#46536e' }}>
            do robô
          </span>
        </span>
      ) : (
        <>
          <span className="flex w-full justify-between px-1 text-[15px] font-black">{nomes}</span>
          <span className="text-[13px] font-extrabold" style={{ color: '#46536e' }}>
            do robô
          </span>
        </>
      )}
    </div>
  )
}

type Pose = Readonly<{ x: number; y: number; deg: number; facing: ExploradorRoboDirecao }>

export function RoboJogo(props: ExploradorGameProps<'robo'>) {
  return props.config.arrow ? <Seta {...props} /> : <Bairro {...props} />
}

// ── Objeto e desenho: o bairro ──

function Bairro({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'robo'>) {
  const grid = config.grid ?? { columns: 5, rows: 4 }
  const robot = config.robot ?? { at: [0, 0] as const, facing: 'cima' as const }
  const desenho = config.stage === 'desenho'
  const inicio: Pose = {
    x: robot.at[0],
    y: robot.at[1],
    deg: grau(robot.facing),
    facing: robot.facing,
  }
  const [pose, setPose] = useState<Pose>(inicio)
  const [passo, setPasso] = useState(-1)
  const [bateu, setBateu] = useState(-1)
  const [rodando, setRodando] = useState(false)
  const [tocada, setTocada] = useState<number | null>(null)
  const { depois, cancelar } = useDepois()
  const program = desenho ? (config.program ?? []) : play.program
  const travado = disabled || rodando
  const bateuMarcado = program.findIndex((_, index) => marks.has(`comando-${index}`))

  function volta() {
    cancelar()
    setPose(inicio)
    setPasso(-1)
    setBateu(-1)
  }
  function add(command: ExploradorRoboComando) {
    if (travado) return
    if (play.program.length >= EXPLORADOR_ROBO_MAX) {
      onSay('Cabem só 8 comandos. Toque num comando da fila para apagar.')
      return
    }
    volta()
    onPlay({ ...play, program: [...play.program, command] })
  }
  function apagar(index: number) {
    if (travado || desenho) return
    volta()
    onPlay({ ...play, program: play.program.filter((_, other) => other !== index) })
  }
  /** O robô anda comando a comando; no fim, `fim` (que confere). */
  function executar(fim: () => void) {
    volta()
    setRodando(true)
    const passos = exploradorRoboAnda(grid, robot, program)
    let deg = inicio.deg
    passos.forEach((step, index) => {
      depois(
        () => {
          const command = program[index]
          if (command === 'direita') deg += 90
          if (command === 'esquerda') deg -= 90
          setPose({ x: step.x, y: step.y, deg, facing: step.facing })
          setPasso(index)
          if (step.bump) setBateu(index)
        },
        M2_PACE.passo * (index + 1),
      )
    })
    depois(
      () => {
        setRodando(false)
        fim()
      },
      M2_PACE.passo * (passos.length + 1),
    )
  }
  function andar() {
    if (travado) return
    if (!play.program.length) {
      onSay('Toque nos comandos para montar o programa.')
      return
    }
    const now = play
    executar(() => onDecide?.(now))
  }
  function escolherCasa(spot: number) {
    if (travado) return
    setTocada(spot)
    onSay('Vamos ver! Lá vai o robô.')
    executar(() => onDecide?.({ ...play, spot }))
  }

  const lado = (n: number, total: number) => `${(n / total) * 100}%`
  const malha = (
    <div
      className={cn(
        'relative w-full shrink-0 rounded-[22px] p-[6px] @min-[44rem]:max-w-[540px]',
        desenho ? 'max-w-[540px]' : 'max-w-[300px]',
      )}
      style={{ background: '#b9c4b0' }}
    >
      <div
        className="relative grid"
        style={{
          gridTemplateColumns: `repeat(${grid.columns}, 1fr)`,
          aspectRatio: `${grid.columns} / ${grid.rows}`,
        }}
      >
        {Array.from({ length: grid.columns * grid.rows }, (_, index) => {
          const x = index % grid.columns
          const y = Math.floor(index / grid.columns)
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: as casas da grade são fixas
              key={index}
              aria-hidden="true"
              className="m-[4px] rounded-[14px]"
              style={{ background: (x + y) % 2 ? '#e4f4ea' : '#d5ecdf' }}
            />
          )
        })}
        {config.goal ? (
          <span
            className="absolute p-[4px]"
            style={{
              left: lado(config.goal[0], grid.columns),
              top: lado(config.goal[1], grid.rows),
              width: lado(1, grid.columns),
              height: lado(1, grid.rows),
            }}
          >
            <PadariaSvg className="h-full w-full" />
          </span>
        ) : null}
        {(config.spots ?? []).map(([x, y], spot) => {
          const letra = String.fromCharCode(65 + spot)
          const ruim = marks.has(`casa-${spot}`) && play.spot === spot
          const on = tocada === spot || play.spot === spot
          return (
            <button
              key={letra}
              type="button"
              aria-label={`Casa ${letra}`}
              disabled={travado}
              onClick={() => escolherCasa(spot)}
              className={cn(
                'sz-display absolute m-[4px] grid place-items-center rounded-[14px] text-[clamp(28px,8cqw,48px)] font-extrabold transition active:translate-y-0.5',
                ruim && 'fg-wrong',
              )}
              style={{
                left: lado(x, grid.columns),
                top: lado(y, grid.rows),
                width: `calc(${lado(1, grid.columns)} - 8px)`,
                height: `calc(${lado(1, grid.rows)} - 8px)`,
                color: VERDE.texto,
                background: ruim ? '#fde8e6' : on ? '#fff3c4' : '#fff',
                boxShadow: ruim
                  ? '0 0 0 5px #cf3f36'
                  : `0 0 0 3px ${VERDE.main}, 0 5px 0 3px ${VERDE.deep}`,
              }}
            >
              {letra}
            </button>
          )
        })}
        <div
          role="img"
          aria-label={`Robô virado ${RUMO[pose.facing]}`}
          className="pointer-events-none absolute z-10 p-[4px] transition-[left,top] duration-[400ms]"
          style={{
            left: lado(pose.x, grid.columns),
            top: lado(pose.y, grid.rows),
            width: lado(1, grid.columns),
            height: lado(1, grid.rows),
          }}
        >
          <div
            className={cn(
              'h-full w-full transition-transform duration-[400ms]',
              bateu >= 0 && 'fg-wrong',
            )}
            style={{ transform: `rotate(${pose.deg}deg)` }}
          >
            <RoboSvg className="h-full w-full" />
          </div>
        </div>
      </div>
    </div>
  )

  const fila = (
    <div
      role="group"
      aria-label="Programa"
      className={cn(
        'w-full max-w-[540px] grid-cols-4 gap-2 rounded-[22px] bg-white p-2 @min-[44rem]:grid-cols-8 @min-[44rem]:gap-1.5 @min-[44rem]:p-2.5',
        // No desenho em pé o programa já aparece em fichas, embaixo da malha.
        desenho ? 'hidden @min-[44rem]:grid' : 'grid',
      )}
      style={{ boxShadow: `inset 0 0 0 3px ${VERDE.linha}` }}
    >
      {Array.from({ length: EXPLORADOR_ROBO_MAX }, (_, index) => {
        const command = program[index]
        if (!command)
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: as vagas da fila, em ordem
              key={index}
              aria-hidden="true"
              className="h-[60px] rounded-2xl border-[3px] border-dashed"
              style={{ borderColor: VERDE.linha }}
            />
          )
        const ruim = bateu === index || bateuMarcado === index
        const ativo = passo === index
        const className = cn(
          'grid h-[58px] place-items-center rounded-2xl @min-[44rem]:h-[60px]',
          ruim && 'fg-wrong',
        )
        const style = {
          background: ruim ? '#cf3f36' : COR[command][0],
          boxShadow: ativo || ruim ? '0 0 0 4px #ffc02e' : undefined,
          opacity: 1,
        }
        // No desenho o programa é dado: só se lê, não se apaga.
        if (desenho)
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: a fila do programa, em ordem
              key={index}
              role="img"
              aria-label={`Comando ${index + 1}: ${NOME[command]}`}
              className={className}
              style={style}
            >
              <Icone command={command} size={36} />
            </span>
          )
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: a fila do programa, em ordem
            key={index}
            type="button"
            aria-label={`Comando ${index + 1}: ${NOME[command]}. Toque para apagar.`}
            disabled={travado}
            onClick={() => apagar(index)}
            className={className}
            style={style}
          >
            <Icone command={command} size={36} />
          </button>
        )
      })}
    </div>
  )

  const lateral = desenho ? (
    <div className="hidden w-[300px] flex-col gap-3 @min-[44rem]:flex">
      <p
        className="sz-display text-[26px] leading-[1.15] font-extrabold"
        style={{ color: VERDE.texto }}
      >
        O robô vem na sua direção.
      </p>
      <ol className="flex flex-col gap-2.5">
        {program.map((command, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: os passos do programa, em ordem
            key={index}
            className="sz-display flex h-[58px] items-center gap-3 rounded-[20px] px-3.5 text-[24px] font-extrabold text-white"
            style={{
              background: COR[command][0],
              boxShadow: passo === index ? '0 0 0 4px #ffc02e' : `0 5px 0 ${COR[command][1]}`,
            }}
          >
            <Icone command={command} size={34} />
            {NOME[command]}
          </li>
        ))}
      </ol>
      <p className="sz-display text-[22px] leading-[1.15] font-extrabold" style={{ color: TINTA }}>
        Toque na casa onde ele vai parar.
      </p>
    </div>
  ) : null

  /** Em pé, embaixo da malha: os passos dados em fichas, a frase e as mãos. */
  const lateralEmPe = desenho ? (
    <div className="flex w-full flex-col gap-2.5 @min-[44rem]:hidden">
      <ol
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${Math.max(1, program.length)}, minmax(0, 1fr))` }}
      >
        {program.map((command, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: os passos do programa, em ordem
            key={index}
            className="sz-display flex h-[58px] items-center justify-center gap-1 rounded-[18px] px-1.5 text-center text-[16px] leading-[1.05] font-extrabold text-white"
            style={{
              background: COR[command][0],
              boxShadow: passo === index ? '0 0 0 4px #ffc02e' : `0 4px 0 ${COR[command][1]}`,
            }}
          >
            <Icone command={command} size={26} />
            {NOME[command]}
          </li>
        ))}
      </ol>
      <div className="flex items-center gap-3">
        <p
          className="sz-display min-w-0 flex-1 text-[20px] leading-[1.15] font-extrabold"
          style={{ color: VERDE.texto }}
        >
          O robô vem na sua direção. Toque na casa onde ele para.
        </p>
        <Maos pisca={marks.has('maos')} deitada />
      </div>
    </div>
  ) : null

  const comandos = (['frente', 'direita', 'esquerda'] as const).map((command) => (
    <Botao
      key={command}
      tom={command === 'frente' ? 'cinza' : command === 'direita' ? 'azulado' : 'laranja'}
      label={NOME[command]}
      disabled={travado}
      onClick={() => add(command)}
      className="min-h-[76px] flex-col gap-0.5 px-1.5 py-1 text-[16px] leading-[1.05] @min-[44rem]:flex-row @min-[44rem]:justify-start @min-[44rem]:gap-3 @min-[44rem]:px-3 @min-[44rem]:text-[28px]"
    >
      <span className="grid size-[40px] shrink-0 place-items-center rounded-[14px] bg-white/20 @min-[44rem]:size-[52px] @min-[44rem]:rounded-[16px]">
        <Icone command={command} size={32} />
      </span>
      {NOME[command]}
    </Botao>
  ))
  const andarBotao = (
    <Botao
      tom="amarelo"
      label="Andar"
      disabled={travado}
      onClick={andar}
      className="min-h-[70px] flex-1 text-[28px] @min-[44rem]:mt-2 @min-[44rem]:min-h-[84px] @min-[44rem]:flex-none @min-[44rem]:text-[32px]"
    >
      <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 4l13 8-13 8z" fill={TINTA} />
      </svg>
      Andar
    </Botao>
  )
  const apagarBotao = (
    <Botao
      tom="branco"
      label="Apagar o programa"
      disabled={travado || !play.program.length}
      onClick={() => {
        volta()
        onPlay({ ...play, program: [] })
      }}
      className="min-h-[70px] min-w-[72px] px-3 text-[20px] @min-[44rem]:min-h-[64px] @min-[44rem]:w-[200px]"
    >
      <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M9 5h11v14H9l-6-7z"
          fill="none"
          stroke={TINTA}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M12 9l5 6M17 9l-5 6" stroke="#cf3f36" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <span className="hidden @min-[44rem]:inline">Apagar</span>
    </Botao>
  )
  /** Os botões do objeto: em pé, três comandos lado a lado e a linha Apagar, Andar, mãos. */
  const botoes = desenho ? null : (
    <>
      <div className="grid w-full grid-cols-3 gap-2 @min-[44rem]:hidden">{comandos}</div>
      <div className="flex w-full items-center gap-2.5 @min-[44rem]:hidden">
        {apagarBotao}
        {andarBotao}
        <Maos pisca={marks.has('maos')} deitada />
      </div>
      <div className="hidden w-[300px] flex-col gap-3 @min-[44rem]:flex">
        {comandos}
        {andarBotao}
        {apagarBotao}
      </div>
    </>
  )

  return (
    <div className="@container w-full py-1">
      <div className="flex flex-col items-center gap-2.5 @min-[44rem]:flex-row @min-[44rem]:items-start @min-[44rem]:gap-4">
        <div className="flex w-full flex-col items-center gap-2.5 @min-[44rem]:w-auto @min-[44rem]:flex-1 @min-[44rem]:gap-3">
          {malha}
          {fila}
        </div>
        {lateralEmPe}
        {lateral}
        {botoes}
        <div className="hidden @min-[56rem]:block">
          <Maos pisca={marks.has('maos')} />
        </div>
      </div>
      <div className="mt-3 hidden justify-center @min-[44rem]:flex @min-[56rem]:hidden">
        <Maos pisca={marks.has('maos')} />
      </div>
    </div>
  )
}

// ── Brinquedo do cartão: a seta que gira ──

function Seta({
  config,
  play,
  disabled,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'robo'>) {
  const arrow = config.arrow ?? { from: 'cima' as const, turns: 1 }
  const giros = play.turns
  const toy = mode === 'toy'
  const nomes = EXPLORADOR_ROBO_DIRECOES
  const agora = nomes[(nomes.indexOf(arrow.from) + giros) % 4] ?? 'cima'
  const R = 150
  const ponto = (a: number) => {
    const rad = (a * Math.PI) / 180
    return [210 + R * Math.sin(rad), 210 - R * Math.cos(rad)] as const
  }

  function girar() {
    onPlay({ ...play, turns: Math.min(12, giros + 1) })
  }
  function pronto() {
    const alvo = arrow.turns
    if (!toy) {
      onDecide?.(play)
      return
    }
    if (giros === alvo)
      onSay(
        `${palavraMaiuscula(alvo)} quartos de volta! Veja para onde ela aponta. Volte ao cartão e escolha.`,
      )
    else if (giros === 0) onSay('Toque em Um quarto de volta para girar a seta.')
    else if (giros < alvo)
      onSay(
        `Deu ${palavra(giros)} ${giros === 1 ? 'quarto' : 'quartos'} de volta. A pergunta pede ${alvo}.`,
      )
    else onSay(`Passou: deu ${palavra(giros)} quartos. Toque em Recomeçar.`)
  }

  return (
    <div className="@container w-full py-1">
      <div className="flex flex-col items-center gap-3 @min-[44rem]:flex-row @min-[44rem]:justify-center @min-[44rem]:gap-10">
        <div className="relative aspect-square w-full max-w-[250px] shrink-0 @min-[44rem]:max-w-[380px]">
          <svg viewBox="0 0 420 420" aria-hidden="true" className="absolute inset-0 h-full w-full">
            <circle cx="210" cy="210" r="150" fill="#fff" stroke="#bfe3cf" strokeWidth="6" />
            {[0, 1, 2, 3].map((i) => {
              const on = i < giros
              const [x0, y0] = ponto(i * 90 + 6)
              const [x1, y1] = ponto(i * 90 + 84)
              const am = ((i * 90 + 45) * Math.PI) / 180
              return (
                <g key={i}>
                  <path
                    d={`M${x0.toFixed(1)} ${y0.toFixed(1)} A${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`}
                    stroke={on ? '#0f9a55' : '#e3ece7'}
                    strokeWidth="16"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <text
                    x={(210 + 188 * Math.sin(am)).toFixed(0)}
                    y={(220 - 188 * Math.cos(am)).toFixed(0)}
                    textAnchor="middle"
                    fontFamily={BALOO}
                    fontWeight="800"
                    fontSize="30"
                    fill={on ? '#06472f' : '#b9c6d9'}
                  >
                    {i + 1}
                  </text>
                </g>
              )
            })}
          </svg>
          <div
            role="img"
            aria-label={`Seta apontando ${RUMO[agora]}`}
            className="absolute inset-[21%] transition-transform duration-[450ms]"
            style={{ transform: `rotate(${grau(arrow.from) + giros * 90}deg)` }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-full w-full">
              <path
                d="M12 21V4M5 10.5L12 3.5l7 7"
                stroke="#06472f"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
        <div className="flex w-full max-w-[440px] flex-col gap-3 @min-[44rem]:gap-5">
          <div className="flex items-center justify-center gap-4 @min-[44rem]:justify-start">
            <span
              className="sz-display text-[24px] font-extrabold @min-[44rem]:text-[28px]"
              style={{ color: VERDE.texto }}
            >
              Quartos de volta:
            </span>
            <span
              className="sz-display grid h-[64px] min-w-[64px] place-items-center rounded-[20px] text-[42px] font-extrabold text-white @min-[44rem]:h-[84px] @min-[44rem]:min-w-[84px] @min-[44rem]:rounded-[24px] @min-[44rem]:text-[54px]"
              style={{ background: VERDE.main }}
              aria-live="polite"
            >
              {giros}
            </span>
          </div>
          <Botao
            tom="azulado"
            label="Um quarto de volta"
            disabled={disabled}
            onClick={girar}
            className="min-h-[80px] justify-start gap-3.5 px-5 text-[28px] @min-[44rem]:min-h-[92px] @min-[44rem]:text-[32px]"
          >
            <span className="grid size-[60px] shrink-0 place-items-center rounded-[18px] bg-white/20">
              <Icone command="direita" size={44} />
            </span>
            Um quarto de volta
          </Botao>
          <div className="flex gap-3 @min-[44rem]:flex-wrap @min-[44rem]:gap-4">
            <Botao
              tom="amarelo"
              label="Pronto"
              disabled={disabled}
              onClick={pronto}
              className="min-h-[76px] flex-1 text-[30px] @min-[44rem]:min-h-[88px] @min-[44rem]:text-[32px]"
            >
              Pronto
            </Botao>
            <Botao
              tom="branco"
              label="Recomeçar a seta"
              disabled={disabled || giros === 0}
              onClick={() => {
                onPlay({ ...play, turns: 0 })
                onSay('A seta voltou para cima.')
              }}
              className="min-h-[76px] px-5 text-[22px] @min-[44rem]:min-h-[84px] @min-[44rem]:px-6"
            >
              Recomeçar
            </Botao>
          </div>
        </div>
      </div>
    </div>
  )
}

const palavraMaiuscula = (n: number) => {
  const texto = palavra(n)
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** A figura do cartão (R3): a seta para cima e os três quartos de volta numerados, com “?”. */
export function RoboCartao({ config }: Readonly<{ config: FaiscaGameConfigOf<'robo'> }>) {
  const arrow = config.arrow
  if (!arrow) return null
  const arc = (a0: number, a1: number) => {
    const p = (a: number) => {
      const rad = (a * Math.PI) / 180
      return `${(700 + 88 * Math.sin(rad)).toFixed(1)} ${(152 - 88 * Math.cos(rad)).toFixed(1)}`
    }
    return `M${p(a0)} A88 88 0 0 1 ${p(a1)}`
  }
  const voltas = Array.from({ length: arrow.turns }, (_, i) => i)
  return (
    <svg
      role="img"
      aria-label={`Uma seta apontando ${RUMO[arrow.from]}. ${palavraMaiuscula(arrow.turns)} quartos de volta para a direita.`}
      viewBox="0 0 1104 262"
      className="h-auto w-full"
    >
      <rect x="0" y="0" width="1104" height="262" rx="22" fill="#f3faf6" />
      <text
        x="552"
        y="40"
        textAnchor="middle"
        fontFamily={NUNITO}
        fontWeight="900"
        fontSize="27"
        fill={TINTA}
      >
        {`A seta aponta ${RUMO[arrow.from]}. Ela dá ${arrow.turns} quartos de volta para a direita.`}
      </text>
      <g transform={`translate(300 64) scale(7.5) rotate(${grau(arrow.from)} 12 13)`}>
        <path
          d="M12 24V3M5 10L12 2l7 8"
          stroke="#06472f"
          strokeWidth="2.6"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <circle cx="700" cy="152" r="88" fill="#fff" stroke="#bfe3cf" strokeWidth="4" />
      <path d="M700 152 V 74" stroke="#06472f" strokeWidth="6" strokeLinecap="round" />
      <circle cx="700" cy="152" r="8" fill="#06472f" />
      {voltas.map((i) => {
        const a1 = i * 90 + 82
        const rad = (a1 * Math.PI) / 180
        const hx = 700 + 88 * Math.sin(rad)
        const hy = 152 - 88 * Math.cos(rad)
        const am = ((i * 90 + 45) * Math.PI) / 180
        return (
          <g key={i}>
            <path
              d={arc(i * 90 + 8, a1)}
              stroke="#0b7a54"
              strokeWidth="8"
              fill="none"
              strokeLinecap="round"
            />
            <g transform={`translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${a1})`}>
              <path
                d="M-12 -10 L4 0 L-12 10"
                fill="none"
                stroke="#0b7a54"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            <text
              x={(700 + 118 * Math.sin(am)).toFixed(0)}
              y={(152 - 118 * Math.cos(am) + 11).toFixed(0)}
              textAnchor="middle"
              fontFamily={BALOO}
              fontWeight="800"
              fontSize="32"
              fill="#06472f"
            >
              {i + 1}
            </text>
          </g>
        )
      })}
      <text
        x="900"
        y="160"
        textAnchor="middle"
        fontFamily={BALOO}
        fontWeight="800"
        fontSize="64"
        fill="#06472f"
      >
        ?
      </text>
    </svg>
  )
}
