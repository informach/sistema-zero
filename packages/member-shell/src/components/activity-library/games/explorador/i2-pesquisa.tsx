'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  EXPLORADOR_PESQUISA_BRINQUEDOS,
  EXPLORADOR_PESQUISA_FRUTAS,
  exploradorPesquisaEmOrdem,
  exploradorPesquisaFalta,
  exploradorPesquisaTabela,
} from '@sistemazero/core/activity-games/explorador/i2'
import { useState } from 'react'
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
 * I08 · A pesquisa da escola (protótipos `I08-Pesquisa` e `I08-Pesquisa-celular`).
 * - Objeto (2 etapas): uma ficha de cada vez (camiseta = turma, fruta = coluna) vai para a casa
 *   da tabela (tocar ou arrastar; casa errada treme); com a tabela cheia, a pergunta dos totais.
 * - Desenho (2 etapas): as três plantas nos lugares, da menor para a maior; “Conferir a ordem”
 *   (o brinquedo confere sozinho) acende o lugar do meio e abre as cartas.
 * - Brinquedo do cartão: cada casa da tabela salta na reta até 30; o pedaço que falta pisca.
 */

const CAMISA = 'M14 6L8 9 3 15l5 4 3-2v17h18V17l3 2 5-4-5-6-6-3c-2 3-10 3-12 0z'
const FRUTA: Record<(typeof EXPLORADOR_PESQUISA_FRUTAS)[number], readonly [string, string]> = {
  maca: [
    'M20 13c-4-3-13-2-13 8 0 8 6 14 10 14 2 0 2-1 3-1s1 1 3 1c4 0 10-6 10-14 0-10-9-11-13-8z',
    '#e23d3d',
  ],
  banana: ['M7 5 C6 22 16 35 34 32 C36 31.6 36 29 34 28.4 C22 25.5 14 17 12 5 Z', '#ffcf3f'],
  uva: [
    'M14 12a5 5 0 1 1 0 .1zM24 12a5 5 0 1 1 0 .1zM19 20a5 5 0 1 1 0 .1zM29 20a5 5 0 1 1 0 .1zM9 20a5 5 0 1 1 0 .1zM14 28a5 5 0 1 1 0 .1zM24 28a5 5 0 1 1 0 .1zM19 35a4 4 0 1 1 0 .1z',
    '#8e44ad',
  ],
}
const NOME_FRUTA = { maca: 'maçã', banana: 'banana', uva: 'uva' } as const
const TURMA = [
  { cor: '#1e3a8a', nome: 'Turma A', curto: 'A', camiseta: 'camiseta azul-escura' },
  { cor: '#ffc02e', nome: 'Turma B', curto: 'B', camiseta: 'camiseta amarela' },
] as const
const BRINQ: Record<string, readonly [string, string, string]> = {
  bola: [
    'M20 4a16 16 0 1 1 0 32a16 16 0 1 1 0-32z',
    'M20 4v32M4 20h32M9 9c7 6 15 6 22 0M9 31c7-6 15-6 22 0',
    '#ffffff',
  ],
  pipa: ['M20 3l13 15-13 19L7 18z', 'M20 3v34M7 18h26', '#5b8def'],
  jogo: ['M6 8h28v24H6z', 'M14 14h.1M26 14h.1M20 20h.1M14 26h.1M26 26h.1', '#f6a5b5'],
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
]
const Maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

function Fruta({
  nome,
  s,
}: Readonly<{ nome: (typeof EXPLORADOR_PESQUISA_FRUTAS)[number]; s: number }>) {
  const [d, cor] = FRUTA[nome]
  return (
    <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden="true" style={{ display: 'block' }}>
      {nome === 'banana' ? (
        <>
          <path d={d} fill={cor} />
          <path
            d="M9 8 C10 21 19 30.5 33 30.5"
            fill="none"
            stroke="#e9a91f"
            strokeWidth={2}
            strokeLinecap="round"
          />
          <path
            d="M6.6 2.5 h6 v3.5 h-6 z M33 27.800 l3.5 1.200 l-.8 3.4 l-3.200 .2 z"
            fill="#8a5a2b"
          />
        </>
      ) : nome === 'maca' ? (
        <>
          <path d={d} fill={cor} />
          <path
            d="M20 12 C20 8 21 6 23 4"
            fill="none"
            stroke="#7a4b24"
            strokeWidth={2.4}
            strokeLinecap="round"
          />
          <path d="M22 8 C25 3 31 3 33 5 C31 9 26 11 22 8 Z" fill="#4caf50" />
          <ellipse cx={12.5} cy={18} rx={2.6} ry={4.2} fill="#fff" opacity={0.45} />
        </>
      ) : (
        <>
          <path d="M19 9 V3" stroke="#7a4b24" strokeWidth={2.6} strokeLinecap="round" />
          <path d="M20 6 C23 1 30 1 32 4 C30 8 25 10 20 6 Z" fill="#4caf50" />
          <path d={d} fill={cor} stroke="#73349055" strokeWidth={1.2} />
          <path
            d="M12 10.5h.1M22 10.5h.1M17 18.5h.1M27 18.5h.1M8 18.5h.1M13 26.5h.1M23 26.5h.1"
            stroke="#fff"
            strokeWidth={2.6}
            strokeLinecap="round"
            opacity={0.5}
          />
        </>
      )}
    </svg>
  )
}
function Camisa({ cor, s }: Readonly<{ cor: string; s: number }>) {
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 40 40"
      aria-hidden="true"
      style={{ display: 'block', flex: 'none' }}
    >
      <path d={CAMISA} fill={cor} stroke={cor} strokeWidth={2} strokeLinejoin="round" />
      <path
        d={CAMISA}
        fill="none"
        stroke="#0f1a33"
        strokeOpacity={0.18}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </svg>
  )
}
function Brinquedo({ nome, s }: Readonly<{ nome: string; s: number }>) {
  const [d, d2, cor] = BRINQ[nome] ?? BRINQ.bola ?? ['', '', '#fff']
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 40 40"
      aria-hidden="true"
      style={{ display: 'block', flex: 'none' }}
    >
      <path d={d} fill={cor} stroke="#3f5f9e" strokeWidth={1.8} strokeLinejoin="round" />
      <path
        d={d2}
        fill="none"
        stroke={nome === 'pipa' ? '#ffffff' : '#3f5f9e'}
        strokeWidth={nome === 'jogo' ? 4 : 2}
        strokeLinecap="round"
      />
    </svg>
  )
}

export function PesquisaJogo(props: ExploradorGameProps<'pesquisa'>) {
  const [ref, retrato] = useRetratoI2()
  const { config } = props
  return (
    <div ref={ref} className="w-full">
      {config.fichas ? (
        <Fichas {...props} retrato={retrato} />
      ) : config.plantas ? (
        <Plantas {...props} retrato={retrato} />
      ) : (
        <Saltos {...props} retrato={retrato} />
      )}
    </div>
  )
}

type Props = ExploradorGameProps<'pesquisa'> & { retrato: boolean }

// ── Objeto: as fichas na tabela ──

function Fichas({ config, play, disabled, marks, onPlay, onSay, retrato }: Props) {
  const fichas = config.fichas ?? []
  const [mais, menos] = config.compara ?? [1, 0]
  const i = play.lugares.length
  const cheia = i >= fichas.length
  const tabela = exploradorPesquisaTabela(fichas.slice(0, i))
  const [treme, tremer] = useTreme<string>()
  const G = retrato
    ? {
        hy: 152,
        hh: 40,
        rx: 0,
        rw: 50,
        x0: 52,
        gx: 96,
        cw: 92,
        y0: 196,
        gy: 88,
        ch: 82,
        isz: 34,
        tot: 374,
        voto: 22,
      }
    : {
        hy: 38,
        hh: 60,
        rx: 316,
        rw: 140,
        x0: 472,
        gx: 216,
        cw: 200,
        y0: 108,
        gy: 130,
        ch: 118,
        isz: 52,
        tot: 370,
        voto: 34,
      }
  const F = retrato
    ? { x: 105, y: 2, w: 130, h: 130, s: 64, fs: 46 }
    : { x: 46, y: 58, w: 230, h: 268, s: 130, fs: 90 }
  const fruta = (j: number) => EXPLORADOR_PESQUISA_FRUTAS[j] ?? 'maca'
  function porFicha(row: number, col: number) {
    if (disabled || cheia) return
    const f = fichas[i]
    if (!f) return
    if (f[0] !== row || f[1] !== col) {
      tremer(`${row}-${col}`)
      onSay('Olhe a camiseta e a fruta.')
      return
    }
    const lugares = [...play.lugares, row * 3 + col]
    onPlay({ ...play, lugares })
    if (lugares.length === fichas.length)
      onSay(
        `Tabela pronta! Agora: somando as duas turmas, quantos votos a ${NOME_FRUTA[fruta(mais)]} teve a mais que a ${NOME_FRUTA[fruta(menos)]}?`,
      )
    else onSay(`${TURMA[row]?.nome.toLowerCase()}, ${NOME_FRUTA[fruta(col)]}.`)
  }
  const drag = useFaiscaDrag((_, target) => {
    const [row, col] = target.slice(5).split('-').map(Number)
    if (target.startsWith('casa-') && row !== undefined && col !== undefined) porFicha(row, col)
  })
  const atual = fichas[Math.min(i, fichas.length - 1)] ?? [0, 0]
  const b = drag.bind('ficha', disabled || cheia)
  const pergunta = `Somando as duas turmas, quantos votos a ${NOME_FRUTA[fruta(mais)]} teve a mais que a ${NOME_FRUTA[fruta(menos)]}?`
  const totais = play.answer !== null || marks.has('totais')
  return (
    <Tela largura={retrato ? EM_PE : LARGO} altura={retrato ? 410 : 500}>
      <span
        aria-hidden="true"
        style={{
          ...em(G.x0 - 8, G.y0 - 8, 2 * G.gx + G.cw + 16, G.gy + G.ch + 16),
          borderRadius: 22,
          boxShadow: cheia ? `0 0 0 5px ${COR.verde}` : 'none',
        }}
      />
      {EXPLORADOR_PESQUISA_FRUTAS.map((nome, j) => (
        <span
          key={nome}
          role="img"
          aria-label={NOME_FRUTA[nome]}
          style={em(G.x0 + j * G.gx + (G.cw - G.isz) / 2, G.hy + (G.hh - G.isz) / 2)}
        >
          <Fruta nome={nome} s={G.isz} />
        </span>
      ))}
      {TURMA.map((t, row) => (
        <span
          key={t.nome}
          className="flex flex-col items-center justify-center"
          style={{
            ...em(G.rx, G.y0 + row * G.gy, G.rw, G.ch),
            gap: 2,
            fontFamily: NUNITO,
            fontWeight: 900,
            fontSize: retrato ? 13 : 19,
            color: VERDE.texto,
          }}
        >
          <Camisa cor={t.cor} s={retrato ? 40 : 60} />
          <span>{retrato ? t.curto : t.nome}</span>
        </span>
      ))}
      {[0, 1].flatMap((row) =>
        [0, 1, 2].map((col) => {
          const n = tabela[row]?.[col] ?? 0
          const key = `${row}-${col}`
          const ruim = treme === key
          return (
            <button
              key={key}
              type="button"
              data-fg-drop={`casa-${key}`}
              aria-label={`${TURMA[row]?.nome}, ${NOME_FRUTA[fruta(col)]}: ${n} votos`}
              disabled={disabled}
              onClick={() => porFicha(row, col)}
              className={cn('flex flex-wrap content-start', ruim && 'fg-wrong')}
              style={{
                ...em(G.x0 + col * G.gx, G.y0 + row * G.gy, G.cw, G.ch),
                padding: retrato ? 6 : 10,
                boxSizing: 'border-box',
                gap: 2,
                borderRadius: 16,
                background: ruim ? COR.vermelhoClaro : '#fff',
                boxShadow: ruim
                  ? `0 0 0 4px ${COR.vermelho}`
                  : `0 0 0 3px ${COR.linha}, 0 5px 0 3px ${COR.bordaFundo}`,
              }}
            >
              {Array.from({ length: n }, (_, v) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: votos iguais, sem identidade própria
                <Camisa key={v} cor={TURMA[row]?.cor ?? '#fff'} s={G.voto} />
              ))}
              {n ? (
                <span
                  style={{
                    position: 'absolute',
                    right: retrato ? 8 : 12,
                    bottom: retrato ? 2 : 4,
                    fontFamily: BALOO,
                    fontWeight: 800,
                    fontSize: retrato ? 28 : 40,
                    lineHeight: 1.1,
                    color: VERDE.texto,
                  }}
                >
                  {n}
                </span>
              ) : null}
            </button>
          )
        }),
      )}
      {cheia && totais ? (
        <>
          <span
            style={{
              ...em(G.rx, G.tot, G.rw),
              textAlign: 'center',
              fontFamily: NUNITO,
              fontWeight: 900,
              fontSize: retrato ? 15 : 20,
              lineHeight: retrato ? '30px' : '40px',
              color: VERDE.texto,
            }}
          >
            Total
          </span>
          {[0, 1, 2].map((col) => (
            <span
              key={col}
              className={cn(marks.has('totais') && 'animate-pulse')}
              style={{
                ...em(G.x0 + col * G.gx, G.tot, G.cw, retrato ? 30 : 40),
                borderRadius: 12,
                background: COR.amareloClaro,
                boxShadow: 'inset 0 0 0 2px #e8a317',
                textAlign: 'center',
                fontFamily: BALOO,
                fontWeight: 800,
                fontSize: retrato ? 22 : 28,
                lineHeight: retrato ? '30px' : '40px',
                color: TINTA,
              }}
            >
              {(tabela[0]?.[col] ?? 0) + (tabela[1]?.[col] ?? 0)}
            </span>
          ))}
        </>
      ) : null}
      {cheia ? (
        <>
          <Texto tamanho={retrato ? 20 : 25} style={retrato ? em(6, 2, 328) : em(32, 28, 260)}>
            {pergunta}
          </Texto>
          <Cartas
            options={config.options ?? []}
            value={play.answer}
            disabled={disabled}
            marks={marks}
            onPick={(answer) => onPlay({ ...play, answer })}
            {...(retrato
              ? { x: 6, y: 76, w: 77, h: 66, fs: 36, gap: 8 }
              : { x: 32, y: 274, w: 122, h: 100, fs: 50, gap: 14, colunas: 2 })}
          />
        </>
      ) : (
        <>
          <Texto nunito tamanho={retrato ? 15 : 20} style={retrato ? em(6, 12, 90) : em(46, 20)}>
            {retrato ? (
              <>
                Ficha
                <br />
                de agora
              </>
            ) : (
              'Ficha de agora'
            )}
          </Texto>
          <span
            aria-live="polite"
            style={{
              ...(retrato ? em(250, 40, 84) : em(46, 340, 230)),
              textAlign: 'center',
              fontFamily: BALOO,
              fontWeight: 800,
              fontSize: retrato ? 16 : 24,
              lineHeight: 1.1,
              color: VERDE.texto,
            }}
          >
            Faltam{retrato ? <br /> : ' '}
            <b style={{ fontSize: retrato ? 34 : 36 }}>{fichas.length - i}</b>
            {retrato ? '' : ' fichas'}
          </span>
          <button
            type="button"
            aria-label={`Ficha: ${TURMA[atual[0]]?.camiseta}, ${NOME_FRUTA[fruta(atual[1])]}. Arraste ou toque na casa.`}
            disabled={disabled}
            onPointerDown={b.onPointerDown}
            onPointerMove={b.onPointerMove}
            onPointerUp={b.onPointerUp}
            onPointerCancel={b.onPointerCancel}
            onClick={drag.tap(() => onSay('Toque na casa da tabela certa para esta ficha.'))}
            className="flex flex-col items-center justify-center"
            style={{
              ...em(F.x, F.y, F.w, F.h),
              zIndex: 40,
              transform: b.style?.transform,
              touchAction: 'none',
              gap: retrato ? 0 : 6,
              borderRadius: 22,
              background: '#fff',
              boxShadow: ANEL_ESCOLHIDO,
            }}
          >
            <Camisa cor={TURMA[atual[0]]?.cor ?? '#fff'} s={F.s} />
            <Fruta nome={fruta(atual[1])} s={F.fs} />
          </button>
        </>
      )}
    </Tela>
  )
}

// ── Desenho: as plantas em ordem ──

function Plantas({ config, play, disabled, marks, onPlay, onSay, retrato }: Props) {
  const plantas = config.plantas ?? [12, 5, 7]
  const [sel, setSel] = useState<number | null>(null)
  const [treme, tremer] = useTreme<number>()
  const L = retrato
    ? {
        k: 10,
        pot: 26,
        w: 96,
        solta: (b: number) => ({ x: 6 + b * 116, base: 162 }),
        lugar: (k: number) => ({ x: k * 116, base: 400 }),
        lh: 170,
        lw: 108,
      }
    : {
        k: 22,
        pot: 44,
        w: 130,
        solta: (b: number) => ({ x: 46 + b * 160, base: 378 }),
        lugar: (k: number) => ({ x: 576 + k * 180, base: 378 }),
        lh: 320,
        lw: 142,
      }
  const lugar = play.lugar.length === 3 ? play.lugar : [null, null, null]
  const todas = lugar.every((b) => b !== null)
  const ordem = play.ordem && exploradorPesquisaEmOrdem(plantas, lugar)
  const ret = (b: number) => {
    const h = (plantas[b] ?? 0) * L.k + L.pot
    const k = lugar.indexOf(b)
    const p = k >= 0 ? L.lugar(k) : L.solta(b)
    return { x: p.x + (k >= 0 ? 6 : 0), y: p.base - h - (k >= 0 ? 6 : 0), w: L.w, h }
  }
  function muda(next: readonly (number | null)[]) {
    setSel(null)
    onPlay({ ...play, lugar: next, ordem: false, answer: null })
  }
  function porNoLugar(b: number, k: number) {
    const next = lugar.map((v) => (v === b ? null : v))
    next[k] = b
    muda(next)
  }
  function tocarPlanta(b: number) {
    if (disabled) return
    const onde = lugar.indexOf(b)
    if (onde >= 0) {
      muda(lugar.map((v, k) => (k === onde ? null : v)))
      setSel(b)
      return
    }
    setSel(sel === b ? null : b)
  }
  function tocarLugar(k: number) {
    if (disabled) return
    if (sel === null) {
      if (lugar[k] !== null) muda(lugar.map((v, other) => (other === k ? null : v)))
      else onSay('Toque numa planta e depois no lugar.')
      return
    }
    porNoLugar(sel, k)
  }
  function conferir() {
    if (disabled) return
    if (!todas) {
      onSay('Ponha as três plantas nos lugares.')
      return
    }
    if (!exploradorPesquisaEmOrdem(plantas, lugar)) {
      for (const k of [0, 1, 2]) tremer(k)
      onSay('Ainda não está em ordem: a menor vem primeiro.')
      return
    }
    onPlay({ ...play, ordem: true })
    onSay('Em ordem! Quanto mede a do meio?')
  }
  const drag = useFaiscaDrag((item, target) => {
    const b = Number(item.slice(7))
    if (target.startsWith('lugar-')) porNoLugar(b, Number(target.slice(6)))
    else if (lugar.includes(b)) muda(lugar.map((v) => (v === b ? null : v)))
  })
  const W = retrato ? EM_PE : LARGO
  const H = retrato ? 430 : 532
  return (
    <Tela largura={W} altura={H}>
      <div data-fg-drop="mesa" style={em(0, 0, W, H)} />
      {retrato ? (
        <Texto nunito tamanho={15} style={em(6, 204)}>
          Lugares: da menor para a maior
        </Texto>
      ) : (
        <>
          <Texto tamanho={26} style={em(46, 16)}>
            As plantas
          </Texto>
          <Texto tamanho={26} style={em(576, 16)}>
            Lugares: da menor para a maior
          </Texto>
        </>
      )}
      {[0, 1, 2].map((k) => {
        const p = L.lugar(k)
        const meio = k === 1 && ordem
        const ruim = treme === k || (marks.has('ordem') && !play.ordem)
        return (
          <button
            key={k}
            type="button"
            data-fg-drop={`lugar-${k}`}
            aria-label={`Lugar ${k + 1}`}
            disabled={disabled}
            onClick={() => tocarLugar(k)}
            className={cn(meio && 'animate-pulse', ruim && 'fg-wrong')}
            style={{
              ...em(p.x, p.base - L.lh, L.lw, L.lh + 6),
              boxSizing: 'border-box',
              borderRadius: 18,
              background: meio ? COR.amareloClaro : 'rgba(255,255,255,.7)',
              boxShadow: meio
                ? '0 0 0 5px #e8a317'
                : sel !== null
                  ? `0 0 0 4px ${COR.amarelo}, 0 6px 0 4px ${COR.amareloEscuro}`
                  : `inset 0 0 0 3px #9cd1b5`,
            }}
          >
            <span
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: retrato ? -22 : -34,
                textAlign: 'center',
                fontFamily: NUNITO,
                fontWeight: 900,
                fontSize: retrato ? 15 : 22,
                color: VERDE.texto,
              }}
            >
              {k + 1}º
            </span>
          </button>
        )
      })}
      {plantas.map((altura, b) => {
        const R = ret(b)
        const bind = drag.bind(`planta-${b}`, disabled)
        const P = L.pot
        const cx = R.w / 2
        const top = 10
        const n = Math.max(1, Math.floor(altura / 3))
        let folhas = ''
        for (let q = 0; q < n; q++) {
          const y = R.h - P - 16 - q * ((R.h - P - 30) / n)
          const lado = q % 2 ? -1 : 1
          const lw = retrato ? 22 : 30
          folhas += `M${cx} ${y} q${(lado * lw) / 2} ${-lw / 2} ${lado * lw} ${-lw / 3} q${(-lado * lw) / 2} ${lw / 2} ${-lado * lw} ${lw / 3}z `
        }
        folhas += `M${cx - 9} ${top + 4} a9 9 0 1 1 18 0 a9 9 0 1 1 -18 0z`
        const vaso = `M${cx - R.w * 0.36} ${R.h - P} L${cx + R.w * 0.36} ${R.h - P} L${cx + R.w * 0.27} ${R.h - 3} L${cx - R.w * 0.27} ${R.h - 3} Z`
        return (
          <button
            key={altura}
            type="button"
            aria-label={`Planta de ${altura} centímetros`}
            aria-pressed={sel === b}
            disabled={disabled}
            onPointerDown={bind.onPointerDown}
            onPointerMove={bind.onPointerMove}
            onPointerUp={bind.onPointerUp}
            onPointerCancel={bind.onPointerCancel}
            onClick={drag.tap(() => tocarPlanta(b))}
            style={{
              ...em(R.x, R.y, R.w, R.h),
              zIndex: bind.style ? 50 : 20,
              transform: bind.style?.transform,
              touchAction: 'none',
              borderRadius: 14,
              background: 'transparent',
              boxShadow: sel === b ? `0 0 0 5px ${COR.amarelo}` : 'none',
            }}
          >
            <svg width={R.w} height={R.h} aria-hidden="true" style={em(0, 0)}>
              <path
                d={`M${cx} ${R.h - P} L${cx} ${top}`}
                stroke="#2f8f4e"
                strokeWidth={retrato ? 6 : 8}
                strokeLinecap="round"
                fill="none"
              />
              <path d={folhas} fill="#5cb85c" stroke="#2f6e3a" strokeWidth={2} />
              <path
                d={vaso}
                fill="#c96a3b"
                stroke="#7a3a1b"
                strokeWidth={3}
                strokeLinejoin="round"
              />
            </svg>
            <span
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: retrato ? 2 : 8,
                textAlign: 'center',
                fontFamily: BALOO,
                fontWeight: 800,
                fontSize: retrato ? 17 : 24,
                color: '#fff',
              }}
            >
              {altura} cm
            </span>
          </button>
        )
      })}
      {ordem ? (
        <>
          <Texto
            tamanho={retrato ? 24 : 30}
            style={retrato ? { ...em(6, 8, 328), textAlign: 'center' } : em(46, 428, 480)}
          >
            Quanto mede a do meio?
          </Texto>
          <Cartas
            options={config.options ?? []}
            value={play.answer}
            disabled={disabled}
            marks={marks}
            onPick={(answer) => onPlay({ ...play, answer })}
            {...(retrato
              ? { x: 6, y: 50, w: 77, h: 72, fs: 36, gap: 8 }
              : { x: 576, y: 428, w: 120, h: 96, fs: 50, gap: 14 })}
          />
        </>
      ) : todas ? (
        <BotaoI2
          label="Conferir a ordem"
          tamanho={retrato ? 24 : 30}
          disabled={disabled}
          onClick={conferir}
          style={retrato ? em(70, 50, 200, 72) : em(46, 428, 300, 84)}
        >
          Conferir
        </BotaoI2>
      ) : null}
    </Tela>
  )
}

// ── Brinquedo do cartão: os saltos na reta ──

function Saltos({ config, play, disabled, onPlay, onSay, retrato }: Props) {
  const turma = config.turma ?? { total: 30, meninas: [5, 4, null], meninos: [6, 3, 7] }
  const linhas = [turma.meninas, turma.meninos]
  const falta = exploradorPesquisaFalta(turma)
  const conhecidas = linhas.flat().filter((v) => v !== null).length
  const valor = (key: string) => {
    const [i, j] = key.split('-').map(Number)
    return linhas[i ?? 0]?.[j ?? 0] ?? 0
  }
  const soma = play.saltos.reduce((t, key) => t + valor(key), 0)
  const cheio = play.saltos.length === conhecidas
  const G = retrato
    ? {
        hy: 12,
        hh: 40,
        rx: 0,
        rw: 78,
        x0: 80,
        gx: 86,
        cw: 80,
        y0: 56,
        gy: 76,
        ch: 68,
        isz: 26,
        fs: 30,
        r0: 10,
        k: 320 / turma.total,
        ry: 330,
      }
    : {
        hy: 22,
        hh: 52,
        rx: 276,
        rw: 140,
        x0: 426,
        gx: 176,
        cw: 160,
        y0: 84,
        gy: 92,
        ch: 80,
        isz: 38,
        fs: 44,
        r0: 66,
        k: 990 / turma.total,
        ry: 408,
      }
  const X = (v: number) => G.r0 + v * G.k
  const vazia = (() => {
    for (const [i, linha] of linhas.entries()) {
      const j = linha.indexOf(null)
      if (j >= 0) return [i, j] as const
    }
    return [0, 0] as const
  })()
  function tocarCasa(i: number, j: number) {
    if (disabled) return
    const v = linhas[i]?.[j]
    const key = `${i}-${j}`
    if (v === null || v === undefined) {
      onSay('Essa é a que queremos descobrir.')
      return
    }
    if (play.saltos.includes(key)) {
      onSay('Essa já saltou.')
      return
    }
    const saltos = [...play.saltos, key]
    const agora = soma + v
    onPlay({ ...play, saltos })
    if (saltos.length === conhecidas)
      onSay(
        `Mais ${v}: chegou ao ${agora}. Quanto falta até o ${turma.total}? Toque no pedaço que pisca.`,
      )
    else onSay(`Mais ${v}: chegou ao ${agora}.`)
  }
  function tocarSobra() {
    if (disabled || !cheio) return
    onPlay({ ...play, viu: true })
    const quem = vazia[0] ? 'meninos' : 'meninas'
    const brinquedo = EXPLORADOR_PESQUISA_BRINQUEDOS[vazia[1]] ?? 'jogo'
    onSay(
      `${Maiuscula(EXTENSO[falta] ?? String(falta))} ${quem} escolheram ${brinquedo}! Volte ao cartão e escolha.`,
    )
  }
  // Os números embaixo da reta: de 5 em 5, e onde cada salto chegou (em verde).
  const chegadas: number[] = []
  let a = 0
  const arcos = play.saltos.map((key) => {
    const v = valor(key)
    const h = (retrato ? 26 : 30) + v * 6
    const arco = { x: X(a), y: G.ry - h, w: v * G.k, h, txt: `+${v}` }
    a += v
    chegadas.push(a)
    return arco
  })
  const base = Array.from({ length: Math.floor(turma.total / 5) + 1 }, (_, i) => i * 5).filter(
    (v) => !(retrato && chegadas.some((c) => c !== v && Math.abs(c - v) <= 1)),
  )
  const numeros = [...new Set([...base, ...chegadas])]
  let reta = `M${X(0)} ${G.ry} H${X(turma.total)}`
  for (let v = 0; v <= turma.total; v++) {
    const h = v % 5 === 0 ? (retrato ? 8 : 12) : retrato ? 4 : 6
    reta += ` M${X(v)} ${G.ry - h} V${G.ry + h}`
  }
  return (
    <Tela largura={retrato ? EM_PE : LARGO} altura={retrato ? 380 : 460}>
      {retrato ? (
        <Texto tamanho={21} style={em(6, 212, 328)}>
          Na turma: <b style={{ fontSize: 30 }}>{turma.total}</b> crianças
        </Texto>
      ) : (
        <Texto tamanho={26} style={em(36, 38, 220)}>
          Na turma há
          <br />
          <b style={{ fontSize: 60 }}>{turma.total}</b>
          <br />
          crianças
        </Texto>
      )}
      {EXPLORADOR_PESQUISA_BRINQUEDOS.map((nome, j) => (
        <span
          key={nome}
          className="flex items-center justify-center"
          style={{
            ...em(G.x0 + j * G.gx, G.hy, G.cw, G.hh),
            gap: 6,
            fontFamily: NUNITO,
            fontWeight: 900,
            fontSize: retrato ? 15 : 20,
            color: VERDE.texto,
          }}
        >
          <Brinquedo nome={nome} s={G.isz} />
          {nome}
        </span>
      ))}
      {['meninas', 'meninos'].map((nome, i) => (
        <span
          key={nome}
          className="grid place-items-center"
          style={{
            ...em(G.rx, G.y0 + i * G.gy, G.rw, G.ch),
            fontFamily: NUNITO,
            fontWeight: 900,
            fontSize: retrato ? 16 : 22,
            color: VERDE.texto,
          }}
        >
          {nome}
        </span>
      ))}
      {linhas.flatMap((linha, i) =>
        linha.map((v, j) => {
          const key = `${i}-${j}`
          const foi = play.saltos.includes(key)
          const quem = i ? 'Meninos' : 'Meninas'
          const brinquedo = EXPLORADOR_PESQUISA_BRINQUEDOS[j] ?? ''
          return (
            <button
              key={key}
              type="button"
              aria-label={`${quem}, ${brinquedo}: ${v === null ? 'não se sabe' : v}`}
              disabled={disabled}
              onClick={() => tocarCasa(i, j)}
              style={{
                ...em(G.x0 + j * G.gx, G.y0 + i * G.gy, G.cw, G.ch),
                borderRadius: 16,
                background: v === null ? COR.amareloClaro : foi ? COR.verdeClaro : '#fff',
                boxShadow:
                  v === null
                    ? '0 0 0 3px #e8a317'
                    : foi
                      ? `0 0 0 3px ${COR.verde}, 0 5px 0 3px ${COR.verdeEscuro}`
                      : `0 0 0 3px ${COR.linha}, 0 5px 0 3px ${COR.bordaFundo}`,
                fontFamily: BALOO,
                fontWeight: 800,
                fontSize: G.fs,
                color: v === null ? COR.amareloEscuro : TINTA,
              }}
            >
              {v === null ? (play.viu ? falta : '?') : v}
            </button>
          )
        }),
      )}
      <svg
        aria-hidden="true"
        width={retrato ? EM_PE : LARGO}
        height={retrato ? 380 : 460}
        style={{ ...em(0, 0), pointerEvents: 'none' }}
      >
        <path
          d={reta}
          stroke={TINTA}
          strokeWidth={retrato ? 3 : 4}
          fill="none"
          strokeLinecap="round"
        />
      </svg>
      {numeros.map((v) => (
        <span
          key={v}
          aria-hidden="true"
          style={{
            ...em(X(v), G.ry + (retrato ? 10 : 16), 40),
            marginLeft: -20,
            textAlign: 'center',
            fontFamily: BALOO,
            fontWeight: 800,
            fontSize: retrato ? 15 : 22,
            color: chegadas.includes(v) ? '#0b7a54' : COR.cinza,
          }}
        >
          {v}
        </span>
      ))}
      {arcos.map((g, idx) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: os saltos, em ordem
          key={idx}
          aria-hidden="true"
          style={{
            ...em(g.x, g.y, g.w, g.h),
            boxSizing: 'border-box',
            border: `${retrato ? 3 : 4}px solid ${VERDE.main}`,
            borderBottom: 0,
            borderRadius: '50% 50% 0 0 / 100% 100% 0 0',
          }}
        >
          <span
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: retrato ? -22 : -30,
              textAlign: 'center',
              fontFamily: BALOO,
              fontWeight: 800,
              fontSize: retrato ? 17 : 24,
              color: VERDE.main,
            }}
          >
            {g.txt}
          </span>
        </span>
      ))}
      {cheio ? (
        <button
          type="button"
          aria-label={`O pedaço do ${soma} até o ${turma.total}`}
          disabled={disabled}
          onClick={tocarSobra}
          className={cn(!play.viu && 'animate-pulse')}
          style={{
            ...em(X(soma), G.ry - 30, Math.max(56, falta * G.k), 60),
            borderRadius: 12,
            background: 'rgba(255,192,46,.55)',
            boxShadow: `inset 0 0 0 3px ${COR.amareloEscuro}`,
            fontFamily: BALOO,
            fontWeight: 800,
            fontSize: retrato ? 26 : 34,
            color: TINTA,
          }}
        >
          {play.viu ? falta : ''}
        </button>
      ) : null}
    </Tela>
  )
}

// ── A figura do cartão (R3) ──

export function PesquisaCartao({ config }: Readonly<{ config: FaiscaGameConfigOf<'pesquisa'> }>) {
  const [ref, retrato] = useRetratoI2()
  const turma = config.turma
  if (!turma) return null
  const linhas = [turma.meninas, turma.meninos]
  const vazia = linhas[0]?.includes(null) ? 0 : 1
  const coluna = linhas[vazia]?.indexOf(null) ?? 2
  const q = `Na turma há ${turma.total} crianças. Quantas ${vazia ? 'meninos' : 'meninas'} escolheram ${EXPLORADOR_PESQUISA_BRINQUEDOS[coluna]}?`
  const descricao = ['meninas', 'meninos']
    .map(
      (nome, i) =>
        `${Maiuscula(nome)}, ${EXPLORADOR_PESQUISA_BRINQUEDOS.map((b, j) => `${b} ${linhas[i]?.[j] ?? 'não se sabe'}`).join(', ')}.`,
    )
    .join(' ')
  const tab = (
    x0: number,
    y0: number,
    rw: number,
    cw: number,
    rh: number,
    fs: number,
    hf: number,
  ) => (
    <g>
      {EXPLORADOR_PESQUISA_BRINQUEDOS.map((b, j) => (
        <text
          key={b}
          x={x0 + rw + j * cw + cw / 2}
          y={y0 + rh * 0.62}
          textAnchor="middle"
          fontFamily={NUNITO}
          fontWeight={900}
          fontSize={hf}
          fill="#06472f"
        >
          {b}
        </text>
      ))}
      {['meninas', 'meninos'].map((nome, i) => {
        const y = y0 + rh * (i + 1)
        return (
          <g key={nome}>
            <text
              x={x0 + rw - 10}
              y={y + rh * 0.64}
              textAnchor="end"
              fontFamily={NUNITO}
              fontWeight={900}
              fontSize={hf}
              fill="#06472f"
            >
              {nome}
            </text>
            {[0, 1, 2].map((j) => {
              const v = linhas[i]?.[j]
              const nada = v === null || v === undefined
              return (
                <g key={j}>
                  <rect
                    x={x0 + rw + j * cw + 4}
                    y={y + 4}
                    width={cw - 8}
                    height={rh - 8}
                    rx={10}
                    fill={nada ? COR.amareloClaro : '#fff'}
                    stroke={nada ? '#e8a317' : COR.linha}
                    strokeWidth={3}
                  />
                  <text
                    x={x0 + rw + j * cw + cw / 2}
                    y={y + rh * 0.7}
                    textAnchor="middle"
                    fontFamily={BALOO}
                    fontWeight={800}
                    fontSize={fs}
                    fill={TINTA}
                  >
                    {nada ? '?' : v}
                  </text>
                </g>
              )
            })}
          </g>
        )
      })}
    </g>
  )
  return (
    <div ref={ref} className="w-full">
      {retrato ? (
        <svg
          role="img"
          aria-label={`${q} Tabela: ${descricao}`}
          viewBox="0 0 342 236"
          className="mx-auto h-auto w-full max-w-[342px]"
        >
          <rect width={342} height={236} rx={18} fill={COR.fundo} />
          <text
            x={171}
            y={28}
            textAnchor="middle"
            fontFamily={NUNITO}
            fontWeight={900}
            fontSize={17}
            fill={TINTA}
          >
            {`Na turma há ${turma.total} crianças.`}
          </text>
          <text
            x={171}
            y={52}
            textAnchor="middle"
            fontFamily={NUNITO}
            fontWeight={900}
            fontSize={17}
            fill={TINTA}
          >
            {q.slice(q.indexOf('Quantas'))}
          </text>
          {tab(4, 68, 86, 80, 54, 30, 15)}
        </svg>
      ) : (
        <svg
          role="img"
          aria-label={`${q} Tabela: ${descricao}`}
          viewBox="0 0 1104 262"
          className="h-auto w-full"
        >
          <rect width={1104} height={262} rx={22} fill={COR.fundo} />
          <text
            x={552}
            y={42}
            textAnchor="middle"
            fontFamily={NUNITO}
            fontWeight={900}
            fontSize={28}
            fill={TINTA}
          >
            {q}
          </text>
          {tab(250, 60, 150, 160, 64, 40, 22)}
        </svg>
      )}
    </div>
  )
}
