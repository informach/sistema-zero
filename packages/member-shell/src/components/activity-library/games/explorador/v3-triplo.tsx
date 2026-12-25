'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  EXPLORADOR_TRIPLO_MAX,
  exploradorTriploCaso,
  exploradorTriploPotes,
} from '@sistemazero/core/activity-games/explorador/v3'
import { type ReactNode, useEffect, useRef } from 'react'
import { cn } from '../../../../lib/cn'
import { em, I3_TEXTO, I3Botao, I3Cartas, I3Figura, I3Texto, useRetrato } from './i3-pecas'
import { PlacaConferir } from './placa-conferir'
import type { ExploradorGameProps } from './tipos'
import { V3_COR, V3Camada, V3Palco, V3Rotulo } from './v3-pecas'

/**
 * V09 · O triplo e a troca (protótipo `V09-Triplo`). Objeto: os potes da Debinha e do Dedé (o do
 * Dedé é sempre o triplo), − e + no da Debinha, “Passar 5” e “Desfazer”; a placa da Debinha
 * (“passar 5 sempre deixa iguais”) embaixo; cada caso que não dá vai para os achados (repetido não
 * conta) e o 5 fecha a rodada depois de um caso que não dá. Desenho: as barras (1 da Debinha, 3 do
 * Dedé); tocar numa barra do Dedé passa; as cartas da Debinha (a 1ª etapa, na tela: a barra vale o
 * que passa) e as do Dedé. Brinquedo do cartão: os potes com “Passar 2”, sem placa nem achados.
 */

type Config = FaiscaGameConfigOf<'triplo'>

const PRIMEIRO = 'Primeiro diga: vale sempre ou não vale?'
const PISCA = 'fg-m3-pisca'

/** A figurinha (o cartão com a estrela). */
function Figurinha() {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 46 58"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <rect
        x="2"
        y="2"
        width="42"
        height="54"
        rx="8"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <path
        d="M23 12l4.2 9 9.8 1.2-7.2 6.6 2 9.8-8.8-5-8.8 5 2-9.8-7.2-6.6 9.8-1.2z"
        fill="#ffc02e"
        stroke="#0f1a33"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** O pote de vidro (o gargalo com a tampa roxa). */
function Pote({ w, h }: Readonly<{ w: number; h: number }>) {
  const n = w > 200 ? 34 : 28
  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <path
        d={`M${Math.floor(w * 0.2)} ${n} Q4 ${n + 6} 4 ${n + 34} V${h - 18} Q4 ${h - 3} 20 ${h - 3} H${w - 20} Q${w - 4} ${h - 3} ${w - 4} ${h - 18} V${n + 34} Q${w - 4} ${n + 6} ${Math.floor(w * 0.8)} ${n} Z`}
        fill="#ffffffcc"
        stroke="#3a1a9e"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <rect
        x={Math.floor(w * 0.16)}
        y="4"
        width={Math.floor(w * 0.68)}
        height={n - 6}
        rx="8"
        fill="#6d3bf5"
        stroke="#3a1a9e"
        strokeWidth="3"
      />
      <path
        d={`M18 ${n + 44} V${h - 30}`}
        stroke="#fff"
        strokeWidth="6"
        strokeLinecap="round"
        opacity=".8"
      />
    </svg>
  )
}

function Sinal({
  iguais,
  x,
  y,
  s,
}: Readonly<{ iguais: boolean; x: number; y: number; s: number }>) {
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      role="img"
      aria-label={iguais ? 'iguais' : 'diferentes'}
      style={{ ...em(x, y), zIndex: 3 }}
    >
      <path
        d={iguais ? 'M5 9h14M5 15h14' : 'M5 9h14M5 15h14M16 4L8 20'}
        stroke={iguais ? '#0a6e3c' : '#cf3f36'}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  )
}

function Seta() {
  return (
    <svg width="22" height="16" viewBox="0 0 22 16" aria-hidden="true" style={{ flex: 'none' }}>
      <path
        d="M2 8h16M12 2l6 6-6 6"
        stroke="#3a1a9e"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** As medidas dos potes (as de `L()` no protótipo, no palco). */
type Caixa = Readonly<{ x: number; y: number; w: number; h: number }>
type GeoPotes = Readonly<{
  pot: readonly [Caixa, Caixa]
  fig: Readonly<{ w: number; h: number; gx: number; gy: number; ox: number; base: number }>
}>
function geoPotes(emPe: boolean): GeoPotes {
  return emPe
    ? {
        pot: [
          { x: 14, y: 46, w: 150, h: 200 },
          { x: 202, y: 46, w: 150, h: 200 },
        ],
        fig: { w: 20, h: 25, gx: 22, gy: 28, ox: 10, base: 14 },
      }
    : {
        pot: [
          { x: 46, y: 64, w: 280, h: 240 },
          { x: 386, y: 64, w: 280, h: 240 },
        ],
        fig: { w: 30, h: 38, gx: 40, gy: 44, ox: 25, base: 16 },
      }
}

export function TriploGame({
  config,
  play,
  disabled: travado,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'triplo'>) {
  const [medida, emPe] = useRetrato()
  const disabled = travado || mode === 'still'
  const toy = mode === 'toy' || config.stage === 'brinquedo'
  const decidir = onDecide ?? onPlay
  const P = config.passa
  const agora = useRef(play)
  agora.current = play
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  if (config.stage === 'desenho')
    return (
      <Barras
        config={config}
        play={play}
        disabled={disabled}
        marks={marks}
        emPe={emPe}
        medida={medida}
        onPlay={onPlay}
        decidir={decidir}
        onSay={onSay}
        pergunta={() => {
          if (timer.current) clearTimeout(timer.current)
          timer.current = setTimeout(() => {
            if (agora.current.debinha === null)
              onSay(`Se passar ${P} deixa iguais, quantas a Debinha tinha?`)
          }, 3200)
        }}
      />
    )

  // ── Objeto e brinquedo: os potes ──
  const placaAberta = !toy && play.veredito === null && Boolean(config.placa)
  const livre = () => {
    if (placaAberta) onSay(PRIMEIRO)
    return !placaAberta
  }
  const mudar = (d: number) => {
    if (!livre()) return
    const n = play.n + d
    if (n < 1 || n > EXPLORADOR_TRIPLO_MAX) {
      onSay(`O pote da Debinha vai de 1 a ${EXPLORADOR_TRIPLO_MAX}.`)
      return
    }
    onPlay({ ...play, n, passou: false })
  }
  const passar = () => {
    if (!livre()) return
    const n = play.n
    if (play.passou) {
      onSay('Já passou. Toque em Desfazer para voltar.')
      return
    }
    const potes = exploradorTriploPotes(n, P)
    if (!potes.depois) {
      onSay(`O Dedé só tem ${3 * n}: não dá para passar ${P}.`)
      return
    }
    const caso = exploradorTriploCaso(n, P)
    if (toy) {
      onPlay({ ...play, passou: true })
      onSay(
        potes.iguais
          ? `${caso}. Volte ao cartão e escolha.`
          : `${caso}. Não ficaram iguais! Mude o pote da Debinha.`,
      )
      return
    }
    if (potes.iguais) {
      decidir({ ...play, passou: true })
      return
    }
    if (play.achados.includes(String(n))) {
      onPlay({ ...play, passou: true })
      onSay(`${caso}. Esse caso você já tem. Com quantas fica igual?`)
      return
    }
    decidir({ ...play, passou: true, achados: [...play.achados, String(n)] })
  }
  const desfazer = () => {
    if (!livre()) return
    if (!play.passou) {
      onSay('Ainda não passou nada.')
      return
    }
    onPlay({ ...play, passou: false })
  }
  const responder = (veredito: 'certo' | 'errado') => {
    if (veredito === 'certo')
      decidir({ ...play, veredito, n: config.teste ?? play.n, passou: false })
    else {
      onPlay({ ...play, veredito, passou: false })
      onSay(`Então mostre um caso que não dá. Mude o pote da Debinha e passe ${P}.`)
    }
  }

  const G = geoPotes(emPe)
  const n = play.n
  const dede = 3 * n
  const a = play.passou ? n + P : n
  const b = play.passou ? dede - P : dede
  const dif = play.passou && a !== b
  const slot = (p: 0 | 1, k: number) => {
    const Q = G.pot[p]
    const F = G.fig
    return {
      x: Q.x + F.ox + (k % 6) * F.gx,
      y: Q.y + Q.h - F.base - F.h - Math.floor(k / 6) * F.gy,
    }
  }
  // Índices fixos: os da Debinha e os do Dedé (os últimos P do Dedé vão para a Debinha ao passar).
  const figs: { key: string; x: number; y: number; pisca: boolean }[] = []
  for (let i = 0; i < n; i++)
    figs.push({ key: `d${i}`, ...slot(0, i), pisca: dif && a > b && i >= b })
  for (let j = 0; j < dede; j++) {
    const passa = play.passou && j >= dede - P
    const k = passa ? n + j - (dede - P) : j
    const pote = passa ? 0 : 1
    figs.push({
      key: `e${j}`,
      ...slot(pote, k),
      pisca: dif && ((a > b && pote === 0 && k >= b) || (b > a && pote === 1 && k >= a)),
    })
  }
  const cor = play.passou ? (dif ? '#cf3f36' : '#0a6e3c') : '#0f1a33'
  const L: Readonly<{
    rot: Readonly<{ y: number; s: number; fs: number }>
    nrow: number
    nh: number
    nfs: number
    menos: Readonly<{ x: number; w: number }>
    mais: Readonly<{ x: number; w: number }>
    num: Readonly<{ x: number; w: number }>
    sinal: Readonly<{ x: number; y: number; s: number }>
    leg: Readonly<{ x: number; y: number; w: number; fs: number }>
    pass: Caixa & Readonly<{ fs: number }>
    desf: Caixa & Readonly<{ fs: number }>
    ach: Caixa
    placa: Readonly<{ x: number; y: number; w: number }>
  }> = emPe
    ? {
        rot: { y: 8, s: 34, fs: 20 },
        nrow: 254,
        nh: 60,
        nfs: 36,
        menos: { x: 10, w: 58 },
        mais: { x: 116, w: 58 },
        num: { x: 68, w: 48 },
        sinal: { x: 164, y: 122, s: 38 },
        leg: { x: 202, y: 296, w: 150, fs: 14 },
        pass: { x: 10, y: 324, w: 168, h: 60, fs: 22 },
        desf: { x: 188, y: 324, w: 170, h: 60, fs: 22 },
        ach: { x: 8, y: 396, w: 350, h: 140 },
        placa: { x: 8, y: 324, w: 350 },
      }
    : {
        rot: { y: 16, s: 44, fs: 26 },
        nrow: 314,
        nh: 72,
        nfs: 52,
        menos: { x: 46, w: 72 },
        mais: { x: 254, w: 72 },
        num: { x: 118, w: 136 },
        sinal: { x: 326, y: 158, s: 60 },
        leg: { x: 386, y: 390, w: 280, fs: 18 },
        pass: { x: 716, y: 74, w: 410, h: 84, fs: 32 },
        desf: { x: 716, y: 178, w: 410, h: 68, fs: 24 },
        ach: { x: 716, y: 266, w: 410, h: 170 },
        placa: { x: 24, y: 444, w: 1104 },
      }
  const { x: dx, y: dy, w: pw, h: ph } = G.pot[0]
  const { x: ex, y: ey } = G.pot[1]
  const botaoMais = (acao: 'menos' | 'mais') => {
    const { x, w } = acao === 'menos' ? L.menos : L.mais
    return (
      <button
        type="button"
        aria-label={
          acao === 'menos'
            ? 'Tirar uma figurinha do pote da Debinha'
            : 'Pôr uma figurinha no pote da Debinha'
        }
        disabled={disabled}
        onClick={() => mudar(acao === 'menos' ? -1 : 1)}
        className="grid place-items-center border-0 p-0 transition active:translate-y-1"
        style={{
          ...em(x, L.nrow, w, emPe ? 60 : 72),
          borderRadius: emPe ? 18 : 22,
          background: V3_COR.ilha,
          boxShadow: `0 6px 0 ${V3_COR.escura}`,
          cursor: disabled ? 'default' : 'pointer',
        }}
      >
        <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d={acao === 'menos' ? 'M5 12h14' : 'M5 12h14M12 5v14'}
            stroke="#fff"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
      </button>
    )
  }
  const numero = (x: number, w: number, valor: number, quem: string) => (
    <span
      role="img"
      aria-label={`${quem}: ${valor}`}
      className={cn(dif && PISCA)}
      style={{
        ...em(x, L.nrow, w, L.nh),
        ...I3_TEXTO,
        display: 'grid',
        placeItems: 'center',
        fontSize: L.nfs,
        lineHeight: 1,
        color: cor,
      }}
    >
      {valor}
    </span>
  )
  const achados = !toy ? (
    <div
      role="group"
      aria-label="Achados: um caso que não dá"
      style={{
        ...em(L.ach.x, L.ach.y, L.ach.w, L.ach.h),
        boxSizing: 'border-box',
        borderRadius: emPe ? 18 : 24,
        background: '#fff',
        boxShadow: `0 0 0 3px ${V3_COR.linha}`,
        padding: emPe ? '8px 10px' : '12px 14px',
      }}
    >
      <I3Texto
        nunito
        tamanho={emPe ? 16 : 20}
        style={{ display: 'block', marginBottom: emPe ? 6 : 10 }}
      >
        Achados · um caso que não dá
      </I3Texto>
      {play.achados.length ? null : (
        <I3Texto nunito tamanho={emPe ? 15 : 18} cor="#8a93a6" style={{ fontWeight: 800 }}>
          Ainda nenhum.
        </I3Texto>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: emPe ? '8px 8px' : '8px 12px' }}>
        {play.achados.slice(-4).map((key) => {
          const m = Number(key)
          return (
            <span
              key={key}
              role="img"
              aria-label={`${m} e ${3 * m} ficam ${m + P} e ${3 * m - P}`}
              style={{
                ...I3_TEXTO,
                width: emPe ? 158 : 180,
                height: emPe ? 40 : 48,
                boxSizing: 'border-box',
                borderRadius: 12,
                background: '#fde8e6',
                boxShadow: 'inset 0 0 0 2px #cf3f36',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                fontSize: emPe ? 16 : 19,
                color: '#0f1a33',
              }}
            >
              {m} e {3 * m}
              <Seta />
              {m + P} e {3 * m - P}
            </span>
          )
        })}
      </div>
    </div>
  ) : null

  return (
    <V3Palco medida={medida} emPe={emPe}>
      <V3Rotulo quem="debinha" x={dx} y={L.rot.y} w={pw} foto={L.rot.s} fonte={L.rot.fs} />
      <V3Rotulo quem="dede" x={ex} y={L.rot.y} w={pw} foto={L.rot.s} fonte={L.rot.fs} />
      <div aria-hidden="true" style={em(dx, dy, pw, ph)}>
        <Pote w={pw} h={ph} />
      </div>
      <div aria-hidden="true" style={em(ex, ey, pw, ph)}>
        <Pote w={pw} h={ph} />
      </div>
      {play.passou ? <Sinal iguais={!dif} x={L.sinal.x} y={L.sinal.y} s={L.sinal.s} /> : null}
      {figs.map((f) => (
        <span
          key={f.key}
          aria-hidden="true"
          className={cn(f.pisca && PISCA)}
          style={{
            ...em(f.x, f.y, G.fig.w, G.fig.h),
            zIndex: 4,
            pointerEvents: 'none',
            transition: 'left .6s ease, top .6s ease',
          }}
        >
          <Figurinha />
        </span>
      ))}
      {botaoMais('menos')}
      {numero(L.num.x, L.num.w, a, 'Pote da Debinha')}
      {botaoMais('mais')}
      {numero(ex, pw, b, 'Pote do Dedé')}
      <I3Texto
        nunito
        tamanho={L.leg.fs}
        cor="#46536e"
        style={{ ...em(L.leg.x, L.leg.y, L.leg.w), textAlign: 'center' }}
      >
        {play.passou ? 'antes era o triplo' : 'começa com o triplo'}
      </I3Texto>
      <I3Botao
        label={`Passar ${P}`}
        onClick={passar}
        disabled={disabled}
        fonte={L.pass.fs}
        style={em(L.pass.x, L.pass.y, L.pass.w, L.pass.h)}
      >
        Passar {P}
      </I3Botao>
      <I3Botao
        branco
        label="Desfazer"
        onClick={desfazer}
        disabled={disabled}
        fonte={L.desf.fs}
        style={em(L.desf.x, L.desf.y, L.desf.w, L.desf.h)}
      >
        Desfazer
      </I3Botao>
      {achados}
      {placaAberta && config.placa ? (
        <V3Camada x={L.placa.x} y={L.placa.y} w={L.placa.w} z={35}>
          <PlacaConferir placa={config.placa} disabled={disabled} onResponder={responder} />
        </V3Camada>
      ) : null}
    </V3Palco>
  )
}

/** R2: as barras da Debinha (1) e do Dedé (3); passar uma barra e as cartas em duas etapas. */
function Barras({
  config,
  play,
  disabled,
  marks,
  emPe,
  medida,
  onPlay,
  decidir,
  onSay,
  pergunta,
}: Readonly<{
  config: Config
  play: ExploradorGameProps<'triplo'>['play']
  disabled: boolean
  marks: ReadonlySet<string>
  emPe: boolean
  medida: ReturnType<typeof useRetrato>[0]
  onPlay: ExploradorGameProps<'triplo'>['onPlay']
  decidir: ExploradorGameProps<'triplo'>['onPlay']
  onSay: (text: string) => void
  pergunta: () => void
}>) {
  const P = config.passa
  const passou = play.barra !== null
  const etapa = !passou ? 0 : play.debinha === P ? 2 : 1
  const tocarBarra = (k: number) => {
    if (k === 0) {
      onSay(
        passou
          ? 'Agora a Debinha tem 2 barras. Responda nas cartas.'
          : 'Essa é a barra da Debinha. Toque numa barra do Dedé.',
      )
      return
    }
    if (passou) {
      onSay(
        play.barra === k
          ? 'Essa barra passou para a Debinha. Responda nas cartas.'
          : 'Já passou uma barra. Responda nas cartas.',
      )
      return
    }
    onPlay({ ...play, barra: k })
    onSay('Ficaram 2 e 2! Passar uma barra deixa iguais. Então o que passou é do tamanho da barra.')
    pergunta()
  }
  const escolherA = (n: number) => {
    if (n === P) {
      onPlay({ ...play, debinha: n, dede: null })
      onSay(`A barra vale ${P}! E o Dedé, quantas tinha?`)
      return
    }
    decidir({ ...play, debinha: n, dede: null })
  }
  const escolherB = (n: number) => decidir({ ...play, dede: n })

  const slot = (lado: 0 | 1, k: number) =>
    emPe
      ? { x: lado === 0 ? 28 : 208, y: 296 - (k + 1) * 72 - k * 8, w: 120, h: 72 }
      : { x: 236 + k * 214, y: lado === 0 ? 28 : 148, w: 200, h: 84 }
  const resto = [1, 2, 3].filter((k) => k !== play.barra)
  const piscaFim = marks.has('fim')
  const piscaDede = marks.has('dede')
  const piscaPassou = marks.has('passou')
  const barras: ReactNode[] = [0, 1, 2, 3].map((k) => {
    const mov = passou && play.barra === k
    const lado: 0 | 1 = k === 0 || mov ? 0 : 1
    const vaga = k === 0 ? 0 : mov ? 1 : resto.indexOf(k)
    const p = slot(lado, vaga)
    const txt = etapa === 0 ? '' : etapa === 2 || mov ? String(P) : '?'
    const pisca = (piscaFim && lado === 0) || (piscaDede && k > 0 && !mov) || (piscaPassou && mov)
    return (
      <button
        key={k}
        type="button"
        aria-label={
          k === 0
            ? 'Barra da Debinha'
            : mov
              ? 'A barra que passou'
              : 'Barra do Dedé: toque para passar para a Debinha'
        }
        disabled={disabled}
        onClick={() => tocarBarra(k)}
        className={cn('border-0 p-0', pisca && PISCA)}
        style={{
          ...em(p.x, p.y, p.w, p.h),
          ...I3_TEXTO,
          borderRadius: 14,
          background: mov ? V3_COR.ouro : k === 0 ? V3_COR.rosa : V3_COR.ilha,
          boxShadow: mov
            ? '0 0 0 3px #b98100, 0 6px 0 3px #b98100'
            : '0 0 0 3px #0f1a33, 0 6px 0 3px #0f1a33',
          fontSize: emPe ? 30 : 40,
          color: mov || k === 0 ? '#0f1a33' : '#fff',
          cursor: disabled ? 'default' : 'pointer',
          transition: 'left .6s ease, top .6s ease',
        }}
      >
        {txt}
      </button>
    )
  })
  const fantasma = passou ? slot(1, 2) : null
  const cartas = etapa === 1 ? config.cartas : etapa === 2 ? config.cartasDede : undefined
  const valor = etapa === 1 ? play.debinha : etapa === 2 ? play.dede : null
  const perg =
    etapa === 1
      ? `Se passar ${P} deixa iguais, quantas a Debinha tinha?`
      : etapa === 2
        ? 'E o Dedé, quantas tinha?'
        : ''
  const conta = (texto: string, x: number, y: number, w?: number) => (
    <I3Texto
      nunito
      tamanho={emPe ? 18 : 26}
      style={{ ...em(x, y, w), ...(w ? { textAlign: 'center' as const } : {}) }}
    >
      {texto}
    </I3Texto>
  )
  return (
    <V3Palco medida={medida} emPe={emPe}>
      {emPe ? (
        <>
          <V3Rotulo quem="debinha" x={28} y={12} w={120} foto={40} fonte={18} />
          <V3Rotulo quem="dede" x={208} y={12} w={120} foto={40} fonte={18} />
        </>
      ) : (
        <>
          <V3Rotulo quem="debinha" x={16} y={42} w={200} foto={56} fonte={26} />
          <V3Rotulo quem="dede" x={16} y={162} w={200} foto={56} fonte={26} />
        </>
      )}
      {fantasma ? (
        <span
          aria-hidden="true"
          className={cn(piscaDede && PISCA)}
          style={{
            ...em(fantasma.x, fantasma.y, fantasma.w, fantasma.h),
            boxSizing: 'border-box',
            borderRadius: 14,
            border: `3px dashed ${V3_COR.linha}`,
          }}
        />
      ) : null}
      {barras}
      {emPe ? (
        <>
          {conta(passou ? '2 barras' : '1 barra', 18, 302, 140)}
          {conta(passou ? '2 barras' : '3 barras', 198, 302, 140)}
        </>
      ) : (
        <>
          {conta(passou ? '2 barras' : '1 barra', 878, 50)}
          {conta(passou ? '2 barras' : '3 barras', 878, 170)}
        </>
      )}
      {perg ? (
        <I3Texto
          nunito
          tamanho={emPe ? 18 : 24}
          style={emPe ? { ...em(8, 336, 350), textAlign: 'center' } : em(236, 266, 880)}
        >
          {perg}
        </I3Texto>
      ) : null}
      {cartas ? (
        <div style={{ ...(emPe ? em(8, 388) : em(236, 308)), zIndex: 30 }}>
          <I3Cartas
            key={etapa}
            options={cartas}
            value={valor}
            marks={marks}
            disabled={disabled}
            label={perg}
            onPick={etapa === 1 ? escolherA : escolherB}
            w={emPe ? 80 : 142}
            h={emPe ? 76 : 100}
            fonte={emPe ? 36 : 50}
            gap={emPe ? 10 : 16}
          />
        </div>
      ) : null}
    </V3Palco>
  )
}

/** O cartão: as barras (o menor, uma; o maior, três) e uma barra que passa com o número. */
export function figuraTriplo(config: Config): ReactNode {
  if (!config.card) return null
  const P = config.passa
  const desenho = (cel: boolean) => {
    const [bw, bh, x0, gap, y1, y2, fsl, fsn] = cel
      ? ([72, 40, 84, 8, 110, 172, 15, 24] as const)
      : ([160, 54, 330, 16, 112, 194, 24, 34] as const)
    const xs = [0, 1, 2].map((k) => x0 + k * (bw + gap))
    const [x1, x2, x3] = [xs[0] ?? 0, xs[1] ?? 0, xs[2] ?? 0]
    const barra = (x: number, y: number) => (
      <rect
        x={x}
        y={y}
        width={bw}
        height={bh}
        rx="10"
        fill="#d4caf3"
        stroke="#6d3bf5"
        strokeWidth="3"
      />
    )
    const ax = x3 + bw / 2
    const ay = y2 - 4
    const bx = x2 + bw + 6
    const by = y1 + bh / 2
    const texto = (
      t: string,
      x: number,
      y: number,
      fs: number,
      ancora: 'end' | 'middle',
      fill: string,
    ) => (
      <text
        key={t}
        x={x}
        y={y}
        textAnchor={ancora}
        style={{
          fontFamily: 'var(--font-nunito, Nunito), sans-serif',
          fontWeight: 900,
          fontSize: fs,
          fill,
        }}
      >
        {t}
      </text>
    )
    const linhas = cel
      ? [
          'Um pote tem o triplo do outro.',
          `Passando ${P} do maior para o menor,`,
          'eles ficam iguais.',
          'Quantas havia no maior?',
        ]
      : [
          `Um pote tem o triplo do outro. Passando ${P} do maior para o menor,`,
          'eles ficam iguais. Quantas havia no maior?',
        ]
    return (
      <>
        {linhas.map((l, i) =>
          cel
            ? texto(l, 171, 22 + i * 20, 16, 'middle', i === 3 ? '#3a1a9e' : '#0f1a33')
            : texto(l, 552, 38 + i * 36, 26, 'middle', i === 1 ? '#3a1a9e' : '#0f1a33'),
        )}
        {texto('menor', x0 - 12, Math.round(y1 + bh / 2 + fsl * 0.36), fsl, 'end', '#3a1a9e')}
        {texto('maior', x0 - 12, Math.round(y2 + bh / 2 + fsl * 0.36), fsl, 'end', '#3a1a9e')}
        {barra(x1, y1)}
        {barra(x1, y2)}
        {barra(x2, y2)}
        <rect
          x={x3}
          y={y2}
          width={bw}
          height={bh}
          rx="10"
          fill="none"
          stroke="#c0b2ee"
          strokeWidth="3"
          strokeDasharray="8 6"
        />
        <path
          d={`M${ax} ${ay} Q${ax} ${by} ${bx} ${by}`}
          fill="none"
          stroke="#46536e"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d={`M${bx + 10} ${by - 8} L${bx} ${by} L${bx + 10} ${by + 8}`}
          fill="none"
          stroke="#46536e"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect
          x={x2}
          y={y1}
          width={bw}
          height={bh}
          rx="10"
          fill="#ffc02e"
          stroke="#b98100"
          strokeWidth="3"
        />
        <text
          x={x2 + bw / 2}
          y={Math.round(y1 + bh / 2 + fsn * 0.36)}
          textAnchor="middle"
          style={{ ...I3_TEXTO, fontSize: fsn, fill: '#0f1a33' }}
        >
          {P}
        </text>
      </>
    )
  }
  return (
    <I3Figura
      label={`Um pote tem o triplo do outro. Passando ${P} do maior para o menor, eles ficam iguais. Quantas havia no maior? O menor é uma barra; o maior, três barras iguais; uma barra do maior passa para o menor com o número ${P}.`}
      largo={desenho(false)}
      retrato={desenho(true)}
    />
  )
}
