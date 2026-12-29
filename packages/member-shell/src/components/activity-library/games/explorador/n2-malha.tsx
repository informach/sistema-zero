'use client'

import {
  INV_MALHA_QUADRADOS,
  invMalhaDistancia,
  invMalhaLados,
  invMalhaPonto,
} from '@sistemazero/core/activity-games/explorador/n2'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useTemporizadores } from './a1-pecas'
import { pos } from './a3-comum'
import { LacunaK5, TextoK5, useLacunaAberta } from './k5-comum'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, NUNITO } from './m1-pecas'
import {
  BotaoN2,
  lacunaDoRegistro,
  N2_BRILHA,
  N2_COR,
  N2_DENTRO,
  N2Estilos,
  porqueAberto,
  RotuloN2,
  TecladoN2,
} from './n2-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * Inventor · Aula 10 · A malha e a distância (protótipo `I10-Malha`, nova). A malha com eixos x e
 * y, cada quadrado valendo `unidade`; A em (0, 0). “→ 4” e “↑ 4” andam um quadrado (os passos
 * antigos ficam marcados fraquinhos) e “desfazer” volta um. Passar de B em x ou y e chegar ao par
 * trocado o servidor explica; no par trocado o ponto treme e, depois de um instante, volta para A.
 * Em B, o triângulo com os lados, a reta AB e os quadrados sobre os lados; o registro “12 × 12 +
 * 16 × 16 = ☐☐☐” e “AB = ☐☐” (momento 1) ou só “AB = ☐☐” (momento 2). O número errado acende os
 * lados pela malha (`malha`) ou faz os quadrados tremerem (`quad`). Medidas: as da página do
 * protótipo (1200 × 800).
 */

const GX0 = 120
const GY0 = 600
const CEL = 76
const N = INV_MALHA_QUADRADOS
const K = 8
const R = 572
const BASE = 364

const SETA_D = (
  <svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M3 12h15M13 6l6 6-6 6"
      stroke="#ffffff"
      strokeWidth="3"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)
const SETA_C = (
  <svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 21V6M6 11l6-6 6 6"
      stroke="#ffffff"
      strokeWidth="3"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)
const volta = (cor: string) => (
  <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M9 14L4 9l5-5"
      stroke={cor}
      strokeWidth="2.6"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M4 9h10a6 6 0 0 1 0 12h-3"
      stroke={cor}
      strokeWidth="2.6"
      fill="none"
      strokeLinecap="round"
    />
  </svg>
)

/** O ponto (em quadrados) na tela do protótipo. */
const tela = (p: readonly [number, number]) => [GX0 + p[0] * CEL, GY0 - p[1] * CEL] as const

export function InvMalhaGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_inv_malha'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const u = config.unidade
  const [ax, ay] = config.alvo
  const [x, y] = invMalhaPonto(play.caminho)
  const emB = x === ax && y === ay
  const trocou = x === ay && y === ax
  const dois = config.lacunas.length === 2
  const quantas = config.lacunas.length
  const par = (px: number, py: number) => `(${px * u}, ${py * u})`
  const timers = useTemporizadores()
  const [borda, setBorda] = useState(false)

  // O par trocado: o ponto treme e, depois de um instante, volta para A (como no protótipo).
  const atual = useRef({ play, onPlay })
  atual.current = { play, onPlay }
  useEffect(() => {
    if (!trocou || parado) return
    timers.depois(() => atual.current.onPlay({ ...atual.current.play, caminho: '' }), 1800)
    return () => timers.limpar()
  }, [trocou, parado, timers])

  const fechado = parado || porqueAberto(config, play, marks)
  const aberta = emB && !fechado ? lacunaDoRegistro(play.registro, quantas, marks) : null
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, valor) =>
      decide({
        ...play,
        registro: registroCom(play.registro, Number(alvo.slice(1)), valor, quantas),
      }),
  })
  useLacunaAberta(
    teclado,
    aberta === null ? null : `l${aberta}`,
    config.lacunas[aberta ?? 0]?.max ?? 3,
  )

  function anda(passo: 'x' | 'y') {
    if (parado || emB || trocou) return
    const nx = x + (passo === 'x' ? 1 : 0)
    const ny = y + (passo === 'y' ? 1 : 0)
    if (nx > N || ny > N) {
      timers.limpar()
      setBorda(true)
      timers.depois(() => setBorda(false), 700)
      onSay('A malha acaba aqui. Use desfazer.')
      return
    }
    const caminho = play.caminho + passo
    if (nx > ax || ny > ay || (nx === ax && ny === ay)) {
      decide({ ...play, caminho })
      return
    }
    onPlay({ ...play, caminho })
    onSay(`O ponto está em ${par(nx, ny)}.`)
  }
  function desfazer() {
    if (parado || emB || trocou || !play.caminho) return
    const caminho = play.caminho.slice(0, -1)
    const [vx, vy] = invMalhaPonto(caminho)
    onPlay({ ...play, caminho })
    onSay(`Voltou para ${par(vx, vy)}.`)
  }

  // O rastro: cada passo antigo vira um traço fraquinho com uma bolinha no começo.
  const pontos = Array.from({ length: play.caminho.length + 1 }, (_, i) =>
    invMalhaPonto(play.caminho.slice(0, i)),
  )
  const rastro = pontos.slice(0, -1).map((p, i) => {
    const a = tela(p)
    const b = tela(pontos[i + 1] ?? p)
    return {
      x: Math.min(a[0], b[0]) - 3,
      y: Math.min(a[1], b[1]) - 3,
      w: Math.abs(a[0] - b[0]) + 6,
      h: Math.abs(a[1] - b[1]) + 6,
      dx: a[0] - 9,
      dy: a[1] - 9,
    }
  })
  const [px, py] = tela([x, y])
  const [la, lb] = invMalhaLados(config)
  const ab = invMalhaDistancia(config) ?? 0
  const [bx, by] = tela([ax, ay])
  const tri = emB
  const malhaAcesa = marks.has('malha')
  const quadTreme = marks.has('quad')
  const somaOk = dois && play.registro[0] != null && !marks.has('lacuna-0')
  const certa = (i: number) =>
    play.registro[i] != null && !marks.has(`lacuna-${i}`) && (aberta !== i || parado)

  // Os quadrados sobre os lados, na coluna da direita (o maior com 160 px).
  const lados = [la, lb, ab]
  const esc = ab ? 160 / (ab * K) : 1
  const tam = lados.map((l) => Math.round(l * K * esc))
  const xs = [R, R + (tam[0] ?? 0) + 44, R + (tam[0] ?? 0) + (tam[1] ?? 0) + 88]
  const nums = dois
    ? [String(la * la), String(lb * lb), somaOk ? String(la * la + lb * lb) : '?']
    : ['', '', '']

  const passo = !emB ? 0 : dois && !somaOk ? 1 : dois ? 2 : 1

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
      <N2Estilos />
      <svg
        aria-hidden="true"
        width="1152"
        height="552"
        style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 3 }}
      >
        <g transform={N2_DENTRO}>
          <rect x={GX0} y={GY0 - N * CEL} width={N * CEL} height={N * CEL} fill="#ffffff" />
          {Array.from({ length: N }, (_, k) => k + 1).map((i) => (
            <path
              key={i}
              d={`M${GX0 + i * CEL} ${GY0} V${GY0 - N * CEL} M${GX0} ${GY0 - i * CEL} H${GX0 + N * CEL}`}
              stroke={tema.edge}
              strokeWidth="2"
            />
          ))}
          <path
            d={`M${GX0} ${GY0} H${GX0 + N * CEL + 26} M${GX0} ${GY0} V${GY0 - N * CEL - 26}`}
            stroke={N2_COR.tinta}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path d={`M${GX0 + N * CEL + 26} ${GY0} l-12 -8 v16 z`} fill={N2_COR.tinta} />
          <path d={`M${GX0} ${GY0 - N * CEL - 26} l-8 12 h16 z`} fill={N2_COR.tinta} />
          {tri ? (
            <>
              <polygon
                points={`${GX0},${GY0} ${bx},${GY0} ${bx},${by}`}
                fill={tema.main}
                fillOpacity=".10"
              />
              <path
                d={`M${bx - 20} ${GY0} V${GY0 - 20} H${bx}`}
                stroke={tema.deep}
                strokeWidth="2.5"
                fill="none"
              />
            </>
          ) : null}
          {malhaAcesa ? (
            <g style={{ animation: N2_BRILHA }}>
              <path
                d={`M${GX0} ${GY0} H${bx} V${by}`}
                stroke={N2_COR.laranja}
                strokeWidth="9"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ) : null}
          {tri ? (
            <path
              d={`M${GX0} ${GY0} L${bx} ${by}`}
              stroke={tema.deep}
              strokeWidth="7"
              strokeLinecap="round"
            />
          ) : null}
        </g>
      </svg>
      {Array.from({ length: N + 1 }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: os rótulos do eixo são fixos
          key={`x${i}`}
          aria-hidden="true"
          style={{
            ...pos(GX0 + i * CEL - 30, GY0 + 8, 60),
            ...BALOO,
            textAlign: 'center',
            fontSize: 22,
            lineHeight: '28px',
            color: N2_COR.cinza,
            zIndex: 4,
          }}
        >
          {i * u}
        </span>
      ))}
      {Array.from({ length: N }, (_, k) => k + 1).map((i) => (
        <span
          key={`y${i}`}
          aria-hidden="true"
          style={{
            ...pos(GX0 - 66, GY0 - i * CEL - 14, 54),
            ...BALOO,
            textAlign: 'right',
            fontSize: 22,
            lineHeight: '28px',
            color: N2_COR.cinza,
            zIndex: 4,
          }}
        >
          {i * u}
        </span>
      ))}
      <TextoK5 x={GX0 + N * CEL + 18} y={GY0 - 40} tamanho={26} cor={N2_COR.tinta}>
        x
      </TextoK5>
      <TextoK5 x={GX0 + 16} y={GY0 - N * CEL - 40} tamanho={26} cor={N2_COR.tinta}>
        y
      </TextoK5>
      <TextoK5 x={GX0 - 36} y={GY0 - 46} tamanho={24} cor={tema.deep}>
        A
      </TextoK5>
      {tri ? (
        <>
          <TextoK5
            x={(GX0 + bx) / 2 - 40}
            y={GY0 - 40}
            w={80}
            tamanho={26}
            cor={N2_COR.marrom}
            style={{ justifyContent: 'center' }}
          >
            {la}
          </TextoK5>
          <TextoK5 x={bx + 12} y={(GY0 + by) / 2 - 16} tamanho={26} cor={N2_COR.marrom}>
            {lb}
          </TextoK5>
          <span
            role="img"
            aria-label="A reta AB"
            style={{
              ...pos((GX0 + bx) / 2 - 82, (GY0 + by) / 2 - 50, undefined, 34),
              ...BALOO,
              padding: '0 10px',
              borderRadius: 12,
              background: tema.deep,
              color: '#fff',
              fontSize: 22,
              lineHeight: '34px',
              zIndex: 4,
            }}
          >
            AB
          </span>
          <TextoK5 x={bx - 4} y={by - 40} tamanho={24} cor={tema.deep}>
            B
          </TextoK5>
        </>
      ) : null}
      {rastro.map((l, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: os passos são a ordem do caminho
          key={i}
          aria-hidden="true"
        >
          <span
            style={{
              ...pos(l.x, l.y, l.w, l.h),
              borderRadius: 4,
              background: tema.main,
              opacity: 0.35,
              zIndex: 5,
            }}
          />
          <span
            style={{
              ...pos(l.dx, l.dy, 18, 18),
              borderRadius: '50%',
              background: tema.main,
              opacity: 0.35,
              zIndex: 5,
            }}
          />
        </span>
      ))}
      <span
        role="img"
        aria-label={`O ponto, em ${par(x, y)}`}
        className={cn(trocou && 'fg-wrong')}
        style={{
          ...pos(px - 17, py - 17, 34, 34),
          borderRadius: '50%',
          background: N2_COR.amarelo,
          boxShadow: `0 0 0 4px ${N2_COR.tinta}`,
          transition: 'left .2s ease, top .2s ease',
          zIndex: 6,
        }}
      />
      {!tri ? (
        <>
          <TextoK5 x={R} y={188} h={56} tamanho={46} cor={N2_COR.tinta}>
            B = {par(ax, ay)}
          </TextoK5>
          <RotuloN2 x={R} y={250} tamanho={20}>
            cada quadrado vale {u}
          </RotuloN2>
          <span
            className="flex items-center"
            style={{ ...pos(R, 292, undefined, 44), gap: 12, zIndex: 6 }}
          >
            <span style={{ ...NUNITO, fontSize: 20, color: tema.deep }}>o ponto:</span>
            <span aria-live="polite" style={{ ...BALOO, fontSize: 36, color: N2_COR.tinta }}>
              {par(x, y)}
            </span>
          </span>
          <BotaoN2
            rotulo={`Para a direita ${u}`}
            onClick={() => anda('x')}
            x={R}
            y={360}
            w={176}
            h={96}
            tamanho={40}
            tema={tema}
            disabled={parado}
            treme={borda && x === N}
          >
            {SETA_D}
            {u}
          </BotaoN2>
          <BotaoN2
            rotulo={`Para cima ${u}`}
            onClick={() => anda('y')}
            x={R + 196}
            y={360}
            w={176}
            h={96}
            tamanho={40}
            tema={tema}
            disabled={parado}
            treme={borda && y === N}
          >
            {SETA_C}
            {u}
          </BotaoN2>
          <BotaoN2
            rotulo="Desfazer o último passo"
            onClick={desfazer}
            x={R + 392}
            y={360}
            w={176}
            h={96}
            tamanho={28}
            cheio={false}
            tema={tema}
            disabled={parado}
          >
            {volta(tema.deep)}
            desfazer
          </BotaoN2>
          <RotuloN2 x={R} y={490} w={560} tamanho={19}>
            Um passo de cada vez: primeiro x, para a direita; depois y, para cima. Os passos antigos
            ficam marcados.
          </RotuloN2>
        </>
      ) : (
        <>
          <RotuloN2 x={R} y={184} cor={tema.deep}>
            os quadrados dos lados
          </RotuloN2>
          {[0, 1, 2].map((i) => {
            const s = tam[i] ?? 0
            const qx = xs[i] ?? R
            const doAB = i === 2
            return (
              <span key={i}>
                <span
                  role="img"
                  aria-label={doAB ? 'O quadrado do lado AB' : `O quadrado do lado ${lados[i]}`}
                  className={cn('grid place-items-center', quadTreme && 'fg-wrong')}
                  style={{
                    ...pos(qx, BASE - s, s, s),
                    ...BALOO,
                    boxSizing: 'border-box',
                    borderRadius: 6,
                    background: doAB ? '#ffffff' : '#fff3c4',
                    boxShadow: doAB
                      ? `inset 0 0 0 4px ${tema.deep}`
                      : `inset 0 0 0 4px ${N2_COR.laranja}`,
                    fontSize: 30,
                    color: N2_COR.tinta,
                    zIndex: 6,
                  }}
                >
                  {nums[i]}
                </span>
                <RotuloN2 x={qx} y={372} w={s} tamanho={17} style={{ textAlign: 'center' }}>
                  {doAB ? 'lado AB' : `lado ${lados[i]}`}
                </RotuloN2>
                {i < 2 ? (
                  <TextoK5 x={qx + s + 12} y={BASE - 40} tamanho={34} cor={N2_COR.tinta}>
                    {i === 0 ? '+' : '='}
                  </TextoK5>
                ) : null}
              </span>
            )
          })}
          {dois ? (
            <>
              <RotuloN2 x={R} y={408} cor={tema.deep}>
                Registro
              </RotuloN2>
              <TextoK5 x={R} y={434} h={40} tamanho={30} cor={N2_COR.tinta}>
                {`${la} × ${la} + ${lb} × ${lb}`}
              </TextoK5>
              <TextoK5 x={R} y={478} h={58} tamanho={32} cor={N2_COR.tinta}>
                =
              </TextoK5>
              <LacunaK5
                teclado={teclado}
                alvo="l0"
                caixas={config.lacunas[0]?.caixas ?? 3}
                max={config.lacunas[0]?.max ?? 3}
                valor={play.registro[0]}
                errada={marks.has('lacuna-0')}
                certa={certa(0)}
                tema={tema}
                left={R + 36}
                top={478}
                largura={50}
                altura={58}
                tamanho={38}
                disabled={parado}
                rotulo="A soma dos quadrados"
              />
              <TextoK5
                x={R}
                y={546}
                h={34}
                tamanho={28}
                cor={somaOk ? N2_COR.tinta : N2_COR.apagado}
              >
                AB × AB = {somaOk ? la * la + lb * lb : '?'}
              </TextoK5>
              <TextoK5
                x={R}
                y={586}
                h={58}
                tamanho={30}
                cor={somaOk ? N2_COR.tinta : N2_COR.apagado}
              >
                AB =
              </TextoK5>
              {somaOk ? (
                <LacunaK5
                  teclado={teclado}
                  alvo="l1"
                  caixas={config.lacunas[1]?.caixas ?? 2}
                  max={config.lacunas[1]?.max ?? 3}
                  valor={play.registro[1]}
                  errada={marks.has('lacuna-1')}
                  certa={certa(1)}
                  tema={tema}
                  left={R + 80}
                  top={586}
                  largura={50}
                  altura={58}
                  tamanho={38}
                  disabled={parado}
                  rotulo="A distância AB"
                />
              ) : null}
            </>
          ) : (
            <>
              <RotuloN2 x={R} y={414} w={280} tamanho={19} cor={tema.deep}>
                a reta AB, de A até B
              </RotuloN2>
              <TextoK5 x={R} y={446} h={64} tamanho={40} cor={N2_COR.tinta}>
                AB =
              </TextoK5>
              <LacunaK5
                teclado={teclado}
                alvo="l0"
                caixas={config.lacunas[0]?.caixas ?? 2}
                max={config.lacunas[0]?.max ?? 4}
                valor={play.registro[0]}
                errada={marks.has('lacuna-0')}
                certa={certa(0)}
                tema={tema}
                left={R}
                top={516}
                largura={54}
                altura={64}
                tamanho={42}
                disabled={parado}
                rotulo="A distância AB"
              />
            </>
          )}
        </>
      )}
      <TecladoN2 teclado={teclado} tema={tema} disabled={fechado} x={876} y={398} escala={0.86} />
    </QuadroAula>
  )
}
