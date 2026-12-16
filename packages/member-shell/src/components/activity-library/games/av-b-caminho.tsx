'use client'

import {
  type FAISCA_PATH_COMMANDS,
  faiscaAllCount,
  faiscaNumberWord,
  faiscaTracePath,
  faiscaWayCheck,
} from '@sistemazero/core/activity-games'
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import {
  Achado,
  BotaoAchei,
  BotaoCanvas,
  CasaSvg,
  Lupa,
  PALETA,
  PedraSvg,
  SetaSvg,
  TINTA,
  useTreme,
  VagaAchado,
  VERDE,
  ZappyNaMalha,
} from './av-b-pecas'
import { type FaiscaAvGameProps, PlacaDoZappy, placaAberta } from './faisca-av-kit'
import { FAISCA_PACE } from './faisca-game-kit'

/**
 * 06 · O programa com defeito (protótipo V06). Dois modos do caminho com setas:
 * - `fix`: o programa do Zappy vem pronto e bate; a placa pergunta se ele leva para casa. Tocar
 *   numa seta gira ela; “Voar!” mostra e confere. Só UMA seta pode mudar (“Desfazer” volta).
 * - `goal: 'todos'`: montar programas de exatamente N setas; cada um que chega vira um achado com
 *   o caminho desenhado. Repetido treme. “Achei todos” confere.
 */

type Command = (typeof FAISCA_PATH_COMMANDS)[number]
type Point = Readonly<{ x: number; y: number }>

/** Casa de 88 px e 8 de vão (96 por passo), como no canvas. */
const C = 96
const CASA = C - 8
const GIRO: Record<Command, Command> = { right: 'up', up: 'left', left: 'down', down: 'right' }
const NOME: Record<Command, string> = {
  right: 'direita',
  left: 'esquerda',
  up: 'cima',
  down: 'baixo',
}
const PAD: readonly { dir: Command; label: string; x: number; y: number }[] = [
  { dir: 'up', label: 'Para cima', x: 96, y: 0 },
  { dir: 'left', label: 'Para a esquerda', x: 0, y: 96 },
  { dir: 'right', label: 'Para a direita', x: 192, y: 96 },
  { dir: 'down', label: 'Para baixo', x: 96, y: 192 },
]
/** A ordem das setas na linha (estreita): esquerda, cima, baixo, direita. */
const NA_LINHA: Record<Command, string> = {
  left: 'order-1',
  up: 'order-2',
  down: 'order-3',
  right: 'order-4',
}
const FALAS_GUARDEI = [
  'Chegou! Guardei. Tem outro jeito?',
  'Guardei! E outro caminho?',
  'Mais um! Tem mais algum?',
]

/** O tempo de cada passo do voo (o canvas usa 420 ms). */
const passoDoVoo = () => Math.max(1, Math.round(FAISCA_PACE.count * 0.55))

export function CaminhoAv({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
  round,
}: FaiscaAvGameProps<'caminho'>) {
  const fix = Boolean(config.fix)
  const given = config.given ?? []
  const length = config.length ?? config.maxCommands
  const commands = play.commands
  const toy = mode === 'toy'
  const still = mode === 'still'
  const total = faiscaAllCount(config) ?? 0
  const placa = placaAberta(config, round)
  const [voo, setVoo] = useState<{ pts: readonly Point[]; passos: number; i: number } | null>(null)
  const [pousou, setPousou] = useState<Point | null>(null)
  const [bateu, setBateu] = useState<number | null>(null)
  const [trilha, setTrilha] = useState<{ pts: readonly Point[]; cor: string } | null>(null)
  const [locais, setLocais] = useState<ReadonlySet<string>>(new Set())
  const [repetido, tremer] = useTreme<number>()
  const fim = useRef<(() => void) | null>(null)

  useEffect(() => {
    if (!voo) return
    const passo = passoDoVoo()
    if (voo.i >= voo.passos) {
      const timer = setTimeout(() => {
        setVoo(null)
        const acabou = fim.current
        fim.current = null
        acabou?.()
      }, passo + 150)
      return () => clearTimeout(timer)
    }
    const timer = setTimeout(() => setVoo({ ...voo, i: voo.i + 1 }), passo)
    return () => clearTimeout(timer)
  }, [voo])

  const voando = voo !== null
  const travado = disabled || voando

  /** Qualquer mudança nas setas: o Zappy volta ao começo e o desenho do voo some. */
  function mudar(next: readonly Command[]) {
    setPousou(null)
    setBateu(null)
    setTrilha(null)
    setLocais(new Set())
    onPlay({ ...play, commands: [...next] })
  }

  function girar(index: number) {
    if (travado) return
    if (placa) {
      onSay('Primeiro responda ao Zappy: está certo?')
      return
    }
    const atual = commands[index]
    if (!atual) return
    mudar(commands.map((item, i) => (i === index ? GIRO[atual] : item)))
  }

  function desfazer() {
    if (travado) return
    mudar(given)
    onSay('Voltou como o Zappy fez.')
  }

  function por(dir: Command) {
    if (travado) return
    if (commands.length >= length) {
      onSay(`Use só ${faiscaNumberWord(length, true)} setas.`)
      return
    }
    mudar([...commands, dir])
  }

  function apagar() {
    if (travado || !commands.length) return
    mudar(commands.slice(0, -1))
  }

  function voar() {
    if (travado) return
    if (placa) {
      onSay('Primeiro responda ao Zappy: está certo?')
      return
    }
    if (!commands.length) {
      onSay('Toque nas setas verdes para montar o caminho.')
      return
    }
    if (!fix && commands.length < length) {
      onSay(`Faltam setas. Use ${faiscaNumberWord(length, true)}.`)
      return
    }
    const programa = [...commands]
    const trace = faiscaTracePath(config, programa)
    const passos = trace.blockedAt ?? programa.length
    setPousou(null)
    setBateu(null)
    setTrilha(null)
    setLocais(new Set())
    fim.current = () => depois(programa, trace.points, trace.blockedAt, trace.reached)
    setVoo({ pts: trace.points, passos, i: 0 })
    onSay('Lá vai o Zappy!')
  }

  function depois(
    programa: readonly Command[],
    pts: readonly Point[],
    blockedAt: number | null,
    reached: boolean,
  ) {
    setPousou(pts[pts.length - 1] ?? config.start)
    if (blockedAt !== null) setBateu(blockedAt)
    if (fix) {
      const igual = programa.every((item, index) => item === given[index])
      if (igual && blockedAt !== null) {
        const last = pts[pts.length - 1] ?? config.start
        const dir = programa[blockedAt] ?? 'right'
        const nx = last.x + (dir === 'right' ? 1 : dir === 'left' ? -1 : 0)
        const ny = last.y + (dir === 'down' ? 1 : dir === 'up' ? -1 : 0)
        const fora = nx < 0 || ny < 0 || nx >= config.columns || ny >= config.rows
        onSay(
          `${fora ? 'Saiu da malha' : 'Bateu na pedra'}! O programa tem defeito. Troque SÓ UMA seta: toque nela para girar.`,
        )
        return
      }
      if (reached) setTrilha({ pts, cor: PALETA[0] })
      // “Voar!” decide: o palco confere (só uma trocada e chegou?).
      if (onDecide && mode === 'play') onDecide({ ...play, commands: [...programa] })
      return
    }
    const jogada = { ...play, commands: [...programa] }
    const check = faiscaWayCheck(config, jogada, round.found)
    const reset = { ...play, commands: [] }
    if (check.ok) {
      const cor = PALETA[round.found.length % PALETA.length] ?? PALETA[0]
      setTrilha({ pts, cor })
      setPousou(null)
      const achados = round.found.length + 1
      round.onFound([...round.found, jogada], reset)
      if (toy && achados >= total) onSay('Achou todos! Conte os caminhos e escolha no cartão.')
      else onSay(FALAS_GUARDEI[achados % 3] ?? 'Guardei!')
      return
    }
    const repetidoMark = check.marks?.find((mark) => mark.startsWith('achado-'))
    if (repetidoMark) {
      const index = Number(repetidoMark.slice('achado-'.length))
      tremer(index)
      setTrilha({ pts, cor: PALETA[index % PALETA.length] ?? PALETA[0] })
      setPousou(null)
      onPlay(reset)
      onSay(check.feedback)
      return
    }
    setLocais(new Set(check.marks ?? []))
    onSay(check.feedback)
  }

  function acheiTodos() {
    if (!toy) {
      round.onDone()
      return
    }
    const vez = round.done + 1
    round.onDone()
    const falta = total - round.found.length
    if (falta <= 0) {
      onSay('Achou todos! Conte os caminhos e escolha no cartão.')
      return
    }
    if (vez === 1) {
      onSay('Ainda falta um jeito! Mude o lugar da seta para cima.')
      return
    }
    onSay(
      `${falta === 1 ? 'Falta um caminho.' : `Faltam ${faiscaNumberWord(falta)} caminhos.`} Olhe os achados: onde a seta para cima ainda não foi?`,
    )
  }

  const zappy = voo ? (voo.pts[voo.i] ?? config.start) : (pousou ?? config.start)
  const passoAgora = voo && voo.i > 0 ? voo.i - 1 : null
  const tremeZappy = !voo && bateu !== null
  const todosMarks = new Set([...marks, ...locais])
  const slots = fix ? given.length : length
  const centro = (p: Point) => `${p.x * C + CASA / 2} ${p.y * C + CASA / 2}`

  const grade = (
    <div
      role="group"
      aria-label="Malha do Zappy"
      // Achar todos, estreita: a malha só mostra (não se toca nela), então encolhe para o resto caber.
      className={cn('relative shrink-0', !fix && '[zoom:0.75] @min-[54rem]:[zoom:1]')}
      style={{ width: config.columns * C - 8, height: config.rows * C - 8 }}
    >
      {Array.from({ length: config.rows * config.columns }, (_, index) => {
        const x = index % config.columns
        const y = Math.floor(index / config.columns)
        return (
          <span
            key={`${x},${y}`}
            className="absolute rounded-[14px]"
            style={{
              left: x * C,
              top: y * C,
              width: CASA,
              height: CASA,
              background: (x + y) % 2 ? '#e4f4ea' : '#d5f2e1',
            }}
          />
        )
      })}
      {config.rocks.map((rock) => (
        <PedraSvg
          key={`${rock.x},${rock.y}`}
          size={CASA}
          style={{ left: rock.x * C, top: rock.y * C, zIndex: 6 }}
        />
      ))}
      {config.home ? (
        <CasaSvg
          size={CASA}
          style={{ left: config.home.x * C, top: config.home.y * C, zIndex: 6 }}
        />
      ) : null}
      {trilha ? (
        <svg
          aria-hidden="true"
          className="fg-pop pointer-events-none absolute inset-0"
          width={config.columns * C}
          height={config.rows * C}
          style={{ zIndex: 8 }}
        >
          <path
            d={trilha.pts.map((p, i) => `${i ? 'L' : 'M'}${centro(p)}`).join(' ')}
            stroke={trilha.cor}
            strokeWidth="12"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity=".75"
          />
        </svg>
      ) : null}
      <ZappyNaMalha
        size={CASA}
        className={cn(tremeZappy && 'fg-wrong')}
        style={{
          left: zappy.x * C,
          top: zappy.y * C,
          zIndex: 10,
          transition: 'left .38s ease, top .38s ease',
        }}
      />
    </div>
  )

  const programa = (
    <ol
      aria-label={fix ? 'Programa do Zappy' : 'Programa'}
      className={cn(
        'flex h-[90px] shrink-0 items-center gap-2 self-start rounded-3xl px-3',
        // No celular a fila das setas do Zappy ocupa a largura toda: cada seta ganha um alvo largo.
        fix &&
          'w-full gap-0 self-stretch @min-[54rem]:w-auto @min-[54rem]:gap-2 @min-[54rem]:self-start',
      )}
      style={{ background: VERDE.painel, boxShadow: `inset 0 0 0 3px ${VERDE.borda}` }}
    >
      {commands.map((dir, index) => {
        const bat = !voo && (bateu === index || todosMarks.has(`passo-${index}`))
        const at = passoAgora === index && !bat
        const troc = fix && dir !== given[index]
        const pisca = troc && todosMarks.has(`seta-${index}`)
        const bg = bat ? '#cf3f36' : at ? '#ffc02e' : troc ? '#1b5cf3' : VERDE.main
        const step = bat ? '#9e2a22' : at ? '#b98100' : troc ? '#1343b8' : VERDE.deep
        const style = {
          background: bg,
          boxShadow: `0 5px 0 ${step}${troc ? ', 0 0 0 4px #ffc02e' : ''}`,
        }
        const label = `Seta ${index + 1}: ${NOME[dir]}${fix ? '. Toque para girar.' : ''}`
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade do passo
          <li key={index} className={cn('flex', fix && 'h-full flex-1 @min-[54rem]:flex-none')}>
            {fix ? (
              // O alvo é a fatia toda da fila (invisível); o desenho da seta fica no meio.
              <button
                type="button"
                aria-label={label}
                disabled={disabled || still}
                onClick={() => girar(index)}
                className={cn(
                  'group grid h-full w-full place-items-center',
                  pisca && 'animate-pulse',
                )}
              >
                <span
                  className="grid h-[68px] w-[62px] place-items-center rounded-2xl transition group-active:translate-y-1"
                  style={style}
                >
                  <SetaSvg dir={dir} size={38} />
                </span>
              </button>
            ) : (
              <span
                role="img"
                aria-label={label}
                className="grid h-[68px] w-[62px] place-items-center rounded-2xl"
                style={style}
              >
                <SetaSvg dir={dir} size={38} />
              </span>
            )}
          </li>
        )
      })}
      {Array.from({ length: Math.max(0, slots - commands.length) }, (_, index) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: vagas iguais
          key={`vaga-${index}`}
          className="h-[68px] w-[62px] rounded-2xl border-[3px] border-dashed"
          style={{ borderColor: VERDE.linha }}
        >
          <span className="sr-only">Vaga</span>
        </li>
      ))}
    </ol>
  )

  const voarBtn = (
    <BotaoCanvas
      label="Voar"
      tom="amarelo"
      disabled={travado}
      onClick={voar}
      className="h-[88px] w-[220px] text-[34px]"
    >
      <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 4l13 8-13 8z" fill={TINTA} />
      </svg>
      Voar!
    </BotaoCanvas>
  )

  let controles: ReactNode = null
  if (!still && fix)
    controles = (
      <div className="flex flex-wrap items-center gap-6">
        <div
          aria-hidden="true"
          className="hidden h-[170px] w-[310px] items-center justify-center gap-4 rounded-[28px] @min-[54rem]:flex"
          style={{ background: VERDE.painel, opacity: placa ? 0.4 : 1 }}
        >
          <span
            className="grid h-[84px] w-[78px] place-items-center rounded-[18px]"
            style={{ background: VERDE.main, boxShadow: `0 6px 0 ${VERDE.deep}` }}
          >
            <SetaSvg dir="right" size={46} />
          </span>
          <svg width="80" height="60" viewBox="0 0 32 24" style={{ color: VERDE.deep }}>
            <path
              d="M3 18 C 8 4, 22 4, 27 15"
              stroke="currentColor"
              strokeWidth="2.8"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M22 13.5 L27.5 16 L29 10.5"
              stroke="currentColor"
              strokeWidth="2.8"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span
            className="grid h-[84px] w-[78px] place-items-center rounded-[18px]"
            style={{ background: VERDE.main, boxShadow: `0 6px 0 ${VERDE.deep}` }}
          >
            <SetaSvg dir="up" size={46} />
          </span>
        </div>
        <div className="flex gap-6 @min-[54rem]:flex-col">
          <BotaoCanvas
            label="Desfazer"
            tom="branco"
            disabled={travado}
            onClick={desfazer}
            className="h-[84px] w-[220px] text-[26px]"
          >
            <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M9 7H4v-5"
                stroke={TINTA}
                strokeWidth="2.4"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                transform="translate(0 3)"
              />
              <path
                d="M4.5 9.5A8 8 0 1 1 6 17"
                stroke={TINTA}
                strokeWidth="2.4"
                fill="none"
                strokeLinecap="round"
              />
            </svg>
            Desfazer
          </BotaoCanvas>
          {voarBtn}
        </div>
      </div>
    )
  else if (!still)
    controles = (
      // Estreita: as quatro setas numa linha embaixo, e Apagar e Voar ao lado do programa (o
      // `contents` solta os botões na fila de cima). Larga: a cruz do protótipo.
      <div className="contents @min-[54rem]:flex @min-[54rem]:flex-wrap @min-[54rem]:items-center @min-[54rem]:gap-6">
        <div className="order-last flex w-full justify-center @min-[54rem]:relative @min-[54rem]:order-none @min-[54rem]:block @min-[54rem]:size-[280px] @min-[54rem]:shrink-0">
          {PAD.map((item) => (
            <button
              key={item.dir}
              type="button"
              aria-label={item.label}
              disabled={travado}
              onClick={() => por(item.dir)}
              className={cn(
                'group grid size-[96px] shrink-0 place-items-center disabled:opacity-60',
                '@min-[54rem]:absolute @min-[54rem]:top-[var(--py)] @min-[54rem]:left-[var(--px)] @min-[54rem]:order-none',
                NA_LINHA[item.dir],
              )}
              style={{ '--px': `${item.x - 5}px`, '--py': `${item.y - 5}px` } as CSSProperties}
            >
              {/* O alvo encosta no vizinho (96); o desenho continua com 86. */}
              <span
                className="grid size-[86px] place-items-center rounded-[26px] transition group-active:translate-y-1"
                style={{ background: VERDE.main, boxShadow: `0 7px 0 ${VERDE.deep}` }}
              >
                <SetaSvg dir={item.dir} size={54} />
              </span>
            </button>
          ))}
        </div>
        <div className="contents @min-[54rem]:flex @min-[54rem]:flex-col @min-[54rem]:items-start @min-[54rem]:gap-6">
          <BotaoCanvas
            label="Apagar a última seta"
            tom="branco"
            disabled={travado}
            onClick={apagar}
            className="h-[84px] w-[110px]"
          >
            <svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M9 5h11v14H9l-6-7z"
                fill="none"
                stroke={TINTA}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M12 9l5 6M17 9l-5 6"
                stroke="#cf3f36"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </BotaoCanvas>
          {voarBtn}
        </div>
      </div>
    )

  const m = 18
  const mapaW = config.columns * m
  const mapaH = config.rows * m
  const l0 = (116 - mapaW) / 2
  const t0 = (84 - mapaH) / 2
  const mini = (p: Point) => `${l0 + p.x * m + m / 2} ${t0 + p.y * m + m / 2}`

  return (
    <div className="@container flex w-full flex-col gap-4">
      {fix ? (
        <div className="min-h-[88px]">
          <PlacaDoZappy
            config={config}
            round={round}
            onSay={onSay}
            disabled={disabled}
            mostre="Mostre! Aperte Voar e veja onde bate."
            entaoMostre="Então mostre! Aperte Voar."
          />
        </div>
      ) : (
        <div
          className="flex flex-wrap items-center gap-3 rounded-[26px] px-4 py-2"
          style={{ background: VERDE.faixa, boxShadow: `inset 0 0 0 3px ${VERDE.borda}` }}
        >
          <ol
            aria-label="Caminhos achados"
            className="flex min-h-[92px] flex-wrap items-center gap-3"
          >
            <li aria-hidden="true" className="flex">
              <Lupa />
            </li>
            {round.found.map((item, index) => {
              if (item.mechanic !== 'caminho') return null
              const pts = faiscaTracePath(config, item.commands).points
              const cor = PALETA[index % PALETA.length] ?? PALETA[0]
              const z = pts[0] ?? config.start
              return (
                <Achado
                  // biome-ignore lint/suspicious/noArrayIndexKey: a ordem em que achou
                  key={index}
                  width={116}
                  height={84}
                  cor={cor}
                  ativo={repetido === index}
                  treme={repetido === index || marks.has(`achado-${index}`)}
                  label={`Caminho ${index + 1}: ${item.commands.map((dir) => NOME[dir]).join(', ')}`}
                >
                  <span
                    className="absolute rounded-md"
                    style={{
                      left: l0,
                      top: t0,
                      width: mapaW,
                      height: mapaH,
                      backgroundColor: '#e4f4ea',
                      backgroundImage:
                        'linear-gradient(#fff 2px, transparent 2px), linear-gradient(90deg, #fff 2px, transparent 2px)',
                      backgroundSize: `${m}px ${m}px`,
                    }}
                  />
                  {config.home ? (
                    <span
                      className="absolute size-3.5 rounded-[3px]"
                      style={{
                        left: l0 + config.home.x * m + 2,
                        top: t0 + config.home.y * m + 2,
                        background: '#cf3f36',
                      }}
                    />
                  ) : null}
                  <svg
                    aria-hidden="true"
                    width="116"
                    height="84"
                    viewBox="0 0 116 84"
                    className="absolute top-0 left-0"
                  >
                    <path
                      d={pts.map((p, i) => `${i ? 'L' : 'M'}${mini(p)}`).join(' ')}
                      stroke={cor}
                      strokeWidth="5"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={l0 + z.x * m + m / 2}
                      cy={t0 + z.y * m + m / 2}
                      r="6"
                      fill="#ffc02e"
                      stroke="#b98100"
                      strokeWidth="2"
                    />
                  </svg>
                </Achado>
              )
            })}
            {still ? null : <VagaAchado width={116} height={84} />}
          </ol>
          {still ? null : <BotaoAchei disabled={travado} onClick={acheiTodos} />}
        </div>
      )}
      <div className="flex flex-col items-center gap-6 @min-[54rem]:flex-row @min-[54rem]:items-start @min-[54rem]:justify-center">
        {grade}
        <div
          className={cn(
            'flex @min-[54rem]:flex-col @min-[54rem]:items-start @min-[54rem]:gap-6',
            fix
              ? 'w-full flex-col items-center gap-6 @min-[54rem]:w-auto'
              : 'flex-row flex-wrap items-center justify-center gap-4',
          )}
        >
          {programa}
          {controles}
        </div>
      </div>
    </div>
  )
}
