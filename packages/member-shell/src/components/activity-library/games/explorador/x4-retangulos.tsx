'use client'

import {
  aulaContorno,
  aulaMesmoRetangulo,
  aulaRetangulos,
} from '@sistemazero/core/activity-games/explorador/x4'
import { useEffect, useRef, useState } from 'react'
import { useTemporizadores } from './a1-pecas'
import { pos } from './a3-comum'
import { BALOO, NUNITO, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { AreaX4, BotaoX4, TREME_X4, VINHO, X4_COR } from './x4-pecas'

/**
 * Aula 18 · O menor contorno (protótipo `E18-Retangulos`). Os quadradinhos e o controle de linhas
 * (− e +): com as linhas que fecham, formam o retângulo; com as que não fecham, os que sobram ficam
 * tracejados. “Guardar” põe o retângulo na lista e um contador percorre o contorno (decide: o
 * servidor diz o contorno e, com todos na lista, a marca `etapa-2`). O mesmo retângulo deitado “só
 * girou”. Com todos na lista, tocar na linha de menor contorno.
 */

const T = VINHO
/** O ritmo do contador do contorno (um lado de quadradinho por passo). */
const PASSO_CONTORNO = 95

type Ret = readonly [number, number]

export function RetangulosGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_retangulos'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const [painel, estreito] = useRetrato(740)
  const lx = estreito ? 44 : 676
  const ly = estreito ? 654 : 128
  const larguraLista = estreito ? 604 : 476
  const n = config.quadradinhos
  const l = play.linhas
  const lista = play.lista
  const todos = aulaRetangulos(n).length
  const menor = Math.min(...aulaRetangulos(n).map(aulaContorno))
  const z = Math.min(46, Math.floor(576 / n))
  const [conta, setConta] = useState<{ i: number; k: number } | null>(null)
  const [treme, setTreme] = useState<number | 'sobra' | null>(null)
  const timers = useTemporizadores()
  const antes = useRef(lista.length)

  // Um retângulo novo na lista: o contador percorre o contorno, um lado de quadradinho por vez.
  useEffect(() => {
    const cresceu = lista.length > antes.current
    antes.current = lista.length
    const novo = lista.at(-1)
    if (!cresceu || !novo) return
    const i = lista.length - 1
    const p = aulaContorno(novo)
    timers.limpar()
    setConta({ i, k: 0 })
    for (let k = 1; k <= p; k++) timers.depois(() => setConta({ i, k }), k * PASSO_CONTORNO)
    timers.depois(() => setConta(null), p * PASSO_CONTORNO + 600)
  }, [lista, timers])

  const fecha = (linhas: number) => n % linhas === 0
  const sobraMsg = (linhas: number) =>
    `Com ${linhas} linhas sobram quadradinhos: não fecha retângulo.`
  function tremer(alvo: number | 'sobra') {
    setTreme(alvo)
    timers.depois(() => setTreme(null), 900)
  }
  function mudar(dl: number) {
    if (parado) return
    const novo = l + dl
    if (novo < 1) return onSay('Precisa de pelo menos 1 linha.')
    if (novo > config.linhasMax) return onSay('Com mais linhas não cabe.')
    if (conta) {
      timers.limpar()
      setConta(null)
    }
    onPlay({ ...play, linhas: novo })
    onSay(
      fecha(novo) ? `${novo} ${novo === 1 ? 'linha' : 'linhas'} de ${n / novo}.` : sobraMsg(novo),
    )
  }
  function guardar() {
    if (parado) return
    if (!fecha(l)) {
      onSay(sobraMsg(l))
      tremer('sobra')
      return
    }
    const novo: Ret = [l, n / l]
    const igual = lista.findIndex((q) => q[0] === novo[0] && q[1] === novo[1])
    if (igual >= 0) {
      onSay('Esse já está na lista.')
      tremer(igual)
      return
    }
    const girou = lista.findIndex((q) => aulaMesmoRetangulo(q, novo))
    if (girou >= 0) {
      onSay('Esse já está na lista, só girou.')
      tremer(girou)
      return
    }
    decide({ ...play, lista: [...lista, novo], escolha: null })
  }

  // O retângulo do controle (ou o que está sendo contado).
  const contando = conta ? lista[conta.i] : undefined
  const R = contando ? contando[0] : l
  const cols = Math.ceil(n / R)
  const cheias = Math.floor(n / R)
  const W = cols * z
  const H = R * z
  const ox = Math.round(346 - W / 2)
  const oy = Math.round(420 - H / 2)
  const bordas: { x: number; y: number; w: number; h: number }[] = []
  if (contando && conta) {
    const c = contando[1]
    const seg: typeof bordas = []
    for (let j = 0; j < c; j++) seg.push({ x: ox + j * z, y: oy - 4, w: z, h: 8 })
    for (let j = 0; j < R; j++) seg.push({ x: ox + c * z - 4, y: oy + j * z, w: 8, h: z })
    for (let j = c - 1; j >= 0; j--) seg.push({ x: ox + j * z, y: oy + R * z - 4, w: z, h: 8 })
    for (let j = R - 1; j >= 0; j--) seg.push({ x: ox - 4, y: oy + j * z, w: 8, h: z })
    bordas.push(...seg.slice(0, conta.k))
  }
  const passo = todos > 3 ? 118 : 156
  const alturaLinha = todos > 3 ? 108 : 136
  const botaoMenor = {
    ...BALOO,
    border: 0,
    borderRadius: 22,
    background: '#fff',
    color: T.main,
    fontSize: 48,
    boxShadow: `0 0 0 3px ${T.edge}, 0 6px 0 3px ${T.edgeCru}`,
    cursor: 'pointer',
  } as const

  return (
    <div ref={painel} className="w-full min-w-0">
      <AreaX4
        largura={estreito ? 644 : undefined}
        altura={estreito ? 1078 : undefined}
        tema={T}
        label="Os retângulos dos quadradinhos"
      >
        <span
          aria-hidden="true"
          style={{ ...pos(48, 150), ...NUNITO, fontSize: 24, color: T.deep }}
        >
          linhas
        </span>
        <button
          type="button"
          aria-label="Uma linha a menos"
          disabled={parado}
          onClick={() => mudar(-1)}
          className="transition active:translate-y-1"
          style={{ ...pos(136, 128, 76, 76), ...botaoMenor }}
        >
          −
        </button>
        <span
          role="status"
          aria-label={`${l} ${l === 1 ? 'linha' : 'linhas'}`}
          style={{
            ...pos(222, 128, 84, 76),
            ...BALOO,
            borderRadius: 22,
            background: T.main,
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            fontSize: 50,
          }}
        >
          {l}
        </span>
        <button
          type="button"
          aria-label="Uma linha a mais"
          disabled={parado}
          onClick={() => mudar(1)}
          className="transition active:translate-y-1"
          style={{ ...pos(316, 128, 76, 76), ...botaoMenor }}
        >
          +
        </button>
        <BotaoX4
          tema={T}
          label="Guardar"
          disabled={parado}
          onClick={guardar}
          style={{ ...pos(424, 128, 220, 76), fontSize: 32, borderRadius: 24 }}
        >
          <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 3h11l3 3v15H5z" fill="#fff" />
            <rect x="8" y="3" width="7" height="5" fill={T.mainCru} />
            <rect x="8" y="13" width="8" height="5" rx="1" fill={T.mainCru} />
          </svg>
          Guardar
        </BotaoX4>

        {Array.from({ length: n }, (_, i) => {
          const col = Math.floor(i / R)
          const row = i % R
          const fora = col >= cheias
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: os quadradinhos são iguais
              key={i}
              aria-hidden="true"
              data-sobra={fora ? '1' : undefined}
              style={{
                ...pos(ox + col * z, oy + row * z, z, z),
                boxSizing: 'border-box',
                borderRadius: 6,
                background: fora ? X4_COR.vermelhoClaro : X4_COR.rosa,
                border: fora ? `3px dashed ${X4_COR.vermelho}` : `2px solid ${T.stepCru}`,
                transition: 'left .35s ease, top .35s ease',
                zIndex: 3,
                animation: fora && treme === 'sobra' ? TREME_X4 : undefined,
              }}
            />
          )
        })}
        {bordas.map((b) => (
          <span
            key={`${b.x}-${b.y}-${b.w}`}
            aria-hidden="true"
            style={{
              ...pos(b.x, b.y, b.w, b.h),
              borderRadius: 4,
              background: X4_COR.amarelo,
              boxShadow: '0 0 0 2px #b98100',
              zIndex: 4,
            }}
          />
        ))}
        {!conta && !fecha(l) && (
          <span
            style={{
              ...pos(52, 594, 590),
              ...BALOO,
              textAlign: 'center',
              fontSize: 28,
              color: T.deep,
            }}
          >
            Sobrou! Mude as linhas.
          </span>
        )}
        {conta ? (
          <span
            aria-hidden="true"
            style={{
              ...pos(52, 594, 590),
              ...BALOO,
              textAlign: 'center',
              fontSize: 34,
              lineHeight: 1.1,
              color: T.main,
            }}
          >
            contorno: {conta.k}
          </span>
        ) : null}

        <div
          aria-hidden="true"
          style={{
            ...pos(lx, ly, larguraLista, 520),
            borderRadius: 26,
            background: '#fff',
            boxShadow: `0 0 0 3px ${T.edge}`,
          }}
        />
        <span
          aria-hidden="true"
          style={{ ...pos(lx + 18, ly + 4), ...NUNITO, fontSize: 22, color: T.deep }}
        >
          Lista · {lista.length} de {todos}
        </span>
        <span
          aria-hidden="true"
          style={{
            ...pos(lx + larguraLista - 166, ly + 4, 136),
            ...NUNITO,
            fontSize: 23,
            color: T.deep,
            textAlign: 'right',
          }}
        >
          Contorno
        </span>
        {lista.map((q, i) => {
          const [r, c] = q
          const p = aulaContorno(q)
          const m = Math.min(150 / c, (alturaLinha - 40) / r, 30)
          const w = c * m
          const h = r * m
          const mx = 16 + (150 - w) / 2
          const my = (alturaLinha - h) / 2
          const on = play.escolha === i
          const ok = on && disabled && p === menor
          const mk = treme === i || (on && marks.has(`linha-${i}`))
          return (
            <button
              key={`${r}x${c}`}
              type="button"
              aria-label={`${r} por ${c}, contorno ${p}`}
              aria-pressed={on}
              disabled={parado}
              onClick={() => decide({ ...play, escolha: i })}
              className="fg-pop"
              style={{
                ...pos(lx + 16, ly + 48 + i * passo, larguraLista - 32, alturaLinha),
                border: 0,
                padding: 0,
                borderRadius: 22,
                cursor: 'pointer',
                background: ok ? X4_COR.verdeClaro : mk ? X4_COR.vermelhoClaro : '#fff',
                boxShadow: ok
                  ? `0 0 0 4px ${X4_COR.verde}`
                  : mk
                    ? `0 0 0 4px ${X4_COR.vermelho}`
                    : on
                      ? `0 0 0 4px ${T.main}`
                      : `0 0 0 2px ${T.edge}`,
                animation: mk ? TREME_X4 : undefined,
              }}
            >
              {Array.from({ length: r * c }, (_, j) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: os quadradinhos da miniatura
                  key={j}
                  aria-hidden="true"
                  className="absolute"
                  style={{
                    left: Math.round(mx + (j % c) * m),
                    top: Math.round(my + Math.floor(j / c) * m),
                    width: Math.ceil(m),
                    height: Math.ceil(m),
                    boxSizing: 'border-box',
                    background: X4_COR.rosa,
                    border: `1.5px solid ${T.stepCru}`,
                  }}
                />
              ))}
              <span
                aria-hidden="true"
                className="absolute"
                style={{
                  ...BALOO,
                  left: estreito ? 216 : 181,
                  top: alturaLinha / 2 - 30,
                  width: estreito ? 170 : 128,
                  textAlign: 'center',
                  fontSize: estreito ? 34 : 26,
                  lineHeight: 1.15,
                  color: X4_COR.tinta,
                }}
              >
                {/* O sinal de vezes só chega na aula 22. */}
                {r === 1 ? '1 linha' : `${r} linhas`}
                <br />
                de {c}
              </span>
              <span
                aria-hidden="true"
                className="absolute"
                style={{
                  ...BALOO,
                  right: 16,
                  top: alturaLinha / 2 - 40,
                  width: 100,
                  height: 80,
                  borderRadius: 20,
                  background: '#fde1ee',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 50,
                  color: T.main,
                }}
              >
                {p}
              </span>
            </button>
          )
        })}
      </AreaX4>
    </div>
  )
}
