'use client'

import {
  aulaConMedida,
  aulaConRetanguloLacuna,
  aulaConRetangulosAMedir,
} from '@sistemazero/core/activity-games/explorador/k5'
import {
  aulaContorno,
  aulaMesmoRetangulo,
  aulaRetangulos,
} from '@sistemazero/core/activity-games/explorador/x4'
import { useState } from 'react'
import { useTemporizadores } from './a1-pecas'
import { pos } from './a3-comum'
import { alvoDe, indiceDe, K5_COR, LacunaK5, PainelK5, TREME_K5, useLacunaAberta } from './k5-comum'
import { QuadroAula, registroCom, TecladoAula, temaAula, useTeclado } from './kit-aulas'
import { BALOO, NUNITO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 24 · O menor contorno (protótipo `C24-Retangulos`, o jogo do E18). Os quadradinhos se
 * arrumam nas linhas do controle (− e +); os que sobram ficam vermelhos e tracejados. “Guardar”
 * põe o retângulo na lista (o repetido e o girado a linha da lista treme). Momento 1: a lista já
 * traz 1 × 12 → 26. Com todos na lista, o desenho mostra o retângulo a medir com os 4 lados e o
 * teclado escreve o contorno na linha dele; depois, tocar no de menor contorno.
 */

const CX = 292
const CY = 470
const LST_X = 556
const LST_W = 312

export function RetangulosGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_retangulos'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const n = config.quadradinhos
  const medida = aulaConMedida(config)
  const total = aulaRetangulos(n).length
  const medir = aulaConRetangulosAMedir(config)
  const todos = [...config.prontos, ...play.lista]
  const listou = todos.length >= total
  const mede = (q: readonly [number, number]) =>
    play.registro[aulaConRetanguloLacuna(config, q)] === aulaContorno(q)
  // O retângulo a medir agora: o primeiro da lista (na ordem) ainda sem o contorno certo.
  const medindo = listou ? play.lista.findIndex((q) => !mede(q)) : -1
  const fase: 'listar' | 'medir' | 'escolher' = !listou
    ? 'listar'
    : medindo >= 0
      ? 'medir'
      : 'escolher'
  const passo = fase === 'listar' ? 0 : fase === 'medir' ? 1 : 2
  const [treme, setTreme] = useState<number | 'sobra' | null>(null)
  const timers = useTemporizadores()
  const l = play.linhas

  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, valor) => {
      if (parado) return
      decide({
        ...play,
        registro: registroCom(play.registro, indiceDe(alvo), valor, medir.length),
      })
    },
  })
  const atual = medindo >= 0 ? play.lista[medindo] : undefined
  const lacunaAtual = atual ? aulaConRetanguloLacuna(config, atual) : -1
  useLacunaAberta(teclado, parado || lacunaAtual < 0 ? null : alvoDe(lacunaAtual), 2)

  function tremer(alvo: number | 'sobra') {
    setTreme(alvo)
    timers.depois(() => setTreme(null), 900)
  }
  const fecha = (linhas: number) => n % linhas === 0
  const sobra = (linhas: number) => `Com ${linhas} linhas sobram quadradinhos: não fecha retângulo.`
  function mudar(delta: number) {
    if (parado) return
    if (fase === 'medir') return onSay(`Agora meça o ${medida} com o teclado.`)
    if (fase === 'escolher') return onSay(`Toque na lista no retângulo de menor ${medida}.`)
    const linhas = l + delta
    if (linhas < 1) return onSay('Precisa de pelo menos 1 linha.')
    if (linhas > config.linhasMax) return onSay('Com mais linhas, só gira os que já viu.')
    onPlay({ ...play, linhas, escolha: null })
    if (fecha(linhas)) onSay(`${linhas} ${linhas === 1 ? 'linha' : 'linhas'} de ${n / linhas}.`)
    else {
      onSay(sobra(linhas))
      tremer('sobra')
    }
  }
  function guardar() {
    if (parado) return
    if (fase !== 'listar')
      return onSay(
        fase === 'medir'
          ? `Todos já estão na lista. Agora meça o ${medida}.`
          : 'Todos já estão na lista.',
      )
    if (!fecha(l)) {
      onSay(sobra(l))
      tremer('sobra')
      return
    }
    const q: [number, number] = [l, n / l]
    const igual = todos.findIndex((x) => x[0] === q[0] && x[1] === q[1])
    if (igual >= 0) {
      onSay('Esse já está na lista.')
      tremer(igual)
      return
    }
    const girado = todos.findIndex((x) => aulaMesmoRetangulo(x, q))
    if (girado >= 0) {
      onSay('Esse já está na lista, só girou.')
      tremer(girado)
      return
    }
    decide({ ...play, lista: [...play.lista, q], escolha: null })
  }
  function tocaLinha(i: number) {
    if (parado) return
    if (fase === 'medir') return onSay(`Antes, meça todos os ${medida}s.`)
    decide({ ...play, escolha: i })
  }

  // O desenho: as linhas do controle, ou o retângulo a medir com os 4 lados.
  const z = n > 12 ? 16 : 38
  const R = atual ? atual[0] : l
  const cols = atual ? atual[1] : Math.ceil(n / R)
  const cheias = Math.floor(n / R)
  const W = cols * z
  const H = R * z
  const ox = Math.round(CX - W / 2)
  const oy = Math.round(CY - H / 2)
  const bordas = atual
    ? [
        { x: ox - 4, y: oy - 4, w: W + 8, h: 8 },
        { x: ox - 4, y: oy + H - 4, w: W + 8, h: 8 },
        { x: ox - 4, y: oy - 4, w: 8, h: H + 8 },
        { x: ox + W - 4, y: oy - 4, w: 8, h: H + 8 },
      ]
    : []
  const lados = atual
    ? [
        { x: ox + W / 2 - 28, y: oy - 48, n: atual[1] },
        { x: ox + W / 2 - 28, y: oy + H + 12, n: atual[1] },
        { x: ox - 62, y: oy + H / 2 - 18, n: atual[0] },
        { x: ox + W + 6, y: oy + H / 2 - 18, n: atual[0] },
      ]
    : []
  const botao = {
    ...BALOO,
    border: 0,
    borderRadius: 22,
    background: '#fff',
    color: tema.main,
    fontSize: 48,
    boxShadow: `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
    cursor: 'pointer',
  } as const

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
      <span
        aria-hidden="true"
        style={{ ...pos(44, 204), ...NUNITO, fontSize: 22, color: tema.deep }}
      >
        linhas
      </span>
      <button
        type="button"
        aria-label="Uma linha a menos"
        disabled={parado}
        onClick={() => mudar(-1)}
        className="active:translate-y-1"
        style={{ ...pos(122, 186, 72, 72), ...botao }}
      >
        −
      </button>
      <span
        role="status"
        aria-label={`${l} ${l === 1 ? 'linha' : 'linhas'}`}
        style={{
          ...pos(202, 186, 76, 72),
          ...BALOO,
          borderRadius: 22,
          background: tema.main,
          color: '#fff',
          display: 'grid',
          placeItems: 'center',
          fontSize: 48,
        }}
      >
        {l}
      </span>
      <button
        type="button"
        aria-label="Uma linha a mais"
        disabled={parado}
        onClick={() => mudar(1)}
        className="active:translate-y-1"
        style={{ ...pos(286, 186, 72, 72), ...botao }}
      >
        +
      </button>
      <button
        type="button"
        aria-label="Guardar"
        disabled={parado}
        onClick={guardar}
        className="flex items-center justify-center border-0 active:translate-y-1"
        style={{
          ...pos(374, 186, 166, 72),
          ...BALOO,
          gap: 8,
          borderRadius: 24,
          background: tema.main,
          color: '#fff',
          fontSize: 28,
          boxShadow: `0 7px 0 ${tema.step}`,
          cursor: 'pointer',
        }}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 3h11l3 3v15H5z" fill="#fff" />
          <rect x="8" y="3" width="7" height="5" fill={tema.main} />
          <rect x="8" y="13" width="8" height="5" rx="1" fill={tema.main} />
        </svg>
        Guardar
      </button>
      <span
        aria-hidden="true"
        style={{
          ...pos(44, 276, 496),
          ...NUNITO,
          textAlign: 'center',
          fontSize: 20,
          color: K5_COR.cinza,
        }}
      >
        {atual ? `${medida} de ${atual[0]} × ${atual[1]}` : `${n} quadradinhos`}
      </span>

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
              borderRadius: 5,
              background: fora ? K5_COR.vermelhoClaro : K5_COR.rosa,
              border: fora ? `3px dashed ${K5_COR.vermelho}` : `2px solid ${tema.step}`,
              transition: 'left .35s ease, top .35s ease',
              zIndex: 3,
              animation: fora && treme === 'sobra' ? TREME_K5 : undefined,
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
            background: K5_COR.amarelo,
            boxShadow: `0 0 0 2px ${K5_COR.amareloEscuro}`,
            zIndex: 4,
          }}
        />
      ))}
      {lados.map((d) => (
        <span
          key={`${d.x}-${d.y}`}
          aria-hidden="true"
          className="grid place-items-center"
          style={{
            ...pos(d.x, d.y, 56, 36),
            ...BALOO,
            borderRadius: 12,
            background: '#fff3c4',
            boxShadow: '0 0 0 2px #e8a317',
            fontSize: 26,
            color: K5_COR.tinta,
            zIndex: 5,
          }}
        >
          {d.n}
        </span>
      ))}

      <PainelK5 x={LST_X} y={186} w={LST_W} h={464} tema={tema} rotulo="lista" />
      <span
        aria-hidden="true"
        style={{
          ...pos(LST_X + 150, 194, 140),
          ...NUNITO,
          textAlign: 'right',
          fontSize: 18,
          color: tema.deep,
          zIndex: 3,
        }}
      >
        {medida}
      </span>
      {todos.map((q, i) => {
        const pronto = i < config.prontos.length
        const j = pronto ? -1 : aulaConRetanguloLacuna(config, q)
        const contorno = aulaContorno(q)
        const valor = pronto ? contorno : play.registro[j]
        const ok = valor === contorno
        const on = play.escolha === i
        const vence = on && disabled
        const mk = treme === i || marks.has(`linha-${i}`)
        const agora = fase === 'medir' && i - config.prontos.length === medindo
        const y = 228 + i * 104
        return (
          <div key={`${q[0]}x${q[1]}`}>
            <button
              type="button"
              aria-label={`${q[0]} por ${q[1]}${ok ? `, ${medida} ${contorno}` : ''}`}
              aria-pressed={on}
              disabled={parado}
              onClick={() => tocaLinha(i)}
              className="fg-pop border-0 p-0"
              style={{
                ...pos(LST_X + 12, y, LST_W - 24, 88),
                borderRadius: 20,
                cursor: 'pointer',
                zIndex: 4,
                background: vence
                  ? K5_COR.verdeClaro
                  : mk
                    ? K5_COR.vermelhoClaro
                    : agora
                      ? '#fffbe9'
                      : '#fff',
                boxShadow: vence
                  ? `0 0 0 4px ${K5_COR.verde}`
                  : mk
                    ? `0 0 0 4px ${K5_COR.vermelho}`
                    : agora
                      ? `0 0 0 3px ${K5_COR.amarelo}`
                      : on
                        ? `0 0 0 4px ${tema.main}`
                        : `0 0 0 2px ${tema.edge}`,
                animation: mk ? TREME_K5 : undefined,
              }}
            >
              <span
                aria-hidden="true"
                className="absolute flex items-center whitespace-nowrap"
                style={{
                  ...BALOO,
                  left: 14,
                  top: 0,
                  height: 88,
                  fontSize: 34,
                  color: K5_COR.tinta,
                }}
              >
                {q[0]} × {q[1]}
              </span>
              <span
                aria-hidden="true"
                className="absolute flex items-center"
                style={{ ...BALOO, left: 130, top: 0, height: 88, fontSize: 30, color: tema.main }}
              >
                →
              </span>
            </button>
            <LacunaK5
              teclado={teclado}
              alvo={pronto ? `pronto-${i}` : alvoDe(j)}
              caixas={2}
              max={2}
              valor={valor}
              errada={!pronto && marks.has(`lacuna-${j}`)}
              certa={ok || disabled}
              tema={tema}
              left={LST_X + 12 + 170}
              top={y + 11}
              largura={50}
              altura={66}
              tamanho={40}
              disabled={parado || pronto || fase !== 'medir' || ok}
              rotulo={`Contorno de ${q[0]} × ${q[1]}`}
            />
          </div>
        )
      })}
      <TecladoAula teclado={teclado} tema={tema} disabled={parado} />
    </QuadroAula>
  )
}
