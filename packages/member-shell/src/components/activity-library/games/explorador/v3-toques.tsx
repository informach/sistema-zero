'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import { exploradorToquesTempo } from '@sistemazero/core/activity-games/explorador/v3'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { em, I3_TEXTO, I3Cartas, I3Figura, I3Texto, useRetrato } from './i3-pecas'
import { PlacaConferir } from './placa-conferir'
import type { ExploradorGameProps } from './tipos'
import { V3_COR, V3Camada, V3Palco, V3Porque } from './v3-pecas'

/**
 * V12 · Toques e intervalos (protótipo `V12-Toques`). Objeto: o sino e a linha do tempo (7 toques
 * de 3 em 3 segundos; a ampulheta de cada intervalo aparece a partir do 2º toque); a placa do Dedé
 * (“7 vezes 3, 21 segundos”) embaixo; com os 7 toques, as cartas 18, 21, 24, 15 e o porquê.
 * Desenho: a tabela “Toques | Intervalos” (2, 3, 4, 5); tocar numa linha desenha a linha do tempo
 * dela; com as quatro, os 100 toques (a 1ª etapa, na tela: um a menos) e depois 8 toques de 4 em
 * 4 segundos. Brinquedo do cartão: o sino com 5 toques de 6 em 6 segundos e o tempo somado.
 */

type Config = FaiscaGameConfigOf<'toques'>

const PRIMEIRO = 'Primeiro diga: vale sempre ou não vale?'
const PISCA = 'fg-m3-pisca'

function Sino() {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 64 64"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <path
        d="M32 4 a4 4 0 0 1 4 4 v3 c9 2 14 10 14 20 v10 l6 8 H8 l6 -8 V31 c0 -10 5 -18 14 -20 v-3 a4 4 0 0 1 4 -4z"
        fill="#ffc02e"
        stroke="#0f1a33"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="55" r="5" fill="#b98100" stroke="#0f1a33" strokeWidth="3" />
      <path
        d="M20 30 c0 -6 3 -10 7 -12"
        stroke="#fff"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        opacity=".7"
      />
    </svg>
  )
}
function Ampulheta({ s }: Readonly<{ s: number }>) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" style={{ flex: 'none' }}>
      <path
        d="M6 3h12M6 21h12M7 3c0 5 10 7 10 9s-10 4-10 9M17 3c0 5-10 7-10 9s10 4 10 9"
        stroke="#3a1a9e"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M9 19.5c1-2 5-2 6 0z" fill="#ffc02e" />
    </svg>
  )
}

/** A geometria da linha do tempo (deitada no largo, em pé no celular), como `L()` do protótipo. */
type Geo = Readonly<{
  vert: boolean
  /** Em pé: o x da linha. Deitada: o y. */
  eixo: number
  a: number
  b: number
  iw: number
  nw: number
  tw: number
  th: number
  ny: number
  iy: number
}>

/** A linha do tempo: `n` toques em `slots` lugares, com os intervalos de `d` segundos. */
function LinhaDoTempo({
  g,
  n,
  slots,
  d,
  pisca,
  emPe,
}: Readonly<{ g: Geo; n: number; slots: number; d: number; pisca: boolean; emPe: boolean }>) {
  const p = (k: number) => (slots > 1 ? g.a + (k * (g.b - g.a)) / (slots - 1) : g.a)
  const W = emPe ? 366 : 1152
  const out: ReactNode[] = []
  for (let k = 0; k < n; k++) {
    const q = Math.round(p(k))
    out.push(
      <span
        key={`t${k}`}
        aria-hidden="true"
        className="fg-m3-chega"
        style={{
          ...(g.vert
            ? em(g.eixo - 20, q - 4, 40, 8)
            : em(q - g.tw / 2, g.eixo - g.th, g.tw, 2 * g.th)),
          borderRadius: 4,
          background: V3_COR.ilha,
          zIndex: 3,
        }}
      />,
      <span
        key={`n${k}`}
        aria-hidden="true"
        style={{
          ...(g.vert
            ? em(g.eixo - 24 - g.nw, q - 14, g.nw, 28)
            : em(q - g.nw / 2, g.eixo + g.ny, g.nw, 32)),
          ...I3_TEXTO,
          display: 'grid',
          placeItems: 'center',
          fontSize: emPe ? 16 : 28,
          color: V3_COR.funda,
          zIndex: 3,
        }}
      >
        {k + 1}
      </span>,
    )
    if (k > 0) {
      const m = Math.round((p(k - 1) + p(k)) / 2)
      out.push(
        <span
          key={`i${k}`}
          role="img"
          aria-label={d ? `Intervalo de ${d} segundos` : 'Intervalo'}
          className={cn(pisca && PISCA)}
          style={{
            ...(g.vert
              ? em(g.eixo + 22, m - 13, g.iw, emPe ? 26 : 40)
              : em(m - g.iw / 2, g.eixo - g.iy, g.iw, emPe ? 26 : 40)),
            ...I3_TEXTO,
            boxSizing: 'border-box',
            borderRadius: 10,
            background: V3_COR.creme,
            boxShadow: `0 0 0 2px ${V3_COR.laranja}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 3,
            fontSize: emPe ? 15 : 24,
            color: V3_COR.marrom,
            zIndex: 4,
          }}
        >
          <Ampulheta s={emPe ? 14 : 22} />
          {d ? `${d} s` : ''}
        </span>,
      )
    }
  }
  return (
    <>
      <svg
        aria-hidden="true"
        width={W}
        height={552}
        viewBox={`0 0 ${W} 552`}
        style={{ ...em(0, 0), pointerEvents: 'none', zIndex: 2 }}
      >
        <path
          d={g.vert ? `M${g.eixo} ${g.a} V${g.b}` : `M${g.a} ${g.eixo} H${g.b}`}
          stroke="#c0b2ee"
          strokeWidth={emPe ? 6 : 8}
          strokeLinecap="round"
          fill="none"
        />
      </svg>
      {out}
    </>
  )
}

export function ToquesGame(props: ExploradorGameProps<'toques'>) {
  const [medida, emPe] = useRetrato()
  if (props.config.stage === 'desenho') return <Tabela {...props} medida={medida} emPe={emPe} />
  return <SinoJogo {...props} medida={medida} emPe={emPe} />
}

type Mais = Readonly<{ medida: ReturnType<typeof useRetrato>[0]; emPe: boolean }>

/** R1 e o brinquedo do cartão: o sino e a linha do tempo. */
function SinoJogo({
  config,
  play,
  disabled: travado,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
  medida,
  emPe,
}: ExploradorGameProps<'toques'> & Mais) {
  const disabled = travado || mode === 'still'
  const toy = mode === 'toy'
  const decidir = onDecide ?? onPlay
  const N = config.toques
  const D = config.segundos
  const tempo = exploradorToquesTempo(config)
  const objeto = config.stage === 'objeto'
  const placaAberta = objeto && play.veredito === null

  const tocarSino = () => {
    if (placaAberta) {
      onSay(PRIMEIRO)
      return
    }
    if (play.n >= N) {
      onSay(`O sinal toca só ${N} vezes.`)
      return
    }
    const n = play.n + 1
    onPlay({ ...play, n })
    if (n < N) {
      onSay(
        n === 1
          ? 'Primeiro toque! Toque de novo.'
          : `${n} toques, ${n - 1} ${n === 2 ? 'intervalo' : 'intervalos'}.`,
      )
      return
    }
    if (!objeto) {
      onSay(
        `${N - 1} intervalos de ${D} segundos: ${tempo}!${toy ? ' Volte ao cartão e escolha.' : ''}`,
      )
      return
    }
    onSay(`${N} toques! Quanto tempo do primeiro ao último toque?`)
  }
  const escolher = (n: number) => {
    if (play.escolha === tempo) {
      onSay(`Agora escolha embaixo: por que não é ${N} vezes ${D}?`)
      return
    }
    decidir({ ...play, escolha: n })
  }
  const responder = (veredito: 'certo' | 'errado') => {
    if (veredito === 'certo') decidir({ ...play, veredito })
    else {
      onPlay({ ...play, veredito })
      onSay(`Então confira: toque o sino ${N} vezes.`)
    }
  }

  const g: Geo = emPe
    ? { vert: true, eixo: 218, a: 22, b: 298, iw: 72, nw: 36, tw: 0, th: 0, ny: 0, iy: 0 }
    : { vert: false, eixo: 298, a: 86, b: 1066, iw: 104, nw: 44, tw: 10, th: 30, ny: 36, iy: 80 }
  const cheio = objeto && play.n === N
  const info = objeto
    ? emPe
      ? `${D} s entre um toque e o próximo`
      : `${D} segundos entre um toque e o próximo.`
    : `Tempo: ${Math.max(0, play.n - 1) * D} segundos`
  const L = emPe
    ? {
        sino: { x: 8, y: 46, s: 120, pad: 14, r: 28 },
        perg: { x: 8, y: 314, w: 350, fs: 18 },
        cartas: { x: 8, y: 366, w: 80, h: 76, fs: 36, gap: 10 },
        placa: { x: 8, y: 314, w: 350 },
      }
    : {
        sino: { x: 46, y: 16, s: 170, pad: 18, r: 34 },
        perg: { x: 656, y: 20, w: 470, fs: 24 },
        cartas: { x: 656, y: 88, w: 112, h: 100, fs: 48, gap: 12 },
        placa: { x: 24, y: 400, w: 1104 },
      }
  return (
    <V3Palco medida={medida} emPe={emPe}>
      <LinhaDoTempo g={g} n={play.n} slots={N} d={D} pisca={marks.has('intervalos')} emPe={emPe} />
      <button
        type="button"
        aria-label="Sino: toque para o sinal tocar"
        disabled={disabled}
        onClick={tocarSino}
        className="border-0 transition active:translate-y-1"
        style={{
          ...em(L.sino.x, L.sino.y, L.sino.s, L.sino.s),
          padding: L.sino.pad,
          boxSizing: 'border-box',
          borderRadius: L.sino.r,
          background: '#fff',
          boxShadow: `0 0 0 3px ${V3_COR.linha}, 0 ${emPe ? 7 : 8}px 0 3px ${V3_COR.linha}`,
          cursor: disabled ? 'default' : 'pointer',
          zIndex: 5,
        }}
      >
        <Sino />
      </button>
      {emPe ? (
        <>
          <I3Texto tamanho={28} style={{ ...em(8, 178, 120), textAlign: 'center' }}>
            {play.n} de {N}
          </I3Texto>
          <I3Texto
            nunito
            tamanho={15}
            cor="#46536e"
            style={{ ...em(8, 212, 120), textAlign: 'center' }}
          >
            toques
          </I3Texto>
          <I3Texto
            nunito
            tamanho={15}
            style={{ ...em(2, 242, 136), textAlign: 'center', lineHeight: 1.25 }}
          >
            {info}
          </I3Texto>
        </>
      ) : (
        <>
          <I3Texto tamanho={38} style={em(246, 28)}>
            Toques: {play.n} de {N}
          </I3Texto>
          <I3Texto
            nunito
            tamanho={24}
            cor="#46536e"
            style={{ ...em(246, 86, 380), lineHeight: 1.25 }}
          >
            {info}
          </I3Texto>
        </>
      )}
      {cheio ? (
        <>
          <I3Texto
            nunito
            tamanho={L.perg.fs}
            style={{
              ...em(L.perg.x, L.perg.y, L.perg.w),
              lineHeight: 1.25,
              ...(emPe ? { textAlign: 'center' as const } : {}),
            }}
          >
            Quanto tempo do primeiro ao último toque?
          </I3Texto>
          {config.cartas ? (
            <div style={{ ...em(L.cartas.x, L.cartas.y), zIndex: 30 }}>
              <I3Cartas
                options={config.cartas}
                value={play.escolha}
                marks={marks}
                disabled={disabled}
                label="Quanto tempo do primeiro ao último toque?"
                onPick={escolher}
                w={L.cartas.w}
                h={L.cartas.h}
                fonte={L.cartas.fs}
                gap={L.cartas.gap}
              />
            </div>
          ) : null}
        </>
      ) : null}
      {placaAberta && config.placa ? (
        <V3Camada x={L.placa.x} y={L.placa.y} w={L.placa.w} z={35}>
          <PlacaConferir placa={config.placa} disabled={disabled} onResponder={responder} />
        </V3Camada>
      ) : null}
      {objeto ? (
        <V3Porque
          porque={config.porque}
          escolha={play.porque}
          marks={marks}
          emPe={emPe}
          disabled={disabled}
          onEscolher={(i) => decidir({ ...play, porque: i })}
        />
      ) : null}
    </V3Palco>
  )
}

/** R2: a tabela “Toques | Intervalos”, o caso longe e o problema dos 8 toques. */
function Tabela({
  config,
  play,
  disabled: travado,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
  medida,
  emPe,
}: ExploradorGameProps<'toques'> & Mais) {
  const [atual, setAtual] = useState<number | null>(null)
  const disabled = travado || mode === 'still'
  const decidir = onDecide ?? onPlay
  const linhas = config.linhas ?? []
  const longe = config.longe ?? 100
  const cheia = linhas.every((_, k) => play.vistas.includes(k))
  const etapa = !cheia ? 1 : play.longe === longe - 1 ? 3 : 2
  const N = config.toques
  const D = config.segundos

  const tocarLinha = (k: number) => {
    const n = linhas[k] ?? 0
    setAtual(k)
    if (etapa > 1) {
      onSay(`${n} toques, ${n - 1} intervalos. Agora escolha nas cartas.`)
      return
    }
    const vistas = play.vistas.includes(k) ? play.vistas : [...play.vistas, k]
    const fim = linhas.every((_, i) => vistas.includes(i))
    onPlay({ ...play, vistas })
    onSay(
      `${n} toques, ${n - 1} ${n === 2 ? 'intervalo.' : 'intervalos.'}${fim ? ` E com ${longe} toques, quantos intervalos?` : ''}`,
    )
  }
  const escolherLonge = (n: number) => {
    if (n === longe - 1) {
      setAtual(null)
      onPlay({ ...play, longe: n, escolha: null })
      onSay(
        `Sempre um a menos: ${longe - 1}! Um sinal toca ${N} vezes, de ${D} em ${D} segundos. Quanto tempo?`,
      )
      return
    }
    decidir({ ...play, longe: n, escolha: null })
  }
  const escolherTempo = (n: number) => {
    setAtual(null)
    decidir({ ...play, escolha: n })
  }

  const T = emPe
    ? { x: 8, y: 8, w: 180, hh: 40, c1: 70, fsh: 15, fs: 26, ry: 54, rh: 60, gy: 66 }
    : { x: 46, y: 24, w: 360, hh: 54, c1: 150, fsh: 24, fs: 38, ry: 86, rh: 64, gy: 72 }
  const oito = etapa === 3 && play.escolha !== null
  let linhaDoTempo: ReactNode = null
  if (oito) {
    const g: Geo = emPe
      ? { vert: true, eixo: 288, a: 26, b: 296, iw: 52, nw: 36, tw: 0, th: 0, ny: 0, iy: 0 }
      : { vert: false, eixo: 228, a: 476, b: 1086, iw: 80, nw: 40, tw: 8, th: 18, ny: 22, iy: 58 }
    linhaDoTempo = (
      <LinhaDoTempo g={g} n={N} slots={N} d={D} pisca={marks.has('intervalos')} emPe={emPe} />
    )
  } else if (atual !== null) {
    const n = linhas[atual] ?? 0
    const g: Geo = emPe
      ? { vert: true, eixo: 288, a: 26, b: 296, iw: 52, nw: 36, tw: 0, th: 0, ny: 0, iy: 0 }
      : {
          vert: false,
          eixo: T.ry + atual * T.gy + T.rh / 2,
          a: 476,
          b: 1086,
          iw: 80,
          nw: 40,
          tw: 8,
          th: 18,
          ny: 22,
          iy: 58,
        }
    linhaDoTempo = <LinhaDoTempo g={g} n={n} slots={n} d={0} pisca={false} emPe={emPe} />
  }
  const piscaColuna = marks.has('coluna')
  const perg =
    etapa === 2
      ? `E com ${longe} toques, quantos intervalos?`
      : etapa === 3
        ? `Um sinal toca ${N} vezes, de ${D} em ${D} segundos. Quanto tempo?`
        : ''
  const cartas = etapa === 2 ? config.cartasLonge : etapa === 3 ? config.cartas : undefined
  return (
    <V3Palco medida={medida} emPe={emPe}>
      {linhaDoTempo}
      <div
        aria-hidden="true"
        style={{
          ...em(T.x, T.y, T.w, T.hh),
          display: 'flex',
          borderRadius: '14px 14px 0 0',
          background: V3_COR.ilha,
          color: '#fff',
          fontFamily: 'var(--font-nunito, Nunito), sans-serif',
          fontWeight: 900,
          fontSize: T.fsh,
        }}
      >
        <span style={{ width: T.c1, display: 'grid', placeItems: 'center' }}>Toques</span>
        <span
          style={{
            flex: 1,
            display: 'grid',
            placeItems: 'center',
            boxShadow: 'inset 3px 0 0 #fff',
          }}
        >
          Intervalos
        </span>
      </div>
      {linhas.map((n, k) => {
        const vista = play.vistas.includes(k)
        const at = atual === k && !oito
        return (
          <button
            key={n}
            type="button"
            aria-label={`${n} toques${vista ? `: ${n - 1} intervalos` : ''}`}
            disabled={disabled}
            onClick={() => tocarLinha(k)}
            className="flex border-0 p-0"
            style={{
              ...em(T.x, T.ry + k * T.gy, T.w, T.rh),
              ...I3_TEXTO,
              borderRadius: 12,
              background: at ? V3_COR.creme : '#fff',
              boxShadow: at
                ? '0 0 0 4px #ffc02e, 0 5px 0 4px #b98100'
                : `0 0 0 3px ${V3_COR.lilasClaro}, 0 5px 0 3px ${V3_COR.lilasClaro}`,
              fontSize: T.fs,
              color: V3_COR.funda,
              cursor: disabled ? 'default' : 'pointer',
            }}
          >
            <span style={{ width: T.c1, height: '100%', display: 'grid', placeItems: 'center' }}>
              {n}
            </span>
            <span
              className={cn(piscaColuna && vista && PISCA)}
              style={{
                flex: 1,
                height: '100%',
                display: 'grid',
                placeItems: 'center',
                boxShadow: `inset 3px 0 0 ${V3_COR.lilasClaro}`,
                color: vista ? V3_COR.ilha : '#9aa6ba',
              }}
            >
              {vista ? n - 1 : '?'}
            </span>
          </button>
        )
      })}
      {perg ? (
        <I3Texto
          nunito
          tamanho={emPe ? 18 : 24}
          style={{
            ...(emPe ? { ...em(8, 320, 350), textAlign: 'center' as const } : em(46, 388, 400)),
            lineHeight: 1.25,
          }}
        >
          {perg}
        </I3Texto>
      ) : null}
      {cartas ? (
        <div style={{ ...(emPe ? em(8, 372) : em(476, 394)), zIndex: 30 }}>
          <I3Cartas
            key={etapa}
            options={cartas}
            value={etapa === 2 ? play.longe : play.escolha}
            marks={marks}
            disabled={disabled}
            label={perg}
            onPick={etapa === 2 ? escolherLonge : escolherTempo}
            w={emPe ? 80 : 130}
            h={emPe ? 76 : 100}
            fonte={emPe ? 36 : 50}
            gap={emPe ? 10 : 16}
          />
        </div>
      ) : null}
    </V3Palco>
  )
}

/** O cartão: o sino e a linha do tempo com as marcas, sem os números. */
export function figuraToques(config: Config): ReactNode {
  if (!config.card) return null
  const N = config.toques
  const D = config.segundos
  const desenho = (cel: boolean) => {
    const [bx, by, bs, a, b, y, tk, lab] = cel
      ? ([16, 112, 90, 136, 322, 172, 16, 15] as const)
      : ([80, 104, 130, 300, 1000, 180, 24, 22] as const)
    const st = (b - a) / (N - 1)
    const m0 = a + st / 2
    const linhas = cel
      ? [
          `Um sinal toca ${N} vezes, com ${D} segundos`,
          'entre um toque e o próximo. Quanto',
          'tempo passa do primeiro ao último',
          'toque?',
        ]
      : [
          `Um sinal toca ${N} vezes, com ${D} segundos entre um toque e o próximo.`,
          'Quanto tempo passa do primeiro ao último toque?',
        ]
    return (
      <>
        {linhas.map((l, i) => (
          <text
            key={l}
            x={cel ? 171 : 552}
            y={cel ? 20 + i * 19 : 38 + i * 36}
            textAnchor="middle"
            style={{
              fontFamily: 'var(--font-nunito, Nunito), sans-serif',
              fontWeight: 900,
              fontSize: cel ? 15 : 26,
              fill: (cel ? i >= 2 : i === 1) ? '#3a1a9e' : '#0f1a33',
            }}
          >
            {l}
          </text>
        ))}
        <svg x={bx} y={by} width={bs} height={bs} viewBox="0 0 64 64">
          <Sino />
        </svg>
        <path
          d={`M${a} ${y} H${b}`}
          stroke="#c0b2ee"
          strokeWidth={cel ? 6 : 8}
          strokeLinecap="round"
        />
        {Array.from({ length: N }, (_, k) => (
          <rect
            // biome-ignore lint/suspicious/noArrayIndexKey: as marcas são fixas
            key={k}
            x={a + k * st - 4}
            y={y - tk}
            width="8"
            height={2 * tk}
            rx="4"
            fill="#6d3bf5"
          />
        ))}
        <rect
          x={m0 - 30}
          y={y - tk - 40}
          width="60"
          height="30"
          rx="10"
          fill="#fff3c4"
          stroke="#e8a317"
          strokeWidth="2"
        />
        <text
          x={m0}
          y={y - tk - 18}
          textAnchor="middle"
          style={{ ...I3_TEXTO, fontSize: lab, fill: '#7a5200' }}
        >
          {D} s
        </text>
      </>
    )
  }
  return (
    <I3Figura
      label={`Um sinal toca ${N} vezes, com ${D} segundos entre um toque e o próximo. Quanto tempo passa do primeiro ao último toque? Desenho: o sino e uma linha do tempo com ${N} marcas.`}
      largo={desenho(false)}
      retrato={desenho(true)}
    />
  )
}
