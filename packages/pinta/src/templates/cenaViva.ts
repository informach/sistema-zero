/**
 * As figuras prontas da Cena Viva como MODELOS do Pinta (19/12/2026, decisão dela no canvas
 * "Galeria do Pinta da Faísca": "Com as figuras"). O gato, o sapo, o peixe e a estrela viram
 * personagens com os dois desenhos do palco (o "Trocar pose"), e a praia e a lagoa viram cenários
 * na proporção do palco (1180 x 600, à metade). Cada uma nasce como um desenho VETORIAL de verdade:
 * a criança pinta, muda e leva para o jogo.
 *
 * A arte é lida na hora de montar, do MESMO `@sistemazero/core/cena-art` que o Estúdio e o Pensa
 * desenham: a figura do Pinta nunca fica velha em relação à do palco. O conversor entende só o
 * pedaço de SVG que aquelas artes usam (`circle`, `ellipse`, `rect`, `path` com M/L/H/V/C/Q/T/Z
 * absolutos e relativos, e `g` com `scale`/`rotate`/`translate`), e escreve o caminho só com
 * M/L/C/Z absolutos (o formato que o `parsePathD` do Pinta aceita). Elemento que ele não entende
 * LANÇA: o teste de cada figura pega a mudança da arte antes da criança.
 */
import { cenaReadyArtById } from '@sistemazero/core/cena-art'
import { CENA_VIVA_PALCO_2D } from '@sistemazero/core/cena-art/defaults'
import type { PintaAsset } from '../core/project'
import type { Vec2, VectorShape } from '../vector/model'
import { makeEllipse, makePath, makeRect, type ShapeStyle } from '../vector/shapes'
import { buildVectorBackground, buildVectorSprite } from './builders'

/** Matriz afim [a, b, c, d, e, f]: x' = a·x + c·y + e, y' = b·x + d·y + f. */
type Matriz = readonly [number, number, number, number, number, number]

const IDENTIDADE: Matriz = [1, 0, 0, 1, 0, 0]

/** `m1 ∘ m2`: aplica `m2` primeiro. */
function compor(m1: Matriz, m2: Matriz): Matriz {
  const [a1, b1, c1, d1, e1, f1] = m1
  const [a2, b2, c2, d2, e2, f2] = m2
  return [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
    a1 * e2 + c1 * f2 + e1,
    b1 * e2 + d1 * f2 + f1,
  ]
}

function aplicar(m: Matriz, x: number, y: number): Vec2 {
  return { x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] }
}

const PERTO = 1e-9

function lerTransform(texto: string | undefined): Matriz {
  if (!texto) return IDENTIDADE
  let matriz = IDENTIDADE
  for (const [, nome, args] of texto.matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
    const n = (args ?? '')
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number)
    let passo: Matriz
    if (nome === 'scale') passo = [n[0] ?? 1, 0, 0, n[1] ?? n[0] ?? 1, 0, 0]
    else if (nome === 'translate') passo = [1, 0, 0, 1, n[0] ?? 0, n[1] ?? 0]
    else if (nome === 'rotate') {
      const rad = ((n[0] ?? 0) * Math.PI) / 180
      const cos = Math.cos(rad)
      const sin = Math.sin(rad)
      passo = [cos, sin, -sin, cos, 0, 0]
    } else throw new Error(`transform que o conversor não conhece: ${nome}`)
    matriz = compor(matriz, passo)
  }
  return matriz
}

function lerAtributos(tag: string): Record<string, string> {
  const atributos: Record<string, string> = {}
  for (const [, nome, valor] of tag.matchAll(/([\w-]+)="([^"]*)"/g))
    if (nome) atributos[nome] = valor ?? ''
  return atributos
}

function cor(valor: string | undefined, padrao: string): string {
  if (valor === undefined) return padrao
  if (valor === 'none') return 'none'
  const curta = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(valor)
  if (curta)
    return `#${curta[1]}${curta[1]}${curta[2]}${curta[2]}${curta[3]}${curta[3]}`.toLowerCase()
  if (/^#[0-9a-f]{6}$/i.test(valor)) return valor.toLowerCase()
  throw new Error(`cor que o conversor não conhece: ${valor}`)
}

const arredondar = (valor: number) => Math.round(valor * 100) / 100

/** O tamanho de um traço depois da matriz (a média das duas escalas). */
function escalaDe(m: Matriz): number {
  return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]))
}

function estiloDe(atributos: Record<string, string>, m: Matriz): ShapeStyle {
  const contorno = cor(atributos.stroke, 'none')
  const largura = Number(atributos['stroke-width'] ?? 1)
  return {
    fill: cor(atributos.fill, '#000000'),
    stroke:
      contorno === 'none'
        ? null
        : { color: contorno, width: Math.max(1, arredondar(largura * escalaDe(m))) },
    opacity: atributos.opacity === undefined ? 1 : Number(atributos.opacity),
  }
}

type Segmento = { op: 'M' | 'L'; p: Vec2 } | { op: 'C'; c1: Vec2; c2: Vec2; p: Vec2 } | { op: 'Z' }

/** O `d` do SVG em segmentos ABSOLUTOS (M, L, C, Z), ainda sem a matriz. */
function segmentosDe(d: string): Segmento[] {
  const tokens = d.match(/[MmLlHhVvCcQqTtZz]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? []
  const saida: Segmento[] = []
  let i = 0
  let comando = ''
  let atual: Vec2 = { x: 0, y: 0 }
  let inicio: Vec2 = { x: 0, y: 0 }
  const memoria: { quadratica: Vec2 | null } = { quadratica: null }
  const numero = (): number => {
    const token = tokens[i]
    i += 1
    const valor = Number(token)
    if (token === undefined || !Number.isFinite(valor)) throw new Error(`caminho torto: ${d}`)
    return valor
  }
  const temNumero = () => i < tokens.length && !/^[A-Za-z]$/.test(tokens[i] ?? '')
  const quadratica = (q: Vec2, p: Vec2) => {
    saida.push({
      op: 'C',
      c1: { x: atual.x + (2 / 3) * (q.x - atual.x), y: atual.y + (2 / 3) * (q.y - atual.y) },
      c2: { x: p.x + (2 / 3) * (q.x - p.x), y: p.y + (2 / 3) * (q.y - p.y) },
      p,
    })
    memoria.quadratica = q
    atual = p
  }
  while (i < tokens.length) {
    const token = tokens[i] ?? ''
    if (/^[A-Za-z]$/.test(token)) {
      comando = token
      i += 1
    } else if (!comando) throw new Error(`caminho torto: ${d}`)
    const relativo = comando === comando.toLowerCase()
    const base = relativo ? atual : { x: 0, y: 0 }
    const ponto = (): Vec2 => {
      const x = numero()
      const y = numero()
      return { x: base.x + x, y: base.y + y }
    }
    const tipo = comando.toUpperCase()
    if (tipo !== 'Q' && tipo !== 'T') memoria.quadratica = null
    if (tipo === 'Z') {
      saida.push({ op: 'Z' })
      atual = inicio
      continue
    }
    if (!temNumero()) throw new Error(`caminho torto: ${d}`)
    if (tipo === 'M') {
      atual = ponto()
      inicio = atual
      saida.push({ op: 'M', p: atual })
      // Pares a mais depois do M são linhas (relativas se o M era minúsculo).
      comando = relativo ? 'l' : 'L'
    } else if (tipo === 'L') {
      atual = ponto()
      saida.push({ op: 'L', p: atual })
    } else if (tipo === 'H') {
      atual = { x: (relativo ? atual.x : 0) + numero(), y: atual.y }
      saida.push({ op: 'L', p: atual })
    } else if (tipo === 'V') {
      atual = { x: atual.x, y: (relativo ? atual.y : 0) + numero() }
      saida.push({ op: 'L', p: atual })
    } else if (tipo === 'C') {
      const c1 = ponto()
      const c2 = ponto()
      const p = ponto()
      saida.push({ op: 'C', c1, c2, p })
      atual = p
    } else if (tipo === 'Q') {
      const q = ponto()
      quadratica(q, ponto())
    } else if (tipo === 'T') {
      const anterior = memoria.quadratica
      const q = anterior
        ? { x: 2 * atual.x - anterior.x, y: 2 * atual.y - anterior.y }
        : { x: atual.x, y: atual.y }
      quadratica(q, ponto())
    } else throw new Error(`comando de caminho que o conversor não conhece: ${comando}`)
  }
  return saida
}

function caminhoDe(segmentos: readonly Segmento[], m: Matriz): string {
  const pt = (p: Vec2) => {
    const q = aplicar(m, p.x, p.y)
    return `${arredondar(q.x)} ${arredondar(q.y)}`
  }
  return segmentos
    .map((s) =>
      s.op === 'Z'
        ? 'Z'
        : s.op === 'C'
          ? `C ${pt(s.c1)} ${pt(s.c2)} ${pt(s.p)}`
          : `${s.op} ${pt(s.p)}`,
    )
    .join(' ')
}

/** Uma elipse em quatro curvas (quando a matriz gira uma elipse que não é círculo). */
function elipseEmCurvas(cx: number, cy: number, rx: number, ry: number): Segmento[] {
  const k = 0.5522847498
  return [
    { op: 'M', p: { x: cx + rx, y: cy } },
    {
      op: 'C',
      c1: { x: cx + rx, y: cy + k * ry },
      c2: { x: cx + k * rx, y: cy + ry },
      p: { x: cx, y: cy + ry },
    },
    {
      op: 'C',
      c1: { x: cx - k * rx, y: cy + ry },
      c2: { x: cx - rx, y: cy + k * ry },
      p: { x: cx - rx, y: cy },
    },
    {
      op: 'C',
      c1: { x: cx - rx, y: cy - k * ry },
      c2: { x: cx - k * rx, y: cy - ry },
      p: { x: cx, y: cy - ry },
    },
    {
      op: 'C',
      c1: { x: cx + k * rx, y: cy - ry },
      c2: { x: cx + rx, y: cy - k * ry },
      p: { x: cx + rx, y: cy },
    },
    { op: 'Z' },
  ]
}

function formaDeCaminho(
  segmentos: readonly Segmento[],
  m: Matriz,
  estilo: ShapeStyle,
): VectorShape {
  // O `makePath` é o pincel: nasce sem preenchimento e, sem contorno, com o traço preto padrão.
  // A figura reacende o preenchimento dela e fica com o contorno da arte (sem contorno = nenhum).
  return {
    ...makePath(caminhoDe(segmentos, m), estilo),
    fill: estilo.fill,
    stroke: estilo.stroke,
  }
}

function semGiro(m: Matriz): boolean {
  return Math.abs(m[1]) < PERTO && Math.abs(m[2]) < PERTO
}

function elipse(cx: number, cy: number, rx: number, ry: number, m: Matriz, estilo: ShapeStyle) {
  if (semGiro(m)) {
    const centro = aplicar(m, cx, cy)
    const meioX = Math.abs(m[0]) * rx
    const meioY = Math.abs(m[3]) * ry
    return makeEllipse(
      { x: arredondar(centro.x - meioX), y: arredondar(centro.y - meioY) },
      { x: arredondar(centro.x + meioX), y: arredondar(centro.y + meioY) },
      estilo,
    )
  }
  const semelhanca =
    Math.abs(m[0] * m[0] + m[1] * m[1] - (m[2] * m[2] + m[3] * m[3])) < 1e-6 &&
    Math.abs(m[0] * m[2] + m[1] * m[3]) < 1e-6
  if (rx === ry && semelhanca) {
    const centro = aplicar(m, cx, cy)
    const raio = rx * Math.hypot(m[0], m[1])
    return makeEllipse(
      { x: arredondar(centro.x - raio), y: arredondar(centro.y - raio) },
      { x: arredondar(centro.x + raio), y: arredondar(centro.y + raio) },
      estilo,
    )
  }
  return formaDeCaminho(elipseEmCurvas(cx, cy, rx, ry), m, estilo)
}

/** O desenho de um `<svg>` da Cena Viva em formas do Pinta, levado para `largura` x `altura`. */
export function svgParaFormas(svg: string, largura: number, altura: number): VectorShape[] {
  const viewBox = /viewBox="([^"]+)"/
    .exec(svg)?.[1]
    ?.split(/[\s,]+/)
    .map(Number)
  if (viewBox?.length !== 4) throw new Error('svg sem viewBox')
  const [vx = 0, vy = 0, vl = 1, va = 1] = viewBox
  const raiz: Matriz = [largura / vl, 0, 0, altura / va, (-vx * largura) / vl, (-vy * altura) / va]
  const pilha: Matriz[] = [raiz]
  const formas: VectorShape[] = []
  const corpo = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')
  for (const [tag] of corpo.matchAll(/<\/?[a-z]+[^>]*>/g)) {
    const topo = pilha[pilha.length - 1] ?? raiz
    if (tag.startsWith('</')) {
      if (tag === '</g>') pilha.pop()
      continue
    }
    const nome = /^<([a-z]+)/.exec(tag)?.[1]
    const atributos = lerAtributos(tag)
    const m = compor(topo, lerTransform(atributos.transform))
    if (nome === 'g') {
      if (!tag.endsWith('/>')) pilha.push(m)
      continue
    }
    const estilo = estiloDe(atributos, m)
    const n = (chave: string) => Number(atributos[chave] ?? 0)
    if (nome === 'circle') formas.push(elipse(n('cx'), n('cy'), n('r'), n('r'), m, estilo))
    else if (nome === 'ellipse') formas.push(elipse(n('cx'), n('cy'), n('rx'), n('ry'), m, estilo))
    else if (nome === 'rect') {
      const x = n('x')
      const y = n('y')
      const w = n('width')
      const h = n('height')
      if (semGiro(m)) {
        const a = aplicar(m, x, y)
        const b = aplicar(m, x + w, y + h)
        formas.push(
          makeRect(
            { x: arredondar(a.x), y: arredondar(a.y) },
            { x: arredondar(b.x), y: arredondar(b.y) },
            estilo,
            arredondar(n('rx') * Math.abs(m[0])),
          ),
        )
      } else {
        const cantos: Segmento[] = [
          { op: 'M', p: { x, y } },
          { op: 'L', p: { x: x + w, y } },
          { op: 'L', p: { x: x + w, y: y + h } },
          { op: 'L', p: { x, y: y + h } },
          { op: 'Z' },
        ]
        formas.push(formaDeCaminho(cantos, m, estilo))
      }
    } else if (nome === 'path')
      formas.push(formaDeCaminho(segmentosDe(atributos.d ?? ''), m, estilo))
    else throw new Error(`elemento que o conversor não conhece: ${nome}`)
  }
  return formas
}

/** O quadro do personagem (o maior quadro vetorial, o mesmo do "Desenhar" da Faísca). */
export const CENA_VIVA_PERSONAGEM_LADO = 128
/** O cenário na proporção do palco da Cena Viva (1180 x 600), à metade. */
export const CENA_VIVA_CENARIO = {
  largura: CENA_VIVA_PALCO_2D.width / 2,
  altura: CENA_VIVA_PALCO_2D.height / 2,
} as const

export type CenaVivaModeloId = 'gato' | 'sapo' | 'peixe' | 'estrela' | 'praia' | 'lagoa'

export const CENA_VIVA_MODELO_IDS: readonly CenaVivaModeloId[] = [
  'gato',
  'sapo',
  'peixe',
  'estrela',
  'praia',
  'lagoa',
]

/**
 * Monta o desenho de uma figura: o personagem com os dois desenhos do palco numa animação de dois
 * quadros ("mexer"), o cenário com o desenho inteiro. O nome é o id ("gato"); a galeria dá o
 * número se ele já existir.
 */
export function montarModeloDaCenaViva(id: CenaVivaModeloId): PintaAsset {
  const arte = cenaReadyArtById(id)
  if (!arte) throw new Error(`figura da Cena Viva que não existe: ${id}`)
  if (arte.kind === 'scene') {
    const { largura, altura } = CENA_VIVA_CENARIO
    return buildVectorBackground(id, largura, altura, svgParaFormas(arte.svg, largura, altura))
  }
  const lado = CENA_VIVA_PERSONAGEM_LADO
  const quadros = [arte.svg, ...(arte.svg2 ? [arte.svg2] : [])].map((svg) =>
    svgParaFormas(svg, lado, lado),
  )
  return buildVectorSprite(id, lado, [{ name: 'mexer', fps: 2, frames: quadros }])
}
