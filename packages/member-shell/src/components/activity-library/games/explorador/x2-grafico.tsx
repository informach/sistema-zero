'use client'

import {
  AULA_EXP_FRUTA_NOMES,
  AULA_EXP_GRAFICO_MAX,
  type AulaExpFruta,
  aulaExpGraficoTotal,
} from '@sistemazero/core/activity-games/explorador/x2'
import { BALOO, COR, em, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import {
  useX2Treme,
  X2_COR,
  X2_NUNITO,
  X2_TREME,
  X2_VERDE,
  X2Area,
  X2Cartas,
  X2Certo,
} from './x2-comum'

/**
 * Aula 8 · A tabela e o gráfico (protótipo `E08-Grafico`). À esquerda, a tabela das frutas
 * (maçã, banana, uva, com os números grandes) e o quadro do total; à direita, o gráfico de barras
 * ligado a ela (cada fruta = 52 px). M1: tocar em cada barra junta no total (o total fica “?” até
 * o acerto); depois, as cartas. M2: “chegaram 2 bananas”: primeiro tocar na barra que vai mudar;
 * depois +1 na linha da banana, uma vez para cada banana (a barra cresce junto, as outras não
 * mexem); depois, “e o total agora?” nas cartas.
 */

const T = X2_VERDE
const TX = 28
const TW = 376
const LINHA_Y = [34, 144, 254] as const
const BASE = 476
const U = 52
const BX = [516, 632, 748] as const
const BW = 96

function Fruta({ fruta }: Readonly<{ fruta: AulaExpFruta }>) {
  if (fruta === 'maca')
    return (
      <>
        <path
          d="M30 16 C 14 6, 4 24, 8 38 C 12 54, 24 58, 30 54 C 36 58, 48 54, 52 38 C 56 24, 46 6, 30 16z"
          fill="#e23b3b"
          stroke="#8e1f1f"
          strokeWidth="2.5"
        />
        <path
          d="M30 16 q 2 -8 6 -12"
          stroke="#6b3e1f"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <ellipse cx="40" cy="8" rx="8" ry="4" fill="#45a85f" transform="rotate(-25 40 8)" />
      </>
    )
  if (fruta === 'banana')
    return (
      <>
        <path
          d="M12 12 Q 12 46 48 52 Q 56 52 54 46 Q 26 40 22 10 Z"
          fill="#ffd23f"
          stroke="#b98100"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M12 12 L 14 5 L 22 10"
          fill="#6b3e1f"
          stroke="#6b3e1f"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </>
    )
  const bagos = [
    [21, 17],
    [39, 17],
    [12, 30],
    [30, 30],
    [48, 30],
    [21, 43],
    [39, 43],
    [30, 55],
  ] as const
  return (
    <>
      <path d="M30 10 V 3" stroke="#6b3e1f" strokeWidth="4" strokeLinecap="round" />
      {bagos.map(([x, y]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r="8.5"
          fill="#7d3cc8"
          stroke="#4b1f85"
          strokeWidth="2"
        />
      ))}
    </>
  )
}
const COR_BARRA: Readonly<Record<AulaExpFruta, string>> = {
  maca: '#e23b3b',
  banana: '#ffd23f',
  uva: '#7d3cc8',
}

export function GraficoGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_grafico'>) {
  const [ref, retrato] = useRetrato()
  const dx = retrato ? -405 : 0
  const dy = retrato ? 363 : 0
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const m1 = config.momento === 1
  const chegam = config.chegam ?? { linha: 1, quantas: 2 }
  const antes = aulaExpGraficoTotal(config)
  const certo = m1 ? antes : antes + chegam.quantas
  const passou = disabled && play.resposta === certo
  const [treme, tremer] = useX2Treme()
  const nome = (i: number, plural = false) =>
    AULA_EXP_FRUTA_NOMES[config.linhas[i]?.fruta ?? 'maca'][plural ? 1 : 0]
  const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

  const fase: 'somar' | 'prever' | 'chegar' | 'pergunta' = m1
    ? play.somadas.length < config.linhas.length
      ? 'somar'
      : 'pergunta'
    : play.prevista !== chegam.linha
      ? 'prever'
      : play.mais < chegam.quantas
        ? 'chegar'
        : 'pergunta'
  const valores = config.linhas.map(
    (linha, i) => linha.quantas + (!m1 && i === chegam.linha ? play.mais : 0),
  )

  function tocaBarra(i: number) {
    if (parado) return
    if (m1) {
      if (fase !== 'somar') {
        onSay('Todas as barras já foram somadas. Qual é o total?')
        return
      }
      if (play.somadas.includes(i)) {
        tremer(`barra-${i}`)
        onSay('Essa barra já foi somada.')
        return
      }
      const somadas = [...play.somadas, i]
      onPlay({ ...play, somadas })
      onSay(
        somadas.length === config.linhas.length
          ? 'Juntou as três barras. Qual é o total?'
          : `${maiuscula(nome(i))}: ${valores[i]}. Agora outra barra.`,
      )
      return
    }
    if (fase === 'prever') {
      decide({ ...play, prevista: i })
      return
    }
    if (fase === 'chegar') {
      onSay(`Toque +1 na linha da ${nome(chegam.linha)}, na tabela.`)
      return
    }
    onSay('E o total agora?')
  }
  function maisUm(i: number) {
    if (parado || m1) return
    if (fase === 'prever') {
      onSay('Primeiro toque na barra que vai mudar.')
      return
    }
    if (fase !== 'chegar') {
      tremer(`mais-${i}`)
      onSay(`Chegaram só ${chegam.quantas} ${nome(chegam.linha, chegam.quantas > 1)}.`)
      return
    }
    if (i !== chegam.linha) {
      tremer(`mais-${i}`)
      onSay(`Chegaram ${nome(chegam.linha, true)}. A linha da ${nome(i)} não muda.`)
      return
    }
    const mais = play.mais + 1
    onPlay({ ...play, mais })
    const falta = chegam.quantas - mais
    const fruta = nome(chegam.linha)
    onSay(
      falta === 0
        ? `A ${fruta} foi para ${(valores[i] ?? 0) + 1}. As outras barras não mexeram. E o total agora?`
        : `A barra da ${fruta} cresceu. As outras não mexeram. Falta${falta > 1 ? 'm' : ''} ${falta === 1 ? `uma ${fruta}` : `${falta} ${nome(chegam.linha, true)}`}.`,
    )
  }

  // O quadro do total: no M1 a soma vai se montando e o número só aparece depois do acerto; no M2,
  // o total de antes, e na pergunta o de agora, escondido.
  const total = m1
    ? {
        nome: 'total',
        conta: play.somadas.length ? `${play.somadas.map((i) => valores[i]).join(' + ')} =` : '',
        valor: passou ? String(certo) : '?',
      }
    : fase === 'pergunta'
      ? {
          nome: 'total agora',
          conta: `${valores.join(' + ')} =`,
          valor: passou ? String(certo) : '?',
        }
      : {
          nome: 'total antes',
          conta: `${config.linhas.map((linha) => linha.quantas).join(' + ')} =`,
          valor: String(antes),
        }

  return (
    <div ref={ref} className="w-full min-w-0">
      <X2Area
        tema={T}
        label="A tabela e o gráfico das frutas"
        largura={retrato ? 714 : undefined}
        altura={retrato ? 916 : undefined}
      >
        <svg
          aria-hidden="true"
          width="1152"
          height="552"
          viewBox="0 0 1152 552"
          style={{ ...em(dx, dy), pointerEvents: 'none' }}
        >
          <rect
            x="420"
            y="18"
            width="458"
            height="514"
            rx="26"
            fill="#fff"
            stroke={T.edge}
            strokeWidth="3"
          />
          {Array.from({ length: AULA_EXP_GRAFICO_MAX + 1 }, (_, k) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: as linhas da grade são fixas
            <g key={k}>
              <path
                d={`M${BX[0] - 30} ${BASE - k * U} H${BX[2] + BW + 18}`}
                stroke="#cfe3d8"
                strokeWidth={k === 0 ? 3 : 2}
              />
              <text
                x={BX[0] - 40}
                y={BASE - k * U + 8}
                textAnchor="end"
                fontFamily="Nunito, sans-serif"
                fontWeight="900"
                fontSize="22"
                fill="#46536e"
              >
                {k}
              </text>
            </g>
          ))}
          {config.linhas.map((linha, i) => (
            <g
              key={linha.fruta}
              transform={`translate(${(BX[i] ?? 0) + BW / 2 - 20} ${BASE + 6}) scale(.66)`}
            >
              <Fruta fruta={linha.fruta} />
            </g>
          ))}
        </svg>
        {config.linhas.map((linha, i) => {
          const viva = !m1 && i === chegam.linha && play.mais > 0
          const somada = m1 && play.somadas.includes(i)
          return (
            <div
              key={linha.fruta}
              style={{
                ...em(TX, LINHA_Y[i] ?? 0, TW, 100),
                borderRadius: 22,
                background: '#fff',
                boxShadow:
                  somada || viva
                    ? `0 0 0 4px ${X2_COR.certo}, 0 6px 0 4px ${X2_COR.certoEscuro}`
                    : '0 0 0 3px #9cd1b5, 0 6px 0 3px #9cd1b5',
                zIndex: 3,
              }}
            >
              <svg width="66" height="66" viewBox="0 0 60 60" aria-hidden="true" style={em(14, 17)}>
                <Fruta fruta={linha.fruta} />
              </svg>
              <span style={{ ...X2_NUNITO, ...em(92, 36), fontSize: 24 }}>{nome(i)}</span>
              <span
                aria-live="polite"
                style={{
                  ...BALOO,
                  ...em(196, 8, 70),
                  textAlign: 'center',
                  fontSize: 62,
                  lineHeight: '84px',
                  color: T.deep,
                  animation: viva ? 'x2-pulsa .5s ease' : undefined,
                }}
              >
                {valores[i]}
              </span>
              {!m1 && fase !== 'prever' ? (
                <button
                  type="button"
                  aria-label={`Mais uma ${nome(i)}`}
                  disabled={parado}
                  onClick={() => maisUm(i)}
                  className="border-0 p-0 active:translate-y-1"
                  style={{
                    ...BALOO,
                    ...(retrato ? em(273, 7, 94, 86) : em(278, 14, 86, 72)),
                    borderRadius: 20,
                    background: T.main,
                    color: '#fff',
                    boxShadow: `0 6px 0 ${T.step}`,
                    fontSize: 34,
                    animation: treme === `mais-${i}` ? X2_TREME : undefined,
                  }}
                >
                  +1
                </button>
              ) : null}
            </div>
          )
        })}
        <div
          style={{
            ...em(retrato ? 421 : TX, retrato ? 34 : 372, retrato ? 270 : TW, 160),
            borderRadius: 22,
            background: !m1 && fase !== 'pergunta' ? '#eef2f7' : '#fff',
            boxShadow: `0 0 0 3px ${T.edge}`,
            zIndex: 3,
          }}
        >
          <span style={{ ...X2_NUNITO, ...em(20, 14), fontSize: 22 }}>{total.nome}</span>
          <span
            style={{
              ...BALOO,
              ...em(16, 56, retrato ? 162 : 250),
              fontSize: retrato ? 25 : 30,
              color: '#46536e',
            }}
          >
            {total.conta}
          </span>
          <span
            aria-live="polite"
            style={{
              ...BALOO,
              position: 'absolute',
              right: retrato ? 16 : 22,
              top: retrato ? 47 : 40,
              fontSize: retrato ? 54 : 76,
              color: T.deep,
              animation: marks.has('total') ? 'x2-pulsa .5s ease 2' : undefined,
            }}
          >
            {total.valor}
          </span>
        </div>
        {config.linhas.map((linha, i) => {
          const h = (valores[i] ?? 0) * U
          const somada = m1 && play.somadas.includes(i)
          const prevista = !m1 && play.prevista === i && i === chegam.linha
          const errada = marks.has(`barra-${i}`)
          return (
            <button
              key={linha.fruta}
              type="button"
              aria-label={`Barra da ${nome(i)}`}
              disabled={parado}
              onClick={() => tocaBarra(i)}
              className="border-0 p-0"
              style={{
                ...em((BX[i] ?? 0) + dx, BASE + dy - h, BW, h),
                borderRadius: '14px 14px 0 0',
                background: COR_BARRA[linha.fruta],
                boxShadow:
                  somada || prevista
                    ? `0 0 0 5px ${X2_COR.certo}`
                    : errada
                      ? `0 0 0 5px ${COR.vermelho}`
                      : '0 0 0 3px rgba(15,26,51,.25)',
                zIndex: 4,
                transition: 'top .45s ease, height .45s ease',
                animation: treme === `barra-${i}` || errada ? X2_TREME : undefined,
              }}
            >
              {somada || prevista ? <X2Certo style={{ left: 24, top: -58 }} /> : null}
            </button>
          )
        })}
        {!m1 && fase !== 'pergunta' ? (
          <div
            style={{
              ...em(retrato ? 479 : 896, retrato ? 388 : 34, 230, 250),
              borderRadius: 28,
              background: '#fff',
              boxShadow: '0 0 0 3px #ffc02e, 0 6px 0 3px #e8a317',
              zIndex: 5,
            }}
          >
            <span style={{ ...X2_NUNITO, ...em(0, 16, 230), textAlign: 'center', fontSize: 22 }}>
              {play.mais ? (chegam.quantas - play.mais === 1 ? 'falta' : 'faltam') : 'chegaram'}
            </span>
            <span
              style={{
                ...BALOO,
                ...em(0, 46, 230),
                textAlign: 'center',
                fontSize: 54,
                color: T.deep,
              }}
            >
              {chegam.quantas - play.mais}
            </span>
            {Array.from({ length: chegam.quantas }, (_, k) => (
              <svg
                // biome-ignore lint/suspicious/noArrayIndexKey: as frutas que chegam são fixas
                key={k}
                width="84"
                height="84"
                viewBox="0 0 60 60"
                aria-hidden="true"
                style={{
                  ...em(24 + k * 98 - (chegam.quantas > 2 ? 30 : 0), 124),
                  opacity: k < play.mais ? 0 : 1,
                  transition: 'opacity .5s ease',
                }}
              >
                <Fruta fruta={config.linhas[chegam.linha]?.fruta ?? 'banana'} />
              </svg>
            ))}
          </div>
        ) : null}
        {fase === 'pergunta' ? (
          <>
            <span
              aria-hidden="true"
              style={{
                ...BALOO,
                ...em(retrato ? 479 : 896, retrato ? 397 : 38, 230),
                textAlign: 'center',
                fontSize: 28,
                lineHeight: 1.1,
                color: T.deep,
              }}
            >
              {m1 ? 'Qual é o total?' : 'E o total agora?'}
            </span>
            <X2Cartas
              opcoes={config.cartas}
              escolha={play.resposta}
              marks={marks}
              certa={passou}
              disabled={parado}
              onPick={(resposta) => decide({ ...play, resposta })}
              tema={T}
              coluna
              largura={196}
              altura={100}
              style={{ left: retrato ? 496 : 913, top: retrato ? 477 : 124 }}
            />
          </>
        ) : null}
      </X2Area>
    </div>
  )
}
