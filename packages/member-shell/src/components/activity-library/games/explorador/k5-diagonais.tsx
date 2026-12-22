'use client'

import { AULA_POLIGONO } from '@sistemazero/core/activity-games/explorador/k5'
import { useState } from 'react'
import { useTemporizadores } from './a1-pecas'
import { pos } from './a3-comum'
import {
  alvoDe,
  indiceDe,
  K5_COR,
  LacunaK5,
  PainelK5,
  PISCA_K5,
  TextoK5,
  TREME_K5,
  useLacunaAberta,
} from './k5-comum'
import { QuadroAula, registroCom, TecladoAula, temaAula, useTeclado } from './kit-aulas'
import { BALOO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 25 · Triângulos dentro do polígono (protótipo `C25-Diagonais`, nova). Um polígono de
 * `lados` lados (5 a 16) com o canto de cima escolhido (amarelo). Tocar noutro canto traça a
 * diagonal; o vizinho (um lado) fica vermelho e a repetida a tela recusa. Com as `lados − 3`
 * diagonais, os triângulos se pintam (numerados só com 2 lacunas). Registro com 2 lacunas:
 * “triângulos: ☐” e “t × 180 = ☐☐☐☐°”; com 1, “soma dos ângulos: ☐☐☐☐°”. Com 13 e 14 lados (o
 * Arquiteto), os cantos ficam a uns 90 px um do outro (os botões têm 60) e o número de cada
 * triângulo diminui para não encostar no vizinho. Com 15 e 16 lados (o Visionário), a uns 80 px, e o
 * número diminui mais.
 */

const CX = 300
const CY = 428
const R = 206
const PX = 572
const CORES_TRI = ['#f368a6', '#ffc02e', '#6fc3ff', '#7fd8a6', '#c9a7ff', '#ff9f6e', '#f8b4cf']

const f = (v: number) => Math.round(v * 10) / 10

export function DiagonaisGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_diagonais'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const n = config.lados
  const total = n - 3
  const tri = n - 2
  const conta = config.lacunas.length === 2
  const pronto = play.diagonais.length >= total
  const [lado, setLado] = useState<number | null>(null)
  const [treme, setTreme] = useState<number | null>(null)
  const timers = useTemporizadores()

  const P = Array.from({ length: n }, (_, i) => {
    const a = ((-90 + (i * 360) / n) * Math.PI) / 180
    return { x: CX + R * Math.cos(a), y: CY + R * Math.sin(a) }
  })
  const seg = (a: number, b: number) =>
    `M${f(P[a]?.x ?? 0)} ${f(P[a]?.y ?? 0)} L${f(P[b]?.x ?? 0)} ${f(P[b]?.y ?? 0)}`
  const contorno = `${P.map((p, i) => `${i ? 'L' : 'M'}${f(p.x)} ${f(p.y)}`).join(' ')} Z`

  // As lacunas: com a conta, 0 = triângulos e 1 = soma; sem ela, 0 = soma.
  const iSoma = conta ? 1 : 0
  const t = conta ? play.registro[0] : null
  const triOk = conta && t === tri
  const soma = play.registro[iSoma]
  const somaOk = soma === tri * 180
  const alvoAgora = !pronto ? null : conta && !triOk ? alvoDe(0) : somaOk ? null : alvoDe(iSoma)
  const passo = !pronto ? 0 : conta && !triOk ? 1 : conta ? 2 : 1

  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, valor) => {
      if (parado) return
      decide({
        ...play,
        registro: registroCom(play.registro, indiceDe(alvo), valor, config.lacunas.length),
      })
    },
  })
  const maxDe = (i: number) => config.lacunas[i]?.max ?? 4
  useLacunaAberta(teclado, parado ? null : alvoAgora, alvoAgora ? maxDe(indiceDe(alvoAgora)) : 4)

  function sacode(fala: string, canto: number | null) {
    onSay(fala)
    setTreme(canto)
    setLado(canto)
    timers.depois(() => {
      setTreme(null)
      setLado(null)
    }, 900)
  }
  function tocaCanto(i: number) {
    if (parado) return
    if (pronto)
      return onSay(
        teclado.alvo
          ? 'As diagonais estão prontas. Agora use o teclado.'
          : 'As diagonais estão prontas.',
      )
    if (i === 0) return onSay('Esse é o canto escolhido. Toque noutro canto.')
    if (i === 1 || i === n - 1) return sacode('Esse é um lado, não uma diagonal.', i)
    if (play.diagonais.includes(i)) return sacode('Essa já está.', null)
    const diagonais = [...play.diagonais, i]
    if (diagonais.length < total) {
      onPlay({ ...play, diagonais })
      onSay(`${diagonais.length} ${diagonais.length === 1 ? 'diagonal' : 'diagonais'}. Tem mais?`)
      return
    }
    decide({ ...play, diagonais })
  }

  const pisca = marks.has('triangulos')
  // O número de cada triângulo: de 13 lados em diante os centros ficam a ~31 px, menos que 36; com
  // 15 e 16 lados (o Visionário), a ~27 px, e o número diminui de novo.
  const nTam = n > 14 ? 24 : n > 12 ? 28 : 36
  const triangulos = pronto
    ? Array.from({ length: tri }, (_, k) => {
        const a = P[0] ?? { x: 0, y: 0 }
        const b = P[k + 1] ?? a
        const c = P[k + 2] ?? a
        return {
          d: `M${f(a.x)} ${f(a.y)} L${f(b.x)} ${f(b.y)} L${f(c.x)} ${f(c.y)} Z`,
          cor: CORES_TRI[k % CORES_TRI.length] ?? K5_COR.rosa,
          nx: Math.round((a.x + b.x + c.x) / 3 - nTam / 2),
          ny: Math.round((a.y + b.y + c.y) / 3 - nTam / 2 + (k === 0 || k === tri - 1 ? 14 : 22)),
        }
      })
    : []
  const lacunaSoma = config.lacunas[iSoma]
  const somaY = conta ? 464 : 390
  const caixasSoma = Math.max(lacunaSoma?.caixas ?? 4, soma != null ? String(soma).length : 0)
  const digitandoSoma = teclado.alvo === alvoDe(iSoma) ? teclado.digitos.length : 0
  const grauX = PX + 18 + Math.max(caixasSoma, digitandoSoma) * 58 + 2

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
      <svg
        aria-hidden="true"
        width="1152"
        height="552"
        viewBox="24 112 1152 552"
        className="pointer-events-none absolute inset-0"
        style={{ zIndex: 3 }}
      >
        {triangulos.map((g, k) => (
          <path
            key={g.d}
            data-triangulo={k + 1}
            d={g.d}
            fill={g.cor}
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinejoin="round"
            style={{ animation: pisca ? PISCA_K5 : undefined }}
          />
        ))}
        <path d={contorno} fill="none" stroke={tema.deep} strokeWidth="6" strokeLinejoin="round" />
        {play.diagonais.map((j) => (
          <path
            key={j}
            data-diagonal={j}
            d={seg(0, j)}
            stroke={tema.main}
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
        ))}
        {lado !== null ? (
          <path
            data-lado-errado="1"
            d={seg(0, lado)}
            stroke={K5_COR.vermelho}
            strokeWidth="10"
            strokeLinecap="round"
            fill="none"
          />
        ) : null}
      </svg>
      {conta
        ? triangulos.map((g, k) => (
            <span
              key={`n${g.d}`}
              aria-hidden="true"
              className="grid place-items-center"
              style={{
                ...pos(g.nx, g.ny, nTam, nTam),
                ...BALOO,
                borderRadius: '50%',
                background: '#fff',
                boxShadow: `0 0 0 2px ${tema.deep}`,
                fontSize: n > 14 ? 16 : n > 12 ? 18 : 22,
                lineHeight: 1,
                color: tema.deep,
                zIndex: 4,
                animation: pisca ? PISCA_K5 : undefined,
              }}
            >
              {k + 1}
            </span>
          ))
        : null}
      {P.map((p, i) => {
        const esc = i === 0
        const feito = play.diagonais.includes(i)
        const tr = treme === i
        const s = esc ? 40 : 26
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: os cantos são fixos
            key={i}
            type="button"
            aria-label={esc ? 'Canto escolhido' : `Canto ${i + 1}${feito ? ', com diagonal' : ''}`}
            disabled={parado}
            onClick={() => tocaCanto(i)}
            className="grid place-items-center border-0 bg-transparent p-0"
            style={{
              ...pos(Math.round(p.x - 30), Math.round(p.y - 30), 60, 60),
              borderRadius: '50%',
              cursor: 'pointer',
              zIndex: 7,
              animation: tr ? TREME_K5 : undefined,
            }}
          >
            <span
              style={{
                width: s,
                height: s,
                borderRadius: '50%',
                background: tr
                  ? K5_COR.vermelho
                  : esc
                    ? K5_COR.amarelo
                    : feito
                      ? tema.main
                      : '#fff',
                boxShadow: esc
                  ? `0 0 0 4px ${K5_COR.tinta}`
                  : tr
                    ? `0 0 0 3px ${K5_COR.vermelhoEscuro}`
                    : `0 0 0 4px ${tema.deep}`,
              }}
            />
          </button>
        )
      })}

      <PainelK5 x={PX} y={186} w={284} h={464} tema={tema} />
      <span
        aria-hidden="true"
        style={{
          ...pos(PX + 18, 196),
          fontFamily: 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)',
          fontWeight: 900,
          fontSize: 20,
          color: tema.deep,
          zIndex: 3,
        }}
      >
        {AULA_POLIGONO[n] ?? 'polígono'} · {n} lados
      </span>
      <span
        role="status"
        style={{ ...pos(PX + 18, 226), ...BALOO, fontSize: 26, color: K5_COR.cinza, zIndex: 3 }}
      >
        diagonais: {play.diagonais.length}
      </span>
      <span
        aria-hidden="true"
        style={{
          ...pos(PX + 18, 280),
          fontFamily: 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)',
          fontWeight: 900,
          fontSize: 18,
          color: tema.deep,
          zIndex: 3,
        }}
      >
        Registro
      </span>
      {conta ? (
        <>
          <TextoK5 x={PX + 18} y={310} h={66} tamanho={32} cor={K5_COR.tinta}>
            triângulos:
          </TextoK5>
          <LacunaK5
            teclado={teclado}
            alvo={alvoDe(0)}
            caixas={config.lacunas[0]?.caixas ?? 1}
            max={maxDe(0)}
            valor={t}
            errada={marks.has('lacuna-0')}
            certa={triOk || disabled}
            tema={tema}
            left={PX + 196}
            top={310}
            largura={54}
            altura={66}
            tamanho={42}
            disabled={parado || !pronto}
            rotulo="Lacuna dos triângulos"
          />
          <TextoK5 x={PX + 18} y={396} h={60} tamanho={34} cor={K5_COR.tinta}>
            {triOk ? t : '__'} × 180 =
          </TextoK5>
        </>
      ) : (
        <TextoK5
          x={PX + 18}
          y={310}
          w={250}
          tamanho={28}
          cor={K5_COR.tinta}
          style={{ whiteSpace: 'normal' }}
        >
          soma dos ângulos:
        </TextoK5>
      )}
      <LacunaK5
        teclado={teclado}
        alvo={alvoDe(iSoma)}
        caixas={lacunaSoma?.caixas ?? 4}
        max={maxDe(iSoma)}
        valor={soma}
        errada={marks.has(`lacuna-${iSoma}`)}
        certa={somaOk || disabled}
        tema={tema}
        left={PX + 18}
        top={somaY}
        largura={52}
        altura={66}
        tamanho={42}
        disabled={parado || !pronto || (conta && !triOk)}
        rotulo={conta ? 'Lacuna da soma' : 'Lacuna da soma dos ângulos'}
      />
      <TextoK5 x={grauX} y={somaY} h={66} tamanho={40} cor={K5_COR.tinta}>
        °
      </TextoK5>
      <TecladoAula teclado={teclado} tema={tema} disabled={parado} />
    </QuadroAula>
  )
}
