'use client'

import {
  VIS_TRIG_HIPOTENUSA,
  visTrig,
  visTrigCabe,
  visTrigCertos,
  visTrigFala,
  visTrigMaximos,
} from '@sistemazero/core/activity-games/explorador/w2'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import {
  confirmadaN1,
  indiceN1,
  LacunaN1,
  N1Estilos,
  RotuloN1,
  TecladoN1,
  TextoN1,
  useLacunaN1,
} from './n1-comum'
import { abertaQ1, acertouQ1, corQ1, LinhaQ1 } from './q1-comum'
import type { ExploradorGameProps } from './tipos'
import { useX2Arrasto, useX2Treme } from './x2-comum'

/**
 * Visionário · Aula 19 · Seno e área com seno (protótipo `V19-Trigonometria`). Momento 1: o
 * triângulo retângulo com os catetos 15 (em pé, de frente para θ) e 20 (deitado); o registro
 * parcial da hipotenusa (“hipotenusa = ☐☐”); depois as etiquetas dos lados vão para
 * “sen θ = ☐/☐” (arrastar ou tocar a etiqueta e o lugar; o lugar errado a tela recusa e treme);
 * por fim “15/25 = ☐/☐”. Momento 2: os lados 8 e 8 com 30° entre eles, a altura tracejada e a
 * consulta “sen 30° = 1/2”: “altura = ☐” e “área = ☐☐”. As coordenadas são as do quadro (as do
 * protótipo menos 24 e 112).
 */

type Ponto = readonly [number, number]
type Lugar = 'num' | 'den'

// Momento 1: o ângulo reto em A, θ em B, C em cima de A.
const A: Ponto = [126, 448]
const RX = 496
const CW = 72
const CH = 60
const SLOT: Readonly<Record<Lugar, Ponto>> = { num: [626, 250], den: [626, 338] }
const LUGARES: readonly Lugar[] = ['num', 'den']

// Momento 2: os lados com 30° em A2 (352 px no lado inteiro).
const A2: Ponto = [76, 460]
const LADO_PX = 352
const COS30 = 0.8660254

const P = (...pts: readonly Ponto[]) =>
  `M${pts.map(([x, y]) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`).join(' L')} Z`

/** O desenho do momento 1 (16 px por unidade em 15, 20, 25). */
function figura1(op: number, adj: number, hip: number) {
  const u = Math.min(320 / adj, 240 / op)
  const B: Ponto = [A[0] + adj * u, A[1]]
  const C: Ponto = [A[0], A[1] - op * u]
  const mBC: Ponto = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2]
  // A normal da hipotenusa, para fora; e a direção de B para C.
  const nx = op / hip
  const ny = -adj / hip
  const homeC: readonly Ponto[] = [
    [A[0] - 50, (A[1] + C[1]) / 2],
    [(A[0] + B[0]) / 2, A[1] + 42],
    [mBC[0] + nx * 54, mBC[1] + ny * 54],
  ]
  return {
    B,
    C,
    tri: P(A, B, C),
    hip: `M${B[0]} ${B[1]} L${C[0]} ${C[1]}`,
    reto: `M${A[0] + 18} ${A[1]} V${A[1] - 18} H${A[0]}`,
    arco: `M${B[0] - 56} ${B[1]} A56 56 0 0 1 ${Math.round((B[0] - (adj / hip) * 56) * 10) / 10} ${Math.round((B[1] - (op / hip) * 56) * 10) / 10}`,
    home: homeC.map(([x, y]) => [Math.round(x - CW / 2), Math.round(y - CH / 2)] as Ponto),
  }
}

/** O desenho do momento 2: os lados `lado` e `lado` com 30°, a altura e o triângulo pequeno. */
function figura2() {
  const B2: Ponto = [A2[0] + LADO_PX, A2[1]]
  const C2: Ponto = [A2[0] + LADO_PX * COS30, A2[1] - LADO_PX * 0.5]
  const H2: Ponto = [C2[0], A2[1]]
  return {
    B2,
    C2,
    tri: P(A2, B2, C2),
    peq: P(A2, H2, C2),
    alt: `M${C2[0].toFixed(1)} ${C2[1].toFixed(1)} V${H2[1]}`,
    reto: `M${(H2[0] - 16).toFixed(1)} ${H2[1]} V${H2[1] - 16} H${H2[0].toFixed(1)}`,
    arco: `M${A2[0] + 62} ${A2[1]} A62 62 0 0 0 ${(A2[0] + 62 * COS30).toFixed(1)} ${A2[1] - 31}`,
  }
}
const F2 = figura2()

export function VisTrigonometriaGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_vis_trigonometria'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const t = visTrig(config)
  const maximos = visTrigMaximos(config)
  const certos = visTrigCertos(config)
  const passou = disabled && play.registro[maximos.length - 1] != null
  const acertou = acertouQ1(marks, play, passou)
  const [sel, setSel] = useState<number | null>(null)
  const [treme, tremer] = useX2Treme()
  const ok = (i: number) => acertou || confirmadaN1(play.registro, i, marks)
  const num = acertou && m1 ? 0 : play.num
  const den = acertou && m1 ? VIS_TRIG_HIPOTENUSA : play.den
  const fracao = num !== null && den !== null
  const hipOk = m1 && ok(0)
  const montando = m1 && hipOk && !fracao && !parado && !acertou

  const primeira = parado || acertou ? null : abertaQ1(play.registro, maximos.length, marks)
  const aberta = m1 && primeira !== null && primeira > 0 && !fracao ? null : primeira
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceN1(alvo), numero, maximos.length),
      }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, maximos[aberta ?? 0] ?? 2)

  const fig = figura1(t.op || 1, t.adj || 1, t.hip || 1)

  function coloca(id: number, lugar: Lugar) {
    if (!montando) return
    setSel(null)
    if (play[lugar] !== null) return onSay(visTrigFala.cheio)
    if (!visTrigCabe(id, lugar)) {
      tremer(`slot-${lugar}`)
      return onSay(visTrigFala.recusa(config, id, lugar))
    }
    const novo = lugar === 'num' ? { ...play, num: id } : { ...play, den: id }
    if (novo.num !== null && novo.den !== null) return decide(novo)
    onPlay(novo)
    onSay(visTrigFala.pos(config, lugar))
  }
  function tocaEtiqueta(id: number) {
    if (parado || acertou || !m1) return
    if (!hipOk) return onSay(visTrigFala.antes)
    if (!montando) return
    setSel(id)
    onSay(visTrigFala.escolheu)
  }
  function tocaLugar(lugar: Lugar) {
    if (parado || acertou || !m1) return
    if (!hipOk) return onSay(visTrigFala.antes)
    if (!montando) return
    if (sel === null) return onSay(visTrigFala.semEtiqueta(lugar))
    coloca(sel, lugar)
  }
  /** Em que lugar da fração a etiqueta cai se for solta agora: o mais perto. */
  function alvoDe(item: string, dx: number, dy: number): Lugar | null {
    const [hx, hy] = fig.home[Number(item.replace('etq-', ''))] ?? [0, 0]
    const longe = (l: Lugar) =>
      Math.hypot(hx + dx + CW / 2 - (SLOT[l][0] + 50), hy + dy + CH / 2 - (SLOT[l][1] + 35))
    const [lugar] = [...LUGARES].sort((a, b) => longe(a) - longe(b))
    return lugar && longe(lugar) < 80 ? lugar : null
  }
  const arrasto = useX2Arrasto((item, dx, dy) => {
    const lugar = alvoDe(item, dx, dy)
    if (lugar) coloca(Number(item.replace('etq-', '')), lugar)
    else setSel(null)
  })
  const aceso = arrasto.previa(alvoDe)

  const passo = m1 ? (acertou ? 3 : !hipOk ? 0 : !fracao ? 1 : 2) : acertou ? 2 : !ok(0) ? 0 : 1
  const valor = (i: number) => (acertou ? certos[i] : play.registro[i])
  const nomes = [`cateto ${t.op}`, `cateto ${t.adj}`, 'hipotenusa']
  const lados = [t.op, t.adj, t.hip]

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
      {m1 ? (
        <>
          <svg
            aria-hidden="true"
            width={1152}
            height={552}
            viewBox="0 0 1152 552"
            style={{ ...em(0, 0), pointerEvents: 'none', zIndex: 4 }}
          >
            <path
              d={fig.tri}
              fill="#ffffff"
              stroke={COR.tinta}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            <path
              d={fig.hip}
              stroke={hipOk ? tema.main : COR.tinta}
              strokeWidth={7}
              strokeLinecap="round"
            />
            <path d={fig.reto} stroke={COR.tinta} strokeWidth={2.5} fill="none" />
            <path d={fig.arco} stroke={tema.main} strokeWidth={4} fill="none" />
            <text
              x={fig.B[0] - 84}
              y={fig.B[1] - 12}
              fontFamily="Baloo 2, sans-serif"
              fontWeight={800}
              fontSize={32}
              fill={tema.main}
            >
              θ
            </text>
          </svg>

          {/* O registro da hipotenusa */}
          <RotuloN1 left={RX} top={76} cor={tema.deep}>
            Registro
          </RotuloN1>
          <TextoN1 left={RX} top={100} tamanho={28} cor={COR.tinta}>
            {`${t.op} × ${t.op} + ${t.adj} × ${t.adj}`}
          </TextoN1>
          <TextoN1 left={RX} top={136} tamanho={28} cor={COR.tinta}>
            {`= ${t.op * t.op} + ${t.adj * t.adj} = ${t.soma}`}
          </TextoN1>
          <LinhaQ1
            teclado={teclado}
            tema={tema}
            left={RX}
            top={180}
            texto="hipotenusa ="
            tamanho={28}
            cor={COR.tinta}
            indice={0}
            caixas={2}
            max={maximos[0] ?? 2}
            valor={valor(0)}
            errada={marks.has('lacuna-0')}
            certa={ok(0)}
            disabled={parado || aberta !== 0}
            rotulo="A hipotenusa"
          />

          {/* sen θ = ☐/☐ */}
          <TextoN1 left={RX} top={312} tamanho={34} cor={corQ1(passo >= 1)}>
            sen θ =
          </TextoN1>
          <span
            aria-hidden="true"
            style={{
              ...em(616, 326, 120, 5),
              borderRadius: 3,
              background: corQ1(passo >= 1),
              zIndex: 6,
            }}
          />
          {LUGARES.map((lugar) => {
            const id = lugar === 'num' ? num : den
            const cheio = id !== null
            const quer = montando && !cheio && sel !== null
            const tremendo = treme === `slot-${lugar}`
            const [left, top] = SLOT[lugar]
            return (
              <button
                key={lugar}
                type="button"
                data-fg-alvo={aceso === lugar ? '' : undefined}
                aria-label={`${lugar === 'num' ? 'Em cima da fração' : 'Embaixo da fração'}, ${cheio ? lados[id] : 'vazio'}`}
                disabled={parado}
                onClick={() => tocaLugar(lugar)}
                className={cn('border-0 p-0', tremendo && 'fg-wrong')}
                style={{
                  ...BALOO,
                  ...em(left, top, 100, 70),
                  borderRadius: 18,
                  fontSize: 40,
                  color: COR.tinta,
                  background: tremendo
                    ? COR.vermelhoClaro
                    : cheio
                      ? COR.verdeClaro
                      : quer
                        ? COR.amareloClaro
                        : '#ffffff',
                  boxShadow: tremendo
                    ? `0 0 0 4px ${COR.vermelho}`
                    : cheio
                      ? `0 0 0 3px ${COR.verde}`
                      : quer
                        ? `0 0 0 4px ${COR.amarelo}`
                        : montando
                          ? `0 0 0 3px ${tema.main}`
                          : `0 0 0 3px ${tema.edge}`,
                  cursor: parado ? 'default' : 'pointer',
                  zIndex: 7,
                }}
              >
                {cheio ? String(lados[id]) : ''}
              </button>
            )
          })}
          {fracao ? (
            <>
              <TextoN1 left={748} top={308} tamanho={36} cor={COR.tinta}>
                =
              </TextoN1>
              <LacunaN1
                teclado={teclado}
                alvo="lacuna-1"
                caixas={String(t.sn).length}
                max={maximos[1] ?? 1}
                valor={valor(1)}
                errada={marks.has('lacuna-1')}
                certa={ok(1)}
                tema={tema}
                left={780}
                top={260}
                largura={50}
                altura={58}
                tamanho={38}
                disabled={parado || aberta !== 1}
                rotulo="Em cima, simplificado"
              />
              <span
                aria-hidden="true"
                style={{
                  ...em(774, 326, 62, 5),
                  borderRadius: 3,
                  background: COR.tinta,
                  zIndex: 6,
                }}
              />
              {ok(1) ? (
                <LacunaN1
                  teclado={teclado}
                  alvo="lacuna-2"
                  caixas={String(t.sd).length}
                  max={maximos[2] ?? 1}
                  valor={valor(2)}
                  errada={marks.has('lacuna-2')}
                  certa={ok(2)}
                  tema={tema}
                  left={780}
                  top={340}
                  largura={50}
                  altura={58}
                  tamanho={38}
                  disabled={parado || aberta !== 2}
                  rotulo="Embaixo, simplificado"
                />
              ) : null}
            </>
          ) : null}

          {/* As etiquetas dos lados (arrastar ou tocar e tocar) */}
          {[0, 1, 2].map((id) => {
            const [hx, hy] = fig.home[id] ?? [0, 0]
            const arrastando = arrasto.arrasto?.item === `etq-${id}`
            const escolhida = sel === id
            const bind = arrasto.bind(`etq-${id}`, !montando)
            return (
              <button
                key={nomes[id]}
                type="button"
                aria-label={`Etiqueta do lado: ${nomes[id]}`}
                aria-pressed={escolhida}
                disabled={parado}
                onPointerDown={bind.onPointerDown}
                onPointerMove={bind.onPointerMove}
                onPointerUp={bind.onPointerUp}
                onPointerCancel={bind.onPointerCancel}
                onClick={arrasto.toque(() => tocaEtiqueta(id))}
                className="border-0 p-0"
                style={{
                  ...BALOO,
                  ...em(
                    hx + (arrastando ? (arrasto.arrasto?.dx ?? 0) : 0),
                    hy + (arrastando ? (arrasto.arrasto?.dy ?? 0) : 0),
                    CW,
                    CH,
                  ),
                  borderRadius: 16,
                  fontSize: 32,
                  color: id === VIS_TRIG_HIPOTENUSA ? tema.deep : COR.tinta,
                  background: escolhida ? COR.amareloClaro : '#ffffff',
                  boxShadow: escolhida
                    ? `0 0 0 5px ${COR.tinta}, 0 6px 0 5px ${COR.tinta}`
                    : montando
                      ? `0 0 0 3px ${tema.main}, 0 6px 0 3px ${tema.step}`
                      : `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
                  cursor: parado ? 'default' : 'grab',
                  touchAction: 'none',
                  transform: arrastando ? 'scale(1.08) rotate(-4deg)' : undefined,
                  zIndex: arrastando ? 50 : 20,
                }}
              >
                {id === VIS_TRIG_HIPOTENUSA && !hipOk ? '?' : String(lados[id])}
              </button>
            )
          })}
          <span role="status" className="sr-only">
            {`Triângulo retângulo de catetos ${t.op} e ${t.adj}; θ fica de frente para o ${t.op}. ${
              fracao ? `sen θ = ${t.op}/${t.hip}.` : ''
            }`}
          </span>
        </>
      ) : (
        <>
          <svg
            aria-hidden="true"
            width={1152}
            height={552}
            viewBox="0 0 1152 552"
            style={{ ...em(0, 0), pointerEvents: 'none', zIndex: 4 }}
          >
            <path
              d={F2.tri}
              fill={acertou || ok(1) ? tema.light : '#ffffff'}
              stroke={COR.tinta}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            <path d={F2.peq} fill={tema.bg} stroke="none" />
            <path
              d={F2.tri}
              fill="none"
              stroke={COR.tinta}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            <path
              d={F2.alt}
              stroke={tema.main}
              strokeWidth={5}
              strokeDasharray="10 7"
              strokeLinecap="round"
            />
            <path d={F2.reto} stroke={COR.tinta} strokeWidth={2.5} fill="none" />
            <path d={F2.arco} stroke={tema.main} strokeWidth={4} fill="none" />
            <g fontFamily="Baloo 2, sans-serif" fontWeight={800}>
              <text x={A2[0] + 74} y={A2[1] - 10} fontSize={24} fill={tema.main}>
                30°
              </text>
              <text
                x={(A2[0] + F2.B2[0]) / 2}
                y={A2[1] + 38}
                textAnchor="middle"
                fontSize={32}
                fill={COR.tinta}
              >
                {t.lado}
              </text>
              <text
                x={Math.round((A2[0] + F2.C2[0]) / 2 - 18)}
                y={Math.round((A2[1] + F2.C2[1]) / 2 - 22)}
                textAnchor="middle"
                fontSize={32}
                fill={COR.tinta}
              >
                {t.lado}
              </text>
              <text
                x={Math.round(F2.C2[0] - 40)}
                y={A2[1] - 74}
                textAnchor="middle"
                fontSize={17}
                fill={tema.deep}
              >
                altura
              </text>
              <text
                x={Math.round(F2.C2[0] - 40)}
                y={A2[1] - 36}
                textAnchor="middle"
                fontSize={38}
                fill={tema.deep}
              >
                {ok(0) ? String(t.alt) : '?'}
              </text>
            </g>
          </svg>
          <div
            className="flex flex-col"
            style={{
              ...em(28, 80),
              padding: '10px 18px',
              borderRadius: 18,
              background: '#ffffff',
              boxShadow: `0 0 0 3px ${tema.edge}`,
              zIndex: 6,
            }}
          >
            <span
              style={{
                ...NUNITO,
                fontSize: 15,
                color: tema.deep,
                letterSpacing: '.04em',
                textTransform: 'uppercase',
              }}
            >
              Consulta
            </span>
            <span style={{ ...BALOO, fontSize: 30, lineHeight: 1.1, color: COR.tinta }}>
              sen 30° = 1/2
            </span>
          </div>
          <span
            style={{
              ...BALOO,
              ...em(RX, 78, 340),
              fontSize: 26,
              lineHeight: 1.15,
              color: tema.deep,
              zIndex: 6,
            }}
          >
            {`Lados ${t.lado} e ${t.lado}, com 30° entre eles. Qual é a área?`}
          </span>
          <LinhaQ1
            teclado={teclado}
            tema={tema}
            left={RX}
            top={198}
            texto="altura ="
            tamanho={30}
            cor={COR.tinta}
            indice={0}
            caixas={String(t.alt).length}
            max={maximos[0] ?? 2}
            valor={valor(0)}
            errada={marks.has('lacuna-0')}
            certa={ok(0)}
            disabled={parado || aberta !== 0}
            rotulo="A altura"
          />
          <LinhaQ1
            teclado={teclado}
            tema={tema}
            left={RX}
            top={288}
            texto="área ="
            tamanho={30}
            cor={corQ1(ok(0))}
            indice={1}
            caixas={String(t.area).length}
            max={maximos[1] ?? 2}
            valor={valor(1)}
            errada={marks.has('lacuna-1')}
            certa={ok(1)}
            disabled={parado || aberta !== 1}
            rotulo="A área"
          />
          <span role="status" className="sr-only">
            {`Triângulo de lados ${t.lado} e ${t.lado} com 30° entre eles. Altura ${ok(0) ? t.alt : 'ainda sem número'}.`}
          </span>
        </>
      )}
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={856}
        top={210}
        escala={0.9}
      />
    </QuadroAula>
  )
}
