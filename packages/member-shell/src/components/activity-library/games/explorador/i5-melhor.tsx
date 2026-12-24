'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  melhorChave,
  melhorContorno,
  melhorLados,
  melhorNumeros,
  melhorPares,
  melhorRetangulos,
  melhorValor,
} from '@sistemazero/core/activity-games/explorador/i5'
import { type CSSProperties, type MouseEventHandler, type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { em, Quadro, useRetrato } from './m1-pecas'
import { M5_ANEL_ERRO, M5_COR, M5_NUNITO, M5_TEXTO } from './m5-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * I18 · Nenhum é melhor (protótipos `I18-Melhor` e `I18-Melhor-celular`). Objeto: as cartas 3, 8
 * e 5 e as casas centenas, dezenas e unidades; arrastar a carta para a casa ou tocar na carta e
 * depois na casa; “Termina em 8: é par.” aparece embaixo; Conferir. Depois de acertar, o quadro
 * com todos os pares. Desenho: 12 quadradinhos na malha, − e + mudam a largura, o contorno em
 * palitos, “Guardar no álbum”; com os três retângulos, tocar no álbum escolhe o de menor
 * contorno (e confere). Brinquedo do cartão: duas fileiras de casas (o maior e o menor), as
 * cartas valem nas duas; com as duas cheias, o Zappy confere e a diferença aparece.
 */

type Config = FaiscaGameConfigOf<'melhor'>
type Fileira = readonly [number | null, number | null, number | null]

const TINTA = M5_COR.tinta
const BALOO = M5_TEXTO
const NUNITO: CSSProperties = { fontFamily: M5_NUNITO, fontWeight: 900, lineHeight: 1.15 }
const ANEL_SEL = '0 0 0 5px #ffc02e, 0 7px 0 5px #b98100'
const ANEL_CARTA = `0 0 0 3px ${TINTA}, 0 6px 0 3px ${TINTA}`
const ANEL_CASA_ATIVA = '0 0 0 4px #ffc02e, 0 6px 0 4px #b98100'
const ANEL_CASA = `inset 0 0 0 3px ${M5_COR.ilha}`
const SOMBRA_BRANCO = `0 0 0 3px ${M5_COR.linha}, 0 6px 0 3px ${M5_COR.linha}`
const NOMES = ['centenas', 'dezenas', 'unidades'] as const

export function MelhorGame(props: ExploradorGameProps<'melhor'>) {
  if (props.config.goal === 'retangulos') return <Retangulos {...props} />
  if (props.config.goal === 'diferenca') return <Diferenca {...props} />
  return <Par {...props} />
}

/** A carta de algarismo (branca, contorno escuro com degrau). */
function Carta({
  value,
  label,
  selecionada,
  disabled,
  estilo,
  fonte,
  bound,
  onTap,
}: Readonly<{
  value: number
  label: string
  selecionada: boolean
  disabled: boolean
  estilo: CSSProperties
  fonte: number
  bound: ReturnType<ReturnType<typeof useFaiscaDrag>['bind']>
  onTap: MouseEventHandler
}>) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selecionada}
      disabled={disabled}
      onPointerDown={bound.onPointerDown}
      onPointerMove={bound.onPointerMove}
      onPointerUp={bound.onPointerUp}
      onPointerCancel={bound.onPointerCancel}
      onClick={onTap}
      className="fg-card grid place-items-center border-0 bg-white p-0"
      style={{
        ...BALOO,
        ...estilo,
        borderRadius: 20,
        fontSize: fonte,
        lineHeight: 1,
        color: M5_COR.funda,
        touchAction: 'none',
        cursor: disabled ? 'default' : 'grab',
        boxShadow: selecionada ? ANEL_SEL : ANEL_CARTA,
        transition: 'left .25s ease, top .25s ease',
        ...bound.style,
        position: 'absolute',
      }}
    >
      {value}
    </button>
  )
}

// ── O maior número par ───────────────────────────────────────────────────────────────────

const PAR = {
  largo: {
    W: 1152,
    H: 552,
    carta: { x: 86, y: 120, w: 130, h: 150, gap: 26, fonte: 76 },
    casa: { x: 616, y: 84, w: 150, h: 180, gap: 22 },
    rotulo: { dy: 32, fonte: 20 },
    par: { x: 616, y: 300, w: 494, fonte: 26 },
    quadro: { x: 616, y: 350, w: 494, h: 178 },
  },
  retrato: {
    W: 336,
    H: 384,
    carta: { x: 10, y: 58, w: 100, h: 112, gap: 8, fonte: 60 },
    casa: { x: 6, y: 212, w: 100, h: 130, gap: 12 },
    rotulo: { dy: 24, fonte: 15 },
    par: { x: 0, y: 352, w: 336, fonte: 20 },
    quadro: { x: 0, y: 0, w: 336, h: 172 },
  },
} as const

function Par({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'melhor'>) {
  const [medida, retrato] = useRetrato()
  const [sel, setSel] = useState<number | null>(null)
  const cards = config.cards ?? []
  const casas: Fileira = play.rows[0] ?? [null, null, null]
  const L = retrato ? PAR.retrato : PAR.largo
  const mudar = (next: Fileira) => onPlay({ ...play, rows: [next] })
  const ondeEsta = (i: number) => casas.indexOf(i)
  const porNaCasa = (i: number, k: number) => {
    if (disabled) return
    const next = casas.map((v) => (v === i ? null : v)) as [
      number | null,
      number | null,
      number | null,
    ]
    next[k] = i
    setSel(null)
    mudar(next)
  }
  const tirar = (k: number) => {
    const next = [...casas] as [number | null, number | null, number | null]
    next[k] = null
    mudar(next)
  }
  const tocarCarta = (i: number) => {
    if (disabled) return
    const onde = ondeEsta(i)
    if (onde >= 0) {
      tirar(onde)
      setSel(i)
      return
    }
    setSel(sel === i ? null : i)
  }
  const tocarCasa = (k: number) => {
    if (disabled) return
    if (sel === null) {
      if (casas[k] !== null) tirar(k)
      else onSay('Toque numa carta e depois na casa.')
      return
    }
    porNaCasa(sel, k)
  }
  const drag = useFaiscaDrag((item, target) => {
    const i = Number(item.replace('carta-', ''))
    if (target.startsWith('casa-0-')) porNaCasa(i, Number(target.slice(7)))
    else if (target === 'bandeja') {
      const onde = ondeEsta(i)
      if (onde >= 0) tirar(onde)
    }
  })
  const casaX = (k: number) => L.casa.x + k * (L.casa.w + L.casa.gap)
  const posCarta = (i: number) => {
    const k = ondeEsta(i)
    if (k >= 0)
      return { x: casaX(k) + (L.casa.w - L.carta.w) / 2, y: L.casa.y + (L.casa.h - L.carta.h) / 2 }
    return { x: L.carta.x + i * (L.carta.w + L.carta.gap), y: L.carta.y }
  }
  const u = casas[2] === null ? null : (cards[casas[2]] ?? 0)
  const formado = melhorValor(cards, casas)
  const pares = melhorPares(cards)
  const verQuadro = disabled && mode === 'play' && formado !== null && formado === pares[0]
  const destaque = (frase: ReactNode) => <b style={{ color: M5_COR.ilha }}>{frase}</b>
  const bandeja = {
    x: L.carta.x - 8,
    y: L.carta.y - 8,
    w: cards.length * L.carta.w + (cards.length - 1) * L.carta.gap + 16,
    h: L.carta.h + 22,
  }

  return (
    <div ref={medida} className="overflow-hidden">
      <Quadro largura={L.W} altura={L.H} fundo="transparent" borda={false}>
        <span
          style={{
            ...BALOO,
            ...(retrato ? em(10, 0, 322) : em(36, 24, 540)),
            fontSize: retrato ? 20 : 34,
            lineHeight: 1.12,
            color: TINTA,
          }}
        >
          Forme o {destaque('MAIOR')} número {destaque('PAR')} com as três cartas.
        </span>
        <div data-fg-drop="bandeja" style={{ ...em(bandeja.x, bandeja.y, bandeja.w, bandeja.h) }} />
        {[0, 1, 2].map((k) => {
          const errado = marks.has(`casa-0-${k}`)
          const v = casas[k] ?? null
          return (
            <button
              key={NOMES[k]}
              type="button"
              data-fg-drop={`casa-0-${k}`}
              aria-label={`Casa das ${NOMES[k]}${v == null ? ', vazia' : `: ${cards[v]}`}`}
              disabled={disabled}
              onClick={() => tocarCasa(k)}
              className={cn('border-0 p-0', errado && 'fg-wrong')}
              style={{
                ...em(casaX(k), L.casa.y, L.casa.w, L.casa.h),
                borderRadius: 22,
                background: errado ? M5_COR.vermelhoClaro : '#fbf3f7',
                boxShadow: errado ? M5_ANEL_ERRO : sel !== null ? ANEL_CASA_ATIVA : ANEL_CASA,
                cursor: disabled ? 'default' : 'pointer',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  ...NUNITO,
                  ...em(0, -L.rotulo.dy, L.casa.w),
                  textAlign: 'center',
                  fontSize: L.rotulo.fonte,
                  color: M5_COR.funda,
                }}
              >
                {NOMES[k]}
              </span>
            </button>
          )
        })}
        {cards.map((value, i) => {
          const p = posCarta(i)
          const k = ondeEsta(i)
          return (
            <Carta
              // biome-ignore lint/suspicious/noArrayIndexKey: a carta é a posição na bandeja
              key={i}
              value={value}
              label={`Carta ${value}${k >= 0 ? `, nas ${NOMES[k]}` : ''}`}
              selecionada={sel === i}
              disabled={disabled}
              estilo={{ ...em(p.x, p.y, L.carta.w, L.carta.h), zIndex: 20 }}
              fonte={L.carta.fonte}
              bound={drag.bind(`carta-${i}`, disabled)}
              onTap={drag.tap(() => tocarCarta(i))}
            />
          )
        })}
        {u === null ? null : (
          <span
            role="status"
            style={{
              ...BALOO,
              ...em(L.par.x, L.par.y, L.par.w),
              textAlign: 'center',
              fontSize: L.par.fonte,
              lineHeight: 1.2,
              color: u % 2 === 0 ? '#0a6e3c' : M5_COR.vermelho,
            }}
          >
            {`Termina em ${u}: ${u % 2 === 0 ? 'é par.' : 'não é par.'}`}
          </span>
        )}
        {verQuadro ? (
          <div
            className="fg-pop box-border flex flex-col bg-white"
            style={{
              ...em(L.quadro.x, L.quadro.y, L.quadro.w, L.quadro.h),
              zIndex: 40,
              gap: 8,
              borderRadius: 22,
              padding: retrato ? 12 : 16,
              boxShadow: `0 0 0 3px ${M5_COR.linha}`,
            }}
          >
            <span style={{ ...NUNITO, fontSize: retrato ? 17 : 22, color: M5_COR.funda }}>
              {`Todos os pares: ${[...pares]
                .reverse()
                .join(' e ')
                .replace(/ e (?=.* e )/g, ', ')}`}
            </span>
            {pares.map((n, i) => (
              <div
                key={n}
                className="flex items-center"
                style={{
                  gap: 12,
                  height: retrato ? 50 : 56,
                  borderRadius: 14,
                  padding: '0 14px',
                  background: i === 0 ? '#d5f2e1' : '#f4f6fa',
                  boxShadow: i === 0 ? '0 0 0 3px #0f9a55' : undefined,
                }}
              >
                <span
                  style={{
                    ...BALOO,
                    fontSize: retrato ? 34 : 42,
                    lineHeight: 1,
                    color: i === 0 ? '#0a6e3c' : '#46536e',
                  }}
                >
                  {n}
                </span>
                {i === 0 ? (
                  <span style={{ ...NUNITO, fontSize: retrato ? 16 : 20, color: '#0a6e3c' }}>
                    o maior par
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
      </Quadro>
    </div>
  )
}

// ── Todos os retângulos ──────────────────────────────────────────────────────────────────

const RET = {
  largo: {
    W: 1152,
    H: 552,
    menos: [24, 16, 72, 72],
    lados: [108, 16, 150, 72],
    mais: [270, 16, 72, 72],
    guardar: [356, 16, 250, 72],
    cont: { x: 24, y: 96, w: 600, fonte: 24 },
    area: { x: 24, y: 128, w: 600, h: 412 },
    cs: 34,
    alb: { x: 676, y: 124, w: 140, h: 150, gap: 15 },
    mini: 9,
  },
  retrato: {
    W: 336,
    H: 428,
    menos: [0, 0, 58, 58],
    lados: [64, 0, 92, 58],
    mais: [162, 0, 58, 58],
    guardar: [226, 0, 110, 58],
    cont: { x: 0, y: 64, w: 336, fonte: 18 },
    area: { x: 0, y: 90, w: 336, h: 244 },
    cs: 20,
    alb: { x: 0, y: 342, w: 106, h: 86, gap: 9 },
    mini: 6,
  },
} as const

function Retangulos({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'melhor'>) {
  const [medida, retrato] = useRetrato()
  const [repetido, setRepetido] = useState<string | null>(null)
  const area = config.area ?? 12
  const todos = melhorRetangulos(area)
  const L = retrato ? RET.retrato : RET.largo
  const w = play.width
  const fecha = area % w === 0
  const h = Math.ceil(area / w)
  const decidir = onDecide ?? onPlay
  const completo = todos.every((key) => play.album.includes(key))

  const largura = (dl: number) => {
    if (disabled) return
    const nova = Math.max(1, Math.min(area, w + dl))
    if (nova === w) {
      onSay(dl < 0 ? 'A menor largura é 1.' : `A maior largura é ${area}.`)
      return
    }
    setRepetido(null)
    onPlay({ ...play, width: nova })
    onSay(
      area % nova
        ? `Largura ${nova}. Não fecha: sobra quadradinho.`
        : `${nova} por ${area / nova}: contorno de ${2 * (nova + area / nova)} palitos.`,
    )
  }
  const guardar = () => {
    if (disabled) return
    if (!fecha) {
      onSay('Não fecha: sobra quadradinho.')
      return
    }
    const k = melhorChave(w, area / w)
    if (play.album.includes(k)) {
      setRepetido(k)
      onSay(`Esse já está no álbum: ${w} por ${area / w} é o mesmo que ${area / w} por ${w}.`)
      return
    }
    setRepetido(null)
    const album = [...play.album, k]
    const [a, b] = melhorLados(k)
    onPlay({ ...play, album })
    onSay(
      album.length === todos.length
        ? 'Achou todos! Qual tem o menor contorno? Toque no álbum.'
        : `Guardou o ${a} por ${b}. Ache outro retângulo.`,
    )
  }
  const escolher = (k: string | undefined) => {
    if (disabled) return
    if (!k || !completo) {
      onSay('Primeiro ache todos os retângulos.')
      return
    }
    decidir({ ...play, pick: k })
  }

  const cs = L.cs
  const A = L.area
  const ox = A.x + (A.w - w * cs) / 2
  const oy = A.y + (A.h - h * cs) / 2
  const cheias = fecha ? area : w * Math.floor(area / w)
  const quads = Array.from({ length: area }, (_, i) => ({
    x: ox + (i % w) * cs,
    y: oy + Math.floor(i / w) * cs,
    sobra: i >= cheias,
  }))
  const palitos: { x: number; y: number; w: number; h: number }[] = []
  if (fecha) {
    const t = retrato ? 4 : 6
    const m = retrato ? 2 : 3
    for (let i = 0; i < w; i++) {
      palitos.push({ x: ox + i * cs + m, y: oy - t / 2, w: cs - 2 * m, h: t })
      palitos.push({ x: ox + i * cs + m, y: oy + h * cs - t / 2, w: cs - 2 * m, h: t })
    }
    for (let j = 0; j < h; j++) {
      palitos.push({ x: ox - t / 2, y: oy + j * cs + m, w: t, h: cs - 2 * m })
      palitos.push({ x: ox + w * cs - t / 2, y: oy + j * cs + m, w: t, h: cs - 2 * m })
    }
  }
  const botao = (
    [x, y, bw, bh]: readonly number[],
    label: string,
    texto: ReactNode,
    onClick: () => void,
    cheio: boolean,
    fonte: number,
  ) => (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid place-items-center border-0 p-0 transition active:translate-y-1 disabled:opacity-60"
      style={{
        ...BALOO,
        ...em(x ?? 0, y ?? 0, bw, bh),
        borderRadius: 20,
        fontSize: fonte,
        cursor: disabled ? 'default' : 'pointer',
        background: cheio ? M5_COR.ilha : '#fff',
        color: cheio ? '#fff' : M5_COR.funda,
        boxShadow: cheio ? `0 6px 0 ${M5_COR.escura}` : SOMBRA_BRANCO,
      }}
    >
      {texto}
    </button>
  )
  const [lx, ly, lw, lh] = L.lados
  const AL = L.alb

  return (
    <div ref={medida} className="overflow-hidden">
      <Quadro largura={L.W} altura={L.H} fundo="transparent" borda={false}>
        {botao(L.menos, 'Largura menos um', '−', () => largura(-1), false, retrato ? 38 : 44)}
        <div
          role="status"
          aria-label={`Lados ${fecha ? `${w} por ${h}` : `${w} por ?`}`}
          className="flex flex-col items-center justify-center bg-white"
          style={{
            ...em(lx, ly, lw, lh),
            borderRadius: retrato ? 18 : 20,
            boxShadow: `inset 0 0 0 2px ${M5_COR.linha}`,
          }}
        >
          <span style={{ ...NUNITO, fontSize: retrato ? 12 : 14, color: '#46536e' }}>lados</span>
          <span
            style={{ ...BALOO, fontSize: retrato ? 24 : 32, lineHeight: 1, color: M5_COR.funda }}
          >
            {fecha ? `${w} × ${h}` : `${w} × ?`}
          </span>
        </div>
        {botao(L.mais, 'Largura mais um', '+', () => largura(1), false, retrato ? 38 : 44)}
        {botao(
          L.guardar,
          'Guardar no álbum',
          retrato ? 'Guardar' : 'Guardar no álbum',
          guardar,
          true,
          retrato ? 22 : 26,
        )}
        <span
          style={{
            ...BALOO,
            ...em(L.cont.x, L.cont.y, L.cont.w),
            textAlign: 'center',
            fontSize: L.cont.fonte,
            lineHeight: 1.2,
            color: fecha ? TINTA : M5_COR.vermelho,
          }}
        >
          {fecha ? `Contorno: ${2 * (w + h)} palitos` : 'Não fecha: sobra quadradinho'}
        </span>
        <div
          role="img"
          aria-label={
            fecha
              ? `Retângulo de ${w} por ${h} com ${area} quadradinhos, contorno de ${2 * (w + h)} palitos.`
              : `Largura ${w}: sobram ${area - cheias} quadradinhos.`
          }
          style={em(A.x, A.y, A.w, A.h)}
        />
        {quads.map((q, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: os quadradinhos são iguais
            key={i}
            aria-hidden="true"
            className={cn(q.sobra && 'fg-wrong')}
            style={{
              ...em(q.x, q.y, cs, cs),
              boxSizing: 'border-box',
              borderRadius: 4,
              background: q.sobra ? M5_COR.vermelhoClaro : '#ffd84a',
              boxShadow: `inset 0 0 0 2px ${q.sobra ? M5_COR.vermelho : '#8f6a00'}`,
            }}
          />
        ))}
        {palitos.map((p) => (
          <span
            key={`${p.x}-${p.y}-${p.w}`}
            aria-hidden="true"
            style={{
              ...em(p.x, p.y, p.w, p.h),
              borderRadius: 3,
              background: '#e0a85c',
              boxShadow: '0 0 0 1.5px #7a4f22',
              zIndex: 3,
            }}
          />
        ))}
        {retrato ? null : (
          <>
            <span
              style={{
                ...BALOO,
                ...em(676, 22, 450),
                fontSize: 30,
                lineHeight: 1.12,
                color: TINTA,
              }}
            >
              Com <b style={{ color: M5_COR.ilha }}>{area} quadradinhos</b>, ache{' '}
              <b style={{ color: M5_COR.ilha }}>todos</b> os retângulos.
            </span>
            <span
              style={{
                ...BALOO,
                ...em(676, 296, 450),
                fontSize: 28,
                lineHeight: 1.12,
                color: completo ? M5_COR.ilha : '#46536e',
              }}
            >
              {completo
                ? 'Achou todos! Qual tem o menor contorno?'
                : `No álbum: ${play.album.length}`}
            </span>
          </>
        )}
        {todos.map((_, j) => {
          const k = play.album[j]
          const x = AL.x + j * (AL.w + AL.gap)
          if (!k)
            return (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: as vagas do álbum, na ordem
                key={`vaga-${j}`}
                type="button"
                aria-label="Lugar vazio do álbum"
                disabled={disabled}
                onClick={() => escolher(undefined)}
                className="flex flex-col items-center justify-end border-0 p-0"
                style={{
                  ...em(x, AL.y, AL.w, AL.h),
                  borderRadius: 18,
                  background: '#fbf3f7',
                  boxShadow: 'inset 0 0 0 3px #e6d3dd',
                  paddingBottom: retrato ? 10 : 22,
                  cursor: disabled ? 'default' : 'pointer',
                }}
              >
                <span style={{ ...BALOO, fontSize: retrato ? 18 : 24, color: TINTA }}>?</span>
                <span style={{ ...NUNITO, fontSize: retrato ? 14 : 18, color: M5_COR.funda }}>
                  vazio
                </span>
              </button>
            )
          const [a, b] = melhorLados(k)
          const contorno = melhorContorno(k)
          const errado = marks.has(`album-${k}`) || repetido === k
          const mini = L.mini
          const mw = b * mini
          const mh = a * mini
          const my = (retrato ? 38 : 66) - mh
          return (
            <button
              key={k}
              type="button"
              aria-label={`Retângulo ${a} por ${b}, contorno ${contorno}`}
              disabled={disabled}
              onClick={() => escolher(k)}
              className={cn('border-0 p-0 transition active:translate-y-1', errado && 'fg-wrong')}
              style={{
                ...em(x, AL.y, AL.w, AL.h),
                borderRadius: 18,
                background: errado ? M5_COR.vermelhoClaro : '#fff',
                boxShadow: errado
                  ? M5_ANEL_ERRO
                  : completo
                    ? ANEL_SEL
                    : `0 0 0 3px ${M5_COR.linha}, 0 6px 0 3px ${M5_COR.linha}`,
                cursor: disabled ? 'default' : 'pointer',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  ...em((AL.w - mw) / 2, Math.max(4, my), mw, mh),
                  backgroundColor: '#ffd84a',
                  backgroundImage: `linear-gradient(#8f6a00 1px, transparent 1px), linear-gradient(90deg, #8f6a00 1px, transparent 1px)`,
                  backgroundSize: `${mini}px ${mini}px`,
                  boxShadow: 'inset -1px -1px 0 #8f6a00',
                }}
              />
              <span
                style={{
                  ...BALOO,
                  ...em(0, retrato ? 44 : 78, AL.w),
                  textAlign: 'center',
                  fontSize: retrato ? 17 : 24,
                  color: TINTA,
                }}
              >
                {a} por {b}
              </span>
              <span
                style={{
                  ...NUNITO,
                  ...em(0, retrato ? 64 : 110, AL.w),
                  textAlign: 'center',
                  fontSize: retrato ? 13 : 18,
                  color: M5_COR.funda,
                }}
              >
                contorno {contorno}
              </span>
            </button>
          )
        })}
      </Quadro>
    </div>
  )
}

// ── O maior, o menor e a diferença (o brinquedo do cartão) ───────────────────────────────

const DIF = {
  largo: {
    W: 1152,
    H: 552,
    casa: { x: 36, w: 120, h: 120, gap: 20, y: [78, 268], fonte: 66 },
    rotulo: { dy: 36, fonte: 26 },
    carta: { x: 636, y: 78, w: 104, h: 120, gap: 16, fonte: 64 },
    dif: { x: 636, y: 288, w: 464, h: 104, fonte: 48 },
  },
  retrato: {
    W: 336,
    H: 424,
    casa: { x: 12, w: 96, h: 92, gap: 12, y: [26, 150], fonte: 52 },
    rotulo: { dy: 24, fonte: 18 },
    carta: { x: 8, y: 262, w: 74, h: 84, gap: 8, fonte: 48 },
    dif: { x: 4, y: 366, w: 328, h: 58, fonte: 30 },
  },
} as const

function Diferenca({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: ExploradorGameProps<'melhor'>) {
  const [medida, retrato] = useRetrato()
  const [sel, setSel] = useState<number | null>(null)
  const [alerta, setAlerta] = useState<'maior' | 'menor' | null>(null)
  const cards = config.cards ?? []
  const vazia: Fileira = [null, null, null]
  const linhas: readonly Fileira[] = [play.rows[0] ?? vazia, play.rows[1] ?? vazia]
  const L = retrato ? DIF.retrato : DIF.largo
  const todos = melhorNumeros(cards)
  const maiorCerto = todos[0]
  const menorCerto = todos.at(-1)

  /** Com as duas fileiras cheias, o brinquedo comenta (o cartão é quem responde). */
  const mudar = (next: readonly Fileira[]) => {
    onPlay({ ...play, rows: next })
    const M = melhorValor(cards, next[0])
    const m = melhorValor(cards, next[1])
    if (M === null || m === null) {
      setAlerta(null)
      return
    }
    if (M !== maiorCerto) {
      setAlerta('maior')
      onSay('Dá para fazer um maior: as cartas maiores na frente.')
    } else if (cards[next[1]?.[0] ?? 0] === 0) {
      setAlerta('menor')
      onSay('O menor não começa com zero: zero na frente não vale.')
    } else if (m !== menorCerto) {
      setAlerta('menor')
      onSay('Dá para fazer um menor: a menor carta que não é zero na frente.')
    } else {
      setAlerta(null)
      onSay(`${M} menos ${m}: ${M - m}! Volte ao cartão e escolha.`)
    }
  }
  const por = (i: number, l: number, k: number) => {
    if (disabled) return
    const next = linhas.map((fileira, j) => {
      if (j !== l) return fileira
      const nova = fileira.map((v) => (v === i ? null : v)) as [
        number | null,
        number | null,
        number | null,
      ]
      nova[k] = i
      return nova
    })
    setSel(null)
    mudar(next)
  }
  const tocarCasa = (l: number, k: number) => {
    if (disabled) return
    if (sel === null) {
      if (linhas[l]?.[k] === null) {
        onSay('Toque numa carta e depois na casa.')
        return
      }
      mudar(
        linhas.map((fileira, j) =>
          j === l ? (fileira.map((v, c) => (c === k ? null : v)) as unknown as Fileira) : fileira,
        ),
      )
      return
    }
    por(sel, l, k)
  }
  const drag = useFaiscaDrag((item, target) => {
    const i = Number(item.replace('carta-', ''))
    const [, l, k] = target.split('-').map(Number)
    if (target.startsWith('casa-') && l !== undefined && k !== undefined) por(i, l, k)
  })
  const M = melhorValor(cards, linhas[0])
  const m = melhorValor(cards, linhas[1])
  const mostra = M !== null && m !== null && M === maiorCerto && m === menorCerto
  const C = L.casa
  const K = L.carta

  return (
    <div ref={medida} className="overflow-hidden">
      <Quadro largura={L.W} altura={L.H} fundo="transparent" borda={false}>
        {['O maior número', 'O menor número'].map((texto, l) => (
          <span
            key={texto}
            style={{
              ...BALOO,
              ...em(C.x, (C.y[l] ?? 0) - L.rotulo.dy),
              fontSize: L.rotulo.fonte,
              color: M5_COR.funda,
            }}
          >
            {texto}
          </span>
        ))}
        {retrato ? null : (
          <span style={{ ...BALOO, ...em(636, 38), fontSize: 26, color: M5_COR.funda }}>
            As cartas (cada uma vale nas duas fileiras)
          </span>
        )}
        {linhas.map((fileira, l) =>
          fileira.map((v, k) => {
            const errado =
              marks.has(`fileira-${l}`) ||
              marks.has(`casa-${l}-${k}`) ||
              (alerta === 'maior' && l === 0) ||
              (alerta === 'menor' && l === 1)
            return (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: as casas, na ordem
                key={`${l}-${k}`}
                type="button"
                data-fg-drop={`casa-${l}-${k}`}
                aria-label={`${l ? 'Menor número' : 'Maior número'}, casa das ${NOMES[k]}${v === null ? ', vazia' : `, ${cards[v]}`}`}
                disabled={disabled}
                onClick={() => tocarCasa(l, k)}
                className={cn('grid place-items-center border-0 p-0', errado && 'fg-wrong')}
                style={{
                  ...BALOO,
                  ...em(C.x + k * (C.w + C.gap), C.y[l] ?? 0, C.w, C.h),
                  borderRadius: 20,
                  fontSize: C.fonte,
                  lineHeight: 1,
                  color: M5_COR.funda,
                  background: errado ? M5_COR.vermelhoClaro : '#fbf3f7',
                  boxShadow: errado ? M5_ANEL_ERRO : sel !== null ? ANEL_CASA_ATIVA : ANEL_CASA,
                  cursor: disabled ? 'default' : 'pointer',
                }}
              >
                {v === null ? '' : cards[v]}
              </button>
            )
          }),
        )}
        <span
          aria-hidden="true"
          style={{
            ...em(K.x - 8, K.y - 8, cards.length * K.w + (cards.length - 1) * K.gap + 16, K.h + 22),
            borderRadius: 22,
            background: '#f6e3ec',
          }}
        />
        {cards.map((value, i) => (
          <Carta
            // biome-ignore lint/suspicious/noArrayIndexKey: a carta é a posição na bandeja
            key={i}
            value={value}
            label={`Carta ${value}`}
            selecionada={sel === i}
            disabled={disabled}
            estilo={{ ...em(K.x + i * (K.w + K.gap), K.y, K.w, K.h), zIndex: 20 }}
            fonte={K.fonte}
            bound={drag.bind(`carta-${i}`, disabled)}
            onTap={drag.tap(() => {
              if (!disabled) setSel(sel === i ? null : i)
            })}
          />
        ))}
        <div
          role="status"
          className={cn('grid place-items-center', mostra && 'fg-pop')}
          style={{
            ...BALOO,
            ...em(L.dif.x, L.dif.y, L.dif.w, L.dif.h),
            borderRadius: 24,
            fontSize: L.dif.fonte,
            color: TINTA,
            background: mostra ? '#d5f2e1' : '#fff',
            boxShadow: `0 0 0 3px ${mostra ? '#0f9a55' : '#e6d3dd'}`,
          }}
        >
          {mostra ? `${M} − ${m} = ${(M ?? 0) - (m ?? 0)}` : 'maior − menor = ?'}
        </div>
      </Quadro>
    </div>
  )
}

// ── O cartão ─────────────────────────────────────────────────────────────────────────────

function MelhorFigura({ config }: Readonly<{ config: Config }>) {
  const [medida, retrato] = useRetrato()
  const cards = config.cards ?? []
  const lista = cards.join(', ').replace(/, (\d)$/, ' e $1')
  const pergunta = `Com as cartas ${lista}, faço o maior e o menor número de três algarismos.`
  const label = `${pergunta} Qual é a diferença entre eles? As cartas ${lista}.`
  const B = BALOO.fontFamily
  const texto = (x: number, y: number, size: number, children: ReactNode) => (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fontWeight={900}
      fontSize={size}
      style={{ fontFamily: M5_NUNITO, fill: TINTA }}
    >
      {children}
    </text>
  )
  const carta = (
    x: number,
    y: number,
    w: number,
    h: number,
    fonte: number,
    d: number,
    i: number,
  ) => (
    <g key={i} transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx={w * 0.2} fill="#fff" stroke={TINTA} strokeWidth="3" />
      <text
        x={w / 2}
        y={h * 0.72}
        textAnchor="middle"
        fontWeight="800"
        fontSize={fonte}
        style={{ fontFamily: B, fill: M5_COR.funda }}
      >
        {d}
      </text>
    </g>
  )
  return (
    <div ref={medida} className="overflow-hidden">
      {retrato ? (
        <svg
          role="img"
          aria-label={label}
          viewBox="0 0 342 236"
          className="mx-auto block h-auto w-full"
          style={{ maxWidth: 342 }}
        >
          <rect width="342" height="236" rx="18" style={{ fill: M5_COR.fundo }} />
          {texto(171, 26, 16, `Com as cartas ${lista}, faço o maior`)}
          {texto(171, 48, 16, 'e o menor número de três algarismos.')}
          {texto(171, 70, 16, 'Qual é a diferença entre eles?')}
          {cards.map((d, i) => carta(22 + i * 78, 96, 66, 92, 52, d, i))}
          <text
            x="171"
            y="220"
            textAnchor="middle"
            fontWeight="800"
            fontSize="19"
            style={{ fontFamily: B, fill: M5_COR.funda }}
          >
            maior − menor = ?
          </text>
        </svg>
      ) : (
        <svg
          role="img"
          aria-label={label}
          viewBox="0 0 1104 262"
          className="mx-auto block h-auto w-full"
          style={{ maxWidth: 1104 }}
        >
          <rect width="1104" height="262" rx="22" style={{ fill: M5_COR.fundo }} />
          {texto(552, 40, 26, pergunta)}
          {texto(552, 76, 26, 'Qual é a diferença entre eles?')}
          {cards.map((d, i) => carta(250 + i * 118, 96, 96, 128, 76, d, i))}
          <text
            x={250 + cards.length * 118 + 14}
            y="170"
            fontWeight="800"
            fontSize="32"
            style={{ fontFamily: B, fill: M5_COR.funda }}
          >
            maior − menor = ?
          </text>
        </svg>
      )}
    </div>
  )
}

/** A figura do cartão: as cartas e a pergunta. */
export function melhorCartao(config: Config) {
  if (!config.card || config.goal !== 'diferenca') return null
  return <MelhorFigura config={config} />
}
