'use client'

import { CASAS_NOMES, casasErrada } from '@sistemazero/core/activity-games/explorador/x1'
import { useEffect, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { useTemporizadores } from './a1-pecas'
import { BALOO, em, NUNITO, Quadro, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { RotuloPequeno, X1_COR } from './x1-comum'

/**
 * Aula 1 · As casas do número (protótipo `E01-Casas`). À esquerda, o material do vídeo (placas,
 * barras e cubinhos) no momento 1, ou o “o maior número” no momento 2; à direita, as casas
 * centenas, dezenas e unidades e os três cartões embaixo. Levar = arrastar o cartão até a casa,
 * ou tocar no cartão e depois na casa. O erro volta para a bandeja (marcas `volta-c`, a casa
 * `casa-c` treme); no maior número errado os cartões tremem antes (`treme`) e o certo fica.
 */

/** O canto esquerdo de cada casa e de cada cartão na bandeja (coordenadas do quadro). */
const CASA_X = [626, 806, 986] as const
const CASA_Y = 178
const BANDEJA = [
  [646, 388],
  [786, 388],
  [926, 388],
] as const
const CARTAO = 110
const CASA_FALA = [
  'Centenas. Cada placa vale cem.',
  'Dezenas. Cada barra tem dez cubinhos.',
  'Unidades. Cada cubinho vale um.',
] as const

function Placa({
  x,
  y,
  s = 90,
  traco = 3,
}: Readonly<{ x: number; y: number; s?: number; traco?: number }>) {
  const cel = s / 10
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={s}
        height={s}
        rx="6"
        fill="#ff8a3d"
        stroke="#c95f17"
        strokeWidth={traco}
      />
      {Array.from({ length: 9 }, (_, i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: as linhas da malha, fixas
          key={i}
          d={`M${x + cel * (i + 1)} ${y} V${y + s}M${x} ${y + cel * (i + 1)} H${x + s}`}
          stroke="#ffffff"
          strokeOpacity=".55"
          strokeWidth="1"
        />
      ))}
    </g>
  )
}
function Barra({
  x,
  y,
  h = 90,
  w = 18,
  traco = 3,
}: Readonly<{ x: number; y: number; h?: number; w?: number; traco?: number }>) {
  const cel = h / 10
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="4"
        fill={X1_COR.azul}
        stroke={X1_COR.azulEscuro}
        strokeWidth={traco}
      />
      {Array.from({ length: 9 }, (_, i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: as linhas da barra, fixas
          key={i}
          d={`M${x} ${y + cel * (i + 1)} H${x + w}`}
          stroke="#ffffff"
          strokeOpacity=".6"
          strokeWidth="1"
        />
      ))}
    </g>
  )
}
function Cubo({ x, y, s = 18 }: Readonly<{ x: number; y: number; s?: number }>) {
  return (
    <rect
      x={x}
      y={y}
      width={s}
      height={s}
      rx="4"
      fill={X1_COR.verde}
      stroke={X1_COR.verdeEscuro}
      strokeWidth="3"
    />
  )
}

/** O painel da esquerda: o material do vídeo, ou o pedido do maior número. */
function Painel({
  material,
}: Readonly<{ material: readonly [number, number, number] | undefined }>) {
  return (
    <svg aria-hidden="true" width="560" height="360" viewBox="0 0 560 360" style={em(12, 22)}>
      <rect
        x="8"
        y="8"
        width="530"
        height="340"
        rx="26"
        fill="#ffffff"
        stroke={X1_COR.clara}
        strokeWidth="3"
      />
      {material ? (
        <g transform="translate(6 6)">
          {Array.from({ length: material[0] }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: as placas do material, iguais
            <Placa key={i} x={21 + i * 100} y={40} />
          ))}
          {Array.from({ length: material[1] }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: as barras do material, iguais
            <Barra key={i} x={40 + i * 40} y={170} />
          ))}
          {Array.from({ length: material[2] }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: os cubinhos do material, iguais
            <Cubo key={i} x={40 + i * 34} y={300} />
          ))}
        </g>
      ) : (
        <>
          <text x="273" y="120" textAnchor="middle" fontSize="34" fill={X1_COR.funda} style={BALOO}>
            o maior número
          </text>
          <text
            x="273"
            y="160"
            textAnchor="middle"
            fontSize="20"
            fill={X1_COR.cinzaTexto}
            style={NUNITO}
          >
            cada cartão uma vez
          </text>
        </>
      )}
    </svg>
  )
}

/** O desenho do cabeçalho de cada casa: uma peça daquela casa. */
function Cabeca({ casa }: Readonly<{ casa: number }>) {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
      {casa === 0 ? (
        <Placa x={0} y={0} s={44} traco={2} />
      ) : casa === 1 ? (
        <Barra x={13} y={0} h={44} w={16} traco={2} />
      ) : (
        <Cubo x={12} y={13} />
      )}
    </svg>
  )
}

export function CasasGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_casas'>) {
  const [ref, retrato] = useRetrato()
  const topo = config.material ? 390 : 192
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const [sel, setSel] = useState<number | null>(null)
  // O erro do momento 2 (o número que não é o maior): os cartões tremem antes de voltar.
  const treme = marks.has('treme')
  const chave = [...marks].join(' ')
  const [voltou, setVoltou] = useState(!treme)
  const timers = useTemporizadores()
  useEffect(() => {
    timers.limpar()
    if (!chave.includes('treme')) {
      setVoltou(true)
      return
    }
    setVoltou(false)
    timers.depois(() => setVoltou(true), 2600)
  }, [chave, timers])

  /** As casas de onde a criança continua: o que a conferência mandou voltar já saiu. */
  const base = play.casas.map((cartao, c) => (marks.has(`volta-${c}`) ? null : cartao))
  /** O que a tela mostra: no erro que treme, os cartões ainda ficam um pouco nas casas. */
  const vistas = voltou ? base : play.casas
  const casaDe = (cartao: number) => vistas.indexOf(cartao)
  const numero = vistas
    .map((cartao) => (cartao === null ? '_' : String(config.cartas[cartao])))
    .join(' ')

  function coloca(cartao: number, casa: number) {
    if (parado) return
    setSel(null)
    const casas = base.map((k) => (k === cartao ? null : k))
    casas[casa] = cartao
    const next = { ...play, casas: [casas[0] ?? null, casas[1] ?? null, casas[2] ?? null] as const }
    if (casas.every((k) => k !== null) || casasErrada(config, casa, cartao)) return decide(next)
    onPlay(next)
    onSay(config.material ? 'Isso. E o próximo cartão?' : 'E os outros cartões?')
  }
  function tocarCartao(cartao: number) {
    if (parado) return
    setSel(cartao)
    onSay('Agora toque numa casa.')
  }
  function tocarCasa(casa: number) {
    if (parado) return
    if (sel === null) return onSay(`${CASA_FALA[casa]} Escolha um cartão.`)
    coloca(sel, casa)
  }
  const drag = useFaiscaDrag((item, target) => {
    const casa = /^casa-(\d)$/.exec(target)?.[1]
    if (casa !== undefined) coloca(Number(item.replace('cartao-', '')), Number(casa))
  })

  return (
    <div ref={ref} className="w-full min-w-0">
      <Quadro
        largura={retrato ? 600 : 1152}
        altura={retrato ? topo + 534 : 552}
        fundo={X1_COR.quadro}
      >
        <Painel material={config.material} />
        <div style={retrato ? em(-571, topo, 1152, 534) : undefined}>
          <svg
            aria-hidden="true"
            width="1152"
            height="552"
            style={{ ...em(0, 0), pointerEvents: 'none' }}
          >
            <path
              d={retrato ? 'M610 8 H1136' : 'M604 30 V520'}
              stroke={X1_COR.clara}
              strokeWidth="3"
              strokeDasharray="8 8"
            />
          </svg>
          {CASAS_NOMES.map((nome, c) => (
            <button
              key={nome}
              type="button"
              aria-label={nome}
              disabled={parado}
              onClick={() => tocarCasa(c)}
              className="flex flex-col items-center border-0"
              style={{
                ...em(CASA_X[c] ?? 0, 38, 130, 120),
                padding: '8px 0 0',
                gap: 6,
                borderRadius: '24px 24px 12px 12px',
                background: '#fff',
                boxShadow: `0 0 0 3px ${X1_COR.clara}`,
                cursor: parado ? 'default' : 'pointer',
                zIndex: 6,
              }}
            >
              <Cabeca casa={c} />
              <span style={{ ...BALOO, fontSize: retrato ? 24 : 20, color: X1_COR.funda }}>
                {nome}
              </span>
            </button>
          ))}
          {CASAS_NOMES.map((nome, c) => {
            const cheia = vistas[c] !== null
            const quer = sel !== null && !cheia
            return (
              <button
                key={nome}
                type="button"
                data-fg-drop={`casa-${c}`}
                aria-label={`Casa das ${nome}${cheia ? ', com cartão' : ', vazia'}`}
                disabled={parado}
                onClick={() => tocarCasa(c)}
                className={cn('border-0 p-0', marks.has(`casa-${c}`) && 'fg-wrong')}
                style={{
                  ...em(CASA_X[c] ?? 0, CASA_Y, 130, 130),
                  borderRadius: 26,
                  background: quer ? X1_COR.amareloClaro : '#fff',
                  boxShadow: quer ? `0 0 0 4px ${X1_COR.amarelo}` : `0 0 0 3px ${X1_COR.clara}`,
                  cursor: parado ? 'default' : 'pointer',
                  zIndex: 6,
                }}
              >
                <svg width="130" height="130" viewBox="0 0 130 130" aria-hidden="true">
                  <rect
                    x="9"
                    y="9"
                    width="112"
                    height="112"
                    rx="20"
                    fill="none"
                    stroke={quer ? '#e8a317' : X1_COR.linha}
                    strokeWidth="4"
                    strokeDasharray="11 8"
                  />
                </svg>
              </button>
            )
          })}
          <div
            className="flex items-center justify-center"
            style={{ ...em(626, 324, 490, 44), gap: 10, zIndex: 5 }}
          >
            <RotuloPequeno>o número:</RotuloPequeno>
            <span
              aria-live="polite"
              style={{ ...BALOO, fontSize: 34, letterSpacing: '.08em', color: X1_COR.funda }}
            >
              {numero}
            </span>
          </div>
          {config.cartas.map((valor, cartao) => {
            const casa = casaDe(cartao)
            const [x, y] =
              casa >= 0 ? [(CASA_X[casa] ?? 0) + 10, CASA_Y + 10] : (BANDEJA[cartao] ?? [0, 0])
            const escolhido = sel === cartao
            const bound = drag.bind(`cartao-${cartao}`, parado)
            return (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: os cartões são fixos, pela posição na bandeja
                key={cartao}
                className="transition-[left,top] duration-200"
                style={{ ...em(x, y, CARTAO, CARTAO), zIndex: 20 }}
              >
                <button
                  type="button"
                  aria-label={`Cartão ${valor}`}
                  aria-pressed={escolhido}
                  disabled={parado}
                  onPointerDown={bound.onPointerDown}
                  onPointerMove={bound.onPointerMove}
                  onPointerUp={bound.onPointerUp}
                  onPointerCancel={bound.onPointerCancel}
                  onClick={drag.tap(() => tocarCartao(cartao))}
                  className={cn('border-0 p-0', treme && !voltou && casa >= 0 && 'fg-wrong')}
                  style={{
                    ...BALOO,
                    width: CARTAO,
                    height: CARTAO,
                    borderRadius: 24,
                    background: '#fff',
                    fontSize: 64,
                    color: X1_COR.funda,
                    touchAction: 'none',
                    cursor: parado ? 'default' : 'grab',
                    boxShadow: escolhido
                      ? `0 0 0 5px ${X1_COR.tinta}, 0 7px 0 5px ${X1_COR.tinta}`
                      : casa >= 0
                        ? `0 0 0 4px ${X1_COR.ilha}, 0 7px 0 4px ${X1_COR.ilhaEscura}`
                        : `0 0 0 3px ${X1_COR.linha}, 0 7px 0 3px ${X1_COR.linha}`,
                    ...bound.style,
                  }}
                >
                  {valor}
                </button>
              </div>
            )
          })}
        </div>
      </Quadro>
    </div>
  )
}
