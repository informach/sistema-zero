'use client'

import {
  visSepChave,
  visSepDistribuicao,
  visSepFala,
  visSepFilas,
  visSepListar,
  visSepPosicoes,
} from '@sistemazero/core/activity-games/explorador/w3'
import { useEffect, useRef, useState } from 'react'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import {
  acertouN1,
  confirmadaN1,
  indiceN1,
  LacunaN1,
  N1_PULA,
  N1_TREME,
  N1Estilos,
  TecladoN1,
  TextoN1,
  useLacunaN1,
} from './n1-comum'
import type { ExploradorGameProps } from './tipos'
import { W3_APAGADO } from './w3-comum'
import { useX2Arrasto, useX2Treme } from './x2-comum'

/**
 * Visionário · Aula 33 · Peças iguais e separadores (protótipo `V33-Repeticao`; o brinquedo do A19
 * do Arquiteto, copiado e adaptado). 3 caixas no alto; embaixo uma fila de até 8 posições; 2
 * separadores numa bandeja. A pessoa põe os 2 separadores (toca no separador e depois na posição,
 * ou arrasta); as outras posições viram peças e as caixas mostram quantas ficaram em cada uma.
 * Momento 1: cada fila nova entra na lista (a repetida é recusada) e, com 3, “8 × 7 ÷ 2 = ☐☐”.
 * Momento 2: monta uma fila e digita “filas = ☐☐”.
 */

/** As coordenadas do protótipo (posições de 84 com passo 92, para caber 8), menos 24 e 112. */
const SX = 40
const SY = 224
const SLOT = 84
const STEP = 92
const SW = 56
const BOX_Y = 82
const BOX_H = 124
const TRAY_X = [40, 120] as const
const TRAY_Y = 358
const OBJ = '#ff8a3d'
const OBJ_BORDA = '#c95f17'
const LISTA_X = 238
const LISTA_Y = 344
const DIREITA = 796
/** Quanto tempo a fila que entrou na lista (ou foi recusada) fica à vista antes de esvaziar. */
const MOSTRA_MS = 1200

/**
 * O passo e o tamanho de cada posição da fila. Até 8 posições, os do protótipo (`STEP`, `SLOT`).
 * Com a fila longa do Realizador (`filaLonga`: 9 ou 10 posições), o passo diminui para a fila caber
 * no mesmo espaço, antes do texto da direita (a peça de 56 e o separador continuam cabendo).
 */
function geometriaDaFila(P: number): Readonly<{ STEP: number; SLOT: number }> {
  if (P <= 8) return { STEP, SLOT }
  const passo = Math.floor((DIREITA - 28 - SX) / P)
  return { STEP: passo, SLOT: passo - 8 }
}

type Seps = readonly [number | null, number | null]

export function VisSeparadoresGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_vis_separadores'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const P = visSepPosicoes(config)
  // Até 8 posições, os mesmos números do protótipo; a fila longa aperta o passo.
  const { STEP, SLOT } = geometriaDaFila(P)
  const total = visSepFilas(config)
  const meta = visSepListar(config)
  const passou = disabled && play.registro[0] != null
  const acertou = acertouN1(marks, play, passou)
  const cheia = m1 && play.lista.length >= meta
  const [sel, setSel] = useState<0 | 1 | null>(null)
  /** A fila que acabou de entrar na lista (ou foi recusada), à vista por um instante. */
  const [mostra, setMostra] = useState<{ seps: Seps; chip: number | null } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const [treme, tremer] = useX2Treme()

  // “Caixa vazia vale”: o servidor marca e a fila vira a de uma caixa só (6, 0, 0).
  const vazia = marks.has('vazia')
  const base: Seps = vazia ? [P - 2, P - 1] : play.seps
  // A marca do servidor manda no que está à vista (a fila que acabou de entrar sai da mesa).
  const vista: Seps = vazia ? base : (mostra?.seps ?? base)
  const d = visSepDistribuicao(P, vista)
  const parada = parado || acertou || cheia

  const ok = acertou || confirmadaN1(play.registro, 0, marks)
  const aberta = parado || ok ? null : m1 ? (cheia ? 0 : null) : play.montou ? 0 : null
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({
        ...play,
        seps: base,
        registro: registroCom(play.registro, indiceN1(alvo), numero, 1),
      }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, 2)

  function mostrar(seps: Seps, chip: number | null) {
    if (timer.current) clearTimeout(timer.current)
    setMostra({ seps, chip })
    timer.current = setTimeout(() => setMostra(null), MOSTRA_MS)
  }
  function limpa() {
    if (timer.current) clearTimeout(timer.current)
    setMostra(null)
  }

  function toque(id: 0 | 1) {
    if (parada) return
    limpa()
    if (sel === id) {
      setSel(null)
      if (base[id] != null) tira(id)
      return
    }
    setSel(id)
    onSay(base[id] != null ? visSepFala.escolheuNaFila : visSepFala.escolheu)
  }
  function tira(id: 0 | 1) {
    const seps: [number | null, number | null] = [base[0], base[1]]
    seps[id] = null
    setSel(null)
    onPlay({ ...play, seps })
    onSay(visSepFala.voltou)
  }
  function tocaSlot(k: number) {
    if (parada) return
    limpa()
    if (sel === null) return onSay(visSepFala.semSeparador)
    coloca(sel, k)
  }
  function coloca(id: 0 | 1, k: number) {
    if (parada) return
    setSel(null)
    if (base[id === 0 ? 1 : 0] === k) {
      tremer(`slot-${k}`)
      return onSay(visSepFala.mesmaPosicao)
    }
    const seps: [number | null, number | null] = [base[0], base[1]]
    seps[id] = k
    const fila = visSepDistribuicao(P, seps)
    if (!fila) {
      onPlay({ ...play, seps })
      return onSay(visSepFala.outro)
    }
    if (!m1) {
      if (!play.montou) return decide({ ...play, seps, montou: true })
      onPlay({ ...play, seps })
      return onSay(visSepFala.esta(fila))
    }
    const vazio: Seps = [null, null]
    const indice = play.lista.findIndex((f) => visSepChave(f) === visSepChave(seps))
    if (indice >= 0) {
      mostrar(seps, indice)
      onPlay({ ...play, seps: vazio })
      return onSay(
        play.lista[indice]?.[0] === seps[0] ? visSepFala.repetida(fila) : visSepFala.trocada(fila),
      )
    }
    const lista = [...play.lista, [seps[0] ?? 0, seps[1] ?? 0] as const]
    // A última fila da lista fica na mesa (como no protótipo); as outras esvaziam num instante.
    mostrar(seps, null)
    if (lista.length >= meta) return decide({ ...play, seps, lista })
    onPlay({ ...play, seps: vazio, lista })
    onSay(visSepFala.nova(fila))
  }

  const sepXY = (id: 0 | 1) => {
    const p = vista[id]
    return p != null ? { x: SX + p * STEP + (SLOT - SW) / 2, y: SY } : { x: TRAY_X[id], y: TRAY_Y }
  }
  /** Em que posição da fila o separador cai se for solto agora. */
  function alvoDe(item: string, dx: number, dy: number): number | null {
    const de = sepXY(item === 's1' ? 1 : 0)
    const cx = de.x + dx + SW / 2
    const cy = de.y + dy + SLOT / 2
    let melhor = -1
    let dist = Number.POSITIVE_INFINITY
    for (let k = 0; k < P; k++) {
      const q = Math.hypot(cx - (SX + k * STEP + SLOT / 2), cy - (SY + SLOT / 2))
      if (q < dist) {
        dist = q
        melhor = k
      }
    }
    return dist < 70 ? melhor : null
  }
  const arrasto = useX2Arrasto((item, dx, dy) => {
    if (parada) return
    limpa()
    const id = item === 's1' ? 1 : 0
    const lugar = alvoDe(item, dx, dy)
    if (lugar !== null) coloca(id, lugar)
    else if (base[id] != null) tira(id)
  })
  const aceso = arrasto.previa(alvoDe)

  const W = P * STEP - 8
  const bw = Math.round((W - 32) / 3)
  const passo = acertou
    ? (config.plano?.length ?? 3)
    : m1
      ? cheia
        ? 2
        : play.lista.length
          ? 1
          : 0
      : play.montou
        ? 1
        : 0
  const quer = sel !== null && !parada
  const n = play.lista.length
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
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          aria-hidden="true"
          className="flex flex-col items-center justify-center"
          style={{
            ...em(SX + i * (bw + 16), BOX_Y, bw, BOX_H),
            boxSizing: 'border-box',
            borderRadius: '10px 10px 26px 26px',
            background: '#ffffff',
            boxShadow: d
              ? `0 0 0 4px ${tema.main}, 0 6px 0 4px ${tema.step}`
              : `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
            gap: 2,
            zIndex: 5,
          }}
        >
          <span style={{ ...NUNITO, fontSize: 17, color: '#5b6880' }}>{`caixa ${i + 1}`}</span>
          <span style={{ ...BALOO, fontSize: 46, lineHeight: 1, color: tema.deep }}>
            {d ? d[i] : '?'}
          </span>
          <span className="flex" style={{ gap: 5, height: 20 }}>
            {Array.from({ length: d?.[i] ?? 0 }, (_, j) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: as bolinhas da caixa são iguais
                key={j}
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  background: OBJ,
                  boxShadow: `inset 0 0 0 3px ${OBJ_BORDA}`,
                }}
              />
            ))}
          </span>
        </div>
      ))}

      {Array.from({ length: P }, (_, k) => {
        const sep = vista.includes(k)
        const obj = Boolean(d) && !sep
        const livre = quer && !sep
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as posições da fila são fixas
            key={k}
            type="button"
            data-fg-alvo={aceso === k ? '' : undefined}
            aria-label={`Posição ${k + 1}, ${sep ? 'separador' : obj ? 'peça' : 'vazia'}`}
            disabled={parado}
            onClick={() => tocaSlot(k)}
            className="grid place-items-center p-0"
            style={{
              ...em(SX + k * STEP, SY, SLOT, SLOT),
              boxSizing: 'border-box',
              border: `4px dashed ${livre ? '#e8a317' : obj || sep ? 'transparent' : tema.edge}`,
              borderRadius: 20,
              background: livre ? COR.amareloClaro : obj ? '#fff7ef' : '#ffffff',
              cursor: parado ? 'default' : 'pointer',
              animation: treme === `slot-${k}` ? N1_TREME : undefined,
              zIndex: 6,
            }}
          >
            {obj ? (
              <svg width="56" height="56" viewBox="0 0 62 62" aria-hidden="true">
                <circle cx="31" cy="31" r="27" fill={OBJ} stroke={OBJ_BORDA} strokeWidth="4" />
                <circle cx="22" cy="21" r="7" fill="#ffffff" fillOpacity=".45" />
              </svg>
            ) : null}
          </button>
        )
      })}
      {Array.from({ length: P }, (_, k) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: os números da fila são fixos
          key={k}
          aria-hidden="true"
          style={{
            ...NUNITO,
            ...em(SX + k * STEP, SY + SLOT + 8, SLOT),
            textAlign: 'center',
            fontSize: 15,
            color: '#8090a8',
            zIndex: 6,
          }}
        >
          {k + 1}
        </span>
      ))}

      <span
        aria-hidden="true"
        style={{
          ...em(TRAY_X[0] - 10, TRAY_Y - 10, 156, 104),
          borderRadius: 22,
          background: tema.bg,
          boxShadow: `inset 0 0 0 3px ${tema.edge}`,
          zIndex: 4,
        }}
      />
      <span
        aria-hidden="true"
        style={{
          ...NUNITO,
          ...em(TRAY_X[0] - 10, TRAY_Y + 100, 156),
          textAlign: 'center',
          fontSize: 17,
          color: tema.deep,
          zIndex: 4,
        }}
      >
        separadores
      </span>
      {([0, 1] as const).map((id) => {
        const item = id === 0 ? 's0' : 's1'
        const bind = arrasto.bind(item, parada)
        const arrastando = arrasto.arrasto?.item === item
        const pos = sepXY(id)
        const escolhido = sel === id
        const onde = vista[id]
        return (
          <button
            key={id}
            type="button"
            aria-label={`Separador ${id + 1}, ${onde != null ? `na posição ${onde + 1}` : 'na bandeja'}`}
            aria-pressed={escolhido}
            disabled={parado}
            onPointerDown={bind.onPointerDown}
            onPointerMove={bind.onPointerMove}
            onPointerUp={bind.onPointerUp}
            onPointerCancel={bind.onPointerCancel}
            onClick={arrasto.toque(() => toque(id))}
            className="grid place-items-center border-0 p-0"
            style={{
              ...em(
                pos.x + (arrastando ? (arrasto.arrasto?.dx ?? 0) : 0),
                pos.y + (arrastando ? (arrasto.arrasto?.dy ?? 0) : 0),
                SW,
                SLOT,
              ),
              borderRadius: 16,
              background: escolhido ? COR.amareloClaro : '#ffffff',
              boxShadow: escolhido
                ? `0 0 0 5px ${COR.tinta}, 0 6px 0 5px ${COR.tinta}`
                : `0 0 0 3px ${tema.main}, 0 6px 0 3px ${tema.step}`,
              cursor: parado ? 'default' : 'grab',
              touchAction: 'none',
              transform: arrastando ? 'scale(1.08) rotate(-4deg)' : undefined,
              zIndex: arrastando ? 50 : 20,
            }}
          >
            <span
              aria-hidden="true"
              style={{ width: 13, height: 64, borderRadius: 7, background: COR.tinta }}
            />
          </button>
        )
      })}

      {m1 ? (
        <>
          <span
            style={{
              ...NUNITO,
              ...em(LISTA_X, LISTA_Y),
              fontSize: 20,
              color: tema.deep,
              zIndex: 6,
            }}
          >
            {n ? `Lista: ${n} de ${meta} filas` : `Lista: monte ${meta} filas diferentes`}
          </span>
          <ul
            aria-label="Lista de filas"
            className="m-0 flex list-none flex-wrap p-0"
            style={{ ...em(LISTA_X, LISTA_Y + 32, 520), gap: 10, zIndex: 6 }}
          >
            {play.lista.map((f, i) => {
              const dist = visSepDistribuicao(P, f) ?? [0, 0, 0]
              const tremendo = mostra?.chip === i
              return (
                <li
                  key={visSepChave(f)}
                  className="grid place-items-center"
                  style={{
                    ...BALOO,
                    width: 160,
                    height: 60,
                    borderRadius: 18,
                    background: '#ffffff',
                    boxShadow: tremendo ? `0 0 0 4px ${COR.vermelho}` : `0 0 0 3px ${tema.main}`,
                    fontSize: 30,
                    color: COR.tinta,
                    animation: tremendo
                      ? N1_TREME
                      : i === play.lista.length - 1 && mostra && mostra.chip === null
                        ? N1_PULA
                        : undefined,
                  }}
                >
                  {dist.join(' · ')}
                </li>
              )
            })}
          </ul>
        </>
      ) : null}

      <div className="flex flex-col" style={{ ...em(DIREITA, 82, 340), gap: 2, zIndex: 6 }}>
        <span style={{ ...BALOO, fontSize: 26, lineHeight: 1.1, color: tema.deep }}>
          {`${config.pecas} peças iguais, 3 caixas`}
        </span>
        <span style={{ ...NUNITO, fontSize: 18, color: '#46536e' }}>caixa vazia vale</span>
      </div>
      <TextoN1
        left={DIREITA}
        top={158}
        altura={70}
        tamanho={m1 ? 36 : 38}
        cor={m1 && !cheia && !acertou ? W3_APAGADO : COR.tinta}
      >
        {m1 ? `${P} × ${P - 1} ÷ 2 =` : 'filas ='}
      </TextoN1>
      {m1 && !cheia && !acertou ? null : (
        <LacunaN1
          teclado={teclado}
          alvo="lacuna-0"
          caixas={2}
          max={2}
          valor={acertou ? total : play.registro[0]}
          errada={marks.has('lacuna-0')}
          certa={ok}
          tema={tema}
          left={m1 ? DIREITA + 200 : DIREITA + 140}
          top={158}
          largura={m1 ? 50 : 54}
          disabled={parado || aberta !== 0}
          rotulo={m1 ? 'Total' : 'Filas'}
        />
      )}
      <span role="status" className="sr-only">
        {d ? `As caixas ficaram com ${d.join(', ')}.` : 'A fila ainda não tem os 2 separadores.'}
      </span>
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={844}
        top={244}
        escala={0.95}
      />
    </QuadroAula>
  )
}
