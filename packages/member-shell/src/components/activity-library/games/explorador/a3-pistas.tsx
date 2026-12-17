'use client'

import {
  PISTAS_NOME_FORMA,
  type PistasForma,
  type PistasPista,
  pistasCombina,
  pistasFala,
  pistasLados,
} from '@sistemazero/core/activity-games/explorador/a3'
import { useEffect, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { ANEL, AreaAula, CORES, pos, ROXO, TREME } from './a3-comum'
import { BALOO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * A10 · O que as pistas deixam escolher (protótipo `A10-Pistas`). As placas de pista (desenhadas;
 * tocar faz o Zappy ler) e as peças. Tocar numa peça confere. A errada treme (`peca-*`); cada
 * placa fica verde se a peça combina com ela e vermelha se não (`pista-i-sim/nao`); com `contar`,
 * os lados da peça acendem numerados (quatro do quadrado). A certa conta os três lados.
 * Com a pista da caixa, as peças de dentro ficam na caixa aberta e as de fora, ao lado.
 */
const FORMA: Readonly<
  Record<PistasForma, Readonly<{ corpo: string; lados: readonly (readonly number[])[] }>>
> = {
  triangulo: {
    corpo: 'M50 10L92 86H8Z',
    lados: [
      [50, 10, 92, 86],
      [92, 86, 8, 86],
      [8, 86, 50, 10],
    ],
  },
  quadrado: {
    corpo: 'M14 14H86V86H14Z',
    lados: [
      [14, 14, 86, 14],
      [86, 14, 86, 86],
      [86, 86, 14, 86],
      [14, 86, 14, 14],
    ],
  },
  circulo: { corpo: 'M10 50a40 40 0 1 0 80 0a40 40 0 1 0-80 0z', lados: [] },
}
const COR: Readonly<Record<PistasForma, readonly [string, string]>> = {
  triangulo: ['#ff8a3d', '#c95f17'],
  quadrado: ['#1b5cf3', '#1343b8'],
  circulo: ['#f368a6', '#c8246f'],
}

function DesenhoPista({ pista }: Readonly<{ pista: PistasPista }>) {
  if (pista === 'tres_lados')
    return (
      <path
        d="M30 22L24 78M52 22L46 78M74 22L68 78"
        stroke={ROXO.deep}
        strokeWidth="10"
        strokeLinecap="round"
        fill="none"
      />
    )
  return (
    <>
      <path
        d="M14 44L26 34H74L86 44"
        stroke="#8a5a2b"
        strokeWidth="5"
        fill="none"
        strokeLinejoin="round"
      />
      <path
        d="M20 44H80V86H20Z"
        fill="#e8c48f"
        stroke="#8a5a2b"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <circle cx="50" cy="62" r="11" fill={ROXO.main} />
      <path
        d="M50 4v20M42 16l8 9 8-9"
        stroke={ROXO.main}
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  )
}

export function PistasView({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: ExploradorGameProps<'aula_pistas'>) {
  const caixa = config.pistas.includes('dentro')
  const escolhida = config.pecas.find((peca) => peca.id === play.escolha) ?? null
  const combinaTodas = (peca: (typeof config.pecas)[number]) =>
    config.pistas.every((pista) => pistasCombina(pista, peca))

  // Os lados acendem um a um (a certa, ou a errada que o Zappy manda contar).
  const contarId =
    escolhida &&
    pistasLados(escolhida.forma) > 0 &&
    (marks.has('contar') || combinaTodas(escolhida))
      ? escolhida.id
      : null
  const contarLados = escolhida ? pistasLados(escolhida.forma) : 0
  const [conta, setConta] = useState<Readonly<{ id: string; n: number }> | null>(null)
  useEffect(() => {
    setConta(null)
    if (!contarId) return
    const timers = Array.from({ length: contarLados }, (_, i) =>
      setTimeout(() => setConta({ id: contarId, n: i + 1 }), 350 + (i + 1) * 450),
    )
    return () => timers.forEach(clearTimeout)
  }, [contarId, contarLados])

  // As placas: uma no meio, ou duas lado a lado.
  const placas = config.pistas.map((pista, i) => {
    const [x, w] = config.pistas.length === 1 ? [440, 320] : [290 + i * 330, 290]
    const estado = escolhida ? (pistasCombina(pista, escolhida) ? 'verde' : 'vermelho') : 'neutro'
    return { pista, x, w, estado, treme: marks.has(`pista-${i}-nao`) }
  })

  // As peças: em fila (sem caixa) ou dentro da caixa e fora dela.
  let dentro = 0
  let fora = 0
  const pecas = config.pecas.map((peca, i) => {
    if (!caixa) {
      const n = config.pecas.length
      const w = n <= 3 ? 230 : 180
      const gap = (1080 - n * w) / Math.max(1, n - 1)
      return { peca, x: 60 + i * (w + Math.min(gap, 100)) + (n <= 3 ? 95 : 0), y: 318, w }
    }
    if (peca.dentro) return { peca, x: 150 + dentro++ * 224, y: 448, w: 164 }
    return { peca, x: 700 + fora++ * 230, y: 448, w: 164 }
  })

  return (
    <AreaAula label="As pistas e as peças">
      {placas.map(({ pista, x, w, estado, treme }) => (
        <button
          key={pista}
          type="button"
          aria-label={pistasFala(pista)}
          disabled={disabled}
          onClick={() => onSay(pistasFala(pista))}
          className={cn(treme && 'fg-wrong')}
          style={{
            ...pos(x, 128, w, 124),
            border: 0,
            padding: 0,
            borderRadius: 26,
            cursor: 'pointer',
            zIndex: 8,
            background:
              estado === 'verde'
                ? CORES.verdeClaro
                : estado === 'vermelho'
                  ? CORES.vermelhoClaro
                  : '#fff',
            boxShadow:
              estado === 'verde'
                ? ANEL.certo
                : estado === 'vermelho'
                  ? ANEL.errado
                  : `0 0 0 4px ${ROXO.edge}, 0 8px 0 4px #a28fe6`,
            animation: treme ? TREME : undefined,
          }}
        >
          <svg
            width="100"
            height="100"
            viewBox="0 0 100 100"
            aria-hidden="true"
            style={{ position: 'absolute', left: '50%', top: 12, marginLeft: -50 }}
          >
            <DesenhoPista pista={pista} />
          </svg>
          <svg
            width="30"
            height="30"
            viewBox="0 0 24 24"
            aria-hidden="true"
            style={{ position: 'absolute', right: 10, bottom: 8 }}
          >
            <path d="M4 9h4l5-4v14l-5-4H4z" fill={ROXO.main} />
            <path
              d="M16 8.5c1.6 2 1.6 5 0 7"
              stroke={ROXO.main}
              strokeWidth="2.2"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
          {estado !== 'neutro' ? (
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: -12,
                top: -12,
                width: 44,
                height: 44,
                borderRadius: '50%',
                background: estado === 'verde' ? CORES.verde : CORES.vermelho,
                display: 'grid',
                placeItems: 'center',
                boxShadow: '0 3px 0 rgba(15,26,51,.25)',
              }}
            >
              <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d={estado === 'verde' ? 'M5 12l5 5 9-10' : 'M6 6l12 12M18 6L6 18'}
                  stroke="#fff"
                  strokeWidth="3.6"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          ) : null}
        </button>
      ))}
      {caixa ? (
        <>
          <svg
            width="560"
            height="300"
            viewBox="0 0 560 300"
            aria-hidden="true"
            style={{ ...pos(70, 340), zIndex: 6 }}
          >
            <path
              d="M40 70L0 14L120 40Z"
              fill="#d9a865"
              stroke="#8a5a2b"
              strokeWidth="6"
              strokeLinejoin="round"
            />
            <path
              d="M520 70L560 14L440 40Z"
              fill="#d9a865"
              stroke="#8a5a2b"
              strokeWidth="6"
              strokeLinejoin="round"
            />
            <path
              d="M40 70H520V284H40Z"
              fill="#fbf1df"
              stroke="#8a5a2b"
              strokeWidth="8"
              strokeLinejoin="round"
            />
            <path
              d="M40 70L120 40H440L520 70"
              fill="#e8c48f"
              stroke="#8a5a2b"
              strokeWidth="6"
              strokeLinejoin="round"
            />
            <path d="M40 252H520" stroke="#e8c48f" strokeWidth="6" />
          </svg>
          <div
            aria-hidden="true"
            style={{
              ...pos(640, 618, 500, 8),
              borderRadius: 4,
              background: ROXO.bg,
              zIndex: 5,
            }}
          />
        </>
      ) : null}
      {pecas.map(({ peca, x, y, w }) => {
        const forma = FORMA[peca.forma]
        const [cor, borda] = COR[peca.forma]
        const errada = marks.has(`peca-${peca.id}`)
        const certa = play.escolha === peca.id && !errada && combinaTodas(peca)
        const n = conta?.id === peca.id ? conta.n : 0
        const nome = `${PISTAS_NOME_FORMA[peca.forma]}${
          caixa ? (peca.dentro ? ', dentro da caixa' : ', fora da caixa') : ''
        }`
        return (
          <button
            key={peca.id}
            type="button"
            aria-label={nome}
            aria-pressed={play.escolha === peca.id}
            disabled={disabled}
            onClick={() => onPlay({ ...play, escolha: peca.id })}
            className={cn(errada && 'fg-wrong')}
            style={{
              ...pos(x, y, w, w),
              border: 0,
              padding: 0,
              borderRadius: 30,
              cursor: 'pointer',
              zIndex: 12,
              background: certa
                ? CORES.verdeClaro
                : errada
                  ? CORES.vermelhoClaro
                  : caixa
                    ? 'transparent'
                    : '#fff',
              boxShadow: certa ? ANEL.certo : errada ? ANEL.errado : caixa ? 'none' : ANEL.neutro,
              animation: errada ? TREME : undefined,
            }}
          >
            <svg
              viewBox="0 0 100 100"
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '8%',
                top: '8%',
                width: '84%',
                height: '84%',
                overflow: 'visible',
              }}
            >
              <path
                d={forma.corpo}
                fill={cor}
                stroke={peca.forma === 'circulo' ? (errada ? CORES.vermelho : borda) : 'none'}
                strokeWidth={peca.forma === 'circulo' ? (errada ? 10 : 5) : 0}
                strokeLinejoin="round"
              />
              {forma.lados.map(([a = 0, b = 0, c = 0, d = 0], i) => (
                <path
                  // biome-ignore lint/suspicious/noArrayIndexKey: os lados da forma são fixos
                  key={i}
                  d={`M${a} ${b}L${c} ${d}`}
                  stroke={i < n ? CORES.laranja : borda}
                  strokeWidth={i < n ? 11 : 5}
                  strokeLinecap="round"
                  fill="none"
                />
              ))}
            </svg>
            {forma.lados.slice(0, n).map(([a = 0, b = 0, c = 0, d = 0], i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: os lados da forma são fixos
                key={i}
                aria-hidden="true"
                className="fg-pop"
                style={{
                  position: 'absolute',
                  left: `${8 + 0.42 * (a + c)}%`,
                  top: `${8 + 0.42 * (b + d)}%`,
                  width: 36,
                  height: 36,
                  margin: '-18px 0 0 -18px',
                  borderRadius: '50%',
                  background: CORES.laranja,
                  color: '#fff',
                  ...BALOO,
                  fontSize: 22,
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: '0 3px 0 #b54d00',
                }}
              >
                {i + 1}
              </span>
            ))}
          </button>
        )
      })}
    </AreaAula>
  )
}
