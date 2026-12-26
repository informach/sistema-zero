'use client'

import type { FaiscaGamePlayOf } from '@sistemazero/core/activity-games'
import {
  aulaExpCrescerFigura,
  aulaExpCrescerMalha,
  aulaExpCrescerNovas,
} from '@sistemazero/core/activity-games/explorador/x3'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { BALOO, em, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import {
  useX3Arrasto,
  useX3Aviso,
  X3_COR,
  X3_ROXO,
  X3Cartas,
  X3Contador,
  X3Prancha,
  X3Rotulo,
} from './x3-comum'

/**
 * Aula 12 · A figura que cresce (protótipo `E12-Crescer`).
 * Momento 1: as figuras prontas (o que chegou em laranja) e a tabela figura × peças. A criança
 * monta a figura seguinte: a anterior em cinza e as casas tracejadas do que chega. Arrastar a peça
 * do montinho, tocar na peça e na casa, ou só tocar na casa (leva a primeira do montinho). A peça
 * na parte antiga ou fora das tracejadas confere na hora (`casa-c-r` treme) e volta no toque
 * seguinte. Completa, a tabela mostra o total.
 * Momento 2: a faixa das figuras 1 a N. “Quantos saltos?” (o 10 mostra os 3 saltos da 1 à 4,
 * marca `saltos`); o acerto abre o “+3” (`etapa-2`): cada toque dá um salto e preenche a figura
 * seguinte; no último, “quantas peças?” (`etapa-3`).
 */

type Props = ExploradorGameProps<'aula_exp_crescer'>
type Play = FaiscaGamePlayOf<'aula_exp_crescer'>
type Celula = readonly [number, number]
const T = X3_ROXO

export function CrescerGame(props: Props) {
  return props.config.momento === 1 ? <Montar {...props} /> : <Saltar {...props} />
}

const tem = (lista: readonly Celula[], c: number, r: number) =>
  lista.some(([a, b]) => a === c && b === r)

/** M1: as figuras pequenas, a malha da figura nova e o montinho (na área do protótipo). */
const S1 = 36
const FY = 60
const S = 60
const GX = 36
const GY = 448

function Montar({ config, play, disabled, marks, mode, onPlay, onDecide, onSay }: Props) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const [ref, retrato] = useRetrato(740)
  const TAB_X = retrato ? 135 : 696
  const TAB_Y = retrato ? 562 : 16
  const MONTINHO_X = retrato ? 158 : 720
  const MONTINHO_Y = retrato ? 478 : 400
  const figuras = config.figuras ?? 3
  const alvo = figuras + 1
  const montinho = config.montinho ?? 0
  const velhas = aulaExpCrescerFigura(config, figuras)
  const novas = aulaExpCrescerNovas(config, alvo)
  const malha = aulaExpCrescerMalha(config)
  const chega = config.chega?.length ?? 0
  const pecasDa = (n: number) => (config.base?.length ?? 0) + (n - 1) * chega
  const certas = play.postas.filter(([c, r]) => tem(novas, c, r))
  const feito = certas.length === novas.length
  const [sel, setSel] = useState<number | null>(null)
  const [cheia, acenderCheia] = useX3Aviso<string>()

  const xy = (c: number, r: number) => ({ x: GX + c * S + 2, y: GY - (r + 1) * S + 2 })
  const naCasa = (i: number) => ({ x: MONTINHO_X + i * 80, y: MONTINHO_Y })
  // Uma tentativa fora da figura não consome uma peça do montinho.
  const livres = Array.from({ length: montinho }, (_, i) => i).slice(certas.length)

  function por(c: number, r: number) {
    if (parado || feito) return
    // A peça errada volta ao montinho; as certas ficam.
    const base = play.postas.filter(([a, b]) => tem(novas, a, b))
    if (tem(base, c, r)) {
      acenderCheia(`${c}-${r}`)
      onSay('Essa casa já tem peça.')
      return
    }
    const postas: Play['postas'] = [...base, [c, r]]
    setSel(null)
    const boas = postas.filter(([a, b]) => tem(novas, a, b)).length
    if (!tem(novas, c, r) || boas === novas.length) {
      decide({ ...play, postas })
      return
    }
    onPlay({ ...play, postas })
    onSay(boas === 1 ? 'Isso! Chegou uma. E as outras?' : 'Mais uma! Falta quanto?')
  }
  function tocarPeca(i: number) {
    if (parado || feito) return
    setSel(i)
    onSay(`Agora toque numa casa com tracinhos da figura ${alvo}.`)
  }
  /** Em que casa a peça cai se for solta agora. */
  function alvoDe(item: string, dx: number, dy: number): readonly [number, number] | null {
    const p = naCasa(Number(item.slice('peca-'.length)))
    const c = Math.floor((p.x + dx + 32 - GX) / S)
    const r = Math.floor((GY - (p.y + dy + 32)) / S)
    return c < 0 || c >= malha.colunas || r < 0 || r >= malha.linhas ? null : [c, r]
  }
  const drag = useX3Arrasto((item, dx, dy) => {
    const casa = alvoDe(item, dx, dy)
    if (casa) por(casa[0], casa[1])
  })
  const aceso = drag.previa(alvoDe)

  // As figuras prontas, lado a lado, com o que chegou em laranja.
  const alturaFig = Math.max(1, ...velhas.map(([, r]) => r + 1))
  const figs: ReactNode[] = []
  const rotulos: ReactNode[] = []
  const centro = { transform: 'translateX(-50%)', zIndex: 2 }
  let fx = 30
  const xs: { ini: number; fim: number }[] = []
  for (let n = 1; n <= figuras; n++) {
    const cels = aulaExpCrescerFigura(config, n)
    const chegou = aulaExpCrescerNovas(config, n)
    const largura = Math.max(...cels.map(([c]) => c)) + 1
    for (const [c, r] of cels) {
      const nova = tem(chegou, c, r)
      figs.push(
        <rect
          key={`f${n}-${c}-${r}`}
          x={fx + c * S1 + 1}
          y={FY + (alturaFig - 1 - r) * S1 + 1}
          width={S1 - 2}
          height={S1 - 2}
          rx="5"
          fill={nova ? X3_COR.nova : T.light}
          stroke={nova ? X3_COR.novaEscura : T.main}
          strokeWidth="2.5"
        />,
      )
    }
    rotulos.push(
      <X3Rotulo
        key={'t' + n}
        x={fx + (largura * S1) / 2}
        y={FY + alturaFig * S1 + 5}
        tamanho={28}
        cor={T.deep}
        style={centro}
      >
        figura {n}
      </X3Rotulo>,
    )
    xs.push({ ini: fx, fim: fx + largura * S1 })
    fx += largura * S1 + 52
  }
  for (let n = 1; n < xs.length; n++) {
    const a = xs[n - 1]
    const b = xs[n]
    if (a && b)
      rotulos.push(
        <X3Rotulo
          key={'mais' + n}
          x={(a.fim + b.ini) / 2}
          y={FY + 19}
          tamanho={28}
          cor={X3_COR.novaEscura}
          style={centro}
        >
          +{chega}
        </X3Rotulo>,
      )
  }

  const marcadas = new Set(
    [...marks].flatMap((m) => {
      const [, c, r] = /^casa-(\d+)-(\d+)$/.exec(m) ?? []
      return c === undefined || r === undefined ? [] : [`${c}-${r}`]
    }),
  )
  const casas: ReactNode[] = []
  for (let r = 0; r < malha.linhas; r++)
    for (let c = 0; c < malha.colunas; c++) {
      if (tem(velhas, c, r)) continue
      const nova = tem(novas, c, r)
      const posta = tem(play.postas, c, r)
      const ruim = (posta && !nova) || cheia === `${c}-${r}`
      const quer = sel !== null && nova && !posta
      const { x, y } = xy(c, r)
      casas.push(
        <button
          key={`c-${c}-${r}`}
          type="button"
          data-fg-alvo={aceso?.[0] === c && aceso[1] === r ? '' : undefined}
          aria-label={
            posta
              ? nova
                ? 'Casa com peça nova'
                : 'Casa com peça fora do lugar'
              : nova
                ? `Casa tracejada, coluna ${c + 1}, linha ${r + 1}`
                : `Casa vazia, coluna ${c + 1}, linha ${r + 1}`
          }
          disabled={parado}
          onClick={() => {
            if (!livres.length) return
            por(c, r)
          }}
          className={cn('p-0', (ruim || marcadas.has(`${c}-${r}`)) && 'fg-wrong')}
          style={{
            ...em(x, y, 56, 56),
            boxSizing: 'border-box',
            borderRadius: 10,
            cursor: parado ? 'default' : 'pointer',
            zIndex: 6,
            background: ruim
              ? X3_COR.vermelhoClaro
              : posta
                ? X3_COR.nova
                : nova
                  ? quer
                    ? X3_COR.creme
                    : '#fff'
                  : 'rgba(255,255,255,.35)',
            border: ruim
              ? `4px solid ${X3_COR.vermelho}`
              : posta
                ? '0'
                : nova
                  ? `4px dashed ${quer ? X3_COR.amareloForte : X3_COR.novaEscura}`
                  : `2px dotted ${T.edge}`,
            boxShadow: posta && !ruim ? `inset 0 -6px 0 ${X3_COR.novaEscura}` : 'none',
          }}
        />,
      )
    }

  const tabela = Array.from({ length: alvo }, (_, i) => {
    const ultima = i === alvo - 1
    return { f: i + 1, p: ultima && !feito ? '?' : String(pecasDa(i + 1)), ultima }
  })

  return (
    <div ref={ref} className="w-full min-w-0">
      <X3Prancha tema={T} largura={retrato ? 700 : undefined} altura={retrato ? 878 : undefined}>
        <svg
          aria-hidden="true"
          width={retrato ? 700 : 1152}
          height={retrato ? 878 : 552}
          style={{ ...em(0, 0), zIndex: 1 }}
        >
          {figs}
          <rect
            x={TAB_X}
            y={retrato ? 467 : 358}
            width="430"
            height={retrato ? 88 : 176}
            rx="24"
            fill={T.bg}
            stroke={T.light}
            strokeWidth="3"
          />
        </svg>
        {rotulos}
        <X3Rotulo x={36} y={retrato ? 195 : 238} tamanho={26} cor={T.deep}>
          monte a figura {alvo}
        </X3Rotulo>
        <div
          aria-hidden="true"
          className="flex"
          style={{
            ...em(TAB_X, TAB_Y, 430, 60),
            ...BALOO,
            borderRadius: '18px 18px 0 0',
            background: T.main,
            color: '#fff',
            fontSize: 26,
            zIndex: 2,
          }}
        >
          <span className="grid place-items-center" style={{ width: 180 }}>
            figura
          </span>
          <span className="grid flex-1 place-items-center">peças</span>
        </div>
        {tabela.map((t, i) => (
          <div
            key={t.f}
            role="group"
            aria-label={`Figura ${t.f}: ${t.p === '?' ? 'quantas peças?' : `${t.p} peças`}`}
            className="flex"
            style={{
              ...em(TAB_X, TAB_Y + 60 + i * 60, 430, 60),
              ...BALOO,
              boxSizing: 'border-box',
              background: t.ultima ? X3_COR.creme : '#fff',
              border: `3px solid ${T.light}`,
              borderTop: 0,
              fontSize: 36,
              color: T.deep,
              zIndex: 2,
            }}
          >
            <span
              className="grid place-items-center"
              style={{ width: 180, borderRight: `3px solid ${T.light}` }}
            >
              {t.f}
            </span>
            <span
              className={cn('grid flex-1 place-items-center', t.ultima && feito && 'fg-x3-chega')}
              style={{ color: t.ultima && feito ? X3_COR.verde : T.deep }}
            >
              {t.p}
            </span>
          </div>
        ))}
        {velhas.map(([c, r]) => {
          const { x, y } = xy(c, r)
          return (
            <span
              key={`v-${c}-${r}`}
              aria-hidden="true"
              style={{
                ...em(x, y, 56, 56),
                borderRadius: 10,
                background: '#c9cfdb',
                boxShadow: 'inset 0 -6px 0 #a3abbb',
                zIndex: 4,
              }}
            />
          )
        })}
        {casas}
        {livres.map((i) => {
          const p = naCasa(i)
          const arrastando = drag.arrasto?.item === `peca-${i}`
          return (
            <button
              key={i}
              type="button"
              aria-label={feito ? 'Peça que sobrou' : 'Peça nova'}
              aria-pressed={sel === i}
              disabled={parado || feito}
              {...drag.bind(`peca-${i}`, parado || feito)}
              onClick={drag.toque(() => tocarPeca(i))}
              className="border-0 p-0"
              style={{
                ...em(p.x, p.y, 64, 64),
                borderRadius: 12,
                background: X3_COR.nova,
                boxShadow: `inset 0 -7px 0 ${X3_COR.novaEscura}${sel === i ? `, 0 0 0 5px ${X3_COR.tinta}` : ''}`,
                touchAction: 'none',
                cursor: feito ? 'default' : 'grab',
                zIndex: arrastando ? 50 : 20,
                transform: arrastando
                  ? `translate(${drag.arrasto?.dx ?? 0}px, ${drag.arrasto?.dy ?? 0}px) scale(1.1)`
                  : undefined,
              }}
            />
          )
        })}
      </X3Prancha>
    </div>
  )
}

/** M2: a faixa das figuras, os saltos e o botão “+passo” (na área do protótipo). */
const PY = 94
const FYR = 190

function Saltar({ config, play, disabled, marks, mode, onPlay, onDecide, onSay }: Props) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const [ref, retrato] = useRetrato(740)
  const COLW = retrato ? 56 : 90
  const cx = (i: number) => (retrato ? 112 : 136) + i * (COLW + (retrato ? 4 : 8))
  const inicio = config.inicio ?? 1
  const passo = config.passo ?? 1
  const alvo = config.alvo ?? 2
  const saltos = alvo - 1
  // Os passos (públicos: da figura 1 à N são N − 1 saltos): a pergunta, os saltos, as peças.
  const fase: 'saltos' | 'pular' | 'pecas' =
    play.quantosSaltos !== saltos ? 'saltos' : play.saltos < saltos ? 'pular' : 'pecas'
  const ultimaCerta = inicio + saltos * passo
  const passou = disabled && fase === 'pecas' && play.resposta === ultimaCerta
  const n = fase === 'saltos' ? 0 : play.saltos

  function mais() {
    if (parado) return
    if (fase === 'saltos') {
      onSay('Primeiro responda: quantos saltos?')
      return
    }
    if (fase === 'pecas') {
      onSay(`Já chegou na figura ${alvo}.`)
      return
    }
    const proximo = play.saltos + 1
    if (proximo === saltos) {
      decide({ ...play, saltos: proximo })
      return
    }
    onPlay({ ...play, saltos: proximo })
    if (proximo === 1) onSay(`${inicio} mais ${passo} é ${inicio + passo}. Continue!`)
  }

  const arco = (i: number) => {
    const a = cx(i) + COLW / 2
    const b = cx(i + 1) + COLW / 2
    return `M${a} 92 Q${(a + b) / 2} 38 ${b} 92`
  }
  const mostraSaltos = marks.has('saltos')

  return (
    <div ref={ref} className="w-full min-w-0">
      <X3Prancha tema={T} largura={retrato ? 728 : undefined} altura={retrato ? 628 : undefined}>
        <X3Rotulo x={12} y={PY + 30} tamanho={26} cor={T.deep}>
          peças
        </X3Rotulo>
        <X3Rotulo x={12} y={FYR + 10} tamanho={26} cor={T.deep}>
          figura
        </X3Rotulo>
        {Array.from({ length: alvo }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: as figuras da faixa são fixas
            key={i}
            aria-hidden="true"
            className="grid place-items-center"
            style={{
              ...em(cx(i), FYR, COLW, 50),
              ...BALOO,
              borderRadius: 14,
              background: T.light,
              fontSize: 28,
              color: T.deep,
            }}
          >
            {i + 1}
          </span>
        ))}
        <svg
          aria-hidden="true"
          width={retrato ? 728 : 1152}
          height="552"
          className="pointer-events-none"
          style={{ ...em(0, 0), zIndex: 5 }}
        >
          {Array.from({ length: n }, (_, i) => (
            <path
              // biome-ignore lint/suspicious/noArrayIndexKey: um arco por salto
              key={`a-${i}`}
              d={arco(i)}
              stroke={X3_COR.nova}
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
            />
          ))}
          {mostraSaltos
            ? [0, 1, 2].map((i) => (
                <path
                  key={`d-${i}`}
                  d={arco(i)}
                  stroke={X3_COR.amareloForte}
                  strokeWidth="5"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray="8 8"
                />
              ))
            : null}
        </svg>
        {Array.from({ length: n }, (_, i) => (
          <X3Rotulo
            // biome-ignore lint/suspicious/noArrayIndexKey: um rótulo por salto
            key={`t-${i}`}
            x={cx(i) + (retrato ? 39 : 70)}
            y={18}
            tamanho={26}
            cor={X3_COR.novaEscura}
            style={{ zIndex: 6 }}
          >
            +{passo}
          </X3Rotulo>
        ))}
        {mostraSaltos
          ? [0, 1, 2].map((i) => (
              <X3Rotulo
                key={`s-${i}`}
                x={cx(i) + (retrato ? 49 : 84)}
                y={18}
                tamanho={26}
                cor={X3_COR.amareloEscuro}
                style={{ zIndex: 6 }}
              >
                {i + 1}
              </X3Rotulo>
            ))
          : null}
        {Array.from({ length: alvo }, (_, i) => {
          const feito = i <= n
          const ultima = i === alvo - 1
          const t = !feito ? '' : ultima && !passou ? '?' : String(inicio + passo * i)
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: os termos da faixa são fixos
              key={i}
              role="img"
              aria-label={`Figura ${i + 1}: ${t || 'vazia'}`}
              className={cn('grid place-items-center', feito && i === n && i > 0 && 'fg-x3-chega')}
              style={{
                ...em(cx(i), PY, COLW, 90),
                ...BALOO,
                boxSizing: 'border-box',
                borderRadius: 18,
                background: feito ? (ultima ? X3_COR.creme : '#fff') : 'rgba(255,255,255,.5)',
                border: feito
                  ? `4px solid ${ultima ? X3_COR.amareloForte : T.main}`
                  : `3px dashed ${T.edge}`,
                fontSize: retrato ? 35 : 42,
                color: ultima && passou ? X3_COR.verde : T.deep,
              }}
            >
              {t}
            </span>
          )
        })}
        <X3Contador
          rotulo="saltos"
          valor={String(n)}
          x={retrato ? 170 : 736}
          y={retrato ? 274 : 308}
          w={150}
          h={120}
          tema={T}
        />
        <button
          type="button"
          aria-label={`Mais ${passo}: dar um salto`}
          disabled={parado}
          onClick={mais}
          className={cn(
            'border-0 active:translate-y-1',
            fase === 'pular' && n === 0 && 'fg-x3-brilha',
          )}
          style={{
            ...em(retrato ? 358 : 906, retrato ? 274 : 308, 200, 120),
            ...BALOO,
            borderRadius: 30,
            background: X3_COR.nova,
            color: '#fff',
            fontSize: 60,
            boxShadow: `0 9px 0 ${X3_COR.novaEscura}`,
            opacity: fase === 'pular' ? 1 : 0.5,
            cursor: parado ? 'default' : 'pointer',
            zIndex: 10,
          }}
        >
          +{passo}
        </button>
        {fase === 'saltos' || fase === 'pecas' ? (
          <>
            <X3Rotulo x={retrato ? 129 : 136} y={retrato ? 423 : 286} tamanho={30} cor={T.deep}>
              {fase === 'saltos' ? `Saltos da figura 1 até a ${alvo}?` : `Peças na figura ${alvo}?`}
            </X3Rotulo>
            <X3Cartas
              key={fase}
              opcoes={(fase === 'saltos' ? config.cartasSaltos : config.cartas) ?? []}
              escolha={fase === 'saltos' ? play.quantosSaltos : play.resposta}
              marks={marks}
              certa={passou}
              disabled={parado}
              onPick={(k) =>
                decide(fase === 'saltos' ? { ...play, quantosSaltos: k } : { ...play, resposta: k })
              }
              tema={T}
              x={retrato ? (fase === 'saltos' ? 225 : 151) : 136}
              y={retrato ? 475 : 338}
              rotulo={fase === 'saltos' ? 'Quantos saltos?' : 'Quantas peças?'}
            />
          </>
        ) : null}
      </X3Prancha>
    </div>
  )
}
