'use client'

import { useState } from 'react'
import { useFaiscaDrag } from '../faisca-game-kit'
import { useTemporizadores } from './a1-pecas'
import { arrastavel, pos } from './a3-comum'
import {
  alvoDe,
  indiceDe,
  K5_COR,
  LacunaK5,
  milhar,
  PainelK5,
  TextoK5,
  useLacunaAberta,
} from './k5-comum'
import { QuadroAula, registroCom, TecladoAula, temaAula, useTeclado } from './kit-aulas'
import { BALOO, NUNITO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 22 · A unidade importa (protótipo `C22-Unidade`, a balança do E16). A balança de ponteiro
 * (mil gramas abaixo do limite até o limite, marcas de 50 g) e a caixa que “aguenta N kg”, já com
 * o saco. 1º o registro “6 kg = ☐☐☐☐ g” pelo teclado, aberto desde o começo (a linha vermelha do
 * limite acende); 2º pôr os pesos (arrastar para a caixa ou tocar; tocar num peso da caixa tira)
 * até o ponteiro chegar na linha: passar deixa o ponteiro vermelho e o peso volta; 3º “6000 − 5650
 * = ☐☐☐ g” (momento 1) ou só “cabem mais ☐☐☐ g” (momento 2).
 */

const FX = 912
const FY = [366, 516] as const
const LIMITE_PESOS = 12

function Peso({
  pequeno,
  largura,
  altura,
}: Readonly<{ pequeno: boolean; largura: number; altura: number }>) {
  return (
    <svg
      width={largura}
      height={altura}
      viewBox="0 0 72 60"
      aria-hidden="true"
      className="absolute inset-0"
    >
      {pequeno ? (
        <>
          <path d="M27 21 a 9 9 0 1 1 18 0" stroke="#46536e" strokeWidth="5" fill="none" />
          <path
            d="M22 20 H 50 L 62 57 H 10 Z"
            fill="#a7b3c8"
            stroke="#0f1a33"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          <path d="M27 13 a 9 9 0 1 1 18 0" stroke="#46536e" strokeWidth="5" fill="none" />
          <path
            d="M14 12 H 58 L 69 57 H 3 Z"
            fill="#7d8aa3"
            stroke="#0f1a33"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  )
}

export function UnidadeGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_unidade'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const limite = config.kg * 1000
  const num = (n: number) => (config.ponto ? milhar(n) : String(n))
  const lo = config.escala
  const total = config.ja + play.pesos.reduce((a, b) => a + b, 0)
  const kgOk = play.registro[0] === limite
  const fase: 'kg' | 'pesos' | 'quanto' = !kgOk ? 'kg' : total < limite ? 'pesos' : 'quanto'
  const passo = fase === 'kg' ? 0 : fase === 'pesos' ? 1 : 2
  const [passou, setPassou] = useState<number | null>(null)
  const timers = useTemporizadores()
  const maiorPeso = Math.max(...config.pesos)

  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, valor) => {
      if (parado) return
      decide({ ...play, registro: registroCom(play.registro, indiceDe(alvo), valor, 2) })
    },
  })
  const pedida = parado ? null : fase === 'kg' ? 0 : fase === 'quanto' ? 1 : null
  useLacunaAberta(
    teclado,
    pedida === null ? null : alvoDe(pedida),
    pedida === null ? 0 : (config.lacunas[pedida]?.max ?? 4),
  )

  function por(peso: number) {
    if (parado) return
    if (fase === 'kg') {
      onSay(`Primeiro, tudo em gramas: ${config.kg} kg são quantos gramas?`)
      return
    }
    if (fase !== 'pesos') return
    // O ponteiro que passou volta já no toque seguinte (nada de toque perdido).
    if (passou !== null) setPassou(null)
    if (play.pesos.length >= LIMITE_PESOS) {
      onSay(`A caixa está cheia de pesos. Use mais os de ${maiorPeso} g.`)
      return
    }
    if (total + peso > limite) {
      setPassou(total + peso)
      timers.depois(() => setPassou(null), 1300)
      onSay(`Passou de ${num(limite)} g. O peso voltou.`)
      return
    }
    const next = { ...play, pesos: [...play.pesos, peso] }
    if (total + peso === limite) return decide(next)
    onPlay(next)
    onSay(`Agora são ${num(total + peso)} g.`)
  }
  function tirar(i: number) {
    if (parado || fase !== 'pesos') return
    const pesos = play.pesos.filter((_, j) => j !== i)
    onPlay({ ...play, pesos })
    onSay(`Tirou um peso. Agora são ${num(config.ja + pesos.reduce((a, b) => a + b, 0))} g.`)
  }
  const drag = useFaiscaDrag((item, alvo) => {
    if (alvo === 'caixa') por(Number(item.replace('peso-', '')))
  })

  const px = (v: number) => 120 + Math.max(-20, Math.min(1060, v - lo)) * 0.96
  const v = passou ?? total
  const agCor = passou !== null ? K5_COR.vermelho : v === limite ? K5_COR.verde : K5_COR.tinta
  const caixasKg = Math.max(config.lacunas[0].caixas, String(play.registro[0] ?? '').length)
  const caixasFalta = Math.max(config.lacunas[1].caixas, String(play.registro[1] ?? '').length)
  const l2 = config.conta ? `${kgOk ? num(limite) : '____'} − ${num(config.ja)} =` : 'cabem mais'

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
      <div
        aria-hidden="true"
        style={{
          ...pos(60, 186, 1080, 148),
          borderRadius: 26,
          background: '#fff',
          boxShadow: `0 0 0 4px ${tema.deep}`,
        }}
      />
      <svg
        aria-hidden="true"
        width="1152"
        height="552"
        viewBox="0 0 1152 552"
        className="pointer-events-none absolute inset-0"
      >
        <rect
          x="96"
          y="452"
          width="450"
          height="36"
          rx="12"
          fill="#7d8aa3"
          stroke="#0f1a33"
          strokeWidth="3"
        />
        <rect x="130" y="488" width="382" height="40" rx="10" fill="#46536e" />
      </svg>
      {Array.from({ length: 21 }, (_, i) => {
        const g = i * 50
        const alta = g % 100 === 0
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: as marcas da escala são fixas
            key={i}
            aria-hidden="true"
            style={{
              ...pos(120 + g * 0.96 - 2, alta ? 246 : 260, 4, alta ? 36 : 22),
              background: K5_COR.tinta,
              borderRadius: 2,
            }}
          />
        )
      })}
      {Array.from({ length: 11 }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: os números da escala são fixos
          key={i}
          aria-hidden="true"
          style={{
            ...pos(120 + i * 96 - 40, 290, 80),
            ...BALOO,
            textAlign: 'center',
            fontSize: 26,
            lineHeight: 1.1,
            color: K5_COR.tinta,
          }}
        >
          {/* O fim da régua é o limite em gramas: só aparece depois de trocar os quilos. */}
          {i === 10 && fase === 'kg' ? '' : num(lo + i * 100)}
        </span>
      ))}
      <div
        aria-hidden="true"
        style={{ ...pos(112, 280, 976, 4), background: K5_COR.tinta, borderRadius: 2 }}
      />
      {fase !== 'kg' ? (
        <span
          role="img"
          aria-label={`Limite: ${num(limite)} gramas`}
          className="fg-pop"
          style={{
            ...pos(px(limite) - 3, 196, 6, 134),
            background: K5_COR.vermelho,
            borderRadius: 3,
            zIndex: 3,
          }}
        />
      ) : null}
      <span
        role="status"
        aria-label={`O ponteiro marca ${num(v)} gramas`}
        className={passou !== null ? 'fg-wrong' : undefined}
        style={{
          ...pos(Math.max(48, Math.min(1132 - 120, px(v) - 60)), 192, 120, 38),
          ...BALOO,
          borderRadius: 14,
          background: agCor,
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 26,
          zIndex: 4,
          transition: 'left .4s ease',
        }}
      >
        {num(v)} g
      </span>
      <div
        aria-hidden="true"
        style={{
          ...pos(px(v) - 10, 230, 20, 50),
          zIndex: 4,
          transition: 'left .4s ease',
          pointerEvents: 'none',
        }}
      >
        <span
          style={{ position: 'absolute', left: 7, top: 0, width: 6, height: 30, background: agCor }}
        />
        <svg
          width="20"
          height="22"
          viewBox="0 0 20 22"
          aria-hidden="true"
          style={{ position: 'absolute', left: 0, top: 28 }}
        >
          <path d="M0 0 L 10 22 L 20 0 Z" fill={agCor} />
        </svg>
      </div>

      <div
        data-fg-drop="caixa"
        aria-hidden="true"
        style={{
          ...pos(150, 452, 412, 112),
          borderRadius: '10px 10px 14px 14px',
          background: '#f3d6a4',
          boxShadow: 'inset 0 0 0 4px #b07a3a',
        }}
      />
      <span
        aria-hidden="true"
        style={{
          ...pos(352, 520, 196, 36),
          ...NUNITO,
          borderRadius: 10,
          background: '#fff',
          boxShadow: '0 0 0 3px #b07a3a',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 20,
          color: '#7a2806',
          zIndex: 6,
        }}
      >
        aguenta {config.kg} kg
      </span>
      <div
        role="img"
        aria-label={`Saco de ${num(config.ja)} gramas, já na caixa`}
        style={{ ...pos(164, 438, 120, 120), zIndex: 4 }}
      >
        <svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true">
          <path
            d="M20 112 Q 8 48 48 40 L 40 22 Q 60 32 80 22 L 72 40 Q 112 48 100 112 Z"
            fill="#d9a066"
            stroke="#7a4f22"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        </svg>
        <span
          aria-hidden="true"
          className="absolute right-0 left-0 text-center"
          style={{ ...BALOO, top: 70, fontSize: 24, color: '#3d2610' }}
        >
          {num(config.ja)} g
        </span>
      </div>
      <div
        data-fg-drop="caixa"
        aria-hidden="true"
        style={{
          ...pos(290, 340, 266, 176),
          borderRadius: 18,
          zIndex: 2,
          background: fase === 'pesos' ? 'rgba(255,243,196,.7)' : 'transparent',
          boxShadow: fase === 'pesos' ? `inset 0 0 0 3px ${K5_COR.amarelo}` : 'none',
        }}
      />
      {play.pesos.map((peso, i) => (
        <button
          // biome-ignore lint/suspicious/noArrayIndexKey: os pesos postos, pela ordem
          key={i}
          type="button"
          aria-label={`Peso de ${peso} gramas na caixa, toque para tirar`}
          disabled={parado}
          onClick={() => tirar(i)}
          className="fg-pop"
          style={{
            ...pos(298 + (i % 4) * 64, 448 - Math.floor(i / 4) * 54, 72, 60),
            border: 0,
            padding: 0,
            background: 'transparent',
            cursor: 'pointer',
            zIndex: 8,
          }}
        >
          <Peso pequeno={peso < maiorPeso} largura={72} altura={60} />
          <span
            aria-hidden="true"
            className="absolute right-0 left-0 text-center"
            style={{
              ...NUNITO,
              bottom: 6,
              fontSize: 17,
              color: '#fff',
              textShadow: '0 1px 0 #0f1a33',
            }}
          >
            {peso} g
          </span>
        </button>
      ))}

      <PainelK5 x={584} y={348} w={296} h={296} tema={tema} rotulo="Registro" />
      <TextoK5 x={600} y={378} h={56} tamanho={34} cor={K5_COR.tinta}>
        {config.kg} kg =
      </TextoK5>
      <LacunaK5
        teclado={teclado}
        alvo={alvoDe(0)}
        caixas={config.lacunas[0].caixas}
        max={config.lacunas[0].max}
        valor={play.registro[0]}
        errada={marks.has('lacuna-0')}
        certa={kgOk || disabled}
        tema={tema}
        left={602}
        top={440}
        largura={48}
        altura={64}
        tamanho={40}
        disabled={parado}
        rotulo="Lacuna dos gramas"
      />
      <TextoK5 x={602 + caixasKg * 54 + 4} y={440} h={66} tamanho={34} cor={K5_COR.tinta}>
        g
      </TextoK5>
      <TextoK5 x={600} y={512} h={56} tamanho={30} cor={K5_COR.tinta}>
        {l2}
      </TextoK5>
      <LacunaK5
        teclado={teclado}
        alvo={alvoDe(1)}
        caixas={config.lacunas[1].caixas}
        max={config.lacunas[1].max}
        valor={play.registro[1]}
        errada={marks.has('lacuna-1')}
        certa={disabled}
        tema={tema}
        left={602}
        top={572}
        largura={48}
        altura={64}
        tamanho={40}
        disabled={parado || fase !== 'quanto'}
        rotulo="Lacuna do que falta"
      />
      <TextoK5 x={602 + caixasFalta * 54 + 4} y={572} h={66} tamanho={34} cor={K5_COR.tinta}>
        g
      </TextoK5>

      {fase === 'pesos'
        ? config.pesos.slice(0, FY.length).map((peso, i) => {
            const fy = FY[i] ?? FY[0]
            const bound = drag.bind(`peso-${peso}`, parado)
            const props = arrastavel(bound, {
              ...pos(FX, fy, 120, 100),
              border: 0,
              padding: 0,
              background: 'transparent',
              cursor: 'grab',
              zIndex: 20,
            })
            return (
              <div key={peso}>
                <div
                  aria-hidden="true"
                  style={{
                    ...pos(FX - 14, fy - 18, 250, 136),
                    borderRadius: 24,
                    background: '#fff',
                    boxShadow: `0 0 0 3px ${tema.edge}`,
                  }}
                />
                <span
                  aria-hidden="true"
                  style={{
                    ...pos(FX + 124, fy + 34, 104),
                    ...BALOO,
                    textAlign: 'center',
                    fontSize: 34,
                    color: tema.deep,
                  }}
                >
                  {peso} g
                </span>
                <button
                  type="button"
                  aria-label={`Peso de ${peso} gramas: toque para pôr na caixa`}
                  disabled={parado}
                  onClick={drag.tap(() => por(peso))}
                  onPointerDown={props.onPointerDown}
                  onPointerMove={props.onPointerMove}
                  onPointerUp={props.onPointerUp}
                  onPointerCancel={props.onPointerCancel}
                  style={props.style}
                >
                  <Peso pequeno={peso < maiorPeso} largura={120} altura={100} />
                </button>
              </div>
            )
          })
        : null}
      <TecladoAula teclado={teclado} tema={tema} disabled={parado} left={852} top={232} />
    </QuadroAula>
  )
}
