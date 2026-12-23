'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  perimetroBorda,
  perimetroChave,
  perimetroContorno,
  perimetroDoRetangulo,
  perimetroLados,
  perimetroRetangulos,
} from '@sistemazero/core/activity-games/explorador/v5'
import { type CSSProperties, type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { em, extenso, maiuscula, Quadro, useRetrato } from './m1-pecas'
import { M5_ANEL_ERRO, M5_COR, M5_NUNITO, M5_TEXTO } from './m5-pecas'
import { PlacaConferir } from './placa-conferir'
import { PainelPorque, porqueAberto } from './porque'
import type { ExploradorGameProps } from './tipos'

/**
 * V18 · Ninguém tem contorno menor (protótipos `V18-Contorno` e `V18-Contorno-celular`). Objeto:
 * a frase da Debinha (achou o 3 por 6 e diz que é o menor), 18 quadradinhos, − e + mudam a
 * largura (o que não fecha fica com os quadradinhos de sobra), “Guardar no álbum” com o contorno
 * contado em palitos (o deitado é o mesmo) e “Achei todos”, que confere a lista e abre o porquê.
 * Desenho: o 3 por 4 na malha com os 14 palitos numerados e a placa do Dedé (“tirar um
 * quadradinho sempre diminui o contorno”); tocar num da borda tira e reconta (os palitos novos
 * em verde, os que saíram tracejados); “Desfazer”. Brinquedo do cartão: os retângulos de 12.
 *
 * Dois desenhos, como no canvas: o largo (palco 1152 × 552) e o em pé do celular (366 × 552; no
 * objeto, mais uma faixa embaixo para o “Achei todos”, que no canvas fica na barra de baixo).
 */

type Config = FaiscaGameConfigOf<'perimetro'>
type Props = ExploradorGameProps<'perimetro'>

const TINTA = M5_COR.tinta
const BALOO = M5_TEXTO
const NUNITO: CSSProperties = { fontFamily: M5_NUNITO, fontWeight: 900, lineHeight: 1.15 }
const AMARELO = '#ffd84a'
const AMARELO_BORDA = '#8f6a00'
const PALITO = '#e0a85c'
const PALITO_BORDA = '#7a4f22'
const PALITO_NOVO = '#4cbb5e'
const SOMBRA_BRANCO = `0 0 0 3px ${M5_COR.linha}, 0 6px 0 3px ${M5_COR.linha}`

export function PerimetroGame(props: Props) {
  return props.config.stage === 'desenho' ? <Malha {...props} /> : <Retangulos {...props} />
}

/** Um botão do canvas: branco com borda ou cheio na cor do acampamento. */
function Botao({
  label,
  onClick,
  disabled,
  cheio = false,
  style,
  children,
}: Readonly<{
  label: string
  onClick: () => void
  disabled: boolean
  cheio?: boolean
  style: CSSProperties
  children: ReactNode
}>) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex items-center justify-center border-0 p-0 transition active:translate-y-1 disabled:opacity-60"
      style={{
        ...BALOO,
        borderRadius: 20,
        background: cheio ? M5_COR.ilha : '#fff',
        color: cheio ? '#fff' : M5_COR.funda,
        boxShadow: cheio ? `0 6px 0 ${M5_COR.escura}` : SOMBRA_BRANCO,
        cursor: disabled ? 'default' : 'pointer',
        ...style,
      }}
    >
      {children}
    </button>
  )
}

/** A foto de quem fala (só Dedé e Debinha são desenhados). */
function Foto({ quem, size }: Readonly<{ quem: 'dede' | 'debinha'; size: number }>) {
  const nome = quem === 'dede' ? 'Dedé' : 'Debinha'
  return (
    <span
      className="block shrink-0 overflow-hidden"
      style={{ width: size, height: size, borderRadius: size / 3, background: M5_COR.clara }}
    >
      <img
        src={`/ilustra/${quem}-flat.webp`}
        alt={nome}
        width={size}
        height={Math.round(size * 1.9)}
        draggable={false}
        className="w-full select-none object-cover object-top"
        style={{ height: Math.round(size * 1.9) }}
      />
    </span>
  )
}

/** “1 por 12, 2 por 6 e 3 por 4”. */
const lista = (itens: readonly string[]) =>
  itens.length > 1 ? `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}` : (itens[0] ?? '')
const nomeDe = (key: string) => {
  const [a, b] = perimetroLados(key)
  return `${a} por ${b}`
}

// ── Os retângulos e o álbum (objeto e brinquedo do cartão) ───────────────────────────────

const RET = {
  largo: {
    W: 1152,
    H: 552,
    area: { x: 24, y: 128, w: 600, h: 408 },
    cs: 40,
    t: 6,
    m: 3,
    alb: { x: 676, y: 124, w: 140, h: 150, gap: 15 },
    mini: 7,
    my: 66,
    at1: 78,
    afs1: 24,
    at2: 110,
    afs2: 18,
  },
  retrato: {
    W: 366,
    H: 552,
    area: { x: 8, y: 200, w: 350, h: 270 },
    cs: 18,
    t: 4,
    m: 2,
    alb: { x: 8, y: 74, w: 112, h: 96, gap: 7 },
    mini: 6,
    my: 44,
    at1: 48,
    afs1: 17,
    at2: 70,
    afs2: 13,
  },
} as const
/** No retrato do objeto, a faixa de baixo do “Achei todos”. */
const FAIXA_ACHEI = 76

function Retangulos({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: Props) {
  const [medida, retrato] = useRetrato()
  const [alerta, setAlerta] = useState<string | null>(null)
  const L = retrato ? RET.retrato : RET.largo
  const area = config.area ?? 12
  const todos = perimetroRetangulos(area)
  const decidir = onDecide ?? onPlay
  const bloqueado = disabled || mode === 'still'
  const objeto = config.stage === 'objeto'
  const porqueVisivel = Boolean(config.porque) && porqueAberto(marks, play.porque)
  const verAchei = objeto && !porqueVisivel
  const H = retrato && objeto ? L.H + FAIXA_ACHEI : L.H
  const w = Math.max(1, Math.min(area, play.largura))
  const h = Math.ceil(area / w)
  const fecha = area % w === 0
  const contorno = 2 * (w + area / w)

  const largura = (dl: number) => {
    if (bloqueado) return
    const nova = Math.max(1, Math.min(area, w + dl))
    if (nova === w) {
      onSay(dl < 0 ? 'A menor largura é 1.' : `A maior largura é ${area}.`)
      return
    }
    setAlerta(null)
    onPlay({ ...play, largura: nova })
    onSay(
      area % nova
        ? `Largura ${nova}. Não fecha: sobra quadradinho.`
        : `${nova} por ${area / nova}: contorno de ${2 * (nova + area / nova)} palitos.`,
    )
  }
  const guardar = () => {
    if (bloqueado) return
    if (!fecha) {
      setAlerta('sobra')
      onSay('Não fecha: sobra quadradinho.')
      return
    }
    const key = perimetroChave(w, area)
    const [a, b] = perimetroLados(key)
    if (play.album.includes(key)) {
      setAlerta(`rep:${key}`)
      onSay(w > h ? `Esse é o ${a} por ${b} deitado: é o mesmo.` : 'Esse já está no álbum.')
      return
    }
    const album = [...play.album, key]
    setAlerta(null)
    onPlay({ ...play, album })
    if (!objeto && album.length === todos.length) {
      const quantos = `${maiuscula(extenso(todos.length))} retângulos`
      onSay(`${quantos}: ${lista(todos.map(nomeDe))}! Volte ao cartão e escolha.`)
      return
    }
    onSay(`Guardou o ${a} por ${b}: contorno ${perimetroDoRetangulo(key)} palitos.`)
  }
  const acheiTodos = () => {
    if (bloqueado) return
    decidir({ ...play, achei: true })
  }
  const tocarAlbum = (key: string | undefined) => {
    if (bloqueado) return
    onSay(
      key
        ? `${nomeDe(key)}: contorno ${perimetroDoRetangulo(key)} palitos.`
        : 'Lugar vazio do álbum.',
    )
  }

  const A = L.area
  const cs = Math.min(L.cs, Math.floor(A.w / w), Math.floor(A.h / h))
  const ox = A.x + Math.round((A.w - w * cs) / 2)
  const oy = A.y + Math.round((A.h - h * cs) / 2)
  const cheias = fecha ? area : w * Math.floor(area / w)
  const quadradinhos = Array.from({ length: area }, (_, i) => {
    const sobra = i >= cheias
    return (
      <span
        // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade do quadradinho
        key={i}
        aria-hidden="true"
        className={cn(sobra && alerta === 'sobra' && 'fg-wrong')}
        style={{
          ...em(ox + (i % w) * cs, oy + Math.floor(i / w) * cs, cs, cs),
          boxSizing: 'border-box',
          borderRadius: 4,
          background: sobra ? M5_COR.vermelhoClaro : AMARELO,
          boxShadow: `inset 0 0 0 2px ${sobra ? M5_COR.vermelho : AMARELO_BORDA}`,
        }}
      />
    )
  })
  const palitos: ReactNode[] = []
  if (fecha) {
    const { t, m } = L
    const palito = (key: string, x: number, y: number, pw: number, ph: number) => (
      <span
        key={key}
        aria-hidden="true"
        className="pointer-events-none"
        style={{
          ...em(x, y, pw, ph),
          borderRadius: 3,
          background: PALITO,
          boxShadow: `0 0 0 1.5px ${PALITO_BORDA}`,
          zIndex: 3,
        }}
      />
    )
    for (let i = 0; i < w; i++) {
      palitos.push(palito(`c${i}`, ox + i * cs + m, oy - t / 2, cs - 2 * m, t))
      palitos.push(palito(`b${i}`, ox + i * cs + m, oy + h * cs - t / 2, cs - 2 * m, t))
    }
    for (let j = 0; j < h; j++) {
      palitos.push(palito(`e${j}`, ox - t / 2, oy + j * cs + m, t, cs - 2 * m))
      palitos.push(palito(`d${j}`, ox + w * cs - t / 2, oy + j * cs + m, t, cs - 2 * m))
    }
  }

  const AL = L.alb
  const album = todos.map((_, j) => {
    const key = play.album[j]
    const x = AL.x + j * (AL.w + AL.gap)
    const estilo = { ...em(x, AL.y, AL.w, AL.h), borderRadius: 18 }
    if (!key)
      return (
        <button
          // biome-ignore lint/suspicious/noArrayIndexKey: os lugares do álbum são fixos
          key={`vazio-${j}`}
          type="button"
          aria-label="Lugar vazio do álbum"
          disabled={bloqueado}
          onClick={() => tocarAlbum(undefined)}
          className={cn('border-0 p-0', marks.has('album') && 'fg-wrong')}
          style={{
            ...estilo,
            background: '#fbf3f7',
            boxShadow: marks.has('album') ? M5_ANEL_ERRO : 'inset 0 0 0 3px #e6d3dd',
            cursor: bloqueado ? 'default' : 'pointer',
          }}
        >
          <span
            style={{ ...BALOO, ...em(0, L.at1, AL.w), fontSize: L.afs1, color: TINTA }}
            className="text-center"
          >
            ?
          </span>
          <span
            style={{ ...NUNITO, ...em(0, L.at2, AL.w), fontSize: L.afs2, color: M5_COR.funda }}
            className="text-center"
          >
            vazio
          </span>
        </button>
      )
    const [a, b] = perimetroLados(key)
    const mw = b * L.mini
    const mh = a * L.mini
    const mx = (AL.w - mw) / 2
    const my = L.my - mh
    const repetido = alerta === `rep:${key}`
    const p = perimetroDoRetangulo(key)
    return (
      <button
        key={key}
        type="button"
        aria-label={`Retângulo ${a} por ${b}, contorno ${p}`}
        disabled={bloqueado}
        onClick={() => tocarAlbum(key)}
        className={cn('border-0 p-0', repetido && 'fg-wrong')}
        style={{
          ...estilo,
          background: repetido ? M5_COR.vermelhoClaro : '#fff',
          boxShadow: SOMBRA_BRANCO,
          cursor: bloqueado ? 'default' : 'pointer',
        }}
      >
        {Array.from({ length: area }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade do quadradinho
            key={i}
            aria-hidden="true"
            style={{
              ...em(mx + (i % b) * L.mini, my + Math.floor(i / b) * L.mini, L.mini, L.mini),
              boxSizing: 'border-box',
              background: AMARELO,
              boxShadow: `inset 0 0 0 1px ${AMARELO_BORDA}`,
            }}
          />
        ))}
        <span
          className="text-center"
          style={{ ...BALOO, ...em(0, L.at1, AL.w), fontSize: L.afs1, color: TINTA }}
        >
          {a} por {b}
        </span>
        <span
          className="text-center"
          style={{ ...NUNITO, ...em(0, L.at2, AL.w), fontSize: L.afs2, color: M5_COR.funda }}
        >
          contorno {p}
        </span>
      </button>
    )
  })
  const n = play.album.length
  const aviso = config.aviso
  const banner = aviso
    ? aviso.texto
    : `Com ${area} quadradinhos, ache todos os retângulos e guarde no álbum.`

  return (
    <div ref={medida} className="overflow-hidden">
      <Quadro largura={L.W} altura={H} fundo="transparent" borda={false}>
        <div
          className="flex items-center bg-white"
          style={{
            ...(retrato ? em(8, 4, 350, 64) : em(676, 12, 450)),
            gap: retrato ? 10 : 14,
            borderRadius: retrato ? 18 : 22,
            padding: retrato ? '6px 10px 6px 8px' : '10px 12px',
            boxShadow: `0 0 0 3px ${M5_COR.linha}`,
            boxSizing: 'border-box',
          }}
        >
          {aviso ? <Foto quem={aviso.quem} size={retrato ? 44 : 72} /> : null}
          <span
            className="min-w-0 flex-1"
            style={{ ...BALOO, fontWeight: 700, fontSize: retrato ? 15 : 22, color: TINTA }}
          >
            {banner}
          </span>
        </div>
        <Botao
          label="Largura menos um"
          onClick={() => largura(-1)}
          disabled={bloqueado}
          style={{
            ...(retrato ? em(8, 480, 60, 60) : em(24, 16, 72, 72)),
            fontSize: retrato ? 38 : 44,
          }}
        >
          −
        </Botao>
        <div
          role="status"
          aria-label={fecha ? `${w} por ${h}` : `Largura ${w}: não fecha`}
          className="flex flex-col items-center justify-center bg-white"
          style={{
            ...(retrato ? em(74, 480, 94, 60) : em(108, 16, 150, 72)),
            borderRadius: retrato ? 18 : 20,
            boxShadow: `inset 0 0 0 2px ${M5_COR.linha}`,
          }}
        >
          <span style={{ ...NUNITO, fontSize: retrato ? 12 : 14, color: '#46536e' }}>
            largura × altura
          </span>
          <span
            style={{ ...BALOO, fontSize: retrato ? 24 : 32, lineHeight: 1, color: M5_COR.funda }}
          >
            {fecha ? `${w} × ${h}` : `${w} × ?`}
          </span>
        </div>
        <Botao
          label="Largura mais um"
          onClick={() => largura(1)}
          disabled={bloqueado}
          style={{
            ...(retrato ? em(174, 480, 60, 60) : em(270, 16, 72, 72)),
            fontSize: retrato ? 38 : 44,
          }}
        >
          +
        </Botao>
        <Botao
          label="Guardar no álbum"
          onClick={guardar}
          disabled={bloqueado}
          cheio
          style={{
            ...(retrato ? em(240, 480, 118, 60) : em(356, 16, 250, 72)),
            fontSize: retrato ? 22 : 26,
          }}
        >
          {retrato ? 'Guardar' : 'Guardar no álbum'}
        </Botao>
        <span
          className="text-center"
          style={{
            ...BALOO,
            ...(retrato ? em(8, 176, 350) : em(24, 96, 600)),
            fontSize: retrato ? 18 : 24,
            lineHeight: 1.2,
            color: fecha ? TINTA : M5_COR.vermelho,
          }}
        >
          {fecha ? `Contorno: ${contorno} palitos` : 'Não fecha: sobra quadradinho'}
        </span>
        {quadradinhos}
        {palitos}
        {album}
        {retrato ? null : (
          <span style={{ ...BALOO, ...em(676, 288, 450), fontSize: 26, color: M5_COR.funda }}>
            {n === 0 ? 'Álbum vazio' : `No álbum: ${n} ${n === 1 ? 'retângulo' : 'retângulos'}`}
          </span>
        )}
        {verAchei ? (
          <Botao
            label="Achei todos"
            onClick={acheiTodos}
            disabled={bloqueado}
            style={{
              ...(retrato ? em(8, L.H, 350, 64) : em(676, 340, 300, 84)),
              fontSize: retrato ? 22 : 28,
              borderRadius: retrato ? 24 : 28,
            }}
          >
            Achei todos
          </Botao>
        ) : null}
        {porqueVisivel && config.porque ? (
          <div
            className="flex flex-col"
            style={{
              ...(retrato ? em(0, 176, 366, H - 176) : em(0, 300, 1152, 252)),
              zIndex: 36,
            }}
          >
            <PainelPorque
              className="h-full"
              porque={config.porque}
              escolha={play.porque}
              marks={marks}
              disabled={bloqueado}
              onEscolher={(i) => decidir({ ...play, porque: i })}
            />
          </div>
        ) : null}
      </Quadro>
    </div>
  )
}

// ── A malha de onde se tira um quadradinho (desenho) ─────────────────────────────────────

const MAL = {
  largo: { W: 1152, H: 552, x0: 96, y0: 48, cs: 72, t: 7, m: 5, lab: 18, lfs: 16 },
  retrato: { W: 366, H: 552, x0: 28, y0: 26, cs: 64, t: 6, m: 4, lab: 12, lfs: 13 },
} as const

type Dir = 'top' | 'right' | 'bottom' | 'left'
type Aresta = Readonly<{ x1: number; y1: number; x2: number; y2: number; dir: Dir }>
const FORA: Readonly<Record<Dir, readonly [number, number]>> = {
  top: [0, -1],
  right: [1, 0],
  bottom: [0, 1],
  left: [-1, 0],
}

/** Os palitos do contorno, na volta do relógio a partir do de cima mais à esquerda. */
function arestas(grade: Readonly<{ w: number; h: number }>, tirado: number | null): Aresta[] {
  const tem = (c: number, r: number) =>
    c >= 0 && c < grade.w && r >= 0 && r < grade.h && r * grade.w + c !== tirado
  const out: Aresta[] = []
  for (let r = 0; r < grade.h; r++)
    for (let c = 0; c < grade.w; c++) {
      if (!tem(c, r)) continue
      if (!tem(c, r - 1)) out.push({ x1: c, y1: r, x2: c + 1, y2: r, dir: 'top' })
      if (!tem(c + 1, r)) out.push({ x1: c + 1, y1: r, x2: c + 1, y2: r + 1, dir: 'right' })
      if (!tem(c, r + 1)) out.push({ x1: c + 1, y1: r + 1, x2: c, y2: r + 1, dir: 'bottom' })
      if (!tem(c - 1, r)) out.push({ x1: c, y1: r + 1, x2: c, y2: r, dir: 'left' })
    }
  const mapa = new Map(out.map((e) => [`${e.x1},${e.y1}`, e]))
  const inicio = out.filter((e) => e.dir === 'top').sort((a, b) => a.y1 - b.y1 || a.x1 - b.x1)[0]
  const volta: Aresta[] = []
  let e = inicio
  while (e && volta.length < out.length && !volta.includes(e)) {
    volta.push(e)
    e = mapa.get(`${e.x2},${e.y2}`)
  }
  return volta.length === out.length ? volta : out
}
const chaveA = (e: Aresta) =>
  `${Math.min(e.x1, e.x2)},${Math.min(e.y1, e.y2)},${e.x1 === e.x2 ? 'v' : 'h'}`

function Malha({ config, play, disabled, marks, mode = 'play', onPlay, onDecide, onSay }: Props) {
  const [medida, retrato] = useRetrato()
  const [alerta, setAlerta] = useState<number | null>(null)
  const L = retrato ? MAL.retrato : MAL.largo
  const grade = config.grade ?? { w: 3, h: 4 }
  const decidir = onDecide ?? onPlay
  const bloqueado = disabled || mode === 'still'
  const placaAberta = Boolean(config.placa) && play.veredito === null
  const porqueVisivel = Boolean(config.porque) && porqueAberto(marks, play.porque)
  const tirado = play.tirado
  const antes = perimetroContorno(grade, null)
  const agora = perimetroContorno(grade, tirado)
  const verDesfazer = !placaAberta && !porqueVisivel && tirado !== null

  const responder = (veredito: 'certo' | 'errado') => {
    if (bloqueado) return
    if (veredito === 'certo') {
      decidir({ ...play, veredito })
      return
    }
    onPlay({ ...play, veredito })
    onSay('Então teste: tire um quadradinho da borda e conte o contorno.')
  }
  const desfazer = () => {
    if (bloqueado || tirado === null || porqueVisivel) return
    setAlerta(null)
    onPlay({ ...play, tirado: null, porque: null })
    onSay(`Voltou o ${grade.w} por ${grade.h}: contorno ${antes}.`)
  }
  const tirar = (i: number) => {
    if (bloqueado) return
    if (placaAberta) {
      onSay('Primeiro diga: vale sempre ou não vale?')
      return
    }
    if (porqueVisivel) {
      onSay('Escolha o porquê.')
      return
    }
    if (tirado === i) {
      desfazer()
      return
    }
    if (!perimetroBorda(grade, i)) {
      setAlerta(i)
      onSay('Esse fica no meio: tire um da borda.')
      return
    }
    setAlerta(null)
    decidir({ ...play, tirado: i, porque: null })
  }

  const celulas = Array.from({ length: grade.w * grade.h }, (_, i) => {
    const c = i % grade.w
    const r = Math.floor(i / grade.w)
    const fora = tirado === i
    const meio = alerta === i
    return (
      <button
        // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade do quadradinho
        key={i}
        type="button"
        aria-label={
          fora
            ? 'Lugar do quadradinho tirado. Toque para pôr de volta.'
            : `Quadradinho ${r + 1} da coluna ${c + 1}${perimetroBorda(grade, i) ? '' : ', do meio'}. Toque para tirar.`
        }
        disabled={bloqueado}
        onClick={() => tirar(i)}
        className={cn('border-0 p-0', meio && 'fg-wrong')}
        style={{
          ...em(L.x0 + c * L.cs, L.y0 + r * L.cs, L.cs, L.cs),
          borderRadius: 6,
          background: fora ? 'transparent' : meio ? M5_COR.vermelhoClaro : AMARELO,
          boxShadow: fora ? 'inset 0 0 0 3px #e6d3dd' : `inset 0 0 0 2px ${AMARELO_BORDA}`,
          cursor: bloqueado ? 'default' : 'pointer',
        }}
      />
    )
  })
  const original = arestas(grade, null)
  const atual = arestas(grade, tirado)
  const ko = new Set(original.map(chaveA))
  const ka = new Set(atual.map(chaveA))
  const seg = (e: Aresta) =>
    e.x1 === e.x2
      ? em(
          L.x0 + e.x1 * L.cs - L.t / 2,
          L.y0 + Math.min(e.y1, e.y2) * L.cs + L.m,
          L.t,
          L.cs - 2 * L.m,
        )
      : em(
          L.x0 + Math.min(e.x1, e.x2) * L.cs + L.m,
          L.y0 + e.y1 * L.cs - L.t / 2,
          L.cs - 2 * L.m,
          L.t,
        )
  const palitos = atual.map((e, i) => {
    const novo = !ko.has(chaveA(e))
    const f = FORA[e.dir]
    const mx = L.x0 + ((e.x1 + e.x2) / 2) * L.cs + f[0] * L.lab
    const my = L.y0 + ((e.y1 + e.y2) / 2) * L.cs + f[1] * L.lab
    return (
      <span key={chaveA(e)}>
        <span
          aria-hidden="true"
          className="pointer-events-none"
          style={{
            ...seg(e),
            borderRadius: 3,
            background: novo ? PALITO_NOVO : PALITO,
            boxShadow: `0 0 0 1.5px ${novo ? '#1d6b36' : PALITO_BORDA}`,
            zIndex: 4,
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none grid place-items-center"
          style={{
            ...BALOO,
            ...em(mx - 13, my - 10, 26, 20),
            fontSize: L.lfs,
            lineHeight: 1,
            color: novo ? '#0a6e3c' : PALITO_BORDA,
            zIndex: 5,
          }}
        >
          {i + 1}
        </span>
      </span>
    )
  })
  const fantasmas = original
    .filter((e) => !ka.has(chaveA(e)))
    .map((e) => (
      <span
        key={`f-${chaveA(e)}`}
        aria-hidden="true"
        className="pointer-events-none"
        style={{
          ...seg(e),
          boxSizing: 'border-box',
          borderRadius: 3,
          border: `2px dashed ${M5_COR.vermelho}`,
          zIndex: 3,
        }}
      />
    ))
  const tremeContorno = marks.has('contorno')
  const corContorno = agora > antes ? M5_COR.vermelho : tirado !== null ? '#0a6e3c' : TINTA
  const caixaContorno = (estilo: CSSProperties, grande: boolean) => (
    <div
      role="status"
      aria-label={`Contorno: ${agora} palitos`}
      className={cn(
        'flex flex-col items-center justify-center bg-white',
        tremeContorno && 'fg-wrong',
      )}
      style={{
        ...estilo,
        borderRadius: grande ? 24 : 20,
        boxShadow: tremeContorno ? M5_ANEL_ERRO : `0 0 0 3px ${M5_COR.linha}`,
      }}
    >
      <span style={{ ...NUNITO, fontSize: grande ? 22 : 14, color: M5_COR.funda }}>Contorno</span>
      <span style={{ ...BALOO, fontSize: grande ? 76 : 46, lineHeight: 1, color: corContorno }}>
        {agora}
      </span>
      <span style={{ ...NUNITO, fontSize: grande ? 19 : 13, color: '#46536e' }}>palitos</span>
    </div>
  )
  const lembrete = 'Tire um quadradinho da borda. O contorno diminui sempre?'

  return (
    <div ref={medida} className="overflow-hidden">
      <Quadro largura={L.W} altura={L.H} fundo="transparent" borda={false}>
        {celulas}
        {fantasmas}
        {palitos}
        {retrato ? (
          <>
            {caixaContorno(em(250, 26, 108, 110), false)}
            <span
              className="grid place-items-center"
              style={{
                ...BALOO,
                ...em(250, 146, 108, 40),
                borderRadius: 14,
                background: '#f4f6fa',
                boxShadow: 'inset 0 0 0 2px #d6deea',
                fontSize: 17,
                color: '#46536e',
              }}
            >
              Antes: {antes}
            </span>
            {!placaAberta && !porqueVisivel ? (
              <span
                style={{
                  ...BALOO,
                  ...em(8, 316, 350),
                  fontSize: 18,
                  lineHeight: 1.15,
                  color: M5_COR.funda,
                }}
              >
                {lembrete}
              </span>
            ) : null}
          </>
        ) : !placaAberta ? (
          <>
            {caixaContorno(em(396, 48, 260, 150), true)}
            <div
              className="flex flex-col items-center justify-center"
              style={{
                ...em(676, 48, 200, 150),
                borderRadius: 24,
                background: '#f4f6fa',
                boxShadow: 'inset 0 0 0 3px #d6deea',
              }}
            >
              <span style={{ ...NUNITO, fontSize: 22, color: '#46536e' }}>Antes</span>
              <span style={{ ...BALOO, fontSize: 64, lineHeight: 1, color: '#46536e' }}>
                {antes}
              </span>
            </div>
            <span
              style={{
                ...BALOO,
                ...em(676, 218, 450),
                fontSize: 26,
                lineHeight: 1.12,
                color: M5_COR.funda,
              }}
            >
              {lembrete}
            </span>
          </>
        ) : null}
        {verDesfazer ? (
          <Botao
            label="Desfazer"
            onClick={desfazer}
            disabled={bloqueado}
            style={{
              ...(retrato ? em(250, 198, 108, 60) : em(396, 218, 260, 76)),
              fontSize: retrato ? 20 : 28,
              borderRadius: retrato ? 20 : 24,
            }}
          >
            Desfazer
          </Botao>
        ) : null}
        {placaAberta && config.placa ? (
          <div style={{ ...(retrato ? em(8, 296, 350) : em(396, 48, 730)), zIndex: 35 }}>
            <PlacaConferir
              className="[&_button]:whitespace-nowrap"
              placa={config.placa}
              disabled={bloqueado}
              onResponder={responder}
            />
          </div>
        ) : null}
        {porqueVisivel && config.porque ? (
          <div
            className="flex flex-col"
            style={{ ...(retrato ? em(0, 304, 366, 248) : em(0, 368, 1152, 184)), zIndex: 36 }}
          >
            <PainelPorque
              className="h-full"
              porque={config.porque}
              escolha={play.porque}
              marks={marks}
              disabled={bloqueado}
              onEscolher={(i) => decidir({ ...play, porque: i })}
            />
          </div>
        ) : null}
      </Quadro>
    </div>
  )
}

// ── A figura do cartão: os quadradinhos soltos ───────────────────────────────────────────

/** As posições do protótipo para 12 quadradinhos (x, y, giro), no largo e no celular. */
const SOLTOS_12 = {
  largo: [
    [330, 110, -8],
    [400, 150, 6],
    [470, 104, 12],
    [540, 160, -5],
    [610, 112, 9],
    [690, 150, -12],
    [760, 108, 4],
    [360, 192, 10],
    [450, 204, -6],
    [580, 206, 7],
    [660, 198, -9],
    [740, 192, 5],
  ],
  retrato: [
    [36, 92, -8],
    [92, 120, 6],
    [148, 90, 12],
    [204, 120, -5],
    [262, 94, 9],
    [30, 138, 4],
    [60, 176, 10],
    [120, 186, -6],
    [178, 158, 7],
    [236, 184, -9],
    [292, 148, 5],
    [300, 198, -4],
  ],
} as const

/** Outras quantidades: duas fileiras desencontradas, com um giro leve em cada um. */
function soltos(area: number, retrato: boolean): (readonly [number, number, number])[] {
  if (area === 12) return [...(retrato ? SOLTOS_12.retrato : SOLTOS_12.largo)]
  const porLinha = Math.ceil(area / 2)
  const passo = retrato ? 300 / porLinha : 480 / porLinha
  const x0 = retrato ? 24 : 312
  return Array.from({ length: area }, (_, i) => {
    const linha = i < porLinha ? 0 : 1
    const k = linha ? i - porLinha : i
    const x = Math.round(x0 + k * passo + (linha ? passo / 2 : 0))
    const y = retrato ? (linha ? 170 : 104) + (k % 2) * 14 : (linha ? 194 : 110) + (k % 2) * 30
    return [x, y, ((i * 7) % 25) - 12] as const
  })
}

function PerimetroFigura({ config }: Readonly<{ config: Config }>) {
  const [medida, retrato] = useRetrato()
  const area = config.area ?? 12
  const q1 = `Com ${area} quadradinhos, quantos retângulos diferentes dá para montar?`
  const q2 = 'O deitado e o em pé contam como um.'
  const label = `${q1} ${q2} ${maiuscula(extenso(area))} quadradinhos soltos.`
  const W = retrato ? 342 : 1104
  const H = retrato ? 236 : 262
  const s = retrato ? 30 : 48
  const linhas: readonly { y: number; texto: string }[] = retrato
    ? [
        { y: 22, texto: `Com ${area} quadradinhos, quantos` },
        { y: 42, texto: 'retângulos diferentes dá para montar?' },
        { y: 62, texto: q2 },
      ]
    : [
        { y: 40, texto: q1 },
        { y: 76, texto: q2 },
      ]
  return (
    <div ref={medida} className="overflow-hidden">
      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${W} ${H}`}
        className="mx-auto block h-auto w-full"
        style={{ maxWidth: W }}
      >
        <rect width={W} height={H} rx={retrato ? 18 : 22} style={{ fill: M5_COR.fundo }} />
        {linhas.map(({ y, texto }) => (
          <text
            key={y}
            x={W / 2}
            y={y}
            textAnchor="middle"
            fontWeight="900"
            fontSize={retrato ? 15 : 26}
            fill={TINTA}
            style={{ fontFamily: M5_NUNITO }}
          >
            {texto}
          </text>
        ))}
        {soltos(area, retrato).map(([x, y, giro]) => (
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width={s}
            height={s}
            rx="4"
            fill={AMARELO}
            stroke={AMARELO_BORDA}
            strokeWidth="2"
            transform={`rotate(${giro} ${x + s / 2} ${y + s / 2})`}
          />
        ))}
      </svg>
    </div>
  )
}

/** A figura do cartão: os quadradinhos soltos. */
export function perimetroCartao(config: Config) {
  if (!config.card || config.stage !== 'brinquedo') return null
  return <PerimetroFigura config={config} />
}
