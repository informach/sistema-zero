'use client'

import {
  SACOLA_NOME,
  type SacolaCesto,
  type SacolaFigura,
  sacolaCompleta,
  sacolaPostoCerto,
} from '@sistemazero/core/activity-games/explorador/a3'
import { Fragment, useEffect, useRef, useState } from 'react'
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
import {
  BRINQUEDO,
  CAIXA_FRENTE,
  CAIXA_FUNDO,
  CESTO,
  PALCO,
  SACOLA_FRENTE,
  SACOLA_FUNDO,
} from './a3-sacola-arte'
import type { ExploradorGameProps } from './tipos'

/**
 * A11 · Pode, não pode, vai acontecer (protótipo `A11-Sacola`). Cada cartão (a peça da sacola, ou
 * a cena com a caixa e a peça a tirar) vai para um cesto: arrastar, ou tocar no cartão e depois no
 * cesto. O cesto errado confere na hora: o cartão treme vermelho (`item-*`) e o Zappy diz o porquê;
 * no próximo toque ele volta. Com todos certos, no momento 1 o servidor pede o passo do Zappy
 * (`etapa-2`): a sacola balança, sai a peça (`tirada`) e a tela confere de novo (`tirou`).
 */
const SETA: readonly Traco[] = [
  ['M112 38C140 -2 226 -2 262 34', 'none', ROXO.main, 6],
  ['M264 14L263 36L241 35', 'none', ROXO.main, 6],
]
const ALVO: readonly Traco[] = [
  [circulo(268, 96, 44), ROXO.edge],
  [circulo(268, 91, 44), '#fff', ROXO.main, 5],
]

/** A ficha da sacola (100 × 100). As peças das caixas são menores e ganham um fundo branco. */
function Ficha({ figura }: Readonly<{ figura: SacolaFigura }>) {
  if (figura === 'estrela' || figura === 'lua') return <Tracos tracos={BRINQUEDO[figura]} />
  return (
    <>
      <Tracos tracos={[[circulo(50, 50, 44), '#fff', ROXO.edge, 4]]} />
      <g transform="translate(18 18) scale(1.6)">
        <Tracos tracos={BRINQUEDO[figura]} />
      </g>
    </>
  )
}

/** As casas das peças dentro da janela da caixa (até 6: três em cima, o resto embaixo). */
function casasDaCaixa(n: number): readonly (readonly [number, number])[] {
  const cima = Math.min(3, n)
  const linha = (k: number, y: number) =>
    Array.from({ length: k }, (_, i) => [112 + (i - (k - 1) / 2) * 56, y] as const)
  return [...linha(cima, 87), ...linha(n - cima, 121)]
}

/** A cena do momento 2 (viewBox 320 × 170): a caixa do vídeo, a seta e a peça a tirar. */
function CenaDaCaixa({
  caixa,
  tira,
}: Readonly<{ caixa: readonly SacolaFigura[]; tira: SacolaFigura }>) {
  return (
    <>
      <Tracos tracos={[['M0 0h320v170H0z', '#eaf6ff']]} />
      <g transform="translate(10 38) scale(.3 .34)">
        <Tracos tracos={CAIXA_FUNDO} />
      </g>
      {casasDaCaixa(caixa.length).map(([cx, cy], i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: as peças da caixa não mudam
        <g key={i} transform={`translate(${cx - 16.4} ${cy - 16.4}) scale(.82)`}>
          <Tracos tracos={BRINQUEDO[caixa[i] ?? 'redonda']} />
        </g>
      ))}
      <g transform="translate(10 38) scale(.3 .34)">
        <Tracos tracos={CAIXA_FRENTE} />
      </g>
      <Tracos tracos={SETA} />
      <Tracos tracos={ALVO} />
      <g transform="translate(238 60) scale(1.5)">
        <Tracos tracos={BRINQUEDO[tira]} />
      </g>
    </>
  )
}

type Cesto = Readonly<{ k: SacolaCesto; nome: string; desenho: keyof typeof CESTO }>

/** Os sinais dos cestos são os mesmos do vídeo: ✓ pode, ✓✓ vai, ? talvez e ✕ não pode. */
function cestosDe(verbo: 'sair' | 'acontecer', cestos: readonly SacolaCesto[]): readonly Cesto[] {
  return cestos.map((k) => {
    if (k === 'nao')
      return { k, nome: verbo === 'sair' ? 'Não pode sair' : 'Não pode acontecer', desenho: 'nao' }
    if (k === 'vai') return { k, nome: 'Vai acontecer', desenho: 'vai' }
    return verbo === 'sair'
      ? { k, nome: 'Pode sair', desenho: 'pode' }
      : { k, nome: 'Pode acontecer', desenho: 'talvez' }
  })
}

const CHEIO = { display: 'block', width: '100%', height: '100%' } as const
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

  // Os cartões esperam na prateleira e os cestos ficam na mesa, como no vídeo. Dentro do cesto, a
  // cena da caixa encolhe para caber na boca, e a frente do cesto cobre a borda de baixo do cartão.
  const cesto = cenas
    ? { x0: 61, passo: 384, y: 352, w: 310, h: 300 }
    : { x0: 470, passo: 350, y: 346, w: 330, h: 306 }
  const cartao = cenas
    ? { x0: 46, passo: 384, y: 122, w: 340, h: 181 }
    : { x0: 610, passo: 220, y: 128, w: 174, h: 174 }
  const guardado = cenas ? { w: 226, h: 120, dy: 10 } : { w: 174, h: 174, dy: 2 }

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
  // A peça que saiu não continua dentro da sacola.
  const saiu = tirando === 'saiu' && tirada ? sacola.lastIndexOf(tirada) : -1
  const lugaresNaSacola: readonly (readonly [number, number, number])[] =
    sacola.length <= 3
      ? [
          [66, 252, 1.06],
          [186, 238, 1.06],
          [124, 334, 1.06],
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
      <svg
        viewBox="0 0 1152 552"
        aria-hidden="true"
        style={{ ...pos(24, 112, 1152, 552), borderRadius: 28, pointerEvents: 'none' }}
      >
        <Tracos tracos={PALCO[config.verbo]} />
      </svg>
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
            ...pos(56, 188, 360, 460),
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
            <Tracos tracos={SACOLA_FUNDO} />
            {sacola.map((figura, i) => {
              if (i === saiu) return null
              const [x, y, s] = lugaresNaSacola[i] ?? [0, 0, 1]
              return (
                // biome-ignore lint/suspicious/noArrayIndexKey: as peças da sacola não mudam
                <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
                  <Ficha figura={figura} />
                </g>
              )
            })}
            <Tracos tracos={SACOLA_FRENTE} />
          </svg>
        </button>
      )}
      {tirando === 'saiu' && tirada ? (
        <div
          aria-hidden="true"
          data-fg-saiu={tirada}
          className="fg-pop"
          style={{
            ...pos(161, 124, 150, 150),
            borderRadius: '50%',
            background: '#fff',
            boxShadow: `0 0 0 5px ${CORES.amarelo}, 0 0 40px 12px rgba(255,192,46,.5)`,
            display: 'grid',
            placeItems: 'center',
            zIndex: 30,
          }}
        >
          <svg width="130" height="130" viewBox="0 0 100 100" aria-hidden="true">
            <Ficha figura={tirada} />
          </svg>
        </div>
      ) : null}
      {cestos.map((item, i) => {
        const x = cesto.x0 + i * cesto.passo
        const cheio = play.postos.some((posto) => posto.cesto === item.k)
        const brilho =
          sel !== null && !cheio
            ? `drop-shadow(0 0 5px ${CORES.amarelo}) drop-shadow(0 0 12px ${CORES.amarelo})`
            : undefined
        const camada = { ...pos(x, cesto.y, cesto.w, cesto.h), filter: brilho }
        const treme = marks.has(`cesto-${item.k}`) && 'fg-wrong'
        return (
          <Fragment key={item.k}>
            <button
              type="button"
              aria-label={item.nome}
              data-fg-drop={`cesto-${item.k}`}
              disabled={travado}
              onClick={() => tocarCesto(item.k)}
              className={cn(treme)}
              style={{
                ...camada,
                border: 0,
                padding: 0,
                background: 'transparent',
                cursor: 'pointer',
                zIndex: 6,
              }}
            >
              <svg viewBox="0 0 320 310" aria-hidden="true" style={CHEIO}>
                <Tracos tracos={CESTO[item.desenho].fundo} />
              </svg>
            </button>
            <div
              aria-hidden="true"
              className={cn(treme)}
              style={{ ...camada, zIndex: 25, pointerEvents: 'none' }}
            >
              <svg viewBox="0 0 320 310" aria-hidden="true" style={CHEIO}>
                <Tracos tracos={CESTO[item.desenho].frente} />
              </svg>
            </div>
          </Fragment>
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
                cesto.x0 + indice * cesto.passo + (cesto.w - guardado.w) / 2 + juntos * 24,
                cesto.y + guardado.dy - juntos * 16,
              ]
            : [cartao.x0 + i * cartao.passo, cartao.y]
        const { w, h } = posto ? guardado : cartao
        const treme = errado && marks.has(`item-${item.id}`)
        const bound = arrastavel(drag.bind(item.id, travado || certo), {
          ...pos(x, y, w, h),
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
              style={CHEIO}
            >
              {item.caixa ? (
                <CenaDaCaixa caixa={item.caixa} tira={item.tira} />
              ) : (
                <>
                  <Tracos tracos={[['M0 0h100v100H0z', '#eaf6ff']]} />
                  <g transform="translate(9 9) scale(.82)">
                    <Ficha figura={item.tira} />
                  </g>
                </>
              )}
            </svg>
          </button>
        )
      })}
    </AreaAula>
  )
}
