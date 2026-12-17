'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  EXPLORADOR_CODIGOS_LETRAS,
  exploradorCodigoDupla,
  exploradorCodigoPar,
  exploradorCodigosTotal,
} from '@sistemazero/core/activity-games/explorador/v2'
import { type CSSProperties, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { useRetratoI2 } from './i2-comum'
import type { ExploradorGameProps } from './tipos'
import {
  AcaoV,
  BALOO,
  CartasV,
  COR_V,
  maiuscula,
  NUNITO,
  noPalco,
  Palco,
  PorqueNoPalco,
  palavra,
  Rotulo,
  SvgPagina,
  TINTA,
  VERDE,
} from './v2-comum'

/**
 * V07 · Códigos sem repetir (protótipos `V07-Codigos` e `V07-Codigos-celular`).
 * - Objeto (prova): o cadeado de 2 lugares e as fichas A, B, C, D (tocar ou arrastar); “Guardar”
 *   acende o código na tabela 4 × 4 (linha = 1ª letra, coluna = 2ª; a diagonal vem riscada). Com
 *   os 12, o porquê; “Achei todos” antes disso faz as casas vazias piscarem.
 * - Desenho (vale sempre): a tabela cheia; tocar num código e no seu par (AB e BA) liga a dupla
 *   (as duas da mesma cor). Com as 6 duplas, a etapa 2: com 5 letras, quantas duplas?
 * - Brinquedo do cartão: a tabela 5 × 5; tocar na letra da frente acende os códigos da linha.
 * No celular, quando o porquê sobe, o cadeado e as fichas saem e a tabela sobe.
 */

const LET = EXPLORADOR_CODIGOS_LETRAS
const PAR = ['#ffd666', '#9cd1b5', '#f6a5b5', '#8ec5e8', '#c7b2ec', '#f6ad7b'] as const

type Props = ExploradorGameProps<'codigos'> & { retrato: boolean }

export function CodigosJogo(props: ExploradorGameProps<'codigos'>) {
  const [ref, retrato] = useRetratoI2()
  const { config } = props
  return (
    <div ref={ref} className="w-full">
      {config.stage === 'objeto' ? (
        <Cadeado {...props} retrato={retrato} />
      ) : config.stage === 'desenho' ? (
        <Duplas {...props} retrato={retrato} />
      ) : (
        <Linhas {...props} retrato={retrato} />
      )}
    </div>
  )
}

/** A tabela do protótipo: cabeçalhos, casas e medidas (posições da página). */
type Tab = Readonly<{
  n: number
  hx: number
  hw: number
  x0: number
  cw: number
  gx: number
  hy: number
  hh: number
  y0: number
  ch: number
  gy: number
}>

/** O cadeado (corpo em x..x+w, y..y+hh; a alça sobe `alca`). */
function CadeadoDesenho({
  x,
  y,
  w,
  hh,
  alca,
  sw = 4,
}: Readonly<{ x: number; y: number; w: number; hh: number; alca: number; sw?: number }>) {
  const r = w * 0.28
  const cx = x + w / 2
  return (
    <>
      <path
        d={`M${cx - r} ${y + 4} V${y - alca + r} A${r} ${r} 0 0 1 ${cx + r} ${y - alca + r} V${y + 4}`}
        fill="none"
        stroke="#7d8aa3"
        strokeWidth={sw * 3}
        strokeLinecap="round"
      />
      <rect
        x={x}
        y={y}
        width={w}
        height={hh}
        rx={Math.min(28, Math.floor(hh / 5))}
        fill="#ffd666"
        stroke="#b98100"
        strokeWidth={sw}
      />
    </>
  )
}

function Xis({ s }: Readonly<{ s: number }>) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block' }}>
      <path
        d="M5 5 L19 19 M19 5 L5 19"
        stroke={COR_V.ruim}
        strokeWidth={3.6}
        strokeLinecap="round"
      />
    </svg>
  )
}

/** Os cabeçalhos verdes da tabela (as colunas, e as linhas quando não são botões). */
function Cabecalhos({
  T,
  P,
  fs,
  linhas = true,
}: Readonly<{ T: Tab; P: ReturnType<typeof noPalco>; fs: number; linhas?: boolean }>) {
  const estilo = (x: number, y: number, w: number, h: number): CSSProperties => ({
    ...P(x, y, w, h),
    borderRadius: 12,
    background: COR_V.verdeMain,
    color: '#fff',
    display: 'grid',
    placeItems: 'center',
    fontFamily: BALOO,
    fontWeight: 800,
    fontSize: fs,
  })
  return (
    <>
      {LET.slice(0, T.n).map((l, j) => (
        <span key={`c${l}`} aria-hidden="true" style={estilo(T.x0 + j * T.gx, T.hy, T.cw, T.hh)}>
          {l}
        </span>
      ))}
      {linhas
        ? LET.slice(0, T.n).map((l, i) => (
            <span
              key={`l${l}`}
              aria-hidden="true"
              style={estilo(T.hx, T.y0 + i * T.gy, T.hw, T.ch)}
            >
              {l}
            </span>
          ))
        : null}
    </>
  )
}

type TomCasa = 'vazia' | 'cheia' | 'pisca' | 'escolhida' | number

/** O estilo de uma casa da tabela (a da diagonal vem riscada, com o X). */
function estiloCasa(
  T: Tab,
  P: ReturnType<typeof noPalco>,
  i: number,
  j: number,
  tom: TomCasa,
  fs: number,
): CSSProperties {
  const diag = i === j
  const base: CSSProperties = {
    ...P(T.x0 + j * T.gx, T.y0 + i * T.gy, T.cw, T.ch),
    boxSizing: 'border-box',
    border: 0,
    padding: 0,
    borderRadius: 12,
    display: 'grid',
    placeItems: 'center',
    textAlign: 'center',
    fontFamily: BALOO,
    fontWeight: 800,
    fontSize: fs,
    lineHeight: 1,
    color: diag ? '#9e2a22' : '#06472f',
    backgroundColor: diag ? '#fdeceb' : '#fff',
    backgroundImage: diag
      ? 'repeating-linear-gradient(45deg, rgba(207,63,54,.18) 0 6px, transparent 6px 12px)'
      : 'none',
    boxShadow: diag ? 'inset 0 0 0 2px #e7a19b' : 'inset 0 0 0 2px #c9d3e3',
  }
  if (tom === 'cheia')
    return { ...base, backgroundColor: COR_V.okClaro, boxShadow: `inset 0 0 0 3px ${COR_V.ok}` }
  if (typeof tom === 'number')
    return {
      ...base,
      backgroundColor: PAR[tom % PAR.length],
      boxShadow: 'inset 0 0 0 3px rgba(15,26,51,.45)',
    }
  if (tom === 'escolhida')
    return {
      ...base,
      backgroundColor: COR_V.okClaro,
      boxShadow: `0 0 0 5px ${COR_V.amarelo}, 0 5px 0 5px ${COR_V.amareloEscuro}`,
    }
  if (tom === 'pisca') return { ...base, boxShadow: `0 0 0 4px ${COR_V.ruim}` }
  return base
}

// ── Objeto: o cadeado e a tabela ──

function tabR1(retrato: boolean, sobe: boolean): Tab {
  return retrato
    ? {
        n: 4,
        hx: 24,
        hw: 50,
        x0: 80,
        cw: 68,
        gx: 72,
        hy: sobe ? 112 : 366,
        hh: 28,
        y0: sobe ? 144 : 398,
        ch: 56,
        gy: 60,
      }
    : { n: 4, hx: 640, hw: 60, x0: 706, cw: 108, gx: 112, hy: 128, hh: 42, y0: 174, ch: 75, gy: 79 }
}

type Retangulo = readonly [number, number, number, number]
const LUGARES: Readonly<Record<'emPe' | 'largo', readonly Retangulo[]>> = {
  emPe: [
    [44, 186, 72, 72],
    [136, 186, 72, 72],
  ],
  largo: [
    [140, 250, 130, 110],
    [330, 250, 130, 110],
  ],
}

function Cadeado({ config, play, disabled, marks, onPlay, onDecide, onSay, retrato }: Props) {
  const P = noPalco(retrato)
  const n = config.letras
  const tabela = play.tabela ?? []
  const total = exploradorCodigosTotal(n)
  const cheia = tabela.length >= total
  const T = tabR1(retrato, cheia)
  const decide = onDecide ?? onPlay
  const [lug, setLug] = useState<readonly (string | null)[]>([null, null])
  const [flash, setFlash] = useState<string | null>(null)
  const lugares = retrato ? LUGARES.emPe : LUGARES.largo
  const fw = retrato ? 72 : 96
  const ficha = (i: number): readonly [number, number] =>
    retrato ? [24 + i * 84, 284] : [90 + i * 108, 396]

  function porLetra(letra: string, k?: number) {
    if (disabled || cheia) return
    const alvo = k ?? lug.indexOf(null)
    if (alvo < 0) {
      onSay('Os dois lugares estão cheios. Toque num lugar para tirar a letra.')
      return
    }
    setLug(lug.map((l, i) => (i === alvo ? letra : l)))
    setFlash(null)
  }
  function tocarLugar(k: number) {
    if (disabled || cheia) return
    if (lug[k] === null) {
      onSay('Toque numa ficha para pôr a letra aqui.')
      return
    }
    setLug(lug.map((l, i) => (i === k ? null : l)))
  }
  function guardar() {
    if (disabled || cheia) return
    if (lug.includes(null)) {
      onSay('Ponha uma letra em cada lugar.')
      return
    }
    const codigo = lug.join('')
    if (codigo[0] === codigo[1]) {
      setFlash(codigo)
      onSay('Duas letras iguais não valem.')
      return
    }
    if (tabela.includes(codigo)) {
      setFlash(codigo)
      onSay('Esse código já está na tabela.')
      return
    }
    const next = [...tabela, codigo]
    setLug([null, null])
    setFlash(null)
    if (next.length >= total) {
      decide({ ...play, tabela: next })
      return
    }
    onPlay({ ...play, tabela: next })
    onSay(`Guardou ${codigo}. Já são ${next.length}.`)
  }
  function acheiTodos() {
    if (disabled) return
    if (cheia) {
      onSay('Escolha o porquê.')
      return
    }
    setFlash(null)
    decide({ ...play, achei: (play.achei ?? 0) + 1 })
  }
  const drag = useFaiscaDrag((item, target) => {
    const k = target === 'lugar-0' ? 0 : target === 'lugar-1' ? 1 : -1
    if (k >= 0) porLetra(item.slice(6), k)
  })
  const vazias = marks.has('vazias')
  const montar = !(retrato && cheia)

  return (
    <Palco retrato={retrato}>
      {montar ? (
        <>
          <SvgPagina retrato={retrato}>
            {retrato ? (
              <CadeadoDesenho x={24} y={176} w={204} hh={92} alca={24} sw={3} />
            ) : (
              <CadeadoDesenho x={90} y={236} w={420} hh={140} alca={46} />
            )}
          </SvgPagina>
          <Rotulo
            at={retrato ? P(16, 108) : P(60, 122)}
            largura={retrato ? 358 : 540}
            tamanho={retrato ? 16 : 24}
          >
            Forme todos os códigos de duas letras diferentes. AB e BA são diferentes.
          </Rotulo>
          {lugares.map(([x, y, w, h], k) => {
            const letra = lug[k] ?? null
            return (
              <button
                key={x}
                type="button"
                data-fg-drop={`lugar-${k}`}
                aria-label={
                  letra ? `Lugar ${k + 1}: ${letra}. Toque para tirar.` : `Lugar ${k + 1} vazio`
                }
                disabled={disabled}
                onClick={() => tocarLugar(k)}
                style={{
                  ...P(x, y, w, h),
                  zIndex: 10,
                  border: 0,
                  padding: 0,
                  borderRadius: 18,
                  background: letra ? '#fff' : '#fff8e1',
                  boxShadow: letra ? '0 0 0 4px #b98100' : 'inset 0 0 0 3px #b98100',
                  fontFamily: BALOO,
                  fontWeight: 800,
                  fontSize: retrato ? 40 : 56,
                  color: VERDE.texto,
                }}
              >
                {letra ?? ''}
              </button>
            )
          })}
          {LET.slice(0, n).map((letra, i) => {
            const [x, y] = ficha(i)
            const b = drag.bind(`ficha-${letra}`, disabled || cheia)
            return (
              <button
                key={letra}
                type="button"
                aria-label={`Ficha ${letra}`}
                disabled={disabled}
                onPointerDown={b.onPointerDown}
                onPointerMove={b.onPointerMove}
                onPointerUp={b.onPointerUp}
                onPointerCancel={b.onPointerCancel}
                onClick={drag.tap(() => porLetra(letra))}
                style={{
                  ...P(x, y, fw, fw),
                  zIndex: b.style ? 50 : 20,
                  transform: b.style?.transform,
                  touchAction: 'none',
                  border: 0,
                  padding: 0,
                  borderRadius: '50%',
                  background: '#fff',
                  boxShadow: `0 0 0 4px ${VERDE.main}, 0 6px 0 4px ${VERDE.deep}`,
                  fontFamily: BALOO,
                  fontWeight: 800,
                  fontSize: retrato ? 40 : 56,
                  color: VERDE.texto,
                }}
              >
                {letra}
              </button>
            )
          })}
          <AcaoV
            label="Guardar"
            primario
            disabled={disabled}
            onClick={guardar}
            tamanho={retrato ? 22 : 30}
            at={retrato ? P(240, 152, 126, 60) : P(90, 516, 200, 84)}
          />
          <button
            type="button"
            aria-label="Achei todos"
            disabled={disabled}
            onClick={acheiTodos}
            className="transition active:translate-y-1"
            style={{
              ...(retrato ? P(240, 220, 126, 60) : P(310, 516, 220, 84)),
              zIndex: 20,
              border: 0,
              borderRadius: retrato ? 20 : 26,
              background: COR_V.amarelo,
              color: TINTA,
              fontFamily: BALOO,
              fontWeight: 800,
              fontSize: retrato ? 20 : 28,
              lineHeight: 1,
              boxShadow: `0 ${retrato ? 6 : 7}px 0 ${COR_V.amareloEscuro}`,
            }}
          >
            {retrato ? (
              <>
                Achei
                <br />
                todos
              </>
            ) : (
              'Achei todos'
            )}
          </button>
        </>
      ) : null}
      <Cabecalhos T={T} P={P} fs={retrato ? 20 : 26} />
      {Array.from({ length: n * n }, (_, k) => {
        const i = Math.floor(k / n)
        const j = k % n
        const codigo = `${LET[i]}${LET[j]}`
        const tem = tabela.includes(codigo)
        const pisca = flash === codigo || (vazias && i !== j && !tem)
        const tom: TomCasa = pisca ? 'pisca' : tem ? 'cheia' : 'vazia'
        return (
          <span
            key={codigo}
            role="img"
            aria-label={
              i === j ? `${codigo}: não vale` : tem ? `Código ${codigo} na tabela` : 'Casa vazia'
            }
            className={cn(pisca && 'animate-pulse')}
            style={estiloCasa(T, P, i, j, tom, retrato ? 30 : 40)}
          >
            {i === j ? <Xis s={retrato ? 40 : 56} /> : tem ? codigo : ''}
          </span>
        )
      })}
      <PorqueNoPalco
        porque={config.porque}
        escolha={play.porque}
        marks={marks}
        disabled={disabled}
        onEscolher={(porque) => decide({ ...play, porque })}
        topo={retrato ? 280 : 376}
        retrato={retrato}
      />
    </Palco>
  )
}

// ── Desenho: ligar os pares ──

function Duplas({ config, play, disabled, marks, onPlay, onDecide, onSay, retrato }: Props) {
  const P = noPalco(retrato)
  const n = config.letras
  const pares = play.pares ?? []
  const total = exploradorCodigosTotal(n)
  const cheio = pares.length >= total / 2
  const outras = config.outras ?? 5
  const decide = onDecide ?? onPlay
  const [sel, setSel] = useState<string | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const T: Tab = retrato
    ? { n: 4, hx: 24, hw: 50, x0: 80, cw: 68, gx: 72, hy: 156, hh: 28, y0: 188, ch: 56, gy: 60 }
    : { n: 4, hx: 640, hw: 60, x0: 706, cw: 108, gx: 112, hy: 128, hh: 42, y0: 174, ch: 75, gy: 79 }

  function tocarCodigo(codigo: string) {
    if (disabled) return
    if (codigo[0] === codigo[1]) {
      onSay('Essa casa não vale: não repete letra.')
      return
    }
    const par = exploradorCodigoPar(codigo)
    if (pares.includes(exploradorCodigoDupla(codigo))) {
      onSay(`${codigo} já está ligado com ${par}.`)
      return
    }
    if (!sel) {
      setSel(codigo)
      setFlash(null)
      onSay(`${codigo}: agora toque no código que forma a mesma dupla.`)
      return
    }
    if (sel === codigo) {
      setSel(null)
      return
    }
    const parDoSel = exploradorCodigoPar(sel)
    if (codigo !== parDoSel) {
      setSel(null)
      setFlash(parDoSel)
      onSay(`${sel} e ${codigo} são duplas diferentes: ${sel} vai com ${parDoSel}.`)
      return
    }
    const next = [...pares, exploradorCodigoDupla(codigo)]
    setSel(null)
    setFlash(null)
    onPlay({ ...play, pares: next })
    if (next.length >= total / 2)
      onSay(
        `${total} códigos, ${total / 2} duplas. Com ${outras} letras são ${exploradorCodigosTotal(outras)} códigos. Quantas duplas sem ordem?`,
      )
    else onSay(`${sel} e ${codigo}: a mesma dupla.`)
  }

  return (
    <Palco retrato={retrato}>
      <Rotulo
        at={retrato ? P(16, 108) : P(60, 128)}
        largura={retrato ? 358 : 540}
        tamanho={retrato ? 17 : 26}
      >
        E se a ordem não importar? AB e BA viram a mesma dupla. Ligue os pares.
      </Rotulo>
      <Rotulo at={retrato ? P(24, 430) : P(60, 236)} tamanho={retrato ? 20 : 28} vivo>
        {cheio ? `${total} códigos, ${total / 2} duplas` : `Duplas ligadas: ${pares.length}`}
      </Rotulo>
      <Cabecalhos T={T} P={P} fs={retrato ? 20 : 26} />
      {Array.from({ length: n * n }, (_, k) => {
        const i = Math.floor(k / n)
        const j = k % n
        const codigo = `${LET[i]}${LET[j]}`
        const p = pares.indexOf(exploradorCodigoDupla(codigo))
        const pisca = flash === codigo
        const tom: TomCasa =
          i === j ? 'vazia' : pisca ? 'pisca' : sel === codigo ? 'escolhida' : p >= 0 ? p : 'cheia'
        return (
          <button
            key={codigo}
            type="button"
            aria-label={i === j ? `${codigo}: não vale` : `Código ${codigo}`}
            aria-pressed={sel === codigo || p >= 0}
            disabled={disabled}
            onClick={() => tocarCodigo(codigo)}
            className={cn(pisca && 'animate-pulse')}
            style={{ ...estiloCasa(T, P, i, j, tom, retrato ? 28 : 40), zIndex: 10 }}
          >
            {i === j ? <Xis s={retrato ? 40 : 56} /> : codigo}
          </button>
        )
      })}
      {cheio ? (
        <>
          <Rotulo
            at={retrato ? P(24, 462) : P(60, 300)}
            largura={retrato ? 342 : 540}
            tamanho={retrato ? 17 : 26}
          >
            Com {outras} letras são {exploradorCodigosTotal(outras)} códigos. Quantas duplas sem
            ordem?
          </Rotulo>
          <CartasV
            options={config.options ?? []}
            disabled={disabled}
            onPick={(answer) => decide({ ...play, answer })}
            tom={(carta) =>
              carta !== play.answer ? 'nada' : marks.has(`carta-${carta}`) ? 'ruim' : 'escolhida'
            }
            {...(retrato
              ? { at: P(23, 512), w: 80, h: 70, fs: 36, gap: 8 }
              : { at: P(60, 390), w: 120, h: 100, fs: 50, gap: 16 })}
          />
        </>
      ) : null}
    </Palco>
  )
}

// ── Brinquedo do cartão: acender as linhas ──

function Linhas({ config, play, disabled, onPlay, onSay, retrato }: Props) {
  const P = noPalco(retrato)
  const n = config.letras
  const linhas = play.linhas ?? []
  const T: Tab = retrato
    ? { n, hx: 24, hw: 56, x0: 86, cw: 52, gx: 56, hy: 116, hh: 28, y0: 150, ch: 56, gy: 62 }
    : { n, hx: 300, hw: 84, x0: 392, cw: 120, gx: 126, hy: 132, hh: 40, y0: 178, ch: 72, gy: 80 }
  const conta = linhas.length * (n - 1)

  function tocarLinha(i: number) {
    if (disabled) return
    const letra = LET[i] ?? ''
    if (linhas.includes(i)) {
      onSay(`A linha do ${letra} já está acesa.`)
      return
    }
    const next = [...linhas, i]
    onPlay({ ...play, linhas: next })
    if (next.length === n)
      onSay(
        `${maiuscula(palavra(n))} linhas com ${n - 1} códigos: ${exploradorCodigosTotal(n)}! Volte ao cartão e escolha.`,
      )
    else onSay(`${letra} na frente: ${n - 1} códigos. Já são ${next.length * (n - 1)}.`)
  }

  return (
    <Palco retrato={retrato}>
      {retrato ? (
        <>
          <Rotulo at={P(24, 470)} largura={342} tamanho={18}>
            Toque na letra da frente de cada linha.
          </Rotulo>
          <Rotulo at={P(24, 506)} tamanho={24} vivo>
            Códigos acesos: <b style={{ fontSize: 34 }}>{conta}</b>
          </Rotulo>
        </>
      ) : (
        <>
          <Rotulo at={P(60, 140)} largura={220} tamanho={22}>
            Toque na letra da frente para acender a linha.
          </Rotulo>
          <span
            aria-live="polite"
            style={{
              ...P(60, 300, 220),
              textAlign: 'center',
              fontFamily: BALOO,
              fontWeight: 800,
              fontSize: 26,
              lineHeight: 1.1,
              color: VERDE.texto,
            }}
          >
            Códigos acesos
            <br />
            <b style={{ fontSize: 80 }}>{conta}</b>
          </span>
        </>
      )}
      <Cabecalhos T={T} P={P} fs={retrato ? 20 : 26} linhas={false} />
      {LET.slice(0, n).map((letra, i) => {
        const on = linhas.includes(i)
        return (
          <button
            key={letra}
            type="button"
            aria-label={`Linha do ${letra}: acender os códigos com ${letra} na frente`}
            aria-pressed={on}
            disabled={disabled}
            onClick={() => tocarLinha(i)}
            className="transition active:translate-y-1"
            style={{
              ...P(T.hx, T.y0 + i * T.gy, T.hw, T.ch),
              zIndex: 10,
              border: 0,
              padding: 0,
              borderRadius: 16,
              background: on ? COR_V.okClaro : COR_V.verdeMain,
              color: on ? '#06472f' : '#fff',
              boxShadow: on ? `inset 0 0 0 3px ${COR_V.ok}` : '0 5px 0 #075c3f',
              fontFamily: BALOO,
              fontWeight: 800,
              fontSize: retrato ? 26 : 32,
            }}
          >
            {letra}
          </button>
        )
      })}
      {Array.from({ length: n * n }, (_, k) => {
        const i = Math.floor(k / n)
        const j = k % n
        const codigo = `${LET[i]}${LET[j]}`
        const aceso = i !== j && linhas.includes(i)
        return (
          <span
            key={codigo}
            aria-hidden="true"
            style={estiloCasa(T, P, i, j, aceso ? 'cheia' : 'vazia', retrato ? 22 : 34)}
          >
            {i === j ? <Xis s={retrato ? 38 : 56} /> : aceso ? codigo : ''}
          </span>
        )
      })}
    </Palco>
  )
}

// ── A figura do cartão (R3) ──

const QUANTAS = ['', 'uma', 'duas', 'três', 'quatro', 'cinco'] as const

export function CodigosCartao({ config }: Readonly<{ config: FaiscaGameConfigOf<'codigos'> }>) {
  const [ref, retrato] = useRetratoI2()
  if (config.stage !== 'brinquedo') return null
  const letras = LET.slice(0, config.letras)
  const lista = `${letras.slice(0, -1).join(', ')} e ${letras.at(-1) ?? ''}`
  const q = `Com as letras ${lista}, quantos códigos de duas letras diferentes dá para formar? AB e BA são diferentes.`
  const aria = `${q} Desenho: as ${QUANTAS[letras.length] ?? letras.length} fichas de letras e o cadeado de dois lugares.`
  const ficha = (x: number, y: number, s: number, l: string) => (
    <g key={l}>
      <circle
        cx={x + s / 2}
        cy={y + s / 2}
        r={s / 2 - 2}
        fill="#fff"
        stroke={COR_V.verdeMain}
        strokeWidth={3}
      />
      <text
        x={x + s / 2}
        y={y + s * 0.68}
        textAnchor="middle"
        fontFamily={BALOO}
        fontWeight={800}
        fontSize={Math.floor(s * 0.5)}
        fill={VERDE.texto}
      >
        {l}
      </text>
    </g>
  )
  const lugar = (x: number, y: number, w: number, hh: number) => (
    <rect
      x={x}
      y={y}
      width={w}
      height={hh}
      rx={10}
      fill="#fff"
      stroke="#b98100"
      strokeWidth={3}
      strokeDasharray="8 6"
    />
  )
  const texto = (x: number, y: number, fs: number, txt: string) => (
    <text
      key={`${y}-${txt}`}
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
  return (
    <div ref={ref} className="w-full">
      {retrato ? (
        <svg
          role="img"
          aria-label={aria}
          viewBox="0 0 342 236"
          className="mx-auto h-auto w-full max-w-[342px]"
        >
          <rect width={342} height={236} rx={18} fill="#f2f8f4" />
          {[
            `Com as letras ${lista},`,
            'quantos códigos de duas letras',
            'diferentes dá para formar?',
            'AB e BA são diferentes.',
          ].map((l, i) => texto(171, 22 + i * 20, 16, l))}
          {letras.map((l, i) => ficha(22 + i * 62, 96, 50, l))}
          <CadeadoDesenho x={106} y={178} w={130} hh={52} alca={24} sw={3} />
          {lugar(120, 186, 46, 36)}
          {lugar(176, 186, 46, 36)}
        </svg>
      ) : (
        <svg role="img" aria-label={aria} viewBox="0 0 1104 262" className="h-auto w-full">
          <rect width={1104} height={262} rx={22} fill="#f2f8f4" />
          {texto(552, 38, 24, `Com as letras ${lista}, quantos códigos de duas letras`)}
          {texto(552, 70, 24, 'diferentes dá para formar? AB e BA são diferentes.')}
          {letras.map((l, i) => ficha(130 + i * 104, 130, 90, l))}
          <CadeadoDesenho x={720} y={150} w={260} hh={96} alca={44} />
          {lugar(750, 166, 90, 64)}
          {lugar(860, 166, 90, 64)}
        </svg>
      )}
    </div>
  )
}
