'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  exploradorLanafrenteMax,
  exploradorLanafrenteTrem,
  exploradorLanafrenteValor,
} from '@sistemazero/core/activity-games/explorador/i3'
import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import {
  em,
  I3_COR,
  I3_RETRATO,
  I3_TEXTO,
  I3Botao,
  I3Cartas,
  I3Cena,
  I3Figura,
  I3FiguraTexto,
  I3Texto,
  useRetrato,
} from './i3-pecas'
import { M3Quadro } from './m3-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * I12 · A figura lá na frente (protótipo `I12-LaNaFrente`). Objeto: casinhas de palitos encostadas
 * (a 1ª tem 4, cada nova ganha 3, em outra cor) e a tabela casinhas | palitos; “Mais uma casinha”
 * e as cartas (vale ir até 10 ou usar a regra). Desenho: os trens azul e verde crescem; “Mais um
 * dia” põe uma linha na tabela; tocar na linha do dia responde. Brinquedo do cartão: a figura em L
 * cresce com “+1 figura” e a tabela.
 */

type Config = FaiscaGameConfigOf<'lanafrente'>

const MADEIRA = '#d9a066'
const NOVO = '#6d3bf5'
const CABECA = '#cf3f36'
const AZUL = '#1b5cf3'
const VERDE = '#0b7a54'

/** A tabela de duas linhas em blocos (`tabela()` do protótipo). */
type Tab = Readonly<{
  x: number
  y: number
  hw: number
  cw: number
  ch: number
  bloco: number
  gapB: number
}>
function Tabela({
  T,
  cab,
  linhas,
  n,
  max,
  destaque,
  emPe,
}: Readonly<{
  T: Tab
  cab: readonly [string, string]
  linhas: (k: number) => readonly [number, number]
  n: number
  max: number
  destaque?: (k: number) => boolean
  emPe: boolean
}>) {
  const out: ReactNode[] = []
  const blocos = Math.ceil(max / T.bloco)
  const celula = (
    key: string,
    x: number,
    y: number,
    w: number,
    txt: string,
    bg: string,
    cor: string,
    fs: number,
    pisca = false,
  ) => (
    <span
      key={key}
      className={cn(pisca && 'fg-m3-pisca')}
      style={{
        ...em(x, y, w, T.ch),
        ...I3_TEXTO,
        boxSizing: 'border-box',
        display: 'grid',
        placeItems: 'center',
        background: bg,
        border: '2px solid #c0b2ee',
        margin: '-1px 0 0 -1px',
        fontSize: fs,
        lineHeight: 1,
        color: cor,
      }}
    >
      {txt}
    </span>
  )
  for (let b = 0; b < blocos; b++) {
    if (b > 0 && n <= b * T.bloco) continue
    const y = T.y + b * (2 * T.ch + T.gapB)
    const fsCab = emPe ? 14 : 19
    out.push(celula(`c0-${b}`, T.x, y, T.hw, cab[0], '#e6e0f8', I3_COR.funda, fsCab))
    out.push(celula(`c1-${b}`, T.x, y + T.ch, T.hw, cab[1], '#e6e0f8', I3_COR.funda, fsCab))
    for (let i = 0; i < T.bloco; i++) {
      const k = b * T.bloco + i + 1
      if (k > max) break
      const vis = k <= n
      const [a, v] = linhas(k)
      const x = T.x + T.hw + i * T.cw
      const hl = vis && Boolean(destaque?.(k))
      out.push(
        celula(
          `a${k}`,
          x,
          y,
          T.cw,
          vis ? String(a) : '',
          vis ? '#fff' : '#f7f5fd',
          '#46536e',
          emPe ? 17 : 22,
        ),
      )
      out.push(
        celula(
          `b${k}`,
          x,
          y + T.ch,
          T.cw,
          vis ? String(v) : '',
          vis ? (hl ? '#fff3c4' : '#fff') : '#f7f5fd',
          I3_COR.funda,
          emPe ? 18 : 24,
          hl,
        ),
      )
    }
  }
  return (
    <div role="table" aria-label={`Tabela: ${cab[0]} e ${cab[1]}`}>
      {out}
    </div>
  )
}

const seg = (x1: number, y1: number, x2: number, y2: number, m: number) => {
  const dx = x2 - x1
  const dy = y2 - y1
  const l = Math.hypot(dx, dy)
  const ux = dx / l
  const uy = dy / l
  return `M${(x1 + ux * m).toFixed(1)} ${(y1 + uy * m).toFixed(1)} L${(x2 - ux * m).toFixed(1)} ${(y2 - uy * m).toFixed(1)}`
}

export function LanafrenteGame(props: ExploradorGameProps<'lanafrente'>) {
  const [medida, emPe] = useRetrato()
  const { config } = props
  return (
    <div ref={medida} className="w-full">
      <I3Cena retrato={emPe}>
        {config.stage === 'objeto' ? (
          <Casinhas {...props} emPe={emPe} />
        ) : config.stage === 'desenho' ? (
          <Trens {...props} emPe={emPe} />
        ) : (
          <FiguraL {...props} emPe={emPe} />
        )}
      </I3Cena>
    </div>
  )
}

type Props = ExploradorGameProps<'lanafrente'> & Readonly<{ emPe: boolean }>

/** O botão “+ …” do canvas (o `+` grande antes do texto). */
function Mais({
  label,
  onClick,
  disabled,
  style,
  fonte,
}: Readonly<{
  label: string
  onClick: () => void
  disabled: boolean
  style: CSSProperties
  fonte: number
}>) {
  return (
    <I3Botao
      label={label}
      onClick={onClick}
      disabled={disabled}
      fonte={fonte}
      style={{ padding: '0 10px', ...style }}
    >
      <span aria-hidden="true" style={{ fontSize: fonte + 10, lineHeight: 1 }}>
        +
      </span>
      {label}
    </I3Botao>
  )
}

// ── Objeto: as casinhas de palitos ──
function Casinhas({
  config,
  play,
  disabled: travado,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
  emPe,
}: Props) {
  const disabled = travado || mode === 'still'
  const target = config.target ?? 10
  const step = config.step ?? 3
  const n = play.n
  const G = emPe
    ? { x0: 40, y0: 6, len: 50, porLinha: 5, gapL: 24, sw: 9, m: 5, rr: 3.6 }
    : { x0: 66, y0: 38, len: 84, porLinha: 10, gapL: 0, sw: 12, m: 7, rr: 5 }
  const T: Tab = emPe
    ? { x: 0, y: 142, hw: 80, cw: 50, ch: 28, bloco: 5, gapB: 6 }
    : { x: 66, y: 168, hw: 140, cw: 74, ch: 44, bloco: 10, gapB: 0 }
  const P = {
    velhos: [] as string[],
    novos: [] as string[],
    pisca: [] as string[],
    fantasma: [] as string[],
    cab: [] as string[],
  }
  const portas: ReactNode[] = []
  const pal = (k: number, x1: number, y1: number, x2: number, y2: number, tipo: string) => {
    const novo = k === n - 1 && n > 1
    P[novo ? 'novos' : 'velhos'].push(seg(x1, y1, x2, y2, G.m))
    const dx = x2 - x1
    const dy = y2 - y1
    const l = Math.hypot(dx, dy)
    const hx = x1 + (dx / l) * (G.m + 2)
    const hy = y1 + (dy / l) * (G.m + 2)
    P.cab.push(
      `M${(hx - G.rr).toFixed(1)} ${hy.toFixed(1)}a${G.rr} ${G.rr} 0 1 0 ${2 * G.rr} 0a${G.rr} ${G.rr} 0 1 0 ${-2 * G.rr} 0Z`,
    )
    if (
      (marks.has('paredes') && tipo === 'parede') ||
      (marks.has('primeira') && tipo === 'primeira')
    )
      P.pisca.push(seg(x1, y1, x2, y2, G.m))
  }
  for (let k = 0; k < n; k++) {
    const col = k % G.porLinha
    const lin = Math.floor(k / G.porLinha)
    const x = G.x0 + col * G.len
    const y = G.y0 + lin * (G.len + G.gapL)
    const L = G.len
    if (k === 0) pal(k, x, y + L, x, y, 'primeira')
    else if (col === 0) P.fantasma.push(seg(x, y, x, y + L, G.m))
    pal(k, x, y, x + L, y, 'teto')
    pal(k, x, y + L, x + L, y + L, 'chao')
    pal(k, x + L, y, x + L, y + L, k < n - 1 ? 'parede' : 'fim')
    portas.push(
      <span
        key={`porta${k}`}
        aria-hidden="true"
        style={{
          ...em(x + L * 0.36, y + L * 0.48, L * 0.28, L * 0.44),
          borderRadius: '6px 6px 0 0',
          background: '#fbe6c8',
          boxShadow: 'inset 0 0 0 2px #e0b77a',
        }}
      />,
    )
  }
  const j = (a: string[]) => (a.length ? a.join(' ') : 'M0 0')
  const W = emPe ? I3_RETRATO : 1152
  const H = emPe ? 420 : 480
  const mais = () => {
    if (n >= target) {
      onSay(`Já são ${target} casinhas. Olhe a tabela!`)
      return
    }
    const m = n + 1
    onPlay({ ...play, n: m })
    onSay(`${m} casinhas: ${exploradorLanafrenteValor(config, m)} palitos. Chegaram ${step}.`)
  }
  const cartas = (w: number, h: number, fonte: number, gap: number) => (
    <I3Cartas
      options={config.options ?? []}
      value={play.answer}
      marks={marks}
      disabled={disabled}
      label={`Quantos palitos para ${target} casinhas?`}
      onPick={(answer) => (onDecide ?? onPlay)({ ...play, answer })}
      w={w}
      h={h}
      fonte={fonte}
      gap={gap}
    />
  )
  return (
    <M3Quadro largura={W} altura={H}>
      {portas}
      <svg
        aria-hidden="true"
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 3 }}
      >
        <path
          d={j(P.fantasma)}
          stroke="#b9a7ee"
          strokeWidth={G.sw - 3}
          strokeDasharray="6 6"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={j(P.velhos)}
          stroke={MADEIRA}
          strokeWidth={G.sw}
          strokeLinecap="round"
          fill="none"
        />
        <path d={j(P.novos)} stroke={NOVO} strokeWidth={G.sw} strokeLinecap="round" fill="none" />
        <g className={cn(P.pisca.length > 0 && 'fg-m3-pisca')}>
          <path
            d={j(P.pisca)}
            stroke="#ffc02e"
            strokeWidth={G.sw + 4}
            strokeLinecap="round"
            fill="none"
          />
        </g>
        <path d={j(P.cab)} fill={CABECA} />
      </svg>
      <Tabela
        T={T}
        cab={['casinhas', 'palitos']}
        linhas={(k) => [k, exploradorLanafrenteValor(config, k)]}
        n={n}
        max={target}
        destaque={(k) => marks.has('tabela') && k === n}
        emPe={emPe}
      />
      {emPe ? (
        <>
          <I3Texto nunito tamanho={17} style={{ ...em(0, 270, 150), lineHeight: 1.2 }}>
            Quantos palitos para {target} casinhas?
          </I3Texto>
          <Mais
            label="Mais uma casinha"
            onClick={mais}
            disabled={disabled}
            fonte={19}
            style={{ ...em(160, 266, 170, 64), lineHeight: 1.05 }}
          />
          <div style={em(1, 344)}>{cartas(76, 72, 36, 8)}</div>
        </>
      ) : (
        <>
          <I3Texto nunito tamanho={26} style={em(66, 318)}>
            Quantos palitos para {target} casinhas?
          </I3Texto>
          <div style={em(66, 364)}>{cartas(140, 104, 52, 18)}</div>
          <Mais
            label="Mais uma casinha"
            onClick={mais}
            disabled={disabled}
            fonte={28}
            style={em(760, 374, 340, 84)}
          />
        </>
      )}
    </M3Quadro>
  )
}

// ── Desenho: os dois trens ──
function Trens({
  config,
  play,
  disabled: travado,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
  emPe,
}: Props) {
  const disabled = travado || mode === 'still'
  const dias = config.dias ?? 5
  const d = play.n
  const azul = (k: number) => exploradorLanafrenteTrem(config, 0, k)
  const verde = (k: number) => exploradorLanafrenteTrem(config, 1, k)
  const B = emPe
    ? { lx: 0, x: 52, u: 8, y: [0, 32], h: 26, fs: 16 }
    : { lx: 66, x: 146, u: 18, y: [64, 150], h: 54, fs: 22 }
  // Em pé, a tabela vai em duas colunas de três linhas (começo, dia 1, dia 2 | dia 3, dia 4, dia 5):
  // seis linhas de 60 px numa coluna só não cabem no celular.
  const TB = emPe
    ? { x: 0, y: 66, w: 160, cols: [64, 48, 48], hh: 24, rh: 60, gap: 6, porColuna: 3, colGap: 10 }
    : {
        x: 776,
        y: 28,
        w: 350,
        cols: [130, 110, 110],
        hh: 40,
        rh: 60,
        gap: 8,
        porColuna: 99,
        colGap: 0,
      }
  const tot = TB.cols.reduce((a, b) => a + b, 0)
  const mais = () => {
    if (d >= dias) {
      onSay('Já chega de dias. Olhe a tabela e toque no dia certo.')
      return
    }
    const nd = d + 1
    onPlay({ ...play, n: nd, answer: null })
    onSay(`Dia ${nd}: azul ${azul(nd)}, verde ${verde(nd)}.`)
  }
  const W = emPe ? I3_RETRATO : 1152
  const H = emPe ? 362 : 490
  const linhaY = (k: number) => TB.y + TB.hh + 4 + (k % TB.porColuna) * (TB.rh + TB.gap)
  const linhaX = (k: number) => TB.x + Math.floor(k / TB.porColuna) * (TB.w + TB.colGap)
  const trens = [
    { nome: 'azul', v: azul(d), cor: AZUL, y: B.y[0] ?? 0 },
    { nome: 'verde', v: verde(d), cor: VERDE, y: B.y[1] ?? 0 },
  ]
  const cab = (emPe ? [0, 1] : [0]).flatMap((coluna) => {
    let x = TB.x + coluna * (TB.w + TB.colGap)
    return ['dia', 'azul', 'verde'].map((txt, i) => {
      const w = ((TB.cols[i] ?? 0) * TB.w) / tot
      const o = {
        key: `${coluna}-${txt}`,
        x,
        w,
        txt,
        cor: ['#46536e', AZUL, VERDE][i] ?? '#46536e',
      }
      x += w
      return o
    })
  })
  return (
    <M3Quadro largura={W} altura={H}>
      {trens.map((b) => (
        <div key={b.nome} aria-hidden="true">
          <span
            style={{
              ...em(B.lx, b.y, 60, B.h),
              ...I3_TEXTO,
              display: 'flex',
              alignItems: 'center',
              fontSize: B.fs,
              color: b.cor,
            }}
          >
            {b.nome}
          </span>
          <span
            style={{
              ...em(B.x, b.y, b.v * B.u, B.h),
              borderRadius: 6,
              background: `repeating-linear-gradient(90deg, ${b.cor} 0 ${B.u - 2}px, transparent ${B.u - 2}px ${B.u}px)`,
              transition: 'width .4s ease',
            }}
          />
          <span
            style={{
              ...em(B.x + b.v * B.u + 8, b.y, 50, B.h),
              ...I3_TEXTO,
              display: 'flex',
              alignItems: 'center',
              fontSize: B.fs + 4,
              color: b.cor,
              transition: 'left .4s ease',
            }}
          >
            {b.v}
          </span>
        </div>
      ))}
      {cab.map((k) => (
        <span
          key={k.key}
          aria-hidden="true"
          style={{
            ...em(k.x, TB.y, k.w, TB.hh),
            display: 'grid',
            placeItems: 'center',
            fontFamily: 'var(--font-nunito, Nunito), sans-serif',
            fontWeight: 900,
            fontSize: emPe ? 15 : 19,
            color: k.cor,
          }}
        >
          {k.txt}
        </span>
      ))}
      {Array.from({ length: d + 1 }, (_, k) => {
        const on = play.answer === k
        const ruim = on && marks.has(`linha-${k}`)
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: a linha é o dia
            key={k}
            type="button"
            aria-label={`${k === 0 ? 'Começo' : `Dia ${k}`}: azul ${azul(k)}, verde ${verde(k)}`}
            aria-pressed={on}
            disabled={disabled}
            onClick={() => (onDecide ?? onPlay)({ ...play, answer: k })}
            className={cn('flex border-0 p-0 transition active:translate-y-1', ruim && 'fg-wrong')}
            style={{
              ...em(linhaX(k), linhaY(k), TB.w, TB.rh),
              ...I3_TEXTO,
              borderRadius: 16,
              background: ruim ? '#fde8e6' : on ? '#e6e0f8' : '#fff',
              boxShadow: ruim
                ? '0 0 0 4px #cf3f36, 0 5px 0 4px #9e2a22'
                : on
                  ? `0 0 0 4px ${I3_COR.ilha}, 0 5px 0 4px ${I3_COR.escura}`
                  : '0 0 0 3px #d6deea, 0 5px 0 3px #b9c6d9',
              fontSize: emPe ? 20 : 28,
              cursor: disabled ? 'default' : 'pointer',
            }}
          >
            <span
              style={{
                flex: TB.cols[0],
                display: 'grid',
                placeItems: 'center',
                color: '#46536e',
                fontSize: emPe ? 15 : 21,
              }}
            >
              {k === 0 ? 'começo' : `dia ${k}`}
            </span>
            <span style={{ flex: TB.cols[1], display: 'grid', placeItems: 'center', color: AZUL }}>
              {azul(k)}
            </span>
            <span style={{ flex: TB.cols[2], display: 'grid', placeItems: 'center', color: VERDE }}>
              {verde(k)}
            </span>
          </button>
        )
      })}
      {emPe ? (
        d < dias ? (
          <Mais
            label="Mais um dia"
            onClick={mais}
            disabled={disabled}
            fonte={22}
            style={{ ...em(0, 296, I3_RETRATO, 60), borderRadius: 16 }}
          />
        ) : null
      ) : (
        <>
          <I3Texto nunito tamanho={25} style={{ ...em(66, 258, 600), lineHeight: 1.3 }}>
            Em que dia os dois ficam do mesmo tamanho? Toque na linha desse dia.
            <br />
            <span style={{ fontSize: 20, color: '#46536e' }}>
              Azul: começa com {azul(0)} e ganha {azul(1) - azul(0)} por dia.
              <br />
              Verde: começa com {verde(0)} e ganha {verde(1) - verde(0)} por dia.
            </span>
          </I3Texto>
          <Mais
            label="Mais um dia"
            onClick={mais}
            disabled={disabled}
            fonte={28}
            style={em(66, 400, 280, 84)}
          />
        </>
      )}
    </M3Quadro>
  )
}

// ── Brinquedo do cartão: a figura em L cresce ──
function FiguraL({ config, play, disabled: travado, mode = 'play', onPlay, onSay, emPe }: Props) {
  const disabled = travado || mode === 'still'
  const n = play.n
  const max = exploradorLanafrenteMax(config)
  const valor = (k: number) => exploradorLanafrenteValor(config, k)
  const G = emPe ? { s: 22, x: 18, y: 240 } : { s: 34, x: 66, y: 488 }
  const T: Tab = emPe
    ? { x: 0, y: 252, hw: 100, cw: 46, ch: 32, bloco: 5, gapB: 8 }
    : { x: 446, y: 108, hw: 160, cw: 52, ch: 50, bloco: 10, gapB: 0 }
  const quads: ReactNode[] = []
  const quad = (key: string, x: number, y: number, novo: boolean) => (
    <span
      key={key}
      aria-hidden="true"
      className={cn(novo && 'fg-pop')}
      style={{
        ...em(x, y, G.s, G.s),
        boxSizing: 'border-box',
        borderRadius: 4,
        background: novo ? '#ffd98a' : '#d4caf3',
        border: '2px solid #3a1a9e',
      }}
    />
  )
  for (let k = 0; k < n; k++)
    quads.push(quad(`v${k}`, G.x, G.y - (k + 1) * G.s, k === n - 1 && n > 1))
  for (let k = 1; k < n; k++) quads.push(quad(`h${k}`, G.x + k * G.s, G.y - G.s, k === n - 1))
  const mais = () => {
    if (n >= max) return
    const m = n + 1
    onPlay({ ...play, n: m })
    onSay(
      valor(m) === config.target
        ? `A figura ${m} tem ${valor(m)}! Volte ao cartão e escolha.`
        : `Figura ${m}: ${valor(m)} quadradinhos.`,
    )
  }
  const qtd = `${valor(n)} ${valor(n) === 1 ? 'quadradinho' : 'quadradinhos'}`
  const W = emPe ? I3_RETRATO : 1152
  const H = emPe ? 392 : 500
  return (
    <M3Quadro largura={W} altura={H}>
      {quads}
      {emPe ? (
        <I3Texto tamanho={26} style={{ ...em(186, 26, 144), lineHeight: 1.1 }}>
          Figura {n}
          <br />
          <span style={{ fontSize: 18, color: '#46536e' }}>{qtd}</span>
        </I3Texto>
      ) : (
        <>
          <I3Texto nunito tamanho={26} style={{ ...em(446, 48, 680), lineHeight: 1.3 }}>
            Qual figura tem {config.target} quadradinhos? Toque em +1 figura.
          </I3Texto>
          <I3Texto tamanho={40} style={em(446, 268, 680)}>
            Figura {n}: <span style={{ color: '#46536e' }}>{qtd}</span>
          </I3Texto>
        </>
      )}
      <Tabela
        T={T}
        cab={['figura', 'quadradinhos']}
        linhas={(k) => [k, valor(k)]}
        n={n}
        max={max}
        destaque={(k) => valor(k) === config.target}
        emPe={emPe}
      />
      {n < max ? (
        <Mais
          label="1 figura"
          onClick={mais}
          disabled={disabled}
          fonte={emPe ? 22 : 28}
          style={emPe ? em(186, 118, 144, 64) : em(446, 360, 240, 84)}
        />
      ) : null}
    </M3Quadro>
  )
}

/** O cartão: as figuras 1, 2 e 3 em L, e “…”. */
export function figuraLanafrente(config: Config): ReactNode {
  if (!config.card) return null
  const L = (k: number, x: number, y: number, s: number) => (
    <g key={`f${k}`}>
      {Array.from({ length: k }, (_, i) => (
        <rect
          // biome-ignore lint/suspicious/noArrayIndexKey: quadradinhos iguais
          key={`v${i}`}
          x={x}
          y={y - (i + 1) * s}
          width={s}
          height={s}
          rx="3"
          fill="#d4caf3"
          stroke="#3a1a9e"
          strokeWidth="2"
        />
      ))}
      {Array.from({ length: k - 1 }, (_, i) => (
        <rect
          // biome-ignore lint/suspicious/noArrayIndexKey: quadradinhos iguais
          key={`h${i}`}
          x={x + (i + 1) * s}
          y={y - s}
          width={s}
          height={s}
          rx="3"
          fill="#d4caf3"
          stroke="#3a1a9e"
          strokeWidth="2"
        />
      ))}
    </g>
  )
  const v = (k: number) => exploradorLanafrenteValor(config, k)
  const nome = (k: number) => (v(k) === 1 ? 'quadradinho' : 'quadradinhos')
  const texto = `A figura 1 tem ${v(1)} ${nome(1)}, a 2 tem ${v(2)}, a 3 tem ${v(3)}. Qual figura tem ${config.target} quadradinhos?`
  const rotulo = (x: number, y: number, t: string, fs: number) => (
    <text
      key={t}
      x={x}
      y={y}
      textAnchor="middle"
      style={{
        fontFamily: 'var(--font-nunito, Nunito), sans-serif',
        fontWeight: 900,
        fontSize: fs,
        fill: '#46536e',
      }}
    >
      {t}
    </text>
  )
  const reticencias = (x: number, y: number, fs: number) => (
    <text x={x} y={y} textAnchor="middle" style={{ ...I3_TEXTO, fontSize: fs, fill: '#8b6cc4' }}>
      …
    </text>
  )
  return (
    <I3Figura
      label={texto}
      largo={
        <>
          <I3FiguraTexto linhas={[texto]} retrato={false} />
          {L(1, 300, 220, 40)}
          {L(2, 440, 220, 40)}
          {L(3, 620, 220, 40)}
          {rotulo(320, 250, 'figura 1', 19)}
          {rotulo(480, 250, 'figura 2', 19)}
          {rotulo(680, 250, 'figura 3', 19)}
          {reticencias(840, 200, 44)}
        </>
      }
      retrato={
        <>
          <I3FiguraTexto
            linhas={[
              `A figura 1 tem ${v(1)} ${nome(1)}, a 2 tem ${v(2)},`,
              `a 3 tem ${v(3)}. Qual figura tem`,
              `${config.target} quadradinhos?`,
            ]}
            retrato
          />
          {L(1, 30, 196, 26)}
          {L(2, 104, 196, 26)}
          {L(3, 204, 196, 26)}
          {rotulo(43, 222, 'figura 1', 14)}
          {rotulo(130, 222, 'figura 2', 14)}
          {rotulo(243, 222, 'figura 3', 14)}
          {reticencias(318, 170, 26)}
        </>
      }
    />
  )
}
