'use client'

import {
  type AulaExpMoldura,
  type AulaExpSimbolo,
  aulaExpTabelaCasa,
  aulaExpTabelaProibida,
  aulaExpTabelaTotal,
} from '@sistemazero/core/activity-games/explorador/x2'
import type { ReactNode } from 'react'
import { BALOO, COR, em, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import {
  useX2Treme,
  X2_APARECE,
  X2_ESTRELA,
  X2_NUNITO,
  X2_PISCA,
  X2_TREME,
  X2_VERDE,
  X2Area,
  X2Cartas,
} from './x2-comum'

/**
 * Aula 7 · A tabela das combinações (protótipo `E07-Tabela`). Uma linha por símbolo (estrela,
 * lua, coração, gota, raio), uma coluna por moldura (círculo, quadrado, triângulo, losango).
 * Tocar numa casa desenha o símbolo na moldura; tocar no símbolo da linha faz a linha toda
 * (“testo cada moldura”). A casa já feita e a proibida (X e cadeado) tremem e o Zappy diz o
 * porquê. Ao lado, o último par feito, grande. Com a tabela cheia, “quantos pares?” nas cartas.
 */

const T = X2_VERDE

/** Os símbolos (viewBox 0 0 24 24): desenho, preenchimento e contorno. */
const SIMBOLO: Readonly<Record<AulaExpSimbolo, readonly [string, string, string]>> = {
  estrela: [X2_ESTRELA, '#ffc02e', '#b98100'],
  lua: ['M15 2.5a9.5 9.5 0 1 0 6.5 15.5A7.8 7.8 0 0 1 15 2.5z', '#7b5cf0', '#4b22c9'],
  coracao: [
    'M12 21s-8.5-5.3-8.5-11.2A4.6 4.6 0 0 1 12 7.3a4.6 4.6 0 0 1 8.5 2.5C20.5 15.7 12 21 12 21z',
    '#f0525f',
    '#a8222e',
  ],
  gota: ['M12 2.5s-7 8-7 12.7a7 7 0 0 0 14 0C19 10.5 12 2.5 12 2.5z', '#2a9fd8', '#14628a'],
  raio: ['M13.8 2L4.5 13.6h6.2L8.8 22l10.7-12.6h-6.3z', '#e8701a', '#9a4508'],
}
const NOME_SIMBOLO: Readonly<Record<AulaExpSimbolo, string>> = {
  estrela: 'estrela',
  lua: 'lua',
  coracao: 'coração',
  gota: 'gota',
  raio: 'raio',
}
const NOME_MOLDURA: Readonly<Record<AulaExpMoldura, string>> = {
  circulo: 'círculo',
  quadrado: 'quadrado',
  triangulo: 'triângulo',
  losango: 'losango',
}
/** O centro e o tamanho do símbolo dentro de cada moldura (viewBox 0 0 60 60). */
const DENTRO: Readonly<Record<AulaExpMoldura, readonly [number, number, number]>> = {
  circulo: [30, 30, 31],
  quadrado: [30, 30, 33],
  triangulo: [30, 37, 23],
  losango: [30, 30, 26],
}
const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

function Moldura({ m, cor, w }: Readonly<{ m: AulaExpMoldura; cor: string; w: number }>) {
  if (m === 'circulo')
    return <circle cx="30" cy="30" r="25" fill="#fff" stroke={cor} strokeWidth={w} />
  if (m === 'quadrado')
    return (
      <rect x="6" y="6" width="48" height="48" rx="5" fill="#fff" stroke={cor} strokeWidth={w} />
    )
  if (m === 'triangulo')
    return (
      <path d="M30 4 L56 53 H4 Z" fill="#fff" stroke={cor} strokeWidth={w} strokeLinejoin="round" />
    )
  return (
    <path
      d="M30 3 L57 30 L30 57 L3 30 Z"
      fill="#fff"
      stroke={cor}
      strokeWidth={w}
      strokeLinejoin="round"
    />
  )
}
function Simbolo({
  s,
  cx,
  cy,
  size,
}: Readonly<{ s: AulaExpSimbolo; cx: number; cy: number; size: number }>) {
  const [d, fill, stroke] = SIMBOLO[s]
  return (
    <g transform={`translate(${cx - size / 2} ${cy - size / 2}) scale(${size / 24})`}>
      <path d={d} fill={fill} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
    </g>
  )
}
/** O par: o símbolo dentro da moldura (viewBox 0 0 60 60). */
function Par({ s, m }: Readonly<{ s: AulaExpSimbolo; m: AulaExpMoldura }>): ReactNode {
  const [cx, cy, size] = DENTRO[m]
  return (
    <>
      <Moldura m={m} cor={T.deep} w={4} />
      <Simbolo s={s} cx={cx} cy={cy} size={size} />
    </>
  )
}

export function TabelaGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_tabela'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const { simbolos, molduras } = config
  const total = aulaExpTabelaTotal(config)
  const proibida = aulaExpTabelaProibida(config)
  const cheia = play.casas.length >= total
  const passou = disabled && play.resposta === total
  const [treme, tremer] = useX2Treme()
  // As medidas do protótipo: 3 molduras em casas largas; 4, em casas mais estreitas.
  const [ref, retrato] = useRetrato()
  const g = retrato
    ? {
        x0: 12,
        top: 10,
        sw: 80,
        hh: 54,
        gap: 9,
        cw: molduras.length === 3 ? 116 : 85,
        ch: 78,
      }
    : {
        x0: 32,
        top: 16,
        cw: molduras.length <= 3 ? 150 : 108,
        ch: simbolos.length >= 5 ? 78 : 96,
        sw: 112,
        hh: 66,
        gap: 8,
      }
  const casaX = (j: number) => g.x0 + g.sw + g.gap + j * (g.cw + g.gap)
  const casaY = (i: number) => g.top + g.hh + g.gap + i * (g.ch + g.gap)
  const feita = (casa: number) => play.casas.includes(casa)
  const ultima = play.casas.at(-1)
  const ultimoPar =
    ultima === undefined
      ? null
      : {
          s: simbolos[Math.floor(ultima / molduras.length)] ?? 'estrela',
          m: molduras[ultima % molduras.length] ?? 'circulo',
        }
  const falaCheia = config.proibido
    ? 'Pronto, só o proibido ficou fora. Quantos pares podem ser feitos?'
    : 'A tabela está cheia. Quantos pares diferentes?'

  function marcar(novas: readonly number[], fala: string) {
    const casas = [...play.casas, ...novas]
    onPlay({ ...play, casas })
    onSay(casas.length >= total ? falaCheia : fala)
  }
  function tocaCasa(i: number, j: number) {
    if (parado) return
    const casa = aulaExpTabelaCasa(config, i, j)
    if (casa === proibida) {
      tremer(`casa-${casa}`)
      onSay('Esse par é proibido.')
      return
    }
    if (feita(casa)) {
      tremer(`casa-${casa}`)
      onSay('Esse par já está na tabela.')
      return
    }
    const s = simbolos[i] ?? 'estrela'
    const m = molduras[j] ?? 'circulo'
    marcar([casa], `${maiuscula(NOME_SIMBOLO[s])} no ${NOME_MOLDURA[m]}.`)
  }
  function tocaLinha(i: number) {
    if (parado) return
    const falta = molduras
      .map((_, j) => aulaExpTabelaCasa(config, i, j))
      .filter((casa) => casa !== proibida && !feita(casa))
    if (!falta.length) {
      tremer(`linha-${i}`)
      onSay('Essa linha já está completa.')
      return
    }
    const s = simbolos[i] ?? 'estrela'
    marcar(falta, `${maiuscula(NOME_SIMBOLO[s])} com cada moldura. Agora outro símbolo.`)
  }

  const pz = Math.min(g.ch - 14, 66)
  return (
    <div ref={ref} className="w-full min-w-0">
      <X2Area
        tema={T}
        label="A tabela dos pares"
        largura={retrato ? 540 : undefined}
        altura={retrato ? casaY(simbolos.length) + 126 : undefined}
      >
        {molduras.map((m, j) => (
          <div
            key={m}
            role="img"
            aria-label={`Moldura ${NOME_MOLDURA[m]}`}
            className="grid place-items-center"
            style={{
              ...em(casaX(j), g.top, g.cw, g.hh),
              borderRadius: '18px 18px 8px 8px',
              background: T.light,
            }}
          >
            <svg width="50" height="50" viewBox="0 0 60 60" aria-hidden="true">
              <Moldura m={m} cor={T.deep} w={5} />
            </svg>
          </div>
        ))}
        {simbolos.map((s, i) => {
          const linhaCheia = molduras.every((_, j) => {
            const casa = aulaExpTabelaCasa(config, i, j)
            return casa === proibida || feita(casa)
          })
          const [d, fill, stroke] = SIMBOLO[s]
          const icone = Math.min(60, g.ch - 14)
          return (
            <div key={s}>
              <button
                type="button"
                aria-label={`Símbolo ${NOME_SIMBOLO[s]}: fazer a linha toda`}
                disabled={parado}
                onClick={() => tocaLinha(i)}
                className="grid place-items-center border-0 p-0 active:translate-y-1"
                style={{
                  ...em(g.x0, casaY(i), g.sw, g.ch),
                  borderRadius: '18px 8px 8px 18px',
                  background: linhaCheia ? '#d9efe4' : '#fff',
                  boxShadow: `0 0 0 3px ${T.edge}, 0 5px 0 3px ${T.edge}`,
                  zIndex: 5,
                  animation: treme === `linha-${i}` ? X2_TREME : undefined,
                }}
              >
                <svg width={icone} height={icone} viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d={d}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              {molduras.map((m, j) => {
                const casa = aulaExpTabelaCasa(config, i, j)
                const on = feita(casa)
                const ehUltima = casa === ultima
                const vedada = casa === proibida
                const pisca = vedada && marks.has('proibido')
                const style = {
                  ...em(casaX(j), casaY(i), g.cw, g.ch),
                  borderRadius: 12,
                  zIndex: 4,
                  animation: treme === `casa-${casa}` ? X2_TREME : pisca ? X2_PISCA : undefined,
                }
                if (vedada)
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-label={`Par proibido: ${NOME_SIMBOLO[s]} no ${NOME_MOLDURA[m]}`}
                      disabled={parado}
                      onClick={() => tocaCasa(i, j)}
                      className="grid place-items-center border-0 p-0"
                      style={{
                        ...style,
                        background: COR.vermelhoClaro,
                        boxShadow: '0 0 0 3px #e9a39d',
                      }}
                    >
                      <svg
                        width={g.cw - 8}
                        height={g.ch - 8}
                        viewBox={`0 0 ${g.cw - 8} ${g.ch - 8}`}
                        aria-hidden="true"
                      >
                        <g
                          opacity=".45"
                          transform={`translate(${(g.cw - 8 - pz) / 2} ${(g.ch - 8 - pz) / 2}) scale(${pz / 60})`}
                        >
                          <Par s={s} m={m} />
                        </g>
                        <path
                          d={`M14 12 L${g.cw - 22} ${g.ch - 20} M${g.cw - 22} 12 L14 ${g.ch - 20}`}
                          stroke={COR.vermelho}
                          strokeWidth="8"
                          strokeLinecap="round"
                        />
                        <g transform={`translate(${g.cw - 40} ${g.ch - 42})`}>
                          <rect
                            x="2"
                            y="12"
                            width="26"
                            height="20"
                            rx="4"
                            fill="#ffc02e"
                            stroke={COR.tinta}
                            strokeWidth="2.5"
                          />
                          <path
                            d="M8 12 V8 a7 7 0 0 1 14 0 V12"
                            stroke={COR.tinta}
                            strokeWidth="3"
                            fill="none"
                          />
                        </g>
                      </svg>
                    </button>
                  )
                return (
                  <button
                    key={m}
                    type="button"
                    aria-label={`${NOME_SIMBOLO[s]} no ${NOME_MOLDURA[m]}`}
                    aria-pressed={on}
                    disabled={parado}
                    onClick={() => tocaCasa(i, j)}
                    className="grid place-items-center border-0 p-0"
                    style={{
                      ...style,
                      background: on ? '#f2faf6' : '#fff',
                      boxShadow: ehUltima
                        ? '0 0 0 4px #ffc02e'
                        : on
                          ? '0 0 0 3px #9cd1b5'
                          : 'inset 0 0 0 3px #d6deea',
                    }}
                  >
                    {on ? (
                      <svg
                        width={pz}
                        height={pz}
                        viewBox="0 0 60 60"
                        aria-hidden="true"
                        style={{ animation: X2_APARECE }}
                      >
                        <Par s={s} m={m} />
                      </svg>
                    ) : null}
                  </button>
                )
              })}
            </div>
          )
        })}
        {marks.has('contas')
          ? simbolos.map((s, i) => {
              const n = molduras.filter(
                (_, j) => aulaExpTabelaCasa(config, i, j) !== proibida,
              ).length
              return (
                <span
                  key={s}
                  aria-hidden="true"
                  className="grid place-items-center rounded-full"
                  style={{
                    ...BALOO,
                    ...em(
                      casaX(molduras.length) + (retrato ? 0 : 4),
                      casaY(i) + (g.ch - 48) / 2,
                      48,
                      48,
                    ),
                    background: '#ffc02e',
                    color: COR.tinta,
                    fontSize: 28,
                    zIndex: 6,
                    animation: `x2-pulsa .6s ease-in-out ${(i * 0.25).toFixed(2)}s 2`,
                  }}
                >
                  {n}
                </span>
              )
            })
          : null}
        <div
          className="flex items-center justify-center"
          style={{
            flexDirection: retrato ? 'row' : 'column',
            ...(retrato ? em(12, casaY(simbolos.length) + 4, 516, 106) : em(696, 20, 420, 250)),
            display: retrato && cheia ? 'none' : 'flex',
            gap: 6,
            borderRadius: 28,
            background: '#fff',
            boxShadow: `0 0 0 3px ${T.edge}`,
          }}
        >
          <span style={{ ...X2_NUNITO, fontSize: retrato ? 26 : 24, color: T.deep }}>
            {ultimoPar
              ? `${maiuscula(NOME_SIMBOLO[ultimoPar.s])} no ${NOME_MOLDURA[ultimoPar.m]}`
              : 'Toque em um símbolo'}
          </span>
          {ultimoPar ? (
            <svg
              width={retrato ? 90 : 170}
              height={retrato ? 90 : 170}
              viewBox="0 0 60 60"
              aria-hidden="true"
            >
              <Par s={ultimoPar.s} m={ultimoPar.m} />
            </svg>
          ) : null}
        </div>
        {cheia ? (
          <>
            <span
              aria-hidden="true"
              style={{
                ...BALOO,
                ...(retrato ? em(8, casaY(simbolos.length) + 18, 154) : em(696, 296, 420)),
                lineHeight: 1.15,
                textAlign: 'center',
                fontSize: 28,
                color: T.deep,
              }}
            >
              Quantos pares?
            </span>
            <X2Cartas
              opcoes={config.cartas}
              escolha={play.resposta}
              marks={marks}
              certa={passou}
              disabled={parado}
              onPick={(resposta) => decide({ ...play, resposta })}
              tema={T}
              largura={retrato ? 104 : 130}
              altura={retrato ? 90 : 110}
              style={
                retrato ? { left: 174, top: casaY(simbolos.length) + 10 } : { left: 698, top: 350 }
              }
            />
          </>
        ) : null}
      </X2Area>
    </div>
  )
}
