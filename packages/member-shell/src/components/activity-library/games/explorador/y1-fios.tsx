'use client'

import {
  reaFiosConta,
  reaFiosFala,
  reaFiosLacunaDiferenca,
  reaFiosMaximos,
} from '@sistemazero/core/activity-games/explorador/y1'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import { confirmadaN1, indiceN1, LacunaN1, TecladoN1, useLacunaN1 } from './n1-comum'
import { abertaQ1, acertouQ1 } from './q1-comum'
import type { ExploradorGameProps } from './tipos'
import { useX2Arrasto } from './x2-comum'
import { useTremeY1, Y1_APARECE, Y1_CINZA, Y1Estilos } from './y1-comum'

/**
 * Realizador · Aula 5 · Os dois fios (protótipo `R05-Fios`; brinquedo novo, ideia das fitas do E05
 * e do C02). O fio A em blocos de 1 m (tocar troca cada um por 100 cm, com as marcas de 10 cm); o
 * fio B, em cm, começa deslocado e é levado à linha do começo (arrasto, ou toque no fio e depois no
 * começo; soltar fora volta com o porquê; mexer antes de trocar os metros treme). Alinhados, a
 * sobra do fio B acende: é a diferença. Momento 1: “2 m = ☐☐☐ cm” antes de alinhar e
 * “235 − 200 = ☐☐ cm” depois. Momento 2: só “diferença = ☐☐ cm”. Os erros do teclado (misturar m e
 * cm, somar, dar a medida de um fio) voltam com o porquê, da solução.
 *
 * As coordenadas são as do quadro (1152 × 552): as do protótipo menos 24 e 112.
 */

/** O começo, o topo do fio A e do fio B, a altura dos fios e o deslocamento do fio B. */
const ZX = 88
const AY = 120
const BYF = 224
const FH = 56
const DESL = 70
const REG_X = 744
const LARANJA = '#c96a12'
const INK = COR.tinta

/** Os px por cm: o fio B ocupa uns 520 px (o protótipo: 2,2 para 235 cm; 1,2 para 435 cm). */
const escala = (centimetros: number) => Math.round((520 / centimetros) * 10) / 10

export function ReaFiosGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_rea_fios'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const { metros, centimetros: b, troca } = config
  const { emCm, diferenca } = reaFiosConta(config)
  const maximos = reaFiosMaximos(config)
  const iDif = reaFiosLacunaDiferenca(config)
  const passou = disabled && play.registro[iDif] != null
  const acertou = acertouQ1(marks, play, passou)
  const k = escala(b)
  const M = 100 * k
  const wA = metros * M
  const wB = b * k
  const tudoEmCm = acertou || play.trocados.length >= metros
  const registrou = !troca || acertou || play.registro[0] === emCm
  const podeAlinhar = tudoEmCm && registrou
  const alinhado = acertou || play.alinhado
  const [sel, setSel] = useState(false)
  const [treme, tremer] = useTremeY1()
  const ok = (i: number) => acertou || confirmadaN1(play.registro, i, marks)

  let aberta: number | null = null
  if (!parado && !acertou) {
    if (troca && tudoEmCm && !ok(0)) aberta = 0
    else if (alinhado) aberta = abertaQ1(play.registro, maximos.length, marks)
  }
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceN1(alvo), numero, maximos.length),
      }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, maximos[aberta ?? 0] ?? 3)

  function tocaBloco(i: number) {
    if (parado || acertou) return
    if (tudoEmCm) return onSay(reaFiosFala.jaCm)
    if (play.trocados.includes(i)) {
      onSay(reaFiosFala.jaTrocado)
      return tremer(`bloco-${i}`)
    }
    const trocados = [...play.trocados, i]
    onPlay({ ...play, trocados })
    if (trocados.length < metros) return onSay(reaFiosFala.outroMetro)
    onSay(troca ? reaFiosFala.trocou(config) : reaFiosFala.alinhar(config))
  }
  function alinha() {
    setSel(false)
    onPlay({ ...play, alinhado: true })
    onSay(reaFiosFala.alinhou(config))
  }
  function tocaFio() {
    if (parado || alinhado) return
    if (!tudoEmCm) {
      onSay(reaFiosFala.fioAntes)
      return tremer('fio')
    }
    // Com o teclado aberto na troca, o fio espera (como no protótipo).
    if (!podeAlinhar) return
    setSel(true)
    onSay(reaFiosFala.escolheuFio)
  }
  function tocaComeco() {
    if (parado || alinhado) return
    if (!tudoEmCm) return onSay(reaFiosFala.comecoAntes)
    if (!podeAlinhar) return
    if (!sel) return onSay(reaFiosFala.semFio)
    alinha()
  }
  const arrasto = useX2Arrasto((_item, dx) => {
    if (parado || alinhado || !podeAlinhar) return
    if (Math.abs(ZX + DESL + dx - ZX) < 44) return alinha()
    setSel(false)
    onSay(reaFiosFala.soltouFora)
    tremer('fio')
  })
  const aceso = arrasto.previa((_item, dx) => (Math.abs(DESL + dx) < 44 ? true : null))

  const passo = acertou ? 3 : alinhado ? 2 : podeAlinhar ? 1 : 0
  const valor = (i: number) =>
    acertou ? (troca ? [emCm, diferenca][i] : diferenca) : play.registro[i]
  const lacuna = (i: number, left: number, top: number, caixas: number, rotulo: string) => (
    <LacunaN1
      teclado={teclado}
      alvo={`lacuna-${i}`}
      caixas={caixas}
      max={maximos[i] ?? 3}
      valor={valor(i)}
      errada={marks.has(`lacuna-${i}`)}
      certa={ok(i)}
      tema={tema}
      left={left}
      top={top}
      disabled={parado || aberta !== i}
      rotulo={rotulo}
    />
  )
  const arrastando = arrasto.arrasto?.item === 'fio'
  const bx = (alinhado ? ZX : ZX + DESL) + (arrastando ? (arrasto.arrasto?.dx ?? 0) : 0)
  const quer = sel && podeAlinhar && !alinhado
  const altoComeco = BYF + FH - AY + 50
  const sobraX = ZX + wA
  const sobraW = wB - wA
  const listras = (claro: string, escuro: string) =>
    `repeating-linear-gradient(90deg, ${claro} 0 ${(10 * k - 1.5).toFixed(1)}px, ${escuro} ${(10 * k - 1.5).toFixed(1)}px ${(10 * k).toFixed(1)}px)`
  const gesto = acertou
    ? ''
    : podeAlinhar && !alinhado
      ? 'Fio B: arraste até o começo, ou toque no fio e depois na linha do começo.'
      : !tudoEmCm
        ? 'Toque em cada bloco de 1 m para trocar por cm.'
        : ''
  const corReg = (ligado: boolean) => (ligado ? INK : Y1_CINZA)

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
      <Y1Estilos />
      <div className="y1-anima">
        {/* A linha do começo */}
        <button
          type="button"
          data-fg-alvo={aceso ? '' : undefined}
          aria-label="O começo dos fios: toque aqui para alinhar o fio escolhido"
          disabled={parado}
          onClick={tocaComeco}
          className="border-0 p-0"
          style={{
            ...em(ZX - 28, AY - 34, 56, altoComeco),
            borderRadius: 14,
            background: quer ? '#fff3c4' : 'transparent',
            boxShadow: quer ? `0 0 0 4px ${COR.amarelo}` : 'none',
            cursor: parado ? 'default' : 'pointer',
            zIndex: 3,
          }}
        >
          <svg
            width="56"
            height={altoComeco}
            viewBox={`0 0 56 ${altoComeco}`}
            aria-hidden="true"
            style={{ display: 'block' }}
          >
            <path
              d={`M28 6 V${altoComeco - 6}`}
              stroke={tema.deep}
              strokeWidth="4"
              strokeDasharray="9 7"
            />
          </svg>
        </button>
        <span
          className="text-center"
          style={{
            ...NUNITO,
            ...em(ZX - 40, AY - 56, 80),
            fontSize: 15,
            color: tema.deep,
            zIndex: 5,
          }}
        >
          começo
        </span>
        {(
          [
            ['A', AY, tema.main],
            ['B', BYF, LARANJA],
          ] as const
        ).map(([letra, y, fundo]) => (
          <span
            key={letra}
            aria-hidden="true"
            className="grid place-items-center"
            style={{
              ...BALOO,
              ...em(16, y + 10, 36, 36),
              borderRadius: '50%',
              background: fundo,
              color: '#ffffff',
              fontSize: 22,
              zIndex: 5,
            }}
          >
            {letra}
          </span>
        ))}

        {/* O fio A: um bloco por metro */}
        {Array.from({ length: metros }, (_, i) => {
          const cm = acertou || play.trocados.includes(i)
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: os metros do fio A são fixos
              key={i}
              type="button"
              aria-label={cm ? 'Bloco de 100 cm' : 'Bloco de 1 metro: toque para trocar por cm'}
              aria-pressed={cm}
              disabled={parado}
              onClick={() => tocaBloco(i)}
              className={cn(
                'grid place-items-center border-0 p-0 active:translate-y-1',
                treme === `bloco-${i}` && 'fg-wrong',
              )}
              style={{
                ...BALOO,
                ...em(ZX + i * M, AY, M - 4, FH),
                borderRadius: 10,
                background: cm ? listras(tema.light, tema.edge) : tema.main,
                boxShadow: cm
                  ? `0 0 0 3px ${tema.main}`
                  : `0 0 0 3px ${tema.step}, 0 5px 0 3px ${tema.step}`,
                color: cm ? INK : '#ffffff',
                fontSize: cm ? (M >= 200 ? 28 : 22) : 30,
                cursor: parado ? 'default' : 'pointer',
                zIndex: 6,
              }}
            >
              {cm ? '100 cm' : '1 m'}
            </button>
          )
        })}
        {tudoEmCm ? null : (
          <span
            aria-hidden="true"
            style={{
              ...BALOO,
              ...em(ZX + wA + 10, AY + 12),
              fontSize: 26,
              lineHeight: '32px',
              color: tema.deep,
              whiteSpace: 'nowrap',
              zIndex: 5,
            }}
          >
            {`${metros} m`}
          </span>
        )}

        {/* A sobra do fio B, com os começos alinhados: a diferença */}
        {alinhado ? (
          <>
            <span
              aria-hidden="true"
              data-sobra={Math.round(sobraW)}
              style={{
                ...em(sobraX, BYF - 8, sobraW, FH + 16),
                boxSizing: 'border-box',
                borderRadius: 10,
                background: 'rgba(255,192,46,.35)',
                boxShadow: `0 0 0 4px ${COR.amarelo}`,
                zIndex: 9,
                animation: Y1_APARECE,
              }}
            />
            <span
              role="status"
              aria-label="A diferença"
              className="text-center"
              style={{
                ...BALOO,
                ...em(sobraX + sobraW / 2 - 110, BYF + FH + 14, 220),
                fontSize: 22,
                lineHeight: 1.05,
                color: '#8a5a00',
                zIndex: 9,
              }}
            >
              a diferença
              <br />
              {acertou ? `${diferenca} cm` : '?'}
            </span>
          </>
        ) : null}

        {/* O fio B: arrastar até o começo, ou tocar e depois tocar no começo */}
        {(() => {
          const pode = !parado && !alinhado && podeAlinhar
          const bind = arrasto.bind('fio', !pode)
          return (
            <button
              type="button"
              aria-label={`Fio B, ${b} cm${alinhado ? ', alinhado no começo' : ': leve até o começo'}`}
              aria-pressed={sel}
              disabled={parado}
              onPointerDown={bind.onPointerDown}
              onPointerMove={bind.onPointerMove}
              onPointerUp={bind.onPointerUp}
              onPointerCancel={bind.onPointerCancel}
              onClick={arrasto.toque(tocaFio)}
              className={cn('grid place-items-center border-0 p-0', treme === 'fio' && 'fg-wrong')}
              style={{
                ...BALOO,
                ...em(bx, BYF, wB, FH),
                borderRadius: 10,
                background: listras('#f2a65a', LARANJA),
                boxShadow: quer
                  ? `0 0 0 5px ${INK}, 0 6px 0 5px ${INK}`
                  : alinhado
                    ? '0 0 0 3px #8a4a0c'
                    : '0 0 0 3px #8a4a0c, 0 6px 0 3px #8a4a0c',
                cursor: pode ? 'grab' : 'default',
                touchAction: 'none',
                transition: arrastando ? 'none' : 'left .3s ease',
                transform: arrastando ? 'scale(1.03)' : undefined,
                fontSize: 28,
                color: INK,
                zIndex: arrastando ? 50 : 8,
              }}
            >
              <span
                style={{
                  padding: '2px 12px',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,.88)',
                }}
              >
                {`${b} cm`}
              </span>
            </button>
          )
        })()}

        <span
          style={{
            ...BALOO,
            ...em(40, 362, 680),
            fontSize: 25,
            lineHeight: 1.15,
            color: INK,
            zIndex: 5,
          }}
        >
          {reaFiosFala.enunciado(config)}
        </span>
        <span
          style={{
            ...NUNITO,
            ...em(40, 428, 680),
            fontSize: 16,
            color: COR.cinzaTexto,
            zIndex: 5,
          }}
        >
          {gesto}
        </span>

        {/* O registro */}
        <span
          style={{
            ...NUNITO,
            ...em(REG_X, 78, 390),
            fontSize: 18,
            color: tema.deep,
            zIndex: 6,
          }}
        >
          {troca ? 'Registro' : 'Quanto o fio B tem a mais?'}
        </span>
        {troca ? (
          <>
            <TextoReg left={REG_X} top={108} tamanho={36} cor={corReg(tudoEmCm)}>
              {`${metros} m =`}
            </TextoReg>
            {lacuna(0, 846, 108, 3, 'Metros em cm')}
            <TextoReg left={1030} top={108} tamanho={30} cor={corReg(tudoEmCm)}>
              cm
            </TextoReg>
            <TextoReg left={REG_X} top={190} tamanho={36} cor={corReg(alinhado)}>
              {`${b} − ${emCm} =`}
            </TextoReg>
            {lacuna(1, 962, 190, 2, 'A diferença em cm')}
            <TextoReg left={1080} top={190} tamanho={30} cor={corReg(alinhado)}>
              cm
            </TextoReg>
          </>
        ) : (
          <>
            <TextoReg left={REG_X} top={108} tamanho={32} cor={corReg(alinhado)}>
              diferença =
            </TextoReg>
            {lacuna(0, 938, 108, 2, 'A diferença em cm')}
            <TextoReg left={1060} top={108} tamanho={28} cor={corReg(alinhado)}>
              cm
            </TextoReg>
          </>
        )}
      </div>
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={844}
        top={280}
        escala={0.88}
      />
    </QuadroAula>
  )
}

/** Um pedaço de texto do registro (Baloo, na linha das lacunas). */
function TextoReg({
  children,
  left,
  top,
  tamanho,
  cor,
}: Readonly<{ children: string; left: number; top: number; tamanho: number; cor: string }>) {
  return (
    <span
      aria-hidden="true"
      style={{
        ...BALOO,
        ...em(left, top),
        height: 70,
        fontSize: tamanho,
        lineHeight: '70px',
        color: cor,
        whiteSpace: 'nowrap',
        zIndex: 6,
      }}
    >
      {children}
    </span>
  )
}
