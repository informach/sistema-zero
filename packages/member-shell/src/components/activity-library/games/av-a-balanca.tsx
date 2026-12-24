'use client'

import { faiscaWeightOf } from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import { ANEL_ACESO, BALOO, Cena, COR, Encolhe } from './av-a-pecas'
import type { FaiscaAvGameProps } from './faisca-av-kit'
import { useFaiscaDrag } from './faisca-game-kit'

/**
 * Jogo 03 · As balanças do mercado (protótipo `V03-Balancas`): duas balancinhas-dica travadas
 * (cadeado) e a balança grande. O prato da esquerda é fixo; no da direita a criança põe frutas (ou
 * caixas pequenas) da cesta, arrastando ou tocando; tocar na fruta do prato devolve. A balança
 * pende de verdade (pesos 4, 2, 1 nas frutas; 6, 3, 1 nas caixas).
 */

type Peca = 'mel' | 'aba' | 'maca' | 'cg' | 'cm' | 'cp'
/** Do mais pesado ao mais leve, como `fruits.left` e `fruits.basket`. */
const PECAS = { frutas: ['mel', 'aba', 'maca'], caixas: ['cg', 'cm', 'cp'] } as const
const NOME: Record<Peca, string> = {
  mel: 'Melancia',
  aba: 'Abacaxi',
  maca: 'Maçã',
  cg: 'Caixa grande',
  cm: 'Caixa média',
  cp: 'Caixa pequena',
}
const PLURAL: Record<Peca, string> = {
  mel: 'melancias',
  aba: 'abacaxis',
  maca: 'maçãs',
  cg: 'caixas grandes',
  cm: 'caixas médias',
  cp: 'caixas pequenas',
}
/** Tamanho na tela (largura, altura) e o viewBox do desenho. */
const TAM: Record<Peca, readonly [number, number]> = {
  maca: [56, 56],
  aba: [56, 80],
  cp: [60, 50],
  mel: [110, 76],
  cg: [110, 86],
  cm: [74, 60],
}
const VB: Record<Peca, readonly [number, number]> = {
  maca: [58, 58],
  aba: [52, 76],
  mel: [110, 76],
  cg: [110, 86],
  cm: [74, 60],
  cp: [50, 42],
}

function Caixa({ w, h, cor }: Readonly<{ w: number; h: number; cor: string }>) {
  return (
    <>
      <rect
        x="3"
        y="3"
        width={w - 6}
        height={h - 6}
        rx="6"
        fill={cor}
        stroke="#8a5a2b"
        strokeWidth="4"
      />
      <path d={`M${w / 2} 3 V ${h - 3}`} stroke="#f6e7cf" strokeWidth={Math.max(6, w / 8)} />
      <path d={`M3 ${h * 0.34} H ${w - 3}`} stroke="#8a5a2b" strokeWidth="3" />
    </>
  )
}

/** Os desenhos do canvas (maçã, abacaxi, melancia e as três caixas). */
function Arte({ peca }: Readonly<{ peca: Peca }>): ReactNode {
  switch (peca) {
    case 'maca':
      return (
        <>
          <path
            d="M29 14 C 12 4, 2 22, 6 36 C 10 52, 22 56, 29 52 C 36 56, 48 52, 52 36 C 56 22, 46 4, 29 14z"
            fill="#cf2a2a"
          />
          <path
            d="M29 14 q 2 -8 6 -12"
            stroke="#6b3e1f"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
          <ellipse cx="38" cy="7" rx="8" ry="4" fill="#45a85f" transform="rotate(-25 38 7)" />
          <ellipse cx="18" cy="26" rx="5" ry="8" fill="#fff" opacity=".4" />
        </>
      )
    case 'aba':
      return (
        <>
          <path
            d="M26 28 L 12 6 L 22 14 L 26 0 L 30 14 L 40 6 Z"
            fill="#45a85f"
            stroke="#2e7d43"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <ellipse
            cx="26"
            cy="51"
            rx="21"
            ry="23"
            fill="#f4b400"
            stroke="#b97d00"
            strokeWidth="4"
          />
          <path
            d="M14 38 L 36 64 M10 50 L 26 70 M22 30 L 42 54 M38 38 L 14 64 M42 50 L 28 70 M30 30 L 10 52"
            stroke="#b97d00"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </>
      )
    case 'mel':
      return (
        <>
          <ellipse
            cx="55"
            cy="38"
            rx="52"
            ry="34"
            fill="#2e9d57"
            stroke="#1d6b3b"
            strokeWidth="4"
          />
          <path
            d="M20 22 q 6 16 0 34 M40 9 q 8 28 0 58 M62 6 q 8 30 0 62 M84 14 q 8 24 0 48"
            stroke="#1d6b3b"
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
          />
          <ellipse cx="34" cy="22" rx="12" ry="6" fill="#fff" opacity=".3" />
        </>
      )
    case 'cg':
      return <Caixa w={110} h={86} cor="#c98a4a" />
    case 'cm':
      return <Caixa w={74} h={60} cor="#e0a96a" />
    case 'cp':
      return <Caixa w={50} h={42} cor="#f0c891" />
  }
}

function Desenho({ peca, w, h }: Readonly<{ peca: Peca; w: number; h: number }>) {
  const [vw, vh] = VB[peca]
  return (
    <svg width={w} height={h} viewBox={`0 0 ${vw} ${vh}`} aria-hidden="true">
      <Arte peca={peca} />
    </svg>
  )
}

function mini(peca: Peca, x: number, y: number, k: number) {
  return (
    <g key={`${peca}-${x}`} transform={`translate(${x} ${y}) scale(${k})`}>
      <Arte peca={peca} />
    </g>
  )
}

/** A balancinha-dica (262 × 140), com o cadeado: os dois lados pesam o mesmo. */
export function Balancinha({
  esquerda,
  direita,
  cadeado = true,
}: Readonly<{ esquerda: ReactNode; direita: ReactNode; cadeado?: boolean }>) {
  return (
    <>
      <path d="M131 40 L 131 122" stroke="#6b4f9e" strokeWidth="10" strokeLinecap="round" />
      <path d="M96 130 L 166 130 L 150 116 L 112 116 Z" fill="#6b4f9e" />
      <rect x="21" y="36" width="220" height="9" rx="4" fill="#8b6cc4" />
      <circle cx="131" cy="40" r="8" fill="#ffc02e" stroke="#b98100" strokeWidth="3" />
      <path
        d="M66 42 L 26 96 M66 42 L 106 96 M196 42 L 156 96 M196 42 L 236 96"
        stroke="#8b6cc4"
        strokeWidth="2.5"
      />
      <path d="M16 96 Q 66 116 116 96 Z" fill="#c4d5fb" />
      <path d="M146 96 Q 196 116 246 96 Z" fill="#fbd0e3" />
      {esquerda}
      {direita}
      {cadeado ? (
        <g transform="translate(118 2)">
          <rect
            x="0"
            y="12"
            width="26"
            height="22"
            rx="5"
            fill="#ffc02e"
            stroke="#b98100"
            strokeWidth="3"
          />
          <path d="M6 12 v-4 a7 7 0 0 1 14 0 v4" stroke="#b98100" strokeWidth="4" fill="none" />
        </g>
      ) : null}
    </>
  )
}

/** As duas dicas de cada tema, como no canvas. */
export const DICAS = {
  frutas: [
    {
      label: 'Dica: uma melancia pesa o mesmo que dois abacaxis',
      esquerda: mini('mel', 36, 56, 0.55),
      direita: [mini('aba', 156, 52, 0.6), mini('aba', 198, 52, 0.6)],
    },
    {
      label: 'Dica: um abacaxi pesa o mesmo que duas maçãs',
      esquerda: mini('aba', 50, 52, 0.6),
      direita: [mini('maca', 156, 63, 0.6), mini('maca', 198, 63, 0.6)],
    },
  ],
  caixas: [
    {
      label: 'Dica: uma caixa grande pesa o mesmo que duas médias',
      esquerda: mini('cg', 38, 55, 0.5),
      direita: [mini('cm', 152, 66, 0.5), mini('cm', 196, 66, 0.5)],
    },
    {
      label: 'Dica: uma caixa média pesa o mesmo que três pequenas',
      esquerda: mini('cm', 48, 66, 0.5),
      direita: [mini('cp', 150, 76, 0.5), mini('cp', 179, 76, 0.5), mini('cp', 208, 76, 0.5)],
    },
  ],
} as const

// Medidas do desenho (px): o bloco tem 830 × 500; o eixo da balança fica no meio.
const LARGURA = 830
const ALTURA = 500
const EIXO = { x: 415, y: 178 }
const RAIO = 285
const CESTA = { x: 510, y: 396, w: 320 }
const CESTINHA = { x: 0, y: 396, w: 156 }

export function BalancaFrutasView({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: FaiscaAvGameProps<'balanca'>) {
  const fruits = config.fruits ?? { theme: 'frutas' as const, left: [1, 0, 0], basket: [0, 0, 6] }
  const tema = fruits.theme
  const tipos = PECAS[tema]
  const pan = play.pan ?? [0, 0, 0]
  const pesoEsq = faiscaWeightOf(tema, fruits.left)
  const pesoDir = faiscaWeightOf(tema, pan)
  const ang = Math.max(-10, Math.min(10, (pesoDir - pesoEsq) * 2.5))
  const rad = (ang * Math.PI) / 180
  const ponta = {
    esq: { x: EIXO.x - RAIO * Math.cos(rad), y: EIXO.y - RAIO * Math.sin(rad) },
    dir: { x: EIXO.x + RAIO * Math.cos(rad), y: EIXO.y + RAIO * Math.sin(rad) },
  }

  const mudar = (tipo: number, delta: number) => {
    const next = pan.map((n, i) => (i === tipo ? n + delta : n)) as [number, number, number]
    const agora = next[tipo] ?? 0
    if (agora < 0 || agora > (fruits.basket[tipo] ?? 0)) return
    const peso = faiscaWeightOf(tema, next)
    onPlay({ ...play, pan: next, right: peso, moves: play.moves + 1 })
    // No brinquedo do cartão ninguém confere: o Zappy avisa quando a balança fica reta.
    if (mode === 'toy' && peso === pesoEsq)
      onSay(
        tema === 'caixas'
          ? 'Ficou reta! Conte as pequenas e escolha no cartão.'
          : 'Ficou reta! Conte as frutas e escolha no cartão.',
      )
  }
  const drag = useFaiscaDrag(
    (item, target) => {
      const [lado, tipo] = item.split('-')
      if (lado === 'cesta' && target === 'prato') mudar(Number(tipo), 1)
      if (lado === 'prato' && target === 'cesta') mudar(Number(tipo), -1)
    },
    { pode: (item, alvo) => alvo === (item.startsWith('cesta') ? 'prato' : 'cesta') },
  )

  // As peças da cesta e do prato: a k-ésima de cada tipo está no prato se k < pan[tipo].
  type Item = { tipo: number; k: number; noPrato: boolean; x: number; y: number }
  const itens: Item[] = []
  let noPrato = 0
  tipos.forEach((_, tipo) => {
    for (let k = 0; k < (pan[tipo] ?? 0); k++) {
      const [, h] = TAM[tipos[tipo] as Peca]
      const row = Math.floor(noPrato / 4)
      const col = noPrato % 4
      itens.push({
        tipo,
        k,
        noPrato: true,
        x: ponta.dir.x - 112 + col * 56 + (row % 2) * 24,
        y: ponta.dir.y + 106 - h - row * 46,
      })
      noPrato++
    }
  })
  tipos.forEach((nome, tipo) => {
    const total = fruits.basket[tipo] ?? 0
    for (let k = pan[tipo] ?? 0; k < total; k++) {
      const i = k - (pan[tipo] ?? 0)
      // O tipo do meio (abacaxi, caixa média) vai na cestinha; o resto, na cesta grande.
      const cestinha = tipo === 1
      const [, h] = TAM[nome as Peca]
      itens.push({
        tipo,
        k,
        noPrato: false,
        x: cestinha
          ? CESTINHA.x + 4 + i * 50
          : CESTA.x + 24 + (i % 5) * 50 + Math.floor(i / 5) * 24,
        y: cestinha
          ? CESTINHA.y + 30 - h + 24
          : CESTA.y + 8 + Math.floor(i / 5) * 34 + (56 - h) / 2,
      })
    }
  })
  const temCestinha = (fruits.basket[1] ?? 0) > 0

  // Os fixos do prato da esquerda, lado a lado e centrados.
  const fixos: Peca[] = []
  tipos.forEach((nome, tipo) => {
    for (let k = 0; k < (fruits.left[tipo] ?? 0); k++) fixos.push(nome as Peca)
  })
  const larguraFixos = fixos.reduce((sum, p) => sum + TAM[p][0], 0) + (fixos.length - 1) * 6
  let x0 = ponta.esq.x - larguraFixos / 2

  const nomeEsq = tipos
    .map((nome, tipo) => {
      const n = fruits.left[tipo] ?? 0
      return n ? `${n} ${n === 1 ? NOME[nome as Peca].toLowerCase() : PLURAL[nome as Peca]}` : ''
    })
    .filter(Boolean)
    .join(' e ')
  const pecas = pan[0] + pan[1] + pan[2]
  const anel = (i: number) =>
    marks.has(`dica-${i}`) ? ANEL_ACESO : '0 0 0 3px #ffc02e, 0 6px 0 3px #b98100'

  return (
    <Cena
      cor="#f6f1e7"
      className="@container/balanca flex flex-col items-center gap-3 px-2 pt-3"
      fundo={<FundoDoMercado />}
    >
      <Encolhe largura={LARGURA} altura={ALTURA}>
        {DICAS[tema].map((dica, i) => (
          <div
            key={dica.label}
            role="img"
            aria-label={dica.label}
            className={cn(marks.has(`dica-${i}`) && 'fg-wrong')}
            style={{
              position: 'absolute',
              left: i === 0 ? 0 : LARGURA - 270,
              top: 0,
              width: 270,
              height: 150,
              borderRadius: 24,
              background: '#fff',
              boxShadow: anel(i),
              zIndex: 4,
              transition: 'box-shadow .3s',
            }}
          >
            <svg aria-hidden="true" width="270" height="150" viewBox="-4 -4 270 150">
              <Balancinha esquerda={dica.esquerda} direita={dica.direita} />
            </svg>
          </div>
        ))}
        <svg
          aria-hidden="true"
          width={LARGURA}
          height={ALTURA}
          style={{ position: 'absolute', inset: 0 }}
        >
          <path
            d={`M${EIXO.x} ${EIXO.y + 12} L ${EIXO.x} 440`}
            stroke="#6b4f9e"
            strokeWidth="22"
            strokeLinecap="round"
          />
          <path
            d={`M${EIXO.x - 90} 458 L ${EIXO.x + 90} 458 L ${EIXO.x + 44} 416 L ${EIXO.x - 44} 416 Z`}
            fill="#6b4f9e"
          />
          <circle
            cx={EIXO.x}
            cy={EIXO.y + 10}
            r="20"
            fill="#ffc02e"
            stroke="#b98100"
            strokeWidth="4"
          />
        </svg>
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: EIXO.x - RAIO,
            top: EIXO.y - 9,
            width: RAIO * 2,
            height: 18,
            borderRadius: 9,
            background: '#8b6cc4',
            boxShadow: 'inset 0 -5px 0 #6b4f9e',
            transform: `rotate(${ang}deg)`,
            transition: 'transform .45s ease',
            zIndex: 6,
          }}
        />
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: EIXO.x - 12,
            top: EIXO.y - 12,
            width: 24,
            height: 24,
            borderRadius: '50%',
            background: '#ffc02e',
            border: '4px solid #b98100',
            boxSizing: 'border-box',
            zIndex: 7,
          }}
        />
        {(['esq', 'dir'] as const).map((lado) => (
          <div
            key={lado}
            aria-hidden="true"
            data-fg-drop={lado === 'dir' ? 'prato' : undefined}
            style={{
              position: 'absolute',
              left: ponta[lado].x - 130,
              top: ponta[lado].y,
              width: 260,
              height: 130,
              zIndex: 5,
              transition: 'left .45s ease, top .45s ease',
            }}
          >
            <svg width="260" height="130" viewBox="0 0 260 130" aria-hidden="true">
              <path d="M130 0 L 14 104 M130 0 L 246 104" stroke="#8b6cc4" strokeWidth="4" />
              <path d="M0 104 Q 130 150 260 104 Z" fill={lado === 'esq' ? '#c4d5fb' : '#fbd0e3'} />
              <path
                d="M0 104 L 260 104"
                stroke={lado === 'esq' ? '#1b5cf3' : '#c8246f'}
                strokeWidth="6"
                strokeLinecap="round"
              />
            </svg>
          </div>
        ))}
        <div
          role="img"
          aria-label={`Prato da esquerda: ${nomeEsq}`}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 18 }}
        >
          {fixos.map((peca, i) => {
            const [w, h] = TAM[peca]
            const x = x0
            x0 += w + 6
            return (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: peças fixas, na ordem
                key={i}
                style={{
                  position: 'absolute',
                  left: x,
                  top: ponta.esq.y + 108 - h,
                  transition: 'left .45s ease, top .45s ease',
                }}
              >
                <Desenho peca={peca} w={w} h={h} />
              </div>
            )
          })}
        </div>
        <svg
          aria-hidden="true"
          width={CESTA.w}
          height="104"
          viewBox="0 0 300 104"
          preserveAspectRatio="none"
          data-fg-drop="cesta"
          style={{ position: 'absolute', left: CESTA.x, top: CESTA.y, zIndex: 8 }}
        >
          <path
            d="M6 20 L 294 20 L 268 100 L 32 100 Z"
            fill="#c98a4a"
            stroke="#8a5a2b"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path d="M20 46 H 280 M28 72 H 272" stroke="#8a5a2b" strokeWidth="4" />
        </svg>
        {temCestinha ? (
          <svg
            aria-hidden="true"
            width={CESTINHA.w}
            height="104"
            viewBox="0 0 156 104"
            data-fg-drop="cesta"
            style={{ position: 'absolute', left: CESTINHA.x, top: CESTINHA.y, zIndex: 8 }}
          >
            <path
              d="M4 20 L 152 20 L 138 100 L 18 100 Z"
              fill="#c98a4a"
              stroke="#8a5a2b"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <path d="M14 46 H 142 M18 72 H 138" stroke="#8a5a2b" strokeWidth="4" />
          </svg>
        ) : null}
        <p className="sr-only" aria-live="polite">
          {`Prato da direita: ${pecas} ${pecas === 1 ? 'peça' : 'peças'}`}
        </p>
        {itens.map((item) => {
          const peca = tipos[item.tipo] as Peca
          const [w, h] = TAM[peca]
          const alto = Math.max(h, 56)
          const id = `${item.noPrato ? 'prato' : 'cesta'}-${item.tipo}-${item.k}`
          const bind = drag.bind(id, disabled)
          return (
            <div
              key={`${item.tipo}-${item.k}`}
              data-fg-drop={item.noPrato ? 'prato' : 'cesta'}
              style={{
                position: 'absolute',
                left: item.x,
                top: item.y - (alto - h) / 2,
                zIndex: drag.dragging === id ? 50 : item.noPrato ? 20 : 9,
                transition: drag.dragging === id ? 'none' : 'left .45s ease, top .45s ease',
              }}
            >
              <button
                type="button"
                disabled={disabled}
                aria-label={`${NOME[peca]} ${item.noPrato ? 'no prato' : 'na cesta'}`}
                {...bind}
                onClick={drag.tap(() => mudar(item.tipo, item.noPrato ? -1 : 1))}
                className="grid touch-none place-items-center disabled:cursor-default @max-[829px]/balanca:hidden"
                style={{
                  width: w,
                  height: alto,
                  borderRadius: 18,
                  ...bind.style,
                  transform:
                    drag.dragging === id ? `${bind.style?.transform ?? ''} scale(1.15)` : undefined,
                }}
              >
                <Desenho peca={peca} w={w} h={h} />
              </button>
              {/* Abaixo de 830px os controles são os de + e −. A peça reduzida só ilustra o prato. */}
              <span
                aria-hidden="true"
                className="hidden place-items-center @max-[829px]/balanca:grid"
                style={{ width: w, height: alto }}
              >
                <Desenho peca={peca} w={w} h={h} />
              </span>
            </div>
          )
        })}
      </Encolhe>
      {/*
        Tela estreita (celular): a balança encolhe e as peças da cesta ficam pequenas para o dedo.
        Embaixo dela, para cada tipo da cesta, um − e um + grandes tiram e põem no prato.
      */}
      <div className="hidden flex-wrap justify-center gap-3 pb-3 @max-[829px]/balanca:flex">
        {tipos.map((nome, tipo) => {
          const total = fruits.basket[tipo] ?? 0
          if (!total) return null
          const peca = nome as Peca
          const [w, h] = TAM[peca]
          const k = 46 / Math.max(w, h)
          const n = pan[tipo] ?? 0
          return (
            <div
              key={nome}
              className="flex items-center gap-2 rounded-[26px] bg-white p-1.5"
              style={{ boxShadow: '0 0 0 3px #e0cfae' }}
            >
              <button
                type="button"
                disabled={disabled || n <= 0}
                aria-label={`Tirar do prato: ${NOME[peca].toLowerCase()}`}
                onClick={() => mudar(tipo, -1)}
                className="grid size-16 place-items-center rounded-[20px] bg-white active:translate-y-1 disabled:opacity-50"
                style={{ boxShadow: `0 0 0 3px #f2b8b3, 0 5px 0 3px ${COR.vermelho}` }}
              >
                <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M5 12h14"
                    stroke={COR.vermelho}
                    strokeWidth="3.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
              <span
                role="img"
                aria-label={`${NOME[peca]} no prato: ${n}`}
                className="flex items-center gap-1"
              >
                <Desenho peca={peca} w={w * k} h={h * k} />
                <span style={{ ...BALOO, fontSize: 34, color: '#46536e', minWidth: 22 }}>{n}</span>
              </span>
              <button
                type="button"
                disabled={disabled || n >= total}
                aria-label={`Pôr no prato: ${NOME[peca].toLowerCase()}`}
                onClick={() => mudar(tipo, 1)}
                className="grid size-16 place-items-center rounded-[20px] bg-white active:translate-y-1 disabled:opacity-50"
                style={{ boxShadow: `0 0 0 3px #a8dcbf, 0 5px 0 3px ${COR.verde}` }}
              >
                <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M5 12h14M12 5v14"
                    stroke={COR.verde}
                    strokeWidth="3.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
          )
        })}
      </div>
    </Cena>
  )
}

/** O chão do mercado. */
function FundoDoMercado() {
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 66,
        background: '#e7dcc6',
      }}
    />
  )
}
