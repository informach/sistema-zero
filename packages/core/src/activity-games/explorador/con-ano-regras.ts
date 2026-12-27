import { anoLogica, jogadaCertaDoAno } from './aula-exp-ano'
import { xunique } from './base'
import {
  algarismoNaCasa,
  casasDoQuadro,
  dasCasas,
  numeroDoCon,
  type QuadroDoCon,
  type QuadroDoConDe,
  reaisDoCon,
} from './con-ano-schemas'

/**
 * As regras dos quadros do Construtor (`con-ano-schemas.ts`), um bloco por `tipo`: a jogada do
 * começo, o que cabe no quadro, o que ainda falta (com a fala do Zappy e o que a tela destaca), uma
 * jogada certa (para a equipe e os testes) e o erro editorial. Nada de resposta na fala do que falta:
 * ela diz o que aconteceu e onde olhar.
 */

export type FaltaDoCon = Readonly<{ fala: string; marks?: readonly string[] }>
/** O que a solução privada guarda para os quadros que não calculam a própria resposta. */
export type SolucaoDoQuadro = Readonly<{
  certo?: readonly number[]
  porItem?: readonly string[]
  aceita?: readonly (readonly number[])[]
  outroJeito?: readonly (readonly number[])[]
}>
type V = readonly number[]
type Regra<Q> = Readonly<{
  inicial(q: Q): number[]
  /** A jogada é impossível neste quadro. */
  fora(q: Q, v: V): boolean
  falta(q: Q, v: V, s: SolucaoDoQuadro): FaltaDoCon | null
  certa(q: Q, s: SolucaoDoQuadro): number[] | null
  issue?(q: Q): string | null
  /** O que falta na solução privada deste quadro. */
  issueDaSolucao?(q: Q, s: SolucaoDoQuadro): string | null
}>

const cheio = (n: number, valor: number) => Array.from({ length: n }, () => valor)
const entre = (v: V, n: number, min: number, max: number) =>
  v.length === n && v.every((x) => x >= min && x <= max)
const lista = (v: V, teto: number) => xunique(v) && v.every((x) => x >= 0 && x < teto)
const soma = (v: V) => v.reduce((a, b) => a + b, 0)
const mdc = (a: number, b: number): number => (b ? mdc(b, a % b) : a)
const mmc = (a: number, b: number) => (a * b) / mdc(a, b)

// ── Figuras na malha ────────────────────────────────────────────────────────────────────────
type P = readonly [number, number]
const menos = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]]
const cruz = (a: P, b: P) => a[0] * b[1] - a[1] * b[0]
const ponto = (a: P, b: P) => a[0] * b[0] + a[1] * b[1]
const em = <T>(l: readonly T[], i: number): T => l[((i % l.length) + l.length) % l.length] as T
/** O dobro da área (sem meio quadradinho para arredondar). */
export const dobroDaArea = (f: readonly P[]) =>
  Math.abs(f.reduce((t, a, i) => t + cruz(a, em(f, i + 1)), 0))
/** Tira os pontos que ficam no meio de um lado. */
export function soOsCantos(f: readonly P[]): P[] {
  return f.filter((b, i) => cruz(menos(b, em(f, i - 1)), menos(em(f, i + 1), b)) !== 0)
}
const ladosDa = (f: readonly P[]): P[] => f.map((a, i) => menos(em(f, i + 1), a))
/** O comprimento de um lado reto na malha (só na horizontal ou na vertical). */
export const tamanhoDoLado = ([x, y]: P) => Math.abs(x) + Math.abs(y)
/** Duas figuras com os mesmos lados na mesma ordem, em qualquer lugar da malha. */
function mesmaFigura(a: readonly P[], b: readonly P[]): boolean {
  if (a.length !== b.length) return false
  const la = ladosDa(a)
  const voltas = [ladosDa(b), ladosDa([...b].reverse())]
  return voltas.some((lb) =>
    lb.some((_, k) => la.every((l, i) => l[0] === em(lb, i + k)[0] && l[1] === em(lb, i + k)[1])),
  )
}
function seCruzam(f: readonly P[]): boolean {
  const n = f.length
  const lado = (a: P, b: P, c: P) => Math.sign(cruz(menos(b, a), menos(c, a)))
  const noMeio = (a: P, b: P, c: P) =>
    lado(a, b, c) === 0 &&
    c[0] >= Math.min(a[0], b[0]) &&
    c[0] <= Math.max(a[0], b[0]) &&
    c[1] >= Math.min(a[1], b[1]) &&
    c[1] <= Math.max(a[1], b[1])
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      if (j === i + 1 || (i === 0 && j === n - 1)) continue
      const [a, b, c, d] = [em(f, i), em(f, i + 1), em(f, j), em(f, j + 1)]
      if (lado(a, b, c) * lado(a, b, d) < 0 && lado(c, d, a) * lado(c, d, b) < 0) return true
      if (noMeio(a, b, c) || noMeio(a, b, d) || noMeio(c, d, a) || noMeio(c, d, b)) return true
    }
  return false
}
type Forma = NonNullable<QuadroDoConDe<'desenhar'>['forma']>
export const NOME_DA_FORMA: Readonly<Record<Forma, string>> = {
  triangulo: 'triângulo',
  quadrado: 'quadrado',
  retangulo: 'retângulo',
  losango: 'losango',
  paralelogramo: 'paralelogramo',
  trapezio: 'trapézio',
  pentagono: 'pentágono',
  hexagono: 'hexágono',
}
const LADOS_DA_FORMA: Readonly<Record<Forma, number>> = {
  triangulo: 3,
  quadrado: 4,
  retangulo: 4,
  losango: 4,
  paralelogramo: 4,
  trapezio: 4,
  pentagono: 5,
  hexagono: 6,
}
const COMO_E: Readonly<Partial<Record<Forma, string>>> = {
  quadrado: 'O quadrado tem os quatro lados iguais e os quatro cantos retos.',
  retangulo: 'O retângulo tem os quatro cantos retos.',
  losango: 'O losango tem os quatro lados do mesmo tamanho.',
  paralelogramo: 'No paralelogramo, cada lado é paralelo ao lado da frente.',
  trapezio: 'No trapézio, só dois lados são paralelos.',
}
/** A figura (só os cantos) é da forma pedida? */
export function ehDaForma(f: readonly P[], forma: Forma): boolean {
  if (f.length !== LADOS_DA_FORMA[forma]) return false
  if (f.length !== 4) return true
  const l = ladosDa(f)
  const [a, b, c, d] = l as [P, P, P, P]
  const iguais = l.every((x) => ponto(x, x) === ponto(a, a))
  const retos = l.every((x, i) => ponto(x, em(l, i + 1)) === 0)
  const pares = [cruz(a, c) === 0, cruz(b, d) === 0].filter(Boolean).length
  if (forma === 'quadrado') return iguais && retos
  if (forma === 'retangulo') return retos
  if (forma === 'losango') return iguais
  if (forma === 'paralelogramo') return pares === 2
  return pares === 1
}
/** O canto `i`: 0 reto, 1 menor que o reto, 2 maior. */
export function cantoDaFigura(f: readonly P[], i: number): 0 | 1 | 2 {
  const giro = Math.sign(f.reduce((t, a, k) => t + cruz(a, em(f, k + 1)), 0))
  const antes = menos(em(f, i - 1), em(f, i))
  const depois = menos(em(f, i + 1), em(f, i))
  if (Math.sign(cruz(depois, antes)) !== giro) return 2
  const p = ponto(antes, depois)
  return p === 0 ? 0 : p > 0 ? 1 : 2
}
const areaPorExtenso = (dobro: number) =>
  dobro % 2 ? `${Math.floor(dobro / 2)} e meio` : String(dobro / 2)

// ── Sólidos e moldes ────────────────────────────────────────────────────────────────────────
export const DADOS_DO_SOLIDO = {
  cubo: { nome: 'cubo', faces: 6, arestas: 12, vertices: 8 },
  bloco: { nome: 'bloco retangular', faces: 6, arestas: 12, vertices: 8 },
  prisma3: { nome: 'prisma de base triangular', faces: 5, arestas: 9, vertices: 6 },
  prisma6: { nome: 'prisma de base hexagonal', faces: 8, arestas: 18, vertices: 12 },
  piramide3: { nome: 'pirâmide de base triangular', faces: 4, arestas: 6, vertices: 4 },
  piramide4: { nome: 'pirâmide de base quadrada', faces: 5, arestas: 8, vertices: 5 },
} as const
type V3 = readonly [number, number, number]
const oposto = ([x, y, z]: V3): V3 => [-x, -y, -z]
/** A direção de cada face do molde depois de dobrar (`null` se as casas não se encostam). */
export function dobraDoMolde(casas: readonly P[]): readonly V3[] | null {
  type Face = Readonly<{ n: V3; r: V3; b: V3 }>
  const faces = new Map<string, Face>()
  const chave = (x: number, y: number) => `${x},${y}`
  const [primeira] = casas
  if (!primeira) return null
  faces.set(chave(...primeira), { n: [0, 0, -1], r: [1, 0, 0], b: [0, 1, 0] })
  const fila: P[] = [primeira]
  for (const [x, y] of fila) {
    const { n, r, b } = faces.get(chave(x, y)) as Face
    const vizinhas: readonly (readonly [P, Face])[] = [
      [[x + 1, y], { n: r, r: oposto(n), b }],
      [[x - 1, y], { n: oposto(r), r: n, b }],
      [[x, y + 1], { n: b, r, b: oposto(n) }],
      [[x, y - 1], { n: oposto(b), r, b: n }],
    ]
    for (const [casa, face] of vizinhas)
      if (casas.some((c) => c[0] === casa[0] && c[1] === casa[1]) && !faces.has(chave(...casa))) {
        faces.set(chave(...casa), face)
        fila.push(casa)
      }
  }
  if (faces.size !== casas.length) return null
  return casas.map((c) => (faces.get(chave(...c)) as Face).n)
}
export const moldeFecha = (casas: readonly P[]) => {
  const dobrado = dobraDoMolde(casas)
  return Boolean(dobrado) && xunique(dobrado?.map((n) => n.map((x) => x || 0)) ?? [])
}

// ── O mapa ──────────────────────────────────────────────────────────────────────────────────
type Mapa = QuadroDoConDe<'mapa'>
/** “B3” no mapa de casas, “(3, 2)” na malha de pontos. */
export const lugarNoMapa = (q: Pick<Mapa, 'estilo'>, [c, l]: P) =>
  q.estilo === 'casas' ? `${String.fromCharCode(65 + c)}${l + 1}` : `(${c}, ${l})`
/** Na malha de pontos o robô anda passos: ali não há casas. */
export const textoDaOrdem = (ordem: number, estilo: Mapa['estilo'] = 'casas') =>
  ordem === 11
    ? 'Vire à direita'
    : ordem === 12
      ? 'Vire à esquerda'
      : `Ande ${ordem} ${estilo === 'pontos' ? 'passo' : 'casa'}${ordem === 1 ? '' : 's'}`
const casaDoMapa = (q: Pick<Mapa, 'colunas'>, [c, l]: P) => l * q.colunas + c
/** O passo de quem olha para `olha` (na malha de pontos, para cima o número cresce). */
export function passoNoMapa(q: Pick<Mapa, 'estilo'>, olha: number): P {
  const cima = q.estilo === 'pontos' ? 1 : -1
  return (
    [
      [0, cima],
      [1, 0],
      [0, -cima],
      [-1, 0],
    ] as const
  )[olha] as P
}
/** Anda pelas ordens: cada casa pisada com o número da ordem, onde parou e se bateu em algo. */
export function andaNoMapa(q: Mapa, ordens: V) {
  const inicio = q.inicio ?? { onde: [0, 0] as const, olha: 0 }
  let [c, l] = inicio.onde
  let olha: number = inicio.olha
  const casas: { casa: number; ordem: number }[] = []
  for (const [i, ordem] of ordens.entries()) {
    if (ordem === 11) olha = (olha + 1) % 4
    else if (ordem === 12) olha = (olha + 3) % 4
    else
      for (let k = 0; k < ordem; k++) {
        const [dx, dy] = passoNoMapa(q, olha)
        const [nc, nl] = [c + dx, l + dy]
        const livre =
          nc >= 0 &&
          nl >= 0 &&
          nc < q.colunas &&
          nl < q.linhas &&
          !q.cheias?.some(([x, y]) => x === nc && y === nl)
        if (!livre) return { casas, onde: [c, l] as P, olha, bateu: i }
        c = nc
        l = nl
        casas.push({ casa: casaDoMapa(q, [c, l]), ordem: i })
      }
  }
  return { casas, onde: [c, l] as P, olha, bateu: null }
}
/** O menor jeito de chegar, para a equipe e os testes. */
function ordensAteODestino(q: Mapa): number[] | null {
  if (!q.inicio || !q.destino) return null
  const fila: { ordens: number[] }[] = [{ ordens: [] }]
  const vistos = new Set<string>()
  for (const { ordens } of fila) {
    const agora = andaNoMapa(q, ordens)
    if (agora.bateu !== null) continue
    const chave = `${agora.onde.join()}-${agora.olha}`
    if (vistos.has(chave)) continue
    vistos.add(chave)
    if (casaDoMapa(q, agora.onde) === casaDoMapa(q, q.destino)) return ordens
    for (const ordem of [1, 11, 12]) fila.push({ ordens: [...ordens, ordem] })
  }
  return null
}

// ── Outros cálculos que a tela também usa ───────────────────────────────────────────────────
export const PALITOS = {
  quadrados: { primeira: 4, mais: 3 },
  triangulos: { primeira: 3, mais: 2 },
  casinhas: { primeira: 6, mais: 5 },
} as const
const OPS = ['+', '-', '×', '÷'] as const
export const OPS_DO_CON = OPS
const INVERSA = { '+': 1, '-': 0, '×': 3, '÷': 2 } as const
/** O número que entrou na máquina. */
export const entradaDaMaquina = (q: QuadroDoConDe<'maquina'>) =>
  [...q.passos]
    .reverse()
    .reduce(
      (n, { op, n: k }) => (op === '+' ? n - k : op === '-' ? n + k : op === '×' ? n / k : n * k),
      q.saida,
    )
type Inventar = QuadroDoConDe<'inventar'>
/** As lacunas da história inventada, na ordem. */
export const lacunasDaHistoria = (q: Inventar) => q.partes.filter((p) => !('texto' in p))
/** Os dois números que a criança pôs na conta da história (-1 enquanto falta escolher). */
export function numerosDaConta(q: Inventar, v: V): readonly [number, number] {
  const numeros = lacunasDaHistoria(q).flatMap((p, i) => ('numero' in p ? [v[i] ?? -1] : []))
  return [numeros[q.conta.a] ?? -1, numeros[q.conta.b] ?? -1]
}
/** A resposta que sai dos números escolhidos; `null` quando a conta não dá certinho. */
export function respostaInventada(q: Inventar, v: V): number | null {
  const [n, b] = numerosDaConta(q, v)
  const a = n * (q.conta.fator ?? 1)
  if (a < 0 || b < 0) return null
  if (q.conta.op === '+') return a + b
  if (q.conta.op === '-') return a > b ? a - b : null
  if (q.conta.op === '×') return a * b
  return a % b === 0 ? a / b : null
}
/** A história inteira, para ler e para o Zappy falar. */
export const historiaInventada = (q: Inventar, v: V) => {
  let i = -1
  return q.partes
    .map((p) => {
      if ('texto' in p) return p.texto
      i++
      const n = v[i] ?? -1
      if (n < 0) return '…'
      if ('opcoes' in p) return p.opcoes[n] ?? '…'
      return p.numero.jeito === 'centavos' ? reaisDoCon(n) : numeroDoCon(n)
    })
    .join(' ')
    .replace(/ ([.,!?:;])/g, '$1')
}
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'] as const
export const SEMANA_DO_CON = SEMANA
/** O dia do calendário depois de `andou` dias. */
export function dataNoCalendario(q: QuadroDoConDe<'calendario'>, andou: number) {
  const corrido = q.dia - 1 + andou
  const primeiro = q.meses[0]?.dias ?? 31
  const mes = corrido < primeiro ? 0 : 1
  return {
    mes,
    dia: (mes ? corrido - primeiro : corrido) + 1,
    semana: SEMANA[(q.comeca + corrido) % 7] ?? 'domingo',
  }
}
/** Quantos cubos há em cada camada da pilha, da de baixo para a de cima. */
export const camadasDaPilha = (alturas: readonly (readonly number[])[]) =>
  Array.from(
    { length: Math.max(...alturas.flat()) },
    (_, k) => alturas.flat().filter((h) => h > k).length,
  )
/** A coluna do gráfico numa frase: "Praia" ou, com duas séries, "Praia, de dia". */
export function colunaDoGrafico(q: QuadroDoConDe<'grafico'>, i: number): string {
  const n = q.categorias.length
  const serie = q.series.length > 1 ? (q.series[Math.floor(i / n)]?.nome ?? '') : ''
  return `${q.categorias[i % n]}${serie ? `, ${serie.charAt(0).toLowerCase()}${serie.slice(1)}` : ''}`
}
const relacao = (de: number, para: number) => {
  const vezes = ['', 'igual', 'o dobro', 'o triplo']
  const partes = ['', '', 'a metade', 'a terça parte', 'a quarta parte', 'a quinta parte']
  if (para % de === 0) return vezes[para / de] ?? `${para / de} vezes`
  if (de % para === 0) return partes[de / para] ?? null
  return null
}

// ── As regras, quadro por quadro ────────────────────────────────────────────────────────────
type Tipo = QuadroDoCon['tipo']
const cartoesNaOrdem = (q: QuadroDoConDe<'casas'>): number[] => {
  const exps = casasDoQuadro(q)
  if (q.pede === 'numero') return exps.map((e) => algarismoNaCasa(q.numero ?? 0, e, q.menor))
  const ordem = [...q.algarismos].sort((a, b) => (q.pede === 'maior' ? b - a : a - b))
  if (q.pede === 'menor' && ordem[0] === 0) {
    const i = ordem.findIndex((d) => d > 0)
    ;[ordem[0], ordem[i]] = [ordem[i] as number, 0]
  }
  return ordem
}
const metaDoDinheiro = (q: QuadroDoConDe<'dinheiro'>) =>
  q.modo === 'troco'
    ? q.alvo - (q.preco ?? 0)
    : q.modo === 'repartir'
      ? q.alvo / (q.pessoas ?? 1)
      : q.alvo
function pecasQueDao(pecas: readonly number[], meta: number): number[] | null {
  const [p, ...resto] = pecas
  if (p === undefined) return meta === 0 ? [] : null
  for (let n = Math.min(12, Math.floor(meta / p)); n >= 0; n--) {
    const outras = pecasQueDao(resto, meta - n * p)
    if (outras) return [n, ...outras]
  }
  return null
}
export const totalDoDinheiro = (q: QuadroDoConDe<'dinheiro'>, v: V) =>
  q.pecas.reduce<number>((t, p, i) => t + p * (v[i] ?? 0), 0)

const REGRAS: { readonly [T in Tipo]: Regra<QuadroDoConDe<T>> } = {
  casas: {
    inicial: (q) => cheio(q.maior - q.menor + 1, -1),
    fora: (q, v) =>
      !entre(v, q.maior - q.menor + 1, -1, q.algarismos.length - 1) ||
      (!q.repete && !xunique(v.filter((x) => x >= 0))),
    falta(q, v) {
      const exps = casasDoQuadro(q)
      const vazia = v.indexOf(-1)
      if (vazia >= 0)
        return {
          fala: `Falta um algarismo na casa ${dasCasas(exps[vazia] ?? 0)}.`,
          marks: [`casa-${vazia}`],
        }
      const certo = cartoesNaOrdem(q)
      const i = v.findIndex((x, k) => q.algarismos[x] !== certo[k])
      if (i < 0) return null
      const casa = dasCasas(exps[i] ?? 0)
      return {
        fala:
          q.pede === 'numero'
            ? `Confira a casa ${casa}. Leia o número de novo, com calma.`
            : q.pede === 'maior'
              ? `Dá para ficar maior. Comece pela casa que vale mais e olhe a casa ${casa}.`
              : `Dá para ficar menor. Comece pela casa que vale mais e olhe a casa ${casa}.`,
        marks: [`casa-${i}`],
      }
    },
    certa(q) {
      const usados: number[] = []
      return cartoesNaOrdem(q).map((d) => {
        const i = q.algarismos.findIndex((x, k) => x === d && (q.repete || !usados.includes(k)))
        usados.push(i)
        return i
      })
    },
    issue(q) {
      const n = q.maior - q.menor + 1
      if (n < 2) return 'O quadro das casas tem pelo menos duas casas.'
      if (q.pede === 'numero') {
        if (q.numero === undefined || q.numero >= 10 ** n)
          return 'Diga o número que cabe nas casas.'
        if (cartoesNaOrdem(q).some((d) => !q.algarismos.includes(d)))
          return 'Falta um algarismo do número no teclado.'
        return null
      }
      if (q.numero !== undefined || q.repete) return 'O maior e o menor saem dos cartões.'
      return q.algarismos.length === n ? null : 'Um cartão para cada casa.'
    },
  },
  fichas: {
    inicial: (q) =>
      casasDoQuadro(q).map(
        (e) => algarismoNaCasa(q.a, e, q.menor) + algarismoNaCasa(q.b, e, q.menor),
      ),
    fora: (q, v) =>
      !entre(v, q.maior - q.menor + 1, 0, 19) || v.reduce((t, n) => t * 10 + n, 0) !== q.a + q.b,
    falta(q, v) {
      const exps = casasDoQuadro(q)
      for (let i = v.length - 1; i >= 0; i--)
        if ((v[i] ?? 0) > 9)
          return {
            fala: `Na casa ${dasCasas(exps[i] ?? 0)} há ${v[i]} fichas. Troque dez por uma da casa da esquerda.`,
            marks: [`casa-${i}`],
          }
      return null
    },
    certa: (q) => casasDoQuadro(q).map((e) => algarismoNaCasa(q.a + q.b, e, q.menor)),
    issue: (q) =>
      q.a + q.b >= 10 ** (q.maior - q.menor + 1) ? 'A soma não cabe nas casas do quadro.' : null,
  },
  dinheiro: {
    inicial: (q) => cheio(q.pecas.length, 0),
    fora: (q, v) =>
      !entre(v, q.pecas.length, 0, 20) ||
      (q.modo === 'repartir' && totalDoDinheiro(q, v) * (q.pessoas ?? 1) > q.alvo),
    falta(q, v) {
      const pos = totalDoDinheiro(q, v)
      if (q.modo === 'repartir') {
        const resta = q.alvo - pos * (q.pessoas ?? 1)
        return resta
          ? { fala: `Ainda há ${reaisDoCon(resta)} na mesa. Use peças menores e reparta tudo.` }
          : null
      }
      const chegou = pos + (q.modo === 'troco' ? (q.preco ?? 0) : 0)
      if (chegou === q.alvo) return null
      const onde = q.modo === 'troco' ? 'chegou a' : 'pôs'
      return chegou < q.alvo
        ? { fala: `Você ${onde} ${reaisDoCon(chegou)}. Ainda falta para ${reaisDoCon(q.alvo)}.` }
        : { fala: `Você ${onde} ${reaisDoCon(chegou)}. Passou: tire uma peça.` }
    },
    certa: (q) => pecasQueDao(q.pecas, metaDoDinheiro(q)),
    issue(q) {
      if (q.modo === 'troco' && (q.preco === undefined || q.preco >= q.alvo))
        return 'O troco pede o preço, menor que o dinheiro pago.'
      if (q.modo === 'repartir' && !q.pessoas) return 'Diga entre quantas pessoas.'
      return q.pecas.every((p, i) => i === 0 || p < (q.pecas[i - 1] ?? 0))
        ? null
        : 'As peças vão da maior para a menor.'
    },
  },
  posicoes: {
    inicial: (q) => q.linhas.flatMap((l) => [l.cortes.length === 1 ? 0 : -1, 0]),
    fora: (q, v) =>
      v.length !== q.linhas.length * 2 ||
      q.linhas.some((l, i) => {
        const [corte, onde] = [v[i * 2] ?? -2, v[i * 2 + 1] ?? -1]
        if (corte === -1) return onde !== 0
        const partes = l.cortes[corte]
        return partes === undefined || onde < 0 || onde > (q.ate - q.de) * partes
      }),
    falta(q, v) {
      for (const [i, l] of q.linhas.entries()) {
        const marks = [`linha-${i}`]
        const corte = l.cortes[v[i * 2] ?? -1]
        if (corte === undefined)
          return { fala: `Primeiro escolha em quantas partes cortar para ${l.rotulo}.`, marks }
        if ((l.n * corte) % l.d)
          return {
            fala: `Com ${corte} partes, nenhum corte cai certinho em ${l.rotulo}. Experimente outro.`,
            marks,
          }
        const agora = ((v[i * 2 + 1] ?? 0) + q.de * corte) * l.d
        const alvo = l.n * corte
        if (agora !== alvo) {
          const reta = q.desenho === 'reta'
          return {
            fala:
              agora < alvo
                ? reta
                  ? `A bandeira de ${l.rotulo} ainda não chegou. Conte os espaços desde o ${q.de}.`
                  : `Em ${l.rotulo}, ainda falta pintar.`
                : reta
                  ? `A bandeira de ${l.rotulo} passou do lugar. Conte os espaços desde o ${q.de}.`
                  : `Em ${l.rotulo}, você pintou demais.`,
            marks,
          }
        }
      }
      return null
    },
    certa: (q) =>
      q.linhas.flatMap((l) => {
        const i = l.cortes.findIndex((c) => (l.n * c) % l.d === 0)
        const corte = l.cortes[i] ?? 1
        return [i, (l.n * corte) / l.d - q.de * corte]
      }),
    issue(q) {
      if (q.ate <= q.de || q.ate - q.de > 5) return 'O desenho mostra de um a cinco inteiros.'
      for (const l of q.linhas) {
        if (!l.cortes.some((c) => (l.n * c) % l.d === 0))
          return `Nenhum corte serve para ${l.rotulo}.`
        if (l.n <= q.de * l.d || l.n > q.ate * l.d) return `${l.rotulo} não cabe no desenho.`
        if (l.cortes.some((c) => c * (q.ate - q.de) > 40)) return 'São riscos demais para ler.'
      }
      return null
    },
  },
  cortar: {
    inicial: (q) => q.barras.map(() => 1),
    fora: (q, v) => !entre(v, q.barras.length, 1, q.ate),
    falta(q, v) {
      const partes = q.barras.map((b, i) => b.d * (v[i] ?? 1))
      if (partes.every((p) => p === partes[0])) return null
      return {
        fala: `Os pedaços ainda têm tamanhos diferentes: as barras têm ${partes.slice(0, -1).join(', ')} e ${partes.at(-1)} partes.`,
      }
    },
    certa(q) {
      const total = q.barras.reduce((t, b) => mmc(t, b.d), 1)
      return q.barras.map((b) => total / b.d)
    },
    issue: (q) => {
      if (q.barras.some((b) => b.n > b.d)) return 'Cada barra é um inteiro só.'
      const total = q.barras.reduce((t, b) => mmc(t, b.d), 1)
      if (total > 24) return 'São pedaços demais para ver.'
      return q.barras.every((b) => total / b.d <= q.ate) ? null : 'Com esses cortes não combina.'
    },
  },
  fila: {
    inicial: () => [],
    fora: (q, v) => !lista(v, q.itens.length),
    falta(q, v) {
      const certo = REGRAS.fila.certa(q, {}) ?? []
      const i = v.findIndex((x, k) => x !== certo[k])
      if (i >= 0) {
        const item = q.itens[v[i] ?? 0]
        return {
          fala: `Olhe o lugar ${i + 1}. Existe um número ${q.sentido === 'crescente' ? 'menor' : 'maior'} que ${item?.rotulo} e que ainda não entrou.`,
          marks: [`item-${v[i]}`],
        }
      }
      return v.length < q.itens.length ? { fala: 'Continue: ainda falta pôr na fila.' } : null
    },
    certa: (q) =>
      q.itens
        .map((_, i) => i)
        .sort((a, b) => {
          const d = (q.itens[a]?.valor ?? 0) - (q.itens[b]?.valor ?? 0)
          return q.sentido === 'crescente' ? d : -d
        }),
    issue: (q) =>
      xunique(q.itens.map((i) => i.valor)) ? null : 'Dois itens com o mesmo valor não têm ordem.',
  },
  razao: {
    inicial: (q) => [...cheio(q.linhas.length, 0), q.total ? 1 : q.parte],
    fora: (q, v) =>
      v.length !== q.linhas.length + 1 ||
      v.slice(0, -1).some((x) => x < 0 || x > 6) ||
      (v.at(-1) ?? 0) < 1 ||
      (v.at(-1) ?? 0) > 200 ||
      (!q.total && v.at(-1) !== q.parte),
    falta(q, v) {
      const i = q.linhas.findIndex((l, k) => l.vezes !== v[k])
      const linha = q.linhas[i]
      if (linha) {
        const { nome, vezes } = linha
        const quanto =
          vezes === 1
            ? `${nome} fica com uma barra só.`
            : vezes === 2
              ? `O dobro são duas barras iguais. Confira as de ${nome}.`
              : vezes === 3
                ? `O triplo são três barras iguais. Confira as de ${nome}.`
                : `São ${vezes} barras iguais para ${nome}.`
        return { fala: quanto, marks: [`linha-${i}`] }
      }
      if (!q.total) return null
      const barras = soma(q.linhas.map((l) => l.vezes))
      const cada = v.at(-1) ?? 0
      return barras * cada === q.total
        ? null
        : {
            fala: `${barras} barras de ${cada} dão ${barras * cada}. O total é ${q.total}.`,
            marks: ['parte'],
          }
    },
    certa: (q) => [...q.linhas.map((l) => l.vezes), q.parte],
    issue: (q) =>
      q.total && soma(q.linhas.map((l) => l.vezes)) * q.parte !== q.total
        ? 'As barras iguais não dão o total.'
        : q.total && q.parte === 1
          ? 'Com uma em cada barra, o quadro já começa certo.'
          : null,
  },
  proporcao: {
    inicial: (q) => cheio(q.linhas.length * (q.colunas.length - 1), 0),
    fora: (q, v) => !entre(v, q.linhas.length * (q.colunas.length - 1), 0, 9999),
    falta(q, v) {
      const c = q.colunas.length - 1
      const i = v.findIndex((x, k) => x !== q.linhas[Math.floor(k / c)]?.valores[(k % c) + 1])
      if (i < 0) return null
      const linha = q.linhas[Math.floor(i / c)]
      const base = q.colunas[0] ?? 1
      const para = q.colunas[(i % c) + 1] ?? 1
      const rel = relacao(base, para)
      const menor = Math.min(...q.colunas)
      const fala = rel
        ? `De ${base} para ${para} ${q.coisa} é ${rel}. Faça o mesmo na linha “${linha?.nome}”.`
        : `${para} ${q.coisa} são ${para / menor} vezes ${menor}. Comece por quanto vale para ${menor}.`
      return { fala, marks: [`celula-${i}`] }
    },
    certa: (q) => q.linhas.flatMap((l) => l.valores.slice(1)),
    issue(q) {
      const [base] = q.colunas
      const menor = Math.min(...q.colunas)
      if (q.colunas.some((c) => c % menor)) return 'Cada coluna é um múltiplo da menor.'
      for (const l of q.linhas) {
        if (l.valores.length !== q.colunas.length) return 'Um valor para cada coluna.'
        if (l.valores.some((x, j) => x * (base ?? 1) !== (l.valores[0] ?? 0) * (q.colunas[j] ?? 1)))
          return `Em ${l.nome}, os valores não crescem junto.`
        if (l.valores.some((x) => x % l.passo || x / l.passo > 60))
          return 'O passo não chega ao valor.'
      }
      return null
    },
  },
  mapa: {
    inicial: (q) => (q.modo === 'achar' ? cheio(q.pedidos?.length ?? 0, -1) : []),
    fora(q, v) {
      const casas = q.colunas * q.linhas
      if (q.modo === 'achar') return !entre(v, q.pedidos?.length ?? 0, -1, casas - 1)
      if (q.modo === 'montar')
        return v.length > 24 || v.some((x) => !(x >= 1 && x <= 9) && x !== 11 && x !== 12)
      if (v.length > 40 || v.some((x) => x < 0 || x >= casas)) return true
      const [c, l] = q.inicio?.onde ?? [0, 0]
      let antes = l * q.colunas + c
      return v.some((x) => {
        const perto =
          Math.abs((x % q.colunas) - (antes % q.colunas)) +
            Math.abs(Math.floor(x / q.colunas) - Math.floor(antes / q.colunas)) ===
          1
        antes = x
        return !perto
      })
    },
    falta(q, v) {
      const casas = q.estilo === 'casas'
      if (q.modo === 'achar') {
        const i = v.findIndex((x, k) => x !== casaDoMapa(q, q.pedidos?.[k] ?? [0, 0]))
        if (i < 0) return null
        const pedido = q.pedidos?.[i] ?? ([0, 0] as const)
        const alvo = lugarNoMapa(q, pedido)
        const x = v[i] ?? -1
        if (x < 0) return { fala: `Agora ache ${alvo} no mapa.`, marks: [`pedido-${i}`] }
        const aqui = lugarNoMapa(q, [x % q.colunas, Math.floor(x / q.colunas)])
        return {
          fala: casas
            ? `Aí é ${aqui}. Para ${alvo}, desça pela coluna ${alvo[0]} até a linha ${alvo.slice(1)}.`
            : `Aí é ${aqui}. Em ${alvo}, o primeiro número anda para a direita, e o segundo, para cima.`,
          marks: [`pedido-${i}`],
        }
      }
      if (q.modo === 'seguir') {
        const ordens = q.ordens ?? []
        const certo = andaNoMapa(q, ordens).casas
        const i = certo.findIndex((passo, k) => passo.casa !== v[k])
        if (i < 0)
          return v.length > certo.length
            ? { fala: 'As ordens já acabaram, e você continuou andando. Volte um pouco.' }
            : null
        const n = certo[i]?.ordem ?? 0
        return {
          fala: `${v.length <= i ? 'Continue pela' : 'O caminho mudou na'} ordem ${n + 1}: ${textoDaOrdem(ordens[n] ?? 1, q.estilo).toLowerCase()}.`,
          marks: [`ordem-${n}`],
        }
      }
      const andou = andaNoMapa(q, v)
      if (andou.bateu !== null)
        return {
          fala: `Na ordem ${andou.bateu + 1}, o robô não conseguiu passar. Troque essa ordem.`,
          marks: [`ordem-${andou.bateu}`],
        }
      const destino = q.destino ?? ([0, 0] as const)
      return casaDoMapa(q, andou.onde) === casaDoMapa(q, destino)
        ? null
        : {
            fala: `O robô parou em ${lugarNoMapa(q, andou.onde)}. Ele precisa chegar em ${lugarNoMapa(q, destino)}.`,
          }
    },
    certa(q) {
      if (q.modo === 'achar') return (q.pedidos ?? []).map((p) => casaDoMapa(q, p))
      if (q.modo === 'seguir') return andaNoMapa(q, q.ordens ?? []).casas.map((p) => p.casa)
      return ordensAteODestino(q)
    },
    issue(q) {
      const dentro = ([c, l]: P) => c < q.colunas && l < q.linhas
      const todos: P[] = [
        ...q.lugares.map((l) => l.onde),
        ...(q.pedidos ?? []),
        ...(q.cheias ?? []),
        ...(q.inicio ? [q.inicio.onde] : []),
        ...(q.destino ? [q.destino] : []),
      ]
      if (!todos.every(dentro)) return 'Há um lugar fora do mapa.'
      if (q.modo === 'achar') return q.pedidos ? null : 'Diga os lugares para achar.'
      if (!q.inicio) return 'Diga de onde o caminho sai.'
      if (q.modo === 'seguir') {
        if (!q.ordens) return 'Diga as ordens do caminho.'
        return andaNoMapa(q, q.ordens).bateu === null ? null : 'As ordens saem do mapa.'
      }
      return q.destino ? null : 'Diga aonde o robô precisa chegar.'
    },
  },
  desenhar: {
    inicial: () => [],
    fora(q, v) {
      const abertos = v.length > 3 && v.at(-1) === v[0] ? v.slice(0, -1) : v
      return v.length > 13 || !lista(abertos, q.colunas * q.linhas)
    },
    falta(q, v) {
      if (v.length < 4 || v.at(-1) !== v[0])
        return { fala: 'Ligue os pontos e volte ao primeiro para fechar a figura.' }
      const pontos = v.slice(0, -1).map((i) => [i % q.colunas, Math.floor(i / q.colunas)] as P)
      if (seCruzam(pontos)) return { fala: 'As linhas se cruzaram. Faça a volta sem cruzar.' }
      const f = soOsCantos(pontos)
      if (q.pede === 'forma' && q.forma) {
        if (ehDaForma(f, q.forma)) return null
        const lados = LADOS_DA_FORMA[q.forma]
        return {
          fala:
            f.length !== lados
              ? `Sua figura tem ${f.length} lados. O ${NOME_DA_FORMA[q.forma]} tem ${lados}.`
              : (COMO_E[q.forma] ?? 'Confira os lados e os cantos.'),
        }
      }
      const modelo = q.modelo ?? q.exemplo
      if (q.pede === 'escala') {
        const [vezes, por] = q.escala ?? [1, 1]
        const alvo = soOsCantos(modelo).map(([x, y]) => [(x * vezes) / por, (y * vezes) / por] as P)
        if (mesmaFigura(f, alvo)) return null
        const medida = (g: readonly P[], k: 0 | 1) =>
          Math.max(...g.map((p) => p[k])) - Math.min(...g.map((p) => p[k]))
        const [w, h, w0, h0] = [medida(f, 0), medida(f, 1), medida(modelo, 0), medida(modelo, 1)]
        return {
          fala:
            w * por === w0 * vezes && h * por === h0 * vezes
              ? 'O tamanho está certo, mas um canto ficou fora do lugar. Compare lado por lado.'
              : `A sua tem ${w} de largura e ${h} de altura. A primeira tem ${w0} e ${h0}. Use a mesma regra nas duas medidas.`,
        }
      }
      if (dobroDaArea(f) !== dobroDaArea(modelo))
        return {
          fala: `Sua figura cobre ${areaPorExtenso(dobroDaArea(f))} quadradinhos. A outra cobre ${areaPorExtenso(dobroDaArea(modelo))}.`,
        }
      return mesmaFigura(f, soOsCantos(modelo))
        ? { fala: 'Essa é a mesma figura. Desenhe uma diferente, com a mesma área.' }
        : null
    },
    certa: (q) => [...q.exemplo, q.exemplo[0] as P].map(([c, l]) => l * q.colunas + c),
    issue(q) {
      if (![...q.exemplo, ...(q.modelo ?? [])].every(([c, l]) => c < q.colunas && l < q.linhas))
        return 'A figura não cabe na malha.'
      if (q.pede === 'forma') return q.forma ? null : 'Diga a figura pedida.'
      if (!q.modelo) return 'Diga a figura do modelo.'
      return q.pede === 'escala' && !q.escala ? 'Diga por quanto ampliar ou reduzir.' : null
    },
  },
  esquadro: {
    inicial: (q) => cheio(q.figura.length, -1),
    fora: (q, v) => !entre(v, q.figura.length, -1, 2),
    falta(q, v) {
      const i = v.findIndex((x, k) => x !== cantoDaFigura(q.figura, k))
      if (i < 0) return null
      const marks = [`canto-${i}`]
      if (v[i] === -1) return { fala: 'Falta pôr o esquadro num canto.', marks }
      const certo = cantoDaFigura(q.figura, i)
      return {
        fala:
          certo === 0
            ? 'Olhe esse canto com o esquadro: os dois lados encostam certinho nele.'
            : certo === 1
              ? 'Olhe esse canto com o esquadro: um lado da figura fica por dentro dele.'
              : 'Olhe esse canto com o esquadro: um lado da figura abre para fora dele.',
        marks,
      }
    },
    certa: (q) => q.figura.map((_, i) => cantoDaFigura(q.figura, i)),
    issue: (q) =>
      q.figura.every(([c, l]) => c < q.colunas && l < q.linhas)
        ? soOsCantos(q.figura).length === q.figura.length
          ? null
          : 'Todo ponto da figura é um canto.'
        : 'A figura não cabe na malha.',
  },
  dividir: {
    inicial: () => [],
    fora: (q, v) => !xunique(v) || v.some((x) => x < 2 || x > q.lados - 2),
    falta: (q, v) =>
      v.length < q.lados - 3
        ? { fala: 'Ainda dá para traçar outra linha saindo do mesmo canto.' }
        : null,
    certa: (q) => Array.from({ length: q.lados - 3 }, (_, i) => i + 2),
  },
  metades: {
    inicial: () => [],
    fora: (q, v) => !lista(v, q.metades.length),
    falta: (q, v) =>
      v.length < q.metades.length
        ? {
            fala:
              v.length % 2
                ? 'Escolha outra metade para fechar o quadradinho.'
                : 'Ainda há metades sem par. Junte duas de cada vez.',
          }
        : null,
    certa: (q) => q.metades.map((_, i) => i),
    issue(q) {
      const casas = [...q.cheias, ...q.metades.map(([c]) => c)]
      if (q.metades.length % 2) return 'As metades precisam formar pares.'
      if (!xunique(casas)) return 'Cada quadradinho é cheio ou metade.'
      return casas.some((c) => c >= q.colunas * q.linhas) ? 'A figura não cabe na malha.' : null
    },
  },
  volta: {
    inicial: () => [],
    fora: (q, v) => !lista(v, q.figura.length),
    falta: (q, v) =>
      v.length < q.figura.length
        ? { fala: 'Ainda falta um lado. A volta só termina onde começou.' }
        : null,
    certa: (q) => q.figura.map((_, i) => i),
    issue: (q) =>
      ladosDa(q.figura).some(([x, y]) => x !== 0 && y !== 0)
        ? 'Os lados da volta ficam em cima da malha.'
        : q.figura.every(([c, l]) => c < q.colunas && l < q.linhas)
          ? null
          : 'A figura não cabe na malha.',
  },
  canteiros: {
    inicial: (q) => cheio(q.quantos * 2, 1),
    fora: (q, v) => !entre(v, q.quantos * 2, 1, q.volta / 2),
    falta(q, v) {
      const cada = Array.from(
        { length: q.quantos },
        (_, i) => [v[i * 2] ?? 1, v[i * 2 + 1] ?? 1] as P,
      )
      const i = cada.findIndex(([a, b]) => 2 * (a + b) !== q.volta)
      const errado = cada[i]
      if (errado)
        return {
          fala: `No canteiro ${i + 1}, a cerca dá ${2 * (errado[0] + errado[1])} metros. Ela precisa dar ${q.volta}.`,
          marks: [`canteiro-${i}`],
        }
      const nomes = cada.map(([a, b]) => Math.min(a, b))
      const igual = nomes.findIndex((n, k) => nomes.indexOf(n) !== k)
      return igual < 0
        ? null
        : {
            fala: 'Dois canteiros têm as mesmas medidas. Mude um deles.',
            marks: [`canteiro-${igual}`],
          }
    },
    certa: (q) => Array.from({ length: q.quantos }, (_, i) => [i + 1, q.volta / 2 - i - 1]).flat(),
    issue: (q) =>
      q.quantos > Math.floor(q.volta / 4) ? 'Não existem tantos canteiros diferentes.' : null,
  },
  solido: {
    inicial: () => [],
    fora: (q, v) => !lista(v, DADOS_DO_SOLIDO[q.forma].faces),
    falta: (q, v) =>
      v.length < DADOS_DO_SOLIDO[q.forma].faces
        ? {
            fala: `Você marcou ${v.length} ${v.length === 1 ? 'face' : 'faces'}. Gire: ainda há face sem número.`,
          }
        : null,
    certa: (q) => Array.from({ length: DADOS_DO_SOLIDO[q.forma].faces }, (_, i) => i),
  },
  moldes: {
    inicial: () => [-1],
    fora: (q, v) => !entre(v, 1, -1, q.moldes.length - 1),
    falta(q, v) {
      const molde = q.moldes[v[0] ?? -1]
      if (!molde) return { fala: 'Escolha um molde e dobre para ver.' }
      return moldeFecha(molde)
        ? null
        : {
            fala: 'Esse não fecha: duas faces caem no mesmo lugar, e sobra um buraco.',
            marks: [`molde-${v[0]}`],
          }
    },
    certa: (q) => [q.moldes.findIndex(moldeFecha)],
    issue: (q) =>
      q.moldes.some((m) => !dobraDoMolde(m))
        ? 'As seis casas do molde precisam se encostar.'
        : q.moldes.filter(moldeFecha).length === 1
          ? null
          : 'Só um molde pode fechar o cubo.',
  },
  grafico: {
    inicial: (q) => cheio(q.series.length * q.categorias.length, 0),
    fora: (q, v) => !entre(v, q.series.length * q.categorias.length, 0, q.max / q.passo),
    falta(q, v) {
      const n = q.categorias.length
      const i = v.findIndex((x, k) => x * q.passo !== q.series[Math.floor(k / n)]?.valores[k % n])
      if (i < 0) return null
      const serie = q.series[Math.floor(i / n)]
      const quem = colunaDoGrafico(q, i)
      return {
        fala: `${quem}: o gráfico marca ${(v[i] ?? 0) * q.passo}, e a tabela diz ${serie?.valores[i % n]}.`,
        marks: [`barra-${i}`],
      }
    },
    certa: (q) => q.series.flatMap((s) => s.valores.map((x) => x / q.passo)),
    issue(q) {
      if (q.max % q.passo || q.max / q.passo > 12) return 'O gráfico tem no máximo doze marcas.'
      if (q.desenho !== 'colunas' && q.series.length > 1)
        return 'Só as colunas mostram duas séries.'
      for (const s of q.series) {
        if (s.valores.length !== q.categorias.length) return 'Um valor para cada categoria.'
        if (s.valores.some((x) => x > q.max || x % q.passo)) return 'O valor não cai numa marca.'
      }
      return null
    },
  },
  maquina: {
    inicial: (q) => q.passos.map(() => -1),
    fora: (q, v) => !entre(v, q.passos.length, -1, 3),
    falta(q, v) {
      const volta = [...q.passos].reverse()
      const i = volta.findIndex((p, k) => v[k] !== INVERSA[p.op])
      const passo = volta[i]
      if (!passo) return null
      const marks = [`passo-${i}`]
      const fez = { '+': 'pôs', '-': 'tirou', '×': 'multiplicou por', '÷': 'dividiu por' }[passo.op]
      return {
        fala:
          v[i] === -1
            ? `A história ${fez} ${passo.n}. Que conta desfaz isso?`
            : `A história ${fez} ${passo.n}. Essa conta não desfaz: ela repete ou muda outra coisa.`,
        marks,
      }
    },
    certa: (q) => [...q.passos].reverse().map((p) => INVERSA[p.op]),
    issue(q) {
      const n = entradaDaMaquina(q)
      return Number.isInteger(n) && n > 0 && n < 100_000
        ? null
        : 'O número escondido não é inteiro.'
    },
  },
  pratos: {
    inicial: () => [1, 1, 0, 0],
    fora: (_, v) =>
      v.length !== 4 ||
      v.slice(0, 2).some((x) => x < 1 || x > 4) ||
      v.slice(2).some((x) => x < 0 || x > 6),
    falta(q, v) {
      const [ve = 1, vd = 1, me = 0, md = 0] = v
      if (q.caixa * ve + me !== q.caixa * vd + md)
        return { fala: 'A balança entortou. O que você faz de um lado, faça do outro também.' }
      if (ve === q.vezes && vd === q.vezes && me === q.mais && md === q.mais) return null
      const meta = `${q.vezes} ${q.vezes === 1 ? 'caixa' : 'caixas'}${q.mais ? ` e ${q.mais} pesinhos` : ''}`
      return { fala: `A balança está reta. Agora chegue a ${meta} no prato da esquerda.` }
    },
    certa: (q) => [q.vezes, q.vezes, q.mais, q.mais],
    issue: (q) => (q.vezes === 1 && q.mais === 0 ? 'A balança já começa pronta.' : null),
  },
  aros: {
    inicial: (q) => q.pessoas.map(() => -1),
    fora: (q, v) => !entre(v, q.pessoas.length, -1, 3),
    falta(q, v) {
      const lugar = q.pessoas.map((p) => (p.a ? (p.b ? 1 : 0) : p.b ? 2 : 3))
      const errado = v.findIndex((x, i) => x !== -1 && x !== lugar[i])
      const p = q.pessoas[errado]
      if (p)
        return {
          fala: [
            `${p.nome} só está em ${q.nomes[0]}.`,
            `${p.nome} está nos dois grupos. Existe um lugar que é dos dois.`,
            `${p.nome} só está em ${q.nomes[1]}.`,
            `${p.nome} não está em nenhum dos dois grupos.`,
          ][lugar[errado] ?? 0] as string,
          marks: [`pessoa-${errado}`],
        }
      return v.includes(-1) ? { fala: 'Ainda há cartão para levar ao lugar dele.' } : null
    },
    certa: (q) => q.pessoas.map((p) => (p.a ? (p.b ? 1 : 0) : p.b ? 2 : 3)),
  },
  marcar: {
    inicial: () => [],
    fora: (q, v) => !lista(v, q.numeros.length),
    falta(q, v) {
      const errado = v.find((i) => (q.numeros[i] ?? 0) % q.por !== q.resto)
      if (errado !== undefined) {
        const n = q.numeros[errado] ?? 0
        return {
          fala: `${n} dividido por ${q.por} deixa sobra ${n % q.por}. A sobra pedida é ${q.resto}.`,
          marks: [`numero-${errado}`],
        }
      }
      const total = q.numeros.filter((n) => n % q.por === q.resto).length
      return v.length < total
        ? { fala: 'Ainda falta marcar. Olhe todos os números de novo.' }
        : null
    },
    certa: (q) => q.numeros.flatMap((n, i) => (n % q.por === q.resto ? [i] : [])),
    issue: (q) =>
      q.resto >= q.por
        ? 'A sobra é menor que o divisor.'
        : q.numeros.some((n) => n % q.por === q.resto)
          ? q.cores && q.cores.length !== q.por
            ? 'Uma cor para cada lugar do bloco.'
            : null
          : 'Nenhum número serve.',
  },
  palitos: {
    inicial: () => [1],
    fora: (q, v) => !entre(v, 1, 1, q.ate),
    falta: (q, v) =>
      (v[0] ?? 1) < q.ate
        ? { fala: `Você está na figura ${v[0]}. Continue até a figura ${q.ate}.` }
        : null,
    certa: (q) => [q.ate],
  },
  ligar: {
    inicial: (q) => q.esquerda.map(() => -1),
    fora: (q, v) => !entre(v, q.esquerda.length, -1, q.direita.length - 1),
    falta(_, v, s) {
      const errado = v.findIndex((x, i) => x !== -1 && x !== s.certo?.[i])
      if (errado >= 0)
        return {
          fala: s.porItem?.[errado] || 'Leia essa de novo, com calma.',
          marks: [`historia-${errado}`],
        }
      return v.includes(-1) ? { fala: 'Ainda falta escolher uma resposta.' } : null
    },
    certa: (_, s) => (s.certo ? [...s.certo] : null),
    issueDaSolucao(q, s) {
      if (s.certo?.length !== q.esquerda.length || s.certo.some((x) => x >= q.direita.length))
        return 'Diga a resposta de cada história.'
      return q.unico && !xunique(s.certo) ? 'Cada resposta serve a uma história só.' : null
    },
  },
  juntar: {
    inicial: () => [],
    fora: (q, v) => v.length > 2 || !lista(v, q.numeros.length),
    falta(q, v) {
      if (v.length < 2) return { fala: 'Toque nos dois números que você quer juntar primeiro.' }
      if (q.par.every((i) => v.includes(i))) return null
      const [a, b] = v.map((i) => q.numeros[i] ?? 0) as [number, number]
      return {
        fala: `${a} ${q.op} ${b} dá ${numeroDoCon(q.op === '+' ? a + b : a * b)}. Procure dois que dão um número redondo.`,
      }
    },
    certa: (q) => [...q.par],
    issue: (q) =>
      q.par[0] === q.par[1] || q.par.some((i) => i >= q.numeros.length)
        ? 'O par é de dois números da conta.'
        : null,
  },
  inventar: {
    inicial: (q) => lacunasDaHistoria(q).map(() => -1),
    fora(q, v) {
      const lacunas = lacunasDaHistoria(q)
      return (
        v.length !== lacunas.length ||
        lacunas.some((p, i) => {
          const x = v[i] ?? -2
          if (x === -1) return false
          if ('opcoes' in p) return x < 0 || x >= p.opcoes.length
          if (!('numero' in p)) return true
          const { min, max, passo } = p.numero
          return x < min || x > max || (x - min) % passo !== 0
        })
      )
    },
    falta(q, v) {
      const vazia = v.indexOf(-1)
      if (vazia >= 0)
        return {
          fala: 'Ainda falta um pedaço da história.',
          marks: [`lacuna-da-historia-${vazia}`],
        }
      if (respostaInventada(q, v) !== null) {
        if (!q.conta.pede) return null
        const [a, b] = numerosDaConta(q, v)
        const [x, y] = q.conta.pede
        return (a === x && b === y) || (a === y && b === x)
          ? null
          : {
              fala: `A sua história combina com ${a} ${q.conta.op} ${b}. A conta pedida é ${x} ${q.conta.op} ${y}.`,
            }
      }
      return {
        fala:
          q.conta.op === '-'
            ? 'Assim não dá: a história tira mais do que havia. Mude um dos números.'
            : 'Essa divisão deixa sobra. Mude um número para dar certinho.',
      }
    },
    certa(q) {
      const lacunas = lacunasDaHistoria(q)
      if (q.conta.pede) {
        let n = -1
        return lacunas.map((p) => {
          if (!('numero' in p)) return 0
          n++
          return n === q.conta.a ? (q.conta.pede?.[0] ?? 0) : (q.conta.pede?.[1] ?? 0)
        })
      }
      const pontas = lacunas.map((p) => ('numero' in p ? [p.numero.min, p.numero.max] : [0, 0]))
      const tenta = (v: number[]): number[] | null => {
        if (v.length === lacunas.length) return respostaInventada(q, v) === null ? null : v
        const p = lacunas[v.length]
        const [min = 0, max = 0] = pontas[v.length] ?? []
        const passo = p && 'numero' in p ? p.numero.passo : 1
        for (const x of [max, min, min + passo, min + 2 * passo, min + 3 * passo]) {
          const jogada = x <= max ? tenta([...v, x]) : null
          if (jogada) return jogada
        }
        return null
      }
      return tenta([])
    },
    issue(q) {
      const numeros = lacunasDaHistoria(q).filter((p) => 'numero' in p)
      if (q.conta.a === q.conta.b || Math.max(q.conta.a, q.conta.b) >= numeros.length)
        return 'A conta usa dois números da história.'
      return numeros.some(
        (p) =>
          'numero' in p &&
          (p.numero.max <= p.numero.min || (p.numero.max - p.numero.min) % p.numero.passo),
      )
        ? 'O número vai do menor ao maior de passo em passo.'
        : null
    },
  },
  calendario: {
    inicial: () => [],
    fora: (q, v) => v.length > 45 || v.some((x) => x !== 7 && x !== 1) || soma(v) > q.anda + 7,
    falta(q, v) {
      const andou = soma(v)
      if (andou < q.anda)
        return {
          fala: q.conta
            ? `Você andou ${andou} dias. Continue até ${q.anda}.`
            : 'Você ainda não chegou ao dia marcado. Continue andando.',
        }
      if (andou > q.anda) return { fala: 'Passou do dia. Desfaça o último salto.' }
      return v.filter((x) => x === 1).length > 6
        ? {
            fala: 'Chegou, mas dá para andar menos: sete dias seguidos são um salto de uma semana.',
          }
        : null
    },
    certa: (q) => [...cheio(Math.floor(q.anda / 7), 7), ...cheio(q.anda % 7, 1)],
    issue(q) {
      const dias = soma(q.meses.map((m) => m.dias))
      if (q.dia > (q.meses[0]?.dias ?? 0)) return 'O dia não existe nesse mês.'
      return q.dia + q.anda > dias ? 'O dia final fica fora dos meses do quadro.' : null
    },
  },
  pizzas: {
    inicial: () => [-1, 0],
    fora(q, v) {
      const [corte = -2, rodadas = -1] = v
      if (v.length !== 2 || corte < -1 || corte >= q.cortes.length || rodadas < 0) return true
      return rodadas * q.pessoas > (q.cortes[corte] ?? 0) * q.inteiros
    },
    falta(q, v) {
      const corte = q.cortes[v[0] ?? -1]
      if (!corte) return { fala: 'Primeiro escolha em quantas fatias cortar cada pizza.' }
      const fatias = corte * q.inteiros
      if (fatias % q.pessoas)
        return {
          fala: `São ${fatias} fatias para ${q.pessoas} amigos, e não dá a mesma quantidade para todos. Troque o corte.`,
          marks: ['corte'],
        }
      return (v[1] ?? 0) * q.pessoas < fatias
        ? { fala: 'Ainda há fatias na mesa. Dê mais uma para cada amigo.' }
        : null
    },
    certa(q) {
      const i = q.cortes.findIndex((c) => (c * q.inteiros) % q.pessoas === 0)
      return i < 0 ? null : [i, ((q.cortes[i] ?? 0) * q.inteiros) / q.pessoas]
    },
  },
  fotos: {
    inicial: () => [-1],
    fora: (q, v) => !entre(v, 1, -1, q.fotos.length - 1),
    falta(q, v) {
      const foto = q.fotos[v[0] ?? -1]
      if (!foto) return { fala: 'Toque numa foto para medir e escolher.' }
      const [w, h] = q.original
      return foto[0] * h === foto[1] * w
        ? null
        : {
            fala: `Essa tem ${foto[0]} de largura e ${foto[1]} de altura. Só uma medida seguiu a regra: a foto esticou.`,
            marks: [`foto-${v[0]}`],
          }
    },
    certa: (q) => [q.fotos.findIndex(([w, h]) => w * q.original[1] === h * q.original[0])],
    issue: (q) =>
      q.fotos.filter(([w, h]) => w * q.original[1] === h * q.original[0]).length === 1 &&
      !q.fotos.some(([w, h]) => w === q.original[0] && h === q.original[1])
        ? null
        : 'Só uma foto pode seguir a mesma regra nas duas medidas.',
  },
  pilha: {
    inicial: () => [],
    fora: (q, v) => !lista(v, Math.max(...q.alturas.flat())),
    falta: (q, v) =>
      v.length < Math.max(...q.alturas.flat())
        ? { fala: 'Abra todas as camadas, uma de cada vez.' }
        : null,
    certa: (q) => camadasDaPilha(q.alturas).map((_, i) => i),
    issue: (q) =>
      q.alturas.some((l) => l.length !== q.alturas[0]?.length)
        ? 'Todas as linhas da pilha têm o mesmo tamanho.'
        : Math.max(...q.alturas.flat()) < 2
          ? 'A pilha tem pelo menos duas camadas.'
          : null,
  },
  vezes: {
    inicial: () => [0],
    fora: (q, v) => !entre(v, 1, 0, q.vezes + 3),
    falta(q, v) {
      const n = v[0] ?? 0
      if (n === q.vezes) return null
      return { fala: `Você juntou ${n}. A história fala de ${q.vezes}.` }
    },
    certa: (q) => [q.vezes],
  },
  contraexemplo: {
    inicial: () => [],
    fora: (q, v) => !lista(v, q.quantos),
    falta: (_, v) =>
      v.length === 0
        ? { fala: 'Ainda são todos vermelhos, e a frase continua verdadeira.' }
        : v.length > 1
          ? { fala: 'A frase já é falsa, e dá para mudar menos balões. Qual é o menor número?' }
          : null,
    certa: () => [0],
  },
  movimentos: {
    inicial: (q) => q.casos.map(() => -1),
    fora: (q, v) => !entre(v, q.casos.length, -1, 2),
    falta(q, v) {
      const errado = v.findIndex((x, i) => x !== -1 && x !== q.casos[i])
      if (errado >= 0)
        return {
          fala: 'Siga a ponta da bandeira: ela continua do mesmo lado, trocou de lado ou rodou?',
          marks: [`caso-${errado}`],
        }
      return v.includes(-1) ? { fala: 'Ainda falta dizer o que uma figura fez.' } : null
    },
    certa: (q) => [...q.casos],
  },
  ano: {
    inicial: (q) => [...anoLogica.initialPlay(noAno(q)).valores],
    fora: (q, v) => Boolean(anoLogica.playIssue?.(noAno(q), jogadaDoAno(v))),
    falta(q, v, s) {
      const r = anoLogica.evaluate(noAno(q), solucaoDoAno(s), jogadaDoAno(v), ESTADO)
      return r.result === 'passed' ? null : { fala: r.feedback, marks: r.marks }
    },
    certa: (q, s) => jogadaCertaDoAno(noAno(q), s),
    issueDaSolucao: (q, s) => anoLogica.solutionIssue?.(noAno(q), solucaoDoAno(s)) ?? null,
    issue(q) {
      if (q.quadro.tipo === 'mostra') return 'Aqui a criança sempre mexe no quadro.'
      return anoLogica.configIssue?.(noAno(q))?.[1] ?? null
    },
  },
}

type ConfigDoAno = Parameters<typeof anoLogica.initialPlay>[0]
type SolucaoDoAno = Parameters<typeof anoLogica.evaluate>[1]
type JogadaDoAno = Parameters<typeof anoLogica.evaluate>[2]
const ESTADO = {} as Parameters<typeof anoLogica.evaluate>[3]
const noAno = (q: QuadroDoConDe<'ano'>): ConfigDoAno => ({
  mechanic: 'aula_exp_ano',
  quadro: q.quadro,
})
const jogadaDoAno = (v: V): JogadaDoAno => ({
  mechanic: 'aula_exp_ano',
  valores: v,
  resposta: null,
})
const solucaoDoAno = ({ certo, porItem, aceita, outroJeito }: SolucaoDoQuadro): SolucaoDoAno =>
  ({
    mechanic: 'aula_exp_ano',
    ...(certo ? { certo } : {}),
    ...(porItem ? { porItem } : {}),
    ...(aceita ? { aceita } : {}),
    ...(outroJeito ? { outroJeito } : {}),
    explanation: 'Certo.',
  }) as SolucaoDoAno

/** As regras do quadro (o tipo certo de cada uma fica garantido na tabela). */
export const regraDoCon = (q: QuadroDoCon) => REGRAS[q.tipo] as unknown as Regra<QuadroDoCon>
