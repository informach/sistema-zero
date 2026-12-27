'use client'

import {
  type FaiscaGamePlayOf,
  faiscaCantoMaisPerto,
  faiscaCantoPelaCasa,
  faiscaCasasDoRetangulo,
} from '@sistemazero/core/activity-games'
import {
  type AULA_EXP_AREA_CORES,
  aulaExpAreaCasas,
  aulaExpAreaEstado,
  aulaExpAreaTamanho,
} from '@sistemazero/core/activity-games/explorador/x3'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { BALOO, em, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { useX3Arrasto, X3_COR, X3_ROXO, X3Cartas, X3Prancha, X3Rotulo } from './x3-comum'

/**
 * Aula 11 · Cobrir e contar a área (protótipo `E11-Area`).
 * Momento 1: o retângulo contornado e a bandeja com as peças. Arrastar encaixa na grade; tocar
 * escolhe a peça, tocar de novo gira, tocar num quadradinho leva a escolhida (e tocar na bandeja a
 * devolve). Passar da borda ou pôr em cima de outra confere na hora: os quadradinhos do erro ficam
 * vermelhos (`casa-x-y`), a peça treme e volta para a bandeja no toque seguinte. Coberto, os
 * quadradinhos ganham 1 a N e vem “qual é a área?” (`etapa-2`): 14 pisca o contorno, 7 mostra uma
 * linha e uma coluna.
 * Momento 2: a malha grande com o pedaço num canto. “Quantos ao todo?” (13 e 48 mostram o número
 * de cada linha); o acerto pede para tirar o pedaço (`etapa-2`: arrastar para fora ou tocar), que
 * deixa o buraco tracejado; “quantos sobram?” (`etapa-3`; o erro faz o pedaço tremer).
 */

type Props = ExploradorGameProps<'aula_exp_area'>
type Play = FaiscaGamePlayOf<'aula_exp_area'>
type Peca = Play['pecas'][number]
const T = X3_ROXO

const COR: Readonly<
  Record<(typeof AULA_EXP_AREA_CORES)[number], readonly [string, string, string]>
> = {
  azul: ['#1b5cf3', '#1343b8', 'azul'],
  laranja: ['#ff8a3d', '#c95f17', 'laranja'],
  amarela: ['#ffc02e', '#c98d00', 'amarela'],
  verde: ['#0f9a55', '#0a6e3c', 'verde'],
  rosa: ['#f368a6', '#c2477f', 'rosa'],
}

/** M2: o canto da malha grande. */
const OX2 = 76
const OY2 = 108

export function AreaGame(props: Props) {
  return props.config.pecas ? <Cobrir {...props} /> : <Tirar {...props} />
}

function Cobrir({ config, play, disabled, marks, mode, onPlay, onDecide, onSay }: Props) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const [ref, retrato] = useRetrato(740)
  const OX = retrato ? 70 : 86
  const OY = retrato ? 44 : 88
  const bx = retrato ? 12 : 376
  const by = retrato ? 400 : 12
  const pecasCfg = config.pecas ?? []
  const { colunas, linhas } = config
  const C = Math.min(80, Math.floor(240 / colunas), Math.floor(320 / linhas))
  const total = colunas * linhas
  const [sel, setSel] = useState<number | null>(null)
  const [ultima, setUltima] = useState<number | null>(null)
  const estado = aulaExpAreaEstado(config, play)
  const coberto = estado.situacao === 'cheio'
  const passou = disabled && coberto && play.area === total

  const slotW = Math.floor(752 / Math.max(1, pecasCfg.length))
  const naBandeja = (i: number, p: Play = play) => {
    const { w, h } = aulaExpAreaTamanho(config, p, i)
    return { x: bx + 12 + i * slotW + (slotW - w * C) / 2, y: by + 12 + (246 - h * C) / 2 }
  }
  const posicao = (i: number) => {
    const casa = play.pecas[i]?.casa
    return casa ? { x: OX + casa[0] * C, y: OY + casa[1] * C } : naBandeja(i)
  }

  /** A jogada sem a peça do erro (passou da borda ou ficou em cima): ela volta para a bandeja. */
  function limpa(): Play {
    if (estado.situacao !== 'fora' && estado.situacao !== 'dupla') return play
    const ruins = new Set<number>()
    const casasRuins = new Set(
      (estado.situacao === 'fora' ? estado.fora : estado.dupla).map(([x, y]) => `${x},${y}`),
    )
    const envolvidas = pecasCfg
      .map((_, i) => i)
      .filter((i) =>
        aulaExpAreaCasas(config, play, i).some(([x, y]) => casasRuins.has(`${x},${y}`)),
      )
    if (estado.situacao === 'fora') for (const i of envolvidas) ruins.add(i)
    else {
      const culpada = ultima !== null && envolvidas.includes(ultima) ? ultima : envolvidas.at(-1)
      if (culpada !== undefined) ruins.add(culpada)
    }
    return {
      ...play,
      pecas: play.pecas.map((peca, i) =>
        ruins.has(i) ? { casa: null, girada: peca.girada } : peca,
      ),
    }
  }
  function mudar(i: number, peca: Peca) {
    const base = limpa()
    const next: Play = { ...base, pecas: base.pecas.map((atual, k) => (k === i ? peca : atual)) }
    setUltima(i)
    setSel(null)
    if (aulaExpAreaEstado(config, next).situacao !== 'montando') {
      decide(next)
      return
    }
    onPlay(next)
    if (peca.casa) onSay('Encaixou! E a próxima peça?')
    else if (play.pecas[i]?.casa) onSay('De volta à bandeja. Escolha outra posição.')
  }
  /** O canto da peça dentro do retângulo (ela ainda pode passar da borda à direita e embaixo). */
  const naGrade = (gx: number, gy: number, girada: boolean): Peca => ({
    casa: [Math.min(Math.max(gx, 0), colunas - 1), Math.min(Math.max(gy, 0), linhas - 1)],
    girada,
  })
  function girar(i: number) {
    const atual = limpa().pecas[i]
    if (!atual) return
    mudar(i, { casa: atual.casa, girada: !atual.girada })
    setSel(i)
  }
  function tocarPeca(i: number) {
    if (parado) return
    if (coberto) {
      onSay('Agora responda: qual é a área?')
      return
    }
    if (sel === i) {
      girar(i)
      return
    }
    if (estado.situacao === 'fora' || estado.situacao === 'dupla') onPlay(limpa())
    setSel(i)
    const nome = COR[pecasCfg[i]?.cor ?? 'azul'][2]
    onSay(`Peça ${nome}. Toque num quadradinho, ou toque de novo para girar.`)
  }
  function tocarCasa(x: number, y: number) {
    if (parado) return
    if (coberto) {
      onSay('Agora responda: qual é a área?')
      return
    }
    if (sel === null) {
      onSay('Toque numa peça primeiro. Depois toque aqui.')
      return
    }
    const { w, h } = aulaExpAreaTamanho(config, play, sel)
    const [gx, gy] = faiscaCantoPelaCasa(faiscaCasasDoRetangulo(0, 0, w, h), [x, y], cabeEm(sel))
    mudar(sel, naGrade(gx, gy, play.pecas[sel]?.girada ?? false))
  }
  function tocarBandeja() {
    if (parado || coberto || sel === null) return
    const atual = play.pecas[sel]
    if (atual?.casa) mudar(sel, { casa: null, girada: atual.girada })
  }
  /** A peça cabe ali: toda no retângulo, sem ficar em cima de outra. */
  const cabeEm = (i: number) => {
    const { w, h } = aulaExpAreaTamanho(config, play, i)
    const outras = new Set(
      pecasCfg.flatMap((_, k) =>
        k === i ? [] : aulaExpAreaCasas(config, play, k).map(([x, y]) => `${x},${y}`),
      ),
    )
    return (gx: number, gy: number) =>
      faiscaCasasDoRetangulo(gx, gy, w, h).every(
        ([x, y]) => x >= 0 && y >= 0 && x < colunas && y < linhas && !outras.has(`${x},${y}`),
      )
  }
  /** Onde a peça cai se for solta agora: na grade, ou de volta na bandeja. */
  function queda(item: string, dx: number, dy: number): { i: number; peca: Peca } | null {
    const i = Number(item.slice('peca-'.length))
    const atual = play.pecas[i]
    if (!atual) return null
    const { w, h } = aulaExpAreaTamanho(config, play, i)
    const p = posicao(i)
    const x = p.x + dx
    const y = p.y + dy
    if (retrato ? y + (h * C) / 2 > by : x + (w * C) / 2 > bx)
      return { i, peca: { casa: null, girada: atual.girada } }
    const [gx, gy] = faiscaCantoMaisPerto((x - OX) / C, (y - OY) / C, cabeEm(i))
    return { i, peca: naGrade(gx, gy, atual.girada) }
  }
  const drag = useX3Arrasto((item, dx, dy) => {
    const onde = parado || coberto ? null : queda(item, dx, dy)
    if (onde) mudar(onde.i, onde.peca)
  })
  const previa = drag.arrasto && queda(drag.arrasto.item, drag.arrasto.dx, drag.arrasto.dy)
  const acesas = new Set<string>()
  if (previa?.peca.casa) {
    const { w, h } = aulaExpAreaTamanho(config, play, previa.i)
    for (const [x, y] of faiscaCasasDoRetangulo(previa.peca.casa[0], previa.peca.casa[1], w, h))
      acesas.add(`${x},${y}`)
  }

  const casasMarcadas = [...marks].flatMap((mark) => {
    const [, x, y] = /^casa-(\d+)-(\d+)$/.exec(mark) ?? []
    return x === undefined || y === undefined ? [] : [[Number(x), Number(y)] as const]
  })
  const treme = (i: number) =>
    (marks.has('fora') || marks.has('dupla')) &&
    aulaExpAreaCasas(config, play, i).some(([x, y]) =>
      casasMarcadas.some(([a, b]) => a === x && b === y),
    )
  const contorno = marks.has('contorno')

  const casas: ReactNode[] = []
  for (let y = 0; y < linhas; y++)
    for (let x = 0; x < colunas; x++) {
      const vazia = estado.faltam.some(([a, b]) => a === x && b === y)
      casas.push(
        <button
          key={`c-${x}-${y}`}
          type="button"
          aria-label={`Quadradinho ${y * colunas + x + 1}, ${vazia ? 'vazio' : 'coberto'}`}
          disabled={parado}
          onClick={() => tocarCasa(x, y)}
          data-fg-alvo={acesas.has(`${x},${y}`) ? '' : undefined}
          className="p-0"
          style={{
            ...em(OX + x * C, OY + y * C, C, C),
            boxSizing: 'border-box',
            borderRadius: 8,
            background: '#fff',
            border: `3px dashed ${sel !== null && vazia ? X3_COR.amareloForte : T.edge}`,
            cursor: parado ? 'default' : 'pointer',
            zIndex: 6,
          }}
        />,
      )
    }

  return (
    <div className="w-full min-w-0" ref={ref}>
      <X3Prancha tema={T} largura={retrato ? 788 : undefined} altura={retrato ? 692 : undefined}>
        <button
          type="button"
          aria-label="Bandeja das peças"
          disabled={parado || coberto}
          onClick={tocarBandeja}
          className="border-0 p-0"
          style={{
            ...em(bx, by, 764, 270),
            borderRadius: 26,
            background: T.bg,
            boxShadow: `inset 0 0 0 3px ${T.light}`,
            opacity: coberto ? 0 : 1,
            cursor: 'pointer',
            zIndex: 1,
          }}
        />
        {casas}
        <span
          aria-hidden="true"
          className={cn('pointer-events-none', contorno && 'fg-x3-pisca')}
          style={{
            ...em(OX - 6, OY - 6, colunas * C + 12, linhas * C + 12),
            boxSizing: 'border-box',
            borderRadius: 12,
            border: `6px solid ${contorno ? X3_COR.vermelho : T.main}`,
            zIndex: 7,
          }}
        />
        {pecasCfg.map((peca, i) => {
          const [cor, degrau, nome] = COR[peca.cor]
          const { w, h } = aulaExpAreaTamanho(config, play, i)
          const p = posicao(i)
          const arrastando = drag.arrasto?.item === `peca-${i}`
          const escolhida = sel === i
          const jeito = w === h ? '' : h > w ? ', em pé' : ', deitada'
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: as peças da bandeja são fixas
              key={i}
              type="button"
              aria-label={`Peça ${nome} de ${peca.w * peca.h}${jeito}${play.pecas[i]?.casa ? ', no retângulo' : ''}`}
              aria-pressed={escolhida}
              disabled={parado}
              {...drag.bind(`peca-${i}`, parado || coberto)}
              onClick={drag.toque(() => tocarPeca(i))}
              className={cn('border-0 bg-transparent p-0', treme(i) && 'fg-wrong')}
              style={{
                ...em(p.x, p.y, w * C, h * C),
                touchAction: 'none',
                cursor: 'grab',
                zIndex: arrastando ? 50 : escolhida ? 24 : 20,
                transform: arrastando
                  ? `translate(${drag.arrasto?.dx ?? 0}px, ${drag.arrasto?.dy ?? 0}px) scale(1.04)`
                  : undefined,
                transition: arrastando ? 'none' : 'left .18s ease, top .18s ease',
              }}
            >
              {Array.from({ length: w * h }, (_, k) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: os quadradinhos da peça são fixos
                  key={k}
                  aria-hidden="true"
                  style={{
                    ...em((k % w) * C, Math.floor(k / w) * C, C, C),
                    boxSizing: 'border-box',
                    borderRadius: 10,
                    background: cor,
                    border: '2px solid rgba(255,255,255,.6)',
                    boxShadow: `inset 0 -7px 0 ${degrau}${escolhida ? `, 0 0 0 4px ${X3_COR.tinta}` : ''}`,
                  }}
                />
              ))}
            </button>
          )
        })}
        {marks.has('linha')
          ? [
              { x: OX, y: OY, w: colunas * C, h: C },
              { x: OX, y: OY + C, w: C, h: (linhas - 1) * C },
            ].map((f) => (
              <span
                key={`${f.x}-${f.y}`}
                aria-hidden="true"
                className="pointer-events-none fg-x3-pisca"
                style={{
                  ...em(f.x, f.y, f.w, f.h),
                  borderRadius: 10,
                  background: 'rgba(255,255,255,.5)',
                  boxShadow: `inset 0 0 0 6px ${X3_COR.tinta}`,
                  zIndex: 28,
                }}
              />
            ))
          : null}
        {coberto
          ? Array.from({ length: total }, (_, k) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: os números são os quadradinhos
                key={k}
                aria-hidden="true"
                className="pointer-events-none fg-x3-chega grid place-items-center"
                style={{
                  ...em(OX + (k % colunas) * C, OY + Math.floor(k / colunas) * C, C, C),
                  ...BALOO,
                  fontSize: 38,
                  color: X3_COR.tinta,
                  background: 'radial-gradient(circle, #fff 43%, transparent 45%)',
                  zIndex: 30,
                  animationDelay: `${(k * 0.06).toFixed(2)}s`,
                }}
              >
                {k + 1}
              </span>
            ))
          : null}
        {casasMarcadas.map(([x, y]) => (
          <span
            key={`m-${x}-${y}`}
            aria-hidden="true"
            className="pointer-events-none fg-x3-pisca"
            style={{
              ...em(OX + x * C, OY + y * C, C, C),
              boxSizing: 'border-box',
              borderRadius: 10,
              border: `6px solid ${X3_COR.vermelho}`,
              background: 'rgba(207,63,54,.25)',
              zIndex: 40,
            }}
          />
        ))}
        {coberto ? (
          <>
            <X3Rotulo x={retrato ? 180 : 416} y={retrato ? 407 : 58} tamanho={30} cor={T.deep}>
              Qual é a área?
            </X3Rotulo>
            <X3Cartas
              opcoes={config.cartas}
              escolha={play.area}
              marks={marks}
              certa={passou}
              disabled={parado}
              onPick={(area) => decide({ ...play, area })}
              tema={T}
              x={retrato ? 180 : 416}
              y={retrato ? 473 : 110}
              rotulo="Qual é a área?"
            />
          </>
        ) : (
          <button
            type="button"
            aria-label="Girar a peça escolhida"
            disabled={parado}
            onClick={() => (sel === null ? onSay('Toque numa peça primeiro.') : girar(sel))}
            className="flex items-center justify-center gap-[10px] border-0 bg-white active:translate-y-1"
            style={{
              ...em(436, retrato ? 146 : 308, 220, 84),
              ...BALOO,
              borderRadius: 26,
              fontSize: 30,
              color: T.deep,
              boxShadow: `0 0 0 3px ${T.edge}, 0 7px 0 3px ${T.edge}`,
              opacity: sel === null ? 0.55 : 1,
              cursor: parado ? 'default' : 'pointer',
              zIndex: 10,
            }}
          >
            <svg width="38" height="38" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M20 12a8 8 0 1 1-2.6-5.9"
                stroke={T.main}
                strokeWidth="2.8"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M20 3.5v5h-5"
                stroke={T.main}
                strokeWidth="2.8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Girar
          </button>
        )}
      </X3Prancha>
    </div>
  )
}

function Tirar({ config, play, disabled, marks, mode, onPlay, onDecide, onSay }: Props) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const { colunas, linhas } = config
  const C = Math.min(50, Math.floor(350 / colunas), Math.floor(300 / linhas))
  const [ref, retrato] = useRetrato(740)
  const pedaco = config.pedaco ?? { x: 0, y: 0, w: 1, h: 1 }
  const total = colunas * linhas
  const sobra = total - pedaco.w * pedaco.h
  // Os passos (públicos: a área é linhas vezes colunas): o todo, tirar, o que sobra.
  const fase: 'todo' | 'tirar' | 'sobra' =
    play.area !== total ? 'todo' : !play.tirou ? 'tirar' : 'sobra'
  const passou = disabled && fase === 'sobra' && play.sobra === sobra
  const dentro = { x: OX2 + pedaco.x * C, y: OY2 + pedaco.y * C }
  const fora = { x: OX2 + colunas * C + (retrato ? 34 : 70), y: OY2 }
  const lugar = play.tirou ? fora : dentro

  function tirar() {
    if (parado) return
    if (fase === 'todo') {
      onSay('Primeiro conte o retângulo todo.')
      return
    }
    if (fase === 'tirar') decide({ ...play, tirou: true })
  }
  const drag = useX3Arrasto((_item, dx, dy) => {
    if (parado || fase !== 'tirar') return
    const cx = lugar.x + dx + (pedaco.w * C) / 2
    const cy = lugar.y + dy + (pedaco.h * C) / 2
    if (cx > OX2 && cx < OX2 + colunas * C && cy > OY2 && cy < OY2 + linhas * C) {
      onSay('Leve o pedaço para fora do retângulo.')
      return
    }
    tirar()
  })
  const arrastando = drag.arrasto?.item === 'pedaco'
  const x0 = OX2
  const y0 = OY2

  return (
    <div className="w-full min-w-0" ref={ref}>
      <X3Prancha tema={T} largura={retrato ? 632 : undefined} altura={retrato ? 666 : undefined}>
        <svg
          aria-hidden="true"
          width={retrato ? 632 : 1152}
          height="552"
          style={{ ...em(0, 0), zIndex: 1 }}
        >
          <rect
            x={x0}
            y={y0}
            width={colunas * C}
            height={linhas * C}
            fill={T.light}
            stroke={T.main}
            strokeWidth="4"
          />
          {Array.from({ length: colunas - 1 }, (_, i) => (
            <path
              // biome-ignore lint/suspicious/noArrayIndexKey: as linhas da malha são fixas
              key={`v-${i}`}
              d={`M${x0 + (i + 1) * C} ${y0}V${y0 + linhas * C}`}
              stroke={T.main}
              strokeOpacity=".45"
              strokeWidth="2"
            />
          ))}
          {Array.from({ length: linhas - 1 }, (_, j) => (
            <path
              // biome-ignore lint/suspicious/noArrayIndexKey: as linhas da malha são fixas
              key={`h-${j}`}
              d={`M${x0} ${y0 + (j + 1) * C}H${x0 + colunas * C}`}
              stroke={T.main}
              strokeOpacity=".45"
              strokeWidth="2"
            />
          ))}
        </svg>
        <X3Rotulo x={x0 + (colunas * C) / 2 - 10} y={y0 - 46} tamanho={34} cor={T.deep}>
          {colunas}
        </X3Rotulo>
        <X3Rotulo x={x0 - 44} y={y0 + (linhas * C) / 2 - 18} tamanho={34} cor={T.deep}>
          {linhas}
        </X3Rotulo>
        {play.tirou ? (
          <span
            aria-hidden="true"
            style={{
              ...em(dentro.x, dentro.y, pedaco.w * C, pedaco.h * C),
              boxSizing: 'border-box',
              background: T.board,
              border: `4px dashed ${X3_COR.vermelho}`,
              zIndex: 6,
            }}
          />
        ) : null}
        <button
          type="button"
          aria-label={`O pedaço de ${pedaco.w} por ${pedaco.h}. Arraste ou toque para tirar.`}
          disabled={parado}
          {...drag.bind('pedaco', parado || fase !== 'tirar')}
          onClick={drag.toque(tirar)}
          className={cn(
            'border-0 bg-transparent p-0',
            fase === 'tirar' && !arrastando && 'fg-x3-brilha',
            marks.has('buraco') && 'fg-wrong',
          )}
          style={{
            ...em(lugar.x, lugar.y, pedaco.w * C, pedaco.h * C),
            touchAction: 'none',
            cursor: fase === 'tirar' ? 'grab' : 'default',
            zIndex: 20,
            transform: arrastando
              ? `translate(${drag.arrasto?.dx ?? 0}px, ${drag.arrasto?.dy ?? 0}px) scale(1.06)`
              : undefined,
            transition: arrastando ? 'none' : 'left .25s ease, top .25s ease',
          }}
        >
          <svg
            width={pedaco.w * C}
            height={pedaco.h * C}
            viewBox={`0 0 ${pedaco.w * C} ${pedaco.h * C}`}
            aria-hidden="true"
          >
            <rect
              x="2"
              y="2"
              width={pedaco.w * C - 4}
              height={pedaco.h * C - 4}
              fill={X3_COR.nova}
              stroke={X3_COR.novaEscura}
              strokeWidth="4"
            />
            {Array.from({ length: pedaco.w - 1 }, (_, i) => (
              <path
                // biome-ignore lint/suspicious/noArrayIndexKey: as linhas do pedaço são fixas
                key={`pv-${i}`}
                d={`M${(i + 1) * C} 2V${pedaco.h * C - 2}`}
                stroke={X3_COR.novaEscura}
                strokeWidth="2.5"
              />
            ))}
            {Array.from({ length: pedaco.h - 1 }, (_, j) => (
              <path
                // biome-ignore lint/suspicious/noArrayIndexKey: as linhas do pedaço são fixas
                key={`ph-${j}`}
                d={`M2 ${(j + 1) * C}H${pedaco.w * C - 2}`}
                stroke={X3_COR.novaEscura}
                strokeWidth="2.5"
              />
            ))}
          </svg>
        </button>
        {marks.has('linhas')
          ? Array.from({ length: linhas }, (_, j) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: um rótulo por linha
                key={j}
                aria-hidden="true"
                className="fg-x3-chega grid place-items-center"
                style={{
                  ...em(x0 + colunas * C + 6, y0 + j * C, 44, C),
                  ...BALOO,
                  fontSize: 28,
                  color: X3_COR.amareloEscuro,
                  zIndex: 9,
                  animationDelay: `${(j * 0.15).toFixed(2)}s`,
                }}
              >
                {colunas}
              </span>
            ))
          : null}
        {fase === 'todo' || fase === 'sobra' ? (
          <>
            <X3Rotulo x={retrato ? 95 : 676} y={retrato ? 448 : 158} tamanho={30} cor={T.deep}>
              {fase === 'sobra' ? 'Quantos sobram?' : 'Quantos ao todo?'}
            </X3Rotulo>
            <X3Cartas
              key={fase}
              opcoes={fase === 'sobra' ? (config.cartasSobra ?? []) : config.cartas}
              escolha={fase === 'sobra' ? play.sobra : play.area}
              marks={marks}
              certa={passou}
              disabled={parado}
              onPick={(n) =>
                decide(fase === 'sobra' ? { ...play, sobra: n } : { ...play, area: n })
              }
              tema={T}
              x={retrato ? 95 : 676}
              y={retrato ? 506 : 208}
              rotulo={fase === 'sobra' ? 'Quantos sobram?' : 'Quantos ao todo?'}
            />
          </>
        ) : (
          <X3Rotulo x={retrato ? 62 : 625} y={retrato ? 455 : 159} tamanho={31} cor={T.deep}>
            Toque no laranja para tirar.
          </X3Rotulo>
        )}
      </X3Prancha>
    </div>
  )
}
