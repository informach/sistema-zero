'use client'

import { cn } from '../../../../lib/cn'
import { K2_CINZA, LacunaK2, RotuloK2, TextoK2, useAviso, useRegistroK2 } from './k2-comum'
import { QuadroAula, registroCom, TecladoAula, type TemaAula, temaAula } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 7 · A roda que gira (protótipo `C07-Giros`, nova).
 * A roda com a seta (assimétrica, com a bandeirinha) e as 4 posições marcadas. “+1 quarto” (ou
 * tocar na roda) gira 90°; “+1 volta” anda 4 passos (no momento 1, só depois da 1ª volta). A tela
 * não deixa passar do `alvo` (“Passaria de 12 passos”). As fichas mostram os passos em grupos de 4.
 * Momento 1: em 12 passos, “12 passos = ☐ voltas + ☐ quartos” e depois “Para onde a seta aponta?”
 * (4 setas; a errada treme: `seta-<i>`). Momento 2: em 14 passos, só “quartos desde o início = ☐”.
 */

/** O centro da roda e o raio (coordenadas do quadro). */
const CX = 256
const CY = 288
const R = 140
const LARANJA = '#ff8a3d'
const LARANJA_ESCURO = '#c95f17'
const DIRECOES = [
  { nome: 'Para cima', angulo: 0, x: 950, y: 158 },
  { nome: 'Para a direita', angulo: 90, x: 1044, y: 252 },
  { nome: 'Para baixo', angulo: 180, x: 950, y: 346 },
  { nome: 'Para a esquerda', angulo: 270, x: 856, y: 252 },
] as const

/** A roda que gira: o aro, os raios e a seta assimétrica (bandeirinha à direita da ponta). */
function Roda({ tema }: Readonly<{ tema: TemaAula }>) {
  const c = 150
  return (
    <svg width="300" height="300" viewBox="0 0 300 300" aria-hidden="true">
      <circle cx={c} cy={c} r={R - 4} fill="#ffffff" stroke={tema.main} strokeWidth="10" />
      <circle cx={c} cy={c} r={R - 20} fill={tema.bg} />
      {[
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ]
        .map(([sx = 0, sy = 0]) => [sx * Math.SQRT1_2, sy * Math.SQRT1_2])
        .map(([dx = 0, dy = 0]) => (
          <path
            key={`${dx}${dy}`}
            d={`M${c} ${c} L${c + 118 * dx} ${c + 118 * dy}`}
            stroke={tema.edge}
            strokeWidth="6"
            strokeLinecap="round"
          />
        ))}
      <rect
        x={c - 9}
        y={c - 92}
        width="18"
        height="96"
        rx="6"
        fill={LARANJA}
        stroke={LARANJA_ESCURO}
        strokeWidth="3"
      />
      <path
        d={`M${c - 34} ${c - 78} L${c} ${c - 124} L${c + 34} ${c - 78} Z`}
        fill={LARANJA}
        stroke={LARANJA_ESCURO}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d={`M${c + 9} ${c - 70} h34 l-10 14 l10 14 h-34 Z`}
        fill="#ffc02e"
        stroke={COR.amareloEscuro}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx={c} cy={c} r="20" fill={tema.main} stroke="#ffffff" strokeWidth="5" />
    </svg>
  )
}

/** As marcas fixas em volta da roda: as 4 posições e o início. */
function Marcas({ tema }: Readonly<{ tema: TemaAula }>) {
  const texto = {
    fontFamily: 'var(--font-nunito, Nunito), sans-serif',
    fontWeight: 900,
    fontSize: 18,
    fill: tema.deep,
  } as const
  return (
    <svg
      aria-hidden="true"
      width="1152"
      height="552"
      viewBox="0 0 1152 552"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      {[
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ].map(([dx = 0, dy = 0]) => (
        <circle
          key={`${dx}${dy}`}
          cx={CX + dx * (R + 16)}
          cy={CY + dy * (R + 16)}
          r="9"
          fill={tema.main}
          stroke="#ffffff"
          strokeWidth="3"
        />
      ))}
      <rect
        x={CX - 66}
        y={CY - R - 66}
        width="132"
        height="34"
        rx="17"
        fill={COR.amareloClaro}
        stroke="#e8a317"
        strokeWidth="2"
      />
      <text x={CX} y={CY - R - 43} textAnchor="middle" {...texto}>
        cima · início
      </text>
      <text x={CX + R + 14} y={CY - 16} textAnchor="start" {...texto}>
        direita
      </text>
      <text x={CX} y={CY + R + 48} textAnchor="middle" {...texto}>
        baixo
      </text>
      <text x={CX - R - 14} y={CY - 16} textAnchor="end" {...texto}>
        esquerda
      </text>
    </svg>
  )
}

function SetaDirecao({ angulo }: Readonly<{ angulo: number }>) {
  return (
    <svg
      width="54"
      height="54"
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ transform: `rotate(${angulo}deg)` }}
    >
      <path
        d="M12 3 L20 12 H15 V21 H9 V12 H4 Z"
        fill={LARANJA}
        stroke={LARANJA_ESCURO}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function GirosGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_giros'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const alvo = config.alvo
  const passos = play.passos
  const registro = play.registro
  const chegou = passos >= alvo
  const [treme, setTreme] = useAviso<true>(500)

  const reg = useRegistroK2({
    marks,
    registro,
    algarismos: config.registro,
    disabled: parado,
    onSay,
    onDigitou: (i, valor) =>
      decide({ ...play, registro: registroCom(registro, i, valor, config.registro.length) }),
    aberta: (feita) => {
      if (!chegou) return null
      if (!feita(0)) return 0
      if (m1 && !feita(1)) return 1
      return null
    },
  })
  const registroFeito = config.registro.every((_, i) => reg.feita(i))
  const passo = passos < 4 ? 0 : m1 ? (reg.feita(0) ? 2 : 1) : chegou ? 2 : 1
  const verSetas = m1 && chegou && registroFeito
  const verVolta = !m1 || passos >= 4

  function andar(k: number) {
    if (parado) return
    if (chegou) {
      onSay(
        reg.aberta !== null
          ? 'Primeiro complete o número com o teclado.'
          : `Já deu ${alvo} passos. Agora responda.`,
      )
      return
    }
    if (passos + k > alvo) {
      onSay(`Passaria de ${alvo} passos. Use +1 quarto.`)
      setTreme(true)
      return
    }
    const novo = passos + k
    onPlay({ ...play, passos: novo })
    if (novo === alvo)
      onSay(
        m1
          ? `${alvo} passos! Complete o registro: quantas voltas inteiras?`
          : `${alvo} passos! Quantos quartos desde o início? Use o teclado.`,
      )
    else if (m1 && novo === 4 && k === 1)
      onSay('Quatro quartos: voltou ao começo. Agora pode usar +1 volta.')
    else if (novo % 4 === 0) onSay(`${novo} passos: a seta voltou para cima.`)
    else onSay(novo === 1 ? '1 passo.' : `${novo} passos.`)
  }
  function escolhe(i: number) {
    if (parado || !verSetas) return
    decide({ ...play, direcao: i })
  }

  // As fichas: no momento 1, os 12 passos em 3 grupos de 4 desde o começo; no 2, só os dados.
  const vistos = m1 ? alvo : passos
  const grupos = Array.from({ length: Math.ceil(vistos / 4) }, (_, g) => ({
    n: Math.min(4, vistos - g * 4),
    cheio: passos >= (g + 1) * 4,
  }))
  const pergunta = verSetas
    ? 'Para onde a seta aponta?'
    : `Depois de ${alvo} passos, onde fica a seta?`
  const btn = {
    ...BALOO,
    border: 0,
    borderRadius: 24,
    fontSize: 28,
    color: tema.deep,
    cursor: parado ? 'default' : 'pointer',
    boxShadow: `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`,
    zIndex: 6,
  } as const
  const passou = disabled && mode === 'play'
  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={passo}
      onPlay={onPlay}
      onDecide={onDecide}
    >
      <Marcas tema={tema} />
      <button
        type="button"
        aria-label="Roda. Toque para girar um quarto de volta"
        disabled={parado}
        onClick={() => andar(1)}
        className="border-0 bg-transparent p-0"
        style={{
          ...em(CX - 150, CY - 150, 300, 300),
          borderRadius: '50%',
          cursor: parado ? 'default' : 'pointer',
          zIndex: 6,
        }}
      >
        <div
          style={{
            width: 300,
            height: 300,
            transform: `rotate(${passos * 90}deg)`,
            transition: 'transform .6s ease',
          }}
        >
          <Roda tema={tema} />
        </div>
      </button>

      <div
        className="flex items-center"
        style={{
          ...em(516, 78, 300, 82),
          boxSizing: 'border-box',
          gap: 12,
          padding: '0 18px',
          borderRadius: 22,
          background: '#ffffff',
          boxShadow: `0 0 0 3px ${tema.light}`,
          zIndex: 5,
        }}
      >
        <span style={{ ...NUNITO, fontSize: 20, color: K2_CINZA }}>passos</span>
        <span aria-live="polite" style={{ ...BALOO, fontSize: 60, color: tema.deep }}>
          {passos}
        </span>
        <span style={{ ...NUNITO, fontSize: 20, color: K2_CINZA }}>de {alvo}</span>
      </div>

      {grupos.map((g, k) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: um grupo por volta, fixos
          key={k}
          aria-hidden="true"
          className="flex items-center justify-center"
          style={{
            ...em(516 + (k % 2) * 152, 174 + Math.floor(k / 2) * 54, 138, 44),
            boxSizing: 'border-box',
            gap: 6,
            borderRadius: 14,
            background: g.cheio ? COR.verdeClaro : '#ffffff',
            boxShadow: g.cheio ? `0 0 0 3px ${COR.verde}` : `0 0 0 2px ${tema.edge}`,
            zIndex: 5,
          }}
        >
          {Array.from({ length: g.n }, (_, i) => {
            const on = k * 4 + i < passos
            return (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: as fichas de um grupo, fixas
                key={i}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 8,
                  background: on ? LARANJA : '#ffffff',
                  boxShadow: on ? `0 0 0 2px ${LARANJA_ESCURO}` : `0 0 0 2px ${tema.edge}`,
                }}
              />
            )
          })}
        </div>
      ))}
      {grupos.length ? (
        <RotuloK2 left={516} top={282} largura={300} alinhar="center" cor={K2_CINZA} tamanho={16}>
          {passos < 4 ? 'cada quadrinho é um quarto' : 'cada grupo de 4 = 1 volta'}
        </RotuloK2>
      ) : null}

      <button
        type="button"
        aria-label="Mais 1 quarto"
        disabled={parado}
        onClick={() => andar(1)}
        className="active:translate-y-1"
        style={{ ...em(516, 312, 158, 80), ...btn, background: '#ffffff' }}
      >
        +1 quarto
      </button>
      {verVolta ? (
        <button
          type="button"
          aria-label="Mais 1 volta"
          disabled={parado}
          onClick={() => andar(4)}
          className={cn('active:translate-y-1', treme ? 'fg-wrong' : 'fg-pop')}
          style={{ ...em(690, 312, 150, 80), ...btn, background: COR.amareloClaro }}
        >
          +1 volta
        </button>
      ) : null}

      <RotuloK2 left={856} top={84} largura={272} cor={tema.deep} tamanho={19}>
        {pergunta}
      </RotuloK2>

      {m1 ? (
        <>
          <RotuloK2 left={516} top={432} cor={tema.deep}>
            Registro
          </RotuloK2>
          <TextoK2 left={516} top={468} altura={64} tamanho={28}>
            {alvo} passos =
          </TextoK2>
          <LacunaK2
            i={0}
            teclado={reg.teclado}
            registro={registro}
            algarismos={config.registro}
            errada={reg.errada}
            marks={marks}
            tema={tema}
            left={676}
            top={468}
            largura={44}
            altura={64}
            tamanho={38}
            disabled={parado || !chegou}
            rotulo={`Voltas: ${registro[0] ?? 'vazia'}`}
          />
          <TextoK2 left={780} top={468} altura={64} tamanho={28}>
            voltas +
          </TextoK2>
          <LacunaK2
            i={1}
            teclado={reg.teclado}
            registro={registro}
            algarismos={config.registro}
            errada={reg.errada}
            marks={marks}
            tema={tema}
            left={900}
            top={468}
            largura={44}
            altura={64}
            tamanho={38}
            disabled={parado || !chegou || !reg.feita(0)}
            rotulo={`Quartos: ${registro[1] ?? 'vazia'}`}
          />
          <TextoK2 left={1004} top={468} altura={64} tamanho={28}>
            quartos
          </TextoK2>
        </>
      ) : (
        <>
          <TextoK2 left={516} top={462} altura={70} tamanho={28}>
            quartos desde o início =
          </TextoK2>
          <LacunaK2
            i={0}
            teclado={reg.teclado}
            registro={registro}
            algarismos={config.registro}
            errada={reg.errada}
            marks={marks}
            tema={tema}
            left={850}
            top={462}
            disabled={parado || !chegou}
            rotulo={`Quartos desde o início: ${registro[0] ?? 'vazia'}`}
          />
        </>
      )}

      {verSetas
        ? DIRECOES.map((d, i) => {
            const errada = play.direcao === i && marks.has(`seta-${i}`)
            const certa = passou && play.direcao === i
            return (
              <button
                key={d.nome}
                type="button"
                aria-label={d.nome}
                aria-pressed={play.direcao === i}
                disabled={parado}
                onClick={() => escolhe(i)}
                className={cn(
                  'grid place-items-center border-0 p-0 active:translate-y-1',
                  errada ? 'fg-wrong' : 'fg-pop',
                )}
                style={{
                  ...em(d.x, d.y, 84, 84),
                  borderRadius: 22,
                  background: '#ffffff',
                  cursor: parado ? 'default' : 'pointer',
                  boxShadow: errada
                    ? `0 0 0 5px ${COR.vermelho}, 0 7px 0 5px ${COR.vermelhoEscuro}`
                    : certa
                      ? `0 0 0 5px ${COR.verde}, 0 7px 0 5px ${COR.verdeEscuro}`
                      : `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`,
                  zIndex: 20,
                }}
              >
                <SetaDirecao angulo={d.angulo} />
              </button>
            )
          })
        : null}
      <TecladoAula teclado={reg.teclado} tema={tema} disabled={parado} left={848} top={146} />
    </QuadroAula>
  )
}
