/** A segunda conta de cada “Ver exemplo” do Arquiteto · Intermediário: contando ou procurando. */
const ate = (n: number, de = 0) => [...Array(n - de + 1).keys()].map((k) => k + de)
const soma = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const primeiro = (xs: number[], serve: (x: number) => boolean) => xs.find(serve) ?? Number.NaN
/** Os caminhos que só vão para a direita ou para cima, um por um. */
const caminhos = (x: number, y: number): number =>
  x < 0 || y < 0 ? 0 : x + y === 0 ? 1 : caminhos(x - 1, y) + caminhos(x, y - 1)
const distancia = (a: readonly number[], b: readonly number[]) =>
  Math.hypot((a[0] ?? 0) - (b[0] ?? 0), (a[1] ?? 0) - (b[1] ?? 0))

export const contas: (() => number | string)[] = [
  // 1. Todas as senhas de 3 letras, uma por uma.
  () =>
    ['A', 'B', 'C', 'D']
      .flatMap((a) => ['A', 'B', 'C', 'D'].map((b) => a + b))
      .flatMap((ab) => ['A', 'B', 'C', 'D'].map((c) => ab + c))
      .filter((senha) => senha.includes('A')).length,
  // 2.
  () => caminhos(2, 1) * caminhos(4 - 2, 2 - 1),
  // 3. As duplas de fichas, todas com a mesma chance.
  () => {
    const fichas = [...'AAAAABBB']
    const duplas = fichas.flatMap((a, i) => fichas.filter((_, j) => j !== i).map((b) => a + b))
    const azuis = duplas.filter((d) => d === 'AA').length
    const d = primeiro(ate(56, 1).reverse(), (k) => azuis % k === 0 && duplas.length % k === 0)
    return `${azuis / d}/${duplas.length / d}`
  },
  // 4. A fila inteira: Debinha pela esquerda, Dedé pela direita.
  () => ate(22, 1).filter((lugar) => lugar < 15 && lugar > 22 - 17 + 1).length,
  // 5. O maior número de fichas em que ainda pode faltar uma cor, mais uma.
  () => Math.max(...[10, 6, 4].map((falta) => 20 - falta)) + 1,
  // 6.
  () => primeiro(ate(200, 3), (n) => n % 6 === 2 && n % 9 === 2),
  // 7.
  () => Math.max(...ate(72, 1).filter((d) => 90 % d === 0 && 72 % d === 0)),
  // 8. Os próprios números.
  () => {
    const a = primeiro(ate(9), (x) => x * (9 - x) === 20)
    return a * a + (9 - a) ** 2
  },
  // 9.
  () => primeiro(ate(100, 1), (lugar) => 7 + 4 * (lugar - 1) === 67),
  // 10.
  () => primeiro(ate(30, 1), (t) => 40 * t - 5 * t * t === 0),
  // 11. O quilo mais barato dos dois.
  () => Math.round(Math.min(6 / 0.4, 12.6 / 0.9) * 100) / 100,
  // 12.
  () => primeiro(ate(300), (p) => Math.abs(40 + (40 * p) / 100 - 100) < 1e-9),
  // 13.
  () => primeiro(ate(300), (antes) => antes * 100 - antes * 40 === 8400),
  // 14. 5 cm² em centímetros de verdade, depois em metros quadrados.
  () => (5 * 300 * 300) / (100 * 100),
  // 15.
  () => primeiro(ate(60), (h) => h * 10 === 8 * 15),
  // 16.
  () => primeiro(ate(50, -50), (x) => 5 * (x - 2) === 3 * x + 8),
  // 17.
  () => primeiro(ate(44), (d) => 44 - d + 3 === 4 * (d + 3)),
  // 18.
  () => primeiro(ate(50, -50), (y) => (-6 + y) / 2 === 1),
  // 19.
  () => {
    const [a, b, c] = [
      [2, 1],
      [10, 1],
      [10, 7],
    ] as const
    return distancia(a, b) + distancia(b, c) + distancia(c, a)
  },
  // 20. Um quadrado de área 4 com o lado novo.
  () => (Math.sqrt(4) * 2.5) ** 2,
  // 21.
  () => primeiro(ate(30, 1), (x) => 6 * x === 3 * 10),
  // 22.
  () => distancia([0, 0], [6, 8]) + distancia([6, 8], [21, 0]),
  // 23. A distância do canto (20, 0) à reta que vai de (0, 0) a (20, 15).
  () => Math.abs(20 * 15 - 0 * 20) / distancia([0, 0], [20, 15]),
  // 24. De grau em grau.
  () => Math.round(soma(ate(150, 1).map(() => (2 * 12) / 360))),
  // 25.
  () => String(soma(ate(15, 1).map(() => 80)) / 1000).replace('.', ','),
]
