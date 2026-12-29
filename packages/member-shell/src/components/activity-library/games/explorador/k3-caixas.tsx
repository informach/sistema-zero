'use client'

import type { FaiscaGamePlayOf } from '@sistemazero/core/activity-games'
import {
  aulaConCaixasCheias,
  aulaConCaixasConta,
  aulaConCaixasPassos,
  aulaConCaixasPior,
  k3PassoAtual,
} from '@sistemazero/core/activity-games/explorador/k3'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import {
  K3_COR,
  K3Estilos,
  K3Lacuna,
  K3Linha,
  K3Rotulo,
  K3Texto,
  k3Limpo,
  useK3Teclado,
} from './k3-comum'
import { QuadroAula, registroCom, TecladoAula, temaAula } from './kit-aulas'
import { BALOO, em } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { useX3Arrasto } from './x3-comum'

/**
 * Aula 15 · O pior caso (protótipo `C15-Caixas`, base: E13 momento 2). As caixas abertas em cima e
 * o montinho de peças embaixo. Arrastar a peça para a caixa, tocar na peça e na caixa, ou só tocar
 * na caixa (põe a primeira do montinho). Pôr a mais numa caixa enquanto outra tem menos: o servidor
 * diz o porquê, a caixa treme (`caixa-N`) e as que têm menos acendem (`espalhar`); a peça volta no
 * toque seguinte. Momento 1: no pior caso o teclado abre “3 + 3 = ☐”; a peça seguinte garante e
 * vem “6 + 1 = ☐”. Momento 2: o pior caso, a peça que garante e “Quantas peças garantem 4? ☐☐”.
 */

type Props = ExploradorGameProps<'aula_con_caixas'>
type Play = FaiscaGamePlayOf<'aula_con_caixas'>

const CORES = ['#1b5cf3', '#0f9a55', '#ffc02e', '#6d3bf5', '#f368a6', '#ff8a3d']
const SOMBRAS = ['#1343b8', '#0a6e3c', '#c98d00', '#4b22c9', '#c2477f', '#c95f17']
/** As caixas: o topo e a altura. */
const BOX_Y = 84
const BOX_H = 170

/**
 * O desenho do protótipo: poucas caixas (momento 1) ou muitas (momento 2). O momento 1 com 3 caixas
 * (o Visionário 13) cabe à esquerda do registro, que começa em 548: caixas de 150, montinho em
 * fileiras de 6.
 */
function desenho(caixas: number, m1 = false, pecas = 0) {
  // O momento 1 com 4 a 6 caixas (o Inventor 15 tem 5): as caixas em cima, como no momento 2, e
  // embaixo o montinho à esquerda (5 por fileira, até 16 peças) e o registro à direita dele, em
  // `REG_MUITAS`; nada passa de 816, onde começa o teclado.
  if (m1 && caixas >= 4)
    return {
      ...caixasEmCima(caixas),
      ps: 48,
      casa: (i: number) => ({ x: 62 + (i % 5) * 64, y: 330 + Math.floor(i / 5) * 52 }),
      bandeja: { x: 48, y: 316, w: 332, h: 224 },
    }
  // Momento 1 com 3 caixas e mais de 12 peças: 3 fileiras de 6, peças de 48.
  if (m1 && caixas === 3 && pecas > 12)
    return {
      w: 150,
      gap: 16,
      x0: 40,
      ps: 48,
      casa: (i: number) => ({ x: 68 + (i % 6) * 70, y: 328 + Math.floor(i / 6) * 60 }),
      bandeja: { x: 48, y: 316, w: 460, h: 196 },
    }
  if (m1 && caixas === 3)
    return {
      w: 150,
      gap: 16,
      x0: 40,
      ps: 56,
      casa: (i: number) => ({ x: 68 + (i % 6) * 70, y: 334 + Math.floor(i / 6) * 72 }),
      bandeja: { x: 48, y: 316, w: 460, h: 164 },
    }
  // Duas caixas com mais de 8 peças (o Arquiteto 5 tem 10): 5 por fileira e peças de 56 até 10;
  // 6 por fileira e peças de 48 acima disso. Até 8 peças, como sempre.
  if (caixas <= 2 && pecas > 10)
    return {
      w: 200,
      gap: 40,
      x0: 60,
      ps: 48,
      casa: (i: number) => ({ x: 74 + (i % 6) * 70, y: 342 + Math.floor(i / 6) * 58 }),
      bandeja: { x: 48, y: 320, w: 448, h: 196 },
    }
  if (caixas <= 2 && pecas > 8)
    return {
      w: 200,
      gap: 40,
      x0: 60,
      ps: 56,
      casa: (i: number) => ({ x: 74 + (i % 5) * 84, y: 342 + Math.floor(i / 5) * 80 }),
      bandeja: { x: 48, y: 320, w: 448, h: 196 },
    }
  if (caixas <= 2)
    return {
      w: 200,
      gap: 40,
      x0: 60,
      ps: 64,
      casa: (i: number) => ({ x: 74 + (i % 4) * 100, y: 342 + Math.floor(i / 4) * 86 }),
      bandeja: { x: 48, y: 320, w: 448, h: 196 },
    }
  return {
    ...caixasEmCima(caixas),
    ps: 56,
    casa: (i: number) => ({ x: 68 + (i % 8) * 70, y: 334 + Math.floor(i / 8) * 72 }),
    bandeja: { x: 48, y: 316, w: 572, h: 164 },
  }
}

/**
 * As caixas em fila no alto (3 ou mais caixas no momento 2, 4 ou mais no momento 1): 6 caixas têm
 * 118 de largura, para a última terminar em 808, antes do teclado (em 832).
 */
function caixasEmCima(caixas: number) {
  if (caixas >= 6) return { w: 118, gap: 12, x0: 40 }
  return { w: caixas >= 5 ? 140 : 170, gap: caixas >= 5 ? 16 : 22, x0: 40 }
}
/**
 * O registro do momento 1 com 4 a 6 caixas: à direita do montinho, abaixo das caixas, em Baloo 30
 * (24 com 6 caixas: “4 + 4 + 4 + 4 + 4 + 4 = ☐☐” termina em ~805, antes do teclado).
 */
const REG_MUITAS = { x: 400, y: 330, rotulo: 304, postas: { x: 676, y: 412, w: 140, h: 112 } }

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
  const tema = temaAula(config.tema)
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const { caixas: nb, limite, pecas: np } = config
  const m1 = config.lacunas.length === 2
  const d = desenho(nb, m1, np)
  /** Momento 1 com 4 a 6 caixas: o registro vai embaixo, à direita do montinho. */
  const muitas = m1 && nb >= 4
  const bx = (b: number) => d.x0 + b * (d.w + d.gap)
  const pior = aulaConCaixasPior(config)
  const garante = pior + 1
  const [sel, setSel] = useState<number | null>(null)

  /** A peça que passou do limite cedo volta ao montinho no toque seguinte. */
  const cheias = aulaConCaixasCheias(config, play.postas)
  const base: Play = {
    ...play,
    postas: cheias.length ? play.postas.slice(0, -1) : play.postas,
    registro: k3Limpo(play.registro, marks),
  }
  const passos = aulaConCaixasPassos(config, base)
  const atual = k3PassoAtual(passos, base.registro)
  const passoAtual = passos[atual]
  const aberta = !parado && passoAtual?.tipo === 'lacuna' ? passoAtual.indice : null
  /** O passo da peça que garante (o 3º do momento 1, o 2º do momento 2). */
  const passoMais = m1 ? 2 : 1
  const podePor = !parado && (atual === 0 || atual === passoMais)
  const fimM2 = !m1 && atual >= 2
  const teclado = useK3Teclado({
    aberta,
    max: config.lacunas[aberta ?? 0] ?? 2,
    onSay,
    onPronto: (indice, valor) =>
      decide({ ...base, registro: registroCom(base.registro, indice, valor) }),
  })

  const total = play.postas.length
  const conta = aulaConCaixasConta(config, play.postas)
  const postas = new Set(play.postas.map((p) => p.peca))
  const livres = Array.from({ length: np }, (_, i) => i).filter((i) => !postas.has(i))
  const livresBase = Array.from({ length: np }, (_, i) => i).filter(
    (i) => !base.postas.some((p) => p.peca === i),
  )

  function ocupado() {
    if (aberta !== null) onSay('Primeiro complete o registro com o teclado.')
  }
  function por(peca: number, caixa: number) {
    if (!podePor) {
      ocupado()
      return
    }
    const next: Play = { ...base, postas: [...base.postas, { peca, caixa }] }
    setSel(null)
    const t = next.postas.length
    if (aulaConCaixasCheias(config, next.postas).length || t === pior || t === garante) {
      decide(next)
      return
    }
    onPlay(next)
    if (t === 1 && limite > 1) onSay(`Isso. Continue: sem deixar ${limite + 1} numa caixa.`)
  }
  function tocarCaixa(b: number) {
    if (parado) return
    if (!podePor) {
      ocupado()
      return
    }
    const peca = sel ?? livresBase[0]
    if (peca === undefined) return
    por(peca, b)
  }
  function tocarPeca(i: number) {
    if (parado) return
    if (!podePor) {
      ocupado()
      return
    }
    setSel(i)
    onSay('Agora toque numa caixa.')
  }
  /** Em que caixa a peça cai se for solta agora. */
  function alvoDe(item: string, dx: number, dy: number): number | null {
    const p = d.casa(Number(item.slice('peca-'.length)))
    const cx = p.x + dx + d.ps / 2
    const cy = p.y + dy + d.ps / 2
    for (let b = 0; b < nb; b++) {
      const x = bx(b)
      if (cx > x - 10 && cx < x + d.w + 10 && cy > BOX_Y - 20 && cy < BOX_Y + BOX_H + 30) return b
    }
    return null
  }
  const drag = useX3Arrasto((item, dx, dy) => {
    if (parado) return
    const b = alvoDe(item, dx, dy)
    if (b !== null) por(Number(item.slice('peca-'.length)), b)
  })
  const aceso = drag.previa(alvoDe)

  const reg = base.registro
  const linhas: { indice: number; txt: string }[] = m1
    ? [
        ...(atual >= 1
          ? [{ indice: 0, txt: `${Array<number>(nb).fill(limite).join(' + ')} =` }]
          : []),
        ...(atual >= 3 ? [{ indice: 1, txt: `${reg[0] ?? ''} + 1 =` }] : []),
      ]
    : fimM2
      ? [{ indice: 0, txt: `Quantas peças garantem ${limite + 1}?` }]
      : []
  const primeiraLivre = livresBase[0]

  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={atual < passoMais ? 0 : atual === passoMais ? 1 : 2}
      onPlay={onPlay}
      onDecide={onDecide}
    >
      <K3Estilos />
      <span
        aria-hidden="true"
        style={{
          ...em(d.bandeja.x, d.bandeja.y, d.bandeja.w, d.bandeja.h),
          boxSizing: 'border-box',
          borderRadius: 28,
          background: tema.bg,
          border: `3px solid ${tema.light}`,
          opacity: fimM2 ? 0 : 1,
        }}
      />
      {conta.map((n, b) => {
        const x = bx(b)
        const ruim = marks.has(`caixa-${b}`) && cheias.includes(b)
        const menor = marks.has('espalhar') && cheias.length > 0 && n < limite
        const cheia = n > limite
        const esc = d.w / 200
        // Na caixa estreita (6 caixas), as duas colunas de peças ficam lado a lado, sem se cobrir.
        const passoBola = d.w < 140 ? 50 : 58 * esc
        const bolaX = d.w < 140 ? d.w / 2 - 49 : d.w / 2 - 52 * esc - 4
        const bolas = play.postas.filter((p) => p.caixa === b)
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as caixas são fixas
            key={b}
            type="button"
            data-fg-alvo={aceso === b ? '' : undefined}
            aria-label={`Caixa ${b + 1}, com ${n}`}
            disabled={parado}
            onClick={() => tocarCaixa(b)}
            className={cn('border-0 bg-transparent p-0', ruim && 'fg-wrong')}
            style={{
              ...em(x, BOX_Y, d.w, BOX_H),
              cursor: parado ? 'default' : 'pointer',
              zIndex: 6,
            }}
          >
            <svg
              width={d.w}
              height={BOX_H}
              viewBox={`0 0 200 ${BOX_H}`}
              preserveAspectRatio="none"
              aria-hidden="true"
              style={em(0, 0)}
            >
              <path
                d="M14 30 L34 8 H166 L186 30 Z"
                fill={ruim ? K3_COR.vermelhoClaro : tema.light}
                stroke={tema.step}
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <rect
                x="14"
                y="30"
                width="172"
                height="132"
                rx="14"
                fill={ruim ? K3_COR.vermelhoClaro : menor ? K3_COR.creme : '#fff'}
                stroke={
                  ruim
                    ? K3_COR.vermelho
                    : menor
                      ? K3_COR.amareloForte
                      : cheia
                        ? K3_COR.verde
                        : tema.main
                }
                strokeWidth={ruim || menor || cheia ? 7 : 4}
              />
            </svg>
            {bolas.map((p, j) => (
              <span
                key={p.peca}
                aria-hidden="true"
                className="fg-k3-chega rounded-full"
                style={{
                  ...em(
                    Math.round(bolaX + (j % 2) * passoBola),
                    BOX_H - 20 - (Math.floor(j / 2) + 1) * 52,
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
              ...em(bx(b) + d.w / 2 - 28, BOX_Y + BOX_H + 6, 56, 40),
              ...BALOO,
              borderRadius: 14,
              background: cheia ? K3_COR.verde : tema.light,
              color: cheia ? '#fff' : tema.deep,
              fontSize: 28,
              zIndex: 6,
            }}
          >
            {n}
          </span>
        )
      })}
      {fimM2
        ? null
        : livres.map((i) => {
            const p = d.casa(i)
            const arrastando = drag.arrasto?.item === `peca-${i}`
            const brilha = podePor && atual === passoMais && i === primeiraLivre && !arrastando
            return (
              <button
                key={i}
                type="button"
                aria-label="Peça"
                aria-pressed={sel === i}
                disabled={parado}
                {...drag.bind(`peca-${i}`, !podePor)}
                onClick={drag.toque(() => tocarPeca(i))}
                className={cn('rounded-full border-0 p-0', brilha && 'fg-k3-brilha')}
                style={{
                  ...em(p.x, p.y, d.ps, d.ps),
                  background: CORES[i % 6],
                  boxShadow: `inset 0 -7px 0 ${SOMBRAS[i % 6]}, inset 0 6px 0 rgba(255,255,255,.4)${sel === i ? `, 0 0 0 5px ${K3_COR.tinta}` : ''}`,
                  touchAction: 'none',
                  cursor: podePor ? 'grab' : 'default',
                  zIndex: arrastando ? 50 : 20,
                  transform: arrastando
                    ? `translate(${drag.arrasto?.dx ?? 0}px, ${drag.arrasto?.dy ?? 0}px) scale(1.1)`
                    : undefined,
                  transition: arrastando ? 'none' : 'left .2s ease, top .2s ease',
                }}
              />
            )
          })}

      {aberta === null ? (
        <div
          role="status"
          aria-label={`Postas: ${total}`}
          className="flex flex-col items-center justify-center"
          style={{
            ...(muitas
              ? em(
                  REG_MUITAS.postas.x,
                  REG_MUITAS.postas.y,
                  REG_MUITAS.postas.w,
                  REG_MUITAS.postas.h,
                )
              : em(m1 ? 548 : 636, m1 ? 358 : 326, 170, 112)),
            boxSizing: 'border-box',
            borderRadius: 26,
            background: '#fff',
            boxShadow: `0 0 0 3px ${tema.light}`,
            zIndex: 6,
          }}
        >
          <span style={{ ...BALOO, fontSize: 24, lineHeight: 1, color: tema.deep }}>postas</span>
          <span style={{ ...BALOO, fontSize: 56, lineHeight: 1, color: tema.main }}>{total}</span>
        </div>
      ) : null}

      {linhas.length === 0 ? (
        <span
          aria-hidden="true"
          style={{
            ...(muitas
              ? em(REG_MUITAS.x, REG_MUITAS.rotulo + 12, 416)
              : // Momento 2: à direita da última caixa (com 6 caixas, ela termina em 808).
                em(m1 ? 548 : Math.max(812, bx(nb - 1) + d.w + 8), 88, m1 ? 520 : 300)),
            ...BALOO,
            fontSize: 28,
            lineHeight: 1.1,
            color: tema.deep,
            zIndex: 6,
          }}
        >
          Quantas peças garantem {limite + 1} numa mesma caixa, com {nb} caixas?
        </span>
      ) : m1 ? (
        <K3Rotulo
          left={muitas ? REG_MUITAS.x : 548}
          top={muitas ? REG_MUITAS.rotulo : 84}
          cor={tema.deep}
        >
          Registro
        </K3Rotulo>
      ) : null}
      {linhas.map((linha, i) => (
        <K3Linha
          key={linha.indice}
          left={muitas ? REG_MUITAS.x : m1 ? 548 : 40}
          top={(muitas ? REG_MUITAS.y : m1 ? 110 : 358) + i * 82}
        >
          <K3Texto cor={K3_COR.tinta} tamanho={muitas ? (nb >= 6 ? 24 : 30) : m1 ? 36 : 34}>
            {linha.txt}
          </K3Texto>
          <K3Lacuna
            teclado={teclado}
            indice={linha.indice}
            max={config.lacunas[linha.indice] ?? 2}
            valor={play.registro[linha.indice]}
            marks={marks}
            aberta={aberta === linha.indice}
            tema={tema}
          />
        </K3Linha>
      ))}
      <TecladoAula teclado={teclado} tema={tema} disabled={parado} />
    </QuadroAula>
  )
}
