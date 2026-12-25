'use client'

import {
  type ExploradorArrow,
  type ExploradorBootDirection,
  type ExploradorShape,
  FAISCA_CARD_LETTERS,
  type FaiscaCardOption,
  type FaiscaGameConfig,
  faiscaCardOptionLabel,
  faiscaCardReading,
  isExploradorGame,
} from '@sistemazero/core/activity-games'
import type { CSSProperties } from 'react'
import { cn } from '../../../lib/cn'
import { ZappyStill } from '../../lesson-ui/mascot'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { BICHO } from './av-c-comum'
import { BEAD_HEX } from './counting-games'
import { FiguraDoAno } from './explorador/ano-figuras'
import { Dots, FAISCA_DAY_STYLE, FAISCA_PERSON_STYLE } from './faisca-game-kit'
import { FiguraPlano, PecasPlano } from './plano-pecas'

/**
 * Cartão de desafio (rodada 3 do Intermediário): a figura parada vem de quem chama; aqui ficam as
 * alternativas de A a E (três na Faísca até o Intermediário), no formato das provas. Uma escolha por vez; a certa só o servidor
 * sabe. Toda alternativa é um botão grande, com o nome falado no `aria-label` e no Ouvir.
 */
export function FaiscaCardOptions({
  config,
  choice,
  disabled,
  marks,
  onChoose,
  semOuvir = false,
}: Readonly<{
  config: FaiscaGameConfig
  choice: number | null
  disabled: boolean
  marks: ReadonlySet<string>
  onChoose: (index: number) => void
  /** Explorador: o Ouvir das alternativas fica junto do Testar, fora daqui (`CartaoOuvir`). */
  semOuvir?: boolean
}>) {
  const card = config.card
  if (!card) return null
  return (
    <fieldset className="@container/cartao flex flex-col gap-3" disabled={disabled}>
      <legend className="sr-only">
        Escolha uma alternativa, de A até {FAISCA_CARD_LETTERS[card.options.length - 1]}
      </legend>
      {semOuvir ? null : (
        <div className="flex justify-end">
          <CartaoOuvir config={config} card={card} />
        </div>
      )}
      <div
        className={cn(
          'grid grid-cols-3 gap-2 sm:gap-3',
          card.options.length > 3 && '@min-[34rem]/cartao:grid-cols-5',
        )}
      >
        {card.options.map((option, index) => {
          const letter = FAISCA_CARD_LETTERS[index] ?? ''
          const chosen = choice === index
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a letra da alternativa
              key={index}
              type="button"
              aria-pressed={chosen}
              aria-label={`${letter}: ${faiscaCardOptionLabel(option, index, eitherOf(config))}`}
              data-fg-option={index}
              onClick={() => onChoose(index)}
              className={cn(
                'fg-card relative flex min-h-28 min-w-0 flex-col items-center justify-center gap-2 rounded-3xl border-4 bg-white p-1.5 pt-9 shadow-[0_5px_0_#c7d2fe] transition sm:min-h-36 sm:p-3 sm:pt-10',
                chosen ? 'border-violet-500 bg-violet-50' : 'border-violet-100',
                chosen && marks.has(`opcao-${index}`) && 'fg-wrong border-rose-400',
              )}
            >
              <span
                className={cn(
                  'absolute top-1.5 left-1.5 flex size-8 items-center sm:top-2 sm:left-2 sm:size-9 justify-center rounded-full text-lg font-black',
                  chosen ? 'bg-violet-500 text-white' : 'bg-violet-100 text-violet-700',
                )}
                aria-hidden="true"
              >
                {letter}
              </span>
              <OptionDrawing config={config} option={option} letter={letter} />
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

/** O Ouvir que lê as alternativas do cartão. */
export function CartaoOuvir({
  config,
  card,
  style,
}: Readonly<{
  config: FaiscaGameConfig
  card: NonNullable<FaiscaGameConfig['card']>
  style?: CSSProperties
}>) {
  return (
    <ZappyOuvirButton
      textos={[leituraDoCartao(config, card)]}
      rotulo="Ouvir as alternativas"
      style={style}
    />
  )
}

/** As alternativas lidas em voz alta: “A, cinco. B, sete.” */
export function leituraDoCartao(
  config: FaiscaGameConfig,
  card: NonNullable<FaiscaGameConfig['card']>,
): string {
  return faiscaCardReading(card, eitherOf(config))
}

/** O rosto de quem está na fila ou na cadeira. */
function Rosto({ item, size }: Readonly<{ item: keyof typeof FAISCA_PERSON_STYLE; size: number }>) {
  if (item === 'zappy')
    return (
      <span style={{ width: size, height: size }}>
        <ZappyStill className="size-full" />
      </span>
    )
  if (item === 'debinha' || item === 'dede')
    return <FiguraPlano icon={item === 'debinha' ? 'lia' : 'leo'} size={size} />
  const Bicho = BICHO[item as keyof typeof BICHO]
  if (Bicho)
    return (
      <span style={{ width: size, height: size }}>
        <Bicho className="size-full" />
      </span>
    )
  const person = FAISCA_PERSON_STYLE[item]
  return (
    <span
      className="flex size-9 items-center justify-center rounded-full text-lg font-black text-white sm:size-12 sm:text-xl"
      style={{ background: person.color }}
    >
      {person.initial}
    </span>
  )
}

/** Nas cadeiras (Avançado), duas pessoas na mesma alternativa se leem “A ou B”. */
function eitherOf(config: FaiscaGameConfig): boolean {
  return config.mechanic === 'casas' && config.mode === 'cadeiras'
}

function OptionDrawing({
  config,
  option,
  letter,
}: Readonly<{ config: FaiscaGameConfig; option: FaiscaCardOption; letter: string }>) {
  switch (option.kind) {
    case 'compra':
      return (
        <>
          <PecasPlano pieces={option.pieces} />
          <span>{option.label}</span>
        </>
      )
    case 'numero':
      // O Explorador lê algarismos: só o número, grande.
      if (isExploradorGame(config))
        return (
          <span className="text-4xl font-black leading-none text-violet-800" aria-hidden="true">
            {option.value}
          </span>
        )
      if (config.mechanic === 'planejamento')
        return (
          <>
            <b className="fp-num">{option.value}</b>
            <span className="flex h-6 items-center justify-center">
              {FAISCA_CARD_LETTERS.slice(0, option.value).map((k) => (
                <FiguraPlano key={k} icon="moeda" size={22} />
              ))}
              {option.value === 6 && <FiguraPlano icon="moeda" size={22} />}
            </span>
          </>
        )
      return (
        <span
          data-fg-pontos
          className="flex flex-col items-center gap-2 text-violet-800"
          aria-hidden="true"
        >
          {option.value > 0 ? <Dots count={option.value} /> : <span className="h-3" />}
          <span className="text-3xl font-black leading-none">{option.value}</span>
        </span>
      )
    case 'dia': {
      const day = FAISCA_DAY_STYLE[option.day]
      return (
        <span
          className="flex h-16 w-full max-w-24 items-center justify-center rounded-2xl text-xl font-black text-white shadow-[0_4px_0_rgb(15_23_42/0.2)]"
          style={{ background: day?.color }}
          aria-hidden="true"
        >
          {/* O Explorador lê: o nome do dia por extenso, como no protótipo. */}
          {isExploradorGame(config) ? day?.name : day?.short}
        </span>
      )
    }
    case 'pessoas': {
      if (!option.ids.length)
        return (
          <span className="flex flex-col items-center" aria-hidden="true">
            <span className="text-3xl font-black text-violet-400">?</span>
            {config.mechanic === 'casas' ? (
              <span className="flex items-center">
                {config.items.map((item) => (
                  <Rosto key={item} item={item} size={34} />
                ))}
              </span>
            ) : null}
          </span>
        )
      return (
        <span className="flex items-center gap-1" aria-hidden="true">
          {option.ids.map((item, index) => {
            const person = FAISCA_PERSON_STYLE[item]
            return (
              <span key={item} className="flex items-center gap-1">
                {index > 0 ? (
                  <span className="text-xl font-black text-violet-500 sm:text-3xl">
                    {eitherOf(config) ? 'ou' : '='}
                  </span>
                ) : null}
                <span className="flex flex-col items-center">
                  <Rosto item={item} size={option.ids.length > 1 ? 44 : 68} />
                  <span className="text-xs font-bold text-slate-600 sm:text-sm">{person.name}</span>
                </span>
              </span>
            )
          })}
        </span>
      )
    }
    case 'casa': {
      const columns = config.mechanic === 'caminho' ? config.columns : 1
      const rows = config.mechanic === 'caminho' ? config.rows : 1
      const quantas = config.card?.options.length ?? 5
      const size = 14
      return (
        <svg
          viewBox={`0 0 ${columns * size} ${rows * size}`}
          className={cn('w-auto max-w-full', quantas > 3 ? 'h-16' : 'h-24')}
          aria-hidden="true"
        >
          {Array.from({ length: columns * rows }, (_, index) => {
            const x = index % columns
            const y = Math.floor(index / columns)
            const hit = x === option.x && y === option.y
            return (
              <rect
                // biome-ignore lint/suspicious/noArrayIndexKey: casas fixas da malha
                key={index}
                x={x * size + 1}
                y={y * size + 1}
                width={size - 2}
                height={size - 2}
                rx={3}
                fill={hit ? '#8b5cf6' : '#ede9fe'}
              />
            )
          })}
          <text
            x={option.x * size + size / 2}
            y={option.y * size + size / 2 + 4}
            textAnchor="middle"
            fontSize="10"
            fontWeight="900"
            fill="#fff"
          >
            {letter}
          </text>
        </svg>
      )
    }
    case 'folha': {
      // Explorador Intermediário (dobrar): a folha 8 × 5 dobrada duas vezes (de pé e deitada), com o
      // quadriculado, o papel creme e os cortes grandes na cor do acampamento, como no canvas.
      const duasDobras = config.mechanic === 'dobrar'
      const columns = config.mechanic === 'espelho' ? config.columns * 2 : duasDobras ? 8 : 6
      const rows = config.mechanic === 'espelho' ? config.rows : duasDobras ? 5 : 3
      const size = 20
      const dobra = duasDobras ? 'var(--fg-ilha, #6d3bf5)' : '#f472b6'
      return (
        <svg
          viewBox={`0 0 ${columns * size} ${rows * size}`}
          className={cn('w-auto max-w-full', duasDobras ? 'h-24' : 'h-20')}
          aria-hidden="true"
        >
          <rect
            x={1}
            y={1}
            width={columns * size - 2}
            height={rows * size - 2}
            rx={duasDobras ? 3 : 6}
            fill={duasDobras ? '#fdf6e3' : '#fdf2f8'}
            stroke={duasDobras ? '#d9b56a' : '#f9a8d4'}
            strokeWidth={2}
          />
          {duasDobras ? (
            <path
              d={[
                ...Array.from(
                  { length: columns - 1 },
                  (_, index) => `M${(index + 1) * size} 2V${rows * size - 2}`,
                ),
                ...Array.from(
                  { length: rows - 1 },
                  (_, index) => `M2 ${(index + 1) * size}H${columns * size - 2}`,
                ),
              ].join(' ')}
              stroke="#ecd9a8"
              strokeWidth={1}
              fill="none"
            />
          ) : null}
          <line
            x1={(columns * size) / 2}
            y1={2}
            x2={(columns * size) / 2}
            y2={rows * size - 2}
            stroke={dobra}
            strokeDasharray="4 3"
            strokeWidth={1.5}
          />
          {duasDobras ? (
            <line
              x1={2}
              y1={(rows * size) / 2}
              x2={columns * size - 2}
              y2={(rows * size) / 2}
              stroke={dobra}
              strokeDasharray="4 3"
              strokeWidth={1.5}
            />
          ) : null}
          {option.marks.map((mark) => (
            <PaperMark
              key={`${mark.shape}@${mark.x},${mark.y}`}
              {...mark}
              size={size}
              raio={duasDobras ? 0.42 : undefined}
              cor={duasDobras ? 'var(--fg-ilha-escura, #3a1a9e)' : undefined}
            />
          ))}
        </svg>
      )
    }
    case 'peca': {
      const xs = option.cells.map(([x]) => x)
      const ys = option.cells.map(([, y]) => y)
      const minX = Math.min(...xs)
      const minY = Math.min(...ys)
      const size = 22
      const width = (Math.max(...xs) - minX + 1) * size
      const height = (Math.max(...ys) - minY + 1) * size
      return (
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-16 w-auto max-w-full"
          aria-hidden="true"
        >
          {option.cells.map(([x, y]) => (
            <rect
              key={`${x},${y}`}
              x={(x - minX) * size + 1}
              y={(y - minY) * size + 1}
              width={size - 2}
              height={size - 2}
              rx={4}
              fill={BEAD_HEX[option.color]}
              stroke="rgb(15 23 42 / 0.25)"
            />
          ))}
        </svg>
      )
    }
    case 'figura': {
      // Uma figura de casas (dominós): a mini-malha, sem a resposta (quem cobre é a criança).
      const xs = option.cells.map(([x]) => x)
      const ys = option.cells.map(([, y]) => y)
      const minX = Math.min(...xs)
      const minY = Math.min(...ys)
      const size = 18
      const width = (Math.max(...xs) - minX + 1) * size
      const height = (Math.max(...ys) - minY + 1) * size
      return (
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-16 w-auto max-w-full sm:h-20"
          aria-hidden="true"
        >
          {option.cells.map(([x, y]) => (
            <rect
              key={`${x},${y}`}
              x={(x - minX) * size + 1}
              y={(y - minY) * size + 1}
              width={size - 2}
              height={size - 2}
              rx={3}
              fill="#fef3c7"
              stroke="#b45309"
              strokeWidth={1.5}
            />
          ))}
        </svg>
      )
    }
    case 'vista': {
      // A vista de cima pintada na malha 3×3: casas [x, fundo], fundo 0 é a linha de cima.
      const columns = Math.max(3, ...option.cells.map(([x]) => x + 1))
      const rows = Math.max(3, ...option.cells.map(([, y]) => y + 1))
      const size = 18
      const painted = new Set(option.cells.map(([x, y]) => `${x},${y}`))
      return (
        <svg
          viewBox={`0 0 ${columns * size} ${rows * size}`}
          className="h-16 w-auto max-w-full sm:h-20"
          aria-hidden="true"
        >
          {Array.from({ length: columns * rows }, (_, index) => {
            const x = index % columns
            const y = Math.floor(index / columns)
            return (
              <rect
                // biome-ignore lint/suspicious/noArrayIndexKey: casas fixas da malha
                key={index}
                x={x * size + 1}
                y={y * size + 1}
                width={size - 2}
                height={size - 2}
                rx={3}
                fill={painted.has(`${x},${y}`) ? '#3b82f6' : '#f1f5f9'}
                stroke="#cbd5e1"
              />
            )
          })}
        </svg>
      )
    }
    case 'trilha': {
      const trail =
        config.mechanic === 'medir' ? config.trails?.find((item) => item.id === option.id) : null
      return (
        <span className="flex flex-col items-center gap-1" aria-hidden="true">
          <span
            className="h-3 w-20 rounded-full"
            style={{ background: trail ? TRAIL_HEX[trail.color] : '#94a3b8' }}
          />
          <span className="text-lg font-black text-slate-700">Caminho {letter}</span>
        </span>
      )
    }
    case 'forma':
      return <FormaDrawing shape={option.shape} />
    case 'seta':
      return <SetaDrawing arrow={option.arrow} />
    case 'caixa':
      return <CaixaDrawing w={option.w} d={option.d} h={option.h} />
    case 'texto':
      // Número grande, hora ou uma letra: do mesmo tamanho das cartas de número. Só quando todas as
      // alternativas são assim (ou números): uma palavra curta maior que as outras pareceria a resposta certa.
      if (
        config.card?.options.every(
          (cada) =>
            cada.kind === 'numero' ||
            (cada.kind === 'texto' && !cada.figura && cada.label.length <= 5),
        )
      )
        return (
          <span className="text-4xl font-black leading-none text-violet-800" aria-hidden="true">
            {option.label}
          </span>
        )
      return (
        <span
          data-fg-texto={option.figura ? 'figura' : 'so'}
          className="flex flex-col items-center gap-1 text-center text-xl leading-tight font-black text-slate-800 sm:text-2xl"
          aria-hidden="true"
        >
          {option.figura ? <FiguraDoAno nome={option.figura} lado={64} gira={option.gira} /> : null}
          {option.label}
        </span>
      )
    case 'bota':
      return <BotaDrawing aponta={option.aponta} espelhada={option.espelhada} />
  }
}

/** Formas do Explorador (cartões do E02): desenho simples, cor própria. */
function FormaDrawing({ shape }: Readonly<{ shape: ExploradorShape }>) {
  const fill = SHAPE_HEX[shape]
  return (
    <svg viewBox="0 0 40 40" className="size-14" aria-hidden="true">
      {shape === 'bola' ? <circle cx={20} cy={20} r={15} fill={fill} /> : null}
      {shape === 'quadrado' ? <rect x={6} y={6} width={28} height={28} rx={3} fill={fill} /> : null}
      {shape === 'triangulo' ? <polygon points="20,5 36,34 4,34" fill={fill} /> : null}
      {shape === 'estrela' ? (
        <polygon
          points="20,3 24.7,14.5 37,15.3 27.5,23.2 30.6,35.3 20,28.6 9.4,35.3 12.5,23.2 3,15.3 15.3,14.5"
          fill={fill}
        />
      ) : null}
      {shape === 'coracao' ? (
        <path
          d="M20 35 C6 25 3 17 7 11 C11 5 18 7 20 12 C22 7 29 5 33 11 C37 17 34 25 20 35 Z"
          fill={fill}
        />
      ) : null}
    </svg>
  )
}

const SHAPE_HEX: Record<ExploradorShape, string> = {
  estrela: '#f59e0b',
  bola: '#ef4444',
  quadrado: '#3b82f6',
  triangulo: '#10b981',
  coracao: '#ec4899',
}

/** Setas do Explorador (cartões do E06): a direção do passo do robô. */
const ARROW_ROTATION: Record<ExploradorArrow, number> = {
  cima: -90,
  direita: 0,
  baixo: 90,
  esquerda: 180,
  diagonal: -45,
}

function SetaDrawing({ arrow }: Readonly<{ arrow: ExploradorArrow }>) {
  return (
    <svg viewBox="0 0 40 40" className="size-14" aria-hidden="true">
      <g transform={`rotate(${ARROW_ROTATION[arrow]} 20 20)`}>
        <path d="M6 17 H24 V9 L36 20 L24 31 V23 H6 Z" fill="#0ea5e9" />
      </g>
    </svg>
  )
}

/**
 * Explorador Avançado (V03): a caixa de cubinhos em perspectiva, largura × fundo × altura. Só
 * desenha os cubinhos que aparecem (frente, lado direito e topo), como no canvas.
 */
function CaixaDrawing({ w, d, h }: Readonly<{ w: number; d: number; h: number }>) {
  const s = 12
  const dx = s * 0.5
  const dy = s * 0.4
  const width = w * s + d * dx + 2
  const height = h * s + d * dy + 2
  const face = (x: number, y: number) => `M${x} ${y} h${s} v${s} h${-s} Z`
  const top = (x: number, y: number) => `M${x} ${y} l${dx} ${-dy} h${s} l${-dx} ${dy} Z`
  const side = (x: number, y: number) => `M${x} ${y} l${dx} ${-dy} v${s} l${-dx} ${dy} Z`
  const front: string[] = []
  const tops: string[] = []
  const sides: string[] = []
  for (let k = 0; k < h; k++)
    for (let i = 0; i < w; i++) front.push(face(1 + i * s, 1 + d * dy + (h - 1 - k) * s))
  for (let j = 0; j < d; j++)
    for (let i = 0; i < w; i++) tops.push(top(1 + i * s + j * dx, 1 + (d - j) * dy))
  for (let k = 0; k < h; k++)
    for (let j = 0; j < d; j++)
      sides.push(side(1 + w * s + j * dx, 1 + (d - j) * dy + (h - 1 - k) * s))
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-16 w-auto max-w-full sm:h-20"
      aria-hidden="true"
    >
      <path d={tops.join(' ')} fill="#fde7c4" stroke="#8a5a1f" strokeWidth={1} />
      <path d={sides.join(' ')} fill="#e8c597" stroke="#8a5a1f" strokeWidth={1} />
      <path d={front.join(' ')} fill="#f6d8ae" stroke="#8a5a1f" strokeWidth={1} />
    </svg>
  )
}

const BOOT_ROTATION: Record<ExploradorBootDirection, number> = {
  direita: 0,
  baixo: 90,
  esquerda: 180,
  cima: -90,
}

/**
 * Explorador Avançado (V06): a bota com o bico para um lado. A espelhada passou pelo espelho em pé
 * (o calcanhar troca de lado): desenha a bota virada de cabeça para baixo e depois gira.
 */
function BotaDrawing({
  aponta,
  espelhada,
}: Readonly<{ aponta: ExploradorBootDirection; espelhada: boolean }>) {
  return (
    <svg viewBox="0 0 40 40" className="size-14" aria-hidden="true">
      <g transform={`rotate(${BOOT_ROTATION[aponta]} 20 20)`}>
        <g transform={espelhada ? 'translate(0 40) scale(1 -1)' : undefined}>
          <path
            d="M9 5 H20 V21 H29 Q35 21 35 27 V33 H9 Z"
            fill="#db2777"
            stroke="#0f1a33"
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <path d="M9 30 H35" stroke="#0f1a33" strokeWidth={2} />
        </g>
      </g>
    </svg>
  )
}

export const TRAIL_HEX = {
  azul: '#3b82f6',
  laranja: '#f97316',
  verde: '#16a34a',
  rosa: '#db2777',
  roxo: '#7c3aed',
} as const

/** Furo do papel: bolinha ou triângulo apontando para um lado. Usado também pelo espelho. */
export function PaperMark({
  shape,
  x,
  y,
  size,
  raio = 0.3,
  cor = '#831843',
}: Readonly<{
  shape: string
  x: number
  y: number
  size: number
  /** O tamanho do corte, em fração da casa (o Explorador usa cortes maiores). */
  raio?: number
  cor?: string
}>) {
  const cx = x * size + size / 2
  const cy = y * size + size / 2
  const r = size * raio
  if (shape === 'bola') return <circle cx={cx} cy={cy} r={r} fill={cor} />
  const dir = shape === 'triangulo_direita' ? 1 : -1
  return (
    <polygon
      points={`${cx - dir * r},${cy - r} ${cx - dir * r},${cy + r} ${cx + dir * r},${cy}`}
      fill={cor}
    />
  )
}
