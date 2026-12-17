'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  exploradorPracaAlbum,
  exploradorPracaEntradas,
  exploradorPracaNumeros,
  exploradorPracaPassa,
  exploradorPracaPontos,
  exploradorPracaRua,
  exploradorPracaValores,
  exploradorPracaVisivel,
} from '@sistemazero/core/activity-games/explorador/v3'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { em, I3_TEXTO, I3Botao, I3Cartas, I3Figura, I3Texto, useRetrato } from './i3-pecas'
import type { ExploradorGameProps } from './tipos'
import { V3_COR, V3Palco, V3Porque } from './v3-pecas'

/**
 * V10 · Caminhos que passam pela praça (protótipo `V10-Praca`). Objeto: a malha 2 × 2 da casa à
 * escola com a praça no meio; tocar nas ruas (ou nas esquinas) desenha o caminho, só para a
 * direita ou para cima; o caminho que chega à escola pela praça vai para o álbum 2 × 2 (linha =
 * como chegou, coluna = como saiu); o que não passa pela praça e o repetido ficam vermelhos e
 * somem; o 4º caminho (ou “Achei todos”) confere e o porquê sobe. Desenho: a malha 4 × 2, cada
 * esquina soma a de baixo e a da esquerda (as da borda já têm 1); com a escola, as cartas dos que
 * evitam a praça. Brinquedo do cartão: a malha 3 × 2 com “Só pela praça”.
 */

type Config = FaiscaGameConfigOf<'praca'>
type Ponto = readonly [number, number]

const PISCA = 'fg-m3-pisca'

function Casa() {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <path
        d="M3 11 L12 3 L21 11 V21 H3 Z"
        fill="#f368a6"
        stroke="#0f1a33"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect x="10" y="14" width="4" height="7" fill="#fff" stroke="#0f1a33" strokeWidth="1.5" />
    </svg>
  )
}
function Escola() {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <path d="M12 5 V1 H16" stroke="#0f1a33" strokeWidth="1.5" fill="none" />
      <path
        d="M2 11 L12 5 L22 11 Z"
        fill="#cf3f36"
        stroke="#0f1a33"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect x="4" y="11" width="16" height="10" fill="#ffc02e" stroke="#0f1a33" strokeWidth="2" />
      <rect x="10" y="14" width="4" height="7" fill="#fff" stroke="#0f1a33" strokeWidth="1.5" />
    </svg>
  )
}
function Arvore() {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <circle cx="12" cy="10" r="7" fill="#2e9d57" stroke="#1d6b3b" strokeWidth="2" />
      <rect x="10.5" y="15.5" width="3" height="6" rx="1" fill="#7a4f22" />
    </svg>
  )
}
/** “Sobe e depois vai” (C primeiro) ou “vai e depois sobe” (D primeiro). */
function Jeito({ sobe, s, cor }: Readonly<{ sobe: boolean; s: number; cor: string }>) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" style={{ flex: 'none' }}>
      <path
        d={sobe ? 'M5 21 V6 H19 M14 1.5 L19 6 L14 10.5' : 'M3 19 H18 V5 M13.5 9.5 L18 5 L22.5 9.5'}
        stroke={cor}
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** As medidas da malha por rodada e formato (as de `L()` no protótipo, no palco). */
type Geo = Readonly<{ step: number; ox: number; oy: number; s: number; ls: number; T: number }>
function geo(config: Config, emPe: boolean): Geo {
  if (config.stage === 'objeto')
    return emPe
      ? { step: 120, ox: 63, oy: 280, s: 60, ls: 30, T: 56 }
      : { step: 150, ox: 156, oy: 340, s: 72, ls: 48, T: 64 }
  if (config.stage === 'desenho')
    return emPe
      ? { step: 76, ox: 31, oy: 236, s: 56, ls: 30, T: 0 }
      : { step: 150, ox: 56, oy: 408, s: 72, ls: 48, T: 0 }
  return emPe
    ? { step: 96, ox: 39, oy: 246, s: 56, ls: 30, T: 0 }
    : { step: 160, ox: 86, oy: 418, s: 72, ls: 48, T: 0 }
}

export function PracaGame({
  config,
  play,
  disabled: travado,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'praca'>) {
  const [medida, emPe] = useRetrato()
  const [ruim, setRuim] = useState<Readonly<{ rota: string; cod: string }> | null>(null)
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
  const [px, py] = config.praca
  const conta = exploradorPracaNumeros(config)
  const album = exploradorPracaAlbum(config)
  const cheio = album.todos.every((rota) => play.achados.includes(rota))
  const filtro = config.stage === 'brinquedo' && play.filtro
  const valores = exploradorPracaValores(config, { valores: play.valores, filtro })
  const g = geo(config, emPe)
  const pos = (i: number, j: number) => ({ x: g.ox + i * g.step, y: g.oy - j * g.step })
  const igual = (a: Ponto, b: Ponto) => a[0] === b[0] && a[1] === b[1]

  // ── Objeto: desenhar caminhos rua por rua ──
  const rotaVista = ruim ? ruim.rota : play.rota
  const pontos = exploradorPracaPontos(rotaVista)
  const ponta = pontos[pontos.length - 1] ?? ([0, 0] as const)
  const ocupado = () => {
    if (cheio) {
      onSay(`Os ${conta.passam} já estão no álbum. Por que são ${conta.passam}? Escolha embaixo.`)
      return true
    }
    return ruim !== null
  }
  const chegou = (rota: string) => {
    const limpa = () => {
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setRuim(null), 1300)
    }
    if (!exploradorPracaPassa(config, rota)) {
      setRuim({ rota, cod: 'fora' })
      onPlay({ ...play, rota: '' })
      onSay('Esse caminho não passa pela praça.')
      limpa()
      return
    }
    if (play.achados.includes(rota)) {
      setRuim({ rota, cod: rota })
      onPlay({ ...play, rota: '' })
      onSay('Esse você já tem.')
      limpa()
      return
    }
    const achados = [...play.achados, rota]
    if (achados.length >= conta.passam) {
      decidir({ ...play, rota: '', achados })
      return
    }
    onPlay({ ...play, rota: '', achados })
    onSay(`No álbum! Já são ${achados.length}. Ache outro.`)
  }
  const andar = (b: Ponto) => {
    const dir = b[0] === ponta[0] + 1 && b[1] === ponta[1]
    const cima = b[0] === ponta[0] && b[1] === ponta[1] + 1
    if (!dir && !cima) {
      if (
        (b[0] === ponta[0] - 1 && b[1] === ponta[1]) ||
        (b[0] === ponta[0] && b[1] === ponta[1] - 1)
      )
        onSay('Só vale ir para a direita ou para cima.')
      else onSay('Continue da ponta do caminho, uma rua de cada vez.')
      return
    }
    const nova = `${play.rota}${cima ? 'C' : 'D'}`
    if (b[0] === cols && b[1] === rows) {
      chegou(nova)
      return
    }
    onPlay({ ...play, rota: nova })
  }
  const voltar = () => onPlay({ ...play, rota: play.rota.slice(0, -1) })
  const tocarEsquinaR1 = (b: Ponto) => {
    if (ocupado()) return
    if (igual(ponta, b)) {
      if (play.rota) voltar()
      else onSay('O caminho começa na casa. Toque numa rua.')
      return
    }
    andar(b)
  }
  const tocarRua = (a: Ponto, b: Ponto) => {
    if (ocupado()) return
    if (igual(ponta, a)) {
      andar(b)
      return
    }
    const antes = pontos[pontos.length - 2]
    if (igual(ponta, b) && antes && igual(antes, a)) {
      voltar()
      return
    }
    if (igual(ponta, b)) onSay('Só vale ir para a direita ou para cima.')
    else onSay('Continue da ponta do caminho.')
  }
  const acheiTodos = () => decidir({ ...play, acheiTodos: play.acheiTodos + 1 })

  // ── Desenho e brinquedo: somar pelas esquinas ──
  const tocarSoma = (i: number, j: number) => {
    const v = valores.get(`${i},${j}`)
    if (v !== undefined) {
      onSay(
        i === 0 && j === 0
          ? 'Aqui é a casa, onde tudo começa.'
          : `Nesta esquina chegam ${v} caminhos.`,
      )
      return
    }
    const entradas = exploradorPracaEntradas(config, filtro, i, j)
    const falta = entradas
      .filter(([a, b]) => !valores.has(`${a},${b}`))
      .map(([a, b]) => `${a},${b}`)
    if (falta.length) {
      setFaltam(falta)
      onSay('Primeiro as esquinas de baixo e da esquerda.')
      return
    }
    setFaltam([])
    const partes = entradas.map(([a, b]) => valores.get(`${a},${b}`) ?? 0)
    const soma = partes.reduce((x, y) => x + y, 0)
    onPlay({ ...play, valores: [...play.valores, [i, j, soma]] })
    const fim = i === cols && j === rows
    if (!fim) {
      onSay(
        partes.length === 2
          ? `${partes[0]} mais ${partes[1]}: ${soma}.`
          : `Só chega por um lado: ${soma}.`,
      )
      return
    }
    if (config.stage === 'desenho') {
      onSay(
        `Na escola, ${soma}! Até a praça chegam ${conta.chegar}; da praça à escola, ${conta.sair}. Quantos evitam a praça?`,
      )
      return
    }
    onSay(
      filtro
        ? `Pela praça, ${soma} caminhos!${toy ? ' Volte ao cartão e escolha.' : ''}`
        : `${soma} são todos os caminhos. Toque em Só pela praça.`,
    )
  }
  const alternar = () => {
    const f = !play.filtro
    setFaltam([])
    onPlay({ ...play, filtro: f, valores: [] })
    onSay(f ? 'Só as ruas que passam pela praça. Toque nas esquinas.' : 'Todas as ruas de volta.')
  }
  const escolher = (n: number) => decidir({ ...play, escolha: n })

  // ── O desenho da malha ──
  const W = emPe ? 366 : 1152
  const seg = (a: Ponto, b: Ponto) => {
    const p = pos(a[0], a[1])
    const q = pos(b[0], b[1])
    return `M${p.x} ${p.y} L${q.x} ${q.y}`
  }
  const todas: [Ponto, Ponto][] = []
  for (let i = 0; i <= cols; i++)
    for (let j = 0; j <= rows; j++) {
      if (i < cols)
        todas.push([
          [i, j],
          [i + 1, j],
        ])
      if (j < rows)
        todas.push([
          [i, j],
          [i, j + 1],
        ])
    }
  const ruas = todas
    .filter(([a, b]) => exploradorPracaRua(config, filtro, a, b))
    .map(([a, b]) => seg(a, b))
    .join(' ')
  const ruasDe = (a0: number, b0: number, a1: number, b1: number) => {
    const out: string[] = []
    for (let i = a0; i <= a1; i++)
      for (let j = b0; j <= b1; j++) {
        if (i < a1) out.push(seg([i, j], [i + 1, j]))
        if (j < b1) out.push(seg([i, j], [i, j + 1]))
      }
    return out.join(' ')
  }
  const escolaValor = valores.get(`${cols},${rows}`)
  const verJeitos =
    (config.stage === 'objeto' && cheio) ||
    (config.stage === 'desenho' && escolaValor !== undefined)
  const piscaJeitos = config.stage === 'desenho' && marks.has('passa')
  const rotaD =
    config.stage === 'objeto' && rotaVista.length
      ? pontos
          .map(([i, j], k) => {
            const p = pos(i, j)
            return `${k ? 'L' : 'M'}${p.x} ${p.y}`
          })
          .join(' ')
      : ''
  const sw = emPe ? 20 : 30
  const ic = emPe ? 34 : 46
  const malha = (
    <>
      <svg
        aria-hidden="true"
        width={W}
        height={552}
        viewBox={`0 0 ${W} 552`}
        style={{ ...em(0, 0), pointerEvents: 'none', zIndex: 2 }}
      >
        <path d={ruas} stroke="#c9cfdb" strokeWidth={sw} fill="none" strokeLinecap="round" />
        <path
          d={ruas}
          stroke="#fff"
          strokeWidth="3"
          fill="none"
          strokeDasharray="8 9"
          opacity=".9"
        />
        {verJeitos ? (
          <g className={cn(piscaJeitos && PISCA)}>
            <path
              d={ruasDe(0, 0, px, py)}
              stroke="#6d3bf5"
              strokeWidth={emPe ? 10 : 13}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity=".75"
            />
            <path
              d={ruasDe(px, py, cols, rows)}
              stroke={V3_COR.laranja}
              strokeWidth={emPe ? 10 : 13}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity=".85"
            />
          </g>
        ) : null}
        {rotaD ? (
          <path
            d={rotaD}
            stroke={ruim ? '#cf3f36' : '#6d3bf5'}
            strokeWidth={emPe ? 12 : 18}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity=".9"
          />
        ) : null}
      </svg>
      {config.stage === 'objeto'
        ? todas.map(([a, b]) => {
            const p = pos(a[0], a[1])
            const hor = b[0] > a[0]
            return (
              <button
                key={`r${a[0]},${a[1]}-${b[0]},${b[1]}`}
                type="button"
                aria-label={hor ? 'Rua para a direita' : 'Rua para cima'}
                data-rua={`${a[0]},${a[1]}-${b[0]},${b[1]}`}
                disabled={disabled}
                onClick={() => tocarRua(a, b)}
                className="border-0 bg-transparent p-0"
                style={{
                  ...(hor
                    ? em(p.x + g.s / 2, p.y - g.T / 2, g.step - g.s, g.T)
                    : em(p.x - g.T / 2, p.y - g.step + g.s / 2, g.T, g.step - g.s)),
                  borderRadius: 14,
                  cursor: disabled ? 'default' : 'pointer',
                  zIndex: 6,
                }}
              />
            )
          })
        : null}
      {(() => {
        const out: ReactNode[] = []
        for (let j = rows; j >= 0; j--)
          for (let i = 0; i <= cols; i++) {
            if (!exploradorPracaVisivel(config, filtro, [i, j])) continue
            const p = pos(i, j)
            const praca = i === px && j === py
            const casa = i === 0 && j === 0
            const escola = i === cols && j === rows
            let bg = praca ? '#d5f2e1' : '#fff'
            let ring = praca
              ? '0 0 0 4px #0f9a55, 0 5px 0 4px #0a6e3c'
              : '0 0 0 3px #b9c1d0, 0 5px 0 3px #9aa6ba'
            let n = ''
            let pisca = false
            if (config.stage === 'objeto') {
              const na = pontos.findIndex(([a, b]) => a === i && b === j)
              if (na >= 0 && rotaVista.length) {
                bg = ruim ? '#fde8e6' : '#e6e0f8'
                ring =
                  na === pontos.length - 1
                    ? '0 0 0 5px #ffc02e, 0 6px 0 5px #b98100'
                    : '0 0 0 4px #6d3bf5, 0 5px 0 4px #4b22c9'
              }
            } else {
              const v = valores.get(`${i},${j}`)
              n = v === undefined ? '' : String(v)
              if (v !== undefined && !praca) bg = i === 0 || j === 0 ? '#f3f0fc' : '#e6e0f8'
              pisca = faltam.includes(`${i},${j}`) || (escola && marks.has('escola'))
            }
            const nome = casa ? 'Casa' : escola ? 'Escola' : praca ? 'Praça' : 'Esquina'
            const icone =
              config.stage === 'objeto' && casa ? (
                <Casa />
              ) : config.stage === 'objeto' && escola ? (
                <Escola />
              ) : praca && n === '' ? (
                <Arvore />
              ) : null
            out.push(
              <button
                key={`${i},${j}`}
                type="button"
                data-esquina={`${i},${j}`}
                aria-label={`${nome}${n ? `, ${n} caminhos` : ''}`}
                disabled={disabled}
                onClick={() =>
                  config.stage === 'objeto' ? tocarEsquinaR1([i, j]) : tocarSoma(i, j)
                }
                className={cn('grid place-items-center border-0 p-0', pisca && PISCA)}
                style={{
                  ...em(p.x - g.s / 2, p.y - g.s / 2, g.s, g.s),
                  ...I3_TEXTO,
                  borderRadius: '50%',
                  background: bg,
                  boxShadow: ring,
                  fontSize: emPe ? 24 : 34,
                  lineHeight: 1,
                  color: V3_COR.funda,
                  cursor: disabled ? 'default' : 'pointer',
                  zIndex: 8,
                }}
              >
                {icone ? (
                  <span aria-hidden="true" style={{ width: ic, height: ic, display: 'block' }}>
                    {icone}
                  </span>
                ) : (
                  n
                )}
              </button>,
            )
          }
        return out
      })()}
      {config.stage !== 'objeto'
        ? [
            { key: 'casa', p: pos(0, 0), casa: true },
            { key: 'escola', p: pos(cols, rows), casa: false },
          ].map(({ key, p, casa }) => (
            <span
              key={key}
              aria-hidden="true"
              style={{
                ...em(
                  p.x - g.ls / 2,
                  casa ? p.y + g.s / 2 - 8 : p.y - g.s / 2 - g.ls + 8,
                  g.ls,
                  g.ls,
                ),
                boxSizing: 'border-box',
                padding: 3,
                borderRadius: 10,
                background: '#fff',
                boxShadow: '0 0 0 2px #0f1a33',
                zIndex: 9,
                pointerEvents: 'none',
              }}
            >
              {casa ? <Casa /> : <Escola />}
            </span>
          ))
        : null}
    </>
  )

  // ── O álbum (objeto): linha = como chegou à praça; coluna = como saiu ──
  const albumR1 = () => {
    const A = emPe
      ? { x: 88, y: 346, w: 130, h: 90, gx: 138, gy: 98, lx: 8, lw: 76, hy: 316, fs: 15, isz: 22 }
      : {
          x: 666,
          y: 56,
          w: 220,
          h: 140,
          gx: 230,
          gy: 150,
          lx: 542,
          lw: 118,
          hy: 12,
          fs: 22,
          isz: 34,
        }
    const tp = emPe ? 14 : 20
    const tsx = (A.w - 2 * tp) / cols
    const tsy = (A.h - 2 * tp) / rows
    const tpos = (i: number, j: number) => `${tp + i * tsx} ${A.h - tp - j * tsy}`
    let grade = ''
    for (let j = 0; j <= rows; j++) grade += `M${tp} ${A.h - tp - j * tsy} H ${A.w - tp} `
    for (let i = 0; i <= cols; i++) grade += `M${tp + i * tsx} ${A.h - tp} V ${tp} `
    const pisca = marks.has('album')
    const texto = (t: string) => (
      <I3Texto nunito tamanho={A.fs}>
        {t}
      </I3Texto>
    )
    const out: ReactNode[] = []
    album.sair.forEach((sai, col) => {
      out.push(
        <div
          key={`h${sai}`}
          aria-hidden="true"
          style={{
            ...em(A.x + col * A.gx, A.hy, A.w, A.isz + 6),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          {texto('sai')}
          <Jeito sobe={sai[0] === 'C'} s={A.isz} cor={V3_COR.ouroEscuro} />
        </div>,
      )
    })
    album.chegar.forEach((chega, lin) => {
      out.push(
        <div
          key={`l${chega}`}
          aria-hidden="true"
          style={{
            ...em(A.lx, A.y + lin * A.gy, A.lw, A.h),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
          }}
        >
          {texto('chega')}
          <Jeito sobe={chega[0] === 'C'} s={A.isz} cor="#6d3bf5" />
        </div>,
      )
      album.sair.forEach((sai, col) => {
        const cod = `${chega}${sai}`
        const tem = play.achados.includes(cod)
        const rep = tem && ruim?.cod === cod
        let d = ''
        if (tem) {
          d = exploradorPracaPontos(cod)
            .map(([i, j], k) => `${k ? 'L' : 'M'}${tpos(i, j)}`)
            .join(' ')
        }
        const [cx, cy] = tpos(px, py).split(' ').map(Number)
        out.push(
          <span
            key={cod}
            role="img"
            aria-label={tem ? 'Caminho no álbum' : 'Lugar vazio do álbum'}
            className={cn(rep && 'fg-wrong', !tem && pisca && PISCA)}
            style={{
              ...em(A.x + col * A.gx, A.y + lin * A.gy, A.w, A.h),
              boxSizing: 'border-box',
              borderRadius: emPe ? 14 : 20,
              background: tem ? '#fff' : '#f3f0fc',
              boxShadow: rep
                ? '0 0 0 4px #cf3f36'
                : tem
                  ? `0 0 0 3px ${V3_COR.linha}`
                  : `inset 0 0 0 3px ${V3_COR.lilasClaro}`,
            }}
          >
            {tem ? (
              <svg
                width={A.w}
                height={A.h}
                viewBox={`0 0 ${A.w} ${A.h}`}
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
                <circle cx={cx} cy={cy} r={emPe ? 6 : 8} fill="#0f9a55" />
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
                  fontSize: emPe ? 34 : 46,
                  color: '#c0b2ee',
                }}
              >
                ?
              </span>
            )}
          </span>,
        )
      })
    })
    return out
  }

  let lado: ReactNode = null
  if (config.stage === 'objeto') {
    const painel = (
      <V3Porque
        porque={config.porque}
        escolha={play.porque}
        marks={marks}
        emPe={emPe}
        disabled={disabled}
        onEscolher={(i) => decidir({ ...play, porque: i })}
      />
    )
    lado = (
      <>
        {albumR1()}
        <I3Botao
          branco
          label="Achei todos"
          onClick={acheiTodos}
          disabled={disabled}
          fonte={emPe ? 16 : 26}
          style={emPe ? { ...em(4, 314, 80, 56), padding: 0 } : em(666, 360, 220, 76)}
        >
          Achei todos
        </I3Botao>
        {painel}
      </>
    )
  } else if (config.stage === 'desenho') {
    const ins =
      escolaValor === undefined
        ? 'Toque numa esquina: ela soma a de baixo e a da esquerda.'
        : `Na escola chegam ${escolaValor} caminhos.`
    const perg =
      escolaValor === undefined
        ? ''
        : `Até a praça chegam ${conta.chegar}. Da praça até a escola há ${conta.sair} jeitos. Quantos caminhos evitam a praça?`
    lado = (
      <>
        <I3Texto
          nunito
          tamanho={emPe ? 16 : 24}
          style={{ ...(emPe ? em(8, 8, 290) : em(716, 28, 420)), lineHeight: 1.25 }}
        >
          {ins}
        </I3Texto>
        {perg ? (
          <I3Texto
            nunito
            tamanho={emPe ? 18 : 24}
            style={{
              ...(emPe ? { ...em(8, 300, 350), textAlign: 'center' as const } : em(716, 120, 420)),
              lineHeight: 1.25,
            }}
          >
            {perg}
          </I3Texto>
        ) : null}
        {escolaValor !== undefined && config.cartas ? (
          <div style={{ ...(emPe ? em(8, 382) : em(716, 238)), zIndex: 30 }}>
            <I3Cartas
              options={config.cartas}
              value={play.escolha}
              marks={marks}
              disabled={disabled}
              label="Quantos caminhos evitam a praça?"
              onPick={escolher}
              w={emPe ? 80 : 96}
              h={emPe ? 76 : 100}
              fonte={emPe ? 36 : 46}
              gap={emPe ? 10 : 12}
            />
          </div>
        ) : null}
      </>
    )
  } else {
    lado = (
      <>
        <I3Botao
          branco={play.filtro}
          label={play.filtro ? 'Mostrar todas as ruas' : 'Só pela praça'}
          onClick={alternar}
          disabled={disabled}
          fonte={emPe ? 22 : 30}
          style={emPe ? em(8, 316, 350, 60) : em(676, 48, 440, 90)}
        >
          {play.filtro ? 'Mostrar todas as ruas' : 'Só pela praça'}
        </I3Botao>
        <I3Texto
          nunito
          tamanho={emPe ? 17 : 26}
          style={{
            ...(emPe ? { ...em(8, 390, 350), textAlign: 'center' as const } : em(676, 174, 440)),
            lineHeight: 1.25,
          }}
        >
          Cada esquina soma as que chegam nela. Vá até a escola.
        </I3Texto>
      </>
    )
  }

  return (
    <V3Palco medida={medida} emPe={emPe} fundo="#f3f0fc">
      {malha}
      {lado}
    </V3Palco>
  )
}

/** O cartão: a malha com a praça e as esquinas vazias. */
export function figuraPraca(config: Config): ReactNode {
  if (!config.card) return null
  const { cols: nx, rows: ny } = config
  const [px, py] = config.praca
  const desenho = (cel: boolean) => {
    const [st, ox, oy, r, ic, sw] = cel
      ? ([56, 171 - (nx * 56) / 2, 222, 14, 26, 9] as const)
      : ([70, 552 - (nx * 70) / 2, 242, 17, 34, 12] as const)
    const d = [
      ...Array.from({ length: ny + 1 }, (_, j) => `M${ox} ${oy - j * st} H ${ox + nx * st}`),
      ...Array.from({ length: nx + 1 }, (_, i) => `M${ox + i * st} ${oy} V ${oy - ny * st}`),
    ].join(' ')
    const pts: ReactNode[] = []
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= ny; j++) {
        const x = ox + i * st
        const y = oy - j * st
        pts.push(
          i === px && j === py ? (
            <g key={`${i},${j}`}>
              <circle cx={x} cy={y} r={r + 3} fill="#d5f2e1" stroke="#0f9a55" strokeWidth="3" />
              <svg x={x - ic / 2} y={y - ic / 2} width={ic} height={ic} viewBox="0 0 24 24">
                <circle cx="12" cy="10" r="7" fill="#2e9d57" stroke="#1d6b3b" strokeWidth="2" />
                <rect x="10.5" y="15.5" width="3" height="6" rx="1" fill="#7a4f22" />
              </svg>
            </g>
          ) : (
            <circle
              key={`${i},${j}`}
              cx={x}
              cy={y}
              r={r}
              fill="#fff"
              stroke="#b9c1d0"
              strokeWidth="3"
            />
          ),
        )
      }
    const linhas = cel
      ? [
          `Na malha ${nx} por ${ny}, só para a direita ou`,
          'para cima, quantos caminhos da casa à',
          'escola passam pela praça?',
        ]
      : [
          `Na malha ${nx} por ${ny}, só para a direita ou para cima, quantos caminhos`,
          'da casa à escola passam pela praça?',
        ]
    return (
      <>
        {linhas.map((l, i) => (
          <text
            key={l}
            x={cel ? 171 : 552}
            y={cel ? 20 + i * 19 : 36 + i * 34}
            textAnchor="middle"
            style={{
              fontFamily: 'var(--font-nunito, Nunito), sans-serif',
              fontWeight: 900,
              fontSize: cel ? 15 : 26,
              fill: i === linhas.length - 1 ? '#3a1a9e' : '#0f1a33',
            }}
          >
            {l}
          </text>
        ))}
        <path d={d} stroke="#c9cfdb" strokeWidth={sw} fill="none" strokeLinecap="round" />
        {pts}
        <svg x={ox - r - ic - 4} y={oy - ic / 2} width={ic} height={ic} viewBox="0 0 24 24">
          <Casa />
        </svg>
        <svg
          x={ox + nx * st + r + 4}
          y={oy - ny * st - ic / 2}
          width={ic}
          height={ic}
          viewBox="0 0 24 24"
        >
          <Escola />
        </svg>
      </>
    )
  }
  return (
    <I3Figura
      label={`Malha de ${nx} quarteirões para a direita e ${ny} para cima, da casa à escola, com a praça na esquina ${px} para a direita e ${py} para cima. Na malha ${nx} por ${ny}, só para a direita ou para cima, quantos caminhos da casa à escola passam pela praça?`}
      largo={desenho(false)}
      retrato={desenho(true)}
    />
  )
}
