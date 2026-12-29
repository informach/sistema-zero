'use client'

import { useState } from 'react'
import { useFaiscaDrag } from '../faisca-game-kit'
import { useTemporizadores } from './a1-pecas'
import { arrastavel, pos } from './a3-comum'
import { BALOO, NUNITO, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { AreaX4, CartasX4, LARANJA, X4_COR } from './x4-pecas'

/**
 * Aula 16 · A unidade importa (protótipo `E16-Unidade`). A balança de ponteiro com a escala de mil
 * gramas abaixo do limite até o limite (marcas de 50 g, números de 100 em 100) e a caixa que
 * “aguenta N kg”, já com o saco. 1º “N kg são quantos gramas?” (a linha vermelha do limite acende,
 * marca `etapa-2`); 2º pôr pesos (arrastar para a caixa ou tocar) até o ponteiro chegar à linha
 * (passar deixa o ponteiro vermelho e o peso volta); 3º “quantos gramas você pôs?” (`etapa-3`).
 */

const T = LARANJA

function Peso({
  valor,
  largura,
  altura,
}: Readonly<{ valor: number; largura: number; altura: number }>) {
  const grande = valor >= 100
  return (
    <svg
      width={largura}
      height={altura}
      viewBox="0 0 72 60"
      aria-hidden="true"
      className="absolute inset-0"
    >
      {grande ? (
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
      ) : (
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
      )}
    </svg>
  )
}

const FONTE_X = [640, 880] as const

export function UnidadeGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_unidade'>) {
  const [ref, retrato] = useRetrato(740)
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const limite = config.kg * 1000
  const lo = config.escala
  const total = config.ja + play.pesos.reduce((a, b) => a + b, 0)
  const trocou = play.gramas === limite || marks.has('etapa-2') || marks.has('etapa-3')
  const fase: 'kg' | 'pesos' | 'quanto' = !trocou
    ? 'kg'
    : total >= limite || marks.has('etapa-3')
      ? 'quanto'
      : 'pesos'
  const [passou, setPassou] = useState<number | null>(null)
  const timers = useTemporizadores()

  const px = (v: number) => 120 + Math.max(-20, Math.min(1060, v - lo)) * 0.96
  const v = passou ?? total
  const agCor = passou !== null ? X4_COR.vermelho : v === limite ? X4_COR.verde : X4_COR.tinta

  function por(peso: number) {
    if (parado || fase !== 'pesos') return
    if (total + peso > limite) {
      setPassou(total + peso)
      timers.depois(() => setPassou(null), 1300)
      onSay(`Passou de ${limite} g. O peso voltou.`)
      return
    }
    const next = { ...play, pesos: [...play.pesos, peso] }
    setPassou(null)
    if (total + peso === limite) return decide(next)
    onPlay(next)
    onSay(`Agora são ${total + peso} g.`)
  }
  function tirar(i: number) {
    if (parado || fase !== 'pesos') return
    const pesos = play.pesos.filter((_, j) => j !== i)
    onPlay({ ...play, pesos })
    onSay(`Tirou um peso. Agora são ${config.ja + pesos.reduce((a, b) => a + b, 0)} g.`)
  }
  const drag = useFaiscaDrag((item, alvo) => {
    if (alvo === 'caixa') por(Number(item.replace('peso-', '')))
  })

  const pergunta =
    fase === 'kg'
      ? `${config.kg} kg = ? g`
      : fase === 'pesos'
        ? 'Complete até a linha'
        : 'Quanto você acrescentou?'

  return (
    <div ref={ref} className="w-full min-w-0">
      <AreaX4 tema={T} altura={retrato ? 1320 : undefined} label="A balança de ponteiro">
        <div
          aria-hidden="true"
          style={{
            ...pos(60, 128, 1080, 172),
            borderRadius: 26,
            background: '#fff',
            boxShadow: `0 0 0 4px ${T.stepCru}`,
          }}
        />
        {Array.from({ length: 21 }, (_, i) => {
          const g = i * 50
          const alta = g % 100 === 0
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: as marcas da escala são fixas
              key={i}
              aria-hidden="true"
              style={{
                ...pos(120 + g * 0.96 - 2, alta ? 186 : 200, 4, alta ? 36 : 22),
                background: X4_COR.tinta,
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
              ...pos(120 + i * 96 - 70, 232, 140),
              display: retrato && i % 2 ? 'none' : undefined,
              ...BALOO,
              textAlign: 'center',
              fontSize: retrato ? 38 : 26,
              lineHeight: 1.1,
              color: X4_COR.tinta,
            }}
          >
            {lo + i * 100}
          </span>
        ))}
        <div
          aria-hidden="true"
          style={{ ...pos(112, 220, 976, 4), background: X4_COR.tinta, borderRadius: 2 }}
        />
        {fase !== 'kg' ? (
          <span
            role="img"
            aria-label={`Limite: ${limite} gramas`}
            className="fg-pop"
            style={{
              ...pos(px(limite) - 3, 140, 6, 86),
              background: X4_COR.vermelho,
              borderRadius: 3,
              zIndex: 3,
            }}
          />
        ) : null}
        <span
          role="status"
          aria-label={`O ponteiro marca ${v} gramas`}
          className={passou !== null ? 'fg-wrong' : undefined}
          style={{
            ...pos(Math.max(48, Math.min(1132 - 168, px(v) - 84)), 130, 168, 44),
            ...BALOO,
            borderRadius: 14,
            background: agCor,
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
            fontSize: retrato ? 37 : 30,
            zIndex: 4,
            transition: 'left .4s ease',
          }}
        >
          {v} g
        </span>
        <div
          aria-hidden="true"
          style={{
            ...pos(px(v) - 10, 172, 20, 50),
            zIndex: 4,
            transition: 'left .4s ease',
            pointerEvents: 'none',
          }}
        >
          <span
            style={{
              position: 'absolute',
              left: 7,
              top: 0,
              width: 6,
              height: 30,
              background: agCor,
            }}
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
          style={
            retrato
              ? {
                  position: 'absolute',
                  inset: 0,
                  transformOrigin: '0 0',
                  transform: 'translate(3px, -212px) scale(1.76)',
                  height: 528,
                }
              : undefined
          }
        >
          <svg
            width="1152"
            height="552"
            viewBox="0 0 1152 552"
            aria-hidden="true"
            className="absolute inset-0"
          >
            <rect
              x="96"
              y="452"
              width="500"
              height="36"
              rx="12"
              fill="#7d8aa3"
              stroke="#0f1a33"
              strokeWidth="3"
            />
            <rect x="140" y="488" width="412" height="40" rx="10" fill="#46536e" />
          </svg>
          <div
            data-fg-drop="caixa"
            aria-hidden="true"
            style={{
              ...pos(150, 452, 412, 112),
              borderRadius: '10px 10px 14px 14px',
              background: X4_COR.madeira,
              boxShadow: `inset 0 0 0 4px ${X4_COR.madeiraBorda}`,
            }}
          />
          <span
            aria-hidden="true"
            style={{
              ...pos(352, 520, 196, 36),
              ...NUNITO,
              borderRadius: 10,
              background: '#fff',
              boxShadow: `0 0 0 3px ${X4_COR.madeiraBorda}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              fontSize: 20,
              color: T.deep,
              zIndex: 6,
            }}
          >
            aguenta {config.kg} kg
          </span>
          <div
            role="img"
            aria-label={`Saco de ${config.ja} gramas, já na caixa`}
            className={marks.has('saco') ? 'fg-wrong' : undefined}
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
              style={{
                ...BALOO,
                top: 72,
                fontSize: config.ja >= 1000 ? 19 : 24,
                letterSpacing: config.ja >= 1000 ? -0.5 : undefined,
                color: '#3d2610',
              }}
            >
              {config.ja} g
            </span>
          </div>
          <div
            data-fg-drop="caixa"
            aria-hidden="true"
            style={{
              ...pos(290, 376, 266, 140),
              borderRadius: 18,
              zIndex: 2,
              background: fase === 'pesos' ? 'rgba(255,243,196,.7)' : 'transparent',
              boxShadow: fase === 'pesos' ? `inset 0 0 0 3px ${X4_COR.amarelo}` : 'none',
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
              className={marks.has('pesos') ? 'fg-wrong fg-pop' : 'fg-pop'}
              style={{
                ...pos(298 + (i % 4) * 64, 448 - Math.floor(i / 4) * 64, 72, 60),
                border: 0,
                padding: 0,
                background: 'transparent',
                cursor: 'pointer',
                zIndex: 8,
              }}
            >
              <Peso valor={peso} largura={72} altura={60} />
              <span
                aria-hidden="true"
                className="absolute right-0 left-0 text-center"
                style={{
                  ...NUNITO,
                  bottom: 6,
                  fontSize: 18,
                  color: '#0f1a33',
                  background: '#fff',
                  borderRadius: 9,
                  margin: '0 7px',
                  lineHeight: 1.08,
                }}
              >
                {peso} g
              </span>
            </button>
          ))}
        </div>
        <div
          style={
            retrato
              ? {
                  position: 'absolute',
                  inset: 0,
                  transformOrigin: '0 0',
                  transform: 'translate(-978px, 390px) scale(1.8)',
                  pointerEvents: 'none',
                }
              : undefined
          }
        >
          <span
            aria-hidden="true"
            style={{
              ...pos(640, 318, 500),
              ...BALOO,
              fontSize: 34,
              lineHeight: 1.1,
              color: T.deep,
              textAlign: 'center',
            }}
          >
            {pergunta}
          </span>
          {fase === 'pesos'
            ? config.pesos.slice(0, FONTE_X.length).map((peso, i) => {
                const bx = FONTE_X[i] ?? 640
                const bound = drag.bind(`peso-${peso}`, parado)
                const props = arrastavel(bound, {
                  ...pos(bx, 396, 200, 220),
                  pointerEvents: 'auto',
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
                        ...pos(bx, 396, 200, 220),
                        borderRadius: 26,
                        background: '#fff',
                        boxShadow: `0 0 0 3px ${T.edge}`,
                      }}
                    />
                    <span
                      aria-hidden="true"
                      style={{
                        ...pos(bx, 572, 200),
                        ...BALOO,
                        textAlign: 'center',
                        fontSize: 37,
                        color: T.deep,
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
                      <span className="absolute top-[44px] left-[40px]">
                        <Peso valor={peso} largura={120} altura={100} />
                      </span>
                    </button>
                  </div>
                )
              })
            : null}
          {fase === 'kg' ? (
            <CartasX4
              key="kg"
              opcoes={config.cartasKg}
              escolha={play.gramas}
              marks={marks}
              disabled={parado}
              tema={T}
              largura={150}
              altura={110}
              fonte={48}
              gap={22}
              onPick={(gramas) => decide({ ...play, gramas })}
              style={{ ...pos(640, 420), pointerEvents: 'auto' }}
            />
          ) : null}
          {fase === 'quanto' ? (
            <CartasX4
              key="quanto"
              opcoes={config.cartas}
              escolha={play.resposta}
              marks={marks}
              certa={disabled && play.resposta === limite - config.ja}
              disabled={parado}
              tema={T}
              largura={150}
              altura={110}
              fonte={48}
              gap={22}
              onPick={(resposta) => decide({ ...play, resposta })}
              style={{ ...pos(640, 420), pointerEvents: 'auto' }}
            />
          ) : null}
        </div>
      </AreaX4>
    </div>
  )
}
