/** A segunda conta de cada resposta do “Ver exemplo” do Construtor · Avançado, na ordem do mapa. */
const ate = (n: number) => Array.from({ length: n }, (_, k) => k)
const acha = (n: number, serve: (k: number) => boolean) => ate(n).find(serve) ?? -1
/** Os caminhos de `c` passos para a direita e `s` para cima, um por um. */
const caminhos = (c: number, s: number): string[] =>
  c + s === 0
    ? ['']
    : [
        ...(c ? caminhos(c - 1, s).map((r) => `D${r}`) : []),
        ...(s ? caminhos(c, s - 1).map((r) => `C${r}`) : []),
      ]

export const contas: (() => number | string)[] = [
  () => {
    // A soma das três duplas conta cada mala duas vezes.
    const total = (50 + 58 + 62) / 2
    const pesos = [
      ['Júlio', total - 50],
      ['Helena', total - 58],
      ['Dedé', total - 62],
    ] as const
    return pesos.reduce((a, b) => (b[1] > a[1] ? b : a))[0]
  },
  () => {
    const fila = [3, 5, 2, 6, 1, 4]
    let pesagens = 0
    fila.reduce((fica, novo) => {
      pesagens++
      return Math.max(fica, novo)
    })
    return pesagens
  },
  () => acha(200, (dede) => dede > 0 && dede - 6 === dede / 3 + 6),
  () => 30 + acha(11, (k) => (30 + k) % 5 === 0 && (30 + k) % 4 === 3),
  // Com quantas peças já não existe jeito de deixar todas as caixas abaixo de 3.
  () => acha(50, (pecas) => Math.ceil(pecas / 4) >= 3),
  () => Math.floor((3 * 5) / 2),
  () => (80 * 60) / (20 * 20),
  () => {
    // [coluna, linha] num quadro de 3 por 3, com a linha 0 em cima.
    const [x, y] = [0, 2]
    const [gx, gy] = [2 - y, x]
    const [ex, ey] = [2 - gx, gy]
    return `${ey === 0 ? 'em cima' : 'embaixo'}, à ${ex === 2 ? 'direita' : 'esquerda'}`
  },
  () => {
    // Cada letra em 3 por 5; meia volta é ler o desenho de trás para a frente.
    const letras = {
      H: '101101111101101',
      T: '111010010010010',
      S: '111100111001111',
      A: '010101111101101',
      N: '1001110110111001',
    }
    return Object.values(letras).filter((l) => [...l].reverse().join('') === l).length
  },
  // Faces mais cantos menos 2.
  () => 5 + 5 - 2,
  () => {
    const [x, y] = [...'NNNNNLLLSSOOO'].reduce(
      ([a, b], p) => [
        a + (p === 'L' ? 1 : p === 'O' ? -1 : 0),
        b + (p === 'N' ? 1 : p === 'S' ? -1 : 0),
      ],
      [0, 0] as [number, number],
    )
    return x === 0 ? y : -1
  },
  () => caminhos(4, 1).length,
  () => {
    const [coluna, linha] = [2, 2]
    return 'ABCDEF'[coluna - 1 + 2] + String(linha + 3)
  },
  () =>
    caminhos(4, 2).filter((r) => {
      const comeco = r.slice(0, 3)
      return [...comeco].filter((p) => p === 'C').length !== 1
    }).length,
  () => ate(100).filter((s) => s % 3 === 0)[7] ?? -1,
  () => ate(8).reduce((palitos, j) => palitos + (j ? 2 : 3), 0),
  () => acha(100, (t) => t > 0 && t % 6 === 0 && t % 9 === 0),
  () =>
    ate(100).filter((n) => {
      const [a, b] = [Math.floor(n / 10), n % 10]
      return n > 9 && a !== b && [0, 3, 5, 8].includes(a) && [0, 3, 5, 8].includes(b)
    }).length,
  () => (6 * 5) / 2,
  () => acha(50, (n) => (3 + 4 + n) / 3 === 5),
  () => acha(13, (dois) => 14 - dois + dois + (12 - dois) + 4 === 25),
  () => (9 / 5) * 15,
  () => `R$ ${(3 * 0.5 + 5 * 0.25 + 2 * 0.1).toFixed(2).replace('.', ',')}`,
  () => acha(200, (n) => n > 0 && n / 2 - n / 8 === 15),
  () => [3, 13, 33, 24].find((n) => n % 10 === 3 && n % 3 !== 0) ?? -1,
]
