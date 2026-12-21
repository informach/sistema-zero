'use client'

import { invUrnaCheia, invUrnaConta } from '@sistemazero/core/activity-games/explorador/n2'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { useTemporizadores } from './a1-pecas'
import { pos } from './a3-comum'
import { TextoK5, useLacunaAberta } from './k5-comum'
import { LacunaFracao, QuadroAula, temaAula, useTeclado } from './kit-aulas'
import { BALOO } from './m1-pecas'
import {
  N2_COR,
  N2_DENTRO,
  N2_PULA,
  N2Estilos,
  porqueAberto,
  RotuloN2,
  TecladoN2,
} from './n2-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * Inventor · Aula 16 · A urna (protótipo `I16-Urna`, nova). Uma urna transparente com as peças A
 * (amarelas) e B (azuis) e, ao lado, o lugar “fora da urna”. As chances são lacunas de fração do
 * kit (`LacunaFracao`): numerador em cima, denominador embaixo; o teclado preenche uma de cada vez
 * (primeiro em cima; tocar numa das duas escolhe qual preencher) e confere quando as duas estão
 * cheias. 1º: “1ª ser A: ☐/☐” (no momento 2 já vem escrita). 2º: tirar uma A: tocar nela,
 * arrastá-la para fora ou o botão “tirar uma A”; ela sai e não volta (tocar numa B, a tela
 * recusa). “2ª ser A: ☐/☐”. 3º: “as duas: 2/7 × 1/6 = ☐/☐”. A fração errada (`fracao-<k>`)
 * treme e fica vermelha; o teclado volta para o numerador dela. Medidas: as da página do protótipo.
 *
 * Desvio do protótipo (medida): as três frações do kit são mais altas que as do protótipo, então a
 * 1ª e a 2ª ficam lado a lado em cima e “as duas” embaixo (no protótipo, as três em coluna).
 */

const PC = 72
const COLS = [84, 174, 264] as const
const ROWS = [560, 480, 400, 320] as const
const TRAY = { x: 372, y: 470, w: 84, h: 176 } as const
const FORA = [TRAY.x + 6, TRAY.y + 92] as const
const COR_A = '#ffc02e'
const COR_A2 = '#b98100'
const COR_B = '#4f86f7'
const COR_B2 = '#1f4fbf'
/** As frações (página do protótipo): a 1ª e a 2ª lado a lado; “as duas” embaixo. */
const FRACAO = [
  { x: 494, y: 216 },
  { x: 674, y: 216 },
  { x: 674, y: 432 },
] as const
const ROTULOS = ['1ª ser A', '2ª ser A'] as const

const slot = (i: number) => [COLS[i % 3] ?? 84, ROWS[Math.floor(i / 3)] ?? 320] as const

type Par = readonly [number | null, number | null]

/** Uma fração escrita pequena (a 1ª e a 2ª, na linha “as duas”). */
function Mini({
  par,
  x,
  y,
  cor,
  rotulo,
}: Readonly<{ par: Par | null; x: number; y: number; cor: string; rotulo: string }>) {
  const n = par?.[0] ?? '?'
  const d = par?.[1] ?? '?'
  return (
    <span
      role="img"
      aria-label={`${rotulo}: ${n}/${d}`}
      className="flex flex-col items-center"
      style={{
        ...pos(x, y, 52),
        ...BALOO,
        fontSize: 30,
        lineHeight: '34px',
        color: cor,
        zIndex: 6,
      }}
    >
      <span>{n}</span>
      <span style={{ width: 44, height: 4, borderRadius: 2, background: cor }} />
      <span>{d}</span>
    </span>
  )
}

export function InvUrnaGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_inv_urna'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const { a, total } = invUrnaConta(config.urna)
  const pronta = config.primeiraPronta
  const timers = useTemporizadores()
  const [treme, setTreme] = useState<number | null>(null)

  /** A fração `k` está certa: escrita inteira e sem a marca de errada (ou já vem pronta). */
  const ok = (k: number) =>
    (k === 0 && pronta) ||
    (invUrnaCheia(play.fracoes[k] ?? [null, null]) && !marks.has(`fracao-${k}`))
  const fechado = parado || porqueAberto(config, play, marks)
  /** A fração que a criança completa agora (ou nenhuma: tirar a peça, ou acabou). */
  const ativa = (() => {
    if (fechado) return null
    if (!ok(0)) return 0
    if (play.tirada === null) return null
    if (!ok(1)) return 1
    if (!ok(2)) return 2
    return null
  })()
  const podeTirar = !parado && play.tirada === null && ok(0)
  const pedida = (() => {
    if (ativa === null) return null
    const par = play.fracoes[ativa] ?? [null, null]
    const parte = marks.has(`fracao-${ativa}`) || par[0] == null ? 'n' : par[1] == null ? 'd' : 'n'
    return `f${ativa}:${parte}`
  })()

  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, valor) => {
      const k = Number(alvo.slice(1, 2))
      const parte = alvo.endsWith(':d') ? 'd' : 'n'
      if (parte === 'd' && valor === 0) {
        onSay('Embaixo não pode ficar 0: é o total de peças.')
        return
      }
      const antes = play.fracoes[k] ?? [null, null]
      const errada = marks.has(`fracao-${k}`)
      const par: Par =
        parte === 'n' ? [valor, errada ? null : antes[1]] : [errada ? null : antes[0], valor]
      const fracoes = play.fracoes.map((p, i) =>
        i === k ? par : p,
      ) as unknown as typeof play.fracoes
      if (invUrnaCheia(par)) {
        decide({ ...play, fracoes })
        return
      }
      onPlay({ ...play, fracoes })
      onSay(par[0] == null ? 'Agora em cima, o numerador.' : 'Agora embaixo, o denominador.')
    },
  })
  useLacunaAberta(teclado, pedida, 2)

  function tira(id: number) {
    if (parado || play.tirada === id) return
    if (!podeTirar) {
      onSay(
        play.tirada !== null
          ? 'Uma A já saiu e não volta. Complete a fração.'
          : 'Primeiro a chance da 1ª retirada: complete a fração.',
      )
      return
    }
    if (config.urna[id] !== 'A') {
      timers.limpar()
      setTreme(id)
      timers.depois(() => setTreme(null), 700)
      onSay('Na conta, a 1ª peça que saiu foi uma A. Tire uma A.')
      return
    }
    decide({ ...play, tirada: id })
  }
  const drag = useFaiscaDrag((item, alvo) => {
    if (alvo === 'fora') tira(Number(item.replace('peca-', '')))
  })

  const valores = (k: number): Par =>
    k === 0 && pronta ? [a, total] : (play.fracoes[k] ?? [null, null])
  const liga = (k: number) => ok(k) || ativa === k
  const cor = (k: number) => (liga(k) ? N2_COR.tinta : N2_COR.apagado)
  const passo = (() => {
    if (pronta) return play.tirada === null ? 0 : ok(1) ? 2 : 1
    if (!ok(0)) return 0
    return ok(1) ? 2 : 1
  })()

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
      <N2Estilos />
      <svg
        aria-hidden="true"
        width="1152"
        height="552"
        style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 3 }}
      >
        <g transform={N2_DENTRO}>
          <rect
            x="112"
            y="270"
            width="196"
            height="40"
            rx="12"
            fill="#ffffff"
            stroke={tema.deep}
            strokeWidth="4"
          />
          <rect
            x="62"
            y="298"
            width="296"
            height="350"
            rx="46"
            fill="#ffffff"
            fillOpacity=".85"
            stroke={tema.deep}
            strokeWidth="4"
          />
          <rect
            x={TRAY.x}
            y={TRAY.y}
            width={TRAY.w}
            height={TRAY.h}
            rx="20"
            fill="#ffffff"
            stroke={tema.edge}
            strokeWidth="3"
            strokeDasharray="8 7"
          />
          <path d="M468 398 H848" stroke={tema.edge} strokeWidth="3" />
        </g>
      </svg>
      <div
        data-fg-drop="fora"
        aria-hidden="true"
        style={{ ...pos(TRAY.x, TRAY.y, TRAY.w, TRAY.h), borderRadius: 20, zIndex: 4 }}
      />
      <RotuloN2
        x={TRAY.x - 8}
        y={TRAY.y + 8}
        w={TRAY.w + 16}
        tamanho={16}
        style={{ textAlign: 'center' }}
      >
        fora da urna
      </RotuloN2>
      {podeTirar ? (
        <button
          type="button"
          aria-label="Tirar uma A da urna"
          onClick={() => {
            const id = [...config.urna].findIndex((peca, i) => peca === 'A' && i !== play.tirada)
            if (id >= 0) tira(id)
          }}
          className="flex items-center justify-center border-0 active:translate-y-1"
          style={{
            ...pos(60, 190, 300, 66),
            ...BALOO,
            gap: 10,
            borderRadius: 22,
            background: tema.main,
            color: '#fff',
            boxShadow: `0 7px 0 ${tema.step}`,
            fontSize: 28,
            cursor: 'pointer',
            zIndex: 8,
            animation: N2_PULA,
          }}
        >
          <span
            className="grid place-items-center"
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              background: COR_A,
              boxShadow: `inset 0 0 0 3px ${COR_A2}`,
              color: N2_COR.tinta,
              fontSize: 24,
            }}
          >
            A
          </span>
          tirar uma A
        </button>
      ) : (
        <>
          <TextoK5
            x={60}
            y={196}
            w={300}
            h={32}
            tamanho={26}
            cor={tema.deep}
            style={{ justifyContent: 'center' }}
          >
            a urna
          </TextoK5>
          <RotuloN2
            x={60}
            y={230}
            w={300}
            tamanho={17}
            style={{ textAlign: 'center', fontWeight: 800 }}
          >
            sem reposição: a peça não volta
          </RotuloN2>
        </>
      )}
      {[...config.urna].map((t, id) => {
        const fora = play.tirada === id
        const [x, y] = fora ? FORA : slot(id)
        const ehA = t === 'A'
        const bound = drag.bind(`peca-${id}`, parado || fora || !podeTirar)
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as peças são fixas, pela posição na urna
            key={id}
            type="button"
            aria-label={`Peça ${t}${fora ? ', fora da urna' : ', na urna'}`}
            disabled={parado}
            onPointerDown={bound.onPointerDown}
            onPointerMove={bound.onPointerMove}
            onPointerUp={bound.onPointerUp}
            onPointerCancel={bound.onPointerCancel}
            onClick={drag.tap(() => tira(id))}
            className={cn('grid place-items-center border-0 p-0', treme === id && 'fg-wrong')}
            style={{
              ...pos(x, y, PC, PC),
              ...BALOO,
              ...bound.style,
              position: 'absolute',
              borderRadius: '50%',
              background: ehA ? COR_A : COR_B,
              color: ehA ? N2_COR.tinta : '#ffffff',
              boxShadow: fora
                ? `0 0 0 4px ${N2_COR.tinta}, 0 5px 0 4px ${N2_COR.tinta}`
                : `inset 0 0 0 4px ${ehA ? COR_A2 : COR_B2}, 0 5px 0 0 ${ehA ? COR_A2 : COR_B2}`,
              fontSize: 38,
              cursor: parado ? 'default' : 'grab',
              touchAction: 'none',
              transition: 'left .25s ease, top .25s ease',
              zIndex: drag.dragging === `peca-${id}` ? 50 : 20,
            }}
          >
            {t}
          </button>
        )
      })}
      {[0, 1].map((k) => (
        <TextoK5 key={k} x={(FRACAO[k]?.x ?? 0) - 18} y={188} h={24} tamanho={22} cor={cor(k)}>
          {ROTULOS[k]}
        </TextoK5>
      ))}
      <RotuloN2 x={476} y={414} cor={cor(2)}>
        as duas
      </RotuloN2>
      <Mini par={ok(0) ? valores(0) : null} x={476} y={476} cor={cor(2)} rotulo="A 1ª" />
      <TextoK5 x={538} y={494} h={40} tamanho={30} cor={cor(2)}>
        ×
      </TextoK5>
      <Mini par={ok(1) ? valores(1) : null} x={562} y={476} cor={cor(2)} rotulo="A 2ª" />
      <TextoK5 x={630} y={494} h={40} tamanho={30} cor={cor(2)}>
        =
      </TextoK5>
      {[0, 1, 2].map((k) => {
        const errada = marks.has(`fracao-${k}`)
        const lugar = FRACAO[k] ?? FRACAO[0]
        return (
          <LacunaFracao
            key={k}
            teclado={teclado}
            alvos={[`f${k}:n`, `f${k}:d`]}
            max={2}
            valores={valores(k)}
            erradas={[errada, errada]}
            tema={tema}
            left={lugar.x - 24}
            top={lugar.y - 112}
            disabled={parado || ativa !== k}
          />
        )
      })}
      <TecladoN2 teclado={teclado} tema={tema} disabled={fechado} x={864} y={300} />
    </QuadroAula>
  )
}
