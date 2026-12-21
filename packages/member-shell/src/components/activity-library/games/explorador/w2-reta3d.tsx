'use client'

import {
  VIS_RETA_COEF,
  VIS_RETA_TMAX,
  visRetaCertos,
  visRetaFala,
  visRetaMaximos,
  visRetaT,
} from '@sistemazero/core/activity-games/explorador/w2'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import {
  confirmadaN1,
  indiceN1,
  LacunaN1,
  N1_PULA,
  N1Estilos,
  RotuloN1,
  TecladoN1,
  TextoN1,
  useLacunaN1,
} from './n1-comum'
import { abertaQ1, acertouQ1, corQ1, LinhaQ1 } from './q1-comum'
import type { ExploradorGameProps } from './tipos'
import { useX2Arrasto } from './x2-comum'

/**
 * Visionário · Aula 25 · A reta fura o plano (protótipo `V25-Reta3D`). A vista em perspectiva com
 * os eixos x, y, z, o plano x + y + z = 36 (o triângulo dos cortes) e a reta t · (1, 2, 3), com
 * uma marca em cada t inteiro; o ponto P começa em t = 0. Momento 1: o registro
 * “t + 2t + 3t = 36”, “☐ t = 36” e “t = ☐☐”; depois o controle de t (os botões − e + de 80 px,
 * só toque) ou arrastar P pela reta leva P até o plano, e o mostrador soma x + y + z. Momento 2:
 * o plano x + y + z = 24, só “t = ☐☐” e a conferência no desenho. As coordenadas são as do
 * quadro (as do protótipo menos 24 e 112).
 */

type Ponto = readonly [number, number]
// A perspectiva: a origem e o passo de cada eixo (8 px por unidade; x vai para baixo à esquerda).
const O: Ponto = [226, 388]
const EX: Ponto = [-4.4, 3.2]
const EY: Ponto = [8, 0]
const EZ: Ponto = [0, -8]
const PW = 60
const RX = 596

const pr = (x: number, y: number, z: number): Ponto => [
  O[0] + x * EX[0] + y * EY[0] + z * EZ[0],
  O[1] + x * EX[1] + y * EY[1] + z * EZ[1],
]
const f1 = (n: number) => n.toFixed(1)
const seg = (a: Ponto, b: Ponto) => `M${f1(a[0])} ${f1(a[1])} L${f1(b[0])} ${f1(b[1])}`
/** P na reta, no parâmetro t. */
const ponto = (t: number) => pr(t, 2 * t, 3 * t)
/** O t inteiro mais perto do ponto (x, y) do quadro, entre 0 e o fim do desenho. */
function tPerto(x: number, y: number) {
  const L = pr(1, 2, 3)
  const lx = L[0] - O[0]
  const ly = L[1] - O[1]
  const t = Math.round(((x - O[0]) * lx + (y - O[1]) * ly) / (lx * lx + ly * ly))
  return Math.max(0, Math.min(VIS_RETA_TMAX, t))
}

const EIXOS = [seg(O, pr(42, 0, 0)), seg(O, pr(0, 42, 0)), seg(O, pr(0, 0, 38))]
const ROTULOS_EIXOS: readonly (readonly [string, Ponto])[] = [
  ['x', [pr(42, 0, 0)[0] - 16, pr(42, 0, 0)[1] + 4]],
  ['y', [pr(0, 43, 0)[0] + 14, pr(0, 43, 0)[1] + 9]],
  ['z', [pr(0, 0, 38)[0] - 18, pr(0, 0, 38)[1] + 8]],
]
const LINHA = seg(pr(0, 0, 0), ponto(VIS_RETA_TMAX))
const MARCAS = Array.from({ length: VIS_RETA_TMAX }, (_, i) => ponto(i + 1))

export function VisReta3dGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_vis_reta3d'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const d = config.total
  const tPlano = visRetaT(config)
  const maximos = visRetaMaximos(config)
  const certos = visRetaCertos(config)
  const ultima = maximos.length - 1
  const passou = disabled && VIS_RETA_COEF * play.t === d
  const acertou = acertouQ1(marks, play, passou)
  const ok = (i: number) => acertou || confirmadaN1(play.registro, i, marks)
  const resolvido = ok(ultima)
  const ctrl = resolvido && !parado && !acertou

  const aberta = parado || acertou ? null : abertaQ1(play.registro, maximos.length, marks)
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceN1(alvo), numero, maximos.length),
      }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, maximos[aberta ?? 0] ?? 2)

  /** P vai para `nt`: no plano decide; fora dele, o mostrador e o Zappy guiam. */
  function vai(nt: number) {
    if (!ctrl) return
    if (VIS_RETA_COEF * nt === d) return decide({ ...play, t: nt })
    if (nt !== play.t) onPlay({ ...play, t: nt })
    onSay(visRetaFala.chega(config, nt))
  }
  function mexe(k: number) {
    if (!ctrl) return
    const nt = play.t + k
    if (nt < 0 || nt > VIS_RETA_TMAX) return onSay(visRetaFala.limite)
    vai(nt)
  }
  const arrasto = useX2Arrasto((_item, dx, dy) => {
    const [x, y] = ponto(play.t)
    vai(tPerto(x + dx, y + dy))
  })
  // Enquanto arrasta, P acompanha o dedo pela reta (no t inteiro mais perto).
  const tVisto = (() => {
    if (acertou) return tPlano
    const a = arrasto.arrasto
    if (!a || !ctrl) return play.t
    const [x, y] = ponto(play.t)
    return tPerto(x + a.dx, y + a.dy)
  })()
  const no = VIS_RETA_COEF * tVisto === d
  const [px, py] = ponto(tVisto)
  const [fx, fy] = pr(tVisto, 2 * tVisto, 0)
  const [gx, gy] = pr(tVisto, 0, 0)
  const [hx, hy] = pr(0, 2 * tVisto, 0)
  const sombra =
    tVisto === 0
      ? 'M0 0'
      : `M${f1(px)} ${f1(py)} L${f1(fx)} ${f1(fy)} M${f1(gx)} ${f1(gy)} L${f1(fx)} ${f1(fy)} L${f1(hx)} ${f1(hy)}`
  const cortes = [pr(d, 0, 0), pr(0, d, 0), pr(0, 0, d)] as const
  const corP = no ? COR.verde : tema.main
  const bind = arrasto.bind('p', !ctrl)

  const passo = m1 ? (acertou ? 3 : !ok(0) ? 0 : !ok(1) ? 1 : 2) : acertou ? 2 : !ok(0) ? 0 : 1
  const valor = (i: number) => (acertou ? certos[i] : play.registro[i])
  const soma =
    tVisto === 0 ? '0' : `${tVisto} + ${2 * tVisto} + ${3 * tVisto} = ${VIS_RETA_COEF * tVisto}`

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
      <svg
        aria-hidden="true"
        width={1152}
        height={552}
        viewBox="0 0 1152 552"
        style={{ ...em(0, 0), pointerEvents: 'none', zIndex: 4 }}
      >
        <g fontFamily="Baloo 2, sans-serif" fontWeight={800}>
          {EIXOS.map((e) => (
            <path key={e} d={e} stroke="#46536e" strokeWidth={3} strokeLinecap="round" />
          ))}
          {ROTULOS_EIXOS.map(([n, [x, y]]) => (
            <text
              key={n}
              x={Math.round(x)}
              y={Math.round(y)}
              textAnchor="middle"
              fontSize={26}
              fill="#46536e"
            >
              {n}
            </text>
          ))}
          <path
            d={`M${cortes.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(' L')} Z`}
            fill={no ? COR.verde : tema.main}
            fillOpacity={0.22}
            stroke={tema.main}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          {(
            [
              [cortes[0], 20, 4],
              [cortes[1], 0, 26],
              [cortes[2], 22, 6],
            ] as const
          ).map(([[x, y], dx, dy]) => (
            <text
              key={`${dx}-${dy}`}
              x={Math.round(x + dx)}
              y={Math.round(y + dy)}
              textAnchor="middle"
              fontSize={18}
              fill={tema.deep}
            >
              {d}
            </text>
          ))}
          <path d={LINHA} stroke={tema.deep} strokeWidth={4} strokeLinecap="round" />
          {MARCAS.map(([x, y]) => (
            <circle
              key={`${x}-${y}`}
              cx={f1(x)}
              cy={f1(y)}
              r={4}
              fill="#ffffff"
              stroke={tema.deep}
              strokeWidth={2}
            />
          ))}
          <path d={sombra} stroke={tema.main} strokeWidth={2.5} strokeDasharray="6 6" fill="none" />
          <text
            x={O[0] - 20}
            y={O[1] - 10}
            textAnchor="middle"
            fontSize={22}
            fill="#46536e"
            stroke={tema.board}
            strokeWidth={5}
            paintOrder="stroke"
          >
            O
          </text>
        </g>
      </svg>

      {/* O ponto P (arrastar pela reta, depois do registro) */}
      <button
        type="button"
        aria-label={`Ponto P, t = ${tVisto}`}
        disabled={parado}
        onPointerDown={bind.onPointerDown}
        onPointerMove={bind.onPointerMove}
        onPointerUp={bind.onPointerUp}
        onPointerCancel={bind.onPointerCancel}
        onClick={arrasto.toque(() => {
          if (!parado && !acertou) onSay(visRetaFala.toque(ctrl))
        })}
        className="grid place-items-center border-0 bg-transparent p-0"
        style={{
          ...em(px - PW / 2, py - PW / 2, PW, PW),
          borderRadius: '50%',
          cursor: ctrl ? 'grab' : 'default',
          touchAction: 'none',
          zIndex: 20,
        }}
      >
        <span
          className="n1-anima"
          style={{
            width: 30,
            height: 30,
            borderRadius: '50%',
            background: corP,
            boxShadow: `0 0 0 4px #ffffff, 0 0 0 7px ${corP}`,
            animation: no ? N1_PULA : undefined,
          }}
        />
        <span style={{ ...BALOO, ...em(50, -6), fontSize: 26, color: corP }}>P</span>
      </button>

      {/* A reta e o plano */}
      <div className="flex flex-col" style={{ ...em(RX, 74), gap: 2, zIndex: 6 }}>
        <span style={{ ...BALOO, fontSize: 26, lineHeight: '34px', color: COR.tinta }}>
          <span style={{ color: tema.deep }}>Reta:</span> (x, y, z) = t · (1, 2, 3)
        </span>
        <span style={{ ...BALOO, fontSize: 26, lineHeight: '34px', color: COR.tinta }}>
          <span style={{ color: tema.deep }}>Plano:</span> {`x + y + z = ${d}`}
        </span>
      </div>

      {/* O registro */}
      <RotuloN1 left={RX} top={156} cor={tema.deep}>
        Registro
      </RotuloN1>
      {m1 ? (
        <>
          <TextoN1 left={RX} top={180} tamanho={30} cor={COR.tinta}>
            {`t + 2t + 3t = ${d}`}
          </TextoN1>
          <LacunaN1
            teclado={teclado}
            alvo="lacuna-0"
            caixas={1}
            max={maximos[0] ?? 1}
            valor={valor(0)}
            errada={marks.has('lacuna-0')}
            certa={ok(0)}
            tema={tema}
            left={RX}
            top={228}
            largura={50}
            altura={58}
            tamanho={38}
            disabled={parado || aberta !== 0}
            rotulo="Quantos t ao todo"
          />
          <TextoN1 left={RX + 60} top={228} tamanho={30} cor={COR.tinta} altura={58}>
            {`t = ${d}`}
          </TextoN1>
          <LinhaQ1
            teclado={teclado}
            tema={tema}
            left={RX}
            top={300}
            texto="t ="
            tamanho={30}
            cor={corQ1(ok(0))}
            indice={1}
            caixas={ok(1) ? String(tPlano).length : 2}
            max={maximos[1] ?? 2}
            valor={valor(1)}
            errada={marks.has('lacuna-1')}
            certa={ok(1)}
            disabled={parado || aberta !== 1}
            rotulo="O t"
          />
        </>
      ) : (
        <LinhaQ1
          teclado={teclado}
          tema={tema}
          left={RX}
          top={184}
          texto="t ="
          tamanho={30}
          cor={COR.tinta}
          indice={0}
          caixas={ok(0) ? String(tPlano).length : 2}
          max={maximos[0] ?? 2}
          valor={valor(0)}
          errada={marks.has('lacuna-0')}
          certa={ok(0)}
          disabled={parado || aberta !== 0}
          rotulo="O t"
        />
      )}

      {/* O controle de t: só toque */}
      {ctrl ? (
        <div
          role="group"
          aria-label="Controle de t"
          className="flex flex-col items-center"
          style={{
            ...em(842, 188, 300),
            boxSizing: 'border-box',
            padding: 12,
            gap: 8,
            borderRadius: 26,
            background: '#ffffff',
            boxShadow: `0 0 0 3px ${tema.edge}`,
            zIndex: 30,
          }}
        >
          <span style={{ ...NUNITO, fontSize: 17, color: tema.deep }}>Mova P pela reta</span>
          <div className="flex items-center" style={{ gap: 10 }}>
            <button
              type="button"
              aria-label="Diminuir t"
              onClick={() => mexe(-1)}
              className="grid place-items-center border-0 p-0 active:translate-y-1"
              style={{
                width: 80,
                height: 80,
                borderRadius: 22,
                background: '#ffffff',
                boxShadow: `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
                cursor: 'pointer',
              }}
            >
              <svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h14" stroke={tema.deep} strokeWidth="3.4" strokeLinecap="round" />
              </svg>
            </button>
            <span
              aria-live="polite"
              style={{
                ...BALOO,
                width: 96,
                textAlign: 'center',
                fontSize: 40,
                color: COR.tinta,
              }}
            >
              {`t = ${tVisto}`}
            </span>
            <button
              type="button"
              aria-label="Aumentar t"
              onClick={() => mexe(1)}
              className="grid place-items-center border-0 p-0 active:translate-y-1"
              style={{
                width: 80,
                height: 80,
                borderRadius: 22,
                background: tema.main,
                boxShadow: `0 6px 0 ${tema.step}`,
                cursor: 'pointer',
              }}
            >
              <svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M5 12h14M12 5v14"
                  stroke="#ffffff"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
          <span style={{ ...NUNITO, fontSize: 15, fontWeight: 800, color: '#5b6880' }}>
            ou arraste P
          </span>
        </div>
      ) : null}

      {/* O mostrador */}
      <div
        role="status"
        aria-label="Mostrador de P"
        className="flex items-center justify-between"
        style={{
          ...em(RX, 474, 540, 62),
          boxSizing: 'border-box',
          padding: '0 18px',
          borderRadius: 20,
          background: no ? COR.verdeClaro : '#ffffff',
          boxShadow: no ? `0 0 0 3px ${COR.verde}` : `0 0 0 3px ${tema.edge}`,
          zIndex: 6,
        }}
      >
        <span style={{ ...BALOO, fontSize: 26, color: COR.tinta }}>
          {`P = (${tVisto}, ${2 * tVisto}, ${3 * tVisto})`}
        </span>
        <span style={{ ...BALOO, fontSize: 26, color: no ? COR.verdeEscuro : COR.tinta }}>
          {`x + y + z = ${soma}`}
        </span>
      </div>
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={856}
        top={188}
        escala={0.88}
      />
    </QuadroAula>
  )
}
