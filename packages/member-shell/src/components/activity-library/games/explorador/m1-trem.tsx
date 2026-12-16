'use client'

import {
  TREM_SHAPE_NAMES,
  type TremShape,
  tremBlock,
} from '@sistemazero/core/activity-games/explorador/m1'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  BALOO,
  BotaoDaCena,
  COR,
  em,
  Frase,
  NUNITO,
  Quadro,
  SOMBRA_ERRADO,
  useRetrato,
} from './m1-pecas'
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

function Locomotiva({ retrato }: Readonly<{ retrato: boolean }>) {
  return (
    <svg
      aria-hidden="true"
      width={retrato ? 70 : 112}
      height={retrato ? 75 : 120}
      viewBox="0 0 112 120"
      style={retrato ? em(22, 52) : em(14, 136)}
    >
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
  const [medida, retrato] = useRetrato()
  // Em pé (celular), o trem quebra em duas linhas e a plataforma fica embaixo.
  const porLinha = retrato ? Math.ceil(wagons.length / 2) : wagons.length
  const linhaY = (r: number) => (retrato ? 140 + r * 156 : 128)
  const pos = (i: number) =>
    retrato
      ? { x: 22 + (i % porLinha) * 80, y: linhaY(Math.floor(i / porLinha)) }
      : { x: vx(i), y: 128 }
  const linhas = retrato ? Math.ceil(wagons.length / porLinha) : 1
  const W = retrato ? 520 : 1152
  const H = retrato ? 606 : 548
  const n = tray.length
  const lado = retrato ? 108 : 124
  const vao = retrato ? 24 : 40
  const casaT = (k: number) => W / 2 - (n * lado + (n - 1) * vao) / 2 + k * (lado + vao)
  /** As faixas dos blocos, cortadas onde a linha do trem quebra. */
  const faixas: { key: string; g: number; x: number; y: number; w: number; rotulo: boolean }[] = []
  if (blocos)
    for (let g = 0; g * block.length < wagons.length; g++) {
      const primeiro = g * block.length
      const ultimo = Math.min(wagons.length, primeiro + block.length) - 1
      let i = primeiro
      while (i <= ultimo) {
        const fim = Math.min(ultimo, (Math.floor(i / porLinha) + 1) * porLinha - 1)
        const p = pos(i)
        faixas.push({
          key: `${g}-${i}`,
          g,
          x: p.x - 4,
          y: retrato ? p.y - 6 : 84,
          w: (fim - i + 1) * (retrato ? 80 : 84) - 2,
          rotulo: !retrato && i === primeiro,
        })
        i = fim + 1
      }
    }

  return (
    <div ref={medida}>
      <Quadro largura={W} altura={H}>
        <Frase tamanho={retrato ? 26 : 30} style={em(retrato ? 22 : 28, retrato ? 12 : 22)}>
          {`Complete o trem até o vagão ${wagons.length}.`}
        </Frase>
        <BotaoDaCena
          label={blocos ? 'Tirar marcas' : 'Marcar blocos'}
          disabled={disabled}
          onClick={() => {
            setBlocos(!blocos)
            if (!blocos) onSay(`Cada bloco tem ${block.length} vagões: ${nomes}.`)
          }}
          style={{
            ...(retrato ? em(W - 22 - 250, 54, 250, 72) : em(872, 14, 252, 64)),
            position: 'absolute',
          }}
        >
          {blocos ? 'Tirar marcas' : 'Marcar blocos'}
        </BotaoDaCena>
        {faixas.map((f) => (
          <div
            key={f.key}
            aria-hidden="true"
            style={{
              ...em(f.x, f.y, f.w, retrato ? 152 : 196),
              borderRadius: 18,
              background: f.g % 2 ? '#d9f2e4' : COR.amareloClaro,
              boxShadow: `inset 0 0 0 3px ${f.g % 2 ? '#9cd1b5' : '#f1d27a'}`,
            }}
          >
            {f.rotulo ? (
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
                {`bloco ${f.g + 1}`}
              </span>
            ) : null}
          </div>
        ))}
        <svg
          aria-hidden="true"
          width={W}
          height={H}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {Array.from({ length: linhas }, (_, r) => {
            const y = retrato ? linhaY(r) + 113 : 252
            const a = r * porLinha
            const b = Math.min(wagons.length, a + porLinha) - 1
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: a linha é a posição
              <g key={r}>
                <path
                  d={retrato ? `M12 ${y} L${W - 12} ${y}` : `M16 ${y} L1146 ${y}`}
                  stroke="#8a5a2b"
                  strokeWidth="6"
                />
                {retrato ? null : (
                  <path
                    d={`M16 262 L${W - 6} 262`}
                    stroke={COR.madeiraBorda}
                    strokeWidth="4"
                    strokeDasharray="10 14"
                  />
                )}
                <path
                  d={`M${retrato ? pos(a).x + 30 : 122} ${linhaY(r) + 70} L${pos(b).x + 60} ${linhaY(r) + 70}`}
                  stroke={COR.tinta}
                  strokeWidth="5"
                />
              </g>
            )
          })}
        </svg>
        <Locomotiva retrato={retrato} />
        {wagons.map((shape, i) => {
          const fixo = i < given.length
          const errado = marks.has(`vagao-${i}`) || erradoLocal === i
          const vazioMarcado = errado && !shape
          const p = pos(i)
          return (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: o vagão é a posição
              key={i}
              style={em(p.x, p.y, 78, retrato ? 146 : 160)}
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
                  marginTop: retrato ? 6 : 26,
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
            ...(retrato ? em(14, 456, W - 28, 140) : em(36, 322, 1080, 214)),
            borderRadius: 26,
            background: COR.madeira,
            boxShadow: `inset 0 0 0 4px ${COR.madeiraBorda}`,
          }}
        />
        {retrato ? null : (
          <span style={{ ...em(60, 334), ...NUNITO, fontSize: 22, color: COR.madeiraTexto }}>
            Plataforma
          </span>
        )}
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
                ...em(casaT(k), retrato ? 472 : 374, lado, lado),
                borderRadius: 30,
                background: '#fff',
                boxShadow: `0 0 0 3px ${COR.azulLinha}, 0 8px 0 3px #8aa6e6`,
                touchAction: 'none',
                cursor: 'grab',
                zIndex: arrastando ? 30 : 4,
                transform: arrastando ? b.style?.transform : undefined,
              }}
            >
              <svg
                width={retrato ? 78 : 88}
                height={retrato ? 78 : 88}
                viewBox="0 0 60 60"
                aria-hidden="true"
              >
                <FiguraPath shape={shape} />
              </svg>
            </button>
          )
        })}
      </Quadro>
    </div>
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

function Reta({ config, play, disabled, marks, onPlay, onSay }: ExploradorGameProps<'trem'>) {
  const line = config.line ?? { step: 5, end: 30, hidden: [] }
  const options = config.options ?? []
  const holes = play.holes ?? []
  const errado = (i: number) => marks.has(`buraco-${i}`)
  const usada = (value: number) => holes.includes(value)
  const [medida, retrato] = useRetrato()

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

  // Deitada (computador), uma reta só. Em pé (celular), a reta quebra no meio em dois trechos:
  // o segundo recomeça no número do meio.
  const meio = retrato ? (marcos[Math.floor((marcos.length - 1) / 2)] ?? line.end) : line.end
  const trechos = retrato
    ? [
        { de: 0, ate: meio, y: 200 },
        { de: meio, ate: line.end, y: 380 },
      ]
    : [{ de: 0, ate: line.end, y: 268 }]
  const unidade = retrato ? 400 / Math.max(meio, line.end - meio) : 1020 / line.end
  const x0 = retrato ? 48 : 66
  /** O trecho de um número (o do meio fica no primeiro) e o de um pulo que termina nele. */
  const trechoDe = (n: number) => (n <= meio ? 0 : 1)
  const trechoDoPulo = (n: number) => (n - line.step < meio ? 0 : 1)
  const X = (n: number, t: number) => x0 + (n - (trechos[t]?.de ?? 0)) * unidade
  const Yt = (t: number) => trechos[t]?.y ?? 268
  const W = retrato ? 500 : 1152
  const H = retrato ? 590 : 520
  const alturaArco = retrato ? 90 : 120
  const bola = retrato ? 24 : 34
  const carta = retrato ? { w: 108, h: 92, vao: 14, y: 480, fonte: 50 } : null
  const casaCarta = (k: number) =>
    carta
      ? W / 2 -
        (options.length * carta.w + (options.length - 1) * carta.vao) / 2 +
        k * (carta.w + carta.vao)
      : 146 + k * 150

  /** Os números e buracos de cada trecho (o do meio, se for buraco, só no primeiro). */
  const casas = trechos.flatMap((trecho, t) =>
    marcos
      .filter((n) => n >= trecho.de && n <= trecho.ate)
      .filter((n) => !(t === 1 && n === meio && line.hidden.includes(n)))
      .map((n) => ({ n, t })),
  )
  const tSapo = trechoDe(ate)

  return (
    <div ref={medida}>
      <Quadro largura={W} altura={H}>
        <Frase
          tamanho={retrato ? 26 : 30}
          style={retrato ? em(22, 12, 456) : em(28, 22)}
        >{`O sapo pula de ${line.step} em ${line.step}. Complete os buracos.`}</Frase>
        <svg
          aria-hidden="true"
          width={W}
          height={H}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {trechos.map((trecho, t) => {
            const Y = trecho.y
            const numeros = Array.from(
              { length: trecho.ate - trecho.de + 1 },
              (_, k) => trecho.de + k,
            )
            return (
              <g key={trecho.de}>
                <path
                  d={`M${X(trecho.de, t) - 20} ${Y} L${X(trecho.ate, t) + 30} ${Y}`}
                  stroke={COR.tinta}
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d={numeros
                    .map((n) => (n % line.step ? `M${X(n, t)} ${Y - 9} L${X(n, t)} ${Y + 9}` : ''))
                    .join(' ')}
                  stroke={COR.tinta}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d={marcos
                    .filter((n) => n >= trecho.de && n <= trecho.ate)
                    .map((n) => `M${X(n, t)} ${Y - 16} L${X(n, t)} ${Y + 16}`)
                    .join(' ')}
                  stroke={COR.tinta}
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </g>
            )
          })}
          {marcos.slice(1).map((n) => {
            const t = trechoDoPulo(n)
            const Y = Yt(t)
            const a = X(n - line.step, t)
            const b = X(n, t)
            const aceso = arcoAceso === n
            const feito = n <= ate
            return (
              <path
                key={n}
                d={`M${a} ${Y - 6} Q${(a + b) / 2} ${Y - alturaArco} ${b} ${Y - 6}`}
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
          ? passos.map((j) => {
              const t = trechoDoPulo(arcoAceso)
              return (
                <span
                  key={j}
                  aria-hidden="true"
                  className="fg-pop"
                  style={{
                    ...em(X(arcoAceso - line.step + j, t) - bola / 2, Yt(t) - 50, bola, bola),
                    ...BALOO,
                    borderRadius: '50%',
                    background: COR.amarelo,
                    boxShadow: `0 0 0 3px ${COR.amareloEscuro}`,
                    fontSize: retrato ? 18 : 22,
                    lineHeight: `${bola}px`,
                    textAlign: 'center',
                  }}
                >
                  {j}
                </span>
              )
            })
          : null}
        {casas.map(({ n, t }) => {
          const i = line.hidden.indexOf(n)
          const Y = Yt(t)
          if (i < 0)
            return (
              <span
                key={`${t}-${n}`}
                aria-hidden="true"
                style={{
                  ...em(X(n, t) - 32, Y + 20, 64, 64),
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
              key={`${t}-${n}`}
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
                ...em(X(n, t) - 42, Y + 20, 84, 64),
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
        <span
          style={{
            ...em(X(ate, tSapo) - 35, Yt(tSapo) - 62, 70, 60),
            zIndex: 8,
            transition: 'left .4s ease, top .4s ease',
          }}
        >
          <Sapo />
        </span>
        {retrato ? null : (
          <span style={{ ...em(28, 438), ...NUNITO, fontSize: 22, color: COR.noite }}>Cartas:</span>
        )}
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
                ...em(casaCarta(k), carta?.y ?? 400, carta?.w ?? 120, carta?.h ?? 100),
                ...BALOO,
                borderRadius: 26,
                background: '#fff',
                boxShadow: marks.has(id)
                  ? SOMBRA_ERRADO
                  : `0 0 0 3px ${COR.azulLinha}, 0 8px 0 3px #8aa6e6`,
                fontSize: carta?.fonte ?? 54,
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
    </div>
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
