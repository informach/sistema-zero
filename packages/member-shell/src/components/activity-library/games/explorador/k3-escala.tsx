'use client'

import type { FaiscaGamePlayOf } from '@sistemazero/core/activity-games'
import {
  aulaConEscalaPassos,
  aulaConEscalaPlano,
  k3PassoAtual,
} from '@sistemazero/core/activity-games/explorador/k3'
import { cn } from '../../../../lib/cn'
import {
  K3_COR,
  K3Estilos,
  K3Lacuna,
  K3Linha,
  K3Rotulo,
  K3Texto,
  k3Limpo,
  useK3Teclado,
} from './k3-comum'
import { milhar } from './k5-comum'
import { QuadroAula, registroCom, TecladoAula, temaAula } from './kit-aulas'
import { BALOO, em } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { useX3Arrasto, X3Cartas } from './x3-comum'

/**
 * Aula 14 · A escala do mapa (protótipo `C14-Escala`). Um mapa (praça, rua, escola) com um
 * segmento e uma régua. Arrastar a régua até o começo do segmento (ou tocar nela) a encaixa;
 * “Quanto mede no mapa?” nas cartas; tocar em cada cm do segmento (cada um vira “2000 cm”, o
 * contador soma); o registro. Momento 1: “3 × 2000 = ☐☐☐☐ cm” e “6000 cm = ☐☐☐☐ m”. Momento 2:
 * só “3 cm no mapa = ☐☐☐☐☐ m”.
 */

type Props = ExploradorGameProps<'aula_con_escala'>
type Play = FaiscaGamePlayOf<'aula_con_escala'>

/** O mapa (canto, largura, altura), 1 cm do mapa em px, o começo e a altura do segmento. */
const MX = 24
const MY = 140
const MW = 512
const MH = 238
const CM = 80
const AX = 124
const SY = 268
/** A régua guardada, a encaixada (o 0 no começo do segmento) e o tamanho dela. */
const RX0 = 68
const RY0 = 400
const RXS = AX - 16
const RYS = SY + 6
const RW = 16 + 5 * CM + 40
const RH = 62
/** Quão perto do encaixe a régua precisa ser solta (px). */
const ENCAIXE = 50

function Regua() {
  return (
    <svg
      width={RW}
      height={RH}
      viewBox={`0 0 ${RW} ${RH}`}
      aria-hidden="true"
      style={{ position: 'absolute', left: 0, top: 0 }}
    >
      <rect
        x="1"
        y="1"
        width={RW - 2}
        height={RH - 2}
        rx="8"
        fill="#fff6d6"
        stroke={K3_COR.amareloEscuro}
        strokeWidth="2"
      />
      {Array.from({ length: 51 }, (_, i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: os tracinhos são fixos
          key={i}
          d={`M${16 + i * 8} 0 V${i % 10 === 0 ? 24 : i % 5 === 0 ? 15 : 9}`}
          stroke={K3_COR.tinta}
          strokeWidth={i % 10 === 0 ? 2.5 : 1.5}
        />
      ))}
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <text
          key={k}
          x={16 + k * CM}
          y="48"
          textAnchor="middle"
          fontFamily="Baloo 2, sans-serif"
          fontWeight="800"
          fontSize="22"
          fill={K3_COR.tinta}
        >
          {k}
        </text>
      ))}
      <text
        x={RW - 8}
        y="48"
        textAnchor="end"
        fontFamily="Nunito, sans-serif"
        fontWeight="900"
        fontSize="16"
        fill="#7a5a00"
      >
        cm
      </text>
    </svg>
  )
}

function Mapa({ cm, cor }: Readonly<{ cm: number; cor: string }>) {
  const rua = SY - MY + 26
  return (
    <svg
      width={MW}
      height={MH}
      viewBox={`0 0 ${MW} ${MH}`}
      aria-hidden="true"
      style={{ ...em(MX, MY), zIndex: 4 }}
    >
      <rect x="0" y="0" width={MW} height={MH} rx="22" fill="#eef5e6" />
      <rect
        x="18"
        y="12"
        width="160"
        height="96"
        rx="18"
        fill="#bfe3b4"
        stroke="#7fbf7a"
        strokeWidth="3"
      />
      {[
        [52, 46],
        [92, 34],
        [132, 50],
        [70, 82],
      ].map(([x = 0, y = 0]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="15" fill="#3e9b52" />
          <circle cx={x - 4} cy={y - 4} r="5" fill="#6cc47c" />
        </g>
      ))}
      <text
        x="150"
        y="98"
        textAnchor="end"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#2f6b38"
      >
        praça
      </text>
      <path
        d="M352 44 L404 16 L456 44 Z"
        fill="#e2675a"
        stroke="#a8423a"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect x="360" y="44" width="88" height="64" fill="#ffe4b8" stroke="#b07a2a" strokeWidth="3" />
      <rect x="396" y="76" width="18" height="32" fill="#b07a2a" />
      <rect x="370" y="56" width="16" height="14" fill="#8fc3f0" />
      <rect x="424" y="56" width="16" height="14" fill="#8fc3f0" />
      <text
        x="454"
        y="104"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="19"
        fill="#7a4f22"
      >
        escola
      </text>
      <rect x="0" y={rua} width={MW} height="50" fill="#c9cfd8" />
      <path
        d={`M10 ${rua + 25} H${MW - 10}`}
        stroke="#ffffff"
        strokeWidth="4"
        strokeDasharray="18 14"
      />
      <text
        x={MW - 14}
        y={rua + 46}
        textAnchor="end"
        fontFamily="Nunito, sans-serif"
        fontWeight="900"
        fontSize="18"
        fill="#5b6880"
      >
        rua
      </text>
      <path
        d={`M${AX - MX} ${SY - MY} H${AX - MX + cm * CM}`}
        stroke={cor}
        strokeWidth="7"
        strokeLinecap="round"
      />
      {[0, cm].map((k) => (
        <circle
          key={k}
          cx={AX - MX + k * CM}
          cy={SY - MY}
          r="11"
          fill={K3_COR.amarelo}
          stroke={K3_COR.tinta}
          strokeWidth="3"
        />
      ))}
    </svg>
  )
}

export function EscalaGame({
  config,
  play,
  disabled,
  marks,
  mode,
  onPlay,
  onDecide,
  onSay,
}: Props) {
  const tema = temaAula(config.tema)
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const cartaErrada = play.medida !== null && marks.has(`carta-${play.medida}`)
  const base: Play = {
    ...play,
    medida: cartaErrada ? null : play.medida,
    registro: k3Limpo(play.registro, marks),
  }
  const passos = aulaConEscalaPassos(config, base)
  const atual = k3PassoAtual(passos, base.registro)
  const passoAtual = passos[atual]
  const aberta = !parado && passoAtual?.tipo === 'lacuna' ? passoAtual.indice : null
  const nLacunas = config.lacunas.length
  const esc = config.escala
  const num = (n: number) => (config.ponto ? milhar(n) : String(n))
  const n = base.tocados.length
  const teclado = useK3Teclado({
    aberta,
    max: config.lacunas[aberta ?? 0] ?? 4,
    onSay,
    onPronto: (indice, valor) =>
      decide({ ...base, registro: registroCom(base.registro, indice, valor) }),
  })
  const perto = (dx: number, dy: number) =>
    Math.abs(RX0 + dx - RXS) < ENCAIXE && Math.abs(RY0 + dy - RYS) < ENCAIXE
  const drag = useX3Arrasto((_item, dx, dy) => {
    if (parado || base.regua) return
    if (perto(dx, dy)) {
      decide({ ...base, regua: true })
      return
    }
    onSay('Ponha o 0 da régua no começo do segmento.')
  })

  function tocarRegua() {
    if (parado) return
    if (!base.regua) decide({ ...base, regua: true })
    else onSay('A régua mostra de 0 até onde vai o segmento.')
  }
  function escolher(carta: number) {
    if (parado || atual !== 1) return
    decide({ ...base, medida: carta })
  }
  function tocarCm(k: number) {
    if (parado) return
    if (atual < 2) {
      onSay('Primeiro meça com a régua.')
      return
    }
    if (atual !== 2 || base.tocados.includes(k)) return
    const tocados = [...base.tocados, k]
    const next: Play = { ...base, tocados }
    if (tocados.length >= config.cm) {
      decide(next)
      return
    }
    onPlay(next)
    onSay(`${num(tocados.length * esc)} cm de verdade. Toque no próximo cm.`)
  }

  const verRegua = atual <= 1
  const encaixada = base.regua
  const arrastando = drag.arrasto !== null
  const rx = encaixada ? RXS : RX0 + (drag.arrasto?.dx ?? 0)
  const ry = encaixada ? RYS : RY0 + (drag.arrasto?.dy ?? 0)
  const reg = base.registro
  const linhas: { indice: number; txt: string; un: string }[] =
    nLacunas === 2
      ? [
          { indice: 0, txt: `${config.cm} × ${num(esc)} =`, un: 'cm' },
          { indice: 1, txt: `${reg[0] == null ? '' : num(reg[0])} cm =`, un: 'm' },
        ]
      : [{ indice: 0, txt: `${config.cm} cm no mapa =`, un: 'm' }]
  const linhaVisivel = (indice: number) => atual >= 3 + indice

  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={aulaConEscalaPlano(config, atual)}
      onPlay={onPlay}
      onDecide={onDecide}
    >
      <K3Estilos />
      <div
        aria-hidden="true"
        className="flex items-center"
        style={{
          ...em(MX, 74, MW, 56),
          boxSizing: 'border-box',
          borderRadius: 18,
          background: '#ffffff',
          boxShadow: `0 0 0 3px ${tema.light}`,
          gap: 16,
          padding: '0 16px',
          zIndex: 5,
        }}
      >
        <span style={{ ...BALOO, fontSize: 34, color: tema.deep, whiteSpace: 'nowrap' }}>
          1 : {num(esc)}
        </span>
        <span style={{ fontWeight: 800, fontSize: 19, lineHeight: 1.1, color: K3_COR.cinza }}>
          1 cm no mapa = {num(esc)} cm de verdade
        </span>
      </div>
      <Mapa cm={config.cm} cor={tema.main} />

      {!verRegua ? (
        <span
          aria-hidden="true"
          className="fg-k3-chega grid place-items-center"
          style={{ ...em(AX + config.cm * CM + 18, SY - 16), height: 30, zIndex: 6 }}
        >
          <span
            style={{
              ...BALOO,
              padding: '0 12px',
              borderRadius: 10,
              background: '#ffffff',
              boxShadow: `0 0 0 2px ${tema.main}`,
              fontSize: 22,
              lineHeight: '30px',
              color: tema.deep,
            }}
          >
            {config.cm} cm no mapa
          </span>
        </span>
      ) : null}

      {Array.from({ length: config.cm }, (_, k) => {
        const on = base.tocados.includes(k)
        const pode = atual === 2 && !on && !parado
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: os cm do segmento são fixos
            key={k}
            type="button"
            aria-label={on ? `${num(esc)} centímetros de verdade` : '1 centímetro do mapa'}
            disabled={parado}
            onClick={() => tocarCm(k)}
            className="flex flex-col items-center justify-end border-0"
            style={{
              ...em(AX + k * CM + 2, SY - 28, CM - 4, 104),
              padding: '0 0 6px',
              borderRadius: 14,
              background: 'transparent',
              boxShadow: pode ? `0 0 0 3px ${K3_COR.amareloForte}` : 'none',
              cursor: parado ? 'default' : 'pointer',
              zIndex: 7,
            }}
          >
            {on || pode ? (
              <span
                className={cn('flex flex-col items-center', on && 'fg-k3-chega')}
                style={{
                  ...BALOO,
                  minWidth: 60,
                  padding: '2px 4px',
                  boxSizing: 'border-box',
                  borderRadius: 12,
                  background: on ? K3_COR.amarelo : '#ffffff',
                  boxShadow: on ? `0 0 0 2px ${K3_COR.amareloForte}` : 'none',
                  color: K3_COR.tinta,
                }}
              >
                <span style={{ fontSize: 26, lineHeight: 1 }}>{on ? num(esc) : 1}</span>
                <span style={{ fontSize: 16, lineHeight: 1 }}>cm</span>
              </span>
            ) : null}
          </button>
        )
      })}

      {verRegua && drag.arrasto && perto(drag.arrasto.dx, drag.arrasto.dy) ? (
        <span
          aria-hidden="true"
          data-fg-alvo=""
          style={{ ...em(RXS, RYS, RW, RH), borderRadius: 10, zIndex: 8 }}
        />
      ) : null}
      {verRegua ? (
        <button
          type="button"
          aria-label="Régua em centímetros"
          disabled={parado}
          onClick={drag.toque(tocarRegua)}
          {...drag.bind('regua', parado || encaixada)}
          className={cn('border-0 p-0', !encaixada && !arrastando && !parado && 'fg-k3-brilha')}
          style={{
            ...em(rx, ry, RW, RH),
            borderRadius: 10,
            background: 'transparent',
            boxShadow: encaixada
              ? `0 0 0 3px ${K3_COR.verde}`
              : `0 0 0 3px ${K3_COR.amareloForte}, 0 6px 0 3px ${K3_COR.amareloEscuro}`,
            cursor: parado ? 'default' : encaixada ? 'pointer' : 'grab',
            touchAction: 'none',
            transform: arrastando ? 'scale(1.03)' : 'none',
            zIndex: arrastando ? 50 : 9,
          }}
        >
          <Regua />
          <span
            style={{
              ...em(16, 26, encaixada ? config.cm * CM : 0, 8),
              borderRadius: 4,
              background: tema.main,
              opacity: 0.75,
            }}
          />
        </button>
      ) : null}

      {atual === 1 || cartaErrada ? (
        <>
          <span
            aria-hidden="true"
            style={{
              ...em(580, 84, 260),
              ...BALOO,
              fontSize: 28,
              lineHeight: 1.1,
              color: tema.deep,
              zIndex: 6,
            }}
          >
            Quanto mede no mapa?
          </span>
          <X3Cartas
            opcoes={config.cartas}
            escolha={play.medida}
            marks={marks}
            certa={false}
            disabled={parado}
            onPick={escolher}
            tema={tema}
            x={582}
            y={178}
            rotulo="Quanto mede no mapa?"
          />
          <K3Rotulo left={582} top={296} cor={K3_COR.cinza} tamanho={20}>
            centímetros
          </K3Rotulo>
        </>
      ) : null}

      {atual >= 2 && !cartaErrada ? (
        <div
          role="status"
          aria-label={`De verdade: ${num(n * esc)} cm`}
          className="flex flex-col items-center justify-center"
          style={{
            ...em(566, 74, 262, 112),
            boxSizing: 'border-box',
            borderRadius: 24,
            background: '#ffffff',
            boxShadow: `0 0 0 3px ${tema.light}`,
            zIndex: 6,
          }}
        >
          <span style={{ fontWeight: 900, fontSize: 18, color: K3_COR.cinza }}>de verdade</span>
          <span style={{ ...BALOO, fontSize: 46, lineHeight: 1, color: tema.main }}>
            {num(n * esc)} cm
          </span>
        </div>
      ) : null}
      {atual >= 2 + nLacunas ? (
        <div
          aria-hidden="true"
          className="fg-k3-chega flex flex-col items-center justify-center"
          style={{
            ...em(566, 204, 262, 112),
            boxSizing: 'border-box',
            borderRadius: 24,
            background: K3_COR.creme,
            boxShadow: `0 0 0 3px ${K3_COR.amarelo}`,
            gap: 6,
            zIndex: 6,
          }}
        >
          <svg width="200" height="26" viewBox="0 0 200 26" aria-hidden="true">
            <rect
              x="2"
              y="4"
              width="196"
              height="18"
              rx="4"
              fill="#ffffff"
              stroke={K3_COR.amareloEscuro}
              strokeWidth="2"
            />
            {Array.from({ length: 9 }, (_, j) => (
              <path
                // biome-ignore lint/suspicious/noArrayIndexKey: os tracinhos são fixos
                key={j}
                d={`M${(2 + (j + 1) * 19.6).toFixed(1)} 4 V${(j + 1) % 5 ? 14 : 22}`}
                stroke="#7a5a00"
                strokeWidth="1.5"
              />
            ))}
          </svg>
          <span style={{ ...BALOO, fontSize: 34, lineHeight: 1, color: K3_COR.tinta }}>
            100 cm = 1 m
          </span>
        </div>
      ) : null}

      {linhas
        .filter((linha) => linhaVisivel(linha.indice))
        .map((linha, i) => (
          <K3Linha key={linha.indice} left={MX} top={392 + i * 80}>
            <K3Texto cor={K3_COR.tinta} tamanho={34}>
              {linha.txt}
            </K3Texto>
            <K3Lacuna
              teclado={teclado}
              indice={linha.indice}
              max={config.lacunas[linha.indice] ?? 4}
              valor={play.registro[linha.indice]}
              marks={marks}
              aberta={aberta === linha.indice}
              tema={tema}
            />
            <K3Texto cor={K3_COR.tinta} tamanho={34}>
              {linha.un}
            </K3Texto>
          </K3Linha>
        ))}
      <TecladoAula teclado={teclado} tema={tema} disabled={parado} />
    </QuadroAula>
  )
}
