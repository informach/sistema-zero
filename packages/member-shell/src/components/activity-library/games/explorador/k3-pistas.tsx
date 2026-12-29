'use client'

import type { FaiscaGamePlayOf } from '@sistemazero/core/activity-games'
import {
  AULA_CON_FORMA_NOME,
  AULA_CON_FORMAS,
  AULA_CON_PINTURAS,
  aulaConPistasContra,
  aulaConPistasFora,
  aulaConPistasPassoM2,
  aulaConPistasPorque,
  aulaConPistasQuebra,
} from '@sistemazero/core/activity-games/explorador/k3'
import { useId, useState } from 'react'
import { cn } from '../../../../lib/cn'
import {
  K3_ANEL_CERTO,
  K3_ANEL_ERRADO,
  K3_COR,
  K3Estilos,
  K3Rotulo,
  k3Anel,
  k3AnelEscolhido,
} from './k3-comum'
import { QuadroAula, type TemaAula, temaAula } from './kit-aulas'
import { BALOO, em } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { useX3Arrasto } from './x3-comum'

/**
 * Aula 12 · Pistas e contraexemplo (protótipo `C12-Pistas`). Sem teclado.
 *
 * Momento 1: a placa da regra (“Todo triângulo é listrado”), o cartão virado (só o contorno) e,
 * pelo plano, ler a regra (tocar na placa), olhar o cartão (tocar nele) e concluir “Como ele é por
 * dentro?”; depois o registro “É triângulo, então é ☐”: levar o desenho listrado à lacuna
 * (arrastar, ou tocar no desenho e na lacuna). No fim o cartão aparece listrado. Com o cartão de
 * outra forma (`aulaConPistasFora`, Realizador 46), a conclusão fecha o brinquedo: sem registro,
 * e o cartão continua virado (a regra não diz como ele é).
 *
 * Momento 2: a fábrica (forma × pintura, “Fazer cartão”) e a tabela de tentativas com ✓ ou ✗ e o
 * porquê de cada cartão, que fica visível. Com um contraexemplo, “Precisa ser triângulo?” Sim / Não.
 * Com a resposta por razão do Inventor (`respostaPorRazao`, aula 17), não há Sim / Não: o
 * contraexemplo fecha o brinquedo e a resposta vem pelos cartões do “Por quê?” do kit.
 */

type Props = ExploradorGameProps<'aula_con_pistas'>
type Play = FaiscaGamePlayOf<'aula_con_pistas'>
type Forma = (typeof AULA_CON_FORMAS)[number]
type Pintura = (typeof AULA_CON_PINTURAS)[number]

/** As formas no quadro de 80 × 80. */
const FORMA_D: Readonly<Record<Forma, string>> = {
  triangulo: 'M40 8 L74 70 H6 Z',
  quadrado: 'M11 11 H69 V69 H11 Z',
  circulo: 'M40 6 A34 34 0 1 1 39.9 6 Z',
}
/** A lacuna do registro (momento 1) e a casa dos desenhos. */
const BOX = { x: 396, y: 276, w: 150, h: 128 } as const
const CASA: readonly (readonly [number, number])[] = [
  [216, 414],
  [376, 414],
]
const OK = (
  <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M5 12.5l4.5 4.5L19 7.5"
      stroke="#ffffff"
      strokeWidth="3.6"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)
const XIS = (
  <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M6.5 6.5l11 11M17.5 6.5l-11 11"
      stroke="#ffffff"
      strokeWidth="3.6"
      fill="none"
      strokeLinecap="round"
    />
  </svg>
)

/** Triângulo de lado `s` com o canto de cima em (x + s/2, y). */
function Tri({
  x,
  y,
  s,
  fill,
  tracejado = false,
  traco = K3_COR.tinta,
}: Readonly<{
  x: number
  y: number
  s: number
  fill: string
  tracejado?: boolean
  traco?: string
}>) {
  const h = s * 0.88
  return (
    <path
      d={`M${x + s / 2} ${y} L${x + s} ${y + h} H${x} Z`}
      fill={fill}
      stroke={traco}
      strokeWidth="3.5"
      strokeLinejoin="round"
      strokeDasharray={tracejado ? '7 6' : undefined}
    />
  )
}

/** O desenho da regra: o contorno da forma → a forma pintada. */
function RegraDesenho({
  forma,
  pintado,
  tema,
  largura,
}: Readonly<{ forma: Forma; pintado: string; tema: TemaAula; largura: number }>) {
  const formaEm = (x: number, fill: string, tracejado: boolean) =>
    forma === 'triangulo' ? (
      <Tri x={x} y={14} s={70} fill={fill} tracejado={tracejado} />
    ) : (
      <path
        d={FORMA_D[forma]}
        transform={`translate(${x - 5} 10)`}
        fill={fill}
        stroke={K3_COR.tinta}
        strokeWidth="3.5"
        strokeDasharray={tracejado ? '7 6' : undefined}
      />
    )
  return (
    <svg width={largura} height={(largura * 100) / 224} viewBox="0 0 224 100" aria-hidden="true">
      {formaEm(8, '#ffffff', true)}
      <path d="M90 48 H128" stroke={tema.main} strokeWidth="6" strokeLinecap="round" />
      <path
        d="M120 36 L134 48 L120 60"
        stroke={tema.main}
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {formaEm(146, pintado, false)}
    </svg>
  )
}

/** Uma forma pequena (o botão da fábrica, a prévia, a linha da tabela). */
function Mini({ forma, fill, w }: Readonly<{ forma: Forma | null; fill: string; w: number }>) {
  return (
    <svg width={w} height={w} viewBox="0 0 80 80" aria-hidden="true">
      {forma ? (
        <path
          d={FORMA_D[forma]}
          fill={fill}
          stroke={K3_COR.tinta}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      ) : null}
    </svg>
  )
}

export function PistasGame(props: Props) {
  const tema = temaAula(props.config.tema)
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const listras = `url(#${id}-lis)`
  const passo =
    props.config.momento === 1
      ? !props.play.leu
        ? 0
        : !props.play.olhou
          ? 1
          : 2
      : aulaConPistasPassoM2(props.config, props.play)
  return (
    <QuadroAula
      config={props.config}
      play={props.play}
      marks={props.marks}
      disabled={props.disabled}
      passo={passo}
      onPlay={props.onPlay}
      onDecide={props.onDecide}
    >
      <K3Estilos />
      <svg width="0" height="0" aria-hidden="true" className="absolute">
        <defs>
          <pattern
            id={`${id}-lis`}
            patternUnits="userSpaceOnUse"
            width="12"
            height="12"
            patternTransform="rotate(45)"
          >
            <rect x="0" y="0" width="12" height="12" fill="#ffffff" />
            <rect x="0" y="0" width="6" height="12" fill="#f08a24" />
          </pattern>
        </defs>
      </svg>
      {props.config.momento === 1 ? (
        <Momento1 {...props} tema={tema} listras={listras} />
      ) : (
        <Momento2 {...props} tema={tema} listras={listras} />
      )}
    </QuadroAula>
  )
}

type TelaProps = Props & Readonly<{ tema: TemaAula; listras: string }>

function Momento1({
  config,
  play,
  disabled,
  marks,
  mode,
  onPlay,
  onDecide,
  onSay,
  tema,
  listras,
}: TelaProps) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const regra = config.regra
  const forma = AULA_CON_FORMA_NOME[config.cartao ?? regra.forma]
  const formaRegra = AULA_CON_FORMA_NOME[regra.forma]
  const fillDe = (pintura: Pintura) => (pintura === 'listrado' ? listras : '#ffffff')
  /** A jogada sem a escolha que o servidor marcou errada (o próximo toque parte daqui). */
  const base: Play = {
    ...play,
    conclusao: play.conclusao && marks.has(`conclusao-${play.conclusao}`) ? null : play.conclusao,
    desenho: play.desenho && marks.has(`desenho-${play.desenho}`) ? null : play.desenho,
  }
  const concluiu = base.conclusao !== null
  /** O cartão de outra forma (R46): a regra não fala dele; não há registro nem revelação. */
  const fora = aulaConPistasFora(config)
  const revela = disabled && !fora && base.desenho !== null
  const [sel, setSel] = useState<Pintura | null>(null)

  function tocarPlaca() {
    if (parado) return
    if (!base.leu) decide({ ...base, leu: true })
    else onSay(`A regra: todo ${formaRegra} é ${regra.pintura}.`)
  }
  function tocarCartao() {
    if (parado) return
    if (!base.leu) onSay('Primeiro leia a regra: toque na placa.')
    else if (!base.olhou) decide({ ...base, olhou: true })
    else onSay(`É um ${forma}. Por dentro, não dá para ver.`)
  }
  function responder(conclusao: 'listrado' | 'liso' | 'nao') {
    if (parado || !base.olhou || concluiu) return
    decide({ ...base, conclusao })
  }
  function colocar(desenho: Pintura) {
    if (parado || !concluiu) return
    setSel(null)
    decide({ ...base, desenho })
  }
  function tocarDesenho(desenho: Pintura) {
    if (parado || base.desenho === desenho) return
    setSel(desenho)
    onSay('Agora toque na lacuna do registro.')
  }
  function tocarLacuna() {
    if (parado) return
    if (sel === null) {
      onSay('Toque num desenho e depois aqui na lacuna.')
      return
    }
    colocar(sel)
  }
  /** O desenho está em cima da lacuna do registro. */
  function alvoDe(item: string, dx: number, dy: number): true | null {
    const [x, y] = CASA[AULA_CON_PINTURAS.indexOf(item.slice('desenho-'.length) as Pintura)] ?? [
      0, 0,
    ]
    const cx = x + dx + 70
    const cy = y + dy + 56
    return Math.abs(cx - (BOX.x + BOX.w / 2)) < 110 && Math.abs(cy - (BOX.y + BOX.h / 2)) < 100
      ? true
      : null
  }
  const drag = useX3Arrasto((item, dx, dy) => {
    if (alvoDe(item, dx, dy)) colocar(item.slice('desenho-'.length) as Pintura)
  })
  const aceso = drag.previa(alvoDe)
  const placaAcesa = !base.leu && !parado
  const cartaoAceso = base.leu && !base.olhou && !parado
  const desenhoErrado = play.desenho !== null && marks.has(`desenho-${play.desenho}`)
  const opcoes = [
    { id: 'listrado', txt: 'listrado', fill: listras },
    { id: 'liso', txt: 'liso', fill: '#ffffff' },
    { id: 'nao', txt: 'não dá para saber', fill: null },
  ] as const

  return (
    <>
      <button
        type="button"
        aria-label={`A regra: todo ${formaRegra} é ${regra.pintura}`}
        disabled={parado}
        onClick={tocarPlaca}
        className={cn(
          'flex items-center border-0 active:translate-y-1',
          placaAcesa && 'fg-k3-brilha',
        )}
        style={{
          ...em(24, 80, 556, 150),
          padding: '0 18px',
          gap: 18,
          borderRadius: 28,
          background: '#ffffff',
          boxShadow: placaAcesa
            ? `0 0 0 4px ${K3_COR.amarelo}, 0 8px 0 4px ${K3_COR.amareloForte}`
            : k3Anel(tema),
          cursor: parado ? 'default' : 'pointer',
          zIndex: 6,
        }}
      >
        <RegraDesenho
          forma={regra.forma}
          pintado={fillDe(regra.pintura)}
          tema={tema}
          largura={224}
        />
        <span className="flex flex-col items-start text-left" style={{ gap: 2 }}>
          <span
            style={{
              fontFamily: 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)',
              fontWeight: 900,
              fontSize: 17,
              color: tema.main,
            }}
          >
            a regra
          </span>
          <span style={{ ...BALOO, fontSize: 34, lineHeight: 1.02, color: K3_COR.tinta }}>
            Todo {formaRegra}
            <br />é {regra.pintura}
          </span>
        </span>
      </button>

      <button
        type="button"
        aria-label={
          revela
            ? `O cartão: ${forma} ${regra.pintura}`
            : `O cartão virado: só o contorno de ${forma}`
        }
        disabled={parado}
        onClick={tocarCartao}
        className={cn('border-0 p-0 active:translate-y-1', cartaoAceso && 'fg-k3-brilha')}
        style={{
          ...em(616, 80, 190, 246),
          borderRadius: 24,
          background: revela ? '#ffffff' : tema.bg,
          boxShadow: cartaoAceso
            ? `0 0 0 4px ${K3_COR.amarelo}, 0 8px 0 4px ${K3_COR.amareloForte}`
            : k3Anel(tema),
          cursor: parado ? 'default' : 'pointer',
          zIndex: 6,
        }}
      >
        <svg width="190" height="246" viewBox="0 0 190 246" aria-hidden="true" style={em(0, 0)}>
          {config.cartao === 'triangulo' || !config.cartao ? (
            <path
              d="M95 34 L166 160 H24 Z"
              fill={revela ? fillDe(regra.pintura) : 'none'}
              stroke={K3_COR.tinta}
              strokeWidth="5"
              strokeLinejoin="round"
              strokeDasharray={revela ? undefined : '12 9'}
            />
          ) : (
            <path
              d={FORMA_D[config.cartao]}
              transform="translate(15 20) scale(2)"
              fill={revela ? fillDe(regra.pintura) : 'none'}
              stroke={K3_COR.tinta}
              strokeWidth="2.5"
              strokeDasharray={revela ? undefined : '6 4.5'}
            />
          )}
        </svg>
        {revela ? null : (
          <span
            aria-hidden="true"
            style={{ ...em(0, 96, 190), ...BALOO, fontSize: 54, color: tema.main }}
          >
            ?
          </span>
        )}
        <span
          aria-hidden="true"
          style={{
            ...em(0, 190, 190),
            fontFamily: 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)',
            fontWeight: 900,
            fontSize: 20,
            color: tema.deep,
          }}
        >
          um cartão
        </span>
      </button>

      {base.olhou ? (
        <>
          <span
            aria-hidden="true"
            style={{ ...em(838, 78), ...BALOO, fontSize: 26, color: tema.deep, zIndex: 6 }}
          >
            Como ele é por dentro?
          </span>
          <div
            role="group"
            aria-label="Como ele é por dentro?"
            className="flex flex-col"
            style={{ ...em(838, 124), gap: 14, zIndex: 6 }}
          >
            {opcoes.map((opcao) => {
              const on = play.conclusao === opcao.id
              const ruim = on && marks.has(`conclusao-${opcao.id}`)
              const ok = on && !ruim
              return (
                <button
                  key={opcao.id}
                  type="button"
                  aria-label={opcao.txt}
                  aria-pressed={on}
                  disabled={parado}
                  onClick={() => responder(opcao.id)}
                  className={cn(
                    'flex items-center border-0 active:translate-y-1',
                    ruim && 'fg-wrong',
                  )}
                  style={{
                    ...BALOO,
                    width: 290,
                    height: 70,
                    padding: '0 14px',
                    gap: 14,
                    borderRadius: 22,
                    fontSize: 26,
                    color: K3_COR.tinta,
                    cursor: parado ? 'default' : 'pointer',
                    background: ok ? K3_COR.verdeClaro : ruim ? K3_COR.vermelhoClaro : '#ffffff',
                    boxShadow: ok ? K3_ANEL_CERTO : ruim ? K3_ANEL_ERRADO : k3Anel(tema),
                  }}
                >
                  {opcao.fill ? (
                    <svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
                      <rect
                        x="3"
                        y="3"
                        width="40"
                        height="40"
                        rx="8"
                        fill={opcao.fill}
                        stroke={K3_COR.tinta}
                        strokeWidth="3"
                      />
                    </svg>
                  ) : null}
                  {opcao.txt}
                </button>
              )
            })}
          </div>
        </>
      ) : null}

      {concluiu && !fora ? (
        <>
          <div
            aria-hidden="true"
            style={{
              ...em(24, 260, 560, 276),
              borderRadius: 26,
              background: '#ffffff',
              boxShadow: `0 0 0 3px ${tema.light}`,
              zIndex: 4,
            }}
          />
          <K3Rotulo left={46} top={272} cor={tema.deep}>
            Registro
          </K3Rotulo>
          <span
            aria-hidden="true"
            style={{ ...em(46, 312), ...BALOO, fontSize: 34, color: K3_COR.tinta, zIndex: 5 }}
          >
            É {forma}, então é
          </span>
          <button
            type="button"
            data-fg-alvo={aceso ? '' : undefined}
            aria-label="Lacuna do registro"
            disabled={parado}
            onClick={tocarLacuna}
            className={cn('border-0 p-0', desenhoErrado && 'fg-wrong')}
            style={{
              ...em(BOX.x, BOX.y, BOX.w, BOX.h),
              borderRadius: 22,
              background: sel !== null ? K3_COR.creme : '#ffffff',
              boxShadow: sel !== null ? `0 0 0 4px ${K3_COR.amarelo}` : `0 0 0 3px ${tema.light}`,
              cursor: parado ? 'default' : 'pointer',
              zIndex: 5,
            }}
          >
            <svg width={BOX.w} height={BOX.h} viewBox="0 0 150 128" aria-hidden="true">
              <rect
                x="8"
                y="8"
                width="134"
                height="112"
                rx="16"
                fill="none"
                stroke={sel !== null ? K3_COR.amareloForte : tema.edge}
                strokeWidth="4"
                strokeDasharray="11 8"
              />
            </svg>
          </button>
          <K3Rotulo left={46} top={454} cor={K3_COR.cinza}>
            leve um
            <br />
            desenho:
          </K3Rotulo>
          {AULA_CON_PINTURAS.map((pintura, i) => {
            const naLacuna = base.desenho === pintura
            const [cx, cy] = CASA[i] ?? [0, 0]
            const x = naLacuna ? BOX.x + 5 : cx
            const y = naLacuna ? BOX.y + 8 : cy
            const arrastando = drag.arrasto?.item === `desenho-${pintura}`
            const ruim = desenhoErrado && play.desenho === pintura
            return (
              <button
                key={pintura}
                type="button"
                aria-label={`Desenho ${pintura}`}
                aria-pressed={sel === pintura}
                disabled={parado}
                {...drag.bind(`desenho-${pintura}`, parado || naLacuna)}
                onClick={drag.toque(() => tocarDesenho(pintura))}
                className={cn(
                  'flex flex-col items-center justify-center border-0 p-0',
                  ruim && 'fg-wrong',
                )}
                style={{
                  ...em(x, y, 140, 112),
                  gap: 4,
                  borderRadius: 20,
                  background: '#ffffff',
                  boxShadow:
                    sel === pintura
                      ? `0 0 0 5px ${K3_COR.tinta}, 0 7px 0 5px ${K3_COR.tinta}`
                      : naLacuna
                        ? K3_ANEL_CERTO
                        : k3Anel(tema),
                  cursor: parado ? 'default' : 'grab',
                  touchAction: 'none',
                  zIndex: arrastando ? 50 : 20,
                  transform: arrastando
                    ? `translate(${drag.arrasto?.dx ?? 0}px, ${drag.arrasto?.dy ?? 0}px) scale(1.08) rotate(-4deg)`
                    : undefined,
                }}
              >
                <svg width="76" height="62" viewBox="0 0 76 62" aria-hidden="true">
                  <rect
                    x="3"
                    y="3"
                    width="70"
                    height="56"
                    rx="10"
                    fill={fillDe(pintura)}
                    stroke={K3_COR.tinta}
                    strokeWidth="3"
                  />
                </svg>
                <span style={{ ...BALOO, fontSize: 22, color: K3_COR.tinta }}>{pintura}</span>
              </button>
            )
          })}
        </>
      ) : null}
    </>
  )
}

function Momento2({
  config,
  play,
  disabled,
  marks,
  mode,
  onPlay,
  onDecide,
  onSay,
  tema,
  listras,
}: TelaProps) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const regra = config.regra
  const formaRegra = AULA_CON_FORMA_NOME[regra.forma]
  const fillDe = (pintura: Pintura | null) =>
    pintura === 'listrado' ? listras : pintura === 'liso' ? '#ffffff' : '#eef0f8'
  const base: Play = {
    ...play,
    resposta: play.resposta && marks.has(`resposta-${play.resposta}`) ? null : play.resposta,
  }
  const [forma, setForma] = useState<Forma | null>(null)
  const [pintura, setPintura] = useState<Pintura | null>(null)
  const temContra = play.cartoes.some((c) => aulaConPistasContra(regra, c))
  const acendeContra = marks.has('contraexemplo')

  function escolherForma(f: Forma) {
    if (parado) return
    setForma(f)
    onSay(
      pintura === null
        ? `Um ${AULA_CON_FORMA_NOME[f]}. Agora escolha a pintura.`
        : 'Agora toque em Fazer cartão.',
    )
  }
  function escolherPintura(p: Pintura) {
    if (parado) return
    setPintura(p)
    onSay(forma === null ? 'Agora escolha a forma.' : 'Agora toque em Fazer cartão.')
  }
  function fazer() {
    if (parado) return
    if (forma === null) {
      onSay('Escolha uma forma primeiro.')
      return
    }
    if (pintura === null) {
      onSay('Escolha a pintura: listrado ou liso.')
      return
    }
    if (play.cartoes.some((c) => c.forma === forma && c.pintura === pintura)) {
      onSay('Esse cartão já está na tabela. Tente outro.')
      return
    }
    setForma(null)
    setPintura(null)
    decide({ ...base, cartoes: [...play.cartoes, { forma, pintura }] })
  }
  function responder(resposta: 'sim' | 'nao') {
    if (parado || !temContra || config.respostaPorRazao) return
    decide({ ...base, resposta })
  }

  const rotulo = (texto: string, left: number, top: number) => (
    <K3Rotulo left={left} top={top} cor={tema.deep}>
      {texto}
    </K3Rotulo>
  )
  const botao = (on: boolean) => ({
    background: on ? K3_COR.creme : '#ffffff',
    boxShadow: on ? k3AnelEscolhido(tema) : k3Anel(tema),
    cursor: parado ? 'default' : 'pointer',
  })

  return (
    <>
      <div
        className="flex items-center"
        style={{
          ...em(24, 78, 524, 84),
          boxSizing: 'border-box',
          gap: 14,
          padding: '0 16px',
          borderRadius: 24,
          background: '#ffffff',
          boxShadow: `0 0 0 3px ${tema.light}`,
          zIndex: 5,
        }}
      >
        <RegraDesenho
          forma={regra.forma}
          pintado={fillDe(regra.pintura)}
          tema={tema}
          largura={150}
        />
        <span className="flex flex-col">
          <span
            style={{
              fontFamily: 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)',
              fontWeight: 900,
              fontSize: 15,
              color: tema.main,
            }}
          >
            a regra
          </span>
          <span style={{ ...BALOO, fontSize: 28, color: K3_COR.tinta }}>
            Todo {formaRegra} é {regra.pintura}
          </span>
        </span>
      </div>

      {rotulo('forma', 24, 178)}
      <div
        role="group"
        aria-label="Forma"
        className="flex"
        style={{ ...em(24, 204), gap: 12, zIndex: 6 }}
      >
        {AULA_CON_FORMAS.map((f) => (
          <button
            key={f}
            type="button"
            aria-label={AULA_CON_FORMA_NOME[f]}
            aria-pressed={forma === f}
            disabled={parado}
            onClick={() => escolherForma(f)}
            className="grid place-items-center border-0 p-0 active:translate-y-1"
            style={{ width: 96, height: 96, borderRadius: 22, ...botao(forma === f) }}
          >
            <Mini forma={f} fill={pintura === null ? '#ffffff' : fillDe(pintura)} w={66} />
          </button>
        ))}
      </div>
      {rotulo('pintura', 24, 318)}
      <div
        role="group"
        aria-label="Pintura"
        className="flex"
        style={{ ...em(24, 344), gap: 12, zIndex: 6 }}
      >
        {AULA_CON_PINTURAS.map((p) => (
          <button
            key={p}
            type="button"
            aria-label={p}
            aria-pressed={pintura === p}
            disabled={parado}
            onClick={() => escolherPintura(p)}
            className="flex items-center border-0 active:translate-y-1"
            style={{
              ...BALOO,
              width: 150,
              height: 80,
              padding: '0 12px',
              gap: 10,
              borderRadius: 22,
              fontSize: 22,
              color: K3_COR.tinta,
              ...botao(pintura === p),
            }}
          >
            <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
              <rect
                x="3"
                y="3"
                width="34"
                height="34"
                rx="8"
                fill={fillDe(p)}
                stroke={K3_COR.tinta}
                strokeWidth="3"
              />
            </svg>
            {p}
          </button>
        ))}
      </div>

      {rotulo('o cartão', 376, 178)}
      <div
        aria-hidden="true"
        className="grid place-items-center"
        style={{
          ...em(376, 204, 172, 132),
          borderRadius: 22,
          background: '#ffffff',
          boxShadow: `0 0 0 3px ${tema.edge}`,
          zIndex: 5,
        }}
      >
        <Mini forma={forma} fill={fillDe(pintura)} w={104} />
      </div>
      <button
        type="button"
        aria-label="Fazer cartão"
        disabled={parado}
        onClick={fazer}
        className="border-0 p-0 active:translate-y-1"
        style={{
          ...em(376, 354, 172, 72),
          ...BALOO,
          borderRadius: 22,
          background: tema.main,
          color: '#ffffff',
          boxShadow: `0 7px 0 ${tema.step}`,
          fontSize: 26,
          cursor: parado ? 'default' : 'pointer',
          zIndex: 6,
        }}
      >
        Fazer cartão
      </button>

      {temContra && !config.respostaPorRazao ? (
        <div
          className="flex items-center"
          style={{
            ...em(24, 450, 524, 88),
            boxSizing: 'border-box',
            gap: 12,
            padding: '0 12px 0 18px',
            borderRadius: 24,
            background: K3_COR.creme,
            boxShadow: `0 0 0 3px ${K3_COR.amarelo}`,
            zIndex: 6,
          }}
        >
          <span style={{ ...BALOO, flex: 1, fontSize: 24, lineHeight: 1.05, color: K3_COR.tinta }}>
            Precisa ser {formaRegra}?
          </span>
          {(
            [
              ['sim', 'Sim'],
              ['nao', 'Não'],
            ] as const
          ).map(([valor, txt]) => {
            const on = play.resposta === valor
            const ruim = on && marks.has(`resposta-${valor}`)
            const ok = on && !ruim
            return (
              <button
                key={valor}
                type="button"
                aria-label={txt}
                aria-pressed={on}
                disabled={parado}
                onClick={() => responder(valor)}
                className={cn('border-0 p-0 active:translate-y-1', ruim && 'fg-wrong')}
                style={{
                  ...BALOO,
                  width: 112,
                  height: 64,
                  borderRadius: 20,
                  fontSize: 28,
                  color: K3_COR.tinta,
                  cursor: parado ? 'default' : 'pointer',
                  background: ok ? K3_COR.verdeClaro : ruim ? K3_COR.vermelhoClaro : '#ffffff',
                  boxShadow: ok ? K3_ANEL_CERTO : ruim ? K3_ANEL_ERRADO : k3Anel(tema),
                }}
              >
                {txt}
              </button>
            )
          })}
        </div>
      ) : null}

      <span
        aria-hidden="true"
        style={{
          ...em(580, 74, 548),
          ...BALOO,
          fontSize: 26,
          lineHeight: 1.1,
          color: tema.deep,
          zIndex: 5,
        }}
      >
        Um cartão é {regra.pintura}.
        <br />
        Ele precisa ser {formaRegra}?
      </span>
      <div
        aria-hidden="true"
        style={{
          ...em(580, 150, 548, 388),
          borderRadius: 24,
          background: '#ffffff',
          boxShadow: `0 0 0 3px ${tema.light}`,
          zIndex: 4,
        }}
      />
      {rotulo('cartões testados', 598, 158)}
      {play.cartoes.length ? null : (
        <K3Rotulo left={766} top={158} cor={K3_COR.cinza} tamanho={16}>
          ainda nenhum
        </K3Rotulo>
      )}
      <div
        role="list"
        aria-label="Cartões testados"
        className="flex flex-col"
        style={{ ...em(590, 186, 528), gap: 4, zIndex: 5 }}
      >
        {play.cartoes.map((cartao) => {
          const quebra = aulaConPistasQuebra(regra, cartao)
          const luz = acendeContra && aulaConPistasContra(regra, cartao)
          const porque = aulaConPistasPorque(regra, cartao)
          return (
            <div
              key={`${cartao.forma}-${cartao.pintura}`}
              role="listitem"
              aria-label={`${AULA_CON_FORMA_NOME[cartao.forma]} ${cartao.pintura}: ${porque}`}
              className={cn('fg-k3-chega flex items-center', luz && 'fg-k3-brilha')}
              style={{
                height: 54,
                gap: 10,
                padding: '0 10px',
                borderRadius: 16,
                background: luz ? K3_COR.creme : quebra ? '#fdf1ef' : '#f3fbf6',
                boxShadow: luz ? `0 0 0 4px ${K3_COR.amarelo}` : 'none',
              }}
            >
              <Mini forma={cartao.forma} fill={fillDe(cartao.pintura)} w={44} />
              <span
                className="grid flex-none place-items-center"
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  background: quebra ? K3_COR.vermelho : K3_COR.verde,
                }}
              >
                {quebra ? XIS : OK}
              </span>
              <span
                style={{
                  flex: 1,
                  fontFamily: 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)',
                  fontWeight: 800,
                  fontSize: 17,
                  lineHeight: 1.1,
                  color: K3_COR.tinta,
                  whiteSpace: 'normal',
                }}
              >
                {porque}
              </span>
            </div>
          )
        })}
      </div>
    </>
  )
}
