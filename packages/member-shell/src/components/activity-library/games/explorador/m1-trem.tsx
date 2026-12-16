'use client'

import {
  TREM_SHAPE_NAMES,
  type TremShape,
  tremBlock,
} from '@sistemazero/core/activity-games/explorador/m1'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { BALOO, BotaoDaCena, COR, em, Frase, NUNITO, Quadro, SOMBRA_ERRADO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * E02 · O trem que se repete (protótipo `E02-Trem`). O trem (R1 e o brinquedo do cartão): os
 * primeiros vagões já têm figura; a criança leva figuras da plataforma para os vagões vazios
 * (arrastar, ou tocar: vai para o próximo vazio; tocar no vagão cheio devolve). “Marcar blocos”
 * pinta faixas do tamanho do pedaço. A reta (R2): o sapo pula de 5 em 5 e as cartas vão nos buracos.
 */
export function TremView(props: ExploradorGameProps<'trem'>) {
  return props.config.stage === 'desenho' ? <Reta {...props} /> : <Trem {...props} />
}

/** As figuras do trem e do cartão (viewBox 60 × 60), com as cores do protótipo. */
export const FIGURAS: Record<TremShape, { d: string; cor: string }> = {
  estrela: {
    d: 'M30 5l7.4 15 16.6 2.3-12 11.6 2.9 16.4L30 42.5l-14.9 7.8 2.9-16.4-12-11.6 16.6-2.3z',
    cor: '#ffc02e',
  },
  bola: { d: 'M30 8a22 22 0 1 0 0.01 0z', cor: '#f368a6' },
  quadrado: { d: 'M10 10h40v40H10z', cor: '#0f9a55' },
  triangulo: { d: 'M30 6l25 45H5z', cor: '#ff8a3d' },
  coracao: {
    d: 'M30 52C12 40 4 30 4 20a12 12 0 0 1 26-6a12 12 0 0 1 26 6c0 10-8 20-26 32z',
    cor: '#e0413a',
  },
}

function FiguraPath({ shape }: Readonly<{ shape: TremShape }>) {
  const f = FIGURAS[shape]
  return <path d={f.d} fill={f.cor} stroke={COR.tinta} strokeWidth="3" strokeLinejoin="round" />
}

const vx = (i: number) => 128 + i * 84

function Locomotiva() {
  return (
    <svg aria-hidden="true" width="112" height="120" viewBox="0 0 112 120" style={em(14, 136)}>
      <rect
        x="6"
        y="40"
        width="96"
        height="52"
        rx="10"
        fill={COR.azul}
        stroke={COR.tinta}
        strokeWidth="4"
      />
      <rect
        x="54"
        y="10"
        width="46"
        height="46"
        rx="8"
        fill={COR.azulEscuro}
        stroke={COR.tinta}
        strokeWidth="4"
      />
      <rect
        x="63"
        y="19"
        width="28"
        height="22"
        rx="4"
        fill="#dde7fb"
        stroke={COR.tinta}
        strokeWidth="3"
      />
      <rect x="16" y="18" width="18" height="24" rx="3" fill={COR.tinta} />
      <circle cx="25" cy="10" r="8" fill="#c9d3e3" />
      <circle cx="30" cy="100" r="13" fill={COR.tinta} />
      <circle cx="30" cy="100" r="5" fill="#c9d3e3" />
      <circle cx="80" cy="100" r="13" fill={COR.tinta} />
      <circle cx="80" cy="100" r="5" fill="#c9d3e3" />
    </svg>
  )
}

function Trem({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'trem'>) {
  const given = config.given ?? []
  const tray = config.tray ?? []
  const wagons = play.wagons ?? []
  const block = tremBlock(given) ?? given
  const [blocos, setBlocos] = useState(false)
  /** No brinquedo do cartão ninguém confere: o próprio trem mostra o vagão errado. */
  const [erradoLocal, setErradoLocal] = useState<number | null>(null)
  const nomes = block.map((shape) => TREM_SHAPE_NAMES[shape]).join(', ')

  function por(i: number, shape: TremShape) {
    if (disabled) return
    if (i < 0) {
      onSay('O trem está cheio! Toque num vagão para tirar.')
      return
    }
    if (i < given.length) {
      onSay('Esses vagões já estão prontos.')
      return
    }
    if (wagons[i]) {
      onSay('Esse vagão já tem figura. Toque nele para tirar.')
      return
    }
    const next = wagons.map((item, k) => (k === i ? shape : item))
    onPlay({ ...play, wagons: next })
    setErradoLocal(null)
    if (mode === 'toy' && next.every((item) => item !== null)) {
      const errado = next.findIndex((item, k) => item !== block[k % block.length])
      if (errado < 0)
        onSay('O trem chegou ao vagão 12! Olhe qual figura ficou nele e volte ao cartão.')
      else {
        setErradoLocal(errado)
        onSay(`Olhe o pedaço que recomeça: ${nomes}.`)
      }
      return
    }
    onSay(TREM_SHAPE_NAMES[shape])
  }
  function tirar(i: number) {
    if (disabled) return
    const shape = wagons[i]
    if (i < given.length) {
      if (shape) onSay(TREM_SHAPE_NAMES[shape])
      return
    }
    if (!shape) {
      onSay('Arraste uma figura da plataforma para cá.')
      return
    }
    setErradoLocal(null)
    onPlay({ ...play, wagons: wagons.map((item, k) => (k === i ? null : item)) })
  }
  const livre = wagons.findIndex((item, i) => i >= given.length && !item)
  const drag = useFaiscaDrag((item, target) => {
    if (target.startsWith('vagao-')) por(Number(target.slice(6)), item as TremShape)
  })
  const n = tray.length
  const casaT = (k: number) => 576 - (n * 124 + (n - 1) * 40) / 2 + k * 164

  return (
    <Quadro largura={1152} altura={548}>
      <Frase style={em(28, 22)}>{`Complete o trem até o vagão ${wagons.length}.`}</Frase>
      <BotaoDaCena
        label={blocos ? 'Tirar marcas' : 'Marcar blocos'}
        disabled={disabled}
        onClick={() => {
          setBlocos(!blocos)
          if (!blocos) onSay(`Cada bloco tem ${block.length} vagões: ${nomes}.`)
        }}
        style={{ ...em(872, 14, 252, 64), position: 'absolute' }}
      >
        {blocos ? 'Tirar marcas' : 'Marcar blocos'}
      </BotaoDaCena>
      {blocos
        ? Array.from({ length: Math.ceil(wagons.length / block.length) }, (_, g) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: a faixa é a posição do bloco
              key={g}
              aria-hidden="true"
              style={{
                ...em(vx(g * block.length) - 4, 84, block.length * 84 - 2, 196),
                borderRadius: 18,
                background: g % 2 ? '#d9f2e4' : COR.amareloClaro,
                boxShadow: `inset 0 0 0 3px ${g % 2 ? '#9cd1b5' : '#f1d27a'}`,
              }}
            >
              <span
                style={{
                  ...NUNITO,
                  display: 'block',
                  marginTop: 6,
                  textAlign: 'center',
                  fontSize: 20,
                  color: COR.noite,
                }}
              >
                {`bloco ${g + 1}`}
              </span>
            </div>
          ))
        : null}
      <svg
        aria-hidden="true"
        width="1152"
        height="548"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <path d="M16 252 L1146 252" stroke="#8a5a2b" strokeWidth="6" />
        <path
          d="M16 262 L1146 262"
          stroke={COR.madeiraBorda}
          strokeWidth="4"
          strokeDasharray="10 14"
        />
        <path
          d={`M122 198 L${vx(wagons.length - 1) + 60} 198`}
          stroke={COR.tinta}
          strokeWidth="5"
        />
      </svg>
      <Locomotiva />
      {wagons.map((shape, i) => {
        const fixo = i < given.length
        const errado = marks.has(`vagao-${i}`) || erradoLocal === i
        const vazioMarcado = errado && !shape
        return (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: o vagão é a posição
            key={i}
            style={em(vx(i), 128, 78, 160)}
          >
            <button
              type="button"
              data-fg-drop={`vagao-${i}`}
              aria-label={`Vagão ${i + 1}: ${
                shape ? `${TREM_SHAPE_NAMES[shape]}${fixo ? '' : '. Toque para tirar.'}` : 'vazio'
              }`}
              disabled={disabled}
              onClick={() => tirar(i)}
              className={cn(errado && 'fg-wrong')}
              style={{ width: 78, height: 116, display: 'block' }}
            >
              <svg width="78" height="116" viewBox="0 0 78 116" aria-hidden="true">
                <rect
                  x="3"
                  y="6"
                  width="72"
                  height="82"
                  rx="10"
                  fill={errado && !vazioMarcado ? COR.vermelho : fixo ? COR.azul : '#7ea0ee'}
                  stroke={errado ? COR.vermelhoEscuro : COR.tinta}
                  strokeWidth="4"
                />
                <rect
                  x="10"
                  y="13"
                  width="58"
                  height="58"
                  rx="8"
                  fill="#fff"
                  stroke={shape ? COR.tinta : vazioMarcado ? COR.vermelho : COR.azul}
                  strokeWidth="3"
                  strokeDasharray={shape ? undefined : '7 6'}
                />
                {shape ? (
                  <g transform="translate(14 17) scale(0.83)">
                    <FiguraPath shape={shape} />
                  </g>
                ) : null}
                <circle cx="20" cy="98" r="11" fill={COR.tinta} />
                <circle cx="58" cy="98" r="11" fill={COR.tinta} />
              </svg>
            </button>
            <span
              aria-hidden="true"
              style={{
                ...BALOO,
                display: 'block',
                marginTop: 26,
                textAlign: 'center',
                fontSize: 24,
                color: errado ? COR.vermelho : COR.noite,
              }}
            >
              {i + 1}
            </span>
          </div>
        )
      })}
      <div
        aria-hidden="true"
        style={{
          ...em(36, 322, 1080, 214),
          borderRadius: 26,
          background: COR.madeira,
          boxShadow: `inset 0 0 0 4px ${COR.madeiraBorda}`,
        }}
      />
      <span style={{ ...em(60, 334), ...NUNITO, fontSize: 22, color: COR.madeiraTexto }}>
        Plataforma
      </span>
      {tray.map((shape, k) => {
        const b = drag.bind(shape, disabled)
        const arrastando = drag.dragging === shape
        return (
          <button
            key={shape}
            type="button"
            aria-label={`${TREM_SHAPE_NAMES[shape]}: toque para pôr no próximo vagão`}
            disabled={disabled}
            onPointerDown={b.onPointerDown}
            onPointerMove={b.onPointerMove}
            onPointerUp={b.onPointerUp}
            onPointerCancel={b.onPointerCancel}
            onClick={drag.tap(() => por(livre, shape))}
            className="grid place-items-center"
            style={{
              ...em(casaT(k), 374, 124, 124),
              borderRadius: 30,
              background: '#fff',
              boxShadow: `0 0 0 3px ${COR.azulLinha}, 0 8px 0 3px #8aa6e6`,
              touchAction: 'none',
              cursor: 'grab',
              zIndex: arrastando ? 30 : 4,
              transform: arrastando ? b.style?.transform : undefined,
            }}
          >
            <svg width="88" height="88" viewBox="0 0 60 60" aria-hidden="true">
              <FiguraPath shape={shape} />
            </svg>
          </button>
        )
      })}
    </Quadro>
  )
}

// ── A reta do sapo ───────────────────────────────────────────────────────────────────────

function Sapo() {
  return (
    <svg width="70" height="60" viewBox="0 0 70 60" aria-hidden="true">
      <ellipse cx="35" cy="38" rx="28" ry="18" fill="#0f9a55" stroke={COR.tinta} strokeWidth="3" />
      <circle cx="21" cy="18" r="10" fill="#0f9a55" stroke={COR.tinta} strokeWidth="3" />
      <circle cx="49" cy="18" r="10" fill="#0f9a55" stroke={COR.tinta} strokeWidth="3" />
      <circle cx="21" cy="17" r="5" fill="#fff" />
      <circle cx="22" cy="17" r="2.6" fill={COR.tinta} />
      <circle cx="49" cy="17" r="5" fill="#fff" />
      <circle cx="48" cy="17" r="2.6" fill={COR.tinta} />
      <path
        d="M24 40q11 8 22 0"
        stroke={COR.tinta}
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M6 52q8-6 16 0M48 52q8-6 16 0"
        stroke="#0a6e3c"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  )
}

const Y = 268

function Reta({ config, play, disabled, marks, onPlay, onSay }: ExploradorGameProps<'trem'>) {
  const line = config.line ?? { step: 5, end: 30, hidden: [] }
  const options = config.options ?? []
  const holes = play.holes ?? []
  const unidade = 1020 / line.end
  const X = (n: number) => 66 + n * unidade
  const errado = (i: number) => marks.has(`buraco-${i}`)
  const usada = (value: number) => holes.includes(value)

  function colocar(value: number, i: number) {
    if (disabled || i < 0 || i >= holes.length) return
    const next = holes.map((item, k) => (k === i ? value : item === value ? null : item))
    onPlay({ ...play, holes: next })
    onSay(String(value))
  }
  function tirar(i: number) {
    if (disabled) return
    const value = holes[i]
    if (value == null) {
      onSay('Arraste uma carta para este buraco.')
      return
    }
    onPlay({ ...play, holes: holes.map((item, k) => (k === i ? null : item)) })
  }
  /** O toque leva a carta para o buraco vazio (ou o que tremeu) mais à esquerda. */
  const alvo = holes.findIndex((value, i) => value === null || errado(i))
  const drag = useFaiscaDrag((item, target) => {
    if (target.startsWith('buraco-')) colocar(Number(item.slice(6)), Number(target.slice(7)))
  })

  const marcos = Array.from(
    { length: Math.floor(line.end / line.step) + 1 },
    (_, k) => k * line.step,
  )
  const sabe = (n: number) => {
    const i = line.hidden.indexOf(n)
    return i < 0 || holes[i] === n
  }
  let ate = 0
  while (ate < line.end && sabe(ate + line.step)) ate += line.step
  const arcoAceso = line.hidden.find((_, i) => errado(i))
  const passos = arcoAceso === undefined ? [] : Array.from({ length: line.step }, (_, j) => j + 1)

  return (
    <Quadro largura={1152} altura={520}>
      <Frase
        style={em(28, 22)}
      >{`O sapo pula de ${line.step} em ${line.step}. Complete os buracos.`}</Frase>
      <svg
        aria-hidden="true"
        width="1152"
        height="520"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <path
          d={`M${X(0) - 20} ${Y} L${X(line.end) + 30} ${Y}`}
          stroke={COR.tinta}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d={Array.from({ length: line.end + 1 }, (_, n) =>
            n % line.step ? `M${X(n)} ${Y - 9} L${X(n)} ${Y + 9}` : '',
          ).join(' ')}
          stroke={COR.tinta}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d={marcos.map((n) => `M${X(n)} ${Y - 16} L${X(n)} ${Y + 16}`).join(' ')}
          stroke={COR.tinta}
          strokeWidth="5"
          strokeLinecap="round"
        />
        {marcos.slice(1).map((n) => {
          const a = X(n - line.step)
          const b = X(n)
          const aceso = arcoAceso === n
          const feito = n <= ate
          return (
            <path
              key={n}
              d={`M${a} ${Y - 6} Q${(a + b) / 2} ${Y - 120} ${b} ${Y - 6}`}
              stroke={aceso ? COR.amarelo : feito ? COR.verde : '#9cd1b5'}
              strokeWidth={aceso ? 8 : 5}
              strokeDasharray={aceso || feito ? undefined : '10 9'}
              fill="none"
              strokeLinecap="round"
            />
          )
        })}
      </svg>
      {arcoAceso !== undefined
        ? passos.map((j) => (
            <span
              key={j}
              aria-hidden="true"
              className="fg-pop"
              style={{
                ...em(X(arcoAceso - line.step + j) - 17, 218, 34, 34),
                ...BALOO,
                borderRadius: '50%',
                background: COR.amarelo,
                boxShadow: `0 0 0 3px ${COR.amareloEscuro}`,
                fontSize: 22,
                lineHeight: '34px',
                textAlign: 'center',
              }}
            >
              {j}
            </span>
          ))
        : null}
      {marcos.map((n) => {
        const i = line.hidden.indexOf(n)
        if (i < 0)
          return (
            <span
              key={n}
              aria-hidden="true"
              style={{
                ...em(X(n) - 32, 288, 64, 64),
                ...BALOO,
                borderRadius: 16,
                background: '#fff',
                border: `3px solid ${COR.azulClaro}`,
                boxSizing: 'border-box',
                fontSize: 38,
                lineHeight: '58px',
                textAlign: 'center',
                color: COR.noite,
              }}
            >
              {n}
            </span>
          )
        const value = holes[i] ?? null
        const ruim = errado(i)
        return (
          <button
            key={n}
            type="button"
            data-fg-drop={`buraco-${i}`}
            aria-label={
              value === null
                ? `Buraco ${i + 1}: vazio`
                : `Buraco ${i + 1}: ${value}. Toque para tirar.`
            }
            disabled={disabled}
            onClick={() => tirar(i)}
            className={cn(ruim && 'fg-wrong')}
            style={{
              ...em(X(n) - 42, 288, 84, 64),
              ...BALOO,
              borderRadius: 16,
              boxSizing: 'border-box',
              background: ruim ? COR.vermelhoClaro : value === null ? COR.fundo3 : '#fff',
              border: ruim
                ? `4px solid ${COR.vermelho}`
                : value === null
                  ? `4px dashed ${COR.azul}`
                  : `4px solid ${COR.azul}`,
              fontSize: 38,
              color: ruim ? COR.vermelhoEscuro : COR.noite,
            }}
          >
            {value ?? ''}
          </button>
        )
      })}
      <span style={{ ...em(X(ate) - 35, 206, 70, 60), zIndex: 8, transition: 'left .4s ease' }}>
        <Sapo />
      </span>
      <span style={{ ...em(28, 438), ...NUNITO, fontSize: 22, color: COR.noite }}>Cartas:</span>
      {options.map((value, k) => {
        if (usada(value)) return null
        const id = `carta-${value}`
        const b = drag.bind(id, disabled)
        const arrastando = drag.dragging === id
        return (
          <button
            key={value}
            type="button"
            aria-label={`Carta ${value}: toque para pôr no buraco`}
            disabled={disabled}
            onPointerDown={b.onPointerDown}
            onPointerMove={b.onPointerMove}
            onPointerUp={b.onPointerUp}
            onPointerCancel={b.onPointerCancel}
            onClick={drag.tap(() => colocar(value, alvo))}
            style={{
              ...em(146 + k * 150, 400, 120, 100),
              ...BALOO,
              borderRadius: 26,
              background: '#fff',
              boxShadow: marks.has(id)
                ? SOMBRA_ERRADO
                : `0 0 0 3px ${COR.azulLinha}, 0 8px 0 3px #8aa6e6`,
              fontSize: 54,
              color: COR.noite,
              touchAction: 'none',
              cursor: 'grab',
              zIndex: arrastando ? 30 : 4,
              transform: arrastando ? b.style?.transform : undefined,
            }}
          >
            {value}
          </button>
        )
      })}
    </Quadro>
  )
}

// ── Cartão (rodada 3) ────────────────────────────────────────────────────────────────────

/** A figura do cartão: os vagões prontos, as reticências e o último vagão com “?”. */
export function TremCartao({
  given,
  cars,
}: Readonly<{ given: readonly TremShape[]; cars: number }>) {
  const mostra = given.slice(0, 6)
  const vagao = (x: number, n: number, dentro: ReactNode) => (
    <g key={n} transform={`translate(${x} 92)`}>
      <rect
        x="0"
        y="0"
        width="96"
        height="96"
        rx="12"
        fill={COR.azul}
        stroke={COR.tinta}
        strokeWidth="4"
      />
      <rect
        x="10"
        y="10"
        width="76"
        height="76"
        rx="9"
        fill="#fff"
        stroke={COR.tinta}
        strokeWidth="3"
      />
      {dentro}
      <circle cx="24" cy="108" r="12" fill={COR.tinta} />
      <circle cx="72" cy="108" r="12" fill={COR.tinta} />
      <text
        x="48"
        y="152"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="26"
        fill={COR.noite}
      >
        {n}
      </text>
    </g>
  )
  const nomes = mostra.map((shape, i) => `vagão ${i + 1} ${TREM_SHAPE_NAMES[shape]}`).join(', ')
  const bloco = (tremBlock(given) ?? given).map((shape) => TREM_SHAPE_NAMES[shape])
  return (
    <svg
      role="img"
      aria-label={`Um trem: ${nomes}, depois reticências e o vagão ${cars} com um ponto de interrogação.`}
      viewBox="0 0 1104 262"
      className="h-auto w-full"
    >
      <rect x="0" y="0" width="1104" height="262" rx="22" fill={COR.fundo} />
      <text
        x="552"
        y="44"
        textAnchor="middle"
        fontFamily="Nunito, sans-serif"
        fontWeight="900"
        fontSize="28"
        fill={COR.tinta}
      >
        {`${bloco.map((nome, i) => (i ? nome : nome.charAt(0).toUpperCase() + nome.slice(1))).join(', ')} se repetem. Que figura está no vagão ${cars}?`}
      </text>
      <path d="M20 212 L1084 212" stroke="#8a5a2b" strokeWidth="5" />
      <path d="M120 150 L1010 150" stroke={COR.tinta} strokeWidth="4" />
      {mostra.map((shape, i) =>
        vagao(
          130 + i * 110,
          i + 1,
          <g transform="translate(18 18)">
            <FiguraPath shape={shape} />
          </g>,
        ),
      )}
      <g fill={COR.noite}>
        <circle cx="838" cy="150" r="7" />
        <circle cx="866" cy="150" r="7" />
        <circle cx="894" cy="150" r="7" />
      </g>
      {vagao(
        930,
        cars,
        <text
          x="48"
          y="72"
          textAnchor="middle"
          fontFamily="'Baloo 2', sans-serif"
          fontWeight="800"
          fontSize="64"
          fill="#a3195b"
        >
          ?
        </text>,
      )}
      <g transform="translate(20 98)">
        <rect
          x="0"
          y="22"
          width="86"
          height="64"
          rx="10"
          fill={COR.azulEscuro}
          stroke={COR.tinta}
          strokeWidth="4"
        />
        <rect
          x="44"
          y="0"
          width="40"
          height="40"
          rx="6"
          fill={COR.azul}
          stroke={COR.tinta}
          strokeWidth="4"
        />
        <circle cx="22" cy="100" r="12" fill={COR.tinta} />
        <circle cx="64" cy="100" r="12" fill={COR.tinta} />
      </g>
    </svg>
  )
}
