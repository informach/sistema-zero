'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  ANEL4,
  arrastavel,
  BALOO4,
  Botao4,
  FiguraI4,
  I4,
  MaisMenos4,
  NUNITO4,
  PALCO,
  Palco4,
  Texto,
  TextoSvg,
} from './i4-comum'
import { em, useRetrato } from './m1-pecas'
import { PlacaConferir } from './placa-conferir'
import type { ExploradorGameProps } from './tipos'
import { PorqueV4, TituloV4, useMomento } from './v4-comum'

/**
 * V15 · O resto que não pode (protótipos `V15-Resto` e `V15-Resto-celular`). R1 os 4 pratos de 3,
 * as 3 balas soltas e a placa do Dedé (“4 pratos de 3 e sobram 3. Pronto, terminei.”). Depois do
 * veredito, arrastar as soltas até o lugar vazio (ou tocar nelas, ou “Fazer mais um prato”) forma
 * o 5º prato e aparecem as cartas; “5 pratos, sobram 0” sobe o porquê. R2 grupos de 5: − e +
 * mudam o total (10 a 24), “Guardar o resto” enche o álbum (0 a 4, o 5 riscado), repetido treme,
 * “Achei todos” antes da hora pisca os lugares vazios; com os 5 restos, o porquê. Brinquedo do
 * cartão: tocar num resto tenta formar um grupo de 6 com as soltas.
 */

type Config = FaiscaGameConfigOf<'resto'>

const ROSA = ['#f368a6', '#9e2a5a'] as const
const AMARELA = ['#ffc02e', '#b98100'] as const
const EXTENSO = ['zero', 'um', 'dois', 'três', 'quatro']

/** A bala embrulhada (desenho, não é alvo). */
function Bala({ w, cor = ROSA }: Readonly<{ w: number; cor?: readonly [string, string] }>) {
  const [fill, stroke] = cor
  return (
    <svg
      width={w}
      height={Math.round(w * 0.7)}
      viewBox="0 0 40 28"
      aria-hidden="true"
      className="block"
    >
      <path
        d="M10 14L1 5v18zM30 14l9-9v18z"
        fill={fill}
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <ellipse cx="20" cy="14" rx="12" ry="10" fill={fill} stroke={stroke} strokeWidth="2.4" />
      <path
        d="M13 10q3-4 8-4"
        stroke="#fff"
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
        opacity=".6"
      />
    </svg>
  )
}

/** Um grupo de balas numa faixa (os grupos de 5 do R2 e os de 6 do brinquedo). */
function Grupo({
  x,
  y,
  w,
  h,
  n,
  bw,
  pad,
  verde = false,
}: Readonly<{
  x: number
  y: number
  w: number
  h: number
  n: number
  bw: number
  pad: number
  verde?: boolean
}>) {
  return (
    <span
      role="img"
      aria-label={`Grupo de ${n} balas`}
      className="flex items-center justify-between"
      style={{
        ...em(x, y, w, h),
        boxSizing: 'border-box',
        borderRadius: 16,
        background: verde ? I4.verdeClaro : '#fff',
        boxShadow: `0 0 0 3px ${verde ? I4.verde : I4.borda}`,
        padding: `0 ${pad}px`,
      }}
    >
      {Array.from({ length: n }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: balas iguais
        <Bala key={i} w={bw} />
      ))}
    </span>
  )
}

export function RestoGame(props: ExploradorGameProps<'resto'>) {
  if (props.config.stage === 'objeto') return <PratosR1 {...props} />
  if (props.config.stage === 'desenho') return <AlbumR2 {...props} />
  return <GrupoBrinquedo {...props} />
}

// ── R1: contraexemplo (o prato que faltou) ───────────────────────────────────────────────────

function PratosR1({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'resto'>) {
  const [medida, retrato] = useRetrato()
  const decide = onDecide ?? onPlay
  const grupo = config.grupo
  const total = config.total ?? 15
  const cheios = Math.floor(total / grupo)
  const soltasDoDede = grupo + (total % grupo)
  const opcoes = config.opcoes ?? []
  const quinto = Boolean(play.quinto)
  const fase = play.veredito == null ? 'placa' : !quinto ? 'mexer' : 'cartas'
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W
  const escolha = play.escolha ?? null

  function fazerPrato() {
    if (disabled) return
    if (fase === 'placa') {
      onSay('Primeiro diga: vale sempre ou não vale?')
      return
    }
    if (quinto) return
    onPlay({ ...play, quinto: true, escolha: null })
    onSay('Mais um prato! Quantos pratos e quantas sobram?')
  }
  const drag = useFaiscaDrag((item, target) => {
    if (item === 'soltas' && target === 'prato') fazerPrato()
    else onSay('Leve as soltas até o prato vazio.')
  })
  function responder(veredito: 'certo' | 'errado') {
    if (disabled) return
    if (veredito === 'certo') {
      decide({ ...play, veredito })
      return
    }
    onPlay({ ...play, veredito })
    onSay(`Então mostre: as ${soltasDoDede} soltas dão para mais um prato? Arraste ou toque.`)
  }

  const L = retrato
    ? {
        prato: (i: number) => ({ x: 8 + (i % 3) * 117, y: i < 3 ? 36 : 152, w: 104, h: 104 }),
        pb: [
          [18, 30],
          [56, 30],
          [37, 58],
        ],
        bp: 30,
        soltas: { x: 242, y: 152, w: 104, h: 104 },
        sb: (j: number) => [em(14, 30), em(54, 30), em(34, 60)][j % 3] ?? em(14, 30),
        bs: 36,
        fsn: 15,
        op: (i: number) => em(8 + (i % 2) * 180, 352 + Math.floor(i / 2) * 74, 170, 64),
        cfs: 20,
      }
    : {
        prato: (i: number) => ({ x: 36 + i * 200, y: 68, w: 170, h: 170 }),
        pb: [
          [30, 48],
          [92, 48],
          [61, 96],
        ],
        bp: 48,
        soltas: { x: 36, y: 264, w: 300, h: 110 },
        sb: (j: number) => em(24 + j * 86, 40),
        bs: 60,
        fsn: 20,
        op: (i: number) => em(36 + i * 271, 268, 255, 96),
        cfs: 26,
      }
  const errou = marks.has('prato')
  const soltasBind = arrastavel(drag.bind('soltas', disabled), {
    ...em(L.soltas.x, L.soltas.y, L.soltas.w, L.soltas.h),
    padding: 0,
    borderRadius: 20,
    background: '#fff3c4',
    boxShadow: '0 0 0 3px #e8a317, 0 6px 0 3px #b98100',
    cursor: 'grab',
  })

  return (
    <Palco4 medida={medida} largura={W} altura={PALCO.largo.H}>
      <TituloV4 retrato={retrato}>{`${total} balas em pratinhos de ${grupo}`}</TituloV4>
      {Array.from({ length: cheios }, (_, i) => {
        const R = L.prato(i)
        const ultimo = i === cheios - 1
        const cheio = !ultimo || quinto
        return (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: o prato é a posição
            key={i}
            role="img"
            aria-label={
              cheio ? `Prato ${i + 1} com ${grupo} balas` : 'Lugar para mais um prato, vazio'
            }
            data-fg-drop={ultimo ? 'prato' : undefined}
            className={cn(ultimo && quinto && errou && 'fg-wrong')}
            style={{
              ...em(R.x, R.y, R.w, R.h),
              borderRadius: '50%',
              background: cheio ? '#fff' : 'transparent',
              boxShadow: cheio
                ? ultimo
                  ? `0 0 0 4px ${I4.verde}, 0 4px 0 4px ${I4.verdeEscuro}`
                  : '0 0 0 3px #d6deea, 0 4px 0 3px #b9c6d9'
                : `inset 0 0 0 3px ${I4.borda}`,
            }}
          >
            <span
              style={{
                position: 'absolute',
                inset: '12%',
                borderRadius: '50%',
                boxShadow: 'inset 0 0 0 2px #d6deea',
              }}
            />
            {cheio
              ? L.pb.map(([x, y]) => (
                  <span key={`${x}-${y}`} style={em(x ?? 0, y ?? 0)}>
                    <Bala w={L.bp} />
                  </span>
                ))
              : null}
          </div>
        )
      })}
      {quinto ? null : (
        <button
          type="button"
          aria-label={`${soltasDoDede} balas soltas. Arraste até o prato vazio ou toque para fazer mais um prato.`}
          disabled={disabled}
          onClick={drag.tap(fazerPrato)}
          className={cn(
            'transition active:translate-y-1',
            fase === 'mexer' && !drag.dragging && 'fg-hop',
          )}
          {...soltasBind}
        >
          <span style={{ ...NUNITO4, ...em(12, 4), fontSize: L.fsn, color: I4.marrom }}>
            Soltas
          </span>
          {Array.from({ length: soltasDoDede }, (_, j) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: balas iguais
            <span key={j} className={cn(marks.has('soltas') && 'fg-wrong')} style={L.sb(j)}>
              <Bala w={L.bs} cor={AMARELA} />
            </span>
          ))}
        </button>
      )}
      {fase === 'mexer' ? (
        <Botao4
          label="Fazer mais um prato"
          primario
          disabled={disabled}
          onClick={fazerPrato}
          x={retrato ? 8 : 376}
          y={retrato ? 270 : 284}
          w={retrato ? 350 : 340}
          h={retrato ? 60 : 68}
          size={retrato ? 20 : 22}
        />
      ) : null}
      {quinto ? (
        <fieldset disabled={disabled} className="m-0 border-0 p-0">
          <legend className="sr-only">Quantos pratos e quantas sobram?</legend>
          {opcoes.map((o, i) => {
            const on = escolha === i
            const ruim = on && marks.has(`carta-${i}`)
            return (
              <button
                key={`${o.pratos}-${o.sobram}`}
                type="button"
                aria-label={`${o.pratos} pratos, sobram ${o.sobram}`}
                aria-pressed={on}
                onClick={() => decide({ ...play, escolha: i })}
                className={cn('transition active:translate-y-1', ruim && 'fg-wrong')}
                style={{
                  ...BALOO4,
                  ...L.op(i),
                  padding: 0,
                  borderRadius: 20,
                  fontSize: L.cfs,
                  color: I4.funda,
                  background: ruim ? I4.vermelhoClaro : on ? I4.amareloClaro : '#fff',
                  boxShadow: ruim ? ANEL4.errado : on ? ANEL4.escolhido : ANEL4.carta,
                }}
              >
                <span className="block">{`${o.pratos} pratos`}</span>
                <span className="block">{`sobram ${o.sobram}`}</span>
              </button>
            )
          })}
        </fieldset>
      ) : null}
      {fase === 'placa' && config.placa ? (
        <div style={{ ...(retrato ? em(8, 270, 350) : em(24, 394, 1104)), zIndex: 35 }}>
          <PlacaConferir
            placa={config.placa}
            disabled={disabled}
            onResponder={responder}
            className="[&_button]:whitespace-nowrap"
          />
        </div>
      ) : null}
      <PorqueV4
        porque={config.porque}
        escolha={play.porque}
        marks={marks}
        disabled={disabled}
        retrato={retrato}
        top={{ largo: 250, retrato: 266 }}
        onEscolher={(i) => decide({ ...play, porque: i })}
      />
    </Palco4>
  )
}

// ── R2: prova (o álbum dos restos) ───────────────────────────────────────────────────────────

function AlbumR2({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'resto'>) {
  const [medida, retrato] = useRetrato()
  const [repetido, mostrarRepetido] = useMomento<number>(1400)
  const decide = onDecide ?? onPlay
  const grupo = config.grupo
  const min = config.min ?? 10
  const max = config.max ?? 24
  const total = play.total ?? config.inicio ?? min
  const album = play.album ?? []
  const cheio = album.length >= grupo
  const resto = total % grupo
  const ng = Math.floor(total / grupo)
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W

  function mudar(d: number) {
    if (disabled) return
    const next = Math.max(min, Math.min(max, total + d))
    if (next === total) {
      onSay(d > 0 ? `Até ${max} balas.` : `Comece de ${min} balas.`)
      return
    }
    onPlay({ ...play, total: next })
    const r = next % grupo
    onSay(
      `${next} balas: ${Math.floor(next / grupo)} grupos e ${r} ${r === 1 ? 'solta' : 'soltas'}.`,
    )
  }
  function guardar() {
    if (disabled) return
    if (cheio) {
      onSay(`Você já tem todos os restos. ${config.porque?.pergunta ?? ''}`.trim())
      return
    }
    if (album.includes(resto)) {
      mostrarRepetido(resto)
      onSay('Esse resto você já tem.')
      return
    }
    const next = [...album, resto]
    if (next.length === grupo) {
      decide({ ...play, album: next })
      return
    }
    onPlay({ ...play, album: next })
    onSay(`Resto ${resto} guardado.`)
  }
  function acheiTodos() {
    if (disabled) return
    decide({ ...play, acheiTodos: (play.acheiTodos ?? 0) + 1 })
  }

  const L = retrato
    ? {
        alb: (i: number) => ({ x: 8 + i * 59, y: 54, w: 56 }),
        ar: 16,
        afs: 28,
        grupo: (i: number) => ({
          x: 8 + (i % 2) * 179,
          y: 202 + Math.floor(i / 2) * 56,
          w: 171,
          h: 48,
        }),
        gb: 28,
        gpad: 7,
        solta: (j: number) => em(88 + j * 42, 318),
        sb: 36,
      }
    : {
        alb: (i: number) => ({ x: 36 + i * 86, y: 228, w: 76 }),
        ar: 20,
        afs: 40,
        grupo: (i: number) => ({
          x: 596 + (i % 2) * 270,
          y: 72 + Math.floor(i / 2) * 84,
          w: 250,
          h: 70,
        }),
        gb: 40,
        gpad: 13,
        solta: (j: number) => em(776 + j * 66, 244),
        sb: 56,
      }

  return (
    <Palco4 medida={medida} largura={W} altura={PALCO.largo.H}>
      <TituloV4 retrato={retrato}>
        {retrato
          ? `Quais restos podem sobrar em grupos de ${grupo}?`
          : `Quais restos podem sobrar repartindo em grupos de ${grupo}?`}
      </TituloV4>
      {retrato ? null : (
        <Texto x={36} y={190} size={24} cor={I4.marrom}>
          Restos guardados:
        </Texto>
      )}
      {Array.from({ length: grupo + 1 }, (_, i) => {
        const R = L.alb(i)
        const tem = album.includes(i)
        const proibido = i === grupo
        const rep = repetido === i
        const falta = marks.has('faltam') && !tem && !proibido
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: o lugar é o resto
            key={i}
            role="img"
            aria-label={
              proibido
                ? `Resto ${grupo}: riscado, nunca sobra`
                : tem
                  ? `Resto ${i} guardado`
                  : 'Lugar de resto vazio'
            }
            className={cn('grid place-items-center', (rep || falta) && 'fg-wrong')}
            style={{
              ...BALOO4,
              ...em(R.x, R.y, R.w, R.w),
              boxSizing: 'border-box',
              borderRadius: L.ar,
              background: proibido ? '#fdeeee' : tem ? I4.verdeClaro : '#fff',
              boxShadow: rep
                ? '0 0 0 4px #e8a317'
                : proibido
                  ? `inset 0 0 0 3px ${I4.vermelho}`
                  : tem
                    ? `0 0 0 3px ${I4.verde}`
                    : `inset 0 0 0 3px ${I4.borda}`,
              fontSize: L.afs,
              color: proibido ? I4.vermelhoEscuro : I4.verdeEscuro,
            }}
          >
            {proibido ? `${grupo}?` : tem ? String(i) : ''}
            {proibido ? (
              <svg
                width={R.w}
                height={R.w}
                viewBox="0 0 10 10"
                aria-hidden="true"
                style={{ position: 'absolute', left: 0, top: 0 }}
              >
                <path
                  d="M2 2L8 8M8 2L2 8"
                  stroke={I4.vermelho}
                  strokeWidth="1"
                  strokeLinecap="round"
                />
              </svg>
            ) : null}
          </span>
        )
      })}
      <div
        className="flex items-center"
        style={{
          ...(retrato ? em(8, 120, 350, 72) : em(36, 72, 520, 104)),
          boxSizing: 'border-box',
          borderRadius: retrato ? 22 : 28,
          background: '#fff',
          boxShadow: `0 0 0 3px ${I4.linha}`,
          gap: retrato ? 10 : 18,
          padding: retrato ? '0 4px 0 14px' : '0 24px',
        }}
      >
        <span style={{ ...BALOO4, flex: 1, fontSize: retrato ? 20 : 30, color: I4.marrom }}>
          Balas
        </span>
        <MaisMenos4
          sinal="-"
          label="Uma bala a menos"
          disabled={disabled}
          onClick={() => mudar(-1)}
          size={retrato ? 64 : 84}
        />
        <span
          aria-live="polite"
          className="grid shrink-0 place-items-center"
          style={{
            ...BALOO4,
            width: retrato ? 76 : 112,
            height: retrato ? 60 : 84,
            borderRadius: retrato ? 18 : 24,
            background: I4.claro,
            fontSize: retrato ? 38 : 56,
            color: I4.ilha,
          }}
        >
          {total}
        </span>
        <MaisMenos4
          sinal="+"
          label="Uma bala a mais"
          disabled={disabled}
          onClick={() => mudar(1)}
          size={retrato ? 64 : 84}
        />
      </div>
      {Array.from({ length: ng }, (_, i) => {
        const R = L.grupo(i)
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: o grupo é a posição
          <Grupo key={i} x={R.x} y={R.y} w={R.w} h={R.h} n={grupo} bw={L.gb} pad={L.gpad} />
        )
      })}
      <Texto
        x={retrato ? 10 : 596}
        y={retrato ? 320 : 250}
        size={retrato ? 18 : 26}
        cor={I4.marrom}
      >
        {`Soltas: ${resto}`}
      </Texto>
      {Array.from({ length: resto }, (_, j) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: balas iguais
        <span key={j} style={L.solta(j)}>
          <Bala w={L.sb} cor={AMARELA} />
        </span>
      ))}
      <Botao4
        label="Guardar o resto"
        primario
        disabled={disabled}
        onClick={guardar}
        x={retrato ? 8 : 36}
        y={retrato ? 366 : 324}
        w={retrato ? 350 : 300}
        h={retrato ? 60 : 68}
        size={retrato ? 20 : 22}
      />
      <Botao4
        label="Achei todos"
        disabled={disabled}
        onClick={acheiTodos}
        x={retrato ? 8 : 356}
        y={retrato ? 438 : 316}
        w={retrato ? 350 : 240}
        h={retrato ? 72 : 84}
        size={retrato ? 22 : 28}
      />
      <PorqueV4
        porque={config.porque}
        escolha={play.porque}
        marks={marks}
        disabled={disabled}
        retrato={retrato}
        top={{ largo: 320, retrato: 306 }}
        onEscolher={(i) => decide({ ...play, porque: i })}
      />
    </Palco4>
  )
}

// ── O brinquedo do cartão: tocar num resto e tentar um grupo ─────────────────────────────────

function GrupoBrinquedo({
  config,
  play,
  disabled,
  mode,
  onPlay,
  onSay,
}: ExploradorGameProps<'resto'>) {
  const [medida, retrato] = useRetrato()
  const grupo = config.grupo
  const restos = (config.card?.options ?? []).flatMap((o) => (o.kind === 'numero' ? [o.value] : []))
  const travado = disabled || mode === 'still'
  const n = play.toque ?? null
  const g = n === null ? 0 : Math.floor(n / grupo)
  const sobra = n === null ? 0 : n % grupo
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W

  function tocar(v: number) {
    if (travado) return
    onPlay({ ...play, toque: v })
    const gg = Math.floor(v / grupo)
    const s = v % grupo
    if (gg === 0)
      onSay(`${v} soltas não fazem grupo de ${grupo}: esse resto pode! Volte ao cartão e escolha.`)
    else if (s === 0)
      onSay(
        gg === 1
          ? `Com ${grupo} soltas dá mais um grupo.`
          : `${v} são ${EXTENSO[gg] ?? gg} grupos inteiros.`,
      )
    else
      onSay(
        `${v} soltas dão ${gg === 1 ? 'mais um grupo' : `${gg} grupos`} e ${s === 1 ? 'sobra 1' : `sobram ${s}`}.`,
      )
  }

  const L = retrato
    ? {
        resto: (i: number) => em(8 + i * 72, 54, 62, 64),
        rfs: 30,
        grupo: (i: number) => ({ x: 8, y: 136 + i * 60, w: 350, h: 52 }),
        gb: 36,
        gpad: 14,
        rot: [10, 260] as const,
        rfs2: 18,
        solta: (j: number) => em(10 + j * 52, 290),
        sb: 44,
      }
    : {
        resto: (i: number) => em(36 + i * 170, 72, 150, 100),
        rfs: 52,
        grupo: (i: number) => ({ x: 36, y: 198 + i * 90, w: 480, h: 80 }),
        gb: 60,
        gpad: 20,
        rot: [576, 200] as const,
        rfs2: 26,
        solta: (j: number) => em(576 + j * 72, 248),
        sb: 60,
      }

  return (
    <Palco4 medida={medida} largura={W} altura={retrato ? 340 : 380}>
      <TituloV4 retrato={retrato}>
        {`Toque num resto. As soltas fazem um grupo de ${grupo}?`}
      </TituloV4>
      {restos.map((v, i) => (
        <button
          key={v}
          type="button"
          aria-label={`Resto ${v}`}
          aria-pressed={n === v}
          disabled={travado}
          onClick={() => tocar(v)}
          className="transition active:translate-y-1 disabled:opacity-60"
          style={{
            ...BALOO4,
            ...L.resto(i),
            padding: 0,
            borderRadius: 18,
            fontSize: L.rfs,
            color: I4.funda,
            background: n === v ? I4.amareloClaro : '#fff',
            boxShadow: n === v ? ANEL4.escolhido : ANEL4.carta,
          }}
        >
          {v}
        </button>
      ))}
      {Array.from({ length: g }, (_, i) => {
        const R = L.grupo(i)
        return (
          <Grupo
            // biome-ignore lint/suspicious/noArrayIndexKey: o grupo é a posição
            key={i}
            x={R.x}
            y={R.y}
            w={R.w}
            h={R.h}
            n={grupo}
            bw={L.gb}
            pad={L.gpad}
            verde
          />
        )
      })}
      {n === null ? null : (
        <Texto x={L.rot[0]} y={L.rot[1]} size={L.rfs2} cor={I4.marrom} live>
          {`Soltas: ${sobra}`}
        </Texto>
      )}
      {Array.from({ length: sobra }, (_, j) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: balas iguais
        <span key={j} style={L.solta(j)}>
          <Bala w={L.sb} cor={AMARELA} />
        </span>
      ))}
    </Palco4>
  )
}

// ── O cartão ─────────────────────────────────────────────────────────────────────────────────

function balaG(x: number, y: number, s: number, key: string) {
  return (
    <g key={key} transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M10 14L1 5v18zM30 14l9-9v18z"
        fill={ROSA[0]}
        stroke={ROSA[1]}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <ellipse cx="20" cy="14" rx="12" ry="10" fill={ROSA[0]} stroke={ROSA[1]} strokeWidth="2.4" />
    </g>
  )
}

function grupoFig(x: number, y: number, w: number, h: number, s: number, n: number) {
  const bw = 40 * s
  const gap = (w - 12 - n * bw) / Math.max(1, n - 1)
  return (
    <g key={`${x}-${y}`}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="12"
        fill="#fff"
        stroke={I4.borda}
        strokeWidth="3"
      />
      {Array.from({ length: n }, (_, i) =>
        balaG(Math.round(x + 6 + i * (bw + gap)), Math.round(y + (h - 28 * s) / 2), s, `b${i}`),
      )}
    </g>
  )
}

function RestoFigura({ config }: Readonly<{ config: Config }>) {
  const [medida, retrato] = useRetrato()
  const g = config.grupo
  const q = `Repartindo balas em grupos de ${g}, qual destes restos pode sobrar?`
  const label = `${q} Três grupos de ${g} balas e as soltas com um ponto de interrogação.`
  return (
    <div ref={medida}>
      <FiguraI4 retrato={retrato} label={label}>
        {retrato ? (
          <>
            <TextoSvg x={171} y={26} size={17}>
              {`Repartindo balas em grupos de ${g},`}
            </TextoSvg>
            <TextoSvg x={171} y={48} size={17}>
              qual destes restos pode sobrar?
            </TextoSvg>
            {grupoFig(14, 64, 200, 44, 0.8, g)}
            {grupoFig(14, 116, 200, 44, 0.8, g)}
            {grupoFig(14, 168, 200, 44, 0.8, g)}
            <rect
              x="230"
              y="64"
              width="98"
              height="148"
              rx="16"
              fill="#fff3c4"
              stroke="#e8a317"
              strokeWidth="3"
              strokeDasharray="9 7"
            />
            <TextoSvg x={279} y={150} size={64} baloo cor="#b98100">
              ?
            </TextoSvg>
            <TextoSvg x={279} y={200} size={16} baloo cor={I4.marrom}>
              soltas
            </TextoSvg>
          </>
        ) : (
          <>
            <TextoSvg x={552} y={44} size={27}>
              {q}
            </TextoSvg>
            {grupoFig(80, 80, 380, 70, 1.3, g)}
            {grupoFig(80, 166, 380, 70, 1.3, g)}
            {grupoFig(490, 80, 380, 70, 1.3, g)}
            <TextoSvg x={680} y={210} size={24} baloo cor={I4.marrom}>
              {`grupos de ${g}`}
            </TextoSvg>
            <rect
              x="900"
              y="80"
              width="150"
              height="156"
              rx="22"
              fill="#fff3c4"
              stroke="#e8a317"
              strokeWidth="4"
              strokeDasharray="12 9"
            />
            <TextoSvg x={975} y={180} size={90} baloo cor="#b98100">
              ?
            </TextoSvg>
            <TextoSvg x={975} y={226} size={22} baloo cor={I4.marrom}>
              soltas
            </TextoSvg>
          </>
        )}
      </FiguraI4>
    </div>
  )
}

export function restoCartao(config: Config) {
  return config.card ? <RestoFigura config={config} /> : null
}
