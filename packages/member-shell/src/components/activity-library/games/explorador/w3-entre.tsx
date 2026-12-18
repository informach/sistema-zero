'use client'

import {
  VIS_ENTRE_INTERVALOS,
  VIS_ENTRE_MAX,
  type VisEntreIntervalo,
  visEntreCartoes,
  visEntreFala,
  visEntreMenor,
  visMilhar,
} from '@sistemazero/core/activity-games/explorador/w3'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import {
  acertouN1,
  BotaoN1,
  confirmadaN1,
  indiceN1,
  LacunaN1,
  N1_BRILHA,
  N1_TREME,
  N1Estilos,
  TecladoN1,
  TextoN1,
  useLacunaN1,
} from './n1-comum'
import type { ExploradorGameProps } from './tipos'
import { useX2Arrasto } from './x2-comum'

/**
 * Visionário · Aula 34 · Entre dois quadrados (protótipo `V34-Raiz`; o brinquedo do A23 do
 * Arquiteto, copiado e adaptado à estimativa). Malha de até 15 × 15: o quadrado cresce borda a
 * borda (“+ borda”, toque no canto ou arrasto do canto) e encolhe (“− borda”) até PASSAR do número;
 * o primeiro quadrado que passa trava, com a última borda em amarelo (sem ela sobra o quadrado que
 * cabe). Momento 1: o Zappy diz quanto falta; travado, “√36 = ☐” e depois o intervalo entre os
 * cartões 5 e 6 · 6 e 7 · 7 e 8. Momento 2: sem o “faltam” e sem o registro do meio, “menor = ☐☐”.
 */

const X0 = 48
const Y0 = 100
const C = 28
const RX = 524

export function VisEntreQuadradosGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_vis_entre_quadrados'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const A = config.numero
  const L = visEntreMenor(A)
  const passa = L + 1
  const passou = disabled && play.registro[0] != null
  const acertou = acertouN1(marks, play, passou)
  const n = acertou ? passa : play.lado
  /** O primeiro quadrado que passa do número: trava. */
  const travado = n === passa
  const livre = !parado && !acertou && !travado
  const ok = acertou || confirmadaN1(play.registro, 0, marks)
  /** O lado de antes da última borda posta (a borda nova fica amarela). */
  const [antes, setAntes] = useState<number | null>(null)

  const aberta = parado || ok || !travado ? null : 0
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({ ...play, registro: registroCom(play.registro, indiceN1(alvo), numero, 1) }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, 2)

  function parou() {
    if (!parado && !acertou && travado) onSay(visEntreFala.parado(config))
  }
  function muda(novo: number) {
    const de = play.lado
    setAntes(novo > de ? de : null)
    const next = { ...play, lado: novo }
    if (novo === passa) return decide(next)
    onPlay(next)
    onSay(
      novo * novo > A ? visEntreFala.passouBem(config, novo) : visEntreFala.borda(config, de, novo),
    )
  }
  function mais() {
    if (!livre) return parou()
    if (play.lado >= VIS_ENTRE_MAX) return onSay(visEntreFala.naoCabe)
    muda(play.lado + 1)
  }
  function menos() {
    if (!livre) return parou()
    if (play.lado <= 1) return onSay(visEntreFala.menor)
    muda(play.lado - 1)
  }
  /** O lado para onde o canto foi arrastado. */
  const ladoEm = (dx: number, dy: number) => {
    const x = X0 + play.lado * C - 30 + dx
    const y = Y0 + play.lado * C - 30 + dy
    const k = Math.round(Math.max(x + 30 - X0, y + 30 - Y0) / C)
    return Math.max(1, Math.min(VIS_ENTRE_MAX, k))
  }
  const arrasto = useX2Arrasto((_item, dx, dy) => {
    if (!livre) return
    const k = ladoEm(dx, dy)
    if (k !== play.lado) muda(k)
  })
  const arrastando = arrasto.arrasto !== null
  const previa = arrastando ? ladoEm(arrasto.arrasto?.dx ?? 0, arrasto.arrasto?.dy ?? 0) : n
  const area = previa * previa
  const bind = arrasto.bind('canto', !livre)

  function escolhe(intervalo: VisEntreIntervalo) {
    if (parado || acertou || play.intervalo === intervalo) return
    decide({ ...play, intervalo })
  }

  const fila = marks.has('fila')
  // Travado, a última borda (de L para L + 1) fica amarela; antes, a borda que acabou de entrar.
  const de = travado ? L : antes
  const bandas =
    de !== null && previa > de && !arrastando
      ? [
          { x: X0 + de * C, y: Y0, w: (previa - de) * C, h: previa * C },
          { x: X0, y: Y0 + de * C, w: de * C, h: (previa - de) * C },
        ]
      : []
  const nota = travado
    ? m1
      ? { texto: `${L * L} cabe · ${passa * passa} passa`, cor: COR.verdeEscuro }
      : { texto: `${visMilhar(passa * passa)} passa de ${A}`, cor: COR.vermelho }
    : area > A
      ? { texto: `passou de ${A}`, cor: COR.vermelho }
      : { texto: m1 ? `faltam ${A - area} para ${A}` : '', cor: '#46536e' }
  const intervaloOn = m1 && ok
  const cartoes = visEntreCartoes(config)
  const passo = acertou ? (config.plano?.length ?? 3) : !travado ? 0 : ok ? 2 : 1
  const canto = { x: X0 + previa * C - 30, y: Y0 + previa * C - 30 }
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
        width={VIS_ENTRE_MAX * C + 2}
        height={VIS_ENTRE_MAX * C + 2}
        style={{ ...em(X0 - 1, Y0 - 1), pointerEvents: 'none', zIndex: 2 }}
      >
        {Array.from({ length: VIS_ENTRE_MAX + 1 }, (_, i) => (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: as linhas da malha são fixas
            key={i}
            d={`M${1 + i * C} 1V${1 + VIS_ENTRE_MAX * C}M1 ${1 + i * C}H${1 + VIS_ENTRE_MAX * C}`}
            stroke={tema.edge}
            strokeWidth="1.5"
            strokeDasharray="3 4"
          />
        ))}
      </svg>
      {Array.from({ length: VIS_ENTRE_MAX }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: os números da régua são fixos
          key={i}
          aria-hidden="true"
          style={{
            ...NUNITO,
            ...em(X0 + i * C, Y0 - 22, C),
            textAlign: 'center',
            fontSize: 13,
            color: i < previa ? tema.deep : '#b4bfd0',
            zIndex: 6,
          }}
        >
          {i + 1}
        </span>
      ))}
      <span
        aria-hidden="true"
        style={{
          ...em(X0, Y0, previa * C, previa * C),
          backgroundColor: tema.light,
          backgroundImage: `linear-gradient(to right, ${tema.main} 2px, transparent 2px), linear-gradient(to bottom, ${tema.main} 2px, transparent 2px)`,
          backgroundSize: `${C}px ${C}px`,
          boxShadow: `inset -2px -2px 0 ${tema.main}`,
          zIndex: 5,
        }}
      />
      {bandas.map((b) => (
        <span
          key={`${b.x}-${b.y}`}
          data-borda="amarela"
          aria-hidden="true"
          style={{
            ...em(b.x, b.y, b.w, b.h),
            background: 'rgba(255,192,46,.6)',
            pointerEvents: 'none',
            zIndex: 6,
          }}
        />
      ))}
      {fila ? (
        <span
          data-fila="cima"
          aria-hidden="true"
          style={{
            ...em(X0 - 4, Y0 - 4, (travado ? L : n) * C + 8, C + 8),
            boxSizing: 'border-box',
            border: `5px solid ${COR.vermelho}`,
            borderRadius: 8,
            animation: N1_TREME,
            zIndex: 7,
          }}
        />
      ) : null}
      <button
        type="button"
        aria-label={`Canto do quadrado, lado ${previa}. Arraste para crescer, ou toque para pôr uma borda.`}
        disabled={parado}
        onPointerDown={bind.onPointerDown}
        onPointerMove={bind.onPointerMove}
        onPointerUp={bind.onPointerUp}
        onPointerCancel={bind.onPointerCancel}
        onClick={arrasto.toque(mais)}
        className="grid place-items-center border-0 p-0"
        style={{
          ...em(
            arrastando ? X0 + play.lado * C - 30 + (arrasto.arrasto?.dx ?? 0) : canto.x,
            arrastando ? Y0 + play.lado * C - 30 + (arrasto.arrasto?.dy ?? 0) : canto.y,
            60,
            60,
          ),
          borderRadius: '50%',
          background: '#ffffff',
          boxShadow: `0 0 0 4px ${tema.main}, 0 5px 0 4px ${tema.step}`,
          cursor: livre ? 'grab' : 'default',
          touchAction: 'none',
          animation: livre && n === 1 ? N1_BRILHA : undefined,
          zIndex: arrastando ? 50 : 20,
        }}
      >
        <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M6 6l12 12M18 11v7h-7M6 13V6h7"
            stroke={tema.deep}
            strokeWidth="2.6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <span style={{ ...NUNITO, ...em(RX, 78), fontSize: 19, color: tema.deep, zIndex: 6 }}>
        {`Alvo: ${A} quadradinhos`}
      </span>
      <div className="flex items-baseline" style={{ ...em(RX, 104), gap: 12, zIndex: 6 }}>
        <span
          aria-live="polite"
          style={{
            ...BALOO,
            fontSize: 64,
            lineHeight: 1,
            color: area > A ? COR.vermelho : tema.deep,
          }}
        >
          {visMilhar(area)}
        </span>
        <span style={{ ...NUNITO, fontSize: 20, color: '#46536e' }}>quadradinhos</span>
      </div>
      <TextoN1 left={RX} top={174} tamanho={24} cor={nota.cor}>
        {nota.texto}
      </TextoN1>
      <BotaoN1
        rotulo="+ borda"
        onClick={mais}
        left={RX}
        top={220}
        largura={150}
        altura={64}
        tamanho={24}
        tema={tema}
        disabled={parado}
        style={{ opacity: livre ? 1 : 0.45 }}
      >
        + borda
      </BotaoN1>
      <BotaoN1
        rotulo="− borda"
        onClick={menos}
        left={RX + 164}
        top={220}
        largura={150}
        altura={64}
        tamanho={24}
        cheio={false}
        tema={tema}
        disabled={parado}
        style={{ opacity: livre ? 1 : 0.45 }}
      >
        − borda
      </BotaoN1>
      {travado ? (
        <>
          <span style={{ ...NUNITO, ...em(RX, 306), fontSize: 18, color: tema.deep, zIndex: 6 }}>
            {m1 ? 'Registro: o quadrado que cabe' : `√${A} fica entre dois inteiros`}
          </span>
          <TextoN1 left={RX} top={328} altura={70} tamanho={40}>
            {m1 ? `√${L * L} =` : 'menor ='}
          </TextoN1>
          <LacunaN1
            teclado={teclado}
            alvo="lacuna-0"
            caixas={2}
            max={2}
            valor={acertou ? L : play.registro[0]}
            errada={marks.has('lacuna-0')}
            certa={ok}
            tema={tema}
            left={RX + 176}
            top={328}
            disabled={parado || aberta !== 0}
            rotulo={m1 ? `Raiz de ${L * L}` : 'Menor'}
          />
        </>
      ) : null}
      {intervaloOn ? (
        <>
          <span style={{ ...NUNITO, ...em(RX, 412), fontSize: 20, color: tema.deep, zIndex: 6 }}>
            {`√${A} fica entre:`}
          </span>
          {VIS_ENTRE_INTERVALOS.map((intervalo, i) => {
            const texto = cartoes[intervalo]
            const escolhida = play.intervalo === intervalo || (acertou && intervalo === 'entre')
            const errada = escolhida && marks.has(`intervalo-${intervalo}`)
            const certa = acertou && intervalo === 'entre'
            return (
              <button
                key={intervalo}
                type="button"
                aria-label={`Entre ${texto}`}
                aria-pressed={escolhida}
                disabled={parado || acertou}
                onClick={() => escolhe(intervalo)}
                className={cn(
                  'grid place-items-center border-0 p-0 active:translate-y-1',
                  errada && 'fg-wrong',
                )}
                style={{
                  ...BALOO,
                  ...em(RX + i * 168, 442, 150, 84),
                  borderRadius: 28,
                  fontSize: 36,
                  color: tema.deep,
                  background: certa ? COR.verdeClaro : errada ? COR.vermelhoClaro : '#ffffff',
                  boxShadow: certa
                    ? '0 0 0 5px #0f9a55, 0 8px 0 5px #0a6e3c'
                    : errada
                      ? '0 0 0 5px #cf3f36, 0 8px 0 5px #9e2a22'
                      : '0 0 0 3px #d6deea, 0 8px 0 3px #b9c6d9',
                  cursor: parado || acertou ? 'default' : 'pointer',
                  zIndex: 30,
                }}
              >
                {texto}
              </button>
            )
          })}
        </>
      ) : null}
      <span role="status" className="sr-only">
        {`Quadrado de lado ${previa}: ${area} quadradinhos. Alvo: ${A}.`}
      </span>
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={852}
        top={240}
        escala={0.95}
      />
    </QuadroAula>
  )
}
