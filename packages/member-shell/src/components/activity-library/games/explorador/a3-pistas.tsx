'use client'

import {
  PISTAS_NOME_FORMA,
  pistasCombina,
  pistasFala,
  pistasLados,
} from '@sistemazero/core/activity-games/explorador/a3'
import { useEffect, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { ANEL, AreaAula, CORES, pos, ROXO, TREME, Tracos } from './a3-comum'
import { CAIXA, CARTAO, FORMA, posicaoPista, posicoesPecas } from './a3-pistas-arte'
import { BALOO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * A10 · O que as pistas deixam escolher (protótipo `A10-Pistas`). As placas de pista (desenhadas;
 * tocar faz o Zappy ler) e as peças. Tocar numa peça confere. A errada treme (`peca-*`); cada
 * placa fica verde se a peça combina com ela e vermelha se não (`pista-i-sim/nao`); com `contar`,
 * os lados da peça acendem numerados (quatro do quadrado). A certa conta os três lados.
 * Com a pista da caixa, as peças de dentro ficam na caixa aberta e as de fora, ao lado.
 */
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
    const { x, w } = posicaoPista(config.pistas.length, i)
    const estado = escolhida ? (pistasCombina(pista, escolhida) ? 'verde' : 'vermelho') : 'neutro'
    return { pista, x, w, estado, treme: marks.has(`pista-${i}-nao`) }
  })

  // As peças: em fila (sem caixa) ou dentro da caixa e fora dela.
  const pecas = posicoesPecas(config.pecas, caixa)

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
            <Tracos tracos={CARTAO[pista]} />
          </svg>
          <svg
            width="54"
            height="54"
            viewBox="0 0 24 24"
            aria-hidden="true"
            style={{
              position: 'absolute',
              right: 16,
              bottom: 35,
              background: '#efe7ff',
              borderRadius: 27,
            }}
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
        <svg
          width="604"
          height="356"
          viewBox="0 0 604 356"
          aria-hidden="true"
          style={{ ...pos(42, 297), zIndex: 6 }}
        >
          <Tracos tracos={CAIXA} />
        </svg>
      ) : null}
      {pecas.map(({ peca, x, y, w }) => {
        const forma = FORMA[peca.forma]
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
              <Tracos tracos={forma.tracos} />
              {forma.lados.slice(0, n).map(([a = 0, b = 0, c = 0, d = 0], i) => (
                <path
                  // biome-ignore lint/suspicious/noArrayIndexKey: os lados da forma são fixos
                  key={i}
                  d={`M${a} ${b}L${c} ${d}`}
                  stroke="#482294"
                  strokeWidth={9}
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
                  width: 55,
                  height: 55,
                  margin: '-27px 0 0 -27px',
                  borderRadius: '50%',
                  background: '#482294',
                  color: '#fff',
                  ...BALOO,
                  fontSize: 40,
                  lineHeight: 1,
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: '0 0 0 4px white',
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
