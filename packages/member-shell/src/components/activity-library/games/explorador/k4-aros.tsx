'use client'

import { regioesDosAros } from '@sistemazero/core/activity-games/explorador/k4'
import { useState } from 'react'
import { useFaiscaDrag } from '../faisca-game-kit'
import { arrastavel } from './a3-comum'
import {
  CORES,
  LacunaK4,
  LinhaK4,
  lacunaDesejada,
  pos,
  TINTA,
  TREME_K4,
  useRegistroK4,
} from './k4-comum'
import { QuadroAula, TecladoAula, temaAula } from './kit-aulas'
import { BALOO, NUNITO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 16 · Os dois aros (protótipo `C16-Aros`). Dois aros que se cruzam, A (azul) e B (laranja),
 * com as 3 regiões. 1º o cartão “3 usam A e B” vai para uma região (tocar no cartão e na região,
 * tocar direto na região, ou arrastar); só o meio serve (o servidor diz o porquê). Depois o
 * registro: só A, só B e “pelo menos um”; no momento 2, direto ao total.
 */

const AX = 230
const BX = 430
const CY = 420
const R = 170
const AZUL = '#1b5cf3'
const LAR = '#ff8a3d'
const CARD = { x: 664, y: 436, w: 196, h: 100 } as const
/** Os botões das regiões (left, largura), medidas do protótipo. */
const REG = [
  [80, 170],
  [268, 124],
  [410, 170],
] as const
const COR_REG = [AZUL, '#5b3fa6', '#c95f17'] as const

function Icone() {
  return (
    <svg width="56" height="40" viewBox="0 0 56 40" aria-hidden="true">
      <circle cx="20" cy="20" r="15" fill={AZUL} fillOpacity=".25" stroke={AZUL} strokeWidth="3" />
      <circle cx="36" cy="20" r="15" fill={LAR} fillOpacity=".25" stroke={LAR} strokeWidth="3" />
      <path d="M28 8.5 A15 15 0 0 1 28 31.5 A15 15 0 0 1 28 8.5 Z" fill="#7a5cc4" />
    </svg>
  )
}

export function ArosGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_aros'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const { a, b, ab, lacunas } = config
  const completo = lacunas.length === 3
  const nomes = config.nomes
  const [nomeA, nomeB] = nomes ?? ['A', 'B']
  const regioes = regioesDosAros(config)
  const [sel, setSel] = useState(false)
  const meio = play.regiao === 1
  const desejada = meio ? lacunaDesejada(lacunas, play.registro, marks) : null
  const registro = useRegistroK4({
    lacunas,
    play,
    marks,
    disabled: parado,
    desejada,
    decide,
    onSay,
  })
  const passo = !meio ? 0 : completo ? (registro.feita(0) && registro.feita(1) ? 2 : 1) : 2

  function poe(k: number) {
    if (parado) return
    setSel(false)
    decide({ ...play, regiao: k })
  }
  function tocaRegiao(k: number) {
    if (parado) return
    if (!meio) return poe(k)
    onSay(
      [
        `Só ${nomeA}: usa ${nomeA} e não usa ${nomeB}.`,
        nomes ? 'No meio: usa os dois.' : 'A e B: usa os dois.',
        `Só ${nomeB}: usa ${nomeB} e não usa ${nomeA}.`,
      ][k] ?? '',
    )
  }
  const drag = useFaiscaDrag((_item, alvo) => {
    if (alvo.startsWith('regiao-')) poe(Number(alvo.slice(7)))
  })

  const numeros = [
    registro.feita(0) && completo ? String(registro.valor(0)) : !completo && meio ? '?' : '',
    meio ? String(ab) : '',
    registro.feita(1) && completo ? String(registro.valor(1)) : !completo && meio ? '?' : '',
  ]
  const dados = [
    { n: a, txt: `usam ${nomeA}`, cor: AZUL },
    { n: b, txt: `usam ${nomeB}`, cor: '#c95f17' },
    { n: ab, txt: 'usam os dois', cor: '#5b3fa6' },
  ]
  const cartao = arrastavel(drag.bind('cartao', parado || meio), {
    ...pos(CARD.x, CARD.y, CARD.w, CARD.h),
    border: 0,
    padding: '0 12px',
    borderRadius: 22,
    background: '#ffffff',
    boxShadow: sel
      ? `0 0 0 5px ${TINTA}, 0 7px 0 5px ${TINTA}`
      : '0 0 0 3px #7a5cc4, 0 7px 0 3px #5b3fa6',
    cursor: 'grab',
    zIndex: 20,
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    animation: !sel && !parado ? 'fg-pulso 1.6s ease-out infinite' : undefined,
  })
  const titulo = (texto: string, cor: string) => (
    <span style={{ fontSize: 28, lineHeight: 1.05, color: cor }}>{texto}</span>
  )

  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={parado}
      passo={passo}
      onPlay={onPlay}
      onDecide={decide}
    >
      <svg
        width="1152"
        height="552"
        viewBox="0 0 1152 552"
        aria-hidden="true"
        className="absolute inset-0"
        style={{ zIndex: 3 }}
      >
        <g transform="translate(-24 -112)">
          <circle cx={AX} cy={CY} r={R} fill={AZUL} fillOpacity=".12" />
          <circle cx={BX} cy={CY} r={R} fill={LAR} fillOpacity=".14" />
          <circle cx={AX} cy={CY} r={R} fill="none" stroke={AZUL} strokeWidth="10" />
          <circle cx={BX} cy={CY} r={R} fill="none" stroke={LAR} strokeWidth="10" />
          <g fontFamily="Baloo 2, sans-serif" fontWeight="800" fontSize="40" textAnchor="middle">
            {nomes ? null : (
              <>
                <circle cx={AX - 128} cy={CY - 124} r="28" fill={AZUL} />
                <text x={AX - 128} y={CY - 110} fill="#ffffff">
                  A
                </text>
                <circle cx={BX + 128} cy={CY - 124} r="28" fill={LAR} />
                <text x={BX + 128} y={CY - 110} fill="#ffffff">
                  B
                </text>
              </>
            )}
          </g>
        </g>
      </svg>
      <div className="absolute flex" style={{ ...pos(48, 186), gap: 10, zIndex: 5 }}>
        {dados.map((d) => (
          <span
            key={d.txt}
            className="flex items-center"
            style={{
              ...NUNITO,
              height: 46,
              padding: '0 14px',
              gap: 8,
              borderRadius: 16,
              background: '#ffffff',
              boxShadow: `0 0 0 3px ${d.cor}`,
              fontSize: 19,
              color: TINTA,
            }}
          >
            <span style={{ ...BALOO, fontSize: 30, color: d.cor }}>{d.n}</span>
            {d.txt}
          </span>
        ))}
      </div>
      {REG.map(([x, w], k) => {
        const ruim = marks.has(`regiao-${k}`)
        const quer = !meio && sel && !parado
        const rot = regioes[k] ?? ''
        return (
          <button
            key={rot}
            type="button"
            data-fg-drop={`regiao-${k}`}
            aria-label={`Região ${rot}${numeros[k] ? `: ${numeros[k]}` : ''}`}
            disabled={parado}
            onClick={() => tocaRegiao(k)}
            className="flex flex-col items-center justify-center border-0 p-0"
            style={{
              ...pos(x, 316, w, 208),
              gap: 4,
              borderRadius: '50%',
              cursor: 'pointer',
              zIndex: 6,
              background: ruim
                ? 'rgba(253,232,230,.85)'
                : quer
                  ? 'rgba(255,243,196,.7)'
                  : 'transparent',
              boxShadow: ruim
                ? `0 0 0 4px ${CORES.vermelho}`
                : quer
                  ? `0 0 0 4px ${CORES.amarelo}`
                  : undefined,
              animation: ruim ? TREME_K4 : undefined,
            }}
          >
            <span style={{ ...NUNITO, fontSize: 22, color: COR_REG[k], whiteSpace: 'nowrap' }}>
              {rot}
            </span>
            <span
              className={k === 1 && meio ? 'fg-pop' : undefined}
              style={{ ...BALOO, minHeight: 58, fontSize: 58, color: TINTA }}
            >
              {numeros[k]}
            </span>
          </button>
        )
      })}
      {meio ? null : (
        <>
          <span
            aria-hidden="true"
            style={{
              ...pos(CARD.x, CARD.y - 74, 300),
              ...BALOO,
              fontSize: 26,
              lineHeight: 1.05,
              color: tema.deep,
              zIndex: 5,
            }}
          >
            Onde fica este cartão?
          </span>
          <button
            type="button"
            aria-label={`Cartão: ${ab} usam ${nomeA} e ${nomeB}`}
            aria-pressed={sel}
            disabled={parado}
            onClick={drag.tap(() => {
              if (parado) return
              setSel(true)
              onSay('Agora toque na região dos aros.')
            })}
            onPointerDown={cartao.onPointerDown}
            onPointerMove={cartao.onPointerMove}
            onPointerUp={cartao.onPointerUp}
            onPointerCancel={cartao.onPointerCancel}
            style={cartao.style}
          >
            <span style={{ ...BALOO, fontSize: 54, color: '#7a5cc4' }}>{ab}</span>
            <span className="flex flex-col items-start" style={{ gap: 2 }}>
              <Icone />
              <span style={{ ...NUNITO, fontSize: 19, color: TINTA, whiteSpace: 'nowrap' }}>
                {nomes ? 'usam os dois' : 'usam A e B'}
              </span>
            </span>
          </button>
        </>
      )}
      {meio && completo && !(registro.feita(0) && registro.feita(1)) ? (
        <>
          <LinhaK4 x={640} y={190}>
            {titulo(`só ${nomeA}`, AZUL)}
            <span style={{ fontSize: 36 }}>
              = {a} − {ab} =
            </span>
            <LacunaK4
              registro={registro}
              i={0}
              digitos={lacunas[0] ?? 2}
              tema={tema}
              inline
              rotulo={`Só ${nomeA}`}
            />
          </LinhaK4>
          {registro.feita(0) ? (
            <LinhaK4 x={640} y={270}>
              {titulo(`só ${nomeB}`, '#c95f17')}
              <span style={{ fontSize: 36 }}>
                = {b} − {ab} =
              </span>
              <LacunaK4
                registro={registro}
                i={1}
                digitos={lacunas[1] ?? 1}
                tema={tema}
                inline
                rotulo={`Só ${nomeB}`}
              />
            </LinhaK4>
          ) : null}
        </>
      ) : null}
      {meio && (!completo || (registro.feita(0) && registro.feita(1))) ? (
        <LinhaK4 x={640} y={190}>
          {titulo('pelo menos um', tema.deep)}
          <span style={{ fontSize: 36 }}>
            {completo ? `${registro.valor(0)} + ${ab} + ${registro.valor(1)} =` : '='}
          </span>
          <LacunaK4
            registro={registro}
            i={lacunas.length - 1}
            digitos={lacunas.at(-1) ?? 2}
            tema={tema}
            inline
            rotulo="Pelo menos um"
          />
        </LinhaK4>
      ) : null}
      <TecladoAula teclado={registro.teclado} tema={tema} disabled={parado} left={844} top={238} />
    </QuadroAula>
  )
}
