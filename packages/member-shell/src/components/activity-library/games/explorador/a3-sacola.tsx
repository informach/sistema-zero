'use client'

import {
  SACOLA_NOME,
  type SacolaCesto,
  type SacolaFigura,
  sacolaCompleta,
  sacolaPostoCerto,
} from '@sistemazero/core/activity-games/explorador/a3'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  ANEL,
  AreaAula,
  arrastavel,
  CORES,
  circulo,
  pos,
  ROXO,
  TREME,
  type Traco,
  Tracos,
} from './a3-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * A11 · Pode, não pode, vai acontecer (protótipo `A11-Sacola`). Cada cartão (a peça da sacola, ou
 * a cena com a caixa e a peça a tirar) vai para um cesto: arrastar, ou tocar no cartão e depois no
 * cesto. O cesto errado confere na hora: o cartão treme vermelho (`item-*`) e o Zappy diz o porquê;
 * no próximo toque ele volta. Com todos certos, no momento 1 o servidor pede o passo do Zappy
 * (`etapa-2`): a sacola balança, sai a peça (`tirada`) e a tela confere de novo (`tirou`).
 */
const AMARELO = '#ffc02e'
const AMARELO_B = '#b98100'
const AZUL = '#5b7cfa'
const AZUL_B = '#1343b8'

function estrela(cx: number, cy: number, r: number) {
  const pontos = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rr = i % 2 === 0 ? r : r * 0.45
    return `${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`
  })
  return `M${pontos.join('L')}Z`
}
function lua(cx: number, cy: number, r: number) {
  const f = (n: number) => n.toFixed(1)
  return `M${f(cx + r * 0.2)} ${f(cy - r)}A${r} ${r} 0 1 0 ${f(cx + r * 0.95)} ${f(cy + r * 0.45)}A${f(r * 0.8)} ${f(r * 0.8)} 0 1 1 ${f(cx + r * 0.2)} ${f(cy - r)}Z`
}

/** A peça pequena (na caixa, no alvo da cena), centrada em (cx, cy). */
function peca(figura: SacolaFigura, cx: number, cy: number, r: number): Traco {
  if (figura === 'redonda') return [circulo(cx, cy, r), '#0f9a55', '#0a6e3c', 3]
  if (figura === 'quadrada')
    return [`M${cx - r} ${cy - r}h${2 * r}v${2 * r}h${-2 * r}z`, '#f368a6', '#c8246f', 3]
  if (figura === 'estrela') return [estrela(cx, cy, r), AMARELO, AMARELO_B, 2]
  return [lua(cx, cy, r), AZUL, AZUL_B, 2]
}

/** A ficha redonda do cartão (viewBox 100 × 100). */
function ficha(figura: SacolaFigura): readonly Traco[] {
  if (figura === 'estrela')
    return [
      [circulo(50, 50, 44), '#fff3c4', AMARELO_B, 4],
      [estrela(50, 52, 34), AMARELO, AMARELO_B, 3],
    ]
  if (figura === 'lua')
    return [
      [circulo(50, 50, 44), '#e6ecff', AZUL_B, 4],
      [lua(48, 50, 30), AZUL, AZUL_B, 3],
    ]
  return [[circulo(50, 50, 44), '#fff', ROXO.edge, 4], peca(figura, 50, 50, 26)]
}

/** As casas das peças numa caixa de 150 × 96 (até 6: três em cima, o resto embaixo). */
function casasDaCaixa(x: number, y: number, n: number): readonly (readonly [number, number])[] {
  const cima = Math.min(3, n)
  const baixo = n - cima
  const linha = (k: number, yy: number) =>
    k === 3
      ? [30, 75, 120].map((dx) => [x + dx, yy] as const)
      : k === 2
        ? [52, 98].map((dx) => [x + dx, yy] as const)
        : k === 1
          ? [[x + 75, yy] as const]
          : []
  return [...linha(cima, y + 30), ...linha(baixo, y + 68)]
}

/** A cena do momento 2 (viewBox 320 × 170): a caixa, a seta e a peça a tirar. */
function cena(caixa: readonly SacolaFigura[], tira: SacolaFigura): readonly Traco[] {
  const x = 26
  const y = 50
  return [
    ['M0 0h320v170H0z', '#fff'],
    [`M${x} ${y}h150v96H${x}z`, '#fbf1df', '#8a5a2b', 4],
    [`M${x} ${y}l-14-14M${x + 150} ${y}l14-14`, 'none', '#8a5a2b', 4],
    ...casasDaCaixa(x, y, caixa.length).map(([cx, cy], i) =>
      peca(caixa[i] ?? 'redonda', cx, cy, caixa[i] === 'quadrada' ? 16 : 17),
    ),
    ['M186 92C206 60 226 56 240 64', 'none', ROXO.main, 5],
    ['M232 54l10 10-13 6', 'none', ROXO.main, 5],
    [circulo(278, 86, 34), '#fff', ROXO.main, 4],
    peca(tira, 278, 86, tira === 'quadrada' ? 19 : 20),
  ]
}

const ICONE: Readonly<Record<string, string>> = {
  pode: 'M7 14V6a2 2 0 0 1 4 0v6M11 11V5a2 2 0 0 1 4 0v7M15 11a2 2 0 0 1 4 0v4a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-2-4a2 2 0 0 1 3-2l2 2',
  nao: 'M6 6l12 12M18 6L6 18',
  vai: 'M2 12l4 4 7-8M10 15l1.5 1.5L22 6',
  talvez: 'M8.5 8.5a3.5 3.5 0 1 1 4.6 3.3c-.8.3-1.1.9-1.1 1.7v1M12 18.6v.2',
}

type Cesto = Readonly<{
  k: SacolaCesto
  nome: string
  icone: string
  cor: string
  corB: string
  largura: number
}>

function cestosDe(verbo: 'sair' | 'acontecer', cestos: readonly SacolaCesto[]): readonly Cesto[] {
  return cestos.map((k) => {
    if (k === 'nao')
      return {
        k,
        nome: verbo === 'sair' ? 'Não pode sair' : 'Não pode acontecer',
        icone: ICONE.nao ?? '',
        cor: '#8a94a8',
        corB: '#5d6678',
        largura: 3.6,
      }
    if (k === 'vai')
      return {
        k,
        nome: 'Vai acontecer',
        icone: ICONE.vai ?? '',
        cor: CORES.verde,
        corB: CORES.verdeEscuro,
        largura: 2.8,
      }
    return verbo === 'sair'
      ? {
          k,
          nome: 'Pode sair',
          icone: ICONE.pode ?? '',
          cor: CORES.verde,
          corB: CORES.verdeEscuro,
          largura: 2.2,
        }
      : {
          k,
          nome: 'Pode acontecer',
          icone: ICONE.talvez ?? '',
          cor: '#e8a317',
          corB: '#b98100',
          largura: 3,
        }
  })
}

const maiuscula = (texto: string) => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`

export function SacolaView({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_sacola'>) {
  const cenas = config.verbo === 'acontecer'
  const cestos = cestosDe(config.verbo, config.cestos)
  const [sel, setSel] = useState<string | null>(null)
  const [tirando, setTirando] = useState<'nao' | 'sacode' | 'saiu'>(play.tirou ? 'saiu' : 'nao')
  const [pedido, setPedido] = useState(0)
  const pedeTirar = Boolean(config.tirada) && sacolaCompleta(config, play) && !play.tirou
  const tirou = Boolean(play.tirou)
  // Recomeçar (a jogada volta ao começo) desfaz o passo do Zappy.
  useEffect(() => {
    if (pedeTirar || tirou) return
    setTirando('nao')
    setPedido(0)
  }, [pedeTirar, tirou])
  const travado = disabled || tirando !== 'nao'

  // As medidas do protótipo: cestos e cartões do momento 1 (fichas) e do momento 2 (cenas).
  const cesto = cenas
    ? { x0: 49, passo: 376, y: 322, w: 350, h: 304 }
    : { x0: 470, passo: 356, y: 330, w: 320, h: 310 }
  const cartao = cenas
    ? { x0: 70, passo: 360, y: 134, w: 320, h: 170 }
    : { x0: 540, passo: 200, y: 150, w: 150, h: 150 }

  const nomeDoItem = (item: (typeof config.itens)[number]) => {
    const [nome] = SACOLA_NOME[item.tira]
    if (!item.caixa) return `${maiuscula(nome)}. Pode sair ${nome} da sacola?`
    const tipos = [...new Set(item.caixa)]
    const caixa =
      tipos.length === 1
        ? `Caixa só com ${SACOLA_NOME[tipos[0] ?? item.tira][1]}`
        : `Caixa com ${tipos.map((tipo) => SACOLA_NOME[tipo][1]).join(' e ')}`
    return `${caixa}. Tirar uma ${nome}.`
  }

  /** Os cartões postos que valem (o errado, que o Zappy explicou, volta no próximo toque). */
  const validos = play.postos.filter((posto) => sacolaPostoCerto(config, posto))
  function colocar(id: string, k: SacolaCesto) {
    setSel(null)
    const postos = [...validos.filter((posto) => posto.id !== id), { id, cesto: k }]
    const next = { ...play, postos }
    onPlay(next)
    if (sacolaPostoCerto(config, { id, cesto: k }) && !sacolaCompleta(config, next))
      onSay(`Isso! ${cestos.find((item) => item.k === k)?.nome ?? ''}.`)
  }
  const drag = useFaiscaDrag((item, alvo) => {
    if (alvo.startsWith('cesto-')) colocar(item, alvo.slice('cesto-'.length) as SacolaCesto)
  })
  function tocarCartao(id: string) {
    if (validos.some((posto) => posto.id === id)) return
    if (sel === id) return setSel(null)
    setSel(id)
    const item = config.itens.find((entry) => entry.id === id)
    if (item) onSay(`${nomeDoItem(item)} Toque num cesto.`)
  }
  function tocarCesto(k: SacolaCesto) {
    if (sel === null) return onSay(`${cestos.find((item) => item.k === k)?.nome ?? ''}.`)
    colocar(sel, k)
  }

  // O passo do Zappy (momento 1): a sacola balança, sai a peça e a tela confere de novo.
  const atual = useRef({ play, onDecide, onSay })
  atual.current = { play, onDecide, onSay }
  const tirada = config.tirada
  const comecar = (marks.has('etapa-2') || pedido > 0) && pedeTirar
  useEffect(() => {
    if (!comecar || !tirada) return
    setTirando('sacode')
    const timers = [
      setTimeout(() => {
        setTirando('saiu')
        atual.current.onSay(`Saiu ${SACOLA_NOME[tirada][0]}!`)
      }, 1000),
      setTimeout(() => {
        const { play: agora, onDecide: decidir } = atual.current
        decidir?.({ ...agora, tirou: true })
      }, 2300),
    ]
    return () => timers.forEach(clearTimeout)
  }, [comecar, tirada])

  const sacola = config.sacola ?? []
  const lugaresNaSacola: readonly (readonly [number, number, number])[] =
    sacola.length <= 3
      ? [
          [66, 250, 1.1],
          [184, 230, 1.1],
          [124, 326, 1.1],
        ]
      : [
          [50, 200, 0.8],
          [140, 200, 0.8],
          [230, 200, 0.8],
          [50, 310, 0.8],
          [140, 310, 0.8],
          [230, 310, 0.8],
        ]

  return (
    <AreaAula label={cenas ? 'As caixas e os cestos' : 'A sacola e os cestos'}>
      {cenas ? null : (
        <button
          type="button"
          aria-label={
            pedeTirar
              ? 'Sacola transparente. Toque para o Zappy tirar uma peça.'
              : `Sacola transparente com ${sacola.length} peças`
          }
          disabled={disabled || !pedeTirar || tirando !== 'nao'}
          onClick={() => setPedido((n) => n + 1)}
          className={cn(tirando === 'sacode' && 'fg-wrong')}
          style={{
            ...pos(60, 140, 360, 460),
            border: 0,
            padding: 0,
            background: 'transparent',
            zIndex: 6,
            cursor: pedeTirar ? 'pointer' : 'default',
            transformOrigin: '50% 20%',
            animation: tirando === 'sacode' ? TREME : undefined,
          }}
        >
          <svg width="360" height="460" viewBox="0 0 360 460" aria-hidden="true">
            <path
              d="M110 120V80a70 70 0 0 1 140 0v40"
              stroke="#8fa6d6"
              strokeWidth="14"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M40 120H320L340 440H20Z"
              fill="rgba(220,235,255,.55)"
              stroke="#8fa6d6"
              strokeWidth="7"
              strokeLinejoin="round"
            />
            <path
              d="M64 150L58 410"
              stroke="#fff"
              strokeWidth="10"
              strokeLinecap="round"
              opacity=".8"
            />
            {sacola.map((figura, i) => {
              const [x, y, s] = lugaresNaSacola[i] ?? [0, 0, 1]
              return (
                // biome-ignore lint/suspicious/noArrayIndexKey: as peças da sacola não mudam
                <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
                  <Tracos tracos={ficha(figura)} />
                </g>
              )
            })}
          </svg>
        </button>
      )}
      {tirando === 'saiu' && tirada ? (
        <div
          aria-hidden="true"
          data-fg-saiu={tirada}
          className="fg-pop"
          style={{
            ...pos(500, 150, 150, 150),
            borderRadius: '50%',
            background: '#fff',
            boxShadow: `0 0 0 5px ${CORES.amarelo}, 0 0 40px 12px rgba(255,192,46,.5)`,
            display: 'grid',
            placeItems: 'center',
            zIndex: 30,
          }}
        >
          <svg width="130" height="130" viewBox="0 0 100 100" aria-hidden="true">
            <Tracos tracos={ficha(tirada)} />
          </svg>
        </div>
      ) : null}
      {cestos.map((item, i) => {
        const x = cesto.x0 + i * cesto.passo
        const cheio = play.postos.some((posto) => posto.cesto === item.k)
        return (
          <button
            key={item.k}
            type="button"
            aria-label={item.nome}
            data-fg-drop={`cesto-${item.k}`}
            disabled={travado}
            onClick={() => tocarCesto(item.k)}
            className={cn(marks.has(`cesto-${item.k}`) && 'fg-wrong')}
            style={{
              ...pos(x, cesto.y, cesto.w, cesto.h),
              border: 0,
              padding: 0,
              borderRadius: 34,
              cursor: 'pointer',
              zIndex: 6,
              background: sel !== null && !cheio ? CORES.amareloClaro : '#fff',
              boxShadow: `0 0 0 5px ${item.cor}, 0 9px 0 5px ${item.corB}`,
            }}
          >
            <svg
              viewBox="0 0 100 40"
              preserveAspectRatio="none"
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 14,
                bottom: 14,
                width: 'calc(100% - 28px)',
                height: 46,
              }}
            >
              <path d="M0 0H100L94 40H6Z" fill="#e8c48f" />
              <path d="M10 12H90M14 26H86" stroke="#c99a5a" strokeWidth="3" />
            </svg>
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '50%',
                top: 12,
                marginLeft: -34,
                width: 68,
                height: 68,
                borderRadius: '50%',
                background: item.cor,
                boxShadow: `0 5px 0 ${item.corB}`,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d={item.icone}
                  stroke="#fff"
                  strokeWidth={item.largura}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </button>
        )
      })}
      {config.itens.map((item, i) => {
        const posto = play.postos.find((entry) => entry.id === item.id)
        const certo = posto ? sacolaPostoCerto(config, posto) : false
        const errado = Boolean(posto) && !certo
        const indice = posto ? cestos.findIndex((entry) => entry.k === posto.cesto) : -1
        const juntos = posto
          ? play.postos
              .filter((entry) => entry.cesto === posto.cesto)
              .findIndex((entry) => entry.id === item.id)
          : 0
        const [x, y] =
          posto && indice >= 0
            ? [
                cesto.x0 + indice * cesto.passo + (cesto.w - cartao.w) / 2 + juntos * 24,
                cesto.y + (cenas ? 90 : 92) + juntos * 16,
              ]
            : [cartao.x0 + i * cartao.passo, cartao.y]
        const treme = errado && marks.has(`item-${item.id}`)
        const bound = arrastavel(drag.bind(item.id, travado || certo), {
          ...pos(x, y, cartao.w, cartao.h),
          padding: 0,
          border: 0,
          borderRadius: 24,
          background: '#fff',
          overflow: 'hidden',
          cursor: certo ? 'default' : 'grab',
          zIndex: drag.dragging === item.id ? 60 : 20,
          boxShadow: errado
            ? ANEL.errado
            : sel === item.id
              ? ANEL.escolhido
              : certo
                ? ANEL.certo
                : ANEL.neutro,
          animation: treme ? TREME : undefined,
        })
        const desenho = item.caixa ? cena(item.caixa, item.tira) : ficha(item.tira)
        return (
          <button
            key={item.id}
            type="button"
            aria-label={nomeDoItem(item)}
            aria-pressed={sel === item.id}
            data-fg-item={item.id}
            disabled={travado}
            className={cn(treme && 'fg-wrong')}
            {...bound}
            onClick={drag.tap(() => tocarCartao(item.id))}
          >
            <svg
              viewBox={item.caixa ? '0 0 320 170' : '0 0 100 100'}
              aria-hidden="true"
              style={{ display: 'block', width: '100%', height: '100%' }}
            >
              <Tracos tracos={desenho} />
            </svg>
          </button>
        )
      })}
    </AreaAula>
  )
}
