'use client'

import {
  K4_ORDEM_UMA,
  K4_ORDENS,
  k4Algarismos,
  k4Quadro,
} from '@sistemazero/core/activity-games/explorador/k4'
import { useState } from 'react'
import { useTemporizadores } from './a1-pecas'
import {
  ANEL_K4,
  LacunaK4,
  lacunaDesejada,
  pos,
  semErradas,
  TINTA,
  TREME_K4,
  useRegistroK4,
} from './k4-comum'
import { QuadroAula, TecladoAula, temaAula } from './kit-aulas'
import { BALOO, NUNITO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 19 · O quadro das trocas (protótipo `C19-Trocas`). O quadro de ordens M C D U com as fichas
 * de `a` e, embaixo, a conta armada `a − b`. Tocar numa ordem troca 1 ficha dela por 10 da ordem à
 * direita (a conta mostra o algarismo riscado e o novo em cima). No momento 1, o resultado de cada
 * coluna, das unidades para a esquerda (a tela diz quando falta e de onde trocar); no momento 2, o
 * resultado inteiro, sem ajuda por coluna. Depois, conferir somando.
 */

const COR_ORDEM = ['#8f5cf0', '#1b5cf3', '#0f9a55', '#ffc02e'] as const
const TROCA = '#c2410c'
const colX = (j: number) => 60 + j * 196

function Dica() {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" style={{ flex: 'none' }}>
      <circle cx="16" cy="32" r="13" fill="#8f5cf0" stroke={TINTA} strokeWidth="3" />
      <path
        d="M32 32 H 42 M38 27 L 43 32 L 38 37"
        stroke="#7a2806"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {[14, 23, 32, 41, 50].flatMap((y) =>
        [50, 58].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="#1b5cf3" />),
      )}
    </svg>
  )
}

export function TrocasGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_trocas'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const { a, b, lacunas } = config
  const porColuna = lacunas.length === 5
  const A = k4Algarismos(a)
  const B = k4Algarismos(b)
  const q = k4Quadro(a, play.trocas)
  const da = (j: number) => (q[j] ?? 0) >= (B[j] ?? 0)
  const [treme, setTreme] = useState<number | null>(null)
  const [novas, setNovas] = useState<{ col: number; de: number } | null>(null)
  const timers = useTemporizadores()

  const desejada = lacunaDesejada(lacunas, play.registro, marks)
  const registro = useRegistroK4({
    lacunas,
    play,
    marks,
    disabled: parado,
    desejada,
    decide,
    onSay,
  })
  const soma = lacunas.length - 1
  // Momento 1: a coluna da vez (das unidades para a esquerda); -1 quando as quatro estão feitas.
  const feitas = [0, 1, 2, 3].findIndex((i) => !registro.feita(i))
  const col = porColuna ? (feitas < 0 ? -1 : 3 - feitas) : -1
  const resFeito = porColuna ? col < 0 : registro.feita(0)
  const passo = resFeito ? 2 : q.every((_, j) => da(j)) ? 1 : 0
  // O resultado de cada coluna (as fichas tiradas ficam tracejadas).
  const resCol = (j: number): number | null => {
    if (porColuna) return registro.feita(3 - j) ? registro.valor(3 - j) : null
    return registro.feita(0) ? (k4Algarismos(registro.valor(0) ?? 0)[j] ?? 0) : null
  }

  function tremer(j: number) {
    if (j < 0) return
    setTreme(j)
    timers.depois(() => setTreme(null), 900)
  }
  function trocar(j: number) {
    const trocas = play.trocas.map((n, i) => (i === j ? n + 1 : n)) as unknown as typeof play.trocas
    setNovas({ col: j + 1, de: q[j + 1] ?? 0 })
    timers.depois(() => setNovas(null), 900)
    onPlay({ ...play, trocas, registro: semErradas(play.registro, marks) })
    return k4Quadro(a, trocas)
  }
  function tocaCol(j: number) {
    if (parado) return
    const nome = K4_ORDENS[j] ?? ''
    if (!porColuna) {
      if (resFeito) return onSay('O resultado já está certo. Agora confira somando.')
      if (j === 3) return onSay('As unidades são a menor ordem: não se trocam.')
      if ((q[j] ?? 0) === 0) {
        tremer(j)
        return onSay(`Não há ${nome} aqui para trocar.`)
      }
      if ((q[j + 1] ?? 0) >= 10)
        return onSay(`Já há ${q[j + 1]} ${K4_ORDENS[j + 1]}. Não precisa trocar de novo.`)
      const novo = trocar(j)
      return onSay(
        novo.every((n, i) => n >= (B[i] ?? 0))
          ? 'Trocou! Agora dá para tirar em todas as ordens. Escreva o resultado.'
          : `Trocou 1 ${K4_ORDEM_UMA[j]} por 10 ${K4_ORDENS[j + 1]}.`,
      )
    }
    const c = col
    if (c < 0) return onSay('Agora confira somando.')
    const topo = q[c] ?? 0
    const tira = B[c] ?? 0
    if (topo >= tira)
      return onSay(
        j === c
          ? `Aqui não falta: ${topo} − ${tira} dá. Escreva o resultado.`
          : `Agora não precisa trocar: ${topo} − ${tira} dá.`,
      )
    if (j >= c) {
      tremer(c - 1)
      return onSay('Falta: troque uma ficha da ordem de cima.')
    }
    let perto = -1
    for (let i = c - 1; i >= 0; i--)
      if ((q[i] ?? 0) > 0) {
        perto = i
        break
      }
    if ((q[j] ?? 0) === 0) {
      tremer(j)
      return onSay(`Não há ${nome} para trocar. Troque da ordem de cima.`)
    }
    if (j !== perto) {
      tremer(perto)
      return onSay('Troque da ordem logo acima, que tem fichas.')
    }
    const novo = trocar(j)
    onSay(
      (novo[c] ?? 0) >= tira
        ? `${novo[c]} ${K4_ORDENS[c]}! Agora dá: ${novo[c]} − ${tira}. Escreva o resultado.`
        : `Trocou 1 ${K4_ORDEM_UMA[j]} por 10 ${K4_ORDENS[j + 1]}. E agora?`,
    )
  }

  const res = porColuna
    ? [3, 2, 1, 0].reduce((n, i) => n * 10 + (registro.valor(i) ?? 0), 0)
    : registro.valor(0)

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
      {[0, 1, 2, 3].map((j) => {
        const nome = K4_ORDENS[j] ?? ''
        const agora = porColuna && j === col && !parado
        const ruim = treme === j || marks.has(`ordem-${j}`)
        const cor = COR_ORDEM[j] ?? TINTA
        return (
          <button
            key={nome}
            type="button"
            aria-label={`${nome}: ${q[j]} fichas. Toque para trocar uma por 10 da ordem ao lado.`}
            disabled={parado}
            onClick={() => tocaCol(j)}
            className="border-0 p-0"
            style={{
              ...pos(colX(j), 184, 186, 226),
              borderRadius: 22,
              cursor: 'pointer',
              zIndex: 6,
              background: agora ? '#fff8dc' : '#ffffff',
              boxShadow: ruim
                ? ANEL_K4.errado
                : agora
                  ? ANEL_K4.alvo
                  : `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
              animation: ruim ? TREME_K4 : undefined,
            }}
          >
            <span
              className="absolute flex items-center justify-center"
              style={{
                left: 0,
                right: 0,
                top: 0,
                height: 40,
                gap: 8,
                borderRadius: '22px 22px 0 0',
                background: cor === '#ffc02e' ? '#b98100' : cor,
                color: '#ffffff',
                ...NUNITO,
                fontSize: 18,
              }}
            >
              {nome}
              <b style={{ ...BALOO, fontSize: 26, lineHeight: 1 }}>{q[j]}</b>
            </span>
          </button>
        )
      })}
      {[0, 1, 2, 3].flatMap((j) => {
        const n = q[j] ?? 0
        const rc = resCol(j)
        const x0 = colX(j) + 7
        return Array.from({ length: n }, (_, k) => {
          const tirada = rc !== null && k >= rc
          const nova = novas !== null && novas.col === j && k >= novas.de
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: as fichas de uma ordem são iguais
              key={`${K4_ORDENS[j]}-${k}`}
              aria-hidden="true"
              style={{
                ...pos(x0 + (k % 4) * 44, 228 + Math.floor(k / 4) * 44, 40, 40),
                boxSizing: 'border-box',
                borderRadius: '50%',
                background: tirada ? 'transparent' : COR_ORDEM[j],
                border: tirada ? '3px dashed #b07a3a' : `3px solid ${TINTA}`,
                opacity: tirada ? 0.55 : 1,
                zIndex: 8,
                pointerEvents: 'none',
                animation: nova
                  ? `fg-pop .45s ease-out ${((k - (novas?.de ?? 0)) * 0.05).toFixed(2)}s both`
                  : undefined,
              }}
            />
          )
        })
      })}
      <span
        aria-hidden="true"
        style={{
          ...pos(30, 498, 40),
          ...BALOO,
          textAlign: 'center',
          fontSize: 50,
          lineHeight: 1,
          color: TINTA,
        }}
      >
        −
      </span>
      <div
        aria-hidden="true"
        style={{ ...pos(44, 556, 790, 5), borderRadius: 3, background: TINTA }}
      />
      {[0, 1, 2, 3].map((j) => {
        const trocou = q[j] !== A[j]
        const x = colX(j) + 33
        const num = { ...BALOO, textAlign: 'center', lineHeight: 1 } as const
        return (
          <div key={K4_ORDENS[j]} aria-hidden="true">
            <span style={{ ...pos(x, 418, 120), ...num, fontSize: 26, color: TROCA }}>
              {trocou ? q[j] : ''}
            </span>
            <span
              style={{
                ...pos(x, 446, 120),
                ...num,
                fontSize: 50,
                color: trocou ? '#8a94a8' : TINTA,
                textDecorationLine: trocou ? 'line-through' : 'none',
                textDecorationColor: TROCA,
                textDecorationThickness: 4,
              }}
            >
              {A[j]}
            </span>
            <span style={{ ...pos(x, 500, 120), ...num, fontSize: 50, color: TINTA }}>{B[j]}</span>
          </div>
        )
      })}
      {porColuna ? (
        [0, 1, 2, 3].map((j) => (
          <LacunaK4
            key={K4_ORDENS[j]}
            registro={registro}
            i={3 - j}
            digitos={lacunas[3 - j] ?? 1}
            tema={tema}
            x={colX(j) + 66}
            y={568}
            altura={66}
            rotulo={`Resultado das ${K4_ORDENS[j]}`}
          />
        ))
      ) : (
        <LacunaK4
          registro={registro}
          i={0}
          digitos={lacunas[0] ?? 4}
          tema={tema}
          x={colX(0) + 66}
          y={568}
          altura={66}
          gap={142}
          rotulo="Resultado"
        />
      )}
      {resFeito ? (
        <>
          <span
            aria-hidden="true"
            style={{ ...pos(876, 186), ...NUNITO, fontSize: 18, color: tema.deep }}
          >
            Conferir somando
          </span>
          <span
            aria-hidden="true"
            className="fg-pop"
            style={{ ...pos(876, 214), ...BALOO, fontSize: 38, lineHeight: 1, color: TINTA }}
          >
            {res} + {b} =
          </span>
          <LacunaK4
            registro={registro}
            i={soma}
            digitos={lacunas[soma] ?? 4}
            tema={tema}
            x={876}
            y={262}
            altura={64}
            tamanho={40}
            rotulo="Soma"
          />
        </>
      ) : (
        <div
          className="absolute flex items-center"
          style={{ ...pos(872, 192, 284), gap: 10, zIndex: 7 }}
        >
          <Dica />
          <span style={{ ...NUNITO, fontSize: 18, lineHeight: 1.2, color: tema.deep }}>
            Toque numa ordem: 1 ficha vira 10 da ordem ao lado.
          </span>
        </div>
      )}
      <TecladoAula teclado={registro.teclado} tema={tema} disabled={parado} left={844} top={230} />
    </QuadroAula>
  )
}
