import { z } from 'zod'

export const modosGeo = [
  'triangulo',
  'mediatriz',
  'bissetriz',
  'poligono',
  'circulo',
  'paralelas',
  'quadrilatero',
  'diagonal',
  'cilindro',
  'transformar',
  'compasso',
] as const
export const contratoLab = z.enum([
  ...modosGeo,
  'pesquisa',
  'dispersao',
  'gráfico',
  'jurosDuplos',
  'prazo',
  'encomenda',
  'carteira',
  'grafo',
  'catraca',
  'estoque',
  'notacao',
  'dizima',
  'fatores',
  'inversa',
  'raizes',
  'projeto',
  'censo',
  'medir',
  'inclinar',
])
export type TemaLab = z.infer<typeof contratoLab>
export const geometrico = (tipo: TemaLab) => modosGeo.some((m) => m === tipo)
export const estatistico = (tipo: TemaLab) =>
  ['pesquisa', 'dispersao', 'gráfico', 'censo'].includes(tipo)
export const pontos = z
  .array(z.tuple([z.number().int().min(0).max(16), z.number().int().min(0).max(12)]))
  .min(2)
  .max(8)
export type Ponto = [number, number]
export const distancia = ([x, y]: Ponto, [u, v]: Ponto) => Math.hypot(x - u, y - v)
export const meio = ([x, y]: Ponto, [u, v]: Ponto): Ponto => [(x + u) / 2, (y + v) / 2]
export const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 3 })
export function medir([a, b, c]: Ponto[]) {
  if (!a || !b || !c) throw Error('Faltam pontos')
  const ab = distancia(a, b),
    ac = distancia(a, c),
    bc = distancia(b, c),
    m = meio(a, b)
  const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2
  const angulo = (x: number, y: number, z: number) =>
    x * y === 0
      ? 0
      : (Math.acos(Math.max(-1, Math.min(1, (x * x + y * y - z * z) / (2 * x * y)))) * 180) /
        Math.PI
  return {
    ab,
    ac,
    bc,
    m,
    area,
    perimetro: ab + ac + bc,
    alfa: angulo(ab, ac, bc),
    beta: angulo(ab, bc, ac),
    gama: angulo(ac, bc, ab),
  }
}
export const padrao: Ponto[] = [
  [5, 4],
  [11, 4],
  [7, 9],
]
export const ensaioGeo = z.tuple([
  pontos.refine((p) => p.length === 3),
  z.number().int().min(3).max(12),
  z.enum(modosGeo),
])
export const turma = [2, 5, 4, 7, 6, 8, 9, 10, 13, 15, 18, 17]
export const ensaioPesquisa = z.tuple([
  z.array(z.number().int().min(0).max(999)).length(12),
  z.number().int().min(0).max(3),
  z.number().int().min(1).max(500),
  z.number().int().min(0).max(2),
  z.number().int().min(0).max(999),
])
export function estatistica(valores: number[], tipo: number, largura: number) {
  const linhas = valores
    .map((_, i) => i)
    .filter(
      (i) =>
        tipo === 0 || (tipo === 1 ? i < 4 : tipo === 2 ? i % 3 === 1 : [0, 4, 6, 10].includes(i)),
    )
  const amostra = linhas.map((i) => valores[i]!)
  const ordem = [...amostra].sort((a, b) => a - b)
  const contagem = new Map<number, number>()
  const classes = new Map<number, number>()
  for (const x of ordem) {
    contagem.set(x, (contagem.get(x) ?? 0) + 1)
    const inicio = Math.floor(x / largura) * largura
    classes.set(inicio, (classes.get(inicio) ?? 0) + 1)
  }
  const n = ordem.length,
    pico = Math.max(...contagem.values())
  return {
    linhas,
    amostra,
    media: ordem.reduce((a, b) => a + b, 0) / n,
    mediana: (ordem[n / 2 - 1]! + ordem[n / 2]!) / 2,
    modas: [...contagem].filter(([, v]) => v === pico && pico > 1).map(([x]) => x),
    amplitude: ordem[n - 1]! - ordem[0]!,
    classes: [...classes],
  }
}
export const ensaioRede = z.tuple([
  z.array(z.number().int().min(0).max(3)).min(8).max(12),
  z.array(z.number().int().min(0).max(2)).min(1).max(8),
])
export function percorrerGrafo(arestas: number[], entradas: number[]) {
  const caminho = [0]
  for (const i of entradas) caminho.push(arestas[caminho.at(-1)! * (arestas.length / 4) + i]!)
  return caminho
}
export const casos = {
  prazo: [
    ['Capital hoje', 20, 200, 10],
    ['Meses', 0, 12, 1],
  ],
  encomenda: [['Cadernos', 48, 72, 24]],
  jurosDuplos: [
    ['Capital', 100, 1000, 100],
    ['Taxa mensal (%)', 1, 10, 1],
    ['Meses', 1, 12, 1],
  ],
  carteira: [
    ['A em R$ (total 400)', 0, 400, 50],
    ['Variação A (%)', -30, 30, 5],
    ['Variação B (%)', -30, 30, 5],
  ],
  estoque: [
    ['A retira', 1, 4, 1],
    ['B retira', 1, 4, 1],
    ['Sequência', 0, 1, 1],
  ],
  notacao: [
    ['Fator', 1, 9, 1],
    ['Expoente de dez', -9, 9, 1],
  ],
  dizima: [
    ['Período', 1, 99, 1],
    ['Casas repetidas', 1, 2, 1],
  ],
  fatores: [
    ['Lado x', 0, 12, 1],
    ['Primeira raiz', 1, 9, 1],
    ['Segunda raiz', 1, 9, 1],
  ],
  inversa: [
    ['Equipes', 1, 12, 1],
    ['Horas de trabalho total', 12, 96, 12],
  ],
  raizes: [
    ['Área', 1, 36, 1],
    ['Estimativa em centésimos', 100, 600, 1],
  ],
  projeto: [
    ['Energia inicial', 0, 5, 1],
    ['Recarga', 0, 5, 1],
    ['Custo da rota', 4, 8, 1],
  ],
  medir: [
    ['Massa em gramas', 10, 500, 10],
    ['Volume em cm³', 1, 50, 1],
  ],
  inclinar: [
    ['Coeficiente', -4, 4, 1],
    ['Termo fixo', -6, 6, 1],
    ['Valor de x', -5, 5, 1],
  ],
} satisfies Record<string, [string, number, number, number][]>
export function calcular(tipo: keyof typeof casos, [a = 0, b = 0, c = 0]: number[]) {
  switch (tipo) {
    case 'prazo':
      return Array.from({ length: b + 1 }, (_, i) => [a, a * (1 + i / 120)])
    case 'encomenda':
      return a === 48 ? [[302, 88]] : [[530, 100]]
    case 'jurosDuplos':
      return Array.from({ length: c + 1 }, (_, i) => [
        a * (1 + (b * i) / 100),
        a * (1 + b / 100) ** i,
      ])
    case 'carteira':
      return [
        [a, 400 - a],
        [a * (1 + b / 100), (400 - a) * (1 + c / 100)],
      ]
    case 'estoque':
      return [
        [5, 5],
        [5 - a, c === 0 ? 5 : 5 - a],
        [5 - a - b, c === 0 ? 5 - b : 5 - a - b],
      ]
    case 'notacao':
      return [[a * 10 ** b]]
    case 'dizima':
      return [[a, 10 ** b - 1, a / (10 ** b - 1)]]
    case 'fatores':
      return Array.from({ length: 13 }, (_, i) => [i, (i - b) * (i - c)])
    case 'inversa':
      return [[a, b / a]]
    case 'raizes':
      return [[Math.sqrt(a), b / 100]]
    case 'projeto':
      return [[a + b - c]]
    case 'medir':
      return [[a / b]]
    case 'inclinar':
      return [[a * c + b]]
  }
}
type Valores = Record<string, string>
export function testar(tipo: TemaLab, raw: string) {
  let dados: unknown
  try {
    dados = JSON.parse(raw)
  } catch {
    return
  }
  if (geometrico(tipo)) {
    const e = ensaioGeo.safeParse(dados)
    if (!e.success) return
    const [p, n, modo] = e.data
    const { ab, ac, bc, area, m, alfa } = medir(p)
    if (modo !== tipo || !ab || (!area && modo !== 'poligono' && modo !== 'compasso')) return
    if (modo === 'mediatriz' && Math.abs(ac - bc) > 0.001) return
    if (modo === 'compasso' && n !== 6) return
    if (modo === 'mediatriz') return `AC = BC = ${fmt(ac)}`
    if (modo === 'circulo' || modo === 'bissetriz')
      return `Ângulo ${fmt(alfa)}° · metade ${fmt(alfa / 2)}°`
    if (modo === 'paralelas')
      return `Correspondentes ${fmt(alfa)}° · suplementar ${fmt(180 - alfa)}°`
    if (modo === 'quadrilatero' || modo === 'diagonal')
      return `AB e CD ${fmt(ab)} · BC e DA ${fmt(bc)} · área ${fmt(area * 2)}`
    return modo === 'poligono' || modo === 'compasso'
      ? `${n} lados · giro ${fmt(360 / n)}° · lado ${fmt(2 * ab * Math.sin(Math.PI / n))}`
      : modo === 'cilindro'
        ? `Volume ${fmt(Math.PI * ab ** 2 * ac)}`
        : `AB ${fmt(ab)} · M (${m.join(', ')}) · área ABC ${fmt(area)}`
  }
  if (estatistico(tipo)) {
    const e = ensaioPesquisa.safeParse(dados)
    if (!e.success) return
    const [v, a, l, g, zero] = e.data
    const s = estatistica(v, a, l)
    if (zero > Math.min(...s.amostra) || (g === 2 && zero !== 0)) return
    return (
      ['Censo', 'Primeiros', 'Sistemática', 'Por grupo'][a] +
      ' · média ' +
      fmt(s.media) +
      ' · mediana ' +
      fmt(s.mediana) +
      ' · amplitude ' +
      s.amplitude +
      ' · ' +
      ['colunas', 'linha', 'classes'][g] +
      ' · base ' +
      zero +
      ' · intervalo ' +
      l
    )
  }
  if (tipo === 'grafo' || tipo === 'catraca') {
    const e = ensaioRede.safeParse(dados)
    if (!e.success) return
    const [mapa, eventos] = e.data
    const largura = tipo === 'catraca' ? 3 : 2
    if (mapa.length !== 4 * largura || eventos.some((i) => i >= largura)) return
    return percorrerGrafo(mapa, eventos)
      .map((x) => 'ABCD'[x])
      .join(' → ')
  }
  if (
    !(tipo in casos) ||
    !Array.isArray(dados) ||
    dados.length !== casos[tipo as keyof typeof casos].length
  )
    return
  const t = tipo as keyof typeof casos
  if (
    casos[t].some(
      ([, lo, hi, p], i) =>
        !Number.isInteger(dados[i]) || dados[i] < lo || dados[i] > hi || (dados[i] - lo) % p,
    )
  )
    return
  if (t === 'dizima' && dados[0] >= 10 ** dados[1]) return
  const r = calcular(t, dados)
  if (t === 'notacao')
    return (
      dados[0] +
      ' × 10^' +
      dados[1] +
      ' = ' +
      String(r[0]![0]!.toFixed(9))
        .replace(/\.?0+$/, '')
        .replace('.', ',')
    )
  return (
    dados.join(' · ') +
    ' → ' +
    (r[t === 'fatores' ? dados[0] : r.length - 1] ?? []).map(fmt).join(' / ')
  )
}

export function ensaiarLab(tipo: TemaLab | undefined, v: Valores, raw: string, orientada = false) {
  if (!tipo) return 'Abra o laboratório da atividade.'
  const resultado = testar(tipo, raw)
  if (!resultado)
    return tipo === 'mediatriz'
      ? 'Mova C até ficar à mesma distância de A e B.'
      : tipo === 'compasso'
        ? 'Escolha seis lados e confira a abertura.'
        : 'Confira os valores e a construção antes de registrar.'
  const novo = JSON.stringify(JSON.parse(raw))
  const anterior = v.laboratorio
  if (anterior === novo) return 'Esse teste já está salvo. Altere uma variável para comparar.'
  v.laboratorio = novo
  v.medida = resultado
  if (!v.inicialLab) v.inicialLab = novo
  if (!anterior) return ''
  delete v.comparou
  delete v.explicou
  delete v.revisaoLab
  const a = JSON.parse(anterior),
    b = JSON.parse(novo)
  const mesmo = (i: number) => JSON.stringify(a[i]) === JSON.stringify(b[i])
  if (comparacaoValida(tipo)) v.comparou = 'sim'
  return ''

  function comparacaoValida(tipo: TemaLab) {
    // A exploração livre continua aceitando outras comparações. Numa investigação
    // orientada, conferir a variável de controle antes de aceitar a justificativa.
    if (orientada) {
      switch (tipo) {
        case 'triangulo':
          return a[0].every(([x, y]: Ponto, i: number) => b[0][i][0] === x + 1 && b[0][i][1] === y)
        case 'cilindro':
          return (
            a[0]
              .slice(0, 2)
              .every(([x, y]: Ponto, i: number) => b[0][i][0] === x && b[0][i][1] === y) &&
            medir(a[0]).ac !== medir(b[0]).ac
          )
        case 'gráfico':
          return (
            mesmo(0) &&
            mesmo(1) &&
            a[3] === 0 &&
            b[3] === 0 &&
            a[4] === 2 &&
            b[4] === 0 &&
            turma.every((valor, i) => a[0][i] === valor)
          )
        case 'pesquisa':
          return mesmo(0) && a[1] === 1 && b[1] === 0 && b[2] === 3
        case 'dispersao': {
          const maior = turma.indexOf(Math.max(...turma))
          return (
            a[1] === 0 &&
            b[1] === 0 &&
            b[3] === 2 &&
            turma.every(
              (valor, i) =>
                a[0][i] === valor && (i === maior ? b[0][i] > valor : b[0][i] === valor),
            )
          )
        }
        case 'inversa':
          return a[0] === 1 && b[0] > 1 && mesmo(1)
        case 'carteira':
          return a[0] === 400 && b[0] > 0 && b[0] < 400 && mesmo(1) && mesmo(2) && b[1] !== b[2]
        case 'inclinar':
          return mesmo(0) && mesmo(1) && a[0] !== 0 && a[1] !== 0 && b[2] === a[2] + 1
      }
    }
    if (tipo === 'catraca')
      return (
        [1, 0, 0, 1, 2, 0, 0, 0, 0].every((x, i) => b[0][i] === x) &&
        mesmo(0) &&
        a[1].join(',') === '0,2' &&
        b[1].join(',') === '0,1'
      )
    if (tipo === 'grafo')
      return (
        b[0][0] !== b[0][1] &&
        [0, 1].every((i) => b[0][i] > 0 && b[0][i] < 3 && b[0][2 * b[0][i] + 1] === 3) &&
        a[1][0] !== b[1][0] &&
        mesmo(0) &&
        [a, b].every((x) => percorrerGrafo(x[0], x[1]).at(-1) === 3)
      )
    if (tipo === 'pesquisa' || tipo === 'censo')
      return a[1] !== b[1] && mesmo(0) && b[1] === 0 && b[2] === 3
    if (tipo === 'gráfico')
      return a[4] === 2 && b[4] === 0 && mesmo(0) && mesmo(1) && b[3] === 0 && a[3] === 0
    if (tipo === 'dispersao')
      return (
        b[0].filter((x: number, i: number) => a[0][i] !== x).length === 1 &&
        b[1] === 0 &&
        b[3] === 2
      )
    if (tipo === 'prazo') return mesmo(0) && a[1] === 0 && b[1] === 12
    if (tipo === 'jurosDuplos') return mesmo(0) && mesmo(1) && a[2] === 1 && b[2] > 1
    if (tipo === 'carteira')
      return (
        [0, 400].includes(a[0]) && b[0] > 0 && b[0] < 400 && mesmo(1) && mesmo(2) && b[1] !== b[2]
      )
    if (tipo === 'compasso') return medir(a[0]).ab !== medir(b[0]).ab
    if (tipo === 'poligono') return b[1] > a[1]
    if (tipo === 'mediatriz')
      return !mesmo(0) && JSON.stringify(a[0].slice(0, 2)) === JSON.stringify(b[0].slice(0, 2))
    if (tipo === 'cilindro')
      return medir(a[0]).ab === medir(b[0]).ab && medir(a[0]).ac !== medir(b[0]).ac
    if (['circulo', 'bissetriz', 'paralelas'].includes(tipo))
      return Math.abs(medir(a[0]).alfa - medir(b[0]).alfa) > 0.01
    if (tipo === 'dizima') return a[1] === 1 && b[1] === 2 && b[0] >= 10
    if (tipo === 'medir') return a[0] * 2 === b[0] && a[1] * 2 === b[1]
    if (tipo === 'inclinar') return mesmo(0) && mesmo(1) && b[0] !== 0 && b[2] === a[2] + 1
    if (geometrico(tipo)) return !mesmo(0)
    if (tipo === 'estoque')
      return mesmo(0) && mesmo(1) && a[2] === 0 && b[2] === 1 && b[0] + b[1] <= 5
    if (tipo === 'raizes')
      return (
        mesmo(0) &&
        !Number.isInteger(Math.sqrt(b[0])) &&
        Math.abs(Math.sqrt(b[0]) - b[1] / 100) < 0.005
      )
    if (tipo === 'projeto') return b[0] + b[1] >= b[2] && b[2] > a[2]
    if (tipo === 'fatores')
      return (
        mesmo(1) && mesmo(2) && b[1] !== b[2] && [a[0], b[0]].every((x) => [b[1], b[2]].includes(x))
      )
    if (tipo === 'inversa') return mesmo(1)
    if (tipo === 'notacao') return mesmo(0) && a[1] < 0 && a[1] + 1 === b[1]
    return true
  }
}
