'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  EXPLORADOR_DINHEIRO,
  EXPLORADOR_METRO_CM,
  exploradorMetroChegou,
} from '@sistemazero/core/activity-games/explorador/i2'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  BALOO,
  BotaoI2,
  Cartas,
  COR,
  EM_PE,
  em,
  LARGO,
  NUNITO,
  Tela,
  Texto,
  TINTA,
  useRetratoI2,
  VERDE,
} from './i2-comum'
import { PlacaConferir } from './placa-conferir'
import type { ExploradorGameProps } from './tipos'

/**
 * I05 · A fita do metro e o troco (protótipos `I05-Metro` e `I05-Metro-celular`).
 * - Objeto (2 etapas): as fitas azul e rosa entram no metro (tocar ou arrastar; a primeira no zero,
 *   a outra encostada); com as duas, a ponta mostra quanto medem e aparecem as cartas do que falta.
 * - Desenho (conferir): a placa do Dedé com o troco; depois, moedas e notas na reta do dinheiro a
 *   partir do preço, até a nota. No celular a reta fica em pé e há “Tirar a última”.
 * - Brinquedo do cartão: trocar metros por centímetros e tocar no pedaço que sobra.
 */

const FITA = {
  azul: { cor: '#2f7fd8', borda: '#1b4f8f', nome: 'azul' },
  rosa: { cor: '#e0508c', borda: '#9e2a5c', nome: 'rosa' },
} as const
const DIN: Record<number, readonly [string, string]> = {
  1: ['#f2c14e', '#a07a10'],
  2: ['#8ec5e8', '#3d7fa8'],
  5: ['#c7b2ec', '#7656b8'],
  10: ['#f6ad7b', '#c2621f'],
}
const nomeDin = (v: number) => (v === 1 ? 'Moeda de 1 real' : `Nota de ${v} reais`)

export function MetroJogo(props: ExploradorGameProps<'metro'>) {
  const [ref, retrato] = useRetratoI2()
  const { config } = props
  return (
    <div ref={ref} className="w-full">
      {config.fitas ? (
        <Fitas {...props} retrato={retrato} />
      ) : config.troco ? (
        <Troco {...props} retrato={retrato} />
      ) : (
        <Comparar {...props} retrato={retrato} />
      )}
    </div>
  )
}

type Props = ExploradorGameProps<'metro'> & { retrato: boolean }

// ── Objeto: as fitas no metro ──

const L1 = {
  largo: {
    W: LARGO,
    H: 512,
    z: 66,
    k: 10,
    lane: 150,
    largura: 64,
    tray: [
      { x: 66, y: 68 },
      { x: 576, y: 68 },
    ],
    drop: em(6, 124, 1140, 190),
  },
  emPe: {
    W: EM_PE,
    H: 440,
    z: 422,
    k: 4,
    lane: 78,
    largura: 62,
    tray: [
      { x: 160, y: 130 },
      { x: 250, y: 166 },
    ],
    drop: em(0, 0, 150, 440),
  },
}

function Metro({ retrato }: Readonly<{ retrato: boolean }>) {
  if (!retrato) {
    const x0 = 66
    const y = 218
    return (
      <svg
        aria-hidden="true"
        width={LARGO}
        height={320}
        style={{ ...em(0, 0), pointerEvents: 'none' }}
      >
        <rect
          x={x0 - 30}
          y={y}
          width={1080}
          height={80}
          rx={10}
          fill="#ffd666"
          stroke="#b98100"
          strokeWidth={4}
        />
        <path
          d={Array.from(
            { length: 101 },
            (_, c) => `M${x0 + c * 10} ${y}V${y + (c % 10 === 0 ? 36 : c % 5 === 0 ? 22 : 12)}`,
          ).join('')}
          stroke={TINTA}
          strokeWidth={2.5}
        />
        {Array.from({ length: 11 }, (_, i) => (
          <text
            // biome-ignore lint/suspicious/noArrayIndexKey: os números fixos do metro
            key={i}
            x={x0 + i * 100}
            y={y + 66}
            textAnchor="middle"
            fontFamily={BALOO}
            fontWeight={800}
            fontSize={24}
            fill={TINTA}
          >
            {i * 10}
          </text>
        ))}
        <text
          x={x0 + 1030}
          y={y + 30}
          textAnchor="middle"
          fontFamily={NUNITO}
          fontWeight={900}
          fontSize={18}
          fill="#7a5a2b"
        >
          cm
        </text>
      </svg>
    )
  }
  const y0 = 422
  return (
    <svg
      aria-hidden="true"
      width={EM_PE}
      height={440}
      style={{ ...em(0, 0), pointerEvents: 'none' }}
    >
      <rect
        x={8}
        y={4}
        width={60}
        height={436}
        rx={9}
        fill="#ffd666"
        stroke="#b98100"
        strokeWidth={3}
      />
      <path
        d={Array.from(
          { length: 101 },
          (_, c) => `M68 ${y0 - c * 4}h-${c % 10 === 0 ? 22 : c % 5 === 0 ? 14 : 7}`,
        ).join('')}
        stroke={TINTA}
        strokeWidth={1.6}
      />
      {Array.from({ length: 11 }, (_, i) => (
        <text
          // biome-ignore lint/suspicious/noArrayIndexKey: os números fixos do metro
          key={i}
          x={28}
          y={y0 - i * 40 + 6}
          textAnchor="middle"
          fontFamily={BALOO}
          fontWeight={800}
          fontSize={16}
          fill={TINTA}
        >
          {i * 10}
        </text>
      ))}
      <text
        x={38}
        y={436}
        textAnchor="middle"
        fontFamily={NUNITO}
        fontWeight={900}
        fontSize={11}
        fill="#7a5a2b"
      >
        cm
      </text>
    </svg>
  )
}

function Fitas({ config, play, disabled, marks, onPlay, onSay, retrato }: Props) {
  const L = retrato ? L1.emPe : L1.largo
  const fitas = config.fitas ?? []
  const postas = play.postas
  const cheio = postas.length === 2
  const soma = fitas.reduce((total, fita) => total + fita.cm, 0)
  const dezena = Math.ceil(soma / 10) * 10
  const falta = EXPLORADOR_METRO_CM - soma
  const inicio = (index: number) => {
    let a = 0
    for (const k of postas) {
      if (k === index) return a
      a += fitas[k]?.cm ?? 0
    }
    return null
  }
  const ret = (index: number) => {
    const n = fitas[index]?.cm ?? 0
    const a = inicio(index)
    const tray = L.tray[index] ?? { x: 0, y: 0 }
    if (!retrato)
      return a === null
        ? { x: tray.x, y: tray.y, w: n * L.k, h: L.largura }
        : { x: L.z + a * L.k, y: L.lane, w: n * L.k, h: L.largura }
    return a === null
      ? { x: tray.x, y: tray.y, w: 70, h: n * L.k }
      : { x: L.lane, y: L.z - (a + n) * L.k, w: L.largura, h: n * L.k }
  }
  function porFita(index: number) {
    if (disabled) return
    const fita = fitas[index]
    if (!fita) return
    if (postas.includes(index)) {
      onPlay({ ...play, postas: postas.filter((k) => k !== index), answer: null })
      onSay(`A fita ${FITA[fita.cor].nome} saiu do metro.`)
      return
    }
    const next = [...postas, index]
    onPlay({ ...play, postas: next, answer: null })
    if (next.length === 1)
      onSay(`A ${FITA[fita.cor].nome} começa no zero. Agora a outra, logo depois dela.`)
    else onSay(`As duas juntas chegam ao ${soma}. Quanto falta até o ${EXPLORADOR_METRO_CM}?`)
  }
  const drag = useFaiscaDrag((item, target) => {
    const index = Number(item.slice(5))
    if ((target === 'metro') !== postas.includes(index)) porFita(index)
  })
  const seg = (a: number, b: number, txt: string, pisca: boolean, key: string) => {
    const R = !retrato
      ? em(L.z + a * L.k, L.lane, (b - a) * L.k, L.largura)
      : em(L.lane, L.z - b * L.k, L.largura, (b - a) * L.k)
    return (
      <span
        key={key}
        aria-hidden="true"
        className={cn('grid place-items-center', pisca && 'animate-pulse')}
        style={{
          ...R,
          boxSizing: 'border-box',
          border: `3px dashed ${pisca ? COR.vermelho : COR.cinza}`,
          borderRadius: 10,
          background: pisca ? COR.vermelhoClaro : 'rgba(255,255,255,.6)',
          fontFamily: BALOO,
          fontWeight: 800,
          fontSize: retrato ? 22 : 30,
          color: VERDE.texto,
        }}
      >
        {txt}
      </span>
    )
  }
  const pulos = marks.has('pulos') || play.answer === falta
  return (
    <Tela largura={L.W} altura={L.H}>
      <div data-fg-drop="mesa" style={em(0, 0, L.W, L.H)} />
      <div data-fg-drop="metro" style={{ ...L.drop, zIndex: 1 }} />
      {retrato ? (
        <Texto tamanho={19} style={em(150, 6, 186)}>
          As duas juntas chegam a 1 metro? Quanto falta?
        </Texto>
      ) : (
        <Texto tamanho={30} style={em(36, 14)}>
          As duas juntas chegam a 1 metro? Quanto falta?
        </Texto>
      )}
      <Metro retrato={retrato} />
      {cheio
        ? pulos
          ? [
              seg(soma, dezena, String(dezena - soma), false, 'a'),
              seg(
                dezena,
                EXPLORADOR_METRO_CM,
                String(EXPLORADOR_METRO_CM - dezena),
                marks.has('fim'),
                'b',
              ),
            ]
          : seg(soma, EXPLORADOR_METRO_CM, '?', marks.has('falta'), 'c')
        : null}
      {fitas.map((fita, index) => {
        const R = ret(index)
        const posta = postas.includes(index)
        const b = drag.bind(`fita-${index}`, disabled)
        const visual = FITA[fita.cor]
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as duas fitas da configuração, fixas
            key={index}
            type="button"
            data-fg-drop={posta ? 'metro' : 'mesa'}
            aria-label={`Fita ${visual.nome}, ${fita.cm} centímetros. ${posta ? 'Toque para tirar do metro.' : 'Toque para pôr no metro.'}`}
            disabled={disabled}
            onPointerDown={b.onPointerDown}
            onPointerMove={b.onPointerMove}
            onPointerUp={b.onPointerUp}
            onPointerCancel={b.onPointerCancel}
            onClick={drag.tap(() => porFita(index))}
            className="flex items-center justify-center"
            style={{
              ...em(R.x, R.y, R.w, R.h),
              zIndex: b.style ? 30 : 2,
              transform: b.style?.transform,
              touchAction: 'none',
              borderRadius: 10,
              background: visual.cor,
              backgroundImage: `repeating-linear-gradient(${retrato ? 0 : 90}deg, rgba(255,255,255,.18) 0 6px, transparent 6px 14px)`,
              boxShadow: `inset 0 0 0 4px ${visual.borda}, ${posta ? '0 4px 0 rgba(0,0,0,.18)' : `0 0 0 4px ${COR.amarelo}, 0 6px 0 4px ${COR.amareloEscuro}`}`,
              flexDirection: retrato ? 'column' : 'row',
              gap: retrato ? 0 : 6,
              fontFamily: BALOO,
              fontWeight: 800,
              color: '#fff',
              textShadow: '0 2px 0 rgba(0,0,0,.25)',
            }}
          >
            <span style={{ fontSize: retrato ? 24 : 30, lineHeight: 1 }}>{fita.cm}</span>
            <span style={{ fontSize: retrato ? 15 : 22, lineHeight: 1 }}>cm</span>
          </button>
        )
      })}
      {cheio ? (
        <span
          aria-label={`As fitas chegam ao ${soma}`}
          role="img"
          className="grid place-items-center"
          style={{
            ...(retrato
              ? em(146, L.z - soma * L.k - 15, 50, 30)
              : { ...em(L.z + soma * L.k, 306, 64, 36), marginLeft: -32 }),
            zIndex: 25,
            borderRadius: 12,
            background: TINTA,
            color: '#fff',
            fontFamily: BALOO,
            fontWeight: 800,
            fontSize: retrato ? 20 : 24,
          }}
        >
          {soma}
        </span>
      ) : null}
      {cheio ? (
        <>
          <Texto nunito tamanho={retrato ? 18 : 22} style={retrato ? em(150, 128) : em(66, 358)}>
            {retrato ? 'Quanto falta?' : `Quanto falta do ${soma} até o ${EXPLORADOR_METRO_CM}?`}
          </Texto>
          <Cartas
            options={config.options ?? []}
            value={play.answer}
            disabled={disabled}
            marks={marks}
            onPick={(answer) => onPlay({ ...play, answer })}
            {...(retrato
              ? { x: 150, y: 160, w: 88, h: 76, fs: 36, gap: 10, colunas: 2 }
              : { x: 66, y: 398, w: 150, h: 100, fs: 50, gap: 16 })}
          />
        </>
      ) : null}
    </Tela>
  )
}

// ── Desenho: o troco na reta do dinheiro ──

function Dinheiro({ valor, w, h }: Readonly<{ valor: number; w: number; h: number }>) {
  const [cor, borda] = DIN[valor] ?? ['#fff', '#999']
  if (valor === 1) {
    const r = Math.min(w, h) / 2 - 3
    return (
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        aria-hidden="true"
        style={{ display: 'block' }}
      >
        <circle cx={w / 2} cy={h / 2} r={r} fill={cor} stroke={borda} strokeWidth={4} />
        <circle cx={w / 2} cy={h / 2} r={r - 7} fill="none" stroke={borda} strokeWidth={2} />
        <text
          x={w / 2}
          y={h / 2 + r / 2 - 1}
          textAnchor="middle"
          fontFamily={BALOO}
          fontWeight={800}
          fontSize={Math.round(r * 1.25)}
          fill={TINTA}
        >
          1
        </text>
      </svg>
    )
  }
  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <rect
        x={2}
        y={2}
        width={w - 4}
        height={h - 4}
        rx={8}
        fill={cor}
        stroke={borda}
        strokeWidth={4}
      />
      <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) / 2 - 9} fill="#fff" opacity={0.55} />
      <text
        x={w / 2}
        y={h / 2 + h * 0.17}
        textAnchor="middle"
        fontFamily={BALOO}
        fontWeight={800}
        fontSize={Math.round(h * 0.5)}
        fill={TINTA}
      >
        {valor}
      </text>
    </svg>
  )
}

function Troco({ config, play, disabled, marks, onPlay, onSay, retrato }: Props) {
  const troco = config.troco ?? { preco: 37, pago: 50 }
  const { preco, pago } = troco
  const fim = pago + 5
  const passos = fim - preco
  const chegou = exploradorMetroChegou(preco, play.moedas)
  const aberta = play.veredito !== null
  const W = retrato ? EM_PE : LARGO
  const H = retrato ? 420 : 534
  const k = retrato ? Math.min(12, 216 / passos) : Math.min(58, 1044 / passos)
  const pos = (v: number) => (retrato ? 262 - (v - preco) * k : 60 + (v - preco) * k)
  const dezena = Math.ceil((preco + 1) / 10) * 10
  const grande = (v: number) =>
    v === preco || v === pago || v === dezena || (retrato && v % 5 === 0)

  function porMoeda(valor: number) {
    if (disabled) return
    if (!aberta) {
      onSay('Primeiro diga: o Dedé está certo?')
      return
    }
    if (chegou > pago) {
      onSay(`Passou do ${pago}: tire a última.`)
      return
    }
    const agora = chegou + valor
    onPlay({ ...play, moedas: [...play.moedas, valor] })
    if (agora < pago) onSay(`Chegou ao ${agora}.`)
  }
  function tirar(index: number) {
    if (disabled || !play.moedas.length) return
    const moedas = play.moedas.filter((_, other) => other !== index)
    onPlay({ ...play, moedas })
    onSay(`Voltou. Agora está no ${exploradorMetroChegou(preco, moedas)}.`)
  }
  const drag = useFaiscaDrag((item, target) => {
    if (target === 'reta') porMoeda(Number(item.slice(6)))
  })

  const reta = (
    <svg
      aria-hidden="true"
      width={W}
      height={retrato ? 280 : 360}
      className={cn(marks.has('reta') && 'animate-pulse')}
      style={{ ...em(0, 0), pointerEvents: 'none' }}
    >
      {retrato ? (
        <>
          <path
            d={`M48 ${pos(preco)}V${pos(pago)}`}
            stroke={TINTA}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <path
            d={`M48 ${pos(pago)}V${pos(fim) - 10}`}
            stroke="#9aa6bd"
            strokeWidth={3}
            strokeDasharray="7 6"
          />
        </>
      ) : (
        <>
          <path
            d={`M${pos(preco)} 308H${pos(pago)}`}
            stroke={TINTA}
            strokeWidth={5}
            strokeLinecap="round"
          />
          <path
            d={`M${pos(pago)} 308H${pos(fim) + 20}`}
            stroke="#9aa6bd"
            strokeWidth={4}
            strokeDasharray="10 8"
          />
        </>
      )}
      {Array.from({ length: passos + 1 }, (_, i) => {
        const v = preco + i
        const big = grande(v)
        const cor = v <= pago ? TINTA : '#9aa6bd'
        // Em pé, o vizinho de um número grande fica só com o risquinho (não encosta no grande).
        const mudo = retrato && !big && (grande(v - 1) || grande(v + 1))
        return retrato ? (
          <g key={v}>
            <path
              d={`M${48 - (big ? 9 : 6)} ${pos(v)}H${48 + (big ? 9 : 6)}`}
              stroke={cor}
              strokeWidth={big ? 3 : 2}
            />
            <text
              x={34}
              y={pos(v) + (big ? 7 : 4)}
              textAnchor="end"
              fontFamily={BALOO}
              fontWeight={800}
              fontSize={big ? 20 : 12}
              fill={cor}
            >
              {mudo ? '' : v}
            </text>
          </g>
        ) : (
          <g key={v}>
            <path
              d={`M${pos(v)} ${308 - (big ? 14 : 9)}V${308 + (big ? 14 : 9)}`}
              stroke={cor}
              strokeWidth={big ? 4 : 3}
            />
            <text
              x={pos(v)}
              y={352}
              textAnchor="middle"
              fontFamily={BALOO}
              fontWeight={800}
              fontSize={big ? 30 : 22}
              fill={cor}
            >
              {v}
            </text>
          </g>
        )
      })}
      {retrato ? (
        <rect
          x={-2}
          y={pos(pago) - 14}
          width={40}
          height={28}
          rx={9}
          fill="none"
          stroke={VERDE.main}
          strokeWidth={3}
        />
      ) : (
        <rect
          x={pos(pago) - 30}
          y={322}
          width={60}
          height={40}
          rx={12}
          fill="none"
          stroke={VERDE.main}
          strokeWidth={3}
        />
      )}
    </svg>
  )

  let a = preco
  const postas = play.moedas.map((valor, index) => {
    const ini = a
    a += valor
    const passa = a > pago
    const ver = Math.min(a, fim)
    const [cor, borda] = DIN[valor] ?? ['#fff', '#999']
    const visual = {
      background: passa ? '#f7b6b0' : cor,
      boxShadow: `inset 0 0 0 ${retrato ? 3 : 4}px ${passa ? COR.vermelho : borda}`,
      fontFamily: BALOO,
      fontWeight: 800,
      color: TINTA,
      boxSizing: 'border-box' as const,
    }
    const pisca = passa && marks.has('passou')
    if (retrato) {
      const h = (ver - ini) * k - 2
      return (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: as moedas da reta, em ordem
          key={index}
          aria-hidden="true"
          className={cn('grid place-items-center', pisca && 'animate-pulse')}
          style={{
            ...em(60, pos(ver) + 1, 100, h),
            ...visual,
            borderRadius: 8,
            fontSize: h < 20 ? 12 : h < 30 ? 18 : 24,
            lineHeight: 1,
          }}
        >
          {valor}
        </span>
      )
    }
    return (
      <button
        // biome-ignore lint/suspicious/noArrayIndexKey: as moedas da reta, em ordem
        key={index}
        type="button"
        aria-label={`${nomeDin(valor)} na reta. Toque para tirar.`}
        disabled={disabled}
        onClick={() => tirar(index)}
        className={cn('grid place-items-center active:translate-y-1', pisca && 'animate-pulse')}
        style={{
          ...em(pos(ini) + 1, 204, (ver - ini) * k - 2, 80),
          ...visual,
          borderRadius: 12,
          fontSize: 30,
        }}
      >
        {valor}
      </button>
    )
  })

  const bandeja = EXPLORADOR_DINHEIRO.map((valor, i) => {
    const b = drag.bind(`moeda-${valor}`, disabled)
    const moeda = valor === 1
    const R = retrato ? em(6 + i * 84, 316, 78, 72) : em(60 + i * 166, 428, 150, 96)
    return (
      <button
        key={valor}
        type="button"
        aria-label={nomeDin(valor)}
        disabled={disabled}
        onPointerDown={b.onPointerDown}
        onPointerMove={b.onPointerMove}
        onPointerUp={b.onPointerUp}
        onPointerCancel={b.onPointerCancel}
        onClick={drag.tap(() => porMoeda(valor))}
        className="grid place-items-center active:translate-y-1"
        style={{
          ...R,
          zIndex: b.style ? 30 : 2,
          transform: b.style?.transform,
          touchAction: 'none',
          borderRadius: retrato ? 18 : 22,
          background: '#fff',
          boxShadow: `0 0 0 3px ${VERDE.linha}, 0 6px 0 3px ${VERDE.linha}`,
        }}
      >
        {retrato ? (
          <Dinheiro valor={valor} w={moeda ? 54 : 62} h={moeda ? 54 : 44} />
        ) : (
          <Dinheiro valor={valor} w={moeda ? 76 : 110} h={moeda ? 76 : 64} />
        )}
      </button>
    )
  })
  const textoChegou =
    chegou === preco
      ? `Começa no ${preco}`
      : chegou > pago
        ? `Passou: ${chegou}`
        : `Chegou ao ${chegou}`

  return (
    <Tela largura={W} altura={H}>
      <div data-fg-drop="reta" style={retrato ? em(0, 30, 170, 240) : em(16, 178, 1130, 180)} />
      {retrato ? (
        <Texto tamanho={22} style={em(8, 4)}>
          Custa <b style={{ fontSize: 28 }}>{preco}</b> · Pagou{' '}
          <b style={{ fontSize: 28 }}>{pago}</b>
        </Texto>
      ) : (
        <Texto tamanho={30} style={em(36, 14)}>
          O lanche custa <b style={{ fontSize: 40 }}>{preco}</b> reais · Pagou com{' '}
          <b style={{ fontSize: 40 }}>{pago}</b>
        </Texto>
      )}
      {reta}
      {postas}
      {aberta ? (
        <>
          <span
            aria-live="polite"
            style={{
              ...(retrato ? em(180, 70, 150) : em(36, 74)),
              fontFamily: BALOO,
              fontWeight: 800,
              fontSize: retrato ? 20 : 28,
              lineHeight: 1.1,
              color: VERDE.texto,
            }}
          >
            {textoChegou}
          </span>
          {retrato ? (
            <BotaoI2
              label="Tirar a última"
              tom="branco"
              tamanho={20}
              disabled={disabled || !play.moedas.length}
              onClick={() => tirar(play.moedas.length - 1)}
              style={em(180, 180, 150, 64)}
            />
          ) : null}
          <Texto nunito tamanho={retrato ? 15 : 20} style={retrato ? em(8, 290) : em(60, 394)}>
            {retrato
              ? 'Moedas e notas: toque ou arraste'
              : 'Moedas e notas: toque ou arraste para a reta. Toque na reta para tirar.'}
          </Texto>
          {bandeja}
        </>
      ) : config.placa ? (
        <div style={{ ...(retrato ? em(6, 272, 328) : em(60, 388, 1000)), zIndex: 35 }}>
          <PlacaConferir
            className="[&_button]:min-h-[60px]"
            placa={config.placa}
            disabled={disabled}
            onResponder={(veredito) => {
              onPlay({ ...play, veredito })
              if (veredito === 'errado')
                onSay(`Vamos conferir: ponha moedas e notas na reta, a partir do ${preco}.`)
            }}
          />
        </div>
      ) : null}
    </Tela>
  )
}

// ── Brinquedo do cartão: metros por centímetros ──

const AZUL = { background: '#2f7fd8', boxShadow: 'inset 0 0 0 4px #1b4f8f' }
const ROSA = { background: '#e0508c', boxShadow: 'inset 0 0 0 4px #9e2a5c' }

function Comparar({ config, play, disabled, onPlay, onSay, retrato }: Props) {
  const { metros, centimetros } = config.comparar ?? { metros: 3, centimetros: 335 }
  const cm = metros * 100
  const sobra = centimetros - cm
  const tr = play.trocou
  const bloco = (R: ReturnType<typeof em>, cor: typeof AZUL, txt: string, key: string) => (
    <span
      key={key}
      aria-hidden="true"
      className="grid place-items-center"
      style={{
        ...R,
        ...cor,
        boxSizing: 'border-box',
        borderRadius: 10,
        fontFamily: BALOO,
        fontWeight: 800,
        color: '#fff',
        textShadow: '0 2px 0 rgba(0,0,0,.25)',
        transition: 'left .6s ease, top .6s ease',
      }}
    >
      <span
        style={
          retrato
            ? { fontSize: 21, writingMode: 'vertical-rl', transform: 'rotate(180deg)' }
            : { fontSize: 28 }
        }
      >
        {txt}
      </span>
    </span>
  )
  function trocar() {
    if (disabled || tr) return
    onPlay({ ...play, trocou: true })
    onSay(
      `${metros} metros viraram ${metros} pedaços de 100: ${cm} centímetros. Agora as fitas começam juntas. Toque no pedaço que sobra.`,
    )
  }
  function tocarSobra() {
    if (disabled || !tr) return
    onPlay({ ...play, viu: true })
    onSay(`Sobram ${sobra} centímetros! Volte ao cartão e escolha.`)
  }
  const guia = (R: ReturnType<typeof em>, horizontal: boolean, txt: string) => (
    <span
      key={txt}
      aria-hidden="true"
      style={{
        ...R,
        borderLeft: horizontal ? 0 : `4px dashed ${TINTA}`,
        borderTop: horizontal ? `4px dashed ${TINTA}` : 0,
      }}
    >
      <span
        style={{
          position: 'absolute',
          ...(horizontal
            ? { left: '100%', top: -14, marginLeft: 4 }
            : { left: -40, width: 80, textAlign: 'center', top: '100%', marginTop: 4 }),
          fontFamily: BALOO,
          fontWeight: 800,
          fontSize: horizontal ? 18 : 26,
          color: TINTA,
        }}
      >
        {txt}
      </span>
    </span>
  )
  const pecas = Array.from({ length: metros }, (_, i) => i)
  if (!retrato) {
    const k = 3
    const x0 = 66
    const ya = 102
    const yb = 222
    const h = 76
    return (
      <Tela largura={LARGO} altura={440}>
        <Texto tamanho={30} style={em(36, 14)}>
          Uma fita mede {metros} metros. A outra, {centimetros} centímetros.
        </Texto>
        {tr
          ? pecas.map((i) => bloco(em(x0 + i * 100 * k, ya, 100 * k, h), AZUL, '100 cm', `a${i}`))
          : bloco(em(x0 + 100, ya, cm * k, h), AZUL, `${metros} m`, 'a')}
        {bloco(em(x0, yb, centimetros * k, h), ROSA, `${centimetros} cm`, 'b')}
        {tr ? (
          <>
            {guia(em(x0, ya - 16, 0, yb - ya + h + 32), false, '0')}
            {guia(em(x0 + cm * k, ya - 16, 0, yb - ya + h + 32), false, String(cm))}
            <button
              type="button"
              aria-label="O pedaço que sobra"
              disabled={disabled}
              onClick={tocarSobra}
              className={cn(!play.viu && 'animate-pulse')}
              style={{
                ...em(x0 + cm * k, yb, Math.max(56, sobra * k), h),
                zIndex: 20,
                borderRadius: 10,
                background: COR.amarelo,
                boxShadow: `0 0 0 4px ${COR.amareloEscuro}`,
              }}
            />
            {play.viu ? (
              <Texto tamanho={36} style={{ ...em(x0 + cm * k + 8, ya + 18), whiteSpace: 'nowrap' }}>
                {sobra} cm
              </Texto>
            ) : null}
          </>
        ) : (
          <BotaoI2
            label="Trocar metros por centímetros"
            tamanho={24}
            disabled={disabled}
            onClick={trocar}
            style={em(66, 358, 420, 68)}
          />
        )}
      </Tela>
    )
  }
  const k = 1.1
  const base = 400
  const xa = 28
  const xb = 128
  const w = 80
  const alto = Math.max(56, sobra * k)
  return (
    <Tela largura={EM_PE} altura={420}>
      {tr
        ? pecas.map((i) =>
            bloco(em(xa, base - (i + 1) * 100 * k, w, 100 * k), AZUL, '100 cm', `a${i}`),
          )
        : bloco(em(xa, base - 40 - cm * k, w, cm * k), AZUL, `${metros} m`, 'a')}
      {bloco(em(xb, base - centimetros * k, w, centimetros * k), ROSA, `${centimetros} cm`, 'b')}
      {tr ? (
        <>
          {guia(em(xa - 14, base, xb + w - xa + 28, 0), true, '0')}
          {guia(em(xa - 14, base - cm * k, xb + w - xa + 28, 0), true, String(cm))}
          <button
            type="button"
            aria-label="O pedaço que sobra"
            disabled={disabled}
            onClick={tocarSobra}
            className={cn(!play.viu && 'animate-pulse')}
            style={{
              ...em(xb, base - cm * k - (sobra * k) / 2 - alto / 2, w, alto),
              zIndex: 20,
              borderRadius: 10,
              background: 'transparent',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                ...em(0, (alto - sobra * k) / 2, w, sobra * k),
                borderRadius: 10,
                background: COR.amarelo,
                boxShadow: `0 0 0 4px ${COR.amareloEscuro}`,
              }}
            />
          </button>
          {play.viu ? (
            <Texto
              tamanho={26}
              style={{ ...em(xb + w + 10, base - centimetros * k - 4), whiteSpace: 'nowrap' }}
            >
              {sobra} cm
            </Texto>
          ) : null}
        </>
      ) : (
        <>
          <Texto tamanho={19} style={em(224, 96, 110)}>
            Uma fita: {metros} m. A outra: {centimetros} cm.
          </Texto>
          <BotaoI2
            label="Trocar metros por centímetros"
            tamanho={20}
            disabled={disabled}
            onClick={trocar}
            style={em(224, 220, 108, 128)}
          />
        </>
      )}
    </Tela>
  )
}

// ── A figura do cartão (R3) ──

export function MetroCartao({ config }: Readonly<{ config: FaiscaGameConfigOf<'metro'> }>) {
  const [ref, retrato] = useRetratoI2()
  const comparar = config.comparar
  if (!comparar) return null
  const { metros, centimetros } = comparar
  const q = `Uma fita mede ${metros} metros. Outra mede ${centimetros} centímetros. Quantos centímetros uma tem a mais?`
  const fita = (
    x: number,
    y: number,
    w: number,
    h: number,
    cor: typeof AZUL,
    txt: string,
    fs: number,
  ) => (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={8}
        fill={cor.background}
        stroke={cor === AZUL ? '#1b4f8f' : '#9e2a5c'}
        strokeWidth={3}
      />
      <text
        x={x + w / 2}
        y={y + h / 2 + fs * 0.36}
        textAnchor="middle"
        fontFamily={BALOO}
        fontWeight={800}
        fontSize={fs}
        fill="#fff"
      >
        {txt}
      </text>
    </g>
  )
  const linha = (x: number, y: number, fs: number, txt: string) => (
    <text
      key={txt}
      x={x}
      y={y}
      textAnchor="middle"
      fontFamily={NUNITO}
      fontWeight={900}
      fontSize={fs}
      fill={TINTA}
    >
      {txt}
    </text>
  )
  const rotulo = `${q} Uma fita com a etiqueta ${metros} m e outra com a etiqueta ${centimetros} cm.`
  return (
    <div ref={ref} className="w-full">
      {retrato ? (
        <svg
          role="img"
          aria-label={rotulo}
          viewBox="0 0 342 236"
          className="mx-auto h-auto w-full max-w-[342px]"
        >
          <rect width={342} height={236} rx={18} fill={COR.fundo} />
          {linha(171, 28, 17, `Uma fita mede ${metros} metros. Outra mede`)}
          {linha(171, 50, 17, `${centimetros} centímetros. Quantos centímetros`)}
          {linha(171, 72, 17, 'uma tem a mais?')}
          {fita(20, 100, 270, 48, AZUL, `${metros} m`, 26)}
          {fita(20, 166, 302, 48, ROSA, `${centimetros} cm`, 26)}
        </svg>
      ) : (
        <svg role="img" aria-label={rotulo} viewBox="0 0 1104 262" className="h-auto w-full">
          <rect width={1104} height={262} rx={22} fill={COR.fundo} />
          {linha(
            552,
            40,
            27,
            `Uma fita mede ${metros} metros. Outra mede ${centimetros} centímetros.`,
          )}
          {linha(552, 76, 27, 'Quantos centímetros uma tem a mais?')}
          {fita(150, 106, 720, 58, AZUL, `${metros} m`, 32)}
          {fita(150, 182, 804, 58, ROSA, `${centimetros} cm`, 32)}
        </svg>
      )}
    </div>
  )
}
