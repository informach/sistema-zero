'use client'

import type { FaiscaGamePlay } from '@sistemazero/core/activity-games'
import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import type { FaiscaRound } from './faisca-av-kit'
import { FAISCA_DAY_STYLE } from './faisca-game-kit'

/**
 * Peças comuns do grupo C do Faísca Avançado (jogos 09–13): o desenho fluido, as cores da ilha, os
 * desenhos dos protótipos do canvas (placas dos dias, bichos, crianças, monstrinhos, coisas da
 * caixa) e os botões grandes. Só o grupo C usa este arquivo.
 *
 * O desenho é feito numa largura de referência (a do canvas, ~1100 px) com medidas fixas, todas
 * escritas com `px(n)`: quando falta largura, o bloco encolhe junto (a unidade `--avk` vale até
 * 1 px), sem rolar e sem cortar. O palco ainda aumenta ou diminui tudo para caber na altura.
 */

/** Uma medida do desenho (em px da referência), que encolhe junto com o bloco. */
export const px = (n: number) => `calc(var(--avk, 1px) * ${n})`

/** As cores da ilha (a tela de jogo põe as variáveis; sem elas, o roxo da ilha 3). */
export const COR = {
  ilha: 'var(--fg-ilha, #6d3bf5)',
  escura: 'var(--fg-ilha-escura, #4b22c9)',
  clara: 'var(--fg-ilha-clara, #e5e0f7)',
  linha: 'var(--fg-ilha-linha, #c8bdf0)',
  /** O fundo claro do brinquedo (o lilás bem claro do canvas). */
  fundo: 'color-mix(in srgb, var(--fg-ilha-clara, #e5e0f7) 50%, white)',
  /** A borda de baixo dos cartões brancos (o degrau mais escuro da linha). */
  degrau: 'color-mix(in srgb, var(--fg-ilha-linha, #c8bdf0) 72%, var(--fg-ilha, #6d3bf5))',
  tinta: '#0f1a33',
  verde: '#0f9a55',
  verdeEscuro: '#0a6e3c',
  verdeClaro: '#d5f2e1',
  vermelho: '#cf3f36',
  vermelhoEscuro: '#9e2a22',
  vermelhoClaro: '#fde8e6',
  amarelo: '#ffc02e',
  amareloEscuro: '#b98100',
  amareloClaro: '#fff3c4',
  cinza: '#d6deea',
  cinzaEscuro: '#b9c6d9',
} as const

/** O cartão branco do canvas: anel na cor da linha e o degrau embaixo. */
export const ANEL = `0 0 0 3px ${COR.linha}, 0 7px 0 3px ${COR.degrau}`
export const ANEL_CINZA = `0 0 0 3px ${COR.cinza}, 0 7px 0 3px ${COR.cinzaEscuro}`
export const ANEL_VERDE = `0 0 0 5px ${COR.verde}, 0 7px 0 5px ${COR.verdeEscuro}`
export const ANEL_VERMELHO = `0 0 0 5px ${COR.vermelho}, 0 7px 0 5px ${COR.vermelhoEscuro}`
export const ANEL_AMARELO = `0 0 0 5px ${COR.amarelo}, 0 7px 0 5px ${COR.amareloEscuro}`

export const FONTE: CSSProperties = { fontFamily: "'Baloo 2', var(--font-display, sans-serif)" }

/**
 * Animações do grupo C (o “treme”, o “pisca”, o “aparece”…). Quem pede menos movimento fica só com
 * a mudança de estado: sem animação nem transição dentro de `.avc-raiz`.
 */
const ESTILOS = `
@keyframes avc-aparece{0%{transform:scale(0)}80%{transform:scale(1.12)}100%{transform:scale(1)}}
@keyframes avc-treme{0%,100%{translate:0 0}25%{translate:-7px 0}75%{translate:7px 0}}
@keyframes avc-pisca{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes avc-flash{0%{opacity:.9}100%{opacity:0}}
@keyframes avc-cai{0%{transform:translateY(-40px) rotate(-12deg);opacity:0}100%{transform:none;opacity:1}}
.avc-aparece{animation:avc-aparece .3s ease both}
.avc-treme{animation:avc-treme .35s ease 2}
.avc-pisca{animation:avc-pisca .8s ease-in-out infinite}
.avc-pisca3{animation:avc-pisca .9s ease-in-out 3}
.avc-cai{animation:avc-cai .35s ease both}
.avc-flash{animation:avc-flash .5s ease both}
.avc-raiz button{-webkit-tap-highlight-color:transparent}
.avc-duplo{--avk:var(--avk-l);height:var(--avh-l)}
.avc-p{position:absolute;left:var(--pl);top:var(--pt)}
.avc-so-estreito{display:none}
.avc-tam{width:var(--wl);height:var(--hl)}
@media (max-width: 719.9px){
  .avc-tam{width:var(--we);height:var(--he)}
  .avc-col-e{flex-direction:column}
  .avc-encolhe{scale:.78}
  .avc-duplo{--avk:var(--avk-e);height:var(--avh-e)}
  .avc-p{left:var(--pel);top:var(--pet)}
  .avc-so-largo{display:none}
  .avc-so-estreito{display:revert}
}
.avc-raiz button:not(:disabled){cursor:pointer}
.avc-btn3d{transition:translate .12s ease}
.avc-btn3d:not(:disabled):active{translate:0 4px}
@media (prefers-reduced-motion: reduce){
  .avc-raiz,.avc-raiz *{animation:none !important;transition:none !important}
}
`

/** A raiz de cada jogo do grupo C: as animações e a largura toda da área do jogo. */
export function Raiz({
  children,
  className,
  gap = 16,
  style,
}: Readonly<{
  children: ReactNode
  className?: string
  gap?: number
  style?: CSSProperties
}>) {
  return (
    <div
      className={cn('avc-raiz flex w-full flex-wrap items-start justify-center', className)}
      style={{ gap, ...FONTE, ...style }}
    >
      <style>{ESTILOS}</style>
      {children}
    </div>
  )
}

/**
 * Um pedaço do desenho com largura de referência `largura` (px do canvas): até essa largura ele
 * encolhe junto (as medidas com `px(n)` acompanham), sem passar dela. `altura` fixa a altura (na
 * mesma escala); sem ela, o conteúdo diz a altura.
 */
export function Bloco({
  largura,
  altura,
  estreito,
  children,
  className,
  style,
  rotulo,
  papel,
}: Readonly<{
  largura: number
  altura?: number
  /**
   * O desenho “em pé” para tela estreita (a tela com menos de 720 px): outra largura de
   * referência e outra altura. As peças com `lugar(…)` trocam de posição junto.
   */
  estreito?: Readonly<{ largura: number; altura?: number }>
  children: ReactNode
  className?: string
  style?: CSSProperties
  rotulo?: string
  papel?: 'img' | 'group'
}>) {
  const medidas: Record<string, string> = estreito
    ? {
        '--avk-l': `min(1px, 100cqw / ${largura})`,
        '--avk-e': `min(1px, 100cqw / ${estreito.largura})`,
        '--avh-l': altura ? `calc(var(--avk) * ${altura})` : 'auto',
        '--avh-e': estreito.altura ? `calc(var(--avk) * ${estreito.altura})` : 'auto',
      }
    : { '--avk': `min(1px, 100cqw / ${largura})`, ...(altura ? { height: px(altura) } : {}) }
  return (
    <div
      style={{
        containerType: 'inline-size',
        width: `min(100%, ${largura}px)`,
        flex: `0 1 ${largura}px`,
        minWidth: 0,
      }}
    >
      <div
        className={cn(estreito && 'avc-duplo', className)}
        {...(rotulo ? { role: papel ?? 'group', 'aria-label': rotulo } : {})}
        style={
          {
            position: 'relative',
            width: '100%',
            ...medidas,
            ...style,
          } as CSSProperties
        }
      >
        {children}
      </div>
    </div>
  )
}

/**
 * Posição absoluta com dois lugares: o da tela larga (`x`, `y`) e o da tela estreita (`xe`, `ye`),
 * dentro de um `Bloco` com `estreito`. Sem `xe`/`ye`, o mesmo lugar nos dois.
 */
export function lugar(
  x: number,
  y: number,
  xe = x,
  ye = y,
  width?: number,
  height?: number,
): Readonly<{ className: string; style: CSSProperties }> {
  return {
    className: 'avc-p',
    style: {
      '--pl': px(x),
      '--pt': px(y),
      '--pel': px(xe),
      '--pet': px(ye),
      ...(width !== undefined ? { width: px(width) } : {}),
      ...(height !== undefined ? { height: px(height) } : {}),
    } as CSSProperties,
  }
}

/** Tamanho com dois valores: o da tela larga e o da estreita (junte com `lugar`). */
export function tamanho(
  w: number,
  h: number,
  we = w,
  he = h,
): Readonly<{ className: string; style: CSSProperties }> {
  return {
    className: 'avc-tam',
    style: { '--wl': px(w), '--hl': px(h), '--we': px(we), '--he': px(he) } as CSSProperties,
  }
}

/** Posição absoluta em px do desenho. */
export function em(left: number, top: number, width?: number, height?: number): CSSProperties {
  return {
    position: 'absolute',
    left: px(left),
    top: px(top),
    ...(width !== undefined ? { width: px(width) } : {}),
    ...(height !== undefined ? { height: px(height) } : {}),
  }
}

export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** “Uma”, “duas”, “três”… (feminino: noites, meias, bolas, perguntas). */
const NUMEROS_F = ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito']
export const numeroF = (n: number) => NUMEROS_F[n] ?? String(n)
const ORDINAIS_F = ['', 'primeira', 'segunda', 'terceira', 'quarta', 'quinta', 'sexta', 'sétima']
export const ordinalF = (n: number) => ORDINAIS_F[n] ?? `${n}ª`

/** Caminho de um círculo (ou elipse) para o atributo `d`. */
export function circ(cx: number, cy: number, rx: number, ry = rx) {
  return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`
}

/** Um desenho feito de formas (o jeito do canvas): cada forma com preenchimento e traço. */
export type Forma = Readonly<{ d: string; f: string; s?: string; w?: number }>
export function Formas({
  formas,
  tamanho,
  traco = COR.tinta,
  largura = 2.5,
  className,
  style,
}: Readonly<{
  formas: readonly Forma[]
  tamanho: number
  traco?: string
  largura?: number
  className?: string
  style?: CSSProperties
}>) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={className}
      style={{ width: px(tamanho), height: px(tamanho), display: 'block', ...style }}
    >
      {formas.map((forma, index) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: as formas são a ordem do desenho
          key={index}
          d={forma.d}
          fill={forma.f}
          stroke={forma.s ?? (forma.f === 'none' ? traco : traco)}
          strokeWidth={forma.w ?? largura}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}
    </svg>
  )
}

// ── Os dias da semana (as placas do canvas, nas cores das placas da roda e do cartão) ────

/** O desenho de cada dia (0 = domingo), do protótipo do jogo 09. */
export const DIA_ICONE = [
  'M12 7.5a4.5 4.5 0 1 0 .01 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5',
  'M7 10a5 5 0 0 1 10 0v10H7zM9.5 10V7a2.5 2.5 0 0 1 5 0v3M9 15h6',
  'M3 6c3-1.5 6-1.5 9 .5v14c-3-2-6-2-9-.5zM21 6c-3-1.5-6-1.5-9 .5v14c3-2 6-2 9-.5z',
  'M12 3a9 9 0 1 0 .01 0M3.5 9h17M3.5 15h17M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z',
  'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z',
  'M12 3l6 8h-3l4 6H5l4-6H6zM12 17v4',
] as const

export const nomeDoDia = (day: number) => FAISCA_DAY_STYLE[((day % 7) + 7) % 7]?.name ?? ''

/** “Na quinta”, “No sábado”. */
export const naDoDia = (day: number) => `${day === 0 || day === 6 ? 'No' : 'Na'} ${nomeDoDia(day)}`

/** A placa do dia: cor, desenho e sigla. */
export function PlacaDia({
  day,
  largura,
  altura,
  raio,
  icone,
  fonte,
}: Readonly<{
  day: number
  largura: number
  altura: number
  raio: number
  icone: number
  fonte: number
}>) {
  const style = FAISCA_DAY_STYLE[((day % 7) + 7) % 7]
  return (
    <span
      aria-hidden="true"
      style={{
        width: px(largura),
        height: px(altura),
        borderRadius: px(raio),
        background: style?.color,
        boxShadow: 'inset 0 -7px 0 rgba(0,0,0,.2)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: px(2),
      }}
    >
      <svg viewBox="0 0 24 24" style={{ width: px(icone), height: px(icone) }}>
        <path
          d={DIA_ICONE[((day % 7) + 7) % 7]}
          stroke="#fff"
          strokeWidth="2.4"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span style={{ fontWeight: 800, fontSize: px(fonte), lineHeight: 1, color: '#fff' }}>
        {style?.short}
      </span>
    </span>
  )
}

// ── Bichos e crianças (o desenho do jogo 10) ──────────────────────────────────────────────

const olhos = (y: number) => circ(40, y, 4, 5) + circ(60, y, 4, 5)

/** Os bichos das casas: formas no quadro 100 × 100, com a cor do traço de cada um. */
export const BICHO: Record<'gato' | 'cachorro' | 'coelho', Forma[]> = {
  gato: [
    { d: 'M20 44 L26 8 L48 28 Z M80 44 L74 8 L52 28 Z', f: '#f08a24', s: '#9a4f10' },
    { d: circ(50, 58, 33, 30), f: '#f6a043', s: '#9a4f10' },
    { d: 'M27 34 L29 18 L40 28Z M73 34 L71 18 L60 28Z', f: '#ffd3b0', s: '#9a4f10' },
    { d: olhos(54), f: '#0f1a33', s: '#9a4f10' },
    { d: 'M45 64h10l-5 6z', f: '#e0567a', s: '#9a4f10' },
    {
      d: 'M10 64h22v2H10zM68 64h22v2H68zM12 72h20v2H12zM68 72h20v2H68z',
      f: '#7a4f24',
      s: '#9a4f10',
    },
  ],
  cachorro: [
    {
      d: 'M14 28c-10 16-8 40 6 44l12-34zM86 28c10 16 8 40-6 44l-12-34z',
      f: '#7a4f24',
      s: '#5a3412',
    },
    { d: circ(50, 54, 30, 32), f: '#c98b4e', s: '#5a3412' },
    { d: circ(64, 34, 9, 7), f: '#7a4f24', s: '#5a3412' },
    { d: circ(50, 68, 15, 11), f: '#f1d3b0', s: '#5a3412' },
    { d: olhos(48), f: '#0f1a33', s: '#5a3412' },
    { d: 'M43 61h14l-7 7z', f: '#0f1a33', s: '#5a3412' },
  ],
  coelho: [
    {
      d: 'M30 44c-9-20-7-40 4-40s11 20 7 40zM70 44c9-20 7-40-4-40s-11 20-7 40z',
      f: '#ece7f7',
      s: '#6b5f8a',
    },
    {
      d: 'M34 36c-4-14-2-26 2-26s5 13 2 26zM66 36c4-14 2-26-2-26s-5 13-2 26z',
      f: '#f7b6cf',
      s: '#6b5f8a',
    },
    { d: circ(50, 64, 31, 28), f: '#f8f6fc', s: '#6b5f8a' },
    { d: olhos(60), f: '#0f1a33', s: '#6b5f8a' },
    { d: 'M45 70h10l-5 6z', f: '#e0567a', s: '#6b5f8a' },
    { d: 'M45 78h10v8H45z', f: '#fff', s: '#6b5f8a' },
  ],
}

/** Uma criança (cabelo, rosto, roupa), como no jogo 10. */
function crianca(cor: string, cabelo: string, longo: boolean): Forma[] {
  const formas: Forma[] = []
  if (longo) formas.push({ d: 'M24 44c-4 20 0 34 8 40h36c8-6 12-20 8-40z', f: cabelo })
  formas.push(
    { d: 'M18 100c0-22 14-32 32-32s32 10 32 32z', f: cor },
    { d: circ(50, 44, 24), f: '#f1c7a0' },
    { d: 'M26 42a24 24 0 0 1 48 0c-10-9-36-9-48 0z', f: cabelo },
    { d: circ(42, 46, 3.2) + circ(58, 46, 3.2), f: '#0f1a33' },
    { d: 'M44 56q6 5 12 0', f: 'none' },
  )
  return formas
}

export const CRIANCA = {
  lia: { nome: 'Lia', formas: crianca('#f368a6', '#7a3e1f', true) },
  teo: { nome: 'Téo', formas: crianca('#1b5cf3', '#0f1a33', false) },
  bia: { nome: 'Bia', formas: crianca('#0f9a55', '#e8a317', true) },
  ana: { nome: 'Ana', formas: crianca('#ec4899', '#3b2414', true) },
  caio: { nome: 'Caio', formas: crianca('#0ea5e9', '#7a3e1f', false) },
} as const

export type ItemDeCasa = keyof typeof BICHO | keyof typeof CRIANCA
export const ehBicho = (item: string): item is keyof typeof BICHO => item in BICHO

export function formasDe(item: ItemDeCasa): readonly Forma[] {
  return ehBicho(item) ? BICHO[item] : CRIANCA[item].formas
}

/** O nome falado: “gato”, “Lia”. */
export function nomeDe(item: ItemDeCasa): string {
  return ehBicho(item) ? item : CRIANCA[item].nome
}

// ── Botões grandes do canvas ──────────────────────────────────────────────────────────────

/** Botão grande: amarelo (ação do brinquedo), da ilha (decide) ou branco. */
export function BotaoGrande({
  children,
  rotulo,
  onClick,
  disabled,
  tom = 'amarelo',
  largura,
  altura = 84,
  fonte = 28,
  pressionado,
  className,
  style,
}: Readonly<{
  children: ReactNode
  rotulo: string
  onClick: () => void
  disabled?: boolean
  tom?: 'amarelo' | 'ilha' | 'branco' | 'tinta'
  largura?: number
  altura?: number
  fonte?: number
  pressionado?: boolean
  className?: string
  style?: CSSProperties
}>) {
  const tons: Record<string, CSSProperties> = {
    amarelo: {
      background: COR.amarelo,
      color: COR.tinta,
      boxShadow: `0 ${px(8)} 0 ${COR.amareloEscuro}`,
    },
    ilha: { background: COR.ilha, color: '#fff', boxShadow: `0 ${px(8)} 0 ${COR.escura}` },
    branco: { background: '#fff', color: COR.escura, boxShadow: ANEL },
    tinta: { background: COR.tinta, color: '#fff', boxShadow: `0 ${px(8)} 0 #000` },
  }
  return (
    <button
      type="button"
      aria-label={rotulo}
      aria-pressed={pressionado}
      disabled={disabled}
      onClick={onClick}
      className={cn('avc-btn3d avc-acao disabled:opacity-50', className)}
      style={{
        height: px(altura),
        ...(largura ? { width: px(largura) } : { padding: `0 ${px(26)}` }),
        border: 0,
        borderRadius: px(26),
        fontWeight: 800,
        fontSize: px(fonte),
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: px(10),
        whiteSpace: 'nowrap',
        ...tons[tom],
        ...style,
      }}
    >
      {children}
    </button>
  )
}

/** As bolinhas das cartas (posições do canvas, numa carta de 150). */
const PONTOS: Record<number, [number, number][]> = {
  1: [[62, 52]],
  2: [
    [30, 26],
    [94, 78],
  ],
  3: [
    [24, 20],
    [62, 52],
    [100, 84],
  ],
  4: [
    [30, 26],
    [94, 26],
    [30, 78],
    [94, 78],
  ],
  5: [
    [26, 20],
    [98, 20],
    [62, 52],
    [26, 84],
    [98, 84],
  ],
  6: [
    [30, 16],
    [94, 16],
    [30, 52],
    [94, 52],
    [30, 88],
    [94, 88],
  ],
}

/**
 * As cartas de número do canvas (bolinhas na cor da ilha e o número no canto). A escolhida fica
 * com o anel da ilha; a que o servidor marcou (`carta-n`) fica vermelha e treme.
 */
export function CartasNumero({
  opcoes,
  valor,
  disabled,
  marks,
  onPick,
  tamanho = 150,
  gap = 18,
}: Readonly<{
  opcoes: readonly number[]
  valor: number | null
  disabled: boolean
  marks: ReadonlySet<string>
  onPick: (n: number) => void
  tamanho?: number
  gap?: number
}>) {
  const k = tamanho / 150
  return (
    <div role="group" aria-label="Cartas" style={{ display: 'flex', gap: px(gap) }}>
      {opcoes.map((n) => {
        const escolhida = valor === n
        const errada = escolhida && marks.has(`carta-${n}`)
        return (
          <button
            key={n}
            type="button"
            aria-label={String(n)}
            aria-pressed={escolhida}
            disabled={disabled}
            onClick={() => onPick(n)}
            className={cn('avc-btn3d', errada && 'avc-treme')}
            style={{
              position: 'relative',
              width: px(tamanho),
              height: px(tamanho),
              border: 0,
              borderRadius: px(30 * k),
              background: errada ? COR.vermelhoClaro : '#fff',
              boxShadow: errada
                ? ANEL_VERMELHO
                : escolhida
                  ? `0 0 0 5px ${COR.ilha}, 0 7px 0 5px ${COR.escura}`
                  : ANEL_CINZA,
            }}
          >
            {(PONTOS[n] ?? []).map(([x, y]) => (
              <span
                key={`${x},${y}`}
                aria-hidden="true"
                style={{
                  ...em(x * k, y * k, 26 * k, 26 * k),
                  borderRadius: '50%',
                  background: COR.ilha,
                }}
              />
            ))}
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                right: px(12 * k),
                bottom: px(6 * k),
                fontWeight: 800,
                fontSize: px(26 * Math.max(k, 0.8)),
                color: COR.escura,
              }}
            >
              {n}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** O selo redondo (certo verde, errado vermelho) no canto de uma peça. */
export function Selo({ certo, tamanho = 36 }: Readonly<{ certo: boolean; tamanho?: number }>) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: px(tamanho),
        height: px(tamanho),
        borderRadius: '50%',
        background: certo ? COR.verde : COR.vermelho,
        display: 'grid',
        placeItems: 'center',
        boxShadow: '0 3px 0 rgba(15,26,51,.25)',
      }}
    >
      <svg viewBox="0 0 24 24" style={{ width: px(tamanho * 0.56), height: px(tamanho * 0.56) }}>
        <path
          d={certo ? 'M5 12l5 5 9-10' : 'M6 6l12 12M18 6L6 18'}
          stroke="#fff"
          strokeWidth="3.6"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

/** O ícone de recomeçar (a setinha que volta), do canvas. */
export function IconeVoltar({ tamanho = 40 }: Readonly<{ tamanho?: number }>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: px(tamanho), height: px(tamanho) }}>
      <path
        d="M4 12a8 8 0 1 0 2.6-5.9"
        stroke={COR.ilha}
        strokeWidth="2.8"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M4 3.5v5h5"
        stroke={COR.ilha}
        strokeWidth="2.8"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** O ritmo das falas em sequência (“E se der azar?”, contar as noites). Mutável nos testes. */
export const AVC_RITMO = { passo: 1500, inicio: 1100, fala: 700, dobra: 1300 }

/**
 * “Achei todos” / “Achei todas” no tamanho do desenho (o botão do kit é do tamanho da tela): soma
 * um em `done`, e o palco confere.
 */
export function AcheiTodos({
  round,
  play,
  disabled,
  texto = 'Achei todos',
}: Readonly<{
  round: FaiscaRound
  play?: FaiscaGamePlay
  disabled?: boolean
  texto?: string
}>) {
  return (
    <BotaoGrande
      rotulo={texto}
      tom="branco"
      fonte={30}
      disabled={disabled}
      onClick={() => round.onDone(play)}
    >
      {texto}
    </BotaoGrande>
  )
}
