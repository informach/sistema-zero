'use client'

import {
  ARQ_RAIZ_MAX,
  arqMilhar,
  arqRaizFala,
  arqRaizLado,
} from '@sistemazero/core/activity-games/explorador/q2'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import {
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
import { acertouQ2 } from './q2-comum'
import type { ExploradorGameProps } from './tipos'
import { useX2Arrasto } from './x2-comum'

/**
 * Arquiteto · Aula 23 · O lado do quadrado (protótipo `A23-Raiz`). Malha de até 15 × 15: o
 * quadrado cresce borda a borda (“+ borda”, toque no canto ou arrasto do canto) e encolhe
 * (“− borda”); a borda nova aparece em amarelo (a borda em L) e o contador mostra quantos
 * quadradinhos há. Com a área exata, o teclado lê o lado. Momento 1: depois, a raiz principal
 * entre os cartões 12 e −12. Momento 2: sem o “faltam” e sem a escolha da raiz.
 */

const X0 = 48
const Y0 = 100
const C = 28
const RX = 524

export function ArqRaizGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_arq_raiz'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const A = config.area
  const L = arqRaizLado(A) ?? 1
  const passou = disabled && play.registro[0] != null
  const acertou = acertouQ2(marks, play, passou)
  const n = acertou ? L : play.lado
  const exato = n * n === A
  const livre = !parado && !acertou && !exato
  const ok = acertou || confirmadaN1(play.registro, 0, marks)
  /** O lado de antes da última borda posta (a borda nova fica amarela). */
  const [antes, setAntes] = useState<number | null>(null)

  const aberta = parado || ok || !exato ? null : 0
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({ ...play, registro: registroCom(play.registro, indiceN1(alvo), numero, 1) }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, 2)

  function parou() {
    if (!parado && !acertou && exato) onSay(arqRaizFala.parado(config))
  }
  function muda(novo: number) {
    const de = play.lado
    setAntes(novo > de ? de : null)
    const next = { ...play, lado: novo }
    if (novo * novo === A) return decide(next)
    onPlay(next)
    onSay(novo * novo > A ? arqRaizFala.passou(config, novo) : arqRaizFala.borda(config, de, novo))
  }
  function mais() {
    if (!livre) return parou()
    if (play.lado >= ARQ_RAIZ_MAX) return onSay(arqRaizFala.naoCabe)
    muda(play.lado + 1)
  }
  function menos() {
    if (!livre) return parou()
    if (play.lado <= 1) return onSay(arqRaizFala.menor)
    muda(play.lado - 1)
  }
  /** O lado para onde o canto foi arrastado. */
  const ladoEm = (dx: number, dy: number) => {
    const x = X0 + play.lado * C - 30 + dx
    const y = Y0 + play.lado * C - 30 + dy
    const k = Math.round(Math.max(x + 30 - X0, y + 30 - Y0) / C)
    return Math.max(1, Math.min(ARQ_RAIZ_MAX, k))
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

  function escolhe(raiz: 'positiva' | 'negativa') {
    if (parado || acertou || play.raiz === raiz) return
    decide({ ...play, raiz })
  }

  const fila = marks.has('fila')
  const bandas =
    antes !== null && previa > antes && !arrastando && !acertou
      ? [
          { x: X0 + antes * C, y: Y0, w: (previa - antes) * C, h: previa * C },
          { x: X0, y: Y0 + antes * C, w: antes * C, h: (previa - antes) * C },
        ]
      : []
  const nota =
    area === A
      ? { texto: `exato: ${A}!`, cor: COR.verdeEscuro }
      : area > A
        ? { texto: `passou de ${A}`, cor: COR.vermelho }
        : { texto: m1 ? `faltam ${A - area}` : '', cor: '#46536e' }
  const raizOn = m1 && ok
  const passo = acertou ? (config.plano?.length ?? 3) : !exato ? 0 : ok ? 2 : 1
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
        width={ARQ_RAIZ_MAX * C + 2}
        height={ARQ_RAIZ_MAX * C + 2}
        style={{ ...em(X0 - 1, Y0 - 1), pointerEvents: 'none', zIndex: 2 }}
      >
        {Array.from({ length: ARQ_RAIZ_MAX + 1 }, (_, i) => (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: as linhas da malha são fixas
            key={i}
            d={`M${1 + i * C} 1V${1 + ARQ_RAIZ_MAX * C}M1 ${1 + i * C}H${1 + ARQ_RAIZ_MAX * C}`}
            stroke={tema.edge}
            strokeWidth="1.5"
            strokeDasharray="3 4"
          />
        ))}
      </svg>
      {Array.from({ length: ARQ_RAIZ_MAX }, (_, i) => (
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
          aria-hidden="true"
          style={{
            ...em(b.x, b.y, b.w, b.h),
            background: 'rgba(255,192,46,.55)',
            pointerEvents: 'none',
            zIndex: 6,
          }}
        />
      ))}
      {fila ? (
        <span
          aria-hidden="true"
          style={{
            ...em(X0 - 4, Y0 - 4, n * C + 8, C + 8),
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
        {`Meta: ${A} quadradinhos`}
      </span>
      <div className="flex items-baseline" style={{ ...em(RX, 104), gap: 12, zIndex: 6 }}>
        <span
          aria-live="polite"
          style={{ ...BALOO, fontSize: 64, color: area === A ? COR.verdeEscuro : tema.deep }}
        >
          {arqMilhar(area)}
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
      {exato ? (
        <>
          <TextoN1 left={RX} top={316} altura={70} tamanho={40}>
            lado =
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
            left={RX + 136}
            top={316}
            disabled={parado || aberta !== 0}
            rotulo="Lado"
          />
        </>
      ) : null}
      {raizOn ? (
        <>
          <span style={{ ...NUNITO, ...em(RX, 404), fontSize: 20, color: tema.deep, zIndex: 6 }}>
            {`A raiz principal de ${A}:`}
          </span>
          {(['positiva', 'negativa'] as const).map((raiz, i) => {
            const texto = raiz === 'positiva' ? String(L) : `−${L}`
            const escolhida = play.raiz === raiz || (acertou && raiz === 'positiva')
            const errada = escolhida && marks.has('raiz-negativa') && raiz === 'negativa'
            const certa = acertou && raiz === 'positiva'
            return (
              <button
                key={raiz}
                type="button"
                aria-label={`Raiz ${texto}`}
                aria-pressed={escolhida}
                disabled={parado || acertou}
                onClick={() => escolhe(raiz)}
                className={cn(
                  'grid place-items-center border-0 p-0 active:translate-y-1',
                  errada && 'fg-wrong',
                )}
                style={{
                  ...BALOO,
                  ...em(RX + i * 156, 436, 140, 92),
                  borderRadius: 22,
                  fontSize: 46,
                  color: COR.tinta,
                  background: certa ? COR.verdeClaro : errada ? COR.vermelhoClaro : '#ffffff',
                  boxShadow: certa
                    ? `0 0 0 4px ${COR.verde}`
                    : errada
                      ? `0 0 0 4px ${COR.vermelho}`
                      : `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
                  cursor: parado || acertou ? 'default' : 'pointer',
                  zIndex: 8,
                }}
              >
                {texto}
              </button>
            )
          })}
        </>
      ) : null}
      <span role="status" className="sr-only">
        {`Quadrado de lado ${previa}: ${area} quadradinhos. Meta: ${A}.`}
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
