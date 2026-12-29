'use client'

import { useState } from 'react'
import { useFaiscaDrag } from '../faisca-game-kit'
import { useTemporizadores } from './a1-pecas'
import { arrastavel, pos } from './a3-comum'
import { BALOO, NUNITO, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { ANEL_X4, AreaX4, CartasX4, LARANJA, TREME_X4, X4_COR } from './x4-pecas'

/**
 * Aula 15 · Guardar em caixas (protótipo `E15-Guardar`). Tocar em uma caixa guarda até o limite. Uma peça por toque ou por arraste.
 * Na primeira rodada, conte todas as usadas. Na segunda, só as cheias.
 */

const T = LARANJA

function Peca() {
  return (
    <svg
      width="46"
      height="46"
      viewBox="0 0 46 46"
      aria-hidden="true"
      style={{ position: 'absolute', left: 4, top: 4 }}
    >
      <rect
        x="3"
        y="3"
        width="40"
        height="40"
        rx="9"
        fill="#ffc02e"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <path d="M10 12 H 26" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".6" />
    </svg>
  )
}

const caixaPos = (k: number) => ({ x: 424 + (k % 4) * 186, y: 136 + Math.floor(k / 4) * 170 })
const pecaPos = (i: number) => ({ x: 52 + (i % 6) * 56, y: 176 + Math.floor(i / 6) * 56 })
const lugarPos = (cabe: number, j: number) =>
  cabe <= 3
    ? { x: 14 + j * 50 + (3 - cabe) * 25, y: 39 }
    : { x: 14 + (j % 3) * 50 + (j >= 3 ? 25 : 0), y: 12 + Math.floor(j / 3) * 52 }

export function GuardarGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_guardar'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const { cabe, pecas } = config
  const caixas = play.caixas
  const guardadas = caixas.reduce((a, b) => a + b, 0)
  const pilha = pecas - guardadas
  const fase = pilha === 0 || marks.has('etapa-2') ? 'cartas' : 'guardar'
  const [ref, retrato] = useRetrato(740)
  const soCheias = config.pergunta === 'cheias'
  const pergunta = soCheias ? 'Quantas caixas ficaram cheias?' : 'Quantas caixas você usou?'
  const certa = caixas.filter((q) => (soCheias ? q === cabe : q > 0)).length
  const [treme, setTreme] = useState<number | null>(null)
  const [pisca, setPisca] = useState(false)
  const timers = useTemporizadores()
  const aberta = caixas.findIndex((q) => q > 0 && q < cabe)
  const atual = aberta >= 0 ? aberta : caixas.indexOf(0)

  function tremer(k: number) {
    setTreme(k)
    timers.depois(() => setTreme(null), 900)
  }
  function guardar(k: number, quantas: 'uma' | 'encher') {
    if (parado) return
    if (fase !== 'guardar') {
      onSay(pergunta)
      return
    }
    const q = caixas[k] ?? 0
    if (q >= cabe) {
      onSay(`Essa caixa já está cheia: cabem só ${cabe}.`)
      tremer(k)
      return
    }
    if (aberta >= 0 && aberta !== k) {
      onSay('Termine de encher a caixa que você começou.')
      tremer(aberta)
      return
    }
    const vao = Math.min(quantas === 'uma' ? 1 : cabe - q, pilha)
    const novas = caixas.map((n, i) => (i === k ? n + vao : n))
    const next = { ...play, caixas: novas }
    const resta = pilha - vao
    setPisca(false)
    if (resta === 0) return decide(next)
    onPlay(next)
    if (novas[k] !== undefined && novas[k] < cabe) return onSay('Essa caixa ainda tem lugar.')
    if (resta < cabe) {
      setPisca(true)
      timers.depois(() => setPisca(false), 2000)
      return onSay(
        resta === 1
          ? 'Falta uma peça. Toque em outra caixa vazia.'
          : `Faltam ${resta} peças. Toque em outra caixa vazia.`,
      )
    }
    const cheias = novas.filter((n) => n === cabe).length
    onSay(`${cheias} ${cheias === 1 ? 'caixa cheia' : 'caixas cheias'}. Sobram ${resta} peças.`)
  }
  const drag = useFaiscaDrag((_item, alvo) => {
    if (alvo.startsWith('caixa-')) guardar(Number(alvo.slice(6)), 'uma')
  })

  return (
    <div ref={ref} className="w-full min-w-0">
      <AreaX4
        tema={T}
        largura={retrato ? 768 : undefined}
        altura={retrato ? 772 : undefined}
        label="Guardar as peças nas caixas"
      >
        <div
          aria-hidden="true"
          style={{
            ...pos(40, 128, retrato ? 736 : 360, retrato ? 232 : 412),
            borderRadius: 26,
            background: X4_COR.madeira,
            boxShadow: 'inset 0 0 0 4px #c9a978',
          }}
        />
        <span
          role="status"
          aria-label={`${pilha} peças no montinho`}
          style={{ ...pos(60, 136), ...NUNITO, fontSize: 22, color: T.deep }}
        >
          peças: <b style={{ ...BALOO, fontSize: 30 }}>{pilha}</b>
        </span>
        {Array.from({ length: pilha }, (_, i) => {
          const p = retrato
            ? { x: 72 + (i % 12) * 56, y: 178 + Math.floor(i / 12) * 56 }
            : pecaPos(i)
          const bound = drag.bind(`peca-${i}`, parado || fase !== 'guardar')
          const props = arrastavel(bound, {
            ...pos(p.x, p.y, 56, 56),
            border: 0,
            padding: 0,
            background: 'transparent',
            borderRadius: 12,
            cursor: 'grab',
            zIndex: 20,
            animation: pisca ? 'fg-pulso 1s ease 2' : undefined,
          })
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: as peças do montinho são iguais
              key={i}
              type="button"
              aria-label="Peça solta"
              disabled={parado}
              onClick={drag.tap(() => {
                if (atual >= 0) guardar(atual, 'uma')
              })}
              onPointerDown={props.onPointerDown}
              onPointerMove={props.onPointerMove}
              onPointerUp={props.onPointerUp}
              onPointerCancel={props.onPointerCancel}
              style={props.style}
            >
              <Peca />
            </button>
          )
        })}
        {caixas.map((q, k) => {
          const b = retrato
            ? { x: 44 + (k % 4) * 186, y: 384 + Math.floor(k / 4) * 170 }
            : caixaPos(k)
          const cheia = q === cabe
          const marcada = treme === k || marks.has(`caixa-${k}`)
          const quer = !parado && fase === 'guardar' && k === atual
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: as caixas são fixas, pela posição
            <div key={k}>
              <button
                type="button"
                data-fg-drop={`caixa-${k}`}
                aria-label={`Caixa ${k + 1}, ${cheia ? 'cheia' : q ? `com ${q}` : 'vazia'}`}
                disabled={parado}
                onClick={() => guardar(k, 'encher')}
                style={{
                  ...pos(b.x, b.y, 170, 120),
                  border: 0,
                  padding: 0,
                  borderRadius: 20,
                  cursor: 'pointer',
                  background: q ? X4_COR.madeira : '#fbeedd',
                  boxShadow: marcada
                    ? ANEL_X4.errado
                    : quer
                      ? ANEL_X4.alvo
                      : cheia
                        ? `0 0 0 4px ${X4_COR.verde}, 0 6px 0 4px ${X4_COR.verdeEscuro}`
                        : `0 0 0 4px ${X4_COR.madeiraBorda}, 0 6px 0 4px ${X4_COR.madeiraFundo}`,
                  animation: marcada ? TREME_X4 : undefined,
                }}
              >
                {Array.from({ length: cabe }, (_, j) => {
                  const l = lugarPos(cabe, j)
                  return (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: os lugares da caixa são fixos
                      key={j}
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        left: l.x,
                        top: l.y,
                        width: 42,
                        height: 42,
                        boxSizing: 'border-box',
                        borderRadius: 10,
                        border: j < q ? '3px solid #0f1a33' : `3px dashed ${X4_COR.madeiraBorda}`,
                        background: j < q ? X4_COR.amarelo : 'rgba(255,255,255,.75)',
                      }}
                    />
                  )
                })}
              </button>
              <span
                aria-hidden="true"
                style={{
                  ...pos(b.x, b.y + 124, 170),
                  ...NUNITO,
                  textAlign: 'center',
                  fontSize: 22,
                  color: cheia ? X4_COR.verdeEscuro : T.deep,
                }}
              >
                {cheia ? 'cheia' : q ? `${q} de ${cabe}` : 'vazia'}
              </span>
            </div>
          )
        })}
        {fase === 'cartas' ? (
          <>
            <span
              aria-hidden="true"
              style={{
                ...pos(retrato ? 38 : 352, retrato ? 744 : 548, 268),
                ...BALOO,
                fontSize: 32,
                lineHeight: 1.05,
                color: T.deep,
                textAlign: 'right',
              }}
            >
              {pergunta}
            </span>
            <CartasX4
              opcoes={config.cartas}
              escolha={play.resposta}
              marks={marks}
              certa={disabled && play.resposta === certa}
              disabled={parado}
              tema={T}
              altura={108}
              onPick={(resposta) => decide({ ...play, resposta })}
              style={pos(retrato ? 324 : 640, retrato ? 726 : 528)}
            />
          </>
        ) : null}
      </AreaX4>
    </div>
  )
}
