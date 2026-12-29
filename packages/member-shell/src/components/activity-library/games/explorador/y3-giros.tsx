'use client'

import {
  REA_GIROS_SETAS,
  reaGiros,
  reaGirosComVolta,
  reaGirosFala,
  reaGirosMaximos,
} from '@sistemazero/core/activity-games/explorador/y3'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import {
  BotaoN1,
  confirmadaN1,
  indiceN1,
  N1Estilos,
  RotuloN1,
  TecladoN1,
  useLacunaN1,
} from './n1-comum'
import { abertaQ1, acertouQ1 } from './q1-comum'
import type { ExploradorGameProps } from './tipos'
import { LacunaLinhaW1, useTremeW1 } from './w1-comum'

/**
 * Realizador · Aula 16 · A roda que gira (protótipo `R16-Giros`). A roda com a seta assimétrica
 * (bandeirinha à direita da ponta) gira um quarto de volta a cada passo: “+1 quarto” ou tocar na
 * roda; “+1 volta” anda 4 passos (no momento 1, só depois da 1ª volta; além dos passos pedidos ele
 * treme). O contador e as fichas em grupos de 4 mostram os passos. Momento 1: as fichas-guia (3
 * grupos), o registro “12 passos = ☐ voltas + ☐ quartos” e as 4 setas para dizer onde a seta
 * aponta. Momento 2: sem fichas-guia nem registro de voltas: “quartos desde o início = ☐”. As
 * coordenadas são as do quadro (1152 × 552): as do protótipo menos 24 e 112.
 */

/** O centro da roda: com 256, o nome “esquerda” começava fora do quadro (revisão de 22/12/2026). */
const CX = 276
const CY = 288
const R = 140
/** As 4 posições da roda (as marcas fixas em volta) e o nome de cada uma. */
const POSICOES = [
  { dx: 0, dy: -1, nome: 'cima · início' },
  { dx: 1, dy: 0, nome: 'direita' },
  { dx: 0, dy: 1, nome: 'baixo' },
  { dx: -1, dy: 0, nome: 'esquerda' },
] as const
/** Os botões das setas: rotação do desenho e lugar (como no protótipo). */
const SETAS = [
  { ang: 0, x: 950, y: 158 },
  { ang: 90, x: 1044, y: 252 },
  { ang: 180, x: 950, y: 346 },
  { ang: 270, x: 856, y: 252 },
] as const

function Roda({ tema, giro }: Readonly<{ tema: ReturnType<typeof temaAula>; giro: number }>) {
  const c = 150
  const raios = [
    [Math.SQRT1_2, Math.SQRT1_2],
    [-Math.SQRT1_2, Math.SQRT1_2],
    [Math.SQRT1_2, -Math.SQRT1_2],
    [-Math.SQRT1_2, -Math.SQRT1_2],
  ] as const
  return (
    <div
      style={{
        width: 300,
        height: 300,
        transform: `rotate(${giro}deg)`,
        transition: 'transform .6s ease',
      }}
    >
      <svg aria-hidden="true" width="300" height="300" viewBox="0 0 300 300">
        <circle cx={c} cy={c} r={R - 4} fill="#ffffff" stroke={tema.main} strokeWidth={10} />
        <circle cx={c} cy={c} r={R - 20} fill={tema.bg} />
        {raios.map(([dx, dy]) => (
          <path
            key={`${dx}${dy}`}
            d={`M${c} ${c} L${c + 118 * dx} ${c + 118 * dy}`}
            stroke={tema.edge}
            strokeWidth={6}
            strokeLinecap="round"
          />
        ))}
        <rect
          x={c - 9}
          y={c - 92}
          width={18}
          height={96}
          rx={6}
          fill={COR.laranja}
          stroke="#c95f17"
          strokeWidth={3}
        />
        <path
          d={`M${c - 34} ${c - 78} L${c} ${c - 124} L${c + 34} ${c - 78} Z`}
          fill={COR.laranja}
          stroke="#c95f17"
          strokeWidth={4}
          strokeLinejoin="round"
        />
        <path
          d={`M${c + 9} ${c - 70} h34 l-10 14 l10 14 h-34 Z`}
          fill={COR.amarelo}
          stroke={COR.amareloEscuro}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <circle cx={c} cy={c} r={20} fill={tema.main} stroke="#ffffff" strokeWidth={5} />
      </svg>
    </div>
  )
}

export function ReaGirosGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_rea_giros'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const alvo = config.passos
  const { voltas, resto } = reaGiros(config)
  const maximos = reaGirosMaximos(config)
  const certos = m1 ? [voltas, resto] : [resto]
  const passou = disabled && (m1 ? play.direcao != null : play.registro[0] != null)
  const acertou = acertouQ1(marks, play, passou)
  const passos = acertou ? alvo : play.passos
  const chegou = passos >= alvo
  const [treme, tremer] = useTremeW1(500)
  const ok = (i: number) => acertou || confirmadaN1(play.registro, i, marks)
  const registroPronto = maximos.every((_, i) => ok(i))

  const aberta =
    parado || acertou || !chegou ? null : abertaQ1(play.registro, maximos.length, marks)
  const teclado = useTeclado({
    onSay,
    onPronto: (alvoLacuna, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceN1(alvoLacuna), numero, maximos.length),
      }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, 2)

  function andar(k: number) {
    if (parado || acertou) return
    if (aberta !== null) return onSay(reaGirosFala.teclado)
    if (play.passos >= alvo) return onSay(reaGirosFala.jaDeu(config))
    if (play.passos + k > alvo) {
      tremer('volta')
      return onSay(reaGirosFala.passaria(config))
    }
    const novo = play.passos + k
    if (novo === alvo) return decide({ ...play, passos: novo })
    onPlay({ ...play, passos: novo })
    onSay(m1 && novo === 4 && k === 1 ? reaGirosFala.primeiraVolta : reaGirosFala.passo(novo))
  }

  const verVolta = reaGirosComVolta(config, passos)
  const verSetas = m1 && registroPronto
  const passo = acertou ? 3 : passos < 4 ? 0 : m1 ? (ok(0) ? 2 : 1) : chegou ? 2 : 1
  // As fichas: no momento 1, as 3 voltas de guia; no momento 2, só os passos dados.
  const vistos = m1 ? alvo : passos
  const nGrupos = Math.max(Math.ceil(vistos / 4), m1 ? 3 : 0)
  const grupos = Array.from({ length: nGrupos }, (_, g) => ({
    g,
    n: Math.min(4, vistos - g * 4),
    cheio: passos >= (g + 1) * 4,
  }))
  const gruposTxt = !grupos.length
    ? ''
    : passos < 4
      ? 'cada quadrinho é um quarto'
      : 'cada grupo de 4 = 1 volta'
  const valor = (i: number) => (acertou ? certos[i] : play.registro[i])
  const lacuna = (i: number, rotulo: string) => (
    <LacunaLinhaW1
      teclado={teclado}
      tema={tema}
      indice={i}
      caixas={1}
      max={2}
      valor={valor(i)}
      errada={marks.has(`lacuna-${i}`)}
      certa={ok(i)}
      disabled={parado || aberta !== i}
      rotulo={rotulo}
    />
  )
  const erradaSeta = play.direcao != null && marks.has(`direcao-${play.direcao}`)

  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={passo}
      onPlay={onPlay}
      onDecide={decide}
    >
      <N1Estilos />
      {/* As 4 posições em volta da roda */}
      <svg
        aria-hidden="true"
        width={1152}
        height={552}
        viewBox="0 0 1152 552"
        className="pointer-events-none absolute inset-0"
      >
        {POSICOES.map(({ dx, dy }) => (
          <circle
            key={`${dx}${dy}`}
            cx={CX + dx * (R + 16)}
            cy={CY + dy * (R + 16)}
            r={9}
            fill={tema.main}
            stroke="#ffffff"
            strokeWidth={3}
          />
        ))}
        <rect
          x={CX - 66}
          y={CY - R - 66}
          width={132}
          height={34}
          rx={17}
          fill={COR.amareloClaro}
          stroke="#e8a317"
          strokeWidth={2}
        />
      </svg>
      {POSICOES.map(({ dx, dy, nome }) => (
        <span
          key={nome}
          aria-hidden="true"
          style={{
            ...em(
              dx === 0 ? CX - 70 : dx > 0 ? CX + R + 32 : CX - R - 32 - 100,
              dy < 0 ? CY - R - 62 : dy > 0 ? CY + R + 30 : CY - 12,
              dx === 0 ? 140 : 100,
            ),
            ...NUNITO,
            fontSize: 18,
            lineHeight: '24px',
            textAlign: dx === 0 ? 'center' : dx > 0 ? 'left' : 'right',
            color: tema.deep,
            zIndex: 4,
          }}
        >
          {nome}
        </span>
      ))}

      {/* A roda: tocar gira um quarto */}
      <button
        type="button"
        aria-label="Roda. Toque para girar um quarto de volta"
        data-giro={passos * 90}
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
        <Roda tema={tema} giro={passos * 90} />
      </button>

      {/* O contador de passos */}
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
        <span style={{ ...NUNITO, fontSize: 20, color: COR.cinzaTexto }}>passos</span>
        <span
          aria-live="polite"
          data-passos={passos}
          style={{ ...BALOO, fontSize: 60, color: tema.deep }}
        >
          {passos}
        </span>
        <span style={{ ...NUNITO, fontSize: 20, color: COR.cinzaTexto }}>{`de ${alvo}`}</span>
      </div>

      {/* As fichas em grupos de 4 */}
      {grupos.map(({ g, n, cheio }) => (
        <div
          key={g}
          data-grupo={g}
          className="flex items-center justify-center"
          style={{
            ...em(516 + (g % 2) * 152, 174 + Math.floor(g / 2) * 54, 138, 44),
            boxSizing: 'border-box',
            gap: 6,
            borderRadius: 14,
            background: cheio ? COR.verdeClaro : '#ffffff',
            boxShadow: cheio ? `0 0 0 3px ${COR.verde}` : `0 0 0 2px ${tema.edge}`,
            zIndex: 5,
          }}
        >
          {Array.from({ length: n }, (_, i) => {
            const on = g * 4 + i < passos
            return (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: as fichas de um grupo são fixas
                key={i}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 8,
                  background: on ? COR.laranja : '#ffffff',
                  boxShadow: on ? '0 0 0 2px #c95f17' : `0 0 0 2px ${tema.edge}`,
                }}
              />
            )
          })}
        </div>
      ))}
      <RotuloN1 left={516} top={280} largura={300} tamanho={16} style={{ textAlign: 'center' }}>
        {gruposTxt}
      </RotuloN1>

      {/* +1 quarto e +1 volta */}
      <BotaoN1
        rotulo="+1 quarto"
        onClick={() => andar(1)}
        left={516}
        top={312}
        largura={158}
        altura={80}
        tamanho={28}
        cheio={false}
        tema={tema}
        disabled={parado}
      >
        +1 quarto
      </BotaoN1>
      {verVolta ? (
        <BotaoN1
          rotulo="+1 volta"
          onClick={() => andar(4)}
          left={690}
          top={312}
          largura={150}
          altura={80}
          tamanho={28}
          cheio={false}
          tema={tema}
          disabled={parado}
          treme={treme === 'volta'}
          style={{ background: COR.amareloClaro }}
        >
          +1 volta
        </BotaoN1>
      ) : null}

      {/* A pergunta */}
      <div className="flex items-center" style={{ ...em(856, 76, 272, 66), zIndex: 5 }}>
        <span style={{ ...NUNITO, fontSize: 19, lineHeight: 1.2, color: tema.deep }}>
          {verSetas ? 'Para onde a seta aponta?' : `Depois de ${alvo} passos, onde fica a seta?`}
        </span>
      </div>

      {/* O registro */}
      {m1 ? (
        <>
          <RotuloN1 left={516} top={412} cor={tema.deep}>
            Registro
          </RotuloN1>
          <div
            className="flex items-center"
            style={{
              ...em(516, 449),
              ...BALOO,
              gap: 12,
              height: 70,
              fontSize: 32,
              color: COR.tinta,
              whiteSpace: 'nowrap',
              zIndex: 12,
            }}
          >
            <span>{`${alvo} passos =`}</span>
            {lacuna(0, 'As voltas')}
            <span>voltas +</span>
            {lacuna(1, 'Os quartos')}
            <span>quartos</span>
          </div>
        </>
      ) : (
        <div
          className="flex items-center"
          style={{
            ...em(516, 449),
            ...BALOO,
            gap: 12,
            height: 70,
            fontSize: 32,
            color: COR.tinta,
            whiteSpace: 'nowrap',
            zIndex: 12,
          }}
        >
          <span>quartos desde o início =</span>
          {lacuna(0, 'Os quartos')}
        </div>
      )}

      {/* As setas (momento 1, depois do registro) */}
      {verSetas
        ? SETAS.map(({ ang, x, y }, i) => {
            const nome = REA_GIROS_SETAS[i] ?? ''
            const errada = erradaSeta && play.direcao === i
            const certa = acertou && i === resto
            return (
              <button
                key={nome}
                type="button"
                aria-label={nome}
                aria-pressed={play.direcao === i}
                disabled={parado || acertou}
                onClick={() => decide({ ...play, direcao: i })}
                className={cn(
                  'grid place-items-center border-0 p-0 active:translate-y-1',
                  errada && 'fg-wrong',
                )}
                style={{
                  ...em(x, y, 84, 84),
                  borderRadius: 22,
                  background: '#ffffff',
                  boxShadow: errada
                    ? `0 0 0 5px ${COR.vermelho}, 0 7px 0 5px ${COR.vermelhoEscuro}`
                    : certa
                      ? `0 0 0 5px ${COR.verde}, 0 7px 0 5px ${COR.verdeEscuro}`
                      : `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`,
                  cursor: parado || acertou ? 'default' : 'pointer',
                  zIndex: 20,
                }}
              >
                <svg
                  aria-hidden="true"
                  width="54"
                  height="54"
                  viewBox="0 0 24 24"
                  style={{ transform: `rotate(${ang}deg)` }}
                >
                  <path
                    d="M12 3 L20 12 H15 V21 H9 V12 H4 Z"
                    fill={COR.laranja}
                    stroke="#c95f17"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            )
          })
        : null}
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={856}
        top={150}
      />
    </QuadroAula>
  )
}
