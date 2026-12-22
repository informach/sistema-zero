'use client'

import {
  arqPitagoras,
  arqPitagorasFala,
  arqPitagorasMaximos,
} from '@sistemazero/core/activity-games/explorador/q1'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import {
  confirmadaN1,
  indiceN1,
  N1_PULA,
  N1Estilos,
  RotuloN1,
  TecladoN1,
  TextoN1,
  useLacunaN1,
} from './n1-comum'
import { abertaQ1, acertouQ1, corQ1, LinhaQ1 } from './q1-comum'
import type { ExploradorGameProps } from './tipos'
import { useX2Treme } from './x2-comum'

/**
 * Arquiteto · Aula 16 · Os quadrados dos lados (protótipo `A16-Pitagoras`). O retângulo com a
 * diagonal; o triângulo de baixo é a metade dele, com o ângulo reto marcado. Tocar a hipotenusa
 * (a diagonal) tira a outra metade e mostra os quadrados sobre os lados (diagonal², lado² e “?”);
 * os catetos a tela recusa. Momento 1: “676 − 100 = ☐☐☐” (o 576 vai para o quadrado do outro lado)
 * e “lado = ☐☐”. Momento 2: “outro lado = ☐☐” direto. O desenho é o mesmo nos dois momentos (as
 * medidas do momento 2 são o dobro).
 */

// O desenho (7,5 px por unidade de 10-24-26; coordenadas do quadro).
const U = 7.5
const AX = 111
const AY = 333
const B = [AX + 24 * U, AY] as const
const C = [AX, AY - 10 * U] as const
const D = [B[0], C[1]] as const
const N = [10 * U, -24 * U] as const
const RX = 428

type Ponto = readonly [number, number]
const P = (...pts: readonly Ponto[]) => `M${pts.map(([x, y]) => `${x} ${y}`).join(' L')} Z`
const QC = P(C, [C[0] - 10 * U, C[1]], [AX - 10 * U, AY], [AX, AY])
const QB = P([AX, AY], B, [B[0], B[1] + 24 * U], [AX, AY + 24 * U])
const QH = P(B, C, [C[0] + N[0], C[1] + N[1]], [B[0] + N[0], B[1] + N[1]])
const TRI = P([AX, AY], B, C)
const METADE = P(B, D, C)
const RETO = `M${AX + 14} ${AY} V${AY - 14} H${AX}`
const cQC: Ponto = [AX - 5 * U, AY - 5 * U]
const cQB: Ponto = [AX + 12 * U, AY + 12 * U]
const mBC: Ponto = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2]
const cQH: Ponto = [mBC[0] + N[0] / 2, mBC[1] + N[1] / 2]
/** As etiquetas tocáveis dos lados (antes dos quadrados), por fora do triângulo. */
const CHIPS: readonly Ponto[] = [
  [AX - 36, (AY + C[1]) / 2],
  [(AX + B[0]) / 2, AY + 36],
  [Math.round(mBC[0] + 0.385 * 34), Math.round(mBC[1] - 0.923 * 34)],
]
/** Os rótulos dos lados depois dos quadrados. */
const TAGS: readonly Ponto[] = [
  [AX + 18, (AY + C[1]) / 2 + 6],
  [(AX + B[0]) / 2, AY + 20],
  [mBC[0] + 0.385 * 26, mBC[1] - 0.923 * 26],
]
const centro = ([x, y]: Ponto, w: number, h: number) => em(x - w / 2, y - h / 2, w, h)

export function ArqPitagorasGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_arq_pitagoras'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const { lado: a, diagonal: H } = config
  const { hipotenusa2, lado2, quadrado: q, outro: b } = arqPitagoras(config)
  const maximos = arqPitagorasMaximos(config)
  const certos = m1 ? [q, b] : [b]
  const passou = disabled && play.registro[maximos.length - 1] != null
  const acertou = acertouQ1(marks, play, passou)
  const hip = acertou || play.hipotenusa
  const [treme, tremer] = useX2Treme()
  const ok = (i: number) => acertou || confirmadaN1(play.registro, i, marks)

  const aberta = parado || acertou || !hip ? null : abertaQ1(play.registro, maximos.length, marks)
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceN1(alvo), numero, maximos.length),
      }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, maximos[aberta ?? 0] ?? 2)

  function tocaLado(i: number) {
    if (parado || acertou || hip) return
    if (i !== 2) {
      tremer(`lado-${i}`)
      return onSay(arqPitagorasFala.cateto)
    }
    decide({ ...play, hipotenusa: true })
  }

  const temQ = ok(0)
  const temLado = m1 ? ok(1) : ok(0)
  const nomes = [`lado ${a}`, 'outro lado', `diagonal ${H}`]
  const textos = [String(a), '?', String(H)]
  const passo = acertou ? 3 : !hip ? 0 : m1 && !ok(0) ? 1 : m1 ? 2 : 1
  const valor = (i: number) => (acertou ? certos[i] : play.registro[i])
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
        {!hip ? (
          <path
            d={METADE}
            fill="#ffffff"
            stroke={tema.main}
            strokeWidth={3}
            strokeDasharray="8 6"
            strokeLinejoin="round"
          />
        ) : (
          <g
            className="n1-anima"
            style={{ animation: N1_PULA, transformOrigin: `${AX + 90}px ${AY}px` }}
          >
            <path
              d={QH}
              fill={tema.light}
              fillOpacity={0.85}
              stroke={tema.main}
              strokeWidth={3}
              strokeLinejoin="round"
            />
            <path d={QC} fill="#fff3c4" stroke="#e8a317" strokeWidth={3} strokeLinejoin="round" />
            <path
              d={QB}
              fill={temQ ? COR.verdeClaro : '#ffffff'}
              stroke={temQ ? COR.verde : tema.main}
              strokeWidth={3}
              strokeDasharray={temQ ? undefined : '10 7'}
              strokeLinejoin="round"
            />
          </g>
        )}
        <path d={TRI} fill="#ffffff" stroke={COR.tinta} strokeWidth={4} strokeLinejoin="round" />
        <path
          d={`M${B[0]} ${B[1]} L${C[0]} ${C[1]}`}
          stroke={hip ? tema.main : COR.tinta}
          strokeWidth={7}
          strokeLinecap="round"
        />
        <path d={RETO} stroke={COR.tinta} strokeWidth={2.5} fill="none" />
      </svg>
      {hip ? (
        <>
          <Area ponto={cQH} w={120} h={44} tamanho={36} cor={tema.deep}>
            {String(hipotenusa2)}
          </Area>
          <Area ponto={cQC} w={74} h={36} tamanho={26} cor="#8a5a00">
            {String(lado2)}
          </Area>
          <Area
            ponto={[cQB[0], cQB[1] + 10]}
            w={150}
            h={50}
            tamanho={42}
            cor={COR.tinta}
            anima={temQ}
          >
            {temQ ? String(q) : '?'}
          </Area>
          <Area ponto={TAGS[0] as Ponto} w={40} h={26} tamanho={20} cor={COR.tinta}>
            {String(a)}
          </Area>
          <Area ponto={TAGS[1] as Ponto} w={50} h={26} tamanho={20} cor={COR.tinta}>
            {temLado ? String(b) : '?'}
          </Area>
          <Area ponto={TAGS[2] as Ponto} w={44} h={26} tamanho={20} cor={tema.deep}>
            {String(H)}
          </Area>
        </>
      ) : (
        [0, 1, 2].map((i) => {
          const [x, y] = CHIPS[i] as Ponto
          const errado = treme === `lado-${i}`
          return (
            <button
              key={nomes[i]}
              type="button"
              aria-label={`Lado: ${nomes[i]}`}
              disabled={parado}
              onClick={() => tocaLado(i)}
              className={cn('border-0 p-0 active:translate-y-1', errado && 'fg-wrong')}
              style={{
                ...BALOO,
                ...em(x - 33, y - 29, 66, 58),
                borderRadius: 16,
                fontSize: 30,
                color: COR.tinta,
                background: errado ? COR.vermelhoClaro : '#ffffff',
                boxShadow: errado
                  ? `0 0 0 4px ${COR.vermelho}`
                  : `0 0 0 3px ${tema.edge}, 0 5px 0 3px ${tema.edge}`,
                cursor: parado ? 'default' : 'pointer',
                zIndex: 8,
              }}
            >
              {textos[i]}
            </button>
          )
        })
      )}

      {/* O enunciado em miniatura */}
      <div className="flex items-center" style={{ ...em(RX, 76), gap: 14, zIndex: 6 }}>
        <svg width="160" height="80" viewBox="0 0 160 80" aria-hidden="true">
          <rect
            x="24"
            y="8"
            width="120"
            height="50"
            fill="#ffffff"
            stroke={COR.tinta}
            strokeWidth="3"
          />
          <path d="M24 58 L144 8" stroke={tema.main} strokeWidth="4" />
          <g fontFamily="Baloo 2, sans-serif" fontWeight="800" fontSize="16" textAnchor="middle">
            <text x="12" y="39" fill={COR.tinta}>
              {a}
            </text>
            <text x="84" y="76" fill={COR.tinta}>
              ?
            </text>
            <text x="64" y="32" fill={tema.deep}>
              {H}
            </text>
          </g>
        </svg>
        <span style={{ ...NUNITO, width: 200, fontSize: 18, lineHeight: 1.3, color: tema.deep }}>
          {`Retângulo: lado ${a}, diagonal ${H}. E o outro lado?`}
        </span>
      </div>

      {/* O registro */}
      <RotuloN1 left={RX} top={170} cor={tema.deep}>
        Registro
      </RotuloN1>
      <TextoN1 left={RX} top={194} tamanho={30} cor={corQ1(hip)}>
        {`${H} × ${H} = ${hipotenusa2}`}
      </TextoN1>
      <TextoN1 left={RX} top={236} tamanho={30} cor={corQ1(hip)}>
        {`${a} × ${a} = ${lado2}`}
      </TextoN1>
      {m1 ? (
        <>
          <RotuloN1 left={RX} top={286} tamanho={16} cor="#5b6880">
            o quadrado do outro lado
          </RotuloN1>
          <LinhaQ1
            teclado={teclado}
            tema={tema}
            left={RX}
            top={308}
            texto={`${hipotenusa2} − ${lado2} =`}
            tamanho={30}
            cor={corQ1(hip)}
            indice={0}
            caixas={String(q).length}
            max={maximos[0] ?? 3}
            valor={valor(0)}
            errada={marks.has('lacuna-0')}
            certa={ok(0)}
            disabled={parado || aberta !== 0}
            rotulo="O quadrado do outro lado"
          />
          <RotuloN1 left={RX} top={382} largura={400} tamanho={16} cor="#5b6880">
            {config.semAntecipar && !temQ
              ? 'o lado: que número vezes ele mesmo dá esse quadrado?'
              : `o lado: que número vezes ele mesmo dá ${q}?`}
          </RotuloN1>
          <LinhaQ1
            teclado={teclado}
            tema={tema}
            left={RX}
            top={404}
            texto="lado ="
            tamanho={30}
            cor={corQ1(ok(0))}
            indice={1}
            caixas={String(b).length}
            max={maximos[1] ?? 2}
            valor={valor(1)}
            errada={marks.has('lacuna-1')}
            certa={ok(1)}
            disabled={parado || aberta !== 1}
            rotulo="O outro lado"
          />
        </>
      ) : (
        <LinhaQ1
          teclado={teclado}
          tema={tema}
          left={RX}
          top={298}
          texto="outro lado ="
          tamanho={30}
          cor={corQ1(hip)}
          indice={0}
          caixas={String(b).length}
          max={maximos[0] ?? 2}
          valor={valor(0)}
          errada={marks.has('lacuna-0')}
          certa={ok(0)}
          disabled={parado || aberta !== 0}
          rotulo="O outro lado"
        />
      )}
      <span role="status" className="sr-only">
        {hip
          ? `Quadrados: ${hipotenusa2} na diagonal, ${lado2} no lado ${a} e ${temQ ? q : 'um ainda sem número'} no outro lado.`
          : `Retângulo de lado ${a} e diagonal ${H}: ache a hipotenusa.`}
      </span>
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={856}
        top={272}
        escala={0.88}
      />
    </QuadroAula>
  )
}

/** Um número no desenho (a área de um quadrado, a medida de um lado), sem receber toques. */
function Area({
  ponto,
  w,
  h,
  tamanho,
  cor,
  anima = false,
  children,
}: Readonly<{
  ponto: Ponto
  w: number
  h: number
  tamanho: number
  cor: string
  anima?: boolean
  children: string
}>) {
  return (
    <span
      aria-hidden="true"
      className="n1-anima"
      style={{
        ...BALOO,
        ...centro(ponto, w, h),
        textAlign: 'center',
        fontSize: tamanho,
        lineHeight: `${h}px`,
        color: cor,
        pointerEvents: 'none',
        animation: anima ? N1_PULA : undefined,
        zIndex: 5,
      }}
    >
      {children}
    </span>
  )
}
