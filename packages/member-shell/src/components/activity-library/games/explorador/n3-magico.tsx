'use client'

import {
  MAGICO_LINHAS,
  MAGICO_NOMES,
  magicoCheia,
  magicoSoma,
  magicoSomas,
  magicoValores,
} from '@sistemazero/core/activity-games/explorador/n3'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { pos } from './a3-comum'
import { QuadroAula, registroCom, TecladoAula, temaAula, useTeclado } from './kit-aulas'
import { BALOO } from './m1-pecas'
import {
  indiceDe,
  LacunaEmLinha,
  LinhaN3,
  N3_COR,
  RotuloN3,
  TREME_N3,
  useLacunaAberta,
} from './n3-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 27 · O quadrado mágico (protótipo `I27-Magico`). A grade 3 × 3 (casas de 96) com alguns
 * números, o painel do registro à direita (“1 + 2 + … + 9 = ☐☐”, “45 ÷ 3 = ☐☐”; no momento 2, só
 * “cada linha = ☐☐”) e, depois dele, os totais de cada linha (à direita), coluna (embaixo) e
 * diagonal (nos cantos de baixo), que ficam verdes ao dar a soma, e as peças que faltam. Pôr uma
 * peça: arrastar até a casa, ou tocar na peça e depois na casa. A peça errada volta (o servidor
 * marca `volta-<casa>`), a casa treme e o total que estourou fica vermelho (`linha-<i>`).
 */

const GX = 120
const GY = 196
const CEL = 96
const PASSO = 104
const PEC = 88
const RX = GX + 3 * PASSO - 8 + 16
const CY = GY + 3 * PASSO - 8 + 18
/** Onde fica o total de cada soma (medidas do protótipo). */
const TOTAIS: readonly (readonly [number, number])[] = [
  [RX, GY + 20],
  [RX, GY + 124],
  [RX, GY + 228],
  [GX + 14, CY],
  [GX + 118, CY],
  [GX + 222, CY],
  [RX, CY],
  [40, CY],
]
const cx = (k: number) => GX + (k % 3) * PASSO
const cy = (k: number) => GY + Math.floor(k / 3) * PASSO
/** O número da soma dentro do seu tipo (“linha 1”, “coluna 3”, “diagonal 2”). */
const nomeDe = (linha: number) => `${MAGICO_NOMES[linha]} ${(linha % 3) + 1}`

export function MagicoGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_inv_magico'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const duas = config.lacunas.length === 2
  const { total, linha: alvo } = magicoSomas(config)
  const certos = duas ? [total, alvo] : [alvo]
  const oks = certos.map((certo, i) => play.registro[i] === certo)
  const on = oks.every(Boolean)
  const [sel, setSel] = useState<number | null>(null)

  /** As casas de onde a criança continua: a peça que a conferência mandou voltar já saiu. */
  const base = play.casas.map((peca, k) => (marks.has(`volta-${k}`) ? null : peca))
  const valores = magicoValores(config, base)
  /** A grade com a peça recusada, para o total que estourou (o protótipo o mostra vermelho). */
  const comRecusa = magicoValores(config, play.casas)
  const naGrade = new Set(base.filter((peca): peca is number => peca !== null))

  const teclado = useTeclado({
    onSay,
    onPronto: (alvoTec, valor) => {
      if (parado) return
      decide({
        ...play,
        registro: registroCom(play.registro, indiceDe(alvoTec), valor, config.lacunas.length),
      })
    },
  })
  const pedida = parado ? null : oks.findIndex((ok) => !ok)
  const aberta = pedida === null || pedida < 0 ? null : pedida
  useLacunaAberta(teclado, aberta, aberta === null ? 0 : (config.lacunas[aberta] ?? 2))
  const ultima = config.lacunas.length - 1
  const passo = !on ? oks.findIndex((ok) => !ok) : ultima + 1

  function aindaNao() {
    if (on) return false
    onSay(
      duas
        ? 'Primeiro o plano: some todos e reparta em 3. Use o teclado.'
        : 'Primeiro ache a soma de cada linha. Use o teclado.',
    )
    return true
  }
  function coloca(peca: number, k: number) {
    if (parado || aindaNao()) return
    setSel(null)
    if (valores[k] !== null || naGrade.has(peca)) return
    const casas = [...base]
    casas[k] = peca
    decide({ ...play, casas })
  }
  function tocaPeca(peca: number) {
    if (parado || aindaNao()) return
    setSel(peca)
    onSay('Agora toque numa casa vazia.')
  }
  function tocaCasa(k: number) {
    if (parado || aindaNao()) return
    if (valores[k] !== null) return onSay('Essa casa já está cheia.')
    if (sel === null) return onSay('Escolha uma peça primeiro.')
    coloca(sel, k)
  }
  const drag = useFaiscaDrag((item, target) => {
    const casa = /^casa-(\d)$/.exec(target)?.[1]
    if (casa !== undefined) coloca(Number(item.replace('peca-', '')), Number(casa))
  })

  const trayY = duas ? 496 : 434
  const soltas = config.pecas
    .map((valor, peca) => ({ valor, peca }))
    .filter(({ peca }) => !naGrade.has(peca))
  const numeros = Array.from({ length: 9 }, (_, i) => config.primeiro + i)
  const lacuna = (i: number, rotulo: string, largura: number, altura: number, tamanho: number) => (
    <LacunaEmLinha
      teclado={teclado}
      indice={i}
      max={config.lacunas[i] ?? 2}
      valor={play.registro[i]}
      errada={marks.has(`lacuna-${i}`)}
      certa={Boolean(oks[i]) || disabled}
      tema={tema}
      disabled={parado || aberta !== i}
      rotulo={rotulo}
      largura={largura}
      altura={altura}
      tamanho={tamanho}
    />
  )

  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={passo}
      onPlay={onPlay}
      onDecide={onDecide}
    >
      {valores.map((valor, k) => {
        const dado = config.grade[k] !== null
        const quer = on && sel !== null && valor === null
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as 9 casas são fixas
            key={k}
            type="button"
            data-fg-drop={`casa-${k}`}
            aria-label={`Casa ${k + 1}: ${valor ?? 'vazia'}`}
            disabled={parado}
            onClick={() => tocaCasa(k)}
            className={cn(
              'grid place-items-center border-0 p-0',
              marks.has(`casa-${k}`) && 'fg-wrong',
            )}
            style={{
              ...pos(cx(k), cy(k), CEL, CEL),
              ...BALOO,
              borderRadius: 20,
              fontSize: 54,
              cursor: parado ? 'default' : 'pointer',
              zIndex: 6,
              color: dado ? tema.deep : N3_COR.verdeEscuro,
              background: dado
                ? tema.light
                : valor !== null
                  ? N3_COR.verdeClaro
                  : quer
                    ? N3_COR.amareloClaro
                    : '#ffffff',
              boxShadow: dado
                ? `0 0 0 3px ${tema.edge}`
                : valor !== null
                  ? `0 0 0 3px ${N3_COR.verde}`
                  : quer
                    ? `0 0 0 4px ${N3_COR.amarelo}`
                    : `0 0 0 3px ${tema.edge}, inset 0 0 0 3px #ffffff, inset 0 0 0 5px ${tema.light}`,
            }}
          >
            {valor ?? ''}
          </button>
        )
      })}

      {on
        ? MAGICO_LINHAS.map((_, li) => {
            const err = marks.has(`linha-${li}`)
            const soma = magicoSoma(err ? comRecusa : valores, li)
            const ok = !err && magicoCheia(valores, li) && soma === alvo
            const cor = err ? N3_COR.vermelhoEscuro : ok ? N3_COR.verdeEscuro : tema.deep
            const [x, y] = TOTAIS[li] ?? [0, 0]
            return (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: as 8 somas são fixas
                key={li}
                role="status"
                aria-label={`Total da ${nomeDe(li)}: ${soma}`}
                data-total={ok ? 'ok' : err ? 'passou' : 'aberto'}
                className="flex items-center justify-center"
                style={{
                  ...pos(x, y, 68, 56),
                  gap: 2,
                  boxSizing: 'border-box',
                  borderRadius: 16,
                  zIndex: 6,
                  background: err ? N3_COR.vermelhoClaro : ok ? N3_COR.verdeClaro : '#ffffff',
                  boxShadow: err
                    ? `0 0 0 4px ${N3_COR.vermelho}`
                    : ok
                      ? `0 0 0 3px ${N3_COR.verde}`
                      : `0 0 0 3px ${tema.edge}`,
                  animation: err ? TREME_N3 : undefined,
                }}
              >
                {li >= 6 ? (
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                    <path
                      d={li === 6 ? 'M3 3 L13 13 M13 6 V13 H6' : 'M13 3 L3 13 M3 6 V13 H10'}
                      stroke={cor}
                      strokeWidth="2.4"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : null}
                <span style={{ ...BALOO, fontSize: 30, color: cor }}>{soma}</span>
              </div>
            )
          })
        : null}

      <div
        className="absolute"
        style={{
          ...pos(536, 196, 328, duas ? 246 : 190),
          boxSizing: 'border-box',
          padding: '12px 16px',
          borderRadius: 26,
          background: '#fff',
          boxShadow: `0 0 0 3px ${tema.light}`,
          zIndex: 5,
        }}
      >
        <RotuloN3 cor={tema.deep} tamanho={17}>
          {duas ? 'Some todos' : `Agora os números de ${numeros[0]} a ${numeros[8]}`}
        </RotuloN3>
        <div aria-hidden="true" className="flex" style={{ gap: 4, marginTop: 8 }}>
          {numeros.map((n) => (
            <span
              key={n}
              className="grid place-items-center"
              style={{
                ...BALOO,
                width: n >= 10 ? 29 : 25,
                height: 30,
                borderRadius: 8,
                background: tema.bg,
                color: tema.deep,
                fontSize: 18,
              }}
            >
              {n}
            </span>
          ))}
        </div>
        {duas ? (
          <>
            <LinhaN3 tamanho={28} style={{ marginTop: 10 }}>
              {numeros[0]} + {numeros[1]} + … + {numeros[8]} =
              {lacuna(0, 'Lacuna da soma de todos', 46, 60, 36)}
            </LinhaN3>
            <div style={{ height: 2, background: tema.light, margin: '10px 0 6px' }} />
            <RotuloN3 cor={tema.deep} tamanho={17}>
              Reparta em 3 linhas
            </RotuloN3>
            <LinhaN3 tamanho={34} style={{ marginTop: 6 }}>
              {total} ÷ 3 ={lacuna(1, 'Lacuna da soma da linha', 50, 64, 40)}
            </LinhaN3>
          </>
        ) : (
          <LinhaN3 tamanho={30} style={{ marginTop: 16 }}>
            cada linha ={lacuna(0, 'Lacuna da soma da linha', 50, 64, 40)}
          </LinhaN3>
        )}
      </div>

      {on && soltas.length ? (
        <RotuloN3 cor={tema.deep} tamanho={17} style={{ ...pos(540, trayY - 26), zIndex: 6 }}>
          peças que faltam
        </RotuloN3>
      ) : null}
      {on
        ? soltas.map(({ valor, peca }) => {
            const escolhida = sel === peca
            const bound = drag.bind(`peca-${peca}`, parado)
            return (
              <div key={valor} style={{ ...pos(540 + peca * 100, trayY, PEC, PEC), zIndex: 20 }}>
                <button
                  type="button"
                  aria-label={`Peça ${valor}`}
                  aria-pressed={escolhida}
                  disabled={parado}
                  onPointerDown={bound.onPointerDown}
                  onPointerMove={bound.onPointerMove}
                  onPointerUp={bound.onPointerUp}
                  onPointerCancel={bound.onPointerCancel}
                  onClick={drag.tap(() => tocaPeca(peca))}
                  className="border-0 p-0"
                  style={{
                    ...BALOO,
                    width: PEC,
                    height: PEC,
                    borderRadius: 20,
                    background: '#ffffff',
                    fontSize: 50,
                    color: tema.deep,
                    touchAction: 'none',
                    cursor: parado ? 'default' : 'grab',
                    boxShadow: escolhida
                      ? `0 0 0 5px ${N3_COR.tinta}, 0 7px 0 5px ${N3_COR.tinta}`
                      : `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`,
                    ...bound.style,
                  }}
                >
                  {valor}
                </button>
              </div>
            )
          })
        : null}
      <TecladoAula teclado={teclado} tema={tema} disabled={parado} left={848} top={150} />
    </QuadroAula>
  )
}
