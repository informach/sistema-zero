'use client'

import { vistasCamada } from '@sistemazero/core/activity-games/explorador/x1'
import { type ReactNode, useEffect, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { BALOO, em, Quadro, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { CartasX1, entraDepois, Rotulo, X1_COR } from './x1-comum'

/**
 * Aula 3 · As vistas do bloco (protótipo `E03-Vistas`). À esquerda, o painel com o desenho; à
 * direita, os botões de vista e as cartas. Momento 1: o bloco em perspectiva e as vistas de cima,
 * de frente e do lado; “uma camada?” e depois (`etapa-2`) “o bloco todo?”. Momento 2: as colunas
 * na mesa, de cima e de frente; de frente, tocar numa coluna conta os cubinhos dela. O erro troca
 * a vista (marcas `vista-*`) e mostra o porquê: a camada contada de 1 em 1 (`contar`), as camadas
 * separadas, as duas camadas de frente, a coluna mais alta (`coluna-k`), os cubinhos que faltam
 * (`fantasmas`). A vista escolhida é exploração: fica na tela, não na jogada.
 */

const TOPO = '#ffd666'
const FRENTE = '#7fb0ff'
const LADO = '#f8b4cf'
const MADEIRA = '#a8743f'
/** O painel do desenho (coordenadas do quadro). */
const PX = 20
const PY = 16
const PW = 660
const PH = 520
const G = 80
/** Momento 2: o cubinho de frente, a distância entre as colunas e a mesa. */
const H = 64
const STEP = H + 34
const MESA = 492
const CG = 90

type Vista = 'bloco' | 'camadas' | 'cima' | 'frente' | 'frente2' | 'lado' | 'colunas'
type Cubo = readonly [number, number, number]

const NOME_VISTA: Readonly<Record<Vista, string>> = {
  bloco: 'o bloco',
  camadas: 'as camadas',
  cima: 'de cima',
  frente: 'de frente',
  frente2: 'de frente',
  lado: 'do lado',
  colunas: 'as colunas',
}
const PALAVRAS_F = ['zero', 'uma', 'duas', 'três', 'quatro']

/**
 * Cubos (x, y, z) em perspectiva isométrica, como no protótipo: x anda para a direita e para
 * baixo (a frente é a face y+1), y para a esquerda e para baixo. `lift(z)` levanta a camada z.
 */
function iso(
  cubos: readonly Cubo[],
  a: number,
  ox: number,
  oy: number,
  lift?: (z: number) => number,
) {
  const c = a * 0.866
  const sv = a * 0.5
  const ocupado = new Set(cubos.map((cubo) => cubo.join(',')))
  const ordem = [...cubos].sort((p, q) => p[2] - q[2] || p[0] + p[1] - (q[0] + q[1]))
  const faces: { key: string; points: string; fill: string }[] = []
  for (const [x, y, z] of ordem) {
    const dz = lift ? lift(z) : 0
    const P = (px: number, py: number, pz: number) =>
      `${(ox + (px - py) * c).toFixed(1)},${(oy + (px + py) * sv - pz * a - dz).toFixed(1)}`
    const igual = (qx: number, qy: number, qz: number) =>
      ocupado.has(`${qx},${qy},${qz}`) && (!lift || lift(qz) === dz)
    if (!igual(x, y, z + 1))
      faces.push({
        key: `t${x}-${y}-${z}`,
        points: `${P(x, y, z + 1)} ${P(x + 1, y, z + 1)} ${P(x + 1, y + 1, z + 1)} ${P(x, y + 1, z + 1)}`,
        fill: TOPO,
      })
    if (!igual(x, y + 1, z))
      faces.push({
        key: `f${x}-${y}-${z}`,
        points: `${P(x, y + 1, z)} ${P(x + 1, y + 1, z)} ${P(x + 1, y + 1, z + 1)} ${P(x, y + 1, z + 1)}`,
        fill: FRENTE,
      })
    if (!igual(x + 1, y, z))
      faces.push({
        key: `l${x}-${y}-${z}`,
        points: `${P(x + 1, y, z)} ${P(x + 1, y + 1, z)} ${P(x + 1, y + 1, z + 1)} ${P(x + 1, y, z + 1)}`,
        fill: LADO,
      })
  }
  return faces.map((f) => (
    <polygon
      key={f.key}
      points={f.points}
      fill={f.fill}
      stroke={X1_COR.tinta}
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
  ))
}

/** Uma grade de quadrados (a vista de cima, de frente ou do lado). */
function Grade({
  cols,
  rows,
  cor,
  corLinha,
  left,
  top,
}: Readonly<{
  cols: number
  rows: number
  cor: string
  corLinha?: (j: number) => string
  left: number
  top: number
}>) {
  return (
    <svg
      aria-hidden="true"
      className="fg-pop"
      width={cols * G + 6}
      height={rows * G + 6}
      style={em(left - 3, top - 3)}
    >
      {Array.from({ length: rows * cols }, (_, k) => {
        const i = k % cols
        const j = Math.floor(k / cols)
        return (
          <rect
            // biome-ignore lint/suspicious/noArrayIndexKey: as casas da grade, fixas
            key={k}
            x={i * G + 3}
            y={j * G + 3}
            width={G}
            height={G}
            fill={corLinha ? corLinha(j) : cor}
            stroke={X1_COR.tinta}
            strokeWidth="3"
          />
        )
      })}
    </svg>
  )
}

function Desenho({
  left,
  top,
  width,
  height,
  children,
}: Readonly<{ left: number; top: number; width: number; height: number; children: ReactNode }>) {
  return (
    <svg
      aria-hidden="true"
      className="fg-pop"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={em(left, top)}
    >
      {children}
    </svg>
  )
}

/** Um número redondo sobre um cubinho (contar de 1 em 1). */
function Numero({
  x,
  y,
  n,
  cor,
  atraso,
}: Readonly<{ x: number; y: number; n: number; cor: string; atraso: number }>) {
  return (
    <span
      aria-hidden="true"
      style={{
        ...em(x - 22, y - 22, 44, 44),
        ...BALOO,
        ...entraDepois(atraso),
        borderRadius: '50%',
        background: '#fff',
        boxShadow: `0 0 0 3px ${cor}`,
        color: X1_COR.tinta,
        textAlign: 'center',
        fontSize: 26,
        lineHeight: '44px',
        zIndex: 8,
      }}
    >
      {n}
    </span>
  )
}
/** O selo do total de uma coluna ou de uma camada. */
function Selo({
  x,
  y,
  texto,
  fundo,
  cor,
  atraso = 0,
}: Readonly<{ x: number; y: number; texto: string; fundo: string; cor: string; atraso?: number }>) {
  return (
    <span
      aria-hidden="true"
      style={{
        ...em(x - 32, y, 64, 48),
        ...BALOO,
        ...entraDepois(atraso),
        borderRadius: 14,
        background: fundo,
        color: cor,
        textAlign: 'center',
        fontSize: 32,
        lineHeight: '48px',
        zIndex: 8,
      }}
    >
      {texto}
    </span>
  )
}

/** A vista que a conferência pediu (o porquê no material). */
function vistaDasMarcas(marks: ReadonlySet<string>): Vista | null {
  if (marks.has('vista-cima')) return 'cima'
  if (marks.has('vista-camadas')) return 'camadas'
  if (marks.has('vista-frente2')) return 'frente2'
  if (marks.has('vista-frente')) return 'frente'
  return null
}

export function VistasGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_vistas'>) {
  const decide = onDecide ?? onPlay
  const [ref, retrato] = useRetrato()
  const parado = disabled || mode === 'still'
  const m1 = config.momento === 1
  const [c, l, a] = config.bloco ?? [5, 2, 2]
  const colunas = config.colunas ?? []
  const camada = vistasCamada(config)
  const etapa2 = m1 && (marks.has('etapa-2') || play.resposta !== null || play.camada === camada)
  const certo = m1 ? camada * a : colunas.reduce((x, y) => x + y, 0)
  const passou = disabled && play.resposta === certo

  const [vista, setVista] = useState<Vista>(m1 ? 'bloco' : 'colunas')
  const [contadas, setContadas] = useState<readonly number[]>([])
  // Cada conferência que pede uma vista a mostra (mesmo que a criança tenha trocado depois).
  const chave = [...marks].join(' ')
  useEffect(() => {
    const pedida = vistaDasMarcas(new Set(chave.split(' ')))
    if (pedida) setVista(pedida)
  }, [chave])
  useEffect(() => {
    if (passou) setVista(m1 ? 'camadas' : 'frente')
  }, [passou, m1])
  const contar = marks.has('contar') && vista === 'cima'

  const FALA: Partial<Record<Vista, string>> = m1
    ? {
        bloco: 'O bloco inteiro.',
        cima: `De cima: ${c} por ${l}.`,
        frente: `De frente: ${c} por ${a}.`,
        lado: `Do lado: ${l} por ${a}.`,
      }
    : {
        colunas: `As ${PALAVRAS_F[colunas.length] ?? colunas.length} colunas.`,
        cima: 'De cima: só o topo de cada coluna.',
        frente: 'De frente: toque numa coluna para contar.',
      }
  function ver(v: Vista) {
    if (parado) return
    setVista(v)
    const fala = FALA[v]
    if (fala) onSay(fala)
  }
  function tocaColuna(k: number) {
    if (parado) return
    setContadas((antes) => (antes.includes(k) ? antes : [...antes, k]))
    onSay(`Essa coluna tem ${colunas[k]} cubinhos.`)
  }

  const botoes: readonly (readonly [Vista, string, string])[] = m1
    ? [
        ['bloco', 'o bloco', '#ffffff'],
        ['cima', 'de cima', TOPO],
        ['frente', 'de frente', FRENTE],
        ['lado', 'do lado', LADO],
      ]
    : [
        ['colunas', 'as colunas', '#ffffff'],
        ['cima', 'de cima', TOPO],
        ['frente', 'de frente', FRENTE],
      ]

  // ── o desenho do momento 1 ──
  const gradeX = (cols: number) => PX + (PW - cols * G) / 2
  const gradeY = (rows: number) => PY + (PH - rows * G) / 2 + 10
  const bloco: Cubo[] = []
  for (let z = 0; z < a; z++)
    for (let y = 0; y < l; y++) for (let x = 0; x < c; x++) bloco.push([x, y, z])
  // ── o desenho do momento 2 ──
  const alta = Math.max(1, ...colunas)
  const n = colunas.length
  const FX = PX + (PW - (n - 1) * STEP - H) / 2
  const colunasIso: Cubo[] = colunas.flatMap((h, k) =>
    Array.from({ length: h }, (_, z) => [2 * k, 4 - 2 * k, z] as const),
  )
  const cimaX = PX + (PW - n * CG - (n - 1) * 40) / 2
  const cimaY = PY + (PH - CG) / 2
  const contadasAgora = passou ? colunas.map((_, k) => k) : contadas

  let desenho: ReactNode = null
  if (m1 && vista === 'bloco')
    desenho = (
      <Desenho left={120} top={92} width={460} height={400}>
        {iso(bloco, 66, 144, 152)}
      </Desenho>
    )
  else if (m1 && vista === 'camadas')
    desenho = (
      <Desenho left={120} top={46} width={460} height={490}>
        {iso(bloco, 66, 144, 242, (z) => 90 * z)}
      </Desenho>
    )
  else if (m1 && vista === 'cima')
    desenho = <Grade cols={c} rows={l} cor={TOPO} left={gradeX(c)} top={gradeY(l)} />
  else if (m1 && (vista === 'frente' || vista === 'frente2'))
    desenho = (
      <>
        <Grade
          cols={c}
          rows={a}
          cor={FRENTE}
          corLinha={vista === 'frente2' ? (j) => (j === 0 ? X1_COR.amarelo : FRENTE) : undefined}
          left={gradeX(c)}
          top={gradeY(a)}
        />
        {vista === 'frente2'
          ? Array.from({ length: a }, (_, j) => (
              <Rotulo
                // biome-ignore lint/suspicious/noArrayIndexKey: uma etiqueta por camada
                key={j}
                left={gradeX(c) - 150}
                top={gradeY(a) + j * G + 22}
                width={132}
                tamanho={26}
                cor={j === 0 ? X1_COR.amareloEscuro : X1_COR.azulEscuro}
                alinhar="right"
              >
                camada {a - j}
              </Rotulo>
            ))
          : null}
      </>
    )
  else if (m1 && vista === 'lado')
    desenho = <Grade cols={l} rows={a} cor={LADO} left={gradeX(l)} top={gradeY(a)} />
  else if (!m1 && vista === 'colunas')
    desenho = (
      <Desenho left={110} top={92} width={480} height={400}>
        {iso(colunasIso, 50, 238, 220)}
        <path d="M18 374 H462" stroke={MADEIRA} strokeWidth="8" strokeLinecap="round" />
      </Desenho>
    )
  else if (!m1 && vista === 'cima')
    desenho = (
      <Desenho left={cimaX - 3} top={cimaY - 3} width={n * CG + (n - 1) * 40 + 6} height={CG + 6}>
        {colunas.map((_, k) => (
          <rect
            // biome-ignore lint/suspicious/noArrayIndexKey: uma coluna por posição
            key={k}
            x={3 + k * (CG + 40)}
            y={3}
            width={CG}
            height={CG}
            fill={TOPO}
            stroke={X1_COR.tinta}
            strokeWidth="3"
          />
        ))}
      </Desenho>
    )
  else if (!m1 && vista === 'frente')
    desenho = (
      <Desenho
        left={FX - 60}
        top={MESA - alta * H - 3}
        width={(n - 1) * STEP + H + 120}
        height={alta * H + 16}
      >
        {colunas.flatMap((h, k) =>
          Array.from({ length: h }, (_, z) => (
            <rect
              // biome-ignore lint/suspicious/noArrayIndexKey: as colunas são fixas, pela posição
              key={`${k}-${z}`}
              x={60 + k * STEP + 3}
              y={(alta - z - 1) * H + 3}
              width={H}
              height={H}
              fill={FRENTE}
              stroke={X1_COR.tinta}
              strokeWidth="3"
            />
          )),
        )}
        <path
          d={`M6 ${alta * H + 9} H${(n - 1) * STEP + H + 114}`}
          stroke={MADEIRA}
          strokeWidth="8"
          strokeLinecap="round"
        />
      </Desenho>
    )

  // ── o porquê e a festa por cima do desenho ──
  const extras: ReactNode[] = []
  if (m1 && contar) {
    const x0 = gradeX(c)
    const y0 = gradeY(l)
    extras.push(
      <span
        key="realce"
        aria-hidden="true"
        className="fg-pulso"
        style={{
          ...em(x0 - 8, y0 - 8, c * G + 16, l * G + 16),
          borderRadius: 14,
          boxShadow: `0 0 0 6px ${X1_COR.amarelo}`,
          zIndex: 7,
        }}
      />,
    )
    for (let j = 0; j < l; j++)
      for (let i = 0; i < c; i++) {
        const k = j * c + i
        extras.push(
          <Numero
            key={`n${k}`}
            x={x0 + G * i + G / 2}
            y={y0 + G * j + G / 2}
            n={k + 1}
            cor="#e8a317"
            atraso={k * 0.3}
          />,
        )
      }
  }
  if (m1 && passou && vista === 'camadas')
    for (let z = 0; z < a; z++)
      extras.push(
        <Selo
          key={`camada${z}`}
          x={626}
          y={396 - z * 156}
          texto={String(camada)}
          fundo={X1_COR.amarelo}
          cor={X1_COR.tinta}
          atraso={z * 0.4}
        />,
      )
  if (!m1 && vista === 'frente')
    colunas.forEach((h, k) => {
      const x = FX + k * STEP
      const topo = MESA - h * H
      const conta = contadasAgora.includes(k)
      const errouAlta = marks.has(`coluna-${k}`)
      extras.push(
        <button
          // biome-ignore lint/suspicious/noArrayIndexKey: as colunas são fixas, pela posição
          key={`col${k}`}
          type="button"
          aria-label={`Coluna ${k + 1}. Toque para contar.`}
          disabled={parado}
          onClick={() => tocaColuna(k)}
          className={cn('border-0 bg-transparent p-0', errouAlta && 'fg-wrong')}
          style={{
            ...em(retrato ? x - 14 : x, topo, retrato ? STEP : H + 6, h * H + 6),
            borderRadius: 8,
            cursor: parado ? 'default' : 'pointer',
            zIndex: 6,
            boxShadow: errouAlta
              ? `0 0 0 5px ${X1_COR.vermelho}`
              : conta
                ? `0 0 0 4px ${X1_COR.verde}`
                : 'none',
          }}
        />,
      )
      if (conta) {
        for (let z = 0; z < h; z++)
          extras.push(
            <Numero
              // biome-ignore lint/suspicious/noArrayIndexKey: as colunas são fixas, pela posição
              key={`c${k}-${z}`}
              x={x + H / 2 + 3}
              y={MESA - z * H - H / 2 + 3}
              n={z + 1}
              cor={X1_COR.verde}
              atraso={z * 0.15}
            />,
          )
        extras.push(
          <Selo
            // biome-ignore lint/suspicious/noArrayIndexKey: as colunas são fixas, pela posição
            key={`s${k}`}
            x={x + H / 2 + 3}
            y={topo - 54}
            texto={String(h)}
            fundo={X1_COR.verde}
            cor="#fff"
            atraso={h * 0.15}
          />,
        )
      }
      if (errouAlta)
        extras.push(
          <Selo
            // biome-ignore lint/suspicious/noArrayIndexKey: as colunas são fixas, pela posição
            key={`alta${k}`}
            x={x + H / 2 + 3}
            y={topo - 54}
            texto={String(h)}
            fundo={X1_COR.vermelho}
            cor="#fff"
          />,
        )
      if (marks.has('fantasmas'))
        for (let z = h; z < alta; z++)
          extras.push(
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: as colunas são fixas, pela posição
              key={`g${k}-${z}`}
              aria-hidden="true"
              className="fg-pop"
              style={{
                ...em(x + 3, MESA - (z + 1) * H + 3, H, H),
                boxSizing: 'border-box',
                border: `4px dashed ${X1_COR.vermelho}`,
                borderRadius: 4,
                background: X1_COR.vermelhoFraco,
                zIndex: 7,
              }}
            />,
          )
    })

  const conta = passou
    ? m1
      ? `${Array(a).fill(camada).join(' + ')} = ${certo}`
      : `${colunas.join(' + ')} = ${certo}`
    : ''

  return (
    <div className="w-full min-w-0" ref={ref}>
      <Quadro largura={retrato ? 700 : 1152} altura={retrato ? 1172 : 552} fundo={X1_COR.quadro}>
        <div
          aria-hidden="true"
          style={{
            ...em(PX, PY, PW, PH),
            borderRadius: 28,
            background: '#fff',
            boxShadow: `0 0 0 3px ${X1_COR.clara}`,
          }}
        />
        <Rotulo left={PX + 24} top={PY + 14} tamanho={28}>
          {NOME_VISTA[vista]}
        </Rotulo>
        {desenho}
        {extras}
        <div
          style={
            retrato
              ? { ...em(-907, 534, 1152, 494), transform: 'scale(1.37)', transformOrigin: '0 0' }
              : undefined
          }
        >
          {botoes.map(([v, rotulo, tinta], i) => {
            const on =
              vista === v ||
              (v === 'frente' && vista === 'frente2') ||
              (v === 'bloco' && vista === 'camadas')
            return (
              <button
                key={v}
                type="button"
                aria-label={rotulo}
                aria-pressed={on}
                disabled={parado}
                onClick={() => ver(v)}
                className="flex items-center justify-center border-0 active:translate-y-1"
                style={{
                  ...em(704 + (i % 2) * 224, 24 + Math.floor(i / 2) * 92, 206, 76),
                  ...BALOO,
                  gap: 8,
                  padding: 0,
                  borderRadius: 24,
                  fontSize: 26,
                  cursor: parado ? 'default' : 'pointer',
                  background: on ? X1_COR.ilha : '#fff',
                  color: on ? '#fff' : X1_COR.funda,
                  boxShadow: on
                    ? `0 7px 0 ${X1_COR.ilhaEscura}`
                    : `0 0 0 3px ${X1_COR.clara}, 0 7px 0 3px ${X1_COR.linha}`,
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 24,
                    height: 24,
                    flex: 'none',
                    borderRadius: 8,
                    background: tinta,
                    boxShadow: `inset 0 0 0 3px ${X1_COR.tinta}`,
                  }}
                />
                {rotulo}
              </button>
            )
          })}
          <Rotulo left={704} top={210} width={430} tamanho={32} alinhar="center">
            {m1 ? (etapa2 ? 'o bloco todo?' : 'uma camada?') : 'quantos cubinhos?'}
          </Rotulo>
          {m1 && !etapa2 ? (
            <CartasX1
              opcoes={config.camada ?? []}
              escolha={play.camada}
              marks={marks}
              certa={false}
              disabled={parado}
              onPick={(n) => decide({ ...play, camada: n })}
              gap={14}
              style={{ position: 'absolute', left: 708, top: 264 }}
            />
          ) : (
            <CartasX1
              opcoes={config.cartas}
              escolha={play.resposta}
              marks={marks}
              certa={passou}
              disabled={parado}
              onPick={(n) => decide({ ...play, resposta: n })}
              largura={m1 ? 130 : 96}
              gap={m1 ? 14 : 12}
              fonte={m1 ? 54 : 46}
              folga={m1 ? 16 : 10}
              style={{ position: 'absolute', left: 708, top: 264 }}
            />
          )}
          {conta ? (
            <span
              aria-live="polite"
              className="fg-pop"
              style={{
                ...em(704, 408, 430),
                ...BALOO,
                textAlign: 'center',
                fontSize: 36,
                color: X1_COR.verde,
              }}
            >
              {conta}
            </span>
          ) : null}
        </div>
      </Quadro>
    </div>
  )
}
