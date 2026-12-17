'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import { exploradorCombinarArvore } from '@sistemazero/core/activity-games/explorador/i2'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  ANEL_ESCOLHIDO,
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
import { useTreme } from './m2-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * I07 · Todas as combinações (protótipos `I07-Combinacoes` e `I07-Combinacoes-celular`).
 * - Objeto (todos): cartas de algarismo nas casas D e U; Guardar põe o número no álbum (repetido
 *   treme); Organizar arruma pela carta das dezenas; “Achei todos” antes da hora confere e mostra
 *   as fileiras que faltam.
 * - Desenho (todos): a árvore deitada pão → recheio → suco; tocar num nó faz brotar os galhos; as
 *   cartas dizem quantos lanches.
 * - Brinquedo do cartão: a tabela adesivos × molduras, com a casa proibida riscada.
 */

/** Ícones de um caminho só (viewBox 0 0 40 40), os do protótipo. */
const IC: Record<string, string> = {
  frances: 'M4 24c0-8 8-13 16-13s16 5 16 13c0 4-4 6-16 6S4 28 4 24z',
  forma: 'M8 34V18c-3 0-5-3-5-6 0-4 4-6 8-6h18c4 0 8 2 8 6 0 3-2 6-5 6v16z',
  queijo: 'M4 30L32 8l4 6v16z',
  presunto: 'M20 6c9 0 16 6 16 14s-7 14-16 14S4 28 4 20 11 6 20 6z',
  ovo: 'M20 4c8 0 15 7 15 16s-7 15-15 15S5 29 5 20 12 4 20 4z',
  suco: 'M9 8h22l-3 26H12z',
  estrela: 'M20 3l5 10.5 11.5 1.5-8.5 8 2.2 11.5L20 29l-10.2 5.5L12 23 3.5 15l11.5-1.5z',
  coracao: 'M20 35L6 21c-4-4-4-10 0-14s10-3 14 2c4-5 10-6 14-2s4 10 0 14z',
  lua: 'M27 5a15 15 0 1 0 8 25A13 13 0 0 1 27 5z',
  bola: 'M20 5a15 15 0 1 1 0 30a15 15 0 1 1 0-30z',
  losango: 'M20 3l15 17-15 17L5 20z',
  redonda: 'M20 3a17 17 0 1 1 0 34a17 17 0 1 1 0-34z',
  quadrada: 'M4 4h32v32H4z',
  triangular: 'M20 3l18 33H2z',
}
const GEMA = 'M20 14a6 6 0 1 1 0 12a6 6 0 1 1 0-12z'
const CORES: Record<string, string> = {
  frances: '#e0a25a',
  forma: '#f1d29a',
  queijo: '#ffd23f',
  presunto: '#f6a5b5',
  ovo: '#ffffff',
  laranja: '#ff9a1f',
  uva: '#8e44ad',
  estrela: '#ffc02e',
  coracao: '#e0508c',
  lua: '#5b8def',
  bola: '#0f9a55',
  losango: '#c2410c',
}
const NOMES: Record<string, string> = {
  frances: 'francês',
  forma: 'de forma',
  queijo: 'queijo',
  presunto: 'presunto',
  ovo: 'ovo',
  laranja: 'laranja',
  uva: 'uva',
  estrela: 'estrela',
  coracao: 'coração',
  lua: 'lua',
  bola: 'bola',
  losango: 'losango',
  redonda: 'redonda',
  quadrada: 'quadrada',
  triangular: 'triangular',
}
const EXTENSO = [
  'zero',
  'um',
  'dois',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
  'dez',
  'onze',
  'doze',
  'treze',
  'catorze',
  'quinze',
]
const extenso = (n: number) => EXTENSO[n] ?? String(n)
const Maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

function Icone({
  s,
  nome,
  cor,
  gema = false,
}: Readonly<{ s: number; nome: string; cor?: string; gema?: boolean }>) {
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 40 40"
      aria-hidden="true"
      style={{ flex: 'none', display: 'block' }}
    >
      <path
        d={IC[nome] ?? ''}
        fill={cor ?? CORES[nome] ?? '#fff'}
        stroke={TINTA}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {gema ? <path d={GEMA} fill={COR.amarelo} /> : null}
    </svg>
  )
}

export function CombinarJogo(props: ExploradorGameProps<'combinar'>) {
  const [ref, retrato] = useRetratoI2()
  const { config } = props
  return (
    <div ref={ref} className="w-full">
      {config.digits ? (
        <Album {...props} retrato={retrato} />
      ) : config.arvore ? (
        <Arvore {...props} retrato={retrato} />
      ) : (
        <Quadros {...props} retrato={retrato} />
      )}
    </div>
  )
}

type Props = ExploradorGameProps<'combinar'> & { retrato: boolean }

// ── Objeto: as cartas, as casas e o álbum ──

function Album({ config, play, disabled, marks, onPlay, onDecide, onSay, retrato }: Props) {
  const digits = config.digits ?? [1, 4, 7]
  const total = digits.length * (digits.length - 1)
  const [casas, setCasas] = useState<readonly (number | null)[]>([null, null])
  const [sel, setSel] = useState<number | null>(null)
  const [org, setOrg] = useState(false)
  const [treme, tremer] = useTreme<string>()
  const falta = digits.some((d) => marks.has(`falta-${d}`))
  const L = retrato
    ? {
        carta: { x: 0, y: 2, w: 104, h: 80, gap: 14, fs: 50 },
        casa: { x: 6, y: 108, w: 106, h: 90, gap: 10 },
        slot: { x: 6, y: 210, gx: 168, gy: 58, w: 160, h: 52, fs: 32 },
      }
    : {
        carta: { x: 76, y: 64, w: 110, h: 120, gap: 24, fs: 64 },
        casa: { x: 76, y: 238, w: 150, h: 160, gap: 24 },
        slot: { x: 666, y: 68, gx: 230, gy: 110, w: 210, h: 96, fs: 54 },
      }
  const casaR = (k: number) =>
    em(L.casa.x + k * (L.casa.w + L.casa.gap), L.casa.y, L.casa.w, L.casa.h)
  const posCarta = (i: number) => {
    const k = casas.indexOf(digits[i] ?? -1)
    if (k >= 0)
      return {
        x: L.casa.x + k * (L.casa.w + L.casa.gap) + (L.casa.w - L.carta.w) / 2,
        y: L.casa.y + (L.casa.h - L.carta.h) / 2 - 3,
      }
    return { x: L.carta.x + i * (L.carta.w + L.carta.gap), y: L.carta.y }
  }
  function porNaCasa(i: number, k: number) {
    const d = digits[i] ?? 0
    const next = casas.map((v) => (v === d ? null : v))
    next[k] = d
    setCasas(next)
    setSel(null)
  }
  function tocarCarta(i: number) {
    if (disabled) return
    const onde = casas.indexOf(digits[i] ?? -1)
    if (onde >= 0) {
      setCasas(casas.map((v, k) => (k === onde ? null : v)))
      setSel(i)
      return
    }
    setSel(sel === i ? null : i)
  }
  function tocarCasa(k: number) {
    if (disabled) return
    if (sel === null) {
      if (casas[k] !== null) setCasas(casas.map((v, other) => (other === k ? null : v)))
      else onSay('Toque numa carta e depois na casa.')
      return
    }
    porNaCasa(sel, k)
  }
  function guardar() {
    if (disabled) return
    if (casas.includes(null)) {
      onSay('Ponha uma carta em cada casa: dezenas e unidades.')
      return
    }
    const n = `${casas[0]}${casas[1]}`
    if (play.achados.includes(n)) {
      tremer(n)
      onSay('Esse já tem!')
      return
    }
    const achados = [...play.achados, n]
    setCasas([null, null])
    if (achados.length >= total) setOrg(true)
    onPlay({ ...play, achados })
    if (achados.length < total) onSay(`${n} no álbum!`)
  }
  const drag = useFaiscaDrag((item, target) => {
    const i = Number(item.slice(6))
    if (target.startsWith('casa-')) porNaCasa(i, Number(target.slice(5)))
    else setCasas(casas.map((v) => (v === digits[i] ? null : v)))
  })
  const slotR = (k: number) =>
    em(L.slot.x + (k % 2) * L.slot.gx, L.slot.y + Math.floor(k / 2) * L.slot.gy, L.slot.w, L.slot.h)
  const porLinha = digits.length - 1
  const slots: { n: string; vazio: boolean; pisca: boolean }[] = []
  if (org || falta) {
    for (const d of digits) {
      const meus = play.achados.filter((key) => Number(key[0]) === d).sort()
      for (let k = 0; k < porLinha; k++) {
        const n = meus[k]
        slots.push(
          n
            ? { n, vazio: false, pisca: false }
            : { n: falta ? `${d} _` : '', vazio: true, pisca: falta },
        )
      }
    }
  } else
    for (let k = 0; k < total; k++) {
      const n = play.achados[k]
      slots.push(n ? { n, vazio: false, pisca: false } : { n: '', vazio: true, pisca: false })
    }
  const cheio = !casas.includes(null)
  return (
    <Tela largura={retrato ? EM_PE : LARGO} altura={retrato ? 450 : 510}>
      <div data-fg-drop="mesa" style={em(0, 0, retrato ? EM_PE : LARGO, retrato ? 450 : 510)} />
      {retrato ? null : (
        <>
          <Texto tamanho={26} style={em(36, 16)}>
            Forme números com cartas diferentes
          </Texto>
          <Texto tamanho={28} style={em(666, 20)}>
            Álbum
          </Texto>
        </>
      )}
      {[0, 1].map((k) => (
        <button
          key={k}
          type="button"
          data-fg-drop={`casa-${k}`}
          aria-label={`Casa das ${k ? 'unidades' : 'dezenas'}`}
          disabled={disabled}
          onClick={() => tocarCasa(k)}
          style={{
            ...casaR(k),
            borderRadius: 22,
            background: '#fff',
            boxShadow: sel !== null ? ANEL_ESCOLHIDO : `inset 0 0 0 3px ${VERDE.main}`,
          }}
        >
          <span
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: retrato ? -21 : -30,
              textAlign: 'center',
              fontFamily: NUNITO,
              fontWeight: 900,
              fontSize: retrato ? 15 : 20,
              color: VERDE.texto,
            }}
          >
            {k ? 'unidades' : 'dezenas'}
          </span>
        </button>
      ))}
      {digits.map((d, i) => {
        const p = posCarta(i)
        const b = drag.bind(`carta-${i}`, disabled)
        return (
          <button
            key={d}
            type="button"
            aria-label={`Carta ${d}`}
            aria-pressed={sel === i}
            disabled={disabled}
            onPointerDown={b.onPointerDown}
            onPointerMove={b.onPointerMove}
            onPointerUp={b.onPointerUp}
            onPointerCancel={b.onPointerCancel}
            onClick={drag.tap(() => tocarCarta(i))}
            style={{
              ...em(p.x, p.y, L.carta.w, L.carta.h),
              zIndex: b.style ? 30 : 3,
              transform: b.style?.transform,
              touchAction: 'none',
              borderRadius: 20,
              background: '#fff',
              boxShadow: sel === i ? ANEL_ESCOLHIDO : `0 0 0 3px ${TINTA}, 0 6px 0 3px ${TINTA}`,
              fontFamily: BALOO,
              fontWeight: 800,
              fontSize: L.carta.fs,
              color: VERDE.texto,
            }}
          >
            {d}
          </button>
        )
      })}
      <BotaoI2
        label="Guardar"
        tamanho={retrato ? 22 : 30}
        disabled={disabled}
        onClick={guardar}
        className={cn(cheio && 'animate-pulse')}
        style={retrato ? em(238, 108, 96, 90) : em(436, 274, 190, 90)}
      />
      {slots.map((slot, k) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: os lugares do álbum, fixos
          key={k}
          role="img"
          aria-label={slot.vazio ? 'Lugar vazio do álbum' : `Número ${slot.n} no álbum`}
          className={cn(
            'grid place-items-center',
            slot.pisca && 'animate-pulse',
            treme === slot.n && 'fg-wrong',
          )}
          style={{
            ...slotR(k),
            boxSizing: 'border-box',
            borderRadius: retrato ? 16 : 22,
            background: slot.vazio
              ? slot.pisca
                ? COR.amareloClaro
                : 'rgba(255,255,255,.5)'
              : '#fff',
            border: `3px ${slot.vazio ? 'dashed' : 'solid'} ${slot.pisca ? '#e8a317' : '#9cd1b5'}`,
            fontFamily: BALOO,
            fontWeight: 800,
            fontSize: L.slot.fs,
            color: slot.vazio ? COR.amareloEscuro : VERDE.texto,
          }}
        >
          {slot.n}
        </span>
      ))}
      <BotaoI2
        label="Organizar"
        tom="branco"
        tamanho={retrato ? 22 : 28}
        disabled={disabled}
        onClick={() => {
          setOrg(true)
          onSay('Arrumei pela carta das dezenas: uma fileira para cada carta na frente.')
        }}
        style={retrato ? em(6, 384, 160, 60) : em(666, 418, 210, 84)}
      />
      <BotaoI2
        label="Achei todos"
        tom="amarelo"
        tamanho={retrato ? 22 : 28}
        disabled={disabled}
        onClick={() => {
          setOrg(true)
          onDecide?.(play)
        }}
        style={retrato ? em(174, 384, 160, 60) : em(896, 418, 220, 84)}
      />
    </Tela>
  )
}

// ── Desenho: a árvore dos lanches ──

function Arvore({ config, play, disabled, marks, onPlay, onSay, retrato }: Props) {
  const arvore = config.arvore ?? {
    paes: ['frances', 'forma'],
    recheios: ['queijo', 'presunto', 'ovo'],
    sucos: ['laranja', 'uva'],
  }
  const P = arvore.paes.length
  const R = arvore.recheios.length
  const S = arvore.sucos.length
  const total = P * R * S
  const L = retrato
    ? {
        px: 2,
        pw: 80,
        ph: 80,
        rx: 88,
        rw: 104,
        rh: 56,
        fx: 198,
        fw: 64,
        fh: 28,
        y0: 4,
        gy: 30,
        fs: [15, 13, 14],
        isz: [34, 24, 20],
      }
    : {
        px: 36,
        pw: 210,
        ph: 96,
        rx: 336,
        rw: 210,
        rh: 62,
        fx: 656,
        fw: 200,
        fh: 36,
        y0: 26,
        gy: 42,
        fs: [22, 20, 18],
        isz: [52, 40, 26],
      }
  const cy = (f: number) => L.y0 + f * L.gy + L.fh / 2
  const aberto = (key: string) => play.abertos.includes(key)
  const pisca = marks.has('fechados')
  const ringOn = `0 0 0 4px ${COR.amarelo}, 0 6px 0 4px ${COR.amareloEscuro}`
  const ringOff = '0 0 0 3px #d9c9a8, 0 5px 0 3px #c9b48e'
  function abrirPao(i: number) {
    if (disabled) return
    const nome = NOMES[arvore.paes[i] ?? ''] ?? ''
    if (aberto(`p${i}`)) {
      onSay('Agora toque num recheio para ver os sucos.')
      return
    }
    onPlay({ ...play, abertos: [...play.abertos, `p${i}`] })
    onSay(`Pão ${nome}: ${extenso(R)} recheios.`)
  }
  function abrirRecheio(i: number, j: number) {
    if (disabled || aberto(`p${i}-${j}`)) return
    onPlay({ ...play, abertos: [...play.abertos, `p${i}-${j}`] })
    onSay(
      `Com ${NOMES[arvore.recheios[j] ?? ''] ?? ''}: ${extenso(S)} sucos, ${extenso(S)} lanches.`,
    )
  }
  const galhos: string[] = []
  const nos: ReactNode[] = []
  let folhas = 0
  for (let i = 0; i < P; i++) {
    const pao = arvore.paes[i] ?? 'frances'
    const pc = (cy(i * R * S) + cy((i + 1) * R * S - 1)) / 2
    const fechadoP = !aberto(`p${i}`)
    nos.push(
      <button
        key={`p${i}`}
        type="button"
        aria-label={`Pão ${NOMES[pao]}${fechadoP ? ': toque para ver os recheios' : ''}`}
        disabled={disabled}
        onClick={() => abrirPao(i)}
        className={cn(
          'flex items-center justify-center active:translate-y-1',
          fechadoP && pisca && 'animate-pulse',
        )}
        style={{
          ...em(L.px, pc - L.ph / 2, L.pw, L.ph),
          padding: '0 4px',
          borderRadius: 20,
          background: '#fff7e8',
          boxShadow: fechadoP ? ringOn : ringOff,
          flexDirection: retrato ? 'column' : 'row',
          gap: retrato ? 2 : 10,
          fontFamily: NUNITO,
          fontWeight: 900,
          fontSize: L.fs[0],
          lineHeight: 1,
          color: '#7a5a2b',
        }}
      >
        <Icone s={L.isz[0] ?? 40} nome={pao} />
        <span>{NOMES[pao]}</span>
      </button>,
    )
    if (fechadoP) continue
    for (let j = 0; j < R; j++) {
      const rec = arvore.recheios[j] ?? 'queijo'
      const rc = (cy((i * R + j) * S) + cy((i * R + j + 1) * S - 1)) / 2
      const fechado = !aberto(`p${i}-${j}`)
      galhos.push(`M${L.px + L.pw} ${pc} L${L.rx} ${rc}`)
      nos.push(
        <button
          key={`p${i}-${j}`}
          type="button"
          aria-label={`Pão ${NOMES[pao]} com ${NOMES[rec]}${fechado ? ': toque para ver os sucos' : ''}`}
          disabled={disabled}
          onClick={() => abrirRecheio(i, j)}
          className={cn(
            'flex items-center active:translate-y-1',
            fechado && pisca && 'animate-pulse',
          )}
          style={{
            ...em(L.rx, rc - L.rh / 2, L.rw, L.rh),
            padding: '0 6px',
            gap: 6,
            borderRadius: 16,
            background: '#fff',
            boxShadow: fechado ? ringOn : ringOff,
            fontFamily: NUNITO,
            fontWeight: 900,
            fontSize: L.fs[1],
            color: TINTA,
          }}
        >
          <Icone s={L.isz[1] ?? 30} nome={rec} gema={rec === 'ovo'} />
          <span>{NOMES[rec]}</span>
        </button>,
      )
      if (fechado) continue
      for (let q = 0; q < S; q++) {
        const suco = arvore.sucos[q] ?? 'laranja'
        const f = (i * R + j) * S + q
        folhas += 1
        galhos.push(`M${L.rx + L.rw} ${rc} L${L.fx} ${cy(f)}`)
        nos.push(
          <span
            key={`f${f}`}
            role="img"
            aria-label={`Lanche ${folhas}: pão ${NOMES[pao]}, ${NOMES[rec]} e suco de ${NOMES[suco]}`}
            className={cn('flex items-center', marks.has('sucos') && 'animate-pulse')}
            style={{
              ...em(L.fx, cy(f) - L.fh / 2, L.fw, L.fh),
              boxSizing: 'border-box',
              padding: '0 6px',
              gap: 5,
              borderRadius: 10,
              background: '#eaf7ef',
              boxShadow: 'inset 0 0 0 2px #9cd1b5',
              fontFamily: NUNITO,
              fontWeight: 900,
              fontSize: L.fs[2],
              color: TINTA,
            }}
          >
            <Icone s={L.isz[2] ?? 20} nome="suco" cor={CORES[suco]} />
            {retrato ? null : <span>{NOMES[suco]}</span>}
            <b style={{ marginLeft: 'auto', color: VERDE.texto }}>{folhas}</b>
          </span>,
        )
      }
    }
  }
  const conta = folhas ? `Lanches na árvore: ${folhas}` : 'Toque num pão'
  return (
    <Tela largura={retrato ? EM_PE : LARGO} altura={retrato ? 392 : 524}>
      <svg
        aria-hidden="true"
        width={retrato ? EM_PE : LARGO}
        height={retrato ? 392 : 524}
        style={{ ...em(0, 0), pointerEvents: 'none' }}
      >
        <path
          d={galhos.join(' ') || 'M0 0'}
          fill="none"
          stroke="#7a5a2b"
          strokeWidth={retrato ? 3 : 4}
          strokeLinecap="round"
        />
      </svg>
      {nos}
      {retrato ? (
        <Texto nunito tamanho={14} style={em(4, 368)}>
          {conta}
        </Texto>
      ) : (
        <>
          <Texto tamanho={26} style={em(926, 28, 200)}>
            Quantos lanches diferentes?
          </Texto>
          <Texto nunito tamanho={19} style={em(926, 358, 200)}>
            {conta}
          </Texto>
        </>
      )}
      <Cartas
        options={config.options ?? []}
        value={play.answer}
        disabled={disabled}
        marks={marks}
        onPick={(answer) =>
          onPlay({
            ...play,
            answer,
            // Com a resposta certa a árvore abre inteira (o protótipo vence mesmo antes de completar).
            abertos: answer === total ? exploradorCombinarArvore(P, R) : play.abertos,
          })
        }
        {...(retrato
          ? { x: 272, y: 40, w: 64, h: 60, fs: 32, gap: 8, colunas: 1 }
          : { x: 926, y: 118, w: 94, h: 96, fs: 46, gap: 12, colunas: 2 })}
      />
    </Tela>
  )
}

// ── Brinquedo do cartão: a tabela dos quadros ──

function Quadros({ config, play, disabled, onPlay, onSay, retrato }: Props) {
  const quadros = config.quadros ?? {
    adesivos: ['estrela'],
    molduras: ['redonda'],
    proibida: [0, 0] as const,
  }
  const [treme, tremer] = useTreme<string>()
  const total = quadros.adesivos.length * quadros.molduras.length - 1
  const S = retrato
    ? {
        hy: 0,
        hh: 38,
        x0: 60,
        gx: 88,
        cw: 82,
        y0: 42,
        gy: 62,
        ch: 60,
        rx: 2,
        rw: 54,
        isz: [34, 30],
        fr: 38,
      }
    : {
        hy: 22,
        hh: 62,
        x0: 376,
        gx: 156,
        cw: 142,
        y0: 94,
        gy: 88,
        ch: 78,
        rx: 276,
        rw: 84,
        isz: [52, 46],
        fr: 56,
      }
  const [pi, pj] = quadros.proibida
  function tocar(i: number, j: number) {
    if (disabled) return
    const key = `${i}-${j}`
    if (i === pi && j === pj) {
      tremer(key)
      onSay(
        `${Maiuscula(NOMES[quadros.adesivos[i] ?? ''] === 'estrela' ? 'a estrela' : `o adesivo ${NOMES[quadros.adesivos[i] ?? '']}`)} não pode ir na moldura ${NOMES[quadros.molduras[j] ?? '']}.`,
      )
      return
    }
    const on = play.achados.includes(key)
    const achados = on ? play.achados.filter((k) => k !== key) : [...play.achados, key]
    onPlay({ ...play, achados })
    if (!on && achados.length === total)
      onSay(`${Maiuscula(extenso(total))} quadros! Volte ao cartão e escolha.`)
    else if (!on) onSay(String(achados.length))
  }
  return (
    <Tela largura={retrato ? EM_PE : LARGO} altura={retrato ? 350 : 532}>
      {retrato ? null : (
        <Texto nunito tamanho={20} style={em(36, 28, 220)}>
          Toque para acender cada quadro.
        </Texto>
      )}
      {quadros.molduras.map((m, j) => (
        <span
          key={m}
          role="img"
          aria-label={`Moldura ${NOMES[m]}`}
          style={em(
            S.x0 + j * S.gx + (S.cw - (S.isz[0] ?? 40)) / 2,
            S.hy + (S.hh - (S.isz[0] ?? 40)) / 2,
          )}
        >
          <Icone s={S.isz[0] ?? 40} nome={m} cor="#fff" />
        </span>
      ))}
      {quadros.adesivos.map((a, i) => (
        <span
          key={a}
          role="img"
          aria-label={`Adesivo ${NOMES[a]}`}
          style={em(
            S.rx + (S.rw - (S.isz[1] ?? 34)) / 2,
            S.y0 + i * S.gy + (S.ch - (S.isz[1] ?? 34)) / 2,
          )}
        >
          <Icone s={S.isz[1] ?? 34} nome={a} />
        </span>
      ))}
      {quadros.adesivos.flatMap((a, i) =>
        quadros.molduras.map((m, j) => {
          const key = `${i}-${j}`
          const proib = i === pi && j === pj
          const on = play.achados.includes(key)
          return (
            <button
              key={key}
              type="button"
              aria-label={
                proib
                  ? `${Maiuscula(NOMES[a] ?? '')} na moldura ${NOMES[m]}: proibido`
                  : `Adesivo ${NOMES[a]} na moldura ${NOMES[m]}${on ? ', aceso' : ''}`
              }
              aria-pressed={proib ? undefined : on}
              disabled={disabled}
              onClick={() => tocar(i, j)}
              className={cn(
                'grid place-items-center active:translate-y-0.5',
                treme === key && 'fg-wrong',
              )}
              style={{
                ...em(S.x0 + j * S.gx, S.y0 + i * S.gy, S.cw, S.ch),
                borderRadius: 14,
                background: proib ? COR.vermelhoClaro : on ? COR.verdeClaro : '#fff',
                backgroundImage: proib
                  ? `linear-gradient(to top right, transparent calc(50% - 3px), ${COR.vermelho} calc(50% - 3px), ${COR.vermelho} calc(50% + 3px), transparent calc(50% + 3px))`
                  : undefined,
                boxShadow: proib
                  ? `0 0 0 3px ${COR.vermelho}`
                  : on
                    ? `0 0 0 3px ${COR.verde}, 0 5px 0 3px ${COR.verdeEscuro}`
                    : `0 0 0 3px ${COR.borda}, 0 5px 0 3px ${COR.bordaFundo}`,
              }}
            >
              <svg
                width={S.fr}
                height={S.fr}
                viewBox="0 0 40 40"
                aria-hidden="true"
                style={{ opacity: on ? 1 : proib ? 0.35 : 0 }}
              >
                <path
                  d={IC[m] ?? ''}
                  fill="#fff"
                  stroke="#7a5a2b"
                  strokeWidth={4}
                  strokeLinejoin="round"
                />
                <g transform="translate(11 11) scale(.45)">
                  <path
                    d={IC[a] ?? ''}
                    fill={CORES[a]}
                    stroke={TINTA}
                    strokeWidth={3}
                    strokeLinejoin="round"
                  />
                </g>
              </svg>
            </button>
          )
        }),
      )}
      {retrato ? (
        <span
          aria-live="polite"
          style={{
            ...em(0, 0, 58),
            textAlign: 'center',
            fontFamily: BALOO,
            fontWeight: 800,
            fontSize: 13,
            lineHeight: 1,
            color: VERDE.texto,
          }}
        >
          Acesos
          <br />
          <b style={{ fontSize: 28 }}>{play.achados.length}</b>
        </span>
      ) : (
        <span
          aria-live="polite"
          style={{
            ...em(876, 148, 240),
            textAlign: 'center',
            fontFamily: BALOO,
            fontWeight: 800,
            fontSize: 28,
            lineHeight: 1.1,
            color: VERDE.texto,
          }}
        >
          Quadros acesos
          <br />
          <b style={{ fontSize: 80 }}>{play.achados.length}</b>
        </span>
      )}
    </Tela>
  )
}

// ── A figura do cartão (R3) ──

export function CombinarCartao({ config }: Readonly<{ config: FaiscaGameConfigOf<'combinar'> }>) {
  const [ref, retrato] = useRetratoI2()
  const quadros = config.quadros
  if (!quadros) return null
  const [pi, pj] = quadros.proibida
  const proibA = quadros.adesivos[pi] ?? 'estrela'
  const proibM = quadros.molduras[pj] ?? 'redonda'
  const q = `Há ${quadros.adesivos.length} adesivos e ${quadros.molduras.length} molduras. O adesivo de ${NOMES[proibA]} não pode ir na moldura ${NOMES[proibM]}. Quantos quadros diferentes?`
  const g = (x: number, y: number, s: number, nome: string, cor: string) => (
    <g key={`${nome}-${x}-${y}`} transform={`translate(${x} ${y}) scale(${s / 40})`}>
      <path d={IC[nome] ?? ''} fill={cor} stroke={TINTA} strokeWidth={2.5} strokeLinejoin="round" />
    </g>
  )
  const t = (
    x: number,
    y: number,
    fs: number,
    txt: string,
    cor = TINTA,
    anchor: 'middle' | 'end' = 'middle',
  ) => (
    <text
      key={`${x}-${y}`}
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily={NUNITO}
      fontWeight={900}
      fontSize={fs}
      fill={cor}
    >
      {txt}
    </text>
  )
  return (
    <div ref={ref} className="w-full">
      {retrato ? (
        <svg
          role="img"
          aria-label={q}
          viewBox="0 0 342 236"
          className="mx-auto h-auto w-full max-w-[342px]"
        >
          <rect width={342} height={236} rx={18} fill={COR.fundo} />
          {t(
            171,
            24,
            16,
            `Há ${quadros.adesivos.length} adesivos e ${quadros.molduras.length} molduras. O adesivo`,
          )}
          {t(171, 45, 16, `de ${NOMES[proibA]} não pode ir na moldura`)}
          {t(171, 66, 16, `${NOMES[proibM]}. Quantos quadros diferentes?`)}
          {quadros.adesivos.map((n, i) => g(30 + i * 58, 82, 40, n, CORES[n] ?? '#fff'))}
          {quadros.molduras.map((n, i) => g(30 + i * 58, 140, 40, n, '#fff'))}
          {g(234, 136, 56, proibM, '#fff')}
          {g(248, 150, 28, proibA, CORES[proibA] ?? '#fff')}
          <path
            d="M226 132 L298 198 M298 132 L226 198"
            stroke={COR.vermelho}
            strokeWidth={5}
            strokeLinecap="round"
          />
          {t(98, 206, 13, 'molduras', COR.cinza)}
          {t(262, 214, 13, 'proibido', COR.vermelho)}
        </svg>
      ) : (
        <svg role="img" aria-label={q} viewBox="0 0 1104 262" className="h-auto w-full">
          <rect width={1104} height={262} rx={22} fill={COR.fundo} />
          {t(
            552,
            40,
            26,
            `Há ${quadros.adesivos.length} adesivos e ${quadros.molduras.length} molduras. O adesivo de ${NOMES[proibA]} não pode ir na moldura ${NOMES[proibM]}.`,
          )}
          {t(552, 76, 26, 'Quantos quadros diferentes?')}
          {t(100, 140, 18, 'adesivos', COR.cinza, 'end')}
          {t(100, 226, 18, 'molduras', COR.cinza, 'end')}
          {quadros.adesivos.map((n, i) => g(140 + i * 90, 100, 60, n, CORES[n] ?? '#fff'))}
          {quadros.molduras.map((n, i) => g(140 + i * 90, 186, 60, n, '#fff'))}
          {g(790, 104, 110, proibM, '#fff')}
          {g(817, 131, 56, proibA, CORES[proibA] ?? '#fff')}
          <path
            d="M776 100 L914 224 M914 100 L776 224"
            stroke={COR.vermelho}
            strokeWidth={7}
            strokeLinecap="round"
          />
          {t(845, 250, 18, 'proibido', COR.vermelho)}
        </svg>
      )}
    </div>
  )
}
