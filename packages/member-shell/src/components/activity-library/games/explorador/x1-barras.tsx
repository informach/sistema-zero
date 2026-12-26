'use client'

import { barrasFim, barrasOcupa } from '@sistemazero/core/activity-games/explorador/x1'
import { type CSSProperties, useEffect, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { useTemporizadores } from './a1-pecas'
import { BALOO, em, Quadro, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { CartasX1, Conta, Rotulo, X1_COR } from './x1-comum'

/**
 * Aula 4 · A barra da história (protótipo `E04-Barras`). Em cima, a barra do todo em malha; embaixo,
 * o trilho do mesmo comprimento. Momento 1: levar a barra da parte para o começo do trilho (a tela
 * guia: arrastar ou tocar) e completar com uma das barras (`peca-n`): a que passa do fim fica
 * vermelha (`passou`), a curta deixa um buraco tracejado (`buraco`), e as duas voltam. Momento 2:
 * [?][?] e o bloco a mais; tirar o bloco (arrastar para fora ou tocar: as duas barras encolhem) e
 * escolher na carta quanto vale cada peça, que se desenha no trilho tantas vezes quantas peças.
 */

const H = 80
const PARTE = { cor: '#7fb0ff', degrau: X1_COR.azul }
const COMPLETA = { cor: '#8ee0b4', degrau: X1_COR.verde }
const TODO = { cor: '#ffb27a', degrau: '#c95f17' }
const ESCONDIDA = { cor: '#d8c8ff', degrau: '#6d3bf5' }
/** Para onde vai o bloco tirado no momento 2. */
const FORA = { x: 796, y: 308 }

type Cores = Readonly<{ cor: string; degrau: string }>

/** O desenho de uma barra de malha: os quadradinhos e o número no meio. */
function Barra({
  n,
  u,
  cores,
  texto = String(n),
  grade = true,
  style,
  className,
}: Readonly<{
  n: number
  u: number
  cores: Cores
  texto?: string
  grade?: boolean
  style?: CSSProperties
  className?: string
}>) {
  return (
    <span
      aria-hidden="true"
      className={cn('block', className)}
      style={{
        position: 'relative',
        width: n * u,
        height: H,
        borderRadius: 12,
        background: cores.cor,
        boxShadow: `inset 0 -7px 0 ${cores.degrau}, 0 4px 0 rgba(15,26,51,.12)`,
        ...style,
      }}
    >
      {grade
        ? Array.from({ length: n - 1 }, (_, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: as linhas da malha, fixas
              key={i}
              style={{
                position: 'absolute',
                left: (i + 1) * u - 1,
                top: 8,
                bottom: 14,
                width: 3,
                borderRadius: 2,
                background: 'rgba(255,255,255,.7)',
              }}
            />
          ))
        : null}
      {texto && (
        <span
          style={{
            ...BALOO,
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -58%)',
            minWidth: 52,
            height: 52,
            padding: '0 8px',
            boxSizing: 'border-box',
            borderRadius: 16,
            background: '#fff',
            color: X1_COR.funda,
            fontSize: 40,
            lineHeight: '54px',
            textAlign: 'center',
          }}
        >
          {texto}
        </span>
      )}
    </span>
  )
}

/** O pedaço vermelho de fora (passou) ou o buraco tracejado (sobrou). */
function Sobra({
  x,
  y,
  w,
  passou,
}: Readonly<{ x: number; y: number; w: number; passou: boolean }>) {
  return (
    <span
      aria-hidden="true"
      className="fg-pulso"
      style={{
        ...em(x, y, w, H),
        boxSizing: 'border-box',
        border: `5px dashed ${X1_COR.vermelho}`,
        borderRadius: 12,
        background: passou ? X1_COR.vermelhoTranslucido : X1_COR.vermelhoFraco,
        zIndex: 25,
        pointerEvents: 'none',
      }}
    />
  )
}

export function BarrasGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_barras'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const m1 = config.momento === 1
  const [ref, retrato] = useRetrato()
  const largura = retrato ? 528 : 1152
  // A faixa de respostas precisa caber inteira, inclusive quando a peça passa do fim.
  const U = retrato ? (m1 ? 48 : 38) : m1 ? 90 : 72
  const BX = retrato ? (m1 ? 48 : 36) : m1 ? 196 : 166
  const TOP = 38
  const RAIL = m1 ? 160 : 150
  const total = config.total
  const parte = config.parte ?? 0
  const iguais = config.iguais ?? 2
  const extra = config.extra ?? 0
  const fim = barrasFim(config)
  const certo = m1 ? total - parte : fim / iguais
  const e = play.escolha
  const passou = disabled && e === certo

  // A escolha errada fica um instante no trilho, mostrando o porquê, e volta.
  const chave = [...marks].join(' ')
  const errou = e !== null && (marks.has(`peca-${e}`) || (!m1 && marks.has(`carta-${e}`)))
  const [mostraErro, setMostraErro] = useState(errou)
  const timers = useTemporizadores()
  useEffect(() => {
    timers.limpar()
    const mostra = /\b(passou|buraco)\b/.test(chave)
    setMostraErro(mostra)
    if (mostra) timers.depois(() => setMostraErro(false), m1 ? 1600 : 1800)
  }, [chave, timers, m1])
  const noTrilho = e !== null && (passou || (errou && mostraErro)) ? e : null

  function encaixar() {
    if (parado || play.encaixou) return
    onPlay({ ...play, encaixou: true, escolha: null })
    onSay(
      m1
        ? `O ${parte} encaixou no começo. Que barra completa até o ${total}?`
        : `Tirou o ${extra}. Quanto vale cada peça igual?`,
    )
  }
  function escolher(n: number) {
    if (parado) return
    decide({ ...play, escolha: n })
  }
  const drag = useFaiscaDrag((item, target) => {
    if (item === 'parte') {
      if (target === 'trilho') return encaixar()
      return onSay(`Solte a barra no trilho, embaixo da barra de ${total}.`)
    }
    if (item === 'extra') {
      if (target === 'trilho') return onSay(`Arraste o ${extra} para fora da barra.`)
      return encaixar()
    }
    const n = Number(item.replace('peca-', ''))
    if (target === 'trilho') return escolher(n)
    onSay(`Solte a barra no trilho, depois do ${parte}.`)
  })

  /**
   * Um pedaço que se arrasta ou se toca (a barra da parte, as que completam, o bloco a mais). É uma
   * função e não um componente: o arraste re-desenha a tela e o botão precisa continuar o mesmo.
   */
  function solta({
    id,
    n,
    x,
    y,
    cores,
    rotulo,
    onToque,
    destaque = false,
    treme = false,
  }: Readonly<{
    id: string
    n: number
    x: number
    y: number
    cores: Cores
    rotulo: string
    onToque: () => void
    destaque?: boolean
    treme?: boolean
  }>) {
    const bound = drag.bind(id, parado)
    return (
      <div
        key={id}
        className="transition-[left,top] duration-300"
        style={{ ...em(x, y, n * U, H), zIndex: 20 }}
      >
        <button
          type="button"
          aria-label={rotulo}
          disabled={parado}
          onPointerDown={bound.onPointerDown}
          onPointerMove={bound.onPointerMove}
          onPointerUp={bound.onPointerUp}
          onPointerCancel={bound.onPointerCancel}
          onClick={drag.tap(onToque)}
          className={cn('block rounded-[12px] border-0 bg-transparent p-0', treme && 'fg-wrong')}
          style={{
            width: n * U,
            height: H,
            touchAction: 'none',
            cursor: parado ? 'default' : 'grab',
            boxShadow: destaque ? `0 0 0 4px ${X1_COR.amarelo}, 0 4px 0 4px #e8a317` : undefined,
            ...bound.style,
          }}
        >
          <Barra n={n} u={U} cores={cores} />
        </button>
      </div>
    )
  }

  // ── momento 1 ──
  if (m1) {
    const pecas = config.pecas ?? []
    const bandejaX = (i: number) =>
      (retrato ? 28 : 96) +
      pecas.slice(0, i).reduce((soma, p) => soma + p * U + (retrato ? 20 : 40), 0)
    const ocupa = noTrilho === null ? 0 : barrasOcupa(config, noTrilho)
    return (
      <div ref={ref} className="w-full min-w-0">
        <Quadro largura={largura} altura={552} fundo={X1_COR.quadro}>
          <div data-fg-drop="fora" aria-hidden="true" style={em(0, 0, largura, 552)} />
          <span
            data-fg-drop="trilho"
            aria-hidden="true"
            style={{
              ...em(BX, RAIL, total * U, H),
              boxSizing: 'border-box',
              border: `4px dashed ${X1_COR.linha}`,
              borderRadius: 14,
              background: '#fff',
            }}
          />
          <span
            aria-hidden="true"
            style={{
              ...em(BX + total * U, 24, 0, 236),
              marginLeft: -3,
              borderLeft: `6px dashed ${X1_COR.funda}`,
              zIndex: 9,
            }}
          />
          <div style={{ ...em(BX, TOP), zIndex: 10 }}>
            <Barra n={total} u={U} cores={TODO} />
          </div>
          {play.encaixou ? (
            <div
              data-fg-drop="trilho"
              role="img"
              aria-label={`Barra ${parte}, no trilho`}
              style={{ ...em(BX, RAIL), zIndex: 10 }}
            >
              <Barra n={parte} u={U} cores={PARTE} />
            </div>
          ) : (
            solta({
              id: 'parte',
              n: parte,
              x: BX,
              y: 338,
              cores: PARTE,
              rotulo: `Barra ${parte}. Toque ou arraste para o trilho.`,
              onToque: encaixar,
              destaque: true,
            })
          )}
          {play.encaixou
            ? pecas.map((p, i) =>
                p === noTrilho ? (
                  <div
                    key={p}
                    role="img"
                    aria-label={`Barra ${p}, no trilho`}
                    className={cn(!passou && 'fg-wrong')}
                    style={{ ...em(BX + parte * U, RAIL), zIndex: 20 }}
                  >
                    <Barra
                      n={p}
                      u={U}
                      cores={COMPLETA}
                      style={passou ? undefined : { boxShadow: `0 0 0 5px ${X1_COR.vermelho}` }}
                    />
                  </div>
                ) : (
                  solta({
                    id: `peca-${p}`,
                    n: p,
                    x: bandejaX(i),
                    y: 338,
                    cores: COMPLETA,
                    rotulo: `Barra ${p}. Toque ou arraste para o trilho.`,
                    onToque: () => escolher(p),
                  })
                ),
              )
            : null}
          {noTrilho !== null && !passou && ocupa !== total ? (
            <Sobra
              x={ocupa > total ? BX + total * U : BX + ocupa * U}
              y={RAIL}
              w={Math.abs(ocupa - total) * U}
              passou={ocupa > total}
            />
          ) : null}
          {passou ? (
            <Conta
              texto={`${parte} + ${certo} = ${total}`}
              left={retrato ? 116 : 416}
              top={retrato ? 340 : 260}
            />
          ) : null}
        </Quadro>
      </div>
    )
  }

  // ── momento 2 ──
  const tirou = play.encaixou
  const ate = tirou ? fim : total
  const cartas = config.cartas ?? []
  const ocupa = noTrilho === null ? 0 : barrasOcupa(config, noTrilho)
  return (
    <div ref={ref} className="w-full min-w-0">
      <Quadro largura={largura} altura={552} fundo={X1_COR.quadro}>
        <div data-fg-drop="fora" aria-hidden="true" style={em(0, 0, largura, 552)} />
        <span
          data-fg-drop="trilho"
          aria-hidden="true"
          style={{
            ...em(BX, RAIL, ate * U, H),
            boxSizing: 'border-box',
            border: `4px dashed ${X1_COR.linha}`,
            borderRadius: 14,
            background: '#fff',
          }}
        />
        {tirou ? (
          <span
            aria-hidden="true"
            style={{
              ...em(BX + fim * U, RAIL, extra * U, H),
              boxSizing: 'border-box',
              border: '4px dashed #dbe4f5',
              borderRadius: 14,
            }}
          />
        ) : null}
        <span
          aria-hidden="true"
          className="transition-[left] duration-300"
          style={{
            ...em(BX + ate * U, 24, 0, 220),
            marginLeft: -3,
            borderLeft: `6px dashed ${X1_COR.funda}`,
            zIndex: 9,
          }}
        />
        <div style={{ ...em(BX, TOP), zIndex: 10 }}>
          <Barra n={ate} u={U} cores={TODO} />
        </div>
        {tirou ? (
          <div style={{ ...em(BX + fim * U, TOP), zIndex: 9, opacity: 0.5 }}>
            <Barra n={extra} u={U} cores={{ cor: '#ffe1cc', degrau: '#f0b48a' }} texto="" />
          </div>
        ) : null}
        {noTrilho !== null
          ? Array.from({ length: iguais }, (_, k) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: as peças iguais, lado a lado
                key={k}
                role="img"
                aria-label={`Peça ${noTrilho}`}
                className="fg-pop"
                style={{ ...em(BX + k * noTrilho * U, RAIL), zIndex: 12 }}
              >
                <Barra n={noTrilho} u={U} cores={COMPLETA} />
              </div>
            ))
          : Array.from({ length: iguais }, (_, k) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: as peças escondidas, lado a lado
                key={k}
                data-fg-drop="trilho"
                role="img"
                aria-label="Peça escondida"
                style={{ ...em(BX + k * certo * U, RAIL), zIndex: 12 }}
              >
                <Barra n={certo} u={U} cores={ESCONDIDA} texto="?" grade={false} />
              </div>
            ))}
        {noTrilho !== null && !passou && ocupa !== fim ? (
          <Sobra
            x={ocupa > fim ? BX + fim * U : BX + ocupa * U}
            y={RAIL}
            w={Math.abs(ocupa - fim) * U}
            passou={ocupa > fim}
          />
        ) : null}
        {tirou && !passou ? (
          <div
            role="img"
            aria-label={`${extra} unidades, fora`}
            style={{
              ...em(retrato ? 345 : FORA.x, retrato ? 265 : FORA.y),
              zIndex: 20,
              opacity: 0.45,
            }}
          >
            <Barra n={extra} u={U} cores={PARTE} />
          </div>
        ) : (
          solta({
            id: 'extra',
            n: extra,
            x: BX + fim * U,
            y: RAIL,
            cores: PARTE,
            rotulo: `${extra} unidades. Toque ou arraste para fora.`,
            onToque: encaixar,
            destaque: true,
            treme: marks.has('extra'),
          })
        )}
        {passou ? (
          <Conta
            texto={`${Array(iguais).fill(certo).join(' + ')} + ${extra} = ${total}`}
            left={retrato ? 65 : 166}
            top={288}
          />
        ) : null}
        {tirou && (
          <>
            {(!retrato || !passou) && (
              <Rotulo
                left={retrato ? 38 : 126}
                top={retrato ? 273 : 420}
                width={200}
                alinhar="right"
              >
                cada peça:
              </Rotulo>
            )}
            <CartasX1
              opcoes={cartas}
              escolha={e}
              marks={marks}
              certa={passou}
              disabled={parado}
              onPick={escolher}
              style={{ position: 'absolute', left: retrato ? 51 : 356, top: 392 }}
            />
          </>
        )}
      </Quadro>
    </div>
  )
}
