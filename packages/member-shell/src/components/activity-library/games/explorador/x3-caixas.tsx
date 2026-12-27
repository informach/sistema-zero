'use client'

import type { FaiscaGamePlayOf } from '@sistemazero/core/activity-games'
import {
  aulaExpCaixasCheias,
  aulaExpCaixasConta,
} from '@sistemazero/core/activity-games/explorador/x3'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { BALOO, em, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import {
  useX3Arrasto,
  X3_COR,
  X3_LARANJA,
  X3Cartas,
  X3Contador,
  X3Prancha,
  X3Rotulo,
} from './x3-comum'

/**
 * Aula 13 · O pior caso nas caixas (protótipo `E13-Caixas`). As caixas abertas em cima e o
 * montinho de peças embaixo. Arrastar a peça para a caixa, tocar na peça e na caixa, ou só tocar
 * na caixa (põe a primeira do montinho). Pôr a mais numa caixa enquanto outra tem menos confere na
 * hora: a caixa treme (`caixa-N`), as que têm menos acendem (`espalhar`) e a peça volta no toque
 * seguinte. Com todas no limite, a próxima peça brilha (“E esta?”); ela garante: no momento 1 é a
 * festa; no 2 o contador “postas” some e vem “quantas peças garantem?” (`etapa-2`).
 */

type Props = ExploradorGameProps<'aula_exp_caixas'>
type Play = FaiscaGamePlayOf<'aula_exp_caixas'>
const T = X3_LARANJA

const CORES = ['#1b5cf3', '#0f9a55', '#ffc02e', '#6d3bf5', '#f368a6', '#ff8a3d']
const SOMBRAS = ['#1343b8', '#0a6e3c', '#c98d00', '#4b22c9', '#c2477f', '#c95f17']
/** As caixas (na área do protótipo): o topo e a altura. */
const BOX_Y = 38
const BOX_H = 170

export function CaixasGame({
  config,
  play,
  disabled,
  marks,
  mode,
  onPlay,
  onDecide,
  onSay,
}: Props) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const { caixas: nb, limite, pecas: np } = config
  const [ref, retrato] = useRetrato(740)
  const colunas = retrato ? Math.ceil(nb / 2) : nb
  const largura = retrato ? 700 : 1152
  const w = nb >= 5 ? 180 : 200
  const gap = nb >= 5 ? 24 : 40
  const bx = (b: number) => {
    const qtd = b < colunas ? colunas : nb - colunas
    return (largura - qtd * w - (qtd - 1) * gap) / 2 + (b % colunas) * (w + gap)
  }
  const by = (b: number) => (retrato ? 20 + Math.floor(b / colunas) * 230 : BOX_Y)
  const umaFila = np <= 8
  const ps = retrato ? 84 : umaFila ? 72 : 60
  const passoX = retrato ? 104 : umaFila ? 92 : 72
  const porFila = retrato ? Math.min(6, np) : umaFila ? np : 8
  const larguraFila = porFila * passoX - (passoX - ps)
  const fila0 = largura / 2 - larguraFila / 2
  const casaPeca = (i: number) =>
    retrato
      ? { x: fila0 + (i % porFila) * passoX, y: 519 + Math.floor(i / porFila) * 104 }
      : umaFila
        ? { x: fila0 + i * passoX, y: 322 }
        : { x: fila0 + (i % 8) * passoX, y: 308 + Math.floor(i / 8) * 76 }

  const pior = nb * limite
  const garante = pior + 1
  const total = play.postas.length
  const conta = aulaExpCaixasConta(config, play.postas)
  const cheias = aulaExpCaixasCheias(config, play.postas)
  const pergunta = Boolean(config.cartas) && total === garante
  const passou = disabled && total === garante && (!config.cartas || play.resposta === garante)
  const [sel, setSel] = useState<number | null>(null)
  const postas = new Set(play.postas.map((p) => p.peca))
  const livres = Array.from({ length: np }, (_, i) => i).filter((i) => !postas.has(i))

  /** A jogada sem a peça que passou cedo (ela volta ao montinho; as outras ficam). */
  const limpa = (): Play => (cheias.length ? { ...play, postas: play.postas.slice(0, -1) } : play)

  function por(peca: number, caixa: number) {
    if (parado) return
    if (pergunta) {
      onSay('Agora responda nos cartões.')
      return
    }
    const base = limpa()
    if (base.postas.length >= garante) return
    const next: Play = { ...base, postas: [...base.postas, { peca, caixa }] }
    setSel(null)
    const t = next.postas.length
    if (aulaExpCaixasCheias(config, next.postas).length || t === garante) {
      decide(next)
      return
    }
    onPlay(next)
    if (t === pior)
      onSay(limite === 1 ? 'Uma em cada caixa. E esta?' : `Todas com ${limite}. E a próxima peça?`)
    else if (limite > 1 && t === 1) onSay(`Isso. Continue: sem deixar ${limite + 1} numa caixa.`)
  }
  function tocarCaixa(b: number) {
    if (parado) return
    if (pergunta) {
      onSay('Agora responda nos cartões.')
      return
    }
    // Sem peça escolhida, vai a primeira do montinho (a que voltou também conta como livre).
    const livresAgora = livres.concat(cheias.length ? [play.postas.at(-1)?.peca ?? -1] : [])
    const peca = sel ?? livresAgora.filter((i) => i >= 0).sort((a, c) => a - c)[0]
    if (peca === undefined) return
    por(peca, b)
  }
  function tocarPeca(i: number) {
    if (parado) return
    if (pergunta) {
      onSay('Agora responda nos cartões.')
      return
    }
    setSel(i)
    onSay('Agora toque numa caixa.')
  }
  /** Em que caixa a peça cai se for solta agora. */
  function alvoDe(item: string, dx: number, dy: number): number | null {
    const p = casaPeca(Number(item.slice('peca-'.length)))
    const cx = p.x + dx + ps / 2
    const cy = p.y + dy + ps / 2
    for (let b = 0; b < nb; b++) {
      const x = bx(b)
      if (cx > x - 10 && cx < x + w + 10 && cy > by(b) - 20 && cy < by(b) + BOX_H + 40) return b
    }
    return null
  }
  const drag = useX3Arrasto((item, dx, dy) => {
    const b = alvoDe(item, dx, dy)
    if (b !== null) por(Number(item.slice('peca-'.length)), b)
  })
  const aceso = drag.previa(alvoDe)

  const primeiraLivre = livres[0]
  const bandejaX = fila0 - 24
  const bandejaW = larguraFila + 48

  return (
    <div ref={ref} className="w-full min-w-0">
      <X3Prancha tema={T} largura={largura} altura={retrato ? (umaFila ? 671 : 891) : undefined}>
        <span
          aria-hidden="true"
          style={{
            ...em(
              bandejaX,
              retrato ? 494 : 284,
              bandejaW,
              retrato ? (umaFila ? 134 : 238) : umaFila ? 150 : 176,
            ),
            boxSizing: 'border-box',
            borderRadius: 28,
            background: T.bg,
            border: `3px solid ${T.light}`,
            opacity: pergunta ? 0 : 1,
          }}
        />
        {conta.map((n, b) => {
          const x = bx(b)
          const ruim = marks.has(`caixa-${b}`) && cheias.includes(b)
          const menor = marks.has('espalhar') && cheias.length > 0 && n < limite
          const cheia = n > limite
          const esc = w / 200
          const bolas = play.postas.filter((p) => p.caixa === b)
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: as caixas são fixas
              key={b}
              type="button"
              data-fg-alvo={aceso === b ? '' : undefined}
              aria-label={`Caixa ${b + 1}, com ${n}`}
              disabled={parado || pergunta}
              onClick={() => tocarCaixa(b)}
              className={cn('border-0 bg-transparent p-0', ruim && 'fg-wrong')}
              style={{
                ...em(x, by(b), w, BOX_H),
                cursor: parado ? 'default' : 'pointer',
                zIndex: 6,
              }}
            >
              <svg
                width={w}
                height={BOX_H}
                viewBox={`0 0 200 ${BOX_H}`}
                preserveAspectRatio="none"
                aria-hidden="true"
                style={em(0, 0)}
              >
                <path
                  d="M14 30 L34 8 H166 L186 30 Z"
                  fill={ruim ? X3_COR.vermelhoClaro : T.light}
                  stroke={T.step}
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <rect
                  x="14"
                  y="30"
                  width="172"
                  height="132"
                  rx="14"
                  fill={ruim ? X3_COR.vermelhoClaro : menor ? X3_COR.creme : '#fff'}
                  stroke={
                    ruim
                      ? X3_COR.vermelho
                      : menor
                        ? X3_COR.amareloForte
                        : cheia
                          ? X3_COR.verde
                          : T.main
                  }
                  strokeWidth={ruim || menor || cheia ? 7 : 4}
                />
              </svg>
              {bolas.map((p, j) => (
                <span
                  key={p.peca}
                  aria-hidden="true"
                  className="fg-x3-chega rounded-full"
                  style={{
                    ...em(
                      Math.round(w / 2 - 52 * esc - 4 + (j % 2) * 58 * esc),
                      150 - 8 - (Math.floor(j / 2) + 1) * 52,
                      48,
                      48,
                    ),
                    background: CORES[p.peca % 6],
                    boxShadow: `inset 0 -6px 0 ${SOMBRAS[p.peca % 6]}, inset 0 5px 0 rgba(255,255,255,.4)`,
                  }}
                />
              ))}
            </button>
          )
        })}
        {conta.map((n, b) => {
          const cheia = n > limite
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: as caixas são fixas
              key={b}
              aria-hidden="true"
              className="grid place-items-center"
              style={{
                ...em(bx(b) + w / 2 - 28, by(b) + BOX_H + 6, 56, 40),
                ...BALOO,
                borderRadius: 14,
                background: cheias.includes(b) ? X3_COR.vermelho : cheia ? X3_COR.verde : T.light,
                color: cheia ? '#fff' : T.deep,
                fontSize: retrato ? 35 : 28,
                zIndex: 6,
              }}
            >
              {n}
            </span>
          )
        })}
        {pergunta
          ? null
          : livres.map((i) => {
              const p = casaPeca(i)
              const arrastando = drag.arrasto?.item === `peca-${i}`
              const brilha = total === pior && i === primeiraLivre && !arrastando
              return (
                <button
                  key={i}
                  type="button"
                  aria-label="Peça"
                  aria-pressed={sel === i}
                  disabled={parado}
                  {...drag.bind(`peca-${i}`, parado)}
                  onClick={drag.toque(() => tocarPeca(i))}
                  className={cn('rounded-full border-0 p-0', brilha && 'fg-x3-brilha')}
                  style={{
                    ...em(p.x, p.y, ps, ps),
                    background: CORES[i % 6],
                    boxShadow: `inset 0 -7px 0 ${SOMBRAS[i % 6]}, inset 0 6px 0 rgba(255,255,255,.4)${sel === i ? `, 0 0 0 5px ${X3_COR.tinta}` : ''}`,
                    touchAction: 'none',
                    cursor: 'grab',
                    zIndex: arrastando ? 50 : 20,
                    transform: arrastando
                      ? `translate(${drag.arrasto?.dx ?? 0}px, ${drag.arrasto?.dy ?? 0}px) scale(1.1)`
                      : undefined,
                    transition: arrastando ? 'none' : 'left .2s ease, top .2s ease',
                  }}
                />
              )
            })}
        {config.cartas && !pergunta ? (
          <X3Contador
            rotulo="postas"
            valor={String(total)}
            x={retrato ? 255 : 920}
            y={retrato ? 744 : 308}
            w={190}
            h={130}
            tema={T}
          />
        ) : null}
        {pergunta && config.cartas ? (
          <>
            <X3Rotulo
              x={retrato ? 130 : 196}
              y={retrato ? 552 : 306}
              tamanho={retrato ? 41 : 30}
              cor={T.deep}
            >
              Qual é o menor total?
            </X3Rotulo>
            <X3Cartas
              opcoes={config.cartas}
              escolha={play.resposta}
              marks={marks}
              certa={passou}
              disabled={parado}
              onPick={(resposta) => decide({ ...play, resposta })}
              tema={T}
              x={retrato ? 137 : 196}
              y={retrato ? 635 : 358}
              rotulo={`Qual é o menor total de peças que garante pelo menos ${limite + 1} em uma mesma caixa?`}
            />
          </>
        ) : null}
      </X3Prancha>
    </div>
  )
}
