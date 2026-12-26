'use client'

import {
  SALTOS_NOMES,
  type SaltosFigura,
  saltosCadeia,
  saltosFiguraNa,
  saltosPulos,
} from '@sistemazero/core/activity-games/explorador/x1'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { BALOO, em, NUNITO, Quadro, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { CartasX1, Rotulo, X1_COR } from './x1-comum'

/**
 * Aula 2 · Os saltos da sequência (protótipo `E02-Saltos`). Momento 1: a reta numérica, o sapo no
 * 1º termo e as casas dos termos; cada pulo (tocar em “+3”, tocar no sapo ou arrastá-lo até onde
 * chega) preenche o termo seguinte, com o arco e a etiqueta “+3”. O pulo errado aparece em
 * vermelho (marca `ruim-n`) e o sapo fica onde estava. Com os pulos feitos (`etapa-2`), a pergunta
 * do último termo; a resposta numera os arcos (1º, 2º, 3º). Momento 2: a fila de cartões com o
 * bloco que se repete e o cartão da posição perguntada, coberto; tocar no bloco (o de fora treme,
 * `fila-i`), depois (`etapa-2`) as molduras, a faixa dos fins de bloco e as três figuras.
 */

const LY = 318
const CW = 84
const CH = 120
const CY = 64
const C30 = 1006

const FIG: Readonly<Record<SaltosFigura, Readonly<{ cor: string; d: string }>>> = {
  estrela: {
    cor: '#ffc02e',
    d: 'M30 5l7.4 15 16.6 2.3-12 11.6 2.9 16.4L30 42.5l-14.9 7.8 2.9-16.4-12-11.6 16.6-2.3z',
  },
  circulo: { cor: '#f368a6', d: 'M30 8a22 22 0 1 0 0.01 0z' },
  quadrado: { cor: '#0f9a55', d: 'M10 10h40v40H10z' },
}

function Figura({ tipo, tamanho = 58 }: Readonly<{ tipo: SaltosFigura; tamanho?: number }>) {
  const { cor, d } = FIG[tipo]
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 60 60" aria-hidden="true">
      <path d={d} fill={cor} stroke={X1_COR.tinta} strokeWidth="3" strokeLinejoin="round" />
    </svg>
  )
}

function Sapo() {
  return (
    <svg width="88" height="76" viewBox="0 0 70 60" aria-hidden="true">
      <ellipse cx="35" cy="38" rx="28" ry="18" fill="#0f9a55" stroke="#0f1a33" strokeWidth="3" />
      <circle cx="21" cy="18" r="10" fill="#0f9a55" stroke="#0f1a33" strokeWidth="3" />
      <circle cx="49" cy="18" r="10" fill="#0f9a55" stroke="#0f1a33" strokeWidth="3" />
      <circle cx="21" cy="17" r="5" fill="#fff" />
      <circle cx="22" cy="17" r="2.6" fill="#0f1a33" />
      <circle cx="49" cy="17" r="5" fill="#fff" />
      <circle cx="48" cy="17" r="2.6" fill="#0f1a33" />
      <path
        d="M24 40q11 8 22 0"
        stroke="#0f1a33"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M6 52q8-6 16 0M48 52q8-6 16 0"
        stroke="#0a6e3c"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function SaltosGame(props: ExploradorGameProps<'aula_exp_saltos'>) {
  return props.config.momento === 1 ? <Reta {...props} /> : <Fila {...props} />
}

function Reta({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_saltos'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const inicio = config.inicio ?? 0
  const salto = config.salto ?? 1
  const ate = config.ate ?? 20
  const termos = config.termos ?? 4
  const [ref, retrato] = useRetrato()
  const largura = retrato ? 610 : 1152
  const X0 = retrato ? 34 : 60
  const U = retrato ? (largura - 2 * X0) / ate : 52
  const X = (n: number) => X0 + n * U
  // Alternar as alturas evita que dois números vizinhos se cubram.
  const linha = (n: number) => (retrato && n % 2 === 1 ? 53 : 0)
  const pulos = saltosPulos(config)
  /** Os pulos certos: o pulo errado (o último da jogada) não conta, o sapo fica antes dele. */
  const cadeia = saltosCadeia(config, play.chegadas)
  const pos = cadeia.at(-1) ?? inicio
  const sequencia = [inicio, ...cadeia]
  const ruim = play.chegadas.length > cadeia.length ? (play.chegadas.at(-1) ?? null) : null
  const mostraRuim = ruim !== null && marks.has(`ruim-${ruim}`)
  const feitos = cadeia.length === pulos
  const pergunta = feitos || marks.has('etapa-2') || play.resposta !== null
  /** Depois de responder, os arcos ganham os números 1º, 2º, 3º. */
  const contar = play.resposta !== null
  const certo = inicio + salto * pulos
  const passou = disabled && play.resposta === certo

  function pula() {
    if (parado || feitos) return
    const novo = pos + salto
    const chegadas = [...cadeia, novo]
    if (chegadas.length === pulos) return decide({ ...play, chegadas })
    onPlay({ ...play, chegadas })
    onSay(`Mais ${salto}: chegou no ${novo}. É o ${chegadas.length + 1}º número.`)
  }
  function solta(n: number) {
    if (parado || feitos || n === pos) return
    if (n === pos + salto) return pula()
    decide({ ...play, chegadas: [...cadeia, n] })
  }
  const drag = useFaiscaDrag((_item, target) => {
    const n = /^reta-(\d+)$/.exec(target)?.[1]
    if (n !== undefined) solta(Number(n))
  })
  const bound = drag.bind('sapo', parado || feitos)

  const arco = (a: number, b: number, alto: number) => {
    const m = (X(a) + X(b)) / 2
    const base = LY - 70
    return `M${X(a)} ${base} Q${m} ${base - alto} ${X(b)} ${base}`
  }

  return (
    <div ref={ref} className="w-full min-w-0">
      <Quadro largura={largura} altura={retrato ? 676 : 552} fundo={X1_COR.quadro}>
        {Array.from({ length: termos }, (_, i) => {
          const n = sequencia[i]
          const tem = n !== undefined
          const ultimo = tem && i === sequencia.length - 1
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: as casas dos termos, na ordem
              key={i}
              role="img"
              aria-label={`${i + 1}º número: ${tem ? n : 'vazio'}`}
              className={cn('flex flex-col items-center justify-center', ultimo && 'fg-pop')}
              style={{
                ...em(
                  retrato ? 22 + i * (566 / termos) : 76 + i * 136,
                  24,
                  retrato ? 566 / termos - 12 : 120,
                  100,
                ),
                borderRadius: 22,
                background: tem ? '#fff' : X1_COR.fundo3,
                boxShadow: ultimo
                  ? `0 0 0 4px ${X1_COR.amarelo}`
                  : `0 0 0 3px ${tem ? X1_COR.linha : X1_COR.clara}`,
              }}
            >
              <span style={{ ...NUNITO, fontSize: retrato ? 22 : 17, color: X1_COR.cinzaTexto }}>
                {i + 1}º número
              </span>
              <span
                style={{
                  ...BALOO,
                  fontSize: 50,
                  lineHeight: 1.05,
                  color: tem ? X1_COR.funda : X1_COR.linha,
                }}
              >
                {tem ? n : '?'}
              </span>
            </span>
          )
        })}
        {!feitos && !parado ? (
          <button
            type="button"
            aria-label={`Pular mais ${salto}`}
            onClick={pula}
            className="border-0 active:translate-y-1"
            style={{
              ...em(
                retrato ? 202 : 652,
                retrato ? 482 : 28,
                retrato ? 206 : 170,
                retrato ? 123 : 92,
              ),
              ...BALOO,
              borderRadius: 28,
              background: X1_COR.ilha,
              color: '#fff',
              fontSize: 52,
              boxShadow: `0 8px 0 ${X1_COR.ilhaEscura}`,
              cursor: 'pointer',
              zIndex: 8,
            }}
          >
            +{salto}
          </button>
        ) : null}
        {/* Onde o sapo pode cair: uma faixa por número da reta (o alvo do arraste). */}
        {Array.from({ length: ate + 1 }, (_, n) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: os números da reta, fixos
            key={n}
            data-fg-drop={`reta-${n}`}
            aria-hidden="true"
            style={{ ...em(X(n) - U / 2, 140, U, 260), zIndex: 2 }}
          />
        ))}
        <svg
          aria-hidden="true"
          width={largura}
          height="552"
          style={{ ...em(0, 0), pointerEvents: 'none', zIndex: 3 }}
        >
          <path
            d={`M${X0 - 20} ${LY} H${X(ate) + 20}`}
            stroke={X1_COR.tinta}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d={Array.from(
              { length: ate + 1 },
              (_, k) => `M${X(k)} ${LY - 14} V${LY + 14 + linha(k)}`,
            ).join(' ')}
            stroke={X1_COR.tinta}
            strokeWidth="4"
            strokeLinecap="round"
          />
          {Array.from({ length: ate + 1 }, (_, k) => (
            <text
              // biome-ignore lint/suspicious/noArrayIndexKey: os números da reta, fixos
              key={k}
              x={X(k)}
              y={LY + 50 + linha(k)}
              textAnchor="middle"
              fontSize="28"
              fill={X1_COR.cinzaTexto}
              style={BALOO}
            >
              {k}
            </text>
          ))}
          {sequencia.slice(1).map((n, j) => (
            <path
              key={n}
              d={arco(sequencia[j] ?? inicio, n, 150)}
              stroke={contar ? '#e8a317' : X1_COR.ilha}
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
            />
          ))}
          {mostraRuim && ruim !== null ? (
            <path
              d={arco(pos, ruim, 120)}
              stroke={X1_COR.vermelho}
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
              strokeDasharray="10 9"
            />
          ) : null}
        </svg>
        {sequencia.slice(1).map((n, j) => {
          const m = (X(sequencia[j] ?? inicio) + X(n)) / 2
          return (
            <span
              key={n}
              className={contar && marks.has('saltos') ? 'fg-wrong' : 'fg-pop'}
              style={{
                ...em(m - 32, 146, 64, 36),
                ...BALOO,
                borderRadius: 12,
                background: contar ? X1_COR.amarelo : X1_COR.ilha,
                color: contar ? X1_COR.tinta : '#fff',
                textAlign: 'center',
                fontSize: 26,
                lineHeight: '36px',
                zIndex: 4,
              }}
            >
              {contar ? `${j + 1}º` : `+${salto}`}
            </span>
          )
        })}
        {sequencia.map((n, i) => (
          <span
            key={n}
            aria-hidden="true"
            className={i === sequencia.length - 1 ? 'fg-pop' : undefined}
            style={{
              ...em(X(n) - 24, 338 + linha(n), 48, 44),
              ...BALOO,
              borderRadius: 14,
              background: X1_COR.amarelo,
              boxShadow: `0 0 0 3px ${X1_COR.amareloEscuro}`,
              color: X1_COR.tinta,
              textAlign: 'center',
              fontSize: 28,
              lineHeight: '44px',
              zIndex: 4,
            }}
          >
            {n}
          </span>
        ))}
        {mostraRuim && ruim !== null ? (
          <span
            aria-hidden="true"
            className="fg-wrong"
            style={{
              ...em(X(ruim) - 24, 338 + linha(ruim), 48, 44),
              ...BALOO,
              borderRadius: 14,
              background: X1_COR.vermelhoClaro,
              boxShadow: `0 0 0 3px ${X1_COR.vermelho}`,
              color: X1_COR.vermelho,
              textAlign: 'center',
              fontSize: 28,
              lineHeight: '44px',
              zIndex: 4,
            }}
          >
            {ruim}
          </span>
        ) : null}
        <div
          className="motion-safe:transition-[left] motion-safe:duration-[460ms] motion-safe:ease-linear"
          style={{ ...em(X(pos) - 44, LY - 80, 88, 76), zIndex: 20 }}
        >
          <button
            type="button"
            aria-label={
              feitos ? `Sapo no ${pos}.` : `Sapo no ${pos}. Toque para pular ${salto}, ou arraste.`
            }
            disabled={parado || feitos}
            onPointerDown={bound.onPointerDown}
            onPointerMove={bound.onPointerMove}
            onPointerUp={bound.onPointerUp}
            onPointerCancel={bound.onPointerCancel}
            onClick={drag.tap(pula)}
            className="block border-0 bg-transparent p-0"
            style={{
              width: 88,
              height: 76,
              touchAction: 'none',
              cursor: parado || feitos ? 'default' : 'grab',
              ...bound.style,
            }}
          >
            <span
              key={pos}
              className={cn(
                'block',
                cadeia.length > 0 &&
                  'fg-salto-na-reta [--fg-altura-salto:-75px] motion-safe:animate-[fg-hop_0.46s_ease-in-out]',
              )}
            >
              <Sapo />
            </span>
          </button>
        </div>
        {pergunta ? (
          <>
            <Rotulo left={retrato ? 221 : 206} top={retrato ? 446 : 428}>
              {termos}º número?
            </Rotulo>
            <CartasX1
              opcoes={config.cartas ?? []}
              escolha={play.resposta}
              marks={marks}
              certa={passou}
              disabled={parado}
              onPick={(resposta) => decide({ ...play, resposta })}
              style={{ position: 'absolute', left: retrato ? 84 : 376, top: retrato ? 518 : 402 }}
            />
          </>
        ) : null}
      </Quadro>
    </div>
  )
}

function Fila({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_saltos'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const bloco = config.bloco ?? []
  const k = bloco.length
  const mostra = config.mostra ?? 9
  const posicao = config.posicao ?? 30
  /** O cartão de fora do bloco já tremeu: a criança continua sem ele. */
  const base = play.marcados.filter((i) => i < k)
  const blocoOk = base.length === k || marks.has('etapa-2') || play.figura !== null
  const certa = saltosFiguraNa(config, posicao)
  const passou = disabled && play.figura !== null && play.figura === certa
  const ruimFig = play.figura !== null && marks.has(`figura-${play.figura}`) ? play.figura : null

  function toca(i: number) {
    if (parado) return
    if (blocoOk) return onSay(`Agora escolha: qual figura fica no ${posicao}?`)
    if (base.includes(i)) return onSay('Esse já está no bloco.')
    const marcados = [...base, i]
    if (i >= k || marcados.length === k) return decide({ ...play, marcados })
    onPlay({ ...play, marcados })
    onSay('Isso. E o que mais faz parte do bloco?')
  }
  function escolher(figura: SaltosFigura) {
    if (parado) return
    if (!blocoOk) return onSay('Primeiro toque no bloco que se repete.')
    decide({ ...play, figura })
  }
  const [ref, retrato] = useRetrato()
  const cx = (i: number) => (retrato ? 26 + (i % k) * 108 : 46 + i * 98)
  const cy = (i: number) => (retrato ? 28 + Math.floor(i / k) * 150 : CY)
  const abaixo = cy(mostra - 1) + CH + 32
  const fins = Array.from({ length: mostra / k }, (_, g) => (g + 1) * k - 1)
  const contagem = Array.from({ length: Math.floor(posicao / k) }, (_, i) => (i + 1) * k)
  const curta = contagem.length <= 10

  return (
    <div ref={ref} className="w-full min-w-0">
      <Quadro
        largura={retrato ? 508 : 1152}
        altura={retrato ? abaixo + (blocoOk ? 388 : 6) : 552}
        fundo={X1_COR.quadro}
      >
        {blocoOk
          ? fins.map((fim, g) => (
              <span
                key={fim}
                aria-hidden="true"
                className="fg-pop"
                style={{
                  ...em(
                    cx(g * k) - 6,
                    cy(fim) - 10,
                    k * CW + (k - 1) * (retrato ? 24 : 14) + 12,
                    CH + 20,
                  ),
                  boxSizing: 'border-box',
                  border: '5px dashed #e8a317',
                  borderRadius: 26,
                  background: 'rgba(255,192,46,.12)',
                }}
              />
            ))
          : null}
        {Array.from({ length: mostra }, (_, i) => {
          const tipo = bloco[i % k] ?? 'estrela'
          const marcado = base.includes(i)
          const fim = i % k === k - 1
          const ruim = ruimFig === tipo
          const tremeAqui = marks.has(`fila-${i}`)
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: os cartões são a fila, na ordem
              key={i}
              type="button"
              aria-label={`Posição ${i + 1}: ${SALTOS_NOMES[tipo]}`}
              aria-pressed={marcado}
              disabled={parado}
              onClick={() => toca(i)}
              className={cn(
                'flex flex-col items-center border-0',
                (tremeAqui || ruim) && 'fg-wrong',
              )}
              style={{
                ...em(cx(i), cy(i), CW, CH),
                padding: '6px 0 0',
                gap: 4,
                borderRadius: 20,
                background: '#fff',
                cursor: parado ? 'default' : 'pointer',
                zIndex: 6,
                boxShadow:
                  ruim || tremeAqui
                    ? `0 0 0 5px ${X1_COR.vermelho}`
                    : marcado
                      ? `0 0 0 5px ${X1_COR.amarelo}, 0 6px 0 5px #e8a317`
                      : blocoOk && fim
                        ? '0 0 0 4px #e8a317'
                        : `0 0 0 3px ${X1_COR.clara}, 0 6px 0 3px ${X1_COR.linha}`,
              }}
            >
              <span
                style={{
                  ...BALOO,
                  fontSize: 26,
                  color: blocoOk && fim ? '#c2410c' : X1_COR.cinzaTexto,
                }}
              >
                {i + 1}
              </span>
              <Figura tipo={tipo} />
            </button>
          )
        })}
        <span
          aria-hidden="true"
          style={{
            ...em(retrato ? 322 : 922, retrato ? cy(mostra - 1) + 28 : 100, 76),
            ...BALOO,
            textAlign: 'center',
            fontSize: 44,
            color: X1_COR.cinzaTexto,
          }}
        >
          …
        </span>
        <span
          role="img"
          aria-label={`Posição ${posicao}: ${passou && certa ? SALTOS_NOMES[certa] : 'escondida'}`}
          className="flex flex-col items-center"
          style={{
            ...em(retrato ? 396 : C30, cy(mostra - 1), CW + 8, CH),
            boxSizing: 'border-box',
            paddingTop: 6,
            gap: 4,
            borderRadius: 20,
            background: passou ? '#fff' : X1_COR.ilha,
            boxShadow: passou
              ? `0 0 0 5px ${X1_COR.verde}`
              : blocoOk
                ? `0 0 0 4px #e8a317, 0 6px 0 4px ${X1_COR.ilhaEscura}`
                : `0 6px 0 ${X1_COR.ilhaEscura}`,
            zIndex: 6,
          }}
        >
          <span style={{ ...BALOO, fontSize: 26, color: passou ? '#c2410c' : '#fff' }}>
            {posicao}
          </span>
          {passou && certa ? (
            <Figura tipo={certa} />
          ) : (
            <span style={{ ...BALOO, fontSize: 52, color: '#fff' }}>?</span>
          )}
        </span>
        {blocoOk ? (
          <>
            <span
              aria-hidden="true"
              style={{
                ...em(retrato ? 29 : 46, retrato ? abaixo : 214, 480),
                ...NUNITO,
                fontSize: 26,
                color: X1_COR.cinzaTexto,
              }}
            >
              {curta ? 'Cada bloco termina em' : 'Observe o fim dos blocos'}
            </span>
            {(curta
              ? contagem.map((t, j) => ({
                  x: retrato ? 28 + (j % 5) * 92 : 46 + j * 104,
                  w: 80,
                  t: String(t),
                  cor: true,
                }))
              : [
                  ...fins.map((fim) => ({ x: cx(fim) + 10, w: 64, t: String(fim + 1), cor: true })),
                  { x: 930, w: 60, t: '…', cor: false },
                  { x: 1012, w: 80, t: '?', cor: false },
                ]
            ).map((f, j) => (
              <span
                key={f.t}
                aria-hidden="true"
                style={{
                  ...em(
                    retrato && !curta ? 16 + j * 79 : f.x,
                    retrato ? abaixo + 56 + Math.floor(j / 5) * 64 : 266,
                    f.w,
                    54,
                  ),
                  ...BALOO,
                  borderRadius: 16,
                  background: f.cor ? X1_COR.amarelo : 'transparent',
                  color: f.cor ? X1_COR.tinta : X1_COR.cinzaTexto,
                  textAlign: 'center',
                  fontSize: 34,
                  lineHeight: '54px',
                  animation: `fg-pop 0.4s ease-out ${(j * 0.35).toFixed(2)}s both`,
                }}
              >
                {f.t}
              </span>
            ))}
            <Rotulo
              left={retrato ? 151 : 126}
              top={retrato ? abaixo + 182 : 412}
              width={180}
              alinhar={retrato ? 'center' : 'right'}
            >
              no {posicao}:
            </Rotulo>
            {bloco.map((tipo, j) => {
              const on = play.figura === tipo
              const ok = on && passou
              const ruim = on && ruimFig === tipo
              return (
                <button
                  key={tipo}
                  type="button"
                  aria-label={SALTOS_NOMES[tipo]}
                  aria-pressed={on}
                  disabled={parado}
                  onClick={() => escolher(tipo)}
                  className={cn(
                    'grid place-items-center border-0 p-0 active:translate-y-1',
                    ruim && 'fg-wrong',
                  )}
                  style={{
                    ...em(
                      retrato ? 28 + j * 154 : 336 + j * 190,
                      retrato ? abaixo + 234 : 364,
                      retrato ? 138 : 150,
                      retrato ? 114 : 130,
                    ),
                    borderRadius: 30,
                    cursor: parado ? 'default' : 'pointer',
                    zIndex: 8,
                    background: ok ? X1_COR.verdeClaro : ruim ? X1_COR.vermelhoClaro : '#fff',
                    boxShadow: ok
                      ? `0 0 0 5px ${X1_COR.verde}, 0 8px 0 5px ${X1_COR.verdeEscuro}`
                      : ruim
                        ? `0 0 0 5px ${X1_COR.vermelho}, 0 8px 0 5px ${X1_COR.vermelhoEscuro}`
                        : on
                          ? `0 0 0 5px ${X1_COR.ilha}, 0 8px 0 5px ${X1_COR.ilhaEscura}`
                          : `0 0 0 3px ${X1_COR.clara}, 0 8px 0 3px ${X1_COR.linha}`,
                  }}
                >
                  <Figura tipo={tipo} tamanho={92} />
                </button>
              )
            })}
          </>
        ) : null}
      </Quadro>
    </div>
  )
}
