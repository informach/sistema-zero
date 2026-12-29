'use client'

import { aulaExpReguaCerta } from '@sistemazero/core/activity-games/explorador/x2'
import { BALOO, COR, em, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import {
  useX2Arrasto,
  useX2Treme,
  X2_COR,
  X2_TREME,
  X2_VERDE,
  X2Area,
  X2Cartas,
  X2Rotulo,
} from './x2-comum'

/**
 * Aula 5 · A fita na régua (protótipo `E05-Regua`). M1: a régua grande de 0 a 10 e a fita do 5
 * ao 8; primeiro a previsão nas cartas (8 acende os centímetros da fita, contando; 5 faz a marca
 * do começo tremer); com a certa, levar a fita até o zero (arrastar na horizontal ou tocar).
 * M2: a fita de 4 m (quatro barras de 1 m) e a de 435 cm, alinhadas pelo começo; tocar em cada
 * metro troca por 100 cm e soma no contador; com os quatro trocados, o pedaço que sobra acende e
 * vêm as cartas da diferença.
 */

const T = X2_VERDE
const FITA_TOPO = 122
const REGUA_TOPO = 238
const LARGURA_MOVEL = 528

function Regua({ total, cm, zero }: Readonly<{ total: number; cm: number; zero: number }>) {
  const x = (k: number) => zero + k * cm
  const y = REGUA_TOPO
  const marcas = Array.from({ length: total + 1 }, (_, k) => `M${x(k)} ${y} L${x(k)} ${y + 38}`)

  return (
    <div aria-hidden="true" style={{ ...em(0, 0), pointerEvents: 'none' }}>
      <svg
        aria-hidden="true"
        width={total * cm + 2 * zero}
        height="552"
        viewBox={`0 0 ${total * cm + 2 * zero} 552`}
        style={{ ...em(0, 0), pointerEvents: 'none' }}
      >
        <rect
          x={zero - 36}
          y={y}
          width={total * cm + 72}
          height="96"
          rx="10"
          fill="#ffd666"
          stroke="#b98100"
          strokeWidth="4"
        />
        <path d={marcas.join(' ')} stroke={COR.tinta} strokeWidth="4" strokeLinecap="round" />
      </svg>
      {Array.from({ length: total + 1 }, (_, k) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: as marcas da régua são fixas
          key={k}
          style={{
            ...BALOO,
            ...em(x(k) - 22, y + 42, 44),
            fontSize: 34,
            color: COR.tinta,
            textAlign: 'center',
          }}
        >
          {k}
        </span>
      ))}
      <span style={{ ...BALOO, ...em(x(total) + 3, y + 9), fontSize: 18, color: '#7a5a2b' }}>
        cm
      </span>
    </div>
  )
}

export function ReguaGame(props: ExploradorGameProps<'aula_exp_regua'>) {
  return props.config.momento === 1 ? <ReguaFita {...props} /> : <ReguaMetros {...props} />
}

function ReguaFita({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_regua'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const total = config.regua ?? 10
  const inicio = config.inicio ?? 0
  const mede = aulaExpReguaCerta(config)
  const [ref, retrato] = useRetrato()
  const cm = Math.min(96, Math.floor((retrato ? 440 : 960) / total))
  const zero = retrato ? 44 : 86
  const fita = play.fita ?? inicio
  const conferir = play.resposta === mede
  const passou = disabled && conferir && fita === 0
  const [treme, tremer] = useX2Treme()
  const X = (marca: number) => zero + marca * cm

  const arrasto = useX2Arrasto((_item, dx) => {
    if (parado || !conferir) return
    const novo = Math.max(0, Math.min(total - mede, Math.round(fita + dx / cm)))
    if (novo === 0) {
      decide({ ...play, fita: 0 })
      return
    }
    if (novo !== fita) onPlay({ ...play, fita: novo })
    onSay('Ainda não está no zero. Leve até o zero.')
  })
  const arrastando = arrasto.arrasto?.item === 'fita'
  const left = arrastando
    ? Math.max(X(0), Math.min(X(total - mede), X(fita) + (arrasto.arrasto?.dx ?? 0)))
    : X(fita)

  function tocar() {
    if (parado) return
    if (!conferir) {
      tremer('fita')
      onSay('Primeiro diga: quanto mede a fita?')
      return
    }
    decide({ ...play, fita: 0 })
  }

  const marcaInicio = marks.has('inicio')
  const vaos = !arrastando && (marks.has('vaos') || passou)
  const guias = arrastando
    ? []
    : [
        { x: left, cor: marcaInicio ? COR.vermelho : COR.tinta, treme: marcaInicio },
        { x: left + mede * cm, cor: COR.tinta, treme: false },
      ]
  const bind = arrasto.bind('fita', parado || !conferir)

  return (
    <div ref={ref} className="w-full min-w-0">
      <X2Area largura={retrato ? LARGURA_MOVEL : undefined} tema={T} label="A régua e a fita">
        <Regua total={total} cm={cm} zero={zero} />
        {guias.map((guia, k) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: o começo e o fim da fita
            key={k}
            aria-hidden="true"
            style={{
              ...em(guia.x - 2, FITA_TOPO + 84, 0, REGUA_TOPO - FITA_TOPO - 44),
              borderLeft: `5px dashed ${guia.cor}`,
              zIndex: 4,
              animation: guia.treme ? X2_TREME : undefined,
            }}
          />
        ))}
        {vaos
          ? Array.from({ length: mede }, (_, j) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: os centímetros da fita, contados
                key={j}
                aria-hidden="true"
                style={{ ...em(X(fita + j), REGUA_TOPO + 40, cm, 120), zIndex: 5 }}
              >
                <span
                  style={{
                    ...em(5, -4, cm - 10, 8),
                    borderRadius: 4,
                    background: X2_COR.certo,
                    animation: `x2-pula .3s ease-out ${j * 0.5}s both`,
                  }}
                />
                <span
                  className="grid place-items-center rounded-full"
                  style={{
                    ...BALOO,
                    ...em(cm / 2 - 20, 72, 40, 40),
                    background: X2_COR.certo,
                    color: '#fff',
                    fontSize: 28,
                    animation: `x2-pula .35s ease-out ${j * 0.5}s both`,
                  }}
                >
                  {j + 1}
                </span>
              </span>
            ))
          : null}
        <button
          type="button"
          aria-label={`Fita do ${fita} ao ${fita + mede}${conferir && !parado ? '. Toque ou arraste até o zero.' : ''}`}
          disabled={parado}
          onPointerDown={bind.onPointerDown}
          onPointerMove={bind.onPointerMove}
          onPointerUp={bind.onPointerUp}
          onPointerCancel={bind.onPointerCancel}
          onClick={arrasto.toque(tocar)}
          className="border-0 p-0"
          style={{
            ...em(left, FITA_TOPO, mede * cm, 84),
            borderRadius: 10,
            background: '#f8b4cf',
            backgroundImage:
              'repeating-linear-gradient(90deg, transparent 0 40px, rgba(255,255,255,.45) 40px 52px)',
            boxShadow: `inset 0 0 0 4px #e07aa6, ${conferir && !parado ? '0 0 0 5px #ffc02e' : '0 5px 0 rgba(15,26,51,.15)'}`,
            cursor: conferir && !parado ? 'grab' : 'pointer',
            touchAction: 'none',
            transform: arrastando ? 'translateY(-6px)' : undefined,
            transition: arrastando ? 'none' : 'left .5s ease',
            animation: treme === 'fita' ? X2_TREME : undefined,
            zIndex: 20,
          }}
        />
        {conferir ? (
          <span
            aria-hidden="true"
            style={{
              ...BALOO,
              ...em(0, 448, retrato ? LARGURA_MOVEL : 1152),
              textAlign: 'center',
              fontSize: 34,
              color: T.deep,
              animation: 'x2-pula .4s ease-out both',
            }}
          >
            {passou ? `do 0 ao ${mede}: ${mede} cm` : 'Toque na fita rosa'}
          </span>
        ) : (
          <>
            <X2Rotulo
              cor={T.deep}
              style={
                retrato
                  ? { ...em(0, 28, LARGURA_MOVEL), textAlign: 'center' }
                  : { ...em(96, 448, 230), textAlign: 'right' }
              }
            >
              a fita mede:
            </X2Rotulo>
            <X2Cartas
              opcoes={config.cartas}
              escolha={play.resposta}
              marks={marks}
              certa={false}
              disabled={parado}
              onPick={(resposta) => decide({ ...play, resposta })}
              tema={T}
              style={{ left: retrato ? 51 : 352, top: 422 }}
            />
          </>
        )}
      </X2Area>
    </div>
  )
}

const MP = 200

function ReguaMetros({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_regua'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const metros = config.metros ?? 4
  const centimetros = config.centimetros ?? 435
  const certo = aulaExpReguaCerta(config)
  const [ref, retrato] = useRetrato()
  const COMECO = retrato ? 24 : 146
  const CIMA = retrato ? 89 : 64
  const BAIXO = retrato ? 224 : 206
  const m = Math.min(MP, Math.floor((retrato ? 464 : 880) / (centimetros / 100)))
  const n = play.trocados.length
  const todos = n >= metros
  const passou = disabled && play.resposta === certo
  const erroMetro = marks.has('metros')
  const [treme, tremer] = useX2Treme()
  const fimMetros = COMECO + metros * m
  const sobra = Math.round(((centimetros - metros * 100) / 100) * m)

  function trocar(i: number) {
    if (parado) return
    if (play.trocados.includes(i)) {
      tremer(`metro-${i}`)
      onSay('Esse já virou 100 cm.')
      return
    }
    const trocados = [...play.trocados, i]
    onPlay({ ...play, trocados })
    onSay(
      trocados.length < metros
        ? `${trocados.length * 100} centímetros.`
        : `A de cima tem ${metros * 100} cm. Quantos centímetros a de baixo tem a mais?`,
    )
  }

  return (
    <div ref={ref} className="w-full min-w-0">
      <X2Area largura={retrato ? LARGURA_MOVEL : undefined} tema={T} label="As duas fitas">
        <X2Rotulo
          cor={T.deep}
          tamanho={32}
          style={{
            ...em(retrato ? 25 : 12, retrato ? 40 : CIMA + 18, retrato ? 88 : 108),
            textAlign: 'right',
          }}
        >
          {metros} m
        </X2Rotulo>
        <X2Rotulo
          cor={T.deep}
          tamanho={retrato ? 32 : 28}
          style={{
            ...em(retrato ? 28 : 8, retrato ? 171 : BAIXO + 18, retrato ? 184 : 113),
            whiteSpace: 'nowrap',
            textAlign: retrato ? 'left' : 'right',
          }}
        >
          {centimetros} cm
        </X2Rotulo>
        <span
          aria-hidden="true"
          style={{
            ...em(COMECO - 14, CIMA - 14, 8, BAIXO - CIMA + 108),
            borderRadius: 4,
            background: '#a8743f',
          }}
        />
        <span
          aria-hidden="true"
          style={{
            ...em(COMECO, BAIXO, Math.round((centimetros / 100) * m), 80),
            borderRadius: 10,
            background: T.light,
            backgroundImage:
              'repeating-linear-gradient(90deg, transparent 0 46px, rgba(255,255,255,.45) 46px 54px)',
            boxShadow: `inset 0 0 0 4px ${T.main}`,
          }}
        />
        {todos ? (
          <>
            <span
              aria-hidden="true"
              style={{
                ...em(fimMetros, BAIXO - 6, sobra, 92),
                boxSizing: 'border-box',
                borderRadius: 10,
                background: '#ffc02e',
                boxShadow: '0 0 0 4px #b98100',
                zIndex: 6,
                animation: 'x2-brilha 1s ease-in-out 3',
              }}
            />
            <span
              aria-hidden="true"
              style={{
                ...em(fimMetros - 2, CIMA + 80, 0, BAIXO - CIMA - 80),
                borderLeft: `5px dashed ${COR.tinta}`,
                zIndex: 7,
              }}
            />
            <span
              aria-hidden="true"
              style={{
                ...BALOO,
                ...em(fimMetros - 58, BAIXO + 86, sobra + 92),
                textAlign: 'center',
                fontSize: 34,
                color: passou ? X2_COR.certoEscuro : '#b98100',
                zIndex: 7,
              }}
            >
              {passou ? `${certo} cm` : '?'}
            </span>
          </>
        ) : null}
        {marks.has('marcos')
          ? [
              { x: fimMetros - 90, t: String(metros * 100) },
              { x: COMECO + Math.round((centimetros / 100) * m) + 6, t: String(centimetros) },
            ].map((marco) => (
              <span
                key={marco.t}
                aria-hidden="true"
                style={{
                  ...BALOO,
                  ...em(
                    retrato
                      ? marco.t === String(centimetros)
                        ? 427
                        : 330
                      : Math.min(marco.x, 1062),
                    BAIXO + 140,
                    84,
                    44,
                  ),
                  borderRadius: 14,
                  background: '#fff',
                  boxShadow: `0 0 0 3px ${COR.vermelho}`,
                  textAlign: 'center',
                  fontSize: 28,
                  lineHeight: '44px',
                  color: COR.vermelho,
                  zIndex: 8,
                  animation: 'x2-pula .35s ease-out both',
                }}
              >
                {marco.t}
              </span>
            ))
          : null}
        {Array.from({ length: metros }, (_, i) => {
          const trocado = play.trocados.includes(i)
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: as barras de metro são fixas
              key={i}
              type="button"
              aria-label={trocado ? '100 centímetros' : 'Um metro. Toque para trocar.'}
              disabled={parado}
              onClick={() => trocar(i)}
              className="border-0 p-0 active:translate-y-1"
              style={{
                ...BALOO,
                ...em(COMECO + i * m, CIMA, m, 82),
                borderRadius: 10,
                background: trocado ? X2_COR.certoClaro : X2_COR.ouroClaro,
                boxShadow: `inset 0 0 0 4px ${trocado ? X2_COR.certo : X2_COR.ouroBorda}, ${erroMetro ? `0 0 0 4px ${COR.vermelho}` : '0 5px 0 rgba(15,26,51,.15)'}`,
                fontSize: retrato && trocado ? 22 : 32,
                color: trocado ? X2_COR.certoEscuro : '#7a5a00',
                zIndex: 5,
                animation:
                  erroMetro || treme === `metro-${i}`
                    ? X2_TREME
                    : trocado
                      ? 'x2-pula .35s ease-out both'
                      : undefined,
              }}
            >
              {trocado ? '100 cm' : '1 m'}
            </button>
          )
        })}
        {n ? (
          <span
            aria-live="polite"
            style={{
              ...BALOO,
              ...em(retrato ? 335 : fimMetros + 14, retrato ? 17 : CIMA + 12),
              height: 56,
              padding: '0 14px',
              borderRadius: 16,
              background: erroMetro ? COR.vermelhoClaro : X2_COR.certoClaro,
              color: erroMetro ? COR.vermelho : X2_COR.certoEscuro,
              fontSize: 32,
              lineHeight: '56px',
              whiteSpace: 'nowrap',
              animation: erroMetro ? X2_TREME : undefined,
            }}
          >
            {n * 100} cm
          </span>
        ) : null}
        {todos ? (
          <>
            <X2Rotulo
              cor={T.deep}
              style={
                retrato
                  ? { ...em(21, 326, 193), textAlign: 'left' }
                  : { ...em(96, 448, 230), textAlign: 'right' }
              }
            >
              diferença:
            </X2Rotulo>
            <X2Cartas
              opcoes={config.cartas}
              escolha={play.resposta}
              marks={marks}
              certa={passou}
              disabled={parado}
              onPick={(resposta) => decide({ ...play, resposta })}
              tema={T}
              style={{ left: retrato ? 51 : 352, top: 422 }}
            />
          </>
        ) : null}
      </X2Area>
    </div>
  )
}
