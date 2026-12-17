'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  exploradorEsquinasConta,
  exploradorEsquinasPonta,
  exploradorEsquinasValor,
} from '@sistemazero/core/activity-games/explorador/i3'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import {
  em,
  I3_COR,
  I3_RETRATO,
  I3_TEXTO,
  I3Botao,
  I3Cartas,
  I3Cena,
  I3Figura,
  I3FiguraTexto,
  I3Texto,
  useRetrato,
} from './i3-pecas'
import { M3Quadro, m3Extenso, m3Maiuscula } from './m3-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * I10 · Contar pelas esquinas (protótipo `I10-Esquinas`). Objeto: a malha 2 × 2; desenhar tocando
 * esquinas vizinhas (só para a direita e para cima; tocar na última apaga), cada caminho que chega
 * a B vai para o álbum (os que sobem primeiro em cima); repetido treme; “Achei todos” decide.
 * Desenho: a malha 3 × 2 com 1 nas bordas; tocar numa esquina mostra as setas das duas que chegam
 * e três cartas (a soma e as vizinhas); a certa fica escrita; o 10 em B decide. Brinquedo do
 * cartão: a malha 4 × 2; tocar numa esquina escreve a soma.
 */

type Config = FaiscaGameConfigOf<'esquinas'>

const ARROW = {
  R: 'M5 12h12M12 6l6 6-6 6',
  U: 'M12 19V7M6 12l6-6 6 6',
  L: 'M19 12H7M12 6l-6 6 6 6',
  D: 'M12 5v12M6 12l6 6 6-6',
} as const

/** A plaquinha “Só vale → ↑” (com ← e ↓ riscados). */
function Regra({ x, y, emPe }: Readonly<{ x: number; y: number; emPe: boolean }>) {
  const s = emPe ? 30 : 40
  const caixa = (k: keyof typeof ARROW, ok: boolean) => (
    <span
      key={k}
      style={{
        width: s + 10,
        height: s + 10,
        borderRadius: 12,
        background: ok ? '#0f9a55' : '#e9edf3',
        display: 'grid',
        placeItems: 'center',
      }}
    >
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d={ARROW[k]}
          stroke={ok ? '#fff' : '#9aa6ba'}
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {ok ? null : (
          <path d="M5 19L19 5" stroke="#cf3f36" strokeWidth="2.6" strokeLinecap="round" />
        )}
      </svg>
    </span>
  )
  return (
    <div
      role="img"
      aria-label="Só vale para a direita e para cima"
      style={{
        ...em(x, y),
        display: 'flex',
        alignItems: 'center',
        gap: emPe ? 6 : 10,
        background: '#fff',
        borderRadius: 18,
        padding: '6px 10px',
        boxShadow: `0 0 0 3px ${I3_COR.lilas}`,
      }}
    >
      <span style={{ ...I3_TEXTO, fontSize: emPe ? 18 : 24, color: I3_COR.funda }}>Só vale</span>
      {caixa('R', true)}
      {caixa('U', true)}
      {caixa('L', false)}
      {caixa('D', false)}
    </div>
  )
}

/** As medidas da malha por rodada e formato (as de `L()` no protótipo; em pé, 330 de largura). */
type Geo = Readonly<{
  W: number
  H: number
  step: number
  ox: number
  oy: number
  s: number
  d: number
}>
function geo(config: Config, emPe: boolean): Geo {
  if (config.stage === 'objeto')
    return emPe
      ? { W: I3_RETRATO, H: 452, step: 100, ox: 54, oy: 230, s: 60, d: 34 }
      : { W: 1152, H: 500, step: 160, ox: 116, oy: 448, s: 76, d: 44 }
  if (config.stage === 'desenho')
    return emPe
      ? { W: I3_RETRATO, H: 432, step: 88, ox: 36, oy: 238, s: 60, d: 46 }
      : { W: 1152, H: 480, step: 150, ox: 106, oy: 428, s: 84, d: 66 }
  return emPe
    ? { W: I3_RETRATO, H: 320, step: 66, ox: 32, oy: 196, s: 60, d: 46 }
    : { W: 1152, H: 470, step: 140, ox: 96, oy: 408, s: 80, d: 64 }
}

export function EsquinasGame({
  config,
  play,
  disabled: travado,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'esquinas'>) {
  const [medida, emPe] = useRetrato()
  const [repetida, setRepetida] = useState<string | null>(null)
  const [sel, setSel] = useState<readonly [number, number] | null>(null)
  const [errada, setErrada] = useState<number | null>(null)
  const [faltam, setFaltam] = useState<readonly string[]>([])
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const disabled = travado || mode === 'still'
  const toy = mode === 'toy'
  const decidir = onDecide ?? onPlay
  const { cols, rows } = config
  const total = exploradorEsquinasConta(cols, rows)
  const valor = (i: number, j: number) => exploradorEsquinasValor(play, i, j)
  const g = geo(config, emPe)
  const pos = (i: number, j: number) => ({ x: g.ox + i * g.step, y: g.oy - j * g.step })

  // ── Objeto: desenhar caminhos ──
  const tocarR1 = (i: number, j: number) => {
    const rota = repetida ? '' : play.rota
    if (repetida) setRepetida(null)
    const [ui, uj] = exploradorEsquinasPonta(rota)
    if (ui === i && uj === j) {
      if (rota.length) onPlay({ ...play, rota: rota.slice(0, -1) })
      else onSay('O caminho começa no A. Toque numa esquina vizinha.')
      return
    }
    const direita = i === ui + 1 && j === uj
    const cima = i === ui && j === uj + 1
    if (!direita && !cima) {
      if ((i === ui - 1 && j === uj) || (i === ui && j === uj - 1))
        onSay('Só vale ir para a direita ou para cima.')
      else onSay('Toque numa esquina vizinha da última, uma de cada vez.')
      if (rota !== play.rota) onPlay({ ...play, rota })
      return
    }
    const nova = `${rota}${cima ? 'C' : 'D'}`
    if (i === cols && j === rows) {
      const cod = nova
      if (play.achados.includes(cod)) {
        setRepetida(cod)
        onPlay({ ...play, rota: '' })
        onSay('Esse caminho já tem!')
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(() => setRepetida(null), 1200)
        return
      }
      const achados = [...play.achados, cod]
      onPlay({ ...play, rota: '', achados })
      onSay(`Caminho no álbum! Já são ${achados.length}. Desenhe outro.`)
      return
    }
    onPlay({ ...play, rota: nova })
  }
  const acheiTodos = () => decidir({ ...play, acheiTodos: play.acheiTodos + 1 })

  // ── Desenho e brinquedo: somar pelas esquinas ──
  const tocarSoma = (i: number, j: number) => {
    const v = valor(i, j)
    const ehB = i === cols && j === rows
    if (v !== undefined) {
      onSay(
        i === 0 && j === 0
          ? 'Aqui é o A, onde tudo começa.'
          : `Nesta esquina chegam ${v} caminhos.`,
      )
      return
    }
    if (ehB && config.stage === 'desenho' && play.escolha === total) return
    const e = valor(i - 1, j)
    const b = valor(i, j - 1)
    if (e === undefined || b === undefined) {
      const f: string[] = []
      if (e === undefined) f.push(`${i - 1},${j}`)
      if (b === undefined) f.push(`${i},${j - 1}`)
      setFaltam(f)
      setSel(null)
      onSay('Primeiro as esquinas que chegam nela.')
      return
    }
    setFaltam([])
    if (config.stage === 'brinquedo') {
      const soma = e + b
      setSel([i, j])
      onPlay({ ...play, valores: [...play.valores, [i, j, soma]] })
      onSay(
        ehB && toy
          ? `${m3Maiuscula(m3Extenso(soma))} caminhos! Volte ao cartão e escolha.`
          : `${e} mais ${b}: ${soma}.`,
      )
      return
    }
    setSel([i, j])
    setErrada(null)
    onSay('Quantos caminhos chegam nesta esquina?')
  }
  const escolher = (n: number) => {
    if (!sel) return
    const [i, j] = sel
    const e = valor(i - 1, j) ?? 0
    const b = valor(i, j - 1) ?? 0
    const soma = e + b
    if (i === cols && j === rows) {
      setErrada(null)
      decidir({ ...play, escolha: n })
      return
    }
    if (n !== soma) {
      setErrada(n)
      onSay(`Chegam ${e} pela esquerda e ${b} por baixo: ${e} mais ${b}.`)
      return
    }
    setErrada(null)
    setSel(null)
    onPlay({ ...play, valores: [...play.valores, [i, j, soma]] })
    onSay(`Isso! ${e} mais ${b} são ${soma}. Agora outra esquina.`)
  }
  const tocar = (i: number, j: number) =>
    config.stage === 'objeto' ? tocarR1(i, j) : tocarSoma(i, j)

  // ── O desenho da malha ──
  const pad = emPe ? 14 : 20
  const ruas: string[] = []
  for (let j = 0; j <= rows; j++)
    ruas.push(`M${g.ox} ${g.oy - j * g.step} H ${g.ox + cols * g.step}`)
  for (let i = 0; i <= cols; i++)
    ruas.push(`M${g.ox + i * g.step} ${g.oy} V ${g.oy - rows * g.step}`)
  const rotaVista = repetida ?? (config.stage === 'objeto' ? play.rota : '')
  let rota = ''
  if (config.stage === 'objeto' && rotaVista.length) {
    let i = 0
    let j = 0
    rota = `M${pos(0, 0).x} ${pos(0, 0).y}`
    for (const passo of rotaVista) {
      if (passo === 'C') j++
      else i++
      rota += ` L${pos(i, j).x} ${pos(i, j).y}`
    }
  }
  const selB = sel && sel[0] === cols && sel[1] === rows
  const piscaSetas = errada !== null || (selB && marks.has('setas'))
  let setas = ''
  const rotSetas: { txt: string; x: number; y: number }[] = []
  if (config.stage !== 'objeto' && sel) {
    const [i, j] = sel
    const p = pos(i, j)
    const pe = pos(i - 1, j)
    const pb = pos(i, j - 1)
    const m = g.s / 2 + 4
    const hd = emPe ? 9 : 12
    setas = `M${pe.x + m} ${p.y} H ${p.x - m} M${p.x - m - hd} ${p.y - hd} L ${p.x - m} ${p.y} L ${p.x - m - hd} ${p.y + hd} M${p.x} ${pb.y - m} V ${p.y + m} M${p.x - hd} ${p.y + m + hd} L ${p.x} ${p.y + m} L ${p.x + hd} ${p.y + m + hd}`
    const e = valor(i - 1, j)
    const b = valor(i, j - 1)
    const rs = emPe ? 28 : 36
    if (e !== undefined && b !== undefined) {
      rotSetas.push({
        txt: String(e),
        x: Math.round(p.x - g.step / 2 - rs / 2),
        y: Math.round(p.y - rs - (emPe ? 6 : 12)),
      })
      rotSetas.push({
        txt: String(b),
        x: Math.round(p.x + (emPe ? 6 : 12)),
        y: Math.round(p.y + g.step / 2 - rs / 2),
      })
    }
  }
  const ultima = exploradorEsquinasPonta(rotaVista)
  const pontos: ReactNode[] = []
  for (let j = rows; j >= 0; j--)
    for (let i = 0; i <= cols; i++) {
      const p = pos(i, j)
      let bg = '#fff'
      let ring = '0 0 0 3px #8f9bb3, 0 4px 0 3px #6f7b93'
      let n = ''
      let anim = false
      if (config.stage === 'objeto') {
        const caminho: (readonly [number, number])[] = [[0, 0]]
        {
          let a = 0
          let b = 0
          for (const passo of rotaVista) {
            if (passo === 'C') b++
            else a++
            caminho.push([a, b] as const)
          }
        }
        const na =
          caminho.some(([a, b]) => a === i && b === j) &&
          (rotaVista.length > 0 || (i === 0 && j === 0 && false))
        const ult = ultima[0] === i && ultima[1] === j && rotaVista.length > 0
        if (na) {
          bg = repetida ? '#fde8e6' : '#e6e0f8'
          ring = ult
            ? '0 0 0 5px #ffc02e, 0 6px 0 5px #b98100'
            : '0 0 0 4px #6d3bf5, 0 5px 0 4px #4b22c9'
        }
      } else {
        const ehB = i === cols && j === rows
        const v = ehB && play.escolha === total ? total : valor(i, j)
        n = v === undefined ? '' : String(v)
        const s = sel && sel[0] === i && sel[1] === j
        if (v !== undefined) bg = i === 0 || j === 0 ? '#f3f0fc' : '#e6e0f8'
        if (s && (config.stage === 'desenho' || v === undefined)) {
          bg = '#fff3c4'
          ring = '0 0 0 5px #ffc02e, 0 6px 0 5px #b98100'
          if (v === undefined) n = '?'
        }
        anim = faltam.includes(`${i},${j}`)
      }
      const nome =
        i === 0 && j === 0 ? 'Esquina A' : i === cols && j === rows ? 'Esquina B' : 'Esquina'
      pontos.push(
        <button
          key={`${i},${j}`}
          type="button"
          data-esquina={`${i},${j}`}
          aria-label={`${nome}${n && n !== '?' ? `, ${n} caminhos` : ''}`}
          disabled={disabled}
          onClick={() => tocar(i, j)}
          className="grid place-items-center border-0 bg-transparent p-0"
          style={{
            ...em(p.x - g.s / 2, p.y - g.s / 2, g.s, g.s),
            borderRadius: '50%',
            cursor: disabled ? 'default' : 'pointer',
            zIndex: 8,
          }}
        >
          <span
            className={cn(anim && 'fg-m3-pisca')}
            style={{
              ...I3_TEXTO,
              width: g.d,
              height: g.d,
              borderRadius: '50%',
              background: bg,
              boxShadow: ring,
              display: 'grid',
              placeItems: 'center',
              fontSize: emPe ? 26 : 34,
              lineHeight: 1,
              color: I3_COR.funda,
            }}
          >
            {n}
          </span>
        </button>,
      )
    }
  const L0 = pos(0, 0)
  const LB = pos(cols, rows)
  const ls = emPe ? 34 : 44
  const off = g.d / 2 + (emPe ? 2 : 6)
  const letras = [
    { txt: 'A', x: Math.round(L0.x - off - ls), y: Math.round(L0.y - ls / 2) },
    { txt: 'B', x: Math.round(LB.x + off), y: Math.round(LB.y - ls / 2) },
  ]
  if (emPe && config.stage !== 'objeto') {
    letras[0] = { txt: 'A', x: Math.round(L0.x - ls / 2), y: Math.round(L0.y + g.s / 2 + 2) }
    letras[1] = { txt: 'B', x: Math.round(LB.x - ls / 2), y: Math.round(LB.y - g.s / 2 - ls - 2) }
  }
  const malha = (
    <>
      {Array.from({ length: cols * rows }, (_, k) => {
        const i = k % cols
        const j = Math.floor(k / cols)
        return (
          <span
            key={`q${i}-${j}`}
            aria-hidden="true"
            style={{
              ...em(
                g.ox + i * g.step + pad,
                g.oy - (j + 1) * g.step + pad,
                g.step - 2 * pad,
                g.step - 2 * pad,
              ),
              boxSizing: 'border-box',
              borderRadius: emPe ? 10 : 14,
              background: '#cfe9d6',
              border: '3px solid #9cd1b5',
            }}
          />
        )
      })}
      <svg
        aria-hidden="true"
        width={g.W}
        height={g.H}
        viewBox={`0 0 ${g.W} ${g.H}`}
        style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 2 }}
      >
        <path
          d={ruas.join(' ')}
          stroke="#c9cfdb"
          strokeWidth={emPe ? 22 : 30}
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={ruas.join(' ')}
          stroke="#fff"
          strokeWidth="3"
          fill="none"
          strokeDasharray="8 9"
          opacity=".9"
        />
        {rota ? (
          <path
            d={rota}
            stroke={repetida ? '#cf3f36' : '#6d3bf5'}
            strokeWidth={emPe ? 12 : 16}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity=".9"
          />
        ) : null}
        {setas ? (
          <g className={cn(piscaSetas && 'fg-m3-pisca')}>
            <path
              d={setas}
              stroke="#e8a317"
              strokeWidth={emPe ? 6 : 8}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ) : null}
      </svg>
      {pontos}
      {letras.map((l) => (
        <span
          key={l.txt}
          aria-hidden="true"
          style={{
            ...em(l.x, l.y, ls, ls),
            ...I3_TEXTO,
            borderRadius: '50%',
            background: '#0f1a33',
            color: '#fff',
            fontSize: emPe ? 20 : 26,
            display: 'grid',
            placeItems: 'center',
            zIndex: 9,
            pointerEvents: 'none',
          }}
        >
          {l.txt}
        </span>
      ))}
      {rotSetas.map((o) => (
        <span
          key={`${o.x}-${o.y}`}
          aria-hidden="true"
          style={{
            ...em(o.x, o.y),
            ...I3_TEXTO,
            minWidth: emPe ? 28 : 36,
            height: emPe ? 28 : 36,
            padding: '0 6px',
            boxSizing: 'border-box',
            borderRadius: 10,
            background: '#fff3c4',
            boxShadow: '0 0 0 2px #e8a317',
            fontSize: emPe ? 18 : 24,
            lineHeight: `${emPe ? 28 : 36}px`,
            textAlign: 'center',
            color: '#7a5200',
            zIndex: 10,
            pointerEvents: 'none',
          }}
        >
          {o.txt}
        </span>
      ))}
    </>
  )

  // ── O álbum (objeto): em cima os que sobem primeiro, embaixo os que vão para a direita ──
  const album = (x: number, y: number, tw: number, th: number, gx: number, gy: number) => {
    const sobe = play.achados.filter((c) => c[0] === 'C')
    const vai = play.achados.filter((c) => c[0] === 'D')
    const colunas = Math.max(
      exploradorEsquinasConta(cols, rows - 1),
      exploradorEsquinasConta(cols - 1, rows),
    )
    const tp = emPe ? 10 : 20
    const tsx = (tw - 2 * tp) / cols
    const tsy = (th - 2 * tp) / rows
    const tpos = (i: number, j: number) => `${tp + i * tsx} ${th - tp - j * tsy}`
    let grade = ''
    for (let j = 0; j <= rows; j++) grade += `M${tp} ${th - tp - j * tsy} H ${tw - tp} `
    for (let i = 0; i <= cols; i++) grade += `M${tp + i * tsx} ${th - tp} V ${tp} `
    const pisca = marks.has('album')
    return Array.from({ length: 2 * colunas }, (_, k) => {
      const linha = Math.floor(k / colunas)
      const cod = (linha === 0 ? sobe : vai)[k % colunas]
      let d = ''
      if (cod) {
        let i = 0
        let j = 0
        d = `M${tpos(0, 0)}`
        for (const ch of cod) {
          if (ch === 'C') j++
          else i++
          d += ` L${tpos(i, j)}`
        }
      }
      const rep = Boolean(cod) && repetida === cod
      return (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: o lugar do álbum é a posição
          key={`alb${k}`}
          role="img"
          aria-label={cod ? `Caminho no álbum ${k + 1}` : `Lugar vazio ${k + 1} do álbum`}
          className={cn(rep && 'fg-wrong', !cod && pisca && 'fg-m3-pisca')}
          style={{
            ...em(x + (k % colunas) * gx, y + linha * gy, tw, th),
            boxSizing: 'border-box',
            borderRadius: emPe ? 14 : 20,
            background: cod ? '#fff' : '#f3f0fc',
            boxShadow: rep
              ? '0 0 0 4px #cf3f36'
              : cod
                ? '0 0 0 3px #c0b2ee'
                : 'inset 0 0 0 3px #d4caf3',
          }}
        >
          {cod ? (
            <svg
              width={tw}
              height={th}
              viewBox={`0 0 ${tw} ${th}`}
              aria-hidden="true"
              style={em(0, 0)}
            >
              <path
                d={grade}
                stroke="#c0b2ee"
                strokeWidth={emPe ? 3 : 4}
                fill="none"
                strokeLinecap="round"
              />
              <path
                d={d}
                stroke="#6d3bf5"
                strokeWidth={emPe ? 5 : 7}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <span
              aria-hidden="true"
              style={{
                ...I3_TEXTO,
                position: 'absolute',
                inset: 0,
                display: 'grid',
                placeItems: 'center',
                fontSize: emPe ? 30 : 46,
                color: '#c0b2ee',
              }}
            >
              ?
            </span>
          )}
        </span>
      )
    })
  }

  // ── Desenho: a pergunta e as cartas da esquina escolhida ──
  const opcoes = (() => {
    if (!sel || config.stage !== 'desenho') return null
    const [i, j] = sel
    const e = valor(i - 1, j)
    const b = valor(i, j - 1)
    if (e === undefined || b === undefined) return null
    const soma = e + b
    const rot = (i + j) % 3
    const op = [soma - 1, soma, soma + 1]
    return [...op.slice(rot), ...op.slice(0, rot)]
  })()
  const valorEscolhido = selB ? play.escolha : errada
  const cartas = (w: number, h: number, fonte: number, gap: number) =>
    opcoes ? (
      <I3Cartas
        options={opcoes}
        value={valorEscolhido}
        marks={errada !== null ? new Set([`carta-${errada}`]) : marks}
        disabled={disabled}
        label="Quantos caminhos chegam nesta esquina?"
        onPick={escolher}
        w={w}
        h={h}
        fonte={fonte}
        gap={gap}
      />
    ) : null
  const pergunta = opcoes
    ? 'Quantos caminhos chegam nesta esquina?'
    : 'Toque numa esquina sem número.'

  let lado: ReactNode = null
  if (config.stage === 'objeto') {
    lado = emPe ? (
      <>
        <I3Texto tamanho={19} style={em(4, 274)}>
          Álbum de caminhos: {play.achados.length}
        </I3Texto>
        <I3Botao
          branco
          label="Achei todos"
          onClick={acheiTodos}
          disabled={disabled}
          fonte={21}
          style={{ ...em(196, 258, 134, 58), padding: 0 }}
        >
          Achei todos
        </I3Botao>
        {album(0, 326, 102, 58, 114, 66)}
      </>
    ) : (
      <>
        <I3Texto tamanho={26} style={em(616, 38)}>
          Álbum de caminhos: {play.achados.length}
        </I3Texto>
        {album(616, 84, 170, 120, 182, 132)}
        <Regra x={616} y={358} emPe={false} />
        <I3Botao
          branco
          label="Achei todos"
          onClick={acheiTodos}
          disabled={disabled}
          fonte={26}
          style={em(962, 352, 186, 80)}
        >
          Achei todos
        </I3Botao>
        <I3Texto
          nunito
          tamanho={19}
          cor={I3_COR.cinza}
          style={{ ...em(616, 448, 520), fontWeight: 800, lineHeight: 1.25 }}
        >
          Toque nas esquinas, uma vizinha da outra. Toque na última para apagar.
        </I3Texto>
      </>
    )
  } else if (config.stage === 'desenho') {
    lado = emPe ? (
      <>
        <I3Texto
          nunito
          tamanho={18}
          style={{ ...em(0, 302, g.W), textAlign: 'center', lineHeight: 1.15 }}
        >
          {pergunta}
        </I3Texto>
        {opcoes ? (
          <div style={em(9, 350)}>{cartas(96, 76, 40, 12)}</div>
        ) : (
          <Regra x={50} y={344} emPe />
        )}
      </>
    ) : (
      <>
        <Regra x={666} y={28} emPe={false} />
        <I3Texto nunito tamanho={26} style={{ ...em(666, 128, 460), lineHeight: 1.25 }}>
          {pergunta}
        </I3Texto>
        <div style={em(666, 218)}>{cartas(136, 116, 56, 18)}</div>
      </>
    )
  } else {
    lado = emPe ? (
      <>
        <I3Texto
          nunito
          tamanho={18}
          style={{ ...em(0, 268, g.W), textAlign: 'center', lineHeight: 1.25 }}
        >
          Toque numa esquina: ela soma as duas que chegam nela.
        </I3Texto>
      </>
    ) : (
      <>
        <Regra x={756} y={38} emPe={false} />
        <I3Texto nunito tamanho={25} style={{ ...em(756, 148, 370), lineHeight: 1.25 }}>
          Toque numa esquina: ela soma as duas que chegam nela.
        </I3Texto>
      </>
    )
  }

  return (
    <div ref={medida} className="w-full">
      <I3Cena retrato={emPe}>
        <M3Quadro largura={g.W} altura={g.H}>
          {malha}
          {lado}
        </M3Quadro>
      </I3Cena>
    </div>
  )
}

/** O cartão: a malha de A até B, parada. */
export function figuraEsquinas(config: Config): ReactNode {
  if (!config.card) return null
  const { cols: nx, rows: ny } = config
  const desenho = (emPe: boolean) => {
    const st = emPe ? 62 : 88
    const ox = emPe ? 171 - (nx * st) / 2 : 552 - (nx * st) / 2
    const oy = emPe ? 214 : 238
    const rr = emPe ? 14 : 18
    const lf = emPe ? 16 : 22
    const quad: ReactNode[] = []
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++)
        quad.push(
          <rect
            key={`${i}-${j}`}
            x={ox + i * st + 9}
            y={oy - (j + 1) * st + 9}
            width={st - 18}
            height={st - 18}
            rx="8"
            fill="#cfe9d6"
            stroke="#9cd1b5"
            strokeWidth="2.5"
          />,
        )
    const d = [
      ...Array.from({ length: ny + 1 }, (_, j) => `M${ox} ${oy - j * st} H ${ox + nx * st}`),
      ...Array.from({ length: nx + 1 }, (_, i) => `M${ox + i * st} ${oy} V ${oy - ny * st}`),
    ].join(' ')
    const letra = (x: number, y: number, t: string) => (
      <g key={t}>
        <circle cx={x} cy={y} r={rr} fill="#0f1a33" />
        <text
          x={x}
          y={y + lf * 0.36}
          textAnchor="middle"
          style={{ fontFamily: I3_TEXTO.fontFamily, fontWeight: 800, fontSize: lf, fill: '#fff' }}
        >
          {t}
        </text>
      </g>
    )
    return (
      <>
        <I3FiguraTexto
          linhas={
            emPe
              ? ['Indo só para a direita e para cima,', 'quantos caminhos curtos levam de A até B?']
              : ['Indo só para a direita e para cima, quantos caminhos curtos levam de A até B?']
          }
          retrato={emPe}
        />
        {quad}
        <path
          d={d}
          stroke="#b9c1d0"
          strokeWidth={emPe ? 10 : 14}
          fill="none"
          strokeLinecap="round"
        />
        {letra(ox, oy, 'A')}
        {letra(ox + nx * st, oy - ny * st, 'B')}
        {emPe ? null : (
          <g transform="translate(860 120)">
            <rect width="190" height="74" rx="18" fill="#fff" stroke="#d4caf3" strokeWidth="3" />
            {(['R', 'U'] as const).map((k, i) => (
              <g key={k} transform={`translate(${22 + i * 74} 13) scale(2)`}>
                <path
                  d={ARROW[k]}
                  stroke="#0f9a55"
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            ))}
          </g>
        )}
      </>
    )
  }
  return (
    <I3Figura
      label={`Malha de ${nx} quarteirões para a direita e ${ny} para cima, de A até B. Indo só para a direita e para cima, quantos caminhos curtos levam de A até B?`}
      largo={desenho(false)}
      retrato={desenho(true)}
    />
  )
}
